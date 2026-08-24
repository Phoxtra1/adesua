/**
 * Utility functions for normalized string, acronym, and domain matching
 * to prevent duplicate extractions across Dipa Intelligence Services.
 */

/**
 * Normalizes entity names (institutions, careers, scholarships) for deduplication.
 * Removes parenthetical acronyms (e.g., "(TTU)", "(KNUST)"), punctuation, extra spaces,
 * and converts to lower case.
 */
export function normalizeEntityName(name: string): string {
  if (!name) return "";
  return name
    .toLowerCase()
    .replace(/\(.*?\)/g, "") // remove parenthetical text
    .replace(/[^a-z0-9\s]/gi, "") // strip special characters and punctuation
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extracts normalized hostname domain from a URL.
 */
export function extractDomain(url?: string): string {
  if (!url || !url.trim()) return "";
  try {
    const raw = url.trim();
    const withProto = raw.startsWith("http://") || raw.startsWith("https://") ? raw : `https://${raw}`;
    const parsed = new URL(withProto);
    return parsed.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return url.toLowerCase().trim().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  }
}

/**
 * Normalizes a URL path for exact address matching.
 * e.g., "https://ttu.edu.gh/portal/apply/" -> "ttu.edu.gh/portal/apply"
 */
export function normalizeUrl(url?: string): string {
  if (!url || !url.trim()) return "";
  return url
    .toLowerCase()
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/$/, "");
}

/**
 * Robust duplicate checker comparing detected entry against existing entries.
 */
export function isEntityDuplicate(
  detectedName: string,
  detectedUrl: string,
  existingName: string,
  existingUrl: string
): boolean {
  const normDetName = normalizeEntityName(detectedName);
  const normExistName = normalizeEntityName(existingName);

  // 1. Exact or high-confidence title match
  if (normDetName && normExistName) {
    if (normDetName === normExistName) return true;
    if (normDetName.length > 6 && normExistName.length > 6) {
      if (normDetName.includes(normExistName) || normExistName.includes(normDetName)) {
        return true;
      }
    }
  }

  // 2. Full normalized URL match
  const normDetUrl = normalizeUrl(detectedUrl);
  const normExistUrl = normalizeUrl(existingUrl);
  if (normDetUrl && normExistUrl && normDetUrl === normExistUrl) {
    return true;
  }

  return false;
}
