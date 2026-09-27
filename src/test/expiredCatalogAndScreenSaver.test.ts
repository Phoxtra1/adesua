import { describe, it, expect, beforeEach } from "vitest";
import { isDeadlinePassed, getScholarshipStatus } from "@/lib/scholarshipUtils";

describe("Screen Lock & Expired Catalog Automated Removal Test Suite", () => {
  beforeEach(() => {
    if (typeof localStorage !== "undefined") {
      localStorage.clear();
    }
  });

  describe("isDeadlinePassed Utility", () => {
    it("returns false if no deadline is provided", () => {
      expect(isDeadlinePassed("")).toBe(false);
      expect(isDeadlinePassed(undefined)).toBe(false);
    });

    it("detects expired date-only deadline (after 12:00am following day)", () => {
      // Deadline was yesterday: 2025-01-10
      // Current time is today: 2025-01-11T00:00:01Z
      const pastDeadline = "2025-01-10";
      const nowIso = "2025-01-11T00:00:01Z";
      expect(isDeadlinePassed(pastDeadline, nowIso)).toBe(true);
    });

    it("keeps scholarship active on the deadline day before 12:00am next day", () => {
      // Deadline is today: 2025-05-20
      // Current time is 11:59pm today: 2025-05-20T23:59:00Z
      const todayDeadline = "2025-05-20";
      const nowIso = "2025-05-20T23:59:00Z";
      expect(isDeadlinePassed(todayDeadline, nowIso)).toBe(false);
    });

    it("automatically expires at 12:00am midnight after the deadline date", () => {
      // Deadline is today: 2025-05-20
      // Current time is 12:00:01am tomorrow: 2025-05-21T00:00:01Z
      const deadline = "2025-05-20";
      const midnightAfter = "2025-05-21T00:00:01Z";
      expect(isDeadlinePassed(deadline, midnightAfter)).toBe(true);
    });

    it("handles explicit ISO timestamps with exact times", () => {
      const explicitDeadline = "2025-06-15T18:00:00Z";
      const beforeTime = "2025-06-15T17:59:00Z";
      const afterTime = "2025-06-15T18:01:00Z";

      expect(isDeadlinePassed(explicitDeadline, beforeTime)).toBe(false);
      expect(isDeadlinePassed(explicitDeadline, afterTime)).toBe(true);
    });
  });

  describe("getScholarshipStatus Status Calculation", () => {
    it("reports Applications Closed when deadline has passed", () => {
      const closingAt = "2025-03-01T23:59:59Z";
      const nowIso = "2025-03-02T10:00:00Z";
      const statusInfo = getScholarshipStatus(undefined, closingAt, nowIso);
      expect(statusInfo.status).toBe("Applications Closed");
    });

    it("reports Applications Open when closingAt is in the future", () => {
      const closingAt = "2026-12-31T23:59:59Z";
      const nowIso = "2025-01-01T10:00:00Z";
      const statusInfo = getScholarshipStatus(undefined, closingAt, nowIso);
      expect(statusInfo.status).toBe("Applications Open");
    });
  });
});
