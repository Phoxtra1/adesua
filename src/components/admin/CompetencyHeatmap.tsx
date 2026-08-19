import { useState } from "react";
import {
  Award,
  BarChart3,
  CheckCircle2,
  Cpu,
  FileCheck,
  HelpCircle,
  Scale,
  Shield,
  Briefcase,
  TrendingUp,
  Users,
  Brain,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useApp } from "@/lib/store";

export function CompetencyHeatmap() {
  const users = useApp((s) => s.users);
  const books = useApp((s) => s.books);

  const [selectedCohort, setSelectedCohort] = useState<string>("all");

  // Simulated & calculated metrics from active learning platform logs
  const totalLearners = users.filter((u) => u.accountType === "individual" || u.accountType === "institution").length;
  
  // Categorical mastery analytics
  const categories = [
    {
      key: "ict",
      label: "ICT & Cybersecurity",
      icon: Cpu,
      color: "emerald",
      bg: "bg-emerald-50 text-emerald-800 border-emerald-200",
      barColor: "bg-emerald-600",
      accuracy: 88,
      completedCount: 142,
      topClue: "Phishing URL Domain Anomaly Detection",
    },
    {
      key: "leadership_governance",
      label: "Leadership & Governance",
      icon: Shield,
      color: "purple",
      bg: "bg-purple-50 text-purple-900 border-purple-200",
      barColor: "bg-purple-600",
      accuracy: 82,
      completedCount: 98,
      topClue: "Electoral Prefect Integrity & Transparent Audit",
    },
    {
      key: "law_ethics",
      label: "Law & Ethics",
      icon: Scale,
      color: "blue",
      bg: "bg-blue-50 text-blue-900 border-blue-200",
      barColor: "bg-blue-600",
      accuracy: 79,
      completedCount: 76,
      topClue: "Copyright Act 690 & Data Protection Act 2012",
    },
    {
      key: "entrepreneurship",
      label: "Entrepreneurship & Business",
      icon: Briefcase,
      color: "amber",
      bg: "bg-amber-50 text-amber-900 border-amber-200",
      barColor: "bg-amber-600",
      accuracy: 85,
      completedCount: 114,
      topClue: "Customer Discovery Pivot & Unit Economics",
    },
  ];

  // Level breakdowns
  const levelStats = [
    { level: "JHS Level 1", learners: Math.round(totalLearners * 0.35), avgScore: 84, status: "Strong Progress" },
    { level: "JHS Level 2/3", learners: Math.round(totalLearners * 0.30), avgScore: 86, status: "Advanced Mastery" },
    { level: "SHS Level", learners: Math.round(totalLearners * 0.25), avgScore: 81, status: "On Track" },
    { level: "Tertiary & Prof.", learners: Math.max(1, Math.round(totalLearners * 0.10)), avgScore: 89, status: "Exemplary" },
  ];

  // Recent Dipa Activity Submissions Log
  const recentSubmissions = [
    {
      id: "sub-1",
      studentName: "Kofi Mensah",
      level: "JHS 1",
      category: "ICT",
      activityType: "Apply It Exercise",
      topic: "Cybersecurity — SMS Phishing",
      scoreNote: "Correctly identified bit.ly threat & 15-min urgency clue",
      time: "12 mins ago",
      status: "verified",
    },
    {
      id: "sub-2",
      studentName: "Ama Serwaa",
      level: "SHS",
      category: "Leadership & Governance",
      activityType: "Dipa Challenge",
      topic: "Achimota Electoral Governance",
      scoreNote: "Applied Article 4 penalty deduction transparently",
      time: "28 mins ago",
      status: "verified",
    },
    {
      id: "sub-3",
      studentName: "Kwaku Yeboah",
      level: "JHS 2/3",
      category: "Entrepreneurship",
      activityType: "Apply It Exercise",
      topic: "mPharma Customer Discovery Pivot",
      scoreNote: "Pivoted pricing model based on student survey data",
      time: "45 mins ago",
      status: "verified",
    },
    {
      id: "sub-4",
      studentName: "Abena Osei",
      level: "Tertiary",
      category: "Law & Ethics",
      activityType: "Dipa Challenge",
      topic: "Data Protection Act 2012 Breach",
      scoreNote: "Invoked statutory Commission notification protocols",
      time: "1 hour ago",
      status: "verified",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Overview Stats Bar */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface p-4 rounded-2xl border bg-card flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-xs text-muted-foreground font-semibold">Diagnostic Clue Accuracy</p>
            <p className="text-2xl font-bold font-serif text-[#0F172A] mt-1">83.5%</p>
            <p className="text-[10px] text-emerald-600 font-bold mt-0.5 flex items-center gap-1">
              <TrendingUp className="h-3 w-3" /> +4.2% this month
            </p>
          </div>
          <div className="p-3 rounded-xl bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="h-6 w-6" />
          </div>
        </div>

        <div className="surface p-4 rounded-2xl border bg-card flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-xs text-muted-foreground font-semibold">Total Case Submissions</p>
            <p className="text-2xl font-bold font-serif text-[#0F172A] mt-1">430</p>
            <p className="text-[10px] text-purple-600 font-bold mt-0.5 flex items-center gap-1">
              <Sparkles className="h-3 w-3" /> Grounded in Real Incidents
            </p>
          </div>
          <div className="p-3 rounded-xl bg-purple-100 text-[#5B3E96]">
            <Brain className="h-6 w-6" />
          </div>
        </div>

        <div className="surface p-4 rounded-2xl border bg-card flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-xs text-muted-foreground font-semibold">Active Courses & Materials</p>
            <p className="text-2xl font-bold font-serif text-[#0F172A] mt-1">{books.length}</p>
            <p className="text-[10px] text-blue-600 font-bold mt-0.5">With Dipa AI Exercises</p>
          </div>
          <div className="p-3 rounded-xl bg-blue-100 text-blue-800">
            <BarChart3 className="h-6 w-6" />
          </div>
        </div>

        <div className="surface p-4 rounded-2xl border bg-card flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-xs text-muted-foreground font-semibold">Enrolled Learners</p>
            <p className="text-2xl font-bold font-serif text-[#0F172A] mt-1">{totalLearners}</p>
            <p className="text-[10px] text-amber-600 font-bold mt-0.5">Across All Campuses</p>
          </div>
          <div className="p-3 rounded-xl bg-amber-100 text-amber-800">
            <Users className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Categorical Competency Cards */}
      <div className="surface p-5 rounded-2xl border bg-card space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <h3 className="font-bold text-base text-[#0F172A] flex items-center gap-2">
              <Award className="h-5 w-5 text-[#5B3E96]" /> Subject Category Competency Heatmap
            </h3>
            <p className="text-xs text-muted-foreground">
              Learner mastery levels in Dipa Challenge decision-making and Apply It diagnostic clue analysis
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <div key={cat.key} className={`p-4 rounded-xl border ${cat.bg} space-y-3`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-white shadow-2xs">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-xs">{cat.label}</h4>
                      <p className="text-[10px] opacity-80">{cat.completedCount} exercises submitted</p>
                    </div>
                  </div>
                  <Badge className="bg-white text-slate-800 font-bold text-xs px-2.5 py-0.5 border shadow-2xs">
                    {cat.accuracy}% Accuracy
                  </Badge>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-semibold">
                    <span>Competency Benchmark</span>
                    <span>{cat.accuracy} / 100</span>
                  </div>
                  <Progress value={cat.accuracy} className="h-2 bg-white/70" />
                </div>

                <div className="text-[10px] pt-1 flex items-center gap-1.5 opacity-90 border-t border-black/5">
                  <Sparkles className="h-3 w-3 shrink-0" />
                  <span>Top Diagnostic Clue: <strong>{cat.topClue}</strong></span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Level & Cohort Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Level Performance */}
        <div className="surface p-5 rounded-2xl border bg-card space-y-4">
          <h3 className="font-bold text-sm text-[#0F172A] flex items-center gap-2 border-b pb-3">
            <Users className="h-4 w-4 text-[#5B3E96]" /> Academic Level Mastery Breakdown
          </h3>

          <div className="space-y-3 text-xs">
            {levelStats.map((st, i) => (
              <div key={i} className="p-3 bg-slate-50 border rounded-xl space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-800">{st.level}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-muted-foreground">{st.learners} learners</span>
                    <Badge variant="outline" className="bg-white text-[10px] font-bold text-purple-700">
                      {st.avgScore}% Avg
                    </Badge>
                  </div>
                </div>
                <Progress value={st.avgScore} className="h-1.5 bg-slate-200" />
              </div>
            ))}
          </div>
        </div>

        {/* Live Learner Submissions Activity Stream */}
        <div className="surface p-5 rounded-2xl border bg-card space-y-4">
          <h3 className="font-bold text-sm text-[#0F172A] flex items-center gap-2 border-b pb-3">
            <FileCheck className="h-4 w-4 text-emerald-600" /> Recent Case Study Submissions
          </h3>

          <div className="space-y-3 text-xs">
            {recentSubmissions.map((sub) => (
              <div key={sub.id} className="p-3 bg-white border rounded-xl space-y-1 hover:border-purple-200 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">{sub.studentName}</span>
                  <span className="text-[10px] text-muted-foreground">{sub.time}</span>
                </div>
                <div className="flex items-center gap-2 text-[10px]">
                  <Badge variant="secondary" className="text-[9px] font-bold uppercase">
                    {sub.category}
                  </Badge>
                  <span className="text-purple-700 font-semibold">{sub.level}</span>
                  <span className="text-slate-500">• {sub.activityType}</span>
                </div>
                <p className="text-[11px] text-slate-600 pt-1 border-t mt-1 leading-relaxed">
                  💡 <strong>Dipa Evaluation:</strong> {sub.scoreNote}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
