export type EducationLevel = "JHS" | "SHS" | "Tertiary" | "Advanced" | "Both";

export type QuestionDifficulty = "Easy" | "Medium" | "Advanced";

export type FormulaCategory =
  | "Mathematics"
  | "Physics"
  | "Chemistry"
  | "Statistics & Probability"
  | "Geometry & Trigonometry"
  | "Financial & Business Math"
  | "Scientific Calculations"
  | "English & Essay Guidance"
  | "Social Studies"
  | "ICT & Computer Science"
  | "Adesua Principles"
  | string;

export interface FormulaVariable {
  symbol: string;
  name: string;
  unit?: string;
  defaultValue?: number;
  description?: string;
}

export interface PracticeQuestion {
  id: string;
  question: string;
  subject?: string;
  level?: EducationLevel;
  topic?: string;
  difficulty?: QuestionDifficulty;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  solutionSteps?: string[];
}

export interface DynamicGeneratedPractice {
  question: string;
  subject?: string;
  level?: EducationLevel;
  topic?: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  solutionSteps: string[];
  difficulty: QuestionDifficulty;
}

export interface WorkedExample {
  title?: string;
  subject?: string;
  level?: EducationLevel;
  topic?: string;
  difficulty?: QuestionDifficulty;
  problem: string;
  solutionSteps: string[];
  finalAnswer: string;
}

export interface FormulaItem {
  id: string;
  title: string;
  category: FormulaCategory;
  subject: string; // Required exact subject classification
  applicableSubjects?: string[]; // Optional explicit list of applicable subjects for cross-cutting items like Adesua Principles
  level: EducationLevel; // Required exact educational level classification
  applicableLevels?: EducationLevel[]; // Optional explicit list of applicable levels
  topic: string; // Required topic classification
  summary: string; // Short explanation of what the formula is used for
  formulaLatex?: string;
  formulaDisplay: string;
  description: string;

  meaningOfSymbols?: { symbol: string; meaning: string; unit?: string }[];
  units?: string; // Applicable units
  whenToUse: string[];
  conditions?: string[];
  stepByStepGuide: string[];

  variables?: FormulaVariable[];
  targetVariable?: string; // symbol to calculate
  calculate?: (inputs: Record<string, number>) => {
    result: number;
    unit?: string;
    steps: string[];
  };

  isNonMathMethod?: boolean;
  structuredGuide?: {
    overview: string;
    keyRules: string[];
    frameworkSteps: string[];
    sampleAnswer: string;
  };

  workedExamples: WorkedExample[];
  practiceQuestions: PracticeQuestion[];
  generateDynamicPractice?: (difficulty?: QuestionDifficulty) => DynamicGeneratedPractice;

  realWorldApplication: string;
  prerequisiteIds?: string[];
  relatedFormulaIds?: string[];
  status?: "published" | "draft" | "archived";

  principleDetail?: PrincipleDetail;
}

export interface PracticalScenario {
  domain: string;
  title: string;
  description: string;
  kExample: string;
  uExample: string;
  aExample: string;
  rExample: string;
}

export interface PrincipleDetail {
  versionInfo?: string;
  learningObjectives?: string[];
  conceptualExplanation?: string;
  mathematicalExplanation?: {
    percentages: string;
    decimalConversion: string;
    multiplication: string;
    exponents: string;
    fourthRoots: string;
    whyFourthRoot: string;
    substitution: string;
    calculation: string;
    interpretation: string;
  };
  practicalScenarios?: PracticalScenario[];
}

export const DEFAULT_SUBJECTS: string[] = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "ICT / Computing",
  "English Language",
  "Social Studies",
  "Statistics",
  "Adesua Principles",
];

export const DEFAULT_FORMULA_CATEGORIES: FormulaCategory[] = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Statistics & Probability",
  "Geometry & Trigonometry",
  "Financial & Business Math",
  "Scientific Calculations",
  "Adesua Principles",
  "English & Essay Guidance",
  "Social Studies",
  "ICT & Computer Science",
];

const LOCAL_STORAGE_CUSTOM_CATEGORIES_KEY = "adesua_custom_formula_categories_v1";
const LOCAL_STORAGE_CUSTOM_FORMULAS_KEY = "adesua_custom_formulas_v1";

let inMemoryCustomCategories: string[] = [];
let inMemoryCustomFormulas: FormulaItem[] = [];

export function getStoredCategories(): string[] {
  let custom: string[] = [];
  if (typeof localStorage !== "undefined") {
    try {
      custom = JSON.parse(localStorage.getItem(LOCAL_STORAGE_CUSTOM_CATEGORIES_KEY) || "[]");
    } catch {
      custom = [];
    }
  }
  const merged = new Set([...DEFAULT_FORMULA_CATEGORIES, ...inMemoryCustomCategories, ...custom]);
  return Array.from(merged);
}

export function saveCustomCategory(cat: string): string[] {
  if (!cat) return getStoredCategories();
  const trimmed = cat.trim();
  if (!trimmed) return getStoredCategories();

  if (!inMemoryCustomCategories.includes(trimmed)) {
    inMemoryCustomCategories.push(trimmed);
  }

  if (typeof localStorage !== "undefined") {
    try {
      const existing: string[] = JSON.parse(localStorage.getItem(LOCAL_STORAGE_CUSTOM_CATEGORIES_KEY) || "[]");
      if (!existing.includes(trimmed)) {
        existing.push(trimmed);
        localStorage.setItem(LOCAL_STORAGE_CUSTOM_CATEGORIES_KEY, JSON.stringify(existing));
      }
    } catch (e) {
      console.error("Failed to save custom category to localStorage", e);
    }
  }
  return getStoredCategories();
}

export function getCustomFormulas(): FormulaItem[] {
  let stored: FormulaItem[] = [];
  if (typeof localStorage !== "undefined") {
    try {
      stored = JSON.parse(localStorage.getItem(LOCAL_STORAGE_CUSTOM_FORMULAS_KEY) || "[]");
    } catch {
      stored = [];
    }
  }
  const map = new Map<string, FormulaItem>();
  inMemoryCustomFormulas.forEach((f) => map.set(f.id, f));
  stored.forEach((f) => map.set(f.id, f));
  return Array.from(map.values());
}

export function saveCustomFormula(formula: FormulaItem): void {
  const memIdx = inMemoryCustomFormulas.findIndex((f) => f.id === formula.id);
  if (memIdx >= 0) {
    inMemoryCustomFormulas[memIdx] = formula;
  } else {
    inMemoryCustomFormulas.unshift(formula);
  }

  if (typeof localStorage !== "undefined") {
    try {
      const list = getCustomFormulas();
      const idx = list.findIndex((f) => f.id === formula.id);
      if (idx >= 0) {
        list[idx] = formula;
      } else {
        list.unshift(formula);
      }
      localStorage.setItem(LOCAL_STORAGE_CUSTOM_FORMULAS_KEY, JSON.stringify(list));
    } catch (e) {
      console.error("Failed to save custom formula", e);
    }
  }
}

export function deleteCustomFormula(id: string): void {
  inMemoryCustomFormulas = inMemoryCustomFormulas.filter((f) => f.id !== id);

  if (typeof localStorage !== "undefined") {
    try {
      const list = getCustomFormulas().filter((f) => f.id !== id);
      localStorage.setItem(LOCAL_STORAGE_CUSTOM_FORMULAS_KEY, JSON.stringify(list));
    } catch (e) {
      console.error("Failed to delete formula", e);
    }
  }
}

export function getAllFormulas(): FormulaItem[] {
  const custom = getCustomFormulas();
  const customMap = new Map(custom.map((c) => [c.id, c]));
  const mergedStatic = FORMULAS_DATA.map((s) => customMap.get(s.id) || s);
  const extraCustom = custom.filter((c) => !FORMULAS_DATA.some((s) => s.id === c.id));
  return [...mergedStatic, ...extraCustom].filter((f) => f.status !== "archived");
}

/**
 * Normalizes subject string for flexible matching (e.g. "ICT" vs "ICT / Computing").
 */
export function normalizeSubject(s?: string): string {
  if (!s) return "";
  const lower = s.trim().toLowerCase();
  if (lower.startsWith("ict") || lower.includes("computing") || lower.includes("computer science")) {
    return "ict";
  }
  if (lower.includes("english")) {
    return "english";
  }
  if (lower.includes("social")) {
    return "social studies";
  }
  if (lower.includes("stat")) {
    return "statistics";
  }
  return lower;
}

/**
 * Strict filtering logic using AND constraints across Subject, Educational Level, Topic, and Search.
 */
export function isFormulaMatchingFilter(
  item: FormulaItem,
  filter: {
    subject?: string;
    level?: string;
    topic?: string;
    category?: string;
    searchQuery?: string;
  }
): boolean {
  // 1. Strict Subject matching (AND logic)
  if (filter.subject && filter.subject !== "All") {
    const targetNorm = normalizeSubject(filter.subject);
    const itemSubjectNorm = normalizeSubject(item.subject);
    const isPrimaryMatch = itemSubjectNorm === targetNorm;
    const isApplicableMatch =
      item.applicableSubjects &&
      item.applicableSubjects.some((s) => normalizeSubject(s) === targetNorm);

    if (!isPrimaryMatch && !isApplicableMatch) {
      return false;
    }
  }

  // 2. Strict Educational Level matching (AND logic)
  if (filter.level && filter.level !== "All") {
    const targetLevel = filter.level.trim();
    const itemLevel = item.level;
    const isLevelMatch =
      itemLevel === targetLevel ||
      itemLevel === "Both" ||
      (item.applicableLevels && item.applicableLevels.includes(targetLevel as EducationLevel));

    if (!isLevelMatch) {
      return false;
    }
  }

  // 3. Strict Topic matching (if provided and not "All")
  if (filter.topic && filter.topic !== "All") {
    if (item.topic.trim().toLowerCase() !== filter.topic.trim().toLowerCase()) {
      return false;
    }
  }

  // 4. Category matching (if provided and not "All")
  if (filter.category && filter.category !== "All") {
    if (item.category.trim().toLowerCase() !== filter.category.trim().toLowerCase()) {
      return false;
    }
  }

  // 5. Search query matching within the context
  if (filter.searchQuery && filter.searchQuery.trim() !== "") {
    const q = filter.searchQuery.toLowerCase().trim();
    const matchSearch =
      item.title.toLowerCase().includes(q) ||
      item.topic.toLowerCase().includes(q) ||
      item.subject.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.formulaDisplay.toLowerCase().includes(q) ||
      (item.meaningOfSymbols &&
        item.meaningOfSymbols.some((s) => s.meaning.toLowerCase().includes(q) || s.symbol.toLowerCase().includes(q)));

    if (!matchSearch) {
      return false;
    }
  }

  return true;
}

export function filterFormulas(
  formulas: FormulaItem[],
  filter: {
    subject?: string;
    level?: string;
    topic?: string;
    category?: string;
    searchQuery?: string;
  }
): FormulaItem[] {
  return formulas.filter((item) => isFormulaMatchingFilter(item, filter));
}

export const FORMULA_CATEGORIES = getStoredCategories();

