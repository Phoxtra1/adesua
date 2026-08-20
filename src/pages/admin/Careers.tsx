import { useState } from "react";
import { useApp, uid, now } from "@/lib/store";
import { AdminLayout } from "./AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Trash2, Edit, Plus } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import { CAREER_CATEGORIES } from "@/lib/careerCategories";

export default function AdminCareers() {
  const careers = useApp((s) => s.careers);
  const saveCareer = useApp((s) => s.saveCareer);
  const deleteCareer = useApp((s) => s.removeCareer);

  const [open, setOpen] = useState(false);
  const [activeCareer, setActiveCareer] = useState<any>(null);

  // Form fields
  const [name, setName] = useState("");
  const [category, setCategory] = useState("ICT");
  const [focusPrograms, setFocusPrograms] = useState("");
  const [description, setDescription] = useState("");
  const [income, setIncome] = useState("");
  const [training, setTraining] = useState("");
  const [apprenticeships, setApprenticeships] = useState("");
  const [partTime, setPartTime] = useState("");
  const [opportunities, setOpportunities] = useState("");
  const [benefits, setBenefits] = useState("");
  const [risks, setRisks] = useState("");
  const [challenges, setChallenges] = useState("");
  const [jurisdictions, setJurisdictions] = useState("");
  const [customThinkDeeper, setCustomThinkDeeper] = useState("");

  const handleOpenForm = (c: any = null) => {
    if (c) {
      setActiveCareer(c);
      setName(c.name || "");
      setCategory(c.category || "ICT");
      setFocusPrograms(c.focusPrograms || "");
      setDescription(c.description || "");
      setIncome(c.income || "");
      setTraining(c.training || "");
      setApprenticeships(c.apprenticeships || "");
      setPartTime(c.partTime || "");
      setOpportunities(c.opportunities || "");
      setBenefits(c.benefits || "");
      setRisks(c.risks || "");
      setChallenges(c.challenges || "");
      setJurisdictions(c.jurisdictions || "");
      setCustomThinkDeeper(c.customThinkDeeper || "");
    } else {
      setActiveCareer(null);
      setName("");
      setCategory("ICT");
      setFocusPrograms("");
      setDescription("");
      setIncome("");
      setTraining("");
      setApprenticeships("");
      setPartTime("");
      setOpportunities("");
      setBenefits("");
      setRisks("");
      setChallenges("");
      setJurisdictions("");
      setCustomThinkDeeper("");
    }
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Career Name is required.");
      return;
    }
    if (!category.trim()) {
      toast.error("Category selection is required.");
      return;
    }

    const payload = {
      id: activeCareer ? activeCareer.id : uid(),
      name,
      category,
      focusPrograms,
      description,
      income,
      training,
      apprenticeships,
      partTime,
      opportunities,
      benefits,
      risks,
      challenges,
      jurisdictions,
      customThinkDeeper,
      published: activeCareer ? activeCareer.published : true,
      createdAt: activeCareer ? activeCareer.createdAt : now(),
    };

    try {
      await saveCareer(payload);
      toast.success(`Career Pathway ${activeCareer ? "updated" : "published"} successfully!`);
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save this pathway.");
    }
  };

  const setCareerPublished = async (c: any, published: boolean) => {
    try {
      await saveCareer({ ...c, published });
      if (published) toast.success(`"${c.name}" pathway published to learner dashboard.`);
      else toast.warning(`"${c.name}" pathway reverted to draft mode.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update this pathway.");
    }
  };

  return (
    <AdminLayout activeKey="careers">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">Career Pathways</h1>
          <p className="text-sm text-muted-foreground mt-1">Configure professional guides, educational steps, and honest risks</p>
        </div>
        <Button onClick={() => handleOpenForm()} className="action-bg font-bold text-xs px-4">
          <Plus className="h-4 w-4 mr-1.5" /> Add New Pathway
        </Button>
      </div>

      {careers.length === 0 ? (
        <EmptyState title="No pathways built" description="Click Add New Pathway above to populate careers guides." />
      ) : (
        <div className="surface border bg-card rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b bg-slate-50 text-muted-foreground font-bold uppercase tracking-wider">
                <th className="p-4">Career Pathway</th>
                <th className="p-4">Category</th>
                <th className="p-4">Focus Programs</th>
                <th className="p-4">Income Est.</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {careers.map((c) => (
                <tr key={c.id} className="border-b hover:bg-slate-50/50 transition-colors">
                  <td className="p-4">
                    <p className="font-bold text-slate-800">{c.name}</p>
                  </td>
                  <td className="p-4">
                    <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider text-[#5B3E96] border-purple-200 bg-purple-50">
                      {c.category || "General"}
                    </Badge>
                  </td>
                  <td className="p-4">
                    <span className="text-xs text-muted-foreground">{c.focusPrograms || "—"}</span>
                  </td>
                  <td className="p-4 font-semibold text-emerald-700">
                    {c.income || "TBD"}
                  </td>
                  <td className="p-4">
                    <Badge className={c.published ? "bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-50" : "bg-slate-100 text-slate-700 hover:bg-slate-100"}>
                      {c.published ? "published" : "draft"}
                    </Badge>
                  </td>
                  <td className="p-4 text-right space-x-2">
                    {!c.published ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs font-semibold text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
                        onClick={() => setCareerPublished(c, true)}
                      >
                        Publish
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                        onClick={() => setCareerPublished(c, false)}
                      >
                        Unpublish
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600 hover:text-slate-900" onClick={() => handleOpenForm(c)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-rose-600 hover:text-rose-950"
                      onClick={() => {
                        if (confirm(`Are you sure you want to delete "${c.name}"?`)) {
                          deleteCareer(c.id);
                          toast.success("Pathway deleted.");
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Career edit dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold text-[#0F172A]">
              {activeCareer ? "Edit Career Pathway" : "Add New Career Pathway"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configure salary expectations, training timelines, practical apprenticeships, pros/cons and local jurisdiction parameters.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1 sm:col-span-1">
                <Label htmlFor="c-name" className="font-bold">Career Name *</Label>
                <Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Solar Energy Technician" className="h-10 text-xs" />
              </div>
              <div className="space-y-1 sm:col-span-1">
                <Label htmlFor="c-cat" className="font-bold">Category *</Label>
                <select
                  id="c-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {CAREER_CATEGORIES.map((cat) => (
                    <option key={cat.key} value={cat.label}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1 sm:col-span-1">
                <Label htmlFor="c-focus" className="font-bold">Focus Programs</Label>
                <Input id="c-focus" value={focusPrograms} onChange={(e) => setFocusPrograms(e.target.value)} placeholder="e.g. Engineering & Physics" className="h-10 text-xs" />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="c-desc" className="font-bold">Pathway Description</Label>
              <Textarea id="c-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="High level overview of what this career entails..." className="min-h-[60px]" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="c-income" className="font-bold">Estimated Yearly Income (e.g. $15,000 - $35,000)</Label>
                <Input id="c-income" value={income} onChange={(e) => setIncome(e.target.value)} placeholder="e.g. GHS 30,000 - 75,000" className="h-10 text-xs" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="c-juris" className="font-bold">Jurisdiction / Local Relevance</Label>
                <Input id="c-juris" value={jurisdictions} onChange={(e) => setJurisdictions(e.target.value)} placeholder="e.g. West Africa, Ghana, Regional" className="h-10 text-xs" />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="c-training" className="font-bold">Academic Training & Educational Requirements</Label>
              <Textarea id="c-training" value={training} onChange={(e) => setTraining(e.target.value)} placeholder="Degrees, vocational certifications, required high school subjects..." className="min-h-[50px]" />
            </div>

            <div className="space-y-1">
              <Label htmlFor="c-app" className="font-bold">Apprenticeship Modules / Practical Workshops</Label>
              <Textarea id="c-app" value={apprenticeships} onChange={(e) => setApprenticeships(e.target.value)} placeholder="Hands-on training, field placements, practical certifications..." className="min-h-[50px]" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="c-part" className="font-bold">Part-Time / Hybrid Adaptability</Label>
                <Textarea id="c-part" value={partTime} onChange={(e) => setPartTime(e.target.value)} placeholder="Flexible options, freelance..." className="min-h-[50px]" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="c-opp" className="font-bold">Market Outlook & Opportunities</Label>
                <Textarea id="c-opp" value={opportunities} onChange={(e) => setOpportunities(e.target.value)} placeholder="Target industry growth rate, active recruiters..." className="min-h-[50px]" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="c-ben" className="font-bold">Pros & Benefits</Label>
                <Textarea id="c-ben" value={benefits} onChange={(e) => setBenefits(e.target.value)} placeholder="Career stability, remote opportunities..." className="min-h-[50px]" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="c-risk" className="font-bold">Cons & Professional Risks</Label>
                <Textarea id="c-risk" value={risks} onChange={(e) => setRisks(e.target.value)} placeholder="Physical strains, high licensing fees..." className="min-h-[50px]" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="c-chall" className="font-bold">Day-To-Day Challenges</Label>
                <Textarea id="c-chall" value={challenges} onChange={(e) => setChallenges(e.target.value)} placeholder="Long commuting shifts, changing codes..." className="min-h-[50px]" />
              </div>
            </div>

            <div className="space-y-1 p-3 bg-purple-50 rounded-xl border border-purple-100">
              <Label htmlFor="c-think" className="font-bold text-[#5B3E96]">Custom Think Deeper Content (Optional)</Label>
              <p className="text-[10px] text-slate-500 mb-1">
                If custom scenarios are provided below, Dipa AI will present them during learner evaluation. If left empty, Dipa automatically generates Think Deeper case studies and scenarios from the career info.
              </p>
              <Textarea
                id="c-think"
                value={customThinkDeeper}
                onChange={(e) => setCustomThinkDeeper(e.target.value)}
                placeholder="Specify custom case studies, reflection questions, or decision scenarios..."
                className="bg-background min-h-[70px]"
              />
            </div>

            <Button type="submit" className="action-bg w-full font-bold py-2.5 mt-4 text-xs">
              {activeCareer ? "Save Revised Pathway" : "Publish Career Pathway"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
