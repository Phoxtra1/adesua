import { useState, useMemo } from "react";
import { useApp, useSaved, useProgress } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bookmark, Star, Landmark, GraduationCap, Sparkles } from "lucide-react";

export default function UserSavedItems() {
  const saved = useSaved();
  const rawBooks = useApp((s) => s.books);
  const books = useMemo(() => (Array.isArray(rawBooks) ? rawBooks : []), [rawBooks]);
  const rawCareers = useApp((s) => s.careers);
  const careers = useMemo(() => (Array.isArray(rawCareers) ? rawCareers : []), [rawCareers]);
  const rawOpps = useApp((s) => s.opportunities);
  const opportunities = useMemo(() => (Array.isArray(rawOpps) ? rawOpps : []), [rawOpps]);
  const rawSchols = useApp((s) => s.scholarships);
  const scholarships = useMemo(() => (Array.isArray(rawSchols) ? rawSchols : []), [rawSchols]);

  const booksMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const b of books) {
      if (b?.id) map.set(b.id, b);
    }
    return map;
  }, [books]);

  const careersMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const c of careers) {
      if (c?.id) map.set(c.id, c);
    }
    return map;
  }, [careers]);

  const oppsMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const o of opportunities) {
      if (o?.id) map.set(o.id, o);
    }
    return map;
  }, [opportunities]);

  const scholsMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const s of scholarships) {
      if (s?.id) map.set(s.id, s);
    }
    return map;
  }, [scholarships]);

  const savedBooks = useMemo(
    () => (Array.isArray(saved?.books) ? saved.books : []).map((id) => booksMap.get(id)).filter(Boolean),
    [saved?.books, booksMap]
  );

  const savedCareers = useMemo(
    () => (Array.isArray(saved?.careers) ? saved.careers : []).map((id) => careersMap.get(id)).filter(Boolean),
    [saved?.careers, careersMap]
  );

  const savedOpportunities = useMemo(
    () => (Array.isArray(saved?.opportunities) ? saved.opportunities : []).map((id) => oppsMap.get(id)).filter(Boolean),
    [saved?.opportunities, oppsMap]
  );

  const savedSchols = useMemo(
    () => (Array.isArray(saved?.scholarships) ? saved.scholarships : []).map((id) => scholsMap.get(id)).filter(Boolean),
    [saved?.scholarships, scholsMap]
  );

  const progress = useProgress();
  const savedAssessments = useMemo(
    () => (Array.isArray(progress?.assessments) ? progress.assessments : []).filter((a: any) => a?.section?.startsWith("Dipa Career Assessment: ")),
    [progress?.assessments]
  );

  return (
    <UserLayout activeKey="saved">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-foreground">Saved Resources</h1>
        <p className="text-sm text-muted-foreground mt-1">Access all materials and opportunities you bookmarked</p>
      </div>

      <Tabs defaultValue="books" className="w-full">
        <TabsList className="grid w-full grid-cols-5 h-11 rounded-xl bg-slate-100 p-1 mb-6">
          <TabsTrigger value="books" className="text-xs font-semibold rounded-lg">Study Materials</TabsTrigger>
          <TabsTrigger value="careers" className="text-xs font-semibold rounded-lg">Careers</TabsTrigger>
          <TabsTrigger value="opportunities" className="text-xs font-semibold rounded-lg">Opportunities</TabsTrigger>
          <TabsTrigger value="scholarships" className="text-xs font-semibold rounded-lg">Scholarships</TabsTrigger>
          <TabsTrigger value="assessments" className="text-xs font-semibold rounded-lg">Assessments</TabsTrigger>
        </TabsList>

        <TabsContent value="books">
          <div className="surface p-6 rounded-2xl border bg-card min-h-[250px]">
            <h3 className="font-bold font-serif text-sm border-b pb-2 mb-4 text-slate-800 flex items-center gap-1.5">
              <Bookmark className="h-4 w-4 text-[#E87A24]" /> Saved Learning Materials
            </h3>
            {savedBooks.length === 0 ? (
              <p className="text-xs text-muted-foreground">No study materials bookmarked yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {savedBooks.map((b: any) => (
                  <div key={b.id} className="p-3 border bg-slate-50 rounded-xl text-xs font-semibold text-slate-800">
                    {b.title}
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="careers">
          <div className="surface p-6 rounded-2xl border bg-card min-h-[250px]">
            <h3 className="font-bold font-serif text-sm border-b pb-2 mb-4 text-slate-800 flex items-center gap-1.5">
              <Star className="h-4 w-4 text-[#E87A24]" /> Saved Career Pathways
            </h3>
            {savedCareers.length === 0 ? (
              <p className="text-xs text-muted-foreground">No career pathways bookmarked yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {savedCareers.map((c: any) => (
                  <div key={c.id} className="p-3 border bg-slate-50 rounded-xl text-xs font-semibold text-slate-800">
                    {c.name}
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="opportunities">
          <div className="surface p-6 rounded-2xl border bg-card min-h-[250px]">
            <h3 className="font-bold font-serif text-sm border-b pb-2 mb-4 text-slate-800 flex items-center gap-1.5">
              <Landmark className="h-4 w-4 text-[#E87A24]" /> Saved Opportunities
            </h3>
            {savedOpportunities.length === 0 ? (
              <p className="text-xs text-muted-foreground">No opportunities bookmarked yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {savedOpportunities.map((o: any) => (
                  <div key={o.id} className="p-3 border bg-slate-50 rounded-xl text-xs font-semibold text-slate-800">
                    {o.name}
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="scholarships">
          <div className="surface p-6 rounded-2xl border bg-card min-h-[250px]">
            <h3 className="font-bold font-serif text-sm border-b pb-2 mb-4 text-slate-800 flex items-center gap-1.5">
              <GraduationCap className="h-4 w-4 text-[#E87A24]" /> Saved Scholarships
            </h3>
            {savedSchols.length === 0 ? (
              <p className="text-xs text-muted-foreground">No scholarships bookmarked yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {savedSchols.map((s: any) => (
                  <div key={s.id} className="p-3 border bg-slate-50 rounded-xl text-xs font-semibold text-slate-800">
                    {s.name}
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="assessments">
          <div className="surface p-6 rounded-2xl border bg-card min-h-[250px]">
            <h3 className="font-bold font-serif text-sm border-b pb-2 mb-4 text-slate-800 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-amber-500" /> Saved Assessment Reports
            </h3>
            {savedAssessments.length === 0 ? (
              <p className="text-xs text-muted-foreground">No Dipa Assessment Reports saved yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {savedAssessments.map((a: any, idx: number) => {
                  const cId = a.section.replace("Dipa Career Assessment: ", "");
                  const c = careersMap.get(cId);
                  const r = a.answers || {};
                  return (
                  <div key={a.id || `${a.section}-${idx}`} className="p-4 border bg-purple-50/50 rounded-xl space-y-3 relative group">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-purple-700 mb-1">Dipa Career Evaluation</div>
                      <div className="font-bold text-slate-900 text-sm">{c?.name || "Career Pathway"}</div>
                    </div>

                    <div className="flex items-center gap-4 py-2 border-y border-purple-200/50">
                      <div>
                        <div className="text-[10px] text-slate-500 font-semibold uppercase">Suitability</div>
                        <div className="text-lg font-black text-purple-900">{a.score}%</div>
                      </div>
                      <div className="flex-1 text-[11px] leading-tight text-slate-700 font-medium">
                        {r.verdict}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[10px] font-bold uppercase text-emerald-700">Key Strengths</div>
                      <ul className="text-[10px] text-slate-700 list-disc pl-3 space-y-0.5">
                        {(r.keyStrengths || []).map((s: string, i: number) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[10px] font-bold uppercase text-amber-700">Growth Areas</div>
                      <ul className="text-[10px] text-slate-700 list-disc pl-3 space-y-0.5">
                        {(r.growthAreas || []).map((s: string, i: number) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                  </div>
                )})}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </UserLayout>
  );
}
