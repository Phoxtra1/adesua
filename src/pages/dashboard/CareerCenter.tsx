import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Compass, MapPin, Search, Sparkles } from "lucide-react";
import { UserLayout } from "./UserLayout";
import { callCloudFn } from "@/lib/edgeFn";
import { useApp } from "@/lib/store";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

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

const sections = ["Overview", "Education", "Opportunities", "Professional practice"] as const;

const TIMEZONE_LOCATIONS: Record<string, string> = {
  "Africa/Accra": "Accra, Ghana",
  "Africa/Lagos": "Lagos, Nigeria",
  "Africa/Abuja": "Abuja, Nigeria",
  "Africa/Nairobi": "Nairobi, Kenya",
  "Africa/Johannesburg": "Johannesburg, South Africa",
  "Africa/Cairo": "Cairo, Egypt",
  "Africa/Kigali": "Kigali, Rwanda",
  "Africa/Kampala": "Kampala, Uganda",
  "Africa/Dar_es_Salaam": "Dar es Salaam, Tanzania",
  "Africa/Addis_Ababa": "Addis Ababa, Ethiopia",
  "Africa/Dakar": "Dakar, Senegal",
  "Africa/Abidjan": "Abidjan, Côte d'Ivoire",
  "Africa/Casablanca": "Casablanca, Morocco",
  "Africa/Lusaka": "Lusaka, Zambia",
  "Africa/Harare": "Harare, Zimbabwe",
  "Africa/Freetown": "Freetown, Sierra Leone",
  "Africa/Monrovia": "Monrovia, Liberia",
  "Africa/Banjul": "Banjul, Gambia",
  "Europe/London": "London, UK",
  "Europe/Dublin": "Dublin, Ireland",
  "Europe/Paris": "Paris, France",
  "Europe/Berlin": "Berlin, Germany",
  "Europe/Amsterdam": "Amsterdam, Netherlands",
  "America/New_York": "New York, USA",
  "America/Chicago": "Chicago, USA",
  "America/Los_Angeles": "Los Angeles, USA",
  "America/Toronto": "Toronto, Canada",
  "Asia/Dubai": "Dubai, UAE",
  "Asia/Kolkata": "India",
  "Asia/Singapore": "Singapore",
};

function webUrl(value: unknown) {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && !!v.trim()) : [];
}

