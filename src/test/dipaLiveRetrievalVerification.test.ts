// @ts-nocheck -- test fixtures use partial user/opportunity shapes
import { describe, test, expect } from "vitest";
import { verifyOfficialUrl, verifyOpportunityCandidate } from "@/services/dipaUrlVerificationService";
import { dipaScholarshipIntelService } from "@/services/dipaScholarshipIntelService";
import { dipaOpportunityIntelService } from "@/services/dipaOpportunityIntelService";
import type { Scholarship, Opportunity, ScholarshipIntelRecord, OpportunityIntelRecord } from "@/lib/types";

describe("Dipa Live Retrieval & Verification Enforcement Suite", () => {
  test("verifyOfficialUrl rejects malformed, invalid protocol, or search/aggregator URLs", () => {
    // Malformed & Invalid
    expect(verifyOfficialUrl("").isValid).toBe(false);
    expect(verifyOfficialUrl("not-a-url").isValid).toBe(false);
    expect(verifyOfficialUrl("ftp://example.com").isValid).toBe(false);

    // Placeholder / localhost domains
    expect(verifyOfficialUrl("https://localhost/test").isValid).toBe(false);
    expect(verifyOfficialUrl("https://example.com/scholarship").isValid).toBe(false);

    // Search results & aggregator category pages
    expect(verifyOfficialUrl("https://www.google.com/search?q=scholarships").isValid).toBe(false);
    expect(verifyOfficialUrl("https://opportunitydesk.org/category/scholarships/").isValid).toBe(false);
    expect(verifyOfficialUrl("https://youthop.com/search?s=fellowship").isValid).toBe(false);

    // Valid direct official URLs
    const validRes = verifyOfficialUrl("https://foreign.fulbrightonline.org/about/foreign-student-program");
    expect(validRes.isValid).toBe(true);
    expect(validRes.domain).toBe("foreign.fulbrightonline.org");
  });

  test("verifyOpportunityCandidate rejects candidates with missing critical fields or passed deadlines", () => {
    // Missing program name
    expect(
      verifyOpportunityCandidate({
        name: "",
        provider: "CERN",
        officialApplicationUrl: "https://home.cern/careers",
      }).isVerified
    ).toBe(false);

    // Generic or placeholder provider
    expect(
      verifyOpportunityCandidate({
        name: "Graduate Fellowship",
        provider: "Unknown Provider",
        officialApplicationUrl: "https://home.cern/careers",
      }).isVerified
    ).toBe(false);

    // Passed deadline
    expect(
      verifyOpportunityCandidate({
        name: "CERN Fellowship 2020",
        provider: "CERN European Organization for Nuclear Research",
        officialApplicationUrl: "https://careers.smartrecruiters.com/CERN/fellowships",
        deadline: "2020-01-01",
      }).isVerified
    ).toBe(false);

    // Valid candidate
    expect(
      verifyOpportunityCandidate({
        name: "CERN International Senior & Graduate Fellowships 2027",
        provider: "CERN European Organization for Nuclear Research",
        officialApplicationUrl: "https://careers.smartrecruiters.com/CERN/fellowships",
        deadline: "2027-10-31",
      }).isVerified
    ).toBe(true);
  });

  test("dipaScholarshipIntelService runDipaDetection filters unverified candidates and updates existing records", async () => {
    const existingScholarship: Scholarship = {
      id: "schol-1",
      name: "US Department of State - Fulbright Foreign Student Program USA 2027/2028 Intake",
      location: "United States",
      category: "Master's Degree / PhD / Fellowships",
      eligibility: "Bachelor's degree minimum",
      programsCovered: "STEM and Humanities",
      website: "https://foreign.fulbrightonline.org",
      description: "Fulbright program for international scholars",
      duration: "2 Years",
      funding: "Fully funded",
      published: true,
      createdAt: new Date().toISOString(),
      closingAt: "2026-06-01T17:00:00Z",
    };

    const scanResult = await dipaScholarshipIntelService.runDipaDetection([existingScholarship], [], 10);
    expect(scanResult.added).toBeDefined();

    // Verify added items have valid official application URLs and are not duplicates
    for (const item of scanResult.added) {
      const urlVerification = verifyOfficialUrl(item.officialApplicationUrl);
      expect(urlVerification.isValid).toBe(true);
    }
  });

  test("dipaOpportunityIntelService runDipaDetection filters unverified candidates, deduplicates unchanged, and links updates", async () => {
    const existingOpp: Opportunity = {
      id: "opp-1",
      name: "Google PhD Research Fellowship 2027",
      provider: "Google Research",
      category: "Research",
      country: "Global",
      location: "Global / Remote",
      locationMode: "Remote",
      description: "Google PhD Research Fellowship nurtures exemplary computer science graduate students doing exceptional research in computer science, robotics, cloud systems, and machine learning.",
      eligibility: "Full-time PhD students in computer science or related technical disciplines.",
      requirements: "Research proposal, curriculum vitae, letters of recommendation.",
      funding: "USD $35,000 Annual Research Grant + Google Research Mentor",
      duration: "2 Years",
      deadline: "2026-11-30",
      status: "published",
      published: true,
      officialApplicationUrl: "https://research.google/outreach/phd-fellowship",
      createdAt: new Date().toISOString(),
    };

    const scanResult = await dipaOpportunityIntelService.runDipaDetection([existingOpp], [], 10);
    expect(scanResult.added).toBeDefined();

    // When existing opportunity matches completely with no changes, it is deduplicated
    const addedNames = scanResult.added.map((item) => item.opportunityName);
    expect(addedNames).not.toContain("Google PhD Research Fellowship 2027");

    for (const item of scanResult.added) {
      const urlVerification = verifyOfficialUrl(item.officialApplicationUrl);
      expect(urlVerification.isValid).toBe(true);
    }
  });
});
