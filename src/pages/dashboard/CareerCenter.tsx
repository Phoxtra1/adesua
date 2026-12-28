import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { UserLayout } from "./UserLayout";
import { useApp } from "@/lib/store";
import { callCloudFn } from "@/lib/edgeFn";
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Compass,
  History,
  Landmark,
  Loader2,
  MapPin,
  Search,
  ShieldAlert,
  Sparkles,
  Wallet,
  XCircle,
} from "lucide-react";

function CareerFlowCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    const palette = [
      "rgba(167, 139, 250, 0.72)",
      "rgba(103, 232, 249, 0.62)",
      "rgba(253, 230, 138, 0.48)",
      "rgba(226, 232, 240, 0.45)",
    ];

    type Particle = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      color: string;
      phase: number;
    };

    let particles: Particle[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(rect.width, 320);
      height = Math.max(rect.height, 420);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(54, Math.max(24, Math.round((width * height) / 22000)));
      particles = Array.from({ length: targetCount }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.32,
        vy: -0.14 - Math.random() * 0.28,
        radius: 1.1 + Math.random() * 2.1,
        color: palette[i % palette.length],
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const drawFrame = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      const pointer = pointerRef.current;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReducedMotion) {
          p.x += p.vx + Math.sin(time * 0.0007 + p.phase) * 0.14;
          p.y += p.vy;

          if (pointer.active) {
            const dx = pointer.x - p.x;
            const dy = pointer.y - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 0 && dist < 170) {
              const force = (1 - dist / 170) * 0.035;
              p.x -= dx * force;
              p.y -= dy * force;
            }
          }

          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
        }

        const pulse = prefersReducedMotion ? 1 : 0.78 + 0.22 * Math.sin(time * 0.0018 + p.phase);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * pulse, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 118) {
            const alpha = (1 - dist / 118) * 0.18;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(167, 139, 250, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }

        if (pointer.active && !prefersReducedMotion) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 145) {
            const alpha = (1 - dist / 145) * 0.28;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = `rgba(103, 232, 249, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }
        }
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handleMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      };
    };

    const handleLeave = () => {
      pointerRef.current.active = false;
    };

    const host = canvas.parentElement;
    resize();
    drawFrame(0);
    window.addEventListener("resize", resize);
    host?.addEventListener("pointermove", handleMove);
    host?.addEventListener("pointerleave", handleLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      host?.removeEventListener("pointermove", handleMove);
      host?.removeEventListener("pointerleave", handleLeave);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-85" />;
}


type Opportunity = {
  name: string;
  programme?: string;
  details?: string;
  deadline?: string;
  url?: string;
};

type CareerResult = {
  title: string;
  overview: string;
  roles: string[];
  education: string[];
  institutions: Opportunity[];
  scholarships: Opportunity[];
  training: Opportunity[];
  funding?: Opportunity[];
  freeTraining?: Opportunity[];
  apprenticeships?: Opportunity[];
  duration: string;
  income: string;
  benefits: string[];
  jurisdiction: string[];
  risks: string[];
  ethics: string[];
};

type SearchResponse = {
  result: CareerResult;
  sources: { uri: string; title?: string }[];
  level?: string;
};

type CareerHistoryEntry = {
  query: string;
  savedAt: string;
  response: SearchResponse;
};

const HISTORY_LIMIT = 8;

function isSearchResponse(value: unknown): value is SearchResponse {
  if (!value || typeof value !== "object") return false;
  const candidate = value as SearchResponse;
  return !!candidate.result &&
    typeof candidate.result.title === "string" &&
    typeof candidate.result.overview === "string" &&
    Array.isArray(candidate.sources);
}

function readHistory(key: string): CareerHistoryEntry[] {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is CareerHistoryEntry =>
      !!entry &&
      typeof entry.query === "string" &&
      typeof entry.savedAt === "string" &&
      isSearchResponse(entry.response)
    ).slice(0, HISTORY_LIMIT);
  } catch {
    return [];
  }
}

export function plain(value: string): string {
  return value
    .replace(/`([^`]*)`/g, "$1")
    .replace(/^\s*(?:[-+*•]\s*)?(?:#{1,6}\s*)+/gm, "")
    .replace(/^\s*(?:[-+*•]|\d+[.)])\s+/gm, "")
    .replace(/\*{1,3}|_{1,3}|~~/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanText(value: string): string { return plain(value); }

export function resolveLocationLabel(timeZone: string): string {
  const labels: Record<string, string> = {
    "Africa/Accra": "Accra, Ghana",
    "Africa/Lagos": "Lagos, Nigeria",
    "America/New_York": "New York",
    "Europe/London": "London, UK",
  };
  return labels[timeZone] || timeZone.split("/").pop()?.replace(/_/g, " ") || "";
}

export function getLocationGreeting({ hour, timeZone, firstName }: { hour: number; timeZone: string; firstName?: string }) {
  const period = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const name = firstName ? `, ${firstName}` : "";
  const location = resolveLocationLabel(timeZone);
  return { text: `Good ${period}${name}${location ? ` · ${location}` : ""}` };
}

function stringItems(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && !!item.trim())
    : [];
}

function safeWebUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function opportunityItems(value: unknown): Opportunity[] {
  return Array.isArray(value)
    ? value.filter((item): item is Opportunity =>
        !!item && typeof item.name === "string" && !!item.name.trim()
      )
    : [];
}

function NarrativeItems({ items }: { items: unknown }) {
  const entries = stringItems(items);
  if (!entries.length) {
    return <p className="text-sm leading-7 text-slate-400">No further detail was provided for this part of the pathway.</p>;
  }

  return (
    <div className="divide-y divide-slate-700/70">
      {entries.map((entry, index) => (
        <div key={index} className="flex gap-4 py-4 first:pt-0 last:pb-0">
          <span className="mt-0.5 w-8 shrink-0 font-mono text-xs text-sky-300/80">
            {String(index + 1).padStart(2, "0")}
          </span>
          <p className="max-w-4xl text-sm leading-7 text-slate-200">{cleanText(entry)}</p>
        </div>
      ))}
    </div>
  );
}

function CareerSection({
  index,
  eyebrow,
  title,
  children,
}: {
  index: string;
  eyebrow?: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="border-b border-slate-700/70 py-7 first:pt-0 last:border-b-0">
      <div className="mb-5 flex items-start gap-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/10 font-mono text-xs text-sky-200">
          {index}
        </span>
        <div>
          {eyebrow && <p className="text-[11px] font-semibold tracking-[0.12em] text-sky-300/80">{eyebrow}</p>}
          <h3 className="mt-1 text-lg font-semibold tracking-tight text-white">{title}</h3>
        </div>
      </div>
      <div className="pl-0 sm:pl-[52px]">{children}</div>
    </section>
  );
}

function OpportunityGroup({ title, items }: { title: string; items: unknown }) {
  const entries = opportunityItems(items);
  if (!entries.length) return null;

  return (
    <div className="mt-6 first:mt-0">
      <h4 className="mb-3 text-sm font-semibold text-slate-100">{title}</h4>
      <div className="grid gap-3 md:grid-cols-2">
        {entries.map((item, index) => {
          const url = safeWebUrl(item.url);
          return (
            <article key={item.name + index} className="rounded-xl border border-slate-700 bg-slate-900/65 p-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-400/10 text-sky-200">
                  <Landmark className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <h5 className="font-semibold text-slate-100">{cleanText(item.name)}</h5>
                  {item.programme && <p className="mt-1 text-sm text-sky-200/80">{cleanText(item.programme)}</p>}
                </div>
              </div>
              {item.details && <p className="mt-3 text-sm leading-6 text-slate-300">{cleanText(item.details)}</p>}
              {item.deadline && <p className="mt-3 text-xs text-amber-200/90">Deadline: {item.deadline}</p>}
              {url && (
                <a href={url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-sky-200">
                  Visit official provider <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

function CareerReader({ response }: { response: SearchResponse }) {
  const career = response.result;
  const sources = response.sources
    .map((source) => ({ ...source, href: safeWebUrl(source.uri) }))
    .filter((source) => !!source.href);

  const hasAnyOpportunities = [
    career.institutions,
    career.scholarships,
    career.funding,
    career.freeTraining,
    career.apprenticeships,
    career.training,
  ].some((group) => opportunityItems(group).length > 0);

  return (
    <article className="mx-auto max-w-5xl pb-10">
      <div className="mb-7 rounded-2xl border border-sky-400/20 bg-gradient-to-br from-sky-400/10 via-slate-900/60 to-violet-400/10 p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2 text-xs text-sky-200/90">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/20 bg-sky-300/10 px-3 py-1.5">
            <Compass className="h-3.5 w-3.5" /> Career profile
          </span>
          {response.level && <span className="rounded-full border border-slate-600 px-3 py-1.5 text-slate-300">Guidance level: {response.level}</span>}
        </div>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{cleanText(career.title)}</h1>
        <p className="mt-4 max-w-4xl whitespace-pre-line text-sm leading-8 text-slate-200 sm:text-[15px]">{cleanText(career.overview || "A career overview was not included in this research response.")}</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-slate-950/35 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400"><Clock3 className="h-4 w-4 text-sky-300" /> Typical training time</div>
            <p className="mt-2 text-sm font-semibold leading-6 text-white">{career.duration || "Varies by route and qualification"}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/35 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400"><Wallet className="h-4 w-4 text-sky-300" /> Estimated income</div>
            <p className="mt-2 text-sm font-semibold leading-6 text-white">{career.income || "No reliable estimate was returned for this search."}</p>
          </div>
        </div>
      </div>

      <CareerSection index="01" eyebrow="Career pathway" title="Roles and ways to progress">
        <NarrativeItems items={career.roles} />
      </CareerSection>

      <CareerSection index="02" eyebrow="Education and preparation" title="Your learning pathway">
        <NarrativeItems items={career.education} />
        <OpportunityGroup title="Institutions and programmes" items={career.institutions} />
      </CareerSection>

      <CareerSection index="03" eyebrow="Ways to build experience" title="Training, funding and practical opportunities">
        {hasAnyOpportunities ? (
          <>
            <OpportunityGroup title="Scholarships" items={career.scholarships} />
            <OpportunityGroup title="Funding and sponsorship" items={career.funding} />
            <OpportunityGroup title="Free or sponsored training" items={career.freeTraining} />
            <OpportunityGroup title="Apprenticeships and placements" items={career.apprenticeships} />
            <OpportunityGroup title="Other training and certifications" items={career.training} />
          </>
        ) : (
          <p className="text-sm leading-7 text-slate-400">No verified programmes or opportunities were returned for this search. Check the source references and relevant training providers for new openings.</p>
        )}
      </CareerSection>

      <CareerSection index="04" eyebrow="Rules and recognition" title="Jurisdiction, licensing and professional recognition">
        <NarrativeItems items={career.jurisdiction} />
      </CareerSection>

      <CareerSection index="05" eyebrow="Make an informed choice" title="Benefits and challenges">
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-4 sm:p-5">
            <h4 className="mb-4 flex items-center gap-2 font-semibold text-emerald-200"><CheckCircle2 className="h-4 w-4" /> Potential benefits</h4>
            <NarrativeItems items={career.benefits} />
          </div>
          <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-4 sm:p-5">
            <h4 className="mb-4 flex items-center gap-2 font-semibold text-amber-100"><ShieldAlert className="h-4 w-4" /> Risks and challenges</h4>
            <NarrativeItems items={career.risks} />
          </div>
        </div>
      </CareerSection>

      <CareerSection index="06" eyebrow="Professional responsibility" title="Ethics and safe practice">
        <NarrativeItems items={career.ethics} />
      </CareerSection>

      <section className="pt-7">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-sky-200"><BookOpen className="h-4 w-4" /></span>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-sky-300/80">Research trail</p>
            <h3 className="mt-1 text-lg font-semibold text-white">Sources and further reading</h3>
          </div>
        </div>
        {sources.length ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {sources.map((source, index) => (
              <a key={source.href + index} href={source.href} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-700 bg-slate-900/60 p-3 text-sm text-slate-200 hover:border-sky-300/40">
                <MapPin className="h-4 w-4 shrink-0 text-sky-300" />
                <span className="min-w-0 flex-1 truncate">{source.title || "Research source"}</span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400" />
              </a>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No source links were included in this response.</p>
        )}
        <p className="mt-4 text-xs leading-6 text-slate-400">Use this guide to explore your options. Confirm admissions rules, professional licensing, income estimates and application deadlines directly with the relevant institution or regulator.</p>
      </section>
    </article>
  );
}

export default function CareerCenter() {
  const currentUser = useApp((state) => state.currentUser());
  const historyKey = "adesua_career_history_" + (currentUser?.id || currentUser?.email || "guest");
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<CareerHistoryEntry[]>(() => readHistory(historyKey));
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    setHistory(readHistory(historyKey));
    setQuery("");
    setResponse(null);
    setError("");
  }, [historyKey]);

  useEffect(() => {
    if (window.innerWidth < 640) setSidebarCollapsed(true);
  }, []);

  async function searchCareer(event?: FormEvent, searchTerm = query) {
    event?.preventDefault();
    const term = searchTerm.trim();
    if (!term || loading) return;

    setQuery(term);
    setLoading(true);
    setError("");

    try {
      const data = await callCloudFn<SearchResponse>("dipa-chat", {
        mode: "career_center_search",
        messages: [{ role: "user", content: term }],
      });

      if (!isSearchResponse(data)) {
        throw new Error("The career research service returned an incomplete result. Please try again.");
      }

      setResponse(data);
      const nextHistory = [
        { query: term, savedAt: new Date().toISOString(), response: data },
        ...history.filter((entry) => entry.query.toLowerCase() !== term.toLowerCase()),
      ].slice(0, HISTORY_LIMIT);

      setHistory(nextHistory);
      try {
        localStorage.setItem(historyKey, JSON.stringify(nextHistory));
      } catch {
        setError("Your result is open, but this browser could not save it to search history.");
      }
    } catch (searchError) {
      const message = searchError instanceof Error ? searchError.message : "";
      setError(
        message.includes("Failed to send a request to the Edge Function")
          ? "Dipa could not reach the career research service. The workspace is ready, but the search connection needs to be available."
          : message || "Career research is unavailable right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function openHistory(entry: CareerHistoryEntry) {
    setQuery(entry.query);
    setResponse(entry.response);
    setError("");
  }

  function clearHistory() {
    setHistory([]);
    try {
      localStorage.removeItem(historyKey);
    } catch {
      setError("Search history could not be cleared from this browser.");
    }
  }

  const hasResult = !!response;

  return (
    <UserLayout activeKey="career-center">
      <section className="relative flex h-[calc(100dvh-56px)] md:h-[calc(100dvh-48px)] min-h-[500px] flex-col overflow-hidden rounded-[22px] border border-slate-700 bg-[#06112a] text-slate-100 shadow-[0_12px_40px_rgba(15,23,42,0.28)] md:-mx-8 md:-mt-4 md:-mb-8 md:rounded-none md:border-r-0 md:border-b-0 md:border-l">
        <header className="relative z-20 flex h-[62px] shrink-0 items-center justify-between border-b border-slate-700/80 bg-[#07132d]/95 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-amber-300/70 bg-slate-950 text-xl font-bold text-amber-300">A</span><span className="text-lg font-extrabold tracking-wide text-white">ADESUA</span><span className="mx-1 h-7 w-px bg-slate-600"/><span className="truncate text-sm text-slate-200 sm:text-base">Career Intelligence</span></div>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-300"><span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,.9)]"/> ONLINE</span>
        </header>
        <div className="relative z-10 flex min-h-0 flex-1">
          <aside className={"flex shrink-0 flex-col border-r border-slate-700/90 bg-[#0a1830] transition-[width] duration-200 " + (sidebarCollapsed ? "w-[58px]" : "w-[248px] sm:w-[270px]")}>
            {!sidebarCollapsed ? (
              <>
                <form onSubmit={(event) => searchCareer(event)} className="shrink-0 border-b border-slate-700/80 p-3">
                  <label htmlFor="career-search-input" className="sr-only">Search a career</label>
                  <div className="flex items-center gap-1 rounded-xl border border-sky-400/45 bg-slate-950/70 p-1.5 shadow-[0_0_0_1px_rgba(56,189,248,0.05)] focus-within:border-sky-300">
                    <input
                      id="career-search-input"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Explore a career..."
                      maxLength={300}
                      disabled={loading}
                      className="h-9 min-w-0 flex-1 bg-transparent px-2 text-sm text-white outline-none placeholder:text-slate-500 disabled:opacity-60"
                    />
                    <button type="submit" aria-label="Search career" disabled={loading || !query.trim()} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500 text-slate-950 transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-40">
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUpRight className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="mt-2 px-1 text-[10px] leading-4 text-slate-500">Search a role, trade, profession or field of work.</p>
                </form>

                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="flex items-center justify-between px-4 pb-2 pt-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-300"><History className="h-3.5 w-3.5 text-sky-300" /> Search history</div>
                    {history.length > 0 && <button type="button" onClick={clearHistory} className="text-[10px] text-slate-500 hover:text-slate-200">Clear</button>}
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
                    {history.length ? history.map((entry, index) => (
                      <button key={entry.query + entry.savedAt} type="button" onClick={() => openHistory(entry)} className={"group flex w-full items-start gap-2.5 rounded-lg px-2.5 py-3 text-left transition hover:bg-slate-800/80 " + (response && query.toLowerCase() === entry.query.toLowerCase() ? "bg-slate-800/80" : "")}>
                        <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 group-hover:text-sky-300" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-medium text-slate-200">{entry.query}</span>
                          <span className="mt-1 block text-[10px] text-slate-500">{new Date(entry.savedAt).toLocaleDateString()}</span>
                        </span>
                      </button>
                    )) : (
                      <p className="px-3 py-4 text-xs leading-5 text-slate-500">Your searched careers will be saved here so you can return to them.</p>
                    )}
                  </div>
                  <div className="border-t border-slate-700/80 px-4 py-4">
                    <p className="text-xs font-medium text-sky-200">Discover. Explore.</p>
                    <p className="mt-1 text-[11px] leading-5 text-slate-500">Plan your next step with a clearer view of the work, study and training ahead.</p>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center gap-4 py-4">
                <button type="button" onClick={() => setSidebarCollapsed(false)} title="Open career search" aria-label="Open career search" className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-400/10 text-sky-200 hover:bg-sky-400/20"><Search className="h-4 w-4" /></button>
                <div className="h-px w-8 bg-slate-700" />
                {history.slice(0, 7).map((entry, index) => (
                  <button key={entry.query + entry.savedAt} type="button" onClick={() => openHistory(entry)} title={entry.query} aria-label={"Open " + entry.query} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-sky-200">
                    <span className="text-[10px] font-semibold">{String(index + 1).padStart(2, "0")}</span>
                  </button>
                ))}
              </div>
            )}
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden"><div className="career-grid-veil absolute inset-0"/><div className="career-aurora-a absolute -left-24 -top-24 h-[26rem] w-[26rem] rounded-full bg-violet-600/25 blur-[110px]"/><div className="career-aurora-b absolute -right-28 top-1/4 h-[24rem] w-[24rem] rounded-full bg-cyan-500/20 blur-[115px]"/><div className="career-aurora-c absolute bottom-[-8rem] left-1/3 h-[22rem] w-[28rem] rounded-full bg-amber-400/12 blur-[120px]"/></div><CareerFlowCanvas/>
            <div className={"min-h-0 flex-1 " + (response ? "overflow-y-auto overscroll-contain" : "overflow-y-hidden") + " px-4 py-6 sm:px-6 sm:py-8 lg:px-9"}>
              {error && (
                <div role="alert" className="mx-auto mb-5 flex max-w-4xl items-start gap-3 rounded-xl border border-rose-400/25 bg-rose-400/10 p-4 text-sm text-rose-100">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                  <p className="leading-6">{error}</p>
                </div>
              )}

              {loading ? (
                <div role="status" className="mx-auto flex min-h-[420px] max-w-3xl flex-col items-center justify-center text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-sky-300/20 bg-sky-300/10 text-sky-200"><Loader2 className="h-7 w-7 animate-spin" /></span>
                  <h2 className="mt-6 text-xl font-semibold text-white">Dipa is exploring this career</h2>
                  <p className="mt-2 max-w-md text-sm leading-7 text-slate-400">Researching the work, educational route, training options, professional requirements and income outlook.</p>
                  <div className="mt-8 w-full max-w-xl space-y-3">
                    <div className="h-3 animate-pulse rounded-full bg-slate-800" />
                    <div className="h-3 w-5/6 animate-pulse rounded-full bg-slate-800" />
                    <div className="h-3 w-2/3 animate-pulse rounded-full bg-slate-800" />
                  </div>
                </div>
              ) : response ? (
                <CareerReader response={response} />
              ) : (
                <div className="flex min-h-[430px] flex-col items-center justify-center px-2 text-center">
                  <div className="relative flex h-20 w-20 items-center justify-center rounded-[26px] border border-sky-300/25 bg-sky-300/[0.08] text-sky-200">
                    <BookOpen className="h-10 w-10" />
                    <span className="absolute -right-2 -top-2 h-3 w-3 rounded-full bg-violet-400/80 ring-4 ring-[#081326]" />
                  </div>
                  <p className="mt-7 text-sm font-medium text-sky-200">Welcome to Adesua</p>
                  <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Your career discovery workspace</h1>
                  <p className="mt-4 max-w-xl text-sm leading-7 text-slate-400 sm:text-base">
                    Search for any career in the panel on the left. Explore what the work involves, the education and training pathway, opportunities, professional requirements, income outlook and the challenges to consider.
                  </p>
                  <div className="mt-8 flex flex-wrap justify-center gap-2">
                    {["Electrician", "Medical doctor", "Architect", "Software engineer"].map((example) => (
                      <span key={example} className="rounded-full border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-400">{example}</span>
                    ))}
                  </div>
                  <p className="mt-8 text-[11px] text-slate-600">Your previous searches will remain in the left panel on this device.</p>
                </div>
              )}
            </div>

          </div>
        </div>
      </section>
    </UserLayout>
  );
}
