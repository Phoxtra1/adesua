import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useApp } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Check, ShieldCheck, Loader2, Globe } from "lucide-react";
import { toast } from "sonner";
import { PLANS, formatMoney, type PlanKey } from "@/lib/pricing";
import {
  getQuote,
  startCheckout,
  verifyPayment,
  isBillableEmail,
  type Quote,
} from "@/lib/paystack";
import { BillingEmailDialog } from "@/components/BillingEmailDialog";


export default function UserSubscription() {
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId));
  const refresh = useApp((s) => s.refresh);
  const [params, setParams] = useSearchParams();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getQuote(0)
      .then((q) => !cancelled && setQuote(q))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  // Paystack sends the learner back here with ?reference=...
  useEffect(() => {
    const reference = params.get("reference") || params.get("trxref");
    if (!reference) return;
    setVerifying(true);
    verifyPayment(reference)
      .then(async (res) => {
        if (res.status === "success") {
          toast.success("Payment confirmed. Your access is now active.");
          await refresh();
        } else {
          toast.error(res.message ?? "Payment was not completed.");
        }
      })
      .catch((e: any) => toast.error(e?.message ?? "Could not verify the payment."))
      .finally(() => {
        setVerifying(false);
        params.delete("reference");
        params.delete("trxref");
        setParams(params, { replace: true });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const localFor = (planKey: PlanKey) => {
    const value = quote?.plan_quotes?.[planKey];
    if (value == null || quote?.currency === "USD") return null;
    return formatMoney(value, quote!.currency);
  };

  const [emailFor, setEmailFor] = useState<PlanKey | null>(null);

  const pay = async (plan: PlanKey, email?: string) => {
    if (!email && !isBillableEmail(user?.email)) {
      setEmailFor(plan);
      return;
    }
    setBusy(plan);
    try {
      const res = await startCheckout({ plan, email });
      window.location.href = res.authorization_url;
    } catch (e: any) {
      if (e?.message?.toLowerCase?.().includes("email")) {
        setEmailFor(plan);
      } else {
        toast.error(e?.message ?? "Could not open the checkout page.");
      }
      setBusy(null);
    }
  };


  return (
    <UserLayout activeKey="subscription">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-[#0F172A]">Adesua Subscriptions</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your active plan or choose an upgrade tier below
        </p>
      </div>

      {verifying && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border bg-card p-4 text-sm">
          <Loader2 className="h-4 w-4 animate-spin text-[#5B3E96]" />
          Confirming your payment with Paystack...
        </div>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {PLANS.map((p) => {
          const isCurrent = user?.plan === p.key;
          const local = localFor(p.key);
          return (
            <div
              key={p.key}
              className={`relative flex flex-col justify-between rounded-2xl border bg-card p-6 transition-all ${
                isCurrent ? "border-[#E87A24] ring-2 ring-[#E87A24]" : "border-slate-200"
              }`}
            >
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900">{p.name}</h3>
                <p className="text-[11px] text-muted-foreground">{p.tagline}</p>
                <p className="mt-2 text-3xl font-extrabold text-slate-800">
                  ${p.priceUsd.toFixed(2)}
                  <span className="text-xs font-normal text-muted-foreground">/mo</span>
                </p>
                {local && <p className="mt-1 text-[11px] text-muted-foreground">≈ {local}</p>}
                <ul className="mt-5 space-y-2.5 text-xs text-muted-foreground">
                  {p.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E87A24]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Button
                className={`mt-6 w-full py-2.5 text-xs font-bold ${
                  isCurrent
                    ? "cursor-default bg-slate-100 text-slate-500 hover:bg-slate-100"
                    : "action-bg"
                }`}
                disabled={isCurrent || busy !== null}
                onClick={() => pay(p.key)}
              >
                {busy === p.key ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
                {isCurrent ? "Active Plan" : "Pay with Paystack"}
              </Button>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-col items-center gap-1 rounded-xl border border-dashed bg-slate-50 p-3 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          Secure Paystack checkout. Prices are set in USD.
        </span>
        {quote && quote.currency !== "USD" && (
          <span className="flex items-center gap-2">
            <Globe className="h-3.5 w-3.5" />
            You will be charged in {quote.currency} at today's rate for {quote.country}.
          </span>
        )}
      </div>

      <BillingEmailDialog
        open={!!emailFor}
        onOpenChange={(v) => !v && setEmailFor(null)}
        defaultEmail={user?.email}
        busy={busy !== null}
        onConfirm={(email) => {
          const plan = emailFor;
          if (!plan) return;
          setEmailFor(null);
          pay(plan, email);
        }}
      />
    </UserLayout>

  );
}
