import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { UserLayout } from "./UserLayout";
import { callCloudFn } from "@/lib/edgeFn";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  ArrowRight, ArrowUpRight, Award, BookOpen, BriefcaseBusiness, CheckCircle2,
  Compass, GraduationCap, Lightbulb, Loader2, MapPin, Search, ShieldCheck,
  Sparkles, Stethoscope, Wrench, XCircle,
} from "lucide-react";

type Opportunity = { name: string; programme?: string; details?: string; deadline?: string; url?: string };
type CareerResult = {
  title: string; overview: string; roles: string[]; education: string[];
  institutions: Opportunity[]; scholarships: Opportunity[]; training: Opportunity[];
  funding?: Opportunity[]; freeTraining?: Opportunity[]; apprenticeships?: Opportunity[];
  duration: string; income: string; benefits: string[]; jurisdiction: string[]; risks: string[]; ethics: string[];
};
type SearchResponse = { result: CareerResult; sources: {uri: string; title?: string}[]; level?: string };
const sections = [
  { id: "Overview", label: "Overview", icon: Compass },
  { id: "Education", label: "Study path", icon: GraduationCap },
  { id: "Opportunities", label: "Opportunities", icon: BriefcaseBusiness },
  { id: "Professional practice", label: "On the job", icon: ShieldCheck },
] as const;
const suggestions = [
  { name: "Electrician", detail: "Trade & technology", icon: Wrench },
  { name: "Software engineer", detail: "Technology", icon: Lightbulb },
  { name: "Nurse", detail: "Health sciences", icon: Stethoscope },
  { name: "Teacher", detail: "Education", icon: BookOpen },
];
function webUrl(value: unknown) {
  if (typeof value !== "string") return undefined;
  try { const url = new URL(value); return url.protocol === "https:" ? url.href : undefined; } catch { return undefined; }
}
function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && !!v.trim()) : [];
}
function plain(value: string) { return value.replace(/^[\\s*•-]+/, "").replace(/\\*\\*/g, "").trim(); }
function Points({ items }: { items: unknown }) {
  const values = strings(items);
  if (!values.length) return <p className="text-sm text-muted-foreground">No additional details were returned for this section.</p>;
  return <ul className="space-y-3">{values.map((value, i) => <li key={i} className="flex gap-3 text-sm leading-6 text-foreground/85"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-600" /><span>{plain(value)}</span></li>)}</ul>;
}
function Opportunities({ items }: { items: unknown }) {
  const entries: Opportunity[] = Array.isArray(items) ? items.filter(v => v && typeof v.name === "string") : [];
  if (!entries.length) return <div className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">No verified opportunities were found for this search.</div>;
  return <div className="grid gap-3 sm:grid-cols-2">{entries.map((item, i) => {
    const url = webUrl(item.url);
    return <article key={i} className="flex flex-col rounded-xl border bg-card p-4 transition hover:border-primary/40 hover:shadow-sm">
      <h4 className="font-semibold">{plain(item.name)}</h4>
      {item.programme && <p className="mt-1 text-sm text-muted-foreground">{plain(item.programme)}</p>}
      {item.details && <p className="mt-3 text-sm leading-6">{plain(item.details)}</p>}
      {item.deadline && <p className="mt-3 text-xs font-medium text-muted-foreground">Deadline: {item.deadline}</p>}
      {url && <a className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-primary hover:underline" href={url} target="_blank" rel="noopener noreferrer">Explore provider <ArrowUpRight className="h-4 w-4" /></a>}
    </article>;
  })}</div>;
}
function SectionHeading({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-end justify-between gap-2"><div>{eyebrow && <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">{eyebrow}</p>}<h3 className="mt-1 text-lg font-semibold tracking-tight">{title}</h3></div>{children}</div>;
}
export default function CareerCenter() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<typeof sections[number]["id"]>("Overview");
  const seasonal = useMemo(() => {
    const now = new Date();
    const month = now.getMonth();
    if (month === 11 && now.getDate() >= 20) return { title: "Season's greetings", message: "Wishing you a joyful festive season and a bright finish to your learning year.", tag: "Festive season" };
    if (month === 0 && now.getDate() <= 14) return { title: "A fresh year. New possibilities.", message: "Welcome to a new year of learning, growth and bold career goals.", tag: "New beginnings" };
    if (month >= 0 && month <= 1) return { title: "Make this your growth season.", message: "Set a learning goal, explore a pathway and take one meaningful step forward.", tag: "Keep growing" };
    return { title: "Your future has more than one path.", message: "Explore what interests you, discover the skills behind it and build your next step.", tag: "Your journey starts here" };
  }, []);
  async function search(e?: React.FormEvent, value = query) {
    e?.preventDefault();
    const q = value.trim();
    if (!q || loading) return;
    setQuery(q); setLoading(true); setError(""); setResult(null); setTab("Overview");
    try {
      const data = await callCloudFn<SearchResponse>("dipa-chat", { mode: "career_center_search", messages: [{ role: "user", content: q }] });
      if (!data?.result?.title || !Array.isArray(data.sources)) throw new Error("The career service returned an incomplete response. Please try again.");
      setResult(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(message.includes("Failed to send a request to the Edge Function")
        ? "The career research service is not connected yet. Please try again shortly."
        : message || "Career research is unavailable right now. Please try again.");
    } finally { setLoading(false); }
  }
  const f = result?.result;
  const sourceLinks = result?.sources.map(s => ({ ...s, href: webUrl(s.uri) })).filter(s => s.href) ?? [];
  return <UserLayout activeKey="career-center">
    <main className="mx-auto max-w-6xl space-y-7 pb-10">
      <section className="relative isolate overflow-hidden rounded-[28px] bg-[#17152F] px-6 py-8 text-white shadow-xl sm:px-9 sm:py-10">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-1/3 h-64 w-64 rounded-full bg-indigo-400/15 blur-3xl" />
        <div className="relative grid gap-8 lg:grid-cols-[1fr_220px] lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-xs font-medium text-violet-100"><Sparkles className="h-3.5 w-3.5" /> ADESUA CAREER STUDIO <span className="text-white/35">/</span> {seasonal.tag}</div>
            <p className="text-sm font-medium text-violet-200">Discover. Prepare. Become.</p>
            <h1 className="mt-2 max-w-xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{seasonal.title}</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">{seasonal.message}</p>
            <form onSubmit={search} className="mt-7 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-lg sm:flex-row">
              <div className="flex min-w-0 flex-1 items-center gap-3 px-3"><Search className="h-5 w-5 shrink-0 text-slate-400" /><Input aria-label="Search a career" placeholder="What career are you curious about? e.g. Electrician" value={query} disabled={loading} onChange={e => setQuery(e.target.value)} maxLength={300} className="h-11 border-0 bg-transparent px-0 text-base text-slate-900 shadow-none placeholder:text-slate-400 focus-visible:ring-0" /></div>
              <Button type="submit" disabled={loading || !query.trim()} className="h-11 rounded-xl bg-violet-700 px-6 text-white hover:bg-violet-800">{loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Researching</> : <>Explore career <ArrowRight className="ml-2 h-4 w-4" /></>}</Button>
            </form>
            <p className="mt-3 text-xs text-slate-400">Search a profession, skill or industry. DIPA will help map your pathway.</p>
          </div>
          <div className="hidden lg:flex lg:justify-center">
            <div className="relative flex h-48 w-48 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
              <div className="absolute inset-4 rounded-full border border-dashed border-violet-300/30" />
              <div className="flex h-28 w-28 items-center justify-center rounded-[30px] bg-gradient-to-br from-violet-500 to-indigo-700 shadow-2xl shadow-violet-950/50"><Compass className="h-14 w-14 text-white" /></div>
              <span className="absolute -right-2 top-7 rounded-full border border-white/10 bg-[#282541] px-3 py-2 text-xs text-violet-100">Explore</span>
              <span className="absolute -bottom-1 left-0 rounded-full border border-white/10 bg-[#282541] px-3 py-2 text-xs text-violet-100">Your future</span>
            </div>
          </div>
        </div>
      </section>

      {error && <div role="alert" className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"><XCircle className="mt-0.5 h-5 w-5 shrink-0" /><div><p className="font-semibold">We couldn't complete that search</p><p className="mt-1">{error}</p></div></div>}
      {loading && <section role="status" className="rounded-2xl border bg-card p-6"><div className="flex items-center gap-3"><div className="rounded-xl bg-violet-100 p-3 text-violet-700"><Loader2 className="h-5 w-5 animate-spin" /></div><div><p className="font-semibold">DIPA is exploring this career</p><p className="mt-1 text-sm text-muted-foreground">Finding pathways, skills and relevant opportunities…</p></div></div><div className="mt-6 grid gap-3 sm:grid-cols-3">{[1,2,3].map(n => <div key={n} className="h-20 animate-pulse rounded-xl bg-muted" />)}</div></section>}

      {!f && !loading && !error && <section className="space-y-4">
        <SectionHeading eyebrow="Start exploring" title="Popular career searches"><span className="text-xs text-muted-foreground">Choose one to get started</span></SectionHeading>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{suggestions.map(item => <button key={item.name} onClick={() => search(undefined, item.name)} className="group flex items-center gap-3 rounded-2xl border bg-card p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700 transition group-hover:bg-violet-100"><item.icon className="h-5 w-5" /></span><span className="min-w-0 flex-1"><span className="block font-semibold">{item.name}</span><span className="mt-0.5 block text-xs text-muted-foreground">{item.detail}</span></span><ArrowUpRight className="h-4 w-4 text-muted-foreground transition group-hover:text-primary" />
        </button>)}</div>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl border bg-card p-5"><div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><Lightbulb className="h-5 w-5" /></div><h3 className="font-semibold">Find your direction</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">Explore careers that match your interests and strengths.</p></div>
          <div className="rounded-2xl border bg-card p-5"><div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700"><GraduationCap className="h-5 w-5" /></div><h3 className="font-semibold">Understand the pathway</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">See the subjects, qualifications and training you may need.</p></div>
          <div className="rounded-2xl border bg-card p-5"><div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><Award className="h-5 w-5" /></div><h3 className="font-semibold">Find opportunities</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">Discover scholarships, apprenticeships and useful programmes.</p></div>
        </div>
      </section>}

      {f && result && <section className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Career research result</p><h2 className="mt-1 text-2xl font-semibold tracking-tight">{f.title}</h2><p className="mt-1 text-sm text-muted-foreground">A starting point for exploring your next steps.</p></div><Button variant="outline" className="rounded-xl" onClick={() => { setResult(null); setQuery(""); setError(""); }}>New search</Button></div>
        <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border bg-card p-4"><p className="text-xs text-muted-foreground">Typical training time</p><p className="mt-1 font-semibold">{f.duration || "Varies by pathway"}</p></div><div className="rounded-2xl border bg-card p-4"><p className="text-xs text-muted-foreground">Income outlook</p><p className="mt-1 font-semibold">{f.income || "Check local market rates"}</p></div><div className="rounded-2xl border bg-card p-4"><p className="text-xs text-muted-foreground">Your learning level</p><p className="mt-1 font-semibold">{result.level || "General guidance"}</p></div></div>
        <div className="overflow-hidden rounded-2xl border bg-card">
          <div className="flex gap-1 overflow-x-auto border-b bg-muted/40 p-2" role="tablist" aria-label="Career information">{sections.map(item => <button key={item.id} role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition ${tab === item.id ? "bg-background text-primary shadow-sm" : "text-muted-foreground hover:bg-background/70"}`}><item.icon className="h-4 w-4" />{item.label}</button>)}</div>
          <div role="tabpanel" className="space-y-6 p-5 sm:p-7">
            {tab === "Overview" && <><div><SectionHeading eyebrow="The big picture" title="What this career is about" /><p className="max-w-4xl text-sm leading-7 text-foreground/85">{f.overview}</p></div><div className="grid gap-6 md:grid-cols-2"><div><SectionHeading title="Possible career directions" /><Points items={f.roles} /></div><div><SectionHeading title="Why people choose this path" /><Points items={f.benefits} /></div></div></>}
            {tab === "Education" && <><div><SectionHeading eyebrow="Build your foundation" title="Education and skills pathway" /><Points items={f.education} /></div><div><SectionHeading title="Institutions and programmes" /><Opportunities items={f.institutions} /></div><div><SectionHeading title="Location, licensing and recognition" /><Points items={f.jurisdiction} /></div></>}
            {tab === "Opportunities" && <><div><SectionHeading title="Scholarships" /><Opportunities items={f.scholarships} /></div><div><SectionHeading title="Funding and sponsorship" /><Opportunities items={f.funding} /></div><div><SectionHeading title="Free and sponsored training" /><Opportunities items={f.freeTraining} /></div><div><SectionHeading title="Apprenticeships and placements" /><Opportunities items={f.apprenticeships} /></div><div><SectionHeading title="Other training and certifications" /><Opportunities items={f.training} /></div></>}
            {tab === "Professional practice" && <><div><SectionHeading title="Challenges to understand" /><Points items={f.risks} /></div><div><SectionHeading title="Professional ethics" /><Points items={f.ethics} /></div></>}
          </div>
        </div>
        <div className="rounded-2xl border bg-card p-5"><SectionHeading title="Research references" /><div className="grid gap-2 sm:grid-cols-2">{sourceLinks.map((s, i) => <a key={i} href={s.href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-xl bg-muted/50 p-3 text-sm hover:bg-muted"><MapPin className="h-4 w-4 shrink-0 text-primary" /><span className="min-w-0 flex-1 truncate">{s.title || "Research source"}</span><ArrowUpRight className="h-4 w-4 shrink-0" /></a>)}</div><p className="mt-4 text-xs leading-5 text-muted-foreground">AI-assisted career guidance. Confirm admissions requirements, licensing, fees and deadlines directly with the relevant institution or provider.</p></div>
      </section>}
      <div className="flex flex-wrap gap-4 border-t pt-5 text-sm"><Link className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary" to="/assessment">Go to Assessment <ArrowRight className="h-3.5 w-3.5" /></Link><Link className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary" to="/dashboard/code-practice">Explore Code Practice <ArrowRight className="h-3.5 w-3.5" /></Link></div>
    </main>
  </UserLayout>;
}
