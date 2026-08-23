import { useState } from "react";
import { useApp, uid, now } from "@/lib/store";
import { AdminLayout } from "./AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Trash2, Edit, Plus, Calendar, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import { getScholarshipStatus, formatUniversalDate } from "@/lib/scholarshipUtils";

export default function AdminScholarships() {
  const scholarships = useApp((s) => s.scholarships);
  const saveSchol = useApp((s) => s.saveScholarship);
  const deleteSchol = useApp((s) => s.removeScholarship);

  const [open, setOpen] = useState(false);
  const [activeSchol, setActiveSchol] = useState<any>(null);

  // Form states
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("");
  const [eligibility, setEligibility] = useState("");
  const [programsCovered, setProgramsCovered] = useState("");
  const [website, setWebsite] = useState("");
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState("");
  const [funding, setFunding] = useState<"Partial" | "Fully funded">("Partial");
  const [openingAt, setOpeningAt] = useState<string | undefined>(undefined);
  const [closingAt, setClosingAt] = useState<string | undefined>(undefined);

  const handleOpenForm = (s: any = null) => {
    if (s) {
      setActiveSchol(s);
      setName(s.name || "");
      setLocation(s.location || "");
      setCategory(s.category || "");
      setEligibility(s.eligibility || "");
      setProgramsCovered(s.programsCovered || "");
      setWebsite(s.website || "");
      setDescription(s.description || "");
      setDuration(s.duration || "");
      setFunding(s.funding || "Partial");
      setOpeningAt(s.openingAt);
      setClosingAt(s.closingAt);
    } else {
      setActiveSchol(null);
      setName("");
      setLocation("");
      setCategory("");
      setEligibility("");
      setProgramsCovered("");
      setWebsite("");
      setDescription("");
      setDuration("");
      setFunding("Partial");
      setOpeningAt(undefined);
      setClosingAt(undefined);
    }
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !category.trim()) {
      toast.error("Name and Category are required.");
      return;
    }

    const payload = {
      id: activeSchol ? activeSchol.id : uid(),
      name,
      location,
      category,
      eligibility,
      programsCovered,
      website,
      description,
      duration,
      funding,
      published: activeSchol ? activeSchol.published : true,
      createdAt: activeSchol ? activeSchol.createdAt : now(),
      openingAt: activeSchol ? activeSchol.openingAt : openingAt,
      closingAt: activeSchol ? activeSchol.closingAt : closingAt,
    };

    try {
      await saveSchol(payload);
      toast.success(`Scholarship ${activeSchol ? "updated" : "created"} successfully!`);
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save this scholarship.");
    }
  };

  const setScholPublished = async (s: any, published: boolean) => {
    try {
      await saveSchol({ ...s, published });
      if (published) toast.success(`"${s.name}" successfully published.`);
      else toast.warning(`"${s.name}" retracted to draft mode.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update this scholarship.");
    }
  };

  return (
    <AdminLayout activeKey="scholarships">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">Scholarships Catalog</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage published grants and opportunities. Dates and statuses are automatically verified through Scholarship Intel.</p>
        </div>
        <Button onClick={() => handleOpenForm()} className="action-bg font-bold text-xs px-4">
          <Plus className="h-4 w-4 mr-1.5" /> Add Scholarship
        </Button>
      </div>

      {scholarships.length === 0 ? (
        <EmptyState title="No scholarships cataloged" description="Add partial or fully funded scholarship opportunities above." />
      ) : (
        <div className="surface border bg-card rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b bg-slate-50 text-muted-foreground font-bold uppercase tracking-wider">
                <th className="p-4">Provider / Grant Name</th>
                <th className="p-4">Location</th>
                <th className="p-4">Category</th>
                <th className="p-4">Publish Status</th>
                <th className="p-4">Application Window & Status</th>
                <th className="p-4">Funding Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {scholarships.map((s) => {
                const dateStatus = getScholarshipStatus(s.openingAt, s.closingAt);
                return (
                  <tr key={s.id} className="border-b hover:bg-slate-50/50 transition-colors">
                    <td className="p-4">
                      <p className="font-bold text-slate-800">{s.name}</p>
                      {s.website && <p className="text-[10px] text-blue-500 truncate max-w-[200px]">{s.website}</p>}
                    </td>
                    <td className="p-4">
                      <span className="text-slate-700">{s.location}</span>
                    </td>
                    <td className="p-4 font-semibold">{s.category}</td>
                    <td className="p-4">
                      <Badge className={s.published ? "bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-50" : "bg-slate-100 text-slate-700 hover:bg-slate-100"}>
                        {s.published ? "published" : "draft"}
                      </Badge>
                    </td>
                    <td className="p-4">
                      <div className="space-y-1">
                        <Badge variant="outline" className={dateStatus.badgeClass}>
                          {dateStatus.label}
                        </Badge>
                        {(s.openingAt || s.closingAt) && (
                          <div className="text-[10px] text-muted-foreground space-y-0.5">
                            {s.openingAt && <p>Opening: {formatUniversalDate(s.openingAt)}</p>}
                            {s.closingAt && <p>Closing: {formatUniversalDate(s.closingAt)}</p>}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <Badge className={s.funding === "Fully funded" ? "bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-50" : "bg-blue-50 text-blue-700 border-blue-100"}>
                        {s.funding}
                      </Badge>
                    </td>
                    <td className="p-4 text-right space-x-2">
                      {!s.published ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs font-semibold text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
                          onClick={() => setScholPublished(s, true)}
                        >
                          Publish
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                          onClick={() => setScholPublished(s, false)}
                        >
                          Unpublish
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600 hover:text-slate-900" onClick={() => handleOpenForm(s)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-rose-600 hover:text-rose-950"
                        onClick={() => {
                          if (confirm(`Delete "${s.name}"?`)) {
                            deleteSchol(s.id);
                            toast.success("Scholarship removed.");
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* dialog forms */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold text-[#0F172A]">
              {activeSchol ? "Edit Scholarship Opportunity" : "Catalog New Scholarship"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configure provider details, eligibility requirements, covered academic fields, website links, and funding categories.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="s-name" className="font-bold">Provider / Scholarship Name *</Label>
                <Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mastercard Foundation Grant" className="h-10 text-xs" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="s-loc" className="font-bold">Location Scope</Label>
                <Input id="s-loc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Ghana, Pan-African, Global" className="h-10 text-xs" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="s-cat" className="font-bold">Subject / Category *</Label>
                <Input id="s-cat" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. SHS, TVET, University" className="h-10 text-xs" />
              </div>

              <div className="space-y-1">
                <Label htmlFor="s-dur" className="font-bold">Grant Duration</Label>
                <Input id="s-dur" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="e.g. 4 Academic Years" className="h-10 text-xs" />
              </div>

              <div className="space-y-1">
                <Label htmlFor="s-fund" className="font-bold">Funding Scope</Label>
                <select id="s-fund" value={funding} onChange={(e: any) => setFunding(e.target.value)} className="w-full h-10 px-3 border rounded-md bg-background">
                  <option value="Partial">Partially Funded</option>
                  <option value="Fully funded">Fully Funded</option>
                </select>
              </div>
            </div>

            {/* Dipa Discovered Date Status Display (Manual Date Selectors Removed Per Request) */}
            <div className="rounded-xl border bg-purple-50/50 p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-slate-800 font-bold text-xs">
                <ShieldCheck className="h-4 w-4 text-[#5B3E96]" />
                <span>Application Window & Status</span>
                <span className="text-[10px] font-semibold text-[#5B3E96] ml-auto">
                  Auto-Verified by Dipa
                </span>
              </div>
              
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {(() => {
                  const statusInfo = getScholarshipStatus(openingAt, closingAt);
                  return (
                    <Badge variant="outline" className={statusInfo.badgeClass}>
                      {statusInfo.label}
                    </Badge>
                  );
                })()}
                {openingAt && (
                  <span className="text-[11px] text-slate-600">Opening: {formatUniversalDate(openingAt)}</span>
                )}
                {closingAt && (
                  <span className="text-[11px] text-slate-600">Closing: {formatUniversalDate(closingAt)}</span>
                )}
              </div>
              <p className="text-[10px] text-muted-foreground pt-1">
                Application opening and closing dates are automatically verified and updated through Scholarship Intel review.
              </p>
            </div>

            <div className="space-y-1">
              <Label htmlFor="s-web" className="font-bold">Official Application Portal URL</Label>
              <Input id="s-web" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="e.g. https://mastercardfdn.org/apply" className="h-10 text-xs" />
            </div>

            <div className="space-y-1">
              <Label htmlFor="s-desc" className="font-bold">Detailed Description</Label>
              <Textarea id="s-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Detail what the scholarship grant entails..." className="min-h-[60px]" />
            </div>

            <div className="space-y-1">
              <Label htmlFor="s-elig" className="font-bold">Eligibility Requirements</Label>
              <Textarea id="s-elig" value={eligibility} onChange={(e) => setEligibility(e.target.value)} placeholder="e.g. Ghanaian citizen, TVET or SHS graduate..." className="min-h-[60px]" />
            </div>

            <div className="space-y-1">
              <Label htmlFor="s-prog" className="font-bold">Covered Academic Programs</Label>
              <Textarea id="s-prog" value={programsCovered} onChange={(e) => setProgramsCovered(e.target.value)} placeholder="Engineering, Computer Science, Health Sciences..." className="min-h-[60px]" />
            </div>

            <Button type="submit" className="action-bg w-full font-bold py-2.5 mt-4 text-xs">
              {activeSchol ? "Save Revised Opportunity" : "Publish Scholarship Grant"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
