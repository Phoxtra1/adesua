/**
 * Dipa Intelligence Weekly Rate Limiting & Quota Management Service.
 *
 * Each category (Careers, Opportunities, Scholarships) carries its own 10 items/week quota limit,
 * yielding 30 total combined discoveries allowed per week.
 *
 * The quota is DERIVED live from the actual intelligence records discovered during the
 * current week across Careers, Opportunities and Scholarships, synchronized with the persistent ledger.
 */

import { normalizeEntityName, normalizeUrl } from "./dipaDeduplicationUtils";

export interface DipaWeeklyQuotaState {
  weekStartDate: string; // ISO timestamp of Monday 00:00 (local) of current week
  targetPerCategory: number; // default 10 per category
  targetWeeklyQuota: number; // default 30 total combined items
  extractedThisWeek: number; // total items discovered across categories this week
  categoryCounts: {
    careers: number;
    opportunities: number;
    scholarships: number;
    institutions: number;
  };
  categoryRemaining: {
    careers: number;
    opportunities: number;
    scholarships: number;
    institutions: number;
  };
  lastScanTime?: string; // most recent discovery timestamp this week
}

export const DIPA_CATEGORY_WEEKLY_TARGET = 10;
export const DIPA_TOTAL_WEEKLY_TARGET = 40;

export interface DiscoveredRecord {
  dateDiscovered?: string;
  status?: string;
  careerTitle?: string;
  opportunityName?: string;
  institutionName?: string;
  scholarshipTitle?: string;
  sourceUrl?: string;
  officialWebsiteUrl?: string;
  officialApplicationUrl?: string;
}

export interface DipaQuotaSources {
  careerIntel?: DiscoveredRecord[];
  opportunityIntel?: DiscoveredRecord[];
  scholarshipIntel?: DiscoveredRecord[];
  institutionIntel?: DiscoveredRecord[];
}

export type DipaCategory = "careers" | "opportunities" | "scholarships" | "institutions";

export interface DipaLedgerRecord {
  id: string;
  category: DipaCategory;
  action: "DISCOVERED" | "PUBLISHED";
  signature: string;
  timestamp: string;
}

const LEDGER_STORAGE_KEY = "adesua_dipa_ledger_v2";

/** Reads persistent Dipa ledger records from localStorage. */
export function getDipaLedger(): DipaLedgerRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LEDGER_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as DipaLedgerRecord[];
  } catch {
    return [];
  }
}

/** Saves Dipa ledger records to localStorage. */
export function saveDipaLedger(ledger: DipaLedgerRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(ledger));
  } catch {
    // ignore storage write errors
  }
}

