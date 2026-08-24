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
}

/** Option index → the domain that option signals, per category. */
const DOMAIN_BY_CATEGORY: Record<string, string[]> = {
  Personality: ["Technology & Systems", "Business & Leadership", "Technology & Systems", "Creative & Communication"],
  Aptitude: ["Technology & Systems", "Engineering & Applied Science", "Business & Leadership", "Engineering & Applied Science"],
  Interests: ["Technology & Systems", "Business & Leadership", "Creative & Communication", "Engineering & Applied Science"],
  "Learning Style": ["Business & Leadership", "Creative & Communication", "Engineering & Applied Science", "Technology & Systems"],
  Skills: ["Technology & Systems", "Creative & Communication", "Engineering & Applied Science", "Business & Leadership"],
  "AI Readiness": ["Technology & Systems", "Business & Leadership", "Creative & Communication", "Engineering & Applied Science"],
};

const DOMAIN_META: Record<string, { rationale: string; examples: string[] }> = {
  "Technology & Systems": {
    rationale:
      "Your answers lean towards structured logic, pattern recognition and comfort with digital tools and AI workflows.",
    examples: ["Software Engineering", "Data Analytics", "Cybersecurity", "IT Systems Administration"],
  },
  "Business & Leadership": {
    rationale:
      "You consistently chose planning, coordination and value-driven options — the profile of someone who organises people and resources.",
    examples: ["Business Administration", "Banking & Finance", "Project Management", "Entrepreneurship"],
  },
  "Creative & Communication": {
    rationale:
      "You favour expressive, design-led and story-driven options, showing strength in communication and original thinking.",
    examples: ["Graphic & UX Design", "Journalism & Media", "Marketing & Brand Strategy", "Content Production"],
  },
  "Engineering & Applied Science": {
    rationale:
      "Your choices show hands-on reasoning, physical problem solving and interest in how materials and machines behave.",
    examples: ["Electrical Engineering", "Mechanical & Automotive Technology", "Biomedical Science", "Renewable Energy Technology"],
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
      // Earlier options are the more deliberate/structured responses, later ones
      // more exploratory. Both count, weighted so no answer is "wrong".
      bucket.points += [100, 85, 65, 50][choice] ?? 60;

      const domain = DOMAIN_BY_CATEGORY[cat]?.[choice];
      if (domain) domainScores.set(domain, (domainScores.get(domain) ?? 0) + 1);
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
    ? `You answered ${answered} of ${total} questions. Your strongest areas are ${topCategories.join(" and ")}, pointing towards ${recommendations[0].domain} pathways.`
    : `You answered ${answered} of ${total} questions.`;

  return {
    answered,
    total,
    completion: total ? Math.round((answered / total) * 100) : 0,
    categories: cats,
    topCategories,
    recommendations,
    summary,
  };
}
