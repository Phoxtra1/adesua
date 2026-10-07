/**
 * Canonical identity format for the whole platform: `PREFIX-XXX-XXXX`.
 * Adesua (learner/user) IDs always use `AS-XXX-XXXX`.
 * Recovery IDs always use `RC-XXX-XXXX`.
 * Referral and Examiner subsystems reuse the same shape with their own prefix.
 */

/**
 * Generates a clean, uppercase alphanumeric string of specified length.
 * Uses unambiguous characters (excluding easily confused ones like 0, O, 1, I).
 */
export function generateAlphanumeric(length = 6): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

/** Builds an ID in the canonical `PREFIX-XXX-XXXX` format. */
export function generateFormattedId(prefix: string): string {
  const clean = prefix.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() || "AS";
  return `${clean}-${generateAlphanumeric(3)}-${generateAlphanumeric(4)}`;
}

/** Matches the canonical `PREFIX-XXX-XXXX` format. */
export function isCanonicalId(value: string, prefix?: string): boolean {
  const p = prefix ? prefix.toUpperCase() : "[A-Z]{2,4}";
  return new RegExp(`^${p}-[A-Z0-9]{3}-[A-Z0-9]{4}$`).test((value || "").toUpperCase());
}

/**
 * Generates an Adesua / Examiner account ID (e.g. AS-9K3-M8P2)
 */
export function generateExaminerId(): string {
  return generateFormattedId("AS");
}

/**
 * Legacy alias for Adesua ID generation
 */
export function generateAdesuaId(): string {
  return generateExaminerId();
}

/**
 * Generates a Recovery ID (e.g. RC-8K3-M9P2)
 */
export function generateRecoveryCode(): string {
  return generateFormattedId("RC");
}

/**
 * Legacy alias for Recovery ID generation
 */
export function generateRecoveryId(): string {
  return generateRecoveryCode();
}

/** Referral partner code (e.g. RF-K9M-3P82) */
export function generateReferralCode(): string {
  return generateFormattedId("RF");
}

/** Organisation ID (e.g. ORG-K9M-3P82) */
export function generateOrgId(): string {
  return generateFormattedId("ORG");
}

/** Internal user record ID (e.g. USR-8K3-M9P2) */
export function generateUserId(prefix = "USR"): string {
  return generateFormattedId(prefix);
}

/** Examination ID (e.g. EXM-9K3-M8P2) */
export function generateExamId(): string {
  return generateFormattedId("EXM");
}

/** Script ID (e.g. SCR-9K3-M8P2) */
export function generateScriptId(): string {
  return generateFormattedId("SCR");
}

/** Candidate ID (e.g. CND-K9M-3P82) */
export function generateCandidateId(): string {
  return generateFormattedId("CND");
}

/** Marking item ID (e.g. MRK-8K3-M9P2) */
export function generateMarkingItemId(): string {
  return generateFormattedId("MRK");
}

/** Subscription ID (e.g. SUB-9K3-M8P2) */
export function generateSubscriptionId(): string {
  return generateFormattedId("SUB");
}

/** Audit log ID (e.g. AUD-8K3-M9P2) */
export function generateAuditLogId(): string {
  return generateFormattedId("AUD");
}

export function isValidPin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

/**
 * Computes a secure salted hash of a 6-digit PIN for offline authentication.
 * Plain text PINs are never stored in plain text on the device.
 */
export function hashPinSync(pin: string, salt = "adesua_pin_salt_v1"): string {
  if (!pin) return "";
  const str = `${salt}:${pin}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x27d4eb2f;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 16777619);
    h2 ^= code + i;
    h2 = Math.imul(h2, 1000003);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const part2 = (h2 >>> 0).toString(16).padStart(8, "0");
  return `pin_v1_${part1}${part2}`;
}

/**
 * Normalizes an Adesua ID or Examiner ID input for space and hyphen insensitive matching.
 * e.g. "AS - VTSHES", "AS-VTSHES", "AS VTSHES", "as-vtshes", "asvtshes" all format to "AS-VTSHES".
 */
export function normalizeAdesuaId(id: string): string {
  if (!id) return "";
  const raw = id.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  // Canonical: AS-XXX-XXXX
  if (raw.startsWith("AS") && raw.length === 9) {
    return `AS-${raw.slice(2, 5)}-${raw.slice(5)}`;
  }
  if (raw.length === 7 && !raw.startsWith("AS")) {
    return `AS-${raw.slice(0, 3)}-${raw.slice(3)}`;
  }
  // Legacy accounts: AS-XXXXXX
  if (raw.startsWith("AS") && raw.length === 8) {
    return `AS-${raw.slice(2)}`;
  }
  if (raw.length === 6) {
    return `AS-${raw}`;
  }
  return id.replace(/\s+/g, "").toUpperCase();
}

/**
 * Normalizes a Recovery ID or Code input for space and hyphen insensitive matching.
 * e.g. "REC - 8K3M - 9P2X", "REC-8K3M-9P2X", "rec 8k3m 9p2x" all format to "REC-8K3M-9P2X".
 * e.g. "RC - 123 - 4567" formats to "RC-123-4567".
 */
export function normalizeRecoveryCode(code: string): string {
  if (!code) return "";
  const raw = code.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  // Canonical: RC-XXX-XXXX
  if (raw.startsWith("RC") && !raw.startsWith("REC") && raw.length === 9) {
    return `RC-${raw.slice(2, 5)}-${raw.slice(5)}`;
  }
  if (raw.length === 7) {
    return `RC-${raw.slice(0, 3)}-${raw.slice(3)}`;
  }
  // Legacy recovery codes
  if (raw.startsWith("REC") && raw.length === 11) {
    return `REC-${raw.slice(3, 7)}-${raw.slice(7)}`;
  }
  if (raw.startsWith("RC") && raw.length === 10) {
    return `RC-${raw.slice(2, 5)}-${raw.slice(5)}`;
  }
  return code.replace(/\s+/g, "").toUpperCase();
}
