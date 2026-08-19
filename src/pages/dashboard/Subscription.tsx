import { useApp } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, ShieldCheck, CreditCard, Loader2 } from "lucide-react";
import { PLANS } from "@/lib/pricing";
import { usePaystackCheckout } from "@/hooks/usePaystackCheckout";
import { useLiveSubscription } from "@/hooks/useLiveSubscription";

export default function UserSubscription() {
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId));
  const { pay, busyPlan, verifying, dialog } = usePaystackCheckout();
  const { activePlan, renewsAt, loading } = useLiveSubscription();

  return (
    <UserLayout activeKey="subscription">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-[#0F172A]">Adesua Subscriptions</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Plans are priced in US dollars. Paystack converts to your local currency on its secure
          checkout page.
        </p>
      </div>

      <div className="surface flex flex-wrap items-center gap-3 p-4 text-sm">
        <span className="text-muted-foreground">Current plan:</span>
        {loading || verifying ? (
          <span className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking with the gateway…
          </span>
        ) : activePlan === "none" ? (
          <Badge variant="secondary">Free — no active subscription</Badge>
        ) : (
          <>
            <Badge className="bg-emerald-600 text-white capitalize">{activePlan}</Badge>
            {renewsAt && (
              <span className="text-xs text-muted-foreground">
                Renews {new Date(renewsAt).toLocaleDateString()}
              </span>
            )}
          </>
        )}
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {PLANS.map((p) => {
          const isCurrent = activePlan === p.key;
          const busy = busyPlan === p.key;
          return (
            <div
              key={p.key}
              className={`relative flex flex-col justify-between rounded-2xl border bg-card p-6 transition-all ${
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
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CreditCard className="h-3.5 w-3.5" />
                )}
                {isCurrent ? "Active plan" : busy ? "Opening Paystack…" : "Pay with Paystack"}
              </Button>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-dashed bg-slate-50 p-3 text-[11px] text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-emerald-600" />
        <span>
          You are redirected to Paystack's hosted checkout. Ghanaian cards and mobile money are
          billed in GHS at the live exchange rate for {user?.name ? "your" : "the"} account.
        </span>
      </div>

      {dialog}
    </UserLayout>
  );
}
