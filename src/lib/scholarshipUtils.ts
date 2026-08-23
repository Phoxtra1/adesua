export type ScholarshipAppStatus =
  | "Scheduled to Open"
  | "Applications Open"
  | "Applications Closed"
  | "Date Not Confirmed";

export interface ScholarshipStatusInfo {
  status: ScholarshipAppStatus;
  label: string;
  badgeClass: string;
  formattedOpening?: string;
  formattedClosing?: string;
}

/**
 * Format ISO string to standard human readable date (UTC+0 / GMT).
 */
export function formatUniversalDate(isoStr?: string): string {
  if (!isoStr) return "";
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(d);
  } catch {
    return "";
  }
}

/**
 * Automatically determine scholarship status based on Dipa discovered opening and closing dates.
 */
export function getScholarshipStatus(
  openingAt?: string,
  closingAt?: string,
  nowIso?: string
): ScholarshipStatusInfo {
  const now = nowIso ? new Date(nowIso) : new Date();
  const nowTime = now.getTime();

  const openDate = openingAt ? new Date(openingAt) : null;
  const openTime = openDate && !isNaN(openDate.getTime()) ? openDate.getTime() : null;

  const closeDate = closingAt ? new Date(closingAt) : null;
  const closeTime = closeDate && !isNaN(closeDate.getTime()) ? closeDate.getTime() : null;

  const formattedOpening = openTime ? formatUniversalDate(openingAt) : undefined;
  const formattedClosing = closeTime ? formatUniversalDate(closingAt) : undefined;

  // Case 1: No reliable opening or closing date found
  if (!openTime && !closeTime) {
    return {
      status: "Date Not Confirmed",
      label: "Date Not Confirmed",
      badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
    };
  }

  // Case 2: Opening date is in the future
  if (openTime && nowTime < openTime) {
    return {
      status: "Scheduled to Open",
      label: `Scheduled to Open: ${formattedOpening}`,
      badgeClass: "bg-amber-50 text-amber-800 border-amber-300 font-semibold",
      formattedOpening,
      formattedClosing,
    };
  }

  // Case 3: Closing date has passed
  if (closeTime && nowTime > closeTime) {
    return {
      status: "Applications Closed",
      label: `Applications Closed (${formattedClosing})`,
      badgeClass: "bg-rose-50 text-rose-800 border-rose-300 font-semibold",
      formattedOpening,
      formattedClosing,
    };
  }

  // Case 4: Currently open (either opening date passed, or closing date in future)
  return {
    status: "Applications Open",
    label: formattedClosing ? `Applications Open — Closes ${formattedClosing}` : "Applications Open",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-300 font-semibold",
    formattedOpening,
    formattedClosing,
  };
}

/**
 * Format full scholarship intel record into clean copyable text for the admin.
 */
export function formatIntelRecordToCopyableText(record: {
  scholarshipTitle: string;
  provider: string;
  institution: string;
  country: string;
  degreeLevel: string;
  academicProgrammes: string;
  fundingCoverage: string;
  eligibilityRequirements: string;
  languageProficiencyRequirement?: string;
  openingDate?: string;
  applicationDeadline?: string;
  applicationMethod?: string;
  officialApplicationUrl: string;
  sourceUrl: string;
}): string {
  const statusInfo = getScholarshipStatus(record.openingDate, record.applicationDeadline);
  const lines: string[] = [
    `SCHOLARSHIP TITLE: ${record.scholarshipTitle}`,
    `PROVIDER / SPONSOR: ${record.provider}`,
    `INSTITUTION: ${record.institution}`,
    `COUNTRY SCOPE: ${record.country}`,
    `TARGET LEARNER GROUP: ${record.degreeLevel}`,
    `COVERED PROGRAMMES: ${record.academicProgrammes}`,
    `FUNDING COVERAGE: ${record.fundingCoverage}`,
    `APPLICATION STATUS: ${statusInfo.label}`,
    `OPENING DATE: ${record.openingDate ? formatUniversalDate(record.openingDate) : "Not Confirmed"}`,
    `CLOSING DEADLINE: ${record.applicationDeadline ? formatUniversalDate(record.applicationDeadline) : "Not Confirmed"}`,
    `APPLICATION METHOD: ${record.applicationMethod || "Online Portal Direct Application"}`,
    `ELIGIBILITY REQUIREMENTS: ${record.eligibilityRequirements}`,
  ];

  if (record.languageProficiencyRequirement) {
    lines.push(`LANGUAGE PROFICIENCY REQUIREMENT: ${record.languageProficiencyRequirement}`);
  }

  lines.push(`OFFICIAL APPLICATION PORTAL: ${record.officialApplicationUrl}`);
  lines.push(`SOURCE VERIFICATION LINK: ${record.sourceUrl}`);

  return lines.join("\n");
}
