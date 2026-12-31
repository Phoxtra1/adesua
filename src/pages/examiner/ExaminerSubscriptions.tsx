import React, { useEffect, useState } from "react";
import { useApp } from "@/lib/store";
import { useExaminer } from "@/lib/examinerStore";
import { usePaymentCheckout } from "@/hooks/usePaymentCheckout";
import { useDiscount } from "@/hooks/useDiscount";
import { getQuote, Quote } from "@/lib/paystack";
import { formatMoney } from "@/lib/pricing";
import { ExaminerLayout } from "@/components/examiner/ExaminerLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CreditCard,
  CheckCircle2,
  Sparkles,
  Loader2,
  Tag,
  ArrowRight,
} from "lucide-react";

export default function ExaminerSubscriptions() {
  const testMode = useApp((s) => s.settings.testMode);
  const currentOrg = useExaminer((s) => s.currentOrganization);
  const currentSub = useExaminer((s) => s.currentSubscription);
  const currentExaminer = useExaminer((s) => s.currentExaminer);
  const updateOrganizationSubscription = useExaminer((s) => s.updateOrganizationSubscription);

  const [quote, setQuote] = useState<Quote | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(true);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const q = await getQuote(0);
        if (mounted) setQuote(q);
      } catch (err) {
        console.error("Failed to load FX quote for Examiner:", err);
      } finally {
        if (mounted) setLoadingQuote(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const { initiatePayment, dialog: checkoutDialog } = usePaymentCheckout({
    onSuccess: (ref, target) => {
      if (currentOrg && target?.itemId?.startsWith("EXAMINER_SUB_")) {
        const plan = target.itemId.includes("PREMIUM") ? "term_premium" : "term_standard";
        updateOrganizationSubscription(currentOrg.id, plan, ref, 4);
      }
    },
  });

  const currency = quote?.currency ?? "GHS";
  const rate = quote?.rate ?? (currency === "GHS" ? 15 : 1);

  // Base canonical backend USD prices
  const STANDARD_USD = 150;
  const PREMIUM_USD = 300;

  const isRenewal = currentSub?.status === "active";

  const { evaluation: standardDiscount } = useDiscount({
    product: "EXAMINER",
    originalPrice: STANDARD_USD,
    organizationId: currentOrg?.id,
    isRenewal,
  });

  const { evaluation: premiumDiscount } = useDiscount({
    product: "EXAMINER",
    originalPrice: PREMIUM_USD,
    organizationId: currentOrg?.id,
    isRenewal,
  });

  // Dynamic local currency conversion for Standard Original Price
  const standardOriginalLocal = quote?.rate
    ? currency === "NGN" || currency === "KES"
      ? Math.ceil(STANDARD_USD * rate)
      : Math.ceil(STANDARD_USD * rate * 100) / 100
    : Math.ceil(STANDARD_USD * (currency === "GHS" ? 15 : 1));
  const standardOriginalFormatted = formatMoney(standardOriginalLocal, currency);

  // Dynamic local currency conversion for Standard
  const standardUsdPayable = standardDiscount.applicable ? standardDiscount.finalAmount : STANDARD_USD;
  const standardLocal = quote?.rate
    ? currency === "NGN" || currency === "KES"
      ? Math.ceil(standardUsdPayable * rate)
      : Math.ceil(standardUsdPayable * rate * 100) / 100
    : Math.ceil(standardUsdPayable * (currency === "GHS" ? 15 : 1));

  // Dynamic local currency conversion for Premium Original Price
  const premiumOriginalLocal = quote?.rate
    ? currency === "NGN" || currency === "KES"
      ? Math.ceil(PREMIUM_USD * rate)
      : Math.ceil(PREMIUM_USD * rate * 100) / 100
    : Math.ceil(PREMIUM_USD * (currency === "GHS" ? 15 : 1));
  const premiumOriginalFormatted = formatMoney(premiumOriginalLocal, currency);

  // Dynamic local currency conversion for Premium
  const premiumUsdPayable = premiumDiscount.applicable ? premiumDiscount.finalAmount : PREMIUM_USD;
  const premiumLocal = quote?.rate
    ? currency === "NGN" || currency === "KES"
      ? Math.ceil(premiumUsdPayable * rate)
      : Math.ceil(premiumUsdPayable * rate * 100) / 100
    : Math.ceil(premiumUsdPayable * (currency === "GHS" ? 15 : 1));

  const standardFormatted = formatMoney(standardLocal, currency);
  const premiumFormatted = formatMoney(premiumLocal, currency);

  const handleProceedToPayment = (plan: "term_standard" | "term_premium", priceUsd: number, localAmount: number) => {
    const orgId = currentOrg?.id || currentExaminer?.organizationId || "ORG-SYSTEM";

    initiatePayment({
      amountUsd: priceUsd,
      amountLocal: localAmount,
      currency,
      itemType: "examiner_sub",
      itemId: `EXAMINER_SUB_${plan.toUpperCase()}`,
      organizationId: orgId,
      title: `Examiner ${plan === "term_premium" ? "Term Premium Enterprise" : "Term Standard"} Subscription`,
      subtitle: "1 Academic Term Subscription",
    });
  };

  return (
    <ExaminerLayout
      title="School Organization Term Subscriptions"
      subtitle="Term & Semester billing via Card (Stripe) or Mobile Money (Paystack)"
    >
      <div className="max-w-4xl mx-auto space-y-6 text-left">
        {testMode && (
          <div className="p-4 rounded-2xl bg-purple-100 border border-purple-300 text-purple-900 flex items-center gap-3 text-left shadow-sm">
            <Sparkles className="h-5 w-5 text-[#5B3E96] shrink-0" />
            <div>
              <h4 className="font-bold text-xs">🧪 Test Mode Enabled Platform-Wide</h4>
              <p className="text-[11px] text-purple-800">
                All term subscriptions, scanning queues, and marking tools are fully unlocked for evaluation without requiring billing.
              </p>
            </div>
          </div>
        )}

        {/* Current Active Subscription Info Card */}
        <div className="rounded-3xl border-2 border-slate-900 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#5B3E96] text-white">
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Current School Subscription
                </span>
                <h3 className="font-serif text-lg font-bold text-slate-900">
                  {currentOrg?.name || "School Organization"}
                </h3>
              </div>
            </div>

            {(() => {
              const now = new Date();
              const subEnd = currentOrg?.subscriptionEnd
                ? new Date(currentOrg.subscriptionEnd)
                : currentSub?.periodEnd
                ? new Date(currentSub.periodEnd)
                : null;
              const isExpired = subEnd ? now >= subEnd : false;
              const hasSubRecord = Boolean(
                currentSub ||
                  (currentOrg?.subscriptionStatus &&
                    (currentOrg.subscriptionStatus as string) !== "none" &&
                    currentOrg.subscriptionStatus !== "pending")
              );
              const effectiveStatus = testMode
                ? "TEST MODE ACCESS"
                : !hasSubRecord
                ? "NO ACTIVE PLAN"
                : isExpired
                ? "EXPIRED"
                : currentSub?.status?.toUpperCase() || currentOrg?.subscriptionStatus?.toUpperCase() || "PENDING";

              return (
                <Badge
                  className={
                    effectiveStatus === "ACTIVE"
                      ? "bg-emerald-100 text-emerald-800 border-none font-bold text-xs px-3 py-1"
                      : effectiveStatus === "EXPIRED"
                      ? "bg-rose-100 text-rose-800 border-none font-bold text-xs px-3 py-1"
                      : "bg-amber-100 text-amber-800 border-none font-bold text-xs px-3 py-1"
                  }
                >
                  STATUS: {effectiveStatus}
                </Badge>
              );
            })()}
          </div>

          {currentSub || currentOrg?.subscriptionStatus === "active" ? (
            <div className="grid gap-4 sm:grid-cols-3 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Subscribed Plan</span>
                <span className="font-bold text-slate-900 capitalize text-sm block">
                  {(currentSub?.plan || currentOrg?.subscriptionPlan || "Term Standard").replace("_", " ")}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Term Coverage Period</span>
                <span className="font-medium text-slate-800 block">
                  {currentSub?.periodStart
                    ? new Date(currentSub.periodStart).toLocaleDateString()
                    : currentOrg?.subscriptionStart
                    ? new Date(currentOrg.subscriptionStart).toLocaleDateString()
                    : "N/A"}{" "}
                  —{" "}
                  {currentSub?.periodEnd
                    ? new Date(currentSub.periodEnd).toLocaleDateString()
                    : currentOrg?.subscriptionEnd
                    ? new Date(currentOrg.subscriptionEnd).toLocaleDateString()
                    : "N/A"}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Payment Reference</span>
                <span className="font-mono text-purple-700 font-bold block truncate">
                  {currentSub?.paymentRef || "N/A"}
                </span>
              </div>
            </div>
          ) : testMode ? (
            <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-xs space-y-1">
              <span className="font-bold text-purple-900 block">Test Mode Access Active</span>
              <p className="text-purple-800">
                Subscription paywalls are bypassed. You can use the examination tools without purchasing a term plan.
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 text-xs space-y-1">
              <span className="font-bold text-amber-900 block">No Active School Subscription</span>
              <p className="text-amber-800">
                Your school account currently has no active term subscription. Select a term plan below to unlock full operational examination tools, scanning, and marking queues.
              </p>
            </div>
          )}
        </div>

        {!testMode && (
          <>
        {/* Available Term Billing Plans */}
        <div className="grid gap-6 sm:grid-cols-2">
          {/* Term Standard */}
          <div className="rounded-3xl border bg-white p-6 shadow-sm space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Badge className="bg-purple-100 text-[#5B3E96] border-none text-[10px] font-bold">
                  1 ACADEMIC TERM (~4 MONTHS)
                </Badge>
                {standardDiscount.applicable && (
                  <Badge className="bg-emerald-600 text-white border-none text-[10px] font-bold flex items-center gap-1">
                    <Tag className="h-3 w-3" />
                    {standardDiscount.discountPercent}% OFF
                  </Badge>
                )}
              </div>

              <h3 className="font-serif text-xl font-bold text-slate-900">Term Standard</h3>

              {/* Price Breakdown Display */}
              {standardDiscount.applicable ? (
                <div className="p-3 rounded-2xl bg-purple-50 border border-purple-200 text-xs space-y-1">
                  <div className="flex items-center justify-between text-slate-500">
                    <span>Original price:</span>
                    <span className="line-through font-mono font-bold">{standardOriginalFormatted}</span>
                  </div>
                  <div className="flex items-center justify-between text-purple-700 font-bold">
                    <span>Discount:</span>
                    <span>{standardDiscount.discountPercent}%</span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-purple-200 text-slate-900 font-extrabold text-sm">
                    <span>You pay:</span>
                    <span className="text-[#5B3E96] font-mono">{standardFormatted}</span>
                  </div>
                </div>
              ) : (
                <div className="text-3xl font-extrabold font-mono text-slate-900 flex items-baseline gap-1">
                  {loadingQuote ? (
                    <span className="text-xl font-bold text-slate-300 animate-pulse">Calculated rate...</span>
                  ) : (
                    <>
                      <span>{standardFormatted}</span>
                      <span className="text-xs font-normal text-slate-500">/ term</span>
                    </>
                  )}
                </div>
              )}

              <p className="text-xs text-slate-600">
                Full operational access for 1 academic term. Includes up to 15 invited teachers and mobile camera scanning.
              </p>

              <div className="space-y-2 pt-2 text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Unlimited Examinations & Question Rubrics</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Mobile Phone Camera & QR Identification</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>DIPA-Matched Marking Engine & Override</span>
                </div>
              </div>
            </div>

            <Button
              disabled={loadingQuote}
              className="w-full bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs py-4 rounded-xl shadow-md"
              onClick={() => handleProceedToPayment("term_standard", standardUsdPayable, standardLocal)}
            >
              {loadingQuote ? (
                <Loader2 className="h-4 w-4 animate-spin mx-auto" />
              ) : (
                "Proceed to Payment"
              )}
            </Button>
          </div>

          {/* Term Premium */}
          <div className="rounded-3xl border-2 border-purple-300 bg-gradient-to-br from-purple-50/50 to-indigo-50/30 p-6 shadow-md space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Badge className="bg-[#5B3E96] text-white border-none text-[10px] font-bold">
                  ✨ PREMIUM TERM UNLIMITED
                </Badge>
                {premiumDiscount.applicable && (
                  <Badge className="bg-emerald-600 text-white border-none text-[10px] font-bold flex items-center gap-1">
                    <Tag className="h-3 w-3" />
                    {premiumDiscount.discountPercent}% OFF
                  </Badge>
                )}
              </div>

              <h3 className="font-serif text-xl font-bold text-slate-900">Term Premium Enterprise</h3>

              {/* Price Breakdown Display */}
              {premiumDiscount.applicable ? (
                <div className="p-3 rounded-2xl bg-purple-50/80 border border-purple-200 text-xs space-y-1">
                  <div className="flex items-center justify-between text-slate-500">
                    <span>Original price:</span>
                    <span className="line-through font-mono font-bold">{premiumOriginalFormatted}</span>
                  </div>
                  <div className="flex items-center justify-between text-purple-700 font-bold">
                    <span>Discount:</span>
                    <span>{premiumDiscount.discountPercent}%</span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-purple-200 text-slate-900 font-extrabold text-sm">
                    <span>You pay:</span>
                    <span className="text-[#5B3E96] font-mono">{premiumFormatted}</span>
                  </div>
                </div>
              ) : (
                <div className="text-3xl font-extrabold font-mono text-[#5B3E96] flex items-baseline gap-1">
                  {loadingQuote ? (
                    <span className="text-xl font-bold text-slate-300 animate-pulse">Calculated rate...</span>
                  ) : (
                    <>
                      <span>{premiumFormatted}</span>
                      <span className="text-xs font-normal text-slate-500">/ term</span>
                    </>
                  )}
                </div>
              )}

              <p className="text-xs text-slate-600">
                Full high-volume operational access for 1 academic term. Unlimited teachers, batch PDF scanning, and senior moderation.
              </p>

              <div className="space-y-2 pt-2 text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <CheckCircle2 className="h-4 w-4 text-[#5B3E96] shrink-0" />
                  <span>Unlimited Invited Teachers & Examiners</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <CheckCircle2 className="h-4 w-4 text-[#5B3E96] shrink-0" />
                  <span>High-Volume Batch PDF & Image Processing</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <CheckCircle2 className="h-4 w-4 text-[#5B3E96] shrink-0" />
                  <span>Senior Moderation & Priority DIPA Speed</span>
                </div>
              </div>
            </div>

            <Button
              disabled={loadingQuote}
              className="w-full bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs py-4 rounded-xl shadow-md"
              onClick={() => handleProceedToPayment("term_premium", premiumUsdPayable, premiumLocal)}
            >
              {loadingQuote ? (
                <Loader2 className="h-4 w-4 animate-spin mx-auto" />
              ) : (
                "Proceed to Payment"
              )}
            </Button>
          </div>
        </div>
          </>
        )}
      </div>

      {checkoutDialog}
    </ExaminerLayout>
  );
}
