import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Smartphone,
  CreditCard,
  Landmark,
  ShieldCheck,
  Loader2,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";
import sikasemLogo from "@/assets/sikasem-logo.png";
import { formatMoney } from "@/lib/pricing";
import { startCheckout, isBillableEmail } from "@/lib/paystack";
import { useApp } from "@/lib/store";
import { BillingEmailDialog } from "@/components/BillingEmailDialog";

export type PaymentMethod = "mobile_money" | "card" | "bank_transfer";

export default function SikasemCheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId));

  const planKey = searchParams.get("plan") || "basic";
  const amountStr = searchParams.get("amount") || "";
  const currency = searchParams.get("currency") || "GHS";
  const itemTitle = searchParams.get("title") || `Adesua ${planKey.charAt(0).toUpperCase() + planKey.slice(1)}`;
  const itemType = searchParams.get("itemType") || "plan";
  const itemId = searchParams.get("itemId") || undefined;

  const defaultUsd = planKey === "pro" ? 19.99 : planKey === "growth" ? 12.99 : 6.99;
  const amountUsdStr = searchParams.get("amountUsd");
  const amountUsd = amountUsdStr ? Number(amountUsdStr) : defaultUsd;
  const amountLocal = amountStr ? Number(amountStr) : (currency === "GHS" ? Math.ceil(amountUsd * 15) : amountUsd);

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("mobile_money");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailOpen, setEmailOpen] = useState(false);
  const [pendingMethod, setPendingMethod] = useState<PaymentMethod | null>(null);

  const formattedPrice = formatMoney(amountLocal, currency);

  const executeCheckout = async (method: PaymentMethod, emailOverride?: string) => {
    setBusy(true);
    setError(null);
    try {
      const emailToUse = emailOverride || (isBillableEmail(user?.email) ? user?.email! : undefined);

      const res = await startCheckout({
        plan: itemType === "plan" || !itemType ? planKey : undefined,
        amountUsd,
        itemType: itemType !== "plan" ? itemType : undefined,
        itemId,
        itemTitle,
        email: emailToUse,
        paymentMethod: method,
      });

      if (res?.authorization_url) {
        // Secure backend transaction authorization handoff
        window.location.href = res.authorization_url;
      } else {
        throw new Error("Could not initialize Paystack payment session.");
      }
    } catch (err) {
      setBusy(false);
      const msg = err instanceof Error ? err.message : "Checkout failed.";
      if (/email/i.test(msg)) {
        setPendingMethod(method);
        setEmailOpen(true);
        return;
      }
      setError(msg);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-center items-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-md bg-white text-slate-900 rounded-3xl shadow-2xl overflow-hidden border border-slate-100">
        {/* Royal Blue Top Bar Header */}
        <div className="bg-[#1D68F2] px-6 pt-6 pb-6 text-white relative">
          <button
            onClick={() => navigate("/dashboard/subscription")}
            className="flex items-center gap-1 text-xs font-semibold text-blue-100/90 hover:text-white mb-4 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Subscriptions
          </button>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 overflow-hidden rounded-2xl bg-white/10 p-1 shadow-inner backdrop-blur-md flex items-center justify-center border border-white/20">
                <img
                  src={sikasemLogo}
                  alt="Sikasɛm"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-1.5 font-sans">
                  SIKASƐM
                </h1>
                <p className="text-xs font-medium text-blue-100/90">
                  Complete your payment
                </p>
              </div>
            </div>
            <span className="rounded-full bg-blue-400/20 px-3 py-1 text-[11px] font-bold tracking-wide text-blue-100 border border-white/20">
              Paystack
            </span>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Order Summary Box */}
          <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Order Summary
            </span>
            <div className="flex items-baseline justify-between pt-1">
              <div>
                <p className="font-bold text-slate-900 text-lg">{itemTitle}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Subscription plan for Adesua
                </p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black text-[#1D68F2]">
                  {formattedPrice}
                </span>
                <span className="text-xs text-slate-500 block">/ month</span>
              </div>
            </div>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 flex items-start gap-3">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-bold">{error}</p>
                <button
                  onClick={() => setError(null)}
                  className="text-[11px] font-semibold text-rose-700 underline mt-1 block hover:text-rose-900"
                >
                  Try again
                </button>
              </div>
            </div>
          )}

          {/* Payment Methods Section */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-700 block tracking-tight">
              Select Payment Method
            </label>

            <div className="grid gap-3">
              {/* Mobile Money Option */}
              <button
                type="button"
                onClick={() => setSelectedMethod("mobile_money")}
                className={`flex items-center justify-between rounded-2xl border p-4 transition-all text-left ${
                  selectedMethod === "mobile_money"
                    ? "border-[#1D68F2] bg-blue-50/60 ring-2 ring-[#1D68F2]/20"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`p-2.5 rounded-xl ${
                      selectedMethod === "mobile_money"
                        ? "bg-[#1D68F2] text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <Smartphone className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Mobile Money
                    </p>
                    <p className="text-[11px] text-slate-500">
                      MTN, Telecel, AirtelTigo, M-Pesa
                    </p>
                  </div>
                </div>
                {selectedMethod === "mobile_money" && (
                  <CheckCircle2 className="h-5 w-5 text-[#1D68F2]" />
                )}
              </button>

              {/* Card Option */}
              <button
                type="button"
                onClick={() => setSelectedMethod("card")}
                className={`flex items-center justify-between rounded-2xl border p-4 transition-all text-left ${
                  selectedMethod === "card"
                    ? "border-[#1D68F2] bg-blue-50/60 ring-2 ring-[#1D68F2]/20"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`p-2.5 rounded-xl ${
                      selectedMethod === "card"
                        ? "bg-[#1D68F2] text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Debit / Credit Card
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Visa, Mastercard, Verve
                    </p>
                  </div>
                </div>
                {selectedMethod === "card" && (
                  <CheckCircle2 className="h-5 w-5 text-[#1D68F2]" />
                )}
              </button>

              {/* Bank Transfer Option */}
              <button
                type="button"
                onClick={() => setSelectedMethod("bank_transfer")}
                className={`flex items-center justify-between rounded-2xl border p-4 transition-all text-left ${
                  selectedMethod === "bank_transfer"
                    ? "border-[#1D68F2] bg-blue-50/60 ring-2 ring-[#1D68F2]/20"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`p-2.5 rounded-xl ${
                      selectedMethod === "bank_transfer"
                        ? "bg-[#1D68F2] text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <Landmark className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Bank Transfer
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Direct Bank / USSD Transfer
                    </p>
                  </div>
                </div>
                {selectedMethod === "bank_transfer" && (
                  <CheckCircle2 className="h-5 w-5 text-[#1D68F2]" />
                )}
              </button>
            </div>
          </div>

          {/* Primary Action Button */}
          <div className="pt-2">
            <Button
              onClick={() => executeCheckout(selectedMethod)}
              disabled={busy}
              className="w-full bg-[#1D68F2] hover:bg-[#1853C3] text-white font-bold py-4 rounded-2xl shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 text-sm"
            >
              {busy ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Connecting to Sikasɛm...
                </>
              ) : (
                <>
                  <img src={sikasemLogo} alt="" className="h-5 w-5 object-contain rounded" />
                  Pay {formattedPrice}
                </>
              )}
            </Button>
          </div>

          {/* Secure Payment Footer */}
          <div className="flex items-center justify-center gap-2 pt-2 text-[11px] text-slate-400 font-medium">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Encrypted & Secured by Sikasɛm & Paystack</span>
          </div>
        </div>
      </div>

      <BillingEmailDialog
        open={emailOpen}
        onOpenChange={setEmailOpen}
        defaultEmail={user?.email ?? ""}
        busy={busy}
        onConfirm={(email) => {
          setEmailOpen(false);
          if (pendingMethod) {
            const m = pendingMethod;
            setPendingMethod(null);
            void executeCheckout(m, email);
          }
        }}
      />
    </div>
  );
}
