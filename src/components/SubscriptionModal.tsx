import { useState } from "react";
import { useApp } from "@/lib/store";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, ShieldCheck, CreditCard, Smartphone } from "lucide-react";
import { PaystackCheckoutModal } from "./PaystackCheckoutModal";
import { StripeCheckoutModal } from "./StripeCheckoutModal";
import { useLanguage } from "@/lib/i18n";

interface SubscriptionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requiredTier?: string;
  itemTitle?: string;
  oneTime?: { priceUsd: number; itemType: string; itemId: string; title: string } | null;
}

export function SubscriptionModal({
  open,
  onOpenChange,
  requiredTier,
}: SubscriptionModalProps) {
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId));
  const { t } = useLanguage();

  const [selectedPlanPaystack, setSelectedPlanPaystack] = useState<{
    key: "basic" | "growth" | "pro";
    name: string;
    usdPrice: number;
  } | null>(null);

  const [selectedPlanStripe, setSelectedPlanStripe] = useState<{
    key: "basic" | "growth" | "pro";
    name: string;
    usdPrice: number;
  } | null>(null);

  const plans = [
    {
      key: "basic" as const,
      name: "Basic",
      price: "$6.99",
      usdPrice: 6.99,
      features: [
        "Interactive study materials",
        "Aptitude & learning assessments",
        "Detailed progress dashboard",
      ],
    },
    {
      key: "growth" as const,
      name: "Growth",
      price: "$12.99",
      usdPrice: 12.99,
      features: [
        "Everything in Basic",
        "Dipa AI live study tutoring",
        "Curated scholarship alerts",
        "Comprehensive career pathways",
      ],
    },
    {
      key: "pro" as const,
      name: "Pro",
      price: "$19.99",
      usdPrice: 19.99,
      features: [
        "Everything in Growth",
        "Dipa expert portfolio reviews",
        "Priority premium school matching",
        "Direct systems priority support",
      ],
    },
  ] as const;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto">
          <DialogHeader className="text-center">
            <DialogTitle className="display text-2xl font-bold flex items-center justify-center gap-2">
              🚀 {t("upgrade_pro", "Upgrade Your Adesua Journey")}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground mt-1">
              {requiredTier
                ? `You need the ${requiredTier.toUpperCase()} tier to access this resource.`
                : "Unlock personalized learning, real-time feedback, and comprehensive dashboards."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-6 md:grid-cols-3 mt-6">
            {plans.map((p) => {
              const isCurrent = user?.plan === p.key;
              return (
                <div
                  key={p.key}
                  className={`relative flex flex-col justify-between p-5 rounded-2xl border bg-card transition-all ${
                    isCurrent ? "ring-2 ring-[#E87A24] border-[#E87A24]" : "border-slate-200"
                  }`}
                >
                  <div>
                    <h3 className="font-bold text-lg font-serif text-slate-900">{p.name}</h3>
                    <p className="text-3xl font-extrabold text-slate-800 mt-2">
                      {p.price}
                      <span className="text-xs font-normal text-muted-foreground">/mo</span>
                    </p>
                    <ul className="mt-5 space-y-2 text-xs text-muted-foreground">
                      {p.features.map((f, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check className="h-3.5 w-3.5 text-[#E87A24] shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 space-y-2">
                    <Button
                      className={`w-full font-bold text-xs py-2 flex items-center justify-center gap-1.5 ${
                        isCurrent
                          ? "bg-slate-100 text-slate-500 cursor-default"
                          : "bg-[#092C4C] hover:bg-[#00C3F7] text-white hover:text-[#092C4C]"
                      }`}
                      disabled={isCurrent}
                      onClick={() =>
                        setSelectedPlanPaystack({
                          key: p.key,
                          name: p.name,
                          usdPrice: p.usdPrice,
                        })
                      }
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      {isCurrent ? "Active Plan" : "Pay with Paystack"}
                    </Button>

                    {!isCurrent && (
                      <Button
                        className="w-full font-bold text-xs py-2 flex items-center justify-center gap-1.5 bg-[#635BFF] hover:bg-[#4B44C6] text-white"
                        onClick={() =>
                          setSelectedPlanStripe({
                            key: p.key,
                            name: p.name,
                            usdPrice: p.usdPrice,
                          })
                        }
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Pay with Stripe
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between text-[11px] text-muted-foreground bg-slate-50 border border-dashed rounded-xl p-3 gap-2">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Multi-Currency Merchant Gateways: <strong>Paystack</strong> (Mobile Money & Local Cards) and <strong>Stripe</strong> (Global Cards).</span>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {selectedPlanPaystack && (
        <PaystackCheckoutModal
          open={!!selectedPlanPaystack}
          onOpenChange={(v) => {
            if (!v) setSelectedPlanPaystack(null);
          }}
          planKey={selectedPlanPaystack.key}
          planName={selectedPlanPaystack.name}
          usdPrice={selectedPlanPaystack.usdPrice}
          onSuccess={() => onOpenChange(false)}
        />
      )}

      {selectedPlanStripe && (
        <StripeCheckoutModal
          open={!!selectedPlanStripe}
          onOpenChange={(v) => {
            if (!v) setSelectedPlanStripe(null);
          }}
          planKey={selectedPlanStripe.key}
          planName={selectedPlanStripe.name}
          usdPrice={selectedPlanStripe.usdPrice}
          onSuccess={() => onOpenChange(false)}
        />
      )}
    </>
  );
}
