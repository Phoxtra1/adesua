import { describe, it, expect } from "vitest";
import { PRACTICAL_ACTIVITIES } from "../lib/practicalActivitiesData";

describe("Practical Space Studio Architecture & Simulation Rules", () => {
  it("contains valid activity definitions across all supported disciplines", () => {
    const disciplines = new Set(PRACTICAL_ACTIVITIES.map((a) => a.discipline));
    expect(disciplines.has("science")).toBe(true);
    expect(disciplines.has("mathematics")).toBe(true);
    expect(disciplines.has("agriculture")).toBe(true);
    expect(disciplines.has("history")).toBe(true);
    expect(disciplines.has("ict")).toBe(true);
    expect(disciplines.has("geography")).toBe(true);

    PRACTICAL_ACTIVITIES.forEach((activity) => {
      expect(activity.id).toBeDefined();
      expect(activity.title).not.toBe("");
      expect(activity.tasks.length).toBeGreaterThan(0);

      activity.tasks.forEach((task) => {
        expect(task.id).toBeDefined();
        expect(task.stage).toBeDefined();
        expect(typeof task.validation).toBe("function");
      });
    });
  });

  it("validates electrical circuit assembly and Ohm's law simulation rules", () => {
    const circuitActivity = PRACTICAL_ACTIVITIES.find((a) => a.id === "science-circuit-lab");
    expect(circuitActivity).toBeDefined();
    if (!circuitActivity) return;

    const step1 = circuitActivity.tasks.find((t) => t.id === "task-1-assemble");
    expect(step1).toBeDefined();
    if (!step1) return;

    // Incomplete assembly test
    const incompleteRes = step1.validation({ componentsConnected: ["battery"], switchClosed: true });
    expect(incompleteRes.success).toBe(false);

    // Complete assembly test
    const completeRes = step1.validation({
      componentsConnected: ["battery", "resistor", "lamp"],
      switchClosed: true,
    });
    expect(completeRes.success).toBe(true);

    // Step 2 Ohm's law calculation test
    const step2 = circuitActivity.tasks.find((t) => t.id === "task-2-calculate");
    expect(step2).toBeDefined();
    if (!step2) return;

    const calcRes = step2.validation({ voltage: 12, resistance: 24, userCurrentInput: "0.5" });
    expect(calcRes.success).toBe(true);
  });

  it("validates coordinate geometry surveying rules", () => {
    const geoActivity = PRACTICAL_ACTIVITIES.find((a) => a.id === "math-surveying-geometry");
    expect(geoActivity).toBeDefined();
    if (!geoActivity) return;

    const step1 = geoActivity.tasks.find((t) => t.id === "math-task-1");
    expect(step1).toBeDefined();
    if (!step1) return;

    const correctCoords = { A: [0, 0], B: [40, 0], C: [40, 30], D: [0, 30] };
    const valRes = step1.validation({ coords: correctCoords });
    expect(valRes.success).toBe(true);
  });
});
