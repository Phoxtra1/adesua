import { describe, it, expect } from "vitest";

if (typeof localStorage === "undefined") {
  const mockStorage = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (key: string) => mockStorage.get(key) || null,
    setItem: (key: string, val: string) => mockStorage.set(key, String(val)),
    removeItem: (key: string) => mockStorage.delete(key),
    clear: () => mockStorage.clear(),
  };
}

import {
  FORMULAS_DATA,
  DEFAULT_FORMULA_CATEGORIES,
  DEFAULT_SUBJECTS,
  getAllFormulas,
  saveCustomFormula,
  deleteCustomFormula,
  saveCustomCategory,
  getStoredCategories,
  deleteStoredCategory,
  saveCustomSubject,
  getStoredSubjects,
  deleteStoredSubject,
  filterFormulas,
  isFormulaMatchingFilter,
  type FormulaItem,
} from "@/lib/formulaData";
import { FEATURE_TIER, PLANS } from "@/lib/pricing";
import { listPromotions, evaluateDiscount } from "@/lib/discount";
import { getQuote } from "@/lib/paystack";
import { analyticsService } from "@/services/analyticsService";
import { useApp } from "@/lib/store";

describe("Adesua Formula System - Strict Refinement & Hierarchy Test Suite", () => {
  it("verifies Adesua Principle strict location (Subject = Mathematics, Topic = Holistic Learning and Progression)", () => {
    // Adesua Principle must NOT be a subject
    expect(DEFAULT_SUBJECTS).not.toContain("Adesua Principles");
    expect(DEFAULT_SUBJECTS).not.toContain("Adesua Principle");

    const formulas = getAllFormulas();
    const adesua = formulas.find((f) => f.id === "the-adesua-principle");

    expect(adesua).toBeDefined();
    expect(adesua?.subject).toBe("Mathematics");
    expect(adesua?.topic).toBe("Holistic Learning and Progression");
    expect(adesua?.title).toBe("The Adesua Principle");

    // Must NOT contain "Framework" in topic name
    expect(adesua?.topic).not.toContain("Framework");

    // Canonical formula calculation check: L = (K * U * A * R)^(1/4)
    const res = adesua!.calculate!({ K: 0.8, U: 0.7, A: 0.6, R: 0.9 });
    expect(res.result).toBeCloseTo(74.18, 1);
    expect(res.unit).toBe("%");
  });

  it("verifies Adesua Principle does NOT appear in Physics, Chemistry, ICT, English, Social Studies, or Statistics", () => {
    const all = getAllFormulas();

    const physicsResult = filterFormulas(all, { subject: "Physics", level: "JHS" });
    expect(physicsResult.some((f) => f.id === "the-adesua-principle")).toBe(false);
    expect(physicsResult.some((f) => f.topic === "Holistic Learning and Progression")).toBe(false);

    const chemResult = filterFormulas(all, { subject: "Chemistry", level: "SHS" });
    expect(chemResult.some((f) => f.id === "the-adesua-principle")).toBe(false);

    const ictResult = filterFormulas(all, { subject: "ICT / Computing", level: "JHS" });
    expect(ictResult.some((f) => f.id === "the-adesua-principle")).toBe(false);

    const englishResult = filterFormulas(all, { subject: "English Language", level: "JHS" });
    expect(englishResult.some((f) => f.id === "the-adesua-principle")).toBe(false);

    const statResult = filterFormulas(all, { subject: "Statistics & Probability", level: "JHS" });
    expect(statResult.some((f) => f.id === "the-adesua-principle")).toBe(false);
  });

  it("verifies Mathematics + JHS + Holistic Learning and Progression -> Adesua Principle opens correctly", () => {
    const all = getAllFormulas();
    const mathAdesua = filterFormulas(all, {
      subject: "Mathematics",
      level: "JHS",
      topic: "Holistic Learning and Progression",
    });

    expect(mathAdesua.length).toBeGreaterThan(0);
    expect(mathAdesua[0].id).toBe("the-adesua-principle");
    expect(mathAdesua[0].title).toBe("The Adesua Principle");
  });

  it("TEST 1: Select Mathematics + JHS -> Returns ONLY JHS Mathematics content", () => {
    const all = getAllFormulas();
    const result = filterFormulas(all, { subject: "Mathematics", level: "JHS" });

    expect(result.length).toBeGreaterThan(0);
    result.forEach((item) => {
      expect(item.subject).toBe("Mathematics");
      const isJhs = item.level === "JHS" || item.level === "Both";
      expect(isJhs).toBe(true);
      expect(item.subject).not.toBe("Physics");
      expect(item.subject).not.toBe("ICT / Computing");
    });
  });

  it("TEST 2: Select Mathematics + SHS -> Returns ONLY SHS Mathematics content", () => {
    const all = getAllFormulas();
    const result = filterFormulas(all, { subject: "Mathematics", level: "SHS" });

    expect(result.length).toBeGreaterThan(0);
    result.forEach((item) => {
      expect(item.subject).toBe("Mathematics");
      const isShs = item.level === "SHS" || item.level === "Both";
      expect(isShs).toBe(true);
    });
  });

  it("TEST 3: Select Physics + JHS -> Returns ONLY JHS Physics content (NO Adesua Principle, NO ICT)", () => {
    const all = getAllFormulas();
    const result = filterFormulas(all, { subject: "Physics", level: "JHS" });

    expect(result.length).toBeGreaterThan(0);
    result.forEach((item) => {
      expect(item.subject).toBe("Physics");
      const isJhs = item.level === "JHS" || item.level === "Both";
      expect(isJhs).toBe(true);

      expect(item.id).not.toBe("the-adesua-principle");
      expect(item.topic).not.toBe("Holistic Learning and Progression");
      expect(item.subject).not.toBe("ICT / Computing");
      if (item.level !== "Both") {
        expect(item.level).not.toBe("SHS");
      }
    });
  });

  it("TEST 4: Select Physics + SHS -> Returns ONLY SHS Physics content", () => {
    const all = getAllFormulas();
    const result = filterFormulas(all, { subject: "Physics", level: "SHS" });

    expect(result.length).toBeGreaterThan(0);
    result.forEach((item) => {
      expect(item.subject).toBe("Physics");
      const isShs = item.level === "SHS" || item.level === "Both";
      expect(isShs).toBe(true);
      expect(item.subject).not.toBe("ICT / Computing");
    });
  });

  it("TEST 5: Select Chemistry + JHS -> Returns ONLY JHS Chemistry content", () => {
    const all = getAllFormulas();
    const result = filterFormulas(all, { subject: "Chemistry", level: "JHS" });

    expect(result.length).toBeGreaterThan(0);
    result.forEach((item) => {
      expect(item.subject).toBe("Chemistry");
      const isJhs = item.level === "JHS" || item.level === "Both";
      expect(isJhs).toBe(true);
    });
  });

  it("TEST 6: Select Chemistry + SHS -> Returns ONLY SHS Chemistry content", () => {
    const all = getAllFormulas();
    const result = filterFormulas(all, { subject: "Chemistry", level: "SHS" });

    expect(result.length).toBeGreaterThan(0);
    result.forEach((item) => {
      expect(item.subject).toBe("Chemistry");
      const isShs = item.level === "SHS" || item.level === "Both";
      expect(isShs).toBe(true);
    });
  });

  it("TEST 7: Select ICT / Computing + JHS -> Returns ONLY JHS ICT / Computing content", () => {
    const all = getAllFormulas();
    const result = filterFormulas(all, { subject: "ICT / Computing", level: "JHS" });

    expect(result.length).toBeGreaterThan(0);
    result.forEach((item) => {
      expect(item.subject).toBe("ICT / Computing");
      const isJhs = item.level === "JHS" || item.level === "Both";
      expect(isJhs).toBe(true);
      expect(item.subject).not.toBe("Physics");
    });
  });

  it("TEST 8: Select Statistics & Probability + JHS & SHS -> Returns ONLY Statistics & Probability content", () => {
    const all = getAllFormulas();
    const jhsResult = filterFormulas(all, { subject: "Statistics & Probability", level: "JHS" });
    const shsResult = filterFormulas(all, { subject: "Statistics & Probability", level: "SHS" });

    expect(jhsResult.length).toBeGreaterThan(0);
    jhsResult.forEach((item) => {
      expect(item.subject).toBe("Statistics & Probability");
    });

    expect(shsResult.length).toBeGreaterThan(0);
    shsResult.forEach((item) => {
      expect(item.subject).toBe("Statistics & Probability");
    });
  });

  it("verifies mathematical foundation progression and solver accuracy", () => {
    const quad = FORMULAS_DATA.find((f) => f.id === "quadratic-formula");
    expect(quad).toBeDefined();
    const quadRes = quad!.calculate!({ a: 1, b: -5, c: 6 });
    expect(quadRes.result).toBe(3);

    const pyth = FORMULAS_DATA.find((f) => f.id === "pythagorean-theorem");
    expect(pyth).toBeDefined();
    const pythRes = pyth!.calculate!({ a: 3, b: 4 });
    expect(pythRes.result).toBe(5);

    const si = FORMULAS_DATA.find((f) => f.id === "simple-interest");
    expect(si).toBeDefined();
    const siRes = si!.calculate!({ P: 1000, R: 12, T: 2 });
    expect(siRes.result).toBe(240);

    const ohm = FORMULAS_DATA.find((f) => f.id === "ohms-law");
    expect(ohm).toBeDefined();
    const ohmRes = ohm!.calculate!({ I: 4, R: 15 });
    expect(ohmRes.result).toBe(60);

    const me = FORMULAS_DATA.find((f) => f.id === "eistein-mass-energy");
    expect(me).toBeDefined();
    const meRes = me!.calculate!({ m: 1, c: 300000000 });
    expect(meRes.result).toBe(90000000000000000);

    const dt = FORMULAS_DATA.find((f) => f.id === "data-transfer-rate");
    expect(dt).toBeDefined();
    const dtRes = dt!.calculate!({ fileMB: 50, speedMbps: 10 });
    expect(dtRes.result).toBe(41.94);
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
    const customCatName = "Elective Mathematics";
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
      realWorldApplication: "Physics trajectory velocity calculation.",
      status: "published",
    };

    saveCustomFormula(customFormula);

    const all = getAllFormulas();
    const found = all.find((f) => f.id === "test-custom-calculus-derivative");
    expect(found).toBeDefined();
    expect(found?.title).toBe("Power Rule for Derivatives");
    expect(found?.subject).toBe("Mathematics");
    expect(found?.level).toBe("Tertiary");

    deleteCustomFormula("test-custom-calculus-derivative");
    const afterDelete = getAllFormulas();
    expect(afterDelete.some((f) => f.id === "test-custom-calculus-derivative")).toBe(false);
  });

  it("verifies Formula System alignment with Growth Plan in pricing and entitlement definitions", () => {
    expect(FEATURE_TIER.formula).toBe("growth");
    expect(FEATURE_TIER.formulas).toBe("growth");

    const growthPlan = PLANS.find((p) => p.key === "growth");
    expect(growthPlan).toBeDefined();
    expect(growthPlan?.features).toContain("Adesua Formula System & Interactive Solvers");
  });

  it("verifies promotions and FX quotes persist in localStorage and work offline without price distortion", async () => {
    // Mock cached promotions and quote
    const mockPromos = [
      {
        id: "PROMO-TEST-50",
        code: "HALF50",
        title: "50% Off Special",
        product: "CAREER_DEVELOPMENT",
        is_active: true,
        discount_percent: 50,
        eligibility_type: "everyone",
        first_period_only: false,
        renewal_behavior: "normal_price",
      },
    ];
    localStorage.setItem("adesua_cached_promotions_v1", JSON.stringify(mockPromos));

    const mockQuote = {
      country: "GH",
      currency: "GHS",
      rate: 15.8,
      amount_usd: 12.99,
      amount_local: 205.25,
      plan_quotes: {
        basic: 110.45,
        growth: 205.25,
        pro: 315.85,
      },
    };
    localStorage.setItem("adesua_cached_quote_v1", JSON.stringify(mockQuote));

    // Evaluate both cached promotions and quotes in an explicitly offline browser.
    const originalOnline = navigator.onLine;
    Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
    try {
      const evalRes = await evaluateDiscount({ product: "CAREER_DEVELOPMENT", originalPrice: 12.99 });
      expect(evalRes.applicable).toBe(true);
      expect(evalRes.discountPercent).toBe(50);
      expect(evalRes.finalAmount).toBe(6.5);

      const origFetch = globalThis.fetch;
      globalThis.fetch = () => Promise.reject(new Error("Offline Network Error")) as any;
      try {
        const quoteRes = await getQuote(12.99);
        expect(quoteRes.currency).toBe("GHS");
        expect(quoteRes.rate).toBe(15.8);
        expect(quoteRes.plan_quotes.growth).toBe(205.25);
      } finally {
        globalThis.fetch = origFetch;
      }
    } finally {
      Object.defineProperty(navigator, "onLine", { configurable: true, value: originalOnline });
    }
  }, 15000);

  it("verifies analyticsService calculates Formula Engagement and real-time frequent user metrics accurately", async () => {
    const store = useApp.getState();
    await store.recordUserActivity({
      userId: "USER_SOLVER_123",
      userName: "Kofi Mensah",
      userLevel: "SHS",
      type: "formula_access",
      action: "Accessed Formula System",
      details: "Active formula: Quadratic Formula & Discriminant Analysis",
    });

    await store.recordUserActivity({
      userId: "USER_SOLVER_123",
      userName: "Kofi Mensah",
      userLevel: "SHS",
      type: "formula_access",
      action: "Accessed Formula System",
      details: "Active formula: Quadratic Formula & Discriminant Analysis",
    });

    const data = analyticsService.getAnalyticsData();
    expect(data.formulaEngagement).toBeDefined();
    expect(data.formulaEngagement.totalAccesses).toBeGreaterThanOrEqual(2);

    const user = data.formulaEngagement.frequentUsers.find((u) => u.userId === "USER_SOLVER_123");
    expect(user).toBeDefined();
    expect(user?.userName).toBe("Kofi Mensah");
    expect(user?.accessCount).toBeGreaterThanOrEqual(2);
    expect(user?.isRealtime).toBe(true);

    const topQuad = data.formulaEngagement.topFormulas.find((f) => f.title.includes("Quadratic"));
    expect(topQuad).toBeDefined();
  });

  it("verifies Agric and Agriculture are removed from Categories and Subjects, and supports manual deletion and addition", () => {
    // 1. Agric/Agriculture strictly excluded by default
    const currentCats = getStoredCategories();
    const currentSubjs = getStoredSubjects();

    expect(currentCats).not.toContain("Agric");
    expect(currentCats).not.toContain("Agriculture");

    expect(currentSubjs).not.toContain("Agric");
    expect(currentSubjs).not.toContain("Agriculture");

    // 2. Add custom subject and custom category manually
    saveCustomSubject("Custom Farm Tech");
    saveCustomCategory("Agribusiness & Farm Tech");

    expect(getStoredSubjects()).toContain("Custom Farm Tech");
    expect(getStoredCategories()).toContain("Agribusiness & Farm Tech");

    // 3. Manually delete/remove custom subject and category
    deleteStoredSubject("Custom Farm Tech");
    deleteStoredCategory("Agribusiness & Farm Tech");

    expect(getStoredSubjects()).not.toContain("Custom Farm Tech");
    expect(getStoredCategories()).not.toContain("Agribusiness & Farm Tech");

    // 4. Test deleting a standard subject/category
    saveCustomSubject("Social Studies"); // Ensure present
    deleteStoredSubject("Social Studies");
    expect(getStoredSubjects()).not.toContain("Social Studies");

    // Restore standard subject for other tests
    saveCustomSubject("Social Studies");
    expect(getStoredSubjects()).toContain("Social Studies");
  });
});
