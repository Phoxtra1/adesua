import { useState } from "react";
import { useApp, uid, now } from "@/lib/store";
import { AdminLayout } from "./AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Trash2,
  Edit,
  Plus,
  Upload,
  Image as ImageIcon,
  Landmark,
  Sparkles,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  GitCompare,
  ExternalLink,
  Copy,
  Check,
  RotateCcw,
  AlertTriangle,
  Globe,
  Building,
  GraduationCap
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import type { InstitutionIntelRecord, DetectionType, IntelStatus, Institution } from "@/lib/types";

export default function AdminInstitutions() {
  const institutions = useApp((s) => s.institutions);
  const saveInst = useApp((s) => s.saveInstitution);
  const deleteInst = useApp((s) => s.removeInstitution);

  // Institution Intel store hooks
  const institutionIntelRecords = useApp((s) => s.institutionIntel);
  const runDipaScan = useApp((s) => s.runDipaInstitutionIntelScan);
  const updateIntelStatus = useApp((s) => s.updateInstitutionIntelStatus);
  const removeIntelRecord = useApp((s) => s.removeInstitutionIntel);
  const createFromIntel = useApp((s) => s.createInstitutionFromIntel);
  const applyUpdateFromIntel = useApp((s) => s.applyIntelUpdateToInstitution);

  // Workspace Mode: Catalog vs Dipa Intel
  const [activeTab, setActiveTab] = useState<"catalog" | "intel">("catalog");

  // Form states for manual institution creation/editing
  const [open, setOpen] = useState(false);
  const [activeInst, setActiveInst] = useState<any>(null);

  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState<any>("SHS");
  const [cover, setCover] = useState("");
  const [requirements, setRequirements] = useState("");
  const [programs, setPrograms] = useState("");
  const [website, setWebsite] = useState("");
  const [description, setDescription] = useState("");
  const [fees, setFees] = useState("");

  // Dipa Scan & Intel states
  const [scanning, setScanning] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  // Intel Review Modal State
  const [activeIntel, setActiveIntel] = useState<InstitutionIntelRecord | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");

  const handleOpenForm = (i: any = null) => {
    if (i) {
      setActiveInst(i);
      setName(i.name || "");
      setLocation(i.location || "");
      setCategory(i.category || "SHS");
      setCover(i.cover || "");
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
      setCover("");
      setRequirements("");
      setPrograms("");
      setWebsite("");
      setDescription("");
      setFees("");
    }
    setOpen(true);
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image file size should be less than 5MB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (evt) => {
        if (evt.target?.result) {
          setCover(evt.target.result as string);
          toast.success("Cover image uploaded successfully!");
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !location.trim()) {
      toast.error("Name and Location are required.");
      return;
    }

    const payload: Institution = {
      id: activeInst ? activeInst.id : uid(),
      name,
      location,
      category,
      cover,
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
      toast.success(`Institution ${activeInst ? "updated" : "saved"} successfully! Live on user catalog.`);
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

  // Intel Actions
  const handleRunScan = async () => {
    setScanning(true);
    try {
      const res = await runDipaScan();
      if (res.addedCount > 0) {
        toast.success(`Dipa scanned ${res.totalScanned} official registries: Discovered ${res.addedCount} institution opportunities!`);
      } else {
        toast.info(`Dipa scanned ${res.totalScanned} registries. All active institution intelligence records are up to date.`);
      }
    } catch (err) {
      toast.error("Dipa scan encountered a transient error.");
    } finally {
      setScanning(false);
    }
  };

  const formatInstIntelToText = (rec: InstitutionIntelRecord) => {
    return `INSTITUTION DISCOVERY: ${rec.institutionName}
Location: ${rec.location}
Category: ${rec.category}
Estimated Fees: ${rec.estimatedCost}
Official Website: ${rec.officialWebsiteUrl}
Cover Image URL: ${rec.coverImage || "N/A"}

CAMPUS DESCRIPTION:
${rec.campusDescription}

AVAILABLE PROGRAMS & MODULES:
${rec.availablePrograms}

ENTRY ADMISSION REQUIREMENTS:
${rec.entryRequirements}`;
  };

  const handleCopyDetails = (record: InstitutionIntelRecord) => {
    try {
      const textToCopy = formatInstIntelToText(record);
      navigator.clipboard.writeText(textToCopy);
      toast.success("Institution details copied to clipboard!");
    } catch (err) {
      toast.error("Could not copy to clipboard.");
    }
  };

  const handleOpenReview = (record: InstitutionIntelRecord) => {
    setActiveIntel(record);
    setAdminNotes(record.reviewNotes || "");
    setReviewModalOpen(true);
  };

  const handleUpdateStatus = async (recordId: string, status: IntelStatus) => {
    try {
      await updateIntelStatus(recordId, status, adminNotes);
      toast.success(`Institution intelligence status updated to ${status.replace("_", " ")}`);
      setReviewModalOpen(false);
    } catch (err) {
      toast.error("Could not update status.");
    }
  };

  const handleRemoveIntel = async (recordId: string) => {
    try {
      await removeIntelRecord(recordId);
      toast.success("Institution intelligence record removed.");
      setReviewModalOpen(false);
    } catch (err) {
      toast.error("Could not remove record.");
    }
  };

  const handleApproveAndPublish = async (record: InstitutionIntelRecord) => {
    try {
      const newInst = await createFromIntel(record.id);
      if (newInst) {
        toast.success(`Approved & Published! "${newInst.name}" is now live on the learner Institution catalog.`);
        setReviewModalOpen(false);
      }
    } catch (err) {
      toast.error("Failed to approve and publish institution.");
    }
  };

  const handleApplyUpdate = async (record: InstitutionIntelRecord) => {
    try {
      const updated = await applyUpdateFromIntel(record.id);
      if (updated) {
        toast.success(`Updated existing institution "${updated.name}" with verified intelligence!`);
        setReviewModalOpen(false);
      }
    } catch (err) {
      toast.error("Failed to apply update to existing institution.");
    }
  };

  // Filter Intel records
  const filteredIntel = institutionIntelRecords.filter((rec) => {
    const matchesSearch =
      !searchTerm ||
      rec.institutionName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.campusDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.availablePrograms.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = selectedType === "ALL" || rec.detectionType === selectedType;
    const matchesStatus = selectedStatus === "ALL" || rec.status === selectedStatus;

    return matchesSearch && matchesType && matchesStatus;
  });

  const pendingIntelCount = institutionIntelRecords.filter((r) => r.status === "PENDING_REVIEW").length;

  const getDetectionBadge = (type: DetectionType) => {
    switch (type) {
      case "NEW":
        return (
          <Badge className="bg-emerald-500/10 text-emerald-700 border-emerald-300 flex items-center gap-1 text-[10px]">
            <Plus className="h-3 w-3" /> NEW DISCOVERY
          </Badge>
        );
      case "UPDATE":
        return (
          <Badge className="bg-amber-500/10 text-amber-700 border-amber-300 flex items-center gap-1 text-[10px]">
            <GitCompare className="h-3 w-3" /> UPDATE DETECTED
          </Badge>
        );
      case "REVIEW":
        return (
          <Badge className="bg-blue-500/10 text-blue-700 border-blue-300 flex items-center gap-1 text-[10px]">
            <AlertTriangle className="h-3 w-3" /> REQUIRES REVIEW
          </Badge>
        );
      default:
        return null;
    }
  };

  const getIntelStatusBadge = (status: IntelStatus) => {
    switch (status) {
      case "PENDING_REVIEW":
        return <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200 text-[10px]">Pending Review</Badge>;
      case "APPROVED":
        return <Badge variant="outline" className="bg-emerald-50 text-emerald-800 border-emerald-200 text-[10px]">Approved</Badge>;
      case "REJECTED":
        return <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-200 text-[10px]">Rejected</Badge>;
      case "REVIEW_LATER":
        return <Badge variant="outline" className="bg-indigo-50 text-indigo-800 border-indigo-200 text-[10px]">Saved for Later</Badge>;
      case "ACTIONED":
        return <Badge variant="outline" className="bg-teal-50 text-teal-800 border-teal-200 font-bold text-[10px]">Published to Catalog</Badge>;
    }
  };

  return (
    <AdminLayout activeKey="institutions">
      {/* Header Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A] flex items-center gap-2">
            <Landmark className="h-6 w-6 text-[#5B3E96]" /> Institutions & Intel System
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Manage SHS, TVET, Technical Universities & Degree Colleges, discover accredited institutions via Dipa, and publish directly to the learner catalog.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={handleRunScan}
            disabled={scanning}
            className="bg-[#5B3E96] hover:bg-[#4a327d] text-white font-bold text-xs px-4 h-10 shadow-sm"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${scanning ? "animate-spin" : ""}`} />
            {scanning ? "Dipa Searching Registries..." : "Run Dipa Institution Search"}
          </Button>

          <Button onClick={() => handleOpenForm()} className="action-bg font-bold text-xs px-4 h-10">
            <Plus className="h-4 w-4 mr-1.5" /> Manual Add Institution
          </Button>
        </div>
      </div>

      {/* View Selector Tabs */}
      <div className="mb-6 flex items-center gap-2 border-b">
        <button
          onClick={() => setActiveTab("catalog")}
          className={`pb-3 px-4 text-xs font-bold transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === "catalog"
              ? "border-[#5B3E96] text-[#5B3E96]"
              : "border-transparent text-muted-foreground hover:text-slate-900"
          }`}
        >
          <Landmark className="h-4 w-4" /> Published Catalog ({institutions.length})
        </button>

        <button
          onClick={() => setActiveTab("intel")}
          className={`pb-3 px-4 text-xs font-bold transition-colors border-b-2 flex items-center gap-2 relative ${
            activeTab === "intel"
              ? "border-[#5B3E96] text-[#5B3E96]"
              : "border-transparent text-muted-foreground hover:text-slate-900"
          }`}
        >
          <Sparkles className="h-4 w-4 text-[#5B3E96]" /> Institution Intel (Dipa Discoveries)
          {pendingIntelCount > 0 && (
            <span className="ml-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] text-white font-bold">
              {pendingIntelCount}
            </span>
          )}
        </button>
      </div>

      {/* Tab 1: Catalog */}
      {activeTab === "catalog" && (
        <>
          {institutions.length === 0 ? (
            <EmptyState title="No institutions published" description="Add educational institutions manually or approve discoveries from Institution Intel." />
          ) : (
            <div className="surface border bg-card rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b bg-slate-50 text-muted-foreground font-bold uppercase tracking-wider">
                    <th className="p-4">Institution</th>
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
                        <div className="flex items-center gap-3">
                          {i.cover ? (
                            <img src={i.cover} alt={i.name} className="h-9 w-9 rounded-lg object-cover shrink-0 border" />
                          ) : (
                            <div className="h-9 w-9 rounded-lg bg-purple-50 text-[#5B3E96] flex items-center justify-center font-bold shrink-0">
                              {i.name.substring(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-slate-800">{i.name}</p>
                            {i.website && (
                              <a href={i.website} target="_blank" rel="noreferrer" className="text-[10px] text-blue-600 hover:underline flex items-center gap-0.5">
                                {i.website} <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                          </div>
                        </div>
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
                            onClick={() => setInstPublished(i, true)}
                          >
                            Publish
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                            onClick={() => setInstPublished(i, false)}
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
        </>
      )}

      {/* Tab 2: Dipa Discoveries */}
      {activeTab === "intel" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 surface rounded-2xl border bg-card p-4 shadow-sm">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Filter discoveries by institution, location, programs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 text-xs h-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="h-9 px-3 border rounded-md bg-background text-xs"
              >
                <option value="ALL">All Discovery Types</option>
                <option value="NEW">NEW Discovery</option>
                <option value="UPDATE">UPDATE Detected</option>
                <option value="REVIEW">Requires Review</option>
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="h-9 px-3 border rounded-md bg-background text-xs"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING_REVIEW">Pending Review</option>
                <option value="APPROVED">Approved</option>
                <option value="REVIEW_LATER">Saved for Later</option>
                <option value="REJECTED">Rejected</option>
                <option value="ACTIONED">Published to Catalog</option>
              </select>
            </div>
          </div>

          {filteredIntel.length === 0 ? (
            <EmptyState
              title="No Dipa institution discoveries match your filter"
              description="Click 'Run Dipa Institution Search' to discover quality institutions."
            />
          ) : (
            <div className="space-y-4">
              {filteredIntel.map((record) => {
                const matchedExisting = record.existingInstitutionId
                  ? institutions.find((i) => i.id === record.existingInstitutionId)
                  : null;

                return (
                  <div key={record.id} className="surface rounded-2xl border bg-card p-5 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-4">
                        {record.coverImage ? (
                          <img src={record.coverImage} alt={record.institutionName} className="h-16 w-20 rounded-xl object-cover border shrink-0" />
                        ) : (
                          <div className="h-16 w-20 rounded-xl bg-purple-50 text-[#5B3E96] flex items-center justify-center font-bold text-lg shrink-0 border border-purple-100">
                            {record.institutionName.substring(0, 2).toUpperCase()}
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {getDetectionBadge(record.detectionType)}
                            {getIntelStatusBadge(record.status)}
                            <Badge variant="outline" className="bg-purple-50 text-[#5B3E96] border-purple-200 text-[10px] font-bold uppercase">
                              {record.category}
                            </Badge>
                          </div>

                          <h3 className="text-base font-bold text-slate-900">{record.institutionName}</h3>

                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Building className="h-3.5 w-3.5 text-slate-500" /> Location: <span className="font-semibold text-slate-700">{record.location}</span>
                          </p>
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopyDetails(record)}
                        className="text-xs font-bold text-[#5B3E96] border-purple-200 bg-purple-50 hover:bg-purple-100"
                      >
                        <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy Details
                      </Button>
                    </div>

                    {/* Substantive summary */}
                    <div className="bg-slate-50 p-4 rounded-xl border space-y-2 text-xs">
                      <p className="text-slate-800 leading-relaxed font-normal">
                        <span className="font-bold text-slate-900">Campus Description: </span>
                        {record.campusDescription}
                      </p>

                      <div className="grid gap-3 sm:grid-cols-3 pt-2 border-t border-slate-200 text-[11px]">
                        <div>
                          <span className="text-muted-foreground font-semibold flex items-center gap-1">
                            Estimated Fees:
                          </span>
                          <p className="font-bold text-slate-800 mt-0.5">{record.estimatedCost}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground font-semibold flex items-center gap-1">
                            Official Portal:
                          </span>
                          <a href={record.officialWebsiteUrl} target="_blank" rel="noreferrer" className="font-bold text-blue-600 hover:underline flex items-center gap-0.5 mt-0.5 truncate">
                            {record.officialWebsiteUrl} <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        </div>
                        <div>
                          <span className="text-muted-foreground font-semibold flex items-center gap-1">
                            Available Programs:
                          </span>
                          <p className="font-semibold text-slate-800 mt-0.5 line-clamp-2">{record.availablePrograms}</p>
                        </div>
                      </div>
                    </div>

                    {/* Action buttons bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenReview(record)}
                        className="text-xs font-bold text-slate-700"
                      >
                        Inspect Full Institution Intelligence
                      </Button>

                      <div className="flex flex-wrap items-center gap-2">
                        {record.status !== "ACTIONED" && (
                          <>
                            {record.detectionType === "NEW" && (
                              <Button
                                size="sm"
                                onClick={() => handleApproveAndPublish(record)}
                                className="text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                              >
                                <Check className="h-3.5 w-3.5 mr-1" /> Approve & Publish to Catalog
                              </Button>
                            )}

                            {record.detectionType === "UPDATE" && matchedExisting && (
                              <Button
                                size="sm"
                                onClick={() => handleApplyUpdate(record)}
                                className="text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white"
                              >
                                <GitCompare className="h-3.5 w-3.5 mr-1" /> Enhance Existing Catalog Entry
                              </Button>
                            )}

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleUpdateStatus(record.id, "REVIEW_LATER")}
                              className="text-xs text-indigo-700 bg-indigo-50 border-indigo-200"
                            >
                              Save for Later
                            </Button>

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleUpdateStatus(record.id, "REJECTED")}
                              className="text-xs text-rose-700"
                            >
                              Reject
                            </Button>

                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleRemoveIntel(record.id)}
                              className="text-xs text-slate-500 hover:text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5 mr-1" /> Remove
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Dialog for Manual Add / Edit Institution */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold text-[#0F172A]">
              {activeInst ? "Edit Educational Institution" : "Add Educational Institution"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configure course descriptions, requirements, location indexes, cover image, fees and website URL references.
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
                <select id="i-cat" value={category} onChange={(e: any) => setCategory(e.target.value)} className="w-full h-10 px-3 border rounded-md bg-background text-xs font-semibold">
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
                <Input id="i-web" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://www.ashesi.edu.gh" className="h-10 text-xs" />
              </div>
            </div>

            <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
              <Label className="font-bold text-slate-800 flex items-center gap-1.5">
                <ImageIcon className="h-4 w-4 text-[#5B3E96]" /> Cover Image Upload (Optional)
              </Label>
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <input
                    type="file"
                    id="i-cover-upload"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                  <label
                    htmlFor="i-cover-upload"
                    className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border bg-card text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors shadow-sm"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#5B3E96]" /> Upload Image File
                  </label>
                </div>
                <span className="text-[11px] text-muted-foreground font-medium">or enter URL:</span>
              </div>
              <Input
                value={cover}
                onChange={(e) => setCover(e.target.value)}
                placeholder="https://example.com/cover-image.jpg"
                className="h-9 text-xs bg-background"
              />
              {cover && (
                <div className="mt-2 relative h-24 w-full overflow-hidden rounded-lg border bg-card">
                  <img src={cover} alt="Cover preview" className="h-full w-full object-cover" />
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="absolute top-2 right-2 h-6 text-[10px] px-2"
                    onClick={() => setCover("")}
                  >
                    Remove
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-1">
              <Label htmlFor="i-desc" className="font-bold">Campus Description</Label>
              <Textarea id="i-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Campus details..." className="min-h-[60px]" />
            </div>

            <div className="space-y-1">
              <Label htmlFor="i-prog" className="font-bold">Available Programs & Modules</Label>
              <Textarea id="i-prog" value={programs} onChange={(e) => setPrograms(e.target.value)} placeholder="BSc Computer Science..." className="min-h-[60px]" />
            </div>

            <div className="space-y-1">
              <Label htmlFor="i-req" className="font-bold">Entry Requirements</Label>
              <Textarea id="i-req" value={requirements} onChange={(e) => setRequirements(e.target.value)} placeholder="WASSCE Core C6 or above..." className="min-h-[60px]" />
            </div>

            <Button type="submit" className="action-bg w-full font-bold py-2.5 mt-4 text-xs">
              {activeInst ? "Save Revised Record" : "Publish Institution to Catalog"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Review Modal Dialog for Institution Intel */}
      {activeIntel && (
        <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1">
                {getDetectionBadge(activeIntel.detectionType)}
                {getIntelStatusBadge(activeIntel.status)}
              </div>
              <DialogTitle className="font-serif text-lg font-bold text-slate-900">
                {activeIntel.institutionName}
              </DialogTitle>
              <DialogDescription className="text-xs">
                Location: {activeIntel.location} | Category: {activeIntel.category}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 text-xs">
              <div className="flex justify-end">
                <Button
                  size="sm"
                  onClick={() => handleCopyDetails(activeIntel)}
                  className="bg-[#5B3E96] text-white text-xs font-bold"
                >
                  <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy Institution Details
                </Button>
              </div>

              {activeIntel.coverImage && (
                <div className="h-44 w-full rounded-xl overflow-hidden border">
                  <img src={activeIntel.coverImage} alt={activeIntel.institutionName} className="h-full w-full object-cover" />
                </div>
              )}

              <div className="bg-slate-50 p-4 rounded-xl border space-y-2">
                <span className="font-bold text-slate-800">Campus Description:</span>
                <p className="text-slate-700 leading-relaxed">{activeIntel.campusDescription}</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 bg-slate-50 p-4 rounded-xl border">
                <div>
                  <span className="font-bold text-slate-700">Estimated Tuition & Fees:</span>
                  <p className="text-slate-900 font-bold">{activeIntel.estimatedCost}</p>
                </div>
                <div>
                  <span className="font-bold text-slate-700">Official Website URL:</span>
                  <a href={activeIntel.officialWebsiteUrl} target="_blank" rel="noreferrer" className="text-blue-600 font-bold hover:underline flex items-center gap-1 mt-0.5">
                    {activeIntel.officialWebsiteUrl} <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-800">Available Programs & Modules:</span>
                <p className="bg-slate-50 p-3 rounded-lg border text-slate-700">{activeIntel.availablePrograms}</p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-800">Entry Admission Requirements:</span>
                <p className="bg-slate-50 p-3 rounded-lg border text-slate-700">{activeIntel.entryRequirements}</p>
              </div>

              <div className="space-y-1.5 pt-2 border-t">
                <label htmlFor="admin-notes-inst" className="font-bold text-slate-800">
                  Administrator Notes
                </label>
                <Textarea
                  id="admin-notes-inst"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Record internal notes..."
                  className="min-h-[60px] text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleUpdateStatus(activeIntel.id, "REJECTED")}
                  className="text-xs text-rose-700"
                >
                  Reject
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleUpdateStatus(activeIntel.id, "REVIEW_LATER")}
                  className="text-xs text-indigo-700"
                >
                  Save for Later
                </Button>

                {activeIntel.detectionType === "NEW" && (
                  <Button
                    size="sm"
                    onClick={() => handleApproveAndPublish(activeIntel)}
                    className="text-xs font-bold bg-emerald-600 text-white"
                  >
                    Approve & Publish to Catalog
                  </Button>
                )}

                {activeIntel.detectionType === "UPDATE" && (
                  <Button
                    size="sm"
                    onClick={() => handleApplyUpdate(activeIntel)}
                    className="text-xs font-bold bg-amber-600 text-white"
                  >
                    Enhance Existing Catalog Entry
                  </Button>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </AdminLayout>
  );
}
