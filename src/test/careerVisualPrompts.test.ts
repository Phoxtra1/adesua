import { describe, expect, it } from "vitest";
import {
  buildCareerImageSearchQuery,
  buildCareerVisualPrompts,
} from "../../supabase/functions/career-search/visualPrompts";

describe("Career Center visual prompts", () => {
  it("shows the difference between investigative journalism, field reporting and presenting", () => {
    const prompts = buildCareerVisualPrompts("journalist", "Journalist");
    expect(prompts).toHaveLength(3);
    expect(prompts[0].caption.toLowerCase()).toContain("investigative journalism");
    expect(prompts[0].prompt.toLowerCase()).toContain("verifying facts");
    expect(prompts[1].caption.toLowerCase()).toContain("field reporting");
    expect(prompts[1].prompt.toLowerCase()).toContain("on-location interview");
    expect(prompts[2].caption.toLowerCase()).toContain("news presenting");
    expect(prompts[2].prompt.toLowerCase()).toContain("broadcast studio");
  });

  it("shows doctors carrying out real clinical work", () => {
    const prompts = buildCareerVisualPrompts("physician", "Medical Doctor");
    expect(prompts).toHaveLength(3);
    expect(prompts[0].prompt.toLowerCase()).toContain("patient");
    expect(prompts[1].prompt.toLowerCase()).toContain("stethoscope");
    expect(prompts[2].prompt.toLowerCase()).toContain("hospital ward");
  });

  it("distinguishes financial traders from market traders", () => {
    const financial = buildCareerVisualPrompts("stock trader", "Financial Trader");
    const market = buildCareerVisualPrompts("market trader", "Trader");
    expect(financial[0].prompt.toLowerCase()).toContain("market charts");
    expect(market[0].prompt.toLowerCase()).toContain("market stall");
  });

  it("shows business owners managing real operations", () => {
    const prompts = buildCareerVisualPrompts("businessman", "Business Owner");
    expect(prompts).toHaveLength(3);
    expect(prompts[0].prompt.toLowerCase()).toContain("checking stock and orders");
    expect(prompts[1].prompt.toLowerCase()).toContain("cash flow");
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

  it("searches for journalist activities instead of generic office portraits", () => {
    const query = buildCareerImageSearchQuery("Journalism", "Investigative Journalist");
    expect(query).toContain("field reporting");
    expect(query).toContain("interview");
    expect(query).toContain("investigative journalism");
  });

  it("searches for relevant health and finance workplace scenes", () => {
    expect(buildCareerImageSearchQuery("doctor", "Physician")).toContain("patient consultation");
    expect(buildCareerImageSearchQuery("banker", "Banking")).toContain("bank branch");
  });

  it("uses a useful career-specific fallback query for other professions", () => {
    expect(buildCareerImageSearchQuery("solar technician", "Solar Technician").toLowerCase()).toContain("solar technician");
  });
});