/** Strips markdown asterisks, emphasis markers, and leading bullet symbols cleanly. */
export function plain(value: string) {
  return value
    .replace(/^\s*(?:[*•\-+–—]+|\d+\.)\s+/, "")
    .replace(/\*\*\*(.+?)\*\*\*/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/\*/g, "")
    .replace(/__(.+?)__/g, "$1")
    .replace(/`{1,3}/g, "")
    .replace(/^\s*#{1,6}\s+/, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function resolveLocationLabel(timeZone?: string): string {
  const tz = timeZone || (() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      return "";
    }
  })();
  if (!tz) return "your location";
  if (TIMEZONE_LOCATIONS[tz]) return TIMEZONE_LOCATIONS[tz];
  const parts = tz.split("/");
  const city = parts[parts.length - 1];
  return city ? city.replace(/_/g, " ") : "your location";
}

export function getLocationGreeting(options?: { hour?: number; timeZone?: string; firstName?: string; locationOverride?: string }) {
  const hour = typeof options?.hour === "number" ? options.hour : new Date().getHours();
  const period = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const location = options?.locationOverride?.trim() || resolveLocationLabel(options?.timeZone);
  const name = options?.firstName?.trim();
  const salutation = name ? `${period}, ${name}` : period;
  return {
    salutation,
    location,
    text: `${salutation} · ${location}`,
  };
}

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

function Points({ items }: { items: unknown }) {
  const cleanItems = strings(items).map(plain).filter(Boolean);
  if (!cleanItems.length) return <p className="text-sm text-slate-400">No items available.</p>;
  return (
    <ul className="space-y-2.5 pl-1">
      {cleanItems.map((s, i) => (
        <li
          key={i}
          style={{ animationDelay: `${Math.min(i * 45, 360)}ms` }}
          className="career-float-in flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-2.5 text-sm leading-relaxed text-slate-200 transition-colors hover:border-cyan-400/30 hover:bg-white/[0.05]"
        >
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-r from-violet-400 to-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.75)]" />
          <span>{s}</span>
        </li>
      ))}
    </ul>
  );
}

function Opportunities({ items }: { items: unknown }) {
  const entries: Opportunity[] = Array.isArray(items) ? items.filter((v) => v && typeof v.name === "string") : [];
  if (!entries.length) return <p className="text-sm text-slate-400">No sourced results available for this search.</p>;
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {entries.map((item, i) => {
        const url = webUrl(item.url);
        return (
          <article
            key={i}
            style={{ animationDelay: `${Math.min(i * 55, 400)}ms` }}
            className="career-float-in group relative overflow-hidden rounded-2xl border border-white/[0.09] bg-white/[0.035] p-4 space-y-1.5 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-violet-400/45 hover:bg-white/[0.06] hover:shadow-[0_12px_36px_-12px_rgba(139,92,246,0.38)]"
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/40 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            <h3 className="font-medium text-white">{plain(item.name)}</h3>
            {item.programme && <p className="text-sm text-violet-200/90">{plain(item.programme)}</p>}
            {item.details && <p className="text-sm leading-relaxed text-slate-300">{plain(item.details)}</p>}
            {item.deadline && <p className="text-xs font-medium text-amber-200/90">Deadline: {plain(item.deadline)}</p>}
            {url && (
              <a
                className="inline-flex items-center gap-1 pt-1 text-sm font-medium text-cyan-300 underline decoration-cyan-400/40 underline-offset-4 transition-colors hover:text-cyan-200 hover:decoration-cyan-200"
                href={url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Visit provider website <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            )}
          </article>
        );
      })}
    </div>
  );
}

export default function CareerCenter() {
  const currentUser = useApp((s) => s.currentUser());
  const firstName = currentUser?.name?.split(" ")[0] || "";
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<(typeof sections)[number]>("Overview");
  const [focused, setFocused] = useState(false);
  const [locationOverride, setLocationOverride] = useState<string>("");
  const [locating, setLocating] = useState(false);
  const [nowTick, setNowTick] = useState(() => new Date().getHours());

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(new Date().getHours()), 60 * 1000);
    return () => window.clearInterval(id);
  }, []);

  const greeting = useMemo(
    () => getLocationGreeting({ hour: nowTick, firstName, locationOverride }),
    [nowTick, firstName, locationOverride]
  );

  function requestPreciseLocation() {
    if (locating || typeof navigator === "undefined" || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const tzCity = resolveLocationLabel();
        const lat = pos.coords.latitude.toFixed(1);
        const lon = pos.coords.longitude.toFixed(1);
        setLocationOverride(`${tzCity} (${lat}, ${lon})`);
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { timeout: 6000, maximumAge: 300000 }
    );
  }

  async function search(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q || loading) return;
    setLoading(true);
    setError("");
    setResult(null);
    setTab("Overview");
    try {
      const data = await callCloudFn<SearchResponse>("dipa-chat", {
        mode: "career_center_search",
        location: resolveLocationLabel(),
        messages: [{ role: "user", content: q }],
      });
      if (!data?.result?.title || !Array.isArray(data.sources)) throw new Error("No usable results returned.");
      setResult(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Career research is unavailable. Please try again.";
      setError(plain(msg));
    } finally {
      setLoading(false);
    }
  }

  const f = result?.result;
  const titleWords = ["Career", "Center"];

  return (
    <UserLayout activeKey="career-center">
      <section className="relative min-h-[calc(100vh-8.5rem)] overflow-hidden rounded-3xl border border-white/[0.09] bg-[#06070d] text-slate-100 shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
        {/* Ambient Antigravity-style flowing backdrops */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="career-grid-veil absolute inset-0" />
          <div className="career-aurora-a absolute -left-24 -top-24 h-[26rem] w-[26rem] rounded-full bg-violet-600/25 blur-[110px]" />
          <div className="career-aurora-b absolute -right-28 top-1/4 h-[24rem] w-[24rem] rounded-full bg-cyan-500/20 blur-[115px]" />
          <div className="career-aurora-c absolute bottom-[-8rem] left-1/3 h-[22rem] w-[28rem] rounded-full bg-amber-400/12 blur-[120px]" />
        </div>
        <CareerFlowCanvas />

        <main className="relative z-10 mx-auto max-w-4xl space-y-7 px-5 py-10 md:px-10 md:py-14">
          <header className="space-y-4">
            <button
              type="button"
              onClick={requestPreciseLocation}
              title="Tap to refresh your location greeting"
              className="career-float-in inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-cyan-100/90 backdrop-blur-md transition-all hover:border-cyan-300/45 hover:bg-white/[0.09]"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
              </span>
              <MapPin className="h-3.5 w-3.5 text-cyan-300" />
              <span>{locating ? "Updating location…" : greeting.text}</span>
            </button>

            <div className="space-y-2.5">
              <h1 className="flex flex-wrap items-center gap-x-3 text-4xl font-semibold tracking-tight md:text-5xl">
                <span className="career-float-gentle inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/[0.14] bg-gradient-to-br from-violet-500/30 via-indigo-500/20 to-cyan-400/25 shadow-[0_0_28px_rgba(124,58,237,0.35)]">
                  <Compass className="h-5 w-5 text-cyan-200" />
                </span>
                {titleWords.map((word, idx) => (
                  <span
                    key={word}
                    style={{ animationDelay: `${idx * 120}ms` }}
                    className="career-word-rise career-shimmer-text"
                  >
                    {word}
                  </span>
                ))}
              </h1>
              <p
                style={{ animationDelay: "220ms" }}
                className="career-float-in max-w-2xl text-base text-slate-300/90"
              >
                Explore career pathways, professional requirements and relevant opportunities.
              </p>
            </div>
          </header>

          <form
            onSubmit={search}
            style={{ animationDelay: "300ms" }}
            className="career-float-in relative"
          >
            <div
              className={`rounded-2xl p-[1.5px] transition-all duration-300 ${
                focused || loading
                  ? "career-search-aura-active shadow-[0_0_38px_rgba(103,232,249,0.22)]"
                  : "career-search-aura shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
              }`}
            >
              <div className="flex flex-col gap-2 rounded-[14.5px] bg-[#0b0d17]/95 p-2 backdrop-blur-xl sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    aria-label="Search career or field"
                    placeholder="Search a career or field"
                    value={query}
                    disabled={loading}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    onChange={(e) => setQuery(e.target.value)}
                    maxLength={300}
                    className="h-11 border-0 bg-transparent pl-10 text-base text-white placeholder:text-slate-400 focus-visible:ring-0 focus-visible:ring-offset-0"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={loading || !query.trim()}
                  className="h-11 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-500 px-6 font-medium text-white shadow-[0_8px_24px_rgba(79,70,229,0.4)] transition-all duration-200 hover:scale-[1.02] hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
                >
                  <Sparkles className="mr-1.5 h-4 w-4" />
                  {loading ? "Searching…" : "Search"}
                </Button>
              </div>
            </div>
          </form>

          {loading && (
            <div
              role="status"
              className="career-float-in relative overflow-hidden rounded-2xl border border-cyan-400/25 bg-white/[0.04] px-5 py-4 backdrop-blur-md"
            >
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="career-orbit-dot h-2 w-2 rounded-full bg-violet-400" style={{ animationDelay: "0ms" }} />
                  <span className="career-orbit-dot h-2 w-2 rounded-full bg-cyan-300" style={{ animationDelay: "180ms" }} />
                  <span className="career-orbit-dot h-2 w-2 rounded-full bg-amber-300" style={{ animationDelay: "360ms" }} />
                </div>
                <span className="career-shimmer-text text-sm font-medium">DIPA is researching your search…</span>
              </div>
              <div aria-hidden="true" className="relative mt-3 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div className="career-beam-sweep absolute inset-y-0 w-2/5 rounded-full bg-gradient-to-r from-transparent via-cyan-300 to-violet-400" />
              </div>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="career-float-in rounded-2xl border border-red-400/35 bg-red-500/15 px-4 py-3 text-sm text-red-100 backdrop-blur-md"
            >
              {plain(error)}
            </p>
          )}

          {f && result && (
            <section className="career-float-in space-y-6 rounded-3xl border border-white/[0.1] bg-white/[0.035] p-5 shadow-[0_20px_60px_rgba(0,0,0,0.45)] backdrop-blur-xl md:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="career-shimmer-text text-2xl font-semibold md:text-3xl">{plain(f.title)}</h2>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-xs font-medium text-violet-200">
                  <Sparkles className="h-3 w-3" />
                  DIPA
                </span>
              </div>

              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Career information">
                {sections.map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={tab === t}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition-all duration-300 ${
                      tab === t
                        ? "border-cyan-300/60 bg-gradient-to-r from-violet-600/80 to-cyan-500/75 text-white shadow-[0_0_20px_rgba(103,232,249,0.28)]"
                        : "border-white/[0.12] bg-white/[0.03] text-slate-300 hover:border-white/[0.28] hover:bg-white/[0.08] hover:text-white"
                    }`}
                    onClick={() => setTab(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div key={tab} role="tabpanel" className="career-float-in space-y-4">
                {tab === "Overview" && (
                  <>
                    <p className="text-sm leading-relaxed text-slate-200 md:text-base">{plain(f.overview || "")}</p>
                    <h3 className="font-semibold text-white">Career directions</h3>
                    <Points items={f.roles} />
                    <h3 className="font-semibold text-white">Benefits and career prospects</h3>
                    <Points items={f.benefits} />
                    <div className="grid gap-3 pt-1 sm:grid-cols-2">
                      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Duration</h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-100">{plain(f.duration || "")}</p>
                      </div>
                      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">Estimated annual income</h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-100">{plain(f.income || "")}</p>
                      </div>
                    </div>
                  </>
                )}

                {tab === "Education" && (
                  <>
                    <h3 className="font-semibold text-white">Education pathways</h3>
                    <Points items={f.education} />
                    <h3 className="font-semibold text-white">Jurisdiction and professional requirements</h3>
                    <Points items={f.jurisdiction} />
                    <h3 className="font-semibold text-white">Relevant institutions</h3>
                    <Opportunities items={f.institutions} />
                  </>
                )}

                {tab === "Opportunities" && (
                  <div className="space-y-6">
                    <section className="space-y-2.5">
                      <h3 className="font-semibold text-white">Scholarships</h3>
                      <Opportunities items={f.scholarships} />
                    </section>
                    <section className="space-y-2.5">
                      <h3 className="font-semibold text-white">Funding and sponsorship</h3>
                      <Opportunities items={f.funding} />
                    </section>
                    <section className="space-y-2.5">
                      <h3 className="font-semibold text-white">Free and sponsored training</h3>
                      <Opportunities items={f.freeTraining} />
                    </section>
                    <section className="space-y-2.5">
                      <h3 className="font-semibold text-white">Apprenticeships and placements</h3>
                      <Opportunities items={f.apprenticeships} />
                    </section>
                    <section className="space-y-2.5">
                      <h3 className="font-semibold text-white">Other training and certifications</h3>
                      <Opportunities items={f.training} />
                    </section>
                  </div>
                )}

                {tab === "Professional practice" && (
                  <>
                    <h3 className="font-semibold text-white">Risks and challenges</h3>
                    <Points items={f.risks} />
                    <h3 className="font-semibold text-white">Ethics and code of conduct</h3>
                    <Points items={f.ethics} />
                  </>
                )}
              </div>

              <div className="space-y-2 border-t border-white/[0.08] pt-4">
                <h3 className="font-semibold text-white">Research sources</h3>
                {result.sources.length > 0 ? (
                  <div className="space-y-1.5">
                    {result.sources.map((s, i) => {
                      const url = webUrl(s.uri);
                      return url ? (
                        <a
                          key={i}
                          className="group flex w-fit items-center gap-1.5 text-sm text-cyan-300 underline decoration-cyan-400/35 underline-offset-4 transition-colors hover:text-cyan-200"
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <span>{plain(s.title || "Source")}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </a>
                      ) : null;
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400">No external source links returned for this search.</p>
                )}
                <p className="text-sm text-slate-400">AI-generated guidance. Confirm admissions, funding and deadlines with the provider.</p>
              </div>
            </section>
          )}

          <div
            style={{ animationDelay: "380ms" }}
            className="career-float-in flex flex-wrap gap-3 pt-2"
          >
            <Link
              className="group inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-2 text-sm text-slate-200 backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-violet-400/45 hover:bg-white/[0.09] hover:text-white"
              to="/assessment"
            >
              Go to Assessment
              <ArrowUpRight className="h-3.5 w-3.5 text-violet-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            <Link
              className="group inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-2 text-sm text-slate-200 backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-cyan-400/45 hover:bg-white/[0.09] hover:text-white"
              to="/dashboard/code-practice"
            >
              Code Practice
              <ArrowUpRight className="h-3.5 w-3.5 text-cyan-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </main>
      </section>
    </UserLayout>
  );
}
