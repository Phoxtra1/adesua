import { extractDomain, normalizeUrl } from "./dipaDeduplicationUtils";

export interface UrlVerificationResult {
  isValid: boolean;
  rejectReason?: string;
  normalizedUrl?: string;
  domain?: string;
}

export interface VerificationCandidate {
  name?: string;
  provider?: string;
  officialApplicationUrl?: string;
  officialWebsiteUrl?: string;
  sourceUrl?: string;
  website?: string;
  deadline?: string;
  closingAt?: string;
  description?: string;
  funding?: string;
  eligibility?: string;
}

/**
 * Patterns that indicate generic, invalid, or search result URLs that must be rejected for live paid display.
 */
const REJECTED_URL_PATTERNS = [
  /\/search\?/i,
  /\/search\//i,
  /\/results\?/i,
  /\/find\?/i,
  /\/category\//i,
  /\/categories\//i,
  /\/tag\//i,
  /\/tags\//i,
  /\/archive\//i,
  /\/blog\/?$/i,
  /\/news\/?$/i,
  /google\.com\/search/i,
  /bing\.com\/search/i,
  /yahoo\.com\/search/i,
  /duckduckgo\.com/i,
  /baidu\.com/i,
  /yandex\.com/i,
  /scholarships360\.org\/search/i,
  /opportunitydesk\.org\/category/i,
  /youthop\.com\/search/i,
];

/**
 * Validates whether an official opportunity/scholarship URL meets mandatory live verification standards.
 */
export function verifyOfficialUrl(urlInput?: string): UrlVerificationResult {
  if (!urlInput || !urlInput.trim()) {
    return { isValid: false, rejectReason: "Missing official URL" };
  }

  const rawUrl = urlInput.trim();

  // Basic URL structure validation
  let parsedUrl: URL;
  try {
    const formattedUrl = rawUrl.startsWith("http://") || rawUrl.startsWith("https://")
      ? rawUrl
      : `https://${rawUrl}`;
    parsedUrl = new URL(formattedUrl);
  } catch {
    return { isValid: false, rejectReason: "Malformed URL format" };
  }

  // Reject non-http(s) protocols
  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    return { isValid: false, rejectReason: "Invalid URL protocol" };
  }

  const fullUrlStr = parsedUrl.toString();
  const domain = parsedUrl.hostname.toLowerCase().replace(/^www\./, "");

  // Reject invalid domains, domain without TLD dot, or localhost/test domains
  if (!domain || !domain.includes(".") || domain === "localhost" || domain === "example.com" || domain === "test.com") {
    return { isValid: false, rejectReason: "Invalid or placeholder domain" };
  }

  // Check for rejected URL patterns (search result pages, category pages, news tag aggregators)
  for (const pattern of REJECTED_URL_PATTERNS) {
    if (pattern.test(fullUrlStr)) {
      return {
        isValid: false,
        rejectReason: "URL is a search-result, category, or generic aggregator page rather than the official opportunity page",
      };
    }
  }

  return {
    isValid: true,
    normalizedUrl: normalizeUrl(fullUrlStr),
    domain,
  };
}

/**
 * Validates full opportunity / scholarship record against mandatory accuracy & verification criteria.
 * Rejects records with invalid URLs, dead/expired deadlines, or missing critical fields.
 */
export function verifyOpportunityCandidate(candidate: VerificationCandidate): {
  isVerified: boolean;
  rejectReason?: string;
  verifiedUrl?: string;
} {
  // 1. Mandatory Name and Provider Check
  const name = candidate.name?.trim();
  const provider = candidate.provider?.trim();
  if (!name || name.toLowerCase().includes("untitled") || name.toLowerCase().includes("discovered opportunity")) {
    return { isVerified: false, rejectReason: "Missing or generic program name" };
  }
  if (!provider || provider.toLowerCase().includes("unknown") || provider.toLowerCase().includes("specified academic institution")) {
    return { isVerified: false, rejectReason: "Missing or unverified host organization" };
  }

  // 2. Mandatory URL verification
  const urlCandidate =
    candidate.officialApplicationUrl ||
    candidate.website ||
    candidate.officialWebsiteUrl ||
    candidate.sourceUrl;

  const urlCheck = verifyOfficialUrl(urlCandidate);
  if (!urlCheck.isValid) {
    return { isVerified: false, rejectReason: urlCheck.rejectReason };
  }

  // 3. Deadline / Expiration check (if deadline/closing date is present)
  const deadlineStr = candidate.deadline || candidate.closingAt;
  if (deadlineStr && deadlineStr.trim()) {
    try {
      const d = new Date(deadlineStr.trim());
      if (!isNaN(d.getTime())) {
        const now = new Date();
        // If date-only format like YYYY-MM-DD, set end-of-day UTC boundary
        if (/^\d{4}-\d{2}-\d{2}$/.test(deadlineStr.trim())) {
          const parts = deadlineStr.trim().split("-").map((p) => parseInt(p, 10));
          const endOfDay = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 23, 59, 59, 999));
          if (now.getTime() > endOfDay.getTime()) {
            return { isVerified: false, rejectReason: "Opportunity deadline has passed" };
          }
        } else if (now.getTime() > d.getTime()) {
          return { isVerified: false, rejectReason: "Opportunity deadline has passed" };
        }
      }
    } catch {
      // Ignore parse failure; allow if no date parsing exception
    }
  }

  return {
    isVerified: true,
    verifiedUrl: urlCheck.normalizedUrl,
  };
}
