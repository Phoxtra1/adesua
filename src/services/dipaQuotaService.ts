/**
 * Dipa Intelligence Weekly Rate Limiting & Quota Management Service.
 *
 * The quota is DERIVED, never stored: it is computed live from the actual
 * intelligence records discovered during the current week across Careers,
 * Institutions and Scholarships. This guarantees the banner always reflects
 * reality (no stale "0 / 10" after a real scan, no drift between devices).
 */

export interface DipaWeeklyQuotaState {
  weekStartDate: string; // ISO timestamp of Monday 00:00 (local) of the current week
  extractedThisWeek: number; // total items discovered across all categories this week
  targetWeeklyQuota: number; // default 10 combined items
  categoryCounts: {
    careers: number;
    institutions: number;
    scholarships: number;
  };
  lastScanTime?: string; // most recent discovery timestamp this week
}

export const DIPA_WEEKLY_TARGET = 10;

/** Any intel record carries a discovery timestamp. */
export interface DiscoveredRecord {
  dateDiscovered?: string;
}

export interface DipaQuotaSources {
  careerIntel?: DiscoveredRecord[];
  institutionIntel?: DiscoveredRecord[];
  scholarshipIntel?: DiscoveredRecord[];
}

/**
 * Calculates the ISO timestamp for Monday 00:00:00 of the current week.
 */
export function getWeekStartDate(date: Date = new Date()): string {
  const d = new Date(date);
  const day = d.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is Sunday
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday.toISOString();
}

function countThisWeek(records: DiscoveredRecord[] | undefined, weekStart: number): { count: number; latest?: string } {
  let count = 0;
  let latest: string | undefined;
  for (const rec of records ?? []) {
    if (!rec?.dateDiscovered) continue;
    const ts = new Date(rec.dateDiscovered).getTime();
    if (Number.isNaN(ts) || ts < weekStart) continue;
    count += 1;
    if (!latest || ts > new Date(latest).getTime()) latest = rec.dateDiscovered;
  }
  return { count, latest };
}

/**
 * Computes the live weekly quota state from the current intelligence records.
 */
export function computeDipaWeeklyQuota(sources: DipaQuotaSources): DipaWeeklyQuotaState {
  const weekStartDate = getWeekStartDate();
  const weekStart = new Date(weekStartDate).getTime();

  const careers = countThisWeek(sources.careerIntel, weekStart);
  const institutions = countThisWeek(sources.institutionIntel, weekStart);
  const scholarships = countThisWeek(sources.scholarshipIntel, weekStart);

  const lastScanTime = [careers.latest, institutions.latest, scholarships.latest]
    .filter(Boolean)
    .sort((a, b) => new Date(b!).getTime() - new Date(a!).getTime())[0];

  return {
    weekStartDate,
    extractedThisWeek: careers.count + institutions.count + scholarships.count,
    targetWeeklyQuota: DIPA_WEEKLY_TARGET,
    categoryCounts: {
      careers: careers.count,
      institutions: institutions.count,
      scholarships: scholarships.count,
    },
    lastScanTime,
  };
}

/**
 * Remaining combined discoveries allowed for the current week.
 */
export function computeRemainingWeeklyQuota(sources: DipaQuotaSources): number {
  const quota = computeDipaWeeklyQuota(sources);
  return Math.max(0, quota.targetWeeklyQuota - quota.extractedThisWeek);
}
