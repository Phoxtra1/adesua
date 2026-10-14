import { describe, it, expect } from "vitest";
import {
  DISCIPLINE_CATALOG,
  EDUCATION_LEVELS,
  DisciplineDefinition,
  createDynamicDiscipline,
} from "@/lib/adesua-studio/adesuaStudioData";

describe("Adesua Practical Studio Data & Universal Intelligence Model", () => {
  it("provides comprehensive universal disciplines across all sectors", () => {
    expect(DISCIPLINE_CATALOG.length).toBeGreaterThanOrEqual(13);

    const disciplineIds = DISCIPLINE_CATALOG.map((d: DisciplineDefinition) => d.id);
    expect(disciplineIds).toContain("science");
    expect(disciplineIds).toContain("math");
    expect(disciplineIds).toContain("geography");
    expect(disciplineIds).toContain("ict");
    expect(disciplineIds).toContain("agriculture");
    expect(disciplineIds).toContain("electrician");
    expect(disciplineIds).toContain("history");
    expect(disciplineIds).toContain("plumbing");
    expect(disciplineIds).toContain("automotive");
    expect(disciplineIds).toContain("healthcare");
    expect(disciplineIds).toContain("civil");
    expect(disciplineIds).toContain("accounting");
    expect(disciplineIds).toContain("law");
  });

  it("defines comprehensive education tiers starting from Basic JHS up to Professional", () => {
    expect(EDUCATION_LEVELS.length).toBe(5);

    const levelIds = EDUCATION_LEVELS.map((lvl) => lvl.id);
    expect(levelIds).toEqual(["JHS", "SHS", "Tertiary", "Advanced", "Professional"]);

    const basicLevel = EDUCATION_LEVELS.find((l) => l.id === "JHS");
    expect(basicLevel?.label).toContain("Basic (JHS)");

    const profLevel = EDUCATION_LEVELS.find((l) => l.id === "Professional");
    expect(profLevel?.label).toContain("Professional");
  });

  it("dynamically synthesizes specialized practical studios for ANY unlisted discipline", () => {
    const custom1 = createDynamicDiscipline("Marine Biology", "Tertiary");
    expect(custom1.name).toBe("Marine Biology");
    expect(custom1.scenarios.length).toBeGreaterThanOrEqual(3);
    expect(custom1.workbenchTools?.length).toBeGreaterThan(0);
    expect(custom1.parameters?.length).toBeGreaterThan(0);

    const custom2 = createDynamicDiscipline("Robotics and Mechatronics", "Professional");
    expect(custom2.name).toBe("Robotics and Mechatronics");
    expect(custom2.category).toBe("Computer Science & Engineering");
    expect(custom2.scenarios[0].instructions.length).toBeGreaterThan(0);
  });

  it("ensures every discipline contains practical scenarios and educational objectives", () => {
    DISCIPLINE_CATALOG.forEach((discipline: DisciplineDefinition) => {
      expect(discipline.name.length).toBeGreaterThan(0);
      expect(discipline.description.length).toBeGreaterThan(0);
      expect(discipline.category.length).toBeGreaterThan(0);
      expect(discipline.scenarios.length).toBeGreaterThan(0);

      discipline.scenarios.forEach((scenario) => {
        expect(scenario.title.length).toBeGreaterThan(0);
        expect(scenario.objective.length).toBeGreaterThan(0);
        expect(scenario.instructions.length).toBeGreaterThan(0);
        expect(scenario.skillsGained.length).toBeGreaterThan(0);
      });
    });
  });

  it("evaluates Dipa AI practical problem solving engine across diverse domains", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");

    // Bearing test
    const bearingSol = await solvePracticalTaskWithDipa("Draw bearing 045 degrees from north", "JHS");
    expect(bearingSol.matchedDiscipline).toBe("math");
    expect(bearingSol.targetMode).toBe("canvas");
    expect(bearingSol.labeledVisual.title).toContain("Bearing 045°");
    expect(bearingSol.labeledVisual.type).toBe("geometry");
    expect(bearingSol.labeledVisual.labels.length).toBeGreaterThan(2);
    expect(bearingSol.stepByStepSolution.length).toBeGreaterThan(2);

    // PC hardware assembly test
    const pcSol = await solvePracticalTaskWithDipa("Assemble motherboard CPU and RAM desktop", "SHS");
    expect(pcSol.matchedDiscipline).toBe("ict");
    expect(pcSol.targetMode).toBe("hardware");
    expect(pcSol.labeledVisual.type).toBe("hardware");
    expect(pcSol.labeledVisual.labels.length).toBeGreaterThan(0);

    // Archaeology Koumbi Saleh test
    const archSol = await solvePracticalTaskWithDipa("Analyze Koumbi Saleh excavation stratigraphy", "Tertiary");
    expect(archSol.matchedDiscipline).toBe("history");
    expect(archSol.labeledVisual.title).toContain("Koumbi Saleh");
    expect(archSol.labeledVisual.type).toBe("archaeology");
    expect(archSol.references.length).toBeGreaterThan(0);
  });
});
