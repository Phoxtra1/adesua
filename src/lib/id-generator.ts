/**
 * Generates a clean, uppercase alphanumeric string of specified length.
 * Uses unambiguous characters (excluding easily confused ones like 0, O, 1, I).
 */
export function generateAlphanumeric(length = 6): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

/**
 * Generates an alphanumeric Examiner ID (e.g. AS-9K3M8P)
 */
export function generateExaminerId(): string {
  return `AS-${generateAlphanumeric(6)}`;
}

/**
 * Legacy alias for Adesua ID generation
 */
export function generateAdesuaId(): string {
  return generateExaminerId();
}

/**
 * Generates an alphanumeric Recovery Code (e.g. REC-8K3M-9P2X)
 */
export function generateRecoveryCode(): string {
  return `REC-${generateAlphanumeric(4)}-${generateAlphanumeric(4)}`;
}

/**
 * Legacy alias for Recovery ID generation
 */
export function generateRecoveryId(): string {
  return generateRecoveryCode();
}

/**
 * Generates an alphanumeric Org ID (e.g. ORG-K9M3P8)
 */
export function generateOrgId(): string {
  return `ORG-${generateAlphanumeric(6)}`;
}

/**
 * Generates an alphanumeric User ID (e.g. USR-EX-8K3M9P2R)
 */
export function generateUserId(prefix = "USR-EX"): string {
  return `${prefix}-${generateAlphanumeric(8)}`;
}

/**
 * Generates an alphanumeric Exam ID (e.g. EXAM-2026-9K3M8)
 */
export function generateExamId(): string {
  const year = new Date().getFullYear();
  return `EXAM-${year}-${generateAlphanumeric(5)}`;
}

/**
 * Generates an alphanumeric Script ID (e.g. SCR-9K3M8P2)
 */
export function generateScriptId(): string {
  return `SCR-${generateAlphanumeric(7)}`;
}

/**
 * Generates an alphanumeric Candidate ID (e.g. AD26-K9M3P8)
 */
export function generateCandidateId(): string {
  return `AD26-${generateAlphanumeric(6)}`;
}

/**
 * Generates an alphanumeric Marking Item ID (e.g. MARK-8K3M9P2R)
 */
export function generateMarkingItemId(): string {
  return `MARK-${generateAlphanumeric(8)}`;
}

/**
 * Generates an alphanumeric Subscription ID (e.g. SUB-9K3M8P2R)
 */
export function generateSubscriptionId(): string {
  return `SUB-${generateAlphanumeric(8)}`;
}

/**
 * Generates an alphanumeric Audit Log ID (e.g. AUD-8K3M9P2R)
 */
export function generateAuditLogId(): string {
  return `AUD-${generateAlphanumeric(8)}`;
}

export function isValidPin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}
