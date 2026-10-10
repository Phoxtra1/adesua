import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/lib/store";
import { useExaminer } from "@/lib/examinerStore";
import { appwrite } from "@/lib/appwrite";
import { callAdminFn } from "@/lib/edgeFn";
import { analyticsService } from "@/services/analyticsService";
import { AdminLayout } from "./AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Download,
  ArrowUpRight,
  BarChart3,
  PieChart,
  ScrollText,
  Building2,
  Share2,
  Users,
  Activity,
  UserCheck,
  TrendingUp,
  Clock,
  BookOpen,
  Trophy,
  Repeat,
  FileSpreadsheet,
  CheckCircle2,
  Calendar,
  Sparkles,
  Calculator,
} from "lucide-react";
import { CompetencyHeatmap } from "@/components/admin/CompetencyHeatmap";

const LEVELS = ["JHS", "SHS", "Tertiary", "Professional"] as const;

export default function AdminAnalytics() {
  const metrics = useApp((s) => s.metrics);
  const rawUsers = useApp((s) => s.users);
  const books = useApp((s) => s.books);
  const userActivityLogs = useApp((s) => s.userActivityLogs);
  const generalAudit = useApp((s) => s.audit || []);

  const organizations = useExaminer((s) => s.organizations || []);
  const examinerSubscriptions = useExaminer((s) => s.subscriptions || []);
  const examinerAuditLogs = useExaminer((s) => s.auditLogs || []);

  const [activeTab, setActiveTab] = useState<"overview" | "engagement">("overview");

  // Real engagement metrics calculated by analyticsService from real state
  const engagementMetrics = useMemo(() => {
    return analyticsService.getAnalyticsData();
  }, [rawUsers, userActivityLogs, useApp.getState().progress]);

  const learners = useMemo(
    () => rawUsers.filter((u) => u.accountType !== "admin"),
    [rawUsers],
  );

  const [realtimeReferrers, setRealtimeReferrers] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("adesua_cached_referrers_v1");
        if (cached) return JSON.parse(cached);
      } catch { /* ignore */ }
    }
    return [];
  });

  const [realtimeReferralMetrics, setRealtimeReferralMetrics] = useState<any>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("adesua_cached_referral_metrics_v1");
        if (cached) return JSON.parse(cached);
      } catch { /* ignore */ }
    }
    return null;
  });

  useEffect(() => {
    let active = true;
    const fetchReferrers = async () => {
      try {
        const data = await callAdminFn("referral-admin", { action: "get-admin-referral-data" });
        if (active && data) {
          if (Array.isArray(data.referrers)) {
            setRealtimeReferrers(data.referrers);
            localStorage.setItem("adesua_cached_referrers_v1", JSON.stringify(data.referrers));
            localStorage.setItem("adesua_cached_referrer_count_v1", JSON.stringify(data.referrers.length));
          }
          if (data.metrics) {
            setRealtimeReferralMetrics(data.metrics);
            localStorage.setItem("adesua_cached_referral_metrics_v1", JSON.stringify(data.metrics));
          }
          return;
        }
      } catch {}

      try {
        const res = await appwrite.listDocuments("referrers");
        if (active && Array.isArray(res?.documents)) {
          setRealtimeReferrers(res.documents);
          localStorage.setItem("adesua_cached_referrers_v1", JSON.stringify(res.documents));
          localStorage.setItem("adesua_cached_referrer_count_v1", JSON.stringify(res.documents.length));
        }
      } catch {}
    };

    void fetchReferrers();
    const timer = setInterval(() => void fetchReferrers(), 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const referrers = useMemo(
    () => (realtimeReferrers.length > 0 ? realtimeReferrers : rawUsers.filter((u) => u.referralCode || u.isReferrer)),
    [realtimeReferrers, rawUsers],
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

  const exportData = (type: "csv" | "json" | "report") => {
    const tractionReport = analyticsService.generateTractionReport();

    if (type === "report") {
      const reportText = `====================================================================
ADESUA PLATFORM USER TRACTION & ENGAGEMENT REPORT
Generated At: ${new Date(tractionReport.generatedAt).toLocaleString()}
====================================================================

KEY TRACTION SUMMARY:
- Total Registered Learners: ${tractionReport.summary.totalRegisteredLearners}
- New Learners (7 Days): ${tractionReport.summary.newLearners7Days}
- Active Users (AU): DAU=${tractionReport.summary.dailyActiveUsers_AU} | WAU=${tractionReport.summary.weeklyActiveUsers_AU} | MAU=${tractionReport.summary.monthlyActiveUsers_AU}
- Returning Users (RU): ${tractionReport.summary.returningUsers_RU} (${tractionReport.summary.returningRate_RU})
- User Retention (UR): Day 1=${tractionReport.summary.day1Retention_UR} | Day 7=${tractionReport.summary.day7Retention_UR} | Day 30=${tractionReport.summary.day30Retention_UR}
- Session Activity (SA): ${tractionReport.summary.totalSessionActivity_SA} logged sessions
- Learning Materials Engagement (ME): ${tractionReport.summary.materialsCompleted_ME} materials completed
- Career Milestones Completed (CM): ${tractionReport.summary.careerMilestones_CM} milestones
- Published Catalog Count: ${tractionReport.summary.publishedCatalogCount} items

====================================================================
DETAILED ENGAGEMENT METRICS BREAKDOWN (AU, RU, NUG, SA, LAD, ME, CM, UR)
====================================================================
${JSON.stringify(tractionReport.metricsBreakdown, null, 2)}
`;

      const blob = new Blob([reportText], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `adesua-traction-report-${new Date().toISOString().split("T")[0]}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Traction Report exported successfully!");
      return;
    }

    if (type === "json") {
      const blob = new Blob([JSON.stringify(tractionReport, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `adesua-analytics-payload-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Analytics exported as JSON.");
      return;
    }

    // CSV Export
    const rows = [
      ["Metric Category", "Short Name", "Key Metric Name", "Value"],
      ["Active Users", "AU", "Daily Active Users (DAU)", String(engagementMetrics.activeUsers.dau)],
      ["Active Users", "AU", "Weekly Active Users (WAU)", String(engagementMetrics.activeUsers.wau)],
      ["Active Users", "AU", "Monthly Active Users (MAU)", String(engagementMetrics.activeUsers.mau)],
      ["Active Users", "AU", "DAU/MAU Engagement Ratio", `${engagementMetrics.activeUsers.dauMauRatio}%`],
      ["Returning Users", "RU", "Returning User Count", String(engagementMetrics.returningUsers.count)],
      ["Returning Users", "RU", "Returning User Rate", `${engagementMetrics.returningUsers.ratePercent}%`],
      ["New User Growth", "NUG", "Total Registered Learners", String(engagementMetrics.newUserGrowth.total)],
      ["New User Growth", "NUG", "New Learners (7 Days)", String(engagementMetrics.newUserGrowth.newLast7Days)],
      ["New User Growth", "NUG", "New Learners (30 Days)", String(engagementMetrics.newUserGrowth.newLast30Days)],
      ["Session Activity", "SA", "Total Logged Sessions", String(engagementMetrics.sessionActivity.totalSessionsLogged)],
      ["Last Active Date", "LAD", "Users Active Today", String(engagementMetrics.lastActiveDate.activeToday)],
      ["Last Active Date", "LAD", "Users Active This Week", String(engagementMetrics.lastActiveDate.activeThisWeek)],
      ["Last Active Date", "LAD", "Users Active This Month", String(engagementMetrics.lastActiveDate.activeThisMonth)],
      ["Materials Engagement", "ME", "Materials Accessed", String(engagementMetrics.materialsEngagement.accessedCount)],
      ["Materials Engagement", "ME", "Materials Completed", String(engagementMetrics.materialsEngagement.completedCount)],
      ["Materials Engagement", "ME", "Material Completion Rate", `${engagementMetrics.materialsEngagement.completionRatePercent}%`],
      ["Career Milestones", "CM", "Total Career Milestones Completed", String(engagementMetrics.careerMilestones.totalCompleted)],
      ["Career Milestones", "CM", "Capacity Challenge Builds", String(engagementMetrics.careerMilestones.capacityChallenges)],
      ["Career Milestones", "CM", "Aptitude Assessments Taken", String(engagementMetrics.careerMilestones.assessmentsTaken)],
      ["Career Milestones", "CM", "Portfolio Projects Showcase", String(engagementMetrics.careerMilestones.portfolioProjects)],
      ["Career Milestones", "CM", "Code Practice Exercises", String(engagementMetrics.careerMilestones.codePracticeExercises)],
      ["User Retention", "UR", "Day 1 Retention Rate", `${engagementMetrics.userRetention.day1Rate}%`],
      ["User Retention", "UR", "Day 7 Retention Rate", `${engagementMetrics.userRetention.day7Rate}%`],
      ["User Retention", "UR", "Day 30 Retention Rate", `${engagementMetrics.userRetention.day30Rate}%`],
    ];

    const blob = new Blob([rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `adesua-analytics-engagement-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Engagement Analytics exported as CSV.");
  };

  return (
    <AdminLayout activeKey="analytics">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">Platform Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Live tracking metrics for Learners, Real User Engagement over time, Subscribed Institutions, Referrers, and unified platform records
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportData("csv")}
            className="text-xs font-semibold uppercase h-9 border-purple-200 text-[#5B3E96] hover:bg-purple-50"
          >
            <Download className="h-3 w-3 mr-1" /> CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportData("json")}
            className="text-xs font-semibold uppercase h-9 border-blue-200 text-blue-800 hover:bg-blue-50"
          >
            <Download className="h-3 w-3 mr-1" /> JSON
          </Button>
          <Button
            size="sm"
            onClick={() => exportData("report")}
            className="text-xs font-bold uppercase h-9 bg-[#5B3E96] hover:bg-[#473076] text-white shadow-xs"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 mr-1 text-amber-300" /> Export Traction Report
          </Button>
        </div>
      </div>

      {/* Primary Analytics Tab Switcher */}
      <div className="mb-6 flex items-center gap-2 bg-slate-100 p-1 rounded-2xl w-fit border">
        <button
          onClick={() => setActiveTab("overview")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === "overview"
              ? "bg-[#5B3E96] text-white shadow-xs"
              : "text-slate-700 hover:text-slate-900"
          }`}
        >
          Platform Overview
        </button>
        <button
          onClick={() => setActiveTab("engagement")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === "engagement"
              ? "bg-[#5B3E96] text-white shadow-xs"
              : "text-slate-700 hover:text-slate-900"
          }`}
        >
          <Activity className="h-3.5 w-3.5 text-amber-300" />
          Real User Engagement & Retention
        </button>
      </div>

      {/* TAB 1: PLATFORM OVERVIEW (Keeps ALL original cards & functionality) */}
      {activeTab === "overview" && (
        <div className="space-y-8">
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
          <div className="grid gap-6 md:grid-cols-2">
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
                <p className="text-[10px] text-muted-foreground mt-0.5">Overview of affiliate referrers, real-time commissions, and payouts</p>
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
                    GH₵ {(
                      realtimeReferralMetrics?.total_paid_out ??
                      referrers.reduce((acc, u) => acc + Number(u.total_paid_out || u.referralEarnings || 0), 0)
                    ).toFixed(2)}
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
                  <span className="text-slate-600 font-medium">Network Liability</span>
                  <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold">
                    GH₵ {(
                      realtimeReferralMetrics?.total_liabilities ??
                      referrers.reduce((acc, u) => acc + Number(u.available_balance || 0) + Number(u.pending_balance || 0), 0)
                    ).toFixed(2)}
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

          {/* Formula System Usage & Real-Time Frequent Users Indicator */}
          <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-purple-100 text-[#5B3E96]">
                  <Calculator className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-serif text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    Formula System Analytics & Real-Time Frequent Users
                  </h3>
                  <p className="text-[10px] text-muted-foreground">
                    Live tracking of frequent learners accessing Adesua Formula System and interactive solvers
                  </p>
                </div>
              </div>
              <Badge className="bg-[#5B3E96] text-white font-bold text-[10px]">
                FE · Formula
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center py-2 bg-slate-50 rounded-xl border">
              <div>
                <p className="text-lg font-bold text-slate-900">{engagementMetrics.formulaEngagement.totalAccesses}</p>
                <p className="text-[10px] text-muted-foreground font-semibold">Total Formula Accesses</p>
              </div>
              <div>
                <p className="text-lg font-bold text-purple-700">{engagementMetrics.formulaEngagement.activeRealtimeCount}</p>
                <p className="text-[10px] text-muted-foreground font-semibold">Real-Time Active Users Today</p>
              </div>
              <div>
                <p className="text-lg font-bold text-amber-700">{engagementMetrics.formulaEngagement.frequentUsers.length}</p>
                <p className="text-[10px] text-muted-foreground font-semibold">Frequent Learner Solvers</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
              {/* Left 7 cols: Frequent Users Table */}
              <div className="lg:col-span-7 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Frequent Learner Solvers (Real-Time Users)
                </p>
                {engagementMetrics.formulaEngagement.frequentUsers.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-3">
                    No formula activity recorded yet. Logs update automatically as learners solve formulas.
                  </p>
                ) : (
                  <div className="max-h-[220px] overflow-y-auto divide-y pr-1">
                    {engagementMetrics.formulaEngagement.frequentUsers.map((u) => (
                      <div key={u.userId} className="flex items-center justify-between py-2 text-xs">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-800">{u.userName}</span>
                            <Badge variant="outline" className="text-[9px] font-mono">
                              {u.userLevel}
                            </Badge>
                            {u.isRealtime && (
                              <Badge className="bg-emerald-100 text-emerald-800 border-none text-[9px] font-bold">
                                ▲ Active Now
                              </Badge>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500">
                            Last solver activity: {new Date(u.lastAccessed).toLocaleString()}
                          </p>
                        </div>
                        <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold text-[10px]">
                          {u.accessCount} Formula Accesses
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right 5 cols: Top Accessed Formulas */}
              <div className="lg:col-span-5 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Top Accessed Formulas
                </p>
                {engagementMetrics.formulaEngagement.topFormulas.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-3">
                    Formula concepts will populate as learners open interactive solvers.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {engagementMetrics.formulaEngagement.topFormulas.map((item) => (
                      <div key={item.title} className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-50 border">
                        <span className="font-bold text-slate-800 truncate max-w-[180px]">{item.title}</span>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {item.count} Solves
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Cohorts and Category Spread */}
          <div className="grid gap-6 md:grid-cols-2">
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
          <div>
            <CompetencyHeatmap />
          </div>

          {/* Unified Administrative Audit Trail */}
          <div className="surface p-6 rounded-2xl border bg-card shadow-sm">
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
        </div>
      )}

      {/* TAB 2: REAL USER ENGAGEMENT & RETENTION (AU, RU, NUG, SA, LAD, ME, CM, UR) */}
      {activeTab === "engagement" && (
        <div className="space-y-8">
          {/* Header Banner */}
          <div className="rounded-3xl bg-gradient-to-r from-[#0F172A] via-[#1E1B4B] to-[#5B3E96] p-6 text-white shadow-md space-y-2">
            <div className="flex items-center gap-2">
              <Badge className="bg-amber-500 text-white font-bold text-[10px] uppercase">
                Real User Engagement & Retention Engine
              </Badge>
              <span className="text-xs text-purple-200">Live Timestamped Tracker</span>
            </div>
            <h2 className="font-serif text-2xl font-bold">User Engagement over Time (AU, RU, NUG, SA, LAD, ME, CM, UR)</h2>
            <p className="text-xs text-slate-200 leading-relaxed max-w-3xl">
              Automatic real user activity tracking across active sessions, material reads, completions, aptitude assessments, capacity challenge builds, and user cohort retention.
            </p>
          </div>

          {/* 8 Short-Named Metric High-Level Overview Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* 1. Active Users (AU) */}
            <div className="surface p-5 rounded-2xl border bg-card shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#5B3E96]" /> Active Users (AU)
                </span>
                <Badge className="bg-purple-100 text-[#5B3E96] font-bold text-[10px]">AU</Badge>
              </div>
              <div className="grid grid-cols-3 gap-1 text-center py-1 bg-slate-50 rounded-xl border">
                <div>
                  <p className="text-base font-extrabold text-slate-900">{engagementMetrics.activeUsers.dau}</p>
                  <p className="text-[9px] text-slate-500 uppercase font-bold">DAU</p>
                </div>
                <div>
                  <p className="text-base font-extrabold text-purple-700">{engagementMetrics.activeUsers.wau}</p>
                  <p className="text-[9px] text-slate-500 uppercase font-bold">WAU</p>
                </div>
                <div>
                  <p className="text-base font-extrabold text-blue-700">{engagementMetrics.activeUsers.mau}</p>
                  <p className="text-[9px] text-slate-500 uppercase font-bold">MAU</p>
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground">
                DAU/MAU Engagement Ratio: <strong className="text-slate-900">{engagementMetrics.activeUsers.dauMauRatio}%</strong>
              </p>
            </div>

            {/* 2. Returning Users (RU) */}
            <div className="surface p-5 rounded-2xl border bg-card shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Repeat className="h-4 w-4 text-emerald-600" /> Returning Users (RU)
                </span>
                <Badge className="bg-emerald-100 text-emerald-800 font-bold text-[10px]">RU</Badge>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-emerald-700">
                  {engagementMetrics.returningUsers.count} <span className="text-xs font-bold text-slate-500">Learners</span>
                </p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Returning User Rate: <strong className="text-emerald-700 font-extrabold">{engagementMetrics.returningUsers.ratePercent}%</strong> of learner base
                </p>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${engagementMetrics.returningUsers.ratePercent}%` }} />
              </div>
            </div>

            {/* 3. New User Growth (NUG) */}
            <div className="surface p-5 rounded-2xl border bg-card shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <TrendingUp className="h-4 w-4 text-blue-600" /> New User Growth (NUG)
                </span>
                <Badge className="bg-blue-100 text-blue-800 font-bold text-[10px]">NUG</Badge>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-blue-700">
                  +{engagementMetrics.newUserGrowth.newLast7Days} <span className="text-xs font-bold text-slate-500">New (7d)</span>
                </p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  +{engagementMetrics.newUserGrowth.newLast30Days} new registrations in last 30 days
                </p>
              </div>
            </div>

            {/* 4. Session Activity (SA) */}
            <div className="surface p-5 rounded-2xl border bg-card shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Activity className="h-4 w-4 text-amber-600" /> Session Activity (SA)
                </span>
                <Badge className="bg-amber-100 text-amber-800 font-bold text-[10px]">SA</Badge>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-amber-700">
                  {engagementMetrics.sessionActivity.totalSessionsLogged} <span className="text-xs font-bold text-slate-500">Sessions</span>
                </p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Recorded real user logins & active sessions
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: LAD, ME, CM, UR Detail Cards */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* 5. Last Active Date (LAD) */}
            <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-serif text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[#5B3E96]" /> Last Active Date (LAD)
                </h3>
                <Badge className="bg-purple-100 text-[#5B3E96] font-bold text-[10px]">LAD</Badge>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center py-2 bg-slate-50 rounded-xl border">
                <div>
                  <p className="text-base font-bold text-slate-900">{engagementMetrics.lastActiveDate.activeToday}</p>
                  <p className="text-[9px] text-slate-500 uppercase font-bold">Today</p>
                </div>
                <div>
                  <p className="text-base font-bold text-emerald-700">{engagementMetrics.lastActiveDate.activeThisWeek}</p>
                  <p className="text-[9px] text-slate-500 uppercase font-bold">This Wk</p>
                </div>
                <div>
                  <p className="text-base font-bold text-purple-700">{engagementMetrics.lastActiveDate.activeThisMonth}</p>
                  <p className="text-[9px] text-slate-500 uppercase font-bold">This Mo</p>
                </div>
                <div>
                  <p className="text-base font-bold text-amber-700">{engagementMetrics.lastActiveDate.inactiveLongTerm}</p>
                  <p className="text-[9px] text-slate-500 uppercase font-bold">Inactive</p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Most Recently Active Learners</p>
                <div className="max-h-[160px] overflow-y-auto divide-y pr-1">
                  {engagementMetrics.lastActiveDate.userActivityDates.slice(0, 5).map((u) => (
                    <div key={u.userId} className="flex items-center justify-between py-2 text-xs">
                      <div>
                        <p className="font-bold text-slate-800">{u.userName}</p>
                        <p className="text-[10px] text-slate-500">{u.userLevel} Learner</p>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline" className="text-[10px] font-mono">
                          {u.daysAgo === 0 ? "Active Today" : `${u.daysAgo}d ago`}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 6. Materials Engagement (ME) */}
            <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-serif text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-[#E87A24]" /> Materials Engagement (ME)
                </h3>
                <Badge className="bg-orange-100 text-[#E87A24] font-bold text-[10px]">ME</Badge>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center py-2 bg-slate-50 rounded-xl border">
                <div>
                  <p className="text-base font-bold text-slate-900">{engagementMetrics.materialsEngagement.accessedCount}</p>
                  <p className="text-[9px] text-slate-500 uppercase font-bold">Accessed</p>
                </div>
                <div>
                  <p className="text-base font-bold text-emerald-700">{engagementMetrics.materialsEngagement.completedCount}</p>
                  <p className="text-[9px] text-slate-500 uppercase font-bold">Completed</p>
                </div>
                <div>
                  <p className="text-base font-bold text-purple-700">{engagementMetrics.materialsEngagement.completionRatePercent}%</p>
                  <p className="text-[9px] text-slate-500 uppercase font-bold">Completion Rate</p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Most Engaged Learning Materials</p>
                {engagementMetrics.materialsEngagement.topAccessedMaterials.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">No material access logs recorded yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {engagementMetrics.materialsEngagement.topAccessedMaterials.map((item) => (
                      <div key={item.title} className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-50 border">
                        <span className="font-bold text-slate-800 truncate max-w-[200px]">{item.title}</span>
                        <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold text-[10px]">
                          {item.count} Reads
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* 7. Career Milestones (CM) */}
            <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-serif text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Trophy className="h-4 w-4 text-amber-600" /> Career Milestones (CM)
                </h3>
                <Badge className="bg-amber-100 text-amber-800 font-bold text-[10px]">CM</Badge>
              </div>

              <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl text-center">
                <p className="text-2xl font-extrabold text-amber-800">{engagementMetrics.careerMilestones.totalCompleted}</p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-900 mt-0.5">Total Career Development Milestones Completed</p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 bg-slate-50 rounded-xl border flex justify-between items-center">
                  <span className="text-slate-600 font-medium">Capacity Builds</span>
                  <span className="font-bold text-slate-900">{engagementMetrics.careerMilestones.capacityChallenges}</span>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border flex justify-between items-center">
                  <span className="text-slate-600 font-medium">Aptitude Assessments</span>
                  <span className="font-bold text-slate-900">{engagementMetrics.careerMilestones.assessmentsTaken}</span>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border flex justify-between items-center">
                  <span className="text-slate-600 font-medium">Portfolio Showcase</span>
                  <span className="font-bold text-slate-900">{engagementMetrics.careerMilestones.portfolioProjects}</span>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border flex justify-between items-center">
                  <span className="text-slate-600 font-medium">Code Practice Exercises</span>
                  <span className="font-bold text-slate-900">{engagementMetrics.careerMilestones.codePracticeExercises}</span>
                </div>
              </div>
            </div>

            {/* 8. User Retention (UR) */}
            <div className="surface p-6 rounded-2xl border bg-card space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-serif text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <UserCheck className="h-4 w-4 text-emerald-600" /> User Retention (UR)
                </h3>
                <Badge className="bg-emerald-100 text-emerald-800 font-bold text-[10px]">UR</Badge>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center py-2 bg-slate-50 rounded-xl border">
                <div>
                  <p className="text-base font-bold text-slate-900">{engagementMetrics.userRetention.day1Rate}%</p>
                  <p className="text-[9px] text-slate-500 uppercase font-bold">Day 1 Retention</p>
                </div>
                <div>
                  <p className="text-base font-bold text-emerald-700">{engagementMetrics.userRetention.day7Rate}%</p>
                  <p className="text-[9px] text-slate-500 uppercase font-bold">Day 7 Retention</p>
                </div>
                <div>
                  <p className="text-base font-bold text-purple-700">{engagementMetrics.userRetention.day30Rate}%</p>
                  <p className="text-[9px] text-slate-500 uppercase font-bold">Day 30 Retention</p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Cohort Retention Summary</p>
                <div className="space-y-1.5">
                  {engagementMetrics.userRetention.cohorts.map((c) => (
                    <div key={c.cohort} className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-50 border">
                      <div>
                        <p className="font-bold text-slate-800">{c.cohort}</p>
                        <p className="text-[10px] text-slate-500">{c.activeLater} of {c.registered} active</p>
                      </div>
                      <Badge className="bg-emerald-100 text-emerald-800 border-none font-bold text-[10px]">
                        {c.retentionRate}% Retained
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Real-time Activity Feed */}
          <div className="surface p-6 rounded-2xl border bg-card shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-serif text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Activity className="h-4 w-4 text-[#5B3E96]" /> Live Real-Time User Activity Stream
              </h3>
              <span className="text-[10px] text-muted-foreground">{userActivityLogs.length} activity records logged</span>
            </div>

            {userActivityLogs.length === 0 ? (
              <p className="text-xs text-muted-foreground italic py-4">No live user activities recorded yet. Activity logs stream automatically as users interact with the platform.</p>
            ) : (
              <div className="max-h-[320px] overflow-y-auto divide-y">
                {userActivityLogs.slice(0, 15).map((log) => (
                  <div key={log.id} className="flex items-start justify-between gap-4 py-2 text-[11px]">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge className="text-[9px] font-bold uppercase tracking-wider bg-purple-100 text-[#5B3E96]">
                          {log.type.replace(/_/g, " ")}
                        </Badge>
                        <span className="font-bold text-slate-800">{log.userName || "Learner"}</span>
                        <span className="text-[10px] text-slate-500 font-mono">({log.userLevel})</span>
                      </div>
                      <p className="truncate text-slate-700 mt-0.5">{log.action}</p>
                      {log.details && <p className="truncate text-[10px] text-slate-500">{log.details}</p>}
                    </div>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
