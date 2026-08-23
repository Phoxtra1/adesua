import { useState } from "react";
import { useApp, uid, now } from "@/lib/store";
import { AdminLayout } from "./AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Trash2, Edit, Plus, Calendar, Clock } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";

/**
 * Convert ISO string to datetime-local input string in Ghana Time (UTC+0/GMT).
 */
function isoToDatetimeLocalGhana(isoStr?: string): string {
  if (!isoStr) return "";
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return "";
    const year = d.getUTCFullYear();
    const month = String(d.getUTCMonth() + 1).padStart(2, "0");
    const day = String(d.getUTCDate()).padStart(2, "0");
    const hours = String(d.getUTCHours()).padStart(2, "0");
    const minutes = String(d.getUTCMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  } catch {
    return "";
  }
}

/**
 * Convert datetime-local input string to timezone-aware ISO string defaulted to Ghana Time (UTC+0).
 */
function datetimeLocalToIsoGhana(dtStr?: string): string | undefined {
  if (!dtStr || !dtStr.trim()) return undefined;
  try {
    const dateObj = new Date(`${dtStr.trim()}:00Z`);
    if (isNaN(dateObj.getTime())) return undefined;
    return dateObj.toISOString();
  } catch {
    return undefined;
  }
}

/**
 * Format ISO timestamp string for human-readable Ghana Time (UTC+0/GMT) display.
 */
function formatGhanaDateTime(isoStr?: string): string {
  if (!isoStr) return "";
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "UTC",
    }).format(d) + " GMT";
  } catch {
    return "";
  }
}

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
  const [openingAt, setOpeningAt] = useState("");
  const [closingAt, setClosingAt] = useState("");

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
      setOpeningAt(isoToDatetimeLocalGhana(s.openingAt));
      setClosingAt(isoToDatetimeLocalGhana(s.closingAt));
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
      setOpeningAt("");
      setClosingAt("");
    }
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !category.trim()) {
      toast.error("Name and Category are required.");
      return;
    }

    const openingIso = datetimeLocalToIsoGhana(openingAt);
    const closingIso = datetimeLocalToIsoGhana(closingAt);

    // Validate that closing date/time is strictly after opening date/time
    if (openingIso && closingIso) {
      const openTime = new Date(openingIso).getTime();
      const closeTime = new Date(closingIso).getTime();
      if (closeTime <= openTime) {
        toast.error("Closing Date & Time must be after Opening Date & Time (Ghana UTC+0).");
        return;
      }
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
      openingAt: openingIso,
      closingAt: closingIso,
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

  const getScheduleBadge = (openingAt?: string, closingAt?: string) => {
    if (!openingAt && !closingAt) return null;
    const nowTime = Date.now();
    const openTime = openingAt ? new Date(openingAt).getTime() : null;
    const closeTime = closingAt ? new Date(closingAt).getTime() : null;

    if (openTime && nowTime < openTime) {
      return (
        <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[10px]">
          Opens {formatGhanaDateTime(openingAt)}
        </Badge>
      );
    }
    if (closeTime && nowTime > closeTime) {
      return (
        <Badge variant="outline" className="bg-rose-50 text-rose-700 border-rose-200 text-[10px]">
          Closed {formatGhanaDateTime(closingAt)}
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
        Applications Open
      </Badge>
    );
  };

  return (
    <AdminLayout activeKey="scholarships">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">Scholarships</h1>
          <p className="text-sm text-muted-foreground mt-1">Configure fully and partially funded grants, eligibility requirements, and application windows</p>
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
                <th className="p-4">Status</th>
                <th className="p-4">Application Window (GMT)</th>
                <th className="p-4">Funding Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {scholarships.map((s) => (
                <tr key={s.id} className="border-b hover:bg-slate-50/50 transition-colors">
                  <td className="p-4">
                    <p className="font-bold text-slate-800">{s.name}</p>
                    {s.website && <p className="text-[10px] text-blue-500">{s.website}</p>}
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
                      {getScheduleBadge(s.openingAt, s.closingAt)}
                      {(s.openingAt || s.closingAt) ? (
                        <div className="text-[10px] text-muted-foreground space-y-0.5">
                          {s.openingAt && <p>Open: {formatGhanaDateTime(s.openingAt)}</p>}
                          {s.closingAt && <p>Close: {formatGhanaDateTime(s.closingAt)}</p>}
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[10px]">Unscheduled</span>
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
              ))}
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
              Configure grant durations, provider details, application scheduling, eligibility checkpoints, website forms and categories.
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
                <Input id="s-loc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Global, Pan-African, Ghana" className="h-10 text-xs" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="s-cat" className="font-bold">Subject / Category *</Label>
                <Input id="s-cat" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. TVET, Science, General" className="h-10 text-xs" />
              </div>

              <div className="space-y-1">
                <Label htmlFor="s-dur" className="font-bold">Duration (e.g. 4 Years)</Label>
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

            {/* Application Scheduling Fields */}
            <div className="rounded-xl border bg-slate-50/70 p-3.5 space-y-3">
              <div className="flex items-center gap-1.5 text-slate-800 font-bold text-xs">
                <Calendar className="h-4 w-4 text-[#5B3E96]" />
                <span>Application Scheduling</span>
                <span className="text-[10px] font-normal text-muted-foreground ml-auto flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Timezone: Ghana (UTC+0 / GMT)
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="s-open" className="font-semibold text-slate-700">Opening Date & Time</Label>
                  <Input
                    id="s-open"
                    type="datetime-local"
                    value={openingAt}
                    onChange={(e) => setOpeningAt(e.target.value)}
                    className="h-10 text-xs bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="s-close" className="font-semibold text-slate-700">Closing Date & Time</Label>
                  <Input
                    id="s-close"
                    type="datetime-local"
                    value={closingAt}
                    onChange={(e) => setClosingAt(e.target.value)}
                    className="h-10 text-xs bg-white"
                  />
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Set application start and deadline dates. Stored as timezone-aware timestamps defaulting to Ghana time (UTC+0).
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
              <Textarea id="s-elig" value={eligibility} onChange={(e) => setEligibility(e.target.value)} placeholder="e.g. Under 25, academic proof of excellence..." className="min-h-[60px]" />
            </div>

            <div className="space-y-1">
              <Label htmlFor="s-prog" className="font-bold">Covered Academic Programs</Label>
              <Textarea id="s-prog" value={programsCovered} onChange={(e) => setProgramsCovered(e.target.value)} placeholder="Engineering, Medicine, Mathematics..." className="min-h-[60px]" />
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

