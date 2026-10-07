import type { Scholarship, ScholarshipIntelRecord, DetectionType, IntelStatus, ChangeDetail } from "@/lib/types";
import { normalizeEntityName, normalizeUrl, isEntityDuplicate } from "./dipaDeduplicationUtils";
import { verifyOfficialUrl, verifyOpportunityCandidate } from "./dipaUrlVerificationService";

/**
 * Approved Official Scholarship Sources catalog monitored by Dipa globally.
 */
export interface ApprovedSource {
  id: string;
  name: string;
  category: "Government" | "University" | "Embassy" | "Foundation" | "International Org" | "Industry Agency";
  country: string;
  isGhanaian: boolean;
  officialUrl: string;
  targetGroups: string[];
}

export const APPROVED_SCHOLARSHIP_SOURCES: ApprovedSource[] = [
  {
    id: "src-fulbright-usa",
    name: "Fulbright Foreign Student Program (US Department of State)",
    category: "Government",
    country: "United States / Global",
    isGhanaian: false,
    officialUrl: "https://fulbrightprograms.org",
    targetGroups: ["University Graduates", "Technical University Graduates", "Research", "Fellowships"],
  },
  {
    id: "src-erasmus-eu",
    name: "Erasmus Mundus Joint Master Degrees (European Commission)",
    category: "International Org",
    country: "Europe / Global",
    isGhanaian: false,
    officialUrl: "https://ec.europa.eu/erasmus-plus",
    targetGroups: ["University Graduates", "Technical University Graduates", "International Students"],
  },
  {
    id: "src-mext-japan",
    name: "MEXT Japanese Government Scholarships",
    category: "Government",
    country: "Japan / Global",
    isGhanaian: false,
    officialUrl: "https://www.mext.go.jp/en",
    targetGroups: ["Undergraduate", "TVET", "University Graduates", "Research"],
  },
  {
    id: "src-chevening",
    name: "UK Government Chevening Scholarships",
    category: "Embassy",
    country: "United Kingdom",
    isGhanaian: false,
    officialUrl: "https://www.chevening.org",
    targetGroups: ["University Graduates", "Technical University Graduates", "Fellowships", "Research"],
  },
  {
    id: "src-daad",
    name: "DAAD German Academic Exchange Service",
    category: "International Org",
    country: "Germany",
    isGhanaian: false,
    officialUrl: "https://www.daad.de/en",
    targetGroups: ["University", "Technical University", "Fellowships", "Research"],
  },
  {
    id: "src-ghana-schol-sec",
    name: "Ghana Scholarship Secretariat (Official Secretariat Portal)",
    category: "Government",
    country: "Ghana",
    isGhanaian: true,
    officialUrl: "https://scholarshipsecretariat.gov.gh",
    targetGroups: ["SHS", "TVET", "Apprenticeship", "Vocational", "University", "Technical University"],
  },
  {
    id: "src-mcf-global",
    name: "Mastercard Foundation Scholars Program (Global Network)",
    category: "Foundation",
    country: "Global / Africa",
    isGhanaian: false,
    officialUrl: "https://mastercardfdn.org/all/scholars",
    targetGroups: ["SHS Graduates", "TVET", "University", "Technical University"],
  }
];

