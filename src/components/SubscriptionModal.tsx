import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, ShieldCheck, CreditCard, Loader2 } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { PLANS, plansForTier, type Tier } from "@/lib/pricing";
import { usePaystackCheckout } from "@/hooks/usePaystackCheckout";
import { useLiveSubscription, setSimulatedPlan } from "@/hooks/useLiveSubscription";
import { toast } from "sonner";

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
  oneTime,
}: SubscriptionModalProps) {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { payOneTime, busyOneTime, dialog } = usePaystackCheckout();
  const { activePlan } = useLiveSubscription();

  const plans =
    requiredTier && ["basic", "growth", "pro"].includes(requiredTier)
      ? plansForTier(requiredTier as Tier)
      : PLANS;

  const handlePlanSelect = () => {
    onOpenChange(false);
    navigate("/dashboard/subscription");
  };

  const handleTestUnlock = (tier: "basic" | "growth" | "pro") => {
    setSimulatedPlan(tier);
    toast.success(`Unlocked ${tier.toUpperCase()} plan! Feature access granted.`);
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto">
          <DialogHeader className="text-center">
            <DialogTitle className="display flex items-center justify-center gap-2 text-2xl font-bold">
              {t("upgrade_pro", "Upgrade Your Adesua Journey")}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-muted-foreground">
              {requiredTier
                ? `You need the ${requiredTier.toUpperCase()} plan to open this resource.`
                : "Unlock personalised learning, real-time feedback and comprehensive dashboards."}
            </DialogDescription>
          </DialogHeader>

          {oneTime && (
            <div className="mt-4 rounded-xl border border-[#E87A24] bg-orange-50/40 p-4 text-center">
              <h4 className="font-bold text-slate-900 text-sm">{oneTime.title}</h4>
              <p className="mt-1 text-xs text-muted-foreground">One-time purchase item</p>
              <Button
                className="action-bg mt-3 text-xs font-bold px-6"
                disabled={!!busyOneTime}
                onClick={() =>
                  payOneTime({
                    amountUsd: oneTime.priceUsd,
                    itemType: oneTime.itemType,
                    itemId: oneTime.itemId,
                    title: oneTime.title,
                  })
                }
              >
                {busyOneTime ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CreditCard className="mr-1.5 h-3.5 w-3.5" />
                )}
                Buy Book for ${oneTime.priceUsd.toFixed(2)}
              </Button>
            </div>
          )}

          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {plans.map((p) => {
              const isCurrent = activePlan === p.key;
              return (
                <div
                  key={p.key}
                  className={`relative flex flex-col justify-between rounded-2xl border bg-card p-5 transition-all ${
                    isCurrent ? "border-[#E87A24] ring-2 ring-[#E87A24]" : "border-slate-200"
                  }`}
                >
                  <div>
                    <h3 className="font-serif text-lg font-bold text-slate-900">{p.name}</h3>
                    <p className="mt-2 text-3xl font-extrabold text-slate-800">
                      ${p.priceUsd.toFixed(2)}
                      <span className="text-xs font-normal text-muted-foreground">/mo</span>
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{p.tagline}</p>
                    <ul className="mt-5 space-y-2 text-xs text-muted-foreground">
                      {p.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E87A24]" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 space-y-2">
                    <Button
                      className={`flex w-full items-center justify-center gap-1.5 py-2 text-xs font-bold ${
                        isCurrent
                          ? "cursor-default bg-slate-100 text-slate-500 hover:bg-slate-100"
                          : "bg-[#092C4C] text-white hover:bg-[#00C3F7] hover:text-[#092C4C]"
                      }`}
                      disabled={isCurrent}
                      onClick={handlePlanSelect}
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      {isCurrent ? "Active plan" : "View Subscription Plans"}
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-[11px] font-semibold text-[#5B3E96] hover:bg-purple-50"
                      onClick={() => handleTestUnlock(p.key as "basic" | "growth" | "pro")}
                    >
                      Test Unlock {p.name} Tier
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed bg-slate-50 p-3 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>
                Payments are processed on our payment partner's secure checkout. Your local currency and available payment methods are applied automatically.
              </span>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {dialog}
    </>
  );
}
