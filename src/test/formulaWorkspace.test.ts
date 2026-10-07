import { describe, it, expect } from "vitest";
import {
  FORMULAS_DATA,
  DEFAULT_FORMULA_CATEGORIES,
  DEFAULT_SUBJECTS,
  getAllFormulas,
  saveCustomFormula,
  deleteCustomFormula,
  saveCustomCategory,
  getStoredCategories,
  filterFormulas,
  isFormulaMatchingFilter,
  type FormulaItem,
} from "../lib/formulaData";

describe("Formula Workspace & Academic Solvers Test Suite", () => {
  it("populates formula dataset covering required academic categories, subjects, and levels", () => {
    const formulas = getAllFormulas();
    expect(formulas.length).toBeGreaterThanOrEqual(15);
    expect(DEFAULT_FORMULA_CATEGORIES.length).toBeGreaterThanOrEqual(8);
    expect(DEFAULT_SUBJECTS.length).toBeGreaterThanOrEqual(7);

    const categoriesInDataset = new Set(formulas.map((f) => f.category));
    expect(categoriesInDataset.has("Mathematics")).toBe(true);
    expect(categoriesInDataset.has("Physics")).toBe(true);
    expect(categoriesInDataset.has("Chemistry")).toBe(true);
    expect(categoriesInDataset.has("English & Essay Guidance")).toBe(true);
    expect(categoriesInDataset.has("Social Studies")).toBe(true);
    expect(categoriesInDataset.has("ICT & Computer Science")).toBe(true);
  });

  // TEST SCENARIOS REQUIRED BY TASK SPECIFICATION
  it("TEST 1: Select Physics + JHS -> Returns ONLY JHS Physics content and NO SHS or ICT content", () => {
    const all = getAllFormulas();
    const result = filterFormulas(all, { subject: "Physics", level: "JHS" });

    expect(result.length).toBeGreaterThan(0);
    result.forEach((item) => {
      // Must be Physics
      const isPhysics = item.subject === "Physics" || item.applicableSubjects?.includes("Physics");
      expect(isPhysics).toBe(true);

      // Must be JHS or Both
      const isJhs = item.level === "JHS" || item.level === "Both" || item.applicableLevels?.includes("JHS");
      expect(isJhs).toBe(true);

      // Must NOT be ICT, Chemistry, or pure SHS
      expect(item.subject).not.toBe("ICT / Computing");
      expect(item.subject).not.toBe("Chemistry");
      if (item.level !== "Both") {
        expect(item.level).not.toBe("SHS");
      }
    });

    // Ensure worked examples in filtered items belong to Physics + JHS
    result.forEach((item) => {
      item.workedExamples.forEach((ex) => {
        expect(ex.problem.toLowerCase()).not.toContain("kilobyte");
        expect(ex.problem.toLowerCase()).not.toContain("molar mass");
      });
    });
  });

  it("TEST 2: Select Physics + SHS -> Returns ONLY SHS Physics content and NO JHS-only or ICT content", () => {
    const all = getAllFormulas();
    const result = filterFormulas(all, { subject: "Physics", level: "SHS" });

    expect(result.length).toBeGreaterThan(0);
    result.forEach((item) => {
      const isPhysics = item.subject === "Physics" || item.applicableSubjects?.includes("Physics");
      expect(isPhysics).toBe(true);

      const isShs = item.level === "SHS" || item.level === "Both" || item.applicableLevels?.includes("SHS");
      expect(isShs).toBe(true);

      expect(item.subject).not.toBe("ICT / Computing");
      if (item.level !== "Both") {
        expect(item.level).not.toBe("JHS");
      }
    });
  });

  it("TEST 3: Select ICT + JHS -> Returns ONLY JHS ICT/Computing content", () => {
    const all = getAllFormulas();
    const result = filterFormulas(all, { subject: "ICT / Computing", level: "JHS" });

    expect(result.length).toBeGreaterThan(0);
    result.forEach((item) => {
      const isIct = item.subject === "ICT / Computing" || item.applicableSubjects?.includes("ICT / Computing");
      expect(isIct).toBe(true);

      const isJhs = item.level === "JHS" || item.level === "Both" || item.applicableLevels?.includes("JHS");
      expect(isJhs).toBe(true);

      expect(item.subject).not.toBe("Physics");
      expect(item.subject).not.toBe("Mathematics");
    });
  });

  it("TEST 4: Select Mathematics + JHS -> Returns ONLY JHS Mathematics content", () => {
    const all = getAllFormulas();
    const result = filterFormulas(all, { subject: "Mathematics", level: "JHS" });

    expect(result.length).toBeGreaterThan(0);
    result.forEach((item) => {
      const isMath = item.subject === "Mathematics" || item.applicableSubjects?.includes("Mathematics");
      expect(isMath).toBe(true);

      const isJhs = item.level === "JHS" || item.level === "Both" || item.applicableLevels?.includes("JHS");
      expect(isJhs).toBe(true);

      expect(item.subject).not.toBe("Physics");
    });
  });

  it("TEST 5: Select Mathematics + SHS -> Returns ONLY SHS Mathematics content", () => {
    const all = getAllFormulas();
    const result = filterFormulas(all, { subject: "Mathematics", level: "SHS" });

    expect(result.length).toBeGreaterThan(0);
    result.forEach((item) => {
      const isMath = item.subject === "Mathematics" || item.applicableSubjects?.includes("Mathematics");
      expect(isMath).toBe(true);

      const isShs = item.level === "SHS" || item.level === "Both" || item.applicableLevels?.includes("SHS");
      expect(isShs).toBe(true);
    });
  });

  it("TEST 6: Select Physics + JHS + Specific Topic -> Returns ONLY that topic's JHS Physics content", () => {
    const all = getAllFormulas();
    const result = filterFormulas(all, { subject: "Physics", level: "JHS", topic: "Measurement & Matter" });

    expect(result.length).toBeGreaterThan(0);
    result.forEach((item) => {
      expect(item.subject).toBe("Physics");
      expect(item.topic).toBe("Measurement & Matter");
      expect(item.level).toBe("JHS");
    });
  });

  it("TEST 7: Generate practice questions while inside Physics + JHS -> Question generator receives exact constraints", () => {
    const all = getAllFormulas();
    const physicsJhsItems = filterFormulas(all, { subject: "Physics", level: "JHS" });
    const density = physicsJhsItems.find((f) => f.id === "density-jhs-physics");

    expect(density).toBeDefined();
    expect(density?.generateDynamicPractice).toBeDefined();

    const generated = density!.generateDynamicPractice!("Easy");
    expect(generated.question).toContain("density");
    expect(generated.subject).toBe("Physics");
    expect(generated.level).toBe("JHS");
    expect(generated.correctAnswer).toContain("g/cm³");
    expect(generated.question.toLowerCase()).not.toContain("kilobyte");
  });

  it("verifies strict search filtering within selected Subject + Level context", () => {
    const all = getAllFormulas();
    // Searching for 'Ohm' inside Physics + JHS returns Ohm's Law JHS
    const searchInContext = filterFormulas(all, {
      subject: "Physics",
      level: "JHS",
      searchQuery: "Ohm",
    });

    expect(searchInContext.length).toBeGreaterThan(0);
    searchInContext.forEach((f) => {
      expect(f.subject).toBe("Physics");
    });

    // Searching for 'Kilobyte' (ICT content) inside Physics + JHS returns empty list (no leakage)
    const leakingSearch = filterFormulas(all, {
      subject: "Physics",
      level: "JHS",
      searchQuery: "Kilobyte",
    });

    expect(leakingSearch.length).toBe(0);
  });

  it("verifies that Adesua Principles are explicitly associated with applicable subjects and levels", () => {
    const all = getAllFormulas();
    const adesua = all.find((f) => f.id === "the-adesua-principle");

    expect(adesua).toBeDefined();
    expect(adesua?.applicableSubjects).toContain("Physics");
    expect(adesua?.applicableSubjects).toContain("Mathematics");
    expect(adesua?.applicableSubjects).toContain("ICT / Computing");

    // When filtered by Physics + JHS, Adesua Principle appears because it is explicitly associated
    const filteredPhysicsJhs = filterFormulas(all, { subject: "Physics", level: "JHS" });
    expect(filteredPhysicsJhs.some((f) => f.id === "the-adesua-principle")).toBe(true);
  });

  it("verifies mathematical foundation progression (BODMAS -> Fractions -> Percentages -> Indices -> Equations -> Quadratic)", () => {
    const formulas = getAllFormulas();
    const bodmas = formulas.find((f) => f.id === "bodmas-order-of-operations");
    const fractions = formulas.find((f) => f.id === "fractions-addition");
    const percentage = formulas.find((f) => f.id === "percentage-change");
    const linear = formulas.find((f) => f.id === "linear-equation-solver");
    const quadJhs = formulas.find((f) => f.id === "quadratic-formula-jhs");
    const quadShs = formulas.find((f) => f.id === "quadratic-formula");

    expect(bodmas).toBeDefined();
    expect(fractions?.prerequisiteIds).toContain("bodmas-order-of-operations");
    expect(percentage?.prerequisiteIds).toContain("fractions-addition");
    expect(linear?.prerequisiteIds).toContain("bodmas-order-of-operations");
    expect(quadJhs?.prerequisiteIds).toContain("linear-equation-solver");
    expect(quadShs?.prerequisiteIds).toContain("quadratic-formula-jhs");
  });

  it("supports non-mathematical structured methods (English Formal Letter & Social Studies Conflict Resolution)", () => {
    const formalLetter = getAllFormulas().find((f) => f.id === "waec-formal-letter-framework");
    const conflict = getAllFormulas().find((f) => f.id === "conflict-resolution-framework");

    expect(formalLetter?.isNonMathMethod).toBe(true);
    expect(formalLetter?.structuredGuide?.keyRules.length).toBeGreaterThan(0);
    expect(conflict?.isNonMathMethod).toBe(true);
    expect(conflict?.structuredGuide?.frameworkSteps.length).toBeGreaterThan(0);
  });

  it("allows administrators to save custom categories and formulas dynamically with mandatory subject/level metadata", () => {
    const customCatName = "Advanced Calculus & Real Analysis";
    const updatedCategories = saveCustomCategory(customCatName);
    expect(updatedCategories).toContain(customCatName);

    const customFormula: FormulaItem = {
      id: "test-custom-calculus-derivative",
      title: "Power Rule for Derivatives",
      category: customCatName,
      subject: "Mathematics",
      level: "Tertiary",
      topic: "Differential Calculus",
      summary: "Differentiates power functions xⁿ.",
      formulaDisplay: "d/dx(xⁿ) = n·xⁿ⁻¹",
      description: "Calculates instantaneous rate of change for polynomial terms.",
      meaningOfSymbols: [{ symbol: "n", meaning: "Exponent power" }],
      units: "Rate of change units",
      whenToUse: ["Finding velocity from position function"],
      conditions: ["n is any real exponent"],
      stepByStepGuide: ["Step 1: Multiply term by exponent n.", "Step 2: Subtract 1 from exponent."],
      workedExamples: [{ title: "Ex 1", difficulty: "Easy", problem: "Derivative of x³", solutionSteps: ["3x³⁻¹ = 3x²"], finalAnswer: "3x²" }],
      practiceQuestions: [{ id: "q-calc-1", question: "What is d/dx(x⁴)?", difficulty: "Easy", options: ["4x³", "3x⁴", "x³", "4x⁴"], correctAnswer: "4x³", explanation: "4 * x^(4-1) = 4x³." }],
      realWorldApplication: "Physics trajectory velocity and economic marginal cost calculation.",
      status: "published",
    };

    saveCustomFormula(customFormula);

    const all = getAllFormulas();
    const found = all.find((f) => f.id === "test-custom-calculus-derivative");
    expect(found).toBeDefined();
    expect(found?.title).toBe("Power Rule for Derivatives");
    expect(found?.subject).toBe("Mathematics");
    expect(found?.level).toBe("Tertiary");

    // Clean up test custom formula
    deleteCustomFormula("test-custom-calculus-derivative");
    const afterDelete = getAllFormulas();
    expect(afterDelete.some((f) => f.id === "test-custom-calculus-derivative")).toBe(false);
  });

  it("calculates Quadratic Formula roots accurately in real time", () => {
    const quad = FORMULAS_DATA.find((f) => f.id === "quadratic-formula");
    expect(quad).toBeDefined();
    expect(quad?.calculate).toBeDefined();

    const res = quad!.calculate!({ a: 1, b: -5, c: 6 });
    expect(res.result).toBe(3);
    expect(res.steps.length).toBeGreaterThan(2);
  });

  it("calculates Pythagorean theorem hypotenuse accurately", () => {
    const pyth = FORMULAS_DATA.find((f) => f.id === "pythagorean-theorem");
    expect(pyth).toBeDefined();

    const res = pyth!.calculate!({ a: 3, b: 4 });
    expect(res.result).toBe(5);
  });

  it("calculates Simple Interest accurately in real time", () => {
    const si = FORMULAS_DATA.find((f) => f.id === "simple-interest");
    expect(si).toBeDefined();

    const res = si!.calculate!({ P: 1000, R: 12, T: 2 });
    expect(res.result).toBe(240);
  });

  it("calculates Ohm's Law potential difference accurately", () => {
    const ohm = FORMULAS_DATA.find((f) => f.id === "ohms-law");
    expect(ohm).toBeDefined();

    const res = ohm!.calculate!({ I: 4, R: 15 });
    expect(res.result).toBe(60);
  });

  it("calculates Mass-Energy Equivalence accurately", () => {
    const me = FORMULAS_DATA.find((f) => f.id === "eistein-mass-energy");
    expect(me).toBeDefined();

    const res = me!.calculate!({ m: 1, c: 300000000 });
    expect(res.result).toBe(90000000000000000);
  });

  it("calculates Data Transfer Download Time accurately", () => {
    const dt = FORMULAS_DATA.find((f) => f.id === "data-transfer-rate");
    expect(dt).toBeDefined();

    const res = dt!.calculate!({ fileMB: 50, speedMbps: 10 });
    expect(res.result).toBe(41.94);
  });

  it("verifies The Adesua Principle canonical formula, variable definitions, and solver accuracy", () => {
    const formulas = getAllFormulas();
    const adesua = formulas.find((f) => f.id === "the-adesua-principle");

    expect(adesua).toBeDefined();
    expect(adesua?.category).toBe("Adesua Principles");
    expect(adesua?.formulaDisplay).toContain("L = ⁴√(K × U × A × R)");
    expect(DEFAULT_FORMULA_CATEGORIES).toContain("Adesua Principles");

    const res = adesua!.calculate!({ K: 0.8, U: 0.7, A: 0.6, R: 0.9 });
    expect(res.result).toBeCloseTo(74.18, 1);
    expect(res.unit).toBe("%");

    const resPct = adesua!.calculate!({ K: 90, U: 80, A: 70, R: 60 });
    expect(resPct.result).toBeCloseTo(74.18, 1);

    expect(adesua?.principleDetail).toBeDefined();
    expect(adesua?.principleDetail?.mathematicalExplanation?.fourthRoots).toContain("⁴√x");
    expect(adesua?.principleDetail?.practicalScenarios?.length).toBeGreaterThanOrEqual(4);
  });
});