export const FORMULAS_DATA: FormulaItem[] = [
  // ==========================================
  // ADESUA PRINCIPLES & HOLISTIC LEARNING
  // ==========================================
  {
    id: "the-adesua-principle",
    title: "The Adesua Principle",
    category: "Adesua Principles",
    subject: "Adesua Principles",
    applicableSubjects: [
      "Mathematics",
      "Physics",
      "Chemistry",
      "ICT / Computing",
      "English Language",
      "Social Studies",
      "Statistics",
      "Adesua Principles",
    ],
    level: "Both",
    applicableLevels: ["JHS", "SHS", "Tertiary", "Advanced"],
    topic: "Holistic Learning Framework & Progression",
    summary: "Quantifies holistic learning across Knowledge, Understanding, Application, and Reflection.",
    formulaLatex: "L = (K \\times U \\times A \\times R)^{1/4} = \\sqrt[4]{K \\times U \\times A \\times R}",
    formulaDisplay: "L = ⁴√(K × U × A × R)  or  L = (K × U × A × R)^(1/4)",
    description: "The Adesua Principle provides a mathematical framework for evaluating genuine learning across four essential dimensions: Knowledge, Understanding, Application, and Reflection. Rather than treating an examination score as the sole measure of capability, this principle recognizes that mastery requires a balanced progression through all four dimensions.",
    meaningOfSymbols: [
      { symbol: "L", meaning: "Learning Value (overall level of holistic mastery)", unit: "Decimal (0.0 to 1.0) or Percentage (%)" },
      { symbol: "K", meaning: "Knowledge (recall of facts, definitions, and rules)", unit: "% or decimal" },
      { symbol: "U", meaning: "Understanding (grasping underlying logic and why concepts work)", unit: "% or decimal" },
      { symbol: "A", meaning: "Application (executing skills and solving novel real-world problems)", unit: "% or decimal" },
      { symbol: "R", meaning: "Reflection (analyzing mistakes, evaluating outcomes, and self-correction)", unit: "% or decimal" },
    ],
    units: "Decimal or Percentage (%)",
    whenToUse: [
      "Evaluating a learner's overall academic and practical competence beyond raw test scores.",
      "Identifying specific weaknesses (e.g. high knowledge but low practical application).",
      "Designing balanced curriculum plans that foster deep understanding and self-reflection.",
    ],
    conditions: [
      "Maintain the conceptual progression order: Knowledge (K) → Understanding (U) → Application (A) → Reflection (R).",
      "Input variables must be converted from percentages to decimal values between 0.0 and 1.0 prior to calculation.",
      "All four dimension values must be non-negative. If any single dimension is 0 (0%), the overall Learning Value L becomes 0, showing that complete absence of any single dimension halts overall learning progression.",
    ],
    stepByStepGuide: [
      "Step 1: Express scores for Knowledge (K), Understanding (U), Application (A), and Reflection (R) as percentages.",
      "Step 2: Convert each percentage to a decimal by dividing by 100 (e.g., 80% = 0.80).",
      "Step 3: Multiply the four decimal values together in conceptual order: Product = K × U × A × R.",
      "Step 4: Calculate the fourth root of the product: L = ⁴√(Product) or L = (Product)^(1/4).",
      "Step 5: Convert the resulting decimal L back to a percentage by multiplying by 100.",
      "Step 6: Interpret the Learning Value L in educational terms.",
    ],
    variables: [
      { symbol: "K", name: "Knowledge (K)", defaultValue: 0.80, unit: "decimal (0-1)" },
      { symbol: "U", name: "Understanding (U)", defaultValue: 0.70, unit: "decimal (0-1)" },
      { symbol: "A", name: "Application (A)", defaultValue: 0.60, unit: "decimal (0-1)" },
      { symbol: "R", name: "Reflection (R)", defaultValue: 0.90, unit: "decimal (0-1)" },
    ],
    targetVariable: "L (Learning Value)",
    calculate: (inputs) => {
      let k = inputs.K ?? 0.8;
      let u = inputs.U ?? 0.7;
      let a = inputs.A ?? 0.6;
      let r = inputs.R ?? 0.9;

      if (k > 1) k /= 100;
      if (u > 1) u /= 100;
      if (a > 1) a /= 100;
      if (r > 1) r /= 100;

      const product = k * u * a * r;
      const lDecimal = Math.pow(product, 0.25);
      const lPct = lDecimal * 100;

      return {
        result: parseFloat(lPct.toFixed(2)),
        unit: "%",
        steps: [
          `Decimal Conversion: K = ${k.toFixed(2)}, U = ${u.toFixed(2)}, A = ${a.toFixed(2)}, R = ${r.toFixed(2)}`,
          `Multiplication: Product = ${k.toFixed(2)} × ${u.toFixed(2)} × ${a.toFixed(2)} × ${r.toFixed(2)} = ${product.toFixed(6)}`,
          `Fourth Root Calculation: L = ⁴√(${product.toFixed(6)}) = (${product.toFixed(6)})^(1/4) = ${lDecimal.toFixed(4)}`,
          `Percentage Conversion: L = ${lDecimal.toFixed(4)} × 100 = ${lPct.toFixed(2)}%`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Standard Educational Evaluation Example",
        subject: "Adesua Principles",
        level: "Both",
        topic: "Holistic Learning Framework & Progression",
        difficulty: "Easy",
        problem: "Calculate the Learning Value L for a learner with K = 80%, U = 70%, A = 60%, and R = 90%.",
        solutionSteps: [
          "1. Convert percentages to decimals: K = 0.80, U = 0.70, A = 0.60, R = 0.90.",
          "2. Multiply the four dimensions: 0.80 × 0.70 × 0.60 × 0.90 = 0.3024.",
          "3. Take the fourth root: L = ⁴√(0.3024) = (0.3024)^(1/4) ≈ 0.7418.",
          "4. Convert to percentage: L ≈ 74.18%.",
        ],
        finalAnswer: "L ≈ 74.18%",
      },
      {
        title: "Comparative Learning Analysis (Balanced vs Imbalanced)",
        subject: "Adesua Principles",
        level: "Both",
        topic: "Holistic Learning Framework & Progression",
        difficulty: "Medium",
        problem: "Compare Learner A (K=90%, U=90%, A=40%, R=80%) and Learner B (K=75%, U=75%, A=75%, R=75%). Which learner achieves a higher overall Learning Value L?",
        solutionSteps: [
          "Learner A Calculation:",
          "  Decimals: K=0.90, U=0.90, A=0.40, R=0.80.",
          "  Product: 0.90 × 0.90 × 0.40 × 0.80 = 0.2592.",
          "  L_A = ⁴√(0.2592) ≈ 0.7138 -> 71.38%.",
          "Learner B Calculation:",
          "  Decimals: K=0.75, U=0.75, A=0.75, R=0.75.",
          "  Product: 0.75 × 0.75 × 0.75 × 0.75 = 0.31640625.",
          "  L_B = ⁴√(0.31640625) = 0.75 -> 75.00%.",
          "Conclusion: Learner B achieves a higher Learning Value (75.00% vs 71.38%) because Learner B's learning is balanced across all four dimensions, whereas Learner A's low Application score (40%) drags down their overall result.",
        ],
        finalAnswer: "Learner B (75.00% vs Learner A 71.38%)",
      },
    ],
    practiceQuestions: [
      {
        id: "q-adesua-1",
        question: "A student scores K = 90%, U = 80%, A = 70%, and R = 60%. What is their Learning Value L?",
        subject: "Adesua Principles",
        level: "Both",
        topic: "Holistic Learning Framework & Progression",
        difficulty: "Easy",
        options: ["74.18%", "75.00%", "80.00%", "70.00%"],
        correctAnswer: "74.18%",
        explanation: "Product = 0.90 × 0.80 × 0.70 × 0.60 = 0.3024. L = ⁴√(0.3024) ≈ 0.7418 -> 74.18%.",
        solutionSteps: [
          "1. Decimals: K=0.90, U=0.80, A=0.70, R=0.60",
          "2. Product = 0.90 * 0.80 * 0.70 * 0.60 = 0.3024",
          "3. L = (0.3024)^(1/4) ≈ 0.7418 -> 74.18%",
        ],
      },
      {
        id: "q-adesua-2",
        question: "Why does the geometric mean (fourth root) appear in The Adesua Principle equation rather than an arithmetic average?",
        subject: "Adesua Principles",
        level: "Both",
        topic: "Holistic Learning Framework & Progression",
        difficulty: "Medium",
        options: [
          "It penalizes severe imbalance and ensures no single dimension can compensate entirely for the absence of another.",
          "It makes the calculation easier to perform manually.",
          "It forces the final score to always be higher than the average score.",
          "It eliminates the need to measure Application and Reflection.",
        ],
        correctAnswer: "It penalizes severe imbalance and ensures no single dimension can compensate entirely for the absence of another.",
        explanation: "The fourth root (geometric mean) ensures that a deficit in any single dimension (e.g. 0% Application) pulls down the overall score, encouraging balanced growth across Knowledge, Understanding, Application, and Reflection.",
      },
    ],
    generateDynamicPractice: (diff = "Easy") => {
      if (diff === "Advanced") {
        const kA = 0.9;
        const uA = 0.85;
        const aA = 0.45;
        const rA = 0.8;
        const prodA = kA * uA * aA * rA;
        const lA = Math.pow(prodA, 0.25) * 100;

        return {
          question: `Learner X scores K=90%, U=85%, A=45%, R=80%. Learner Y scores K=75%, U=75%, A=75%, R=75%. Calculate Learner X's Learning Value L.`,
          subject: "Adesua Principles",
          level: "Both",
          topic: "Holistic Learning Framework & Progression",
          correctAnswer: `${lA.toFixed(2)}%`,
          explanation: `Learner X product = 0.90 × 0.85 × 0.45 × 0.80 = ${prodA.toFixed(5)}. L_X = ⁴√(${prodA.toFixed(5)}) = ${lA.toFixed(2)}%.`,
          solutionSteps: [
            `1. Learner X product: 0.90 * 0.85 * 0.45 * 0.80 = ${prodA.toFixed(5)}`,
            `2. Learner X L = (${prodA.toFixed(5)})^(1/4) = ${lA.toFixed(2)}%`,
            `3. Comparison: Learner Y with balanced scores achieves 75.00%`,
          ],
          difficulty: diff,
        };
      }

      const k = 80;
      const u = 70;
      const a = 60;
      const r = 90;
      return {
        question: `Calculate the Learning Value L for a student with K = ${k}%, U = ${u}%, A = ${a}%, and R = ${r}%.`,
        subject: "Adesua Principles",
        level: "Both",
        topic: "Holistic Learning Framework & Progression",
        correctAnswer: "74.18%",
        explanation: "Product = 0.80 × 0.70 × 0.60 × 0.90 = 0.3024. L = ⁴√(0.3024) ≈ 0.7418 -> 74.18%.",
        solutionSteps: [
          "1. Convert to decimals: K = 0.80, U = 0.70, A = 0.60, R = 0.90",
          "2. Multiply dimensions: 0.80 × 0.70 × 0.60 × 0.90 = 0.3024",
          "3. Take 4th root: L = ⁴√(0.3024) = 74.18%",
        ],
        difficulty: diff,
      };
    },
    realWorldApplication: "In educational design, workforce skill profiling, and competency-based assessment, the Adesua Principle ensures that certifications evaluate practical execution and reflective self-improvement alongside academic memory.",
    prerequisiteIds: ["bodmas-order-of-operations"],
    relatedFormulaIds: ["mean-standard-deviation"],
    principleDetail: {
      versionInfo: "Adesua Principle Framework v1.0",
      learningObjectives: [
        "Master the four-dimensional learning progression: Knowledge, Understanding, Application, and Reflection.",
        "Perform fourth-root mathematical conversions accurately from percentage inputs to final Learning Value L.",
        "Analyze why balanced learning across all four pillars produces superior results compared to memorization alone.",
        "Apply the principle across diverse domains including Mathematics, Computing, Programming, Vocational Skills, and Agriculture.",
      ],
      conceptualExplanation: "Traditional assessment models often focus heavily on Knowledge while ignoring Application and Reflection.",
      mathematicalExplanation: {
        percentages: "Percentages represent proportions out of 100.",
        decimalConversion: "To convert a percentage to a decimal, divide by 100 (e.g., 80% ÷ 100 = 0.80).",
        multiplication: "Multiply the four dimension decimals in conceptual order: Product = K × U × A × R.",
        exponents: "An exponent indicates how many times a base is multiplied by itself.",
        fourthRoots: "The fourth root of x, written as ⁴√x or x^(1/4), is the number that, when multiplied by itself four times, equals x. Note: The exponent 1/4 is not the same as placing 4 under a square-root symbol.",
        whyFourthRoot: "The fourth root is used because it represents the geometric mean of four variables.",
        substitution: "Substitute the decimal values into the equation: L = ⁴√(0.80 × 0.70 × 0.60 × 0.90).",
        calculation: "1) Calculate product: 0.80 × 0.70 × 0.60 × 0.90 = 0.3024. 2) Compute fourth root: ⁴√(0.3024) ≈ 0.7418.",
        interpretation: "The result 0.7418 converts to 74.18%.",
      },
      practicalScenarios: [
        {
          domain: "Mathematics",
          title: "Algebraic Problem Solving",
          description: "Evaluating a learner's progression in solving quadratic equations.",
          kExample: "Knowledge (85%): Recalls the quadratic formula x = (-b ± √(b² - 4ac)) / (2a).",
          uExample: "Understanding (80%): Understands how the discriminant b² - 4ac determines the nature of roots.",
          aExample: "Application (65%): Solves real-world parabolic trajectory problems in physics.",
          rExample: "Reflection (90%): Analyzes sign errors in previous homework and adjusts solving strategy.",
        },
        {
          domain: "Programming",
          title: "Web Development & Software Engineering",
          description: "Building responsive web applications using modern JavaScript/TypeScript.",
          kExample: "Knowledge (90%): Knows syntax for async/await, promises, and array methods.",
          uExample: "Understanding (85%): Grasps event loop execution, state management, and scope closures.",
          aExample: "Application (80%): Writes clean, modular code to solve real client project requirements.",
          rExample: "Reflection (85%): Reviews pull requests, conducts performance profiling, and refactors code.",
        },
        {
          domain: "Agriculture",
          title: "Crop Yield & Soil Fertility Management",
          description: "Managing organic soil fertility and irrigation schedule for optimal yields.",
          kExample: "Knowledge (80%): Memorizes NPK fertilizer ratios and soil pH optimal ranges.",
          uExample: "Understanding (75%): Explains how soil microbes convert nutrients for plant root uptake.",
          aExample: "Application (70%): Applies correct soil amendments and irrigation timing on trial farm plots.",
          rExample: "Reflection (85%): Evaluates harvest data against weather patterns to refine seasonal planting.",
        },
        {
          domain: "Classroom Learning",
          title: "Senior High School Physics Experimentation",
          description: "Conducting Ohm's Law laboratory experiments.",
          kExample: "Knowledge (95%): States V = I × R and unit definitions correctly.",
          uExample: "Understanding (85%): Explains why resistance increases with wire temperature.",
          aExample: "Application (75%): Sets up voltmeter and ammeter circuits accurately without burning components.",
          rExample: "Reflection (80%): Identifies source of parallax error in meter readings and recalibrates apparatus.",
        },
        {
          domain: "Vocational & Practical Skills",
          title: "Automotive Electrical Diagnostics",
          description: "Diagnosing vehicle charging system battery and alternator faults.",
          kExample: "Knowledge (85%): Identifies battery cell voltage specifications and alternator wiring terminals.",
          uExample: "Understanding (80%): Explains how diode rectifiers convert AC to DC voltage in vehicles.",
          aExample: "Application (85%): Uses a digital multimeter to trace parasitic battery drain on a live vehicle.",
          rExample: "Reflection (90%): Documents troubleshooting steps to speed up future diagnostic workflows.",
        },
      ],
    },
  },

  // ==========================================
  // MATHEMATICAL FOUNDATIONS & PROGRESSION
  // ==========================================
  {
    id: "bodmas-order-of-operations",
    title: "Order of Operations (BODMAS / PEMDAS)",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Basic Arithmetic & Foundations",
    summary: "Determines the correct sequence for evaluating arithmetic expressions.",
    formulaDisplay: "BODMAS: Brackets -> Orders/Exponents -> Division/Multiplication -> Addition/Subtraction",
    description: "The order of operations ensures that every mathematical problem is evaluated consistently. Without a set rule, calculating 3 + 5 × 2 could wrongly yield 16 instead of the correct 13.",
    meaningOfSymbols: [
      { symbol: "B", meaning: "Brackets (perform operations inside parentheses first)" },
      { symbol: "O", meaning: "Orders (powers, square roots, exponents)" },
      { symbol: "D / M", meaning: "Division and Multiplication (evaluate left to right)" },
      { symbol: "A / S", meaning: "Addition and Subtraction (evaluate left to right)" },
    ],
    units: "Dimensionless (pure numerical calculation)",
    whenToUse: [
      "Evaluating any arithmetic expression containing multiple operational signs.",
      "Simplifying algebraic terms before solving for unknown variables.",
    ],
    conditions: [
      "Operations inside parentheses/brackets must always be computed first.",
      "Multiplication and division have equal priority and are evaluated from left to right.",
      "Addition and subtraction have equal priority and are evaluated from left to right.",
    ],
    stepByStepGuide: [
      "Step 1: Simplify all expressions inside Brackets/Parentheses.",
      "Step 2: Calculate all Powers, Exponents, or Square Roots (Orders).",
      "Step 3: Perform all Division and Multiplication working from left to right.",
      "Step 4: Perform all Addition and Subtraction working from left to right.",
    ],
    workedExamples: [
      {
        title: "Introductory Evaluation",
        subject: "Mathematics",
        level: "JHS",
        topic: "Basic Arithmetic & Foundations",
        difficulty: "Easy",
        problem: "Calculate: 12 + 4 × (8 - 5) ÷ 2",
        solutionSteps: [
          "1. Evaluate bracket: (8 - 5) = 3 -> Expression becomes: 12 + 4 × 3 ÷ 2",
          "2. Perform multiplication/division left to right: 4 × 3 = 12 -> Expression: 12 + 12 ÷ 2",
          "3. Perform division: 12 ÷ 2 = 6 -> Expression: 12 + 6",
          "4. Final addition: 12 + 6 = 18",
        ],
        finalAnswer: "18",
      },
    ],
    practiceQuestions: [
      {
        id: "q-bodmas-1",
        question: "What is the result of 15 - 3 × 2 + 8 ÷ 4?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Basic Arithmetic & Foundations",
        difficulty: "Easy",
        options: ["11", "26", "13", "18"],
        correctAnswer: "11",
        explanation: "1) 3×2=6 and 8÷4=2. 2) Expression becomes 15 - 6 + 2. 3) 15-6=9, 9+2=11.",
        solutionSteps: ["3 × 2 = 6", "8 ÷ 4 = 2", "15 - 6 + 2 = 11"],
      },
    ],
    realWorldApplication: "Software engineering, accounting systems, and financial spreadsheets rely on BODMAS to correctly compute invoices, tax subtotals, and algorithm logic.",
    relatedFormulaIds: ["fractions-addition", "percentage-change"],
  },

  {
    id: "fractions-addition",
    title: "Fractions Addition & Subtraction",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Fractions & Decimals",
    summary: "Combines fractional parts using a Least Common Multiple (LCM) denominator.",
    formulaDisplay: "(a/b) ± (c/d) = (a·d ± b·c) / (b·d)",
    description: "To add or subtract fractions with different denominators, express them over a common denominator (LCM) before performing the arithmetic on the numerators.",
    meaningOfSymbols: [
      { symbol: "a, c", meaning: "Numerators (top numbers of the fractions)" },
      { symbol: "b, d", meaning: "Denominators (bottom numbers of the fractions, b ≠ 0, d ≠ 0)" },
    ],
    units: "Fractional representation or reduced ratio",
    whenToUse: [
      "Combining portions of a whole quantity (e.g. sharing land, mixing recipes).",
      "Simplifying algebraic fraction expressions in algebra.",
    ],
    conditions: [
      "Denominators b and d cannot be zero.",
      "Fractions must be converted to improper fractions if given as mixed numbers.",
    ],
    stepByStepGuide: [
      "Step 1: Find the Least Common Multiple (LCM) of the denominators b and d.",
      "Step 2: Convert each fraction to an equivalent fraction with the LCM as its denominator.",
      "Step 3: Add or subtract the numerators while keeping the common denominator.",
      "Step 4: Simplify the final fraction to its lowest terms or convert to a mixed number.",
    ],
    variables: [
      { symbol: "a", name: "Numerator 1 (a)", defaultValue: 1 },
      { symbol: "b", name: "Denominator 1 (b)", defaultValue: 3 },
      { symbol: "c", name: "Numerator 2 (c)", defaultValue: 1 },
      { symbol: "d", name: "Denominator 2 (d)", defaultValue: 4 },
    ],
    targetVariable: "Sum Fraction",
    calculate: (inputs) => {
      const a = inputs.a ?? 1;
      const b = inputs.b || 1;
      const c = inputs.c ?? 0;
      const d = inputs.d || 1;

      const num = a * d + c * b;
      const den = b * d;

      const gcd = (x: number, y: number): number => (y === 0 ? Math.abs(x) : gcd(y, x % y));
      const common = gcd(num, den);
      const simpNum = num / common;
      const simpDen = den / common;

      return {
        result: parseFloat((simpNum / simpDen).toFixed(4)),
        unit: `(${simpNum}/${simpDen})`,
        steps: [
          `Given: (${a}/${b}) + (${c}/${d})`,
          `Common denominator (b * d) = ${b} * ${d} = ${den}`,
          `Convert numerators: (${a} * ${d}) + (${c} * ${b}) = ${a * d} + ${c * b} = ${num}`,
          `Raw fraction: ${num} / ${den}`,
          `Simplify by dividing numerator & denominator by GCD (${common}): ${simpNum} / ${simpDen}`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Adding Fractions with Different Denominators",
        subject: "Mathematics",
        level: "JHS",
        topic: "Fractions & Decimals",
        difficulty: "Easy",
        problem: "Calculate: (1/3) + (1/4)",
        solutionSteps: [
          "1. LCM of 3 and 4 is 12.",
          "2. Convert 1/3 -> 4/12 and 1/4 -> 3/12.",
          "3. Add numerators: 4 + 3 = 7.",
          "4. Result: 7/12.",
        ],
        finalAnswer: "7/12",
      },
    ],
    practiceQuestions: [
      {
        id: "q-frac-1",
        question: "What is 2/5 + 1/2 in simplest form?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Fractions & Decimals",
        difficulty: "Easy",
        options: ["9/10", "3/7", "7/10", "4/5"],
        correctAnswer: "9/10",
        explanation: "LCM of 5 and 2 is 10. 2/5 = 4/10, 1/2 = 5/10. 4/10 + 5/10 = 9/10.",
      },
    ],
    generateDynamicPractice: (diff = "Easy") => {
      const den1 = Math.floor(Math.random() * 4) + 2;
      const den2 = Math.floor(Math.random() * 4) + 2;
      const num1 = Math.floor(Math.random() * (den1 - 1)) + 1;
      const num2 = Math.floor(Math.random() * (den2 - 1)) + 1;

      const totalNum = num1 * den2 + num2 * den1;
      const totalDen = den1 * den2;

      const gcd = (x: number, y: number): number => (y === 0 ? Math.abs(x) : gcd(y, x % y));
      const g = gcd(totalNum, totalDen);
      const correctStr = `${totalNum / g}/${totalDen / g}`;

      return {
        question: `Calculate: (${num1}/${den1}) + (${num2}/${den2}) in simplest fractional form.`,
        subject: "Mathematics",
        level: "JHS",
        topic: "Fractions & Decimals",
        correctAnswer: correctStr,
        explanation: `LCM is ${totalDen}. (${num1}×${den2} + ${num2}×${den1}) / ${totalDen} = ${totalNum}/${totalDen} = ${correctStr}.`,
        solutionSteps: [
          `1. Find common denominator: ${den1} × ${den2} = ${totalDen}`,
          `2. Numerator = (${num1}×${den2}) + (${num2}×${den1}) = ${totalNum}`,
          `3. Simplify fraction to lowest terms: ${correctStr}`,
        ],
        difficulty: diff,
      };
    },
    realWorldApplication: "Architects and carpenters calculate total wood dimensions when combining fractional inch or meter timber specifications.",
    prerequisiteIds: ["bodmas-order-of-operations"],
    relatedFormulaIds: ["percentage-change"],
  },

  {
    id: "percentage-change",
    title: "Percentage Increase & Decrease",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Percentages & Financial Prep",
    summary: "Measures relative change between an initial value and a final value.",
    formulaDisplay: "Percentage Change = ((Final Value - Initial Value) / Initial Value) × 100%",
    description: "Quantifies growth or reduction relative to the original starting amount.",
    meaningOfSymbols: [
      { symbol: "V_i", meaning: "Initial (original) value" },
      { symbol: "V_f", meaning: "Final (new) value" },
    ],
    units: "Percentage (%)",
    whenToUse: [
      "Calculating inflation rate, price hikes, population growth, or exam score improvements.",
    ],
    conditions: [
      "Initial value (V_i) must never be zero.",
    ],
    stepByStepGuide: [
      "Step 1: Calculate the absolute change = Final Value - Initial Value.",
      "Step 2: Divide the change by the Initial Value.",
      "Step 3: Multiply the result by 100 to convert to a percentage.",
    ],
    variables: [
      { symbol: "Vi", name: "Initial Value (V_i)", defaultValue: 50 },
      { symbol: "Vf", name: "Final Value (V_f)", defaultValue: 65 },
    ],
    targetVariable: "Percentage Change (%)",
    calculate: (inputs) => {
      const Vi = inputs.Vi || 1;
      const Vf = inputs.Vf ?? 0;
      const diff = Vf - Vi;
      const pct = (diff / Vi) * 100;
      return {
        result: parseFloat(pct.toFixed(2)),
        unit: "%",
        steps: [
          `Absolute change = Final (${Vf}) - Initial (${Vi}) = ${diff}`,
          `Relative change = ${diff} / ${Vi} = ${(diff / Vi).toFixed(4)}`,
          `Multiply by 100% = ${(diff / Vi).toFixed(4)} × 100 = ${pct.toFixed(2)}%`,
          `Conclusion: ${pct >= 0 ? "Increase" : "Decrease"} of ${Math.abs(pct).toFixed(2)}%`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Calculating Price Increase Percentage",
        subject: "Mathematics",
        level: "JHS",
        topic: "Percentages & Financial Prep",
        difficulty: "Easy",
        problem: "A textbook price increases from GHS 80 to GHS 100. Find the percentage increase.",
        solutionSteps: [
          "1. Initial value = 80, Final value = 100.",
          "2. Difference = 100 - 80 = 20 GHS.",
          "3. Divide by initial: 20 / 80 = 0.25.",
          "4. Multiply by 100: 0.25 × 100 = 25%.",
        ],
        finalAnswer: "25% increase",
      },
    ],
    practiceQuestions: [
      {
        id: "q-pct-1",
        question: "If a school enrollment drops from 500 students to 450 students, what is the percentage decrease?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Percentages & Financial Prep",
        difficulty: "Easy",
        options: ["10%", "5%", "11.1%", "12%"],
        correctAnswer: "10%",
        explanation: "Decrease = 500 - 450 = 50. Percentage decrease = (50 / 500) × 100 = 10%.",
      },
    ],
    generateDynamicPractice: (diff = "Easy") => {
      const initial = Math.floor(Math.random() * 8 + 2) * 50;
      const mult = diff === "Easy" ? 1.2 : 1.35;
      const finalVal = Math.round(initial * mult);
      const pct = (((finalVal - initial) / initial) * 100).toFixed(1);

      return {
        question: `A store item increases in price from GHS ${initial} to GHS ${finalVal}. What is the percentage increase?`,
        subject: "Mathematics",
        level: "JHS",
        topic: "Percentages & Financial Prep",
        correctAnswer: `${pct}%`,
        explanation: `Change = ${finalVal} - ${initial} = ${finalVal - initial}. Percentage = (${finalVal - initial}/${initial}) × 100 = ${pct}%.`,
        solutionSteps: [
          `Change = GHS ${finalVal} - GHS ${initial} = GHS ${finalVal - initial}`,
          `Divide by initial: ${finalVal - initial} / ${initial} = ${((finalVal - initial) / initial).toFixed(4)}`,
          `Multiply by 100: ${pct}%`,
        ],
        difficulty: diff,
      };
    },
    realWorldApplication: "Economists track annual consumer price index (CPI) inflation rates using the percentage change formula.",
    prerequisiteIds: ["fractions-addition"],
    relatedFormulaIds: ["simple-interest"],
  },

  {
    id: "laws-of-indices",
    title: "Laws of Indices & Exponents",
    category: "Mathematics",
    subject: "Mathematics",
    level: "Both",
    topic: "Powers & Roots",
    summary: "Rules governing operations on terms sharing the same exponential base.",
    formulaDisplay: "aᵐ × aⁿ = aᵐ⁺ⁿ  |  aᵐ ÷ aⁿ = aᵐ⁻ⁿ  |  (aᵐ)ⁿ = aᵐⁿ  |  a⁰ = 1",
    description: "Indices simplify expressions involving repeated multiplication. Knowing index rules allows rapid manipulation of algebraic equations.",
    meaningOfSymbols: [
      { symbol: "a", meaning: "Base number (a ≠ 0)" },
      { symbol: "m, n", meaning: "Exponents or powers" },
    ],
    units: "Dimensionless exponential representation",
    whenToUse: [
      "Simplifying products, quotients, and powers of algebraic terms.",
      "Solving exponential equations where bases can be matched.",
    ],
    conditions: [
      "Base 'a' must be non-zero when raised to non-positive exponents.",
      "Bases must be identical to combine exponents via multiplication or division.",
    ],
    stepByStepGuide: [
      "Rule 1 (Multiplication): Add powers when multiplying identical bases: aᵐ × aⁿ = aᵐ⁺ⁿ.",
      "Rule 2 (Division): Subtract powers when dividing identical bases: aᵐ ÷ aⁿ = aᵐ⁻ⁿ.",
      "Rule 3 (Power of Power): Multiply powers when raising a power: (aᵐ)ⁿ = aᵐⁿ.",
      "Rule 4 (Zero Power): Any non-zero number raised to power 0 equals 1: a⁰ = 1.",
    ],
    variables: [
      { symbol: "a", name: "Base (a)", defaultValue: 2 },
      { symbol: "m", name: "Power m", defaultValue: 3 },
      { symbol: "n", name: "Power n", defaultValue: 4 },
    ],
    targetVariable: "Evaluated Result",
    calculate: (inputs) => {
      const a = inputs.a || 1;
      const m = inputs.m ?? 0;
      const n = inputs.n ?? 0;

      const productPower = m + n;
      const resultVal = Math.pow(a, productPower);

      return {
        result: resultVal,
        unit: `(${a}^${productPower})`,
        steps: [
          `Base a = ${a}, m = ${m}, n = ${n}`,
          `Multiplication Law: ${a}^${m} × ${a}^${n} = ${a}^(${m} + ${n}) = ${a}^${productPower}`,
          `Evaluated value: ${a}^${productPower} = ${resultVal}`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Simplifying Products of Indices",
        subject: "Mathematics",
        level: "Both",
        topic: "Powers & Roots",
        difficulty: "Easy",
        problem: "Simplify: 2³ × 2⁴",
        solutionSteps: [
          "1. Bases are identical (2).",
          "2. Apply multiplication rule: add powers -> 3 + 4 = 7.",
          "3. Expression becomes 2⁷.",
          "4. Evaluate 2⁷ = 128.",
        ],
        finalAnswer: "2⁷ = 128",
      },
    ],
    practiceQuestions: [
      {
        id: "q-ind-1",
        question: "What is the simplified value of (5³) ÷ (5⁵)?",
        subject: "Mathematics",
        level: "Both",
        topic: "Powers & Roots",
        difficulty: "Easy",
        options: ["1/25", "25", "-25", "1/5"],
        correctAnswer: "1/25",
        explanation: "5^(3 - 5) = 5⁻² = 1 / (5²) = 1/25.",
      },
    ],
    realWorldApplication: "Computer memory architectures (RAM sizes like 2GB, 4GB, 8GB, 16GB) follow binary exponential power laws.",
    prerequisiteIds: ["bodmas-order-of-operations"],
    relatedFormulaIds: ["surds-simplification"],
  },

  {
    id: "surds-simplification",
    title: "Surds & Square Root Rationalization",
    category: "Mathematics",
    subject: "Mathematics",
    level: "SHS",
    topic: "Roots & Real Numbers",
    summary: "Simplifies irrational square roots and rationalizes fractional denominators.",
    formulaDisplay: "√(a × b) = √a × √b  |  Rationalize: (1 / √a) = (√a / a)",
    description: "Surds are irrational roots of numbers that cannot be expressed as exact integers or fractions.",
    meaningOfSymbols: [
      { symbol: "a, b", meaning: "Non-negative real numbers" },
      { symbol: "√a", meaning: "Principal square root of a" },
    ],
    units: "Irrational radical format",
    whenToUse: [
      "Simplifying exact square root answers in geometry and trigonometry without decimal rounding.",
    ],
    conditions: [
      "Values under square roots must be non-negative.",
    ],
    stepByStepGuide: [
      "Step 1: Factor the number under the radical into a perfect square × remaining factor.",
      "Step 2: Extract the square root of the perfect square integer.",
      "Step 3: Keep the remaining non-square factor inside the radical sign.",
    ],
    workedExamples: [
      {
        title: "Simplifying a Surd",
        subject: "Mathematics",
        level: "SHS",
        topic: "Roots & Real Numbers",
        difficulty: "Easy",
        problem: "Simplify √72 into its simplest surd form.",
        solutionSteps: [
          "1. Identify highest perfect square factor of 72: 36 × 2 = 72.",
          "2. Apply radical product rule: √72 = √(36 × 2) = √36 × √2.",
          "3. Evaluate √36 = 6.",
          "4. Result: 6√2.",
        ],
        finalAnswer: "6√2",
      },
    ],
    practiceQuestions: [
      {
        id: "q-surd-1",
        question: "What is √50 in simplest surd form?",
        subject: "Mathematics",
        level: "SHS",
        topic: "Roots & Real Numbers",
        difficulty: "Easy",
        options: ["5√2", "2√5", "25√2", "10√5"],
        correctAnswer: "5√2",
        explanation: "√50 = √(25 × 2) = √25 × √2 = 5√2.",
      },
    ],
    realWorldApplication: "Electrical engineering phasor calculations and structural engineering diagonal stress calculations rely on exact surd representations.",
    prerequisiteIds: ["laws-of-indices"],
    relatedFormulaIds: ["pythagorean-theorem", "quadratic-formula"],
  },

  {
    id: "linear-equation-solver",
    title: "Linear Equations in One Variable",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Algebra & Equations",
    summary: "Finds the unknown variable x in equations of the form ax + b = c.",
    formulaDisplay: "ax + b = c  =>  x = (c - b) / a",
    description: "Linear equations represent first-degree relationships where the highest power of x is 1.",
    meaningOfSymbols: [
      { symbol: "a", meaning: "Coefficient of x (a ≠ 0)" },
      { symbol: "b", meaning: "Constant added to left side" },
      { symbol: "c", meaning: "Target constant on right side" },
      { symbol: "x", meaning: "Unknown variable to isolate" },
    ],
    units: "Unit of variable x",
    whenToUse: [
      "Solving word problems involving unknown quantities, cost calculations, or age comparisons.",
    ],
    conditions: [
      "Coefficient 'a' cannot be zero.",
    ],
    stepByStepGuide: [
      "Step 1: Subtract constant b from both sides: ax = c - b.",
      "Step 2: Divide both sides by coefficient a: x = (c - b) / a.",
    ],
    variables: [
      { symbol: "a", name: "Coefficient (a)", defaultValue: 3 },
      { symbol: "b", name: "Constant (b)", defaultValue: 7 },
      { symbol: "c", name: "Right constant (c)", defaultValue: 22 },
    ],
    targetVariable: "x",
    calculate: (inputs) => {
      const a = inputs.a || 1;
      const b = inputs.b ?? 0;
      const c = inputs.c ?? 0;

      const x = (c - b) / a;

      return {
        result: parseFloat(x.toFixed(4)),
        unit: "",
        steps: [
          `Equation: ${a}x + ${b} = ${c}`,
          `Subtract ${b} from both sides: ${a}x = ${c} - ${b} = ${c - b}`,
          `Divide by ${a}: x = ${c - b} / ${a} = ${x.toFixed(4)}`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Solving a Basic Linear Equation",
        subject: "Mathematics",
        level: "JHS",
        topic: "Algebra & Equations",
        difficulty: "Easy",
        problem: "Solve for x: 4x - 5 = 19",
        solutionSteps: [
          "1. Add 5 to both sides: 4x = 19 + 5 = 24.",
          "2. Divide by 4: x = 24 / 4 = 6.",
        ],
        finalAnswer: "x = 6",
      },
    ],
    practiceQuestions: [
      {
        id: "q-lin-1",
        question: "What is x if 5x + 10 = 35?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Algebra & Equations",
        difficulty: "Easy",
        options: ["5", "7", "6", "8"],
        correctAnswer: "5",
        explanation: "5x = 35 - 10 = 25 -> x = 25 / 5 = 5.",
      },
    ],
    generateDynamicPractice: (diff = "Easy") => {
      const a = Math.floor(Math.random() * 5) + 2;
      const xTrue = Math.floor(Math.random() * 8) + 1;
      const b = Math.floor(Math.random() * 10) + 1;
      const c = a * xTrue + b;

      return {
        question: `Solve for x in the equation: ${a}x + ${b} = ${c}`,
        subject: "Mathematics",
        level: "JHS",
        topic: "Algebra & Equations",
        correctAnswer: xTrue.toString(),
        explanation: `Subtract ${b}: ${a}x = ${c - b}. Divide by ${a}: x = ${xTrue}.`,
        solutionSteps: [
          `1. Subtract ${b} from both sides: ${a}x = ${c} - ${b} = ${c - b}`,
          `2. Divide by ${a}: x = ${c - b} / ${a} = ${xTrue}`,
        ],
        difficulty: diff,
      };
    },
    realWorldApplication: "Setting target sales figures, adjusting speed-distance parameters, and balancing chemistry equations use linear equations.",
    prerequisiteIds: ["bodmas-order-of-operations"],
    relatedFormulaIds: ["simultaneous-equations", "quadratic-formula-jhs"],
  },

  {
    id: "simultaneous-equations",
    title: "Simultaneous Linear Equations (2 Variables)",
    category: "Mathematics",
    subject: "Mathematics",
    level: "Both",
    topic: "Algebra & Equations",
    summary: "Solves two linear equations with two unknown variables (x and y).",
    formulaDisplay: "a₁x + b₁y = c₁  &  a₂x + b₂y = c₂",
    description: "Simultaneous equations represent two lines on a Cartesian plane. The solution (x, y) corresponds to their point of intersection.",
    meaningOfSymbols: [
      { symbol: "a₁, b₁, c₁", meaning: "Coefficients and constant of Equation 1" },
      { symbol: "a₂, b₂, c₂", meaning: "Coefficients and constant of Equation 2" },
      { symbol: "x, y", meaning: "Unknown variables to be solved" },
    ],
    units: "Coordinates (x, y)",
    whenToUse: [
      "Determining break-even pricing when two competing cost lines cross.",
    ],
    conditions: [
      "Determinant Δ = (a₁b₂ - a₂b₁) must not equal zero (lines must not be parallel).",
    ],
    stepByStepGuide: [
      "Method 1 (Elimination): Multiply equations so one variable has equal coefficients, then subtract equations.",
      "Method 2 (Substitution): Express x in terms of y from Eq 1 and substitute into Eq 2.",
    ],
    variables: [
      { symbol: "a1", name: "a1 (Eq 1 x-coeff)", defaultValue: 2 },
      { symbol: "b1", name: "b1 (Eq 1 y-coeff)", defaultValue: 3 },
      { symbol: "c1", name: "c1 (Eq 1 Constant)", defaultValue: 12 },
      { symbol: "a2", name: "a2 (Eq 2 x-coeff)", defaultValue: 1 },
      { symbol: "b2", name: "b2 (Eq 2 y-coeff)", defaultValue: -1 },
      { symbol: "c2", name: "c2 (Eq 2 Constant)", defaultValue: 1 },
    ],
    targetVariable: "(x, y)",
    calculate: (inputs) => {
      const a1 = inputs.a1 ?? 2;
      const b1 = inputs.b1 ?? 3;
      const c1 = inputs.c1 ?? 12;
      const a2 = inputs.a2 ?? 1;
      const b2 = inputs.b2 ?? -1;
      const c2 = inputs.c2 ?? 1;

      const det = a1 * b2 - a2 * b1;
      if (det === 0) {
        return {
          result: 0,
          unit: "No unique solution (Parallel lines)",
          steps: ["Determinant Δ = (a1*b2 - a2*b1) = 0. The system has parallel or identical lines."],
        };
      }

      const x = (c1 * b2 - c2 * b1) / det;
      const y = (a1 * c2 - a2 * c1) / det;

      return {
        result: parseFloat(x.toFixed(2)),
        unit: `, y = ${y.toFixed(2)}`,
        steps: [
          `Determinant Δ = (${a1}×${b2}) - (${a2}×${b1}) = ${det}`,
          `Solve x = (${c1}×${b2} - ${c2}×${b1}) / ${det} = ${x.toFixed(2)}`,
          `Solve y = (${a1}×${c2} - ${a2}×${c1}) / ${det} = ${y.toFixed(2)}`,
          `Solution Point: (x = ${x.toFixed(2)}, y = ${y.toFixed(2)})`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Solving via Elimination",
        subject: "Mathematics",
        level: "Both",
        topic: "Algebra & Equations",
        difficulty: "Easy",
        problem: "Solve: 2x + y = 7 and x - y = 2",
        solutionSteps: [
          "1. Add both equations to eliminate y: (2x + x) + (y - y) = 7 + 2.",
          "2. 3x = 9 -> x = 3.",
          "3. Substitute x = 3 into 2nd equation: 3 - y = 2 -> y = 1.",
        ],
        finalAnswer: "x = 3, y = 1",
      },
    ],
    practiceQuestions: [
      {
        id: "q-sim-1",
        question: "What is y if x + y = 10 and x - y = 4?",
        subject: "Mathematics",
        level: "Both",
        topic: "Algebra & Equations",
        difficulty: "Easy",
        options: ["3", "7", "4", "5"],
        correctAnswer: "3",
        explanation: "Subtract 2nd eq from 1st: (x+y) - (x-y) = 10 - 4 -> 2y = 6 -> y = 3.",
      },
    ],
    realWorldApplication: "Business supply & demand equilibrium analysis computes market-clearing price and volume using simultaneous linear equations.",
    prerequisiteIds: ["linear-equation-solver"],
    relatedFormulaIds: ["quadratic-formula"],
  },

  {
    id: "quadratic-formula-jhs",
    title: "Quadratic Equations (Introductory Factorization - JHS)",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Algebra & Polynomials",
    summary: "Introductory resolution of quadratic equations by factoring into linear binomials.",
    formulaDisplay: "x² + (p + q)x + pq = 0  =>  (x + p)(x + q) = 0  =>  x = -p or x = -q",
    description: "Introductory treatment at JHS level focuses on finding two factors that multiply to give constant term c and add up to coefficient b.",
    meaningOfSymbols: [
      { symbol: "b", meaning: "Sum of factors (p + q)" },
      { symbol: "c", meaning: "Product of factors (p × q)" },
      { symbol: "x", meaning: "Variable roots" },
    ],
    units: "Roots of equation",
    whenToUse: [
      "Solving simple quadratic equations where coefficients are small integers.",
    ],
    conditions: [
      "Discriminant b² - 4ac must yield a perfect square integer for integer factorization.",
    ],
    stepByStepGuide: [
      "Step 1: Write equation in standard form: x² + bx + c = 0.",
      "Step 2: Find two numbers p and q such that p × q = c and p + q = b.",
      "Step 3: Rewrite equation as (x + p)(x + q) = 0.",
      "Step 4: Apply zero-product property: x + p = 0 or x + q = 0.",
    ],
    workedExamples: [
      {
        title: "Solving by Factorization",
        subject: "Mathematics",
        level: "JHS",
        topic: "Algebra & Polynomials",
        difficulty: "Easy",
        problem: "Solve x² - 5x + 6 = 0 using factorization.",
        solutionSteps: [
          "1. Find two numbers that multiply to +6 and add to -5.",
          "2. Factors are -2 and -3 (since -2 × -3 = +6 and -2 + -3 = -5).",
          "3. Factorized form: (x - 2)(x - 3) = 0.",
          "4. Roots: x = 2 or x = 3.",
        ],
        finalAnswer: "x = 2 or x = 3",
      },
    ],
    practiceQuestions: [
      {
        id: "q-quad-jhs-1",
        question: "What are the roots of x² - 7x + 12 = 0?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Algebra & Polynomials",
        difficulty: "Easy",
        options: ["x = 3 or x = 4", "x = -3 or x = -4", "x = 2 or x = 6", "x = 1 or x = 12"],
        correctAnswer: "x = 3 or x = 4",
        explanation: "-3 × -4 = 12 and -3 + -4 = -7. So (x-3)(x-4) = 0 -> x = 3, 4.",
      },
    ],
    realWorldApplication: "Calculating maximum projectile heights in basic physics sports trajectory problems.",
    prerequisiteIds: ["linear-equation-solver"],
    relatedFormulaIds: ["quadratic-formula"],
  },

  {
    id: "quadratic-formula",
    title: "Quadratic Formula & Discriminant Analysis (SHS)",
    category: "Mathematics",
    subject: "Mathematics",
    level: "SHS",
    topic: "Algebra & Polynomials",
    summary: "General solution for any quadratic equation ax² + bx + c = 0 using discriminant Δ.",
    formulaLatex: "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}",
    formulaDisplay: "x = (-b ± √(b² - 4ac)) / (2a)",
    description: "Advanced SHS treatment covers non-factorizable equations, discriminant nature of roots (real, equal, complex), and graphical vertex analysis.",
    meaningOfSymbols: [
      { symbol: "a", meaning: "Coefficient of x² (a ≠ 0)", unit: "" },
      { symbol: "b", meaning: "Coefficient of x", unit: "" },
      { symbol: "c", meaning: "Constant term", unit: "" },
      { symbol: "Δ = b² - 4ac", meaning: "Discriminant (determines nature of roots)" },
    ],
    units: "Numerical roots",
    whenToUse: [
      "Solving any quadratic equation when simple factorization is difficult or impossible.",
    ],
    conditions: [
      "Coefficient 'a' cannot be zero.",
    ],
    stepByStepGuide: [
      "Step 1: Identify coefficients a, b, and c from standard form ax² + bx + c = 0.",
      "Step 2: Calculate discriminant Δ = b² - 4ac.",
      "Step 3: Substitute values into formula x = (-b ± √Δ) / (2a).",
      "Step 4: Evaluate both positive (+) and negative (-) root branches.",
    ],
    variables: [
      { symbol: "a", name: "Coefficient a (x²)", defaultValue: 1 },
      { symbol: "b", name: "Coefficient b (x)", defaultValue: -5 },
      { symbol: "c", name: "Constant term c", defaultValue: 6 },
    ],
    targetVariable: "x",
    calculate: (inputs) => {
      const a = inputs.a ?? 1;
      const b = inputs.b ?? 0;
      const c = inputs.c ?? 0;

      if (a === 0) {
        return {
          result: -c / (b || 1),
          unit: "",
          steps: [
            "Since a = 0, equation reduces to linear: bx + c = 0",
            `x = -c / b = -(${c}) / ${b} = ${-c / (b || 1)}`,
          ],
        };
      }

      const discriminant = b * b - 4 * a * c;
      const steps = [
        `Given a = ${a}, b = ${b}, c = ${c}`,
        `Identify discriminant Δ = b² - 4ac = (${b})² - 4(${a})(${c}) = ${discriminant}`,
      ];

      if (discriminant < 0) {
        const realPart = (-b / (2 * a)).toFixed(2);
        const imagPart = (Math.sqrt(-discriminant) / (2 * a)).toFixed(2);
        steps.push(`Discriminant is negative (${discriminant}), yielding complex conjugate roots.`);
        steps.push(`x₁ = ${realPart} + ${imagPart}i, x₂ = ${realPart} - ${imagPart}i`);
        return {
          result: -b / (2 * a),
          unit: " (Real Part)",
          steps,
        };
      }

      const x1 = (-b + Math.sqrt(discriminant)) / (2 * a);
      const x2 = (-b - Math.sqrt(discriminant)) / (2 * a);

      steps.push(`Calculate x₁ = (-(${b}) + √${discriminant}) / (2 * ${a}) = ${x1}`);
      steps.push(`Calculate x₂ = (-(${b}) - √${discriminant}) / (2 * ${a}) = ${x2}`);
      steps.push(`Roots are x₁ = ${x1} and x₂ = ${x2}`);

      return {
        result: x1,
        unit: ` (or x₂ = ${x2})`,
        steps,
      };
    },
    workedExamples: [
      {
        title: "Standard Quadratic Formula Resolution",
        subject: "Mathematics",
        level: "SHS",
        topic: "Algebra & Polynomials",
        difficulty: "Easy",
        problem: "Solve 2x² - 8x + 6 = 0 using the quadratic formula.",
        solutionSteps: [
          "a = 2, b = -8, c = 6",
          "Δ = (-8)² - 4(2)(6) = 64 - 48 = 16",
          "x₁ = (-(-8) + √16) / (2 * 2) = (8 + 4) / 4 = 3",
          "x₂ = (-(-8) - √16) / (2 * 2) = (8 - 4) / 4 = 1",
        ],
        finalAnswer: "x = 3 or x = 1",
      },
    ],
    practiceQuestions: [
      {
        id: "q-quad-1",
        question: "What are the roots of x² - 6x + 8 = 0?",
        subject: "Mathematics",
        level: "SHS",
        topic: "Algebra & Polynomials",
        difficulty: "Easy",
        options: ["x = 4 or x = 2", "x = -4 or x = -2", "x = 8 or x = 1", "x = 0 or x = 6"],
        correctAnswer: "x = 4 or x = 2",
        explanation: "Δ = 36 - 32 = 4. x = (6 ± 2)/2 -> x = 4, 2.",
      },
    ],
    realWorldApplication: "Architects calculate parabolic bridge arches and civil engineers design highway curves using quadratic equations.",
    prerequisiteIds: ["quadratic-formula-jhs"],
    relatedFormulaIds: ["simultaneous-equations", "surds-simplification"],
  },

  {
    id: "circle-area-circumference",
    title: "Circle Area & Circumference",
    category: "Geometry & Trigonometry",
    subject: "Mathematics",
    level: "Both",
    topic: "Mensuration & Geometry",
    summary: "Calculates the area enclosed by a circle and its perimeter (circumference).",
    formulaDisplay: "Area A = πr²  |  Circumference C = 2πr = πd",
    description: "Relates radius r or diameter d of a circle to its surface area and perimeter using mathematical constant π (≈ 3.14159 or 22/7).",
    meaningOfSymbols: [
      { symbol: "r", meaning: "Radius of circle (r = d / 2)", unit: "cm, m" },
      { symbol: "d", meaning: "Diameter of circle", unit: "cm, m" },
      { symbol: "π", meaning: "Pi constant (≈ 22/7 or 3.14159)" },
    ],
    units: "Area: cm² / m² | Circumference: cm / m",
    whenToUse: [
      "Determining surface area of circular pipes, boreholes, water tanks, or circular farmland.",
    ],
    conditions: [
      "Radius r must be non-negative.",
    ],
    stepByStepGuide: [
      "Step 1: Identify radius r (if diameter d is given, divide d by 2).",
      "Step 2: To calculate Area: Square radius (r²) and multiply by π.",
      "Step 3: To calculate Circumference: Multiply radius by 2 and then by π.",
    ],
    variables: [
      { symbol: "r", name: "Radius (r)", defaultValue: 7, unit: "cm" },
    ],
    targetVariable: "Area A",
    calculate: (inputs) => {
      const r = inputs.r ?? 0;
      const area = Math.PI * r * r;
      const circ = 2 * Math.PI * r;

      return {
        result: parseFloat(area.toFixed(2)),
        unit: `cm² (Circumference = ${circ.toFixed(2)} cm)`,
        steps: [
          `Given radius r = ${r} cm`,
          `Area A = π * r² = π * (${r})² = π * ${r * r} = ${area.toFixed(2)} cm²`,
          `Circumference C = 2 * π * r = 2 * π * ${r} = ${circ.toFixed(2)} cm`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Calculating Circle Area and Perimeter",
        subject: "Mathematics",
        level: "Both",
        topic: "Mensuration & Geometry",
        difficulty: "Easy",
        problem: "Find the area and circumference of a circle with radius 14 cm (taking π = 22/7).",
        solutionSteps: [
          "1. Radius r = 14 cm.",
          "2. Area A = (22/7) × 14 × 14 = 22 × 2 × 14 = 616 cm².",
          "3. Circumference C = 2 × (22/7) × 14 = 2 × 22 × 2 = 88 cm.",
        ],
        finalAnswer: "Area = 616 cm², Circumference = 88 cm",
      },
    ],
    practiceQuestions: [
      {
        id: "q-circ-1",
        question: "What is the area of a circle with diameter 10 cm (taking π = 3.14)?",
        subject: "Mathematics",
        level: "Both",
        topic: "Mensuration & Geometry",
        difficulty: "Easy",
        options: ["78.5 cm²", "314 cm²", "31.4 cm²", "157 cm²"],
        correctAnswer: "78.5 cm²",
        explanation: "Radius r = 10 / 2 = 5 cm. Area = 3.14 × 5² = 3.14 × 25 = 78.5 cm².",
      },
    ],
    generateDynamicPractice: (diff = "Easy") => {
      const rVal = (Math.floor(Math.random() * 6) + 1) * 7;
      const expectedArea = (22 / 7) * rVal * rVal;

      return {
        question: `Calculate the area of a circular water tank top with radius r = ${rVal} m (take π = 22/7).`,
        subject: "Mathematics",
        level: "Both",
        topic: "Mensuration & Geometry",
        correctAnswer: `${expectedArea} m²`,
        explanation: `Area = (22/7) × ${rVal}² = ${expectedArea} m².`,
        solutionSteps: [
          `Formula: A = π × r²`,
          `Substitute: A = (22/7) × ${rVal} × ${rVal}`,
          `Result: ${expectedArea} m²`,
        ],
        difficulty: diff,
      };
    },
    realWorldApplication: "Civil engineers calculate land area for circular roundabouts and volume capacity of cylindrical oil silos.",
    prerequisiteIds: ["bodmas-order-of-operations"],
    relatedFormulaIds: ["pythagorean-theorem"],
  },

  {
    id: "pythagorean-theorem",
    title: "Pythagorean Theorem",
    category: "Geometry & Trigonometry",
    subject: "Mathematics",
    level: "Both",
    topic: "Right-Angled Triangles",
    summary: "Relates the length of sides in a right-angled triangle.",
    formulaDisplay: "a² + b² = c²  =>  c = √(a² + b²)",
    description: "In any right-angled triangle, the square of the hypotenuse (c) is equal to the sum of the squares of the other two sides (a and b).",
    meaningOfSymbols: [
      { symbol: "a", meaning: "Opposite or adjacent side leg", unit: "cm, m" },
      { symbol: "b", meaning: "Adjacent or opposite side leg", unit: "cm, m" },
      { symbol: "c", meaning: "Hypotenuse (longest side opposite 90° angle)", unit: "cm, m" },
    ],
    units: "Linear units (cm, m)",
    whenToUse: [
      "Calculating missing side lengths in right-angled triangles.",
    ],
    conditions: [
      "Triangle MUST contain one 90° right angle.",
    ],
    stepByStepGuide: [
      "Step 1: Identify hypotenuse c (side facing right angle).",
      "Step 2: Square both leg lengths: a² and b².",
      "Step 3: Add squares together: a² + b².",
      "Step 4: Take the square root of the sum to find hypotenuse c.",
    ],
    variables: [
      { symbol: "a", name: "Side A", defaultValue: 3, unit: "cm" },
      { symbol: "b", name: "Side B", defaultValue: 4, unit: "cm" },
    ],
    targetVariable: "c (Hypotenuse)",
    calculate: (inputs) => {
      const a = inputs.a ?? 0;
      const b = inputs.b ?? 0;
      const c = Math.sqrt(a * a + b * b);
      return {
        result: parseFloat(c.toFixed(4)),
        unit: "units",
        steps: [
          `Formula: c = √(a² + b²)`,
          `Substitute values: c = √(${a}² + ${b}²)`,
          `Compute squares: c = √(${a * a} + ${b * b})`,
          `Sum: c = √(${a * a + b * b})`,
          `Square root: c = ${c.toFixed(4)}`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Finding the Hypotenuse",
        subject: "Mathematics",
        level: "Both",
        topic: "Right-Angled Triangles",
        difficulty: "Easy",
        problem: "Find the hypotenuse of a right triangle with legs 6 cm and 8 cm.",
        solutionSteps: [
          "a = 6, b = 8",
          "c² = 6² + 8² = 36 + 64 = 100",
          "c = √100 = 10 cm",
        ],
        finalAnswer: "10 cm",
      },
    ],
    practiceQuestions: [
      {
        id: "q-pyth-1",
        question: "If a = 5 cm and c = 13 cm, what is side b?",
        subject: "Mathematics",
        level: "Both",
        topic: "Right-Angled Triangles",
        difficulty: "Easy",
        options: ["12 cm", "8 cm", "10 cm", "14 cm"],
        correctAnswer: "12 cm",
        explanation: "b = √(c² - a²) = √(169 - 25) = √144 = 12 cm.",
      },
    ],
    generateDynamicPractice: (diff = "Easy") => {
      const mult = Math.floor(Math.random() * 4) + 1;
      const a = 3 * mult;
      const b = 4 * mult;
      const c = 5 * mult;

      return {
        question: `Find the hypotenuse length of a right triangle with perpendicular sides a = ${a} cm and b = ${b} cm.`,
        subject: "Mathematics",
        level: "Both",
        topic: "Right-Angled Triangles",
        correctAnswer: `${c} cm`,
        explanation: `c = √(${a}² + ${b}²) = √(${a * a} + ${b * b}) = √${c * c} = ${c} cm.`,
        solutionSteps: [
          `a² = ${a * a}, b² = ${b * b}`,
          `a² + b² = ${a * a + b * b}`,
          `c = √${c * c} = ${c} cm`,
        ],
        difficulty: diff,
      };
    },
    realWorldApplication: "Navigation GPS positioning and roof truss construction use Pythagorean distances.",
    prerequisiteIds: ["surds-simplification"],
    relatedFormulaIds: ["trig-soh-cah-toa", "coordinate-distance"],
  },

  {
    id: "trig-soh-cah-toa",
    title: "Trigonometric Ratios (SOH CAH TOA)",
    category: "Geometry & Trigonometry",
    subject: "Mathematics",
    level: "Both",
    topic: "Trigonometry",
    summary: "Relates angles to side length ratios in right-angled triangles.",
    formulaDisplay: "sin θ = Opp / Hyp  |  cos θ = Adj / Hyp  |  tan θ = Opp / Adj",
    description: "Trigonometric ratios connect internal angles of a right triangle with the lengths of its Opposite, Adjacent, and Hypotenuse sides.",
    meaningOfSymbols: [
      { symbol: "θ", meaning: "Reference angle in degrees", unit: "°" },
      { symbol: "Opp", meaning: "Opposite side to angle θ", unit: "cm, m" },
      { symbol: "Adj", meaning: "Adjacent side next to angle θ", unit: "cm, m" },
      { symbol: "Hyp", meaning: "Hypotenuse side", unit: "cm, m" },
    ],
    units: "Dimensionless ratios or angles in degrees (°)",
    whenToUse: [
      "Calculating height of buildings or trees using angle of elevation.",
    ],
    conditions: [
      "Applies directly to right-angled triangles.",
    ],
    stepByStepGuide: [
      "Step 1: Identify reference angle θ.",
      "Step 2: Label the three sides: Hypotenuse, Opposite, and Adjacent.",
      "Step 3: Select appropriate ratio: SOH (sin), CAH (cos), or TOA (tan).",
    ],
    workedExamples: [
      {
        title: "Finding Height via Angle of Elevation",
        subject: "Mathematics",
        level: "Both",
        topic: "Trigonometry",
        difficulty: "Easy",
        problem: "A ladder inclined at 60° reaches a vertical wall. If ladder length is 10 m, find wall height.",
        solutionSteps: [
          "1. Angle θ = 60°, Hypotenuse = 10 m, Wall = Opposite side.",
          "2. Apply sin θ = Opp / Hyp => sin 60° = Height / 10.",
          "3. sin 60° ≈ 0.8660.",
          "4. Height = 10 × 0.8660 = 8.66 m.",
        ],
        finalAnswer: "8.66 m",
      },
    ],
    practiceQuestions: [
      {
        id: "q-trig-1",
        question: "If tan θ = 1, what is angle θ in degrees?",
        subject: "Mathematics",
        level: "Both",
        topic: "Trigonometry",
        difficulty: "Easy",
        options: ["45°", "30°", "60°", "90°"],
        correctAnswer: "45°",
        explanation: "tan 45° = 1.",
      },
    ],
    realWorldApplication: "Land surveying, satellite dish orientation, and aerospace flight path calculations.",
    prerequisiteIds: ["pythagorean-theorem"],
  },

  {
    id: "coordinate-distance",
    title: "Distance Between Two Points",
    category: "Geometry & Trigonometry",
    subject: "Mathematics",
    level: "SHS",
    topic: "Coordinate Geometry",
    summary: "Calculates straight-line distance d between coordinates (x₁, y₁) and (x₂, y₂).",
    formulaDisplay: "d = √((x₂ - x₁)² + (y₂ - y₁)²)",
    description: "Derived directly from Pythagorean Theorem by creating a right triangle between two points on a Cartesian grid.",
    meaningOfSymbols: [
      { symbol: "x₁, y₁", meaning: "Coordinates of Point 1" },
      { symbol: "x₂, y₂", meaning: "Coordinates of Point 2" },
      { symbol: "d", meaning: "Euclidean distance length" },
    ],
    units: "Grid units",
    whenToUse: [
      "Determining distance between GPS geographic coordinate markers.",
    ],
    stepByStepGuide: [
      "Step 1: Compute horizontal difference Δx = x₂ - x₁.",
      "Step 2: Compute vertical difference Δy = y₂ - y₁.",
      "Step 3: Square both differences and take square root of sum.",
    ],
    variables: [
      { symbol: "x1", name: "x1", defaultValue: 1 },
      { symbol: "y1", name: "y1", defaultValue: 2 },
      { symbol: "x2", name: "x2", defaultValue: 4 },
      { symbol: "y2", name: "y2", defaultValue: 6 },
    ],
    targetVariable: "Distance d",
    calculate: (inputs) => {
      const x1 = inputs.x1 ?? 0;
      const y1 = inputs.y1 ?? 0;
      const x2 = inputs.x2 ?? 0;
      const y2 = inputs.y2 ?? 0;

      const dx = x2 - x1;
      const dy = y2 - y1;
      const d = Math.sqrt(dx * dx + dy * dy);

      return {
        result: parseFloat(d.toFixed(4)),
        unit: "units",
        steps: [
          `Δx = ${x2} - ${x1} = ${dx}`,
          `Δy = ${y2} - ${y1} = ${dy}`,
          `d = √(${dx * dx} + ${dy * dy}) = ${d.toFixed(4)}`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Calculating Distance on Cartesian Plane",
        subject: "Mathematics",
        level: "SHS",
        topic: "Coordinate Geometry",
        difficulty: "Easy",
        problem: "Find the distance between points A(1, 2) and B(4, 6).",
        solutionSteps: [
          "1. Δx = 4 - 1 = 3.",
          "2. Δy = 6 - 2 = 4.",
          "3. d = √(3² + 4²) = √25 = 5.",
        ],
        finalAnswer: "5 units",
      },
    ],
    practiceQuestions: [
      {
        id: "q-dist-1",
        question: "What is the distance between (0,0) and (6,8)?",
        subject: "Mathematics",
        level: "SHS",
        topic: "Coordinate Geometry",
        difficulty: "Easy",
        options: ["10", "14", "48", "12"],
        correctAnswer: "10",
        explanation: "d = √(6² + 8²) = √100 = 10.",
      },
    ],
    realWorldApplication: "Geographic Information Systems (GIS) and mobile mapping apps compute driving distance vectors using coordinate geometry.",
    prerequisiteIds: ["pythagorean-theorem"],
  },

  {
    id: "simple-interest",
    title: "Simple Interest",
    category: "Financial & Business Math",
    subject: "Mathematics",
    level: "Both",
    topic: "Interest & Investments",
    summary: "Calculates interest earned or paid over a given period.",
    formulaDisplay: "I = (P × R × T) / 100",
    description: "Computes simple interest on a principal amount P at an annual percentage rate R over time T in years.",
    meaningOfSymbols: [
      { symbol: "P", meaning: "Principal Amount (initial money)", unit: "GHS, USD" },
      { symbol: "R", meaning: "Annual Interest Rate (%)", unit: "%" },
      { symbol: "T", meaning: "Time duration in years", unit: "years" },
      { symbol: "I", meaning: "Interest earned/charged", unit: "GHS, USD" },
    ],
    units: "Currency units (GHS, USD)",
    whenToUse: [
      "Determining fixed interest returns on treasury bills or simple personal loans.",
    ],
    stepByStepGuide: [
      "Step 1: Identify Principal P, Rate R, and Time T.",
      "Step 2: Multiply P × R × T.",
      "Step 3: Divide product by 100 to obtain Interest I.",
    ],
    variables: [
      { symbol: "P", name: "Principal Amount", defaultValue: 1000, unit: "GHS" },
      { symbol: "R", name: "Annual Interest Rate (%)", defaultValue: 12, unit: "%" },
      { symbol: "T", name: "Time in Years", defaultValue: 2, unit: "yrs" },
    ],
    targetVariable: "I (Interest)",
    calculate: (inputs) => {
      const P = inputs.P ?? 0;
      const R = inputs.R ?? 0;
      const T = inputs.T ?? 0;
      const I = (P * R * T) / 100;
      return {
        result: parseFloat(I.toFixed(2)),
        unit: "GHS",
        steps: [
          `Formula: I = (P * R * T) / 100`,
          `Substitute: I = (${P} * ${R} * ${T}) / 100`,
          `I = GHS ${I.toFixed(2)}`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Calculating Investment Interest",
        subject: "Mathematics",
        level: "Both",
        topic: "Interest & Investments",
        difficulty: "Easy",
        problem: "Calculate simple interest on GHS 2,500 invested at 8% per annum for 3 years.",
        solutionSteps: [
          "P = 2500, R = 8, T = 3",
          "I = (2500 * 8 * 3) / 100 = 600 GHS",
        ],
        finalAnswer: "GHS 600",
      },
    ],
    practiceQuestions: [
      {
        id: "q-si-1",
        question: "How long will GHS 500 take to yield GHS 100 interest at 10% per annum simple interest?",
        subject: "Mathematics",
        level: "Both",
        topic: "Interest & Investments",
        difficulty: "Easy",
        options: ["2 years", "1.5 years", "3 years", "5 years"],
        correctAnswer: "2 years",
        explanation: "T = (100 * I) / (P * R) = (100 * 100) / (500 * 10) = 2 years.",
      },
    ],
    generateDynamicPractice: (diff = "Easy") => {
      const pVal = Math.floor(Math.random() * 5 + 1) * 1000;
      const rVal = Math.floor(Math.random() * 5 + 5);
      const tVal = Math.floor(Math.random() * 3 + 1);
      const iVal = (pVal * rVal * tVal) / 100;

      return {
        question: `Calculate simple interest earned on GHS ${pVal} invested at ${rVal}% per annum for ${tVal} years.`,
        subject: "Mathematics",
        level: "Both",
        topic: "Interest & Investments",
        correctAnswer: `GHS ${iVal}`,
        explanation: `I = (${pVal} × ${rVal} × ${tVal}) / 100 = GHS ${iVal}.`,
        solutionSteps: [
          `P = GHS ${pVal}, R = ${rVal}%, T = ${tVal} yrs`,
          `I = (${pVal} × ${rVal} × ${tVal}) / 100 = GHS ${iVal}`,
        ],
        difficulty: diff,
      };
    },
    realWorldApplication: "Microfinance loans and short-term bank savings accounts calculate interest payouts using simple interest.",
    relatedFormulaIds: ["compound-interest"],
  },

  {
    id: "compound-interest",
    title: "Compound Interest Amount",
    category: "Financial & Business Math",
    subject: "Mathematics",
    level: "SHS",
    topic: "Banking & Savings",
    summary: "Calculates total accumulated amount with compound interest.",
    formulaDisplay: "A = P(1 + r/n)^(n·t)",
    description: "Calculates total amount accrued when interest earned in each period is reinvested.",
    meaningOfSymbols: [
      { symbol: "P", meaning: "Principal Amount", unit: "GHS, USD" },
      { symbol: "r", meaning: "Annual Rate as decimal" },
      { symbol: "n", meaning: "Compounding frequency per year" },
      { symbol: "t", meaning: "Time duration in years", unit: "years" },
      { symbol: "A", meaning: "Total accumulated final amount", unit: "GHS, USD" },
    ],
    units: "Currency units (GHS, USD)",
    whenToUse: [
      "Calculating long-term investment growth, wealth creation, inflation erosion, or mortgage debt.",
    ],
    stepByStepGuide: [
      "Step 1: Divide annual rate r by frequency n.",
      "Step 2: Add 1 to value (1 + r/n).",
      "Step 3: Raise factor to exponent power (n × t).",
      "Step 4: Multiply by Principal P.",
    ],
    variables: [
      { symbol: "P", name: "Principal Amount", defaultValue: 2000, unit: "GHS" },
      { symbol: "r", name: "Annual Rate (decimal)", defaultValue: 0.1, unit: "decimal" },
      { symbol: "n", name: "Compounding periods per year", defaultValue: 1, unit: "times/yr" },
      { symbol: "t", name: "Time in years", defaultValue: 3, unit: "yrs" },
    ],
    targetVariable: "A (Total Amount)",
    calculate: (inputs) => {
      const P = inputs.P ?? 0;
      const r = inputs.r ?? 0;
      const n = inputs.n ?? 1;
      const t = inputs.t ?? 0;
      const A = P * Math.pow(1 + r / n, n * t);
      return {
        result: parseFloat(A.toFixed(2)),
        unit: "GHS",
        steps: [
          `Formula: A = P(1 + r/n)^(n*t)`,
          `A = GHS ${A.toFixed(2)}`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Calculating Annual Compounding",
        subject: "Mathematics",
        level: "SHS",
        topic: "Banking & Savings",
        difficulty: "Easy",
        problem: "Find total amount after 2 years on GHS 1,000 at 10% compounded annually.",
        solutionSteps: [
          "P = 1000, r = 0.10, n = 1, t = 2",
          "A = 1000 * (1.10)² = GHS 1,210",
        ],
        finalAnswer: "GHS 1,210",
      },
    ],
    practiceQuestions: [
      {
        id: "q-ci-1",
        question: "What is the compound interest on GHS 4,000 at 5% per annum for 2 years compounded annually?",
        subject: "Mathematics",
        level: "SHS",
        topic: "Banking & Savings",
        difficulty: "Easy",
        options: ["GHS 410", "GHS 400", "GHS 4410", "GHS 200"],
        correctAnswer: "GHS 410",
        explanation: "A = 4000 * (1.05)² = GHS 4410. Interest = 4410 - 4000 = GHS 410.",
      },
    ],
    realWorldApplication: "Pension funds, stock market investments, and national debt compounding.",
    prerequisiteIds: ["simple-interest"],
  },


  // ==========================================
  // PHYSICS - JHS LEVEL
  // ==========================================
  {
    id: "density-jhs-physics",
    title: "Density Formula",
    category: "Physics",
    subject: "Physics",
    level: "JHS",
    topic: "Measurement & Matter",
    summary: "Calculates the mass per unit volume of a substance.",
    formulaDisplay: "Density (ρ) = Mass (m) / Volume (V)",
    description: "Density measures how tightly matter is packed inside a given volume. An object floats if its density is lower than the liquid density.",
    meaningOfSymbols: [
      { symbol: "ρ", meaning: "Density", unit: "g/cm³ or kg/m³" },
      { symbol: "m", meaning: "Mass", unit: "g or kg" },
      { symbol: "V", meaning: "Volume", unit: "cm³ or m³" },
    ],
    units: "g/cm³, kg/m³",
    whenToUse: [
      "Determining if an object will float or sink in water.",
      "Finding the mass of an irregularly shaped solid when volume is measured by water displacement.",
    ],
    conditions: [
      "Volume must be non-zero.",
      "Mass and volume units must be consistent (e.g. g with cm³, kg with m³).",
    ],
    stepByStepGuide: [
      "Step 1: Measure the mass (m) of the object using a weighing balance.",
      "Step 2: Measure the volume (V) of the object.",
      "Step 3: Divide mass by volume: ρ = m / V.",
    ],
    variables: [
      { symbol: "m", name: "Mass (m)", defaultValue: 100, unit: "g" },
      { symbol: "V", name: "Volume (V)", defaultValue: 50, unit: "cm³" },
    ],
    targetVariable: "Density (ρ)",
    calculate: (inputs) => {
      const m = inputs.m ?? 0;
      const V = inputs.V || 1;
      const density = m / V;
      return {
        result: parseFloat(density.toFixed(2)),
        unit: "g/cm³",
        steps: [
          `Given Mass m = ${m} g, Volume V = ${V} cm³`,
          `Formula: Density ρ = Mass / Volume`,
          `ρ = ${m} / ${V} = ${density.toFixed(2)} g/cm³`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Calculating Block Density",
        subject: "Physics",
        level: "JHS",
        topic: "Measurement & Matter",
        difficulty: "Easy",
        problem: "A wooden block has a mass of 240 g and a volume of 300 cm³. Calculate its density.",
        solutionSteps: [
          "1. Given m = 240 g, V = 300 cm³.",
          "2. Apply ρ = m / V = 240 / 300.",
          "3. ρ = 0.8 g/cm³.",
        ],
        finalAnswer: "0.8 g/cm³",
      },
    ],
    practiceQuestions: [
      {
        id: "q-phys-jhs-den-1",
        question: "What is the density of a metal stone with mass 150 g and volume 30 cm³?",
        subject: "Physics",
        level: "JHS",
        topic: "Measurement & Matter",
        difficulty: "Easy",
        options: ["5 g/cm³", "4.5 g/cm³", "180 g/cm³", "0.2 g/cm³"],
        correctAnswer: "5 g/cm³",
        explanation: "Density = Mass / Volume = 150 / 30 = 5 g/cm³.",
      },
    ],
    generateDynamicPractice: (diff = "Easy") => {
      const mass = Math.floor(Math.random() * 10 + 5) * 20;
      const vol = Math.floor(Math.random() * 5 + 2) * 10;
      const den = (mass / vol).toFixed(2);
      return {
        question: `Calculate the density of a JHS science lab sample object with mass ${mass} g and volume ${vol} cm³.`,
        subject: "Physics",
        level: "JHS",
        topic: "Measurement & Matter",
        correctAnswer: `${den} g/cm³`,
        explanation: `Density = Mass / Volume = ${mass} / ${vol} = ${den} g/cm³.`,
        solutionSteps: [
          `1. Mass m = ${mass} g, Volume V = ${vol} cm³`,
          `2. Density = ${mass} / ${vol} = ${den} g/cm³`,
        ],
        difficulty: diff,
      };
    },
    realWorldApplication: "Ship design, buoyancy checks for fishing canoes, and metal alloy purity verification in mining.",
  },
  // ==========================================
  // PHYSICS
  // ==========================================
  {
    id: "ohms-law",
    title: "Ohm's Law",
    category: "Physics",
    subject: "Physics",
    level: "Both",
    topic: "Electricity & Circuits",
    summary: "Relates Voltage, Current, and Resistance in electrical circuits.",
    formulaDisplay: "V = I × R",
    description: "Voltage (V) across a conductor is proportional to current (I) flowing through it at constant temperature.",
    meaningOfSymbols: [
      { symbol: "V", meaning: "Potential Difference / Voltage", unit: "Volts (V)" },
      { symbol: "I", meaning: "Electrical Current", unit: "Amperes (A)" },
      { symbol: "R", meaning: "Resistance", unit: "Ohms (Ω)" },
    ],
    units: "Volts (V), Amperes (A), Ohms (Ω)",
    whenToUse: [
      "Calculating required resistor values in electronic circuit design.",
    ],
    stepByStepGuide: [
      "Step 1: Identify given variables among V, I, and R.",
      "Step 2: To calculate Voltage: Multiply Current by Resistance (V = I × R).",
    ],
    variables: [
      { symbol: "I", name: "Current", defaultValue: 2, unit: "A" },
      { symbol: "R", name: "Resistance", defaultValue: 10, unit: "Ω" },
    ],
    targetVariable: "V (Voltage)",
    calculate: (inputs) => {
      const I = inputs.I ?? 0;
      const R = inputs.R ?? 0;
      const V = I * R;
      return {
        result: parseFloat(V.toFixed(2)),
        unit: "Volts (V)",
        steps: [
          `Formula: V = I * R`,
          `V = ${I} * ${R} = ${V.toFixed(2)} Volts`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Calculating Circuit Voltage",
        subject: "Physics",
        level: "Both",
        topic: "Electricity & Circuits",
        difficulty: "Easy",
        problem: "Find the potential difference across a 15 Ω resistor carrying 4 A current.",
        solutionSteps: [
          "I = 4 A, R = 15 Ω",
          "V = 4 * 15 = 60 V",
        ],
        finalAnswer: "60 V",
      },
    ],
    practiceQuestions: [
      {
        id: "q-ohm-1",
        question: "What resistance allows 0.5 A current under a 12 V potential difference?",
        subject: "Physics",
        level: "Both",
        topic: "Electricity & Circuits",
        difficulty: "Easy",
        options: ["24 Ω", "6 Ω", "12.5 Ω", "48 Ω"],
        correctAnswer: "24 Ω",
        explanation: "R = V / I = 12 / 0.5 = 24 Ω.",
      },
    ],
    realWorldApplication: "Electrical grid safety fuses, smartphone chargers, and home wiring circuit breakers.",
  },

  {
    id: "newtons-second-law",
    title: "Newton's Second Law of Motion",
    category: "Physics",
    subject: "Physics",
    level: "Both",
    topic: "Mechanics & Forces",
    summary: "Relates net force to mass and acceleration.",
    formulaDisplay: "F = m × a",
    description: "The rate of change of momentum of a body is directly proportional to the applied force in the direction of force.",
    meaningOfSymbols: [
      { symbol: "F", meaning: "Net Force", unit: "Newtons (N)" },
      { symbol: "m", meaning: "Mass", unit: "Kilograms (kg)" },
      { symbol: "a", meaning: "Acceleration", unit: "m/s²" },
    ],
    units: "Newtons (N = kg·m/s²)",
    whenToUse: [
      "Calculating braking force needed to stop vehicles, rocket thrust requirements, or elevator tension.",
    ],
    stepByStepGuide: [
      "Step 1: Identify net force F, mass m, and acceleration a.",
      "Step 2: Multiply mass by acceleration: F = m × a.",
    ],
    variables: [
      { symbol: "m", name: "Mass", defaultValue: 50, unit: "kg" },
      { symbol: "a", name: "Acceleration", defaultValue: 9.8, unit: "m/s²" },
    ],
    targetVariable: "F (Force)",
    calculate: (inputs) => {
      const m = inputs.m ?? 0;
      const a = inputs.a ?? 0;
      const F = m * a;
      return {
        result: parseFloat(F.toFixed(2)),
        unit: "Newtons (N)",
        steps: [
          `Formula: F = m * a`,
          `F = ${m} * ${a} = ${F.toFixed(2)} N`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Vehicle Acceleration Force",
        subject: "Physics",
        level: "Both",
        topic: "Mechanics & Forces",
        difficulty: "Easy",
        problem: "Calculate the force required to accelerate a 1200 kg car at 2.5 m/s².",
        solutionSteps: [
          "m = 1200 kg, a = 2.5 m/s²",
          "F = 1200 * 2.5 = 3000 N",
        ],
        finalAnswer: "3000 N",
      },
    ],
    practiceQuestions: [
      {
        id: "q-newt-1",
        question: "If a 50 N force accelerates an object at 5 m/s², what is its mass?",
        subject: "Physics",
        level: "Both",
        topic: "Mechanics & Forces",
        difficulty: "Easy",
        options: ["10 kg", "250 kg", "0.1 kg", "25 kg"],
        correctAnswer: "10 kg",
        explanation: "m = F / a = 50 / 5 = 10 kg.",
      },
    ],
    realWorldApplication: "Automotive crash test engineering and rocket propulsion trajectory calculations.",
  },

  {
    id: "eistein-mass-energy",
    title: "Mass-Energy Equivalence (Einstein)",
    category: "Physics",
    subject: "Physics",
    level: "SHS",
    topic: "Modern & Atomic Physics",
    summary: "Relates rest mass to equivalent energy content.",
    formulaDisplay: "E = m × c²",
    description: "Calculates energy equivalent of mass m, where c is the speed of light in vacuum (≈ 3.0 × 10⁸ m/s).",
    meaningOfSymbols: [
      { symbol: "E", meaning: "Rest Energy", unit: "Joules (J)" },
      { symbol: "m", meaning: "Mass defect / rest mass", unit: "Kilograms (kg)" },
      { symbol: "c", meaning: "Speed of Light in vacuum (299,792,458 m/s)", unit: "m/s" },
    ],
    units: "Joules (J)",
    whenToUse: [
      "Calculating energy released in nuclear fission, fusion, and radioactive decay reactions.",
    ],
    stepByStepGuide: [
      "Step 1: Express mass m in kilograms (kg).",
      "Step 2: Multiply mass by c² = (3.0 × 10⁸)² = 9.0 × 10¹⁶ m²/s².",
    ],
    variables: [
      { symbol: "m", name: "Mass", defaultValue: 1, unit: "kg" },
      { symbol: "c", name: "Speed of Light", defaultValue: 299792458, unit: "m/s" },
    ],
    targetVariable: "E (Energy)",
    calculate: (inputs) => {
      const m = inputs.m ?? 1;
      const c = inputs.c ?? 299792458;
      const E = m * c * c;
      return {
        result: E,
        unit: "Joules (J)",
        steps: [
          `Formula: E = m * c²`,
          `E = ${m} * ${(c * c).toExponential(4)} = ${E.toExponential(6)} Joules`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Nuclear Energy Conversion",
        subject: "Physics",
        level: "SHS",
        topic: "Modern & Atomic Physics",
        difficulty: "Easy",
        problem: "Calculate the energy released if 0.001 kg (1 gram) of matter is completely converted to energy.",
        solutionSteps: [
          "m = 0.001 kg, c = 3.0 × 10⁸ m/s",
          "E = 0.001 * (3.0 × 10⁸)² = 9.0 × 10¹³ Joules",
        ],
        finalAnswer: "9.0 × 10¹³ J",
      },
    ],
    practiceQuestions: [
      {
        id: "q-me-1",
        question: "In atomic units, if 2 kg of mass is converted into energy, how much energy is generated (c = 3×10⁸ m/s)?",
        subject: "Physics",
        level: "SHS",
        topic: "Modern & Atomic Physics",
        difficulty: "Easy",
        options: ["1.8 × 10¹⁷ J", "6.0 × 10⁸ J", "9.0 × 10¹⁶ J", "3.6 × 10¹⁷ J"],
        correctAnswer: "1.8 × 10¹⁷ J",
        explanation: "E = 2 * (3×10⁸)² = 2 * 9×10¹⁶ = 1.8 × 10¹⁷ J.",
      },
    ],
    realWorldApplication: "Nuclear power plants and stellar nucleosynthesis in sun/star energy generation.",
  },

  // ==========================================
  // CHEMISTRY
  // ==========================================
  {
    id: "moles-mass-molar",
    title: "Moles, Mass and Molar Mass",
    category: "Chemistry",
    subject: "Chemistry",
    level: "Both",
    topic: "Stoichiometry & Mole Concept",
    summary: "Relates chemical amount in moles to mass and molar mass.",
    formulaDisplay: "n = m / M",
    description: "Number of moles (n) equals mass in grams (m) divided by molar mass in g/mol (M).",
    meaningOfSymbols: [
      { symbol: "n", meaning: "Amount of substance in Moles", unit: "mol" },
      { symbol: "m", meaning: "Mass of sample", unit: "grams (g)" },
      { symbol: "M", meaning: "Molar Mass of element/compound", unit: "g/mol" },
    ],
    units: "Moles (mol), grams (g), g/mol",
    whenToUse: [
      "Converting measured laboratory mass into chemical mole quantities.",
    ],
    stepByStepGuide: [
      "Step 1: Calculate atomic/molar mass M from periodic table values.",
      "Step 2: Divide mass by molar mass: n = m / M.",
    ],
    variables: [
      { symbol: "m", name: "Mass in grams", defaultValue: 18, unit: "g" },
      { symbol: "M", name: "Molar Mass", defaultValue: 18, unit: "g/mol" },
    ],
    targetVariable: "n (Moles)",
    calculate: (inputs) => {
      const m = inputs.m ?? 0;
      const M = inputs.M ?? 1;
      const n = m / M;
      return {
        result: parseFloat(n.toFixed(4)),
        unit: "moles (mol)",
        steps: [
          `Formula: n = m / M`,
          `n = ${m} / ${M} = ${n.toFixed(4)} mol`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Calculating Moles of Water",
        subject: "Chemistry",
        level: "Both",
        topic: "Stoichiometry & Mole Concept",
        difficulty: "Easy",
        problem: "Find the number of moles in 36 g of water (H₂O, M = 18 g/mol).",
        solutionSteps: [
          "m = 36 g, M = 18 g/mol",
          "n = 36 / 18 = 2 moles",
        ],
        finalAnswer: "2 mol",
      },
    ],
    practiceQuestions: [
      {
        id: "q-mol-1",
        question: "How many grams are in 0.5 moles of NaCl (Molar mass = 58.5 g/mol)?",
        subject: "Chemistry",
        level: "Both",
        topic: "Stoichiometry & Mole Concept",
        difficulty: "Easy",
        options: ["29.25 g", "117 g", "58.5 g", "14.62 g"],
        correctAnswer: "29.25 g",
        explanation: "m = n * M = 0.5 * 58.5 = 29.25 g.",
      },
    ],
    realWorldApplication: "Pharmaceutical drug formulation and industrial chemical synthesis manufacturing.",
  },

  {
    id: "molarity-concentration",
    title: "Molarity & Solution Concentration",
    category: "Chemistry",
    subject: "Chemistry",
    level: "SHS",
    topic: "Solutions & Volumetric Analysis",
    summary: "Calculates molar concentration of a solute in volume of solution.",
    formulaDisplay: "C = n / V  =  m / (M × V)",
    description: "Concentration C (mol/dm³) equals moles of solute n divided by volume V in dm³ (or liters).",
    meaningOfSymbols: [
      { symbol: "C", meaning: "Molar Concentration", unit: "mol/dm³ (M)" },
      { symbol: "n", meaning: "Moles of solute", unit: "mol" },
      { symbol: "V", meaning: "Volume of solution", unit: "dm³ or Liters (L)" },
    ],
    units: "mol/dm³, mol/L",
    whenToUse: [
      "Preparing standard laboratory titration solutions.",
    ],
    stepByStepGuide: [
      "Step 1: Convert volume from cm³ to dm³ by dividing by 1000.",
      "Step 2: Divide moles by volume: C = n / V.",
    ],
    variables: [
      { symbol: "n", name: "Moles of solute", defaultValue: 0.5, unit: "mol" },
      { symbol: "V", name: "Volume of solution", defaultValue: 0.25, unit: "dm³ (L)" },
    ],
    targetVariable: "C (Molarity)",
    calculate: (inputs) => {
      const n = inputs.n ?? 0;
      const V = inputs.V ?? 1;
      const C = n / V;
      return {
        result: parseFloat(C.toFixed(4)),
        unit: "mol/dm³ (M)",
        steps: [
          `Formula: C = n / V`,
          `C = ${n} / ${V} = ${C.toFixed(4)} mol/dm³`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Calculating Molarity",
        subject: "Chemistry",
        level: "SHS",
        topic: "Solutions & Volumetric Analysis",
        difficulty: "Easy",
        problem: "Calculate the molarity of NaOH when 0.1 mol is dissolved in 0.5 dm³ solution.",
        solutionSteps: [
          "n = 0.1 mol, V = 0.5 dm³",
          "C = 0.1 / 0.5 = 0.2 mol/dm³",
        ],
        finalAnswer: "0.2 M",
      },
    ],
    practiceQuestions: [
      {
        id: "q-conc-1",
        question: "What volume of solution is required to prepare a 0.5 mol/dm³ solution using 2.0 moles of solute?",
        subject: "Chemistry",
        level: "SHS",
        topic: "Solutions & Volumetric Analysis",
        difficulty: "Easy",
        options: ["4.0 dm³", "1.0 dm³", "2.5 dm³", "0.25 dm³"],
        correctAnswer: "4.0 dm³",
        explanation: "V = n / C = 2.0 / 0.5 = 4.0 dm³.",
      },
    ],
    realWorldApplication: "Water treatment plant chemical dosing and intravenous (IV) medical saline solution preparation.",
  },

  // ==========================================
  // STATISTICS
  // ==========================================
  {
    id: "mean-standard-deviation",
    title: "Arithmetic Mean & Variance",
    category: "Statistics & Probability",
    subject: "Statistics",
    level: "Both",
    topic: "Descriptive Statistics",
    summary: "Calculates central tendency and dispersion measure.",
    formulaDisplay: "x̄ = (Σx) / N  |  σ² = Σ(x - x̄)² / N",
    description: "Calculates the mean (average) of a dataset and sample/population variance.",
    meaningOfSymbols: [
      { symbol: "x̄", meaning: "Arithmetic Mean (average)" },
      { symbol: "Σx", meaning: "Sum of all individual sample values" },
      { symbol: "N", meaning: "Total number of observations" },
      { symbol: "σ²", meaning: "Variance" },
    ],
    units: "Units of sample data",
    whenToUse: [
      "Summarizing student exam score averages and analyzing data variance.",
    ],
    stepByStepGuide: [
      "Step 1: Sum all data values Σx.",
      "Step 2: Divide sum by count N to get mean x̄.",
    ],
    variables: [
      { symbol: "sumX", name: "Sum of values (Σx)", defaultValue: 150 },
      { symbol: "N", name: "Total count (N)", defaultValue: 5 },
    ],
    targetVariable: "x̄ (Mean)",
    calculate: (inputs) => {
      const sumX = inputs.sumX ?? 0;
      const N = inputs.N ?? 1;
      const mean = sumX / N;
      return {
        result: parseFloat(mean.toFixed(2)),
        unit: "",
        steps: [
          `Formula: x̄ = Σx / N`,
          `x̄ = ${sumX} / ${N} = ${mean.toFixed(2)}`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Calculating Mean Exam Score",
        subject: "Statistics",
        level: "Both",
        topic: "Descriptive Statistics",
        difficulty: "Easy",
        problem: "Find the mean score of 5 students: 60, 70, 80, 90, 100.",
        solutionSteps: [
          "Σx = 60 + 70 + 80 + 90 + 100 = 400",
          "N = 5",
          "x̄ = 400 / 5 = 80",
        ],
        finalAnswer: "80",
      },
    ],
    practiceQuestions: [
      {
        id: "q-stat-1",
        question: "If the mean of 4 numbers is 15, what is their sum?",
        subject: "Statistics",
        level: "Both",
        topic: "Descriptive Statistics",
        difficulty: "Easy",
        options: ["60", "30", "45", "15"],
        correctAnswer: "60",
        explanation: "Σx = Mean * N = 15 * 4 = 60.",
      },
    ],
    realWorldApplication: "Quality control manufacturing, weather pattern analysis, and financial risk measurement.",
  },

  // ==========================================
  // ICT & COMPUTER SCIENCE
  // ==========================================
  {
    id: "data-transfer-rate",
    title: "Data Transfer Rate & Download Time",
    category: "ICT & Computer Science",
    subject: "ICT / Computing",
    level: "Both",
    topic: "Networking & Data Communication",
    summary: "Calculates download time based on file size and internet bandwidth.",
    formulaDisplay: "Time (s) = File Size (Bits) / Speed (Bits/sec)",
    description: "Remember to convert bits to Bytes (1 Byte = 8 bits) and Megabytes to Bytes when performing network calculations.",
    meaningOfSymbols: [
      { symbol: "File Size", meaning: "Total data file volume in Megabytes (MB)", unit: "MB" },
      { symbol: "Speed", meaning: "Bandwidth speed in Megabits per second (Mbps)", unit: "Mbps" },
      { symbol: "Time", meaning: "Estimated transfer duration in seconds", unit: "seconds" },
    ],
    units: "Seconds (s) or Minutes (mins)",
    whenToUse: [
      "Estimating software update download times and server data transfer requirements.",
    ],
    stepByStepGuide: [
      "Step 1: Convert file size from Megabytes (MB) to Megabits (Mb) by multiplying by 8.",
      "Step 2: Divide Megabits by bandwidth speed in Mbps.",
    ],
    variables: [
      { symbol: "fileMB", name: "File Size in Megabytes (MB)", defaultValue: 50, unit: "MB" },
      { symbol: "speedMbps", name: "Internet Speed in Mbps", defaultValue: 10, unit: "Mbps" },
    ],
    targetVariable: "Time in seconds",
    calculate: (inputs) => {
      const fileMB = inputs.fileMB ?? 0;
      const speedMbps = inputs.speedMbps ?? 1;
      const fileInBits = fileMB * 8 * 1024 * 1024;
      const speedBitsPerSec = speedMbps * 1000 * 1000;
      const timeSec = fileInBits / speedBitsPerSec;
      return {
        result: parseFloat(timeSec.toFixed(2)),
        unit: "seconds",
        steps: [
          `Convert file size to bits: ${fileMB} MB * 8 * 1024 * 1024 = ${fileInBits} bits`,
          `Calculate time: Time = ${fileInBits} bits / ${speedBitsPerSec} bits/sec = ${timeSec.toFixed(2)} seconds`,
        ],
      };
    },
    workedExamples: [
      {
        title: "Video Download Time Calculation",
        subject: "ICT / Computing",
        level: "Both",
        topic: "Networking & Data Communication",
        difficulty: "Easy",
        problem: "How long will it take to download a 50 MB video on a 10 Mbps internet connection?",
        solutionSteps: [
          "File size in bits = 50 MB * 8 = 400 Mb",
          "Speed = 10 Mbps",
          "Time = 400 / 10 = 40 seconds",
        ],
        finalAnswer: "40 seconds",
      },
    ],
    practiceQuestions: [
      {
        id: "q-ict-1",
        question: "How many Bytes are in 1 Kilobyte (KB) in binary standard?",
        subject: "ICT / Computing",
        level: "Both",
        topic: "Networking & Data Communication",
        difficulty: "Easy",
        options: ["1024 Bytes", "1000 Bytes", "8000 Bytes", "512 Bytes"],
        correctAnswer: "1024 Bytes",
        explanation: "1 KB = 2¹⁰ Bytes = 1024 Bytes.",
      },
    ],
    realWorldApplication: "Cloud data backup systems, streaming video buffering estimation, and network infrastructure planning.",
  },

  // ==========================================
  // ENGLISH & ESSAY GUIDANCE
  // ==========================================
  {
    id: "waec-formal-letter-framework",
    title: "WAEC Formal Letter Framework & Layout Structure",
    category: "English & Essay Guidance",
    subject: "English Language",
    level: "Both",
    topic: "Essay & Continuous Writing",
    summary: "Standard 2-address layout, formal salutation, title, body, and subscription rules.",
    formulaDisplay: "[Sender's Addr] -> [Date] -> [Recipient Addr] -> [Salutation] -> [Title] -> [Body (4-5 Paras)] -> [Yours faithfully, Sign + Name]",
    description: "Complete formal letter blueprint required by WASSCE and BECE examination rubrics.",
    isNonMathMethod: true,
    whenToUse: [
      "Writing official letters to directors, ministers, editors, traditional rulers, or school heads in examination or career environments.",
    ],
    stepByStepGuide: [
      "Step 1: Write Sender's Address at top-right, ending with date.",
      "Step 2: Write Recipient's Address on left margin below date level.",
      "Step 3: Add formal Salutation ('Dear Sir,' or 'Dear Madam,').",
      "Step 4: Write Topic/Title centered or left-aligned in UPPERCASE or Title Case (underlined).",
      "Step 5: Write Body in 4-5 paragraphs.",
      "Step 6: End with Subscription: 'Yours faithfully,', Signature, and Full Name.",
    ],
    structuredGuide: {
      overview: "Formal letters require strict compliance with layout conventions.",
      keyRules: [
        "Include TWO addresses: Sender's top-right, Recipient's left-aligned below date.",
        "Salutation must be formal: 'Dear Sir,' or 'Dear Madam,'.",
        "Subscription MUST be 'Yours faithfully,'.",
      ],
      frameworkSteps: [
        "Paragraph 1: Purpose of letter",
        "Paragraph 2: Point 1 with evidence",
        "Paragraph 3: Point 2 with impact",
        "Paragraph 4: Conclusion & Action request",
      ],
      sampleAnswer: "Dear Sir,\n\nAN APPEAL FOR ROAD REHABILITATION...",
    },
    workedExamples: [
      {
        title: "Formal Letter Outline Construction",
        subject: "English Language",
        level: "Both",
        topic: "Essay & Continuous Writing",
        difficulty: "Easy",
        problem: "Draft an outline for a letter to the Municipal Education Director requesting computer lab facilities.",
        solutionSteps: [
          "Format: Sender address (right), Date, Recipient address (left).",
          "Salutation: Dear Sir,",
          "Title: REQUEST FOR PROVISION OF COMPUTER LABORATORY",
          "Subscription: Yours faithfully, [Signature], Full Name.",
        ],
        finalAnswer: "Compliant Formal Letter Outline",
      },
    ],
    practiceQuestions: [
      {
        id: "q-eng-1",
        question: "Which subscription is correct for a formal letter where the recipient is addressed as 'Dear Sir,'?",
        subject: "English Language",
        level: "Both",
        topic: "Essay & Continuous Writing",
        difficulty: "Easy",
        options: ["Yours faithfully,", "Yours sincerely,", "Your's faithfully,", "Yours Faithfully,"],
        correctAnswer: "Yours faithfully,",
        explanation: "'Yours faithfully,' with capital Y, lowercase f, and comma is mandatory for formal letters.",
      },
    ],
    realWorldApplication: "Official government petitions, job application cover letters, and corporate correspondence.",
  },

  // ==========================================
  // SOCIAL STUDIES
  // ==========================================
  {
    id: "conflict-resolution-framework",
    title: "Conflict Resolution & Negotiation Method",
    category: "Social Studies",
    subject: "Social Studies",
    level: "Both",
    topic: "Governance & Social Cohesion",
    summary: "Structured steps for analyzing and resolving social, communal, and political conflicts.",
    formulaDisplay: "Identify Root Cause -> Mediation/Dialogue -> Consensus Building -> Agreement Implementation",
    description: "Standard Social Studies analytical framework for answering questions on conflict resolution in Ghana and Africa.",
    isNonMathMethod: true,
    whenToUse: [
      "Analyzing community dispute resolution, chieftaincy arbitration, or international peacebuilding scenarios.",
    ],
    stepByStepGuide: [
      "Step 1: Fact-Finding & Root Cause Analysis.",
      "Step 2: Selection of Neutral Mediators.",
      "Step 3: Stakeholder Consultation & Open Dialogue.",
      "Step 4: Drafting Binding Agreement.",
    ],
    structuredGuide: {
      overview: "Conflict resolution in Social Studies emphasizes peaceful, democratic, and traditional mechanisms.",
      keyRules: [
        "Distinguish between internal causes and external factors.",
        "Highlight non-violent dispute resolution mechanisms.",
      ],
      frameworkSteps: [
        "Step 1: Fact-Finding",
        "Step 2: Mediation",
        "Step 3: Compromise Dialogue",
        "Step 4: Implementation",
      ],
      sampleAnswer: "To resolve a land boundary dispute between two neighboring communities...",
    },
    workedExamples: [
      {
        title: "Chieftaincy Conflict Resolution Strategy",
        subject: "Social Studies",
        level: "Both",
        topic: "Governance & Social Cohesion",
        difficulty: "Easy",
        problem: "Explain four measures to prevent chieftaincy conflicts in a traditional area.",
        solutionSteps: [
          "1. Codification of lines of succession.",
          "2. Transparent selection process adhering to customary norms.",
          "3. Resorting to Alternative Dispute Resolution (ADR).",
          "4. Community sensitization.",
        ],
        finalAnswer: "4-point Conflict Prevention Strategy",
      },
    ],
    practiceQuestions: [
      {
        id: "q-soc-1",
        question: "Which statutory body in Ghana is primarily responsible for national peace building and conflict mediation?",
        subject: "Social Studies",
        level: "Both",
        topic: "Governance & Social Cohesion",
        difficulty: "Easy",
        options: ["National Peace Council", "Electoral Commission", "National Youth Authority", "CHRAG"],
        correctAnswer: "National Peace Council",
        explanation: "The National Peace Council (NPC) is established by law to facilitate peace and resolve conflict in Ghana.",
      },
    ],
    realWorldApplication: "Community chieftaincy dispute settlement, labor union collective bargaining, and national elections peace pacts.",
  },
];
