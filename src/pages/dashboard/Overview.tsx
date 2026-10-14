import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useApp, useProgress } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BookOpen,
  Flame,
  Trophy,
  Star,
  Wrench,
  Cpu,
  FlaskConical,
  Ruler,
  Mountain,
  Sprout,
  Zap,
  ArrowRight,
  Sparkles,
} from "lucide-react";

export default function UserOverview() {
  const navigate = useNavigate();
  const currentUser = useApp((s) => s.currentUser());
  const user = currentUser || { name: "Learner", level: "SHS", institution: "" };
  const allBooks = useApp((s) => s.books);
  const allCareers = useApp((s) => s.careers);
  const allScholarships = useApp((s) => s.scholarships);
  const allOpportunities = useApp((s) => s.opportunities);
  const books = useMemo(() => (Array.isArray(allBooks) ? allBooks : []).filter((b) => b.status === "published" || (b as any).published !== false), [allBooks]);
  const careers = useMemo(() => (Array.isArray(allCareers) ? allCareers : []).filter((c) => c.published !== false), [allCareers]);
  const scholarships = useMemo(() => (Array.isArray(allScholarships) ? allScholarships : []).filter((x) => x.published !== false), [allScholarships]);
  const opportunities = useMemo(() => (Array.isArray(allOpportunities) ? allOpportunities : []).filter((x) => x.published !== false), [allOpportunities]);
  const progress = useProgress();

  const stats = [
    { label: "Lessons completed", value: progress?.completedLessons ?? 0, icon: BookOpen },
    { label: "Day streak", value: progress?.streak ?? 0, icon: Flame },
    { label: "Achievements", value: progress?.achievements?.length ?? 0, icon: Trophy },
    { label: "Assessments", value: progress?.assessments?.length ?? 0, icon: Star },
  ];

  return (
    <UserLayout activeKey="overview">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold">Akwaaba, {user?.name?.split(" ")[0]}</h1>
          <p className="text-sm text-muted-foreground mt-1">{user?.level}{user?.institution ? ` · ${user.institution}` : ""}</p>
        </div>

        <Button
          onClick={() => navigate("/adisunya")}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs px-4 h-9 shadow-lg shadow-emerald-950/20 rounded-xl"
        >
          <Wrench className="h-4 w-4 mr-2" />
          Open Adisunya Studio
          <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
        </Button>
      </div>

      {/* Hero Showcase: Adisunya Practical Intelligence Studio Center Stage */}
      <div className="mb-6 rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-slate-800 p-6 shadow-2xl relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage: `linear-gradient(#10b981 1px, transparent 1px), linear-gradient(90deg, #10b981 1px, transparent 1px)`,
            backgroundSize: "36px 36px",
          }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40 text-[10px] font-mono uppercase tracking-wider">
                <Sparkles className="h-3 w-3 mr-1" />
                Universal Practical Intelligence
              </Badge>
              <Badge variant="outline" className="border-slate-700 text-slate-300 text-[10px] font-mono">
                Basic JHS → Professional
              </Badge>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Adesua Practical Studio
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Step into the universal practical workbench. Practice real-world computer hardware assembly, precision agronomy telemetry (CassavaMax), virtual chemistry reactions, coordinate geometry calculations, and topographic contour surveying.
            </p>

            {/* Quick-Launch Studio Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/practical")}
                className="text-xs h-8 border-purple-500/40 bg-purple-950/30 text-purple-300 hover:bg-purple-900/50"
              >
                <Cpu className="h-3.5 w-3.5 mr-1.5 text-purple-400" />
                ICT Hardware
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/practical")}
                className="text-xs h-8 border-cyan-500/40 bg-cyan-950/30 text-cyan-300 hover:bg-cyan-900/50"
              >
                <FlaskConical className="h-3.5 w-3.5 mr-1.5 text-cyan-400" />
                Virtual Science Lab
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/practical")}
                className="text-xs h-8 border-blue-500/40 bg-blue-950/30 text-blue-300 hover:bg-blue-900/50"
              >
                <Ruler className="h-3.5 w-3.5 mr-1.5 text-blue-400" />
                Math Geometry
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/practical")}
                className="text-xs h-8 border-emerald-500/40 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-900/50"
              >
                <Mountain className="h-3.5 w-3.5 mr-1.5 text-emerald-400" />
                Geography Contours
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/practical")}
                className="text-xs h-8 border-green-500/40 bg-green-950/30 text-green-300 hover:bg-green-900/50"
              >
                <Sprout className="h-3.5 w-3.5 mr-1.5 text-green-400" />
                CassavaMax Agro
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/practical")}
                className="text-xs h-8 border-amber-500/40 bg-amber-950/30 text-amber-300 hover:bg-amber-900/50"
              >
                <Zap className="h-3.5 w-3.5 mr-1.5 text-amber-400" />
                Electrical Trades
              </Button>
            </div>
          </div>

          <Button
            size="lg"
            onClick={() => navigate("/practical")}
            className="h-12 px-6 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs tracking-wide uppercase rounded-xl shrink-0 shadow-lg shadow-emerald-900/30"
          >
            Launch Practical Studio
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="surface p-5 rounded-2xl border bg-card shadow-[0_2px_15px_-3px_rgba(0,0,0,0.02)]">
            <s.icon className="h-5 w-5 text-action text-[#E87A24]" />
            <p className="display mt-3 text-3xl font-semibold">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-4">
        {[
          ["Library", books.length, "study materials available"],
          ["Career Pathways", careers.length, "published pathways"],
          ["Opportunities", opportunities.length, "active listings"],
          ["Scholarships", scholarships.length, "open funding grants"],
        ].map(([t, n, s]) => (
          <div key={t as string} className="surface p-5 rounded-2xl border bg-card">
            <p className="text-sm font-semibold">{t as string}</p>
            <p className="display mt-2 text-2xl font-semibold">{n as number}</p>
            <p className="text-xs text-muted-foreground">{s as string}</p>
          </div>
        ))}
      </div>
    </UserLayout>
  );
}
