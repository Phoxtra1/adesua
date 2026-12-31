export const REQUIRED_CAREER_ASSESSMENT_SECTION = "Multi-Stage Profile";

export function requiresCareerAssessmentForLevel(level?: string | null): boolean {
  return level === "JHS" || level === "SHS";
}

/**
 * The persisted flag, not the learner's current level, determines compulsory
 * access. This keeps every pre-rollout account exempt even when it is JHS/SHS.
 */
export function isCareerAssessmentCompulsory(
  user?: { careerAssessmentRequired?: boolean | null } | null,
): boolean {
  return user?.careerAssessmentRequired === true;
}
