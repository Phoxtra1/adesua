// deno-lint-ignore-file no-explicit-any
declare const Deno: { env: { get(k: string): string | undefined } } | undefined;
/**
 * Authoritative discount evaluation. Promotions live in the self-hosted
 * Appwrite `promotions` collection (one `data_json` blob per promotion),
 * managed from /admin/discount.
 */

const getEnv = (key: string): string | undefined => {
  if (typeof Deno !== "undefined" && Deno?.env?.get) {
    return Deno.env.get(key);
  }
  if (typeof process !== "undefined" && process?.env) {
    return process.env[key];
  }
  return undefined;
};

const ENDPOINT = getEnv("APPWRITE_ENDPOINT") ?? "https://cloud.phoxtra.com/v1";
const PROJECT = getEnv("APPWRITE_PROJECT_ID") ?? "adesua";
const DATABASE = getEnv("APPWRITE_DATABASE_ID") ?? "adesua-db";
const API_KEY = getEnv("APPWRITE_API_KEY") ?? "";

type Product = "EXAMINER" | "CAREER_DEVELOPMENT";

export interface DiscountEvalResult {
  applicable: boolean;
  promotionId?: string;
  promotionName?: string;
  product: Product;
  originalPrice: number;
  discountPercent: number;
  discountAmount: number;
  finalAmount: number;
  eligibilityType?: string;
  reason?: string;
}

const docsPath = `/databases/${DATABASE}/collections/promotions/documents`;

async function aw(path: string, init: RequestInit = {}) {
  const res = await fetch(`${ENDPOINT}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Appwrite-Project": PROJECT,
      "X-Appwrite-Key": API_KEY,
    },
  });
  const text = await res.text();
  let payload: any = null;
  try { payload = text ? JSON.parse(text) : null; } catch { /* ignore */ }
  return { ok: res.ok, payload };
}

export async function loadPromotions(): Promise<any[]> {
  const q = encodeURIComponent(JSON.stringify({ method: "limit", values: [200] }));
  const res = await aw(`${docsPath}?queries[]=${q}`);
  if (!res.ok) return [];
  return (res.payload?.documents ?? []).map((d: any) => {
    let data: any = {};
    try { data = JSON.parse(d.data_json || "{}"); } catch { /* ignore */ }
    return { ...data, id: d.$id };
  });
}

export function applyPromotion(
  promos: any[],
  params: { product: Product; originalPrice: number; userId?: string | null; adesuaId?: string | null; organizationId?: string | null; isRenewal?: boolean },
): DiscountEvalResult {
  const { product, originalPrice, userId, adesuaId, organizationId, isRenewal } = params;
  const none = (reason: string): DiscountEvalResult => ({ applicable: false, product, originalPrice, discountPercent: 0, discountAmount: 0, finalAmount: originalPrice, reason });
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
    if (p.first_period_only && isRenewal) return false;
    if (p.eligibility_type === "selected_institutions") return !!organizationId && (p.target_institution_ids ?? []).includes(organizationId);
    if (p.eligibility_type === "selected_users") {
      const t = p.target_user_ids ?? [];
      return (!!userId && t.includes(userId)) || (!!adesuaId && t.includes(adesuaId));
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
    product,
    originalPrice,
    discountPercent,
    discountAmount: (priceCents - finalCents) / 100,
    finalAmount: finalCents / 100,
    eligibilityType: promo.eligibility_type,
  };
}

export async function evaluateBackendDiscount(
  _admin: unknown,
  params: { product: Product; originalPrice: number; userId?: string | null; adesuaId?: string | null; organizationId?: string | null; isRenewal?: boolean },
): Promise<DiscountEvalResult> {
  try {
    return applyPromotion(await loadPromotions(), params);
  } catch (err) {
    console.error("Error evaluating discount:", err);
    return { applicable: false, product: params.product, originalPrice: params.originalPrice, discountPercent: 0, discountAmount: 0, finalAmount: params.originalPrice, reason: "Error evaluating discount" };
  }
}

export async function recordPromotionRedemption(
  _admin: unknown,
  params: { promotionId?: string; [k: string]: unknown },
) {
  try {
    if (!params.promotionId) return;
    const res = await aw(`${docsPath}/${params.promotionId}`);
    if (!res.ok) return;
    let data: any = {};
    try { data = JSON.parse(res.payload?.data_json || "{}"); } catch { /* ignore */ }
    data.current_redemptions = (data.current_redemptions || 0) + 1;
    await aw(`${docsPath}/${params.promotionId}`, { method: "PATCH", body: JSON.stringify({ data: { data_json: JSON.stringify(data) } }) });
  } catch (err) {
    console.error("Error recording promotion redemption:", err);
  }
}
