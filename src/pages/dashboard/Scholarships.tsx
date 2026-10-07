import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useApp, useSaved } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bookmark, Search, MapPin, ExternalLink, GraduationCap, Globe } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/States";
import { useEntitlement } from "@/hooks/useEntitlement";
import { getScholarshipStatus, isDeadlinePassed } from "@/lib/scholarshipUtils";
import { verifyOfficialUrl } from "@/services/dipaUrlVerificationService";

export default function UserScholarships() {
  const navigate = useNavigate();
  const allScholarships = useApp((s) => s.scholarships);
  const scholarships = useMemo(() => {
    const list = Array.isArray(allScholarships) ? allScholarships : [];
    return list.filter((sc) => {
      if (!sc.published) return false;
      if (isDeadlinePassed(sc.closingAt)) return false;
      const urlCheck = verifyOfficialUrl(sc.website || sc.officialApplicationUrl);
      if (!urlCheck.isValid) return false;
      return true;
    });
  }, [allScholarships]);
  const saved = useSaved();
  const toggleSaved = useApp((s) => s.toggleSaved);
  const { hasAccess, ready: planReady } = useEntitlement();

  const [q, setQ] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);

  const isGated = !hasAccess("pro");

  const filtered = useMemo(() => {
    if (!q.trim()) return scholarships;
    const searchTerms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return scholarships.filter((s) => {
      const combined = [
        s.name,
        s.category,
        s.description,
        s.location,
        s.eligibility,
        s.programsCovered,
        s.funding,
        s.duration
      ].filter(Boolean).join(" ").toLowerCase();

      return searchTerms.every((term) => combined.includes(term));
    });
  }, [scholarships, q]);

  const active = scholarships.find((s) => s.id === activeId);

  const handleOpenScholarship = (id: string) => {
    if (!planReady) return;
    if (isGated) {
      navigate("/dashboard/subscription");
      return;
    }
    setActiveId(id);
  };

  if (isGated) {
    return (
      <UserLayout activeKey="scholarships">
        <div className="mb-6">
          <h1 className="display text-2xl font-semibold text-foreground">Scholarships Catalog</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Explore fully and partially funded opportunities globally (Pro Plan Only)
          </p>
        </div>

        <div className="surface p-8 sm:p-10 rounded-2xl border bg-card max-w-xl mx-auto text-center space-y-5 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center mx-auto text-[#5B3E96]">
            <GraduationCap className="h-8 w-8" />
          </div>
          <div>
            <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold uppercase tracking-wider text-[10px] mb-2">
              Pro Exclusive Feature
            </Badge>
            <h2 className="font-serif text-xl font-bold text-slate-900">Unlock the Scholarship Catalogue</h2>
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
              Access to curated local and international scholarship opportunities, grant funding deadlines, and application portals requires an active <strong>Pro</strong> subscription.
            </p>
          </div>
          <div className="pt-2">
            <Button onClick={() => navigate("/dashboard/subscription")} className="action-bg w-full font-bold py-3 text-sm">
              Upgrade to Pro for Scholarship Access
            </Button>
          </div>
        </div>

      </UserLayout>
    );
  }

  return (
    <UserLayout activeKey="scholarships">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-foreground">Scholarships Catalog</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Explore fully and partially funded international opportunities by country, degree level, or field of study
        </p>
      </div>

      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9 bg-card"
          placeholder="Search by country, scholarship title, degree level, or programs..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No scholarships listed" description="Check back later or adjust keywords." />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => {
            const dateStatus = getScholarshipStatus(s.openingAt, s.closingAt);
            return (
              <article
                key={s.id}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md cursor-pointer"
                onClick={() => handleOpenScholarship(s.id)}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold font-serif text-foreground group-hover:text-[#5B3E96] line-clamp-1">
                      {s.name}
                    </h3>
                    <button onClick={(e) => {
                      e.stopPropagation();
                      toggleSaved("scholarships", s.id);
                    }}>
                      <Bookmark
                        className={`h-4 w-4 transition-colors ${
                          saved.scholarships.includes(s.id)
                            ? "fill-[#E87A24] text-[#E87A24]"
                            : "text-muted-foreground"
                        }`}
                      />
                    </button>
                  </div>
                  <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3 shrink-0 text-slate-500" />
                    <span>{s.location || "Global"}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Badge variant="secondary" className="text-[10px] uppercase font-bold tracking-wider">
                      {s.category}
                    </Badge>
                    <Badge className="bg-success/15 text-success text-[10px] uppercase font-bold tracking-wider border-none">
                      {s.funding}
                    </Badge>
                    <Badge variant="outline" className={`text-[10px] ${dateStatus.badgeClass}`}>
                      {dateStatus.label}
                    </Badge>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {s.description}
                  </p>
                </div>

                <div className="mt-5 space-y-2">
                  <Button variant="outline" className="w-full text-xs font-semibold" onClick={(e) => {
                    e.stopPropagation();
                    handleOpenScholarship(s.id);
                  }}>
                    View Scholarship Details
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Sefaria-Style Reading/Detail View */}
      <Dialog open={!!active} onOpenChange={() => setActiveId(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader className="border-b pb-4 mb-4">
            <DialogTitle className="font-serif text-2xl font-bold text-foreground">
              {active?.name}
            </DialogTitle>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <Badge className="bg-slate-100 text-slate-800 hover:bg-slate-100 text-[10px] font-bold uppercase tracking-wider">
                {active?.category}
              </Badge>
              <Badge className="bg-success/15 text-success text-[10px] font-bold uppercase tracking-wider border-none">
                {active?.funding}
              </Badge>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3" />
                <span>{active?.location || "Global"}</span>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-5 text-sm leading-relaxed text-slate-700">
            <div>
              <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Scholarship Overview</h4>
              <p>{active?.description}</p>
            </div>

            {active?.provider && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Scholarship Provider</h4>
                <p className="font-semibold text-slate-900">{active.provider}</p>
              </div>
            )}

            {active?.studyDestination && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Study Destination & Eligible Countries</h4>
                <p>{active.studyDestination} {active.eligibleCountries ? `(${active.eligibleCountries})` : ""}</p>
              </div>
            )}

            {active?.eligibleInstitutions && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Eligible Institutions</h4>
                <p className="whitespace-pre-wrap">{active.eligibleInstitutions}</p>
              </div>
            )}

            {active?.academicRequirements && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Academic & Admission Requirements</h4>
                <p className="whitespace-pre-wrap">{active.academicRequirements}</p>
              </div>
            )}

            {active?.eligibility && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">General Eligibility Criteria</h4>
                <p className="whitespace-pre-wrap">{active.eligibility}</p>
              </div>
            )}

            {active?.programsCovered && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Covered Academic Programs & Career Areas</h4>
                <p className="whitespace-pre-wrap">{active.programsCovered}</p>
              </div>
            )}

            {active?.requiredDocuments && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Required Documents</h4>
                <p className="whitespace-pre-wrap">{active.requiredDocuments}</p>
              </div>
            )}

            {active?.selectionCriteria && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Selection Criteria</h4>
                <p className="whitespace-pre-wrap">{active.selectionCriteria}</p>
              </div>
            )}

            {active?.duration && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Grant Duration</h4>
                <p className="font-semibold text-[#5B3E96]">{active.duration}</p>
              </div>
            )}

            {(active?.openingAt || active?.closingAt) && (
              <div className="rounded-xl border bg-slate-50 p-3.5 space-y-2">
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase flex items-center gap-1.5">
                  <GraduationCap className="h-4 w-4 text-[#5B3E96]" /> Application Schedule (UTC / GMT)
                </h4>
                <div className="grid gap-2 sm:grid-cols-2 text-xs">
                  {active.openingAt && (
                    <div>
                      <span className="font-semibold text-slate-700">Opening Date & Time:</span>
                      <p className="text-slate-600">
                        {new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(active.openingAt))} GMT
                      </p>
                    </div>
                  )}
                  {active.closingAt && (
                    <div>
                      <span className="font-semibold text-slate-700">Closing Date & Time:</span>
                      <p className="text-slate-600">
                        {new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(active.closingAt))} GMT
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {active?.website && (
              <div className="border-t pt-4">
                <Button className="action-bg w-full text-xs font-semibold" asChild>
                  <a href={active.website} target="_blank" rel="noopener noreferrer">
                    Official Application Portal <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                  </a>
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </UserLayout>
  );
}
