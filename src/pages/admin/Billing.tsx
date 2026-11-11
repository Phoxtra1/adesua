import { useCallback, useEffect, useState } from "react";
import { AdminLayout } from "./AdminLayout";
import { useApp, callAdminFn } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/States";
import { toast } from "sonner";
import {
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  CreditCard,
  BadgeCheck,
} from "lucide-react";

interface WebhookEvent {
  id: string;
  event_type: string;
  reference: string;
  signature_valid: boolean;
  payment_status: string;
  plan: string | null;
  amount_local: number | null;
  currency: string | null;
  subscription_updated: boolean;
  outcome: string;
  created_at: string;
  learner_name: string;
  learner_email: string | null;
}

interface PaymentRow {
  id: string;
  reference: string;
  purchase_type: string;
  plan: string | null;
  item_title: string | null;
  amount_usd: number;
  amount_local: number;
  currency: string;
  country: string | null;
  status: string;
  created_at: string;
  learner_name: string;
}

interface SubscriptionRow {
  id: string;
  plan: string;
  status: string;
  provider: string | null;
  provider_ref: string | null;
  period_end: string | null;
  updated_at: string;
  learner_name: string;
}

interface BillingPayload {
  events: WebhookEvent[];
  payments: PaymentRow[];
  subscriptions: SubscriptionRow[];
  summary: {
    events: number;
    invalid_signatures: number;
    subscriptions_updated: number;
    successful_payments: number;
    pending_payments: number;
    active_subscriptions: number;
  };
}

const when = (iso: string) => new Date(iso).toLocaleString();

export default function AdminBilling() {
  const [data, setData] = useState<BillingPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await callAdminFn<BillingPayload>("admin-data", { action: "billing" });
      setData(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load billing activity.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 30000);
    return () => clearInterval(t);
  }, [load]);

  const s = data?.summary;

  return (
    <AdminLayout activeKey="billing">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">Learner Billing & Payments</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review learner subscriptions, payment records, and verified gateway events.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          {loading ? (
            <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-3.5 w-3.5" />
          )}
          Refresh
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { label: "Webhook events", value: s?.events ?? 0 },
          { label: "Invalid signatures", value: s?.invalid_signatures ?? 0 },
          { label: "Subscriptions updated", value: s?.subscriptions_updated ?? 0 },
          { label: "Successful payments", value: s?.successful_payments ?? 0 },
          { label: "Pending payments", value: s?.pending_payments ?? 0 },
          { label: "Active Learner Plans", value: data?.subscriptions.filter((sub) => sub.status === "active").length ?? 0 },
        ].map((card) => (
          <div key={card.label} className="surface rounded-2xl border bg-card p-4">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{card.label}</p>
            <p className="mt-1 text-2xl font-bold text-[#0F172A]">{card.value}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="learner-subs" className="mt-6">
        <TabsList>
          <TabsTrigger value="learner-subs" className="text-xs font-semibold">
            Learner Subscriptions ({data?.subscriptions.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="payments" className="text-xs font-semibold">
            Payment Records ({data?.payments.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="events" className="text-xs font-semibold">
            Webhook Events ({data?.events.length ?? 0})
          </TabsTrigger>
        </TabsList>

        {/* Learner subscriptions */}
        <TabsContent value="learner-subs" className="mt-4 space-y-3">
          {!data?.subscriptions.length ? (
            <EmptyState
              title="No subscriptions yet"
              description="Verified payments create subscription records here."
            />
          ) : (
            data.subscriptions.map((sub) => (
              <div
                key={sub.id}
                className="surface flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4 text-xs"
              >
                <span className="font-semibold text-slate-800">{sub.learner_name}</span>
                <Badge className="bg-[#5B3E96] capitalize text-white">{sub.plan}</Badge>
                <Badge variant={sub.status === "active" ? "default" : "secondary"}>
                  {sub.status}
                </Badge>
                <span className="text-muted-foreground">
                  {sub.provider ?? "—"} · {sub.provider_ref ?? "—"}
                </span>
                <span className="ml-auto text-[11px] text-muted-foreground">
                  {sub.period_end ? `Renews ${new Date(sub.period_end).toLocaleDateString()}` : "—"}{" "}
                  · updated {when(sub.updated_at)}
                </span>
              </div>
            ))
          )}
        </TabsContent>

        {/* TAB 3: PAYMENTS */}
        <TabsContent value="payments" className="mt-4 space-y-3">
          {!data?.payments.length ? (
            <EmptyState title="No payments recorded" description="Checkout attempts appear here." />
          ) : (
            data.payments.map((p) => (
              <div
                key={p.id}
                className="surface flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4 text-xs"
              >
                <CreditCard className="h-4 w-4 text-[#5B3E96]" />
                <span className="font-semibold text-slate-800">{p.learner_name}</span>
                <Badge
                  className={
                    p.status === "success"
                      ? "bg-emerald-600 text-white"
                      : p.status === "pending"
                        ? "bg-amber-500 text-white"
                        : "bg-slate-400 text-white"
                  }
                >
                  {p.status}
                </Badge>
                <span className="text-muted-foreground">
                  {p.purchase_type === "plan" ? `${p.plan} plan` : (p.item_title ?? "one-time")}
                </span>
                <span className="text-muted-foreground">
                  ${p.amount_usd} → {p.currency} {p.amount_local} ({p.country ?? "—"})
                </span>
                <span className="ml-auto text-[11px] text-muted-foreground">
                  {p.reference} · {when(p.created_at)}
                </span>
              </div>
            ))
          )}
        </TabsContent>

        {/* TAB 4: WEBHOOK EVENTS */}
        <TabsContent value="events" className="mt-4 space-y-3">
          {!data?.events.length ? (
            <EmptyState
              title="No webhook deliveries yet"
              description="Point your Paystack dashboard webhook URL at the paystack-webhook function. Every delivery — valid or rejected — will appear here."
            />
          ) : (
            data.events.map((e) => (
              <div key={e.id} className="surface rounded-2xl border bg-card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  {e.signature_valid ? (
                    <Badge className="gap-1 bg-emerald-600 text-white">
                      <ShieldCheck className="h-3 w-3" /> Signature verified
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="gap-1">
                      <ShieldAlert className="h-3 w-3" /> Signature rejected
                    </Badge>
                  )}
                  <Badge variant="secondary">{e.event_type || "unknown"}</Badge>
                  {e.subscription_updated && (
                    <Badge className="gap-1 bg-[#5B3E96] text-white">
                      <BadgeCheck className="h-3 w-3" /> Entitlement granted
                    </Badge>
                  )}
                  <span className="ml-auto text-[11px] text-muted-foreground">
                    {when(e.created_at)}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-800">{e.outcome}</p>
                <div className="mt-2 grid gap-1 text-[11px] text-muted-foreground sm:grid-cols-2">
                  <span>Reference: {e.reference || "—"}</span>
                  <span>Learner: {e.learner_name}</span>
                  <span>
                    Plan: {e.plan ?? "—"} · Payment status: {e.payment_status || "—"}
                  </span>
                  <span>
                    Amount:{" "}
                    {e.amount_local != null ? `${e.currency ?? ""} ${e.amount_local}` : "—"}
                  </span>
                </div>
              </div>
            ))
          )}
        </TabsContent>
      </Tabs>

    </AdminLayout>
  );
}
