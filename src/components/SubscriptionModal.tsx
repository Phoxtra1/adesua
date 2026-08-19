import { useEffect, useState } from "react";
import { useApp } from "@/lib/store";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, ShieldCheck, Loader2, Globe } from "lucide-react";
import { toast } from "sonner";
import { PLANS, plansForTier, formatMoney, type Tier, type PlanKey } from "@/lib/pricing";
import { getQuote, startCheckout, isBillableEmail, type Quote } from "@/lib/paystack";
import { BillingEmailDialog } from "@/components/BillingEmailDialog";


interface SubscriptionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Minimum plan required by the component the learner clicked. */
  requiredTier?: string;
  /** Name of the component/resource that triggered the modal. */
  itemTitle?: string;
  /** One-time purchase (e.g. a priced book) instead of a subscription. */
  oneTime?: { priceUsd: number; itemType: string; itemId: string; title: string } | null;
}

export function SubscriptionModal({
  open,
  onOpenChange,
  requiredTier,
  itemTitle,
  oneTime,
}: SubscriptionModalProps) {
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId));
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const tier = (requiredTier && ["basic", "growth", "pro"].includes(requiredTier)
    ? requiredTier
    : "free") as Tier;
  const plans = oneTime ? [] : plansForTier(tier);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    getQuote(oneTime?.priceUsd ?? 0)
      .then((q) => !cancelled && setQuote(q))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [open, oneTime?.priceUsd]);

  const localFor = (usd: number, planKey?: string) => {
    if (!quote) return null;
    const value = planKey ? quote.plan_quotes?.[planKey] : quote.amount_local;
    if (value == null) return null;
    if (quote.currency === "USD" && Math.abs(value - usd) < 0.001) return null;
    return formatMoney(value, quote.currency);
  };

  const [emailFor, setEmailFor] = useState<{ plan?: PlanKey } | null>(null);

  const pay = async (opts: { plan?: PlanKey }, email?: string) => {
    if (!user) {
      toast.error("Please sign in to complete your purchase.");
      return;
    }
    if (!email && !isBillableEmail(user.email)) {
      setEmailFor(opts);
      return;
    }
    const key = opts.plan ?? "one_time";
    setBusy(key);
    try {
      if (!opts.plan && !oneTime) return;
      const res = await startCheckout(opts.plan
        ? { plan: opts.plan, email }
        : {
            amountUsd: oneTime?.priceUsd,
            itemType: oneTime?.itemType,
            itemId: oneTime?.itemId,
            itemTitle: oneTime?.title,
            email,
          });
      window.location.href = res.authorization_url;
    } catch (e: any) {
      if (e?.message?.toLowerCase?.().includes("email")) {
        setEmailFor(opts);
      } else {
        toast.error(e?.message ?? "Could not open the checkout page.");
      }
      setBusy(null);
    }
  };


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="text-center">
          <DialogTitle className="display text-2xl font-bold">
            {oneTime ? "Complete your purchase" : "Unlock this Adesua experience"}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground mt-1">
            {oneTime
              ? `${oneTime.title} is a one-time purchase — no subscription needed.`
              : tier !== "free"
                ? `${itemTitle ?? "This resource"} is part of the ${tier.toUpperCase()} plan. Choose ${tier.toUpperCase()} or higher to continue.`
                : "Choose the plan that matches how you want to learn."}
          </DialogDescription>
        </DialogHeader>

        {oneTime ? (
          <div className="mx-auto mt-6 w-full max-w-sm rounded-2xl border bg-card p-6 text-center">
            <h3 className="font-serif text-lg font-bold text-slate-900">{oneTime.title}</h3>
            <p className="mt-3 text-3xl font-extrabold text-slate-800">
              ${oneTime.priceUsd.toFixed(2)}
            </p>
            {localFor(oneTime.priceUsd) && (
              <p className="mt-1 text-xs text-muted-foreground">
                Billed as {localFor(oneTime.priceUsd)}
              </p>
            )}
            <Button
              className="action-bg mt-6 w-full text-xs font-bold"
              disabled={busy !== null}
              onClick={() => pay({})}
            >
              {busy ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
              Pay with Paystack
            </Button>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {(plans.length ? plans : PLANS).map((p) => {
              const isCurrent = user?.plan === p.key;
              const local = localFor(p.priceUsd, p.key);
              return (
                <div
                  key={p.key}
                  className={`relative flex flex-col justify-between rounded-2xl border bg-card p-6 transition-all ${
                    isCurrent ? "border-[#E87A24] ring-2 ring-[#E87A24]" : "border-slate-200"
                  }`}
                >
                  <div>
                    <h3 className="font-serif text-lg font-bold text-slate-900">{p.name}</h3>
                    <p className="text-[11px] text-muted-foreground">{p.tagline}</p>
                    <p className="mt-2 text-3xl font-extrabold text-slate-800">
                      ${p.priceUsd.toFixed(2)}
                      <span className="text-xs font-normal text-muted-foreground">/mo</span>
                    </p>
                    {local && <p className="mt-1 text-[11px] text-muted-foreground">≈ {local}</p>}
                    <ul className="mt-5 space-y-2.5 text-xs text-muted-foreground">
                      {p.features.map((f, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E87A24]" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Button
                    className={`mt-6 w-full py-2.5 text-xs font-bold ${
                      isCurrent
                        ? "cursor-default bg-slate-100 text-slate-500 hover:bg-slate-100"
                        : "action-bg"
                    }`}
                    disabled={isCurrent || busy !== null}
                    onClick={() => pay({ plan: p.key })}
                  >
                    {busy === p.key ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
                    {isCurrent ? "Active Plan" : "Pay with Paystack"}
                  </Button>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-6 flex flex-col items-center gap-1 rounded-xl border border-dashed bg-slate-50 p-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Secure Paystack checkout. Prices are set in USD.
          </span>
          {quote && quote.currency !== "USD" && (
            <span className="flex items-center gap-2">
              <Globe className="h-3.5 w-3.5" />
              Charged in {quote.currency} at today's rate for {quote.country}.
            </span>
          )}
        </div>

        <BillingEmailDialog
          open={!!emailFor}
          onOpenChange={(v) => !v && setEmailFor(null)}
          defaultEmail={user?.email}
          busy={busy !== null}
          onConfirm={(email) => {
            const target = emailFor;
            if (!target) return;
            setEmailFor(null);
            pay(target, email);
          }}
        />
      </DialogContent>
    </Dialog>

  );
}
