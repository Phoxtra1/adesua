import { useState, useMemo } from "react";
import { UserLayout } from "@/pages/dashboard/UserLayout";
import { PRACTICAL_ACTIVITIES, Discipline, PracticalActivity } from "@/lib/practicalActivitiesData";
import { PracticalEngineWorkspace } from "@/components/practical/PracticalEngineWorkspace";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sparkles,
  FlaskConical,
  Calculator,
  Sprout,
  Compass,
  BookOpen,
  Cpu,
  Search,
  Clock,
  ArrowRight,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Bookmark
} from "lucide-react";

const DISCIPLINE_METADATA: Record<
  Discipline | "all",
  { label: string; icon: any; color: string; description: string }
> = {
  all: {
    label: "All Disciplines",
    icon: Sparkles,
    color: "text-[#5B3E96] bg-purple-50 dark:bg-purple-950/40 border-purple-200",
    description: "Explore all interactive practical environments across Science, Math, Agriculture, History, ICT & Geography.",
  },
  science: {
    label: "Science",
    icon: FlaskConical,
    color: "text-blue-600 bg-blue-50 dark:bg-blue-950/40 border-blue-200",
    description: "Assemble equipment, connect electrical components, adjust experimental variables, and diagnose faults.",
  },
  mathematics: {
    label: "Mathematics",
    icon: Calculator,
    color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40 border-amber-200",
    description: "Manipulate shapes, explore spatial geometry, calculate measurements, and apply mathematical models.",
  },
  agriculture: {
    label: "Agriculture",
    icon: Sprout,
    color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200",
    description: "Explore planting spacing, soil pH balance, irrigation requirements, and crop yield optimization.",
  },
  geography: {
    label: "Geography & Surveying",
    icon: Compass,
    color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200",
    description: "Interpret contour maps, calculate land gradients, examine terrain, and construct elevation profiles.",
  },
  history: {
    label: "History",
    icon: BookOpen,
    color: "text-rose-600 bg-rose-50 dark:bg-rose-950/40 border-rose-200",
    description: "Examine primary source evidence, assess reliability, compare conflicting accounts, and construct timelines.",
  },
  ict: {
    label: "ICT & Technical",
    icon: Cpu,
    color: "text-cyan-600 bg-cyan-50 dark:bg-cyan-950/40 border-cyan-200",
    description: "Configure network topologies, static IPv4 subnets, ping diagnostics, and troubleshoot hardware interfaces.",
  },
};

