import { describe, expect, it } from "vitest";
import { FEATURE_TIER, PLANS, hasTierAccess } from "@/lib/pricing";

describe("Pro feature entitlements", () => {
  it("places Career Center and Code Practice in the Pro tier", () => {
    expect(FEATURE_TIER.careerCenter).toBe("pro");
    expect(FEATURE_TIER.codePractice).toBe("pro");
    const proFeatures = PLANS.find((plan) => plan.key === "pro")?.features.join(" ") || "";
    expect(proFeatures).toContain("Career Center");
    expect(proFeatures).toContain("Code Practice");
  });

  it("does not mislabel Code Practice as ICT MasterClass", () => {
    const proFeatures = PLANS.find((plan) => plan.key === "pro")?.features.join(" ") || "";
    expect(proFeatures).toContain("Code Practice");
    expect(proFeatures).not.toContain("ICT MasterClass");
    expect(PLANS.find((plan) => plan.key === "basic")?.features.join(" ")).toContain("ICT MasterClass");
  });

  it("requires an active Pro plan when Test Mode is off", () => {
    expect(hasTierAccess("none", "pro", { testMode: false, ready: true })).toBe(false);
    expect(hasTierAccess("basic", "pro", { testMode: false, ready: true })).toBe(false);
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
