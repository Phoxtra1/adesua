export type EducationLevel = "JHS" | "SHS" | "Tertiary" | "Advanced" | "Both";

export type QuestionDifficulty = "Easy" | "Medium" | "Advanced";

export type ContentType = "calculative" | "non-calculative" | "hybrid";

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
  applicableSubjects?: string[]; // Optional explicit list of applicable subjects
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
  contentType?: ContentType;
  ruleOrPrinciple?: string;
  frameworkSteps?: string[];
  modelExample?: string;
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

  // Open-Ended Formula Explainer fields
  derivation?: string;
  historicalOrigin?: string;
  limitations?: string[];
  appropriateApplications?: string[];
  alternativeForms?: string[];
  solvableVariables?: { symbol: string; name: string; unit?: string }[];
  graphConfig?: {
    xAxis: { key: string; label: string; min: number; max: number; step: number; default: number };
    yAxis: { label: string; unit?: string };
    generatePoints: (inputs: Record<string, number>, xVar: string) => { x: number; y: number }[];
  };
  practicalIntelligenceLink?: {
    taskType: string;
    matchedDiscipline: string;
    prompt: string;
    suggestedModule?: string;
    diagramType?: string;
    sharedVariables?: Record<string, number | string>;
  };
  isInterpreted?: boolean;
  clarificationPrompt?: string;
  clarificationSuggestions?: string[];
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
  "Biology",
  "Agricultural Science",
  "Geography",
  "ICT / Computing",
  "English Language",
  "History",
  "Social Studies",
  "Statistics & Probability",
  "General Studies",
];

export const TOPICS_BY_SUBJECT: Record<string, { name: string; defaultContentType: ContentType }[]> = {
  "Mathematics": [
    { name: "Number and Numeration", defaultContentType: "calculative" },
    { name: "Fractions, Decimals and Percentages", defaultContentType: "calculative" },
    { name: "Ratio, Proportion and Rates", defaultContentType: "calculative" },
    { name: "Indices and Logarithms", defaultContentType: "calculative" },
    { name: "Linear Equations", defaultContentType: "calculative" },
    { name: "Simultaneous Equations", defaultContentType: "calculative" },
    { name: "Quadratic Equations", defaultContentType: "calculative" },
    { name: "Mensuration", defaultContentType: "calculative" },
    { name: "Geometry", defaultContentType: "calculative" },
    { name: "Trigonometry", defaultContentType: "calculative" },
    { name: "Coordinate Geometry", defaultContentType: "calculative" },
    { name: "Financial Mathematics", defaultContentType: "calculative" },
    { name: "Commercial Mathematics", defaultContentType: "calculative" },
    { name: "Holistic Learning and Progression", defaultContentType: "hybrid" },
  ],
  "Physics": [
    { name: "Measurement & Matter", defaultContentType: "calculative" },
    { name: "Speed, Velocity and Acceleration", defaultContentType: "calculative" },
    { name: "Simple Circuits", defaultContentType: "calculative" },
    { name: "Force", defaultContentType: "calculative" },
    { name: "Work, Energy and Power", defaultContentType: "calculative" },
    { name: "Energy", defaultContentType: "calculative" },
    { name: "Thermodynamics & Heat", defaultContentType: "hybrid" },
    { name: "Waves & Optics", defaultContentType: "hybrid" },
    { name: "Quantum & Atomic Physics", defaultContentType: "hybrid" },
  ],
  "Chemistry": [
    { name: "Mole Concept", defaultContentType: "calculative" },
    { name: "Concentration", defaultContentType: "calculative" },
    { name: "Stoichiometry & Equations", defaultContentType: "calculative" },
    { name: "Gas Laws", defaultContentType: "calculative" },
    { name: "Atomic Structure", defaultContentType: "non-calculative" },
    { name: "Periodic Table & Periodicity", defaultContentType: "non-calculative" },
    { name: "Chemical Bonding & Structure", defaultContentType: "non-calculative" },
    { name: "Organic Chemistry", defaultContentType: "non-calculative" },
    { name: "Thermodynamics & Energetics", defaultContentType: "hybrid" },
    { name: "Chemical Equilibrium & Kinetics", defaultContentType: "hybrid" },
    { name: "Acids, Bases and Salts", defaultContentType: "hybrid" },
  ],
  "Biology": [
    { name: "Cell Structure & Function", defaultContentType: "non-calculative" },
    { name: "Human Physiology", defaultContentType: "non-calculative" },
    { name: "Plant Physiology & Photosynthesis", defaultContentType: "non-calculative" },
    { name: "Ecology & Ecosystems", defaultContentType: "non-calculative" },
    { name: "Classification of Living Things", defaultContentType: "non-calculative" },
    { name: "Genetics & Inheritance", defaultContentType: "hybrid" },
    { name: "Enzyme Kinetics", defaultContentType: "hybrid" },
  ],
  "Agricultural Science": [
    { name: "Crop Production & Management", defaultContentType: "non-calculative" },
    { name: "Animal Husbandry & Nutrition", defaultContentType: "non-calculative" },
    { name: "Soil Science & Fertility", defaultContentType: "hybrid" },
    { name: "Agricultural Economics & Farm Management", defaultContentType: "hybrid" },
    { name: "Farm Mechanization & Engineering", defaultContentType: "hybrid" },
  ],
  "Geography": [
    { name: "Physical Geography & Landforms", defaultContentType: "non-calculative" },
    { name: "Human & Economic Geography", defaultContentType: "non-calculative" },
    { name: "Climatology & Weather", defaultContentType: "non-calculative" },
    { name: "Map Reading & Scaled Calculations", defaultContentType: "calculative" },
    { name: "Surveying & GIS", defaultContentType: "hybrid" },
  ],
  "ICT / Computing": [
    { name: "Bits and Bytes", defaultContentType: "calculative" },
    { name: "Data Transfer", defaultContentType: "calculative" },
    { name: "Algorithm Analysis & Time Complexity", defaultContentType: "hybrid" },
    { name: "Computer Hardware & System Software", defaultContentType: "non-calculative" },
    { name: "Cybersecurity & Data Privacy", defaultContentType: "non-calculative" },
    { name: "Networking & Internet Infrastructure", defaultContentType: "non-calculative" },
  ],
  "English Language": [
    { name: "Essay Structures", defaultContentType: "non-calculative" },
    { name: "Grammar & Syntax Rules", defaultContentType: "non-calculative" },
    { name: "Reading Comprehension Strategies", defaultContentType: "non-calculative" },
    { name: "Summary & Précis Writing", defaultContentType: "non-calculative" },
    { name: "Literary Devices & Analysis", defaultContentType: "non-calculative" },
  ],
  "History": [
    { name: "African History & Civilizations", defaultContentType: "non-calculative" },
    { name: "World History & International Relations", defaultContentType: "non-calculative" },
    { name: "Governance & Political Movements", defaultContentType: "non-calculative" },
    { name: "Historical Methodologies & Historiography", defaultContentType: "non-calculative" },
  ],
  "Social Studies": [
    { name: "Governance & Social Cohesion", defaultContentType: "non-calculative" },
    { name: "Culture & National Identity", defaultContentType: "non-calculative" },
    { name: "Socio-Economic Development", defaultContentType: "non-calculative" },
    { name: "Environmental Conservation", defaultContentType: "non-calculative" },
  ],
  "Statistics & Probability": [
    { name: "Mean", defaultContentType: "calculative" },
    { name: "Permutations", defaultContentType: "calculative" },
    { name: "Probability Theory", defaultContentType: "calculative" },
    { name: "Regression & Correlation", defaultContentType: "hybrid" },
  ],
};

export function resolveDefaultContentType(subject: string, topic: string): ContentType {
  const normSubj = normalizeSubject(subject);
  const normTopic = (topic || "").trim().toLowerCase();

  for (const [subjKey, topicList] of Object.entries(TOPICS_BY_SUBJECT)) {
    if (normalizeSubject(subjKey) === normSubj) {
      const found = topicList.find((t) => t.name.toLowerCase() === normTopic);
      if (found) return found.defaultContentType;
    }
  }

  if (normSubj === "english language" || normSubj.includes("english") || normSubj.includes("history") || normSubj === "social studies") {
    return "non-calculative";
  }
  if (normSubj === "mathematics" || normSubj === "statistics & probability" || normSubj === "physics") {
    return "calculative";
  }

  if (/formula|calc|math|speed|ratio|density|mole|area|volume|distance|interest|equation|solve|vector|scale|capacity/i.test(topic)) {
    return "calculative";
  }
  if (/essay|letter|grammar|history|rule|governance|social|policy|concept|theory|principle|structure|framework/i.test(topic)) {
    return "non-calculative";
  }

  return "hybrid";
}

export function getTopicsForSubject(subject: string): { name: string; defaultContentType: ContentType }[] {
  const normSubj = normalizeSubject(subject);
  for (const [subjKey, topicList] of Object.entries(TOPICS_BY_SUBJECT)) {
    if (normalizeSubject(subjKey) === normSubj) {
      return topicList;
    }
  }
  return [];
}

export function getEffectiveContentType(item: { subject?: string; topic?: string; contentType?: ContentType; isNonMathMethod?: boolean }): ContentType {
  if (item.contentType) return item.contentType;
  if (item.isNonMathMethod) return "non-calculative";
  return resolveDefaultContentType(item.subject || "", item.topic || "");
}

export const DEFAULT_FORMULA_CATEGORIES: FormulaCategory[] = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Statistics & Probability",
  "Geometry & Trigonometry",
  "Financial & Business Math",
  "Scientific Calculations",
  "English & Essay Guidance",
  "Social Studies",
  "ICT & Computer Science",
];

