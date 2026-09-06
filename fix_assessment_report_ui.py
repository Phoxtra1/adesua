import re

with open('src/components/user/ThinkDeeperCareerModal.tsx', 'r') as f:
    content = f.read()

# Make it use saveAssessmentReport
hooks = """  const saveAssessmentReport = useApp((s) => s.saveAssessmentReport);
  const handleSave = async () => {
    if (career && report) {
      await saveAssessmentReport(career.id, report);
    }
    onOpenChange(false);
  };"""
content = re.sub(r'  const toggleSaved = useApp\(\(s\) => s\.toggleSaved\);\n  const handleSave = async \(\) => \{\n    if \(career\) \{\n      await toggleSaved\("assessments", career\.id\);\n    \}\n    onOpenChange\(false\);\n  \};', hooks, content)

with open('src/components/user/ThinkDeeperCareerModal.tsx', 'w') as f:
    f.write(content)


with open('src/pages/dashboard/SavedItems.tsx', 'r') as f:
    content = f.read()

# Update SavedItems to display assessments from progress.assessments
# "Dipa Career Assessment: {careerId}"
var_patch = """  const savedSchols = saved.scholarships.map((id) => scholarships.find((sch) => sch.id === id)).filter(Boolean);
  const progress = useApp((s) => s.progress[s.currentUserId ?? ""] || { assessments: [] });
  const savedAssessments = (progress.assessments || []).filter((a: any) => a.section?.startsWith("Dipa Career Assessment: "));"""

content = re.sub(r'  const savedSchols = saved\.scholarships\.map.*?;\n  const savedAssessments =.*?;\n', var_patch + '\n', content, flags=re.DOTALL)

tab_content = """        <TabsContent value="assessments">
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
        </TabsContent>"""

content = re.sub(r'        <TabsContent value="assessments">.*?</TabsContent>', tab_content, content, flags=re.DOTALL)

with open('src/pages/dashboard/SavedItems.tsx', 'w') as f:
    f.write(content)
