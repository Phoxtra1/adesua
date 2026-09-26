import { SupabaseClient } from "npm:@supabase/supabase-js@2";

export interface DiscountEvalResult {
  applicable: boolean;
  promotionId?: string;
  promotionName?: string;
  product: 'EXAMINER' | 'CAREER_DEVELOPMENT';
  originalPrice: number;
  discountPercent: number;
  discountAmount: number;
  finalAmount: number;
  eligibilityType?: string;
  reason?: string;
}

export async function evaluateBackendDiscount(
  admin: SupabaseClient,
  params: {
    product: 'EXAMINER' | 'CAREER_DEVELOPMENT';
    originalPrice: number;
    userId?: string | null;
    adesuaId?: string | null;
    organizationId?: string | null;
    isRenewal?: boolean;
  }
): Promise<DiscountEvalResult> {
  const { product, originalPrice, userId, adesuaId, organizationId, isRenewal } = params;

  try {
    const { data: promos, error } = await admin
      .from("promotions")
      .select("*")
      .eq("product", product)
      .eq("is_active", true);

    if (error || !promos || promos.length === 0) {
      return {
        applicable: false,
        product,
        originalPrice,
        discountPercent: 0,
        discountAmount: 0,
        finalAmount: originalPrice,
        reason: "No active promotion",
      };
    }

    const promo = promos[0];

    // Date check
    const now = new Date();
    if (promo.start_date && new Date(promo.start_date) > now) {
      return { applicable: false, product, originalPrice, discountPercent: 0, discountAmount: 0, finalAmount: originalPrice, reason: "Promotion not started" };
    }
    if (promo.end_date && new Date(promo.end_date) < now) {
      return { applicable: false, product, originalPrice, discountPercent: 0, discountAmount: 0, finalAmount: originalPrice, reason: "Promotion expired" };
    }

    // Max redemptions check
    if (promo.max_redemptions != null && (promo.current_redemptions ?? 0) >= promo.max_redemptions) {
      return { applicable: false, product, originalPrice, discountPercent: 0, discountAmount: 0, finalAmount: originalPrice, reason: "Max redemptions reached" };
    }

    // Eligibility check
    let isEligible = false;
    if (promo.eligibility_type === "everyone") {
      isEligible = true;
    } else if (promo.eligibility_type === "selected_institutions") {
      if (organizationId && Array.isArray(promo.target_institution_ids) && promo.target_institution_ids.includes(organizationId)) {
        isEligible = true;
      }
    } else if (promo.eligibility_type === "selected_users") {
      if (
        (userId && Array.isArray(promo.target_user_ids) && promo.target_user_ids.includes(userId)) ||
        (adesuaId && Array.isArray(promo.target_user_ids) && promo.target_user_ids.includes(adesuaId))
      ) {
        isEligible = true;
      }
    }

    if (!isEligible) {
      return { applicable: false, product, originalPrice, discountPercent: 0, discountAmount: 0, finalAmount: originalPrice, reason: "Not eligible" };
    }

    // First period only check
    if (promo.first_period_only && isRenewal) {
      return { applicable: false, product, originalPrice, discountPercent: 0, discountAmount: 0, finalAmount: originalPrice, reason: "Valid for first period only" };
    }

    const discountPercent = Number(promo.discount_percent || 0);
    const priceCents = Math.round(originalPrice * 100);
    const finalCents = Math.max(0, Math.round((priceCents * (100 - discountPercent)) / 100));
    const finalAmount = finalCents / 100;
    const discountAmount = Math.round(priceCents - finalCents) / 100;

    return {
      applicable: true,
      promotionId: promo.id,
      promotionName: promo.title,
      product,
      originalPrice,
      discountPercent,
      discountAmount,
      finalAmount,
      eligibilityType: promo.eligibility_type,
    };
  } catch (err) {
    console.error("Error evaluating discount in backend:", err);
    return {
      applicable: false,
      product,
      originalPrice,
      discountPercent: 0,
      discountAmount: 0,
      finalAmount: originalPrice,
      reason: "Error evaluating discount",
    };
  }
}

export async function recordPromotionRedemption(
  admin: SupabaseClient,
  params: {
    promotionId?: string;
    promotionName?: string;
    product: 'EXAMINER' | 'CAREER_DEVELOPMENT';
    userId?: string | null;
    schoolId?: string | null;
    eligibilityType?: string;
    originalPrice: number;
    discountPercent: number;
    discountAmount: number;
    finalAmount: number;
    paymentProvider?: string;
  }
) {
  try {
    if (!params.promotionId) return;

    await admin.from("promotion_redemptions").insert({
      promotion_id: params.promotionId,
      promotion_name: params.promotionName || null,
      product: params.product,
      user_id: params.userId || null,
      school_id: params.schoolId || null,
      eligibility_type: params.eligibilityType || null,
      original_price: params.originalPrice,
      discount_percent: params.discountPercent,
      discount_amount: params.discountAmount,
      final_amount: params.finalAmount,
      payment_provider: params.paymentProvider || null,
      redemption_status: "completed",
    });

    // Increment current_redemptions
    const { data: promo } = await admin
      .from("promotions")
      .select("current_redemptions")
      .eq("id", params.promotionId)
      .maybeSingle();

    if (promo) {
      await admin
        .from("promotions")
        .update({ current_redemptions: (promo.current_redemptions || 0) + 1 })
        .eq("id", params.promotionId);
    }
  } catch (err) {
    console.error("Error recording promotion redemption:", err);
  }
}
