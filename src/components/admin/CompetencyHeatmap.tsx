import { useEffect } from "react";
import {
  Award,
  BarChart3,
  CheckCircle2,
  Cpu,
  FileCheck,
  Scale,
  Shield,
  Briefcase,
  Users,
  Brain,
  Sparkles,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useApp } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";

const THEME: Record<string, { icon: typeof Cpu; bg: string }> = {
  ict: { icon: Cpu, bg: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  leadership_governance: { icon: Shield, bg: "bg-purple-50 text-purple-900 border-purple-200" },
  law_ethics: { icon: Scale, bg: "bg-blue-50 text-blue-900 border-blue-200" },
  entrepreneurship: { icon: Briefcase, bg: "bg-amber-50 text-amber-900 border-amber-200" },
};

const ACTIVITY_LABEL: Record<string, string> = {
  challenge: "Dipa Challenge",
  apply_it: "Apply It Exercise",
  think_deeper: "Think Deeper",
  reflection: "Literature Reflection",
  leadership: "Leadership Experience",
};

function ago(iso: string) {
  const diff = Date.now() - Date.parse(iso);
  const m = Math.round(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min${m === 1 ? "" : "s"} ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString();
}

const Empty = ({ text }: { text: string }) => (
  <p className="text-xs text-muted-foreground py-6 text-center">{text}</p>
);

export function CompetencyHeatmap() {
  const books = useApp((s) => s.books);
  const competency = useApp((s) => s.competency);
  const refreshAdmin = useApp((s) => s.refreshAdmin);

  // Live stream: every new learner submission refreshes the analytics.
  useEffect(() => {
    const channel = supabase
      .channel(`competency-live-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "activity_submissions" },
        () => void refreshAdmin(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [refreshAdmin]);

  const categories = competency?.categories ?? [];
  const levels = competency?.levels ?? [];
  const recent = competency?.recent ?? [];

  const cards = [
    {
      label: "Diagnostic Clue Accuracy",
      value:
        competency?.averageAccuracy != null ? `${competency.averageAccuracy}%` : "—",
      note:
        competency?.gradedSubmissions
          ? `${competency.gradedSubmissions} graded responses`
          : "Awaiting graded responses",
      icon: CheckCircle2,
      tone: "bg-emerald-100 text-emerald-800",
    },
    {
      label: "Total Case Submissions",
      value: String(competency?.totalSubmissions ?? 0),
      note: "Dipa Challenge & Apply It activity",
      icon: Brain,
      tone: "bg-purple-100 text-[#5B3E96]",
    },
    {
      label: "Active Courses & Materials",
      value: String(books.length),
      note: "Published learning materials",
      icon: BarChart3,
      tone: "bg-blue-100 text-blue-800",
    },
    {
      label: "Participating Learners",
      value: String(competency?.activeLearners ?? 0),
      note: "Learners with recorded submissions",
      icon: Users,
      tone: "bg-amber-100 text-amber-800",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="surface p-4 rounded-2xl border bg-card flex items-center justify-between shadow-2xs"
            >
              <div>
                <p className="text-xs text-muted-foreground font-semibold">{c.label}</p>
                <p className="text-2xl font-bold font-serif text-[#0F172A] mt-1">{c.value}</p>
                <p className="text-[10px] text-muted-foreground font-bold mt-0.5">{c.note}</p>
              </div>
              <div className={`p-3 rounded-xl ${c.tone}`}>
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="surface p-5 rounded-2xl border bg-card space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <h3 className="font-bold text-base text-[#0F172A] flex items-center gap-2">
              <Award className="h-5 w-5 text-[#5B3E96]" /> Subject Category Competency Heatmap
            </h3>
            <p className="text-xs text-muted-foreground">
              Learner mastery levels in Dipa Challenge decision-making and Apply It diagnostic clue
              analysis
            </p>
          </div>
        </div>

        {categories.length === 0 ? (
          <Empty text="No learner submissions recorded yet. Mastery levels appear here as learners complete Dipa Challenge and Apply It activities." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {categories.map((cat) => {
              const theme = THEME[cat.key] ?? {
                icon: Wrench,
                bg: "bg-slate-50 text-slate-800 border-slate-200",
              };
              const Icon = theme.icon;
              return (
                <div key={cat.key} className={`p-4 rounded-xl border ${theme.bg} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-white shadow-2xs">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs">{cat.label}</h4>
                        <p className="text-[10px] opacity-80">
                          {cat.submissions} exercise{cat.submissions === 1 ? "" : "s"} submitted
                        </p>
                      </div>
                    </div>
                    <Badge className="bg-white text-slate-800 font-bold text-xs px-2.5 py-0.5 border shadow-2xs">
                      {cat.accuracy != null ? `${cat.accuracy}% Accuracy` : "Ungraded"}
                    </Badge>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-semibold">
                      <span>Competency Benchmark</span>
                      <span>{cat.accuracy != null ? `${cat.accuracy} / 100` : "—"}</span>
                    </div>
                    <Progress value={cat.accuracy ?? 0} className="h-2 bg-white/70" />
                  </div>

                  {cat.topClue && (
                    <div className="text-[10px] pt-1 flex items-center gap-1.5 opacity-90 border-t border-black/5">
                      <Sparkles className="h-3 w-3 shrink-0" />
                      <span>
                        Most analysed case: <strong>{cat.topClue}</strong>
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="surface p-5 rounded-2xl border bg-card space-y-4">
          <h3 className="font-bold text-sm text-[#0F172A] flex items-center gap-2 border-b pb-3">
            <Users className="h-4 w-4 text-[#5B3E96]" /> Academic Level Mastery Breakdown
          </h3>

          {levels.length === 0 ? (
            <Empty text="No level data yet." />
          ) : (
            <div className="space-y-3 text-xs">
              {levels.map((st) => (
                <div key={st.level} className="p-3 bg-slate-50 border rounded-xl space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-800">{st.level}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-muted-foreground">
                        {st.learners} learner{st.learners === 1 ? "" : "s"} · {st.submissions} subs
                      </span>
                      <Badge
                        variant="outline"
                        className="bg-white text-[10px] font-bold text-purple-700"
                      >
                        {st.avgScore != null ? `${st.avgScore}% Avg` : "Ungraded"}
                      </Badge>
                    </div>
                  </div>
                  <Progress value={st.avgScore ?? 0} className="h-1.5 bg-slate-200" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="surface p-5 rounded-2xl border bg-card space-y-4">
          <h3 className="font-bold text-sm text-[#0F172A] flex items-center gap-2 border-b pb-3">
            <FileCheck className="h-4 w-4 text-emerald-600" /> Recent Case Study Submissions
          </h3>

          {recent.length === 0 ? (
            <Empty text="No submissions yet." />
          ) : (
            <div className="space-y-3 text-xs max-h-[420px] overflow-y-auto pr-1">
              {recent.map((sub) => (
                <div
                  key={sub.id}
                  className="p-3 bg-white border rounded-xl space-y-1 hover:border-purple-200 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">{sub.learner}</span>
                    <span className="text-[10px] text-muted-foreground">{ago(sub.at)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] flex-wrap">
                    <Badge variant="secondary" className="text-[9px] font-bold uppercase">
                      {sub.category}
                    </Badge>
                    <span className="text-purple-700 font-semibold">{sub.level}</span>
                    <span className="text-slate-500">
                      • {ACTIVITY_LABEL[sub.activityType] ?? sub.activityType}
                    </span>
                    {sub.score != null && (
                      <span className="text-emerald-700 font-bold">{sub.score}%</span>
                    )}
                  </div>
                  {sub.topic && (
                    <p className="text-[10px] text-slate-500">{sub.topic}</p>
                  )}
                  {sub.evaluation && (
                    <p className="text-[11px] text-slate-600 pt-1 border-t mt-1 leading-relaxed line-clamp-3">
                      <strong>Dipa Evaluation:</strong> {sub.evaluation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
