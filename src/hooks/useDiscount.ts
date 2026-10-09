import { useState, useEffect } from "react";
import { evaluateDiscount, DiscountEvaluation, PROMOTIONS_CHANGED_EVENT } from "@/lib/discount";
import { useApp } from "@/lib/store";

export function useDiscount(params: {
  product: 'EXAMINER' | 'CAREER_DEVELOPMENT';
  originalPrice: number;
  organizationId?: string | null;
  isRenewal?: boolean;
}) {
  const currentUserId = useApp((s) => s.currentUserId);
  const currentUser = useApp((s) => s.users.find((u) => u.id === currentUserId));

  const cacheKey = `adesua_cached_disc_eval_v1_${params.product}_${params.originalPrice}`;

  const [evaluation, setEvaluation] = useState<DiscountEvaluation>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(cacheKey);
        if (raw) return JSON.parse(raw);
      } catch { /* ignore */ }
    }
    return {
      applicable: false,
      originalPrice: params.originalPrice,
      discountPercent: 0,
      discountAmount: 0,
      finalAmount: params.originalPrice,
    };
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const run = async (initial: boolean) => {
      if (initial) setLoading(true);
      try {
        const res = await evaluateDiscount({
          product: params.product,
          originalPrice: params.originalPrice,
          userId: currentUserId,
          adesuaId: currentUser?.adesuaId,
          organizationId: params.organizationId,
          isRenewal: params.isRenewal,
        });
        if (mounted) {
          setEvaluation(res);
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(cacheKey, JSON.stringify(res));
            } catch { /* ignore */ }
          }
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    void run(true);
    // Keep plans in step with promotions edited in /admin/discount.
    const onChange = () => void run(false);
    const onStorage = (e: StorageEvent) => {
      if (e.key === "adesua_promotions_ping") onChange();
    };
    window.addEventListener(PROMOTIONS_CHANGED_EVENT, onChange);
    window.addEventListener("focus", onChange);
    window.addEventListener("storage", onStorage);
    const timer = setInterval(onChange, 30000);
    return () => {
      mounted = false;
      window.removeEventListener(PROMOTIONS_CHANGED_EVENT, onChange);
      window.removeEventListener("focus", onChange);
      window.removeEventListener("storage", onStorage);
      clearInterval(timer);
    };
  }, [params.product, params.originalPrice, params.organizationId, params.isRenewal, currentUserId, currentUser?.adesuaId]);

  return { loading, evaluation };
}
