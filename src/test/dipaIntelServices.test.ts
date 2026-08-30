import { describe, it, expect } from "vitest";
import { dipaCareerIntelService } from "@/services/dipaCareerIntelService";
import { dipaInstitutionIntelService } from "@/services/dipaInstitutionIntelService";
import type { Career, Institution, CareerIntelRecord, InstitutionIntelRecord } from "@/lib/types";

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

describe("Dipa Institution & Intel Service", () => {
  it("runs Dipa institution detection and prevents duplicate records", async () => {
    const existingInstitutions: Institution[] = [];
    const currentIntel: InstitutionIntelRecord[] = [];

    const result = await dipaInstitutionIntelService.runDipaDetection(existingInstitutions, currentIntel, 100);
    expect(result.added.length).toBeGreaterThan(0);
    expect(result.totalScanned).toBeGreaterThan(0);

    const first = result.added[0];
    expect(first.institutionName).toBeDefined();
    expect(first.location).toBeDefined();
    expect(first.officialWebsiteUrl).toBeDefined();

    // Re-running should return 0 added items due to anti-duplication memory
    const secondResult = await dipaInstitutionIntelService.runDipaDetection(existingInstitutions, result.added, 100);
    expect(secondResult.added.length).toBe(0);
  });

  it("converts an InstitutionIntelRecord into a published Institution object", () => {
    const intelRecord: InstitutionIntelRecord = {
      id: "iintel-test",
      institutionName: "Takoradi Technical University",
      location: "Takoradi",
      category: "Technical University",
      estimatedCost: "GHS 4,500 / year",
      officialWebsiteUrl: "https://ttu.edu.gh",
      coverImage: "https://example.com/ttu.jpg",
      campusDescription: "Leading TVET & Engineering technical university.",
      availablePrograms: "Engineering, ICT, Applied Arts",
      entryRequirements: "WASSCE passes",
      dateDiscovered: new Date().toISOString(),
      lastVerifiedDate: new Date().toISOString(),
      detectionType: "NEW",
      status: "PENDING_REVIEW",
      confidence: 98,
    };

    const institution = dipaInstitutionIntelService.createInstitutionFromIntelRecord(intelRecord);
    expect(institution.name).toBe("Takoradi Technical University");
    expect(institution.category).toBe("Technical University");
    expect(institution.published).toBe(true);
    expect(institution.website).toBe("https://ttu.edu.gh");
  });
});
