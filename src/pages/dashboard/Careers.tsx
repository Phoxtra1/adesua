import { useState, useMemo, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useApp, useSaved } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  Compass,
  LayoutGrid,
  List,
  Layers,
  Send,
  X,
  TrendingUp,
  ShieldAlert,
  CheckCircle2,
  MapPin,
  Award,
  BookOpen,
  Clock,
  Terminal,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Calendar,
  ExternalLink,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/States";
import { ThinkDeeperCareerModal } from "@/components/user/ThinkDeeperCareerModal";
import { ThinkDeeperSection } from "@/components/interactive/ThinkDeeperSection";
import { useEntitlement } from "@/hooks/useEntitlement";
import { ListenButton } from "@/components/voice/ListenButton";
import { askDipa } from "@/services/dipaChatService";
import { cleanInline } from "@/lib/contentFormat";
import type { Career } from "@/lib/types";
import {
  CAREER_CATEGORIES,
  resolveCareerCategory,
  careerCategoryByKey,
  type CareerCategoryKey,
} from "@/lib/careerCategories";

const CATEGORY_ICONS: Record<string, typeof Laptop> = {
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

type BrowseMode = "domains" | "all" | "saved" | CareerCategoryKey;
type ViewMode = "grid" | "list";

interface EnquiryMessage {
  role: "user" | "assistant";
  content: string;
}

const QUICK_ENQUIRY_PROMPTS = [
  "Compare Software Engineering vs Cybersecurity income & growth",
  "Best TVET & apprenticeship careers right after JHS",
  "What grades & subjects are required for Medicine or Nursing?",
  "High-demand hybrid & remote careers in Ghana and globally",
];

function parseSkillChips(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[,\n;•]+/)
    .map((s) => s.trim().replace(/^[-*]\s*/, ""))
    .filter((s) => s.length > 0 && s.length <= 60)
    .slice(0, 24);
}

