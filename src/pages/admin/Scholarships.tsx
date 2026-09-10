import { useState } from "react";
import { useApp, uid, now } from "@/lib/store";
import { AdminLayout } from "./AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Trash2,
  Edit,
  Plus,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  GitCompare,
  ArrowRight,
  Globe,
  Building,
  GraduationCap,
  Calendar,
  ExternalLink,
  Copy,
  Check,
  RotateCcw,
  AlertTriangle,
  Clock
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import { getScholarshipStatus, formatUniversalDate, formatIntelRecordToCopyableText } from "@/lib/scholarshipUtils";
import type { ScholarshipIntelRecord, DetectionType, IntelStatus, Scholarship } from "@/lib/types";

export default function AdminScholarships() {
  const rawSchol = useApp((s) => s.scholarships);
  const scholarships = Array.isArray(rawSchol) ? rawSchol : [];
  const saveSchol = useApp((s) => s.saveScholarship);
  const deleteSchol = useApp((s) => s.removeScholarship);

  // Intel store hooks
  const rawIntel = useApp((s) => s.scholarshipIntel);
  const intelRecords = Array.isArray(rawIntel) ? rawIntel : [];
  const runDipaScan = useApp((s) => s.runDipaIntelScan);
  const updateIntelStatus = useApp((s) => s.updateScholarshipIntelStatus);
  const removeIntelRecord = useApp((s) => s.removeScholarshipIntel);
  const createFromIntel = useApp((s) => s.createScholarshipFromIntel);
  const applyUpdateFromIntel = useApp((s) => s.applyIntelUpdateToScholarship);

  // Workspace Mode: Catalog vs Dipa Intel
  const [activeTab, setActiveTab] = useState<"catalog" | "intel">("catalog");

  // Form states for manual scholarship creation/editing
  const [open, setOpen] = useState(false);
  const [activeSchol, setActiveSchol] = useState<any>(null);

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

  // Dipa Scan & Intel states
  const [scanning, setScanning] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  // Intel Review Modal State
  const [activeIntel, setActiveIntel] = useState<ScholarshipIntelRecord | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");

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

    const payload: Scholarship = {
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
      toast.success(`Scholarship ${activeSchol ? "updated" : "published"} successfully! Available on learner catalog.`);
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save this scholarship.");
    }
  };

  const setScholPublished = async (s: any, published: boolean) => {
    try {
      await saveSchol({ ...s, published });
      if (published) toast.success(`"${s.name}" published directly to user catalog.`);
      else toast.warning(`"${s.name}" retracted to draft mode.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update this scholarship.");
    }
  };

  // Intel Actions
  const handleRunScan = async () => {
    setScanning(true);
    try {
      const res = await runDipaScan();
      if (res.quotaReached) {
        toast.warning("Weekly quota exhausted: You have reached the limit of 10 scholarship discoveries for this week.");
      } else if (res.addedCount > 0) {
        toast.success(`Dipa scanned ${res.totalScanned} sources: Discovered ${res.addedCount} new scholarship updates!`);
      } else if (res.noNewItems) {
        toast.info("No new items found: All discovered scholarships in the scan pool have already been ingested or suppressed.");
      } else {
        toast.info(`Dipa scanned ${res.totalScanned} sources. All active intelligence records are up to date.`);
      }
    } catch (err) {
      toast.error("Dipa scan encountered a transient error.");
    } finally {
      setScanning(false);
    }
  };

  const handleCopyDetails = (record: ScholarshipIntelRecord) => {
    try {
      const textToCopy = formatIntelRecordToCopyableText(record);
      navigator.clipboard.writeText(textToCopy);
      toast.success("Scholarship details copied to clipboard!");
    } catch (err) {
      toast.error("Could not copy to clipboard.");
    }
  };

  const handleOpenReview = (record: ScholarshipIntelRecord) => {
    setActiveIntel(record);
    setAdminNotes(record.reviewNotes || "");
    setReviewModalOpen(true);
  };

  const handleUpdateStatus = async (recordId: string, status: IntelStatus) => {
    try {
      await updateIntelStatus(recordId, status, adminNotes);
      toast.success(`Intelligence record status updated to ${status.replace("_", " ")}`);
      setReviewModalOpen(false);
    } catch (err) {
      toast.error("Could not update status.");
    }
  };

  // Deletion modal state
  const [pendingDeleteSchol, setPendingDeleteSchol] = useState<Scholarship | null>(null);
  const [deletingSchol, setDeletingSchol] = useState(false);

  const handleConfirmDeleteSchol = async () => {
    if (!pendingDeleteSchol) return;
    setDeletingSchol(true);
    try {
      await deleteSchol(pendingDeleteSchol.id);
      const matchingIntel = intelRecords.find(
        (rec) => rec.existingScholarshipId === pendingDeleteSchol.id || rec.scholarshipTitle.toLowerCase() === pendingDeleteSchol.name.toLowerCase()
      );
      if (matchingIntel) {
        await removeIntelRecord(matchingIntel.id);
      }
      toast.success(`"${pendingDeleteSchol.name}" permanently removed from published catalog.`);
      setPendingDeleteSchol(null);
    } catch (err: any) {
      toast.error(err?.message || "Could not remove scholarship.");
    } finally {
      setDeletingSchol(false);
    }
  };

  const handleRemoveIntel = async (record: ScholarshipIntelRecord) => {
    try {
      await removeIntelRecord(record.id);
      const matchingSchol = scholarships.find(
        (s) => s.id === record.existingScholarshipId || s.name.toLowerCase() === record.scholarshipTitle.toLowerCase()
      );
      if (matchingSchol) {
        await deleteSchol(matchingSchol.id);
      }
      toast.success(`Removed "${record.scholarshipTitle}" from discovery queue and catalog.`);
      setReviewModalOpen(false);
    } catch (err: any) {
      toast.error(err?.message || "Could not remove record.");
    }
  };

  const handleApproveAndPublish = async (record: ScholarshipIntelRecord) => {
    try {
      const newSchol = await createFromIntel(record.id);
      if (newSchol) {
        toast.success(`Approved & Published! "${newSchol.name}" is now live on the learner scholarship catalog.`);
        setReviewModalOpen(false);
      }
    } catch (err) {
      toast.error("Failed to approve and publish scholarship.");
    }
  };

  const handleApplyUpdate = async (record: ScholarshipIntelRecord) => {
    try {
      const updated = await applyUpdateFromIntel(record.id);
      if (updated) {
        toast.success(`Updated existing scholarship "${updated.name}" with verified intelligence data!`);
        setReviewModalOpen(false);
      }
    } catch (err) {
      toast.error("Failed to apply update to existing scholarship.");
    }
  };

  // Filter Intel records
  const filteredIntel = intelRecords.filter((rec) => {
    const matchesSearch =
      !searchTerm ||
      rec.scholarshipTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.provider.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.institution.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.country.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = selectedType === "ALL" || rec.detectionType === selectedType;
    const matchesStatus = selectedStatus === "ALL" || rec.status === selectedStatus;

    return matchesSearch && matchesType && matchesStatus;
  });

  const pendingIntelCount = intelRecords.filter((r) => r.status === "PENDING_REVIEW").length;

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
      case "CLOSED":
        return (
          <Badge className="bg-rose-500/10 text-rose-700 border-rose-300 flex items-center gap-1 text-[10px]">
            <XCircle className="h-3 w-3" /> CLOSED
          </Badge>
        );
      case "REOPENED":
        return (
          <Badge className="bg-purple-500/10 text-purple-700 border-purple-300 flex items-center gap-1 text-[10px]">
            <RotateCcw className="h-3 w-3" /> REOPENED
          </Badge>
        );
      case "REVIEW":
        return (
          <Badge className="bg-blue-500/10 text-blue-700 border-blue-300 flex items-center gap-1 text-[10px]">
            <AlertTriangle className="h-3 w-3" /> REQUIRES REVIEW
          </Badge>
        );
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
    <AdminLayout activeKey="scholarships">
      {/* Header Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A] flex items-center gap-2">
            <GraduationCap className="h-6 w-6 text-[#5B3E96]" /> Scholarships & Intelligence System
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Manage published grant entries, run Dipa deep searches, and approve verified discoveries directly into the learner catalog.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={handleRunScan}
            disabled={scanning}
            className="bg-[#5B3E96] hover:bg-[#4a327d] text-white font-bold text-xs px-4 h-10 shadow-sm"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${scanning ? "animate-spin" : ""}`} />
            {scanning ? "Dipa Deep Searching..." : "Run Dipa Detection"}
          </Button>

          <Button onClick={() => handleOpenForm()} className="action-bg font-bold text-xs px-4 h-10">
            <Plus className="h-4 w-4 mr-1.5" /> Manual Add Scholarship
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
          <GraduationCap className="h-4 w-4" /> Published Catalog ({scholarships.length})
        </button>

        <button
          onClick={() => setActiveTab("intel")}
          className={`pb-3 px-4 text-xs font-bold transition-colors border-b-2 flex items-center gap-2 relative ${
            activeTab === "intel"
              ? "border-[#5B3E96] text-[#5B3E96]"
              : "border-transparent text-muted-foreground hover:text-slate-900"
          }`}
        >
          <Sparkles className="h-4 w-4 text-[#5B3E96]" /> Scholarship Intel (Dipa Discoveries)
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
          {scholarships.length === 0 ? (
            <EmptyState title="No scholarships cataloged" description="Add partial or fully funded scholarship opportunities or approve discoveries from Scholarship Intel." />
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
                    <th className="p-4">Funding Scope</th>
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
                            onClick={() => setPendingDeleteSchol(s)}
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
        </>
      )}

      {/* Tab 2: Scholarship Intel & Dipa Discoveries */}
      {activeTab === "intel" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 surface rounded-2xl border bg-card p-4 shadow-sm">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Filter discoveries by title, provider, institution, country..."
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
                <option value="CLOSED">CLOSED</option>
                <option value="REOPENED">REOPENED</option>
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
              title="No Dipa discoveries match your filter"
              description="Click 'Run Dipa Detection' to scan official scholarship sources for new opportunities."
            />
          ) : (
            <div className="space-y-4">
              {filteredIntel.map((record) => {
                const dateStatus = getScholarshipStatus(record.openingDate, record.applicationDeadline);
                const matchedExisting = record.existingScholarshipId
                  ? scholarships.find((s) => s.id === record.existingScholarshipId)
                  : null;

                return (
                  <div key={record.id} className="surface rounded-2xl border bg-card p-5 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {getDetectionBadge(record.detectionType)}
                          {getIntelStatusBadge(record.status)}
                          <Badge variant="outline" className={dateStatus.badgeClass}>
                            {dateStatus.label}
                          </Badge>
                        </div>

                        <h3 className="text-base font-bold text-slate-900">{record.scholarshipTitle}</h3>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span className="font-semibold text-slate-700 flex items-center gap-1">
                            <Building className="h-3.5 w-3.5 text-slate-500" /> {record.provider}
                          </span>
                          <span className="flex items-center gap-1">
                            <GraduationCap className="h-3.5 w-3.5 text-slate-500" /> {record.institution}
                          </span>
                          <span className="flex items-center gap-1">
                            <Globe className="h-3.5 w-3.5 text-slate-500" /> {record.country}
                          </span>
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

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 bg-slate-50/80 rounded-xl p-3 text-xs border">
                      <div>
                        <span className="text-muted-foreground font-semibold">Priority Learner Group:</span>
                        <p className="font-bold text-slate-800 mt-0.5">{record.degreeLevel}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground font-semibold">Funding Scope:</span>
                        <p className="font-bold text-[#5B3E96] mt-0.5">{record.fundingCoverage}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground font-semibold">Application Window:</span>
                        <p className="font-bold text-slate-800 mt-0.5">{dateStatus.label}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground font-semibold">Portal URL:</span>
                        {record.officialApplicationUrl ? (
                          <a
                            href={record.officialApplicationUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-bold text-blue-600 hover:underline flex items-center gap-1 mt-0.5 truncate"
                          >
                            Official Portal <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        ) : (
                          <p className="text-slate-400">N/A</p>
                        )}
                      </div>
                    </div>

                    {record.description && (
                      <p className="text-xs text-slate-700 bg-purple-50/30 p-3 rounded-xl border border-purple-100 leading-relaxed">
                        <span className="font-bold text-slate-900">Publishing-Ready Overview: </span>
                        {record.description}
                      </p>
                    )}

                    {record.changeDetails && record.changeDetails.length > 0 && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 space-y-2">
                        <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                          <GitCompare className="h-4 w-4 text-amber-700" /> Detected Info Changes (Existing vs Discovered)
                        </p>
                        <div className="space-y-2 text-xs">
                          {record.changeDetails.map((change, idx) => (
                            <div key={idx} className="flex flex-wrap items-center gap-2 bg-white/80 p-2 rounded-lg border border-amber-200">
                              <span className="font-bold text-slate-800">{change.label}:</span>
                              <span className="text-slate-500 line-through">{change.previousValue || "Not set"}</span>
                              <ArrowRight className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                              <span className="font-bold text-emerald-700">{change.newValue}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Action buttons bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenReview(record)}
                        className="text-xs font-bold text-slate-700"
                      >
                        Inspect Details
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
                                <Check className="h-3.5 w-3.5 mr-1" /> Approve & Publish Directly to Catalog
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
                          </>
                        )}

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleRemoveIntel(record)}
                          className="text-xs text-slate-500 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1" /> Remove
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Dialog for Manual Add / Edit Scholarship */}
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
              {activeSchol ? "Save Revised Opportunity" : "Publish Scholarship Grant to Catalog"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Review Modal Dialog for Intel */}
      {activeIntel && (
        <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1">
                {getDetectionBadge(activeIntel.detectionType)}
                {getIntelStatusBadge(activeIntel.status)}
              </div>
              <DialogTitle className="font-serif text-lg font-bold text-slate-900">
                {activeIntel.scholarshipTitle}
              </DialogTitle>
              <DialogDescription className="text-xs">
                Official source verification details from {activeIntel.provider}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 text-xs">
              <div className="flex justify-end">
                <Button
                  size="sm"
                  onClick={() => handleCopyDetails(activeIntel)}
                  className="bg-[#5B3E96] text-white text-xs font-bold"
                >
                  <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy Full Details
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 bg-slate-50 p-4 rounded-xl border">
                <div>
                  <span className="font-bold text-slate-700">Provider:</span>
                  <p className="text-slate-900">{activeIntel.provider}</p>
                </div>
                <div>
                  <span className="font-bold text-slate-700">Institution:</span>
                  <p className="text-slate-900">{activeIntel.institution}</p>
                </div>
                <div>
                  <span className="font-bold text-slate-700">Country Scope:</span>
                  <p className="text-slate-900">{activeIntel.country}</p>
                </div>
                <div>
                  <span className="font-bold text-slate-700">Target Learner Group:</span>
                  <p className="text-slate-900">{activeIntel.degreeLevel}</p>
                </div>
              </div>

              {activeIntel.description && (
                <div className="space-y-1">
                  <span className="font-bold text-slate-800">Publishing-Ready Overview:</span>
                  <p className="bg-purple-50/50 p-3 rounded-lg border text-slate-800">{activeIntel.description}</p>
                </div>
              )}

              <div className="space-y-1">
                <span className="font-bold text-slate-800">Academic Programmes / Covered Fields:</span>
                <p className="bg-slate-50 p-3 rounded-lg border text-slate-700">{activeIntel.academicProgrammes}</p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-800">Eligibility Requirements:</span>
                <p className="bg-slate-50 p-3 rounded-lg border text-slate-700">{activeIntel.eligibilityRequirements}</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <span className="font-bold text-slate-700">Official Application Portal:</span>
                  <p className="break-all font-mono text-[11px] text-blue-600">{activeIntel.officialApplicationUrl}</p>
                </div>
                <div className="space-y-1">
                  <span className="font-bold text-slate-700">Source Verification Page:</span>
                  <p className="break-all font-mono text-[11px] text-blue-600">{activeIntel.sourceUrl}</p>
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t">
                <label htmlFor="admin-notes-dlg" className="font-bold text-slate-800">
                  Administrator Notes
                </label>
                <Textarea
                  id="admin-notes-dlg"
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

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleRemoveIntel(activeIntel)}
                  className="text-xs text-slate-500 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" /> Remove Discovery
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

      {/* Confirmation Modal for Permanent Catalog Deletion */}
      <AlertDialog open={!!pendingDeleteSchol} onOpenChange={(open) => !open && setPendingDeleteSchol(null)}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif text-lg font-bold text-slate-900">
              Remove "{pendingDeleteSchol?.name}"?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-slate-600 leading-relaxed">
              This action will permanently delete this scholarship grant from the published catalog, purge it from Appwrite and Supabase databases, and un-link any associated discovery queue items.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="pt-2">
            <AlertDialogCancel disabled={deletingSchol} className="text-xs font-semibold">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deletingSchol}
              onClick={(e) => {
                e.preventDefault();
                handleConfirmDeleteSchol();
              }}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5"
            >
              {deletingSchol ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
              {deletingSchol ? "Deleting Grant..." : "Permanently Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
