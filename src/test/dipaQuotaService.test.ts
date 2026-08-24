import { describe, it, expect, beforeEach } from "vitest";
import {
  getDipaWeeklyQuota,
  recordExtractionQuota,
  getRemainingWeeklyQuota,
  saveDipaWeeklyQuota,
  getWeekStartDate,
  DipaWeeklyQuotaState,
} from "@/services/dipaQuotaService";

describe("Dipa Quota Service", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("initializes with full weekly quota of 10 items", () => {
    const quota = getDipaWeeklyQuota();
    expect(quota.targetWeeklyQuota).toBe(10);
    expect(quota.extractedThisWeek).toBe(0);
    expect(getRemainingWeeklyQuota()).toBe(10);
  });

  it("accurately records extraction across categories and decrements remaining quota", () => {
    const r1 = recordExtractionQuota("careers", 3);
    expect(r1.categoryCounts.careers).toBe(3);
    expect(r1.extractedThisWeek).toBe(3);
    expect(getRemainingWeeklyQuota()).toBe(7);

    const r2 = recordExtractionQuota("scholarships", 4);
    expect(r2.categoryCounts.scholarships).toBe(4);
    expect(r2.extractedThisWeek).toBe(7);
    expect(getRemainingWeeklyQuota()).toBe(3);

    const r3 = recordExtractionQuota("institutions", 3);
    expect(r3.categoryCounts.institutions).toBe(3);
    expect(r3.extractedThisWeek).toBe(10);
    expect(getRemainingWeeklyQuota()).toBe(0);
  });

  it("resets quota when entering a new calendar week", () => {
    const state = getDipaWeeklyQuota();
    recordExtractionQuota("careers", 5);
    expect(getRemainingWeeklyQuota()).toBe(5);

    // Simulate old week state
    const oldWeekState: DipaWeeklyQuotaState = {
      weekStartDate: "2026-01-05T00:00:00.000Z",
      extractedThisWeek: 10,
      targetWeeklyQuota: 10,
      categoryCounts: { careers: 5, institutions: 3, scholarships: 2 },
    };
    saveDipaWeeklyQuota(oldWeekState);

    // Fetching quota should automatically detect expired week and re-initialize
    const freshQuota = getDipaWeeklyQuota();
    expect(freshQuota.extractedThisWeek).toBe(0);
    expect(freshQuota.weekStartDate).toBe(getWeekStartDate());
    expect(getRemainingWeeklyQuota()).toBe(10);
  });
});
