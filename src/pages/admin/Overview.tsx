import { useEffect, useState } from "react";
import { useApp } from "@/lib/store";
import { useExaminer } from "@/lib/examinerStore";
import { appwrite } from "@/lib/appwrite";
import { callAdminFn } from "@/lib/edgeFn";
import { AdminLayout } from "./AdminLayout";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { Users, BookOpen, ArrowRight, Building2, Share2, ShieldCheck, CreditCard } from "lucide-react";

import { PhaseActivationPanel } from "@/components/admin/PhaseActivationPanel";

import { isUserOnline } from "@/lib/types";

export default function AdminOverview() {
  const navigate = useNavigate();
  const rawUsers = useApp((s) => s.users);
  const users = Array.isArray(rawUsers) ? rawUsers : [];
  const rawBooks = useApp((s) => s.books);
  const books = Array.isArray(rawBooks) ? rawBooks : [];
  const adminMetrics = useApp((s) => s.metrics);

  const rawOrganizations = useExaminer((s) => s.organizations);
  const organizations = Array.isArray(rawOrganizations) ? rawOrganizations : [];
  const rawExaminerSubs = useExaminer((s) => s.subscriptions);
  const examinerSubs = Array.isArray(rawExaminerSubs) ? rawExaminerSubs : [];

  const [realtimeReferrerCount, setRealtimeReferrerCount] = useState<number | null>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("adesua_cached_referrer_count_v1");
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
            setRealtimeReferrerCount(data.referrers.length);
            localStorage.setItem("adesua_cached_referrer_count_v1", JSON.stringify(data.referrers.length));
            localStorage.setItem("adesua_cached_referrers_v1", JSON.stringify(data.referrers));
          }
          if (data.metrics) {
            localStorage.setItem("adesua_cached_referral_metrics_v1", JSON.stringify(data.metrics));
          }
          return;
        }
      } catch {}

      try {
        const res = await appwrite.listDocuments("referrers");
        if (active && Array.isArray(res?.documents)) {
          setRealtimeReferrerCount(res.documents.length);
          localStorage.setItem("adesua_cached_referrer_count_v1", JSON.stringify(res.documents.length));
          localStorage.setItem("adesua_cached_referrers_v1", JSON.stringify(res.documents));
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

  const learners = users.filter((u) => u.accountType !== "admin");
  const pendingCount = learners.filter((u) => u.status === "pending" || u.status === "info_requested").length;
  const onlineCount = learners.filter((u) => isUserOnline(u)).length;

  const totalLearners = learners.length;
  const pendingApprovals = pendingCount;
  const learnersOnline = onlineCount;
  const totalBooks = books.length;

  const totalInstitutions = organizations.length;
  const fallbackReferrerCount = users.filter((u) => u.referralCode || u.isReferrer).length;
  const totalReferrers = realtimeReferrerCount ?? fallbackReferrerCount;
  const institutionSubscribers = examinerSubs.filter((s) => s.status === "active").length;
  const learnerSubscribers = learners.filter((u) => u.subscriptionStatus === "active" || u.isPro).length;

  const metrics = [
    { label: "Total Learners", value: totalLearners, icon: Users, color: "text-[#5B3E96] bg-purple-50" },
    { label: "Pending Approvals", value: pendingApprovals, icon: Users, color: "text-amber-600 bg-amber-50" },
    { label: "Learners Online", value: learnersOnline, icon: Users, color: "text-emerald-600 bg-emerald-50" },
    { label: "Learning Materials", value: totalBooks, icon: BookOpen, color: "text-blue-600 bg-blue-50" },
    { label: "Total Institutions", value: totalInstitutions, icon: Building2, color: "text-indigo-600 bg-indigo-50" },
    { label: "Total Referrers", value: totalReferrers, icon: Share2, color: "text-teal-600 bg-teal-50" },
    { label: "Institution Subscribers", value: institutionSubscribers, icon: ShieldCheck, color: "text-violet-600 bg-violet-50" },
    { label: "Learner Subscribers", value: learnerSubscribers, icon: CreditCard, color: "text-rose-600 bg-rose-50" },
  ];

  const quickActions = [
    { label: "Add Learning Material", path: "/admin/learning-materials/create", desc: "Upload PDFs, EPUBs or processed text" },
    { label: "Create Career Pathway", path: "/admin/career-pathways/create", desc: "Define salaries, training, and pros/cons" },
    { label: "Manage Opportunities", path: "/admin/opportunities", desc: "Review, edit, and publish discovered opportunities" },
    { label: "Create Scholarship", path: "/admin/scholarships/create", desc: "Announce fully or partially funded grants" },
  ];

  return (
    <AdminLayout activeKey="overview">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-foreground">Admin Console</h1>
          <p className="text-sm text-muted-foreground mt-1">Platform management, stats, and real-time user configurations</p>
        </div>
        <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 font-bold px-3 py-1 border border-emerald-100">
          ● Platform Online
        </Badge>
      </div>

      {/* Metrics Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.label} className="surface p-5 rounded-2xl border bg-card shadow-sm flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold font-serif text-foreground">{m.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{m.label}</p>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${m.color}`}>
              <m.icon className="h-5 w-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Phase 3 & 4 System Auto-Update Panel */}
      <PhaseActivationPanel />

      {/* Quick Actions Panel */}
      <div className="mt-8">
        <h2 className="font-bold font-serif text-foreground text-sm mb-4">Quick Administrative Tasks</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((act) => (
            <div
              key={act.label}
              onClick={() => navigate(act.path)}
              className="group surface p-5 rounded-2xl border bg-card cursor-pointer hover:border-[#5B3E96] transition-all flex flex-col justify-between"
            >
              <div>
                <h3 className="font-bold text-xs text-foreground group-hover:text-accent">{act.label}</h3>
                <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">{act.desc}</p>
              </div>
              <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-[#5B3E96]">
                <span>Launch form</span>
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
