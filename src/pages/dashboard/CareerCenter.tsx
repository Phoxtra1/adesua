import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { UserLayout } from "./UserLayout";
import { useApp } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import {
  ArrowUpRight,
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
  Wallet,
  XCircle,
} from "lucide-react";

type Opportunity = {
  name: string;
  programme?: string;
  details?: string;
  deadline?: string;
  url?: string;
};

type SecondarySchoolPathway = {
  learnerStage?: string;
  coreSubjects?: string[];
  recommendedElectives?: string[];
  suggestedCombination?: string;
  whyItFits?: string[];
  nextStep?: string;
  curriculumNote?: string;
};

type CareerResult = {
  title: string;
  overview: string;
  roles: string[];
  dayToDayWork?: string[];
  toolsAndWorkSettings?: string[];
  roleDifferences?: string[];
  secondarySchoolPathway?: SecondarySchoolPathway;
  historicalBackground?: string[];
  pioneers?: string[];
  practicalLearning?: string[];
  education: string[];
  institutions: Opportunity[];
  scholarships: Opportunity[];
  training: Opportunity[];
  funding?: Opportunity[];
  freeTraining?: Opportunity[];
  apprenticeships?: Opportunity[];
  internationalOpportunities?: Opportunity[];
  duration: string;
  income: string;
  benefits: string[];
  jurisdiction: string[];
  risks: string[];
  ethics: string[];
};

type CareerVisual = {
  dataUrl?: string;
  imageUrl?: string;
  caption: string;
  sourceUrl?: string;
  attribution?: string;
  license?: string;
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
  "America/New_York": "New York",
  "America/Chicago": "Chicago, USA",
  "America/Los_Angeles": "Los Angeles, USA",
  "America/Toronto": "Toronto, Canada",
  "Asia/Dubai": "Dubai, UAE",
  "Asia/Kolkata": "India",
  "Asia/Singapore": "Singapore",
};

function isSearchResponse(value: unknown): value is SearchResponse {
  if (!value || typeof value !== "object") return false;
  const candidate = value as SearchResponse;
  return (
    !!candidate.result &&
    typeof candidate.result.title === "string" &&
    typeof candidate.result.overview === "string" &&
    Array.isArray(candidate.sources)
  );
}

function readHistory(key: string): CareerHistoryEntry[] {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is CareerHistoryEntry =>
          !!entry &&
          typeof entry.query === "string" &&
          typeof entry.savedAt === "string" &&
          isSearchResponse(entry.response)
      )
      .slice(0, HISTORY_LIMIT);
  } catch {
    return [];
  }
}

