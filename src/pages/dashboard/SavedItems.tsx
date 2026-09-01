import { useState } from "react";
import { useApp, useSaved } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bookmark, Star, Landmark, GraduationCap } from "lucide-react";

export default function UserSavedItems() {
  const saved = useSaved();
  const books = useApp((s) => s.books);
  const careers = useApp((s) => s.careers);
  const opportunities = useApp((s) => s.opportunities);
  const scholarships = useApp((s) => s.scholarships);

  const savedBooks = saved.books.map((id) => books.find((b) => b.id === id)).filter(Boolean);
  const savedCareers = saved.careers.map((id) => careers.find((c) => c.id === id)).filter(Boolean);
  const savedOpportunities = (saved.opportunities || []).map((id) => opportunities.find((opp) => opp.id === id)).filter(Boolean);
  const savedSchols = saved.scholarships.map((id) => scholarships.find((sch) => sch.id === id)).filter(Boolean);

  return (
    <UserLayout activeKey="saved">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-[#0F172A]">Saved Resources</h1>
        <p className="text-sm text-muted-foreground mt-1">Access all materials and opportunities you bookmarked</p>
      </div>

      <Tabs defaultValue="books" className="w-full">
        <TabsList className="grid w-full grid-cols-4 h-11 rounded-xl bg-slate-100 p-1 mb-6">
          <TabsTrigger value="books" className="text-xs font-semibold rounded-lg">Study Materials</TabsTrigger>
          <TabsTrigger value="careers" className="text-xs font-semibold rounded-lg">Careers</TabsTrigger>
          <TabsTrigger value="opportunities" className="text-xs font-semibold rounded-lg">Opportunities</TabsTrigger>
          <TabsTrigger value="scholarships" className="text-xs font-semibold rounded-lg">Scholarships</TabsTrigger>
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
      </Tabs>
    </UserLayout>
  );
}