export const INITIAL_SCHOLARSHIP_INTEL: ScholarshipIntelRecord[] = [
  {
    id: "intel-global-001",
    scholarshipTitle: "Erasmus Mundus Joint Master Degree in SI & Data Science",
    provider: "European Commission",
    institution: "Consortium of European Technical Universities (France, Germany, Sweden)",
    country: "European Union / Global",
    degreeLevel: "Master's Degree / Technical University",
    academicProgrammes: "Two-year European joint Master's program covering Artificial Intelligence, Cloud Infrastructure, Big Data Engineering, and Ethical SI Systems across at least two European partner universities.",
    description: "Erasmus Mundus Joint Master Degrees are prestigious, fully funded international study programs offered by higher education consortia in Europe. Selected international scholars study in multiple European countries.",
    fundingCoverage: "EUR 1,400 / Month Allowance + Full Tuition Waiver + EUR 3,000 Annual Travel & Installation Grant",
    eligibilityRequirements: "Bachelor's degree in Computer Science, Engineering, Mathematics, or Data Science (First Class or 2:1 equivalent); IELTS 6.5+ or TOEFL iBT 90+.",
    openingDate: "2026-10-01T08:00:00Z",
    applicationDeadline: "2027-01-15T23:59:59Z",
    applicationMethod: "Erasmus Mundus Consortium Online Portal",
    officialApplicationUrl: "https://ec.europa.eu/erasmus-plus/opportunities/individuals/students/erasmus-mundus",
    sourceUrl: "https://ec.europa.eu/erasmus-plus/opportunities/individuals/students/erasmus-mundus",
    dateDiscovered: "2026-08-20T14:30:00Z",
    lastVerifiedDate: "2026-08-23T09:00:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 98,
    isGhanaianOpportunity: false,
    eligibleCountries: "Open to all nationalities worldwide (Partner & Programme Countries)",
    studyDestination: "At least two European countries (France, Germany, Sweden)",
    eligibleInstitutions: "Consortium Partner Universities (KTH Sweden, TU Berlin, Université Paris-Saclay)",
    academicRequirements: "First Class or Second Class Upper Bachelor's degree in STEM",
    eligibleFields: "Computer Science, Artificial Intelligence, Data Engineering, Applied Math",
    requiredDocuments: "Degree Certificate, Academic Transcripts, Motivation Essay, 2 Academic References, IELTS/TOEFL Score Card",
    selectionCriteria: "Academic excellence (40%), Motivation & Career Plan (30%), Recommendation Letters (20%), Diversity/Experience (10%)",
    sourceReferences: "European Education and Culture Executive Agency (EACEA)",
    sourceUpdateDate: "2026-08-23"
  },
  {
    id: "intel-global-002",
    scholarshipTitle: "MEXT Japanese Government Research & Undergraduate Scholarship 2027",
    provider: "Ministry of Education, Culture, Sports, Science and Technology (MEXT Japan)",
    institution: "Japanese National Universities",
    country: "Japan",
    degreeLevel: "Undergraduate / College of Technology / Master's / PhD",
    academicProgrammes: "Comprehensive funding across Robotics Engineering, Electrical Engineering, Biotechnology, Economics, International Relations, and Japanese Studies.",
    description: "MEXT Scholarships fund full degree programs for international students in Japan, including 1 year of intensive Japanese language preparation prior to university matriculation.",
    fundingCoverage: "JPY 117,000 - 145,000 / Month Stipend + Full University Tuition + Return Economy Flights",
    eligibilityRequirements: "Under 25 years old for undergraduate and under 35 years old for research candidates; strong academic record in high school or university.",
    openingDate: "2026-04-15T00:00:00Z",
    applicationDeadline: "2026-06-15T17:00:00Z",
    officialApplicationUrl: "https://www.mext.go.jp/en/policy/education/highered/title02/detail02/sdetail02/1373897.htm",
    sourceUrl: "https://www.mext.go.jp/en",
    dateDiscovered: "2026-08-21T10:15:00Z",
    lastVerifiedDate: "2026-08-23T08:45:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 97,
    isGhanaianOpportunity: false,
    eligibleCountries: "Countries having diplomatic relations with Japan (Global)",
    studyDestination: "Japan (National & Public Universities)",
    eligibleInstitutions: "University of Tokyo, Kyoto University, Tokyo Tech, Osaka University",
    academicRequirements: "Aggregate 12 or better in WASSCE/A-Levels for undergrad, 2:1 or First Class for research track",
    eligibleFields: "STEM, Robotics, Engineering, Humanities, Social Sciences",
    requiredDocuments: "Application Form, Placement Preference Form, Academic Transcripts, Recommendation Letter, Medical Certificate",
    selectionCriteria: "Written Examinations in Math/English/Japanese + Embassy Interview",
    sourceReferences: "Embassy of Japan & MEXT Higher Education Bureau",
    sourceUpdateDate: "2026-08-23"
  }
];

