import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Check, ShieldCheck } from "lucide-react";
import { PLANS, formatMoney } from "@/lib/pricing";
import { useLiveSubscription } from "@/hooks/useLiveSubscription";
import { getQuote, Quote } from "@/lib/paystack";
import sikasemLogo from "@/assets/sikasem-logo.png";

export default function UserSubscription() {
  const navigate = useNavigate();
  const { activePlan, loading } = useLiveSubscription();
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
        <div className="flex items-center gap-3">
          <h1 className="font-serif text-3xl font-bold text-[#0F172A]">Adesua Subscriptions</h1>
          <div className="flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-semibold text-[#1D68F2]">
            <img src={sikasemLogo} alt="Sikasɛm" className="h-3.5 w-3.5 rounded object-contain" />
            Powered by Sikasɛm
          </div>
        </div>
        <p className="text-sm text-slate-500 max-w-3xl">
          Choose the plan that fits your learning journey. Localized prices and flexible payment options (Mobile Money, Card, Bank Transfer) are applied automatically through Sikasɛm.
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
          const localAmount = quote?.plan_quotes?.[p.key] ?? Math.ceil(p.priceUsd * (currency === "GHS" ? 15 : 1));
          const formattedLocalPrice = formatMoney(localAmount, currency);

          return (
            <div
              key={p.key}
              className={`relative flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-sm transition-all hover:shadow-md ${
                isCurrent ? "border-[#1D68F2] ring-2 ring-[#1D68F2]" : "border-slate-200/80"
              }`}
            >
              <div>
                <h3 className="font-serif text-2xl font-bold text-slate-900">{p.name}</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  {loadingQuote ? (
                    <span className="text-2xl font-bold text-slate-300 animate-pulse">
                      Calculated rate...
                    </span>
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
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1E56E3]" />
                      <span className="leading-snug">{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8">
                <Button
                  className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-xs transition-all ${
                    isCurrent
                      ? "bg-slate-100 text-slate-500 cursor-default hover:bg-slate-100"
                      : "bg-[#1D68F2] hover:bg-[#1853C3] text-white shadow-sm"
                  }`}
                  disabled={isCurrent || loadingQuote}
                  onClick={() => handleProceedToCheckout(p.key, localAmount, p.priceUsd, p.name)}
                >
                  {isCurrent ? (
                    "Active Plan"
                  ) : (
                    <>
                      <img src={sikasemLogo} alt="" className="h-4 w-4 rounded object-contain" />
                      Proceed with Sikasɛm
                    </>
                  )}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Secure Payment Footer Note */}
      <div className="mt-8 flex items-center justify-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs text-slate-500 shadow-sm">
        <ShieldCheck className="h-4 w-4 text-[#1D68F2] shrink-0" />
        <span>
          Payments are secured by Sikasɛm & Paystack. Localized prices, Mobile Money, Cards, and Bank Transfer options are presented dynamically for your country.
        </span>
      </div>
    </UserLayout>
  );
}
