import { describe, expect, it } from "vitest";
import { FEATURE_TIER, PLANS, hasTierAccess } from "@/lib/pricing";

describe("Adesua plan feature entitlements", () => {
  it("places Code Practice in Growth and Career Center in Pro", () => {
    expect(FEATURE_TIER.codePractice).toBe("growth");
    expect(FEATURE_TIER.careerCenter).toBe("pro");

    const growthFeatures = PLANS.find((plan) => plan.key === "growth")?.features.join(" ") || "";
    const proFeatures = PLANS.find((plan) => plan.key === "pro")?.features.join(" ") || "";
    expect(growthFeatures).toContain("Code Practice");
    expect(proFeatures).toContain("Career Center");
    expect(proFeatures).not.toContain("Code Practice");
  });

  it("keeps ICT MasterClass in Basic as a separate feature", () => {
    expect(FEATURE_TIER.ict).toBe("basic");
    const basicFeatures = PLANS.find((plan) => plan.key === "basic")?.features.join(" ") || "";
    expect(basicFeatures).toContain("ICT MasterClass");
    expect(PLANS.find((plan) => plan.key === "growth")?.features.join(" ")).not.toContain("ICT MasterClass");
  });

  it("allows the assessment to be taken free but gates detailed results at Basic", () => {
    expect(FEATURE_TIER.assessment).toBe("free");
    expect(FEATURE_TIER.assessmentResults).toBe("basic");
    expect(hasTierAccess("none", "free", { testMode: false, ready: true })).toBe(true);
    expect(hasTierAccess("none", "basic", { testMode: false, ready: true })).toBe(false);
    expect(hasTierAccess("basic", "basic", { testMode: false, ready: true })).toBe(true);
    expect(hasTierAccess("growth", "basic", { testMode: false, ready: true })).toBe(true);
  });

  it("enforces the Growth and Pro boundaries when Test Mode is off", () => {
    expect(hasTierAccess("basic", "growth", { testMode: false, ready: true })).toBe(false);
    expect(hasTierAccess("growth", "growth", { testMode: false, ready: true })).toBe(true);
    expect(hasTierAccess("growth", "pro", { testMode: false, ready: true })).toBe(false);
    expect(hasTierAccess("pro", "pro", { testMode: false, ready: true })).toBe(true);
  });

  it("bypasses every tier only when Test Mode is on", () => {
    expect(hasTierAccess("none", "pro", { testMode: true, ready: false })).toBe(true);
    expect(hasTierAccess("none", "growth", { testMode: true, ready: false })).toBe(true);
    expect(hasTierAccess("none", "basic", { testMode: true, ready: false })).toBe(true);
  });

  it("fails closed while a paid subscription is still being verified", () => {
    expect(hasTierAccess("pro", "pro", { testMode: false, ready: false })).toBe(false);
  });
});
