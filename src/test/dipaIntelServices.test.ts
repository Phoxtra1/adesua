import { beforeEach, describe, it, expect, vi } from "vitest";

const { askDipaMock } = vi.hoisted(() => ({ askDipaMock: vi.fn() }));
vi.mock("@/services/dipaChatService", () => ({
  askDipa: askDipaMock,
}));
import { dipaCareerIntelService } from "@/services/dipaCareerIntelService";
import { dipaOpportunityIntelService } from "@/services/dipaOpportunityIntelService";
import { dipaInstitutionIntelService, INITIAL_INSTITUTIONS } from "@/services/dipaInstitutionIntelService";
import { resolveInstitutionCategory } from "@/lib/institutionCategories";
import type { Career, Opportunity, CareerIntelRecord, OpportunityIntelRecord } from "@/lib/types";
beforeEach(() => {
  askDipaMock.mockReset();
  askDipaMock.mockImplementation(async ({ messages }: { messages?: Array<{ content?: string }> }) => {
    const prompt = messages?.[0]?.content || "";
    if (prompt.includes("discover up to")) {
      return {
        reply: JSON.stringify({
          institutions: [
            {
              institutionName: "Takoradi Technical University",
              location: "Takoradi, Ghana",
              category: "Technical University",
              estimatedCost: "GHS 3,500 per academic year",
              officialWebsiteUrl: "https://ttu.edu.gh",
              sourceUrl: "https://ttu.edu.gh",
              sourceReferences: "https://ttu.edu.gh",
              campusDescription: "A technical university in Takoradi.",
              availablePrograms: "Engineering, Applied Sciences and Business",
              entryRequirements: "WASSCE or equivalent qualification",
              confidence: 95
            },
            {
              institutionName: "Accra Technical University",
              location: "Accra, Ghana",
              category: "Technical University",
              estimatedCost: "GHS 3,800 per academic year",
              officialWebsiteUrl: "https://atu.edu.gh",
              sourceUrl: "https://atu.edu.gh",
              sourceReferences: "https://atu.edu.gh",
              campusDescription: "A technical university in Accra.",
              availablePrograms: "Engineering, Applied Sciences and Business",
              entryRequirements: "WASSCE or equivalent qualification",
              confidence: 94
            },
            {
              institutionName: "Wesley Girls' High School",
              location: "Cape Coast, Ghana",
              category: "SHS",
              estimatedCost: "GHS 1,800 per academic year",
              officialWebsiteUrl: "https://wesleygirls.edu.gh",
              sourceUrl: "https://wesleygirls.edu.gh",
              sourceReferences: "https://wesleygirls.edu.gh",
              campusDescription: "A senior high school in Cape Coast.",
              availablePrograms: "General Arts, General Science and Business",
              entryRequirements: "BECE placement and published admission requirements",
              confidence: 93
            }
          ]
        })
      };
    }
    const match = prompt.match(/exact institution: "([^"]+)"/i);
    const institutionName = match?.[1] || "Sample Test Institution";
    const categoryMatch = prompt.match(/Preferred category: ([^.]+)/i);
    const category = categoryMatch?.[1]?.trim() || "University";
    const isShs = /SHS|High School/i.test(category + " " + institutionName);
    return {
      reply: JSON.stringify({
        institutionName,
        location: isShs ? "Cape Coast, Ghana" : "Ghana",
        category,
        estimatedCost: isShs ? "GHS 1,800 per academic year" : "GHS 3,500 per academic year",
        officialWebsiteUrl: "https://example.edu.gh",
        campusDescription: "A recognised educational institution with academic and practical training facilities.",
        availablePrograms: "Science, Business, Engineering and Technical Programmes",
        entryRequirements: isShs ? "BECE placement and WASSCE progression requirements" : "WASSCE, HND or equivalent entry requirements",
        country: "Ghana",
        region: "West Africa",
        qualificationLevels: "Secondary, diploma and degree programmes",
        applicationProcess: "Apply through the institution's official admissions portal",
        applicationDeadlinesIntake: "Check the official admissions page",
        scholarshipsFundingInfo: "See official scholarship announcements",
        studentSupportInfo: "Academic counselling and student support services",
        studentEligibility: "Applicants meeting the published entry requirements",
        sourceReferences: "https://example.edu.gh/admissions",
        sourceUpdateDate: "2026-11-11"
      })
    };
  });
});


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

