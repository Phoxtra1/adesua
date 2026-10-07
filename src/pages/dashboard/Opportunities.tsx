import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/lib/store";
import { useEntitlement } from "@/hooks/useEntitlement";
import { UserLayout } from "./UserLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Briefcase,
  Search,
  MapPin,
  Building2,
  Calendar,
  Clock,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  Globe,
  Mail,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Award,
  BookOpen,
  Filter,
} from "lucide-react";
import type { Opportunity } from "@/lib/types";
import { OPPORTUNITY_CATEGORIES, LOCATION_MODES, COUNTRY_OPTIONS } from "@/lib/opportunityCategories";
import { isDeadlinePassed } from "@/lib/scholarshipUtils";
import { verifyOfficialUrl } from "@/services/dipaUrlVerificationService";

export default function LearnerOpportunities() {
  const navigate = useNavigate();
  const opportunities = useApp((s) => s.opportunities);
  const currentUserId = useApp((s) => s.currentUserId);
  const savedMap = useApp((s) => s.saved);
  const toggleSaved = useApp((s) => s.toggleSaved);
  const { hasAccess } = useEntitlement();

  const isGated = !hasAccess("pro");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedLocationMode, setSelectedLocationMode] = useState("all");
  const [selectedCountry, setSelectedCountry] = useState("all");

  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  if (isGated) {
    return (
      <UserLayout activeKey="opportunities">
        <div className="mb-6 max-w-7xl mx-auto">
          <h1 className="display text-2xl font-semibold text-foreground">Opportunities Portal</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Explore verified internships, fellowships, bootcamps, apprenticeships, and enterprise programs (Pro Plan Only)
          </p>
        </div>

        <div className="surface p-8 sm:p-10 rounded-2xl border bg-card max-w-xl mx-auto text-center space-y-5 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center mx-auto text-[#5B3E96]">
            <Briefcase className="h-8 w-8 text-[#E87A24]" />
          </div>
          <div>
            <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold uppercase tracking-wider text-[10px] mb-2">
              Pro Exclusive Feature
            </Badge>
            <h2 className="font-serif text-xl font-bold text-slate-900">Unlock Opportunities & Intel Portal</h2>
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
              Access to verified local & international internships, fellowships, bootcamps, apprenticeships, and enterprise programs requires an active <strong>Pro</strong> subscription.
            </p>
          </div>
          <div className="pt-2">
            <Button onClick={() => navigate("/dashboard/subscription")} className="action-bg w-full font-bold py-3 text-sm">
              Upgrade to Pro for Opportunities Access
            </Button>
          </div>
        </div>
      </UserLayout>
    );
  }

  // Filter only published opportunities
  const publishedOpportunities = useMemo(() => {
    return (Array.isArray(opportunities) ? opportunities : []).filter(
      (opp) => {
        if (!(opp.published || opp.status === "published")) return false;
        if (opp.status === "draft" || opp.status === "closed" || opp.status === "expired" || opp.status === "rejected") return false;
        if (isDeadlinePassed(opp.deadline)) return false;
        const urlCheck = verifyOfficialUrl(opp.officialApplicationUrl || opp.officialWebsite || opp.sourceUrl);
        if (!urlCheck.isValid) return false;
        return true;
      }
    );
  }, [opportunities]);

  const filteredOpportunities = useMemo(() => {
    return publishedOpportunities.filter((opp) => {
      // Query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mName = opp.name.toLowerCase().includes(q);
        const mProv = opp.provider.toLowerCase().includes(q);
        const mCat = opp.category.toLowerCase().includes(q);
        const mDesc = opp.description.toLowerCase().includes(q);
        const mSkills = (opp.requiredSkills || "").toLowerCase().includes(q);
        const mRelevance = (opp.careerRelevance || "").toLowerCase().includes(q);
        if (!mName && !mProv && !mCat && !mDesc && !mSkills && !mRelevance) return false;
      }

      // Category filter
      if (selectedCategory !== "all" && opp.category.toLowerCase() !== selectedCategory.toLowerCase()) {
        return false;
      }

      // Location mode filter
      if (selectedLocationMode !== "all" && opp.locationMode?.toLowerCase() !== selectedLocationMode.toLowerCase()) {
        return false;
      }

      // Country filter - strict jurisdiction matching (matches target country or Global/Remote)
      if (selectedCountry !== "all") {
        const cLower = selectedCountry.toLowerCase();
        const oppCountry = opp.country.toLowerCase();
        const isGlobalOrRemote = oppCountry.includes("remote") || oppCountry.includes("global") || oppCountry.includes("international") || oppCountry.includes("worldwide");
        const isMatch = oppCountry.includes(cLower) || isGlobalOrRemote;
        if (!isMatch) return false;
      }

      return true;
    });
  }, [publishedOpportunities, searchQuery, selectedCategory, selectedLocationMode, selectedCountry]);

  const savedOppIds = useMemo(
    () => new Set(savedMap[currentUserId ?? ""]?.opportunities || []),
    [savedMap, currentUserId],
  );

  const handleToggleBookmark = (id: string, name: string) => {
    void toggleSaved("opportunities", id);
    if (savedOppIds.has(id)) {
      toast.info(`Removed "${name}" from saved list.`);
    } else {
      toast.success(`Saved "${name}" to your profile!`);
    }
  };

  return (
    <UserLayout activeKey="opportunities">
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* Hero Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 p-8 text-white shadow-xl">
          <div className="relative z-10 max-w-3xl space-y-3">
            <Badge className="bg-[#E87A24] hover:bg-[#d46a1b] text-white border-0 font-bold px-3 py-1 text-xs">
              Dipa Verified Opportunities Portal
            </Badge>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight">
              Discover Internships, Apprenticeships & Career Pathways
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Explore verified fellowships, tech bootcamps, TVET practical apprenticeships, and enterprise innovation challenges curated across Ghana and Sub-Saharan Africa.
            </p>
          </div>

          <div className="absolute right-0 top-0 translate-x-12 -translate-y-6 opacity-10 pointer-events-none">
            <Briefcase className="h-96 w-96 text-white" />
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row items-center gap-3">
            {/* Main search bar */}
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search by role, skills, provider, or location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-10 text-xs bg-slate-50/50 border-slate-200 rounded-xl focus:bg-white transition-all"
              />
            </div>

            {/* Category dropdown */}
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="h-10 text-xs bg-slate-50/50 border-slate-200 rounded-xl w-full md:w-52">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs font-semibold">All Categories (18+)</SelectItem>
                {OPPORTUNITY_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c} className="text-xs">{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Location Mode dropdown */}
            <Select value={selectedLocationMode} onValueChange={setSelectedLocationMode}>
              <SelectTrigger className="h-10 text-xs bg-slate-50/50 border-slate-200 rounded-xl w-full md:w-40">
                <SelectValue placeholder="Location Mode" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs font-semibold">All Modes</SelectItem>
                {LOCATION_MODES.map((m) => (
                  <SelectItem key={m} value={m} className="text-xs">{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Country dropdown */}
            <Select value={selectedCountry} onValueChange={setSelectedCountry}>
              <SelectTrigger className="h-10 text-xs bg-slate-50/50 border-slate-200 rounded-xl w-full md:w-44">
                <SelectValue placeholder="Country" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs font-semibold">All Countries</SelectItem>
                {COUNTRY_OPTIONS.map((c) => (
                  <SelectItem key={c} value={c} className="text-xs">{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
            <span>Showing <strong className="text-slate-900 font-bold">{filteredOpportunities.length}</strong> verified opportunities</span>
            <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Admin Verified Official Links Only
            </span>
          </div>
        </div>

        {/* Opportunity Grid (5 Cards Per Row) */}
        {filteredOpportunities.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-3xl border border-slate-200">
            <Briefcase className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">No opportunities match your filter</h3>
            <p className="text-xs text-slate-500 mt-1">Try resetting your search query or selecting "All Categories".</p>
            <Button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
                setSelectedLocationMode("all");
                setSelectedCountry("all");
              }}
              variant="outline"
              className="mt-4 text-xs font-bold"
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {filteredOpportunities.map((opp) => {
              const isSaved = savedOppIds.has(opp.id);
              return (
                <div
                  key={opp.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col justify-between space-y-3 hover:shadow-md hover:border-purple-200 transition-all group cursor-pointer"
                  onClick={() => {
                    setSelectedOpp(opp);
                    setDetailModalOpen(true);
                  }}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-1">
                      <Badge className="bg-purple-100 text-purple-900 border-purple-200 text-[9px] font-bold px-1.5 py-0.5 truncate">
                        {opp.category}
                      </Badge>
                      <div className="flex items-center gap-1 shrink-0">
                        <Badge variant="outline" className="text-[9px] text-slate-600 px-1 py-0">
                          {opp.locationMode || "Remote"}
                        </Badge>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleBookmark(opp.id, opp.name);
                          }}
                          className="text-slate-400 hover:text-[#E87A24] transition-colors p-0.5"
                          title={isSaved ? "Saved" : "Save opportunity"}
                        >
                          {isSaved ? (
                            <BookmarkCheck className="h-3.5 w-3.5 text-[#E87A24] fill-[#E87A24]" />
                          ) : (
                            <Bookmark className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <h3
                      className="font-bold text-xs text-slate-900 group-hover:text-purple-900 line-clamp-2 leading-tight h-8 transition-colors"
                    >
                      {opp.name}
                    </h3>

                    <div className="space-y-0.5 text-[11px] text-slate-600">
                      <p className="font-semibold text-slate-800 truncate">{opp.provider}</p>
                      <p className="text-slate-500 truncate">{opp.country}</p>
                      {opp.deadline && (
                        <p className="text-amber-700 font-medium text-[10px] truncate">DL: {opp.deadline}</p>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <Button
                      onClick={() => {
                        setSelectedOpp(opp);
                        setDetailModalOpen(true);
                      }}
                      variant="outline"
                      className="flex-1 h-7 text-[10px] font-bold border-slate-300 text-slate-800 hover:bg-slate-50 px-1"
                    >
                      Details
                    </Button>

                    <a
                      href={opp.officialApplicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-0.5 h-7 bg-[#E87A24] hover:bg-[#d46a1b] text-white rounded-lg text-[10px] font-bold shadow-xs transition-colors px-1 truncate"
                    >
                      Apply <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Opportunity Details Dialog Modal */}
        <Dialog open={detailModalOpen} onOpenChange={setDetailModalOpen}>
          <DialogContent className="sm:max-w-2xl bg-white p-6 rounded-3xl max-h-[90vh] overflow-y-auto">
            {selectedOpp && (
              <>
                <DialogHeader className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-purple-100 text-purple-900 border-purple-200 text-xs font-bold">
                      {selectedOpp.category}
                    </Badge>
                    <Badge variant="outline" className="text-xs text-slate-600">
                      {selectedOpp.locationMode || "Remote"}
                    </Badge>
                    <Badge variant="outline" className="text-xs text-slate-600">
                      {selectedOpp.country}
                    </Badge>
                  </div>
                  <DialogTitle className="font-serif text-xl font-bold text-slate-900">
                    {selectedOpp.name}
                  </DialogTitle>
                  <DialogDescription className="text-xs font-medium text-purple-950 flex items-center gap-1.5">
                    <Building2 className="h-4 w-4 text-purple-700" /> Hosted by {selectedOpp.provider}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-5 pt-2 text-xs text-slate-700">
                  {/* Highlights Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                    <div>
                      <span className="text-[11px] text-slate-400 block font-semibold">Location</span>
                      <span className="font-bold text-slate-900">{selectedOpp.location}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block font-semibold">Funding / Allowance</span>
                      <span className="font-bold text-emerald-800">{selectedOpp.funding || "Host Funded"}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block font-semibold">Deadline</span>
                      <span className="font-bold text-amber-800">{selectedOpp.deadline || "Open Enrollment"}</span>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="space-y-1.5">
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <BookOpen className="h-4 w-4 text-purple-700" /> Program Overview
                    </h4>
                    <p className="leading-relaxed bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                      {selectedOpp.description}
                    </p>
                  </div>

                  {/* Eligibility & Requirements */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {selectedOpp.eligibility && (
                      <div className="space-y-1.5">
                        <h4 className="font-bold text-slate-900 text-xs">Eligibility Criteria</h4>
                        <p className="leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                          {selectedOpp.eligibility}
                        </p>
                      </div>
                    )}
                    {selectedOpp.requirements && (
                      <div className="space-y-1.5">
                        <h4 className="font-bold text-slate-900 text-xs">Application Prerequisites</h4>
                        <p className="leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                          {selectedOpp.requirements}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Target Participants & Qualifications */}
                  {(selectedOpp.targetParticipants || selectedOpp.qualificationRequirements) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {selectedOpp.targetParticipants && (
                        <div className="space-y-1">
                          <h4 className="font-bold text-slate-900 text-xs">Target Participants</h4>
                          <p className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-slate-900">
                            {selectedOpp.targetParticipants}
                          </p>
                        </div>
                      )}
                      {selectedOpp.qualificationRequirements && (
                        <div className="space-y-1">
                          <h4 className="font-bold text-slate-900 text-xs">Qualification Requirements</h4>
                          <p className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-slate-900">
                            {selectedOpp.qualificationRequirements}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Skills & Relevance */}
                  {(selectedOpp.requiredSkills || selectedOpp.careerRelevance) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {selectedOpp.requiredSkills && (
                        <div className="space-y-1">
                          <h4 className="font-bold text-slate-900 text-xs">Target Skills</h4>
                          <p className="bg-purple-50/60 p-2.5 rounded-xl border border-purple-100 text-purple-950">
                            {selectedOpp.requiredSkills}
                          </p>
                        </div>
                      )}
                      {selectedOpp.careerRelevance && (
                        <div className="space-y-1">
                          <h4 className="font-bold text-slate-900 text-xs">Career Pathways</h4>
                          <p className="bg-purple-50/60 p-2.5 rounded-xl border border-purple-100 text-purple-950">
                            {selectedOpp.careerRelevance}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Application Process & Required Documents */}
                  {(selectedOpp.applicationProcess || selectedOpp.requiredDocuments) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {selectedOpp.applicationProcess && (
                        <div className="space-y-1">
                          <h4 className="font-bold text-slate-900 text-xs">Application Process</h4>
                          <p className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-slate-900">
                            {selectedOpp.applicationProcess}
                          </p>
                        </div>
                      )}
                      {selectedOpp.requiredDocuments && (
                        <div className="space-y-1">
                          <h4 className="font-bold text-slate-900 text-xs">Required Documents</h4>
                          <p className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-slate-900">
                            {selectedOpp.requiredDocuments}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Safety Notice */}
                  <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-200 flex items-start gap-2 text-amber-950">
                    <ShieldCheck className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                    <p className="text-[11px] leading-tight">
                      <strong>Official Application Notice:</strong> Adesua verifies official application channels directly with host providers. Always review full terms on the official application page before submitting credentials.
                    </p>
                  </div>

                  {/* Action Footer */}
                  <DialogFooter className="pt-2 border-t border-slate-100 gap-2 sm:gap-3 flex-col sm:flex-row">
                    <Button
                      onClick={() => handleToggleBookmark(selectedOpp.id, selectedOpp.name)}
                      variant="outline"
                      className="h-10 text-xs font-bold border-slate-300 text-slate-800"
                    >
                      {savedOppIds.has(selectedOpp.id) ? "Saved in Profile" : "Save Opportunity"}
                    </Button>

                    {selectedOpp.officialWebsite && (
                      <a
                        href={selectedOpp.officialWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold"
                      >
                        <Globe className="h-4 w-4 text-slate-500" /> Host Website
                      </a>
                    )}

                    <a
                      href={selectedOpp.officialApplicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 h-10 px-6 bg-[#E87A24] hover:bg-[#d46a1b] text-white rounded-xl text-xs font-bold shadow-md"
                    >
                      Apply Now on Official Portal <ExternalLink className="h-4 w-4" />
                    </a>
                  </DialogFooter>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </UserLayout>
  );
}