const LOCAL_STORAGE_CUSTOM_CATEGORIES_KEY = "adesua_custom_formula_categories_v1";
const LOCAL_STORAGE_DELETED_CATEGORIES_KEY = "adesua_deleted_formula_categories_v1";
const LOCAL_STORAGE_CUSTOM_SUBJECTS_KEY = "adesua_custom_formula_subjects_v1";
const LOCAL_STORAGE_DELETED_SUBJECTS_KEY = "adesua_deleted_formula_subjects_v1";
const LOCAL_STORAGE_CUSTOM_FORMULAS_KEY = "adesua_custom_formulas_v1";

let inMemoryCustomCategories: string[] = [];
let inMemoryDeletedCategories: string[] = ["Agric", "Agriculture"];
let inMemoryCustomSubjects: string[] = [];
let inMemoryDeletedSubjects: string[] = ["Agric", "Agriculture"];
let inMemoryCustomFormulas: FormulaItem[] = [];

function notifyFormulaDataChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("adesua_formula_data_changed"));
  }
}

export function getStoredCategories(): string[] {
  let custom: string[] = [];
  let deleted: string[] = [];
  if (typeof localStorage !== "undefined") {
    try {
      custom = JSON.parse(localStorage.getItem(LOCAL_STORAGE_CUSTOM_CATEGORIES_KEY) || "[]");
      deleted = JSON.parse(localStorage.getItem(LOCAL_STORAGE_DELETED_CATEGORIES_KEY) || "[]");
    } catch {
      custom = [];
      deleted = [];
    }
  }
  const deletedSet = new Set([...inMemoryDeletedCategories, ...deleted]);
  const merged = new Set([...DEFAULT_FORMULA_CATEGORIES, ...inMemoryCustomCategories, ...custom]);

  return Array.from(merged).filter(
    (cat) => !deletedSet.has(cat)
  );
}

export function saveCustomCategory(cat: string): string[] {
  if (!cat) return getStoredCategories();
  const trimmed = cat.trim();
  if (!trimmed) return getStoredCategories();

  inMemoryDeletedCategories = inMemoryDeletedCategories.filter((c) => c !== trimmed);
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
      const deleted: string[] = JSON.parse(localStorage.getItem(LOCAL_STORAGE_DELETED_CATEGORIES_KEY) || "[]");
      const newDeleted = deleted.filter((d) => d !== trimmed);
      localStorage.setItem(LOCAL_STORAGE_DELETED_CATEGORIES_KEY, JSON.stringify(newDeleted));
    } catch (e) {
      console.error("Failed to save custom category to localStorage", e);
    }
  }
  notifyFormulaDataChanged();
  return getStoredCategories();
}

export function deleteStoredCategory(cat: string): string[] {
  if (!cat) return getStoredCategories();
  const trimmed = cat.trim();
  if (!trimmed) return getStoredCategories();

  inMemoryCustomCategories = inMemoryCustomCategories.filter((c) => c !== trimmed);
  if (!inMemoryDeletedCategories.includes(trimmed)) {
    inMemoryDeletedCategories.push(trimmed);
  }

  if (typeof localStorage !== "undefined") {
    try {
      const custom: string[] = JSON.parse(localStorage.getItem(LOCAL_STORAGE_CUSTOM_CATEGORIES_KEY) || "[]");
      const newCustom = custom.filter((c) => c !== trimmed);
      localStorage.setItem(LOCAL_STORAGE_CUSTOM_CATEGORIES_KEY, JSON.stringify(newCustom));

      const deleted: string[] = JSON.parse(localStorage.getItem(LOCAL_STORAGE_DELETED_CATEGORIES_KEY) || "[]");
      if (!deleted.includes(trimmed)) {
        deleted.push(trimmed);
        localStorage.setItem(LOCAL_STORAGE_DELETED_CATEGORIES_KEY, JSON.stringify(deleted));
      }
    } catch (e) {
      console.error("Failed to delete category from localStorage", e);
    }
  }
  notifyFormulaDataChanged();
  return getStoredCategories();
}

export function getStoredSubjects(): string[] {
  let custom: string[] = [];
  let deleted: string[] = [];
  if (typeof localStorage !== "undefined") {
    try {
      custom = JSON.parse(localStorage.getItem(LOCAL_STORAGE_CUSTOM_SUBJECTS_KEY) || "[]");
      deleted = JSON.parse(localStorage.getItem(LOCAL_STORAGE_DELETED_SUBJECTS_KEY) || "[]");
    } catch {
      custom = [];
      deleted = [];
    }
  }
  const deletedSet = new Set([...inMemoryDeletedSubjects, ...deleted]);
  const merged = new Set([...DEFAULT_SUBJECTS, ...inMemoryCustomSubjects, ...custom]);

  return Array.from(merged).filter(
    (subj) => !deletedSet.has(subj)
  );
}

export function saveCustomSubject(subj: string): string[] {
  if (!subj) return getStoredSubjects();
  const trimmed = subj.trim();
  if (!trimmed) return getStoredSubjects();

  inMemoryDeletedSubjects = inMemoryDeletedSubjects.filter((s) => s !== trimmed);
  if (!inMemoryCustomSubjects.includes(trimmed)) {
    inMemoryCustomSubjects.push(trimmed);
  }

  if (typeof localStorage !== "undefined") {
    try {
      const existing: string[] = JSON.parse(localStorage.getItem(LOCAL_STORAGE_CUSTOM_SUBJECTS_KEY) || "[]");
      if (!existing.includes(trimmed)) {
        existing.push(trimmed);
        localStorage.setItem(LOCAL_STORAGE_CUSTOM_SUBJECTS_KEY, JSON.stringify(existing));
      }
      const deleted: string[] = JSON.parse(localStorage.getItem(LOCAL_STORAGE_DELETED_SUBJECTS_KEY) || "[]");
      const newDeleted = deleted.filter((d) => d !== trimmed);
      localStorage.setItem(LOCAL_STORAGE_DELETED_SUBJECTS_KEY, JSON.stringify(newDeleted));
    } catch (e) {
      console.error("Failed to save custom subject to localStorage", e);
    }
  }
  notifyFormulaDataChanged();
  return getStoredSubjects();
}

