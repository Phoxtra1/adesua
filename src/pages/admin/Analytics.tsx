import { useMemo } from "react";
import { useApp } from "@/lib/store";
import { useExaminer } from "@/lib/examinerStore";
import { AdminLayout } from "./AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Download, ArrowUpRight, BarChart3, PieChart, ScrollText, Building2, Share2, Users, Layers } from "lucide-react";
import { CompetencyHeatmap } from "@/components/admin/CompetencyHeatmap";

const LEVELS = ["JHS", "SHS", "Tertiary", "Professional"] as const;

export default function AdminAnalytics() {
  const metrics = useApp((s) => s.metrics);
  const rawUsers = useApp((s) => s.users);
  const books = useApp((s) => s.books);
  const generalAudit = useApp((s) => s.audit || []);

  const organizations = useExaminer((s) => s.organizations || []);
  const examinerSubscriptions = useExaminer((s) => s.subscriptions || []);
  const examinerAuditLogs = useExaminer((s) => s.auditLogs || []);

  const learners = useMemo(
    () => rawUsers.filter((u) => u.accountType !== "admin"),
    [rawUsers],
  );

  const referrers = useMemo(
    () => rawUsers.filter((u) => u.referralCode || u.isReferrer),
    [rawUsers],
  );

  const activeInstitutionsCount = useMemo(() => {
    const activeSubOrgIds = new Set(
      examinerSubscriptions.filter((s) => s.status === "active").map((s) => s.organizationId)
    );
    const activeOrgs = organizations.filter(
      (o) => activeSubOrgIds.has(o.id) || (o.subscriptionStatus === "active" && o.subscriptionPlan && o.subscriptionPlan !== "none")
    );
    return activeOrgs.length;
  }, [examinerSubscriptions, organizations]);

  const cohorts = useMemo(() => {
    const counts = LEVELS.map((level) => ({
      level,
      count: learners.filter((u) => u.level === level).length,
    }));
    const max = Math.max(1, ...counts.map((c) => c.count));
    return counts.map((c) => ({ ...c, pct: Math.round((c.count / max) * 100) }));
  }, [learners]);

  const categories = useMemo(() => {
    const tally = new Map<string, number>();
    for (const b of books) {
      const key = b.category?.trim() || "Uncategorised";
      tally.set(key, (tally.get(key) ?? 0) + 1);
    }
    const total = Math.max(1, books.length);
    return [...tally.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([cat, count]) => ({ cat, count, pct: Math.round((count / total) * 100) }));
  }, [books]);

  // Unified Audit Trail combining General Admin Audit and Examiner Audit Logs
  const combinedAuditTrail = useMemo(() => {
    const generalMapped = (generalAudit || []).map((a) => ({
      id: a.id,
      action: a.action,
      details: a.target,
      actor: "Admin",
      domain: "Platform",
      at: new Date(a.at).getTime(),
    }));

    const examinerMapped = (examinerAuditLogs || []).map((e) => ({
      id: e.id,
      action: e.action,
      details: `${e.actorName} (${e.actorId}): ${e.details}`,
      actor: e.actorName,
      domain: "Examiner",
      at: new Date(e.timestamp).getTime(),
    }));

    return [...generalMapped, ...examinerMapped].sort((a, b) => b.at - a.at);
  }, [generalAudit, examinerAuditLogs]);

  const cards = [
    {
      label: "Total Learners",
      val: String(metrics?.total_users ?? learners.length),
      text: `${metrics?.new_users_7d ?? 0} new registrations in the last 7 days.`,
    },
    {
      label: "Subscribed Institutions",
      val: String(organizations.length),
      text: `${activeInstitutionsCount} active term subscriptions live.`,
    },
    {
      label: "Referral Ecosystem",
      val: String(referrers.length),
      text: `${referrers.length} registered affiliate referrers active.`,
    },
    {
      label: "Published Catalog",
      val: String(metrics?.books_published ?? books.length),
      text: `${metrics?.careers_published ?? 0} careers, ${metrics?.scholarships_published ?? 0} scholarships live.`,
    },
  ];

  const exportData = (type: "csv" | "json") => {
    const exportPayload = {
      metrics: metrics ?? {},
      totalLearners: learners.length,
      totalInstitutions: organizations.length,
      activeInstitutions: activeInstitutionsCount,
      totalReferrers: referrers.length,
      auditRecords: combinedAuditTrail.length,
    };

    const rows = [
      ["metric", "value"],
      ...Object.entries(exportPayload).map(([k, v]) => [k, String(v)]),
    ];

    const blob =
      type === "csv"
        ? new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" })
        : new Blob([JSON.stringify(exportPayload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `adesua-analytics.${type}`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Analytics exported as ${type.toUpperCase()}.`);
  };

  return (
    <AdminLayout activeKey="analytics">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">Platform Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Live tracking metrics for Learners, Subscribed Institutions, Referrers, and unified platform audit records
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["csv", "json"] as const).map((ext) => (
            <Button
              key={ext}
              variant="outline"
              size="sm"
              onClick={() => exportData(ext)}
              className="text-xs font-semibold uppercase h-9"
            >
              <Download className="h-3 w-3 mr-1" /> {ext}
            </Button>
          ))}
        </div>
      </div>

      {/* Main Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((m) => (
          <div key={m.label} className="surface p-5 rounded-2xl border bg-card shadow-sm flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <span className="text-xs font-bold text-slate-800">{m.label}</span>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="my-3 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900">{m.val}</span>
              <span className="text-[10px] text-emerald-600 font-bold">▲ Live</span>
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">{m.text}</p>
          </div>
        ))}
      </div>

      {/* Institutions & Referrers Detailed Breakdown */}
      <div className="grid gap-6 md:grid-cols-2 mt-8">
        <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-sm">
          <div>
            <h3 className="font-bold font-serif text-sm text-slate-900 flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-[#5B3E96]" /> Institutional Subscriber Analytics
            </h3>
            <p className="text-[10px] text-muted-foreground mt-0.5">Overview of registered institutions and subscription tiers</p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center py-2 bg-slate-50 rounded-xl border">
            <div>
              <p className="text-lg font-bold text-slate-900">{organizations.length}</p>
              <p className="text-[10px] text-muted-foreground">Institutions</p>
            </div>
            <div>
              <p className="text-lg font-bold text-emerald-700">{activeInstitutionsCount}</p>
              <p className="text-[10px] text-muted-foreground">Active Subscriptions</p>
            </div>
            <div>
              <p className="text-lg font-bold text-purple-700">
                {organizations.reduce((acc, o) => acc + (o.allocatedSeats || 25), 0)}
              </p>
              <p className="text-[10px] text-muted-foreground">License Seats</p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-slate-600 font-medium">Standard Term Plan</span>
              <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold">
                {organizations.filter((o) => !o.subscriptionPlan || o.subscriptionPlan.includes("standard")).length} Orgs
              </Badge>
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-slate-600 font-medium">Premium Term Plan</span>
              <Badge className="bg-blue-100 text-blue-800 border-none font-bold">
                {organizations.filter((o) => o.subscriptionPlan?.includes("premium")).length} Orgs
              </Badge>
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-slate-600 font-medium">Annual Enterprise Plan</span>
              <Badge className="bg-emerald-100 text-emerald-800 border-none font-bold">
                {organizations.filter((o) => o.subscriptionPlan?.includes("enterprise")).length} Orgs
              </Badge>
            </div>
          </div>
        </div>

        <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-sm">
          <div>
            <h3 className="font-bold font-serif text-sm text-slate-900 flex items-center gap-1.5">
              <Share2 className="h-4 w-4 text-[#E87A24]" /> Referrer & Affiliate Analytics
            </h3>
            <p className="text-[10px] text-muted-foreground mt-0.5">Overview of affiliate referrers and commission payouts</p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center py-2 bg-slate-50 rounded-xl border">
            <div>
              <p className="text-lg font-bold text-slate-900">{referrers.length}</p>
              <p className="text-[10px] text-muted-foreground">Active Referrers</p>
            </div>
            <div>
              <p className="text-lg font-bold text-teal-700">
                {rawUsers.filter((u) => u.referredBy).length}
              </p>
              <p className="text-[10px] text-muted-foreground">Referred Users</p>
            </div>
            <div>
              <p className="text-lg font-bold text-amber-700">
                GH₵ {referrers.reduce((acc, u) => acc + (u.referralEarnings || 0), 0)}
              </p>
              <p className="text-[10px] text-muted-foreground">Total Paid</p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-slate-600 font-medium">Registered Affiliates</span>
              <Badge className="bg-teal-100 text-teal-800 border-none font-bold">
                {referrers.length} Active
              </Badge>
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-slate-600 font-medium">Conversion Rate</span>
              <Badge className="bg-emerald-100 text-emerald-800 border-none font-bold">
                {learners.length > 0 ? `${Math.round((rawUsers.filter((u) => u.referredBy).length / learners.length) * 100)}%` : "0%"}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Cohorts and Category Spread */}
      <div className="grid gap-6 md:grid-cols-2 mt-8">
        <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-sm min-h-[300px] flex flex-col justify-between">
          <div>
            <h3 className="font-bold font-serif text-sm text-slate-900 flex items-center gap-1.5">
              <BarChart3 className="h-4 w-4 text-[#5B3E96]" /> Learner Cohort Distribution
            </h3>
            <p className="text-[10px] text-muted-foreground mt-0.5">Registered learners by educational level</p>
          </div>

          <div className="flex h-40 items-end gap-6 justify-around pt-6">
            {cohorts.map((bar) => (
              <div key={bar.level} className="flex flex-col items-center gap-2 flex-1 max-w-[50px]">
                <span className="text-[9px] font-bold text-slate-500">{bar.count}</span>
                <div
                  className="bg-[#5B3E96] w-full rounded-t-lg transition-all duration-500 min-h-[4px]"
                  style={{ height: `${bar.pct}%` }}
                />
                <span className="text-[9px] font-bold text-slate-700">{bar.level}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-sm min-h-[300px] flex flex-col justify-between">
          <div>
            <h3 className="font-bold font-serif text-sm text-slate-900 flex items-center gap-1.5">
              <PieChart className="h-4 w-4 text-[#E87A24]" /> Catalog Category Spread
            </h3>
            <p className="text-[10px] text-muted-foreground mt-0.5">Share of published learning materials</p>
          </div>

          {categories.length === 0 ? (
            <p className="text-xs text-muted-foreground">No learning materials catalogued yet.</p>
          ) : (
            <div className="space-y-3">
              {categories.map((row) => (
                <div key={row.cat} className="space-y-1">
                  <div className="flex justify-between text-[10px] font-semibold text-slate-700">
                    <span className="truncate pr-2">{row.cat}</span>
                    <span>{row.pct}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#5B3E96]" style={{ width: `${row.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Classroom & Category Competency Heatmap */}
      <div className="mt-8">
        <CompetencyHeatmap />
      </div>

      {/* Unified Administrative Audit Trail */}
      <div className="surface mt-8 p-6 rounded-2xl border bg-card shadow-sm">
        <div className="flex items-center justify-between border-b pb-3 mb-3">
          <h3 className="font-bold font-serif text-sm text-slate-900 flex items-center gap-1.5">
            <ScrollText className="h-4 w-4 text-[#5B3E96]" /> Unified Administrative Audit Trail
          </h3>
          <span className="text-[10px] text-muted-foreground">{combinedAuditTrail.length} recorded actions</span>
        </div>

        {combinedAuditTrail.length === 0 ? (
          <p className="text-xs text-muted-foreground">No administrative actions logged yet.</p>
        ) : (
          <div className="max-h-[360px] overflow-y-auto divide-y">
            {combinedAuditTrail.map((log) => (
              <div key={log.id} className="flex items-start justify-between gap-4 py-2.5 text-[11px]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[9px] font-bold uppercase tracking-wider">
                      {log.domain}
                    </Badge>
                    <p className="font-bold text-slate-800 uppercase tracking-wide text-[10px]">
                      {log.action.replace(/_/g, " ")}
                    </p>
                  </div>
                  <p className="truncate text-slate-600 mt-0.5">{log.details}</p>
                </div>
                <span className="shrink-0 text-[10px] text-muted-foreground">
                  {new Date(log.at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
