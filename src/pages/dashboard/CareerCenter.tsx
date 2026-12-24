import { useState } from "react";
import { Link } from "react-router-dom";
import { UserLayout } from "./UserLayout";
import { callCloudFn } from "@/lib/edgeFn";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type Opportunity = { name: string; programme?: string; details?: string; deadline?: string; url?: string };
type CareerResult = {
  title: string; overview: string; roles: string[]; education: string[];
  institutions: Opportunity[]; scholarships: Opportunity[]; training: Opportunity[];
  funding?: Opportunity[]; freeTraining?: Opportunity[]; apprenticeships?: Opportunity[];
  duration: string; income: string; benefits: string[]; jurisdiction: string[]; risks: string[]; ethics: string[];
};
type SearchResponse = { result: CareerResult; sources: {uri: string; title?: string}[]; level?: string };
const sections = ["Overview", "Education", "Opportunities", "Professional practice"] as const;
function webUrl(value: unknown) {
  if (typeof value !== "string") return undefined;
  try { const url = new URL(value); return url.protocol === "https:" ? url.href : undefined; } catch { return undefined; }
}
function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && !!v.trim()) : [];
}
function plain(value: string) { return value.replace(/^[\s*•-]+/, "").replace(/\*\*/g, "").trim(); }
function Points({items}: {items: unknown}) {
  return <ul className="list-disc pl-5 space-y-1">{strings(items).map((s,i)=><li key={i}>{plain(s)}</li>)}</ul>;
}
function Opportunities({items}: {items: unknown}) {
  const entries: Opportunity[] = Array.isArray(items) ? items.filter(v=>v && typeof v.name === "string") : [];
  if (!entries.length) return <p className="text-muted-foreground">No sourced results available for this search.</p>;
  return <div className="space-y-3">{entries.map((item,i)=>{
    const url = webUrl(item.url);
    return <article key={i} className="rounded-lg border p-3 space-y-1">
      <h3 className="font-medium">{plain(item.name)}</h3>
      {item.programme && <p>{plain(item.programme)}</p>}
      {item.details && <p>{plain(item.details)}</p>}
      {item.deadline && <p>Deadline: {item.deadline}</p>}
      {url && <a className="underline" href={url} target="_blank" rel="noopener noreferrer">Visit provider website ↗</a>}
    </article>;
  })}</div>;
}
export default function CareerCenter() {
  const [query,setQuery] = useState("");
  const [result,setResult] = useState<SearchResponse | null>(null);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  const [tab,setTab] = useState<typeof sections[number]>("Overview");
  async function search(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q || loading) return;
    setLoading(true); setError(""); setResult(null); setTab("Overview");
    try {
      const data = await callCloudFn<SearchResponse>("dipa-chat", {
        mode: "career_center_search", messages: [{role:"user",content:q}]
      });
      if (!data?.result?.title || !Array.isArray(data.sources)) throw new Error("No usable results returned.");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Career research is unavailable. Please try again.");
    } finally { setLoading(false); }
  }
  const f = result?.result;
  return <UserLayout activeKey="career-center"><main className="mx-auto max-w-4xl space-y-6 p-4 md:p-8">
    <header><h1 className="text-3xl font-semibold">Career Center</h1><p className="mt-2 text-muted-foreground">Explore career pathways, professional requirements and relevant opportunities.</p></header>
    <form onSubmit={search} className="flex gap-2">
      <Input aria-label="Search career or field" placeholder="Search a career or field" value={query} disabled={loading} onChange={e=>setQuery(e.target.value)} maxLength={300} />
      <Button type="submit" disabled={loading || !query.trim()}>{loading ? "Searching…" : "Search"}</Button>
    </form>
    {loading && <p role="status">DIPA is researching your search…</p>}
    {error && <p role="alert" className="text-destructive">{error}</p>}
    {f && result && <section className="space-y-5 rounded-xl border p-5">
      <h2 className="text-2xl font-semibold">{f.title}</h2>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Career information">{sections.map(t=><button key={t} role="tab" aria-selected={tab===t} className={`rounded-full border px-3 py-2 text-sm ${tab===t?"bg-primary text-primary-foreground":""}`} onClick={()=>setTab(t)}>{t}</button>)}</div>
      <div role="tabpanel" className="space-y-3">
        {tab==="Overview" && <><p>{f.overview}</p><h3 className="font-semibold">Career directions</h3><Points items={f.roles}/><h3 className="font-semibold">Benefits and career prospects</h3><Points items={f.benefits}/><h3 className="font-semibold">Duration</h3><p>{f.duration}</p><h3 className="font-semibold">Estimated annual income</h3><p>{f.income}</p></>}
        {tab==="Education" && <><h3 className="font-semibold">Education pathways</h3><Points items={f.education}/><h3 className="font-semibold">Jurisdiction and professional requirements</h3><Points items={f.jurisdiction}/><h3 className="font-semibold">Relevant institutions</h3><Opportunities items={f.institutions}/></>}
        {tab==="Opportunities" && <><div className="space-y-5"><section className="space-y-2"><h3 className="font-semibold">Scholarships</h3><Opportunities items={f.scholarships}/></section><section className="space-y-2"><h3 className="font-semibold">Funding and sponsorship</h3><Opportunities items={f.funding}/></section><section className="space-y-2"><h3 className="font-semibold">Free and sponsored training</h3><Opportunities items={f.freeTraining}/></section><section className="space-y-2"><h3 className="font-semibold">Apprenticeships and placements</h3><Opportunities items={f.apprenticeships}/></section><section className="space-y-2"><h3 className="font-semibold">Other training and certifications</h3><Opportunities items={f.training}/></section></div></>}
        {tab==="Professional practice" && <><h3 className="font-semibold">Risks and challenges</h3><Points items={f.risks}/><h3 className="font-semibold">Ethics and code of conduct</h3><Points items={f.ethics}/></>}
      </div>
      <div className="border-t pt-3 space-y-2"><h3 className="font-semibold">Research sources</h3>
        {result.sources.map((s,i)=>{const url=webUrl(s.uri);return url ? <a key={i} className="block underline text-sm" href={url} target="_blank" rel="noopener noreferrer">{s.title || "Source"} ↗</a> : null;})}
        <p className="text-sm text-muted-foreground">AI-generated guidance. Confirm admissions, funding and deadlines with the provider.</p>
      </div>
    </section>}
    <div className="flex flex-wrap gap-4"><Link className="underline" to="/assessment">Go to Assessment</Link><Link className="underline" to="/dashboard/code-practice">Code Practice</Link></div>
  </main></UserLayout>;
}
