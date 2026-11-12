import { describe, it, expect } from "vitest";
import { dipaCareerIntelService, INITIAL_CAREER_INTEL } from "@/services/dipaCareerIntelService";
import { dipaInstitutionIntelService, INITIAL_INSTITUTION_INTEL } from "@/services/dipaInstitutionIntelService";
import { dipaOpportunityIntelService, INITIAL_OPPORTUNITY_INTEL } from "@/services/dipaOpportunityIntelService";
import { dipaScholarshipIntelService, INITIAL_SCHOLARSHIP_INTEL } from "@/services/dipaScholarshipIntelService";

describe("Refined Dipa Discovery Extended Intel & Cross-Intel Linking", () => {
  it("Career Intel captures extended intelligence and cross-intel fields", () => {
    const record = INITIAL_CAREER_INTEL[0];
    expect(record.requiredSkills).toBeDefined();
    expect(record.careerProgression).toBeDefined();
    expect(record.countryDemandContext).toBeDefined();
    expect(record.countrySalaryContext).toBeDefined();
    expect(record.licensingRequirements).toBeDefined();
    expect(record.jurisdictionEntryDifferences).toBeDefined();
    expect(record.requiredSubjectsGrades).toBeDefined();
    expect(record.alternativeEntryRoutes).toBeDefined();
    expect(record.sourceReferences).toBeDefined();

    const published = dipaCareerIntelService.createCareerFromIntelRecord(record);
    expect(published.requiredSkills).toEqual(record.requiredSkills);
    expect(published.careerProgression).toEqual(record.careerProgression);
    expect(published.countryDemandContext).toEqual(record.countryDemandContext);
    expect(published.countrySalaryContext).toEqual(record.countrySalaryContext);
    expect(published.licensingRequirements).toEqual(record.licensingRequirements);
    expect(published.sourceReferences).toEqual(record.sourceReferences);
  });

  it("Institution Intel captures extended intelligence and cross-intel fields", () => {
    const record = {
      id: "iintel-test",
      institutionName: "Accra Technical University",
      location: "Accra, Ghana",
      category: "Technical University",
      estimatedCost: "See official fees schedule",
      officialWebsiteUrl: "https://atu.edu.gh",
      campusDescription: "A public technical university in Accra.",
      availablePrograms: "Engineering, Applied Sciences and Business",
      entryRequirements: "WASSCE or equivalent qualification",
      dateDiscovered: "2026-11-11T00:00:00.000Z",
      lastVerifiedDate: "2026-11-11T00:00:00.000Z",
      detectionType: "NEW" as const,
      status: "PENDING_REVIEW" as const,
      confidence: 95,
      country: "Ghana",
      region: "West Africa",
      qualificationLevels: "HND, Bachelor's and postgraduate",
      applicationProcess: "Apply through the official admissions portal",
      applicationDeadlinesIntake: "Check the official admissions page",
      scholarshipsFundingInfo: "See official scholarship notices",
      studentSupportInfo: "Student counselling and support services",
      studentEligibility: "Applicants meeting the published entry requirements",
      sourceReferences: "https://atu.edu.gh",
    };
    expect(record.country).toBeDefined();
    expect(record.qualificationLevels).toBeDefined();
    expect(record.applicationProcess).toBeDefined();
    expect(record.applicationDeadlinesIntake).toBeDefined();
    expect(record.scholarshipsFundingInfo).toBeDefined();
    expect(record.studentSupportInfo).toBeDefined();
    expect(record.studentEligibility).toBeDefined();
    expect(record.sourceReferences).toBeDefined();

    const published = dipaInstitutionIntelService.createInstitutionFromIntelRecord(record);
    expect(published.country).toEqual(record.country);
    expect(published.qualificationLevels).toEqual(record.qualificationLevels);
    expect(published.applicationProcess).toEqual(record.applicationProcess);
    expect(published.scholarshipsFundingInfo).toEqual(record.scholarshipsFundingInfo);
  });

  it("Opportunity Intel captures extended intelligence and cross-intel fields", () => {
    const record = INITIAL_OPPORTUNITY_INTEL[0];
    expect(record.opportunityType).toBeDefined();
    expect(record.eligibleCountries).toBeDefined();
    expect(record.targetParticipants).toBeDefined();
    expect(record.qualificationRequirements).toBeDefined();
    expect(record.experienceRequirements).toBeDefined();
    expect(record.benefitsOutcomes).toBeDefined();
    expect(record.applicationProcess).toBeDefined();
    expect(record.requiredDocuments).toBeDefined();
    expect(record.sourceReferences).toBeDefined();

    const published = dipaOpportunityIntelService.createOpportunityFromIntelRecord(record);
    expect(published.opportunityType).toEqual(record.opportunityType);
    expect(published.eligibleCountries).toEqual(record.eligibleCountries);
    expect(published.benefitsOutcomes).toEqual(record.benefitsOutcomes);
  });

  it("Scholarship Intel captures extended intelligence and cross-intel fields", () => {
    const record = INITIAL_SCHOLARSHIP_INTEL[0];
    expect(record.eligibleCountries).toBeDefined();
    expect(record.studyDestination).toBeDefined();
    expect(record.eligibleInstitutions).toBeDefined();
    expect(record.academicRequirements).toBeDefined();
    expect(record.eligibleFields).toBeDefined();
    expect(record.requiredDocuments).toBeDefined();
    expect(record.selectionCriteria).toBeDefined();
    expect(record.sourceReferences).toBeDefined();

    const published = dipaScholarshipIntelService.createScholarshipFromIntelRecord(record);
    expect(published.eligibleCountries).toEqual(record.eligibleCountries);
    expect(published.studyDestination).toEqual(record.studyDestination);
    expect(published.academicRequirements).toEqual(record.academicRequirements);
    expect(published.selectionCriteria).toEqual(record.selectionCriteria);
  });
});