const dipaMemorySignatures = new Set<string>();

INITIAL_SCHOLARSHIP_INTEL.forEach((item) => {
  if (item.officialApplicationUrl) dipaMemorySignatures.add(normalizeUrl(item.officialApplicationUrl));
  if (item.scholarshipTitle) dipaMemorySignatures.add(normalizeEntityName(item.scholarshipTitle));
});

export const dipaScholarshipIntelService = {
  matchExistingScholarship(
    detected: Partial<ScholarshipIntelRecord>,
    existingScholarships: Scholarship[]
  ): Scholarship | undefined {
    if (!existingScholarships || existingScholarships.length === 0) return undefined;

    const detTitle = detected.scholarshipTitle || "";
    const detUrl = detected.officialApplicationUrl || detected.sourceUrl || "";

    return existingScholarships.find((schol) =>
      isEntityDuplicate(detTitle, detUrl, schol.name || "", schol.website || "")
    );
  },

  detectChanges(
    detected: Partial<ScholarshipIntelRecord>,
    existing: Scholarship
  ): ChangeDetail[] {
    const changes: ChangeDetail[] = [];

    if (detected.applicationDeadline && existing.closingAt) {
      const detectedTime = new Date(detected.applicationDeadline).getTime();
      const existingTime = new Date(existing.closingAt).getTime();
      if (!isNaN(detectedTime) && !isNaN(existingTime) && Math.abs(detectedTime - existingTime) > 60000) {
        changes.push({
          field: "applicationDeadline",
          label: "Application Deadline Changed",
          previousValue: existing.closingAt,
          newValue: detected.applicationDeadline,
        });
      }
    }

    if (detected.openingDate && existing.openingAt) {
      const detectedTime = new Date(detected.openingDate).getTime();
      const existingTime = new Date(existing.openingAt).getTime();
      if (!isNaN(detectedTime) && !isNaN(existingTime) && Math.abs(detectedTime - existingTime) > 60000) {
        changes.push({
          field: "openingDate",
          label: "Opening Date Changed",
          previousValue: existing.openingAt,
          newValue: detected.openingDate,
        });
      }
    }

    if (detected.fundingCoverage && existing.funding && detected.fundingCoverage !== existing.funding) {
      changes.push({
        field: "fundingCoverage",
        label: "Funding Coverage Updated",
        previousValue: existing.funding,
        newValue: detected.fundingCoverage,
      });
    }

    if (detected.eligibilityRequirements && existing.eligibility && detected.eligibilityRequirements.trim() !== existing.eligibility.trim()) {
      changes.push({
        field: "eligibilityRequirements",
        label: "Eligibility Requirements Updated",
        previousValue: existing.eligibility,
        newValue: detected.eligibilityRequirements,
      });
    }

    return changes;
  },

  async runDipaDetection(
    existingScholarships: Scholarship[],
    currentIntel: ScholarshipIntelRecord[],
    maxQuota: number = 10,
    suppressedSignatures?: Set<string>
  ): Promise<{ added: ScholarshipIntelRecord[]; totalScanned: number; quotaReached: boolean; noNewItems: boolean }> {
    if (maxQuota <= 0) {
      return { added: [], totalScanned: APPROVED_SCHOLARSHIP_SOURCES.length, quotaReached: true, noNewItems: false };
    }

    const timestamp = new Date().toISOString();
    const added: ScholarshipIntelRecord[] = [];

    currentIntel.forEach((rec) => {
      if (rec.officialApplicationUrl) dipaMemorySignatures.add(normalizeUrl(rec.officialApplicationUrl));
      if (rec.scholarshipTitle) dipaMemorySignatures.add(normalizeEntityName(rec.scholarshipTitle));
    });
    existingScholarships.forEach((schol) => {
      if (schol.website) dipaMemorySignatures.add(normalizeUrl(schol.website));
      if (schol.name) dipaMemorySignatures.add(normalizeEntityName(schol.name));
    });
    if (suppressedSignatures) {
      suppressedSignatures.forEach((sig) => dipaMemorySignatures.add(sig));
    }

    const dynamicDiscoveries: Partial<ScholarshipIntelRecord>[] = [
      {
        scholarshipTitle: "Fulbright Foreign Student Program USA 2027/2028 Intake",
        provider: "US Department of State",
        institution: "Accredited Universities across the United States",
        country: "United States",
        degreeLevel: "Master's Degree / PhD / Fellowships",
        academicProgrammes: "Covers all academic fields including Computer Science, Public Policy, Engineering, Agricultural Sciences, Environmental Management, and Business.",
        description: "The Fulbright Program enables graduate students, young professionals, and artists from abroad to study and conduct research in the United States.",
        fundingCoverage: "USD 45,000 / Year (Full Tuition, Monthly Living Allowance, Health Insurance, Roundtrip Flights)",
        eligibilityRequirements: "Bachelor's degree minimum, strong academic record, leadership potential, English language proficiency (TOEFL/GRE as required by university).",
        openingDate: "2026-02-01T08:00:00Z",
        applicationDeadline: "2026-06-01T17:00:00Z",
        officialApplicationUrl: "https://foreign.fulbrightonline.org",
        sourceUrl: "https://foreign.fulbrightonline.org",
        confidence: 99,
        isGhanaianOpportunity: false,
      },
      {
        scholarshipTitle: "Gates Cambridge Scholarship UK 2027 Intake",
        provider: "Bill & Melinda Gates Foundation & University of Cambridge",
        institution: "University of Cambridge",
        country: "United Kingdom",
        degreeLevel: "Master's Degree / PhD",
        academicProgrammes: "Covers full-time postgraduate degrees in any subject available at the University of Cambridge.",
        description: "Gates Cambridge Scholarships are highly prestigious international awards offered to outstanding applicants from countries outside the UK to pursue a full-time postgraduate degree at Cambridge.",
        fundingCoverage: "GBP 40,000 / Award (Full University Composition Fee + Maintenance Allowance + Airfare + Academic Development Funding)",
        eligibilityRequirements: "Outstanding intellectual ability, leadership capacity, a commitment to improving the lives of others.",
        openingDate: "2026-09-01T08:00:00Z",
        applicationDeadline: "2026-12-03T23:59:59Z",
        officialApplicationUrl: "https://www.gatescambridge.org/apply",
        sourceUrl: "https://www.gatescambridge.org",
        confidence: 98,
        isGhanaianOpportunity: false,
      },
      {
        scholarshipTitle: "Australia Awards Scholarships Indo-Pacific & Africa 2027",
        provider: "Department of Foreign Affairs and Trade (DFAT Australia)",
        institution: "Participating Australian Universities",
        country: "Australia",
        degreeLevel: "Undergraduate / Master's Degree / Technical University",
        academicProgrammes: "Agriculture & Food Security, Clean Energy, Climate Resilience, Mining Tech, Cyber Security, Global Health.",
        description: "Australia Awards Scholarships are long-term awards administered by the Department of Foreign Affairs and Trade to contribute to the development needs of Australia's partner countries.",
        fundingCoverage: "AUD 55,000 / Year (Full Tuition Fees, Return Air Travel, Establishment Allowance, Contribution to Living Expenses - CLE)",
        eligibilityRequirements: "Minimum 18 years old, completed undergraduate degree for Master's track, minimum 2 years relevant work experience.",
        openingDate: "2026-02-01T08:00:00Z",
        applicationDeadline: "2026-04-30T23:59:59Z",
        officialApplicationUrl: "https://www.dfat.gov.au/people-to-people/australia-awards",
        sourceUrl: "https://www.dfat.gov.au/people-to-people/australia-awards",
        confidence: 96,
        isGhanaianOpportunity: false,
      },
      {
        scholarshipTitle: "GNPC Foundation Local STEM & TVET Scholarship 2026/2027",
        provider: "GNPC Foundation",
        institution: "Ghanaian Public Universities & Technical Universities",
        country: "Ghana",
        degreeLevel: "TVET / Technical University / Undergraduate",
        academicProgrammes: "Provides full coverage for undergraduate and higher technical diploma courses in Engineering, Applied Sciences, Information Technology, and Vocational Trades.",
        description: "The GNPC Foundation Local Scholarship supports high-performing Ghanaian students pursuing STEM and TVET disciplines at accredited public institutions.",
        fundingCoverage: "GHS 12,500 / Academic Year (Full Tuition + Accommodation + Book Allowance)",
        eligibilityRequirements: "Applicants must be Ghanaian citizens holding admission or active enrollment at an accredited public university or technical university.",
        openingDate: "2026-09-01T08:00:00Z",
        applicationDeadline: "2026-11-15T23:59:59Z",
        officialApplicationUrl: "https://gnpcfoundation.org/apply-2026",
        sourceUrl: "https://gnpcfoundation.org/news/2026-local-scholarship-call",
        confidence: 96,
        isGhanaianOpportunity: true,
      }
    ];

    for (const disc of dynamicDiscoveries) {
      if (added.length >= maxQuota) break;

      // Rule 1: Mandatory URL and opportunity candidate verification
      const verification = verifyOpportunityCandidate({
        name: disc.scholarshipTitle,
        provider: disc.provider,
        officialApplicationUrl: disc.officialApplicationUrl,
        sourceUrl: disc.sourceUrl,
        closingAt: disc.applicationDeadline,
        funding: disc.fundingCoverage,
        eligibility: disc.eligibilityRequirements,
      });

      if (!verification.isVerified) {
        continue; // Exclude unverified or invalid candidates from live detection
      }

      const normTitle = normalizeEntityName(disc.scholarshipTitle || "");
      const normUrl = normalizeUrl(disc.officialApplicationUrl || disc.sourceUrl || "");

      const matchedScholarship = this.matchExistingScholarship(disc, existingScholarships);
      let detectionType: DetectionType = "NEW";
      let changeDetails: ChangeDetail[] | undefined = undefined;

      if (matchedScholarship) {
        changeDetails = this.detectChanges(disc, matchedScholarship);
        if (changeDetails.length === 0) {
          if (normTitle) dipaMemorySignatures.add(normTitle);
          if (normUrl) dipaMemorySignatures.add(normUrl);
          continue;
        }
        detectionType = "UPDATE";
      } else {
        const inMemory = dipaMemorySignatures.has(normTitle) || (normUrl && dipaMemorySignatures.has(normUrl));
        const existsInIntel = currentIntel.some((rec) =>
          isEntityDuplicate(disc.scholarshipTitle || "", disc.officialApplicationUrl || "", rec.scholarshipTitle, rec.officialApplicationUrl)
        );

        if (inMemory || existsInIntel) {
          continue;
        }
      }

      if ((disc.confidence || 0) < 70 && detectionType !== "UPDATE") {
        detectionType = "REVIEW";
      }

      const newIntelRecord: ScholarshipIntelRecord = {
        id: `intel-${crypto.randomUUID()}`,
        scholarshipTitle: disc.scholarshipTitle || "Untitled Detected Opportunity",
        provider: disc.provider || "Unknown Provider",
        institution: disc.institution || "Specified Academic Institution",
        country: disc.country || "Global",
        degreeLevel: disc.degreeLevel || "Post-Secondary / Tertiary",
        academicProgrammes: disc.academicProgrammes || "General Studies",
        description: disc.description || `${disc.scholarshipTitle} provided by ${disc.provider} for students in ${disc.country}.`,
        fundingCoverage: disc.fundingCoverage || "Partial",
        eligibilityRequirements: disc.eligibilityRequirements || "Verification required",
        languageProficiencyRequirement: disc.languageProficiencyRequirement,
        openingDate: disc.openingDate,
        applicationDeadline: disc.applicationDeadline,
        applicationMethod: disc.applicationMethod || "Online Portal",
        officialApplicationUrl: disc.officialApplicationUrl || disc.sourceUrl || "",
        sourceUrl: disc.sourceUrl || disc.officialApplicationUrl || "",
        dateDiscovered: timestamp,
        lastVerifiedDate: timestamp,
        detectionType,
        status: "PENDING_REVIEW",
        confidence: disc.confidence || 90,
        existingScholarshipId: matchedScholarship?.id,
        changeDetails,
        isGhanaianOpportunity: disc.isGhanaianOpportunity ?? (disc.country === "Ghana"),

        eligibleCountries: disc.eligibleCountries || disc.country,
        studyDestination: disc.studyDestination || disc.country,
        eligibleInstitutions: disc.eligibleInstitutions || disc.institution,
        academicRequirements: disc.academicRequirements || disc.eligibilityRequirements,
        eligibleFields: disc.eligibleFields || disc.academicProgrammes,
        requiredDocuments: disc.requiredDocuments,
        selectionCriteria: disc.selectionCriteria,
        sourceReferences: disc.sourceReferences || "Official Scholarship Portal",
        sourceUpdateDate: disc.sourceUpdateDate || timestamp.substring(0, 10),
      };

      if (normTitle) dipaMemorySignatures.add(normTitle);
      if (normUrl) dipaMemorySignatures.add(normUrl);

      added.push(newIntelRecord);
    }

    const noNewItems = added.length === 0 && maxQuota > 0;
    return { added, totalScanned: APPROVED_SCHOLARSHIP_SOURCES.length, quotaReached: false, noNewItems };
  },

  enrichScholarshipIntelData(intel: ScholarshipIntelRecord): {
    eligibility: string;
    programsCovered: string;
    description: string;
    funding: "Partial" | "Fully funded";
  } {
    const rawElig = intel.eligibilityRequirements || "";
    const rawProgs = intel.academicProgrammes || "";
    const rawDesc = intel.description || "";
    const rawFund = intel.fundingCoverage || "";

    const funding: "Partial" | "Fully funded" =
      rawFund.toLowerCase().includes("fully") || rawFund.toLowerCase().includes("full")
        ? "Fully funded"
        : "Partial";

    const eligibility =
      rawElig.startsWith("Candidate") || rawElig.startsWith("Eligibility")
        ? rawElig
        : `Candidate Eligibility & Target Audience Criteria:\n${rawElig}`;

    const programsCovered =
      rawProgs.startsWith("Covered") || rawProgs.startsWith("Academic")
        ? rawProgs
        : `Academic Programmes & Fields Covered:\n${rawProgs}`;

    const description =
      rawDesc ||
      `${intel.scholarshipTitle} provided by ${intel.provider} for candidates in ${intel.country}. Funding coverage: ${intel.fundingCoverage}.`;

    return {
      eligibility,
      programsCovered,
      description,
      funding,
    };
  },

  createScholarshipFromIntelRecord(intel: ScholarshipIntelRecord): Scholarship {
    const enriched = this.enrichScholarshipIntelData(intel);

    return {
      id: crypto.randomUUID(),
      name: `${intel.provider} - ${intel.scholarshipTitle}`,
      location: intel.country,
      category: intel.degreeLevel,
      eligibility: enriched.eligibility,
      programsCovered: enriched.programsCovered,
      website: intel.officialApplicationUrl || intel.sourceUrl,
      description: enriched.description,
      duration: "Full Program Duration",
      funding: enriched.funding,
      published: true,
      createdAt: new Date().toISOString(),
      openingAt: intel.openingDate,
      closingAt: intel.applicationDeadline,

      provider: intel.provider,
      eligibleCountries: intel.eligibleCountries || intel.country,
      studyDestination: intel.studyDestination || intel.country,
      eligibleInstitutions: intel.eligibleInstitutions || intel.institution,
      educationLevel: intel.degreeLevel,
      academicRequirements: intel.academicRequirements || intel.eligibilityRequirements,
      otherEligibilityRequirements: intel.eligibilityRequirements,
      eligibleFields: intel.eligibleFields || intel.academicProgrammes,
      fundingAmountCoverage: intel.fundingCoverage,
      applicationProcess: intel.applicationMethod,
      requiredDocuments: intel.requiredDocuments,
      selectionCriteria: intel.selectionCriteria,
      officialApplicationUrl: intel.officialApplicationUrl,
      sourceReferences: intel.sourceReferences || intel.sourceUrl,
      sourceUpdateDate: intel.sourceUpdateDate || intel.lastVerifiedDate?.substring(0, 10),

      relatedCareerIds: intel.relatedCareerIds || [],
      relatedInstitutionIds: intel.relatedInstitutionIds || [],
      relatedOpportunityIds: intel.relatedOpportunityIds || [],
    };
  },

  applyIntelUpdateToScholarship(intel: ScholarshipIntelRecord, existing: Scholarship): Scholarship {
    const enriched = this.enrichScholarshipIntelData(intel);
    const updated = { ...existing };

    if (intel.scholarshipTitle) {
      updated.name = intel.provider ? `${intel.provider} - ${intel.scholarshipTitle}` : intel.scholarshipTitle;
    }
    if (intel.country) updated.location = intel.country;
    if (intel.degreeLevel) updated.category = intel.degreeLevel;
    if (!existing.cover && intel.coverImage) updated.cover = intel.coverImage;
    if (intel.applicationDeadline) updated.closingAt = intel.applicationDeadline;
    if (intel.openingDate) updated.openingAt = intel.openingDate;
    if (intel.eligibilityRequirements) updated.eligibility = enriched.eligibility;
    if (intel.academicProgrammes) updated.programsCovered = enriched.programsCovered;
    if (intel.officialApplicationUrl) updated.website = intel.officialApplicationUrl;
    if (intel.description) updated.description = enriched.description;
    if (intel.fundingCoverage) updated.funding = enriched.funding;

    if (intel.provider) updated.provider = intel.provider;
    if (intel.eligibleCountries) updated.eligibleCountries = intel.eligibleCountries;
    if (intel.studyDestination) updated.studyDestination = intel.studyDestination;
    if (intel.eligibleInstitutions) updated.eligibleInstitutions = intel.eligibleInstitutions;
    if (intel.degreeLevel) updated.educationLevel = intel.degreeLevel;
    if (intel.academicRequirements) updated.academicRequirements = intel.academicRequirements;
    if (intel.eligibilityRequirements) updated.otherEligibilityRequirements = intel.eligibilityRequirements;
    if (intel.eligibleFields) updated.eligibleFields = intel.eligibleFields;
    if (intel.fundingCoverage) updated.fundingAmountCoverage = intel.fundingCoverage;
    if (intel.applicationMethod) updated.applicationProcess = intel.applicationMethod;
    if (intel.requiredDocuments) updated.requiredDocuments = intel.requiredDocuments;
    if (intel.selectionCriteria) updated.selectionCriteria = intel.selectionCriteria;
    if (intel.officialApplicationUrl) updated.officialApplicationUrl = intel.officialApplicationUrl;
    if (intel.sourceReferences) updated.sourceReferences = intel.sourceReferences;
    if (intel.sourceUpdateDate) updated.sourceUpdateDate = intel.sourceUpdateDate;

    if (intel.relatedCareerIds) updated.relatedCareerIds = intel.relatedCareerIds;
    if (intel.relatedInstitutionIds) updated.relatedInstitutionIds = intel.relatedInstitutionIds;
    if (intel.relatedOpportunityIds) updated.relatedOpportunityIds = intel.relatedOpportunityIds;

    return updated;
  }
};
