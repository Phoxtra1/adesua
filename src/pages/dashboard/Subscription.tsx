import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, CreditCard, Loader2 } from "lucide-react";
import { PLANS } from "@/lib/pricing";
import { usePaystackCheckout } from "@/hooks/usePaystackCheckout";
import { useLiveSubscription } from "@/hooks/useLiveSubscription";

export default function UserSubscription() {
  const { pay, busyPlan, dialog } = usePaystackCheckout();
  const { activePlan } = useLiveSubscription();

  return (
    <UserLayout activeKey="subscription">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-[#0F172A]">Subscription Plans</h1>
        <p className="mt-1 text-sm text-muted-foreground">Choose a plan to continue learning.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {PLANS.map((p) => {
          const isCurrent = activePlan === p.key;
          const busy = busyPlan === p.key;
          return (
            <div
              key={p.key}
              className={`relative flex flex-col justify-between rounded-2xl border bg-card p-6 ${
                isCurrent ? "border-[#5B3E96] ring-2 ring-[#5B3E96]" : "border-slate-200"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg font-bold text-slate-900">{p.name} Plan</h3>
                  {isCurrent && (
                    <Badge className="bg-[#5B3E96] text-white text-[10px] uppercase font-bold">Current</Badge>
                  )}
                </div>
                <p className="mt-2 text-3xl font-extrabold text-slate-800">
                  ${p.priceUsd.toFixed(2)}
                  <span className="text-xs font-normal text-muted-foreground">/mo</span>
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">{p.tagline}</p>
                <ul className="mt-5 space-y-2.5 text-xs text-muted-foreground">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E87A24]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                className={`mt-6 flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold ${
                  isCurrent
                    ? "cursor-default bg-slate-100 text-slate-500 hover:bg-slate-100"
                    : "bg-[#092C4C] text-white hover:bg-[#00C3F7] hover:text-[#092C4C]"
                }`}
                disabled={isCurrent || !!busyPlan}
                onClick={() => pay(p.key)}
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CreditCard className="h-3.5 w-3.5" />}
                {isCurrent ? "Active Plan" : busy ? "Opening checkout…" : `Pay with Paystack`}
              </Button>
            </div>
          );
        })}
      </div>

      {dialog}
    </UserLayout>
  );
}
