import { describe, expect, it } from "vitest";
import { buildCareerVisualPrompts } from "../../supabase/functions/career-search/visualPrompts";

describe("Career Center visual prompts", () => {
  it("shows journalism as radio, field-reporting and television work", () => {
    const prompts = buildCareerVisualPrompts("journalist", "Journalist");
    expect(prompts).toHaveLength(3);
    expect(prompts[0].prompt.toLowerCase()).toContain("radio");
    expect(prompts[0].prompt.toLowerCase()).toContain("mixing console");
    expect(prompts[1].prompt.toLowerCase()).toContain("microphone");
    expect(prompts[2].prompt.toLowerCase()).toContain("television");
  });

  it("shows historians working with sources and archives", () => {
    const prompts = buildCareerVisualPrompts("historian", "Historian");
    expect(prompts).toHaveLength(3);
    expect(prompts[0].prompt.toLowerCase()).toContain("historical letters");
    expect(prompts[1].prompt.toLowerCase()).toContain("archival reading room");
    expect(prompts[2].prompt.toLowerCase()).toContain("museum");
  });

  it("shows archaeologists excavating, recording and studying artefacts", () => {
    const prompts = buildCareerVisualPrompts("archaeologist", "Archaeologist");
    expect(prompts).toHaveLength(3);
    expect(prompts[0].prompt.toLowerCase()).toContain("excavation");
    expect(prompts[1].prompt.toLowerCase()).toContain("artefact");
    expect(prompts[2].prompt.toLowerCase()).toContain("laboratory");
  });

  it("provides three workplace scenes for other professions", () => {
    expect(buildCareerVisualPrompts("solar technician", "Solar Technician")).toHaveLength(3);
  });
});