export function plain(value: string): string {
  return value
    .replace(/`([^`]*)`/g, "$1")
    .replace(/^\s*(?:[-+*•–—]\s*)?(?:#{1,6}\s*)+/gm, "")
    .replace(/^\s*(?:[-+*•–—]|\d+[.)])\s+/gm, "")
    .replace(/\*{1,3}|(?<!\w)_{1,3}|_{1,3}(?!\w)|~~/g, "")
    .replace(/\b(?:i\s+am|i'm|as)\s+gemini(?:\s*,?\s*(?:a\s+)?large\s+language\s+model)?(?:\s+(?:built|created|developed|trained|made)\s+by\s+google)?\b/gi, "I am Dipa, Adesua's AI career guide")
    .replace(/\bpowered\s+by\s+(?:google(?:\s+(?:gemini|ai))?|deepmind|lovable(?:\s+ai)?|openai|anthropic|gemini(?:\s+ai)?)\b/gi, (m) => (m[0] === "P" ? "Powered by Dipa" : "powered by Dipa"))
    .replace(/\b(?:built|created|developed|trained|made)\s+by\s+(?:google|deepmind|lovable|openai|anthropic)(?:\s+ai)?\b/gi, "built for Adesua")
    .replace(/\b(?:google\s+gemini|gemini\s+api|gemini\s+ai|google\s+ai\s+studio|google\s+search\s+grounding|lovable\s+ai)\b/gi, "Dipa")
    .replace(/\bgemini(?:\s+(?:\d+(?:\.\d+)?|flash|pro|ultra|lite|ai|model))*\b/gi, "Dipa")
    .replace(/\blarge\s+language\s+model\b/gi, "AI career guide")
    .replace(/\b(?:supabase|lovable|deepmind)\b/gi, "Adesua")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function cleanText(value: string): string {
  return plain(value);
}

export function resolveLocationLabel(timeZone?: string): string {
  const tz =
    timeZone ||
    (() => {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
      } catch {
        return "";
      }
    })();
  if (!tz) return "";
  return TIMEZONE_LOCATIONS[tz] || tz.split("/").pop()?.replace(/_/g, " ") || "";
}

export function getLocationGreeting(options?: {
  hour?: number;
  timeZone?: string;
  firstName?: string;
  locationOverride?: string;
}) {
  const hour = typeof options?.hour === "number" ? options.hour : new Date().getHours();
  const period = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const name = options?.firstName?.trim() ? `, ${options.firstName.trim()}` : "";
  const location = options?.locationOverride?.trim() || resolveLocationLabel(options?.timeZone);
  return {
    location,
    text: `Good ${period}${name}${location ? ` · ${location}` : ""}`,
  };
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
    ? value.filter(
        (item): item is Opportunity =>
          !!item && typeof item.name === "string" && !!item.name.trim()
      )
    : [];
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

function NarrativeItems({ items }: { items: unknown }) {
  const entries = stringItems(items);
  if (!entries.length) {
    return <p className="text-sm leading-7 text-slate-400">No further detail was provided for this part of the pathway.</p>;
  }

  return (
    <div className="divide-y divide-slate-700/60">
      {entries.map((entry, index) => (
        <div
          key={index}
          style={{ animationDelay: `${Math.min(index * 45, 320)}ms` }}
          className="career-float-in group flex gap-4 rounded-xl px-2 py-4 transition-colors first:pt-2 last:pb-2 hover:bg-white/[0.03]"
        >
          <span className="mt-0.5 w-8 shrink-0 font-mono text-xs text-sky-300/85 transition-colors group-hover:text-cyan-200">
            {String(index + 1).padStart(2, "0")}
          </span>
          <p className="max-w-4xl text-sm leading-7 text-slate-200">{plain(entry)}</p>
        </div>
      ))}
    </div>
  );
}

function CareerDetailGroup({ title, items }: { title: string; items: unknown }) {
  const entries = stringItems(items);
  if (!entries.length) return null;

  return (
    <div className="mt-5">
      <h4 className="mb-2 text-sm font-semibold text-sky-100">{title}</h4>
      <NarrativeItems items={entries} />
    </div>
  );
}

function SecondarySchoolPathwayCard({ pathway }: { pathway?: SecondarySchoolPathway }) {
  if (!pathway) return null;
  const coreSubjects = stringItems(pathway.coreSubjects);
  const recommendedElectives = stringItems(pathway.recommendedElectives);
  const whyItFits = stringItems(pathway.whyItFits);
  const hasContent = Boolean(
    pathway.learnerStage ||
    coreSubjects.length ||
    recommendedElectives.length ||
    pathway.suggestedCombination ||
    whyItFits.length ||
    pathway.nextStep ||
    pathway.curriculumNote
  );
  if (!hasContent) return null;

  return (
    <div className="mt-6 rounded-2xl border border-sky-300/20 bg-gradient-to-br from-sky-400/[0.08] via-slate-900/60 to-violet-400/[0.07] p-4 sm:p-5">
      <p className="text-[11px] font-semibold tracking-[0.12em] text-sky-200/85">SECONDARY-SCHOOL SUBJECT GUIDE</p>
      <h4 className="mt-1 text-base font-semibold text-white">
        {pathway.learnerStage ? plain(pathway.learnerStage) : "Subjects that support this career"}
      </h4>
      <p className="mt-1 text-xs leading-5 text-slate-300">
        This is subject and programme guidance, not a list of Senior High Schools.
      </p>
      {(coreSubjects.length > 0 || recommendedElectives.length > 0) && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {coreSubjects.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-slate-950/45 p-3">
              <h5 className="mb-2 text-xs font-semibold text-slate-100">Relevant core subjects</h5>
              <ul className="space-y-1.5">
                {coreSubjects.map((item, index) => (
                  <li key={index} className="text-sm leading-6 text-slate-300">{plain(item)}</li>
                ))}
              </ul>
            </div>
          )}
          {recommendedElectives.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-slate-950/45 p-3">
              <h5 className="mb-2 text-xs font-semibold text-slate-100">Recommended SHS electives</h5>
              <ul className="space-y-1.5">
                {recommendedElectives.map((item, index) => (
                  <li key={index} className="text-sm leading-6 text-slate-300">{plain(item)}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      {pathway.suggestedCombination && (
        <div className="mt-4">
          <h5 className="text-xs font-semibold text-sky-100">Suggested subject combination</h5>
          <p className="mt-1 text-sm leading-6 text-slate-200">{plain(pathway.suggestedCombination)}</p>
        </div>
      )}
      {whyItFits.length > 0 && (
        <div className="mt-3">
          <h5 className="text-xs font-semibold text-sky-100">Why these subjects fit</h5>
          <NarrativeItems items={whyItFits} />
        </div>
      )}
      {pathway.curriculumNote && (
        <p className="mt-3 rounded-lg border border-amber-300/15 bg-amber-300/[0.06] p-3 text-xs leading-6 text-amber-100/90">
          Curriculum note: {plain(pathway.curriculumNote)}
        </p>
      )}
      {pathway.nextStep && (
        <div className="mt-3 rounded-lg border border-emerald-300/15 bg-emerald-300/[0.06] p-3">
          <h5 className="text-xs font-semibold text-emerald-100">A useful next step</h5>
          <p className="mt-1 text-sm leading-6 text-slate-200">{plain(pathway.nextStep)}</p>
        </div>
      )}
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
    <section
      style={{ animationDelay: `${Math.min((Number(index) || 0) * 60, 360)}ms` }}
      className="career-float-in border-b border-slate-700/70 py-7 first:pt-0 last:border-b-0"
    >
      <div className="mb-5 flex items-start gap-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-400/30 bg-gradient-to-br from-sky-400/15 to-violet-400/15 font-mono text-xs text-sky-200 shadow-[0_0_20px_rgba(56,189,248,0.16)]">
          {index}
        </span>
        <div>
          {eyebrow && <p className="text-[11px] font-semibold tracking-[0.12em] text-sky-300/85">{plain(eyebrow)}</p>}
          <h3 className="mt-1 text-lg font-semibold tracking-tight text-white">{plain(title)}</h3>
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
            <article
              key={item.name + index}
              style={{ animationDelay: `${Math.min(index * 55, 360)}ms` }}
              className="career-float-in group relative overflow-hidden rounded-xl border border-slate-700/90 bg-slate-900/60 p-4 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-sky-400/45 hover:bg-slate-900/85 hover:shadow-[0_14px_34px_-12px_rgba(56,189,248,0.3)]"
            >
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/60 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-300/20 bg-sky-400/10 text-sky-200 transition-colors group-hover:bg-sky-400/20">
                  <Landmark className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <h5 className="font-semibold text-slate-100">{plain(item.name)}</h5>
                  {item.programme && <p className="mt-1 text-sm text-sky-200/85">{plain(item.programme)}</p>}
                </div>
              </div>
              {item.details && <p className="mt-3 text-sm leading-6 text-slate-300">{plain(item.details)}</p>}
              {item.deadline && <p className="mt-3 text-xs text-amber-200/90">Deadline: {plain(item.deadline)}</p>}
              {url && (
                <a href={url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 transition-colors hover:text-sky-200">
                  Visit official provider <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

function safeDataImageUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  return /^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(value.trim())
    ? value.trim()
    : undefined;
}

function safeWikimediaImageUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== "upload.wikimedia.org") return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

function careerVisualImageUrl(visual: CareerVisual): string | undefined {
  return safeDataImageUrl(visual.dataUrl) || safeWikimediaImageUrl(visual.imageUrl);
}

function plainMetadata(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  if (typeof DOMParser !== "undefined") {
    return new DOMParser().parseFromString(value, "text/html").body.textContent?.replace(/\s+/g, " ").trim();
  }
  return value.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}

export function commonsCareerSearchQuery(term: string, title: string): string {
  const career = `${term} ${title}`.toLowerCase();
  if (/\\b(journalist|journalism|reporter|reporting|photojournalist)\\b/.test(career)) {
    return "journalist field reporting interview investigative journalism newsroom photojournalist";
  }
  if (/\\b(physician|doctor|medicine|surgeon|clinician)\\b/.test(career)) {
    return "doctor physician patient consultation clinical examination hospital clinic";
  }
  if (/\\b(banker|banking|credit officer|loan officer|financial adviser|financial advisor)\\b/.test(career)) {
    return "banker customer financial advice bank branch credit officer loan assessment";
  }
  if (/\\b(stock trader|financial trader|forex trader|currency trader|securities trader)\\b/.test(career)) {
    return "financial trader stock market trading floor market analysis screens";
  }
  if (/\\b(trader|trading|merchant|market seller|wholesaler|retailer|shopkeeper)\\b/.test(career)) {
    return "market trader merchant shopkeeper selling goods customer supplier market stall";
  }
  if (/\\b(entrepreneur|businessperson|businessman|businesswoman|business owner|founder)\\b/.test(career)) {
    return "African entrepreneur small business owner team customer shop workshop";
  }
  if (/\\b(accountant|accounting|auditor|bookkeeper)\\b/.test(career)) {
    return "accountant auditing financial records spreadsheet invoices office";
  }
  return `${(title || term).trim().slice(0, 80)} professional workplace tools working task`;
}

async function fetchCommonsCareerVisuals(term: string, title: string): Promise<CareerVisual[]> {
  const careerName = (title || term).trim().slice(0, 100);
  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: commonsCareerSearchQuery(term, careerName),
    gsrnamespace: "6",
    gsrlimit: "12",
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: "1100",
    format: "json",
    formatversion: "2",
    origin: "*",
  });

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) return [];

    const payload = await response.json() as {
      query?: {
        pages?: Array<{
          title?: string;
          imageinfo?: Array<{
            thumburl?: string;
            url?: string;
            descriptionurl?: string;
            mime?: string;
            extmetadata?: Record<string, { value?: string }>;
          }>;
        }>;
      };
    };

    const pages = Array.isArray(payload.query?.pages) ? payload.query.pages : [];
    const careerWords = careerName.toLowerCase().split(/\W+/).filter((word) => word.length > 2);
    return pages
      .map((page): CareerVisual | null => {
        const info = page.imageinfo?.[0];
        if (!info || !/^image\/(?:jpeg|png|webp)$/i.test(info.mime || "")) return null;
        const imageUrl = safeWikimediaImageUrl(info.thumburl || info.url);
        if (!imageUrl) return null;

        const fileTitle = (page.title || "").replace(/^File:/i, "").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[_-]+/g, " ").trim();
        const metadata = info.extmetadata || {};
        const artist = plainMetadata(metadata.Artist?.value || metadata.Credit?.value);
        const license = plainMetadata(metadata.LicenseShortName?.value || metadata.UsageTerms?.value);
        const sourceUrl = safeWebUrl(info.descriptionurl);

        return {
          imageUrl,
          caption: fileTitle ? `${careerName}: ${fileTitle}` : `A visual example of ${careerName} at work`,
          sourceUrl,
          attribution: artist,
          license,
        } satisfies CareerVisual;
      })
      .filter((visual): visual is CareerVisual => visual !== null)
      .sort((a, b) => {
        const score = (visual: CareerVisual) => {
          // Exclude the career name prefixed to each caption so relevance is
          // measured against the actual Wikimedia file title, not our label.
          const fileTitle = visual.caption.split(":").slice(1).join(":").toLowerCase();
          return careerWords.reduce((total, word) => total + (fileTitle.includes(word) ? 1 : 0), 0);
        };
        return score(b) - score(a);
      })
      .slice(0, 3);
  } catch {
    return [];
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function CareerVisualGallery({
  title,
  visuals,
  loading,
}: {
  title: string;
  visuals: CareerVisual[];
  loading: boolean;
}) {
  const validVisuals = visuals.filter((visual) => Boolean(careerVisualImageUrl(visual)));

  if (!loading && validVisuals.length === 0) {
    return (
      <div className="career-float-in mb-7 overflow-hidden rounded-2xl border border-sky-400/20 bg-gradient-to-r from-[#0c1d3a]/90 via-[#141e42]/90 to-[#0d2740]/90 p-5 backdrop-blur-md">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold tracking-[0.12em] text-sky-300/85">Career images</p>
            <h3 className="text-base font-semibold text-white">{plain(title)} in practice</h3>
            <p className="text-xs leading-6 text-slate-300">
              Photorealistic career images could not be prepared for this search. The guide below still explains the tools, tasks and work settings.
            </p>
          </div>
          <div aria-hidden="true" className="relative h-24 w-full shrink-0 overflow-hidden rounded-xl border border-white/10 bg-slate-950/60 sm:w-56">
            <div className="career-beam-sweep absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-sky-400/25 to-transparent" />
            <div className="flex h-full items-center justify-center gap-4 px-4">
              <span className="career-float-gentle flex h-11 w-11 items-center justify-center rounded-xl border border-sky-300/35 bg-sky-400/15 text-sky-200">
                <Compass className="h-5 w-5" />
              </span>
              <span className="h-px w-8 bg-gradient-to-r from-sky-400/60 to-violet-400/60" />
              <span className="career-float-gentle flex h-11 w-11 items-center justify-center rounded-xl border border-violet-300/35 bg-violet-400/15 text-violet-200" style={{ animationDelay: "300ms" }}>
                <Landmark className="h-5 w-5" />
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="career-float-in mb-7">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.12em] text-sky-300/85">Career visuals</p>
          <h3 className="mt-0.5 text-base font-semibold text-white">See the work, tools and workplace</h3>
          <p className="mt-1 text-xs leading-5 text-slate-300">Visual examples show the kinds of tasks and work settings associated with this career.</p>
        </div>
        {loading && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-400/10 px-2.5 py-1 text-[11px] text-sky-200">
            <Loader2 className="h-3 w-3 animate-spin" /> Creating career images
          </span>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading && validVisuals.length === 0
          ? [0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/70"
              >
                <div className="career-beam-sweep absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-sky-300/20 to-transparent" />
                <div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-slate-400">
                  <Loader2 className="h-5 w-5 animate-spin text-sky-300/80" />
                  <span>Preparing scene {idx + 1}</span>
                </div>
              </div>
            ))
          : validVisuals.map((visual, idx) => (
              <figure
                key={visual.caption + idx}
                style={{ animationDelay: `${idx * 100}ms` }}
                className="career-float-in group overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/70 shadow-[0_14px_34px_-16px_rgba(56,189,248,0.3)]"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-950">
                  <img
                    src={careerVisualImageUrl(visual)}
                    alt={`${plain(title)} — career visual: ${plain(visual.caption)}`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    loading="lazy"
                    decoding="async"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/80 to-transparent"
                  />
                </div>
                <figcaption className="space-y-1.5 px-4 py-2.5 text-xs text-slate-200">
                  <p className="font-medium">{plain(visual.caption)}</p>
                  {(visual.attribution || visual.license || visual.sourceUrl) && (
                    <p className="flex flex-wrap items-center gap-x-1.5 text-[10px] font-normal text-slate-400">
                      {visual.attribution && <span>Credit: {plain(visual.attribution)}</span>}
                      {visual.license && <span>· {plain(visual.license)}</span>}
                      {visual.sourceUrl && (
                        <a href={visual.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-sky-300 underline underline-offset-2 hover:text-sky-200">
                          Image source
                        </a>
                      )}
                    </p>
                  )}
                </figcaption>
              </figure>
            ))}
      </div>
    </section>
  );
}

function CareerReader({
  response,
  visuals,
  visualsLoading,
}: {
  response: SearchResponse;
  visuals: CareerVisual[];
  visualsLoading: boolean;
}) {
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
    <article className="career-float-in relative z-10 mx-auto max-w-5xl pb-10">
      <div className="career-search-aura mb-7 rounded-[17px] p-[1px] shadow-[0_20px_50px_-20px_rgba(56,189,248,0.28)]">
        <div className="rounded-2xl bg-gradient-to-br from-[#0d1c36]/95 via-slate-900/92 to-[#141738]/95 p-5 backdrop-blur-xl sm:p-7">
          <div className="flex flex-wrap items-center gap-2 text-xs text-sky-200/90">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-300/10 px-3 py-1.5 shadow-[0_0_16px_rgba(56,189,248,0.16)]">
              <Compass className="h-3.5 w-3.5" /> Career profile
            </span>
            {response.level && (
              <span className="rounded-full border border-slate-600/90 bg-white/[0.03] px-3 py-1.5 text-slate-300">
                Guidance level: {plain(response.level)}
              </span>
            )}
          </div>
          <h1 className="career-shimmer-text mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">{plain(career.title)}</h1>
          <p className="mt-4 max-w-4xl whitespace-pre-line text-sm leading-8 text-slate-200 sm:text-[15px]">
            {plain(career.overview || "A career overview was not included in this research response.")}
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-slate-950/45 p-4 backdrop-blur-md transition-colors hover:border-sky-300/35">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Clock3 className="h-4 w-4 text-sky-300" /> Typical training time
              </div>
              <p className="mt-2 text-sm font-semibold leading-6 text-white">
                {plain(career.duration || "Varies by route and qualification")}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-slate-950/45 p-4 backdrop-blur-md transition-colors hover:border-amber-300/35">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Wallet className="h-4 w-4 text-amber-300" /> Estimated income
              </div>
              <p className="mt-2 text-sm font-semibold leading-6 text-white">
                {plain(career.income || "No reliable estimate was returned for this search.")}
              </p>
            </div>
          </div>
        </div>
      </div>

      <CareerVisualGallery
        title={career.title}
        visuals={visuals}
        loading={visualsLoading}
      />

      <CareerSection index="01" eyebrow="Origins and evolution" title="Historical background and how the career developed">
        <NarrativeItems items={career.historicalBackground} />
      </CareerSection>

      <CareerSection index="02" eyebrow="People and inspiration" title="Pioneers, notable professionals and role models">
        <NarrativeItems items={career.pioneers} />
      </CareerSection>

      <CareerSection index="03" eyebrow="Inside the profession" title="What the work actually involves">
        <NarrativeItems items={career.roles} />
        <CareerDetailGroup title="A typical day at work" items={career.dayToDayWork} />
        <CareerDetailGroup title="Tools, equipment and working environments" items={career.toolsAndWorkSettings} />
        <CareerDetailGroup title="How this role differs from related jobs" items={career.roleDifferences} />
      </CareerSection>

      <CareerSection index="04" eyebrow="Education and preparation" title="Your learning and subject pathway">
        <NarrativeItems items={career.education} />
        <SecondarySchoolPathwayCard pathway={career.secondarySchoolPathway} />
        <OpportunityGroup title="Tertiary institutions and programmes" items={career.institutions} />
      </CareerSection>

      <CareerSection index="05" eyebrow="Hands-on experience" title="Practical learning and building experience">
        <NarrativeItems items={career.practicalLearning} />
        {hasAnyOpportunities ? (
          <>
            <OpportunityGroup title="Scholarships" items={career.scholarships} />
            <OpportunityGroup title="Funding and sponsorship" items={career.funding} />
            <OpportunityGroup title="Free or sponsored training" items={career.freeTraining} />
            <OpportunityGroup title="Apprenticeships and placements" items={career.apprenticeships} />
            <OpportunityGroup title="Other training and certifications" items={career.training} />
            <OpportunityGroup title="International opportunities" items={career.internationalOpportunities} />
          </>
        ) : (
          <p className="text-sm leading-7 text-slate-400">
            No verified programmes or opportunities were returned for this search. Check the source references and relevant training providers for new openings.
          </p>
        )}
      </CareerSection>

      <CareerSection index="06" eyebrow="Rules and recognition" title="Jurisdiction, licensing and professional recognition">
        <NarrativeItems items={career.jurisdiction} />
      </CareerSection>

      <CareerSection index="07" eyebrow="Make an informed choice" title="Benefits and challenges">
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-4 backdrop-blur-md sm:p-5">
            <h4 className="mb-4 flex items-center gap-2 font-semibold text-emerald-200">
              <CheckCircle2 className="h-4 w-4" /> Potential benefits
            </h4>
            <NarrativeItems items={career.benefits} />
          </div>
          <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-4 backdrop-blur-md sm:p-5">
            <h4 className="mb-4 flex items-center gap-2 font-semibold text-amber-100">
              <ShieldAlert className="h-4 w-4" /> Risks and challenges
            </h4>
            <NarrativeItems items={career.risks} />
          </div>
        </div>
      </CareerSection>

      <CareerSection index="08" eyebrow="Professional responsibility" title="Ethics and safe practice">
        <NarrativeItems items={career.ethics} />
      </CareerSection>

      <section className="career-float-in pt-7">
        <div className="mb-4 flex items-center gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-sky-300/80">Research trail</p>
            <h3 className="mt-1 text-lg font-semibold text-white">Sources and further reading</h3>
          </div>
        </div>
        {sources.length ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {sources.map((source, index) => (
              <a
                key={source.href + index}
                href={source.href}
                target="_blank"
                rel="noopener noreferrer"
                style={{ animationDelay: `${Math.min(index * 45, 320)}ms` }}
                className="career-float-in group flex min-w-0 items-center gap-3 rounded-xl border border-slate-700 bg-slate-900/60 p-3 text-sm text-slate-200 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300/45 hover:bg-slate-900/90"
              >
                <MapPin className="h-4 w-4 shrink-0 text-sky-300" />
                <span className="min-w-0 flex-1 truncate">{plain(source.title || "Research source")}</span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sky-200" />
              </a>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No source links were included in this response.</p>
        )}
        <p className="mt-4 text-xs leading-6 text-slate-400">
          Use this guide to explore your options. Confirm admissions rules, professional licensing, income estimates and application deadlines directly with the relevant institution or regulator.
        </p>
      </section>
    </article>
  );
}

export default function CareerCenter() {
  const currentUser = useApp((state) => state.currentUser());
  // Match the exact account-name formatting shown beside the profile picture in UserLayout.
  const welcomeName = currentUser?.name?.split(" ")[0] || "Profile";
  const historyKey = "adesua_career_history_" + (currentUser?.id || currentUser?.email || "guest");
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<CareerHistoryEntry[]>(() => readHistory(historyKey));
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [visuals, setVisuals] = useState<CareerVisual[]>([]);
  const [visualsLoading, setVisualsLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const visualRequestIdRef = useRef(0);

  useEffect(() => {
    setHistory(readHistory(historyKey));
    setQuery("");
    setResponse(null);
    setVisuals([]);
    setVisualsLoading(false);
    setError("");
  }, [historyKey]);

  async function fetchCareerVisuals(term: string, title: string, accessToken?: string) {
    const requestId = ++visualRequestIdRef.current;
    setVisuals([]);
    setVisualsLoading(true);

    let generatedVisuals: CareerVisual[] = [];
    try {
      let token = accessToken;
      if (!token) {
        const { data: sessionData } = await supabase.auth.getSession();
        token = sessionData.session?.access_token;
      }

      // Prefer the existing generated-scene endpoint when it is available.
      // Older deployed Edge Function versions may not expose the visuals action yet.
      if (token) {
        const { data, error: visualError } = await supabase.functions.invoke<{ visuals?: CareerVisual[] }>("career-search", {
          body: { action: "visuals", query: term, title },
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!visualError && Array.isArray(data?.visuals)) {
          generatedVisuals = data.visuals.filter((visual) => Boolean(safeDataImageUrl(visual?.dataUrl)));
        }
      }
    } catch {
      // Continue to the public image source rather than leaving the result without visuals.
    }

    if (visualRequestIdRef.current !== requestId) return;
    if (generatedVisuals.length) {
      setVisuals(generatedVisuals);
      setVisualsLoading(false);
      return;
    }

    // Wikimedia Commons provides role-related visual examples when AI image
    // generation is unavailable or the deployed Edge Function is older.
    const commonsVisuals = await fetchCommonsCareerVisuals(term, title);
    if (visualRequestIdRef.current === requestId) {
      setVisuals(commonsVisuals);
      setVisualsLoading(false);
    }
  }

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
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      let session = sessionData.session;
      const nowSeconds = Math.floor(Date.now() / 1000);
      if (
        !sessionError &&
        session &&
        typeof session.expires_at === "number" &&
        session.expires_at <= nowSeconds + 30 &&
        typeof supabase.auth.refreshSession === "function"
      ) {
        const { data: refreshed } = await supabase.auth.refreshSession();
        if (refreshed?.session) session = refreshed.session;
      }
      const accessToken = session?.access_token;
      if (sessionError || !accessToken) {
        throw new Error("Your Adesua session has expired. Please sign in again.");
      }

      const { data, error: researchError } = await supabase.functions.invoke<SearchResponse>("career-search", {
        body: {
          query: term,
          user_level: currentUser?.level || "",
          location: resolveLocationLabel(),
          messages: [{ role: "user", content: term }],
        },
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (researchError) {
        let message = researchError.message;
        try {
          message = (await researchError.context?.json())?.error || message;
        } catch {
          /* keep original */
        }
        throw new Error(message);
      }
      if (data && (data as unknown as { error?: string }).error) {
        throw new Error((data as unknown as { error: string }).error);
      }

      if (!isSearchResponse(data)) {
        throw new Error("The career research service returned an incomplete result. Please try again.");
      }

      setResponse(data);
      void fetchCareerVisuals(term, data.result.title, accessToken);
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
        plain(
          message.includes("Failed to send a request to the Edge Function")
            ? "Dipa could not reach Career Intelligence right now. Please try again in a moment."
            : message || "Dipa Career Intelligence is unavailable right now. Please try again."
        )
      );
    } finally {
      setLoading(false);
    }
  }

  function openHistory(entry: CareerHistoryEntry) {
    setQuery(entry.query);
    setResponse(entry.response);
    setError("");
    void fetchCareerVisuals(entry.query, entry.response.result.title);
  }

  function clearHistory() {
    setHistory([]);
    try {
      localStorage.removeItem(historyKey);
    } catch {
      setError("Search history could not be cleared from this browser.");
    }
  }

  return (
    <UserLayout activeKey="career-center">
      <section className="relative flex h-[calc(100dvh-56px)] md:h-[calc(100dvh-48px)] min-h-[500px] flex-col overflow-hidden rounded-[22px] border border-slate-700 bg-[#06112a] text-slate-100 shadow-[0_12px_40px_rgba(15,23,42,0.28)] md:-mx-8 md:-mt-4 md:-mb-8 md:rounded-none md:border-r-0 md:border-b-0 md:border-l">
        <header className="relative z-20 flex h-[62px] shrink-0 items-center justify-between border-b border-slate-700/80 bg-[#07132d]/95 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-expanded={!sidebarCollapsed}
              title={sidebarCollapsed ? "Show search panel" : "Collapse search panel"}
              aria-label={sidebarCollapsed ? "Show search panel" : "Collapse search panel"}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/60 text-slate-300 transition hover:border-sky-400/50 hover:bg-slate-800 hover:text-white"
            >
              {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
            <span className="text-lg font-extrabold tracking-wide text-white">ADESUA</span>
            <span className="mx-1 h-7 w-px bg-slate-600" />
            <span className="truncate text-sm text-slate-200 sm:text-base">Career Intelligence</span>
          </div>
        </header>

        <div className="relative z-10 flex min-h-0 flex-1">
          <aside
            aria-expanded={!sidebarCollapsed}
            className={
              "flex shrink-0 flex-col overflow-hidden border-r border-slate-700/90 bg-[#0a1830] transition-[width] duration-300 ease-in-out " +
              (sidebarCollapsed ? "w-[58px]" : "w-[248px] sm:w-[270px]")
            }
          >
            {!sidebarCollapsed ? (
              <>
                <form onSubmit={(event) => searchCareer(event)} className="shrink-0 border-b border-slate-700/80 p-3">
                  <label htmlFor="career-search-input" className="sr-only">Search a career</label>
                  <div
                    className={
                      "rounded-[13px] p-[1.5px] transition-all duration-300 " +
                      (loading ? "career-search-aura-active shadow-[0_0_24px_rgba(56,189,248,0.28)]" : "career-search-aura")
                    }
                  >
                    <div className="flex items-center gap-1 rounded-xl bg-slate-950/95 p-1.5 backdrop-blur-md">
                      <input
                        id="career-search-input"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Explore a career..."
                        maxLength={300}
                        disabled={loading}
                        className="h-9 min-w-0 flex-1 bg-transparent px-2 text-sm text-white outline-none placeholder:text-slate-500 disabled:opacity-60"
                      />
                      <button
                        type="submit"
                        aria-label="Search career"
                        disabled={loading || !query.trim()}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-violet-400 text-slate-950 shadow-[0_4px_14px_rgba(56,189,248,0.3)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUpRight className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 px-1 text-[10px] leading-4 text-slate-500">
                    Search a role, trade, profession or field of work.
                  </p>
                </form>

                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="flex items-center justify-between px-4 pb-2 pt-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                      <History className="h-3.5 w-3.5 text-sky-300" /> Search history
                    </div>
                    {history.length > 0 && (
                      <button type="button" onClick={clearHistory} className="text-[10px] text-slate-500 hover:text-slate-200">
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
                    {history.length ? (
                      history.map((entry) => (
                        <button
                          key={entry.query + entry.savedAt}
                          type="button"
                          onClick={() => openHistory(entry)}
                          className={
                            "group flex w-full items-start gap-2.5 rounded-lg px-2.5 py-3 text-left transition hover:bg-slate-800/80 " +
                            (response && query.toLowerCase() === entry.query.toLowerCase() ? "bg-slate-800/80" : "")
                          }
                        >
                          <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 group-hover:text-sky-300" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-medium text-slate-200">{entry.query}</span>
                            <span className="mt-1 block text-[10px] text-slate-500">{new Date(entry.savedAt).toLocaleDateString()}</span>
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="px-3 py-4 text-xs leading-5 text-slate-500">
                        Your searched careers will be saved here so you can return to them.
                      </p>
                    )}
                  </div>
                  <div className="border-t border-slate-700/80 px-4 py-4">
                    <p className="text-xs font-medium text-sky-200">Discover. Explore.</p>
                    <p className="mt-1 text-[11px] leading-5 text-slate-500">
                      Plan your next step with a clearer view of the work, study and training ahead.
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center gap-4 py-4">
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(false)}
                  title="Open career search"
                  aria-label="Open career search"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-400/10 text-sky-200 hover:bg-sky-400/20"
                >
                  <Search className="h-4 w-4" />
                </button>
                <div className="h-px w-8 bg-slate-700" />
                {history.slice(0, 7).map((entry, index) => (
                  <button
                    key={entry.query + entry.savedAt}
                    type="button"
                    onClick={() => openHistory(entry)}
                    title={entry.query}
                    aria-label={"Open " + entry.query}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-sky-200"
                  >
                    <span className="text-[10px] font-semibold">{String(index + 1).padStart(2, "0")}</span>
                  </button>
                ))}
              </div>
            )}
          </aside>

          <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className={"career-grid-veil absolute inset-0 " + (response ? "opacity-45" : "opacity-95")} />
              <div className={"career-aurora-a absolute -left-24 -top-24 h-[26rem] w-[26rem] rounded-full bg-violet-600/25 blur-[110px] " + (response ? "opacity-40" : "opacity-100")} />
              <div className={"career-aurora-b absolute -right-28 top-1/4 h-[24rem] w-[24rem] rounded-full bg-cyan-500/20 blur-[115px] " + (response ? "opacity-35" : "opacity-100")} />
              <div className={"career-aurora-c absolute bottom-[-8rem] left-1/3 h-[22rem] w-[28rem] rounded-full bg-amber-400/12 blur-[120px] " + (response ? "opacity-30" : "opacity-90")} />
            </div>
            <div className={"pointer-events-none absolute inset-0 " + (response ? "opacity-25" : "opacity-100")}>
              <CareerFlowCanvas />
            </div>

            <div className={"relative z-10 min-h-0 flex-1 " + (response ? "overflow-y-auto overscroll-contain" : "overflow-y-hidden") + " px-4 py-6 sm:px-6 sm:py-8 lg:px-9"}>
              {error && (
                <div role="alert" className="career-float-in mx-auto mb-5 flex max-w-4xl items-start gap-3 rounded-xl border border-rose-400/25 bg-rose-400/10 p-4 text-sm text-rose-100 backdrop-blur-md">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                  <p className="leading-6">{error}</p>
                </div>
              )}

              {loading ? (
                <div role="status" className="career-float-in mx-auto flex min-h-[420px] max-w-3xl flex-col items-center justify-center text-center">
                  <span className="career-float-gentle career-ring-glow flex h-16 w-16 items-center justify-center rounded-2xl border border-sky-300/30 bg-sky-300/10 p-2 backdrop-blur-md">
                    <img src="/Dipa-icon.webp" alt="Dipa" className="h-full w-full rounded-xl object-contain" />
                  </span>
                  <h2 className="career-shimmer-text mt-6 text-xl font-semibold">Dipa is exploring this career</h2>
                  <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
                    <span className="career-orbit-dot h-2 w-2 rounded-full bg-violet-400" style={{ animationDelay: "0ms" }} />
                    <span className="career-orbit-dot h-2 w-2 rounded-full bg-sky-300" style={{ animationDelay: "180ms" }} />
                    <span className="career-orbit-dot h-2 w-2 rounded-full bg-amber-300" style={{ animationDelay: "360ms" }} />
                  </div>
                  <div className="relative mt-8 w-full max-w-xl space-y-3">
                    <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                      <div className="career-beam-sweep absolute inset-y-0 w-2/5 rounded-full bg-gradient-to-r from-transparent via-sky-300 to-violet-400" />
                    </div>
                    <div className="h-3 animate-pulse rounded-full bg-slate-800/80" />
                    <div className="h-3 w-5/6 animate-pulse rounded-full bg-slate-800/80" />
                    <div className="h-3 w-2/3 animate-pulse rounded-full bg-slate-800/80" />
                  </div>
                </div>
              ) : response ? (
                <CareerReader response={response} visuals={visuals} visualsLoading={visualsLoading} />
              ) : (
                <div className="flex min-h-[430px] flex-col items-center justify-center px-2 text-center">
                  <p className="career-float-in mt-7 text-lg font-semibold tracking-wide text-sky-100 sm:text-xl" style={{ animationDelay: "100ms" }}>
                    Akwaaba, {welcomeName}.
                  </p>
                  {history.length > 0 && (
                    <div className="career-float-in mt-7 flex max-w-3xl flex-wrap justify-center gap-2" aria-label="Previously searched careers">
                      {history.map((entry, idx) => (
                        <button
                          key={entry.query + entry.savedAt}
                          type="button"
                          style={{ animationDelay: `${440 + idx * 45}ms` }}
                          onClick={() => openHistory(entry)}
                          className="career-float-in rounded-full border border-slate-700/90 bg-slate-900/65 px-3.5 py-1.5 text-xs text-slate-300 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300/50 hover:bg-sky-400/10 hover:text-sky-100"
                        >
                          {entry.query}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </UserLayout>
  );
}
