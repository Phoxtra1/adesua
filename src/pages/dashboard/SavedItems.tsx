import { useState } from "react";
import { useApp, useSaved } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bookmark, Star, Landmark, GraduationCap, Sparkles } from "lucide-react";

export default function UserSavedItems() {
  const saved = useSaved();
  const rawBooks = useApp((s) => s.books);
  const books = Array.isArray(rawBooks) ? rawBooks : [];
  const rawCareers = useApp((s) => s.careers);
  const careers = Array.isArray(rawCareers) ? rawCareers : [];
  const rawOpps = useApp((s) => s.opportunities);
  const opportunities = Array.isArray(rawOpps) ? rawOpps : [];
  const rawSchols = useApp((s) => s.scholarships);
  const scholarships = Array.isArray(rawSchols) ? rawSchols : [];

  const savedBooks = (Array.isArray(saved?.books) ? saved.books : []).map((id) => books.find((b) => b?.id === id)).filter(Boolean);
  const savedCareers = (Array.isArray(saved?.careers) ? saved.careers : []).map((id) => careers.find((c) => c?.id === id)).filter(Boolean);
  const savedOpportunities = (Array.isArray(saved?.opportunities) ? saved.opportunities : []).map((id) => opportunities.find((opp) => opp?.id === id)).filter(Boolean);
  const savedSchols = (Array.isArray(saved?.scholarships) ? saved.scholarships : []).map((id) => scholarships.find((sch) => sch?.id === id)).filter(Boolean);
  const progress = useApp((s) => s.progress[s.currentUserId ?? ""] || { assessments: [] });
  const savedAssessments = (Array.isArray(progress?.assessments) ? progress.assessments : []).filter((a: any) => a?.section?.startsWith("Dipa Career Assessment: "));

  return (
    <UserLayout activeKey="saved">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-[#0F172A]">Saved Resources</h1>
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
                  const c = careers.find(x => x.id === cId);
                  const r = a.answers || {};
                  return (
                  <div key={idx} className="p-4 border bg-purple-50/50 rounded-xl space-y-3 relative group">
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
