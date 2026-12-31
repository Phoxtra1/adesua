import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Smartphone, CreditCard, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import sikasemLogo from "@/assets/sikasem-logo.png";
import { formatMoney } from "@/lib/pricing";

export type SikasemMethod = "card" | "mobile_money";

export interface SikasemPaymentMethodProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productName: string;
  amountLocal: number;
  originalAmountLocal?: number;
  discountPercent?: number;
  currency: string;
  busy?: boolean;
  error?: string | null;
  onSelectMethod: (method: SikasemMethod) => void;
}

export function SikasemPaymentMethod({
  open,
  onOpenChange,
  productName,
  amountLocal,
  originalAmountLocal,
  discountPercent,
  currency,
  busy = false,
  error = null,
  onSelectMethod,
}: SikasemPaymentMethodProps) {
  const [selectedMethod, setSelectedMethod] = useState<SikasemMethod>("card");

  const formattedPrice = formatMoney(amountLocal, currency);
  const hasDiscount =
    typeof discountPercent === "number" &&
    discountPercent > 0 &&
    typeof originalAmountLocal === "number" &&
    originalAmountLocal > amountLocal;
  const formattedOriginalPrice = hasDiscount
    ? formatMoney(originalAmountLocal!, currency)
    : null;

  const handleContinue = () => {
    if (busy) return;
    onSelectMethod(selectedMethod);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl border border-slate-100 bg-white p-0 shadow-2xl overflow-hidden sm:max-w-md">
        {/* Sikasɛm Header */}
        <div className="bg-[#1D68F2] px-6 pt-5 pb-4 text-white">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 overflow-hidden rounded-xl bg-white/10 p-1 shadow-inner backdrop-blur-md flex items-center justify-center shrink-0">
              <img
                src={sikasemLogo}
                alt="Sikasɛm"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-white font-sans">
                SIKASƐM
              </h2>
              <p className="text-xs text-blue-100/90 font-medium">
                Payment Method Selector
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Product & Amount Summary */}
          <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Payment
              </span>
              <p className="font-bold text-slate-900 text-sm mt-0.5">{productName}</p>
            </div>
            <div className="text-right">
              {hasDiscount && formattedOriginalPrice && (
                <div className="flex items-center justify-end gap-1.5 mb-0.5">
                  <span className="text-[11px] font-semibold line-through text-slate-400">
                    {formattedOriginalPrice}
                  </span>
                  <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    -{discountPercent}%
                  </span>
                </div>
              )}
              <span className="text-lg font-extrabold text-[#1D68F2]">
                {formattedPrice}
              </span>
            </div>
          </div>

          {/* Error Alert if any */}
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
              <p className="font-medium">{error}</p>
            </div>
          )}

          {/* Payment Method Selector */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-700 block tracking-tight">
              Choose Payment Method
            </label>

            <div className="grid gap-2.5">
              {/* Card Option (Stripe) */}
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
                    <p className="text-xs font-bold text-slate-900">Card</p>
                    <p className="text-[11px] text-slate-500">
                      Secure payment with Stripe
                    </p>
                  </div>
                </div>
                {selectedMethod === "card" && (
                  <CheckCircle2 className="h-5 w-5 text-[#1D68F2]" />
                )}
              </button>

              {/* Mobile Money Option (Paystack) */}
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
                      Pay with Mobile Money through Paystack
                    </p>
                  </div>
                </div>
                {selectedMethod === "mobile_money" && (
                  <CheckCircle2 className="h-5 w-5 text-[#1D68F2]" />
                )}
              </button>
            </div>
          </div>

          {/* Continue Button */}
          <div className="pt-2">
            <Button
              onClick={handleContinue}
              disabled={busy}
              className="w-full bg-[#1D68F2] hover:bg-[#1853C3] text-white font-bold py-3.5 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-sm"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Redirecting...
                </>
              ) : (
                "Continue to Payment"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
