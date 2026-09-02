import { describe, it, expect } from "vitest";
import { dipaCareerIntelService } from "@/services/dipaCareerIntelService";
import { dipaOpportunityIntelService } from "@/services/dipaOpportunityIntelService";
import type { Career, Opportunity, CareerIntelRecord, OpportunityIntelRecord } from "@/lib/types";

describe("Dipa Career & Intel Service", () => {
  it("runs Dipa detection and surfaces non-duplicate emerging careers", async () => {
    const existingCareers: Career[] = [
      {
        id: "c-1",
        name: "Software Engineer",
        category: "ICT",
        focusPrograms: "Computer Science",
        description: "Software engineering pathway",
        income: "$50,000 / Year",
        training: "Degree",
        apprenticeships: "None",
        partTime: "Yes",
        opportunities: "High",
        benefits: "Good",
        risks: "Low",
        challenges: "Deadlines",
        jurisdictions: "Global",
        published: true,
        createdAt: new Date().toISOString(),
      },
    ];

    const currentIntel: CareerIntelRecord[] = [];

    const result = await dipaCareerIntelService.runDipaDetection(existingCareers, currentIntel, 100);
    expect(result.added.length).toBeGreaterThan(0);
    expect(result.totalScanned).toBeGreaterThan(0);

    const first = result.added[0];
    expect(first.careerTitle).toBeDefined();
    expect(first.description).toBeDefined();
    expect(first.estimatedIncome).toBeDefined();
    expect(first.status).toBe("PENDING_REVIEW");

    // Re-running detection should not return duplicates due to memory signatures
    const secondResult = await dipaCareerIntelService.runDipaDetection(existingCareers, result.added, 100);
    expect(secondResult.added.length).toBe(0);
  });

  it("converts a CareerIntelRecord into a complete published Career object", () => {
    const intelRecord: CareerIntelRecord = {
      id: "cintel-test",
      careerTitle: "Solar PV Specialist",
      category: "Green Tech",
      focusPrograms: "Electrical Engineering",
      description: "Installs and maintains solar arrays.",
      estimatedIncome: "$48,000 / Year",
      jurisdictionRelevance: "Ghana & West Africa",
      academicRequirements: "HND Electrical",
      hasApprenticeshipOption: "Available",
      hybridAdaptability: "Hybrid",
      marketOpportunities: "High",
      benefits: "Great earning potential",
      risks: "Working at heights",
      challenges: "Weather conditions",
      thinkDeeperScenario: "Design a solar array for a hospital.",
      dateDiscovered: new Date().toISOString(),
      lastVerifiedDate: new Date().toISOString(),
      detectionType: "NEW",
      status: "PENDING_REVIEW",
      confidence: 95,
    };

    const career = dipaCareerIntelService.createCareerFromIntelRecord(intelRecord);
    expect(career.name).toBe("Solar PV Specialist");
    expect(career.category).toBe("Green Tech");
    expect(career.published).toBe(true);
    expect(career.customThinkDeeper).toBe("Design a solar array for a hospital.");
  });
});

describe("Dipa Opportunity & Intel Service", () => {
  it("runs Dipa opportunity detection and prevents duplicate records", async () => {
    const existingOpportunities: Opportunity[] = [];
    const currentIntel: OpportunityIntelRecord[] = [];

    const result = await dipaOpportunityIntelService.runDipaDetection(existingOpportunities, currentIntel, 100);
    expect(result.added.length).toBeGreaterThan(0);
    expect(result.totalScanned).toBeGreaterThan(0);

    const first = result.added[0];
    expect(first.opportunityName).toBeDefined();
    expect(first.provider).toBeDefined();
    expect(first.officialApplicationUrl).toBeDefined();

    // Re-running should return 0 added items due to anti-duplication memory
    const secondResult = await dipaOpportunityIntelService.runDipaDetection(existingOpportunities, result.added, 100);
    expect(secondResult.added.length).toBe(0);
  });

  it("converts an OpportunityIntelRecord into a published Opportunity object", () => {
    const intelRecord: OpportunityIntelRecord = {
      id: "ointel-test",
      opportunityName: "National AI Fellowship 2026",
      provider: "Ministry of Communication & Digitalization",
      category: "Fellowship",
      country: "Ghana",
      location: "Accra",
      locationMode: "Hybrid",
      description: "Prepares top tech graduates for AI roles.",
      eligibility: "BSc graduates in CS/STEM",
      requirements: "Python proficiency",
      requiredSkills: "Python, ML",
      careerRelevance: "AI Engineering",
      funding: "Fully Funded (Stipend provided)",
      duration: "12 Months",
      applicationDeadline: "2026-11-30",
      officialWebsiteUrl: "https://moc.gov.gh",
      officialApplicationUrl: "https://moc.gov.gh/apply",
      contactEmail: "fellowship@moc.gov.gh",
      sourceUrl: "https://moc.gov.gh",
      dateDiscovered: new Date().toISOString(),
      lastVerifiedDate: new Date().toISOString(),
      detectionType: "NEW",
      status: "PENDING_REVIEW",
      confidence: 98,
    };

    const opp = dipaOpportunityIntelService.createOpportunityFromIntelRecord(intelRecord);
    expect(opp.name).toBe("National AI Fellowship 2026");
    expect(opp.category).toBe("Fellowship");
    expect(opp.published).toBe(true);
    expect(opp.officialApplicationUrl).toBe("https://moc.gov.gh/apply");
  });
});
