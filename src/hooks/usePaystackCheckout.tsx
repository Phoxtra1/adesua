import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/store";
import { BillingEmailDialog } from "@/components/BillingEmailDialog";
import { SikasemCheckoutModal, PaymentMethod } from "@/components/sikasem/SikasemCheckoutModal";
import { isBillableEmail, startCheckout, verifyPayment } from "@/lib/paystack";
import type { PlanKey } from "@/lib/pricing";

export interface OneTimeItem {
  amountUsd: number;
  itemType: string;
  itemId: string;
  title: string;
}

export interface SikasemCheckoutTarget {
  plan?: PlanKey;
  title: string;
  subtitle?: string;
  amountUsd: number;
  amountLocal: number;
  currency: string;
  itemType?: string;
  itemId?: string;
  periodUnit?: string;
}

export interface UsePaystackCheckoutOptions {
  onSuccess?: (reference: string, target?: SikasemCheckoutTarget | null) => void;
}

/**
 * Paystack Inline v2 is loaded instead of v1 because v2 can resume a
 * transaction from the server-created access code alone. That removes the need
 * for a browser-side public key (the source of the "Invalid key" popup).
 */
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
 * Real Sikasɛm + Paystack API in-app payment integration.
 *
 * Base prices are authored in USD. Local pricing is pre-calculated on the
 * pricing page and handed into Sikasɛm. Sikasɛm presents a royal-blue checkout
 * modal and processes payment in-app using Paystack API / Paystack Pop JS,
 * verifying transactions server-side upon completion.
 */
