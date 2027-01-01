import { describe, expect, it } from "vitest";
import { buildCareerPrompt } from "../../supabase/functions/career-search/careerPrompt";

describe("Career Center research prompt", () => {
  it("prioritizes Ghana, then Africa, then balanced global university options", () => {
    const prompt = buildCareerPrompt("journalism", "SHS", "Accra, Ghana");
    expect(prompt).toContain("Start with strong, verified Ghanaian tertiary institutions");
    expect(prompt).toContain("relevant institutions elsewhere in Africa");
    expect(prompt).toContain("Switzerland");
    expect(prompt).toContain("Do not let Iceland or any one foreign country dominate");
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

  it("uses the learner's own country rather than forcing Ghana for other learners", () => {
    const prompt = buildCareerPrompt("medicine", "SHS", "Reykjavik, Iceland");
    expect(prompt).toContain("learner's stated home country");
    expect(prompt).not.toContain("GEOGRAPHIC PRIORITY FOR A GHANA-BASED LEARNER");
  });
});
