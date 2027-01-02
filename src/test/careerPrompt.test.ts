import { describe, expect, it } from "vitest";
import { buildCareerPrompt } from "../../supabase/functions/career-search/careerPrompt";

describe("Career Center research prompt", () => {
  it("selects international destinations by career fit rather than a fixed country order", () => {
    const prompt = buildCareerPrompt("journalism", "SHS", "Accra, Ghana");
    expect(prompt).toContain("CAREER-FIRST GLOBAL GEOGRAPHY");
    expect(prompt).toContain("Never use a fixed country list, default destination, geographic quota or country stereotype");
    expect(prompt).toContain("career-specific reason");
    expect(prompt).toContain("The learner's location is context");
    expect(prompt).toContain("do not automatically put them first or limit the learner to Ghana or Africa");
    expect(prompt).not.toContain("Iceland");
    expect(prompt).not.toContain("Switzerland");
  });

  it("requires SHS subjects without asking the model to list SHS schools", () => {
    const prompt = buildCareerPrompt("medicine", "SHS", "Accra, Ghana");
    expect(prompt).toContain("SECONDARY-SCHOOL SUBJECT GUIDANCE IS REQUIRED");
    expect(prompt).toContain("coreSubjects");
    expect(prompt).toContain("recommendedElectives");
    expect(prompt).toContain("Never list or recommend named Senior High Schools");
    expect(prompt).toContain("Do not name SHSs");
  });

  it("explains journalism reporting and investigative work separately from presenting", () => {
    const prompt = buildCareerPrompt("journalist", "JHS", "Accra, Ghana");
    expect(prompt).toContain("finding and verifying evidence");
    expect(prompt).toContain("field reporting");
    expect(prompt).toContain("presenting/hosting/reading a news bulletin");
  });

  it("uses learner location for relevant opportunities without making it the global career limit", () => {
    const prompt = buildCareerPrompt("medicine", "SHS", "Reykjavik, Iceland");
    expect(prompt).toContain("The learner's location is context");
    expect(prompt).toContain("eligibility for scholarships and funding, apprenticeships");
    expect(prompt).toContain("If the strongest route is outside the learner's home country");
    expect(prompt).not.toContain("GEOGRAPHIC PRIORITY");
  });
});
