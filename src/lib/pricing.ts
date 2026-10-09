/**
 * Central pricing + entitlement map.
 *
 * Charges are authored in USD. Local currency conversion happens server side
 * (see the `paystack-checkout` edge function) right before checkout.
 */

export type PlanKey = "basic" | "growth" | "pro";
export type Tier = "free" | PlanKey;

/** Global toggle to activate or deactivate subscription paywall gating platform-wide. */
export const PAYWALL_ACTIVE = true;

export interface PlanDef {
  key: PlanKey;
  name: string;
  priceUsd: number;
  tagline: string;
  features: string[];
}

export const PLANS: PlanDef[] = [
  {
    key: "basic",
    name: "Basic",
    priceUsd: 6.99,
    tagline: "ICT MasterClass & premium study tools",
    features: [
      "ICT MasterClass (JHS · SHS · Tertiary · Professional)",
      "Assessment results (strengths, weaknesses & career recommendations)",
      "Interactive study materials",
      "Detailed progress dashboard",
    ],
  },
  {
    key: "growth",
    name: "Growth",
    priceUsd: 12.99,
    tagline: "Career pathways & live tutoring",
    features: [
      "Everything in Basic",
      "Adesua Formula System & Interactive Solvers",
      "Comprehensive career pathways",
      "Dipa SI live study tutoring",
      "Capacity (8-stage challenge framework & problem-solving engine)",
    ],
  },
  {
    key: "pro",
    name: "Pro",
    priceUsd: 19.99,
    tagline: "Full platform with scholarship & opportunity access",
    features: [
      "Everything in Growth",
      "Curated scholarship opportunities",
      "Verified internships, fellowships & enterprise opportunities",
      "Dipa expert portfolio reviews",
      "Priority premium school matching",
      "Direct systems priority support",
    ],
  },
];

export const planByKey = (key: string) => PLANS.find((p) => p.key === key);

/** Feature → minimum plan required. */
export const FEATURE_TIER = {
  library: "free",
  ict: "basic",
  assessment: "free",
  assessmentResults: "basic",
  careers: "growth",
  scholarships: "pro",
  opportunities: "pro",
  dipa: "growth",
  institutions: "free",
  portfolio: "pro",
  capacity: "growth",
  formula: "growth",
  formulas: "growth",
} as const satisfies Record<string, Tier>;

export type FeatureKey = keyof typeof FEATURE_TIER;

export const TIER_RANK: Record<Tier, number> = { free: 0, basic: 1, growth: 2, pro: 3 };

/** Plans a learner can buy to unlock a given tier (tier and everything above). */
export function plansForTier(tier: Tier): PlanDef[] {
  if (tier === "free") return PLANS;
  return PLANS.filter((p) => TIER_RANK[p.key] >= TIER_RANK[tier]);
}

export function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "NGN" || currency === "KES" ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}
