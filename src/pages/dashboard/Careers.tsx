import { useState, useMemo } from "react";
import { useApp, useSaved } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bookmark, Compass, Search, MapPin, DollarSign, Brain, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SubscriptionModal } from "@/components/SubscriptionModal";
import { EmptyState } from "@/components/States";
import { ThinkDeeperCareerModal } from "@/components/user/ThinkDeeperCareerModal";
import { ThinkDeeperSection } from "@/components/interactive/ThinkDeeperSection";
import { useEntitlement } from "@/hooks/useEntitlement";
import type { Career } from "@/lib/types";

export default function UserCareers() {
  const allCareers = useApp((s) => s.careers);
  const careers = useMemo(() => allCareers.filter((c) => c.published), [allCareers]);
  const saved = useSaved();
  const toggleSaved = useApp((s) => s.toggleSaved);
  const { hasAccess, ready: planReady } = useEntitlement();

  const [q, setQ] = useState("");
  const [subOpen, setSubOpen] = useState(false);
  const [activeCareerId, setActiveCareerId] = useState<string | null>(null);
  
  // Think Deeper Career Assessment State
  const [thinkDeeperCareer, setThinkDeeperCareer] = useState<Career | null>(null);

  const isGated = !hasAccess("growth");

  const handleGate = () => {
    if (!planReady) return true;
    if (isGated) {
      setSubOpen(true);
      return true;
    }
    return false;
  };

  const filtered = careers.filter((c) =>
    [c.name, c.focusPrograms, c.description].join(" ").toLowerCase().includes(q.toLowerCase()),
  );

  const active = careers.find((c) => c.id === activeCareerId);

  const handleOpenCareer = (id: string) => {
    if (handleGate()) return;
    setActiveCareerId(id);
  };

  const handleOpenThinkDeeper = (c: Career) => {
    if (handleGate()) return;
    setThinkDeeperCareer(c);
  };

  return (
    <UserLayout activeKey="careers">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">Career Pathways</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Structured guidance on training, income, options, and critical risks
          </p>
        </div>
      </div>

      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9 bg-card"
          placeholder="Search professional pathways..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No careers matches found" description="Adjust filters or check back later." />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <article
              key={c.id}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between">
                  <h3 className="font-bold font-serif text-[#0F172A] group-hover:text-[#5B3E96] leading-tight">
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
                  <Brain className="h-3.5 w-3.5 text-purple-200" /> Think Deeper
                </Button>
                <Button variant="outline" className="w-full text-xs font-semibold" onClick={() => handleOpenCareer(c.id)}>
                  Explore Career Details
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Sefaria-Style Reading/Detail View */}
      <Dialog open={!!active} onOpenChange={() => setActiveCareerId(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader className="border-b pb-4 mb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <DialogTitle className="font-serif text-2xl font-bold text-[#0F172A]">
                  {active?.name}
                </DialogTitle>
                <p className="text-xs text-[#E87A24] font-semibold mt-1">{active?.focusPrograms}</p>
              </div>
              {active && (
                <Button
                  className="bg-[#5B3E96] hover:bg-[#473076] text-white font-bold text-xs gap-1.5"
                  onClick={() => {
                    const c = active;
                    setActiveCareerId(null);
                    setThinkDeeperCareer(c);
                  }}
                >
                  <Brain className="h-3.5 w-3.5" /> Think Deeper
                </Button>
              )}
            </div>
          </DialogHeader>

          <div className="space-y-5 text-sm leading-relaxed text-slate-700">
            {/* Prominent Think Deeper Action Banner inside Career Detail */}
            {active && (
              <div className="rounded-xl border bg-gradient-to-r from-purple-50 to-indigo-50 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 max-w-md">
                  <span className="font-bold text-xs text-[#5B3E96] flex items-center gap-1">
                    <Brain className="h-4 w-4" /> Think Deeper Critical Assessment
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
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Start Think Deeper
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

            {active?.training && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Training & Higher Education</h4>
                <p className="whitespace-pre-wrap">{active.training}</p>
              </div>
            )}

            {active?.apprenticeships && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Apprenticeship Modules</h4>
                <p className="whitespace-pre-wrap">{active.apprenticeships}</p>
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

      {/* Think Deeper Career Assessment Modal */}
      <ThinkDeeperCareerModal
        career={thinkDeeperCareer}
        open={!!thinkDeeperCareer}
        onOpenChange={(op) => !op && setThinkDeeperCareer(null)}
      />

      <SubscriptionModal open={subOpen} onOpenChange={setSubOpen} requiredTier="growth" />
    </UserLayout>
  );
}
