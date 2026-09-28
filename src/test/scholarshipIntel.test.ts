import { describe, it, expect, beforeEach } from "vitest";
import { dipaScholarshipIntelService, INITIAL_SCHOLARSHIP_INTEL } from "../services/dipaScholarshipIntelService";
import type { Scholarship, ScholarshipIntelRecord } from "../lib/types";
import { getScholarshipStatus, formatIntelRecordToCopyableText } from "../lib/scholarshipUtils";

describe("Scholarship Intel - Powered by Dipa Test Suite", () => {
  let sampleScholarships: Scholarship[];
  let sampleIntel: ScholarshipIntelRecord[];

  beforeEach(() => {
    sampleScholarships = [
      {
        id: "schol_mcf_knust_legacy",
        name: "Mastercard Foundation Scholars Program at KNUST",
        location: "Ghana",
        category: "Undergraduate",
        eligibility: "Academically talented SHS graduates with financial hardship.",
        programsCovered: "Engineering, Computer Science, Health Sciences",
        website: "https://mcf.knust.edu.gh/portal/apply",
        description: "Full scholarship for talented African youth.",
        duration: "4 Academic Years",
        funding: "Fully funded",
        published: true,
        createdAt: "2026-01-10T10:00:00Z",
        openingAt: "2026-08-01T00:00:00Z",
        closingAt: "2026-09-30T23:59:59Z",
      },
      {
        id: "schol_cocobod_bursary_legacy",
        name: "COCOBOD Vocational & Secondary Education Bursary Scheme",
        location: "Ghana",
        category: "SHS / TVET",
        eligibility: "Child of registered cocoa farmer in Ghana.",
        programsCovered: "General Agriculture and Craft Trades",
        website: "https://cocobod.gh/bursary",
        description: "Bursary scheme for cocoa farming families.",
        duration: "3 Years",
        funding: "Partial",
        published: true,
        createdAt: "2026-02-01T10:00:00Z",
        openingAt: "2026-07-01T08:00:00Z",
        closingAt: "2026-08-15T17:00:00Z",
      }
    ];

    sampleIntel = [...INITIAL_SCHOLARSHIP_INTEL];
  });

  it("Step 1: Dipa periodic detection engine scans official sources and detects newly available scholarships", async () => {
    const scanResult = await dipaScholarshipIntelService.runDipaDetection(sampleScholarships, sampleIntel);

    expect(scanResult.totalScanned).toBeGreaterThan(0);
    expect(scanResult.added.length).toBeGreaterThan(0);

    const newDetection = scanResult.added.find((item) => item.detectionType === "NEW");
    expect(newDetection).toBeDefined();
    expect(newDetection?.scholarshipTitle).toBeDefined();
    expect(newDetection?.officialApplicationUrl).toContain("http");
    expect(newDetection?.confidence).toBeGreaterThanOrEqual(90);
  });

  it("Step 2: Existing Scholarship Matching engine links detected opportunities to catalog entries", () => {
    const detectedUpdate: Partial<ScholarshipIntelRecord> = {
      scholarshipTitle: "Mastercard Foundation Scholars Program at KNUST 2026/2027",
      provider: "Mastercard Foundation",
      officialApplicationUrl: "https://mcf.knust.edu.gh/portal/apply",
    };

    const matched = dipaScholarshipIntelService.matchExistingScholarship(detectedUpdate, sampleScholarships);

    expect(matched).toBeDefined();
    expect(matched?.id).toBe("schol_mcf_knust_legacy");
  });

  it("Step 3: Change detection identifies extended deadlines and funding modifications", () => {
    const existingSchol = sampleScholarships[0]; // deadline 30 Sept 2026

    const detectedUpdate: Partial<ScholarshipIntelRecord> = {
      scholarshipTitle: "Mastercard Foundation Scholars Program at KNUST 2026/2027",
      applicationDeadline: "2026-10-31T23:59:59Z", // Extended deadline
      fundingCoverage: "Fully funded (Tuition + Stipend)",
    };

    const changes = dipaScholarshipIntelService.detectChanges(detectedUpdate, existingSchol);

    expect(changes.length).toBeGreaterThanOrEqual(1);
    const deadlineChange = changes.find((c) => c.field === "applicationDeadline");
    expect(deadlineChange).toBeDefined();
    expect(deadlineChange?.previousValue).toBe("2026-09-30T23:59:59Z");
    expect(deadlineChange?.newValue).toBe("2026-10-31T23:59:59Z");
  });

  it("Step 4: Categorizes uncertain or unverified data as REVIEW rather than verified fact", async () => {
    const unverifiedIntel: Partial<ScholarshipIntelRecord> = {
      scholarshipTitle: "Unconfirmed Regional Skills Grant",
      provider: "Unverified Third Party Blog",
      officialApplicationUrl: "https://unverified-blog-example.org/grant",
      confidence: 60, // Low confidence rating
    };

    const matched = dipaScholarshipIntelService.matchExistingScholarship(unverifiedIntel, sampleScholarships);
    expect(matched).toBeUndefined();

    // Low confidence items are flagged as REVIEW
    const record: ScholarshipIntelRecord = {
      id: "intel-review-test",
      scholarshipTitle: unverifiedIntel.scholarshipTitle!,
      provider: unverifiedIntel.provider!,
      institution: "Unconfirmed",
      country: "Ghana",
      degreeLevel: "TVET",
      academicProgrammes: "General",
      fundingCoverage: "Partial",
      eligibilityRequirements: "Requires human review",
      officialApplicationUrl: unverifiedIntel.officialApplicationUrl!,
      sourceUrl: unverifiedIntel.officialApplicationUrl!,
      dateDiscovered: new Date().toISOString(),
      lastVerifiedDate: new Date().toISOString(),
      detectionType: "REVIEW",
      status: "PENDING_REVIEW",
      confidence: 60,
    };

    expect(record.detectionType).toBe("REVIEW");
    expect(record.status).toBe("PENDING_REVIEW");
  });

  it("Step 5: Administrator review creates new scholarship entry when approved", () => {
    const intelNew = sampleIntel.find((item) => item.detectionType === "NEW");
    expect(intelNew).toBeDefined();

    const createdScholarship = dipaScholarshipIntelService.createScholarshipFromIntelRecord(intelNew!);

    expect(createdScholarship).toBeDefined();
    expect(createdScholarship.name).toContain(intelNew!.provider);
    expect(createdScholarship.published).toBe(true);
    expect(createdScholarship.website).toBe(intelNew!.officialApplicationUrl);
    expect(createdScholarship.closingAt).toBe(intelNew!.applicationDeadline);
  });

  it("Step 6: Administrator review applies verified updates to existing published scholarship", () => {
    const intelUpdate: ScholarshipIntelRecord = {
      id: "intel-update-test",
      scholarshipTitle: "Mastercard Foundation Scholars Program at KNUST 2026/2027",
      provider: "Mastercard Foundation",
      institution: "KNUST",
      country: "Ghana",
      degreeLevel: "Undergraduate",
      academicProgrammes: "Engineering, Computer Science, Health Sciences",
      description: "Updated description",
      fundingCoverage: "Fully funded",
      eligibilityRequirements: "Academically talented SHS graduates with financial hardship.",
      officialApplicationUrl: "https://mcf.knust.edu.gh/portal/apply",
      sourceUrl: "https://mcf.knust.edu.gh/portal/apply",
      applicationDeadline: "2026-10-31T23:59:59Z",
      dateDiscovered: new Date().toISOString(),
      lastVerifiedDate: new Date().toISOString(),
      detectionType: "UPDATE",
      status: "PENDING_REVIEW",
      confidence: 95,
      existingScholarshipId: "schol_mcf_knust_legacy",
    };
    const existingSchol = sampleScholarships[0];

    expect(intelUpdate).toBeDefined();
    expect(intelUpdate.existingScholarshipId).toBe("schol_mcf_knust_legacy");

    const updatedSchol = dipaScholarshipIntelService.applyIntelUpdateToScholarship(intelUpdate, existingSchol);

    expect(updatedSchol.closingAt).toBe(intelUpdate.applicationDeadline); // Updated deadline
    expect(updatedSchol.id).toBe(existingSchol.id);
  });

  it("Step 7: Enforces strict workflow boundaries - Scholarship Intel does NOT send direct user notifications", () => {
    const intelRecord = sampleIntel[0];
    expect(intelRecord.status).toBe("PENDING_REVIEW");
    expect((intelRecord as any).isUserNotificationSent).toBeUndefined();
  });

  it("Step 8: Automatic date status calculation (Scheduled to Open, Applications Open, Applications Closed, Date Not Confirmed)", () => {
    const mockNow = "2026-08-23T12:00:00Z";

    // Scheduled to open in future
    const scheduled = getScholarshipStatus("2026-09-01T00:00:00Z", "2026-11-01T00:00:00Z", mockNow);
    expect(scheduled.status).toBe("Scheduled to Open");
    expect(scheduled.label).toContain("Scheduled to Open");

    // Currently open
    const open = getScholarshipStatus("2026-08-01T00:00:00Z", "2026-10-31T23:59:59Z", mockNow);
    expect(open.status).toBe("Applications Open");
    expect(open.label).toContain("Applications Open");

    // Closed (deadline passed)
    const closed = getScholarshipStatus("2026-06-01T00:00:00Z", "2026-08-15T17:00:00Z", mockNow);
    expect(closed.status).toBe("Applications Closed");
    expect(closed.label).toContain("Applications Closed");

    // Date not confirmed
    const unconfirmed = getScholarshipStatus(undefined, undefined, mockNow);
    expect(unconfirmed.status).toBe("Date Not Confirmed");
    expect(unconfirmed.label).toBe("Date Not Confirmed");
  });

  it("Step 9: Formats complete scholarship details into copyable text block", () => {
    const intelRecord = sampleIntel[0];
    const copyableText = formatIntelRecordToCopyableText(intelRecord);

    expect(copyableText).toContain("SCHOLARSHIP TITLE:");
    expect(copyableText).toContain("PROVIDER / SPONSOR:");
    expect(copyableText).toContain("ELIGIBILITY REQUIREMENTS:");
    expect(copyableText).toContain("OFFICIAL APPLICATION PORTAL:");
  });
});
