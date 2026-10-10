/**
 * Assessment results engine.
 *
 * Turns the raw answer sheet (question index → chosen option index) into
 * category strengths and career recommendations. Everything here is derived
 * from the learner's own answers — no placeholder or demo output.
 */

export interface CategoryScore {
  category: string;
  answered: number;
  total: number;
  /** 0–100 strength derived from decisiveness + depth of the chosen options. */
  strength: number;
  label: "Emerging" | "Developing" | "Strong" | "Advanced";
}

export interface CareerRecommendation {
  domain: string;
  match: number;
  rationale: string;
  examples: string[];
}

export interface AssessmentInsight {
  answered: number;
  total: number;
  completion: number;
  categories: CategoryScore[];
  topCategories: string[];
  recommendations: CareerRecommendation[];
  summary: string;
  assessmentLevel?: "basic" | "intermediate" | "advanced";
}

/** Career Domain Constants */
export const CAREER_DOMAINS = {
  HEALTHCARE: "Healthcare & Life Sciences",
  AGRICULTURE: "Agriculture, Food & Environment",
  EDUCATION: "Education, Law & Public Service",
  BUSINESS: "Business, Trade & Entrepreneurship",
  ENGINEERING: "Engineering, Skilled Trades & Construction",
  CREATIVE: "Creative Arts, Media & Communication",
  TECHNOLOGY: "Technology, Computing & Smart Tools",
  SCIENCE: "Applied Sciences & Scientific Discovery",
} as const;

/** Option index → the domain that option signals, per category across the 10 questions per category. */
const DOMAIN_MAPPING_BY_QUESTION: Record<number, string[]> = {
  // Personality (0-9)
  0: [CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.ENGINEERING],
  1: [CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.CREATIVE],
  2: [CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.BUSINESS],
  3: [CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.CREATIVE],
  4: [CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.ENGINEERING],
  5: [CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.SCIENCE],
  6: [CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.BUSINESS],
  7: [CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.EDUCATION],
  8: [CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.SCIENCE],
  9: [CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.SCIENCE],

  // Aptitude (10-19)
  10: [CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.CREATIVE],
  11: [CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.HEALTHCARE, CAREER_DOMAINS.CREATIVE],
  12: [CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.CREATIVE],
  13: [CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.SCIENCE],
  14: [CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.HEALTHCARE, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.BUSINESS],
  15: [CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.HEALTHCARE, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.CREATIVE],
  16: [CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.CREATIVE],
  17: [CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.SCIENCE],
  18: [CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.CREATIVE],
  19: [CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.AGRICULTURE, CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.HEALTHCARE],

  // Interests (20-29)
  20: [CAREER_DOMAINS.HEALTHCARE, CAREER_DOMAINS.AGRICULTURE, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.CREATIVE],
  21: [CAREER_DOMAINS.AGRICULTURE, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.ENGINEERING],
  22: [CAREER_DOMAINS.HEALTHCARE, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.AGRICULTURE],
  23: [CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.TECHNOLOGY],
  24: [CAREER_DOMAINS.AGRICULTURE, CAREER_DOMAINS.HEALTHCARE, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.ENGINEERING],
  25: [CAREER_DOMAINS.HEALTHCARE, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.ENGINEERING],
  26: [CAREER_DOMAINS.HEALTHCARE, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.EDUCATION],
  27: [CAREER_DOMAINS.AGRICULTURE, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.HEALTHCARE],
  28: [CAREER_DOMAINS.AGRICULTURE, CAREER_DOMAINS.HEALTHCARE, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.ENGINEERING],
  29: [CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.HEALTHCARE, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.ENGINEERING],

  // Learning Style (30-39)
  30: [CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.BUSINESS],
  31: [CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.ENGINEERING],
  32: [CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.CREATIVE],
  33: [CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.BUSINESS],
  34: [CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.ENGINEERING],
  35: [CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.EDUCATION],
  36: [CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.BUSINESS],
  37: [CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.CREATIVE],
  38: [CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.BUSINESS],
  39: [CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.EDUCATION],

  // Skills (40-49)
  40: [CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.AGRICULTURE],
  41: [CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.HEALTHCARE, CAREER_DOMAINS.BUSINESS],
  42: [CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.AGRICULTURE, CAREER_DOMAINS.HEALTHCARE, CAREER_DOMAINS.BUSINESS],
  43: [CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.HEALTHCARE],
  44: [CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.ENGINEERING],
  45: [CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.HEALTHCARE, CAREER_DOMAINS.EDUCATION],
  46: [CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.HEALTHCARE, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.CREATIVE],
  47: [CAREER_DOMAINS.HEALTHCARE, CAREER_DOMAINS.AGRICULTURE, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.CREATIVE],
  48: [CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.AGRICULTURE, CAREER_DOMAINS.CREATIVE],
  49: [CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.EDUCATION],

  // SI Readiness (50-59)
  50: [CAREER_DOMAINS.TECHNOLOGY, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.CREATIVE],
  51: [CAREER_DOMAINS.TECHNOLOGY, CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.EDUCATION],
  52: [CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.TECHNOLOGY, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.EDUCATION],
  53: [CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.TECHNOLOGY, CAREER_DOMAINS.BUSINESS],
  54: [CAREER_DOMAINS.TECHNOLOGY, CAREER_DOMAINS.ENGINEERING, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.CREATIVE],
  55: [CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.TECHNOLOGY],
  56: [CAREER_DOMAINS.TECHNOLOGY, CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.CREATIVE],
  57: [CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.TECHNOLOGY],
  58: [CAREER_DOMAINS.TECHNOLOGY, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.BUSINESS, CAREER_DOMAINS.EDUCATION],
  59: [CAREER_DOMAINS.EDUCATION, CAREER_DOMAINS.SCIENCE, CAREER_DOMAINS.CREATIVE, CAREER_DOMAINS.BUSINESS],
};

