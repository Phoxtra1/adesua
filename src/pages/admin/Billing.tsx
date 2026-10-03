import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminLayout } from "./AdminLayout";
import { useApp, callAdminFn } from "@/lib/store";
import { useExaminer } from "@/lib/examinerStore";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  Building2,
  Layers,
} from "lucide-react";
import type { ExaminerOrganization } from "@/lib/types";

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

  // Institutional Subscriptions from Examiner Store & App Users
  const appUsers = useApp((s) => s.users || []);
  const rawOrganizations = useExaminer((s) => s.organizations || []);
  const examinerSubscriptions = useExaminer((s) => s.subscriptions || []);
  const updateOrganizationSubscription = useExaminer((s) => s.updateOrganizationSubscription);

  const organizations = useMemo(() => {
    const list: ExaminerOrganization[] = [...rawOrganizations];
    for (const au of appUsers) {
      if (au.accountType === "institution" || au.institutionName) {
        const exists = list.some((o) => o.name === (au.institutionName || au.organizationName || au.name) || o.id === au.organizationId || o.chiefExaminerId === au.id);
        if (!exists) {
          list.push({
            id: au.organizationId || `ORG-${au.id}`,
            name: au.institutionName || au.organizationName || au.name,
            code: (au.institutionName || au.name).substring(0, 8).toUpperCase().replace(/\s+/g, "-"),
            country: "Ghana",
            chiefExaminerId: au.id,
            chiefExaminerName: au.name,
            subscriptionPlan: (au.subscriptionPlan || "none") as ExaminerOrganization["subscriptionPlan"],
            subscriptionStatus: (au.subscriptionStatus as ExaminerOrganization["subscriptionStatus"]) || "pending",
            createdAt: au.createdAt || new Date().toISOString(),
          });
        }
      }
    }
    // Filter to only show institutions that actually have a real subscription record or an active/purchased subscription plan
    return list.filter((org) => {
      const sub = examinerSubscriptions.find((s) => s.organizationId === org.id);
      const plan = org.subscriptionPlan || sub?.plan;
      return Boolean(sub || (plan && plan !== "none"));
    });
  }, [rawOrganizations, appUsers, examinerSubscriptions]);

  // Manage Institution Subscription Modal State
  const [editingOrg, setEditingOrg] = useState<ExaminerOrganization | null>(null);
  const [orgPlan, setOrgPlan] = useState<string>("term_standard");
  const [paymentRef, setPaymentRef] = useState<string>("PAYSTACK_REF_VERIFIED");
  const [durationMonths, setDurationMonths] = useState<number>(4);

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

  const handleSaveOrgSubscription = () => {
    if (!editingOrg) return;
    updateOrganizationSubscription(editingOrg.id, orgPlan, paymentRef, durationMonths);
    toast.success(`Updated subscription for "${editingOrg.name}" to ${orgPlan.toUpperCase()}`);
    setEditingOrg(null);
  };

  return (
    <AdminLayout activeKey="billing">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">Central Managed Subscriptions</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Oversee both Learner Subscriptions (Career Development) and Institutional Subscriptions (Examiner System)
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

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Webhook events", value: s?.events ?? 0 },
          { label: "Invalid signatures", value: s?.invalid_signatures ?? 0 },
          { label: "Subscriptions updated", value: s?.subscriptions_updated ?? 0 },
          { label: "Successful payments", value: s?.successful_payments ?? 0 },
          { label: "Pending payments", value: s?.pending_payments ?? 0 },
          { label: "Active Institutions", value: examinerSubscriptions.filter((s) => s.status === "active").length },
        ].map((card) => (
          <div key={card.label} className="surface rounded-2xl border bg-card p-4">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{card.label}</p>
            <p className="mt-1 text-2xl font-bold text-[#0F172A]">{card.value}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="inst-subs" className="mt-6">
        <TabsList>
          <TabsTrigger value="inst-subs" className="text-xs font-semibold">
            Institutional Subscriptions ({organizations.length})
          </TabsTrigger>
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

        {/* TAB 1: INSTITUTIONAL SUBSCRIPTIONS */}
        <TabsContent value="inst-subs" className="mt-4 space-y-4">
          {organizations.length === 0 ? (
            <EmptyState
              title="No Subscribed Institutions"
              description="Subscribed institutions registered on the platform will appear here."
            />
          ) : (
            <div className="surface rounded-2xl border bg-card overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="px-4 py-3">Subscribed Institution</th>
                      <th className="px-4 py-3">Chief Examiner / Rep</th>
                      <th className="px-4 py-3">Plan Tier</th>
                      <th className="px-4 py-3">License Seats</th>
                      <th className="px-4 py-3">Validity Period</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {organizations.map((org) => {
                      const sub = examinerSubscriptions.find((s) => s.organizationId === org.id);
                      return (
                        <tr key={org.id} className="hover:bg-slate-50/50">
                          <td className="px-4 py-3">
                            <div className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                              <Building2 className="h-4 w-4 text-[#5B3E96] shrink-0" />
                              {org.name}
                            </div>
                            <div className="text-[10px] font-mono text-slate-500 pl-5.5">Code: {org.code}</div>
                          </td>

                          <td className="px-4 py-3 text-slate-700 font-medium">
                            {org.chiefExaminerName || "Representative"}
                          </td>

                          <td className="px-4 py-3">
                            <Badge className={
                              (sub?.plan || org.subscriptionPlan) && (sub?.plan || org.subscriptionPlan) !== "none"
                                ? "bg-purple-100 text-[#5B3E96] border-none font-bold uppercase text-[9px]"
                                : "bg-slate-100 text-slate-600 border-none font-bold uppercase text-[9px]"
                            }>
                              {(sub?.plan || org.subscriptionPlan || "NONE").replace(/_/g, " ")}
                            </Badge>
                            {sub?.paymentRef && (
                              <div className="text-[10px] font-mono text-slate-500 mt-0.5">Ref: {sub.paymentRef}</div>
                            )}
                          </td>

                          <td className="px-4 py-3 font-semibold text-slate-800">
                            {org.allocatedSeats ? `${org.allocatedSeats} Seats Allocated` : "—"}
                          </td>

                          <td className="px-4 py-3 text-slate-600 text-[11px]">
                            {org.subscriptionStart || sub?.periodStart ? (
                              <div>
                                <div>Start: {new Date(org.subscriptionStart || sub?.periodStart!).toLocaleDateString()}</div>
                                <div className="font-semibold text-slate-800">End: {org.subscriptionEnd || sub?.periodEnd ? new Date(org.subscriptionEnd || sub?.periodEnd!).toLocaleDateString() : "N/A"}</div>
                              </div>
                            ) : (
                              <span className="italic text-slate-400">No active dates</span>
                            )}
                          </td>

                          <td className="px-4 py-3">
                            {org.subscriptionStatus === "suspended" ? (
                              <Badge variant="destructive" className="text-[10px] uppercase font-bold">
                                Suspended
                              </Badge>
                            ) : (sub?.status === "active" || org.subscriptionStatus === "active") ? (
                              <Badge className="bg-emerald-100 text-emerald-800 border-none text-[10px] uppercase font-bold">
                                Active
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="text-[10px] uppercase font-bold">
                                {org.subscriptionStatus || sub?.status || "Pending"}
                              </Badge>
                            )}
                          </td>

                          <td className="px-4 py-3 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2.5 text-xs font-semibold text-[#5B3E96] border-purple-200 hover:bg-purple-50"
                              onClick={() => {
                                setEditingOrg(org);
                                setOrgPlan(org.subscriptionPlan || "term_standard");
                              }}
                            >
                              Manage Subscription
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </TabsContent>

        {/* TAB 2: LEARNER SUBSCRIPTIONS */}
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

      {/* MODAL: MANAGE INSTITUTIONAL SUBSCRIPTION */}
      <Dialog open={!!editingOrg} onOpenChange={() => setEditingOrg(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Manage Institutional Subscription</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <p className="text-xs text-muted-foreground">
              Configure subscription plan & billing duration for subscriber <strong>{editingOrg?.name}</strong>:
            </p>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Subscription Plan Tier</Label>
              <Select value={orgPlan} onValueChange={setOrgPlan}>
                <SelectTrigger className="w-full text-xs">
                  <SelectValue placeholder="Select plan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="term_standard">Standard Term Plan ($150 / term)</SelectItem>
                  <SelectItem value="term_premium">Premium Term Plan ($300 / term)</SelectItem>
                  <SelectItem value="annual_enterprise">Annual Enterprise License</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Duration (Months)</Label>
              <Input
                type="number"
                min={1}
                max={36}
                value={durationMonths}
                onChange={(e) => setDurationMonths(Number(e.target.value) || 1)}
                className="text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Payment / Transaction Reference</Label>
              <Input
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder="e.g. PAYSTACK_REF_981273"
                className="text-xs font-mono"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditingOrg(null)} className="text-xs">
              Cancel
            </Button>
            <Button onClick={handleSaveOrgSubscription} className="bg-[#5B3E96] hover:bg-[#422D70] text-white text-xs font-bold">
              Save Subscription
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
