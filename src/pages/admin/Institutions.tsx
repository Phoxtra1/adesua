import { useState } from "react";
import { useApp, uid } from "@/lib/store";
import { AdminLayout } from "./AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
  Landmark,
  Sparkles,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  GitCompare,
  ArrowRight,
  MapPin,
  ExternalLink,
  BookOpen,
  DollarSign,
  Copy,
  Check,
  RotateCcw,
  AlertTriangle,
  FileText,
  UploadCloud,
  ImageIcon
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import { INSTITUTION_CATEGORIES } from "@/lib/institutionCategories";
import { DipaQuotaBanner } from "@/components/admin/DipaQuotaBanner";
import { InstitutionImage } from "@/components/institution/InstitutionImage";
import { lookupInstitutionOnline } from "@/services/dipaInstitutionIntelService";
import type { InstitutionIntelRecord, DetectionType, IntelStatus, Institution } from "@/lib/types";

export default function AdminInstitutions() {
  const rawInstitutions = useApp((s) => s.institutions);
  const institutions = Array.isArray(rawInstitutions) ? rawInstitutions : [];
  const saveInstitution = useApp((s) => s.saveInstitution);
  const deleteInstitution = useApp((s) => s.removeInstitution);

  // Institution Intel hooks
  const rawIntel = useApp((s) => s.institutionIntel);
  const institutionIntelRecords = Array.isArray(rawIntel) ? rawIntel : [];
  const runDipaScan = useApp((s) => s.runDipaInstitutionScan);
  const updateIntelStatus = useApp((s) => s.updateInstitutionIntelStatus);
  const updateIntelRecord = useApp((s) => s.updateInstitutionIntelRecord);
  const removeIntelRecord = useApp((s) => s.removeInstitutionIntel);
  const createFromIntel = useApp((s) => s.createInstitutionFromIntel);
  const applyUpdateFromIntel = useApp((s) => s.applyIntelUpdateToInstitution);
  const uploadCover = useApp((s) => s.uploadCover);

  // Workspace Mode: Catalog vs Dipa Intel
  const [activeTab, setActiveTab] = useState<"catalog" | "intel">("catalog");

  // Form states for manual institution creation/editing
  const [open, setOpen] = useState(false);
  const [activeInst, setActiveInst] = useState<any>(null);

  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("University");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [website, setWebsite] = useState("");
  const [cover, setCover] = useState("");
  const [campusDescription, setCampusDescription] = useState("");
  const [availablePrograms, setAvailablePrograms] = useState("");
  const [entryRequirements, setEntryRequirements] = useState("");
  const [institutionClass, setInstitutionClass] = useState("");
  const [qualityRating, setQualityRating] = useState("");

  // Image upload & online lookup state
  const [uploadedImageName, setUploadedImageName] = useState("");
  const [uploadStatus, setUploadStatus] = useState<"idle" | "processing" | "success">("idle");
  const [fetchingOnline, setFetchingOnline] = useState(false);

  // Dipa Scan & Intel states
  const [scanning, setScanning] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  // Default filter to ACTIVE_QUEUE so actioned/published/rejected items immediately hide
  const [selectedStatus, setSelectedStatus] = useState<string>("ACTIVE_QUEUE");

  // Idempotence & Processing Lock
  const [actionProcessingId, setActionProcessingId] = useState<string | null>(null);

  // Intel Review Modal State & Editable Fields
  const [activeIntel, setActiveIntel] = useState<InstitutionIntelRecord | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");
  const [intelName, setIntelName] = useState("");
  const [intelLocation, setIntelLocation] = useState("");
  const [intelCategory, setIntelCategory] = useState("University");
  const [intelCost, setIntelCost] = useState("");
  const [intelWebsite, setIntelWebsite] = useState("");
  const [intelCover, setIntelCover] = useState("");
  const [intelDescription, setIntelDescription] = useState("");
  const [intelPrograms, setIntelPrograms] = useState("");
  const [intelRequirements, setIntelRequirements] = useState("");
  const [intelClass, setIntelClass] = useState("");
  const [intelQuality, setIntelQuality] = useState("");
  const [savingIntel, setSavingIntel] = useState(false);

  const handleOpenForm = (inst: any = null) => {
    if (inst) {
      setActiveInst(inst);
      setName(inst.name || "");
      setLocation(inst.location || "");
      setCategory(inst.category || "University");
      setEstimatedCost(inst.fees || "");
      setWebsite(inst.website || "");
      setCover(inst.cover || "");
      setCampusDescription(inst.description || "");
      setAvailablePrograms(inst.programs || "");
      setEntryRequirements(inst.requirements || "");
      setInstitutionClass(inst.institutionClass || "Flagship Accredited Institution");
      setQualityRating(inst.qualityRating || "4.8/5 Stars - Top Tier Accredited");
      setUploadedImageName("");
      setUploadStatus("idle");
    } else {
      setActiveInst(null);
      setName("");
      setLocation("");
      setCategory("University");
      setEstimatedCost("");
      setWebsite("");
      setCover("");
      setCampusDescription("");
      setAvailablePrograms("");
      setEntryRequirements("");
      setInstitutionClass("Flagship Accredited Institution");
      setQualityRating("4.8/5 Stars - Top Tier Accredited");
      setUploadedImageName("");
      setUploadStatus("idle");
    }
    setOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedImageName(file.name);
    setUploadStatus("processing");

    try {
      const publicUrl = await uploadCover(file);
      if (!publicUrl) throw new Error("Appwrite did not return an image URL.");
      setCover(publicUrl);
      setUploadStatus("success");
      toast.success(`Successfully uploaded "${file.name}" as cover image.`);
    } catch (err: any) {
      setUploadStatus("idle");
      setUploadedImageName("");
      toast.error(`Image upload failed: ${err.message || "Unknown error"}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Institution Name is required.");
      return;
    }
    if (!location.trim()) {
      toast.error("Location is required.");
      return;
    }

    const payload: Institution = {
      id: activeInst ? activeInst.id : uid(),
      name,
      location,
      category: category as Institution["category"],
      fees: estimatedCost,
      website,
      cover: cover || activeInst?.cover || undefined,
      description: campusDescription,
      programs: availablePrograms,
      requirements: entryRequirements,
      institutionClass: institutionClass || "Flagship Accredited Institution",
      qualityRating: qualityRating || "4.8/5 Stars - Top Tier Accredited",
      createdAt: activeInst?.createdAt ?? new Date().toISOString(),
      published: activeInst ? activeInst.published : true,
    };

    try {
      if (activeInst) {
        await saveInstitution(payload);
        toast.success(`Institution "${name}" updated successfully!`);
      } else {
        await saveInstitution(payload);
        toast.success(`Institution "${name}" created and published to user catalog!`);
      }
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save institution.");
    }
  };

  const setInstitutionPublished = async (inst: any, published: boolean) => {
    try {
      await saveInstitution({ ...inst, published });
      if (published) toast.success(`"${inst.name}" published directly to user catalog.`);
      else toast.warning(`"${inst.name}" reverted to draft mode.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update institution.");
    }
  };

  // Intel Actions
  const handleRunScan = async () => {
    setScanning(true);
    try {
      const res = await runDipaScan();
      if (res.quotaReached) {
        toast.warning("Weekly quota exhausted: You have reached the limit of 10 institution discoveries for this week.");
      } else if (res.addedCount > 0) {
        toast.success(`Dipa discovered ${res.addedCount} new institution opportunities!`);
      } else if (res.noNewItems) {
        toast.info("No new items found: All discovered institutions in the scan pool have already been ingested or suppressed.");
      } else {
        toast.info("Dipa scan complete: All active institution intelligence records are up to date.");
      }
    } catch (err) {
      toast.error("Dipa scan encountered a transient error.");
    } finally {
      setScanning(false);
    }
  };

  const formatInstitutionIntelToText = (rec: InstitutionIntelRecord) => {
    return `INSTITUTION DISCOVERY: ${rec.institutionName}
Location: ${rec.location}
Category: ${rec.category}
Estimated Cost / Fees: ${rec.estimatedCost}
Official Website: ${rec.officialWebsiteUrl}

CAMPUS & INSTITUTIONAL DESCRIPTION:
${rec.campusDescription}

AVAILABLE ACADEMIC PROGRAMMES & MODULES:
${rec.availablePrograms}

ENTRY ADMISSION REQUIREMENTS:
${rec.entryRequirements}`;
  };

  const handleCopyDetails = (record: InstitutionIntelRecord) => {
    try {
      const textToCopy = formatInstitutionIntelToText(record);
      navigator.clipboard.writeText(textToCopy);
      toast.success("Institution details copied to clipboard!");
    } catch (err) {
      toast.error("Could not copy to clipboard.");
    }
  };

  const handleLookupManualOnline = async () => {
    const queryTarget = name.trim() || website.trim();
    if (!queryTarget) {
      toast.error("Please enter an Institution Name or Website to look up details online.");
      return;
    }
    setFetchingOnline(true);
    try {
      const res = await lookupInstitutionOnline(queryTarget, category);
      if (res.institutionName) setName(res.institutionName);
      if (res.location) setLocation(res.location);
      if (res.category) setCategory(res.category);
      if (res.estimatedCost) setEstimatedCost(res.estimatedCost);
      if (res.officialWebsiteUrl) setWebsite(res.officialWebsiteUrl);
      if (res.coverImage) setCover(res.coverImage);
      if (res.campusDescription) setCampusDescription(res.campusDescription);
      if (res.availablePrograms) setAvailablePrograms(res.availablePrograms);
      if (res.entryRequirements) setEntryRequirements(res.entryRequirements);
      if (res.institutionClass) setInstitutionClass(res.institutionClass);
      if (res.qualityRating) setQualityRating(res.qualityRating);
      toast.success(`Dipa fetched live details online for "${res.institutionName || queryTarget}"!`);
    } catch (err) {
      toast.error("Failed to fetch institution details online.");
    } finally {
      setFetchingOnline(false);
    }
  };

  const handleLookupIntelOnline = async () => {
    const queryTarget = intelName.trim() || intelWebsite.trim();
    if (!queryTarget) {
      toast.error("Please enter an Institution Name or Website to look up details online.");
      return;
    }
    setFetchingOnline(true);
    try {
      const res = await lookupInstitutionOnline(queryTarget, intelCategory);
      if (res.institutionName) setIntelName(res.institutionName);
      if (res.location) setIntelLocation(res.location);
      if (res.category) setIntelCategory(res.category);
      if (res.estimatedCost) setIntelCost(res.estimatedCost);
      if (res.officialWebsiteUrl) setIntelWebsite(res.officialWebsiteUrl);
      if (res.coverImage) setIntelCover(res.coverImage);
      if (res.campusDescription) setIntelDescription(res.campusDescription);
      if (res.availablePrograms) setIntelPrograms(res.availablePrograms);
      if (res.entryRequirements) setIntelRequirements(res.entryRequirements);
      if (res.institutionClass) setIntelClass(res.institutionClass);
      if (res.qualityRating) setIntelQuality(res.qualityRating);
      // Persist live research immediately. The store synchronizes verified changes
      // into a linked published institution, including tuition and school details.
      if (activeIntel) {
        await updateIntelRecord(activeIntel.id, {
          institutionName: res.institutionName || intelName,
          location: res.location || intelLocation,
          category: res.category || intelCategory,
          estimatedCost: res.estimatedCost || intelCost,
          officialWebsiteUrl: res.officialWebsiteUrl || intelWebsite,
          coverImage: res.coverImage || intelCover,
          campusDescription: res.campusDescription || intelDescription,
          availablePrograms: res.availablePrograms || intelPrograms,
          entryRequirements: res.entryRequirements || intelRequirements,
          institutionClass: res.institutionClass || intelClass,
          qualityRating: res.qualityRating || intelQuality,
          sourceReferences: res.sourceReferences || activeIntel.sourceReferences,
          sourceUpdateDate: res.sourceUpdateDate || new Date().toISOString().slice(0, 10),
          lastVerifiedDate: new Date().toISOString(),
        });
      }
      toast.success(`Dipa refreshed institution details from current online sources for "${res.institutionName || queryTarget}".`);
    } catch (err) {
      toast.error("Failed to fetch institution details online.");
    } finally {
      setFetchingOnline(false);
    }
  };

  const handleOpenReview = (record: InstitutionIntelRecord) => {
    const linkedInstitution = institutions.find((item) => item.id === record.existingInstitutionId || item.name.toLowerCase() === record.institutionName.toLowerCase());
    setActiveIntel(record);
    setAdminNotes(record.reviewNotes || "");
    setIntelName(record.institutionName || linkedInstitution?.name || "");
    setIntelLocation(record.location || linkedInstitution?.location || "");
    setIntelCategory(record.category || linkedInstitution?.category || "University");
    setIntelCost(record.estimatedCost || linkedInstitution?.fees || "");
    setIntelWebsite(record.officialWebsiteUrl || linkedInstitution?.website || "");
    setIntelCover(record.coverImage || linkedInstitution?.cover || "");
    setIntelDescription(record.campusDescription || linkedInstitution?.description || "");
    setIntelPrograms(record.availablePrograms || linkedInstitution?.programs || "");
    setIntelRequirements(record.entryRequirements || linkedInstitution?.requirements || "");
    setIntelClass(record.institutionClass || linkedInstitution?.institutionClass || "");
    setIntelQuality(record.qualityRating || linkedInstitution?.qualityRating || "");
    setReviewModalOpen(true);
  };

  const handleSaveIntelEdits = async () => {
    if (!activeIntel) return;
    setSavingIntel(true);
    try {
      await updateIntelRecord(activeIntel.id, {
        institutionName: intelName,
        location: intelLocation,
        category: intelCategory,
        estimatedCost: intelCost,
        officialWebsiteUrl: intelWebsite,
        coverImage: intelCover,
        campusDescription: intelDescription,
        availablePrograms: intelPrograms,
        entryRequirements: intelRequirements,
        institutionClass: intelClass,
        qualityRating: intelQuality,
        reviewNotes: adminNotes,
      });
      toast.success("Intelligence record edits saved in real-time!");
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
        institutionName: intelName,
        location: intelLocation,
        category: intelCategory,
        estimatedCost: intelCost,
        officialWebsiteUrl: intelWebsite,
        coverImage: intelCover,
        campusDescription: intelDescription,
        availablePrograms: intelPrograms,
        entryRequirements: intelRequirements,
        institutionClass: intelClass,
        qualityRating: intelQuality,
        reviewNotes: adminNotes,
        status,
      });
      toast.success(`Institution intelligence status updated to ${status.replace("_", " ")}`);
      setReviewModalOpen(false);
    } catch (err) {
      toast.error("Could not update status.");
    } finally {
      setActionProcessingId(null);
    }
  };

  // Deletion modal state
  const [pendingDeleteInst, setPendingDeleteInst] = useState<Institution | null>(null);
  const [deletingInst, setDeletingInst] = useState(false);

  const handleConfirmDeleteInst = async () => {
    if (!pendingDeleteInst) return;
    setDeletingInst(true);
    try {
      await deleteInstitution(pendingDeleteInst.id);
      const matchingIntel = institutionIntelRecords.find(
        (rec) => rec.existingInstitutionId === pendingDeleteInst.id || rec.institutionName.toLowerCase() === pendingDeleteInst.name.toLowerCase()
      );
      if (matchingIntel) {
        await removeIntelRecord(matchingIntel.id);
      }
      toast.success(`"${pendingDeleteInst.name}" permanently deleted.`);
      setPendingDeleteInst(null);
    } catch (err: any) {
      toast.error(err?.message || "Could not delete institution.");
    } finally {
      setDeletingInst(false);
    }
  };

  const handleRemoveIntel = async (record: InstitutionIntelRecord) => {
    if (actionProcessingId) return;
    setActionProcessingId(record.id);
    try {
      await removeIntelRecord(record.id);
      const matchingInst = institutions.find(
        (i) => i.id === record.existingInstitutionId || i.name.toLowerCase() === record.institutionName.toLowerCase()
      );
      if (matchingInst) {
        await deleteInstitution(matchingInst.id);
      }
      toast.success(`Removed "${record.institutionName}" from discovery queue and catalog.`);
      setReviewModalOpen(false);
    } catch (err: any) {
      toast.error(err?.message || "Could not remove record.");
    } finally {
      setActionProcessingId(null);
    }
  };

  const handleApproveAndPublish = async (record: InstitutionIntelRecord) => {
    if (actionProcessingId) return;
    setActionProcessingId(record.id);
    try {
      await updateIntelRecord(record.id, {
        institutionName: intelName,
        location: intelLocation,
        category: intelCategory,
        estimatedCost: intelCost,
        officialWebsiteUrl: intelWebsite,
        coverImage: intelCover,
        campusDescription: intelDescription,
        availablePrograms: intelPrograms,
        entryRequirements: intelRequirements,
        institutionClass: intelClass,
        qualityRating: intelQuality,
        reviewNotes: adminNotes,
      });
      const newInst = await createFromIntel(record.id);
      if (newInst) {
        toast.success(`Approved & Published! "${newInst.name}" is now live on the learner Institution catalog.`);
        setReviewModalOpen(false);
      }
    } catch (err) {
      toast.error("Failed to approve and publish institution.");
    } finally {
      setActionProcessingId(null);
    }
  };

  const handleApplyUpdate = async (record: InstitutionIntelRecord) => {
    if (actionProcessingId) return;
    setActionProcessingId(record.id);
    try {
      await updateIntelRecord(record.id, {
        institutionName: intelName,
        location: intelLocation,
        category: intelCategory,
        estimatedCost: intelCost,
        officialWebsiteUrl: intelWebsite,
        coverImage: intelCover,
        campusDescription: intelDescription,
        availablePrograms: intelPrograms,
        entryRequirements: intelRequirements,
        institutionClass: intelClass,
        qualityRating: intelQuality,
        reviewNotes: adminNotes,
      });
      const updated = await applyUpdateFromIntel(record.id);
      if (updated) {
        toast.success(`Updated existing institution "${updated.name}" with verified intelligence!`);
        setReviewModalOpen(false);
      }
    } catch (err) {
      toast.error("Failed to apply update to existing institution.");
    } finally {
      setActionProcessingId(null);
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

    let matchesStatus = true;
    if (selectedStatus === "ACTIVE_QUEUE") {
      matchesStatus = rec.status === "PENDING_REVIEW" || rec.status === "REVIEW_LATER";
    } else if (selectedStatus !== "ALL") {
      matchesStatus = rec.status === selectedStatus;
    }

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
      case "CLOSED":
        return (
          <Badge className="bg-rose-500/10 text-rose-700 border-rose-300 flex items-center gap-1 text-[10px]">
            <XCircle className="h-3 w-3" /> INACTIVE
          </Badge>
        );
      case "REVIEW":
        return (
          <Badge className="bg-blue-500/10 text-blue-700 border-blue-300 flex items-center gap-1 text-[10px]">
            <AlertTriangle className="h-3 w-3" /> REQUIRES VERIFICATION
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
            Manage educational institutions across SHS, TVET, Universities & Apprenticeships powered by continuous Dipa background discovery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => handleOpenForm()} className="action-bg font-bold text-xs px-4 h-10">
            <Plus className="h-4 w-4 mr-1.5" /> Manual Add Institution
          </Button>
        </div>
      </div>

      {/* Dipa Real-Time Quota Banner */}
      <DipaQuotaBanner onRunScan={handleRunScan} scanning={scanning} />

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
            <EmptyState title="No institutions published" description="Add institutions manually or approve discovered institutions from Institution Intel." />
          ) : (
            <div className="surface border bg-card rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b bg-slate-50 text-muted-foreground font-bold uppercase tracking-wider">
                    <th className="p-4">Institution Name</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Location</th>
                    <th className="p-4">Estimated Fees / Cost</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {institutions.map((inst) => (
                    <tr key={inst.id} className="border-b hover:bg-slate-50/50 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <InstitutionImage src={inst.cover} alt={inst.name} className="h-10 w-10 shrink-0 rounded-lg border" />
                          <div>
                            <p className="font-bold text-slate-800">{inst.name}</p>
                            {inst.website && (
                              <a href={inst.website} target="_blank" rel="noreferrer" className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 mt-0.5">
                                {inst.website} <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge variant="outline" className="text-[10px] font-bold uppercase text-[#5B3E96] border-purple-200 bg-purple-50">
                          {inst.category || "General"}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" /> {inst.location}
                        </span>
                      </td>
                      <td className="p-4 font-semibold text-emerald-700">
                        {inst.fees || "TBD"}
                      </td>
                      <td className="p-4">
                        <Badge className={inst.published ? "bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-50" : "bg-slate-100 text-slate-700 hover:bg-slate-100"}>
                          {inst.published ? "published" : "draft"}
                        </Badge>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        {!inst.published ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-semibold text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
                            onClick={() => setInstitutionPublished(inst, true)}
                          >
                            Publish
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                            onClick={() => setInstitutionPublished(inst, false)}
                          >
                            Unpublish
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600 hover:text-slate-900" onClick={() => handleOpenForm(inst)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-rose-600 hover:text-rose-950"
                          onClick={() => setPendingDeleteInst(inst)}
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
                placeholder="Filter institution discoveries by name, location, category, programmes..."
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
                <option value="REVIEW">Requires Verification</option>
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="h-9 px-3 border rounded-md bg-background text-xs"
              >
                <option value="ACTIVE_QUEUE">Active Discovery Queue (Pending & Saved)</option>
                <option value="PENDING_REVIEW">Pending Review Only</option>
                <option value="REVIEW_LATER">Saved for Later</option>
                <option value="ACTIONED">Published to Catalog</option>
                <option value="REJECTED">Rejected</option>
                <option value="ALL">All Historical Records</option>
              </select>
            </div>
          </div>

          {filteredIntel.length === 0 ? (
            <EmptyState
              title="No institution discoveries match your filter"
              description="Actioned and published records are automatically cleaned up from the active discovery queue. Click 'Run Dipa Institution Search' to scan for new institution data."
            />
          ) : (
            <div className="space-y-4">
              {filteredIntel.map((record) => {
                const matchedExisting = record.existingInstitutionId
                  ? institutions.find((i) => i.id === record.existingInstitutionId)
                  : null;

                const isProcessing = actionProcessingId === record.id;

                return (
                  <div key={record.id} className="surface rounded-2xl border bg-card p-5 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {getDetectionBadge(record.detectionType)}
                          {getIntelStatusBadge(record.status)}
                          <Badge variant="outline" className="bg-purple-50 text-[#5B3E96] border-purple-200 text-[10px] font-bold">
                            {record.category}
                          </Badge>
                        </div>

                        <h3 className="text-base font-bold text-slate-900">{record.institutionName}</h3>

                        <p className="text-xs text-muted-foreground flex items-center gap-2">
                          <span className="font-semibold text-slate-700 flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-500" /> {record.location}
                          </span>
                          {record.officialWebsiteUrl && (
                            <>
                              <span>ΓÇó</span>
                              <a href={record.officialWebsiteUrl} target="_blank" rel="noreferrer" className="text-blue-600 font-semibold hover:underline flex items-center gap-1">
                                {record.officialWebsiteUrl} <ExternalLink className="h-3 w-3" />
                              </a>
                            </>
                          )}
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

                    {/* Substantive narrative summary */}
                    <div className="bg-slate-50 p-4 rounded-xl border space-y-2 text-xs">
                      <p className="text-slate-800 leading-relaxed font-normal">
                        <span className="font-bold text-slate-900">Campus Description: </span>
                        {record.campusDescription}
                      </p>

                      <div className="grid gap-3 sm:grid-cols-3 pt-2 border-t border-slate-200 text-[11px]">
                        <div>
                          <span className="text-muted-foreground font-semibold flex items-center gap-1">
                            Estimated Fees & Cost:
                          </span>
                          <p className="font-bold text-emerald-700 mt-0.5">{record.estimatedCost}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground font-semibold flex items-center gap-1">
                            Available Programmes:
                          </span>
                          <p className="font-semibold text-slate-800 mt-0.5 line-clamp-2">{record.availablePrograms}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground font-semibold flex items-center gap-1">
                            Entry Requirements:
                          </span>
                          <p className="font-semibold text-slate-800 mt-0.5 line-clamp-2">{record.entryRequirements}</p>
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
                                disabled={isProcessing}
                                onClick={() => handleApproveAndPublish(record)}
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
                                {isProcessing ? "Updating..." : "Enhance Existing Catalog Entry"}
                              </Button>
                            )}

                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isProcessing}
                              onClick={() => handleUpdateStatus(record.id, "REVIEW_LATER")}
                              className="text-xs text-indigo-700 bg-indigo-50 border-indigo-200 disabled:opacity-50"
                            >
                              Save for Later
                            </Button>

                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isProcessing}
                              onClick={() => handleUpdateStatus(record.id, "REJECTED")}
                              className="text-[#be123c] disabled:opacity-50"
                            >
                              Reject
                            </Button>
                          </>
                        )}

                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isProcessing}
                          onClick={() => handleRemoveIntel(record)}
                          className="text-xs text-rose-600 hover:bg-rose-50 border border-rose-200 font-medium disabled:opacity-50"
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

      {/* Dialog for Manual Add / Edit Institution */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold text-[#0F172A]">
              {activeInst ? "Edit Educational Institution" : "Add Educational Institution"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configure institution details, location, cost structures, official website, and entry requirements.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="flex items-center justify-between bg-purple-50 p-3 rounded-xl border border-purple-200 mb-2">
              <div>
                <p className="font-bold text-[#5B3E96] text-xs flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" /> Dipa Online Lookup Engine
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">Enter institution name or website URL to auto-fill current real details online.</p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={handleLookupManualOnline}
                disabled={fetchingOnline}
                className="bg-[#5B3E96] hover:bg-[#4a327a] text-white font-bold text-xs shrink-0 shadow-sm"
              >
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                {fetchingOnline ? "Fetching Online..." : "Fetch Online Details with Dipa"}
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1 sm:col-span-1">
                <Label htmlFor="i-name" className="font-bold">Institution Name *</Label>
                <Input id="i-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Takoradi Technical University" className="h-10 text-xs" />
              </div>
              <div className="space-y-1 sm:col-span-1">
                <Label htmlFor="i-cat" className="font-bold">Category *</Label>
                <select
                  id="i-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-xs font-semibold focus:outline-none"
                >
                  {INSTITUTION_CATEGORIES.map((cat) => (
                    <option key={cat.key} value={cat.label}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1 sm:col-span-1">
                <Label htmlFor="i-loc" className="font-bold">Location *</Label>
                <Input id="i-loc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Takoradi, Western Region" className="h-10 text-xs" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="i-cost" className="font-bold">Estimated Cost / Tuition Fees (USD $)</Label>
                <Input id="i-cost" value={estimatedCost} onChange={(e) => setEstimatedCost(e.target.value)} placeholder="e.g. $1,200/yr (Int'l) | GHS 4,500/yr (Local)" className="h-10 text-xs" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="i-web" className="font-bold">Official Website URL</Label>
                <Input id="i-web" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://ttu.edu.gh" className="h-10 text-xs" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="i-class" className="font-bold">Institution Class / Category Tier</Label>
                <Input id="i-class" value={institutionClass} onChange={(e) => setInstitutionClass(e.target.value)} placeholder="e.g. Flagship Technical University / Premier SHS" className="h-10 text-xs" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="i-rating" className="font-bold">Quality Rating / Accreditation Rank</Label>
                <Input id="i-rating" value={qualityRating} onChange={(e) => setQualityRating(e.target.value)} placeholder="e.g. 4.9/5 Stars - Premier Top Tier" className="h-10 text-xs" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="i-cover" className="font-bold">Cover Image URL</Label>
              <Input id="i-cover" value={cover} onChange={(e) => setCover(e.target.value)} placeholder="https://images.unsplash.com/..." className="h-10 text-xs" />

              <div className="border border-dashed rounded-xl p-4 bg-slate-50 text-center relative cursor-pointer hover:bg-slate-100/55 transition-colors">
                <Input type="file" accept="image/png, image/jpeg, image/webp" onChange={handleImageUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                <UploadCloud className="h-6 w-6 text-slate-400 mx-auto mb-2" />
                <p className="font-semibold text-slate-600 text-xs">Upload Cover Image Fallback (PNG, JPG, WEBP)</p>
                {uploadedImageName && (
                  <div className="mt-3 inline-flex items-center gap-1.5 bg-white border px-3 py-1.5 rounded-full text-[10px] text-slate-700 font-medium">
                    <ImageIcon className="h-3.5 w-3.5 text-blue-500" />
                    <span>{uploadedImageName}</span>
                    <span className="text-[9px] uppercase font-bold text-emerald-600">({uploadStatus})</span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="i-campus" className="font-bold">Campus Description</Label>
              <Textarea id="i-campus" value={campusDescription} onChange={(e) => setCampusDescription(e.target.value)} placeholder="Substantive narrative about the institution's campus, facilities, and mission..." className="min-h-[60px]" />
            </div>

            <div className="space-y-1">
              <Label htmlFor="i-progs" className="font-bold">Available Programs & Modules</Label>
              <Textarea id="i-progs" value={availablePrograms} onChange={(e) => setAvailablePrograms(e.target.value)} placeholder="Key faculties, diplomas, degree programs offered..." className="min-h-[60px]" />
            </div>

            <div className="space-y-1">
              <Label htmlFor="i-reqs" className="font-bold">Entry Admission Requirements</Label>
              <Textarea id="i-reqs" value={entryRequirements} onChange={(e) => setEntryRequirements(e.target.value)} placeholder="WASSCE passes, CTVET certificates, age or transcript requirements..." className="min-h-[60px]" />
            </div>

            <Button type="submit" className="action-bg w-full font-bold py-2.5 mt-4 text-xs">
              {activeInst ? "Save Revised Institution" : "Publish Institution to Catalog"}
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
                Review & Edit Dipa Institution Discovery
              </DialogTitle>
              <DialogDescription className="text-xs">
                Edit discovered details live before saving or publishing to the catalog.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 text-xs">
              <div className="flex justify-between items-center bg-slate-100 p-3 rounded-lg border">
                <span className="font-bold text-slate-700">Intel Record ID: {activeIntel.id}</span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    type="button"
                    onClick={handleLookupIntelOnline}
                    disabled={fetchingOnline}
                    className="bg-[#5B3E96] hover:bg-[#4a327a] text-white text-xs font-bold shadow-sm"
                  >
                    <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                    {fetchingOnline ? "Fetching Online..." : "Fetch Real Details Online with Dipa"}
                  </Button>
                  <Button
                    size="sm"
                    type="button"
                    onClick={() => handleCopyDetails(activeIntel)}
                    className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold"
                  >
                    <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy Full Details
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Institution Name *</Label>
                  <Input value={intelName} onChange={(e) => setIntelName(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Location / City *</Label>
                  <Input value={intelLocation} onChange={(e) => setIntelLocation(e.target.value)} className="h-9 text-xs" />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Category</Label>
                  <select
                    value={intelCategory}
                    onChange={(e) => setIntelCategory(e.target.value)}
                    className="w-full h-9 text-xs border rounded-md px-2 bg-white"
                  >
                    {INSTITUTION_CATEGORIES.map((cat) => (
                      <option key={cat.key} value={cat.key}>{cat.label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Estimated Cost / Fees (USD $)</Label>
                  <Input value={intelCost} onChange={(e) => setIntelCost(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Official Website URL</Label>
                  <Input value={intelWebsite} onChange={(e) => setIntelWebsite(e.target.value)} className="h-9 text-xs" />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Institution Class / Tier</Label>
                  <Input value={intelClass} onChange={(e) => setIntelClass(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Quality Rating / Accreditation</Label>
                  <Input value={intelQuality} onChange={(e) => setIntelQuality(e.target.value)} className="h-9 text-xs" />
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
                <Label className="font-bold text-slate-800">Substantive Campus Description</Label>
                <Textarea value={intelDescription} onChange={(e) => setIntelDescription(e.target.value)} className="min-h-[70px] text-xs" />
              </div>

              <div className="space-y-1">
                <Label className="font-bold text-slate-800">Available Programs & Modules</Label>
                <Textarea value={intelPrograms} onChange={(e) => setIntelPrograms(e.target.value)} className="min-h-[60px] text-xs" />
              </div>

              <div className="space-y-1">
                <Label className="font-bold text-slate-800">Entry Admission Requirements</Label>
                <Textarea value={intelRequirements} onChange={(e) => setIntelRequirements(e.target.value)} className="min-h-[60px] text-xs" />
              </div>

              <div className="space-y-1.5 pt-2 border-t">
                <Label htmlFor="admin-notes-inst" className="font-bold text-slate-800">
                  Administrator Notes
                </Label>
                <Textarea
                  id="admin-notes-inst"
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
                    onClick={() => handleRemoveIntel(activeIntel)}
                    className="text-xs text-rose-600 hover:bg-rose-50 border-rose-200 font-semibold disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" /> Remove Discovery
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={actionProcessingId === activeIntel.id}
                    onClick={() => handleUpdateStatus(activeIntel.id, "REJECTED")}
                    className="text-xs text-rose-700 disabled:opacity-50"
                  >
                    Reject
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={actionProcessingId === activeIntel.id}
                    onClick={() => handleUpdateStatus(activeIntel.id, "REVIEW_LATER")}
                    className="text-xs text-indigo-700 disabled:opacity-50"
                  >
                    Save for Later
                  </Button>

                  {activeIntel.detectionType === "NEW" && (
                    <Button
                      size="sm"
                      disabled={actionProcessingId === activeIntel.id}
                      onClick={() => handleApproveAndPublish(activeIntel)}
                      className="text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
                    >
                      {actionProcessingId === activeIntel.id ? "Publishing..." : "Approve & Publish to Catalog"}
                    </Button>
                  )}

                  {activeIntel.detectionType === "UPDATE" && (
                    <Button
                      size="sm"
                      disabled={actionProcessingId === activeIntel.id}
                      onClick={() => handleApplyUpdate(activeIntel)}
                      className="text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white disabled:opacity-50"
                    >
                      {actionProcessingId === activeIntel.id ? "Updating..." : "Enhance Existing Catalog Entry"}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Confirmation Dialog for Institution Deletion */}
      <AlertDialog open={!!pendingDeleteInst} onOpenChange={(open) => !open && setPendingDeleteInst(null)}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-rose-600 font-bold">
              <Trash2 className="h-5 w-5" /> Confirm Permanent Deletion
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-slate-600">
              Are you sure you want to permanently delete <strong className="text-slate-900">{pendingDeleteInst?.name}</strong>?
              This will purge the record from the catalog and any linked intel discovery queue items across database servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingInst} className="text-xs">Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deletingInst}
              onClick={(e) => {
                e.preventDefault();
                handleConfirmDeleteInst();
              }}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs"
            >
              {deletingInst ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Deleting...
                </>
              ) : (
                "Delete Institution"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
