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
  Compass,
  Sparkles,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  GitCompare,
  ArrowRight,
  DollarSign,
  Briefcase,
  GraduationCap,
  Copy,
  Check,
  RotateCcw,
  AlertTriangle,
  FileText,
  HelpCircle,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import { CAREER_CATEGORIES } from "@/lib/careerCategories";
import { DipaQuotaBanner } from "@/components/admin/DipaQuotaBanner";
import type { CareerIntelRecord, DetectionType, IntelStatus, Career } from "@/lib/types";

export default function AdminCareers() {
  const rawCareers = useApp((s) => s.careers);
  const careers = Array.isArray(rawCareers) ? rawCareers : [];
  const saveCareer = useApp((s) => s.saveCareer);
  const deleteCareer = useApp((s) => s.removeCareer);

  // Career Intel store hooks
  const rawCareerIntel = useApp((s) => s.careerIntel);
  const careerIntelRecords = Array.isArray(rawCareerIntel) ? rawCareerIntel : [];
  const runDipaScan = useApp((s) => s.runDipaCareerIntelScan);
  const updateIntelStatus = useApp((s) => s.updateCareerIntelStatus);
  const updateIntelRecord = useApp((s) => s.updateCareerIntelRecord);
  const removeIntelRecord = useApp((s) => s.removeCareerIntel);
  const createFromIntel = useApp((s) => s.createCareerFromIntel);
  const applyUpdateFromIntel = useApp((s) => s.applyIntelUpdateToCareer);
  const uploadCover = useApp((s) => s.uploadCover);

  // Workspace Mode: Catalog vs Dipa Intel
  const [activeTab, setActiveTab] = useState<"catalog" | "intel">("catalog");

  // Form states for manual career creation/editing
  const [open, setOpen] = useState(false);
  const [activeCareer, setActiveCareer] = useState<any>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("ICT");
  const [focusPrograms, setFocusPrograms] = useState("");
  const [description, setDescription] = useState("");
  const [income, setIncome] = useState("");
  const [training, setTraining] = useState("");
  const [apprenticeships, setApprenticeships] = useState("");
  const [startingAfterJhs, setStartingAfterJhs] = useState("");
  const [partTime, setPartTime] = useState("");
  const [opportunities, setOpportunities] = useState("");
  const [benefits, setBenefits] = useState("");
  const [risks, setRisks] = useState("");
  const [challenges, setChallenges] = useState("");
  const [jurisdictions, setJurisdictions] = useState("");
  const [customThinkDeeper, setCustomThinkDeeper] = useState("");

  // Dipa Scan & Intel states
  const [scanning, setScanning] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  // Default filter to ACTIVE_QUEUE so actioned/published/rejected items immediately hide
  const [selectedStatus, setSelectedStatus] = useState<string>("ACTIVE_QUEUE");

  // Idempotence & Processing Lock
  const [actionProcessingId, setActionProcessingId] = useState<string | null>(null);

  // Intel Review Modal State & Editable Fields
  const [activeIntel, setActiveIntel] = useState<CareerIntelRecord | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");
  const [intelTitle, setIntelTitle] = useState("");
  const [intelCategory, setIntelCategory] = useState("ICT");
  const [intelFocusPrograms, setIntelFocusPrograms] = useState("");
  const [intelDescription, setIntelDescription] = useState("");
  const [intelIncome, setIntelIncome] = useState("");
  const [intelJurisdiction, setIntelJurisdiction] = useState("");
  const [intelAcademicReqs, setIntelAcademicReqs] = useState("");
  const [intelApprenticeships, setIntelApprenticeships] = useState("");
  const [intelHybrid, setIntelHybrid] = useState("");
  const [intelOpportunities, setIntelOpportunities] = useState("");
  const [intelBenefits, setIntelBenefits] = useState("");
  const [intelRisks, setIntelRisks] = useState("");
  const [intelChallenges, setIntelChallenges] = useState("");
  const [intelThinkDeeper, setIntelThinkDeeper] = useState("");
  const [intelCover, setIntelCover] = useState("");
  const [savingIntel, setSavingIntel] = useState(false);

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
      setStartingAfterJhs(c.startingAfterJhs || "");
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
      setStartingAfterJhs("");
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

    const payload: Career = {
      id: activeCareer ? activeCareer.id : uid(),
      name,
      category,
      focusPrograms,
      description,
      income,
      training,
      apprenticeships,
      startingAfterJhs,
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
      toast.success(`Career Pathway ${activeCareer ? "updated" : "published"} successfully! Live on user catalog.`);
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save this pathway.");
    }
  };

  const setCareerPublished = async (c: any, published: boolean) => {
    try {
      await saveCareer({ ...c, published });
      if (published) toast.success(`"${c.name}" published directly to user catalog.`);
      else toast.warning(`"${c.name}" pathway reverted to draft mode.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update this pathway.");
    }
  };

  // Intel Actions
  const handleRunScan = async () => {
    setScanning(true);
    try {
      const res = await runDipaScan();
      if (res.quotaReached) {
        toast.warning("Weekly quota exhausted: You have reached the limit of 10 career discoveries for this week.");
      } else if (res.addedCount > 0) {
        toast.success(`Dipa discovered ${res.addedCount} new career opportunities!`);
      } else if (res.noNewItems) {
        toast.info("No new items found: All discovered careers in the scan pool have already been ingested or suppressed.");
      } else {
        toast.info("Dipa scan complete: All active career intelligence records are up to date.");
      }
    } catch (err) {
      toast.error("Dipa scan encountered a transient error.");
    } finally {
      setScanning(false);
    }
  };

  const formatCareerIntelToText = (rec: CareerIntelRecord) => {
    return `CAREER DISCOVERY: ${rec.careerTitle}
Category: ${rec.category}
Focus Programs: ${rec.focusPrograms}
Estimated Income: ${rec.estimatedIncome}
Jurisdiction Relevance: ${rec.jurisdictionRelevance}

PATHWAY DESCRIPTION:
${rec.description}

REQUIRED SKILLS & CAPABILITIES:
${rec.requiredSkills || "N/A"}

CAREER PROGRESSION:
${rec.careerProgression || "N/A"}

GEOGRAPHIC DEMAND CONTEXT:
${rec.countryDemandContext || "N/A"}

COUNTRY SALARY CONTEXT:
${rec.countrySalaryContext || "N/A"}

LICENSING REQUIREMENTS:
${rec.licensingRequirements || "N/A"}

JURISDICTION ENTRY DIFFERENCES:
${rec.jurisdictionEntryDifferences || "N/A"}

ACADEMIC TRAINING & REQUIREMENTS:
${rec.academicRequirements}

REQUIRED SUBJECTS & GRADES:
${rec.requiredSubjectsGrades || "N/A"}

ALTERNATIVE ENTRY ROUTES:
${rec.alternativeEntryRoutes || "N/A"}

APPRENTICESHIP PATHWAY:
${rec.hasApprenticeshipOption}

PART-TIME / HYBRID ADAPTABILITY:
${rec.hybridAdaptability}

MARKET OPPORTUNITIES:
${rec.marketOpportunities}

PROS & BENEFITS:
${rec.benefits}

CONS & RISKS:
${rec.risks}

DAY-TO-DAY CHALLENGES:
${rec.challenges}

THINK DEEPER EVALUATION SCENARIO:
${rec.thinkDeeperScenario || "Auto-generated by Dipa"}`;
  };

  const handleCopyDetails = (record: CareerIntelRecord) => {
    try {
      const textToCopy = formatCareerIntelToText(record);
      navigator.clipboard.writeText(textToCopy);
      toast.success("Career details copied to clipboard!");
    } catch (err) {
      toast.error("Could not copy to clipboard.");
    }
  };

  const handleOpenReview = (record: CareerIntelRecord) => {
    setActiveIntel(record);
    setAdminNotes(record.reviewNotes || "");
    setIntelTitle(record.careerTitle || "");
    setIntelCategory(record.category || "ICT");
    setIntelFocusPrograms(record.focusPrograms || "");
    setIntelDescription(record.description || "");
    setIntelIncome(record.estimatedIncome || "");
    setIntelJurisdiction(record.jurisdictionRelevance || "");
    setIntelAcademicReqs(record.academicRequirements || "");
    setIntelApprenticeships(record.hasApprenticeshipOption || "");
    setIntelHybrid(record.hybridAdaptability || "");
    setIntelOpportunities(record.marketOpportunities || "");
    setIntelBenefits(record.benefits || "");
    setIntelRisks(record.risks || "");
    setIntelChallenges(record.challenges || "");
    setIntelThinkDeeper(record.thinkDeeperScenario || "");
    setIntelCover(record.coverImage || "");
    setReviewModalOpen(true);
  };

  const handleSaveIntelEdits = async () => {
    if (!activeIntel) return;
    setSavingIntel(true);
    try {
      await updateIntelRecord(activeIntel.id, {
        careerTitle: intelTitle,
        category: intelCategory,
        focusPrograms: intelFocusPrograms,
        description: intelDescription,
        estimatedIncome: intelIncome,
        jurisdictionRelevance: intelJurisdiction,
        academicRequirements: intelAcademicReqs,
        hasApprenticeshipOption: intelApprenticeships,
        hybridAdaptability: intelHybrid,
        marketOpportunities: intelOpportunities,
        benefits: intelBenefits,
        risks: intelRisks,
        challenges: intelChallenges,
        thinkDeeperScenario: intelThinkDeeper,
        coverImage: intelCover,
        reviewNotes: adminNotes,
      });
      toast.success("Career intelligence edits saved in real-time!");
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
        careerTitle: intelTitle,
        category: intelCategory,
        focusPrograms: intelFocusPrograms,
        description: intelDescription,
        estimatedIncome: intelIncome,
        jurisdictionRelevance: intelJurisdiction,
        academicRequirements: intelAcademicReqs,
        hasApprenticeshipOption: intelApprenticeships,
        hybridAdaptability: intelHybrid,
        marketOpportunities: intelOpportunities,
        benefits: intelBenefits,
        risks: intelRisks,
        challenges: intelChallenges,
        thinkDeeperScenario: intelThinkDeeper,
        coverImage: intelCover,
        reviewNotes: adminNotes,
        status,
      });
      toast.success(`Career intelligence status updated to ${status.replace("_", " ")}`);
      setReviewModalOpen(false);
    } catch (err) {
      toast.error("Could not update status.");
    } finally {
      setActionProcessingId(null);
    }
  };

  // Deletion modal state
  const [pendingDeleteCareer, setPendingDeleteCareer] = useState<Career | null>(null);
  const [deletingCareer, setDeletingCareer] = useState(false);

  const handleConfirmDeleteCareer = async () => {
    if (!pendingDeleteCareer) return;
    setDeletingCareer(true);
    try {
      await deleteCareer(pendingDeleteCareer.id);
      const matchingIntel = careerIntelRecords.find(
        (rec) => rec.existingCareerId === pendingDeleteCareer.id || rec.careerTitle.toLowerCase() === pendingDeleteCareer.name.toLowerCase()
      );
      if (matchingIntel) {
        await removeIntelRecord(matchingIntel.id);
      }
      toast.success(`"${pendingDeleteCareer.name}" permanently removed from published catalog.`);
      setPendingDeleteCareer(null);
    } catch (err: any) {
      toast.error(err?.message || "Could not remove career pathway.");
    } finally {
      setDeletingCareer(false);
    }
  };

  const handleRemoveIntel = async (record: CareerIntelRecord) => {
    if (actionProcessingId) return;
    setActionProcessingId(record.id);
    try {
      await removeIntelRecord(record.id);
      const matchingCareer = careers.find(
        (c) => c.id === record.existingCareerId || c.name.toLowerCase() === record.careerTitle.toLowerCase()
      );
      if (matchingCareer) {
        await deleteCareer(matchingCareer.id);
      }
      toast.success(`Removed "${record.careerTitle}" from discovery queue and catalog.`);
      setReviewModalOpen(false);
    } catch (err: any) {
      toast.error(err?.message || "Could not remove record.");
    } finally {
      setActionProcessingId(null);
    }
  };

  const handleApproveAndPublish = async (record: CareerIntelRecord) => {
    if (actionProcessingId) return;
    setActionProcessingId(record.id);
    try {
      await updateIntelRecord(record.id, {
        careerTitle: intelTitle,
        category: intelCategory,
        focusPrograms: intelFocusPrograms,
        description: intelDescription,
        estimatedIncome: intelIncome,
        jurisdictionRelevance: intelJurisdiction,
        academicRequirements: intelAcademicReqs,
        hasApprenticeshipOption: intelApprenticeships,
        hybridAdaptability: intelHybrid,
        marketOpportunities: intelOpportunities,
        benefits: intelBenefits,
        risks: intelRisks,
        challenges: intelChallenges,
        thinkDeeperScenario: intelThinkDeeper,
        coverImage: intelCover,
        reviewNotes: adminNotes,
      });
      const newCareer = await createFromIntel(record.id);
      if (newCareer) {
        toast.success(`Approved & Published! "${newCareer.name}" is now live on the learner Career Pathway catalog.`);
        setReviewModalOpen(false);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to approve and publish career pathway.");
    } finally {
      setActionProcessingId(null);
    }
  };

  const handleApplyUpdate = async (record: CareerIntelRecord) => {
    if (actionProcessingId) return;
    setActionProcessingId(record.id);
    try {
      await updateIntelRecord(record.id, {
        careerTitle: intelTitle,
        category: intelCategory,
        focusPrograms: intelFocusPrograms,
        description: intelDescription,
        estimatedIncome: intelIncome,
        jurisdictionRelevance: intelJurisdiction,
        academicRequirements: intelAcademicReqs,
        hasApprenticeshipOption: intelApprenticeships,
        hybridAdaptability: intelHybrid,
        marketOpportunities: intelOpportunities,
        benefits: intelBenefits,
        risks: intelRisks,
        challenges: intelChallenges,
        thinkDeeperScenario: intelThinkDeeper,
        coverImage: intelCover,
        reviewNotes: adminNotes,
      });
      const updated = await applyUpdateFromIntel(record.id);
      if (updated) {
        toast.success(`Updated existing career pathway "${updated.name}" with verified intelligence!`);
        setReviewModalOpen(false);
      }
    } catch (err) {
      toast.error("Failed to apply update to existing career pathway.");
    } finally {
      setActionProcessingId(null);
    }
  };

  // Filter Intel records
  const filteredIntel = careerIntelRecords.filter((rec) => {
    if (!rec) return false;
    const matchesSearch =
      !searchTerm ||
      (rec.careerTitle || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (rec.category || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (rec.description || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (rec.focusPrograms || "").toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = selectedType === "ALL" || rec.detectionType === selectedType;

    let matchesStatus = true;
    if (selectedStatus === "ACTIVE_QUEUE") {
      matchesStatus = rec.status === "PENDING_REVIEW" || rec.status === "REVIEW_LATER";
    } else if (selectedStatus !== "ALL") {
      matchesStatus = rec.status === selectedStatus;
    }

    return matchesSearch && matchesType && matchesStatus;
  });

  const pendingIntelCount = careerIntelRecords.filter((r) => r && r.status === "PENDING_REVIEW").length;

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
            <XCircle className="h-3 w-3" /> DEPRECATED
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
    <AdminLayout activeKey="careers">
      {/* Header Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A] flex items-center gap-2">
            <Compass className="h-6 w-6 text-[#5B3E96]" /> Career & Intel System
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Discover emerging & modern career pathways, review Dipa labor market discoveries, and publish directly to the learner catalog.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => handleOpenForm()} className="action-bg font-bold text-xs px-4 h-10">
            <Plus className="h-4 w-4 mr-1.5" /> Manual Add Career Pathway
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
          <Compass className="h-4 w-4" /> Published Catalog ({careers.length})
        </button>

        <button
          onClick={() => setActiveTab("intel")}
          className={`pb-3 px-4 text-xs font-bold transition-colors border-b-2 flex items-center gap-2 relative ${
            activeTab === "intel"
              ? "border-[#5B3E96] text-[#5B3E96]"
              : "border-transparent text-muted-foreground hover:text-slate-900"
          }`}
        >
          <Sparkles className="h-4 w-4 text-[#5B3E96]" /> Career Intel (Dipa Discoveries)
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
          {careers.length === 0 ? (
            <EmptyState title="No career pathways published" description="Add career guides manually or approve emerging career discoveries from Career Intel." />
          ) : (
            <div className="surface border bg-card rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b bg-slate-50 text-muted-foreground font-bold uppercase tracking-wider">
                    <th className="p-4">Career Pathway</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Focus Programs</th>
                    <th className="p-4">Yearly Income Est. ($ USD)</th>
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
                        <Badge variant="outline" className="text-[10px] font-bold uppercase text-[#5B3E96] border-purple-200 bg-purple-50">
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
                          onClick={() => setPendingDeleteCareer(c)}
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
                placeholder="Filter discoveries by title, category, focus programs..."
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
              title="No career discoveries match your filter"
              description="Actioned and published records are automatically cleaned up from the active discovery queue. Click 'Run Dipa Career Search' to scan for new labor market opportunities."
            />
          ) : (
            <div className="space-y-4">
              {filteredIntel.map((record) => {
                const matchedExisting = record.existingCareerId
                  ? careers.find((c) => c.id === record.existingCareerId)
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

                        <h3 className="text-base font-bold text-slate-900">{record.careerTitle}</h3>

                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Briefcase className="h-3.5 w-3.5 text-slate-500" /> Focus Programs: <span className="font-semibold text-slate-700">{record.focusPrograms}</span>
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
                        <span className="font-bold text-slate-900">Pathway Description: </span>
                        {record.description}
                      </p>

                      <div className="grid gap-3 sm:grid-cols-3 pt-2 border-t border-slate-200 text-[11px]">
                        <div>
                          <span className="text-muted-foreground font-semibold flex items-center gap-1">
                            <DollarSign className="h-3.5 w-3.5 text-emerald-600" /> Yearly Income ($ USD):
                          </span>
                          <p className="font-bold text-emerald-700 mt-0.5">{record.estimatedIncome}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground font-semibold flex items-center gap-1">
                            <GraduationCap className="h-3.5 w-3.5 text-slate-500" /> Training & Requirements:
                          </span>
                          <p className="font-semibold text-slate-800 mt-0.5 line-clamp-2">{record.academicRequirements}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground font-semibold flex items-center gap-1">
                            <Briefcase className="h-3.5 w-3.5 text-indigo-600" /> Apprenticeship Option:
                          </span>
                          <p className="font-semibold text-slate-800 mt-0.5 line-clamp-2">{record.hasApprenticeshipOption}</p>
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
                        Inspect Full Career Intelligence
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
                              className="text-xs text-rose-700 disabled:opacity-50"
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
                          className="text-xs text-slate-500 hover:text-rose-700 disabled:opacity-50"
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

      {/* Dialog for Manual Add / Edit Career */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold text-[#0F172A]">
              {activeCareer ? "Edit Career Pathway" : "Add New Career Pathway"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configure salary expectations in USD ($), training timelines, practical apprenticeships, pros/cons and local jurisdiction parameters.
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
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-xs font-semibold focus:outline-none"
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
              <Textarea id="c-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Substantive overview of what this career entails..." className="min-h-[60px]" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="c-income" className="font-bold">Estimated Yearly Income ($ USD)</Label>
                <Input id="c-income" value={income} onChange={(e) => setIncome(e.target.value)} placeholder="e.g. $35,000 - $80,000 / Year" className="h-10 text-xs" />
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
              <Textarea id="c-app" value={apprenticeships} onChange={(e) => setApprenticeships(e.target.value)} placeholder="Hands-on training, field placements..." className="min-h-[50px]" />
            </div>

            <div className="space-y-1">
              <Label htmlFor="c-jhs" className="font-bold text-amber-900 flex items-center gap-1">
                <GraduationCap className="h-4 w-4 text-amber-700" />
                Starting Right After JHS Pathway
              </Label>
              <Textarea id="c-jhs" value={startingAfterJhs} onChange={(e) => setStartingAfterJhs(e.target.value)} placeholder="Direct TVET craft certificates, BECE entry pathways, apprenticeship modules for JHS graduates..." className="min-h-[50px] bg-amber-50/50 border-amber-200" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="c-part" className="font-bold">Part-Time / Hybrid Adaptability</Label>
                <Textarea id="c-part" value={partTime} onChange={(e) => setPartTime(e.target.value)} placeholder="Flexible options, remote..." className="min-h-[50px]" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="c-opp" className="font-bold">Market Outlook & Opportunities</Label>
                <Textarea id="c-opp" value={opportunities} onChange={(e) => setOpportunities(e.target.value)} placeholder="Target industry growth rate..." className="min-h-[50px]" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="c-ben" className="font-bold">Pros & Benefits</Label>
                <Textarea id="c-ben" value={benefits} onChange={(e) => setBenefits(e.target.value)} placeholder="Career stability, high growth..." className="min-h-[50px]" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="c-risk" className="font-bold">Cons & Professional Risks</Label>
                <Textarea id="c-risk" value={risks} onChange={(e) => setRisks(e.target.value)} placeholder="Physical strains, high licensing fees..." className="min-h-[50px]" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="c-chall" className="font-bold">Day-To-Day Challenges</Label>
                <Textarea id="c-chall" value={challenges} onChange={(e) => setChallenges(e.target.value)} placeholder="Long commuting shifts..." className="min-h-[50px]" />
              </div>
            </div>

            <div className="space-y-1 p-3 bg-purple-50 rounded-xl border border-purple-100">
              <Label htmlFor="c-think" className="font-bold text-[#5B3E96]">Dipa Scenario Context</Label>
              <Textarea
                id="c-think"
                value={customThinkDeeper}
                onChange={(e) => setCustomThinkDeeper(e.target.value)}
                placeholder="Specific scenario for Dipa evaluation..."
                className="bg-background min-h-[60px]"
              />
            </div>

            <Button type="submit" className="action-bg w-full font-bold py-2.5 mt-4 text-xs">
              {activeCareer ? "Save Revised Pathway" : "Publish Career Pathway"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Review Modal Dialog for Career Intel */}
      {activeIntel && (
        <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1">
                {getDetectionBadge(activeIntel.detectionType)}
                {getIntelStatusBadge(activeIntel.status)}
              </div>
              <DialogTitle className="font-serif text-lg font-bold text-slate-900">
                Review & Edit Dipa Career Discovery
              </DialogTitle>
              <DialogDescription className="text-xs">
                Edit career pathway intelligence live before saving or publishing to the catalog.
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
                  <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy Full Career Details
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Career Title *</Label>
                  <Input value={intelTitle} onChange={(e) => setIntelTitle(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Category / Sector</Label>
                  <Input value={intelCategory} onChange={(e) => setIntelCategory(e.target.value)} className="h-9 text-xs" />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Focus Programs</Label>
                  <Input value={intelFocusPrograms} onChange={(e) => setIntelFocusPrograms(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Estimated Income</Label>
                  <Input value={intelIncome} onChange={(e) => setIntelIncome(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Jurisdiction Relevance</Label>
                  <Input value={intelJurisdiction} onChange={(e) => setIntelJurisdiction(e.target.value)} className="h-9 text-xs" />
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
                <Label className="font-bold text-slate-800">Substantive Pathway Description</Label>
                <Textarea value={intelDescription} onChange={(e) => setIntelDescription(e.target.value)} className="min-h-[70px] text-xs" />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Academic Training & Educational Requirements</Label>
                  <Textarea value={intelAcademicReqs} onChange={(e) => setIntelAcademicReqs(e.target.value)} className="min-h-[60px] text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Apprenticeship & Practical Pathways</Label>
                  <Textarea value={intelApprenticeships} onChange={(e) => setIntelApprenticeships(e.target.value)} className="min-h-[60px] text-xs" />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Part-Time / Hybrid Adaptability</Label>
                  <Input value={intelHybrid} onChange={(e) => setIntelHybrid(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Market Opportunities</Label>
                  <Input value={intelOpportunities} onChange={(e) => setIntelOpportunities(e.target.value)} className="h-9 text-xs" />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label className="font-bold text-emerald-800">Pros & Benefits</Label>
                  <Textarea value={intelBenefits} onChange={(e) => setIntelBenefits(e.target.value)} className="min-h-[50px] text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-rose-800">Cons & Professional Risks</Label>
                  <Textarea value={intelRisks} onChange={(e) => setIntelRisks(e.target.value)} className="min-h-[50px] text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-amber-800">Day-To-Day Challenges</Label>
                  <Textarea value={intelChallenges} onChange={(e) => setIntelChallenges(e.target.value)} className="min-h-[50px] text-xs" />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="font-bold text-[#5B3E96]">Dipa Scenario & Evaluation Context</Label>
                <Textarea value={intelThinkDeeper} onChange={(e) => setIntelThinkDeeper(e.target.value)} className="min-h-[50px] text-xs" />
              </div>

              <div className="space-y-1.5 pt-2 border-t">
                <Label htmlFor="admin-notes-career" className="font-bold text-slate-800">
                  Administrator Notes
                </Label>
                <Textarea
                  id="admin-notes-career"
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

                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={actionProcessingId === activeIntel.id}
                    onClick={() => handleRemoveIntel(activeIntel)}
                    className="text-xs text-slate-500 hover:text-rose-700 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" /> Remove Discovery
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

      {/* Confirmation Modal for Permanent Catalog & Intel Deletion */}
      <AlertDialog open={!!pendingDeleteCareer} onOpenChange={(open) => !open && setPendingDeleteCareer(null)}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif text-lg font-bold text-slate-900">
              Remove "{pendingDeleteCareer?.name}"?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-slate-600 leading-relaxed">
              This action will permanently delete this career pathway from the published learner catalog, purge it from Appwrite and Supabase databases, and un-link any associated Dipa discovery queue items.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="pt-2">
            <AlertDialogCancel disabled={deletingCareer} className="text-xs font-semibold">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deletingCareer}
              onClick={(e) => {
                e.preventDefault();
                handleConfirmDeleteCareer();
              }}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5"
            >
              {deletingCareer ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
              {deletingCareer ? "Deleting Pathway..." : "Permanently Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
