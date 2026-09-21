import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Check, CheckCircle2, ArrowRight, CreditCard } from "lucide-react";
import { PLANS, formatMoney, type PlanKey } from "@/lib/pricing";
import { useLiveSubscription } from "@/hooks/useLiveSubscription";
import { getQuote, Quote } from "@/lib/paystack";
import { usePaystackCheckout } from "@/hooks/usePaystackCheckout";

export default function UserSubscription() {
  const navigate = useNavigate();
  const { activePlan, loading } = useLiveSubscription();
  const { pay, dialog: checkoutDialog } = usePaystackCheckout();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(true);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const q = await getQuote(0);
        if (mounted) setQuote(q);
      } catch (err) {
        console.error("Failed to load FX quote:", err);
      } finally {
        if (mounted) setLoadingQuote(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const getPlanChipText = () => {
    if (loading) return "Verifying plan status...";
    if (!activePlan || (activePlan as string) === "none" || (activePlan as string) === "free") {
      return "Free — no active subscription";
    }
    const name = activePlan.charAt(0).toUpperCase() + activePlan.slice(1);
    return `${name} — active subscription`;
  };

  const currency = quote?.currency ?? "GHS";

  const handleProceedToCheckout = (planKey: string, localAmount: number, priceUsd: number, name: string) => {
    const params = new URLSearchParams({
      plan: planKey,
      amount: String(localAmount),
      currency,
      amountUsd: String(priceUsd),
      title: `Adesua ${name}`,
    });
    navigate(`/checkout/sikasem?${params.toString()}`);
  };

  return (
    <UserLayout activeKey="subscription">
      <div className="mb-6 space-y-1">
        <h1 className="font-serif text-3xl font-bold text-foreground">Adesua Subscriptions</h1>
        <p className="text-sm text-slate-500 max-w-3xl">
          Choose the plan that fits your learning journey. Secure payment processing and localized payment options are configured seamlessly at checkout.
        </p>
      </div>

      {/* Current Plan Bar */}
      <div className="mb-6 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm flex items-center gap-3 text-sm text-slate-600">
        <span className="font-normal text-slate-500">Current plan:</span>
        <span className="inline-flex items-center rounded-full bg-[#F4F1EA] px-3.5 py-1 text-xs font-semibold text-slate-800 border border-slate-200/60">
          {getPlanChipText()}
        </span>
      </div>

      {/* Three Plan Cards */}
      <div className="grid gap-6 md:grid-cols-3">
        {PLANS.map((p) => {
          const isCurrent = activePlan === p.key;
          const liveAmount = quote?.plan_quotes?.[p.key];
          const displayCurrency = quote?.currency ?? "GHS";
          const defaultRate = displayCurrency === "GHS" ? 15 : displayCurrency === "NGN" ? 1600 : displayCurrency === "KES" ? 130 : displayCurrency === "ZAR" ? 18 : 1;
          const displayAmount = liveAmount ?? Math.ceil(p.priceUsd * defaultRate);
          const formattedLocalPrice = formatMoney(displayAmount, displayCurrency);

          return (
            <div
              key={p.key}
              className={`relative flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-sm transition-all hover:shadow-md ${
                isCurrent ? "border-[#5B3E96] ring-2 ring-[#5B3E96]" : "border-slate-200/80"
              }`}
            >
              <div>
                <h3 className="font-serif text-2xl font-bold text-slate-900">{p.name}</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  {loadingQuote ? (
                    <span className="h-8 w-28 animate-pulse rounded-md bg-slate-100" />
                  ) : (
                    <>
                      <span className="text-3xl font-extrabold text-slate-900">
                        {formattedLocalPrice}
                      </span>
                      <span className="text-xs font-normal text-slate-500">/mo</span>
                    </>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-slate-500">{p.tagline}</p>

                <ul className="mt-6 space-y-3 text-xs text-slate-600">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#E87A24]" />
                      <span className="leading-snug">{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 space-y-2">
                <Button
                  className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-xs transition-all ${
                    isCurrent
                      ? "bg-slate-100 text-slate-500 cursor-default hover:bg-slate-100"
                      : "bg-[#092C4C] hover:bg-[#00C3F7] hover:text-[#092C4C] text-white shadow-sm"
                  }`}
                  disabled={isCurrent || loadingQuote}
                  onClick={() => handleProceedToCheckout(p.key, displayAmount, p.priceUsd, p.name)}
                >
                  {isCurrent ? (
                    "Active Plan"
                  ) : (
                    <>
                      Proceed to Sikasɛm
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>

                {!isCurrent && (
                  <Button
                    variant="outline"
                    className="w-full border-slate-300 text-slate-700 hover:bg-slate-50 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
                    onClick={() => pay(p.key as PlanKey, displayAmount, displayCurrency, p.name)}
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    Pay via Paystack Modal
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Secure Payment Footer Note */}
      <div className="mt-8 flex items-center justify-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs text-slate-500 shadow-sm">
        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
        <span>
          Payments are processed on our payment partner's secure checkout. Your local currency and available payment methods are applied automatically.
        </span>
      </div>

      {checkoutDialog}
    </UserLayout>
  );
}
