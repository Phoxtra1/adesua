import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useApp, useSaved } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Bookmark,
  Search,
  MapPin,
  ExternalLink,
  ArrowLeft,
  ChevronRight,
  GraduationCap,
  Building2,
  School,
  Wrench,
  Award,
  Sparkles,
  ShieldCheck,
  Lock,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/States";
import type { Institution } from "@/lib/types";
import { InstitutionImage } from "@/components/institution/InstitutionImage";
import {
  INSTITUTION_CATEGORIES,
  resolveInstitutionCategory,
  institutionCategoryByKey,
  type InstitutionCategoryKey,
} from "@/lib/institutionCategories";

const CATEGORY_ICONS: Record<string, any> = {
  GraduationCap,
  Building2,
  School,
  Wrench,
  Award,
  Sparkles,
};

export default function UserInstitutions() {
  const allInstitutions = useApp((s) => s.institutions);
  const institutions = useMemo(() => (Array.isArray(allInstitutions) ? allInstitutions : []).filter((i) => i.published !== false), [allInstitutions]);
  const saved = useSaved();
  const toggleSaved = useApp((s) => s.toggleSaved);

  const [q, setQ] = useState("");
  const [category, setCategory] = useState<InstitutionCategoryKey | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  /** Group published institutions by category */
  const grouped = useMemo(() => {
    const map = new Map<InstitutionCategoryKey, Institution[]>();
    for (const inst of institutions) {
      const key = resolveInstitutionCategory(inst);
      map.set(key, [...(map.get(key) ?? []), inst]);
    }
    return map;
  }, [institutions]);

  const searching = q.trim().length > 0;

  const matchesQuery = (i: Institution) =>
    [i.name, i.location, i.category, i.description, i.programs]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase());

  const list = useMemo(() => {
    if (searching) return institutions.filter(matchesQuery);
    if (!category) return [];
    return grouped.get(category) ?? [];
  }, [institutions, grouped, category, q, searching]);

  const active = institutions.find((i) => i.id === activeId);

  const crumbLabel = category ? institutionCategoryByKey(category).label : null;

  const renderCards = (items: Institution[] = list) => (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((i) => (
        <article
          key={i.id}
          onClick={() => setActiveId(i.id)}
          className="group flex flex-col justify-between overflow-hidden rounded-2xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md cursor-pointer"
        >
          <div>
            <InstitutionImage src={i.cover} alt={i.name} className="mb-3 h-36 w-full rounded-xl border" imageClassName="transition-transform duration-300 group-hover:scale-105" />
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-bold font-serif text-foreground group-hover:text-[#5B3E96] line-clamp-1">
                {i.name}
              </h3>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleSaved("institutions", i.id);
                }}
              >
                <Bookmark
                  className={`h-4 w-4 transition-colors ${
                    saved.institutions.includes(i.id)
                      ? "fill-[#E87A24] text-[#E87A24]"
                      : "text-muted-foreground"
                  }`}
                />
              </button>
            </div>
            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3 shrink-0" />
              <span>{i.location || "Ghana"}</span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 flex-wrap">
              <Badge variant="secondary" className="text-[10px] uppercase font-bold tracking-wider">
                {i.category || "Institution"}
              </Badge>
              {i.institutionClass && (
                <Badge variant="outline" className="text-[10px] bg-purple-50 text-[#5B3E96] border-purple-200 font-semibold">
                  {i.institutionClass}
                </Badge>
              )}
              {i.qualityRating && (
                <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-800 border-amber-200 font-semibold">
                  ★ {i.qualityRating}
                </Badge>
              )}
            </div>
            <p className="mt-3 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
              {i.description || "Click to view full entry requirements, program offerings, and fee structure for this institution."}
            </p>
          </div>

          <div className="mt-5 space-y-2">
            <Button
              variant="outline"
              className="w-full text-xs font-semibold"
              onClick={(e) => {
                e.stopPropagation();
                setActiveId(i.id);
              }}
            >
              View Details
            </Button>
            {i.website && (
              <Button
                variant="ghost"
                className="w-full text-xs font-semibold text-muted-foreground hover:text-foreground"
                onClick={(e) => e.stopPropagation()}
                asChild
              >
                <a href={i.website} target="_blank" rel="noopener noreferrer">
                  Visit Website <ExternalLink className="ml-1 h-3 w-3" />
                </a>
              </Button>
            )}
          </div>
        </article>
      ))}
    </div>
  );

  return (
    <UserLayout activeKey="institutions">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-foreground">Explore Institutions</h1>
          <p className="text-sm text-muted-foreground mt-1">
            SHS, TVET Centers, Technical Universities, Universities, Apprenticeships, and Training Programs
          </p>
        </div>
      </div>

      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9 bg-card"
          placeholder="Search institutions by name, category, or location..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {/* Breadcrumb */}
      {!searching && category && (
        <div className="mb-5 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-xs"
            onClick={() => setCategory(null)}
          >
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Explore Institutions
          </Button>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-[#5B3E96] font-bold">{crumbLabel}</span>
        </div>
      )}

      {searching ? (
        list.length === 0 ? (
          <EmptyState title="No institutions found" description="Adjust your search query or location filter." />
        ) : (
          renderCards()
        )
      ) : !category ? (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {INSTITUTION_CATEGORIES.map((c) => {
              const count = (grouped.get(c.key) ?? []).length;
              const IconComp = CATEGORY_ICONS[c.iconName] || GraduationCap;
              return (
                <button
                  key={c.key}
                  onClick={() => setCategory(c.key)}
                  className="group flex flex-col justify-between rounded-2xl border bg-card p-5 text-left shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
                >
                  <div>
                    <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-[#5B3E96]">
                      <IconComp className="h-4 w-4" />
                    </div>
                    <h3 className="font-serif text-base font-bold text-slate-900 group-hover:text-[#5B3E96]">
                      {c.label}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{c.blurb}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-500">
                      {count} {count === 1 ? "institution" : "institutions"}
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-[#5B3E96]" />
                  </div>
                </button>
              );
            })}
          </div>


        </div>
      ) : list.length === 0 ? (
        <EmptyState title="No institutions in this category yet" description="Published institutions under this category will appear here." />
      ) : (
        renderCards()
      )}

      {/* Institution Details Modal */}
      <Dialog open={!!active} onOpenChange={() => setActiveId(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader className="border-b pb-4 mb-4">
            <DialogTitle className="font-serif text-2xl font-bold text-foreground">
              {active?.name}
            </DialogTitle>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <Badge className="bg-slate-100 text-slate-800 hover:bg-slate-100 text-[10px] font-bold uppercase tracking-wider">
                {active?.category || "Institution"}
              </Badge>
              {active?.institutionClass && (
                <Badge variant="outline" className="bg-purple-50 text-[#5B3E96] border-purple-200 text-[10px] font-semibold">
                  {active.institutionClass}
                </Badge>
              )}
              {active?.qualityRating && (
                <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200 text-[10px] font-semibold">
                  ★ {active.qualityRating}
                </Badge>
              )}
              <div className="flex items-center gap-1 text-xs text-muted-foreground ml-auto">
                <MapPin className="h-3 w-3" />
                <span>{active?.location || "Ghana"}</span>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-5 text-sm leading-relaxed text-slate-700">
            <InstitutionImage src={active?.cover} alt={active?.name || "Institution"} className="h-48 w-full rounded-xl border" />
            <div>
              <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">About Institution</h4>
              <p>{active?.description || "High-performing accredited educational institution offering career pathways, academic excellence, and skill training programs."}</p>
            </div>

            {active?.qualificationLevels && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Qualification & Study Levels</h4>
                <p>{active.qualificationLevels}</p>
              </div>
            )}

            <div>
              <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Offered Programs</h4>
              <p className="whitespace-pre-wrap">{active?.programs || "Science, Business, Arts, Vocational Training, ICT, and Applied Technical Studies."}</p>
            </div>

            <div>
              <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Entry Requirements</h4>
              <p className="whitespace-pre-wrap">{active?.requirements || "Standard WASSCE / BECE or equivalent certified qualification for entry into program cohorts."}</p>
            </div>

            {active?.requiredSubjectsGrades && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Required Subjects & Minimum Grades</h4>
                <p className="whitespace-pre-wrap">{active.requiredSubjectsGrades}</p>
              </div>
            )}

            {active?.applicationProcess && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Application & Admission Process</h4>
                <p className="whitespace-pre-wrap">{active.applicationProcess}</p>
              </div>
            )}

            {active?.applicationDeadlinesIntake && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Application Deadlines & Intake Periods</h4>
                <p className="whitespace-pre-wrap text-amber-800 font-semibold">{active.applicationDeadlinesIntake}</p>
              </div>
            )}

            <div>
              <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Estimated Yearly Expenses (USD $) & Tuition</h4>
              <p className="text-emerald-700 font-semibold">{active?.fees || "Standard Institutional Fee Structure ($1,500 - $3,500 / Academic Year)"}</p>
            </div>

            {active?.scholarshipsFundingInfo && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Institutional Scholarships & Funding</h4>
                <p className="whitespace-pre-wrap text-indigo-800 font-medium">{active.scholarshipsFundingInfo}</p>
              </div>
            )}

            {active?.studentSupportInfo && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Student Support Services</h4>
                <p className="whitespace-pre-wrap">{active.studentSupportInfo}</p>
              </div>
            )}

            {active?.studentEligibility && (
              <div>
                <h4 className="font-bold text-slate-800 text-xs tracking-wider uppercase mb-1">Student Eligibility Context</h4>
                <p className="whitespace-pre-wrap">{active.studentEligibility}</p>
              </div>
            )}

            {active?.website && (
              <div className="pt-3 border-t">
                <Button className="w-full bg-[#5B3E96] hover:bg-[#4A327B] text-white gap-2 font-bold" asChild>
                  <a href={active.website} target="_blank" rel="noopener noreferrer">
                    Visit Official Website <ExternalLink className="h-4 w-4" />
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
