/**
 * Dipa Discovery Ledger
 * ---------------------
 * A durable record of EVERY item Dipa has ever discovered or published, and when.
 *
 * Why it exists:
 *  1. Weekly quota truth — the banner used to read the live intel arrays, so as soon as a
 *     discovery was published (or dismissed) it vanished from the arrays and the banner fell
 *     back to "0 / 10" even though 10 items had genuinely been fetched that week.
 *     The ledger keeps the weekly tally independent of review/publish actions.
 *  2. Permanent anti-repetition — once an institution / career / scholarship has been
 *     discovered or published, its signature stays in the ledger forever, so Dipa will not
 *     surface it again on any future scan, on any device reload.
 */

import { normalizeEntityName, normalizeUrl } from "./dipaDeduplicationUtils";

export type LedgerKind = "career" | "opportunity" | "scholarship";

export interface LedgerEntry {
  kind: LedgerKind;
  nameKey: string;
  urlKey?: string;
  label: string;
  discoveredAt: string;
  publishedAt?: string;
}

const STORAGE_KEY = "adesua.dipa.discovery.ledger.v1";

function readAll(): LedgerEntry[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LedgerEntry[]) : [];
  } catch {
    return [];
  }
}

function writeAll(entries: LedgerEntry[]) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(-2000)));
  } catch {
    /* storage full or unavailable — ledger degrades gracefully */
  }
}

export function getLedger(): LedgerEntry[] {
  return readAll();
}

/** All signatures (names + urls) Dipa must never surface again for a given kind. */
export function getSuppressedSignatures(kind: LedgerKind): Set<string> {
  const set = new Set<string>();
  for (const e of readAll()) {
    if (e.kind !== kind) continue;
    if (e.nameKey) set.add(e.nameKey);
    if (e.urlKey) set.add(e.urlKey);
  }
  return set;
}

export function isAlreadyKnown(kind: LedgerKind, name: string, url?: string): boolean {
  const suppressed = getSuppressedSignatures(kind);
  const nameKey = normalizeEntityName(name);
  const urlKey = normalizeUrl(url);
  return Boolean((nameKey && suppressed.has(nameKey)) || (urlKey && suppressed.has(urlKey)));
}

/** Record newly discovered items. Existing signatures are refreshed, never duplicated. */
export function recordDiscoveries(
  kind: LedgerKind,
  items: { name: string; url?: string }[],
  discoveredAt: string = new Date().toISOString(),
) {
  if (!items.length) return;
  const entries = readAll();
  for (const item of items) {
    const nameKey = normalizeEntityName(item.name);
    const urlKey = normalizeUrl(item.url);
    if (!nameKey && !urlKey) continue;
    const exists = entries.some(
      (e) => e.kind === kind && ((nameKey && e.nameKey === nameKey) || (urlKey && e.urlKey === urlKey)),
    );
    if (exists) continue;
    entries.push({ kind, nameKey, urlKey: urlKey || undefined, label: item.name, discoveredAt });
  }
  writeAll(entries);
}

/** Flag an item as published to the public catalog (kept suppressed forever). */
export function recordPublished(kind: LedgerKind, name: string, url?: string) {
  const entries = readAll();
  const nameKey = normalizeEntityName(name);
  const urlKey = normalizeUrl(url);
  const now = new Date().toISOString();
  const match = entries.find(
    (e) => e.kind === kind && ((nameKey && e.nameKey === nameKey) || (urlKey && e.urlKey === urlKey)),
  );
  if (match) {
    match.publishedAt = now;
  } else {
    entries.push({ kind, nameKey, urlKey: urlKey || undefined, label: name, discoveredAt: now, publishedAt: now });
  }
  writeAll(entries);
}

/** Counts of items discovered on/after the given week start, per category. */
export function countLedgerSince(weekStartMs: number): {
  careers: number;
  opportunities: number;
  scholarships: number;
  latest?: string;
} {
  let careers = 0;
  let opportunities = 0;
  let scholarships = 0;
  let latest: string | undefined;

  for (const e of readAll()) {
    const ts = new Date(e.discoveredAt).getTime();
    if (Number.isNaN(ts) || ts < weekStartMs) continue;
    if (e.kind === "career") careers += 1;
    else if (e.kind === "opportunity") opportunities += 1;
    else if (e.kind === "scholarship") scholarships += 1;
    if (!latest || ts > new Date(latest).getTime()) latest = e.discoveredAt;
  }

  return { careers, opportunities, scholarships, latest };
}
