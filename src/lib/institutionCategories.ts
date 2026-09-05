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

export const DEFAULT_INSTITUTIONS: Institution[] = [
  {
    id: "inst-ug-legon",
    name: "University of Ghana (UG Legon)",
    location: "Legon, Accra, Greater Accra Region",
    category: "University",
    requirements: "WASSCE/SSSCE with 6 credit passes (A1-C6/A-D) including English, Core Maths, Integrated Science/Social Studies plus 3 relevant Electives.",
    programs: "BSc Computer Science, Medicine & Surgery, School of Engineering Sciences, Law (LLB), Business Administration, Applied Sciences.",
    website: "https://ug.edu.gh",
    cover: "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?w=800&auto=format&fit=crop&q=60",
    description: "Ghana's premier and oldest university, offering research-driven education across humanities, health sciences, engineering, and digital technologies.",
    fees: "GHS 3,500 - GHS 7,800 / Academic Year (Subsidized Regular Track)",
    published: true,
    createdAt: "2026-08-01T00:00:00Z",
  },
  {
    id: "inst-knust-kumasi",
    name: "Kwame Nkrumah University of Science & Technology (KNUST)",
    location: "Kumasi, Ashanti Region",
    category: "University",
    requirements: "WASSCE passes in 3 Core subjects and 3 relevant Elective subjects; cut-off points vary by competitive faculty.",
    programs: "BSc Aerospace Engineering, Computer Engineering, Architecture, Pharmacy, Biomedical Sciences, Agricultural Engineering.",
    website: "https://knust.edu.gh",
    cover: "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=60",
    description: "Africa's global center of excellence for science, technology, engineering, architecture, and industrial innovation.",
    fees: "GHS 3,800 - GHS 8,200 / Academic Year",
    published: true,
    createdAt: "2026-08-01T00:00:00Z",
  },
  {
    id: "inst-ttu-takoradi",
    name: "Takoradi Technical University (TTU)",
    location: "Sekondi-Takoradi, Western Region",
    category: "Technical University",
    requirements: "WASSCE/SSSCE with credit passes in 3 Core and 3 Elective subjects; or CTVET National Craft Certificate / HND Entry.",
    programs: "B.Tech & HND in Oil & Gas Engineering, Marine Logistics, Renewable Energy, Automotive Technology, Electrical Engineering.",
    website: "https://ttu.edu.gh",
    cover: "https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=800&auto=format&fit=crop&q=60",
    description: "Ghana's leading technical university in industrial engineering, petroleum technology, marine logistics, and TVET innovation.",
    fees: "GHS 3,800 - GHS 6,500 / Academic Year",
    published: true,
    createdAt: "2026-08-01T00:00:00Z",
  },
  {
    id: "inst-attc-kokomlemle",
    name: "Accra Technical Training Centre (ATTC)",
    location: "Kokomlemle, Accra",
    category: "TVET",
    requirements: "BECE Completion Certificate or JHS Graduate Placement; TVET RPL for practical trade apprentices.",
    programs: "CTVET Certificate II & Master Craft Diplomas in Automotive Engineering, Building Construction, Electrical Wiring, Refrigeration & Electronics.",
    website: "https://attc.edu.gh",
    cover: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=60",
    description: "Historic flagship TVET institute producing certified craftspeople, industrial technicians, and automotive specialists.",
    fees: "GHS 1,800 - GHS 3,200 / Year (Subsidized TVET Allowance Scheme)",
    published: true,
    createdAt: "2026-08-01T00:00:00Z",
  },
  {
    id: "inst-ashesi-berekuso",
    name: "Ashesi University",
    location: "Berekuso, Eastern Region",
    category: "University",
    requirements: "High academic standing in WASSCE/IGCSE/IB with demonstrated leadership capability and community commitment.",
    programs: "BSc Computer Science, Management Information Systems, Mechanical Engineering, Electrical & Electronic Engineering, Business Administration.",
    website: "https://ashesi.edu.gh",
    cover: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=60",
    description: "Pioneering liberal arts and engineering university nurturing ethical leadership, critical thinking, and technology entrepreneurship in Africa.",
    fees: "USD 4,200 / Semester (Generous Need-Based Scholarships Available)",
    published: true,
    createdAt: "2026-08-01T00:00:00Z",
  },
  {
    id: "inst-achimota-accra",
    name: "Achimota School",
    location: "Achimota, Accra",
    category: "SHS",
    requirements: "BECE placement via Computerized School Selection and Placement System (CSSPS).",
    programs: "General Science, General Arts, Agricultural Science, Home Economics, Visual Arts.",
    website: "https://achimota.edu.gh",
    cover: "https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?w=800&auto=format&fit=crop&q=60",
    description: "Historical co-educational secondary school renowned for academic excellence, leadership development, and cultural heritage.",
    fees: "Government Free SHS Subsidized Boarding / Day Scheme",
    published: true,
    createdAt: "2026-08-01T00:00:00Z",
  },
  {
    id: "inst-prempeh-kumasi",
    name: "Prempeh College",
    location: "Kumasi, Ashanti Region",
    category: "SHS",
    requirements: "BECE Placement Certificate with top grade scores in Core subjects.",
    programs: "General Science, General Arts, Business, Technical & Vocational Electives.",
    website: "https://prempehcollege.edu.gh",
    cover: "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800&auto=format&fit=crop&q=60",
    description: "Prestigious secondary institution producing national leaders, scientists, engineers, and scholars across West Africa.",
    fees: "Government Free SHS Subsidized Boarding Scheme",
    published: true,
    createdAt: "2026-08-01T00:00:00Z",
  },
];

