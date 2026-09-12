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
  Copy,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import { DipaQuotaBanner } from "@/components/admin/DipaQuotaBanner";
import { Label } from "@/components/ui/label";
import type { ScholarshipIntelRecord, DetectionType, IntelStatus } from "@/lib/types";
import { getScholarshipStatus, formatIntelRecordToCopyableText } from "@/lib/scholarshipUtils";

export default function AdminScholarshipsIntel() {
  const intelRecords = useApp((s) => s.scholarshipIntel);
  const scholarships = useApp((s) => s.scholarships);
  const runDipaScan = useApp((s) => s.runDipaIntelScan);
  const updateIntelStatus = useApp((s) => s.updateScholarshipIntelStatus);
  const updateIntelRecord = useApp((s) => s.updateScholarshipIntelRecord);
  const removeIntelRecord = useApp((s) => s.removeScholarshipIntel);
  const createFromIntel = useApp((s) => s.createScholarshipFromIntel);
  const applyUpdateFromIntel = useApp((s) => s.applyIntelUpdateToScholarship);
  const uploadCover = useApp((s) => s.uploadCover);

  const [scanning, setScanning] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  // Default filter to ACTIVE_QUEUE so actioned/published/rejected items immediately hide
  const [selectedStatus, setSelectedStatus] = useState<string>("ACTIVE_QUEUE");
  const [selectedTargetGroup, setSelectedTargetGroup] = useState<string>("ALL");
  const [ghanaOnly, setGhanaOnly] = useState(false);

  // Idempotence & Processing Lock
  const [actionProcessingId, setActionProcessingId] = useState<string | null>(null);

  // Review Modal State & Editable Fields
  const [activeIntel, setActiveIntel] = useState<ScholarshipIntelRecord | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");
  const [intelTitle, setIntelTitle] = useState("");
  const [intelProvider, setIntelProvider] = useState("");
  const [intelInstitution, setIntelInstitution] = useState("");
  const [intelCountry, setIntelCountry] = useState("Ghana");
  const [intelDegreeLevel, setIntelDegreeLevel] = useState("");
  const [intelProgrammes, setIntelProgrammes] = useState("");
  const [intelDescription, setIntelDescription] = useState("");
  const [intelFunding, setIntelFunding] = useState("");
  const [intelEligibility, setIntelEligibility] = useState("");
  const [intelOpeningDate, setIntelOpeningDate] = useState("");
  const [intelDeadline, setIntelDeadline] = useState("");
  const [intelWebsite, setIntelWebsite] = useState("");
  const [intelCover, setIntelCover] = useState("");
  const [savingIntel, setSavingIntel] = useState(false);

  const handleRunScan = async () => {
    setScanning(true);
    try {
      const result = await runDipaScan();
      if (result.quotaReached) {
        toast.warning("Weekly quota exhausted: You have reached the limit of 10 scholarship discoveries for this week.");
      } else if (result.addedCount > 0) {
        toast.success(`Dipa discovered ${result.addedCount} new intelligence records!`);
      } else if (result.noNewItems) {
        toast.info("No new items found: All discovered scholarships in the scan pool have already been ingested or suppressed.");
      } else {
        toast.info("Dipa scan complete: No new non-duplicate updates found across monitored sources.");
      }
    } catch (err) {
      toast.error("Failed to run Dipa detection scan.");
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
    setIntelTitle(record.scholarshipTitle || "");
    setIntelProvider(record.provider || "");
    setIntelInstitution(record.institution || "");
    setIntelCountry(record.country || "Ghana");
    setIntelDegreeLevel(record.degreeLevel || "");
    setIntelProgrammes(record.academicProgrammes || "");
    setIntelDescription(record.description || "");
    setIntelFunding(record.fundingCoverage || "");
    setIntelEligibility(record.eligibilityRequirements || "");
    setIntelOpeningDate(record.openingDate || "");
    setIntelDeadline(record.applicationDeadline || "");
    setIntelWebsite(record.officialApplicationUrl || record.sourceUrl || "");
    setIntelCover(record.coverImage || "");
    setReviewModalOpen(true);
  };

  const handleSaveIntelEdits = async () => {
    if (!activeIntel) return;
    setSavingIntel(true);
    try {
      await updateIntelRecord(activeIntel.id, {
        scholarshipTitle: intelTitle,
        provider: intelProvider,
        institution: intelInstitution,
        country: intelCountry,
        degreeLevel: intelDegreeLevel,
        academicProgrammes: intelProgrammes,
        description: intelDescription,
        fundingCoverage: intelFunding,
        eligibilityRequirements: intelEligibility,
        openingDate: intelOpeningDate,
        applicationDeadline: intelDeadline,
        officialApplicationUrl: intelWebsite,
        coverImage: intelCover,
        reviewNotes: adminNotes,
      });
      toast.success("Scholarship intelligence edits saved in real-time!");
    } catch (err) {
      toast.error("Could not save intelligence edits.");
    } finally {
      setSavingIntel(false);
    }
  };

  const handleUpdateStatus = async (recordId: string, status: IntelStatus) => {
    if (actionProcessingId) return;
    setActionProcessingId(recordId);
    try {
      await updateIntelRecord(recordId, {
        scholarshipTitle: intelTitle,
        provider: intelProvider,
        institution: intelInstitution,
        country: intelCountry,
        degreeLevel: intelDegreeLevel,
        academicProgrammes: intelProgrammes,
        description: intelDescription,
        fundingCoverage: intelFunding,
        eligibilityRequirements: intelEligibility,
        openingDate: intelOpeningDate,
        applicationDeadline: intelDeadline,
        officialApplicationUrl: intelWebsite,
        coverImage: intelCover,
        reviewNotes: adminNotes,
        status,
      });
      toast.success(`Intelligence record status updated to ${status.replace("_", " ")}`);
      setReviewModalOpen(false);
    } catch (err) {
      toast.error("Could not update status.");
    } finally {
      setActionProcessingId(null);
    }
  };

  const handleRemoveIntelRecord = async (recordId: string) => {
    if (actionProcessingId) return;
    setActionProcessingId(recordId);
    try {
      await removeIntelRecord(recordId);
      toast.success("Intelligence item removed from Scholarship Intel discovery queue.");
      setReviewModalOpen(false);
    } catch (err) {
      toast.error("Could not remove item.");
    } finally {
      setActionProcessingId(null);
    }
  };

  const handleCreateScholarship = async (record: ScholarshipIntelRecord) => {
    if (actionProcessingId) return;
    setActionProcessingId(record.id);
    try {
      await updateIntelRecord(record.id, {
        scholarshipTitle: intelTitle,
        provider: intelProvider,
        institution: intelInstitution,
        country: intelCountry,
        degreeLevel: intelDegreeLevel,
        academicProgrammes: intelProgrammes,
        description: intelDescription,
        fundingCoverage: intelFunding,
        eligibilityRequirements: intelEligibility,
        openingDate: intelOpeningDate,
        applicationDeadline: intelDeadline,
        officialApplicationUrl: intelWebsite,
        coverImage: intelCover,
        reviewNotes: adminNotes,
      });
      const newSchol = await createFromIntel(record.id);
      if (newSchol) {
        toast.success(`Scholarship approved & published! Live on Scholarship Catalog.`);
        setReviewModalOpen(false);
      }
    } catch (err) {
      toast.error("Failed to create scholarship from intelligence data.");
    } finally {
      setActionProcessingId(null);
    }
  };

  const handleApplyUpdate = async (record: ScholarshipIntelRecord) => {
    if (actionProcessingId) return;
    setActionProcessingId(record.id);
    try {
      await updateIntelRecord(record.id, {
        scholarshipTitle: intelTitle,
        provider: intelProvider,
        institution: intelInstitution,
        country: intelCountry,
        degreeLevel: intelDegreeLevel,
        academicProgrammes: intelProgrammes,
        description: intelDescription,
        fundingCoverage: intelFunding,
        eligibilityRequirements: intelEligibility,
        openingDate: intelOpeningDate,
        applicationDeadline: intelDeadline,
        officialApplicationUrl: intelWebsite,
        coverImage: intelCover,
        reviewNotes: adminNotes,
      });
      const updated = await applyUpdateFromIntel(record.id);
      if (updated) {
        toast.success(`Updated existing scholarship "${updated.name}" with verified intelligence data!`);
        setReviewModalOpen(false);
      }
    } catch (err) {
      toast.error("Failed to apply update to existing scholarship.");
    } finally {
      setActionProcessingId(null);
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

    let matchesStatus = true;
    if (selectedStatus === "ACTIVE_QUEUE") {
      matchesStatus = rec.status === "PENDING_REVIEW" || rec.status === "REVIEW_LATER";
    } else if (selectedStatus !== "ALL") {
      matchesStatus = rec.status === selectedStatus;
    }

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
          <Badge className="bg-emerald-500/10 text-emerald-700 border-emerald-300 flex items-center gap-1 text-[10px]">
            <RotateCcw className="h-3 w-3" /> REOPENED
          </Badge>
        );
      case "REVIEW":
        return (
          <Badge className="bg-blue-500/10 text-blue-700 border-blue-300 flex items-center gap-1 text-[10px]">
            <AlertTriangle className="h-3 w-3" /> VERIFICATION NEEDED
          </Badge>
        );
      default:
        return null;
    }
  };

  const getStatusBadge = (status: IntelStatus) => {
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
    <AdminLayout activeKey="scholarships">
      {/* Clean Header Banner */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#5B3E96] to-indigo-600 text-white shadow-md">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="display text-2xl font-semibold text-[#0F172A]">Scholarship Intel System</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Continuous discovery queue for approved scholarship opportunities</p>
          </div>
        </div>
      </div>

      {/* Dipa Real-Time Quota Banner */}
      <DipaQuotaBanner onRunScan={handleRunScan} scanning={scanning} />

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
              <option value="ACTIVE_QUEUE">Active Discovery Queue (Pending & Saved)</option>
              <option value="PENDING_REVIEW">Pending Review Only</option>
              <option value="REVIEW_LATER">Saved for Later</option>
              <option value="ACTIONED">Published to Catalog</option>
              <option value="REJECTED">Rejected</option>
              <option value="ALL">All Historical Records</option>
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
          title="No intelligence records match filter"
          description="Actioned and published records are automatically cleaned up from the discovery queue. Click 'Run Dipa Detection' to scan for new opportunities."
        />
      ) : (
        <div className="space-y-4">
          {filteredRecords.map((record) => {
            const matchedExisting = record.existingScholarshipId
              ? scholarships.find((s) => s.id === record.existingScholarshipId)
              : null;

            const isProcessing = actionProcessingId === record.id;

            return (
              <div key={record.id} className="surface rounded-2xl border bg-card p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {getDetectionBadge(record.detectionType)}
                      {getStatusBadge(record.status)}
                      <Badge variant="outline" className="bg-purple-50 text-[#5B3E96] border-purple-200 text-[10px] font-bold">
                        {record.degreeLevel}
                      </Badge>
                      {record.isGhanaianOpportunity && (
                        <Badge className="bg-amber-500/10 text-amber-800 border-amber-300 text-[10px]">
                          🇬🇭 Ghana Priority
                        </Badge>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900">{record.scholarshipTitle}</h3>

                    <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-700 flex items-center gap-1">
                        <Building className="h-3.5 w-3.5 text-slate-500" /> {record.provider} ({record.institution})
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Globe className="h-3.5 w-3.5 text-slate-500" /> {record.country}
                      </span>
                    </p>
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

                {/* Narrative Summary */}
                <div className="bg-slate-50 p-4 rounded-xl border space-y-2 text-xs">
                  <p className="text-slate-800 leading-relaxed font-normal">
                    <span className="font-bold text-slate-900">Scholarship Description: </span>
                    {record.description}
                  </p>

                  <div className="grid gap-3 sm:grid-cols-3 pt-2 border-t border-slate-200 text-[11px]">
                    <div>
                      <span className="text-muted-foreground font-semibold flex items-center gap-1">
                        Funding & Benefits:
                      </span>
                      <p className="font-bold text-emerald-700 mt-0.5">{record.fundingCoverage}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground font-semibold flex items-center gap-1">
                        Covered Programmes:
                      </span>
                      <p className="font-semibold text-slate-800 mt-0.5 line-clamp-2">{record.academicProgrammes}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground font-semibold flex items-center gap-1">
                        Application Window:
                      </span>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {formatDate(record.openingDate)} – {formatDate(record.applicationDeadline)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Change details if update */}
                {record.detectionType === "UPDATE" && record.changeDetails && record.changeDetails.length > 0 && (
                  <div className="bg-amber-50/70 p-3.5 rounded-xl border border-amber-200/70 space-y-1.5 text-xs">
                    <p className="font-bold text-amber-900 flex items-center gap-1.5">
                      <GitCompare className="h-4 w-4 text-amber-700" /> Detected Changes vs Published Catalog Entry:
                    </p>
                    <div className="space-y-1">
                      {record.changeDetails.map((change, idx) => (
                        <div key={idx} className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="font-bold text-slate-800 min-w-[160px]">{change.label}:</span>
                          <span className="text-slate-500 line-through">{change.previousValue ? formatDate(change.previousValue) : "Not set"}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                          <span className="font-bold text-emerald-700">{change.newValue ? formatDate(change.newValue) : "Cleared"}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Buttons Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenReview(record)}
                    className="text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    Inspect Full Intelligence
                  </Button>

                  <div className="flex flex-wrap items-center gap-2">
                    {record.status !== "ACTIONED" && (
                      <>
                        {record.detectionType === "NEW" && (
                          <Button
                            size="sm"
                            disabled={isProcessing}
                            onClick={() => handleCreateScholarship(record)}
                            className="text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
                          >
                            {isProcessing ? (
                              <RefreshCw className="h-3.5 w-3.5 mr-1 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5 mr-1" />
                            )}
                            {isProcessing ? "Publishing..." : "Approve & Publish to Catalog"}
                          </Button>
                        )}

                        {record.detectionType === "UPDATE" && matchedExisting && (
                          <Button
                            size="sm"
                            disabled={isProcessing}
                            onClick={() => handleApplyUpdate(record)}
                            className="text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white disabled:opacity-50"
                          >
                            {isProcessing ? (
                              <RefreshCw className="h-3.5 w-3.5 mr-1 animate-spin" />
                            ) : (
                              <GitCompare className="h-3.5 w-3.5 mr-1" />
                            )}
                            {isProcessing ? "Updating..." : "Apply Update to Existing Entry"}
                          </Button>
                        )}

                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isProcessing}
                          onClick={() => handleUpdateStatus(record.id, "REVIEW_LATER")}
                          className="text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border-indigo-200 disabled:opacity-50"
                        >
                          Save for Later
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isProcessing}
                          onClick={() => handleUpdateStatus(record.id, "REJECTED")}
                          className="text-xs font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                        >
                          Reject
                        </Button>

                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isProcessing}
                          onClick={() => handleRemoveIntelRecord(record.id)}
                          className="text-xs text-slate-500 hover:text-rose-700 disabled:opacity-50"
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

      {/* Review Modal Dialog */}
      {activeIntel && (
        <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1">
                {getDetectionBadge(activeIntel.detectionType)}
                {getStatusBadge(activeIntel.status)}
              </div>
              <DialogTitle className="font-serif text-lg font-bold text-slate-900">
                Review & Edit Dipa Scholarship Discovery
              </DialogTitle>
              <DialogDescription className="text-xs">
                Edit scholarship intelligence live before saving or publishing to the catalog.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 text-xs">
              <div className="flex justify-between items-center bg-slate-100 p-3 rounded-lg border">
                <span className="font-bold text-slate-700">Intel Record ID: {activeIntel.id}</span>
                <Button
                  size="sm"
                  onClick={() => handleCopyDetails(activeIntel)}
                  className="bg-[#5B3E96] text-white text-xs font-bold"
                >
                  <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy Scholarship Details
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Scholarship Title *</Label>
                  <Input value={intelTitle} onChange={(e) => setIntelTitle(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Provider / Organization *</Label>
                  <Input value={intelProvider} onChange={(e) => setIntelProvider(e.target.value)} className="h-9 text-xs" />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Institution</Label>
                  <Input value={intelInstitution} onChange={(e) => setIntelInstitution(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Country / Location</Label>
                  <Input value={intelCountry} onChange={(e) => setIntelCountry(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Degree Level</Label>
                  <Input value={intelDegreeLevel} onChange={(e) => setIntelDegreeLevel(e.target.value)} className="h-9 text-xs" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="font-bold text-slate-800">Cover Image URL</Label>
                <div className="flex gap-2 items-center">
                  <Input value={intelCover} onChange={(e) => setIntelCover(e.target.value)} placeholder="https://..." className="h-9 text-xs flex-1" />
                  <label className="cursor-pointer bg-slate-200 hover:bg-slate-300 px-3 py-2 rounded-md text-xs font-semibold flex items-center gap-1">
                    <UploadCloud className="h-3.5 w-3.5" /> Upload File
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const url = await uploadCover(file);
                            if (url) {
                              setIntelCover(url);
                              toast.success("Cover image uploaded!");
                            }
                          } catch (err) {
                            toast.error("Upload failed.");
                          }
                        }
                      }}
                    />
                  </label>
                </div>
                {intelCover && (
                  <div className="mt-1 relative h-24 w-full rounded-lg overflow-hidden border">
                    <img src={intelCover} alt="Cover preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <Label className="font-bold text-slate-800">Scholarship Description</Label>
                <Textarea value={intelDescription} onChange={(e) => setIntelDescription(e.target.value)} className="min-h-[70px] text-xs" />
              </div>

              <div className="space-y-1">
                <Label className="font-bold text-slate-800">Requirements & Eligibility</Label>
                <Textarea value={intelEligibility} onChange={(e) => setIntelEligibility(e.target.value)} className="min-h-[60px] text-xs" />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Funding Coverage</Label>
                  <Input value={intelFunding} onChange={(e) => setIntelFunding(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Covered Academic Programmes</Label>
                  <Input value={intelProgrammes} onChange={(e) => setIntelProgrammes(e.target.value)} className="h-9 text-xs" />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Opening Date</Label>
                  <Input value={intelOpeningDate} onChange={(e) => setIntelOpeningDate(e.target.value)} placeholder="YYYY-MM-DD" className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Closing Deadline</Label>
                  <Input value={intelDeadline} onChange={(e) => setIntelDeadline(e.target.value)} placeholder="YYYY-MM-DD" className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Official Portal Link</Label>
                  <Input value={intelWebsite} onChange={(e) => setIntelWebsite(e.target.value)} placeholder="https://..." className="h-9 text-xs" />
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t">
                <Label htmlFor="admin-notes-dialog" className="font-bold text-slate-800">
                  Administrator Notes
                </Label>
                <Textarea
                  id="admin-notes-dialog"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Record internal review notes..."
                  className="min-h-[50px] text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={savingIntel || actionProcessingId === activeIntel.id}
                  onClick={handleSaveIntelEdits}
                  className="text-xs font-bold border-blue-300 text-blue-700 hover:bg-blue-50"
                >
                  {savingIntel ? "Saving Edits..." : "Save Intel Changes"}
                </Button>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={actionProcessingId === activeIntel.id}
                    onClick={() => handleUpdateStatus(activeIntel.id, "REJECTED")}
                    className="text-xs font-semibold text-rose-700 disabled:opacity-50"
                  >
                    Reject
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={actionProcessingId === activeIntel.id}
                    onClick={() => handleUpdateStatus(activeIntel.id, "REVIEW_LATER")}
                    className="text-xs font-semibold text-indigo-700 disabled:opacity-50"
                  >
                    Save for Later
                  </Button>

                  {activeIntel.detectionType === "NEW" && (
                    <Button
                      size="sm"
                      disabled={actionProcessingId === activeIntel.id}
                      onClick={() => handleCreateScholarship(activeIntel)}
                      className="text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
                    >
                      {actionProcessingId === activeIntel.id ? "Publishing..." : "Approve & Publish to Catalog"}
                    </Button>
                  )}

                  {activeIntel.detectionType === "UPDATE" && activeIntel.existingScholarshipId && (
                    <Button
                      size="sm"
                      disabled={actionProcessingId === activeIntel.id}
                      onClick={() => handleApplyUpdate(activeIntel)}
                      className="text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white disabled:opacity-50"
                    >
                      {actionProcessingId === activeIntel.id ? "Updating..." : "Apply Update to Catalog Entry"}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </AdminLayout>
  );
}
