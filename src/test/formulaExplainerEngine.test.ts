import { describe, it, expect } from "vitest";
import {
  interpretFormulaQuery,
  generateFormulaFollowUpResponse,
} from "@/lib/formulaExplainerEngine";

describe("Universal Open-Ended Formula Explainer Engine Suite", () => {
  it("interprets open-ended formula 'v = u + at' with full derivations and historical origin", () => {
    const result = interpretFormulaQuery("v = u + at");

    expect(result.id).toBe("kinematics-first-equation");
    expect(result.title).toContain("First Equation of Motion");
    expect(result.formulaDisplay).toContain("v = u + a");
    expect(result.derivation).toBeDefined();
    expect(result.derivation).toContain("a = (v - u) / t");
    expect(result.historicalOrigin).toContain("Isaac Newton");
    expect(result.limitations).toBeDefined();
    expect(result.limitations?.some((l) => l.toLowerCase().includes("constant"))).toBe(true);
    expect(result.solvableVariables).toBeDefined();
    expect(result.solvableVariables?.length).toBe(4);

    // Test calculation solver
    const calc = result.calculate!({ u: 10, a: 2, t: 5 });
    expect(calc.result).toBe(20);
    expect(calc.unit).toBe("m/s");
    expect(calc.steps.length).toBeGreaterThan(3);

    // Test dynamic graph config
    expect(result.graphConfig).toBeDefined();
    const points = result.graphConfig!.generatePoints({ u: 10, a: 2 }, "t");
    expect(points.length).toBeGreaterThan(5);
    expect(points[0].y).toBe(10); // at t = 0

    // Test Practical Intelligence link
    expect(result.practicalIntelligenceLink).toBeDefined();
    expect(result.practicalIntelligenceLink?.matchedDiscipline).toBe("science");
  });

  it("interprets natural language word problem and extracts numerical inputs", () => {
    const result = interpretFormulaQuery("A car moving at 15 m/s accelerates at 3 m/s2 for 4 seconds");

    expect(result.id).toBe("kinematics-first-equation");
    expect(result.variables?.find((v) => v.symbol === "u")?.defaultValue).toBe(15);
    expect(result.variables?.find((v) => v.symbol === "a")?.defaultValue).toBe(3);
    expect(result.variables?.find((v) => v.symbol === "t")?.defaultValue).toBe(4);

    const calc = result.calculate!({ u: 15, a: 3, t: 4 });
    expect(calc.result).toBe(27);
    expect(calc.unit).toBe("m/s");
  });

  it("interprets partially remembered formula 'half mass velocity squared'", () => {
    const result = interpretFormulaQuery("half mass velocity squared");

    expect(result.id).toBe("kinetic-energy-formula");
    expect(result.title).toContain("Kinetic Energy");
    expect(result.formulaDisplay).toContain("KE = ½ · m · v²");
    expect(result.derivation).toContain("½ m v²");
    expect(result.historicalOrigin).toContain("Leibniz");

    const calc = result.calculate!({ m: 1000, v: 20 });
    expect(calc.result).toBe(200000);
    expect(calc.unit).toBe("J");
  });

  it("interprets Ideal Gas Law 'PV = nRT' and guards against negative absolute temperatures", () => {
    const result = interpretFormulaQuery("PV = nRT");

    expect(result.id).toBe("ideal-gas-law");
    expect(result.formulaDisplay).toContain("P · V = n · R · T");
    expect(result.historicalOrigin).toContain("Clapeyron");
    expect(result.historicalOrigin).toContain("Robert Boyle");
    expect(result.limitations?.some((l) => l.includes("Kelvin"))).toBe(true);

    // Negative temperature guard
    const invalidCalc = result.calculate!({ n: 1, T: -10, V: 0.024 });
    expect(invalidCalc.steps.some((s) => s.includes("Error"))).toBe(true);

    // Valid calculation
    const validCalc = result.calculate!({ n: 1, T: 298.15, V: 0.0244 });
    expect(validCalc.result).toBeGreaterThan(100000);
    expect(validCalc.unit).toBe("Pa");
  });

  it("interprets Einstein's mass-energy equivalence 'E = mc^2'", () => {
    const result = interpretFormulaQuery("E = mc^2");

    expect(result.id).toBe("einstein-mass-energy");
    expect(result.title).toContain("Mass-Energy Equivalence");
    expect(result.historicalOrigin).toContain("Albert Einstein");
    expect(result.historicalOrigin).toContain("1905");

    const calc = result.calculate!({ m: 0.001 });
    expect(calc.result).toBeCloseTo(8.98755e13, -10);
    expect(calc.unit).toBe("J");
  });

  it("interprets non-calculative relationship 'De Morgan\\'s laws' without forcing numerical solver", () => {
    const result = interpretFormulaQuery("De Morgan's laws");

    expect(result.id).toBe("de-morgans-laws");
    expect(result.contentType).toBe("non-calculative");
    expect(result.isNonMathMethod).toBe(true);
    expect(result.ruleOrPrinciple).toBeDefined();
    expect(result.frameworkSteps).toBeDefined();
    expect(result.frameworkSteps?.length).toBeGreaterThan(2);
    expect(result.modelExample).toBeDefined();
    expect(result.historicalOrigin).toContain("Augustus De Morgan");
    expect(result.calculate).toBeUndefined(); // non-calculative should not force arbitrary calculation
  });

  it("interprets non-calculative relationship 'Photosynthesis'", () => {
    const result = interpretFormulaQuery("Photosynthesis");

    expect(result.id).toBe("photosynthesis-equation");
    expect(result.contentType).toBe("non-calculative");
    expect(result.formulaDisplay).toContain("6 CO₂ + 6 H₂O");
    expect(result.historicalOrigin).toContain("Jan Ingenhousz");
    expect(result.meaningOfSymbols).toBeDefined();
  });

  it("identifies underspecified / ambiguous queries and asks for clarification politely", () => {
    const result = interpretFormulaQuery("calculate");

    expect(result.id).toBe("clarification-needed");
    expect(result.clarificationPrompt).toBeDefined();
    expect(result.clarificationSuggestions).toBeDefined();
    expect(result.clarificationSuggestions?.length).toBeGreaterThan(3);
  });

  it("dynamically evaluates arbitrary custom equation 'Z = 2*X + 3*Y'", () => {
    const result = interpretFormulaQuery("Z = 2*X + 3*Y");

    expect(result.id).toContain("custom-equation");
    expect(result.targetVariable).toBe("Z");
    expect(result.variables?.some((v) => v.symbol === "X")).toBe(true);
    expect(result.variables?.some((v) => v.symbol === "Y")).toBe(true);

    const calc = result.calculate!({ X: 5, Y: 4 });
    expect(calc.result).toBe(22); // 2*5 + 3*4 = 10 + 12 = 22
  });

  it("refuses to invent a formula explanation for an unrecognised request", () => {
    const result = interpretFormulaQuery("Explain the political causes of the 1948 riots");
    expect(result.id).toContain("clarification-");
    expect(result.clarificationPrompt).toBeDefined();
    expect(result.formulaDisplay).toBe("No verified formula selected");
    expect(result.derivation).toBeUndefined();
    expect(result.workedExamples).toHaveLength(0);
    expect(result.calculate).toBeUndefined();
    expect(result.practicalIntelligenceLink).toBeUndefined();
  });

  it("rejects executable code and unsupported syntax in learner equations", () => {
    const result = interpretFormulaQuery("Z = alert(1)");
    expect(result.calculate).toBeDefined();
    const calculation = result.calculate!({ alert: 2 });
    expect(calculation.steps.some((step) => step.toLowerCase().includes("error"))).toBe(true);
    expect(Number.isFinite(calculation.result)).toBe(true);
  });

  it("evaluates decimal, bracketed and exponent expressions safely", () => {
    const result = interpretFormulaQuery("Z = (2.5 * X + 1)^2");
    const calculation = result.calculate!({ X: 3 });
    expect(calculation.result).toBe(72.25);
  });
  it("does not fabricate a follow-up answer while the governing relationship is unresolved", async () => {
    const formula = interpretFormulaQuery("Explain an unfamiliar engineering process");
    const reply = await generateFormulaFollowUpResponse(formula, "Give me an example", [], {});
    expect(reply).toContain("not identified a verified governing relationship");
    expect(reply).toContain("will not invent");
  });
  it("generates context-aware follow-up answers for 'What if acceleration is negative?'", async () => {
    const formula = interpretFormulaQuery("v = u + at");
    const reply = await generateFormulaFollowUpResponse(
      formula,
      "What if acceleration is negative?",
      [],
      { u: 20, a: -5, t: 4 }
    );

    expect(reply).toContain("deceleration");
    expect(reply).toContain("opposes");
  });

  it("generates context-aware follow-up answers for 'Can you derive this formula?'", async () => {
    const formula = interpretFormulaQuery("v = u + at");
    const reply = await generateFormulaFollowUpResponse(
      formula,
      "How is this derived?",
      [],
      { u: 0, a: 9.8, t: 2 }
    );

    expect(reply).toContain("Derivation");
    expect(reply).toContain("a = (v - u) / t");
  });

  it("verifies bi-directional linkage to Adesua Practical Intelligence", () => {
    const formula = interpretFormulaQuery("PV = nRT");

    expect(formula.practicalIntelligenceLink).toBeDefined();
    expect(formula.practicalIntelligenceLink?.taskType).toBe("chemistry_titration");
    expect(formula.practicalIntelligenceLink?.matchedDiscipline).toBe("science");
    expect(formula.practicalIntelligenceLink?.prompt).toBeDefined();
    expect(formula.practicalIntelligenceLink?.sharedVariables).toBeDefined();
  });
});
