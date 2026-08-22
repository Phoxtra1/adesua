import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/store";
import { BillingEmailDialog } from "@/components/BillingEmailDialog";
import { isBillableEmail, startCheckout, verifyPayment } from "@/lib/paystack";
import type { PlanKey } from "@/lib/pricing";

export interface OneTimeItem {
  amountUsd: number;
  itemType: string;
  itemId: string;
  title: string;
}

/**
 * Real Paystack checkout.
 *
 * Prices are authored and displayed in USD. The edge function resolves the
 * buyer's country, converts to the Paystack-supported local currency (GHS for
 * Ghana) and the learner is redirected to Paystack's own hosted checkout page.
 * No in-app payment form exists — that would be a simulation.
 */
export function usePaystackCheckout() {
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId));
  const refresh = useApp((s) => s.refresh);

  const [busyPlan, setBusyPlan] = useState<PlanKey | null>(null);
  const [busyOneTime, setBusyOneTime] = useState<string | null>(null);
  const [emailOpen, setEmailOpen] = useState(false);
  const pending = useRef<PlanKey | null>(null);
  const pendingOneTime = useRef<OneTimeItem | null>(null);
  const [verifying, setVerifying] = useState(false);
  const verified = useRef(false);

  const go = useCallback(
    async (plan: PlanKey, email?: string) => {
      setBusyPlan(plan);
      try {
        const res = await startCheckout({ plan, email });
        // Hand off to Paystack's hosted checkout page.
        window.location.href = res.authorization_url;
      } catch (err) {
        setBusyPlan(null);
        const message = err instanceof Error ? err.message : "Checkout failed.";
        if (/email/i.test(message)) {
          pending.current = plan;
          setEmailOpen(true);
          return;
        }
        toast.error(message);
      }
    },
    [],
  );

  const goOneTime = useCallback(
    async (item: OneTimeItem, email?: string) => {
      setBusyOneTime(item.itemId);
      try {
        const res = await startCheckout({
          amountUsd: item.amountUsd,
          itemType: item.itemType,
          itemId: item.itemId,
          itemTitle: item.title,
          email,
        });
        window.location.href = res.authorization_url;
      } catch (err) {
        setBusyOneTime(null);
        const message = err instanceof Error ? err.message : "Checkout failed.";
        if (/email/i.test(message)) {
          pendingOneTime.current = item;
          setEmailOpen(true);
          return;
        }
        toast.error(message);
      }
    },
    [],
  );

  const pay = useCallback(
    (plan: PlanKey) => {
      if (busyPlan || busyOneTime) return;
      if (!isBillableEmail(user?.email)) {
        pending.current = plan;
        setEmailOpen(true);
        return;
      }
      void go(plan, user?.email ?? undefined);
    },
    [busyPlan, busyOneTime, go, user?.email],
  );

  const payOneTime = useCallback(
    (item: OneTimeItem) => {
      if (busyPlan || busyOneTime) return;
      if (!isBillableEmail(user?.email)) {
        pendingOneTime.current = item;
        setEmailOpen(true);
        return;
      }
      void goOneTime(item, user?.email ?? undefined);
    },
    [busyPlan, busyOneTime, goOneTime, user?.email],
  );

  /** Paystack returns to the app with ?reference= / ?trxref=. Verify it. */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference") ?? params.get("trxref");
    if (!reference || verified.current) return;
    verified.current = true;
    setVerifying(true);
    void (async () => {
      try {
        const res = await verifyPayment(reference);
        if (res.status === "success") {
          toast.success(
            res.plan ? `Payment confirmed — ${res.plan} plan is now active.` : "Payment confirmed.",
          );
        } else {
          toast.error(res.message ?? "Payment was not completed.");
        }
        await refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not verify the payment.");
      } finally {
        setVerifying(false);
        params.delete("reference");
        params.delete("trxref");
        const query = params.toString();
        window.history.replaceState(
          {},
          "",
          `${window.location.pathname}${query ? `?${query}` : ""}`,
        );
      }
    })();
  }, [refresh]);

  const dialog = (
    <BillingEmailDialog
      open={emailOpen}
      onOpenChange={setEmailOpen}
      defaultEmail={user?.email ?? ""}
      busy={!!busyPlan || !!busyOneTime}
      onConfirm={(email) => {
        setEmailOpen(false);
        const plan = pending.current;
        pending.current = null;
        if (plan) void go(plan, email);

        const item = pendingOneTime.current;
        pendingOneTime.current = null;
        if (item) void goOneTime(item, email);
      }}
    />
  );

  return { pay, payOneTime, busyPlan, busyOneTime, verifying, dialog };
}
