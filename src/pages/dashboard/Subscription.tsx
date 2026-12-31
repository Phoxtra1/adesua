import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, CheckCircle2, ArrowRight, Tag } from "lucide-react";
import { PLANS, formatMoney, type PlanKey } from "@/lib/pricing";
import { useLiveSubscription } from "@/hooks/useLiveSubscription";
import { useDiscount } from "@/hooks/useDiscount";
import { getQuote, Quote } from "@/lib/paystack";
import { usePaymentCheckout } from "@/hooks/usePaymentCheckout";
import { useApp } from "@/lib/store";

export default function UserSubscription() {
  const navigate = useNavigate();
  const { activePlan, loading } = useLiveSubscription();
  const { initiatePayment, dialog: checkoutDialog } = usePaymentCheckout();
  const learnerInstitutionId = useApp((s) => {
    const user = s.users.find((item) => item.id === s.currentUserId);
    if (!user) return null;
    if (user.organizationId) return user.organizationId;

    const institutionName = (user.institutionName || user.institution || "").trim().toLowerCase();
    if (!institutionName) return null;

    return s.institutions.find(
      (institution) => institution.name.trim().toLowerCase() === institutionName
    )?.id ?? null;
  });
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

  const handleProceedToPayment = (
    planKey: PlanKey,
    displayAmount: number,
    displayCurrency: string,
    planName: string,
    payableUsd: number,
    originalDisplayAmount?: number,
    discountPercent?: number,
  ) => {
    initiatePayment({
      plan: planKey,
      title: `Adesua ${planName}`,
      subtitle: `${planName} Subscription Plan`,
      amountUsd: payableUsd,
      amountLocal: displayAmount,
      originalAmountLocal: originalDisplayAmount,
      discountPercent,
      currency: displayCurrency,
    });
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

          return (
            <PlanCard
              key={p.key}
              plan={p}
              isCurrent={isCurrent}
              quote={quote}
              loadingQuote={loadingQuote}
              organizationId={learnerInstitutionId}
              onProceedToPayment={handleProceedToPayment}
            />
          );
        })}
      </div>

      {/* Secure Payment Footer Note */}
      <div className="mt-8 flex items-center justify-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs text-slate-500 shadow-sm">
        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
        <span>
          Payments are processed through secure gateways. Choose Card (Stripe) or Mobile Money (Paystack) at payment step.
        </span>
      </div>

      {checkoutDialog}
    </UserLayout>
  );
}

function PlanCard({
  plan,
  isCurrent,
  quote,
  loadingQuote,
  organizationId,
  onProceedToPayment,
}: {
  plan: (typeof PLANS)[number];
  isCurrent: boolean;
  quote: Quote | null;
  loadingQuote: boolean;
  organizationId: string | null;
  onProceedToPayment: (
    planKey: PlanKey,
    displayAmount: number,
    displayCurrency: string,
    planName: string,
    payableUsd: number,
    originalDisplayAmount?: number,
    discountPercent?: number,
  ) => void;
}) {
  const { evaluation: discount, loading: discountLoading } = useDiscount({
    product: "CAREER_DEVELOPMENT",
    originalPrice: plan.priceUsd,
    organizationId,
  });

  const displayCurrency = quote?.currency ?? "GHS";
  const defaultRate =
    displayCurrency === "GHS" ? 15 : displayCurrency === "NGN" ? 1600 : displayCurrency === "KES" ? 130 : displayCurrency === "ZAR" ? 18 : 1;
  const rate = quote?.rate ?? defaultRate;

  const payableUsd = discount.applicable ? discount.finalAmount : plan.priceUsd;
  const displayAmount = quote?.rate
    ? displayCurrency === "NGN" || displayCurrency === "KES"
      ? Math.ceil(payableUsd * rate)
      : Math.ceil(payableUsd * rate * 100) / 100
    : Math.ceil(payableUsd * defaultRate);

  const originalLocalAmount = quote?.rate
    ? displayCurrency === "NGN" || displayCurrency === "KES"
      ? Math.ceil(plan.priceUsd * rate)
      : Math.ceil(plan.priceUsd * rate * 100) / 100
    : Math.ceil(plan.priceUsd * defaultRate);

  const formattedLocalPrice = formatMoney(displayAmount, displayCurrency);
  const formattedOriginalLocalPrice = formatMoney(originalLocalAmount, displayCurrency);

  return (
    <div
      className={`relative flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-sm transition-all hover:shadow-md ${
        isCurrent ? "border-[#5B3E96] ring-2 ring-[#5B3E96]" : "border-slate-200/80"
      }`}
    >
      <div>
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-2xl font-bold text-slate-900">{plan.name}</h3>
          {!discountLoading && discount.applicable && (
            <Badge className="bg-emerald-600 text-white border-none text-[10px] font-bold flex items-center gap-1">
              <Tag className="h-3 w-3" />
              {discount.discountPercent}% OFF
            </Badge>
          )}
        </div>

        {/* Dynamic Discount Display */}
        {loadingQuote || discountLoading ? (
          <div className="mt-3"><span className="block h-8 w-28 animate-pulse rounded-md bg-slate-100" /></div>
        ) : discount.applicable ? (
          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-3xl font-extrabold text-[#E87A24]">{formattedLocalPrice}</span>
              <span className="text-sm font-semibold line-through text-slate-400">{formattedOriginalLocalPrice}</span>
              <span className="text-xs font-normal text-slate-500">/mo</span>
            </div>
            <div className="p-2.5 rounded-xl bg-orange-50/80 border border-orange-200 text-xs space-y-1">
              <div className="flex items-center justify-between text-slate-500">
                <span>Original price:</span>
                <span className="line-through font-mono font-semibold">
                  {formattedOriginalLocalPrice} (${plan.priceUsd.toFixed(2)})
                </span>
              </div>
              <div className="flex items-center justify-between text-orange-700 font-bold">
                <span>Discount ({discount.discountPercent}% off):</span>
                <span className="font-mono">-${discount.discountAmount.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-orange-200 text-slate-900 font-extrabold">
                <span>Discounted total:</span>
                <span className="text-[#E87A24] font-mono">
                  {formattedLocalPrice} (${payableUsd.toFixed(2)})
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex items-baseline gap-1">
            {loadingQuote ? (
              <span className="h-8 w-28 animate-pulse rounded-md bg-slate-100" />
            ) : (
              <>
                <span className="text-3xl font-extrabold text-slate-900">{formattedLocalPrice}</span>
                <span className="text-xs font-normal text-slate-500">/mo</span>
              </>
            )}
          </div>
        )}

        <p className="mt-2 text-xs text-slate-500">{plan.tagline}</p>

        <ul className="mt-6 space-y-3 text-xs text-slate-600">
          {plan.features.map((f) => (
            <li key={f} className="flex items-start gap-2.5">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#E87A24]" />
              <span className="leading-snug">{f}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8">
        <Button
          className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-xs transition-all ${
            isCurrent
              ? "bg-slate-100 text-slate-500 cursor-default hover:bg-slate-100"
              : "bg-[#092C4C] hover:bg-[#00C3F7] hover:text-[#092C4C] text-white shadow-sm"
          }`}
          disabled={isCurrent || loadingQuote || discountLoading}
          onClick={() =>
            onProceedToPayment(
              plan.key as PlanKey,
              displayAmount,
              displayCurrency,
              plan.name,
              payableUsd,
              discount.applicable ? originalLocalAmount : undefined,
              discount.applicable ? discount.discountPercent : undefined,
            )
          }
        >
          {isCurrent ? (
            "Active Plan"
          ) : (
            <>
              Proceed to Payment
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
