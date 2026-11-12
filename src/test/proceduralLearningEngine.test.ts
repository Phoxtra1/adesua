import { beforeEach, describe, expect, it, vi } from "vitest";

const { askDipaMock } = vi.hoisted(() => ({ askDipaMock: vi.fn<(args: Record<string, any>) => Promise<any>>() }));
vi.mock("@/services/dipaChatService", () => ({
  askDipa: (args: Record<string, any>) => askDipaMock(args),
}));

import { solvePracticalTaskWithDipa } from "@/lib/adesua-studio/dipaPracticalEngine";
import { generateFormulaLesson } from "@/lib/formulaLessonEngine";
import { interpretFormulaQuery } from "@/lib/formulaExplainerEngine";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Adesua progressive practical construction", () => {
  it("routes a natural contour-line teaching request to an ordered geography construction", async () => {
    const result = await solvePracticalTaskWithDipa("How do I draw a contour line?", "SHS");
    expect(result.taskType).toBe("generated_scene");
    expect(result.matchedDiscipline).toBe("geography");
    expect(result.scene?.constructionSteps?.length).toBeGreaterThanOrEqual(6);
    expect(result.scene?.objects.some((object) => object.shape === "contour")).toBe(true);
    expect(result.scene?.constructionSteps?.[1].objectIds).toContain("contour-1");
  });

  it("routes a site-plan request to sequential dimensioned drafting rather than a finished fixed SVG", async () => {
    const result = await solvePracticalTaskWithDipa("Teach me how to draw a site plan for a 30m by 20m plot at scale 1:200", "Tertiary");
    expect(result.taskType).toBe("generated_scene");
    expect(result.scene?.constructionSteps?.map((step) => step.title)).toEqual([
      "Set the drawing scale",
      "Draw the first plot boundary",
      "Draw the eastern boundary",
      "Draw the southern boundary",
      "Close the plot boundary",
      "Add dimensions",
      "Establish a clearance envelope",
      "Position the building footprint",
      "Add access and orientation",
    ]);
    expect(result.scene?.objects.find((object) => object.id === "site-boundary-top")?.description).toContain("north-west");
    expect(result.parts.find((part) => part.id === "site-part-dimension-length")?.name).toContain("30 m");
    expect(result.parts.find((part) => part.id === "site-part-dimension-width")?.name).toContain("20 m");
    expect(result.parts.length).toBe(9);
    expect(result.scene?.targets.length).toBe(9);
  });

  it("routes computer assembly to a guided component installation sequence with learner practice inventory", async () => {
    const result = await solvePracticalTaskWithDipa("Teach me how to assemble a desktop computer", "SHS");
    expect(result.taskType).toBe("generated_scene");
    expect(result.scene?.constructionSteps?.length).toBeGreaterThanOrEqual(8);
    expect(result.parts?.every((part) => part.currentSlotId === null)).toBe(true);
    expect(result.scene?.constructionSteps?.some((step) => step.partIds?.includes("pc-part-cpu"))).toBe(true);
  });
});

describe("Adesua Formula System structured lesson generation", () => {
  it("matches a natural-language quadratic request to the existing curated quadratic formula record", () => {
    const match = interpretFormulaQuery("Teach me the quadratic formula", { level: "SHS", subject: "Mathematics" });
    expect(match.id).toBe("quadratic-formula");
    expect(match.title).toContain("Quadratic Formula");
  });

  it("returns staged formula teaching while preserving the known curated formula context", async () => {
    askDipaMock.mockResolvedValueOnce({
      reply: JSON.stringify({
        title: "Quadratic Formula",
        subject: "Mathematics",
        level: "SHS",
        mode: "formula",
        overview: "Learn how the quadratic formula is derived and used.",
        formula: "x = (-b ± √(b² - 4ac)) / 2a",
        stages: [
          { id: "s1", title: "Start with the equation", explanation: "Write the standard quadratic equation.", display: "ax² + bx + c = 0" },
          { id: "s2", title: "Divide by a", explanation: "Divide every term by a.", display: "x² + (b/a)x + c/a = 0" },
          { id: "s3", title: "Complete the square", explanation: "Add the square of half the x coefficient to both sides.", display: "(b/2a)²" },
          { id: "s4", title: "Isolate x", explanation: "Take square roots and rearrange to obtain the formula.", display: "x = (-b ± √(b² - 4ac)) / 2a" },
        ],
        symbols: [{ symbol: "a", meaning: "Coefficient of x squared" }],
        keyPoints: ["a must not equal zero"],
        examples: [{ title: "Example", prompt: "Solve x² - 5x + 6 = 0", walkthrough: ["Identify a, b and c", "Substitute"], answer: "x = 2 or x = 3" }],
        practiceQuestions: [{ question: "Solve x² + 3x + 2 = 0", expectedSkill: "Substitution" }],
        practicalPrompt: "Draw a labelled parabola for y = x² - 5x + 6",
        finalSummary: "The formula solves any quadratic equation with a non-zero leading coefficient.",
      }),
    });
    askDipaMock.mockClear();
    const lesson = await generateFormulaLesson("Teach me the quadratic formula", { level: "SHS", subject: "Mathematics" }, {
      id: "quadratic-formula", title: "Quadratic Formula", category: "Mathematics", subject: "Mathematics", level: "SHS",
      topic: "Quadratic equations", summary: "Solves quadratic equations.", formulaDisplay: "x = (-b ± √(b² - 4ac)) / 2a",
      description: "A formula for solving quadratic equations.", whenToUse: [], stepByStepGuide: [], workedExamples: [], practiceQuestions: [], realWorldApplication: "Mathematics",
    });
    expect(lesson.mode).toBe("formula");
    expect(lesson.stages).toHaveLength(4);
    expect(lesson.stages[0].display).toContain("ax²");
    expect(lesson.examples[0].answer).toContain("x = 2");
    expect(askDipaMock).toHaveBeenCalledOnce();
    expect(askDipaMock.mock.calls[0][0].mode).toBe("formula_lesson");
    expect(askDipaMock.mock.calls[0][0].messages[0].content).toContain("Quadratic Formula");
  });

  it("rejects generic fallback prose rather than displaying a fabricated lesson", async () => {
    askDipaMock.mockResolvedValueOnce({ reply: "I am here to support your learning journey." });
    await expect(generateFormulaLesson("Teach me essay writing", { level: "SHS", subject: "English" })).rejects.toThrow("structured lesson data");
  });
});