const DOMAIN_META: Record<string, { rationale: string; examples: string[] }> = {
  [CAREER_DOMAINS.HEALTHCARE]: {
    rationale:
      "Your choices show care for people, observation skills, and an interest in health, biology, and community well-being.",
    examples: ["Doctor / Medical Specialist", "Nurse & Clinical Officer", "Pharmacist & Medical Laboratory Technician", "Public Health Worker"],
  },
  [CAREER_DOMAINS.AGRICULTURE]: {
    rationale:
      "You show natural curiosity for plants, animals, farming methods, food production, and environmental sustainability.",
    examples: ["Agricultural Scientist & Agronomist", "Modern Farm Manager & Agribusiness Specialist", "Veterinarian & Animal Health Officer", "Environmental Conservationist"],
  },
  [CAREER_DOMAINS.EDUCATION]: {
    rationale:
      "Your answers reflect strong communication skills, fairness, empathy, and a desire to guide, teach, and stand up for others.",
    examples: ["School Teacher & Educational Specialist", "Legal Practitioner & Magistrate", "Social Worker & Community Development Officer", "Public Administrator & Policy Specialist"],
  },
  [CAREER_DOMAINS.BUSINESS]: {
    rationale:
      "You consistently favor organization, planning, trading, resource management, and working with people to achieve goals.",
    examples: ["Business Manager & Entrepreneur", "Accountant & Financial Analyst", "Marketing & Sales Officer", "Supply Chain & Logistics Specialist"],
  },
  [CAREER_DOMAINS.ENGINEERING]: {
    rationale:
      "Your choices highlight hands-on problem solving, interest in building or repairing physical objects, tools, and machines.",
    examples: ["Civil & Construction Engineer", "Electrical & Renewable Energy Technician", "Mechanical & Automotive Engineer", "Welding & Fabrication Specialist"],
  },
  [CAREER_DOMAINS.CREATIVE]: {
    rationale:
      "You show imagination, artistic expression, visual storytelling, and a desire to communicate ideas creatively.",
    examples: ["Graphic & Visual Designer", "Journalist & Digital Media Producer", "Fashion Designer & Textile Specialist", "Architect & Spatial Designer"],
  },
  [CAREER_DOMAINS.TECHNOLOGY]: {
    rationale:
      "Your answers indicate curiosity about computers, digital tools, problem solving with technology, and modern SI applications.",
    examples: ["Software & Web Developer", "Data & Information Specialist", "Computer Hardware & Network Technician", "Digital Solutions & SI Specialist"],
  },
  [CAREER_DOMAINS.SCIENCE]: {
    rationale:
      "You show analytical thinking, eagerness to ask 'why', and interest in testing hypotheses and understanding how things work.",
    examples: ["Laboratory Scientist & Chemist", "Biologist & Wildlife Specialist", "Geologist & Earth Scientist", "Research Analyst"],
  },
};

const label = (strength: number): CategoryScore["label"] =>
  strength >= 80 ? "Advanced" : strength >= 60 ? "Strong" : strength >= 40 ? "Developing" : "Emerging";

/**
 * @param answers question index → chosen option index
 * @param categories question index → category name (same order as the paper)
 */
export function buildAssessmentInsight(
  answers: Record<number, number>,
  categories: string[],
  assessmentLevel: "basic" | "intermediate" | "advanced" = "basic"
): AssessmentInsight {
  const total = categories.length;
  const byCategory = new Map<string, { answered: number; total: number; points: number }>();
  const domainScores = new Map<string, number>();

  categories.forEach((cat, idx) => {
    const bucket = byCategory.get(cat) ?? { answered: 0, total: 0, points: 0 };
    bucket.total += 1;

    const choice = answers[idx];
    if (choice !== undefined && choice !== null) {
      bucket.answered += 1;
      // Options are all valid pathways, weighted so every response gives value
      bucket.points += [100, 85, 80, 75][choice] ?? 70;

      // Map question-specific domain signals or category fallback
      const mappedDomains = DOMAIN_MAPPING_BY_QUESTION[idx];
      const domain = mappedDomains ? mappedDomains[choice] : undefined;
      if (domain) {
        domainScores.set(domain, (domainScores.get(domain) ?? 0) + 1);
      }
    }
    byCategory.set(cat, bucket);
  });

  const cats: CategoryScore[] = [...byCategory.entries()].map(([category, b]) => {
    const strength = b.answered ? Math.round(b.points / b.answered) : 0;
    return { category, answered: b.answered, total: b.total, strength, label: label(strength) };
  });

  const answered = cats.reduce((n, c) => n + c.answered, 0);
  const signals = [...domainScores.values()].reduce((a, b) => a + b, 0) || 1;

  const recommendations: CareerRecommendation[] = [...domainScores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([domain, hits]) => ({
      domain,
      match: Math.round((hits / signals) * 100),
      rationale: DOMAIN_META[domain]?.rationale ?? "",
      examples: DOMAIN_META[domain]?.examples ?? [],
    }));

  const topCategories = [...cats].sort((a, b) => b.strength - a.strength).slice(0, 2).map((c) => c.category);

  const summary = recommendations.length
    ? `You answered ${answered} of ${total} questions. Your strongest areas are ${topCategories.join(" and ")}, highlighting potential career pathways in ${recommendations[0].domain}.`
    : `You answered ${answered} of ${total} questions.`;

  return {
    answered,
    total,
    completion: total ? Math.round((answered / total) * 100) : 0,
    categories: cats,
    topCategories,
    recommendations,
    summary,
    assessmentLevel,
  };
}
