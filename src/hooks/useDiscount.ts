import { useState, useEffect } from "react";
import { evaluateDiscount, DiscountEvaluation } from "@/lib/discount";
import { useApp } from "@/lib/store";

export function useDiscount(params: {
  product: 'EXAMINER' | 'CAREER_DEVELOPMENT';
  originalPrice: number;
  organizationId?: string | null;
  isRenewal?: boolean;
}) {
  const currentUserId = useApp((s) => s.currentUserId);
  const currentUser = useApp((s) => s.users.find((u) => u.id === currentUserId));

  const [evaluation, setEvaluation] = useState<DiscountEvaluation>({
    applicable: false,
    originalPrice: params.originalPrice,
    discountPercent: 0,
    discountAmount: 0,
    finalAmount: params.originalPrice,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      setLoading(true);
      try {
        const res = await evaluateDiscount({
          product: params.product,
          originalPrice: params.originalPrice,
          userId: currentUserId,
          adesuaId: currentUser?.adesuaId,
          organizationId: params.organizationId,
          isRenewal: params.isRenewal,
        });
        if (mounted) setEvaluation(res);
      } catch {
        if (mounted) {
          setEvaluation({
            applicable: false,
            originalPrice: params.originalPrice,
            discountPercent: 0,
            discountAmount: 0,
            finalAmount: params.originalPrice,
          });
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [params.product, params.originalPrice, params.organizationId, params.isRenewal, currentUserId, currentUser?.adesuaId]);

  return { loading, evaluation };
}
