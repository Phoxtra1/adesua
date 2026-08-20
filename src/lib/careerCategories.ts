import type { Career } from "@/lib/types";

export type CareerCategoryKey =
  | "ict"
  | "healthcare"
  | "engineering"
  | "education"
  | "agriculture"
  | "business"
  | "law_governance"
  | "creative_media"
  | "skilled_trades"
  | "entrepreneurship";

export interface CareerCategory {
  key: CareerCategoryKey;
  label: string;
  blurb: string;
  iconName: "Laptop" | "Stethoscope" | "Wrench" | "GraduationCap" | "Sprout" | "Briefcase" | "Scale" | "Palette" | "Hammer" | "Lightbulb";
  aliases: string[];
}

export const CAREER_CATEGORIES: CareerCategory[] = [
  {
    key: "ict",
    label: "ICT",
    blurb: "Digital skills, software engineering, computing, cybersecurity & data",
    iconName: "Laptop",
    aliases: ["ict", "info tech", "information technology", "computing", "software", "tech", "it", "cybersecurity", "data"],
  },
  {
    key: "healthcare",
    label: "Healthcare",
    blurb: "Medicine, nursing, pharmacy, public health & clinical care",
    iconName: "Stethoscope",
    aliases: ["healthcare", "health", "medical", "medicine", "nursing", "pharmacy", "clinical"],
  },
  {
    key: "engineering",
    label: "Engineering & Technical",
    blurb: "Electrical, civil, mechanical, solar, renewable energy & industrial tech",
    iconName: "Wrench",
    aliases: ["engineering & technical", "engineering", "technical", "energy", "solar", "mechanical", "electrical", "civil", "robotics"],
  },
  {
    key: "education",
    label: "Education",
    blurb: "Teaching, academic research, pedagogy & educational leadership",
    iconName: "GraduationCap",
    aliases: ["education", "teaching", "pedagogy", "school", "academic"],
  },
  {
    key: "agriculture",
    label: "Agriculture & Agribusiness",
    blurb: "Agronomy, agribusiness, farming, crop science & forestry",
    iconName: "Sprout",
    aliases: ["agriculture & agribusiness", "agriculture", "agribusiness", "farming", "agri", "crop", "forestry"],
  },
  {
    key: "business",
    label: "Business & Finance",
    blurb: "Accounting, banking, marketing, finance, commerce & economics",
    iconName: "Briefcase",
    aliases: ["business & finance", "business", "finance", "accounting", "banking", "marketing", "management", "economics"],
  },
  {
    key: "law_governance",
    label: "Law & Governance",
    blurb: "Legal studies, public policy, compliance & corporate governance",
    iconName: "Scale",
    aliases: ["law & governance", "law", "governance", "legal", "policy", "compliance"],
  },
  {
    key: "creative_media",
    label: "Creative Art & Media",
    blurb: "Graphic design, journalism, digital media, music, performing arts & fashion",
    iconName: "Palette",
    aliases: ["creative art & media", "creative art", "media", "art", "design", "journalism", "graphics", "fashion"],
  },
  {
    key: "skilled_trades",
    label: "Skilled Trades",
    blurb: "Carpentry, plumbing, welding, automotive, electrical installation & construction",
    iconName: "Hammer",
    aliases: ["skilled trades", "trades", "carpentry", "plumbing", "welding", "automotive", "construction", "electrician"],
  },
  {
    key: "entrepreneurship",
    label: "Entrepreneurship",
    blurb: "Venture building, business startup, innovation & micro-enterprise",
    iconName: "Lightbulb",
    aliases: ["entrepreneurship", "startup", "venture", "innovation", "enterprise"],
  },
];

const norm = (v?: string) => (v ?? "").trim().toLowerCase();

export function resolveCareerCategory(c: Pick<Career, "category" | "focusPrograms" | "name" | "description">): CareerCategoryKey {
  const cat = norm(c.category);
  // Match explicit category stored on career item first
  if (cat) {
    for (const categoryItem of CAREER_CATEGORIES) {
      if (cat === norm(categoryItem.label) || cat === norm(categoryItem.key)) {
        return categoryItem.key;
      }
    }
  }

  const fp = norm(c.focusPrograms);
  const name = norm(c.name);
  const desc = norm(c.description);
  const combined = `${cat} ${fp} ${name} ${desc}`;

  for (const categoryItem of CAREER_CATEGORIES) {
    if (categoryItem.aliases.some((alias) => combined.includes(alias))) {
      return categoryItem.key;
    }
  }

  return "ict";
}

export function careerCategoryByKey(key: CareerCategoryKey): CareerCategory {
  return CAREER_CATEGORIES.find((c) => c.key === key) ?? CAREER_CATEGORIES[0];
}
