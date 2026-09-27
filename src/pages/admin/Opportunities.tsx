import { useState, useMemo } from "react";
import { useApp } from "@/lib/store";
import { AdminLayout } from "./AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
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
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  Briefcase,
  Search,
  Plus,
  Edit2,
  Trash2,
  Globe,
  ExternalLink,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Eye,
  Building2,
  MapPin,
  Calendar,
  Clock,
  Mail,
  FileText,
  Filter,
  UploadCloud,
} from "lucide-react";
import type { Opportunity, OpportunityIntelRecord, OpportunityStatus, OpportunityLocationMode } from "@/lib/types";
import { OPPORTUNITY_CATEGORIES, LOCATION_MODES, COUNTRY_OPTIONS } from "@/lib/opportunityCategories";
import { DipaQuotaBanner } from "@/components/admin/DipaQuotaBanner";

export default function AdminOpportunities() {
  const rawOpps = useApp((s) => s.opportunities);
  const opportunities = Array.isArray(rawOpps) ? rawOpps : [];
  const rawIntel = useApp((s) => s.opportunityIntel);
  const opportunityIntel = Array.isArray(rawIntel) ? rawIntel : [];
  const addOpportunity = useApp((s) => s.addOpportunity);
  const updateOpportunity = useApp((s) => s.updateOpportunity);
  const deleteOpportunity = useApp((s) => s.deleteOpportunity);
  const publishOpportunityIntel = useApp((s) => s.publishOpportunityIntel);
  const updateIntelRecord = useApp((s) => s.updateOpportunityIntelRecord);
  const runDipaOpportunityScan = useApp((s) => s.runDipaOpportunityScan);
  const uploadCover = useApp((s) => s.uploadCover);

  const [activeTab, setActiveTab] = useState<string>("published");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedCountry, setSelectedCountry] = useState("all");
  const [scanning, setScanning] = useState(false);

  // Deletion state
  const [pendingDeleteOpp, setPendingDeleteOpp] = useState<Opportunity | null>(null);
  const [deletingOpp, setDeletingOpp] = useState(false);

  const handleConfirmDeleteOpp = async () => {
    if (!pendingDeleteOpp) return;
    setDeletingOpp(true);
    try {
      await deleteOpportunity(pendingDeleteOpp.id);
      toast.success(`"${pendingDeleteOpp.name}" permanently removed.`);
      setPendingDeleteOpp(null);
    } catch (err: any) {
      toast.error(err?.message || "Could not delete opportunity.");
    } finally {
      setDeletingOpp(false);
    }
  };
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingOpp, setEditingOpp] = useState<Partial<Opportunity> | null>(null);

  // Review Intel Modal state & Editable Fields
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedIntel, setSelectedIntel] = useState<OpportunityIntelRecord | null>(null);
  const [intelName, setIntelName] = useState("");
  const [intelProvider, setIntelProvider] = useState("");
  const [intelCategory, setIntelCategory] = useState("Internship");
  const [intelCountry, setIntelCountry] = useState("Ghana");
  const [intelLocation, setIntelLocation] = useState("");
  const [intelLocationMode, setIntelLocationMode] = useState("Remote");
  const [intelDescription, setIntelDescription] = useState("");
  const [intelEligibility, setIntelEligibility] = useState("");
  const [intelRequirements, setIntelRequirements] = useState("");
  const [intelSkills, setIntelSkills] = useState("");
  const [intelRelevance, setIntelRelevance] = useState("");
  const [intelFunding, setIntelFunding] = useState("");
  const [intelDuration, setIntelDuration] = useState("");
  const [intelDeadline, setIntelDeadline] = useState("");
  const [intelAppUrl, setIntelAppUrl] = useState("");
  const [intelWebsite, setIntelWebsite] = useState("");
  const [intelEmail, setIntelEmail] = useState("");
  const [intelContactPage, setIntelContactPage] = useState("");
  const [intelCover, setIntelCover] = useState("");
  const [savingIntel, setSavingIntel] = useState(false);

  // Discovery filter controls
  const [discoveryCategory, setDiscoveryCategory] = useState("all");
  const [discoveryCountry, setDiscoveryCountry] = useState("Ghana");

  // Dipa scan handler
  const handleTriggerScan = async () => {
    setScanning(true);
    try {
      const res = await runDipaOpportunityScan();
      if (res.noNewItems) {
        toast.info("Discovery complete: All matching opportunities are already up to date.");
      } else if (res.added.length > 0) {
        toast.success(`Discovered ${res.added.length} new opportunities for admin review!`);
      } else {
        toast.info("Discovery scan finished. No new opportunities found at this time.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to execute Dipa discovery scan.");
    } finally {
      setScanning(false);
    }
  };

  // Filter published/draft opportunities
  const filteredOpportunities = useMemo(() => {
    return opportunities.filter((opp) => {
      // Tab filtering
      if (activeTab === "published" && (!opp.published || opp.status !== "published")) return false;
      if (activeTab === "draft" && (opp.published || opp.status !== "draft")) return false;
      if (activeTab === "closed" && opp.status !== "closed") return false;
      if (activeTab === "expired" && opp.status !== "expired") return false;
      if (activeTab === "rejected" && opp.status !== "rejected") return false;

      // Text query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mName = opp.name.toLowerCase().includes(q);
        const mProv = opp.provider.toLowerCase().includes(q);
        const mCat = opp.category.toLowerCase().includes(q);
        const mCountry = opp.country.toLowerCase().includes(q);
        if (!mName && !mProv && !mCat && !mCountry) return false;
      }

      // Category filter
      if (selectedCategory !== "all" && opp.category.toLowerCase() !== selectedCategory.toLowerCase()) {
        return false;
      }

      // Country filter
      if (selectedCountry !== "all" && !opp.country.toLowerCase().includes(selectedCountry.toLowerCase())) {
        return false;
      }

      return true;
    });
  }, [opportunities, activeTab, searchQuery, selectedCategory, selectedCountry]);

  // Intel pending review records
  const pendingIntelRecords = useMemo(() => {
    return opportunityIntel.filter((rec) => rec.status === "PENDING_REVIEW");
  }, [opportunityIntel]);

  // Save Add/Edit handler
  const handleSaveOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOpp?.name || !editingOpp?.provider || !editingOpp?.officialApplicationUrl) {
      toast.error("Opportunity name, provider, and official application URL are required.");
      return;
    }

    try {
      if (editingOpp.id) {
        await updateOpportunity(editingOpp.id, editingOpp);
        toast.success("Opportunity record updated successfully.");
      } else {
        const newOpp: Opportunity = {
          id: crypto.randomUUID(),
          name: editingOpp.name,
          provider: editingOpp.provider,
          category: editingOpp.category || "General Opportunity",
          country: editingOpp.country || "Ghana",
          location: editingOpp.location || "Accra",
          locationMode: editingOpp.locationMode || "Remote",
          description: editingOpp.description || "",
          eligibility: editingOpp.eligibility || "",
          requirements: editingOpp.requirements || "",
          requiredSkills: editingOpp.requiredSkills || "",
          careerRelevance: editingOpp.careerRelevance || "",
          funding: editingOpp.funding || "",
          duration: editingOpp.duration || "",
          deadline: editingOpp.deadline || "",
          status: (editingOpp.status as OpportunityStatus) || "published",
          published: editingOpp.status === "published" || editingOpp.published !== false,
          officialWebsite: editingOpp.officialWebsite || "",
          officialApplicationUrl: editingOpp.officialApplicationUrl,
          contactEmail: editingOpp.contactEmail || "",
          contactPage: editingOpp.contactPage || "",
          sourceUrl: editingOpp.sourceUrl || "",
          dateDiscovered: new Date().toISOString(),
          lastVerifiedDate: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        };
        await addOpportunity(newOpp);
        toast.success("New opportunity published successfully!");
      }
      setEditModalOpen(false);
      setEditingOpp(null);
    } catch (err: any) {
      toast.error(err?.message || "Could not save opportunity.");
    }
  };

  const handleOpenReviewIntel = (rec: OpportunityIntelRecord) => {
    setSelectedIntel(rec);
    setIntelName(rec.opportunityName || "");
    setIntelProvider(rec.provider || "");
    setIntelCategory(rec.category || "Internship");
    setIntelCountry(rec.country || "Ghana");
    setIntelLocation(rec.location || "");
    setIntelLocationMode(rec.locationMode || "Remote");
    setIntelDescription(rec.description || "");
    setIntelEligibility(rec.eligibility || "");
    setIntelRequirements(rec.requirements || "");
    setIntelSkills(rec.requiredSkills || "");
    setIntelRelevance(rec.careerRelevance || "");
    setIntelFunding(rec.funding || "");
    setIntelDuration(rec.duration || "");
    setIntelDeadline(rec.applicationDeadline || "");
    setIntelAppUrl(rec.officialApplicationUrl || rec.sourceUrl || "");
    setIntelWebsite(rec.officialWebsiteUrl || "");
    setIntelEmail(rec.contactEmail || "");
    setIntelContactPage(rec.contactPage || "");
    setIntelCover(rec.coverImage || "");
    setReviewModalOpen(true);
  };

  const handleSaveIntelEdits = async () => {
    if (!selectedIntel) return;
    setSavingIntel(true);
    try {
      await updateIntelRecord(selectedIntel.id, {
        opportunityName: intelName,
        provider: intelProvider,
        category: intelCategory,
        country: intelCountry,
        location: intelLocation,
        locationMode: intelLocationMode as OpportunityLocationMode,
        description: intelDescription,
        eligibility: intelEligibility,
        requirements: intelRequirements,
        requiredSkills: intelSkills,
        careerRelevance: intelRelevance,
        funding: intelFunding,
        duration: intelDuration,
        applicationDeadline: intelDeadline,
        officialApplicationUrl: intelAppUrl,
        officialWebsiteUrl: intelWebsite,
        contactEmail: intelEmail,
        contactPage: intelContactPage,
        coverImage: intelCover,
      });
      toast.success("Opportunity intelligence edits saved in real-time!");
    } catch (err) {
      toast.error("Could not save intelligence edits.");
    } finally {
      setSavingIntel(false);
    }
  };

  // Publish discovered intel
  const handlePublishIntel = async (intel: OpportunityIntelRecord) => {
    try {
      await updateIntelRecord(intel.id, {
        opportunityName: intelName || intel.opportunityName,
        provider: intelProvider || intel.provider,
        category: intelCategory || intel.category,
        country: intelCountry || intel.country,
        location: intelLocation || intel.location,
        locationMode: (intelLocationMode || intel.locationMode) as OpportunityLocationMode,
        description: intelDescription || intel.description,
        eligibility: intelEligibility || intel.eligibility,
        requirements: intelRequirements || intel.requirements,
        requiredSkills: intelSkills || intel.requiredSkills,
        careerRelevance: intelRelevance || intel.careerRelevance,
        funding: intelFunding || intel.funding,
        duration: intelDuration || intel.duration,
        applicationDeadline: intelDeadline || intel.applicationDeadline,
        officialApplicationUrl: intelAppUrl || intel.officialApplicationUrl,
        officialWebsiteUrl: intelWebsite || intel.officialWebsiteUrl,
        contactEmail: intelEmail || intel.contactEmail,
        contactPage: intelContactPage || intel.contactPage,
        coverImage: intelCover || intel.coverImage,
      });
      await publishOpportunityIntel(intel.id);
      toast.success(`Published "${intelName || intel.opportunityName}" to learner portal!`);
      setReviewModalOpen(false);
      setSelectedIntel(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to publish opportunity.");
    }
  };

  return (
    <AdminLayout activeKey="opportunities">
      <div className="space-y-6">
      {/* Dipa Real-Time Quota Banner */}
      <DipaQuotaBanner onRunScan={handleTriggerScan} scanning={scanning} />

      {/* Header & Main Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold font-serif text-slate-900 flex items-center gap-2.5">
            <Briefcase className="h-6 w-6 text-[#E87A24]" /> Opportunities Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Discover, review, edit, and publish verified internships, fellowships, bootcamps, apprenticeships, and enterprise programs.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <Button
            onClick={handleTriggerScan}
            disabled={scanning}
            className="bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs h-10 shadow-sm gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${scanning ? "animate-spin" : ""}`} />
            {scanning ? "Discovering..." : "Start Opportunity Discovery"}
          </Button>

          <Button
            onClick={() => {
              setEditingOpp({
                name: "",
                provider: "",
                category: "Internship",
                country: "Ghana",
                location: "Accra",
                locationMode: "Remote",
                description: "",
                eligibility: "",
                requirements: "",
                requiredSkills: "",
                careerRelevance: "",
                funding: "Fully Funded",
                duration: "3 Months",
                deadline: "",
                status: "published",
                published: true,
                officialWebsite: "",
                officialApplicationUrl: "",
                contactEmail: "",
                contactPage: "",
              });
              setEditModalOpen(true);
            }}
            className="bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold text-xs h-10 shadow-sm gap-1.5"
          >
            <Plus className="h-4 w-4" /> Add Opportunity
          </Button>
        </div>
      </div>

      {/* Discovery Controls Panel */}
      <div className="bg-purple-900/5 border border-purple-200/80 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-purple-950 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-purple-600" /> Dipa Discovery Engine Controls
          </h2>
          <Badge variant="outline" className="text-[11px] bg-purple-100/60 text-purple-800 border-purple-200">
            Priority: Ghanaian & Regional First
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="space-y-1">
            <Label className="text-xs font-semibold text-slate-700">Target Country / Jurisdiction</Label>
            <Select value={discoveryCountry} onValueChange={setDiscoveryCountry}>
              <SelectTrigger className="h-9 bg-white text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COUNTRY_OPTIONS.map((c) => (
                  <SelectItem key={c} value={c} className="text-xs">
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-semibold text-slate-700">Target Category</Label>
            <Select value={discoveryCategory} onValueChange={setDiscoveryCategory}>
              <SelectTrigger className="h-9 bg-white text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">All Categories (18+ Types)</SelectItem>
                {OPPORTUNITY_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat} className="text-xs">
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-end">
            <Button
              onClick={handleTriggerScan}
              disabled={scanning}
              variant="outline"
              className="w-full h-9 border-purple-300 text-purple-900 bg-white hover:bg-purple-50 text-xs font-bold gap-1.5"
            >
              <Filter className="h-3.5 w-3.5" /> Run Targeted Scan
            </Button>
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <TabsList className="bg-slate-100 p-1 rounded-xl h-auto">
            <TabsTrigger value="published" className="text-xs font-semibold px-4 py-2 rounded-lg">
              Published ({opportunities.filter((o) => o.published).length})
            </TabsTrigger>
            <TabsTrigger value="pending_review" className="text-xs font-semibold px-4 py-2 rounded-lg relative">
              Pending Review
              {pendingIntelRecords.length > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 text-[10px] bg-[#E87A24] text-white rounded-full font-bold">
                  {pendingIntelRecords.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="draft" className="text-xs font-semibold px-4 py-2 rounded-lg">
              Drafts ({opportunities.filter((o) => !o.published && o.status === "draft").length})
            </TabsTrigger>
            <TabsTrigger value="closed" className="text-xs font-semibold px-4 py-2 rounded-lg">
              Closed ({opportunities.filter((o) => o.status === "closed").length})
            </TabsTrigger>
            <TabsTrigger value="expired" className="text-xs font-semibold px-4 py-2 rounded-lg">
              Expired ({opportunities.filter((o) => o.status === "expired").length})
            </TabsTrigger>
          </TabsList>

          {/* Search & Category Filter bar */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search opportunities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs bg-white"
              />
            </div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="h-9 text-xs bg-white w-40">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">All Categories</SelectItem>
                {OPPORTUNITY_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c} className="text-xs">{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Tab 1: Published & Managed Catalog */}
        <TabsContent value="published" className="mt-4 space-y-4">
          {filteredOpportunities.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200">
              <Briefcase className="h-10 w-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-800">No published opportunities match filter</h3>
              <p className="text-xs text-slate-500 mt-1">Try adjusting your search or add a new opportunity.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
              {filteredOpportunities.map((opp) => (
                <div key={opp.id} className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-2 hover:shadow-md transition-all">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <Badge className="bg-purple-100 text-purple-800 text-[9px] font-bold border-purple-200 px-1.5 py-0.5 truncate">
                        {opp.category}
                      </Badge>
                      <Badge variant="outline" className="text-[9px] text-slate-600 border-slate-200 px-1 py-0 shrink-0">
                        {opp.locationMode || "Remote"}
                      </Badge>
                    </div>

                    <h3 className="font-bold text-xs text-slate-900 line-clamp-2 leading-tight h-8">{opp.name}</h3>

                    <div className="space-y-0.5 text-[11px] text-slate-600">
                      <p className="font-semibold text-slate-800 truncate">{opp.provider}</p>
                      <p className="text-slate-500 truncate">{opp.country}</p>
                      {opp.deadline && (
                        <p className="text-amber-700 font-medium text-[10px] truncate">DL: {opp.deadline}</p>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                    <a
                      href={opp.officialApplicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] font-bold text-[#E87A24] hover:underline flex items-center gap-0.5 truncate"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" /> Link
                    </a>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditingOpp(opp);
                          setEditModalOpen(true);
                        }}
                        className="h-7 w-7 text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                      >
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setPendingDeleteOpp(opp)}
                        className="h-7 w-7 text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Tab 2: Pending Review Queue (Dipa Discovered Items) */}
        <TabsContent value="pending_review" className="mt-4 space-y-4">
          {pendingIntelRecords.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200">
              <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-800">No pending discovery items for review</h3>
              <p className="text-xs text-slate-500 mt-1">
                Click "Start Opportunity Discovery" above to fetch new opportunities online.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
              {pendingIntelRecords.map((rec) => (
                <div key={rec.id} className="bg-white p-3.5 rounded-2xl border border-amber-200/80 shadow-xs flex flex-col justify-between space-y-2">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <Badge className="bg-amber-100 text-amber-900 border-amber-300 text-[9px] px-1.5 py-0.5">
                        Pending
                      </Badge>
                      <Badge variant="outline" className="text-[9px] text-slate-600 px-1 py-0">
                        {rec.confidence}%
                      </Badge>
                    </div>

                    <h3 className="font-bold text-xs text-slate-900 line-clamp-2 leading-tight h-8">{rec.opportunityName}</h3>

                    <div className="space-y-0.5 text-[11px] text-slate-600">
                      <p className="font-medium text-purple-900 truncate">{rec.provider}</p>
                      <p className="text-slate-500 truncate">{rec.category} • {rec.country}</p>
                      {rec.applicationDeadline && (
                        <p className="text-amber-700 font-semibold text-[10px] truncate">DL: {rec.applicationDeadline}</p>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center gap-1">
                    <Button
                      onClick={() => handlePublishIntel(rec)}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] h-7 px-1 shadow-xs gap-0.5 truncate"
                    >
                      <CheckCircle2 className="h-3 w-3 shrink-0" /> Publish
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleOpenReviewIntel(rec)}
                      className="h-7 px-1.5 text-[10px] font-semibold border-slate-300 text-slate-700 hover:bg-slate-50"
                    >
                      <Eye className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Tab 3: Drafts */}
        <TabsContent value="draft" className="mt-4">
          <div className="bg-white p-8 text-center rounded-2xl border border-slate-200 text-xs text-slate-500">
            Draft opportunities are saved locally and not visible to learners. Edit any draft to publish.
          </div>
        </TabsContent>
      </Tabs>

      {/* Add / Edit Opportunity Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="sm:max-w-2xl bg-white p-6 max-h-[90vh] overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold text-slate-900">
              {editingOpp?.id ? "Edit Opportunity Record" : "Add New Verified Opportunity"}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Provide complete, verified provider contact info, eligibility requirements, and official links.
            </DialogDescription>
          </DialogHeader>

          {editingOpp && (
            <form onSubmit={handleSaveOpportunity} className="space-y-4 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Opportunity Name *</Label>
                  <Input
                    value={editingOpp.name || ""}
                    onChange={(e) => setEditingOpp({ ...editingOpp, name: e.target.value })}
                    placeholder="e.g. West Africa Tech & SI Fellowship"
                    className="h-9 text-xs"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Provider / Host Organization *</Label>
                  <Input
                    value={editingOpp.provider || ""}
                    onChange={(e) => setEditingOpp({ ...editingOpp, provider: e.target.value })}
                    placeholder="e.g. Ghana Digital Centers / Google"
                    className="h-9 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Category</Label>
                  <Select
                    value={editingOpp.category || "Internship"}
                    onValueChange={(v) => setEditingOpp({ ...editingOpp, category: v })}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {OPPORTUNITY_CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c} className="text-xs">{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Country</Label>
                  <Input
                    value={editingOpp.country || "Ghana"}
                    onChange={(e) => setEditingOpp({ ...editingOpp, country: e.target.value })}
                    placeholder="e.g. Ghana / Remote"
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Location Mode</Label>
                  <Select
                    value={editingOpp.locationMode || "Remote"}
                    onValueChange={(v: any) => setEditingOpp({ ...editingOpp, locationMode: v })}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LOCATION_MODES.map((m) => (
                        <SelectItem key={m} value={m} className="text-xs">{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Overview Description *</Label>
                <Textarea
                  value={editingOpp.description || ""}
                  onChange={(e) => setEditingOpp({ ...editingOpp, description: e.target.value })}
                  placeholder="Comprehensive summary of opportunity benefits, scope, and training."
                  className="text-xs min-h-[80px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Eligibility Criteria</Label>
                  <Textarea
                    value={editingOpp.eligibility || ""}
                    onChange={(e) => setEditingOpp({ ...editingOpp, eligibility: e.target.value })}
                    placeholder="Who is eligible to apply?"
                    className="text-xs min-h-[60px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Application Requirements</Label>
                  <Textarea
                    value={editingOpp.requirements || ""}
                    onChange={(e) => setEditingOpp({ ...editingOpp, requirements: e.target.value })}
                    placeholder="Prerequisites, documents, tests, or portfolios required."
                    className="text-xs min-h-[60px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Funding / Allowance</Label>
                  <Input
                    value={editingOpp.funding || ""}
                    onChange={(e) => setEditingOpp({ ...editingOpp, funding: e.target.value })}
                    placeholder="e.g. Fully Funded / GHS 1,500 Stipend"
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Duration</Label>
                  <Input
                    value={editingOpp.duration || ""}
                    onChange={(e) => setEditingOpp({ ...editingOpp, duration: e.target.value })}
                    placeholder="e.g. 6 Months / 1 Year"
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Application Deadline</Label>
                  <Input
                    value={editingOpp.deadline || ""}
                    onChange={(e) => setEditingOpp({ ...editingOpp, deadline: e.target.value })}
                    placeholder="e.g. 2026-11-30"
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5 border-t border-slate-100 pt-3">
                <Label className="text-xs font-semibold text-slate-800">Verified Contact & Links</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    value={editingOpp.officialApplicationUrl || ""}
                    onChange={(e) => setEditingOpp({ ...editingOpp, officialApplicationUrl: e.target.value })}
                    placeholder="Official Application URL *"
                    className="h-9 text-xs"
                    required
                  />
                  <Input
                    value={editingOpp.officialWebsite || ""}
                    onChange={(e) => setEditingOpp({ ...editingOpp, officialWebsite: e.target.value })}
                    placeholder="Official Provider Website"
                    className="h-9 text-xs"
                  />
                  <Input
                    value={editingOpp.contactEmail || ""}
                    onChange={(e) => setEditingOpp({ ...editingOpp, contactEmail: e.target.value })}
                    placeholder="Official Contact Email"
                    className="h-9 text-xs"
                  />
                  <Input
                    value={editingOpp.contactPage || ""}
                    onChange={(e) => setEditingOpp({ ...editingOpp, contactPage: e.target.value })}
                    placeholder="Official Contact / Help Desk URL"
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <DialogFooter className="pt-4 border-t border-slate-100 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditModalOpen(false)}
                  className="h-10 text-xs font-semibold"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="h-10 bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold text-xs"
                >
                  Save & Publish Opportunity
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Review Intel Modal */}
      <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold text-slate-900">
              Review & Edit Dipa Opportunity Discovery
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Edit opportunity intelligence live before saving or publishing to the learner portal.
            </DialogDescription>
          </DialogHeader>

          {selectedIntel && (
            <div className="space-y-4 pt-2 text-xs">
              <div className="flex justify-between items-center bg-slate-100 p-3 rounded-lg border">
                <span className="font-bold text-slate-700">Intel Record ID: {selectedIntel.id}</span>
                <Badge className="bg-amber-100 text-amber-900 border-amber-300 text-xs font-bold">
                  {selectedIntel.confidence}% Confidence
                </Badge>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Opportunity Name *</Label>
                  <Input value={intelName} onChange={(e) => setIntelName(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Provider / Organization *</Label>
                  <Input value={intelProvider} onChange={(e) => setIntelProvider(e.target.value)} className="h-9 text-xs" />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Category</Label>
                  <Select value={intelCategory} onValueChange={setIntelCategory}>
                    <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {OPPORTUNITY_CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c} className="text-xs">{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Country</Label>
                  <Input value={intelCountry} onChange={(e) => setIntelCountry(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Location / City</Label>
                  <Input value={intelLocation} onChange={(e) => setIntelLocation(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Location Mode</Label>
                  <Select value={intelLocationMode} onValueChange={setIntelLocationMode}>
                    <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {LOCATION_MODES.map((m) => (
                        <SelectItem key={m} value={m} className="text-xs">{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
                <Label className="font-bold text-slate-800">Opportunity Overview Description</Label>
                <Textarea value={intelDescription} onChange={(e) => setIntelDescription(e.target.value)} className="min-h-[70px] text-xs" />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Eligibility Criteria</Label>
                  <Textarea value={intelEligibility} onChange={(e) => setIntelEligibility(e.target.value)} className="min-h-[50px] text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Application Requirements</Label>
                  <Textarea value={intelRequirements} onChange={(e) => setIntelRequirements(e.target.value)} className="min-h-[50px] text-xs" />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Funding / Stipend</Label>
                  <Input value={intelFunding} onChange={(e) => setIntelFunding(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Duration</Label>
                  <Input value={intelDuration} onChange={(e) => setIntelDuration(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Application Deadline</Label>
                  <Input value={intelDeadline} onChange={(e) => setIntelDeadline(e.target.value)} placeholder="YYYY-MM-DD" className="h-9 text-xs" />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Official Application URL *</Label>
                  <Input value={intelAppUrl} onChange={(e) => setIntelAppUrl(e.target.value)} className="h-9 text-xs font-mono" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold text-slate-800">Official Provider Website</Label>
                  <Input value={intelWebsite} onChange={(e) => setIntelWebsite(e.target.value)} className="h-9 text-xs font-mono" />
                </div>
              </div>

              <DialogFooter className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={savingIntel}
                  onClick={handleSaveIntelEdits}
                  className="h-9 text-xs font-bold border-blue-300 text-blue-700 hover:bg-blue-50"
                >
                  {savingIntel ? "Saving Edits..." : "Save Intel Changes"}
                </Button>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setReviewModalOpen(false)}
                    className="h-9 text-xs font-semibold"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={() => handlePublishIntel(selectedIntel)}
                    className="h-9 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Publish to Learner View
                  </Button>
                </div>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
      {/* Confirmation Modal for Permanent Deletion */}
      <AlertDialog open={!!pendingDeleteOpp} onOpenChange={(open) => !open && setPendingDeleteOpp(null)}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif text-lg font-bold text-slate-900">
              Remove "{pendingDeleteOpp?.name}"?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-slate-600 leading-relaxed">
              This action will permanently delete this opportunity from the catalog, purge it from Appwrite and Supabase databases, and un-link any associated discovery items.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="pt-2">
            <AlertDialogCancel disabled={deletingOpp} className="text-xs font-semibold">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deletingOpp}
              onClick={(e) => {
                e.preventDefault();
                handleConfirmDeleteOpp();
              }}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5"
            >
              {deletingOpp ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
              {deletingOpp ? "Deleting Opportunity..." : "Permanently Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </AdminLayout>
  );
}