export function usePaystackCheckout(options?: UsePaystackCheckoutOptions) {
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId));
  const refresh = useApp((s) => s.refresh);

  const [busyPlan, setBusyPlan] = useState<PlanKey | null>(null);
  const [busyOneTime, setBusyOneTime] = useState<string | null>(null);
  const [emailOpen, setEmailOpen] = useState(false);
  const [sikasemOpen, setSikasemOpen] = useState(false);
  const [sikasemTarget, setSikasemTarget] = useState<SikasemCheckoutTarget | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const pendingTarget = useRef<{ target: SikasemCheckoutTarget; method: PaymentMethod } | null>(null);
  const [verifying, setVerifying] = useState(false);
  const verified = useRef(false);

  const goCheckout = useCallback(
    async (target: SikasemCheckoutTarget, method?: PaymentMethod, email?: string) => {
      if (target.plan) {
        setBusyPlan(target.plan);
      } else if (target.itemId) {
        setBusyOneTime(target.itemId);
      }
      setCheckoutError(null);

      try {
        const res = await startCheckout({
          plan: target.plan,
          amountUsd: target.amountUsd,
          itemType: target.itemType,
          itemId: target.itemId,
          itemTitle: target.title,
          email,
          // Only pass paymentMethod when user explicitly chose one in our UI.
          // Omitting it → backend sends no 'channels' → Paystack shows ALL
          // enabled tabs (Card, Mobile Money, Apple Pay) in its native popup.
          paymentMethod: method,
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
                setSikasemOpen(false);
                await refresh();
                options?.onSuccess?.(ref, target);
              } else {
                toast.error(vRes.message || "Payment verification failed.");
              }
            } catch {
              toast.error("Could not verify payment status.");
            } finally {
              setVerifying(false);
              setBusyPlan(null);
              setBusyOneTime(null);
            }
          })();
        };

        const loaded = await ensurePaystackInlineLoaded();
        const PaystackPopCtor = (window as any).PaystackPop;

        if (loaded && PaystackPopCtor && res.access_code) {
          try {
            const popup = new PaystackPopCtor();
            popup.resumeTransaction(res.access_code, {
              onSuccess: (response: any) => confirm(response?.reference || res.reference),
              onLoad: () => {
                setBusyPlan(null);
                setBusyOneTime(null);
              },
              onCancel: () => {
                setBusyPlan(null);
                setBusyOneTime(null);
                toast.info("Payment session closed.");
              },
              onError: (error: any) => {
                setBusyPlan(null);
                setBusyOneTime(null);
                const msg = error?.message || "The payment window could not be opened.";
                setCheckoutError(msg);
                toast.error(msg);
              },
            });
          } catch {
            window.location.href = res.authorization_url;
          }
        } else {
          window.location.href = res.authorization_url;
        }
      } catch (err) {
        setBusyPlan(null);
        setBusyOneTime(null);
        const message = err instanceof Error ? err.message : "Checkout failed.";
        setCheckoutError(message);
        toast.error(message);
      }
    },
    [refresh],
  );

  // Go straight to Paystack's native popup — no custom modal in between.
  // Paystack itself shows Card / Mobile Money / Apple Pay tabs based on
  // what the merchant has enabled on the Paystack dashboard.
  const initiateSikasem = useCallback((target: SikasemCheckoutTarget) => {
    setSikasemTarget(target);
    setCheckoutError(null);
    const emailToUse = isBillableEmail(user?.email) ? user?.email! : undefined;
    void goCheckout(target, undefined, emailToUse); // no method → all Paystack tabs shown
  }, [goCheckout, user?.email]);

  const handleSikasemPay = useCallback(
    async (method: PaymentMethod) => {
      if (!sikasemTarget) return;
      const emailToUse = isBillableEmail(user?.email) ? user?.email! : undefined;
      await goCheckout(sikasemTarget, method, emailToUse);
    },
    [goCheckout, sikasemTarget, user?.email],
  );

  const pay = useCallback(
    (plan: PlanKey, amountLocal: number, currency: string, planName: string) => {
      initiateSikasem({
        plan,
        title: `Adesua ${planName}`,
        subtitle: `${planName} Subscription Plan`,
        amountUsd: plan === "basic" ? 6.99 : plan === "growth" ? 12.99 : 19.99,
        amountLocal,
        currency,
      });
    },
    [initiateSikasem],
  );

  const payOneTime = useCallback(
    (item: OneTimeItem, amountLocal: number, currency: string) => {
      initiateSikasem({
        itemType: item.itemType,
        itemId: item.itemId,
        title: item.title,
        subtitle: "One-time purchase",
        amountUsd: item.amountUsd,
        amountLocal,
        currency,
      });
    },
    [initiateSikasem],
  );

  /** Paystack returns to the app with ?reference= / ?trxref=. Verify it if user redirected. */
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
  }, [refresh]);

  const dialog = (
    <>
      {sikasemTarget && (
        <SikasemCheckoutModal
          open={sikasemOpen}
          onOpenChange={setSikasemOpen}
          title={sikasemTarget.title}
          subtitle={sikasemTarget.subtitle}
          amountLocal={sikasemTarget.amountLocal}
          currency={sikasemTarget.currency}
          amountUsd={sikasemTarget.amountUsd}
          periodUnit={sikasemTarget.periodUnit}
          busy={!!busyPlan || !!busyOneTime}
          verifying={verifying}
          error={checkoutError}
          onPay={handleSikasemPay}
          onPayDirectly={async () => {
            if (!sikasemTarget) return;
            const emailToUse = isBillableEmail(user?.email) ? user?.email! : undefined;
            // Pass no specific method → backend omits channels → Paystack shows all dashboard-enabled options
            await goCheckout(sikasemTarget, "card", emailToUse);
          }}
          onClearError={() => setCheckoutError(null)}
        />
      )}
      <BillingEmailDialog
        open={emailOpen}
        onOpenChange={setEmailOpen}
        defaultEmail={user?.email ?? ""}
        busy={!!busyPlan || !!busyOneTime}
        onConfirm={(email) => {
          setEmailOpen(false);
          const pending = pendingTarget.current;
          pendingTarget.current = null;
          if (pending) void goCheckout(pending.target, pending.method, email);
        }}
      />
    </>
  );

  return {
    pay,
    payOneTime,
    initiateSikasem,
    busyPlan,
    busyOneTime,
    verifying,
    dialog,
  };
}