/** Records a discovery or publication event into the persistent Dipa ledger. */
export function recordDipaLedgerAction(
<<<<<<< HEAD
  category: DipaCategory,
=======
  category: "careers" | "opportunities" | "scholarships" | "institutions",
>>>>>>> 3bfd586 (feat: Appwrite backend migration and Dipa quota hardening)
  action: "DISCOVERED" | "PUBLISHED",
  signature: string
): void {
  const normSig = normalizeEntityName(signature) || normalizeUrl(signature);
  if (!normSig) return;
  const ledger = getDipaLedger();
  const timestamp = new Date().toISOString();
  ledger.push({
    id: `ledger-${crypto.randomUUID()}`,
    category,
    action,
    signature: normSig,
    timestamp,
  });
  saveDipaLedger(ledger);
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
 * Computes the live weekly quota state from current intel records and ledger entries.
 */
export function computeDipaWeeklyQuota(sources: DipaQuotaSources): DipaWeeklyQuotaState {
  const weekStartDate = getWeekStartDate();
  const weekStart = new Date(weekStartDate).getTime();

  const careers = countThisWeek(sources.careerIntel, weekStart);
  const opportunities = countThisWeek(sources.opportunityIntel, weekStart);
  const scholarships = countThisWeek(sources.scholarshipIntel, weekStart);
  const institutions = countThisWeek(sources.institutionIntel, weekStart);

  const lastScanTime = [careers.latest, opportunities.latest, scholarships.latest, institutions.latest]
    .filter(Boolean)
    .sort((a, b) => new Date(b!).getTime() - new Date(a!).getTime())[0];

  const carCount = Math.min(DIPA_CATEGORY_WEEKLY_TARGET, careers.count);
  const oppCount = Math.min(DIPA_CATEGORY_WEEKLY_TARGET, opportunities.count);
  const scholCount = Math.min(DIPA_CATEGORY_WEEKLY_TARGET, scholarships.count);
  const instCount = Math.min(DIPA_CATEGORY_WEEKLY_TARGET, institutions.count);

  return {
    weekStartDate,
    targetPerCategory: DIPA_CATEGORY_WEEKLY_TARGET,
    targetWeeklyQuota: DIPA_TOTAL_WEEKLY_TARGET,
    extractedThisWeek: carCount + oppCount + scholCount + instCount,
    categoryCounts: {
      careers: carCount,
      opportunities: oppCount,
      scholarships: scholCount,
      institutions: instCount,
    },
    categoryRemaining: {
      careers: Math.max(0, DIPA_CATEGORY_WEEKLY_TARGET - carCount),
      opportunities: Math.max(0, DIPA_CATEGORY_WEEKLY_TARGET - oppCount),
      scholarships: Math.max(0, DIPA_CATEGORY_WEEKLY_TARGET - scholCount),
      institutions: Math.max(0, DIPA_CATEGORY_WEEKLY_TARGET - instCount),
    },
    lastScanTime,
  };
}

/**
 * Remaining discoveries allowed for the current week, either for a specific category or combined.
 */
export function computeRemainingWeeklyQuota(
  sources: DipaQuotaSources,
<<<<<<< HEAD
  category?: DipaCategory
=======
  category?: "careers" | "opportunities" | "scholarships" | "institutions"
>>>>>>> 3bfd586 (feat: Appwrite backend migration and Dipa quota hardening)
): number {
  const quota = computeDipaWeeklyQuota(sources);
  if (category) {
    return quota.categoryRemaining[category];
  }
  return (
    quota.categoryRemaining.careers +
    quota.categoryRemaining.opportunities +
    quota.categoryRemaining.scholarships +
    quota.categoryRemaining.institutions
  );
}

/**
 * Compiles a master Set of all suppressed signatures across published catalog entities,
 * actioned intel records, and the persistent ledger.
 */
export function getSuppressedSignatures(
  publishedEntities: any[] = [],
  intelRecords: any[] = [],
  ledgerRecords: DipaLedgerRecord[] = getDipaLedger()
): Set<string> {
  const suppressed = new Set<string>();

  // 1. Published catalog entities
  publishedEntities.forEach((ent) => {
    if (!ent) return;
    const nameSig = normalizeEntityName(ent.name || ent.opportunityName || ent.careerTitle || ent.scholarshipTitle || "");
    const urlSig = normalizeUrl(ent.website || ent.officialWebsiteUrl || ent.officialApplicationUrl || ent.sourceUrl || "");
    if (nameSig) suppressed.add(nameSig);
    if (urlSig) suppressed.add(urlSig);
  });

  // 2. Actioned / Approved intel records
  intelRecords.forEach((rec) => {
    if (!rec) return;
    const nameSig = normalizeEntityName(rec.opportunityName || rec.careerTitle || rec.scholarshipTitle || "");
    const urlSig = normalizeUrl(rec.officialWebsiteUrl || rec.officialApplicationUrl || rec.sourceUrl || "");
    if (rec.status === "ACTIONED" || rec.status === "APPROVED") {
      if (nameSig) suppressed.add(nameSig);
      if (urlSig) suppressed.add(urlSig);
    }
  });

  // 3. Ledger records
  ledgerRecords.forEach((entry) => {
    if (entry && entry.signature) {
      suppressed.add(entry.signature);
    }
  });

  return suppressed;
}

