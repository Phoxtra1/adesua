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

export default function AdminInstitutions() {
  const institutions = useApp((s) => s.institutions);
  const saveInst = useApp((s) => s.saveInstitution);
  const deleteInst = useApp((s) => s.removeInstitution);

  const [open, setOpen] = useState(false);
  const [activeInst, setActiveInst] = useState<any>(null);

  // Form states
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState<any>("SHS");
  const [requirements, setRequirements] = useState("");
  const [programs, setPrograms] = useState("");
  const [website, setWebsite] = useState("");
  const [description, setDescription] = useState("");
  const [fees, setFees] = useState("");

  const handleOpenForm = (i: any = null) => {
    if (i) {
      setActiveInst(i);
      setName(i.name || "");
      setLocation(i.location || "");
      setCategory(i.category || "SHS");
      setRequirements(i.requirements || "");
      setPrograms(i.programs || "");
      setWebsite(i.website || "");
      setDescription(i.description || "");
      setFees(i.fees || "");
    } else {
      setActiveInst(null);
      setName("");
      setLocation("");
      setCategory("SHS");
      setRequirements("");
      setPrograms("");
      setWebsite("");
      setDescription("");
      setFees("");
    }
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !location.trim()) {
      toast.error("Name and Location are required.");
      return;
    }

    const payload = {
      id: activeInst ? activeInst.id : uid(),
      name,
      location,
      category,
      requirements,
      programs,
      website,
      description,
      fees,
      published: activeInst ? activeInst.published : true,
      createdAt: activeInst ? activeInst.createdAt : now(),
    };

    try {
      await saveInst(payload);
      toast.success(`Institution ${activeInst ? "updated" : "saved"} successfully!`);
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save this institution.");
    }
  };

  const setInstPublished = async (i: any, published: boolean) => {
    try {
      await saveInst({ ...i, published });
      if (published) toast.success(`"${i.name}" successfully published.`);
      else toast.warning(`"${i.name}" reverted to draft mode.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update this institution.");
    }
  };

  return (
    <AdminLayout activeKey="institutions">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">Educational Institutions</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage High Schools, TVETs, Technical Colleges, and Universities</p>
        </div>
        <Button onClick={() => handleOpenForm()} className="action-bg font-bold text-xs px-4">
          <Plus className="h-4 w-4 mr-1.5" /> Add Institution
        </Button>
      </div>

      {institutions.length === 0 ? (
        <EmptyState title="No institutions published" description="Add universities, high schools or TVET study guides above." />
      ) : (
        <div className="surface border bg-card rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b bg-slate-50 text-muted-foreground font-bold uppercase tracking-wider">
                <th className="p-4">Institution Name</th>
                <th className="p-4">Location</th>
                <th className="p-4">Category</th>
                <th className="p-4">Status</th>
                <th className="p-4">Estimated Fees</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {institutions.map((i) => (
                <tr key={i.id} className="border-b hover:bg-slate-50/50 transition-colors">
                  <td className="p-4">
                    <p className="font-bold text-slate-800">{i.name}</p>
                    {i.website && <p className="text-[10px] text-blue-500">{i.website}</p>}
                  </td>
                  <td className="p-4">
                    <span className="text-slate-700">{i.location}</span>
                  </td>
                  <td className="p-4">
                    <Badge variant="secondary" className="text-[10px] font-bold uppercase">
                      {i.category}
                    </Badge>
                  </td>
                  <td className="p-4">
                    <Badge className={i.published ? "bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-50" : "bg-slate-100 text-slate-700 hover:bg-slate-100"}>
                      {i.published ? "published" : "draft"}
                    </Badge>
                  </td>
                  <td className="p-4 font-semibold text-slate-700">
                    {i.fees || "Contact Admin"}
                  </td>
                  <td className="p-4 text-right space-x-2">
                    {!i.published ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs font-semibold text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
                        onClick={async () => {
                          const updated = { ...i, published: true };
                          await saveInst(updated);
                          toast.success(`"${i.name}" successfully published.`);
                        }}
                      >
                        Publish
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                        onClick={async () => {
                          const updated = { ...i, published: false };
                          await saveInst(updated);
                          toast.warning(`"${i.name}" reverted to draft mode.`);
                        }}
                      >
                        Unpublish
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600 hover:text-slate-900" onClick={() => handleOpenForm(i)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-rose-600 hover:text-rose-950"
                      onClick={() => {
                        if (confirm(`Delete "${i.name}"?`)) {
                          deleteInst(i.id);
                          toast.success("Institution removed.");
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

      {/* dialog details */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold text-[#0F172A]">
              {activeInst ? "Edit Educational Institution" : "Add Educational Institution"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configure course descriptions, requirements, location indexes, fees and website URL references.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="i-name" className="font-bold">Institution Name *</Label>
                <Input id="i-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ashesi University" className="h-10 text-xs" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="i-loc" className="font-bold">Location *</Label>
                <Input id="i-loc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Berekuso, Ghana" className="h-10 text-xs" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="i-cat" className="font-bold">Category</Label>
                <select id="i-cat" value={category} onChange={(e: any) => setCategory(e.target.value)} className="w-full h-10 px-3 border rounded-md bg-background">
                  <option value="SHS">SHS</option>
                  <option value="TVET">TVET</option>
                  <option value="Technical University">Technical University</option>
                  <option value="University">University</option>
                  <option value="Apprenticeship">Apprenticeship</option>
                  <option value="Training Programs">Training Programs</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="i-fees" className="font-bold">Estimated Cost / Fees</Label>
                <Input id="i-fees" value={fees} onChange={(e) => setFees(e.target.value)} placeholder="e.g. GHS 12,000 / semester" className="h-10 text-xs" />
              </div>

              <div className="space-y-1">
                <Label htmlFor="i-web" className="font-bold">Official Website URL</Label>
                <Input id="i-web" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="e.g. https://www.ashesi.edu.gh" className="h-10 text-xs" />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="i-desc" className="font-bold">Campus Description</Label>
              <Textarea id="i-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell learners about the institution resources..." className="min-h-[60px]" />
            </div>

            <div className="space-y-1">
              <Label htmlFor="i-prog" className="font-bold">Available Programs & Modules</Label>
              <Textarea id="i-prog" value={programs} onChange={(e) => setPrograms(e.target.value)} placeholder="BSc Computer Science, Mechanical Engineering..." className="min-h-[60px]" />
            </div>

            <div className="space-y-1">
              <Label htmlFor="i-req" className="font-bold">Entry Requirements</Label>
              <Textarea id="i-req" value={requirements} onChange={(e) => setRequirements(e.target.value)} placeholder="WASSCE Core C6 or above, English proficiency..." className="min-h-[60px]" />
            </div>

            <Button type="submit" className="action-bg w-full font-bold py-2.5 mt-4 text-xs">
              {activeInst ? "Save Revised Record" : "Publish Institution to Catalog"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
