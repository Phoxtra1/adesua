import { describe, expect, it } from "vitest";
import {
  isCareerAssessmentCompulsory,
  requiresCareerAssessmentForLevel,
} from "@/lib/careerAssessment";

describe("compulsory Career Center assessment policy", () => {
  it("requires a completed assessment for newly registered JHS and SHS learners", () => {
    expect(requiresCareerAssessmentForLevel("JHS")).toBe(true);
    expect(requiresCareerAssessmentForLevel("SHS")).toBe(true);
  });

  it("does not require an assessment for tertiary or professional registrations", () => {
    expect(requiresCareerAssessmentForLevel("Tertiary")).toBe(false);
    expect(requiresCareerAssessmentForLevel("Professional")).toBe(false);
  });

  it("keeps existing profiles exempt when the rollout flag is absent", () => {
    expect(isCareerAssessmentCompulsory({ level: "JHS" } as any)).toBe(false);
    expect(isCareerAssessmentCompulsory({ level: "SHS" } as any)).toBe(false);
    expect(isCareerAssessmentCompulsory(undefined)).toBe(false);
  });

  it("enforces only the persisted compulsory flag", () => {
    expect(isCareerAssessmentCompulsory({ careerAssessmentRequired: true })).toBe(true);
    expect(isCareerAssessmentCompulsory({ careerAssessmentRequired: false })).toBe(false);
  });
});