export default function UserCareers() {
  const navigate = useNavigate();
  const currentUser = useApp((s) => s.currentUser());
  const allCareers = useApp((s) => s.careers);
  const careers = useMemo(
    () => (Array.isArray(allCareers) ? allCareers : []).filter((c) => c.published),
    [allCareers],
  );
  const saved = useSaved();
  const toggleSaved = useApp((s) => s.toggleSaved);
  const { hasAccess, ready: planReady } = useEntitlement();

  const [q, setQ] = useState("");
  const [browseMode, setBrowseMode] = useState<BrowseMode>("domains");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [railOpen, setRailOpen] = useState(true);
  const [activeCareerId, setActiveCareerId] = useState<string | null>(null);
  const [dossierTab, setDossierTab] = useState("overview");

  // Dipa Career Assessment Modal state
  const [thinkDeeperCareer, setThinkDeeperCareer] = useState<Career | null>(null);

  // Dipa Direct Career Enquiry Console state
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryInput, setEnquiryInput] = useState("");
  const [enquiryBusy, setEnquiryBusy] = useState(false);
  const [enquiryMessages, setEnquiryMessages] = useState<EnquiryMessage[]>([]);
  const enquiryScrollRef = useRef<HTMLDivElement>(null);

  const isGated = !hasAccess("growth");

  const handleGate = () => {
    if (!planReady) return true;
    if (isGated) {
      navigate("/dashboard/subscription");
      return true;
    }
    return false;
  };

  useEffect(() => {
    if (enquiryScrollRef.current) {
      enquiryScrollRef.current.scrollTop = enquiryScrollRef.current.scrollHeight;
    }
  }, [enquiryMessages, enquiryBusy]);

  /** Group published careers by category */
  const grouped = useMemo(() => {
    const map = new Map<CareerCategoryKey, Career[]>();
    for (const c of careers) {
      const key = resolveCareerCategory(c);
      map.set(key, [...(map.get(key) ?? []), c]);
    }
    return map;
  }, [careers]);

  const savedSet = useMemo(() => new Set(saved.careers ?? []), [saved.careers]);
  const savedCareers = useMemo(
    () => careers.filter((c) => savedSet.has(c.id)),
    [careers, savedSet],
  );

  const searching = q.trim().length > 0;

  const matchesQuery = (c: Career) =>
    [
      c.name,
      c.category,
      c.focusPrograms,
      c.description,
      c.income,
      c.requiredSkills,
      c.countryDemandContext,
      c.careerProgression,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase());

  const list = useMemo(() => {
    if (searching) return careers.filter(matchesQuery);
    if (browseMode === "all") return careers;
    if (browseMode === "saved") return savedCareers;
    if (browseMode === "domains") return [];
    return grouped.get(browseMode) ?? [];
  }, [careers, grouped, savedCareers, browseMode, q, searching]);

  const active = useMemo(
    () => careers.find((c) => c.id === activeCareerId) ?? null,
    [careers, activeCareerId],
  );

  const activeCategoryKey =
    browseMode !== "domains" && browseMode !== "all" && browseMode !== "saved"
      ? browseMode
      : null;

  const crumbLabel = searching
    ? `Search: "${q.trim()}"`
    : browseMode === "all"
    ? "All Pathways"
    : browseMode === "saved"
    ? "Saved Pathways"
    : activeCategoryKey
    ? careerCategoryByKey(activeCategoryKey).label
    : null;

  const activeDomainsCount = useMemo(
    () => CAREER_CATEGORIES.filter((c) => (grouped.get(c.key) ?? []).length > 0).length,
    [grouped],
  );

  const handleSelectMode = (mode: BrowseMode) => {
    if (mode !== "domains" && handleGate()) return;
    setBrowseMode(mode);
    if (q.trim()) setQ("");
  };

  const handleOpenCareer = (id: string) => {
    if (handleGate()) return;
    setDossierTab("overview");
    setActiveCareerId(id);
  };

  const handleOpenThinkDeeper = (c: Career) => {
    if (handleGate()) return;
    setThinkDeeperCareer(c);
  };

  const sendEnquiry = async (promptOverride?: string) => {
    const text = (promptOverride ?? enquiryInput).trim();
    if (!text || enquiryBusy) return;
    if (handleGate()) return;

    setEnquiryOpen(true);
    setEnquiryInput("");
    const nextMessages: EnquiryMessage[] = [...enquiryMessages, { role: "user", content: text }];
    setEnquiryMessages(nextMessages);
    setEnquiryBusy(true);

    try {
      const catalogContext = active
        ? `Active career context: ${active.name} (${active.category || "Pathway"}). Programs: ${active.focusPrograms}. Income: ${active.income || "N/A"}.`
        : careers.length > 0
        ? `Available published pathways in Adesua (${careers.length}): ${careers.slice(0, 12).map((c) => c.name).join(", ")}.`
        : "";

      const res = await askDipa({
        messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        mode: "career",
        career_id: active?.id ?? null,
        user_level: currentUser?.level,
        lesson_title: active?.name ?? "Adesua Career Center Enquiry",
        custom_content: catalogContext || null,
      });

      setEnquiryMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.reply
            ? cleanInline(res.reply)
            : "I could not generate a response right now. Please refine your career question and try again.",
        },
      ]);
    } catch (err: any) {
      setEnquiryMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Unable to reach Dipa right now. ${
            err instanceof Error ? err.message : "Check your connection and retry."
          }`,
        },
      ]);
    } finally {
      setEnquiryBusy(false);
    }
  };

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    void sendEnquiry(q.trim());
  };

  const renderCardGrid = () => (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {list.map((c) => {
        const isSaved = savedSet.has(c.id);
        return (
          <article
            key={c.id}
            className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#5B3E96]/50 hover:shadow-md dark:border-stone-800/90 dark:bg-[#0D1119] dark:hover:border-teal-500/40"
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#5B3E96]/40 to-transparent opacity-0 transition-opacity group-hover:opacity-100 dark:via-teal-400/50" />

            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md border border-purple-200 bg-purple-50 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#5B3E96] dark:border-teal-500/30 dark:bg-teal-950/50 dark:text-teal-300">
                    {c.category || careerCategoryByKey(resolveCareerCategory(c)).label}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSaved("careers", c.id)}
                  aria-label={isSaved ? "Remove bookmark" : "Save career"}
                  className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted dark:hover:bg-stone-800"
                >
                  <Bookmark
                    className={`h-4 w-4 transition-colors ${
                      isSaved ? "fill-[#E87A24] text-[#E87A24]" : "text-muted-foreground"
                    }`}
                  />
                </button>
              </div>

              <h3 className="mt-2.5 text-base font-bold leading-snug text-foreground transition-colors group-hover:text-[#5B3E96] dark:text-stone-100 dark:group-hover:text-teal-300">
                {c.name}
              </h3>

              {c.focusPrograms && (
                <p className="mt-1 font-mono text-[11px] font-medium text-[#E87A24] line-clamp-1">
                  {c.focusPrograms}
                </p>
              )}

              <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground line-clamp-3 dark:text-stone-400">
                {c.description}
              </p>

              {/* Telemetry pills */}
              <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                {c.income && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <DollarSign className="h-3 w-3" />
                    {c.income}
                  </span>
                )}
                {c.startingAfterJhs && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300">
                    <GraduationCap className="h-3 w-3" />
                    JHS Entry
                  </span>
                )}
                {c.apprenticeships && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300">
                    <Wrench className="h-3 w-3" />
                    Apprentice
                  </span>
                )}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 dark:border-stone-800/80">
              <Button
                size="sm"
                className="h-8 gap-1.5 rounded-lg bg-[#5B3E96] text-[11px] font-semibold text-white hover:bg-[#473076]"
                onClick={() => handleOpenThinkDeeper(c)}
              >
                <Brain className="h-3.5 w-3.5 text-purple-200" />
                Dipa Assess
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1 rounded-lg border-slate-200 text-[11px] font-semibold dark:border-stone-700 dark:bg-stone-900/70 dark:text-stone-200 dark:hover:border-teal-500/50 dark:hover:text-white"
                onClick={() => handleOpenCareer(c.id)}
              >
                Inspect
                <ChevronRight className="h-3 w-3" />
              </Button>
            </div>
          </article>
        );
      })}
    </div>
  );

  const renderIndexList = () => (
    <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white dark:border-stone-800/90 dark:bg-[#0D1119]">
      <div className="hidden grid-cols-12 gap-3 border-b border-slate-200/80 bg-slate-50/80 px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground sm:grid dark:border-stone-800 dark:bg-[#090C12] dark:text-stone-400">
        <span className="col-span-4">Pathway</span>
        <span className="col-span-3">Domain / Focus</span>
        <span className="col-span-2">Est. Income</span>
        <span className="col-span-3 text-right">Actions</span>
      </div>
      <div className="divide-y divide-slate-100 dark:divide-stone-800/70">
        {list.map((c) => {
          const isSaved = savedSet.has(c.id);
          return (
            <div
              key={c.id}
              className="grid grid-cols-1 items-center gap-2 px-4 py-3 transition-colors hover:bg-slate-50/80 sm:grid-cols-12 sm:gap-3 dark:hover:bg-stone-900/50"
            >
              <div className="min-w-0 sm:col-span-4">
                <button
                  type="button"
                  onClick={() => handleOpenCareer(c.id)}
                  className="truncate text-left text-sm font-semibold text-foreground hover:text-[#5B3E96] dark:text-stone-100 dark:hover:text-teal-300"
                >
                  {c.name}
                </button>
                <p className="truncate text-[11px] text-muted-foreground dark:text-stone-400">
                  {c.description}
                </p>
              </div>
              <div className="min-w-0 sm:col-span-3">
                <span className="inline-block rounded bg-purple-50 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#5B3E96] dark:bg-teal-950/50 dark:text-teal-300">
                  {c.category || careerCategoryByKey(resolveCareerCategory(c)).label}
                </span>
                {c.focusPrograms && (
                  <p className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground dark:text-stone-400">
                    {c.focusPrograms}
                  </p>
                )}
              </div>
              <div className="sm:col-span-2">
                <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  {c.income || "—"}
                </span>
              </div>
              <div className="flex items-center gap-1.5 sm:col-span-3 sm:justify-end">
                <button
                  type="button"
                  onClick={() => toggleSaved("careers", c.id)}
                  aria-label={isSaved ? "Remove bookmark" : "Save career"}
                  className="rounded-lg border border-transparent p-1.5 hover:border-border hover:bg-muted dark:hover:bg-stone-800"
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${
                      isSaved ? "fill-[#E87A24] text-[#E87A24]" : "text-muted-foreground"
                    }`}
                  />
                </button>
                <Button
                  size="sm"
                  className="h-7 bg-[#5B3E96] px-2.5 text-[10px] font-semibold text-white hover:bg-[#473076]"
                  onClick={() => handleOpenThinkDeeper(c)}
                >
                  <Brain className="h-3 w-3" />
                  Dipa
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2.5 text-[10px] font-semibold dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                  onClick={() => handleOpenCareer(c.id)}
                >
                  Dossier
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const skillChips = parseSkillChips(active?.requiredSkills);

  return (
    <UserLayout activeKey="careers">
      {/* Antigravity-inspired Technological Career Center Shell */}
      <div className="flex min-h-[calc(100vh-7.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50 shadow-xl dark:border-stone-800/90 dark:bg-[#07090E]">
        {/* 1. Command Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/90 bg-white px-4 py-3 dark:border-stone-800/90 dark:bg-[#0B0E16]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#5B3E96] via-indigo-600 to-teal-500 text-white shadow-md shadow-indigo-950/20">
              <Compass className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-mono text-sm font-extrabold uppercase tracking-wider text-foreground dark:text-white">
                  Career Center
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/60 bg-emerald-50 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Ready
                </span>
              </div>
              <p className="font-mono text-[10px] tracking-tight text-muted-foreground dark:text-stone-400">
                PATHWAY INTELLIGENCE // ENQUIRE, COMPARE &amp; ASSESS CAREERS
              </p>
            </div>
          </div>

          {/* Telemetry metrics + controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[10px] text-slate-700 lg:flex dark:border-stone-800 dark:bg-[#090C12] dark:text-stone-300">
              <span className="text-muted-foreground dark:text-stone-500">DOMAINS</span>
              <strong className="text-foreground dark:text-teal-300">{CAREER_CATEGORIES.length}</strong>
              <span className="mx-1 text-slate-300 dark:text-stone-700">|</span>
              <span className="text-muted-foreground dark:text-stone-500">ACTIVE</span>
              <strong className="text-foreground dark:text-white">{careers.length}</strong>
              <span className="mx-1 text-slate-300 dark:text-stone-700">|</span>
              <span className="text-muted-foreground dark:text-stone-500">SAVED</span>
              <strong className="text-[#E87A24]">{savedCareers.length}</strong>
            </div>

            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-stone-800 dark:bg-[#090C12]">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                title="Grid view"
                className={`rounded-md p-1.5 transition-colors ${
                  viewMode === "grid"
                    ? "bg-white text-foreground shadow-sm dark:bg-stone-800 dark:text-teal-300"
                    : "text-muted-foreground hover:text-foreground dark:text-stone-400"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                title="Index list view"
                className={`rounded-md p-1.5 transition-colors ${
                  viewMode === "list"
                    ? "bg-white text-foreground shadow-sm dark:bg-stone-800 dark:text-teal-300"
                    : "text-muted-foreground hover:text-foreground dark:text-stone-400"
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>

            <Button
              size="sm"
              variant={enquiryOpen ? "default" : "outline"}
              onClick={() => {
                if (!enquiryOpen && handleGate()) return;
                setEnquiryOpen((v) => !v);
              }}
              className={`h-8 gap-1.5 rounded-lg font-mono text-[10px] font-bold uppercase tracking-wider ${
                enquiryOpen
                  ? "bg-[#5B3E96] text-white hover:bg-[#473076]"
                  : "border-purple-200 text-[#5B3E96] hover:bg-purple-50 dark:border-teal-500/30 dark:bg-teal-950/30 dark:text-teal-300 dark:hover:bg-teal-950/60"
              }`}
            >
              <Terminal className="h-3.5 w-3.5" />
              Dipa Enquiry
            </Button>
          </div>
        </header>

        {/* 2. Unified Career Enquiry & Search Command Bar */}
        <div className="border-b border-slate-200/80 bg-slate-50/90 px-4 py-3 dark:border-stone-800/80 dark:bg-[#090C12]">
          <form onSubmit={handleCommandSubmit} className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRailOpen((v) => !v)}
              title={railOpen ? "Collapse domain explorer" : "Expand domain explorer"}
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-muted-foreground transition-colors hover:text-foreground md:flex dark:border-stone-800 dark:bg-[#0E121A] dark:text-stone-400 dark:hover:text-white"
            >
              {railOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>

            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground dark:text-teal-400/80" />
              <Input
                className="h-9 rounded-lg border-slate-200 bg-white pl-9 pr-8 text-xs placeholder:text-muted-foreground/80 focus-visible:ring-[#5B3E96] dark:border-stone-700/80 dark:bg-[#0E121A] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus-visible:ring-teal-500"
                placeholder="Search careers, skills, salaries — or type any career question and press Enter..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              {q && (
                <button
                  type="button"
                  onClick={() => setQ("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground dark:text-stone-400"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <Button
              type="submit"
              size="sm"
              disabled={!q.trim() || enquiryBusy}
              className="h-9 gap-1.5 rounded-lg bg-[#E87A24] px-3.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#0F172A] dark:hover:bg-teal-600"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Ask Dipa
            </Button>
          </form>

          {/* Quick mobile domain strip */}
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 md:hidden">
            <button
              type="button"
              onClick={() => handleSelectMode("domains")}
              className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase transition-colors ${
                browseMode === "domains" && !searching
                  ? "bg-[#5B3E96] text-white"
                  : "border border-slate-200 bg-white text-slate-600 dark:border-stone-800 dark:bg-[#0E121A] dark:text-stone-300"
              }`}
            >
              Domains
            </button>
            <button
              type="button"
              onClick={() => handleSelectMode("all")}
              className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase transition-colors ${
                browseMode === "all" && !searching
                  ? "bg-[#5B3E96] text-white"
                  : "border border-slate-200 bg-white text-slate-600 dark:border-stone-800 dark:bg-[#0E121A] dark:text-stone-300"
              }`}
            >
              All ({careers.length})
            </button>
            <button
              type="button"
              onClick={() => handleSelectMode("saved")}
              className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase transition-colors ${
                browseMode === "saved" && !searching
                  ? "bg-[#E87A24] text-white"
                  : "border border-slate-200 bg-white text-slate-600 dark:border-stone-800 dark:bg-[#0E121A] dark:text-stone-300"
              }`}
            >
              Saved ({savedCareers.length})
            </button>
            {CAREER_CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => handleSelectMode(c.key)}
                className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                  browseMode === c.key && !searching
                    ? "bg-[#5B3E96] text-white"
                    : "border border-slate-200 bg-white text-slate-600 dark:border-stone-800 dark:bg-[#0E121A] dark:text-stone-300"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* 3. Multi-Pane IDE Workspace */}
        <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
          {/* A. Left Domain Explorer Rail (desktop) */}
          {railOpen && (
            <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white md:flex dark:border-stone-800/80 dark:bg-[#090C12]">
              <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2.5 dark:border-stone-800/70">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground dark:text-stone-400">
                  Domain Explorer
                </span>
                <span className="font-mono text-[10px] text-[#5B3E96] dark:text-teal-400">
                  {activeDomainsCount}/{CAREER_CATEGORIES.length}
                </span>
              </div>

              <div className="flex-1 space-y-1 overflow-y-auto p-2">
                <button
                  type="button"
                  onClick={() => handleSelectMode("domains")}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                    browseMode === "domains" && !searching
                      ? "bg-[#5B3E96] text-white shadow-sm dark:bg-teal-600/25 dark:text-teal-200 dark:ring-1 dark:ring-teal-500/40"
                      : "text-slate-700 hover:bg-slate-100 dark:text-stone-300 dark:hover:bg-stone-800/70"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Layers className="h-3.5 w-3.5 shrink-0" />
                    Overview Hub
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectMode("all")}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                    browseMode === "all" && !searching
                      ? "bg-[#5B3E96] text-white shadow-sm dark:bg-teal-600/25 dark:text-teal-200 dark:ring-1 dark:ring-teal-500/40"
                      : "text-slate-700 hover:bg-slate-100 dark:text-stone-300 dark:hover:bg-stone-800/70"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Compass className="h-3.5 w-3.5 shrink-0" />
                    All Pathways
                  </span>
                  <span className="font-mono text-[10px] opacity-80">{careers.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectMode("saved")}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                    browseMode === "saved" && !searching
                      ? "bg-[#E87A24] text-white shadow-sm"
                      : "text-slate-700 hover:bg-slate-100 dark:text-stone-300 dark:hover:bg-stone-800/70"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Bookmark className="h-3.5 w-3.5 shrink-0" />
                    Saved Pathways
                  </span>
                  <span className="font-mono text-[10px] opacity-80">{savedCareers.length}</span>
                </button>

                <div className="px-2.5 pb-1 pt-3 font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground dark:text-stone-500">
                  Career Domains
                </div>

                {CAREER_CATEGORIES.map((c) => {
                  const IconComp = CATEGORY_ICONS[c.iconName] || Laptop;
                  const count = (grouped.get(c.key) ?? []).length;
                  const isActive = browseMode === c.key && !searching;
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => handleSelectMode(c.key)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                        isActive
                          ? "bg-[#5B3E96] font-semibold text-white shadow-sm dark:bg-teal-600/25 dark:text-teal-200 dark:ring-1 dark:ring-teal-500/40"
                          : "text-slate-700 hover:bg-slate-100 dark:text-stone-300 dark:hover:bg-stone-800/70"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <IconComp className="h-3.5 w-3.5 shrink-0 opacity-85" />
                        <span className="truncate">{c.label}</span>
                      </span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                          isActive
                            ? "bg-white/20 text-white dark:bg-teal-500/20 dark:text-teal-200"
                            : "bg-slate-100 text-slate-500 dark:bg-stone-900 dark:text-stone-400"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-slate-100 px-3 py-2 font-mono text-[10px] text-muted-foreground dark:border-stone-800/80 dark:text-stone-500">
                <div className="flex items-center justify-between">
                  <span>ENGINE</span>
                  <span className="font-bold text-emerald-600 dark:text-teal-400">DIPA SI</span>
                </div>
              </div>
            </aside>
          )}

          {/* B. Main Intelligence Viewport */}
          <div className="relative min-w-0 flex-1 overflow-y-auto p-4 sm:p-5">
            {/* Subtle architectural engineering grid overlay */}
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.035] dark:opacity-[0.07]"
              style={{
                backgroundImage:
                  "linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)",
                backgroundSize: "32px 32px",
              }}
            />

            <div className="relative z-10 space-y-5">
              {/* Breadcrumb / Active View Bar */}
              {(crumbLabel || searching) && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 backdrop-blur-sm dark:border-stone-800 dark:bg-[#0D1119]/90">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 font-mono text-[11px] font-semibold"
                      onClick={() => {
                        setQ("");
                        setBrowseMode("domains");
                      }}
                    >
                      <ArrowLeft className="mr-1 h-3.5 w-3.5" />
                      Hub
                    </Button>
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-[#5B3E96] dark:text-teal-300">
                      {crumbLabel}
                    </span>
                    <Badge
                      variant="outline"
                      className="ml-1 font-mono text-[10px] dark:border-stone-700 dark:text-stone-300"
                    >
                      {list.length} {list.length === 1 ? "result" : "results"}
                    </Badge>
                  </div>
                </div>
              )}

              {/* Hub / Domain Launchpad */}
              {!searching && browseMode === "domains" ? (
                <div className="space-y-5">
                  {/* Sleek Technological Enquiry Hero Banner */}
                  <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0B0E17] via-[#121629] to-[#1D1538] p-5 text-white shadow-lg sm:p-6">
                    <div
                      className="pointer-events-none absolute inset-0 opacity-10"
                      style={{
                        backgroundImage:
                          "linear-gradient(#2dd4bf 1px, transparent 1px), linear-gradient(90deg, #2dd4bf 1px, transparent 1px)",
                        backgroundSize: "28px 28px",
                      }}
                    />
                    <div className="relative z-10 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                      <div className="max-w-2xl space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-teal-300">
                            <Sparkles className="h-3 w-3" />
                            Career Intelligence Hub
                          </span>
                          <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] text-slate-300">
                            JHS → SHS → TVET → Tertiary → Pro
                          </span>
                        </div>
                        <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                          Enquire about any career path with precision.
                        </h2>
                        <p className="text-xs leading-relaxed text-slate-300">
                          Explore salary ranges, required subjects, post-JHS entry routes, licensing standards, and day-to-day realities across {CAREER_CATEGORIES.length} domains — or ask Dipa directly about any profession.
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleSelectMode("all")}
                          className="h-9 rounded-lg bg-teal-500 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-950 hover:bg-teal-400"
                        >
                          Browse All ({careers.length})
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (handleGate()) return;
                            setEnquiryOpen(true);
                          }}
                          className="h-9 rounded-lg border-white/20 bg-white/5 font-mono text-[11px] font-bold uppercase tracking-wider text-white hover:bg-white/15"
                        >
                          <Terminal className="mr-1.5 h-3.5 w-3.5 text-teal-300" />
                          Open Enquiry
                        </Button>
                      </div>
                    </div>

                    {/* Quick enquiry chips */}
                    <div className="relative z-10 mt-4 flex flex-wrap gap-1.5 border-t border-white/10 pt-3.5">
                      {QUICK_ENQUIRY_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void sendEnquiry(prompt)}
                          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-slate-200 transition-colors hover:border-teal-400/50 hover:bg-teal-500/15 hover:text-white"
                        >
                          <ChevronRight className="h-3 w-3 text-teal-400" />
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 10 Domain Launchpad Tiles */}
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground dark:text-stone-400">
                        Select Career Domain
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground dark:text-stone-500">
                        {careers.length} published pathways
                      </span>
                    </div>
                    <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
                      {CAREER_CATEGORIES.map((c, idx) => {
                        const count = (grouped.get(c.key) ?? []).length;
                        const IconComp = CATEGORY_ICONS[c.iconName] || Laptop;
                        return (
                          <button
                            key={c.key}
                            type="button"
                            onClick={() => handleSelectMode(c.key)}
                            className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200/90 bg-white p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#5B3E96]/50 hover:shadow-md dark:border-stone-800/90 dark:bg-[#0D1119] dark:hover:border-teal-500/50"
                          >
                            <div className="flex w-full items-start justify-between gap-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-200/80 bg-purple-50 text-[#5B3E96] transition-colors group-hover:bg-[#5B3E96] group-hover:text-white dark:border-teal-500/25 dark:bg-teal-950/40 dark:text-teal-300 dark:group-hover:bg-teal-500 dark:group-hover:text-slate-950">
                                <IconComp className="h-4.5 w-4.5" />
                              </div>
                              <span className="font-mono text-[10px] font-semibold text-muted-foreground dark:text-stone-500">
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                            </div>

                            <div className="mt-3.5">
                              <h3 className="text-sm font-bold text-foreground transition-colors group-hover:text-[#5B3E96] dark:text-stone-100 dark:group-hover:text-teal-300">
                                {c.label}
                              </h3>
                              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground dark:text-stone-400">
                                {c.blurb}
                              </p>
                            </div>

                            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-stone-800/70">
                              <span className="font-mono text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-stone-400">
                                {count} {count === 1 ? "pathway" : "pathways"}
                              </span>
                              <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-[#5B3E96] dark:group-hover:text-teal-300" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : list.length === 0 ? (
                <div className="space-y-4">
                  <EmptyState
                    title={
                      searching
                        ? `No published match for "${q.trim()}"`
                        : browseMode === "saved"
                        ? "No saved pathways yet"
                        : "No career pathways in this domain yet"
                    }
                    description={
                      searching
                        ? "You can still enquire directly with Dipa to get structured guidance on this career right now."
                        : browseMode === "saved"
                        ? "Bookmark any career pathway card to keep it pinned in your Career Center."
                        : "Published pathways under this category will appear here."
                    }
                  />
                  {searching && (
                    <div className="flex justify-center">
                      <Button
                        onClick={() => void sendEnquiry(q.trim())}
                        className="gap-2 rounded-xl bg-[#5B3E96] text-xs font-semibold text-white hover:bg-[#473076]"
                      >
                        <Sparkles className="h-4 w-4 text-amber-300" />
                        Enquire with Dipa about &ldquo;{q.trim()}&rdquo;
                      </Button>
                    </div>
                  )}
                </div>
              ) : viewMode === "grid" ? (
                renderCardGrid()
              ) : (
                renderIndexList()
              )}
            </div>
          </div>

          {/* C. Collapsible Right Dipa Career Enquiry Console */}
          {enquiryOpen && (
            <aside className="flex w-full shrink-0 flex-col border-t border-slate-200/80 bg-white lg:w-96 lg:border-l lg:border-t-0 dark:border-stone-800/90 dark:bg-[#090C12]">
              <div className="flex items-center justify-between border-b border-slate-200/80 px-3.5 py-2.5 dark:border-stone-800/80">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#5B3E96] text-white">
                    <Brain className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-foreground dark:text-white">
                      Dipa Career Enquiry
                    </p>
                    <p className="font-mono text-[9px] text-muted-foreground dark:text-teal-400">
                      LIVE INTELLIGENCE CONSOLE
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {enquiryMessages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setEnquiryMessages([])}
                      title="Clear conversation"
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground dark:text-stone-400 dark:hover:bg-stone-800"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setEnquiryOpen(false)}
                    title="Close enquiry panel"
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground dark:text-stone-400 dark:hover:bg-stone-800"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div
                ref={enquiryScrollRef}
                className="flex-1 space-y-3 overflow-y-auto p-3.5 max-h-[380px] lg:max-h-none"
              >
                {enquiryMessages.length === 0 ? (
                  <div className="space-y-3 py-2">
                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs leading-relaxed text-slate-600 dark:border-stone-800 dark:bg-[#0D1119] dark:text-stone-300">
                      Ask about entry requirements, salaries in Ghana or abroad, certifications, post-JHS options, or compare any two careers.
                    </div>
                    <div className="space-y-1.5">
                      <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground dark:text-stone-500">
                        Quick Prompts
                      </span>
                      {QUICK_ENQUIRY_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void sendEnquiry(prompt)}
                          className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 text-left text-[11px] text-slate-700 transition-colors hover:border-[#5B3E96]/50 hover:bg-purple-50/60 dark:border-stone-800 dark:bg-[#0E121A] dark:text-stone-300 dark:hover:border-teal-500/40 dark:hover:text-white"
                        >
                          <span className="line-clamp-2">{prompt}</span>
                          <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground" />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  enquiryMessages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[90%] whitespace-pre-wrap rounded-xl px-3 py-2.5 text-xs leading-relaxed ${
                          m.role === "user"
                            ? "bg-[#5B3E96] font-medium text-white"
                            : "border border-slate-200 bg-slate-50 text-slate-800 dark:border-stone-800 dark:bg-[#0D1119] dark:text-stone-200"
                        }`}
                      >
                        {m.content}
                      </div>
                    </div>
                  ))
                )}

                {enquiryBusy && (
                  <div className="flex items-center gap-2 rounded-xl border border-purple-200/60 bg-purple-50/50 px-3 py-2 text-xs text-[#5B3E96] dark:border-teal-500/20 dark:bg-teal-950/30 dark:text-teal-300">
                    <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                    <span className="font-mono text-[11px]">Analyzing career intelligence...</span>
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendEnquiry();
                }}
                className="flex items-center gap-2 border-t border-slate-200/80 p-3 dark:border-stone-800/80"
              >
                <Input
                  value={enquiryInput}
                  onChange={(e) => setEnquiryInput(e.target.value)}
                  disabled={enquiryBusy}
                  placeholder="Enquire about a career..."
                  className="h-9 text-xs dark:border-stone-700 dark:bg-[#0E121A] dark:text-stone-100"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={enquiryBusy || !enquiryInput.trim()}
                  className="h-9 w-9 shrink-0 bg-[#5B3E96] text-white hover:bg-[#473076]"
                >
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </form>
            </aside>
          )}
        </div>
      </div>

      {/* Tabbed Career Intelligence Dossier Modal */}
      <Dialog open={!!active} onOpenChange={(isOpen) => !isOpen && setActiveCareerId(null)}>
        <DialogContent className="flex max-h-[90vh] max-w-4xl flex-col gap-0 overflow-hidden border-slate-200 p-0 dark:border-stone-800 dark:bg-[#0A0D14]">
          {active && (
            <>
              <DialogHeader className="shrink-0 border-b border-slate-200 bg-slate-50/90 px-5 py-4 dark:border-stone-800 dark:bg-[#0E121B]">
                <div className="flex flex-wrap items-start justify-between gap-3 pr-6">
                  <div className="flex min-w-0 items-start gap-3">
                    {active.cover && (
                      <img
                        src={active.cover}
                        alt={active.name}
                        className="hidden h-14 w-14 shrink-0 rounded-xl border border-slate-200 object-cover sm:block dark:border-stone-700"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md border border-purple-200 bg-purple-50 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#5B3E96] dark:border-teal-500/30 dark:bg-teal-950/50 dark:text-teal-300">
                          {active.category || careerCategoryByKey(resolveCareerCategory(active)).label}
                        </span>
                        <span className="font-mono text-[10px] text-muted-foreground dark:text-stone-500">
                          CAREER DOSSIER
                        </span>
                      </div>
                      <DialogTitle className="mt-1 text-xl font-bold text-foreground dark:text-white">
                        {active.name}
                      </DialogTitle>
                      {active.focusPrograms && (
                        <p className="mt-0.5 font-mono text-xs font-medium text-[#E87A24]">
                          {active.focusPrograms}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleSaved("careers", active.id)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-slate-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${
                          savedSet.has(active.id) ? "fill-[#E87A24] text-[#E87A24]" : ""
                        }`}
                      />
                      {savedSet.has(active.id) ? "Saved" : "Save"}
                    </button>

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
                      ]
                        .filter(Boolean)
                        .join("\n\n")}
                      variant="amber"
                      size="sm"
                    />

                    <Button
                      size="sm"
                      className="h-8 gap-1.5 bg-[#5B3E96] text-xs font-bold text-white hover:bg-[#473076]"
                      onClick={() => {
                        const c = active;
                        setActiveCareerId(null);
                        setThinkDeeperCareer(c);
                      }}
                    >
                      <Brain className="h-3.5 w-3.5" />
                      Assess Fit
                    </Button>
                  </div>
                </div>
              </DialogHeader>

              <Tabs
                value={dossierTab}
                onValueChange={setDossierTab}
                className="flex min-h-0 flex-1 flex-col"
              >
                <div className="shrink-0 border-b border-slate-200 bg-white px-5 pt-2 dark:border-stone-800 dark:bg-[#0A0D14]">
                  <TabsList className="h-9 bg-slate-100 dark:bg-[#111622]">
                    <TabsTrigger value="overview" className="font-mono text-[11px] font-semibold">
                      Overview
                    </TabsTrigger>
                    <TabsTrigger value="entry" className="font-mono text-[11px] font-semibold">
                      Entry &amp; Training
                    </TabsTrigger>
                    <TabsTrigger value="skills" className="font-mono text-[11px] font-semibold">
                      Skills &amp; Ladder
                    </TabsTrigger>
                    <TabsTrigger value="dipa" className="gap-1 font-mono text-[11px] font-semibold">
                      <Sparkles className="h-3 w-3 text-[#5B3E96] dark:text-teal-400" />
                      Dipa Enquiry
                    </TabsTrigger>
                  </TabsList>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-4 text-sm leading-relaxed text-slate-700 dark:text-stone-300">
                  {/* TAB 1: OVERVIEW */}
                  <TabsContent value="overview" className="mt-0 space-y-5">
                    {/* Telemetry KPI Strip */}
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {active.income && (
                        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 dark:border-emerald-500/25 dark:bg-emerald-950/30">
                          <span className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                            <DollarSign className="h-3 w-3" /> Est. Annual Income
                          </span>
                          <p className="mt-1 text-xs font-bold text-emerald-900 dark:text-emerald-100">
                            {active.income}
                          </p>
                        </div>
                      )}
                      {active.countrySalaryContext && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-stone-800 dark:bg-[#0F141F]">
                          <span className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground dark:text-stone-400">
                            <TrendingUp className="h-3 w-3" /> Country Salary Context
                          </span>
                          <p className="mt-1 whitespace-pre-wrap text-xs font-semibold text-foreground dark:text-emerald-200">
                            {active.countrySalaryContext}
                          </p>
                        </div>
                      )}
                      {active.jurisdictions && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-stone-800 dark:bg-[#0F141F]">
                          <span className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground dark:text-stone-400">
                            <MapPin className="h-3 w-3" /> Market Relevance
                          </span>
                          <p className="mt-1 text-xs text-foreground dark:text-stone-200">
                            {active.jurisdictions}
                          </p>
                        </div>
                      )}
                    </div>

                    <section className="space-y-1.5">
                      <h4 className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground dark:text-teal-400">
                        Career Overview
                      </h4>
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">
                        {active.description}
                      </p>
                    </section>

                    {active.countryDemandContext && (
                      <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-stone-800 dark:bg-[#0E121B]">
                        <h4 className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-foreground dark:text-stone-200">
                          <MapPin className="h-3.5 w-3.5 text-[#5B3E96] dark:text-teal-400" />
                          Geographic &amp; Country Demand Context
                        </h4>
                        <p className="whitespace-pre-wrap text-xs leading-relaxed">
                          {active.countryDemandContext}
                        </p>
                      </section>
                    )}

                    {active.opportunities && (
                      <section className="space-y-1.5">
                        <h4 className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground dark:text-teal-400">
                          Market Outlook &amp; Job Opportunities
                        </h4>
                        <p className="whitespace-pre-wrap text-xs leading-relaxed">
                          {active.opportunities}
                        </p>
                      </section>
                    )}

                    {(active.benefits || active.risks) && (
                      <div className="grid gap-3.5 sm:grid-cols-2">
                        {active.benefits && (
                          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-500/25 dark:bg-emerald-950/20">
                            <h4 className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Pros &amp; Benefits
                            </h4>
                            <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-stone-300">
                              {active.benefits}
                            </p>
                          </div>
                        )}
                        {active.risks && (
                          <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-4 dark:border-rose-500/25 dark:bg-rose-950/20">
                            <h4 className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300">
                              <ShieldAlert className="h-3.5 w-3.5" />
                              Cons &amp; Risks
                            </h4>
                            <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-stone-300">
                              {active.risks}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {active.challenges && (
                      <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-4 dark:border-amber-500/25 dark:bg-amber-950/20">
                        <h4 className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                          Day-to-Day Challenges
                        </h4>
                        <p className="whitespace-pre-wrap text-xs leading-relaxed text-amber-950 dark:text-stone-300">
                          {active.challenges}
                        </p>
                      </div>
                    )}
                  </TabsContent>

                  {/* TAB 2: ENTRY & TRAINING */}
                  <TabsContent value="entry" className="mt-0 space-y-4">
                    {active.startingAfterJhs && (
                      <div className="rounded-xl border border-amber-300/70 bg-amber-50/80 p-4 shadow-sm dark:border-amber-500/35 dark:bg-amber-950/30">
                        <h4 className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                          <GraduationCap className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                          Starting Right After JHS
                        </h4>
                        <p className="whitespace-pre-wrap text-xs leading-relaxed text-amber-950 dark:text-amber-100/90">
                          {active.startingAfterJhs}
                        </p>
                      </div>
                    )}

                    {active.training && (
                      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-stone-800 dark:bg-[#0E121B]">
                        <h4 className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground dark:text-teal-300">
                          <BookOpen className="h-3.5 w-3.5" />
                          Training &amp; Higher Education
                        </h4>
                        <p className="whitespace-pre-wrap text-xs leading-relaxed">
                          {active.training}
                        </p>
                      </section>
                    )}

                    {(active.requiredSubjectsGrades || active.admissionRequirements) && (
                      <div className="grid gap-3.5 sm:grid-cols-2">
                        {active.requiredSubjectsGrades && (
                          <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-stone-800 dark:bg-[#0E121B]">
                            <h4 className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground dark:text-stone-200">
                              Required Subjects &amp; Grades
                            </h4>
                            <p className="whitespace-pre-wrap text-xs leading-relaxed">
                              {active.requiredSubjectsGrades}
                            </p>
                          </section>
                        )}
                        {active.admissionRequirements && (
                          <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-stone-800 dark:bg-[#0E121B]">
                            <h4 className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground dark:text-stone-200">
                              Admission Requirements
                            </h4>
                            <p className="whitespace-pre-wrap text-xs leading-relaxed">
                              {active.admissionRequirements}
                            </p>
                          </section>
                        )}
                      </div>
                    )}

                    {active.alternativeEntryRoutes && (
                      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-stone-800 dark:bg-[#0E121B]">
                        <h4 className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground dark:text-stone-200">
                          Alternative Admission &amp; Career-Entry Routes
                        </h4>
                        <p className="whitespace-pre-wrap text-xs leading-relaxed">
                          {active.alternativeEntryRoutes}
                        </p>
                      </section>
                    )}

                    <div className="grid gap-3.5 sm:grid-cols-2">
                      {active.apprenticeships && (
                        <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-stone-800 dark:bg-[#0E121B]">
                          <h4 className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground dark:text-stone-200">
                            <Wrench className="h-3.5 w-3.5 text-[#E87A24]" />
                            Apprenticeship Modules
                          </h4>
                          <p className="whitespace-pre-wrap text-xs leading-relaxed">
                            {active.apprenticeships}
                          </p>
                        </section>
                      )}
                      {active.partTime && (
                        <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-stone-800 dark:bg-[#0E121B]">
                          <h4 className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground dark:text-stone-200">
                            <Clock className="h-3.5 w-3.5 text-[#5B3E96] dark:text-teal-400" />
                            Part-time &amp; Hybrid Options
                          </h4>
                          <p className="whitespace-pre-wrap text-xs leading-relaxed">
                            {active.partTime}
                          </p>
                        </section>
                      )}
                    </div>
                  </TabsContent>

                  {/* TAB 3: SKILLS & LADDER */}
                  <TabsContent value="skills" className="mt-0 space-y-4">
                    {active.requiredSkills && (
                      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-stone-800 dark:bg-[#0E121B]">
                        <h4 className="mb-2.5 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground dark:text-teal-300">
                          Required Skills &amp; Capabilities
                        </h4>
                        {skillChips.length >= 3 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {skillChips.map((skill) => (
                              <span
                                key={skill}
                                className="rounded-lg border border-purple-200/80 bg-purple-50/80 px-2.5 py-1 font-mono text-[11px] font-medium text-[#5B3E96] dark:border-teal-500/30 dark:bg-teal-950/40 dark:text-teal-200"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap text-xs leading-relaxed">
                            {active.requiredSkills}
                          </p>
                        )}
                      </section>
                    )}

                    {active.careerProgression && (
                      <section className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-stone-800 dark:bg-[#0E121B]">
                        <h4 className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground dark:text-stone-200">
                          <TrendingUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          Career Progression Ladder
                        </h4>
                        <p className="whitespace-pre-wrap text-xs font-medium leading-relaxed">
                          {active.careerProgression}
                        </p>
                      </section>
                    )}

                    {active.licensingRequirements && (
                      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-stone-800 dark:bg-[#0E121B]">
                        <h4 className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground dark:text-stone-200">
                          <Award className="h-3.5 w-3.5 text-[#E87A24]" />
                          Licensing &amp; Professional Recognition
                        </h4>
                        <p className="whitespace-pre-wrap text-xs leading-relaxed">
                          {active.licensingRequirements}
                        </p>
                      </section>
                    )}

                    {active.jurisdictionEntryDifferences && (
                      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-stone-800 dark:bg-[#0E121B]">
                        <h4 className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground dark:text-stone-200">
                          Jurisdictional Entry Differences
                        </h4>
                        <p className="whitespace-pre-wrap text-xs leading-relaxed">
                          {active.jurisdictionEntryDifferences}
                        </p>
                      </section>
                    )}

                    {(active.sourceReferences || active.sourceUpdateDate) && (
                      <section className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-[11px] text-muted-foreground dark:border-stone-800 dark:bg-[#090C12] dark:text-stone-400">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {active.sourceReferences || "Verified Career Pathway Intelligence"}
                          </span>
                        </div>
                        {active.sourceUpdateDate && (
                          <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px]">
                            <Calendar className="h-3 w-3" />
                            Updated {active.sourceUpdateDate}
                          </span>
                        )}
                      </section>
                    )}
                  </TabsContent>

                  {/* TAB 4: DIPA ENQUIRY */}
                  <TabsContent value="dipa" className="mt-0 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-purple-200 bg-gradient-to-r from-purple-50 to-indigo-50 p-4 dark:border-teal-500/30 dark:from-purple-950/40 dark:to-teal-950/30">
                      <div className="max-w-md space-y-0.5">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-[#5B3E96] dark:text-teal-300">
                          <Brain className="h-4 w-4" />
                          Dipa Critical Assessment
                        </span>
                        <p className="text-[11px] text-slate-600 dark:text-stone-300">
                          Evaluate your problem-solving mindset, diagnostic aptitude, and readiness for {active.name}.
                        </p>
                      </div>
                      <Button
                        size="sm"
                        className="gap-1.5 bg-[#5B3E96] text-xs font-bold text-white shadow-sm hover:bg-[#473076]"
                        onClick={() => {
                          const c = active;
                          setActiveCareerId(null);
                          setThinkDeeperCareer(c);
                        }}
                      >
                        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                        Start Assessment
                      </Button>
                    </div>

                    <ThinkDeeperSection career={active} />
                  </TabsContent>
                </div>
              </Tabs>
            </>
          )}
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
