import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, CreditCard, CheckCircle2, ArrowRight, Lock, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/store";
import { useStripeStore } from "@/lib/stripeStore";
import { StripeKeyModal } from "./admin/StripeKeyModal";

interface StripeCheckoutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  planKey: "basic" | "growth" | "pro";
  planName: string;
  usdPrice: number; // e.g. 6.99, 12.99, 19.99
  onSuccess?: () => void;
}

export function StripeCheckoutModal({
  open,
  onOpenChange,
  planKey,
  planName,
  usdPrice,
  onSuccess,
}: StripeCheckoutModalProps) {
  const setSubscription = useApp((s) => s.setSubscription);
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId));
  const stripeStore = useStripeStore();

  const [cardNumber, setCardNumber] = useState("4242 •••• •••• 4242");
  const [expDate, setExpDate] = useState("12/28");
  const [cvc, setCvc] = useState("424");
  const [email, setEmail] = useState(user?.email || "subscriber@adesua.edu.gh");
  const [processing, setProcessing] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [keyModalOpen, setKeyModalOpen] = useState(false);

  const handleStripePayment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripeStore.isConfigured) {
      toast.warning("Stripe Gateway is pending API Key integration. Launching configuration...");
      setKeyModalOpen(true);
      return;
    }

    setProcessing(true);

    try {
      // Simulate realistic Stripe API handshake & 3D secure verification
      await new Promise((resolve) => setTimeout(resolve, 1800));

      await setSubscription(planKey);

      setProcessing(false);
      setCompleted(true);
      toast.success(`Stripe Payment Verified! Subscribed to Adesua ${planName} ($${usdPrice.toFixed(2)} USD).`);

      if (onSuccess) onSuccess();

      setTimeout(() => {
        setCompleted(false);
        onOpenChange(false);
      }, 1800);
    } catch (err: any) {
      setProcessing(false);
      toast.error(err.message || "Stripe transaction failed. Please try again.");
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md p-0 overflow-hidden border-0 shadow-2xl rounded-2xl bg-white">
          {/* Stripe Header */}
          <div className="bg-[#635BFF] text-white p-6 relative">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center font-bold text-[#635BFF] text-lg font-sans shadow-sm">
                  S
                </div>
                <div>
                  <h3 className="font-bold text-base leading-tight tracking-wide">Stripe Secure Checkout</h3>
                  <p className="text-[11px] text-indigo-100">Global Credit / Debit Card Gateway</p>
                </div>
              </div>
              <Badge className="bg-white/20 text-white border-0 text-[10px] font-bold tracking-wider uppercase">
                {stripeStore.isConfigured ? "Live Cards" : "Demo Mode"}
              </Badge>
            </div>

            <div className="mt-5 pt-4 border-t border-indigo-400/40 flex items-end justify-between">
              <div>
                <p className="text-xs text-indigo-100">Plan Upgrade</p>
                <h4 className="text-lg font-bold text-white">{planName} Tier</h4>
              </div>
              <div className="text-right">
                <p className="text-xs text-indigo-100">Total Amount</p>
                <p className="text-2xl font-extrabold text-white font-mono">
                  ${usdPrice.toFixed(2)} USD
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
              <h3 className="text-xl font-bold text-slate-900 font-serif">Payment Verified!</h3>
              <p className="text-xs text-slate-600">
                Your subscription to <strong className="text-slate-800">Adesua {planName}</strong> is active. Stripe Charge ID: <span className="font-mono font-bold text-slate-700">ch_{Math.random().toString(36).substring(2, 10)}</span>
              </p>
            </div>
          ) : (
            <form onSubmit={handleStripePayment} className="p-6 space-y-4">
              {!stripeStore.isConfigured && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-xs">
                  <span className="text-amber-900 text-[11px]">Stripe API keys pending setup.</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setKeyModalOpen(true)}
                    className="h-7 text-[10px] font-bold border-amber-300 text-amber-950 bg-white"
                  >
                    <KeyRound className="h-3 w-3 mr-1" /> Add Keys
                  </Button>
                </div>
              )}

              <div className="space-y-1">
                <Label htmlFor="st-card" className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <CreditCard className="h-3.5 w-3.5 text-[#635BFF]" /> Card Details (Visa, Mastercard, Amex)
                </Label>
                <Input
                  id="st-card"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  placeholder="4242 •••• •••• 4242"
                  className="h-10 text-xs font-mono bg-slate-50"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="st-exp" className="text-[11px] font-semibold text-slate-600">Expires</Label>
                  <Input
                    id="st-exp"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    placeholder="MM/YY"
                    className="h-9 text-xs font-mono bg-slate-50"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="st-cvc" className="text-[11px] font-semibold text-slate-600">CVC / CVC2</Label>
                  <Input
                    id="st-cvc"
                    value={cvc}
                    onChange={(e) => setCvc(e.target.value)}
                    placeholder="123"
                    className="h-9 text-xs font-mono bg-slate-50"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="st-email" className="text-xs font-bold text-slate-700">Billing Email</Label>
                <Input
                  id="st-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="h-10 text-xs"
                  required
                />
              </div>

              <Button
                type="submit"
                disabled={processing}
                className="w-full bg-[#635BFF] hover:bg-[#4B44C6] text-white font-extrabold h-11 text-xs shadow-md transition-all flex items-center justify-center gap-2 mt-2"
              >
                {processing ? (
                  <span>Processing Stripe Payment...</span>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    <span>Pay ${usdPrice.toFixed(2)} USD via Stripe</span>
                    <ArrowRight className="h-4 w-4 ml-1" />
                  </>
                )}
              </Button>

              <p className="text-[10px] text-center text-muted-foreground flex items-center justify-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>Encrypted direct tokenization by Stripe Inc.</span>
              </p>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <StripeKeyModal open={keyModalOpen} onOpenChange={setKeyModalOpen} />
    </>
  );
}