export function deleteStoredSubject(subj: string): string[] {
  if (!subj) return getStoredSubjects();
  const trimmed = subj.trim();
  if (!trimmed) return getStoredSubjects();

  inMemoryCustomSubjects = inMemoryCustomSubjects.filter((s) => s !== trimmed);
  if (!inMemoryDeletedSubjects.includes(trimmed)) {
    inMemoryDeletedSubjects.push(trimmed);
  }

  if (typeof localStorage !== "undefined") {
    try {
      const custom: string[] = JSON.parse(localStorage.getItem(LOCAL_STORAGE_CUSTOM_SUBJECTS_KEY) || "[]");
      const newCustom = custom.filter((s) => s !== trimmed);
      localStorage.setItem(LOCAL_STORAGE_CUSTOM_SUBJECTS_KEY, JSON.stringify(newCustom));

      const deleted: string[] = JSON.parse(localStorage.getItem(LOCAL_STORAGE_DELETED_SUBJECTS_KEY) || "[]");
      if (!deleted.includes(trimmed)) {
        deleted.push(trimmed);
        localStorage.setItem(LOCAL_STORAGE_DELETED_SUBJECTS_KEY, JSON.stringify(deleted));
      }
    } catch (e) {
      console.error("Failed to delete subject from localStorage", e);
    }
  }
  notifyFormulaDataChanged();
  return getStoredSubjects();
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
    return "ict / computing";
  }
  if (lower.includes("english")) {
    return "english language";
  }
  if (lower.includes("social")) {
    return "social studies";
  }
  if (lower.includes("stat")) {
    return "statistics & probability";
  }
  if (lower.includes("chem")) {
    return "chemistry";
  }
  if (lower.includes("phys")) {
    return "physics";
  }
  if (lower.includes("math")) {
    return "mathematics";
  }
  if (lower.includes("general")) {
    return "general studies";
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
    const targetLevel = filter.level.trim().toLowerCase();
    const itemLevel = item.level.trim().toLowerCase();

    const normalizeLevel = (l: string) => {
      if (l.includes("jhs") || l.includes("basic")) return "jhs";
      if (l.includes("shs") || l.includes("senior")) return "shs";
      if (l.includes("tertiary") || l.includes("university")) return "tertiary";
      if (l.includes("advanced") || l.includes("alevel")) return "advanced";
      return l;
    };

    const normTarget = normalizeLevel(targetLevel);
    const normItem = normalizeLevel(itemLevel);

    const isLevelMatch =
      normItem === normTarget ||
      normItem === "both" ||
      (item.applicableLevels &&
        item.applicableLevels.some((al) => normalizeLevel(al.toLowerCase()) === normTarget));

    if (!isLevelMatch) {
      return false;
    }
  }

  // 3. Strict Topic matching (if provided and not "All")
  if (filter.topic && filter.topic !== "All") {
    const targetTopic = filter.topic.trim().toLowerCase();
    const itemTopic = item.topic.trim().toLowerCase();
    const normTopicStr = (t: string) => t.replace(/&/g, "and").replace(/\s+/g, " ");

    if (normTopicStr(itemTopic) !== normTopicStr(targetTopic)) {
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
        item.meaningOfSymbols.some(
          (s) => s.meaning.toLowerCase().includes(q) || s.symbol.toLowerCase().includes(q)
        ));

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
  // MATHEMATICS - HOLISTIC LEARNING & PROGRESSION
  // ==========================================
  {
    id: "the-adesua-principle",
    title: "The Adesua Principle",
    category: "Mathematics",
    subject: "Mathematics",
    applicableSubjects: ["Mathematics"],
    level: "Both",
    applicableLevels: ["JHS", "SHS", "Tertiary", "Advanced"],
    topic: "Holistic Learning and Progression",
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
      "All four dimension values must be non-negative. If any single dimension is 0 (0%), the overall Learning Value L becomes 0.",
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
        subject: "Mathematics",
        level: "Both",
        topic: "Holistic Learning and Progression",
        difficulty: "Easy",
        problem: "Calculate the Learning Value L for a learner with K = 80%, U = 70%, A = 60%, and R = 90%.",
        solutionSteps: [
          "1. Given: K = 80%, U = 70%, A = 60%, R = 90%",
          "2. Formula: L = (K × U × A × R)^(1/4)",
          "3. Substitution: L = (0.80 × 0.70 × 0.60 × 0.90)^(1/4)",
          "4. Calculation: Product = 0.3024. L = ⁴√(0.3024) ≈ 0.7418",
          "5. Final Answer: 74.18%",
        ],
        finalAnswer: "L ≈ 74.18%",
      },
    ],
    practiceQuestions: [
      {
        id: "q-adesua-1",
        question: "A student scores K = 90%, U = 80%, A = 70%, and R = 60%. What is their Learning Value L?",
        subject: "Mathematics",
        level: "Both",
        topic: "Holistic Learning and Progression",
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
    ],
    generateDynamicPractice: (diff = "Easy") => {
      const k = 80;
      const u = 70;
      const a = 60;
      const r = 90;
      return {
        question: `Calculate the Learning Value L for a student with K = ${k}%, U = ${u}%, A = ${a}%, and R = ${r}%.`,
        subject: "Mathematics",
        level: "Both",
        topic: "Holistic Learning and Progression",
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
    realWorldApplication: "In educational design and competency-based assessment, the Adesua Principle ensures certifications evaluate practical execution and reflective self-improvement alongside memory.",
    prerequisiteIds: ["bodmas-order-of-operations"],
    relatedFormulaIds: ["mean-standard-deviation"],
    principleDetail: {
      versionInfo: "Adesua Principle Framework v1.0",
      learningObjectives: [
        "Master the four-dimensional learning progression: Knowledge, Understanding, Application, and Reflection.",
        "Perform fourth-root mathematical conversions accurately from percentage inputs to final Learning Value L.",
      ],
      conceptualExplanation: "Traditional assessment models focus heavily on Knowledge while ignoring Application and Reflection.",
      mathematicalExplanation: {
        percentages: "Percentages represent proportions out of 100.",
        decimalConversion: "To convert a percentage to a decimal, divide by 100 (e.g., 80% ÷ 100 = 0.80).",
        multiplication: "Multiply the four dimension decimals in conceptual order: Product = K × U × A × R.",
        exponents: "An exponent indicates how many times a base is multiplied by itself.",
        fourthRoots: "The fourth root of x, written as ⁴√x or x^(1/4), is the number that, when multiplied by itself four times, equals x.",
        whyFourthRoot: "The fourth root is used because it represents the geometric mean of four variables.",
        substitution: "Substitute the decimal values into the equation: L = ⁴√(0.80 × 0.70 × 0.60 × 0.90).",
        calculation: "1) Product: 0.80 × 0.70 × 0.60 × 0.90 = 0.3024. 2) Compute fourth root: ⁴√(0.3024) ≈ 0.7418.",
        interpretation: "The result 0.7418 converts to 74.18%.",
      },
    },
  },

  // ==========================================
  // MATHEMATICS - TOPICS & FORMULAS
  // ==========================================
  {
    id: "bodmas-order-of-operations",
    title: "Order of Operations (BODMAS / PEMDAS)",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Number and Numeration",
    summary: "Determines correct sequence for evaluating arithmetic expressions.",
    formulaDisplay: "BODMAS: Brackets -> Orders -> Division/Multiplication -> Addition/Subtraction",
    description: "The order of operations ensures that every mathematical expression is evaluated consistently.",
    meaningOfSymbols: [
      { symbol: "B", meaning: "Brackets" },
      { symbol: "O", meaning: "Orders (powers/roots)" },
      { symbol: "D / M", meaning: "Division & Multiplication" },
      { symbol: "A / S", meaning: "Addition & Subtraction" },
    ],
    units: "Dimensionless",
    whenToUse: ["Evaluating arithmetic expressions containing multiple operations."],
    stepByStepGuide: [
      "Step 1: Simplify expressions inside Brackets.",
      "Step 2: Evaluate Powers/Orders.",
      "Step 3: Perform Division and Multiplication left to right.",
      "Step 4: Perform Addition and Subtraction left to right.",
    ],
    workedExamples: [
      {
        title: "BODMAS Evaluation",
        subject: "Mathematics",
        level: "JHS",
        topic: "Number and Numeration",
        difficulty: "Easy",
        problem: "Calculate 12 + 4 × (8 - 5) ÷ 2",
        solutionSteps: [
          "1. Bracket: 8 - 5 = 3 => 12 + 4 × 3 ÷ 2",
          "2. Multiplication/Division left to right: 4 × 3 = 12, 12 ÷ 2 = 6",
          "3. Addition: 12 + 6 = 18",
        ],
        finalAnswer: "18",
      },
    ],
    practiceQuestions: [
      {
        id: "q-bodmas-1",
        question: "What is 15 - 3 × 2 + 8 ÷ 4?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Number and Numeration",
        difficulty: "Easy",
        options: ["11", "26", "13", "18"],
        correctAnswer: "11",
        explanation: "3×2 = 6, 8÷4 = 2. 15 - 6 + 2 = 11.",
      },
    ],
    realWorldApplication: "Accounting software and algorithmic calculations.",
  },

  {
    id: "hcf-lcm-jhs",
    title: "Highest Common Factor (HCF) & Lowest Common Multiple (LCM)",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Number and Numeration",
    summary: "Calculates the largest common divisor and smallest common multiple of integers.",
    formulaDisplay: "HCF × LCM = a × b",
    description: "In basic number theory, the product of two positive integers equals the product of their HCF and LCM.",
    meaningOfSymbols: [
      { symbol: "a, b", meaning: "Given integers" },
      { symbol: "HCF", meaning: "Highest Common Factor" },
      { symbol: "LCM", meaning: "Lowest Common Multiple" },
    ],
    units: "Integers",
    whenToUse: ["Finding common denominators in fractions or solving periodic cycle synchronization."],
    stepByStepGuide: [
      "Step 1: Write prime factorization for numbers a and b.",
      "Step 2: HCF = product of lowest powers of common prime factors.",
      "Step 3: LCM = product of highest powers of all prime factors.",
    ],
    variables: [
      { symbol: "a", name: "First Number (a)", defaultValue: 12 },
      { symbol: "b", name: "Second Number (b)", defaultValue: 18 },
    ],
    targetVariable: "HCF & LCM",
    calculate: (inputs) => {
      const a = inputs.a || 1;
      const b = inputs.b || 1;
      const gcd = (x: number, y: number): number => (y === 0 ? Math.abs(x) : gcd(y, x % y));
      const hcf = gcd(a, b);
      const lcm = (a * b) / hcf;
      return {
        result: hcf,
        unit: `(HCF = ${hcf}, LCM = ${lcm})`,
        steps: [`Given: ${a} and ${b}`, `HCF = ${hcf}`, `LCM = ${lcm}`],
      };
    },
    workedExamples: [
      {
        title: "HCF and LCM Calculation",
        subject: "Mathematics",
        level: "JHS",
        topic: "Number and Numeration",
        difficulty: "Easy",
        problem: "Find HCF and LCM of 12 and 18.",
        solutionSteps: ["12 = 2² × 3, 18 = 2 × 3²", "HCF = 6, LCM = 36"],
        finalAnswer: "HCF = 6, LCM = 36",
      },
    ],
    practiceQuestions: [
      {
        id: "q-hcf-1",
        question: "What is HCF of 24 and 36?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Number and Numeration",
        difficulty: "Easy",
        options: ["12", "6", "24", "72"],
        correctAnswer: "12",
        explanation: "Factors of 24 and 36 give HCF = 12.",
      },
    ],
    realWorldApplication: "Traffic light cycle synchronization.",
  },

  {
    id: "fractions-addition",
    title: "Fractions Addition & Subtraction",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Fractions, Decimals and Percentages",
    summary: "Combines fractional parts using a Least Common Multiple (LCM) denominator.",
    formulaDisplay: "(a/b) ± (c/d) = (a·d ± b·c) / (b·d)",
    description: "To add or subtract fractions with different denominators, express them over a common denominator before performing numerator addition or subtraction.",
    meaningOfSymbols: [
      { symbol: "a, c", meaning: "Numerators" },
      { symbol: "b, d", meaning: "Denominators" },
    ],
    units: "Fraction",
    whenToUse: ["Combining fractional portions of whole quantities."],
    stepByStepGuide: [
      "Step 1: Find LCM of denominators.",
      "Step 2: Add or subtract numerators.",
    ],
    prerequisiteIds: ["bodmas-order-of-operations"],
    workedExamples: [
      {
        title: "Adding Fractions",
        subject: "Mathematics",
        level: "JHS",
        topic: "Fractions, Decimals and Percentages",
        difficulty: "Easy",
        problem: "Calculate (1/3) + (1/4)",
        solutionSteps: ["LCM = 12", "(4 + 3)/12 = 7/12"],
        finalAnswer: "7/12",
      },
    ],
    practiceQuestions: [
      {
        id: "q-frac-1",
        question: "What is 2/5 + 1/2 in simplest form?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Fractions, Decimals and Percentages",
        difficulty: "Easy",
        options: ["9/10", "3/7", "7/10", "4/5"],
        correctAnswer: "9/10",
        explanation: "4/10 + 5/10 = 9/10.",
      },
    ],
    realWorldApplication: "Woodworking and recipe scaling.",
  },

  {
    id: "percentage-change",
    title: "Percentage Increase & Decrease",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Fractions, Decimals and Percentages",
    summary: "Measures relative percentage change between initial and final values.",
    formulaDisplay: "Percentage Change = ((Final - Initial) / Initial) × 100%",
    description: "Quantifies growth or reduction relative to original starting amount.",
    meaningOfSymbols: [
      { symbol: "Vi", meaning: "Initial value" },
      { symbol: "Vf", meaning: "Final value" },
    ],
    units: "%",
    whenToUse: ["Calculating inflation or price discounts."],
    stepByStepGuide: ["Step 1: Change = Final - Initial", "Step 2: Change / Initial × 100%"],
    prerequisiteIds: ["fractions-addition"],
    workedExamples: [
      {
        title: "Percentage Increase",
        subject: "Mathematics",
        level: "JHS",
        topic: "Fractions, Decimals and Percentages",
        difficulty: "Easy",
        problem: "Price increases from 80 to 100 GHS. Find percentage increase.",
        solutionSteps: ["((100 - 80) / 80) × 100% = 25%"],
        finalAnswer: "25%",
      },
    ],
    practiceQuestions: [
      {
        id: "q-pct-1",
        question: "If enrollment drops from 500 to 450, what is percentage decrease?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Fractions, Decimals and Percentages",
        difficulty: "Easy",
        options: ["10%", "5%", "11.1%", "12%"],
        correctAnswer: "10%",
        explanation: "(50 / 500) × 100 = 10%.",
      },
    ],
    realWorldApplication: "Retail pricing and economic inflation tracking.",
  },

  {
    id: "ratio-proportion-jhs",
    title: "Direct & Inverse Ratio Division",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Ratio, Proportion and Rates",
    summary: "Divides a total quantity into given ratio shares.",
    formulaDisplay: "Share = (Ratio Part / Total Ratio Sum) × Total Quantity",
    description: "Allocates a total amount into proportional shares based on given ratio numbers.",
    meaningOfSymbols: [{ symbol: "Ratio Part", meaning: "Individual share term" }],
    units: "Currency or quantity units",
    whenToUse: ["Sharing business profit or dividing land."],
    stepByStepGuide: ["Sum ratio terms.", "Multiply total by (part / sum)."],
    workedExamples: [
      {
        title: "Dividing Money in Ratio",
        subject: "Mathematics",
        level: "JHS",
        topic: "Ratio, Proportion and Rates",
        difficulty: "Easy",
        problem: "Divide GHS 300 in ratio 2:3.",
        solutionSteps: ["Sum = 5", "A = 2/5 × 300 = 120", "B = 3/5 × 300 = 180"],
        finalAnswer: "120 and 180",
      },
    ],
    practiceQuestions: [
      {
        id: "q-rat-1",
        question: "Share GHS 500 in ratio 3:2. What is larger share?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Ratio, Proportion and Rates",
        difficulty: "Easy",
        options: ["GHS 300", "GHS 200", "GHS 250", "GHS 350"],
        correctAnswer: "GHS 300",
        explanation: "3/5 × 500 = 300.",
      },
    ],
    realWorldApplication: "Partnership profit distribution.",
  },

  {
    id: "laws-of-indices",
    title: "Laws of Indices & Exponents",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Indices and Logarithms",
    summary: "Rules governing operations on terms sharing identical base numbers.",
    formulaDisplay: "aᵐ × aⁿ = aᵐ⁺ⁿ  |  aᵐ ÷ aⁿ = aᵐ⁻ⁿ  |  (aᵐ)ⁿ = aᵐⁿ  |  a⁰ = 1",
    description: "Simplifies products, quotients, and powers of exponential terms.",
    meaningOfSymbols: [{ symbol: "a", meaning: "Base number" }],
    units: "Dimensionless",
    whenToUse: ["Simplifying exponential algebraic expressions."],
    stepByStepGuide: ["Add exponents when multiplying.", "Subtract exponents when dividing."],
    workedExamples: [
      {
        title: "Simplifying Indices",
        subject: "Mathematics",
        level: "JHS",
        topic: "Indices and Logarithms",
        difficulty: "Easy",
        problem: "Simplify 2³ × 2⁴",
        solutionSteps: ["2^(3+4) = 2⁷ = 128"],
        finalAnswer: "128",
      },
    ],
    practiceQuestions: [
      {
        id: "q-ind-1",
        question: "What is 5³ ÷ 5⁵?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Indices and Logarithms",
        difficulty: "Easy",
        options: ["1/25", "25", "-25", "1/5"],
        correctAnswer: "1/25",
        explanation: "5^-2 = 1/25.",
      },
    ],
    realWorldApplication: "Binary exponential RAM size scaling.",
  },

  {
    id: "linear-equation-solver",
    title: "Linear Equations in One Variable",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Linear Equations",
    summary: "Solves first-degree equations ax + b = c for unknown x.",
    formulaDisplay: "ax + b = c  =>  x = (c - b) / a",
    description: "Isolates variable x using inverse operations.",
    meaningOfSymbols: [{ symbol: "x", meaning: "Unknown variable" }],
    units: "Variable units",
    whenToUse: ["Solving single unknown word problems."],
    stepByStepGuide: ["Subtract b from both sides.", "Divide by a."],
    prerequisiteIds: ["bodmas-order-of-operations"],
    workedExamples: [
      {
        title: "Solving Linear Equation",
        subject: "Mathematics",
        level: "JHS",
        topic: "Linear Equations",
        difficulty: "Easy",
        problem: "Solve 4x - 5 = 19",
        solutionSteps: ["4x = 24 => x = 6"],
        finalAnswer: "x = 6",
      },
    ],
    practiceQuestions: [
      {
        id: "q-lin-1",
        question: "What is x if 5x + 10 = 35?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Linear Equations",
        difficulty: "Easy",
        options: ["5", "7", "6", "8"],
        correctAnswer: "5",
        explanation: "5x = 25 -> x = 5.",
      },
    ],
    realWorldApplication: "Target sales calculations.",
  },

  {
    id: "simultaneous-equations",
    title: "Simultaneous Linear Equations (2 Variables)",
    category: "Mathematics",
    subject: "Mathematics",
    level: "SHS",
    topic: "Simultaneous Equations",
    summary: "Solves two linear equations with two unknown variables (x, y).",
    formulaDisplay: "a₁x + b₁y = c₁  &  a₂x + b₂y = c₂",
    description: "Finds intersection point (x, y) of two straight lines.",
    meaningOfSymbols: [{ symbol: "(x, y)", meaning: "Intersection point" }],
    units: "Coordinates",
    whenToUse: ["Finding break-even prices or line intersections."],
    stepByStepGuide: ["Use elimination or substitution to solve for x and y."],
    prerequisiteIds: ["linear-equation-solver"],
    workedExamples: [
      {
        title: "Solving Simultaneous Equations",
        subject: "Mathematics",
        level: "SHS",
        topic: "Simultaneous Equations",
        difficulty: "Easy",
        problem: "Solve 2x + y = 7 and x - y = 2",
        solutionSteps: ["3x = 9 => x = 3", "3 - y = 2 => y = 1"],
        finalAnswer: "x = 3, y = 1",
      },
    ],
    practiceQuestions: [
      {
        id: "q-sim-1",
        question: "What is y if x + y = 10 and x - y = 4?",
        subject: "Mathematics",
        level: "SHS",
        topic: "Simultaneous Equations",
        difficulty: "Easy",
        options: ["3", "7", "4", "5"],
        correctAnswer: "3",
        explanation: "2y = 6 -> y = 3.",
      },
    ],
    realWorldApplication: "Market clearing price equilibrium.",
  },

  {
    id: "quadratic-formula-jhs",
    title: "Quadratic Equations (Factorization Method)",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Quadratic Equations",
    summary: "Solves quadratic equations by factoring into linear binomials.",
    formulaDisplay: "x² + (p + q)x + pq = 0  =>  (x + p)(x + q) = 0",
    description: "Finds factors p and q that multiply to c and add to b.",
    meaningOfSymbols: [{ symbol: "p, q", meaning: "Factor roots" }],
    units: "Roots",
    whenToUse: ["Solving simple quadratic equations."],
    stepByStepGuide: ["Find factors p and q.", "Set each binomial to 0."],
    prerequisiteIds: ["linear-equation-solver"],
    workedExamples: [
      {
        title: "Solving by Factorization",
        subject: "Mathematics",
        level: "JHS",
        topic: "Quadratic Equations",
        difficulty: "Easy",
        problem: "Solve x² - 5x + 6 = 0",
        solutionSteps: ["(x - 2)(x - 3) = 0 => x = 2 or 3"],
        finalAnswer: "x = 2 or x = 3",
      },
    ],
    practiceQuestions: [
      {
        id: "q-quad-jhs-1",
        question: "What are roots of x² - 7x + 12 = 0?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Quadratic Equations",
        difficulty: "Easy",
        options: ["x = 3 or x = 4", "x = -3 or x = -4", "x = 2 or x = 6", "x = 1 or x = 12"],
        correctAnswer: "x = 3 or x = 4",
        explanation: "(x - 3)(x - 4) = 0 -> x = 3, 4.",
      },
    ],
    realWorldApplication: "Basic projectile motion trajectory.",
  },

  {
    id: "quadratic-formula",
    title: "Quadratic Formula & Discriminant Analysis",
    category: "Mathematics",
    subject: "Mathematics",
    level: "SHS",
    topic: "Quadratic Equations",
    summary: "General solution for ax² + bx + c = 0 using discriminant Δ.",
    formulaDisplay: "x = (-b ± √(b² - 4ac)) / (2a)",
    description: "Solves any quadratic equation using coefficients a, b, c.",
    meaningOfSymbols: [{ symbol: "a, b, c", meaning: "Equation coefficients" }],
    units: "Roots",
    whenToUse: ["Solving non-factorizable quadratic equations."],
    stepByStepGuide: ["Calculate Δ = b² - 4ac", "Substitute into x = (-b ± √Δ)/(2a)"],
    prerequisiteIds: ["quadratic-formula-jhs"],
    variables: [
      { symbol: "a", name: "a", defaultValue: 1 },
      { symbol: "b", name: "b", defaultValue: -5 },
      { symbol: "c", name: "c", defaultValue: 6 },
    ],
    targetVariable: "x",
    calculate: (inputs) => {
      const a = inputs.a ?? 1;
      const b = inputs.b ?? -5;
      const c = inputs.c ?? 6;
      const disc = b * b - 4 * a * c;
      if (disc < 0) return { result: NaN, steps: ["Negative discriminant"] };
      const x1 = (-b + Math.sqrt(disc)) / (2 * a);
      const x2 = (-b - Math.sqrt(disc)) / (2 * a);
      return {
        result: x1,
        unit: `(or x2 = ${x2})`,
        steps: [`a=${a}, b=${b}, c=${c}`, `Δ = ${disc}`, `x1 = ${x1}, x2 = ${x2}`],
      };
    },
    workedExamples: [
      {
        title: "Quadratic Formula Resolution",
        subject: "Mathematics",
        level: "SHS",
        topic: "Quadratic Equations",
        difficulty: "Easy",
        problem: "Solve 2x² - 8x + 6 = 0",
        solutionSteps: ["a=2, b=-8, c=6", "Δ = 16", "x = (8 ± 4)/4 = 3 or 1"],
        finalAnswer: "x = 3 or x = 1",
      },
    ],
    practiceQuestions: [
      {
        id: "q-quad-1",
        question: "What are roots of x² - 6x + 8 = 0?",
        subject: "Mathematics",
        level: "SHS",
        topic: "Quadratic Equations",
        difficulty: "Easy",
        options: ["x = 4 or x = 2", "x = -4 or x = -2", "x = 8 or x = 1", "x = 0 or x = 6"],
        correctAnswer: "x = 4 or x = 2",
        explanation: "x = (6 ± 2)/2 = 4, 2.",
      },
    ],
    realWorldApplication: "Bridge arch parabolic curve design.",
  },

  {
    id: "circle-area-circumference",
    title: "Circle Area & Circumference",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Mensuration",
    summary: "Calculates circle area and perimeter (circumference).",
    formulaDisplay: "Area A = πr²  |  Circumference C = 2πr",
    description: "Relates radius r to area and boundary circumference.",
    meaningOfSymbols: [{ symbol: "r", meaning: "Radius" }],
    units: "cm², cm",
    whenToUse: ["Calculating circular field area or perimeter."],
    stepByStepGuide: ["Area = π × r²", "Circumference = 2 × π × r"],
    workedExamples: [
      {
        title: "Circle Area",
        subject: "Mathematics",
        level: "JHS",
        topic: "Mensuration",
        difficulty: "Easy",
        problem: "Find area of circle with radius 7 cm (π = 22/7).",
        solutionSteps: ["(22/7) × 7 × 7 = 154 cm²"],
        finalAnswer: "154 cm²",
      },
    ],
    practiceQuestions: [
      {
        id: "q-circ-1",
        question: "What is area of circle with diameter 10 cm (π = 3.14)?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Mensuration",
        difficulty: "Easy",
        options: ["78.5 cm²", "314 cm²", "31.4 cm²", "157 cm²"],
        correctAnswer: "78.5 cm²",
        explanation: "Radius r = 5. Area = 3.14 × 25 = 78.5 cm².",
      },
    ],
    realWorldApplication: "Circular roundabout construction.",
  },

  {
    id: "pythagorean-theorem",
    title: "Pythagorean Theorem",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Geometry",
    summary: "Relates side lengths in right-angled triangles.",
    formulaDisplay: "a² + b² = c²  =>  c = √(a² + b²)",
    description: "Square of hypotenuse c equals sum of squares of legs a and b.",
    meaningOfSymbols: [{ symbol: "c", meaning: "Hypotenuse" }],
    units: "cm, m",
    whenToUse: ["Finding missing right triangle side length."],
    stepByStepGuide: ["c = √(a² + b²)"],
    variables: [
      { symbol: "a", name: "a", defaultValue: 3 },
      { symbol: "b", name: "b", defaultValue: 4 },
    ],
    targetVariable: "c",
    calculate: (inputs) => {
      const a = inputs.a ?? 3;
      const b = inputs.b ?? 4;
      const c = Math.sqrt(a * a + b * b);
      return { result: c, unit: "units", steps: [`c = √(${a}² + ${b}²) = ${c}`] };
    },
    workedExamples: [
      {
        title: "Finding Hypotenuse",
        subject: "Mathematics",
        level: "JHS",
        topic: "Geometry",
        difficulty: "Easy",
        problem: "Find hypotenuse with legs 6 cm and 8 cm.",
        solutionSteps: ["c = √(36 + 64) = 10 cm"],
        finalAnswer: "10 cm",
      },
    ],
    practiceQuestions: [
      {
        id: "q-pyth-1",
        question: "If leg a = 5 and hypotenuse c = 13, what is leg b?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Geometry",
        difficulty: "Easy",
        options: ["12 cm", "8 cm", "10 cm", "14 cm"],
        correctAnswer: "12 cm",
        explanation: "b = √(169 - 25) = 12.",
      },
    ],
    realWorldApplication: "Roof truss construction and GPS positioning.",
  },

  {
    id: "trig-soh-cah-toa",
    title: "Trigonometric Ratios (SOH CAH TOA)",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Trigonometry",
    summary: "Relates angles to side length ratios in right-angled triangles.",
    formulaDisplay: "sin θ = Opp / Hyp  |  cos θ = Adj / Hyp  |  tan θ = Opp / Adj",
    description: "Connects internal angle θ with side ratios.",
    meaningOfSymbols: [{ symbol: "θ", meaning: "Angle" }],
    units: "Degrees (°)",
    whenToUse: ["Calculating building height using angle of elevation."],
    stepByStepGuide: ["Select sin, cos, or tan."],
    workedExamples: [
      {
        title: "Finding Height",
        subject: "Mathematics",
        level: "JHS",
        topic: "Trigonometry",
        difficulty: "Easy",
        problem: "Find wall height for 10m ladder at 60°.",
        solutionSteps: ["Height = 10 × sin 60° = 8.66 m"],
        finalAnswer: "8.66 m",
      },
    ],
    practiceQuestions: [
      {
        id: "q-trig-1",
        question: "If tan θ = 1, what is angle θ?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Trigonometry",
        difficulty: "Easy",
        options: ["45°", "30°", "60°", "90°"],
        correctAnswer: "45°",
        explanation: "tan 45° = 1.",
      },
    ],
    realWorldApplication: "Land surveying.",
  },

  {
    id: "coordinate-distance",
    title: "Distance Between Two Points",
    category: "Mathematics",
    subject: "Mathematics",
    level: "SHS",
    topic: "Coordinate Geometry",
    summary: "Calculates distance d between (x₁, y₁) and (x₂, y₂).",
    formulaDisplay: "d = √((x₂ - x₁)² + (y₂ - y₁)²)",
    description: "Applies Pythagorean theorem to coordinate differences.",
    meaningOfSymbols: [{ symbol: "d", meaning: "Distance" }],
    units: "Grid units",
    whenToUse: ["Computing coordinate distances."],
    stepByStepGuide: ["d = √((Δx)² + (Δy)²)"],
    workedExamples: [
      {
        title: "Distance Calculation",
        subject: "Mathematics",
        level: "SHS",
        topic: "Coordinate Geometry",
        difficulty: "Easy",
        problem: "Find distance between (1, 2) and (4, 6).",
        solutionSteps: ["d = √(3² + 4²) = 5 units"],
        finalAnswer: "5 units",
      },
    ],
    practiceQuestions: [
      {
        id: "q-dist-1",
        question: "What is distance between (0,0) and (6,8)?",
        subject: "Mathematics",
        level: "SHS",
        topic: "Coordinate Geometry",
        difficulty: "Easy",
        options: ["10", "14", "48", "12"],
        correctAnswer: "10",
        explanation: "d = √(36 + 64) = 10.",
      },
    ],
    realWorldApplication: "GIS mapping GPS routing.",
  },

  {
    id: "simple-interest",
    title: "Simple Interest",
    category: "Mathematics",
    subject: "Mathematics",
    level: "JHS",
    topic: "Financial Mathematics",
    summary: "Calculates simple interest on principal P over time T at rate R.",
    formulaDisplay: "I = (P × R × T) / 100",
    description: "Computes fixed financial interest return.",
    meaningOfSymbols: [{ symbol: "I", meaning: "Interest" }],
    units: "GHS",
    whenToUse: ["Calculating simple loan interest."],
    stepByStepGuide: ["I = (P × R × T) / 100"],
    variables: [
      { symbol: "P", name: "P", defaultValue: 1000 },
      { symbol: "R", name: "R", defaultValue: 12 },
      { symbol: "T", name: "T", defaultValue: 2 },
    ],
    targetVariable: "I",
    calculate: (inputs) => {
      const P = inputs.P ?? 1000;
      const R = inputs.R ?? 12;
      const T = inputs.T ?? 2;
      const I = (P * R * T) / 100;
      return { result: I, unit: "GHS", steps: [`I = (${P} × ${R} × ${T}) / 100 = ${I}`] };
    },
    workedExamples: [
      {
        title: "Simple Interest Calculation",
        subject: "Mathematics",
        level: "JHS",
        topic: "Financial Mathematics",
        difficulty: "Easy",
        problem: "Interest on GHS 2,500 at 8% for 3 years.",
        solutionSteps: ["I = (2500 × 8 × 3) / 100 = GHS 600"],
        finalAnswer: "GHS 600",
      },
    ],
    practiceQuestions: [
      {
        id: "q-si-1",
        question: "How long for GHS 500 to yield GHS 100 at 10%?",
        subject: "Mathematics",
        level: "JHS",
        topic: "Financial Mathematics",
        difficulty: "Easy",
        options: ["2 years", "1.5 years", "3 years", "5 years"],
        correctAnswer: "2 years",
        explanation: "T = (100 × 100) / (500 × 10) = 2 years.",
      },
    ],
    realWorldApplication: "Microfinance loans.",
  },

  {
    id: "compound-interest",
    title: "Compound Interest Amount",
    category: "Mathematics",
    subject: "Mathematics",
    level: "SHS",
    topic: "Commercial Mathematics",
    summary: "Calculates accumulated total amount with compounding interest.",
    formulaDisplay: "A = P(1 + r/n)^(n·t)",
    description: "Calculates final investment value with reinvested interest.",
    meaningOfSymbols: [{ symbol: "A", meaning: "Total Amount" }],
    units: "GHS",
    whenToUse: ["Long-term compound investments."],
    stepByStepGuide: ["A = P(1 + r/n)^(n·t)"],
    workedExamples: [
      {
        title: "Compound Interest",
        subject: "Mathematics",
        level: "SHS",
        topic: "Commercial Mathematics",
        difficulty: "Easy",
        problem: "Amount after 2 years on GHS 1,000 at 10% compounded annually.",
        solutionSteps: ["A = 1000 × (1.10)² = GHS 1,210"],
        finalAnswer: "GHS 1,210",
      },
    ],
    practiceQuestions: [
      {
        id: "q-ci-1",
        question: "Compound interest on GHS 4,000 at 5% for 2 years?",
        subject: "Mathematics",
        level: "SHS",
        topic: "Commercial Mathematics",
        difficulty: "Easy",
        options: ["GHS 410", "GHS 400", "GHS 4,410", "GHS 200"],
        correctAnswer: "GHS 410",
        explanation: "Interest = 4410 - 4000 = GHS 410.",
      },
    ],
    realWorldApplication: "Pension fund compounding.",
  },

  // ==========================================
  // PHYSICS - TOPICS & FORMULAS
  // ==========================================
  {
    id: "density-jhs-physics",
    title: "Density Formula",
    category: "Physics",
    subject: "Physics",
    level: "JHS",
    topic: "Measurement & Matter",
    summary: "Calculates mass per unit volume of a substance.",
    formulaDisplay: "Density (ρ) = Mass (m) / Volume (V)",
    description: "Measures how tightly matter is packed inside a given volume.",
    meaningOfSymbols: [{ symbol: "ρ", meaning: "Density", unit: "g/cm³" }],
    units: "g/cm³, kg/m³",
    whenToUse: ["Determining buoyancy or purity."],
    stepByStepGuide: ["ρ = m / V"],
    variables: [
      { symbol: "m", name: "Mass", defaultValue: 100 },
      { symbol: "V", name: "Volume", defaultValue: 50 },
    ],
    targetVariable: "Density",
    calculate: (inputs) => {
      const m = inputs.m ?? 100;
      const V = inputs.V ?? 50;
      const d = m / V;
      return { result: d, unit: "g/cm³", steps: [`ρ = ${m} / ${V} = ${d}`] };
    },
    generateDynamicPractice: (diff = "Easy") => ({
      question: "Calculate the density of a sample with mass 100g and volume 50 cm³.",
      subject: "Physics",
      level: "JHS",
      topic: "Measurement & Matter",
      options: ["2 g/cm³", "0.5 g/cm³", "5000 g/cm³", "150 g/cm³"],
      correctAnswer: "2 g/cm³",
      explanation: "Density = Mass / Volume = 100 / 50 = 2 g/cm³.",
      solutionSteps: ["Density = 100 / 50 = 2 g/cm³"],
      difficulty: diff,
    }),
    workedExamples: [
      {
        title: "Block Density",
        subject: "Physics",
        level: "JHS",
        topic: "Measurement & Matter",
        difficulty: "Easy",
        problem: "Mass 240g and volume 300 cm³. Calculate density.",
        solutionSteps: ["ρ = 240 / 300 = 0.8 g/cm³"],
        finalAnswer: "0.8 g/cm³",
      },
    ],
    practiceQuestions: [
      {
        id: "q-phys-jhs-den-1",
        question: "Density of metal stone with mass 150g and volume 30 cm³?",
        subject: "Physics",
        level: "JHS",
        topic: "Measurement & Matter",
        difficulty: "Easy",
        options: ["5 g/cm³", "4.5 g/cm³", "180 g/cm³", "0.2 g/cm³"],
        correctAnswer: "5 g/cm³",
        explanation: "150 / 30 = 5 g/cm³.",
      },
    ],
    realWorldApplication: "Ship hull buoyancy engineering.",
  },

  {
    id: "speed-velocity-motion",
    title: "Speed, Velocity and Acceleration",
    category: "Physics",
    subject: "Physics",
    level: "JHS",
    topic: "Speed, Velocity and Acceleration",
    summary: "Calculates rate of distance covered and velocity change.",
    formulaDisplay: "Speed = Distance / Time  |  Acceleration a = (v - u) / t",
    description: "Quantifies motion speed and acceleration rate.",
    meaningOfSymbols: [{ symbol: "v", meaning: "Velocity", unit: "m/s" }],
    units: "m/s, m/s²",
    whenToUse: ["Calculating travel time or vehicle acceleration."],
    stepByStepGuide: ["Speed = Distance / Time", "Acceleration = (v - u) / t"],
    workedExamples: [
      {
        title: "Acceleration",
        subject: "Physics",
        level: "JHS",
        topic: "Speed, Velocity and Acceleration",
        difficulty: "Easy",
        problem: "Car accelerates from 0 to 20 m/s in 5s. Find acceleration.",
        solutionSteps: ["a = (20 - 0) / 5 = 4 m/s²"],
        finalAnswer: "4 m/s²",
      },
    ],
    practiceQuestions: [
      {
        id: "q-mot-1",
        question: "Distance covered in 4s at 5 m/s?",
        subject: "Physics",
        level: "JHS",
        topic: "Speed, Velocity and Acceleration",
        difficulty: "Easy",
        options: ["20 m", "1.25 m", "9 m", "25 m"],
        correctAnswer: "20 m",
        explanation: "Distance = 5 × 4 = 20 m.",
      },
    ],
    realWorldApplication: "Traffic speed cameras.",
  },

  {
    id: "ohms-law",
    title: "Ohm's Law",
    category: "Physics",
    subject: "Physics",
    level: "JHS",
    topic: "Simple Circuits",
    summary: "Relates Voltage, Current, and Resistance.",
    formulaDisplay: "Voltage V = Current I × Resistance R",
    description: "Potential difference V across a conductor equals I × R.",
    meaningOfSymbols: [{ symbol: "V", meaning: "Voltage", unit: "Volts" }],
    units: "Volts (V), Amperes (A), Ohms (Ω)",
    whenToUse: ["Designing electronic circuits."],
    stepByStepGuide: ["V = I × R"],
    variables: [
      { symbol: "I", name: "I", defaultValue: 4 },
      { symbol: "R", name: "R", defaultValue: 15 },
    ],
    targetVariable: "V",
    calculate: (inputs) => {
      const I = inputs.I ?? 4;
      const R = inputs.R ?? 15;
      const V = I * R;
      return { result: V, unit: "Volts", steps: [`V = ${I} × ${R} = ${V}`] };
    },
    workedExamples: [
      {
        title: "Circuit Voltage",
        subject: "Physics",
        level: "JHS",
        topic: "Simple Circuits",
        difficulty: "Easy",
        problem: "Find voltage across 15 Ω resistor with 4 A current.",
        solutionSteps: ["V = 4 × 15 = 60 V"],
        finalAnswer: "60 V",
      },
    ],
    practiceQuestions: [
      {
        id: "q-ohm-1",
        question: "Resistance for 0.5 A current under 12 V?",
        subject: "Physics",
        level: "JHS",
        topic: "Simple Circuits",
        difficulty: "Easy",
        options: ["24 Ω", "6 Ω", "12.5 Ω", "48 Ω"],
        correctAnswer: "24 Ω",
        explanation: "R = 12 / 0.5 = 24 Ω.",
      },
    ],
    realWorldApplication: "Household wiring circuit breakers.",
  },

  {
    id: "newtons-second-law",
    title: "Newton's Second Law of Motion",
    category: "Physics",
    subject: "Physics",
    level: "SHS",
    topic: "Force",
    summary: "Relates net force to mass and acceleration.",
    formulaDisplay: "Force F = mass m × acceleration a",
    description: "Applied force F equals product of mass m and acceleration a.",
    meaningOfSymbols: [{ symbol: "F", meaning: "Force", unit: "Newtons" }],
    units: "Newtons (N)",
    whenToUse: ["Computing braking force or rocket thrust."],
    stepByStepGuide: ["F = m × a"],
    workedExamples: [
      {
        title: "Vehicle Force",
        subject: "Physics",
        level: "SHS",
        topic: "Force",
        difficulty: "Easy",
        problem: "Force to accelerate 1200 kg car at 2.5 m/s².",
        solutionSteps: ["F = 1200 × 2.5 = 3000 N"],
        finalAnswer: "3000 N",
      },
    ],
    practiceQuestions: [
      {
        id: "q-newt-1",
        question: "Mass of object accelerated at 5 m/s² by 50 N force?",
        subject: "Physics",
        level: "SHS",
        topic: "Force",
        difficulty: "Easy",
        options: ["10 kg", "250 kg", "0.1 kg", "25 kg"],
        correctAnswer: "10 kg",
        explanation: "m = 50 / 5 = 10 kg.",
      },
    ],
    realWorldApplication: "Automotive safety engineering.",
  },

  {
    id: "work-energy-power-shs",
    title: "Work, Kinetic & Potential Energy",
    category: "Physics",
    subject: "Physics",
    level: "SHS",
    topic: "Work, Energy and Power",
    summary: "Calculates mechanical work done and energy transfers.",
    formulaDisplay: "Work W = F · d  |  Ek = ½mv²  |  Ep = mgh",
    description: "Relates force and motion to energy transfers.",
    meaningOfSymbols: [{ symbol: "W", meaning: "Work" }],
    units: "Joules (J)",
    whenToUse: ["Computing energy required to lift masses."],
    stepByStepGuide: ["Ep = mgh", "Ek = ½mv²"],
    workedExamples: [
      {
        title: "Potential Energy",
        subject: "Physics",
        level: "SHS",
        topic: "Work, Energy and Power",
        difficulty: "Easy",
        problem: "Potential energy of 5 kg mass held 10m high (g = 9.8).",
        solutionSteps: ["Ep = 5 × 9.8 × 10 = 490 J"],
        finalAnswer: "490 J",
      },
    ],
    practiceQuestions: [
      {
        id: "q-wep-1",
        question: "Kinetic energy of 2 kg object moving at 3 m/s?",
        subject: "Physics",
        level: "SHS",
        topic: "Work, Energy and Power",
        difficulty: "Easy",
        options: ["9 J", "18 J", "6 J", "3 J"],
        correctAnswer: "9 J",
        explanation: "Ek = 0.5 × 2 × 9 = 9 J.",
      },
    ],
    realWorldApplication: "Hydroelectric power generation.",
  },

  {
    id: "eistein-mass-energy",
    title: "Mass-Energy Equivalence (Einstein)",
    category: "Physics",
    subject: "Physics",
    level: "SHS",
    topic: "Energy",
    summary: "Relates rest mass to equivalent energy content.",
    formulaDisplay: "Energy E = mass m × c²",
    description: "Calculates energy equivalent of mass defect m.",
    meaningOfSymbols: [{ symbol: "E", meaning: "Energy", unit: "Joules" }],
    units: "Joules (J)",
    whenToUse: ["Computing nuclear fission energy output."],
    stepByStepGuide: ["E = m × c²"],
    variables: [
      { symbol: "m", name: "m", defaultValue: 1 },
      { symbol: "c", name: "c", defaultValue: 300000000 },
    ],
    targetVariable: "E",
    calculate: (inputs) => {
      const m = inputs.m ?? 1;
      const c = inputs.c ?? 300000000;
      const E = m * c * c;
      return { result: E, unit: "Joules", steps: [`E = ${m} × (${c})² = ${E}`] };
    },
    workedExamples: [
      {
        title: "Nuclear Energy",
        subject: "Physics",
        level: "SHS",
        topic: "Energy",
        difficulty: "Easy",
        problem: "Energy released from 0.001 kg converted matter.",
        solutionSteps: ["E = 0.001 × (3×10⁸)² = 9.0 × 10¹³ J"],
        finalAnswer: "9.0 × 10¹³ J",
      },
    ],
    practiceQuestions: [
      {
        id: "q-me-1",
        question: "Energy generated from 2 kg converted mass?",
        subject: "Physics",
        level: "SHS",
        topic: "Energy",
        difficulty: "Easy",
        options: ["1.8 × 10¹⁷ J", "6.0 × 10⁸ J", "9.0 × 10¹⁶ J", "3.6 × 10¹⁷ J"],
        correctAnswer: "1.8 × 10¹⁷ J",
        explanation: "E = 2 × 9×10¹⁶ = 1.8 × 10¹⁷ J.",
      },
    ],
    realWorldApplication: "Nuclear power plants.",
  },

  // ==========================================
  // CHEMISTRY - TOPICS & FORMULAS
  // ==========================================
  {
    id: "moles-mass-molar",
    title: "Moles, Mass and Molar Mass",
    category: "Chemistry",
    subject: "Chemistry",
    level: "JHS",
    topic: "Mole Concept",
    summary: "Relates chemical amount in moles to mass and molar mass.",
    formulaDisplay: "Moles n = Mass m / Molar Mass M",
    description: "Number of moles n equals mass m divided by molar mass M.",
    meaningOfSymbols: [{ symbol: "n", meaning: "Moles", unit: "mol" }],
    units: "moles (mol)",
    whenToUse: ["Converting sample mass into moles."],
    stepByStepGuide: ["n = m / M"],
    workedExamples: [
      {
        title: "Moles of Water",
        subject: "Chemistry",
        level: "JHS",
        topic: "Mole Concept",
        difficulty: "Easy",
        problem: "Moles in 36g of water (H₂O, M = 18 g/mol).",
        solutionSteps: ["n = 36 / 18 = 2 mol"],
        finalAnswer: "2 mol",
      },
    ],
    practiceQuestions: [
      {
        id: "q-mol-1",
        question: "Grams in 0.5 moles of NaCl (Molar mass = 58.5 g/mol)?",
        subject: "Chemistry",
        level: "JHS",
        topic: "Mole Concept",
        difficulty: "Easy",
        options: ["29.25 g", "117 g", "58.5 g", "14.62 g"],
        correctAnswer: "29.25 g",
        explanation: "m = 0.5 × 58.5 = 29.25 g.",
      },
    ],
    realWorldApplication: "Pharmaceutical drug formulation.",
  },

  {
    id: "molarity-concentration",
    title: "Molarity & Solution Concentration",
    category: "Chemistry",
    subject: "Chemistry",
    level: "SHS",
    topic: "Concentration",
    summary: "Calculates molar concentration in solution volume.",
    formulaDisplay: "Concentration C = Moles n / Volume V (dm³)",
    description: "Molarity C equals moles of solute n divided by solution volume V.",
    meaningOfSymbols: [{ symbol: "C", meaning: "Concentration" }],
    units: "mol/dm³ (M)",
    whenToUse: ["Preparing titration solutions."],
    stepByStepGuide: ["C = n / V"],
    workedExamples: [
      {
        title: "Molarity",
        subject: "Chemistry",
        level: "SHS",
        topic: "Concentration",
        difficulty: "Easy",
        problem: "Molarity when 0.1 mol is in 0.5 dm³ solution.",
        solutionSteps: ["C = 0.1 / 0.5 = 0.2 mol/dm³"],
        finalAnswer: "0.2 M",
      },
    ],
    practiceQuestions: [
      {
        id: "q-conc-1",
        question: "Volume required for 0.5 mol/dm³ solution using 2.0 moles solute?",
        subject: "Chemistry",
        level: "SHS",
        topic: "Concentration",
        difficulty: "Easy",
        options: ["4.0 dm³", "1.0 dm³", "2.5 dm³", "0.25 dm³"],
        correctAnswer: "4.0 dm³",
        explanation: "V = 2.0 / 0.5 = 4.0 dm³.",
      },
    ],
    realWorldApplication: "Water treatment dosing.",
  },

  // ==========================================
  // ICT / COMPUTING - TOPICS & FORMULAS
  // ==========================================
  {
    id: "data-storage-units-jhs",
    title: "Data Storage Units & Capacity Conversion",
    category: "ICT & Computer Science",
    subject: "ICT / Computing",
    level: "JHS",
    topic: "Bits and Bytes",
    summary: "Converts data capacity across bits, Bytes, KB, MB, and GB.",
    formulaDisplay: "1 Byte = 8 bits  |  1 KB = 1024 Bytes  |  1 MB = 1024 KB",
    description: "Standard binary computing conversion ratios.",
    meaningOfSymbols: [{ symbol: "Byte", meaning: "8 bits" }],
    units: "bits, Bytes, KB, MB",
    whenToUse: ["Calculating storage required for files."],
    stepByStepGuide: ["Multiply by 8 to convert Bytes to bits."],
    workedExamples: [
      {
        title: "Bytes to Bits",
        subject: "ICT / Computing",
        level: "JHS",
        topic: "Bits and Bytes",
        difficulty: "Easy",
        problem: "Bits in 4 KB text document.",
        solutionSteps: ["4 × 1024 × 8 = 32,768 bits"],
        finalAnswer: "32,768 bits",
      },
    ],
    practiceQuestions: [
      {
        id: "q-ict-bytes-1",
        question: "Bytes in 1 Kilobyte (KB)?",
        subject: "ICT / Computing",
        level: "JHS",
        topic: "Bits and Bytes",
        difficulty: "Easy",
        options: ["1024 Bytes", "1000 Bytes", "8000 Bytes", "512 Bytes"],
        correctAnswer: "1024 Bytes",
        explanation: "1 KB = 1024 Bytes.",
      },
    ],
    realWorldApplication: "Smartphone file storage capacity.",
  },

  {
    id: "data-transfer-rate",
    title: "Data Transfer Rate & Download Time",
    category: "ICT & Computer Science",
    subject: "ICT / Computing",
    level: "JHS",
    topic: "Data Transfer",
    summary: "Calculates download time based on file size and network speed.",
    formulaDisplay: "Time (s) = File Size (Bits) / Network Speed (Bits/sec)",
    description: "Computes transfer duration from file size and bandwidth speed.",
    meaningOfSymbols: [{ symbol: "Time", meaning: "Download duration in seconds" }],
    units: "Seconds (s)",
    whenToUse: ["Estimating software download times."],
    stepByStepGuide: ["Convert MB to Mb (×8)", "Divide Mb by Mbps"],
    variables: [
      { symbol: "fileMB", name: "fileMB", defaultValue: 50 },
      { symbol: "speedMbps", name: "speedMbps", defaultValue: 10 },
    ],
    targetVariable: "Time",
    calculate: (inputs) => {
      const fileMB = inputs.fileMB ?? 50;
      const speedMbps = inputs.speedMbps ?? 10;
      const time = (fileMB * 8 * 1024 * 1024) / (speedMbps * 1000 * 1000);
      return { result: parseFloat(time.toFixed(2)), unit: "seconds", steps: [`Time = (${fileMB} × 8 × 1024 × 1024) / (${speedMbps} × 1000 × 1000) = ${time.toFixed(2)}s`] };
    },
    workedExamples: [
      {
        title: "Video Download Time",
        subject: "ICT / Computing",
        level: "JHS",
        topic: "Data Transfer",
        difficulty: "Easy",
        problem: "How long to download 50 MB file at 10 Mbps?",
        solutionSteps: ["50 MB × 8 = 400 Mb", "400 / 10 = 40 seconds"],
        finalAnswer: "40 seconds",
      },
    ],
    practiceQuestions: [
      {
        id: "q-ict-1",
        question: "Bandwidth 20 Mbps, how long for 100 MB file?",
        subject: "ICT / Computing",
        level: "JHS",
        topic: "Data Transfer",
        difficulty: "Easy",
        options: ["40 seconds", "5 seconds", "20 seconds", "80 seconds"],
        correctAnswer: "40 seconds",
        explanation: "100 MB × 8 / 20 = 40 seconds.",
      },
    ],
    realWorldApplication: "Cloud server data backup planning.",
  },

  // ==========================================
  // STATISTICS & PROBABILITY - TOPICS & FORMULAS
  // ==========================================
  {
    id: "mean-standard-deviation",
    title: "Arithmetic Mean & Variance",
    category: "Statistics & Probability",
    subject: "Statistics & Probability",
    level: "JHS",
    topic: "Mean",
    summary: "Calculates average central tendency and sample variance dispersion.",
    formulaDisplay: "Mean x̄ = (Σx) / N  |  Variance σ² = Σ(x - x̄)² / N",
    description: "Calculates arithmetic mean average by dividing sum by count N.",
    meaningOfSymbols: [{ symbol: "x̄", meaning: "Arithmetic Mean" }],
    units: "Sample data units",
    whenToUse: ["Summarizing student test score performance."],
    stepByStepGuide: ["Sum values Σx", "Divide by total count N"],
    workedExamples: [
      {
        title: "Mean Score",
        subject: "Statistics & Probability",
        level: "JHS",
        topic: "Mean",
        difficulty: "Easy",
        problem: "Find mean of 60, 70, 80, 90, 100.",
        solutionSteps: ["Sum = 400", "400 / 5 = 80"],
        finalAnswer: "80",
      },
    ],
    practiceQuestions: [
      {
        id: "q-stat-1",
        question: "If mean of 4 numbers is 15, what is their sum?",
        subject: "Statistics & Probability",
        level: "JHS",
        topic: "Mean",
        difficulty: "Easy",
        options: ["60", "30", "45", "15"],
        correctAnswer: "60",
        explanation: "15 × 4 = 60.",
      },
    ],
    realWorldApplication: "Manufacturing quality control inspection averages.",
  },

  {
    id: "permutations-combinations-shs",
    title: "Permutations & Combinations",
    category: "Statistics & Probability",
    subject: "Statistics & Probability",
    level: "SHS",
    topic: "Permutations",
    summary: "Calculates arrangements (order matters) and selections (order ignores).",
    formulaDisplay: "nPr = n! / (n - r)!  |  nCr = n! / [r! (n - r)!]",
    description: "Computes distinct ordered arrangements nPr or unordered combination selections nCr.",
    meaningOfSymbols: [{ symbol: "n", meaning: "Total items" }, { symbol: "r", meaning: "Items chosen" }],
    units: "Count ways",
    whenToUse: ["Calculating committee selection or password options."],
    stepByStepGuide: ["Permutations: nPr = n! / (n - r)!", "Combinations: nCr = n! / [r!(n - r)!]"],
    workedExamples: [
      {
        title: "Committee Selection",
        subject: "Statistics & Probability",
        level: "SHS",
        topic: "Permutations",
        difficulty: "Easy",
        problem: "Ways to choose 2 representatives from 5 candidates.",
        solutionSteps: ["5C2 = 5! / (2! × 3!) = 10 ways"],
        finalAnswer: "10 ways",
      },
    ],
    practiceQuestions: [
      {
        id: "q-perm-1",
        question: "Ways 3 students can line up for a photograph?",
        subject: "Statistics & Probability",
        level: "SHS",
        topic: "Permutations",
        difficulty: "Easy",
        options: ["6", "3", "9", "1"],
        correctAnswer: "6",
        explanation: "3! = 6 ways.",
      },
    ],
    realWorldApplication: "Lottery combination odds.",
  },

  // ==========================================
  // ENGLISH LANGUAGE - TOPICS & FORMULAS
  // ==========================================
  {
    id: "waec-formal-letter-framework",
    title: "WAEC Formal Letter Framework & Layout Structure",
    category: "English & Essay Guidance",
    subject: "English Language",
    level: "JHS",
    topic: "Essay Structures",
    summary: "Standard 2-address layout, formal salutation, title, body, and subscription rules.",
    formulaDisplay: "[Sender Addr + Date] -> [Recipient Addr] -> [Dear Sir,] -> [UPPERCASE TITLE] -> [Body] -> [Yours faithfully,]",
    description: "Complete formal letter blueprint required by examination rubrics.",
    isNonMathMethod: true,
    whenToUse: ["Writing official letters to directors or editors."],
    stepByStepGuide: [
      "Step 1: Sender address top-right with date.",
      "Step 2: Recipient address left margin.",
      "Step 3: Salutation ('Dear Sir,').",
      "Step 4: Title in UPPERCASE.",
      "Step 5: Body paragraphs.",
      "Step 6: Subscription ('Yours faithfully,').",
    ],
    structuredGuide: {
      overview: "Formal letters require strict layout compliance.",
      keyRules: ["Include TWO addresses.", "Salutation must be formal.", "Subscription MUST be 'Yours faithfully,'."],
      frameworkSteps: ["Paragraph 1: Purpose", "Paragraph 2: Point 1", "Paragraph 3: Point 2", "Paragraph 4: Conclusion"],
      sampleAnswer: "Dear Sir,\n\nAN APPEAL FOR COMPUTER LAB FACILITIES...",
    },
    workedExamples: [
      {
        title: "Formal Letter Outline",
        subject: "English Language",
        level: "JHS",
        topic: "Essay Structures",
        difficulty: "Easy",
        problem: "Draft outline for formal letter.",
        solutionSteps: ["Sender Address", "Recipient Address", "Dear Sir,", "TITLE", "Body", "Yours faithfully,"],
        finalAnswer: "Compliant Formal Letter Outline",
      },
    ],
    practiceQuestions: [
      {
        id: "q-eng-1",
        question: "Correct subscription for formal letter starting with 'Dear Sir,'?",
        subject: "English Language",
        level: "JHS",
        topic: "Essay Structures",
        difficulty: "Easy",
        options: ["Yours faithfully,", "Yours sincerely,", "Your's faithfully,", "Yours Faithfully,"],
        correctAnswer: "Yours faithfully,",
        explanation: "'Yours faithfully,' with capital Y, lowercase f, and comma is mandatory.",
      },
    ],
    realWorldApplication: "Official government petitions.",
  },

  // ==========================================
  // SOCIAL STUDIES & GENERAL STUDIES
  // ==========================================
  {
    id: "conflict-resolution-framework",
    title: "Conflict Resolution & Negotiation Method",
    category: "Social Studies",
    subject: "Social Studies",
    level: "JHS",
    topic: "Governance & Social Cohesion",
    summary: "Structured steps for resolving social and chieftaincy disputes.",
    formulaDisplay: "Identify Cause -> Mediation -> Dialogue -> Agreement",
    description: "Standard Social Studies analytical framework for peacebuilding.",
    isNonMathMethod: true,
    whenToUse: ["Analyzing dispute resolution mechanisms."],
    stepByStepGuide: [
      "Fact-finding root cause.",
      "Selection of neutral mediators.",
      "Open dialogue.",
      "Drafting binding agreement.",
    ],
    structuredGuide: {
      overview: "Conflict resolution in Social Studies emphasizes peaceful mechanisms.",
      keyRules: ["Distinguish root causes.", "Highlight non-violent resolution."],
      frameworkSteps: ["Step 1: Fact-Finding", "Step 2: Mediation", "Step 3: Compromise", "Step 4: Implementation"],
      sampleAnswer: "To resolve a boundary dispute between communities...",
    },
    workedExamples: [
      {
        title: "Chieftaincy Resolution Strategy",
        subject: "Social Studies",
        level: "JHS",
        topic: "Governance & Social Cohesion",
        difficulty: "Easy",
        problem: "Measures to resolve community land dispute.",
        solutionSteps: ["Fact-finding survey", "ADR dialogue", "Consensus boundary demarcation"],
        finalAnswer: "3-point Strategy",
      },
    ],
    practiceQuestions: [
      {
        id: "q-soc-1",
        question: "Statutory body in Ghana responsible for national peace building?",
        subject: "Social Studies",
        level: "JHS",
        topic: "Governance & Social Cohesion",
        difficulty: "Easy",
        options: ["National Peace Council", "Electoral Commission", "National Youth Authority", "CHRAG"],
        correctAnswer: "National Peace Council",
        explanation: "National Peace Council facilitates peace.",
      },
    ],
    realWorldApplication: "Community chieftaincy dispute settlement.",
  },
];
