import { useState } from "react";
import { useApp } from "@/lib/store";
import { AdminLayout } from "./AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Sparkles,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  Plus,
  GitCompare,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  Send,
  Building,
  GraduationCap,
  Calendar,
  Globe,
  Filter,
  Check,
  RotateCcw,
  Copy
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import { useNavigate } from "react-router-dom";
import type { ScholarshipIntelRecord, DetectionType, IntelStatus } from "@/lib/types";
import { getScholarshipStatus, formatIntelRecordToCopyableText } from "@/lib/scholarshipUtils";

export default function AdminScholarshipsIntel() {
  const navigate = useNavigate();
  const intelRecords = useApp((s) => s.scholarshipIntel);
  const scholarships = useApp((s) => s.scholarships);
  const runDipaScan = useApp((s) => s.runDipaIntelScan);
  const updateIntelStatus = useApp((s) => s.updateScholarshipIntelStatus);
  const removeIntelRecord = useApp((s) => s.removeScholarshipIntel);
  const createFromIntel = useApp((s) => s.createScholarshipFromIntel);
  const applyUpdateFromIntel = useApp((s) => s.applyIntelUpdateToScholarship);

  const [scanning, setScanning] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedTargetGroup, setSelectedTargetGroup] = useState<string>("ALL");
  const [ghanaOnly, setGhanaOnly] = useState(false);

  // Review Modal State
  const [activeIntel, setActiveIntel] = useState<ScholarshipIntelRecord | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");

  const handleRunScan = async () => {
    setScanning(true);
    try {
      const res = await runDipaScan();
      if (res.addedCount > 0) {
        toast.success(`Dipa scanned ${res.totalScanned} official sources: Discovered ${res.addedCount} new intelligence updates!`);
      } else {
        toast.info(`Dipa scanned ${res.totalScanned} official sources. All active intelligence records are up to date.`);
      }
    } catch (err) {
      toast.error("Dipa background scan encountered a transient error.");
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
      toast.success(`Intelligence record marked as ${status.replace("_", " ")}`);
      setReviewModalOpen(false);
    } catch (err) {
      toast.error("Could not update status.");
    }
  };

  const handleRemoveIntelRecord = async (recordId: string) => {
    try {
      await removeIntelRecord(recordId);
      toast.success("Intelligence item removed from Scholarship Intel list.");
      setReviewModalOpen(false);
    } catch (err) {
      toast.error("Could not remove item.");
    }
  };

  const handleCreateScholarship = async (record: ScholarshipIntelRecord) => {
    try {
      const newSchol = await createFromIntel(record.id);
      if (newSchol) {
        toast.success(`Scholarship approved & published directly to Scholarship Catalog!`);
        setReviewModalOpen(false);
      }
    } catch (err) {
      toast.error("Failed to create scholarship from intelligence data.");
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

  // Filter records
  const filteredRecords = intelRecords.filter((rec) => {
    const matchesSearch =
      !searchTerm ||
      rec.scholarshipTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.provider.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.institution.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.country.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.academicProgrammes.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = selectedType === "ALL" || rec.detectionType === selectedType;
    const matchesStatus = selectedStatus === "ALL" || rec.status === selectedStatus;

    const matchesGroup =
      selectedTargetGroup === "ALL" ||
      rec.degreeLevel.toLowerCase().includes(selectedTargetGroup.toLowerCase());

    const matchesGhana = !ghanaOnly || rec.isGhanaianOpportunity || rec.country.toLowerCase().includes("ghana");

    return matchesSearch && matchesType && matchesStatus && matchesGroup && matchesGhana;
  });

  // Metrics counts
  const totalCount = intelRecords.length;
  const pendingCount = intelRecords.filter((r) => r.status === "PENDING_REVIEW").length;
  const newCount = intelRecords.filter((r) => r.detectionType === "NEW").length;
  const updateCount = intelRecords.filter((r) => r.detectionType === "UPDATE").length;
  const closedCount = intelRecords.filter((r) => r.detectionType === "CLOSED" || r.detectionType === "REOPENED").length;
  const ghanaCount = intelRecords.filter((r) => r.isGhanaianOpportunity || r.country.toLowerCase().includes("ghana")).length;

  const getDetectionBadge = (type: DetectionType) => {
    switch (type) {
      case "NEW":
        return (
          <Badge className="bg-emerald-500/10 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-1">
            <Plus className="h-3 w-3" /> NEW DISCOVERY
          </Badge>
        );
      case "UPDATE":
        return (
          <Badge className="bg-amber-500/10 text-amber-700 border-amber-300 dark:bg-amber-950 dark:text-amber-300 flex items-center gap-1">
            <GitCompare className="h-3 w-3" /> UPDATE DETECTED
          </Badge>
        );
      case "CLOSED":
        return (
          <Badge className="bg-rose-500/10 text-rose-700 border-rose-300 dark:bg-rose-950 dark:text-rose-300 flex items-center gap-1">
            <XCircle className="h-3 w-3" /> CLOSED
          </Badge>
        );
      case "REOPENED":
        return (
          <Badge className="bg-purple-500/10 text-purple-700 border-purple-300 dark:bg-purple-950 dark:text-purple-300 flex items-center gap-1">
            <RotateCcw className="h-3 w-3" /> REOPENED
          </Badge>
        );
      case "REVIEW":
        return (
          <Badge className="bg-blue-500/10 text-blue-700 border-blue-300 dark:bg-blue-950 dark:text-blue-300 flex items-center gap-1">
            <AlertTriangle className="h-3 w-3" /> REQUIRES REVIEW
          </Badge>
        );
    }
  };

  const getStatusBadge = (status: IntelStatus) => {
    switch (status) {
      case "PENDING_REVIEW":
        return <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200">Pending Review</Badge>;
      case "APPROVED":
        return <Badge variant="outline" className="bg-emerald-50 text-emerald-800 border-emerald-200">Approved</Badge>;
      case "REJECTED":
        return <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-200">Rejected</Badge>;
      case "REVIEW_LATER":
        return <Badge variant="outline" className="bg-indigo-50 text-indigo-800 border-indigo-200">Review Later</Badge>;
      case "ACTIONED":
        return <Badge variant="outline" className="bg-teal-50 text-teal-800 border-teal-200 font-bold">Published</Badge>;
    }
  };

  const formatDate = (isoStr?: string) => {
    if (!isoStr) return "N/A";
    try {
      return new Date(isoStr).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <AdminLayout activeKey="scholarship-intel">
      {/* Clean Header Banner (Notice Banners & Descriptions Removed Per Request) */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#5B3E96] to-indigo-600 text-white shadow-md">
            <Sparkles className="h-5 w-5" />
          </div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">Scholarship Intel</h1>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={handleRunScan}
            disabled={scanning}
            className="bg-[#5B3E96] hover:bg-[#4a327d] text-white font-bold text-xs px-4 h-10 shadow-sm transition-all"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${scanning ? "animate-spin" : ""}`} />
            {scanning ? "Dipa Searching Official Sources..." : "Run Dipa Detection"}
          </Button>
        </div>
      </div>

      {/* Overview Metrics Cards */}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="surface rounded-2xl border bg-card p-4 shadow-sm">
          <p className="text-xs font-semibold text-muted-foreground">Total Discovered</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{totalCount}</p>
        </div>
        <div className="surface rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm">
          <p className="text-xs font-semibold text-amber-800">Pending Review</p>
          <p className="text-2xl font-bold text-amber-900 mt-1">{pendingCount}</p>
        </div>
        <div className="surface rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
          <p className="text-xs font-semibold text-emerald-800">New Discoveries</p>
          <p className="text-2xl font-bold text-emerald-900 mt-1">{newCount}</p>
        </div>
        <div className="surface rounded-2xl border border-blue-200 bg-blue-50/50 p-4 shadow-sm">
          <p className="text-xs font-semibold text-blue-800">Updates Detected</p>
          <p className="text-2xl font-bold text-blue-900 mt-1">{updateCount}</p>
        </div>
        <div className="surface rounded-2xl border border-rose-200 bg-rose-50/50 p-4 shadow-sm">
          <p className="text-xs font-semibold text-rose-800">Closed / Reopened</p>
          <p className="text-2xl font-bold text-rose-900 mt-1">{closedCount}</p>
        </div>
        <div className="surface rounded-2xl border border-purple-200 bg-purple-50/50 p-4 shadow-sm">
          <p className="text-xs font-semibold text-purple-800">Ghana Focus</p>
          <p className="text-2xl font-bold text-purple-900 mt-1">{ghanaCount}</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 surface rounded-2xl border bg-card p-4 shadow-sm">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by scholarship title, provider, institution, country..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 text-xs h-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-lg border">
            <Filter className="h-3.5 w-3.5 text-slate-500" />
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="bg-transparent font-medium text-slate-700 outline-none cursor-pointer"
            >
              <option value="ALL">All Detection Types</option>
              <option value="NEW">NEW (Newly Available)</option>
              <option value="UPDATE">UPDATE (Info Changed)</option>
              <option value="CLOSED">CLOSED</option>
              <option value="REOPENED">REOPENED</option>
              <option value="REVIEW">REVIEW (Verification Needed)</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-lg border">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-transparent font-medium text-slate-700 outline-none cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING_REVIEW">Pending Review</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="REVIEW_LATER">Review Later</option>
              <option value="ACTIONED">Published</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-lg border">
            <select
              value={selectedTargetGroup}
              onChange={(e) => setSelectedTargetGroup(e.target.value)}
              className="bg-transparent font-medium text-slate-700 outline-none cursor-pointer"
            >
              <option value="ALL">All Priority Learner Groups</option>
              <option value="SHS">SHS Students</option>
              <option value="TVET">TVET Students</option>
              <option value="Apprenticeship">Apprenticeships</option>
              <option value="Vocational">Vocational / Training</option>
              <option value="University">University Students</option>
              <option value="Technical University">Technical University</option>
              <option value="Research">Fellowships & Research (Secondary)</option>
            </select>
          </div>

          <button
            onClick={() => setGhanaOnly(!ghanaOnly)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
              ghanaOnly
                ? "bg-purple-100 text-purple-900 border-purple-300"
                : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
            }`}
          >
            🇬🇭 Ghana Focus Only
          </button>
        </div>
      </div>

      {/* Intelligence Cards Grid */}
      {filteredRecords.length === 0 ? (
        <EmptyState
          title="No intelligence records found"
          description="Try adjusting your filters or click 'Run Dipa Detection' to scan official scholarship portals."
        />
      ) : (
        <div className="space-y-4">
          {filteredRecords.map((record) => {
            const matchedExisting = record.existingScholarshipId
              ? scholarships.find((s) => s.id === record.existingScholarshipId)
              : null;

            const dateStatus = getScholarshipStatus(record.openingDate, record.applicationDeadline);

            return (
              <div
                key={record.id}
                className="surface rounded-2xl border bg-card p-5 shadow-sm hover:shadow-md transition-all space-y-4"
              >
                {/* Header row */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {getDetectionBadge(record.detectionType)}
                      {getStatusBadge(record.status)}
                      <Badge variant="outline" className={dateStatus.badgeClass}>
                        {dateStatus.label}
                      </Badge>
                      {record.isGhanaianOpportunity && (
                        <Badge variant="outline" className="bg-amber-50/80 text-amber-900 border-amber-300 text-[10px]">
                          🇬🇭 Ghana Source
                        </Badge>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      {record.scholarshipTitle}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1 font-semibold text-slate-700">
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

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyDetails(record)}
                      className="text-xs font-bold text-[#5B3E96] border-purple-200 bg-purple-50 hover:bg-purple-100"
                    >
                      <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy Full Details
                    </Button>
                  </div>
                </div>

                {/* Main details grid */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 bg-slate-50/80 rounded-xl p-3 text-xs border">
                  <div>
                    <span className="text-muted-foreground font-semibold">Priority Learner Group:</span>
                    <p className="font-bold text-slate-800 mt-0.5">{record.degreeLevel}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground font-semibold">Funding Coverage:</span>
                    <p className="font-bold text-[#5B3E96] mt-0.5">{record.fundingCoverage}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground font-semibold">Dipa Discovered Window:</span>
                    <p className="font-bold text-slate-800 mt-0.5 flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-500" />
                      {dateStatus.label}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground font-semibold">Official Source Link:</span>
                    {record.officialApplicationUrl ? (
                      <a
                        href={record.officialApplicationUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-bold text-blue-600 hover:underline flex items-center gap-1 mt-0.5 truncate"
                      >
                        Visit Portal <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    ) : (
                      <p className="text-slate-400">Unavailable</p>
                    )}
                  </div>
                </div>

                {/* Language Proficiency requirement if specified */}
                {record.languageProficiencyRequirement && (
                  <div className="rounded-lg bg-amber-50 p-2.5 border border-amber-200 text-xs">
                    <span className="font-bold text-amber-900">Language Requirement: </span>
                    <span className="text-amber-800">{record.languageProficiencyRequirement}</span>
                  </div>
                )}

                {/* Change details box (for UPDATE or CLOSED detection types) */}
                {record.changeDetails && record.changeDetails.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 space-y-2">
                    <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                      <GitCompare className="h-4 w-4 text-amber-700" /> Detected Info Changes (Previous vs New)
                    </p>
                    <div className="space-y-2 text-xs">
                      {record.changeDetails.map((change, idx) => (
                        <div key={idx} className="flex flex-wrap items-center gap-2 bg-white/80 p-2 rounded-lg border border-amber-200/60">
                          <span className="font-bold text-slate-800 min-w-[160px]">{change.label}:</span>
                          <span className="text-slate-500 line-through">{change.previousValue ? formatDate(change.previousValue) : "Not set"}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                          <span className="font-bold text-emerald-700">{change.newValue ? formatDate(change.newValue) : "Cleared"}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action buttons footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenReview(record)}
                    className="text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    Inspect & Copy Full Details
                  </Button>

                  <div className="flex flex-wrap items-center gap-2">
                    {record.status === "PENDING_REVIEW" && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleUpdateStatus(record.id, "REJECTED")}
                          className="text-xs font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50"
                        >
                          <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleUpdateStatus(record.id, "REVIEW_LATER")}
                          className="text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border-indigo-200"
                        >
                          Review Later
                        </Button>
                      </>
                    )}

                    {/* Action execution buttons: Approve & Publish directly */}
                    {record.detectionType === "NEW" && record.status !== "ACTIONED" && (
                      <Button
                        size="sm"
                        onClick={() => handleCreateScholarship(record)}
                        className="text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        <Check className="h-3.5 w-3.5 mr-1" /> Approve & Publish to Catalog
                      </Button>
                    )}

                    {record.detectionType === "UPDATE" && matchedExisting && record.status !== "ACTIONED" && (
                      <Button
                        size="sm"
                        onClick={() => handleApplyUpdate(record)}
                        className="text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white"
                      >
                        <GitCompare className="h-3.5 w-3.5 mr-1" /> Apply Update to Existing Entry
                      </Button>
                    )}

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRemoveIntelRecord(record.id)}
                      className="text-xs text-slate-500 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" /> Remove
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => navigate("/admin/announcements/create")}
                      className="text-xs text-muted-foreground hover:text-slate-900"
                      title="Optionally inform users using Broadcast Announcements"
                    >
                      <Send className="h-3.5 w-3.5 mr-1 text-[#5B3E96]" /> Broadcast Announcement
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Review & Copy Modal Dialog */}
      {activeIntel && (
        <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1">
                {getDetectionBadge(activeIntel.detectionType)}
                {getStatusBadge(activeIntel.status)}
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
                  className="bg-[#5B3E96] hover:bg-[#4a327d] text-white text-xs font-bold"
                >
                  <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy All Scholarship Details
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

              <div className="space-y-1">
                <span className="font-bold text-slate-800">Academic Programmes / Covered Fields:</span>
                <p className="bg-slate-50 p-3 rounded-lg border text-slate-700">{activeIntel.academicProgrammes}</p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-800">Eligibility Requirements:</span>
                <p className="bg-slate-50 p-3 rounded-lg border text-slate-700">{activeIntel.eligibilityRequirements}</p>
              </div>

              {activeIntel.languageProficiencyRequirement && (
                <div className="space-y-1">
                  <span className="font-bold text-amber-900">Language Proficiency Requirement:</span>
                  <p className="bg-amber-50 p-3 rounded-lg border border-amber-200 text-amber-900">
                    {activeIntel.languageProficiencyRequirement}
                  </p>
                </div>
              )}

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
                <label htmlFor="admin-notes-dialog" className="font-bold text-slate-800">
                  Administrator Notes
                </label>
                <Textarea
                  id="admin-notes-dialog"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Record internal notes..."
                  className="min-h-[70px] text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleUpdateStatus(activeIntel.id, "REJECTED")}
                  className="text-xs font-semibold text-rose-700"
                >
                  Reject
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleUpdateStatus(activeIntel.id, "REVIEW_LATER")}
                  className="text-xs font-semibold text-indigo-700"
                >
                  Review Later
                </Button>

                {activeIntel.detectionType === "NEW" && (
                  <Button
                    size="sm"
                    onClick={() => handleCreateScholarship(activeIntel)}
                    className="text-xs font-bold bg-emerald-600 text-white"
                  >
                    Approve & Publish to Catalog
                  </Button>
                )}

                {activeIntel.detectionType === "UPDATE" && activeIntel.existingScholarshipId && (
                  <Button
                    size="sm"
                    onClick={() => handleApplyUpdate(activeIntel)}
                    className="text-xs font-bold bg-amber-600 text-white"
                  >
                    Apply Update to Catalog Entry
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
