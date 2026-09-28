import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/store";
import { SikasemPaymentMethod, SikasemMethod } from "@/components/sikasem/SikasemPaymentMethod";
import { isBillableEmail, startCheckout, verifyPayment } from "@/lib/paystack";
import { startStripeCheckout, verifyStripePayment } from "@/lib/stripe";
import { setSimulatedPlan } from "@/hooks/useLiveSubscription";
import type { PlanKey } from "@/lib/pricing";

export interface PaymentTarget {
  plan?: PlanKey;
  title: string;
  subtitle?: string;
  amountUsd: number;
  amountLocal: number;
  currency: string;
  itemType?: string;
  itemId?: string;
  organizationId?: string;
}

export interface UsePaymentCheckoutOptions {
  onSuccess?: (reference: string, target?: PaymentTarget | null) => void;
}

async function ensurePaystackInlineLoaded(): Promise<boolean> {
  if (typeof window !== "undefined" && (window as any).PaystackPop) return true;
  const existing = document.querySelector<HTMLScriptElement>('script[data-paystack="v2"]');
  if (existing) {
    return new Promise((resolve) => {
      existing.addEventListener("load", () => resolve(!!(window as any).PaystackPop));
      existing.addEventListener("error", () => resolve(false));
    });
  }
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://js.paystack.co/v2/inline.js";
    script.async = true;
    script.dataset.paystack = "v2";
    script.onload = () => resolve(!!(window as any).PaystackPop);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/**
 * Gateway-neutral payment checkout hook.
 *
 * Product -> Proceed to Payment -> SikasemPaymentMethod selector -> Choose Card (Stripe) or Mobile Money (Paystack).
 */
export function usePaymentCheckout(options?: UsePaymentCheckoutOptions) {
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId));
  const refresh = useApp((s) => s.refresh);

  const [busy, setBusy] = useState(false);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [target, setTarget] = useState<PaymentTarget | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const verified = useRef(false);

  // When the learner comes back from Stripe/Paystack (browser Back or bfcache restore),
  // the page can be restored with the "processing" state frozen. Reset it.
  useEffect(() => {
    const reset = () => {
      setBusy(false);
      setCheckoutError(null);
    };
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        reset();
        setSelectorOpen(false);
      } else reset();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") reset();
    };
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVisible);
    reset();
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const initiatePayment = useCallback((paymentTarget: PaymentTarget) => {
    setTarget(paymentTarget);
    setCheckoutError(null);
    setSelectorOpen(true);
  }, []);

  const handleSelectMethod = useCallback(
    async (method: SikasemMethod) => {
      if (!target) return;
      setBusy(true);
      setCheckoutError(null);

      const emailToUse = isBillableEmail(user?.email) ? user?.email! : undefined;

      if (method === "card") {
        // Card -> Stripe Checkout Session
        try {
          const isExaminer = target.itemType === "examiner_sub";
          const cancelUrl = isExaminer
            ? `${window.location.origin}/examiner/subscriptions`
            : `${window.location.origin}/dashboard/subscription`;
          const successUrl = isExaminer
            ? `${window.location.origin}/examiner/subscriptions?status=success`
            : `${window.location.origin}/dashboard/subscription?status=success`;

          const res = await startStripeCheckout({
            plan: target.plan,
            amountUsd: target.amountUsd,
            itemType: target.itemType,
            itemId: target.itemId,
            itemTitle: target.title,
            organizationId: target.organizationId,
            email: emailToUse,
            cancelUrl,
            successUrl,
          });

          if (res.checkout_url) {
            window.location.href = res.checkout_url;
          } else {
            throw new Error("Could not retrieve Stripe Checkout URL.");
          }
        } catch (err) {
          setBusy(false);
          const msg = err instanceof Error ? err.message : "Stripe checkout failed.";
          setCheckoutError(msg);
          toast.error(msg);
        }
      } else if (method === "mobile_money") {
        // Mobile Money -> Paystack Mobile Money
        try {
          const isExaminer = target.itemType === "examiner_sub";
          const callbackUrl = isExaminer
            ? `${window.location.origin}/examiner/subscriptions`
            : `${window.location.origin}/dashboard/subscription`;

          const res = await startCheckout({
            plan: target.plan,
            amountUsd: target.amountUsd,
            itemType: target.itemType,
            itemId: target.itemId,
            itemTitle: target.title,
            organizationId: target.organizationId,
            email: emailToUse,
            paymentMethod: "mobile_money",
            callbackUrl,
          });

          const confirm = (ref: string) => {
            setVerifying(true);
            void (async () => {
              try {
                const vRes = await verifyPayment(ref);
                if (vRes.status === "success") {
                  toast.success(
                    vRes.plan ? `Payment confirmed — ${vRes.plan} plan is active.` : "Payment confirmed.",
                  );
                  setSelectorOpen(false);
                  await refresh();
                  options?.onSuccess?.(ref, target);
                } else {
                  toast.error(vRes.message || "Payment verification failed.");
                }
              } catch {
                toast.error("Could not verify payment status.");
              } finally {
                setVerifying(false);
                setBusy(false);
              }
            })();
          };

          // Always redirect directly to Paystack's authorization_url to prevent iframe freezes or popup blockage.
          setSelectorOpen(false);
          if (res.authorization_url) {
            window.location.href = res.authorization_url;
          } else {
            throw new Error("Could not retrieve Paystack payment link.");
          }
        } catch (err) {
          setBusy(false);
          const message = err instanceof Error ? err.message : "Paystack Mobile Money checkout failed.";
          setCheckoutError(message);
          toast.error(message);
        }
      }
    },
    [target, user?.email, refresh, options],
  );

  /** Paystack / Stripe returns to the app with reference/trxref/status/session_id */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference") ?? params.get("trxref");
    const sessionId = params.get("session_id");
    const statusParam = params.get("status");

    if (sessionId && !verified.current) {
      verified.current = true;
      setVerifying(true);
      void (async () => {
        try {
          const res = await verifyStripePayment(sessionId);
          if (res.status === "success") {
            if (res.plan && ["basic", "growth", "pro"].includes(res.plan)) {
              setSimulatedPlan(res.plan as "basic" | "growth" | "pro");
            }
            toast.success(
              res.plan ? `Payment confirmed — ${res.plan} plan is now active.` : "Payment confirmed.",
            );
            options?.onSuccess?.(sessionId, null);
          } else {
            toast.error("Stripe payment was not completed.");
          }
          await refresh();
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Could not verify Stripe payment.");
        } finally {
          setVerifying(false);
          params.delete("session_id");
          params.delete("status");
          const query = params.toString();
          window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
        }
      })();
      return;
    }

    if (statusParam === "success" && !sessionId) {
      toast.success("Payment completed successfully!");
      void refresh();
      params.delete("status");
      const query = params.toString();
      window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
      return;
    }

    if (!reference || verified.current) return;
    verified.current = true;
    setVerifying(true);
    void (async () => {
      try {
        const res = await verifyPayment(reference);
        if (res.status === "success") {
          if (res.plan && ["basic", "growth", "pro"].includes(res.plan)) {
            setSimulatedPlan(res.plan as "basic" | "growth" | "pro");
          }
          toast.success(
            res.plan ? `Payment confirmed — ${res.plan} plan is now active.` : "Payment confirmed.",
          );
          options?.onSuccess?.(reference, null);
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
  }, [refresh, options]);

  const dialog = target ? (
    <SikasemPaymentMethod
      open={selectorOpen}
      onOpenChange={setSelectorOpen}
      productName={target.title}
      amountLocal={target.amountLocal}
      currency={target.currency}
      busy={busy}
      error={checkoutError}
      onSelectMethod={handleSelectMethod}
    />
  ) : null;

  return {
    initiatePayment,
    busy,
    verifying,
    dialog,
  };
}
