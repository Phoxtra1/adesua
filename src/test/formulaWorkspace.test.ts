import { describe, it, expect } from "bun:test";
import { FORMULAS_DATA, FORMULA_CATEGORIES } from "../lib/formulaData";

describe("Formula Workspace & Academic Solvers Test Suite", () => {
  it("populates formula dataset covering required academic categories and levels", () => {
    expect(FORMULAS_DATA.length).toBeGreaterThanOrEqual(8);
    expect(FORMULA_CATEGORIES.length).toBeGreaterThanOrEqual(8);

    const categoriesInDataset = new Set(FORMULAS_DATA.map((f) => f.category));
    expect(categoriesInDataset.has("Mathematics")).toBe(true);
    expect(categoriesInDataset.has("Physics")).toBe(true);
    expect(categoriesInDataset.has("Chemistry")).toBe(true);
    expect(categoriesInDataset.has("Financial & Business Math")).toBe(true);
    expect(categoriesInDataset.has("English & Essay Guidance")).toBe(true);
  });

  it("calculates Quadratic Formula roots accurately in real time", () => {
    const quad = FORMULAS_DATA.find((f) => f.id === "quadratic-formula");
    expect(quad).toBeDefined();
    expect(quad?.calculate).toBeDefined();

    // x² - 5x + 6 = 0 -> roots are 3 and 2
    const res = quad!.calculate!({ a: 1, b: -5, c: 6 });
    expect(res.result).toBe(3);
    expect(res.steps.length).toBeGreaterThan(2);
  });

  it("calculates Pythagorean theorem hypotenuse accurately", () => {
    const pyth = FORMULAS_DATA.find((f) => f.id === "pythagorean-theorem");
    expect(pyth).toBeDefined();

    // 3, 4 -> 5
    const res = pyth!.calculate!({ a: 3, b: 4 });
    expect(res.result).toBe(5);
  });

  it("calculates Simple Interest accurately in real time", () => {
    const si = FORMULAS_DATA.find((f) => f.id === "simple-interest");
    expect(si).toBeDefined();

    // P = 1000, R = 12%, T = 2 years -> Interest = 240 GHS
    const res = si!.calculate!({ P: 1000, R: 12, T: 2 });
    expect(res.result).toBe(240);
  });

  it("calculates Ohm's Law potential difference accurately", () => {
    const ohm = FORMULAS_DATA.find((f) => f.id === "ohms-law");
    expect(ohm).toBeDefined();

    // I = 4A, R = 15Ω -> V = 60V
    const res = ohm!.calculate!({ I: 4, R: 15 });
    expect(res.result).toBe(60);
  });

  it("calculates Mass-Energy Equivalence accurately", () => {
    const me = FORMULAS_DATA.find((f) => f.id === "eistein-mass-energy");
    expect(me).toBeDefined();

    // m = 1 kg, c = 3e8 m/s -> E = 9e16 Joules
    const res = me!.calculate!({ m: 1, c: 300000000 });
    expect(res.result).toBe(90000000000000000);
  });

  it("calculates Data Transfer Download Time accurately", () => {
    const dt = FORMULAS_DATA.find((f) => f.id === "data-transfer-rate");
    expect(dt).toBeDefined();

    // 50 MB on 10 Mbps speed (binary MB) -> 41.94 seconds
    const res = dt!.calculate!({ fileMB: 50, speedMbps: 10 });
    expect(res.result).toBe(41.94);
  });
});
