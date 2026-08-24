/**
 * Dipa Intelligence Weekly Rate Limiting & Quota Management Service.
 * Ensures Dipa fetches up to a target of 10 combined items per week across Careers, Institutions, and Scholarships.
 */

export interface DipaWeeklyQuotaState {
  weekStartDate: string; // ISO date string of start of current week (Monday 00:00 GMT)
  extractedThisWeek: number; // total items extracted across all categories this week
  targetWeeklyQuota: number; // default 10 combined items
  categoryCounts: {
    careers: number;
    institutions: number;
    scholarships: number;
  };
  lastScanTime?: string;
}

/**
 * Calculates ISO timestamp for Monday 00:00:00 GMT of the current week.
 */
export function getWeekStartDate(date: Date = new Date()): string {
  const d = new Date(date);
  const day = d.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is Sunday
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday.toISOString();
}

const QUOTA_STORAGE_KEY = "adesua_dipa_weekly_quota_v1";

/**
 * Gets or initializes the active weekly quota state.
 * Automatically resets when crossing into a new calendar week.
 */
export function getDipaWeeklyQuota(): DipaWeeklyQuotaState {
  const currentWeekStart = getWeekStartDate();
  try {
    const stored = localStorage.getItem(QUOTA_STORAGE_KEY);
    if (stored) {
      const parsed: DipaWeeklyQuotaState = JSON.parse(stored);
      if (parsed.weekStartDate === currentWeekStart) {
        return parsed;
      }
    }
  } catch {
    /* ignore storage errors */
  }

  const initial: DipaWeeklyQuotaState = {
    weekStartDate: currentWeekStart,
    extractedThisWeek: 0,
    targetWeeklyQuota: 10,
    categoryCounts: {
      careers: 0,
      institutions: 0,
      scholarships: 0,
    },
    lastScanTime: new Date().toISOString(),
  };

  saveDipaWeeklyQuota(initial);
  return initial;
}

/**
 * Persists weekly quota state to storage.
 */
export function saveDipaWeeklyQuota(quota: DipaWeeklyQuotaState): void {
  try {
    localStorage.setItem(QUOTA_STORAGE_KEY, JSON.stringify(quota));
  } catch {
    /* ignore storage errors */
  }
}

/**
 * Updates quota state when new items are extracted.
 */
export function recordExtractionQuota(
  category: "careers" | "institutions" | "scholarships",
  count: number
): DipaWeeklyQuotaState {
  const quota = getDipaWeeklyQuota();
  quota.categoryCounts[category] += count;
  quota.extractedThisWeek =
    quota.categoryCounts.careers +
    quota.categoryCounts.institutions +
    quota.categoryCounts.scholarships;
  quota.lastScanTime = new Date().toISOString();
  saveDipaWeeklyQuota(quota);
  return quota;
}

/**
 * Calculates remaining available quota for the current week.
 */
export function getRemainingWeeklyQuota(): number {
  const quota = getDipaWeeklyQuota();
  return Math.max(0, quota.targetWeeklyQuota - quota.extractedThisWeek);
}
