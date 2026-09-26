import { supabase } from "@/integrations/supabase/client";
import { appwrite, Query } from "@/lib/appwrite";

export interface Promotion {
  id: string;
  code: string;
  title: string;
  product: 'EXAMINER' | 'CAREER_DEVELOPMENT';
  is_active: boolean;
  discount_percent: number;
  eligibility_type: 'everyone' | 'selected_institutions' | 'selected_users';
  target_institution_ids?: string[];
  target_user_ids?: string[];
  start_date?: string | null;
  end_date?: string | null;
  max_redemptions?: number | null;
  current_redemptions?: number;
  first_period_only: boolean;
  renewal_behavior: string;
  created_at?: string;
  updated_at?: string;
}

export interface DiscountEvaluation {
  applicable: boolean;
  promotion?: Promotion;
  originalPrice: number;
  discountPercent: number;
  discountAmount: number;
  finalAmount: number;
  reason?: string;
}

const DEFAULT_PROMOTIONS: Promotion[] = [
  {
    id: "promo-examiner-initial",
    code: "EXAMINER_INITIAL",
    title: "Examiner Launch Promotion",
    product: "EXAMINER",
    is_active: true,
    discount_percent: 34,
    eligibility_type: "everyone",
    target_institution_ids: [],
    target_user_ids: [],
    start_date: null,
    end_date: null,
    max_redemptions: null,
    current_redemptions: 0,
    first_period_only: true,
    renewal_behavior: "normal_price",
  },
  {
    id: "promo-career-initial",
    code: "CAREER_INITIAL",
    title: "Career Development Launch Promotion",
    product: "CAREER_DEVELOPMENT",
    is_active: true,
    discount_percent: 50,
    eligibility_type: "everyone",
    target_institution_ids: [],
    target_user_ids: [],
    start_date: null,
    end_date: null,
    max_redemptions: null,
    current_redemptions: 0,
    first_period_only: true,
    renewal_behavior: "normal_price",
  },
];

/**
 * Client-side evaluation helper for instant UI feedback ("Original price: $150", "Discount: 34%", "You pay: $99").
 * Note: Authoritative evaluation is ALWAYS performed on the backend before payment initialization.
 */
export async function evaluateDiscount(params: {
  product: 'EXAMINER' | 'CAREER_DEVELOPMENT';
  originalPrice: number;
  userId?: string | null;
  adesuaId?: string | null;
  organizationId?: string | null;
  isRenewal?: boolean;
}): Promise<DiscountEvaluation> {
  const { product, originalPrice, userId, adesuaId, organizationId, isRenewal } = params;

  try {
    let promoList: Promotion[] | null = null;

    // Try Supabase first
    try {
      const { data: promos, error } = await supabase
        .from("promotions")
        .select("*")
        .eq("product", product)
        .eq("is_active", true);

      if (!error && promos) {
        promoList = promos as unknown as Promotion[];
      }
    } catch {
      /* fall through */
    }

    // Fall back to Appwrite documents if Supabase query failed
    if (promoList === null) {
      try {
        const apRes = await appwrite.listDocuments("promotions", [
          Query.equal("product", product),
          Query.equal("is_active", true),
        ]);
        if (apRes && Array.isArray(apRes.documents)) {
          promoList = apRes.documents.map((doc: any) => ({
            id: doc.$id,
            code: doc.code || doc.$id,
            title: doc.title,
            product: doc.product,
            is_active: doc.is_active ?? true,
            discount_percent: Number(doc.discount_percent || 0),
            eligibility_type: doc.eligibility_type || "everyone",
            target_institution_ids: doc.target_institution_ids || [],
            target_user_ids: doc.target_user_ids || [],
            start_date: doc.start_date || null,
            end_date: doc.end_date || null,
            max_redemptions: doc.max_redemptions || null,
            current_redemptions: doc.current_redemptions || 0,
            first_period_only: doc.first_period_only ?? true,
            renewal_behavior: doc.renewal_behavior || "normal_price",
          }));
        }
      } catch {
        /* fall through */
      }
    }

    // Fall back to initial product defaults if query failed to connect
    if (promoList === null) {
      promoList = DEFAULT_PROMOTIONS.filter((p) => p.product === product && p.is_active);
    }

    if (!promoList || promoList.length === 0) {
      return {
        applicable: false,
        originalPrice,
        discountPercent: 0,
        discountAmount: 0,
        finalAmount: originalPrice,
        reason: "No active promotion found",
      };
    }

    const promo = promoList[0];

    // Check date bounds
    const now = new Date();
    if (promo.start_date && new Date(promo.start_date) > now) {
      return { applicable: false, originalPrice, discountPercent: 0, discountAmount: 0, finalAmount: originalPrice, reason: "Promotion not started" };
    }
    if (promo.end_date && new Date(promo.end_date) < now) {
      return { applicable: false, originalPrice, discountPercent: 0, discountAmount: 0, finalAmount: originalPrice, reason: "Promotion expired" };
    }

    // Check max redemptions
    if (promo.max_redemptions != null && (promo.current_redemptions ?? 0) >= promo.max_redemptions) {
      return { applicable: false, originalPrice, discountPercent: 0, discountAmount: 0, finalAmount: originalPrice, reason: "Max redemptions reached" };
    }

    // Check eligibility
    let isEligible = false;
    if (promo.eligibility_type === "everyone") {
      isEligible = true;
    } else if (promo.eligibility_type === "selected_institutions") {
      if (organizationId && promo.target_institution_ids?.includes(organizationId)) {
        isEligible = true;
      }
    } else if (promo.eligibility_type === "selected_users") {
      if ((userId && promo.target_user_ids?.includes(userId)) || (adesuaId && promo.target_user_ids?.includes(adesuaId))) {
        isEligible = true;
      }
    }

    if (!isEligible) {
      return { applicable: false, originalPrice, discountPercent: 0, discountAmount: 0, finalAmount: originalPrice, reason: "Not eligible" };
    }

    // Check first period vs renewal
    if (promo.first_period_only && isRenewal) {
      return { applicable: false, originalPrice, discountPercent: 0, discountAmount: 0, finalAmount: originalPrice, reason: "Promotion valid for first period only" };
    }

    const discountPercent = Number(promo.discount_percent || 0);
    const priceCents = Math.round(originalPrice * 100);
    const finalCents = Math.max(0, Math.round((priceCents * (100 - discountPercent)) / 100));
    const finalAmount = finalCents / 100;
    const discountAmount = Math.round(priceCents - finalCents) / 100;

    return {
      applicable: true,
      promotion: promo,
      originalPrice,
      discountPercent,
      discountAmount,
      finalAmount,
    };
  } catch (err) {
    console.error("Discount evaluation error:", err);
    return {
      applicable: false,
      originalPrice,
      discountPercent: 0,
      discountAmount: 0,
      finalAmount: originalPrice,
    };
  }
}
