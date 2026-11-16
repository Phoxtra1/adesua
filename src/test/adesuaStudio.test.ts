import { describe, it, expect, vi } from "vitest";

// Practical scene tests use the deterministic fallback when Dipa is unavailable.
// Dipa response-shape and integration tests are covered separately.
vi.mock("@/services/dipaChatService", () => ({
  askDipa: vi.fn().mockRejectedValue(new Error("Dipa is not called by deterministic scene tests")),
}));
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

  it("accurately computes bearing 054° and back bearing 234° with trigonometric vectors", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa("Draw and calculate a bearing of 054°, including the back bearing.", "SHS");

    expect(sol.taskType).toBe("bearing");
    expect(sol.matchedDiscipline).toBe("math");
    expect(sol.labeledVisual.title).toContain("054°");
    expect(sol.labeledVisual.title).toContain("234°");
    expect(sol.canDisassemble).toBe(true);
    expect(sol.parts.length).toBeGreaterThanOrEqual(4);
    expect(sol.formulaWorking).toContain("234°");
  });

  it("generates a pie chart with separable sectors for manual reconstruction", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa("Draw and label a pie chart with Agriculture=35, Services=25, Industry=20, Technology=20.", "JHS");

    expect(sol.taskType).toBe("pie_chart");
    expect(sol.matchedDiscipline).toBe("math");
    expect(sol.canDisassemble).toBe(true);
    expect(sol.parts.length).toBe(4);
    expect(sol.slots.length).toBe(4);
    expect(sol.parts[0].angle).toBe(126); // Calculated from learner-supplied Agriculture=35 data.
    expect(sol.parts[0].currentSlotId).toBeNull();
  });

  it("does not claim generic physics practicals are calibrated or producing live measurements", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa("Study pendulum physics with force and motion", "SHS");
    expect(sol.interactiveState?.calibrated).toBe(false);
    expect(sol.interactiveState?.trainingModel).toBe(true);
    expect(sol.formulaWorking).toContain("Training framework only");
    expect(sol.references).toHaveLength(0);
  });
  it("does not route bar-chart requests into the pie-chart practical", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa("Create a bar chart of monthly rainfall", "JHS");
    expect(sol.taskType).not.toBe("pie_chart");
  });

  it("asks for real category values instead of inventing pie-chart data", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa("Draw a pie chart", "JHS");
    expect(sol.taskType).toBe("clarification_needed");
    expect(sol.parts).toHaveLength(0);
    expect(sol.clarificationQuestion).toContain("category/value pairs");
  });

  it("solves linear equations algebraically without forcing a drawing canvas", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa("Solve a linear equation and explain the steps.", "JHS");

    expect(sol.taskType).toBe("linear_equation");
    expect(sol.matchedDiscipline).toBe("math");
    expect(sol.stepByStepSolution.length).toBeGreaterThanOrEqual(5);
    expect(sol.formulaWorking).toContain("x = 5");
  });

  it("constructs a labelled chemistry titration apparatus with pH equivalence tracking", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa("Construct a labelled chemistry titration apparatus.", "SHS");

    expect(sol.taskType).toBe("chemistry_titration");
    expect(sol.matchedDiscipline).toBe("science");
    expect(sol.canDisassemble).toBe(true);
    expect(sol.parts.some((p) => p.name.includes("Burette"))).toBe(true);
    expect(sol.formulaWorking).toContain("pH = 7.0");
  });

  it("creates an architectural building site plan with statutory municipal setbacks", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa("Create a building site plan.", "Tertiary");

    expect(sol.taskType).toBe("building_site_plan");
    expect(sol.matchedDiscipline).toBe("civil");
    expect(sol.canDisassemble).toBe(true);
    expect(sol.formulaWorking).toContain("600 m²");
    expect(sol.formulaWorking).toContain("Setback");
  });


  it("generates a volcano-specific interactive scene instead of the generic telemetry rig", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa(
      "Create an interactive, labelled cross-section of a volcano. Let me identify the magma chamber, main vent, crater, lava flow and ash cloud.",
      "JHS",
    );

    expect(sol.taskType).toBe("generated_scene");
    expect(sol.scene?.sceneKind).toBe("volcano_cross_section");
    expect(sol.scene?.discipline).toBe("geography");
    expect(sol.parts.map((part) => part.name)).toEqual([
      "Magma chamber", "Main vent", "Crater", "Lava flow", "Ash cloud",
    ]);
    expect(sol.parts.every((part) => part.currentSlotId === null)).toBe(true);
    expect(sol.parts.some((part) => /telemetry|microprocessor|power source/i.test(part.name))).toBe(false);
    expect(sol.scene?.targets.length).toBe(5);
  });

  it("generates an interactive computer assembly scene for an explicit 2D/3D scene request", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa(
      "Create an interactive 3D practical simulation of assembling a desktop computer.",
      "JHS",
    );

    expect(sol.taskType).toBe("generated_scene");
    expect(sol.scene?.sceneKind).toBe("assembly");
    expect(sol.scene?.discipline).toBe("ict");
    expect(sol.scene?.renderMode).toBe("3d");
    expect(sol.parts.map((part) => part.name)).toEqual([
      "CPU", "DDR5 RAM module", "M.2 NVMe SSD", "Graphics card",
      "CPU cooler", "Power supply unit", "Power cables",
    ]);
    expect(sol.scene?.targets).toHaveLength(sol.parts.length);
    expect(sol.parts.every((part) => part.currentSlotId === null)).toBe(true);
    expect(sol.parts.some((part) => /telemetry sensor|specimen chamber|emergency safety interlock/i.test(part.name))).toBe(false);

    // A short assembly command without an explicit scene request keeps the specialist rig.
    const specialist = await solvePracticalTaskWithDipa("Assemble motherboard CPU and RAM desktop", "SHS");
    expect(specialist.taskType).toBe("hardware_assembly");
  });

  it("builds task-specific fallback scenes for biology and astronomy instead of the universal rig", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");

    const cell = await solvePracticalTaskWithDipa("Create an interactive labelled animal cell.", "JHS");
    expect(cell.taskType).toBe("generated_scene");
    expect(cell.scene?.discipline).toBe("science");
    expect(cell.parts.map((part) => part.name)).toContain("Nucleus");
    expect(cell.parts.map((part) => part.name)).toContain("Cell membrane");

    const flower = await solvePracticalTaskWithDipa("Draw and label the parts of a flower.", "JHS");
    expect(flower.taskType).toBe("generated_scene");
    expect(flower.parts.map((part) => part.name)).toContain("Petal");
    expect(flower.parts.map((part) => part.name)).toContain("Stigma");

    const astronomy = await solvePracticalTaskWithDipa("Create an interactive 3D model of the solar system and label the planets.", "JHS");
    expect(astronomy.taskType).toBe("generated_scene");
    expect(astronomy.scene?.discipline).toBe("science");
    expect(astronomy.scene?.renderMode).toBe("3d");
    expect(astronomy.parts.map((part) => part.name)).toContain("Neptune");
    expect(astronomy.parts.some((part) => /solar pv panel|inverter/i.test(part.name))).toBe(false);
    expect(astronomy.scene?.objects.filter((object) => object.shape === "orbit").every((orbit) =>
      orbit.x >= 0 && orbit.y >= 0 && orbit.x + orbit.width <= 100 && orbit.y + orbit.height <= 100,
    )).toBe(true);

    const waterCycle = await solvePracticalTaskWithDipa("Create an interactive 2D water cycle and label each stage.", "JHS");
    expect(waterCycle.taskType).toBe("generated_scene");
    expect(waterCycle.parts.map((part) => part.name)).toEqual([
      "Evaporation", "Condensation", "Precipitation", "Collection",
    ]);
    expect(waterCycle.scene?.objects.some((object) => object.name === "Ocean")).toBe(true);
  });

  it("keeps triangle construction in mathematics even when the prompt excludes computer hardware", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa(
      "Create an interactive 2D geometry workspace on a coordinate grid. Let me construct a triangle by dragging three vertices, display side lengths and angles, and calculate its area. When I move a vertex, update the measurements and area in real time. Do not display computer hardware or an unrelated predefined practical.",
      "JHS",
    );

    expect(sol.taskType).toBe("generated_scene");
    expect(sol.matchedDiscipline).toBe("math");
    expect(sol.scene?.discipline).toBe("math");
    expect(sol.scene?.sceneKind).toBe("geometry");
    expect(sol.scene?.renderMode).toBe("2d");
    expect(sol.parts.map((part) => part.name)).toEqual(["Vertex A", "Vertex B", "Vertex C"]);
    expect(sol.parts.every((part) => part.shape === "circle" && part.currentSlotId === null)).toBe(true);
    expect(sol.scene?.targets).toHaveLength(0);
  });

  it("routes a plain triangle-construction request to mathematics without needing technical keywords", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa("Draw a triangle.", "JHS");

    expect(sol.taskType).toBe("generated_scene");
    expect(sol.matchedDiscipline).toBe("math");
    expect(sol.scene?.sceneKind).toBe("geometry");
    expect(sol.parts.map((part) => part.name)).toEqual(["Vertex A", "Vertex B", "Vertex C"]);
  });

  it("builds a task-specific bridge assembly from physical draggable beam parts", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa(
      "Create a 3D engineering assembly practical for building a small truss bridge. Show separate beams, joints and supports. Allow me to drag, rotate and connect each part in a 3D workspace. Validate the connections and let me correct misplaced parts myself. Do not assemble the bridge automatically.",
      "Tertiary",
    );

    expect(sol.taskType).toBe("generated_scene");
    expect(sol.matchedDiscipline).toBe("civil");
    expect(sol.scene?.discipline).toBe("civil");
    expect(sol.scene?.sceneKind).toBe("assembly");
    expect(sol.scene?.renderMode).toBe("3d");
    expect(sol.parts.length).toBeGreaterThanOrEqual(8);
    expect(sol.parts.every((part) => part.shape === "roundRect" && part.currentSlotId === null)).toBe(true);
    expect(sol.parts.some((part) => /beam|brace|crossbeam/i.test(part.name))).toBe(true);
    expect(sol.scene?.objects.some((object) => /power source|telemetry|motherboard|cpu/i.test(object.name))).toBe(false);
  });

  it("honours a learner's explicit 3D request for generated scenes", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa("Create a 3D interactive volcano model and label its crater.", "SHS");

    expect(sol.taskType).toBe("generated_scene");
    expect(sol.scene?.renderMode).toBe("3d");
  });

  it("verifies result-only export services without exporting dashboard chrome", async () => {
    const { exportPracticalResultAsPdf, exportPracticalResultAsImage } = await import("@/lib/adesua-studio/practicalExport");

    expect(typeof exportPracticalResultAsPdf).toBe("function");
    expect(typeof exportPracticalResultAsImage).toBe("function");

    // Calling export on non-existent element returns false safely without throwing
    const pdfRes = exportPracticalResultAsPdf({ title: "Test", elementId: "non-existent-id" });
    expect(pdfRes).toBe(false);

    const imgRes = await exportPracticalResultAsImage({ title: "Test", elementId: "non-existent-id" });
    expect(imgRes).toBe(false);
  });

  it("synthesizes a car engine assembly practical with mechanical components and 4-stroke cycle", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa("Disassemble and reassemble a car engine.", "SHS");

    expect(sol.taskType).toBe("engine_assembly");
    expect(sol.matchedDiscipline).toBe("automotive");
    expect(sol.canDisassemble).toBe(true);
    expect(sol.parts.length).toBe(7);
    expect(sol.slots.length).toBe(7);
    expect(sol.parts.some((p) => p.name.includes("Crankshaft"))).toBe(true);
    expect(sol.parts.some((p) => p.name.includes("Piston"))).toBe(true);
    expect(sol.formulaWorking).toContain("1,997 cc");
  });

  it("evaluates open-ended quadratic expressions with dynamic coefficient plotting and roots", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa("Calculate quadratic equation 1x^2 - 4x + 3 and plot curve", "SHS");

    expect(sol.taskType).toBe("math_expression");
    expect(sol.matchedDiscipline).toBe("math");
    expect(sol.interactiveState?.a).toBe(1);
    expect(sol.interactiveState?.b).toBe(-4);
    expect(sol.interactiveState?.c).toBe(3);
    expect(sol.stepByStepSolution.some((step) => step.includes("Real roots"))).toBe(true);
  });

  it("diagnoses technical faults using photographic image attachment and interactive pins", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sampleBase64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    const sol = await solvePracticalTaskWithDipa("Diagnose short circuit in power supply board", "Professional", sampleBase64);

    expect(sol.taskType).toBe("photo_diagnosis");
    expect(sol.attachedImageUrl).toBe(sampleBase64);
    expect(sol.slots.length).toBe(4);
    expect(sol.parts.some((p) => p.name.includes("Multimeter"))).toBe(true);
    expect(sol.formulaWorking).toContain("Ohm's Law");
  });

  it("routes software development requests to the coding terminal workspace", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const sol = await solvePracticalTaskWithDipa("Write a Python script to sort items", "SHS");

    expect(sol.taskType).toBe("coding");
    expect(sol.targetMode).toBe("coding");
    expect(sol.matchedDiscipline).toBe("ict");
  });

  it("synthesizes dynamic universal workbench tasks with domain-specific draggable parts", async () => {
    const { solvePracticalTaskWithDipa } = await import("@/lib/adesua-studio/dipaPracticalEngine");

    // Solar power system practical
    const solarSol = await solvePracticalTaskWithDipa("Connect solar panel to battery and inverter", "Tertiary");
    expect(solarSol.taskType).toBe("universal_simulation");
    expect(solarSol.matchedDiscipline).toBe("electrician");
    expect(solarSol.canDisassemble).toBe(true);
    expect(solarSol.parts.some((p) => p.name.includes("Solar PV Panel"))).toBe(true);
    expect(solarSol.parts.some((p) => p.name.includes("Inverter"))).toBe(true);
    expect(solarSol.parts.some((p) => /staircase|two-way.*switch/i.test(p.name))).toBe(false);
    expect(solarSol.slots.length).toBeGreaterThanOrEqual(4);

    // Physics pendulum practical
    const physSol = await solvePracticalTaskWithDipa("Set up a pendulum experiment to measure gravity", "SHS");
    expect(physSol.taskType).toBe("universal_simulation");
    expect(physSol.matchedDiscipline).toBe("science");
    expect(physSol.parts.some((p) => p.name.includes("Pendulum Bob"))).toBe(true);
  });
});


describe("Guided practical sequence planning", () => {
  it("assigns physical components to the relevant instruction in order", async () => {
    const { buildGuidedPracticalSteps } = await import("@/lib/adesua-studio/dipaPracticalEngine");
    const steps = buildGuidedPracticalSteps(
      [
        "Identify the CPU and align it with the processor socket.",
        "Install the RAM module in the correct DIMM slot.",
        "Route the 24-pin power cable and inspect the cable path.",
      ],
      [
        { id: "cpu", name: "CPU processor", category: "Compute", description: "Processor package" },
        { id: "ram", name: "RAM module", category: "Memory", description: "DIMM memory module" },
        { id: "power", name: "24-pin power cable", category: "Power", description: "Motherboard power lead" },
      ],
    );

    expect(steps).toHaveLength(3);
    expect(steps[0].requiredPartIds).toContain("cpu");
    expect(steps[1].requiredPartIds).toContain("ram");
    expect(steps[2].requiredPartIds).toContain("power");
    expect(steps.flatMap((step) => step.requiredPartIds).sort()).toEqual(["cpu", "power", "ram"]);
  });
});
