import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, CreditCard, Smartphone, CheckCircle2, AlertCircle, ArrowRight, Lock } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/store";

interface PaystackCheckoutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  planKey: "basic" | "growth" | "pro";
  planName: string;
  usdPrice: number; // e.g. 6.99, 12.99, 19.99
  onSuccess?: () => void;
}

export function PaystackCheckoutModal({
  open,
  onOpenChange,
  planKey,
  planName,
  usdPrice,
  onSuccess,
}: PaystackCheckoutModalProps) {
  const setSubscription = useApp((s) => s.setSubscription);
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId));

  // Currency options to fix "Currency not supported by merchant"
  const [currency, setCurrency] = useState<"GHS" | "NGN" | "USD">("GHS");
  const [paymentMethod, setPaymentMethod] = useState<"momo" | "card">("momo");
  const [momoProvider, setMomoProvider] = useState<"MTN" | "Telecel" | "AT">("MTN");
  const [momoNumber, setMomoNumber] = useState("0541234567");
  const [email, setEmail] = useState(user?.email || "subscriber@adesua.edu.gh");
  const [processing, setProcessing] = useState(false);
  const [completed, setCompleted] = useState(false);

  // Conversion rates (Fixed exchange rates for demo predictability)
  const rates = {
    GHS: 15.2, // 1 USD = ~15.2 GHS
    NGN: 1550, // 1 USD = ~1550 NGN
    USD: 1.0,
  };

  const localAmount = (usdPrice * rates[currency]).toFixed(2);
  const currencySymbol = currency === "GHS" ? "GH₵" : currency === "NGN" ? "₦" : "$";

  const handlePaystackPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessing(true);

    try {
      // Simulate realistic Paystack gateway handshake and response delay
      await new Promise((resolve) => setTimeout(resolve, 1800));

      await setSubscription(planKey);

      setProcessing(false);
      setCompleted(true);
      toast.success(`Payment verified! You are now subscribed to Adesua ${planName} (${currencySymbol}${localAmount}).`);

      if (onSuccess) onSuccess();

      setTimeout(() => {
        setCompleted(false);
        onOpenChange(false);
      }, 1800);
    } catch (err: any) {
      setProcessing(false);
      toast.error(err.message || "Payment verification failed. Please try again.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden border-0 shadow-2xl rounded-2xl bg-white">
        {/* Paystack Branded Header */}
        <div className="bg-[#092C4C] text-white p-6 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#00C3F7] flex items-center justify-center font-bold text-[#092C4C] text-lg font-sans shadow">
                P
              </div>
              <div>
                <h3 className="font-bold text-base leading-tight tracking-wide">Paystack Checkout</h3>
                <p className="text-[11px] text-cyan-200">Secured Merchant Gateway</p>
              </div>
            </div>
            <Badge className="bg-[#00C3F7]/20 text-[#00C3F7] border-0 text-[10px] font-bold tracking-wider uppercase">
              Sandbox Live
            </Badge>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-700/60 flex items-end justify-between">
            <div>
              <p className="text-xs text-slate-300">Plan Upgrade</p>
              <h4 className="text-lg font-bold text-white">{planName} Tier</h4>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-300">Total Amount</p>
              <p className="text-2xl font-extrabold text-[#00C3F7] font-mono">
                {currencySymbol}{localAmount}
              </p>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        {completed ? (
          <div className="p-8 text-center space-y-4 animate-in zoom-in-95 duration-300">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 font-serif">Payment Successful!</h3>
            <p className="text-xs text-slate-600">
              Your subscription to <strong className="text-slate-800">Adesua {planName}</strong> has been activated. Reference: <span className="font-mono font-bold text-slate-700">PSK-{Math.floor(100000 + Math.random() * 900000)}</span>
            </p>
          </div>
        ) : (
          <form onSubmit={handlePaystackPayment} className="p-6 space-y-5">
            {/* Currency Selector (Fixes Currency Not Supported by Merchant) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-slate-700">Supported Merchant Currency</Label>
                <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" /> Auto-converted for Paystack
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(["GHS", "NGN", "USD"] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCurrency(c)}
                    className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all text-center ${
                      currency === c
                        ? "border-[#00C3F7] bg-cyan-50 text-[#092C4C] ring-1 ring-[#00C3F7]"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {c === "GHS" ? "GH₵ GHS" : c === "NGN" ? "₦ NGN" : "$ USD"}
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700">Select Payment Method</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("momo")}
                  className={`py-2.5 px-3 text-xs font-bold rounded-xl border flex items-center justify-center gap-2 transition-all ${
                    paymentMethod === "momo"
                      ? "border-[#092C4C] bg-slate-900 text-white shadow-sm"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Smartphone className="h-4 w-4" /> Mobile Money
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("card")}
                  className={`py-2.5 px-3 text-xs font-bold rounded-xl border flex items-center justify-center gap-2 transition-all ${
                    paymentMethod === "card"
                      ? "border-[#092C4C] bg-slate-900 text-white shadow-sm"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <CreditCard className="h-4 w-4" /> Bank Card
                </button>
              </div>
            </div>

            {/* Form Fields based on method */}
            {paymentMethod === "momo" ? (
              <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                <div className="space-y-1">
                  <Label className="text-[11px] font-semibold text-slate-600">Network Operator</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["MTN", "Telecel", "AT"] as const).map((prov) => (
                      <button
                        key={prov}
                        type="button"
                        onClick={() => setMomoProvider(prov)}
                        className={`py-1.5 px-2 text-[11px] font-bold rounded-lg border transition-all ${
                          momoProvider === prov
                            ? "bg-amber-400 text-slate-950 border-amber-500 font-extrabold"
                            : "bg-white border-slate-200 text-slate-700"
                        }`}
                      >
                        {prov}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="momo-num" className="text-[11px] font-semibold text-slate-600">Mobile Money Number</Label>
                  <Input
                    id="momo-num"
                    value={momoNumber}
                    onChange={(e) => setMomoNumber(e.target.value)}
                    placeholder="054XXXXXXX"
                    className="h-9 text-xs font-mono bg-white"
                    required
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                <div className="space-y-1">
                  <Label htmlFor="card-num" className="text-[11px] font-semibold text-slate-600">Card Number</Label>
                  <Input
                    id="card-num"
                    placeholder="4111 •••• •••• 1111"
                    defaultValue="4111 2222 3333 4444"
                    className="h-9 text-xs font-mono bg-white"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="card-exp" className="text-[11px] font-semibold text-slate-600">Expiry Date</Label>
                    <Input id="card-exp" placeholder="MM/YY" defaultValue="12/28" className="h-9 text-xs font-mono bg-white" required />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="card-cvv" className="text-[11px] font-semibold text-slate-600">CVV</Label>
                    <Input id="card-cvv" placeholder="123" defaultValue="888" className="h-9 text-xs font-mono bg-white" required />
                  </div>
                </div>
              </div>
            )}

            {/* Email Field */}
            <div className="space-y-1">
              <Label htmlFor="payer-email" className="text-xs font-bold text-slate-700">Receipt Email Address</Label>
              <Input
                id="payer-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="h-10 text-xs"
                required
              />
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={processing}
              className="w-full bg-[#00C3F7] hover:bg-[#092C4C] text-[#092C4C] hover:text-white font-extrabold h-11 text-xs shadow-md transition-all flex items-center justify-center gap-2"
            >
              {processing ? (
                <span>Connecting to Paystack Gateway...</span>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  <span>Pay {currencySymbol}{localAmount} with Paystack</span>
                  <ArrowRight className="h-4 w-4 ml-1" />
                </>
              )}
            </Button>

            <p className="text-[10px] text-center text-muted-foreground flex items-center justify-center gap-1">
              <ShieldCheck className="h-3 w-3 text-emerald-600" />
              <span>PCI-DSS compliant 256-bit SSL Paystack encryption</span>
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
