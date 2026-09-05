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
    aliases: ["shs", "senior high", "secondary"],
  },
  {
    key: "TVET",
    label: "TVET",
    blurb: "Technical and Vocational Education & Training centers",
    iconName: "Wrench",
    aliases: ["tvet", "vocational", "technical institute"],
  },
  {
    key: "Technical University",
    label: "Technical Universities",
    blurb: "Applied science, engineering & polytechnic higher education",
    iconName: "Building2",
    aliases: ["technical university", "polytechnic", "tech uni"],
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
    aliases: ["apprenticeship", "artisan", "workshop"],
  },
  {
    key: "Training Programs",
    label: "Training Programs",
    blurb: "Specialized professional development & career bootcamps",
    iconName: "Sparkles",
    aliases: ["training programs", "bootcamp", "training"],
  },
];

const norm = (v?: string) => (v ?? "").trim().toLowerCase();

export function resolveInstitutionCategory(i: Pick<Institution, "category" | "name" | "description">): InstitutionCategoryKey {
  const cat = i.category;
  if (cat && INSTITUTION_CATEGORIES.some((ic) => ic.key === cat)) {
    return cat as InstitutionCategoryKey;
  }
  const text = `${norm(i.category)} ${norm(i.name)} ${norm(i.description)}`;
  for (const ic of INSTITUTION_CATEGORIES) {
    if (ic.aliases.some((a) => text.includes(a))) return ic.key;
  }
  return "University";
}

export function institutionCategoryByKey(key: InstitutionCategoryKey): InstitutionCategory {
  return INSTITUTION_CATEGORIES.find((ic) => ic.key === key) ?? INSTITUTION_CATEGORIES[0];
}

