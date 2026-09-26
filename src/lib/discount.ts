import { supabase } from "@/integrations/supabase/client";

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
    const { data: promos, error } = await supabase
      .from("promotions")
      .select("*")
      .eq("product", product)
      .eq("is_active", true);

    let promoList: Promotion[] = (promos as unknown as Promotion[]) || [];

    // Fallback default promotions ONLY if query error occurred or table unreachable
    if (error && promoList.length === 0) {
      if (product === "EXAMINER") {
        promoList = [
          {
            id: "promo-examiner-initial",
            code: "EXAMINER_INITIAL",
            title: "Examiner Launch Promotion",
            product: "EXAMINER",
            is_active: true,
            discount_percent: 34,
            eligibility_type: "everyone",
            first_period_only: true,
            renewal_behavior: "normal_price",
          },
        ];
      } else if (product === "CAREER_DEVELOPMENT") {
        promoList = [
          {
            id: "promo-career-initial",
            code: "CAREER_INITIAL",
            title: "Career Development Launch Promotion",
            product: "CAREER_DEVELOPMENT",
            is_active: true,
            discount_percent: 50,
            eligibility_type: "everyone",
            first_period_only: true,
            renewal_behavior: "normal_price",
          },
        ];
      }
    }

    if (promoList.length === 0) {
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
