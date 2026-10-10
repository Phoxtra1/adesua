import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useApp, useSaved } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Bookmark,
  Search,
  DollarSign,
  Brain,
  Sparkles,
  ArrowLeft,
  ChevronRight,
  Laptop,
  Stethoscope,
  Wrench,
  GraduationCap,
  Sprout,
  Briefcase,
  Scale,
  Palette,
  Hammer,
  Lightbulb,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/States";
import { ThinkDeeperCareerModal } from "@/components/user/ThinkDeeperCareerModal";
import { ThinkDeeperSection } from "@/components/interactive/ThinkDeeperSection";
import { useEntitlement } from "@/hooks/useEntitlement";
import { ListenButton } from "@/components/voice/ListenButton";
import type { Career } from "@/lib/types";
import {
  CAREER_CATEGORIES,
  resolveCareerCategory,
  careerCategoryByKey,
  type CareerCategoryKey,
} from "@/lib/careerCategories";

const CATEGORY_ICONS: Record<string, any> = {
  Laptop,
  Stethoscope,
  Wrench,
  GraduationCap,
  Sprout,
  Briefcase,
  Scale,
  Palette,
  Hammer,
  Lightbulb,
};

export default function UserCareers() {
  const navigate = useNavigate();
  const allCareers = useApp((s) => s.careers);
  const careers = useMemo(() => (Array.isArray(allCareers) ? allCareers : []).filter((c) => c.published), [allCareers]);
  const saved = useSaved();
  const toggleSaved = useApp((s) => s.toggleSaved);
  const { hasAccess, ready: planReady, testMode } = useEntitlement();

  const [q, setQ] = useState("");
  const [category, setCategory] = useState<CareerCategoryKey | null>(null);
  const [activeCareerId, setActiveCareerId] = useState<string | null>(null);

  // Dipa Career Assessment State
  const [thinkDeeperCareer, setThinkDeeperCareer] = useState<Career | null>(null);

  const isGated = !hasAccess("growth");

  const handleGate = () => {
    if (!planReady) return true;
    if (isGated) {
      navigate("/dashboard/subscription");
      return true;
    }
    return false;
  };

  /** Group published careers by category */
  const grouped = useMemo(() => {
    const map = new Map<CareerCategoryKey, Career[]>();
    for (const c of careers) {
      const key = resolveCareerCategory(c);
      map.set(key, [...(map.get(key) ?? []), c]);
    }
    return map;
  }, [careers]);

  const searching = q.trim().length > 0;

  const matchesQuery = (c: Career) =>
    [c.name, c.category, c.focusPrograms, c.description, c.income]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase());

  const list = useMemo(() => {
    if (searching) return careers.filter(matchesQuery);
    if (!category) return [];
    return grouped.get(category) ?? [];
  }, [careers, grouped, category, q, searching]);

  const active = careers.find((c) => c.id === activeCareerId);

  const handleOpenCareer = (id: string) => {
    if (handleGate()) return;
    setActiveCareerId(id);
  };

  const handleOpenThinkDeeper = (c: Career) => {
    if (handleGate()) return;
    setThinkDeeperCareer(c);
  };

  const crumbLabel = category ? careerCategoryByKey(category).label : null;

  const renderCards = () => (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((c) => (
        <article
          key={c.id}
          className="group flex flex-col justify-between overflow-hidden rounded-2xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
        >
          <div>
            <div className="flex items-start justify-between">
              <h3 className="font-bold font-serif text-foreground group-hover:text-[#5B3E96] leading-tight">
                {c.name}
              </h3>
              <button onClick={() => toggleSaved("careers", c.id)}>
                <Bookmark
                  className={`h-4 w-4 transition-colors ${
                    saved.careers.includes(c.id) ? "fill-[#E87A24] text-[#E87A24]" : "text-muted-foreground"
                  }`}
                />
              </button>
            </div>
            {c.category && (
              <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[#5B3E96]">{c.category}</p>
            )}
            <p className="mt-1 text-xs text-[#E87A24] font-medium">{c.focusPrograms}</p>
            <p className="mt-3 text-xs text-muted-foreground line-clamp-3 leading-relaxed">
              {c.description}
            </p>
            {c.income && (
              <div className="mt-4 flex items-center gap-1.5 text-xs text-emerald-700 font-semibold bg-emerald-50 w-fit px-2.5 py-1 rounded-full">
                <DollarSign className="h-3 w-3" />
                <span>Est. {c.income}</span>
              </div>
            )}
          </div>

          <div className="mt-5 space-y-2">
            <Button
              className="w-full text-xs font-bold bg-[#5B3E96] hover:bg-[#473076] text-white gap-1.5 shadow-sm"
              onClick={() => handleOpenThinkDeeper(c)}
            >
              <Brain className="h-3.5 w-3.5 text-purple-200" /> Dipa
            </Button>
            <Button variant="outline" className="w-full text-xs font-semibold" onClick={() => handleOpenCareer(c.id)}>
              Explore Career Details
            </Button>
          </div>
        </article>
      ))}
    </div>
  );

  return (
    <UserLayout activeKey="careers">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="display text-2xl font-semibold text-foreground">Career Pathways</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Structured guidance on training, income, options, and critical risks
          </p>
        </div>
      </div>

      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9 bg-card"
          placeholder="Search professional pathways by name or domain..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {/* Breadcrumb */}
      {!searching && category && (
        <div className="mb-5 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-xs"
            onClick={() => setCategory(null)}
          >
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Career Pathways
          </Button>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-[#5B3E96] font-bold">{crumbLabel}</span>
        </div>
      )}

      {searching ? (
        list.length === 0 ? (
          <EmptyState title="No career pathways found" description="Adjust filters or search query." />
        ) : (
          renderCards()
        )
      ) : !category ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAREER_CATEGORIES.map((c) => {
            const count = (grouped.get(c.key) ?? []).length;
            const IconComp = CATEGORY_ICONS[c.iconName] || Laptop;
            return (
              <button
                key={c.key}
                onClick={() => {
                  if (handleGate()) return;
                  setCategory(c.key);
                }}
                className="group flex items-start justify-between gap-3 rounded-2xl border bg-card p-5 text-left shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-[#5B3E96]">
                      <IconComp className="h-4 w-4" />
                    </div>
                    <Badge variant="outline" className="border-purple-200 bg-purple-50 text-[#5B3E96] text-[10px] font-bold">
                      {testMode ? "Test Mode" : "Growth Plan"}
                    </Badge>
                  </div>
                  <h3 className="font-serif text-base font-bold text-slate-900 group-hover:text-[#5B3E96]">
                    {c.label}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">{c.blurb}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-500">
                      {count} {count === 1 ? "pathway" : "pathways"}
                    </span>
                  </div>
                </div>
                <ChevronRight className="mt-1 h-4 w-4 text-muted-foreground group-hover:text-[#5B3E96]" />
              </button>
            );
          })}
        </div>
      ) : list.length === 0 ? (
        <EmptyState title="No career pathways in this category yet" description="Published pathways under this category will appear here." />
      ) : (
        renderCards()
      )}

      {/* Sefaria-Style Reading/Detail View */}
      <Dialog open={!!active} onOpenChange={() => setActiveCareerId(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader className="border-b pb-4 mb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <DialogTitle className="font-serif text-2xl font-bold text-foreground">
                  {active?.name}
                </DialogTitle>
                {active?.category && (
                  <span className="inline-block mt-1 mr-2 px-2 py-0.5 rounded bg-purple-100 text-[#5B3E96] font-bold text-[10px] uppercase">
                    {active.category}
                  </span>
                )}
                <p className="text-xs text-[#E87A24] font-semibold mt-1 inline-block">{active?.focusPrograms}</p>
              </div>
              {active && (
                <div className="flex items-center gap-2">
                  <ListenButton
                    contentId={`career_${active.id}`}
                    title={active.name}
                    subtitle={`Career Guidance · ${active.category || "Pathway"}`}
                    category="career"
                    mode="career"
                    text={[
                      `Career Pathway: ${active.name}`,
                      active.category ? `Category: ${active.category}` : "",
                      active.focusPrograms ? `Focus Programs: ${active.focusPrograms}` : "",
                      active.description ? `Overview: ${active.description}` : "",
                      active.income ? `Estimated Income: ${active.income}` : "",
                      active.training ? `Training and Education: ${active.training}` : "",
                      active.apprenticeships ? `Apprenticeship Modules: ${active.apprenticeships}` : "",
                      active.startingAfterJhs ? `Starting right after JHS: ${active.startingAfterJhs}` : "",
                      active.opportunities ? `Market Outlook and Opportunities: ${active.opportunities}` : "",
                      active.benefits ? `Pros and Benefits: ${active.benefits}` : "",
                      active.risks ? `Cons and Risks: ${active.risks}` : "",
                      active.challenges ? `Day to day Challenges: ${active.challenges}` : "",
                    ].filter(Boolean).join("\n\n")}
                    variant="amber"
                    size="sm"
                  />
                  <Button
                    className="bg-[#5B3E96] hover:bg-[#473076] text-white font-bold text-xs gap-1.5"
                    onClick={() => {
                      const c = active;
                      setActiveCareerId(null);
                      setThinkDeeperCareer(c);
                    }}
                  >
                    <Brain className="h-3.5 w-3.5" /> Dipa
                  </Button>
                </div>
              )}
            </div>
          </DialogHeader>

          <div className="space-y-5 text-sm leading-relaxed text-slate-700">
            {/* Prominent Dipa Action Banner inside Career Detail */}
            {active && (
              <div className="rounded-xl border bg-gradient-to-r from-purple-50 to-indigo-50 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 max-w-md">
                  <span className="font-bold text-xs text-[#5B3E96] flex items-center gap-1">
                    <Brain className="h-4 w-4" /> Dipa Critical Assessment
                  </span>
                  <p className="text-[11px] text-slate-600">
                    Evaluate your problem-solving mindset, diagnostic aptitude, and readiness for {active.name}.
                  </p>
                </div>
                <Button
                  className="bg-[#5B3E96] hover:bg-[#473076] text-white font-bold text-xs gap-1.5 shadow-sm"
                  onClick={() => {
                    const c = active;
                    setActiveCareerId(null);
                    setThinkDeeperCareer(c);
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Start Dipa
                </Button>
              </div>
            )}

            <div>
              <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Career Overview</h4>
              <p>{active?.description}</p>
            </div>

            {active?.income && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Estimated Yearly Income</h4>
                <p className="text-emerald-700 font-semibold">{active.income}</p>
              </div>
            )}

            {active?.requiredSkills && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Required Skills & Capabilities</h4>
                <p className="whitespace-pre-wrap">{active.requiredSkills}</p>
              </div>
            )}

            {active?.careerProgression && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Career Progression & Progression Ladder</h4>
                <p className="whitespace-pre-wrap">{active.careerProgression}</p>
              </div>
            )}

            {active?.countryDemandContext && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Geographic & Country Demand Context</h4>
                <p className="whitespace-pre-wrap">{active.countryDemandContext}</p>
              </div>
            )}

            {active?.countrySalaryContext && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Country-Specific Salary Context</h4>
                <p className="whitespace-pre-wrap text-emerald-700 font-semibold">{active.countrySalaryContext}</p>
              </div>
            )}

            {active?.licensingRequirements && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Licensing & Professional Recognition</h4>
                <p className="whitespace-pre-wrap">{active.licensingRequirements}</p>
              </div>
            )}

            {active?.jurisdictionEntryDifferences && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Jurisdictional Entry Differences</h4>
                <p className="whitespace-pre-wrap">{active.jurisdictionEntryDifferences}</p>
              </div>
            )}

            {active?.training && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Training & Higher Education</h4>
                <p className="whitespace-pre-wrap">{active.training}</p>
              </div>
            )}

            {active?.requiredSubjectsGrades && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Required Subjects & Minimum Grades</h4>
                <p className="whitespace-pre-wrap">{active.requiredSubjectsGrades}</p>
              </div>
            )}

            {active?.alternativeEntryRoutes && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Alternative Admission & Career-Entry Routes</h4>
                <p className="whitespace-pre-wrap">{active.alternativeEntryRoutes}</p>
              </div>
            )}

            {active?.apprenticeships && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Apprenticeship Modules</h4>
                <p className="whitespace-pre-wrap">{active.apprenticeships}</p>
              </div>
            )}

            {active?.startingAfterJhs && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-1.5 shadow-sm">
                <h4 className="font-bold text-amber-900 text-xs tracking-wider uppercase flex items-center gap-1.5">
                  <GraduationCap className="h-4 w-4 text-amber-700" />
                  Starting right after JHS
                </h4>
                <p className="whitespace-pre-wrap text-xs text-amber-950 leading-relaxed font-normal">
                  {active.startingAfterJhs}
                </p>
              </div>
            )}

            {active?.partTime && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Part-time & Hybrid Alternatives</h4>
                <p className="whitespace-pre-wrap">{active.partTime}</p>
              </div>
            )}

            {active?.opportunities && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Market Outlook & Job Opportunities</h4>
                <p className="whitespace-pre-wrap">{active.opportunities}</p>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 border-t pt-4">
              {active?.benefits && (
                <div>
                  <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1 text-emerald-800">Pros & Benefits</h4>
                  <p className="whitespace-pre-wrap text-xs text-muted-foreground">{active.benefits}</p>
                </div>
              )}
              {active?.risks && (
                <div>
                  <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1 text-rose-800">Cons & Risks</h4>
                  <p className="whitespace-pre-wrap text-xs text-muted-foreground">{active.risks}</p>
                </div>
              )}
            </div>

            {active?.challenges && (
              <div className="border-t pt-4">
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1 text-amber-800">Day-to-day Challenges</h4>
                <p className="whitespace-pre-wrap text-xs text-muted-foreground">{active.challenges}</p>
              </div>
            )}

            {active?.jurisdictions && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Jurisdiction & Relevance</h4>
                <p className="text-xs text-muted-foreground">{active.jurisdictions}</p>
              </div>
            )}

            {active && <ThinkDeeperSection career={active} />}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dipa Career Assessment Modal */}
      <ThinkDeeperCareerModal
        career={thinkDeeperCareer}
        open={!!thinkDeeperCareer}
        onOpenChange={(op) => !op && setThinkDeeperCareer(null)}
      />

    </UserLayout>
  );
}
