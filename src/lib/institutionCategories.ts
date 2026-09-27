import type { Institution } from "@/lib/types";

export type InstitutionCategoryKey =
  | "SHS"
  | "TVET"
  | "Technical University"
  | "University"
  | "Apprenticeship"
  | "Training Programs";

export interface InstitutionCategory {
  key: InstitutionCategoryKey;
  label: string;
  blurb: string;
  iconName: "School" | "Wrench" | "Building2" | "GraduationCap" | "Award" | "Sparkles";
  aliases: string[];
}

export const INSTITUTION_CATEGORIES: InstitutionCategory[] = [
  {
    key: "SHS",
    label: "SHS",
    blurb: "Senior high & secondary education institutions across regions",
    iconName: "School",
    aliases: ["shs", "senior high", "secondary", "high school"],
  },
  {
    key: "TVET",
    label: "TVET",
    blurb: "Technical and Vocational Education & Training centers",
    iconName: "Wrench",
    aliases: ["tvet", "vocational", "technical institute", "technical & vocational"],
  },
  {
    key: "Technical University",
    label: "Technical Universities",
    blurb: "Applied science, engineering & polytechnic higher education",
    iconName: "Building2",
    aliases: ["technical university", "technical universities", "polytechnic", "polytechnics", "tech uni"],
  },
  {
    key: "University",
    label: "Universities",
    blurb: "Public & private degree-granting tertiary universities",
    iconName: "GraduationCap",
    aliases: ["university", "universities", "tertiary"],
  },
  {
    key: "Apprenticeship",
    label: "Apprenticeship",
    blurb: "Practical hands-on industry & master artisan placements",
    iconName: "Award",
    aliases: ["apprenticeship", "apprenticeships", "artisan", "workshop"],
  },
  {
    key: "Training Programs",
    label: "Training Programs",
    blurb: "Specialized professional development & career bootcamps",
    iconName: "Sparkles",
    aliases: ["training programs", "training program", "bootcamp", "training", "professional development"],
  },
];

const norm = (v?: string) => (v ?? "").trim().toLowerCase();

export function resolveInstitutionCategory(i: Pick<Institution, "category" | "name" | "description">): InstitutionCategoryKey {
  const c = norm(i.category);
  const name = norm(i.name);
  const desc = norm(i.description);

  for (const cat of INSTITUTION_CATEGORIES) {
    if (c === norm(cat.key) || c === norm(cat.label)) return cat.key;
  }
  for (const cat of INSTITUTION_CATEGORIES) {
    if (cat.aliases.some((a) => c === a || (a.length > 3 && c.includes(a)))) return cat.key;
  }
  for (const cat of INSTITUTION_CATEGORIES) {
    if (cat.aliases.some((a) => a.length > 3 && (name.includes(a) || desc.includes(a)))) return cat.key;
  }

  if (c.includes("train") || c.includes("bootcamp") || c.includes("program")) return "Training Programs";
  if (c.includes("apprentice") || c.includes("artisan") || c.includes("workshop")) return "Apprenticeship";
  if (c.includes("polytechnic") || c.includes("tech uni")) return "Technical University";
  if (c.includes("vocat") || c.includes("tvet") || c.includes("institute")) return "TVET";
  if (c.includes("high") || c.includes("secondary") || c.includes("shs")) return "SHS";
  if (c.includes("univ") || c.includes("tertiary") || c.includes("college")) return "University";

  return "University";
}

export function institutionCategoryByKey(key: InstitutionCategoryKey): InstitutionCategory {
  return INSTITUTION_CATEGORIES.find((ic) => ic.key === key) ?? INSTITUTION_CATEGORIES[0];
}

