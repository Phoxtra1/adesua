// Shared promotion & discount logic for Appwrite backend edge functions and client evaluations

export type Product = "EXAMINER" | "CAREER_DEVELOPMENT";

export interface Promotion {
  id: string;
  code?: string;
  title?: string;
  product: Product;
  is_active: boolean;
  discount_percent: number;
  eligibility_type: "everyone" | "selected_institutions" | "selected_users";
  target_institution_ids?: string[];
  target_user_ids?: string[];
  start_date?: string | null;
  end_date?: string | null;
  max_redemptions?: number | null;
  current_redemptions?: number;
  first_period_only?: boolean;
  renewal_behavior?: string;
}

export interface DiscountEvalResult {
  applicable: boolean;
  promotionId?: string;
  promotionName?: string;
  promotion?: Promotion;
  product: Product;
  originalPrice: number;
  discountPercent: number;
  discountAmount: number;
  finalAmount: number;
  eligibilityType?: string;
  reason?: string;
}

export function applyPromotion(
  promos: Promotion[],
  params: {
    product: Product;
    originalPrice: number;
    userId?: string | null;
    adesuaId?: string | null;
    organizationId?: string | null;
    isRenewal?: boolean;
  }
): DiscountEvalResult {
  const { product, originalPrice, userId, adesuaId, organizationId, isRenewal } = params;
  const none = (reason: string): DiscountEvalResult => ({
    applicable: false,
    product,
    originalPrice,
    discountPercent: 0,
    discountAmount: 0,
    finalAmount: originalPrice,
    reason,
  });

  const now = Date.now();
  const activeAndBounded = promos.filter((p) => {
    if (p.product !== product) return false;
    if (!p.is_active) return false;
    if (p.start_date && new Date(p.start_date).getTime() > now) return false;
    if (p.end_date && new Date(p.end_date).getTime() < now) return false;
    return true;
  });

  const isExpiredOrInactive = promos.some(
    (p) => p.product === product && p.end_date && new Date(p.end_date).getTime() < now
  );

  const eligible = activeAndBounded.filter((p) => {
    if (p.max_redemptions != null && (p.current_redemptions ?? 0) >= p.max_redemptions) return false;
    if (p.first_period_only && isRenewal && p.renewal_behavior !== "discounted") return false;
    if (p.eligibility_type === "selected_institutions")
      return !!organizationId && (p.target_institution_ids ?? []).includes(organizationId);
    if (p.eligibility_type === "selected_users") {
      const t = (p.target_user_ids ?? []).map((id) => String(id).trim().toUpperCase());
      const normUser = userId ? String(userId).trim().toUpperCase() : "";
      const normAdesua = adesuaId ? String(adesuaId).trim().toUpperCase() : "";
      return (!!normUser && t.includes(normUser)) || (!!normAdesua && t.includes(normAdesua));
    }
    return true;
  });

  if (eligible.length === 0) {
    if (isExpiredOrInactive) return none("Promotion expired or inactive");
    return none("No eligible active promotion");
  }

  const promo = eligible.sort((a, b) => Number(b.discount_percent) - Number(a.discount_percent))[0];
  const discountPercent = Math.min(100, Math.max(0, Number(promo.discount_percent || 0)));
  const priceCents = Math.round(originalPrice * 100);
  const finalCents = Math.max(0, Math.round((priceCents * (100 - discountPercent)) / 100));

  return {
    applicable: discountPercent > 0,
    promotionId: promo.id,
    promotionName: promo.title,
    promotion: promo,
    product,
    originalPrice,
    discountPercent,
    discountAmount: (priceCents - finalCents) / 100,
    finalAmount: finalCents / 100,
    eligibilityType: promo.eligibility_type,
  };
}
