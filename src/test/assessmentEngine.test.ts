import { describe, test, expect } from "bun:test";
import { buildAssessmentInsight } from "../lib/assessmentInsights";

describe("Career Assessment Refinement Test Suite", () => {
  test("evaluates a complete 60-question response sheet for JHS learners", () => {
    const answers: Record<number, number> = {};
    for (let i = 0; i < 60; i++) {
      answers[i] = i % 4;
    }

    const cats = [
      ...Array(10).fill("Personality"),
      ...Array(10).fill("Aptitude"),
      ...Array(10).fill("Interests"),
      ...Array(10).fill("Learning Style"),
      ...Array(10).fill("Skills"),
      ...Array(10).fill("SI Readiness"),
    ];

    const insight = buildAssessmentInsight(answers, cats, "basic");

    expect(insight.answered).toBe(60);
    expect(insight.total).toBe(60);
    expect(insight.completion).toBe(100);
    expect(insight.recommendations.length).toBeGreaterThan(0);
    expect(insight.recommendations[0].domain).toBeDefined();
    expect(insight.recommendations[0].match).toBeGreaterThan(0);
    expect(insight.recommendations[0].rationale.length).toBeGreaterThan(0);
    expect(insight.recommendations[0].examples.length).toBeGreaterThan(0);
  });
});