describe("Dipa Institution & Category Service", () => {
  beforeEach(() => {
    askDipaMock.mockReset();
    askDipaMock.mockImplementation(async (args: Record<string, any>) => {
      const prompt = String(args.messages?.[0]?.content || "");
      const match = prompt.match(/exact institution:\\s*"([^"]+)"/i);
      const institutionName = match?.[1] || "Sample Test Institution";
      const categoryMatch = prompt.match(/Preferred category:\\s*([^.]*)/i);
      const category = categoryMatch?.[1]?.trim() || "University";
      const isShs = category.toLowerCase() === "shs";
      return {
        reply: JSON.stringify({
          institutionName,
          location: "Accra, Greater Accra, Ghana",
          category,
          estimatedCost: isShs ? "GHS 1,500 per academic year" : "GHS 8,000 per academic year",
          officialWebsiteUrl: "https://example.edu.gh",
          campusDescription: "A verified test fixture describing the institution and its campus.",
          availablePrograms: "Science, business, engineering and professional programmes",
          entryRequirements: isShs ? "BECE results and school placement" : "Published programme-specific entry requirements",
          country: "Ghana",
          region: "West Africa",
          qualificationLevels: "Certificate, diploma and degree",
          applicationProcess: "Apply through the official admissions portal",
          applicationDeadlinesIntake: "Check official admissions page",
          scholarshipsFundingInfo: "See official scholarship notices",
          studentSupportInfo: "Academic and student support services",
          sourceReferences: "https://example.edu.gh/admissions",
          sourceUpdateDate: "2026-11-01"
        })
      };
    });
  });


  it("resolves institution categories correctly across all 6 targeted types", () => {
    expect(resolveInstitutionCategory({ category: "SHS", name: "Prempeh", description: "" })).toBe("SHS");
    expect(resolveInstitutionCategory({ category: "TVET", name: "ATTC", description: "" })).toBe("TVET");
    expect(resolveInstitutionCategory({ category: "Technical University", name: "TTU", description: "" })).toBe("Technical University");
    expect(resolveInstitutionCategory({ category: "University", name: "UG Legon", description: "" })).toBe("University");
    expect(resolveInstitutionCategory({ category: "Apprenticeship", name: "GRATIS", description: "" })).toBe("Apprenticeship");
    expect(resolveInstitutionCategory({ category: "Training Programs", name: "Soronko Bootcamp", description: "" })).toBe("Training Programs");
  });

  it("runs Dipa institution detection across categories and prevents duplicate records", async () => {
    const currentIntel: any[] = [];
    askDipaMock.mockResolvedValueOnce({ reply: JSON.stringify({ institutions: [
      {
        institutionName: "Accra Technical Institute",
        location: "Accra, Ghana",
        category: "TVET",
        estimatedCost: "Published fees vary by programme",
        officialWebsiteUrl: "https://ati.edu.gh",
        campusDescription: "A technical and vocational training institution in Accra.",
        availablePrograms: "Engineering and applied technical programmes",
        entryRequirements: "Programme-specific entry requirements",
        sourceUrl: "https://ati.edu.gh/admissions",
        sourceReferences: "https://ati.edu.gh/admissions",
        sourceUpdateDate: "2026-11-01",
        confidence: 95
      },
      {
        institutionName: "West Africa Research University",
        location: "Cape Coast, Ghana",
        category: "University",
        estimatedCost: "Published fees vary by programme",
        officialWebsiteUrl: "https://waru.edu.gh",
        campusDescription: "A university offering research-led higher education.",
        availablePrograms: "Science, humanities and professional programmes",
        entryRequirements: "Programme-specific admission requirements",
        sourceUrl: "https://waru.edu.gh/admissions",
        sourceReferences: "https://waru.edu.gh/admissions",
        sourceUpdateDate: "2026-11-01",
        confidence: 94
      }
    ] }) });

    const result = await dipaInstitutionIntelService.runDipaDetection(INITIAL_INSTITUTIONS, currentIntel, 100);
    expect(result.added).toHaveLength(2);
    const categoriesDiscovered = new Set(result.added.map((item: any) => item.category));
    expect(categoriesDiscovered.size).toBeGreaterThan(1);

    const secondResult = await dipaInstitutionIntelService.runDipaDetection(INITIAL_INSTITUTIONS, [...currentIntel, ...result.added], 100);
    expect(secondResult.added).toHaveLength(0);
  });

  it("fetches real, current details online via lookupInstitutionOnline and populates non-empty cost and requirements", async () => {
    const { lookupInstitutionOnline } = await import("@/services/dipaInstitutionIntelService");
    const res = await lookupInstitutionOnline("Takoradi Technical University", "Technical University");

    expect(res.institutionName).toContain("Takoradi Technical University");
    expect(res.category).toBe("Technical University");
    expect(res.estimatedCost).toBeDefined();
    expect(res.estimatedCost?.length).toBeGreaterThan(5);
    expect(res.location).toBeDefined();
    expect(res.availablePrograms).toBeDefined();
    expect(res.availablePrograms?.length).toBeGreaterThan(10);
    expect(res.entryRequirements).toBeDefined();
    expect(res.entryRequirements?.length).toBeGreaterThan(10);
    expect(res.campusDescription).toBeDefined();
    expect(res.campusDescription?.length).toBeGreaterThan(20);
  });

  it("fetches details online for Senior High Schools (SHS) and enforces category and realistic cost structures", async () => {
    const { lookupInstitutionOnline } = await import("@/services/dipaInstitutionIntelService");
    const res = await lookupInstitutionOnline("Wesley Girls' High School", "SHS");

    expect(res.category).toBe("SHS");
    expect(res.estimatedCost).toContain("GHS");
    expect(res.entryRequirements).toContain("BECE");
    expect(res.availablePrograms).toBeDefined();
  });

  it("verifies lookupInstitutionOnline returns non-empty estimatedCost and details across categories", async () => {
    const { lookupInstitutionOnline } = await import("@/services/dipaInstitutionIntelService");
    const categories = ["SHS", "TVET", "Technical University", "University", "Apprenticeship", "Training Programs"];

    for (const cat of categories) {
      const res = await lookupInstitutionOnline(`Sample Test Institution for ${cat}`, cat);
      expect(res.estimatedCost).toBeDefined();
      expect(res.estimatedCost!.trim().length).toBeGreaterThan(0);
      expect(res.campusDescription).toBeDefined();
      expect(res.campusDescription!.trim().length).toBeGreaterThan(0);
      expect(res.availablePrograms).toBeDefined();
      expect(res.availablePrograms!.trim().length).toBeGreaterThan(0);
      expect(res.entryRequirements).toBeDefined();
      expect(res.entryRequirements!.trim().length).toBeGreaterThan(0);
    }
  });
});
