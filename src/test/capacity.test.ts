import { describe, it, expect } from "vitest";
import { FEATURE_TIER, PLANS, planByKey } from "../lib/pricing";
import { CAPACITY_STAGES, CAPACITY_CHALLENGES, detectAiGeneratedText } from "../pages/dashboard/Capacity";

describe("Capacity Growth Plan Integration & Progression Framework", () => {
  it("includes Capacity in Growth and Pro plan features without changing pricing architecture", () => {
    const growthPlan = planByKey("growth");
    expect(growthPlan).toBeDefined();
    expect(growthPlan?.priceUsd).toBe(12.99);
    expect(growthPlan?.features).toContain("Capacity (8-stage challenge framework & problem-solving engine)");

    const proPlan = planByKey("pro");
    expect(proPlan).toBeDefined();
    expect(proPlan?.priceUsd).toBe(19.99);

    expect(FEATURE_TIER.capacity).toBe("growth");
  });

  it("enforces exact 8-stage progression: THINK → ANALYZE → DECIDE → SOLVE → CREATE → ADAPT → LEAD → BUILD", () => {
    const stageIds = CAPACITY_STAGES.map((s) => s.id);
    expect(stageIds).toEqual([
      "think",
      "analyze",
      "decide",
      "solve",
      "create",
      "adapt",
      "lead",
      "build",
    ]);
  });

  it("places Dipa inside THINK stage and links Leadership in LEAD stage", () => {
    const thinkStage = CAPACITY_STAGES.find((s) => s.id === "think");
    expect(thinkStage).toBeDefined();
    expect(thinkStage?.description).toContain("Question assumptions");
    expect(thinkStage?.description).not.toContain("Dipa");

    const leadStage = CAPACITY_STAGES.find((s) => s.id === "lead");
    expect(leadStage).toBeDefined();
    expect(leadStage?.description).toContain("Leadership and Governance");
  });

  it("configures the flagship School Water Shortage Challenge with 10 interactive steps", () => {
    const waterChallenge = CAPACITY_CHALLENGES.find((c) => c.id === "water-shortage");
    expect(waterChallenge).toBeDefined();
    expect(waterChallenge?.steps.length).toBe(10);

    const stepTitles = waterChallenge?.steps.map((s) => s.title);
    expect(stepTitles?.[0]).toContain("Identify the Actual Problem");
    expect(stepTitles?.[1]).toContain("Determine Missing Information");
    expect(stepTitles?.[2]).toContain("Investigate Possible Causes");
    expect(stepTitles?.[3]).toContain("Identify Available Resources");
    expect(stepTitles?.[4]).toContain("Analyze Possible Options");
    expect(stepTitles?.[5]).toContain("Consider Risks & Consequences");
    expect(stepTitles?.[6]).toContain("Make a Considered Decision");
    expect(stepTitles?.[7]).toContain("Develop a Practical Solution");
    expect(stepTitles?.[8]).toContain("Create a Proposal or Output");
    expect(stepTitles?.[9]).toContain("Reflect & Plan Improvements");
  });

  it("detects AI-generated answer attempts and enforces authentic human thought", () => {
    const authenticResponse = "The core problem is not just missing water; it is that students lose 2 learning hours daily waiting for municipal tankers.";
    expect(detectAiGeneratedText(authenticResponse).isAi).toBe(false);

    const aiGeneratedResponse = "As an AI language model, in conclusion, it is important to note that the school water shortage presents a tapestry of challenges.";
    expect(detectAiGeneratedText(aiGeneratedResponse).isAi).toBe(true);
  });
});