export default function PracticalSpace() {
  const [selectedDiscipline, setSelectedDiscipline] = useState<Discipline | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeActivity, setActiveActivity] = useState<PracticalActivity | null>(null);

  const filteredActivities = useMemo(() => {
    return PRACTICAL_ACTIVITIES.filter((act) => {
      const matchesDiscipline = selectedDiscipline === "all" || act.discipline === selectedDiscipline;
      const matchesSearch =
        act.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        act.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        act.learningObjectives.some((o) => o.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesDiscipline && matchesSearch;
    });
  }, [selectedDiscipline, searchQuery]);

  return (
    <UserLayout activeKey="practical-space">
      <div className="space-y-8 max-w-7xl mx-auto pb-12">
        {activeActivity ? (
          <PracticalEngineWorkspace
            key={activeActivity.id}
            activity={activeActivity}
            onBack={() => setActiveActivity(null)}
          />
        ) : (
          <>
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-[#0F172A] via-[#1E1B4B] to-[#5B3E96] rounded-3xl p-8 text-white shadow-xl relative overflow-hidden border border-purple-900/30">
              <div className="max-w-3xl space-y-3 relative z-10">
                <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/20 px-3.5 py-1 text-xs font-bold text-amber-300 border border-amber-400/30">
                  <Sparkles className="h-3.5 w-3.5 text-amber-400 animate-pulse" />
                  <span>Central Practical Learning Environment</span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-serif font-extrabold tracking-tight text-white leading-snug">
                  Practical Space
                </h1>
                <p className="text-sm text-purple-100/90 leading-relaxed font-sans">
                  Adesua is an interactive practical learning environment that enables learners to practise, test, and develop their understanding across different disciplines, whenever and wherever they need.
                </p>
              </div>
            </div>

            {/* Search & Discipline Filter Bar */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search practical labs, equipment, or concepts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 text-xs"
                />
              </div>

              {/* Discipline Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
                {(Object.keys(DISCIPLINE_METADATA) as (Discipline | "all")[]).map((disc) => {
                  const meta = DISCIPLINE_METADATA[disc];
                  const Icon = meta.icon;
                  const isActive = selectedDiscipline === disc;
                  return (
                    <Button
                      key={disc}
                      variant={isActive ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedDiscipline(disc)}
                      className={`text-xs gap-1.5 font-bold shrink-0 ${
                        isActive ? "bg-[#5B3E96] text-white" : ""
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" /> {meta.label}
                    </Button>
                  );
                })}
              </div>
            </div>

            {/* Active Discipline Meta Description Banner */}
            {selectedDiscipline !== "all" && (
              <div className="p-4 rounded-xl border bg-muted/40 flex items-center gap-3">
                <div className={`p-2.5 rounded-lg border shrink-0 ${DISCIPLINE_METADATA[selectedDiscipline].color}`}>
                  {(() => {
                    const Icon = DISCIPLINE_METADATA[selectedDiscipline].icon;
                    return <Icon className="h-5 w-5" />;
                  })()}
                </div>
                <div>
                  <h3 className="text-xs font-bold text-foreground capitalize">{DISCIPLINE_METADATA[selectedDiscipline].label} Practical Engine</h3>
                  <p className="text-xs text-muted-foreground">{DISCIPLINE_METADATA[selectedDiscipline].description}</p>
                </div>
              </div>
            )}

            {/* Practical Activities Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredActivities.map((activity) => {
                const meta = DISCIPLINE_METADATA[activity.discipline];
                const Icon = meta.icon;
                return (
                  <Card
                    key={activity.id}
                    className="flex flex-col justify-between hover:shadow-lg transition-all duration-300 border-purple-100/80 dark:border-purple-900/30 group"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between mb-2">
                        <Badge className={`text-[10px] uppercase font-mono tracking-wider font-bold gap-1 ${meta.color}`}>
                          <Icon className="h-3 w-3" /> {activity.discipline}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {activity.estimatedTimeMinutes} mins
                        </span>
                      </div>
                      <CardTitle className="text-base font-serif font-bold text-foreground group-hover:text-[#5B3E96] transition-colors">
                        {activity.title}
                      </CardTitle>
                      <CardDescription className="text-xs text-muted-foreground line-clamp-2 mt-1">
                        {activity.description}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-4 pt-0">
                      {/* Human Guide Highlight */}
                      {activity.instructorGuide && (
                        <div className="flex items-center gap-2.5 p-2 rounded-lg bg-muted/50 text-xs">
                          <div className="h-6 w-6 rounded-full bg-[#E87A24] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                            {activity.instructorGuide.instructorName.charAt(0)}
                          </div>
                          <div className="truncate">
                            <span className="font-bold text-foreground block truncate">{activity.instructorGuide.instructorName}</span>
                            <span className="text-[10px] text-muted-foreground">{activity.instructorGuide.ethnicityBackground}</span>
                          </div>
                        </div>
                      )}

                      <div className="space-y-1 pt-1 border-t">
                        <span className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider block">
                          Chained Tasks ({activity.tasks.length} Steps):
                        </span>
                        <ul className="space-y-1">
                          {activity.tasks.slice(0, 3).map((t, idx) => (
                            <li key={t.id} className="text-xs text-muted-foreground flex items-center gap-1.5 truncate">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#5B3E96] shrink-0" />
                              <span className="truncate">{t.title}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <Button
                        onClick={() => setActiveActivity(activity)}
                        className="w-full bg-[#5B3E96] hover:bg-[#4A327A] text-white text-xs font-bold gap-1.5 shadow-sm"
                      >
                        Launch Practical Lab <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>
    </UserLayout>
  );
}
