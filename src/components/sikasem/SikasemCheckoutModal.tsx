import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Smartphone,
  CreditCard,
  Landmark,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";
import sikasemLogo from "@/assets/sikasem-logo.png";
import { formatMoney } from "@/lib/pricing";

export type PaymentMethod = "mobile_money" | "card" | "bank_transfer";

export interface SikasemCheckoutProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  amountLocal: number;
  currency: string;
  amountUsd?: number;
  periodUnit?: string;
  busy?: boolean;
  verifying?: boolean;
  error?: string | null;
  onPay: (method: PaymentMethod) => Promise<void>;
  onPayDirectly?: () => void;
  onClearError?: () => void;
}

export function SikasemCheckoutModal({
  open,
  onOpenChange,
  title,
  subtitle,
  amountLocal,
  currency,
  periodUnit = "/ month",
  busy = false,
  verifying = false,
  error = null,
  onPay,
  onPayDirectly,
  onClearError,
}: SikasemCheckoutProps) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("mobile_money");

  const formattedPrice = formatMoney(amountLocal, currency);

  const handleProceed = async () => {
    if (busy || verifying) return;
    await onPay(selectedMethod);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl border border-slate-100 bg-white p-0 shadow-2xl overflow-hidden sm:max-w-md">
        {/* Royal Blue Top Bar Header */}
        <div className="bg-[#1D68F2] px-6 pt-6 pb-5 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 overflow-hidden rounded-xl bg-white/10 p-1 shadow-inner backdrop-blur-md flex items-center justify-center">
                <img
                  src={sikasemLogo}
                  alt="Sikasɛm"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-1.5 font-sans">
                  SIKASƐM
                </h2>
                <p className="text-xs font-medium text-blue-100/90">
                  Complete your payment
                </p>
              </div>
            </div>
            <div className="rounded-full bg-blue-500/20 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-blue-100 border border-white/15">
              Paystack Engine
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Order Summary Box */}
          <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100 space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Order Summary
            </span>
            <div className="flex items-baseline justify-between pt-0.5">
              <div>
                <p className="font-bold text-slate-900 text-base">{title}</p>
                {subtitle && (
                  <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
                )}
              </div>
              <div className="text-right">
                <span className="text-xl font-extrabold text-[#1D68F2]">
                  {formattedPrice}
                </span>
                <span className="text-xs text-slate-500 block">{periodUnit}</span>
              </div>
            </div>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold">{error}</p>
                {onClearError && (
                  <button
                    onClick={onClearError}
                    className="text-[11px] font-semibold text-rose-700 underline mt-1 block hover:text-rose-900"
                  >
                    Try again
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Verifying State Overlay */}
          {verifying ? (
            <div className="py-8 text-center space-y-3">
              <Loader2 className="h-10 w-10 animate-spin text-[#1D68F2] mx-auto" />
              <div>
                <h4 className="font-bold text-slate-900 text-sm">
                  Verifying Payment...
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Please hold on while Sikasɛm securely verifies your transaction.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Payment Methods Section */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-700 block tracking-tight">
                  Select Payment Method
                </label>

                <div className="grid gap-2.5">
                  {/* Mobile Money Option */}
                  <button
                    type="button"
                    onClick={() => setSelectedMethod("mobile_money")}
                    className={`flex items-center justify-between rounded-xl border p-3.5 transition-all text-left ${
                      selectedMethod === "mobile_money"
                        ? "border-[#1D68F2] bg-blue-50/50 ring-2 ring-[#1D68F2]/20"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-2 rounded-lg ${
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
                    className={`flex items-center justify-between rounded-xl border p-3.5 transition-all text-left ${
                      selectedMethod === "card"
                        ? "border-[#1D68F2] bg-blue-50/50 ring-2 ring-[#1D68F2]/20"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-2 rounded-lg ${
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
                    className={`flex items-center justify-between rounded-xl border p-3.5 transition-all text-left ${
                      selectedMethod === "bank_transfer"
                        ? "border-[#1D68F2] bg-blue-50/50 ring-2 ring-[#1D68F2]/20"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-2 rounded-lg ${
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

              {/* Action Button */}
              <div className="pt-2 space-y-2">
                <Button
                  onClick={handleProceed}
                  disabled={busy}
                  className="w-full bg-[#1D68F2] hover:bg-[#1853C3] text-white font-bold py-3.5 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-sm"
                >
                  {busy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Processing Sikasɛm Checkout...
                    </>
                  ) : (
                    <>Pay {formattedPrice}</>
                  )}
                </Button>
                {onPayDirectly && (
                  <Button
                    variant="outline"
                    onClick={onPayDirectly}
                    disabled={busy}
                    className="w-full border-slate-300 text-slate-700 hover:bg-slate-50 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
                  >
                    Or Pay Directly with Paystack →
                  </Button>
                )}
              </div>
            </>
          )}

          {/* Secure Payment Footer */}
          <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-slate-400 font-medium">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Encrypted & Secured by Sikasɛm</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
