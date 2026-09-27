import { describe, it, expect } from "vitest";
import {
  computeDipaWeeklyQuota,
  computeRemainingWeeklyQuota,
  getWeekStartDate,
} from "@/services/dipaQuotaService";

const now = new Date().toISOString();
const lastWeek = new Date(new Date(getWeekStartDate()).getTime() - 3 * 86400000).toISOString();

describe("Dipa Quota Service (derived from live discoveries)", () => {
  it("reports a full quota when nothing was discovered this week", () => {
    const quota = computeDipaWeeklyQuota({});
    expect(quota.targetWeeklyQuota).toBe(40);
    expect(quota.extractedThisWeek).toBe(0);
    expect(computeRemainingWeeklyQuota({})).toBe(40);
  });

  it("counts real discoveries across categories in real time", () => {
    const sources = {
      careerIntel: Array.from({ length: 3 }, () => ({ dateDiscovered: now })),
      scholarshipIntel: Array.from({ length: 4 }, () => ({ dateDiscovered: now })),
      opportunityIntel: Array.from({ length: 2 }, () => ({ dateDiscovered: now })),
      institutionIntel: Array.from({ length: 5 }, () => ({ dateDiscovered: now })),
    };
    const quota = computeDipaWeeklyQuota(sources);
    expect(quota.categoryCounts).toEqual({ careers: 3, opportunities: 2, scholarships: 4, institutions: 5 });
    expect(quota.extractedThisWeek).toBe(14);
    expect(computeRemainingWeeklyQuota(sources)).toBe(26);
  });

  it("caps each category at 10 and max total at 40", () => {
    const sources = {
      careerIntel: Array.from({ length: 12 }, () => ({ dateDiscovered: now })),
      scholarshipIntel: Array.from({ length: 10 }, () => ({ dateDiscovered: now })),
      opportunityIntel: Array.from({ length: 10 }, () => ({ dateDiscovered: now })),
      institutionIntel: Array.from({ length: 10 }, () => ({ dateDiscovered: now })),
    };
    const quota = computeDipaWeeklyQuota(sources);
    expect(quota.extractedThisWeek).toBe(40);
    expect(computeRemainingWeeklyQuota(sources)).toBe(0);
  });

  it("ignores discoveries made before the current week", () => {
    const sources = {
      careerIntel: [{ dateDiscovered: lastWeek }, { dateDiscovered: now }],
    };
    const quota = computeDipaWeeklyQuota(sources);
    expect(quota.extractedThisWeek).toBe(1);
    expect(quota.weekStartDate).toBe(getWeekStartDate());
    expect(computeRemainingWeeklyQuota(sources)).toBe(39);
  });
});
