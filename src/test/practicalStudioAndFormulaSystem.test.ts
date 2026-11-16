import { describe, it, expect, vi } from "vitest";

// These integration tests validate local task routing and teaching steps;
// keep the remote Dipa dependency deterministic for CI.
vi.mock("@/services/dipaChatService", () => ({
  askDipa: vi.fn().mockRejectedValue(new Error("Dipa is not called by deterministic practical tests")),
}));
import {
  solvePracticalTaskWithDipa,
  ensureDemonstrationSteps,
  answerPracticalQuestion,
} from "../lib/adesua-studio/dipaPracticalEngine";
import {
  interpretFormulaQuery,
  generateFormulaFollowUpResponse,
} from "../lib/formulaExplainerEngine";

describe("Practical Studio and Formula System — Integration & Dynamic Multi-Subject Verification", () => {
  describe("1. Dynamic Context-Driven Practical Studio", () => {
    it("dynamically synthesizes progressive demonstration steps for standard bearing practical", async () => {
      const solution = await solvePracticalTaskWithDipa(
        "Construct a bearing of 054 degrees from Station A to Station B at 120 km",
        "SHS"
      );

      expect(solution.taskType).toBe("bearing");
      expect(solution.demonstrationSteps).toBeDefined();
      expect(solution.demonstrationSteps!.length).toBeGreaterThanOrEqual(4);

      // Verify sequence of operations
      const steps = solution.demonstrationSteps!;
      expect(steps[0].operation).toContain("True North");
      expect(steps[1].operation).toContain("protractor");
      expect(steps[2].operation).toContain("azimuth");
      expect(steps[3].operation).toContain("Station B");

      // Verify spoken narration accompanies each step
      steps.forEach((step) => {
        expect(step.narration).toBeDefined();
        expect(step.narration.length).toBeGreaterThan(15);
      });
    });

    it("dynamically synthesizes progressive demonstration steps for unseen / open-ended practical request", async () => {
      const solution = await solvePracticalTaskWithDipa(
        "Design a solar photovoltaic system with inverter and battery storage bank",
        "SHS"
      );

      expect(solution.summary).toBeDefined();
      expect(solution.demonstrationSteps).toBeDefined();
      expect(solution.demonstrationSteps!.length).toBeGreaterThanOrEqual(4);

      const steps = solution.demonstrationSteps!;
      expect(steps[0].title).toContain("Calibration");
      expect(steps[steps.length - 1].title).toContain("Verification");

      // Verify each progressive step has distinct operations and narration
      expect(steps[0].narration).toBeDefined();
      expect(steps[steps.length - 1].narration).toBeDefined();
    });

    it("provides separate learner checklist and practical principles for hands-on practice", async () => {
      const solution = await solvePracticalTaskWithDipa(
        "Titrate 0.1M hydrochloric acid with 0.1M sodium hydroxide",
        "SHS"
      );

      expect(solution.learnerChecklist).toBeDefined();
      expect(solution.learnerChecklist!.length).toBeGreaterThanOrEqual(3);
      expect(solution.practicalPrinciples).toBeDefined();
      expect(solution.practicalPrinciples!.length).toBeGreaterThanOrEqual(2);
    });

    it("provides context-aware practical assistance during activities via answerPracticalQuestion", async () => {
      const solution = await solvePracticalTaskWithDipa(
        "Draw an architectural site plan with 3.0m statutory setbacks",
        "SHS"
      );

      // Question about statutory setbacks
      const answer = await answerPracticalQuestion(
        solution,
        "Why is a 3 meter setback required on boundaries?",
        { activeStep: 1, placedPartsCount: 0, totalPartsCount: 1 }
      );

      expect(answer).toContain("Statutory 3.0m building setbacks");
      expect(answer).toContain("fire separation");
    });

    it("answers questions about chemical indicators accurately", async () => {
      const solution = await solvePracticalTaskWithDipa(
        "Acid base titration with phenolphthalein indicator",
        "SHS"
      );

      const answer = await answerPracticalQuestion(
        solution,
        "What color does phenolphthalein turn at the endpoint?",
        { activeStep: 2, placedPartsCount: 2, totalPartsCount: 2 }
      );

      expect(answer.toLowerCase()).toContain("pink");
      expect(answer).toContain("Phenolphthalein");
    });
  });

  describe("2. Dynamic Multi-Subject Formula System", () => {
    it("interprets Economics formula: Price Elasticity of Demand (PED)", () => {
      const formula = interpretFormulaQuery("Price Elasticity of Demand PED % change quantity / % change price");

      expect(formula.id).toBe("price-elasticity-demand");
      expect(formula.subject).toBe("Economics");
      expect(formula.formulaDisplay).toContain("PED");
      expect(formula.derivation).toBeDefined();
      expect(formula.historicalOrigin).toContain("Alfred Marshall");

      // Test numerical calculation
      expect(formula.calculate).toBeDefined();
      const calc = formula.calculate!({ P1: 10, P2: 12, Q1: 100, Q2: 80 });
      expect(calc.result).toBe(-1);
      expect(calc.steps.length).toBeGreaterThan(2);
    });

    it("interprets Economics formula: Compound Interest (A = P(1+r/n)^nt)", () => {
      const formula = interpretFormulaQuery("Compound Interest A = P(1+r/n)^nt with principal 1000 at 10% for 2 years");

      expect(formula.id).toBe("compound-interest");
      expect(["Mathematics", "Economics"]).toContain(formula.subject);
      expect(formula.formulaDisplay).toContain("A = P · (1 + r/n)^(n · t)");

      const calc = formula.calculate!({ P: 1000, r: 10, t: 2, n: 1 });
      expect(calc.result).toBe(1210);
    });

    it("interprets Chemistry formula: Solution Concentration & Molarity (C = n / V)", () => {
      const formula = interpretFormulaQuery("Molarity C = n / V concentration of solution");

      expect(formula.id).toBe("solution-molarity");
      expect(formula.subject).toBe("Chemistry");
      expect(formula.formulaDisplay).toContain("C = n / V");

      const calc = formula.calculate!({ n: 0.5, V: 2 });
      expect(calc.result).toBe(0.25);
      expect(calc.unit).toBe("mol/L (M)");
    });

    it("interprets Biology formula: Hardy-Weinberg Principle (p² + 2pq + q² = 1)", () => {
      const formula = interpretFormulaQuery("Hardy Weinberg equilibrium allele frequency p^2 + 2pq + q^2 = 1");

      expect(formula.id).toBe("hardy-weinberg-equilibrium");
      expect(formula.subject).toBe("Biology");
      expect(formula.formulaDisplay).toContain("p² + 2pq + q² = 1");

      const calc = formula.calculate!({ p: 0.7 });
      expect(calc.result).toBe(0.42);
    });

    it("interprets Geography formula: Map Scale Representative Fraction (RF)", () => {
      const formula = interpretFormulaQuery("Map Scale Representative Fraction ground distance and map distance");

      expect(formula.id).toBe("geography-map-scale");
      expect(formula.subject).toBe("Geography");
      expect(formula.formulaDisplay).toContain("Ground Distance");

      const calc = formula.calculate!({ MD: 2, RF: 50000 });
      expect(calc.result).toBe(1);
      expect(calc.unit).toBe("km");
    });

    it("interprets Geography formula: Population Density (D = P / A)", () => {
      const formula = interpretFormulaQuery("Population density D = Population / Area");

      expect(formula.id).toBe("geography-population-density");
      expect(formula.subject).toBe("Geography");
      expect(formula.formulaDisplay).toContain("Total Population");

      const calc = formula.calculate!({ P: 100000, A: 50 });
      expect(calc.result).toBe(2000);
      expect(calc.unit).toBe("people/km²");
    });

    it("answers follow-up questions contextually in Formula System", async () => {
      const formula = interpretFormulaQuery("Hardy-Weinberg equilibrium");
      const reply = await generateFormulaFollowUpResponse(
        formula,
        "Can you derive this formula?",
        [],
        { p: 0.7 }
      );

      expect(reply).toContain("Hardy-Weinberg");
      expect(reply).toContain("Derivation");
    });
  });
});
