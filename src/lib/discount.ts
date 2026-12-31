import { callAdminFn, callCloudFn } from "@/lib/edgeFn";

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

export const PROMOTIONS_CHANGED_EVENT = "adesua:promotions-changed";

/** Reads promotions from the self-hosted Appwrite `promotions` collection. */
export async function listPromotions(): Promise<Promotion[]> {
  const deletedIds = typeof window !== "undefined" ? (() => {
    try {
      const raw = localStorage.getItem("adesua_deleted_ids_v1");
      return new Set<string>(raw ? JSON.parse(raw) : []);
    } catch { return new Set<string>(); }
  })() : new Set<string>();

  if (typeof navigator !== "undefined" && navigator.onLine === false && typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem("adesua_cached_promotions_v1");
      if (cached) {
        const list: Promotion[] = JSON.parse(cached);
        return list.filter((promotion) => !deletedIds.has(promotion.id));
      }
    } catch { /* use the normal request/error path if the cache is unreadable */ }
  }

  try {
    const res = await callAdminFn<{ documents?: any[]; error?: string }>("appwrite-admin", {
      action: "list_documents",
      collection: "promotions",
    });
    if (res?.error) throw new Error(res.error);
    const list = (res?.documents ?? [])
      .filter((d) => !deletedIds.has(String(d.$id ?? d.id ?? "")))
      .map((d) => {
        let data: any = {};
        if (typeof d.data_json === "string") {
          try { data = JSON.parse(d.data_json || "{}"); } catch { /* ignore */ }
        } else if (d.data && typeof d.data === "object") {
          data = d.data;
        } else {
          data = d;
        }
        return {
          title: "Untitled promotion", code: "", product: "CAREER_DEVELOPMENT", is_active: false,
          discount_percent: 0, eligibility_type: "everyone", target_institution_ids: [], target_user_ids: [],
          first_period_only: false, renewal_behavior: "normal_price",
          ...data, id: String(d.$id ?? d.id ?? data.id ?? ""), created_at: data.created_at ?? d.$createdAt ?? d.updated_at,
        } as Promotion;
      })
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));

    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("adesua_cached_promotions_v1", JSON.stringify(list));
      } catch { /* ignore */ }
    }
    return list;
  } catch (err) {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("adesua_cached_promotions_v1");
        if (cached) {
          const list: Promotion[] = JSON.parse(cached);
          return list.filter((p) => !deletedIds.has(p.id));
        }
      } catch { /* ignore */ }
    }
    throw err;
  }
}

/** Broadcasts a promotion change to this tab and every other open tab. */
function broadcastPromotionsChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PROMOTIONS_CHANGED_EVENT));
  try {
    // The "storage" event fires in every OTHER tab, giving instant cross-tab sync.
    localStorage.setItem("adesua_promotions_ping", String(Date.now()));
  } catch { /* ignore */ }
}

export async function savePromotion(p: Promotion): Promise<void> {
  const { id, ...rest } = p;
  const res = await callAdminFn<{ error?: string }>("appwrite-admin", {
    action: "upsert_document",
    collection: "promotions",
    id,
    data: { data_json: JSON.stringify({ ...rest, created_at: rest.created_at ?? new Date().toISOString() }) },
  });
  if (res?.error) throw new Error(res.error);

  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem("adesua_cached_promotions_v1");
      const list: Promotion[] = cached ? JSON.parse(cached) : [];
      const idx = list.findIndex((item) => item.id === id);
      if (idx >= 0) {
        list[idx] = p;
      } else {
        list.unshift(p);
      }
      localStorage.setItem("adesua_cached_promotions_v1", JSON.stringify(list));
    } catch { /* ignore */ }
  }
  broadcastPromotionsChanged();
}

export async function deletePromotion(id: string): Promise<void> {
  const res = await callAdminFn<{ error?: string }>("appwrite-admin", {
    action: "delete_document",
    collection: "promotions",
    id,
  });
  if (res?.error) throw new Error(res.error);

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("adesua_deleted_ids_v1");
      const arr: string[] = raw ? JSON.parse(raw) : [];
      if (Array.isArray(arr) && !arr.includes(id)) {
        arr.push(id);
        localStorage.setItem("adesua_deleted_ids_v1", JSON.stringify(arr));
      }

      const cached = localStorage.getItem("adesua_cached_promotions_v1");
      if (cached) {
        const list: Promotion[] = JSON.parse(cached);
        const filtered = list.filter((item) => item.id !== id);
        localStorage.setItem("adesua_cached_promotions_v1", JSON.stringify(filtered));
      }
    } catch { /* ignore */ }
  }
  broadcastPromotionsChanged();
}

const none = (originalPrice: number, reason: string): DiscountEvaluation => ({
  applicable: false, originalPrice, discountPercent: 0, discountAmount: 0, finalAmount: originalPrice, reason,
});

/**
 * Client-side preview of the live promotion. The checkout functions re-check
 * the same Appwrite promotions before charging.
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
  let promos: Promotion[] = [];
  try {
    promos = await listPromotions();
  } catch (err) {
    console.warn("Promotions unavailable:", err);
    return none(originalPrice, "Promotions unavailable");
  }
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
    if (p.eligibility_type === "selected_institutions") return !!organizationId && !!p.target_institution_ids?.includes(organizationId);
    if (p.eligibility_type === "selected_users") {
      const t = (p.target_user_ids ?? []).map((id) => String(id).trim().toUpperCase());
      const normUser = userId ? String(userId).trim().toUpperCase() : "";
      const normAdesua = adesuaId ? String(adesuaId).trim().toUpperCase() : "";
      return (!!normUser && t.includes(normUser)) || (!!normAdesua && t.includes(normAdesua));
    }
    return true;
  });

  if (eligible.length === 0) {
    if (isExpiredOrInactive) return none(originalPrice, "Promotion expired or inactive");
    return none(originalPrice, "No active promotion");
  }
  const promo = eligible.sort((a, b) => Number(b.discount_percent) - Number(a.discount_percent))[0];
  const discountPercent = Math.min(100, Math.max(0, Number(promo.discount_percent || 0)));
  const priceCents = Math.round(originalPrice * 100);
  const finalCents = Math.max(0, Math.round((priceCents * (100 - discountPercent)) / 100));
  return {
    applicable: discountPercent > 0,
    promotion: promo,
    originalPrice,
    discountPercent,
    discountAmount: (priceCents - finalCents) / 100,
    finalAmount: finalCents / 100,
  };
}
