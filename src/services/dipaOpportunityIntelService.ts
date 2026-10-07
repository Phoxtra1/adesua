import type { Opportunity, OpportunityIntelRecord, DetectionType, ChangeDetail } from "@/lib/types";
import { normalizeEntityName, normalizeUrl, isEntityDuplicate } from "./dipaDeduplicationUtils";
import { verifyOfficialUrl, verifyOpportunityCandidate } from "./dipaUrlVerificationService";

export interface OpportunityIntelSource {
  id: string;
  name: string;
  category: string;
  country: string;
  officialUrl: string;
  targetCategories: string[];
}

export const APPROVED_OPPORTUNITY_SOURCES: OpportunityIntelSource[] = [
  {
    id: "src-un-youth-fellowships",
    name: "United Nations Youth & Fellowships Registry",
    category: "International Org",
    country: "Global / Multi-country",
    officialUrl: "https://www.un.org/youthenvoy/opportunities",
    targetCategories: ["Fellowship", "Exchange Programme", "Research", "Graduate Programme"],
  },
  {
    id: "src-cern-fellowships",
    name: "CERN International Scientific & Engineering Fellowships",
    category: "Global Research Institute",
    country: "Switzerland / Global",
    officialUrl: "https://home.cern/careers",
    targetCategories: ["Fellowship", "Research", "Bootcamp", "Graduate Programme"],
  },
  {
    id: "src-y-combinator-fellowship",
    name: "Y Combinator & Global Tech Accelerators Network",
    category: "Global Tech Industry",
    country: "USA / Global Remote",
    officialUrl: "https://www.ycombinator.com",
    targetCategories: ["Incubator / Accelerator", "Fellowship", "Competition", "Bootcamp"],
  },
  {
    id: "src-google-research-fellowship",
    name: "Google PhD & Developer Research Fellowships",
    category: "Global Tech Industry",
    country: "Global",
    officialUrl: "https://research.google/outreach/phd-fellowship",
    targetCategories: ["Fellowship", "Research", "Competition"],
  },
  {
    id: "src-ghana-digital-centers",
    name: "Ghana Digital Centers & Innovation Hubs",
    category: "Government Tech Hub",
    country: "Ghana",
    officialUrl: "https://digitalcenters.gov.gh/opportunities",
    targetCategories: ["Fellowship", "Training Programme", "Bootcamp", "Incubator / Accelerator"],
  },
];

export const INITIAL_OPPORTUNITY_INTEL: OpportunityIntelRecord[] = [
  {
    id: "opintel-global-001",
    opportunityName: "CERN International Senior & Graduate Fellowships 2027",
    provider: "CERN European Organization for Nuclear Research",
    category: "Fellowship",
    country: "Switzerland / Global",
    location: "Geneva, Switzerland",
    locationMode: "In-person",
    description: "CERN offers graduate and research fellowships in applied physics, high-performance computing, SI hardware, electronics, and mechanical engineering for international talent.",
    eligibility: "B.Sc, M.Sc, or PhD graduates in STEM, Computer Science, or Engineering with less than 6 years relevant experience.",
    requirements: "Academic transcripts, 3 professional reference letters, detailed CV and research statement.",
    requiredSkills: "C++, Python, High Performance Computing, Embedded Systems, Data Analysis",
    careerRelevance: "Research Scientist, Quantum Engineer, Systems Architect, Data Engineer",
    funding: "CHF 6,700 - 8,000 Monthly Tax-Free Stipend + Family Allowance + Travel Coverage",
    duration: "24 Months",
    applicationDeadline: "2026-10-31",
    officialWebsiteUrl: "https://home.cern",
    officialApplicationUrl: "https://careers.smartrecruiters.com/CERN/fellowships",
    contactEmail: "recruitment.service@cern.ch",
    contactPage: "https://home.cern/contact",
    sourceUrl: "https://home.cern/careers",
    dateDiscovered: "2026-08-20T08:00:00Z",
    lastVerifiedDate: "2026-08-23T10:00:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 99,
    isGhanaianOpportunity: false,
    opportunityType: "Research & Professional Fellowship",
    eligibleCountries: "Open to CERN Member, Associate & International Partner States worldwide",
    targetParticipants: "Graduates, Early Career Engineers & Postdoctoral Researchers",
    qualificationRequirements: "B.Sc, M.Sc or PhD in Computer Science, Applied Physics or Engineering",
    experienceRequirements: "0 to 6 years post-graduation technical experience",
    benefitsOutcomes: "Monthly stipend CHF 6,700-8,000, healthcare insurance, travel allowance, hands-on particle accelerator engineering",
    applicationProcess: "Online application via SmartRecruiters CERN portal. Upload CV, transcripts and 3 reference letters.",
    requiredDocuments: "Curriculum Vitae, Academic Degree Certificate, Transcripts, 3 Reference Letters, Motivation Letter",
    sourceReferences: "CERN Official Human Resources & Fellowship Portal",
    sourceUpdateDate: "2026-08-23"
  },
  {
    id: "opintel-global-002",
    opportunityName: "UN Alliance of Civilizations Young Peacebuilders Fellowship",
    provider: "United Nations Alliance of Civilizations (UNAOC)",
    category: "Fellowship",
    country: "Global",
    location: "New York / Geneva / Hybrid",
    locationMode: "Hybrid",
    description: "International leadership fellowship building youth capacity in conflict resolution, social entrepreneurship, cross-border diplomacy, and digital advocacy.",
    eligibility: "Youth leaders aged 18–25 from UN member states.",
    requirements: "Demonstrable leadership in local community development, fluency in English or French.",
    requiredSkills: "Public Diplomacy, Strategic Communications, Project Management",
    careerRelevance: "International Diplomat, NGO Director, Public Policy Specialist",
    funding: "Fully Funded (All Travel, Accommodation, Stipends & Training Materials Covered)",
    duration: "6 Months",
    applicationDeadline: "2026-11-15",
    officialWebsiteUrl: "https://www.unaoc.org",
    officialApplicationUrl: "https://www.unaoc.org/what-we-do/projects/young-peacebuilders",
    contactEmail: "ypb@unaoc.org",
    contactPage: "https://www.unaoc.org/contact",
    sourceUrl: "https://www.unaoc.org",
    dateDiscovered: "2026-08-21T11:00:00Z",
    lastVerifiedDate: "2026-08-23T09:30:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 97,
    isGhanaianOpportunity: false,
    opportunityType: "International Youth Fellowship",
    eligibleCountries: "All UN Member States (Global)",
    targetParticipants: "Youth Advocates & Social Entrepreneurs (Ages 18-25)",
    qualificationRequirements: "High School Diploma / BECE or Tertiary background with verified community advocacy project",
    experienceRequirements: "Minimum 1 year active involvement in a local youth initiative or civic org",
    benefitsOutcomes: "Full UN travel funding, international certificate, diplomatic mentorship, project seed grants",
    applicationProcess: "UNAOC Fellowship Portal online form + 2-minute video statement of purpose.",
    requiredDocuments: "Government ID/Passport, Resume/CV, Recommendation Letter from Local NGO/School",
    sourceReferences: "United Nations Alliance of Civilizations Secretariat",
    sourceUpdateDate: "2026-08-23"
  }
];

const dipaOpportunityMemorySignatures = new Set<string>();

INITIAL_OPPORTUNITY_INTEL.forEach((item) => {
  if (item.officialApplicationUrl) dipaOpportunityMemorySignatures.add(normalizeUrl(item.officialApplicationUrl));
  if (item.opportunityName) dipaOpportunityMemorySignatures.add(normalizeEntityName(item.opportunityName));
});

export const dipaOpportunityIntelService = {
  matchExistingOpportunity(
    detected: Partial<OpportunityIntelRecord>,
    existingOpportunities: Opportunity[]
  ): Opportunity | undefined {
    if (!existingOpportunities || existingOpportunities.length === 0) return undefined;

    const detName = detected.opportunityName || "";
    const detUrl = detected.officialApplicationUrl || detected.officialWebsiteUrl || detected.sourceUrl || "";

    return existingOpportunities.find((opp) =>
      isEntityDuplicate(detName, detUrl, opp.name || "", opp.officialApplicationUrl || opp.officialWebsite || "")
    );
  },

  detectChanges(detected: Partial<OpportunityIntelRecord>, existing: Opportunity): ChangeDetail[] {
    const changes: ChangeDetail[] = [];

    if (detected.applicationDeadline && existing.deadline && detected.applicationDeadline !== existing.deadline) {
      changes.push({
        field: "applicationDeadline",
        label: "Application Deadline Updated",
        previousValue: existing.deadline,
        newValue: detected.applicationDeadline,
      });
    }

    if (detected.funding && existing.funding && detected.funding !== existing.funding) {
      changes.push({
        field: "funding",
        label: "Funding Coverage Updated",
        previousValue: existing.funding,
        newValue: detected.funding,
      });
    }

    if (detected.requirements && existing.requirements && detected.requirements !== existing.requirements) {
      changes.push({
        field: "requirements",
        label: "Eligibility & Requirements Updated",
        previousValue: existing.requirements,
        newValue: detected.requirements,
      });
    }

    return changes;
  },

  async runDipaDetection(
    existingOpportunities: Opportunity[],
    currentIntel: OpportunityIntelRecord[],
    maxQuota: number = 10,
    suppressedSignatures?: Set<string>
  ): Promise<{ added: OpportunityIntelRecord[]; totalScanned: number; quotaReached: boolean; noNewItems: boolean }> {
    if (maxQuota <= 0) {
      return { added: [], totalScanned: APPROVED_OPPORTUNITY_SOURCES.length, quotaReached: true, noNewItems: false };
    }

    const timestamp = new Date().toISOString();
    const added: OpportunityIntelRecord[] = [];

    currentIntel.forEach((rec) => {
      if (rec.officialApplicationUrl) dipaOpportunityMemorySignatures.add(normalizeUrl(rec.officialApplicationUrl));
      if (rec.opportunityName) dipaOpportunityMemorySignatures.add(normalizeEntityName(rec.opportunityName));
    });
    existingOpportunities.forEach((opp) => {
      if (opp.officialApplicationUrl) dipaOpportunityMemorySignatures.add(normalizeUrl(opp.officialApplicationUrl));
      if (opp.name) dipaOpportunityMemorySignatures.add(normalizeEntityName(opp.name));
    });
    if (suppressedSignatures) {
      suppressedSignatures.forEach((sig) => dipaOpportunityMemorySignatures.add(sig));
    }

    const dynamicDiscoveries: Partial<OpportunityIntelRecord>[] = [
      {
        opportunityName: "Google PhD Research Fellowship 2027",
        provider: "Google Research",
        category: "Research",
        country: "Global",
        location: "Global / Remote",
        locationMode: "Remote",
        description: "Google PhD Research Fellowship nurtures exemplary computer science graduate students doing exceptional research in computer science, robotics, cloud systems, and machine learning.",
        eligibility: "Full-time PhD students in computer science or related technical disciplines.",
        requirements: "Research proposal, curriculum vitae, letters of recommendation.",
        requiredSkills: "Deep Learning, Algorithms, Systems Architecture, Scientific Writing",
        careerRelevance: "SI Researcher, Principal Scientist, Technical Lead",
        funding: "USD $35,000 Annual Research Grant + Google Research Mentor",
        duration: "2 Years",
        applicationDeadline: "2026-11-30",
        officialWebsiteUrl: "https://research.google",
        officialApplicationUrl: "https://research.google/outreach/phd-fellowship",
        contactEmail: "phdfellowship@google.com",
        contactPage: "https://research.google/contact",
        sourceUrl: "https://research.google",
        confidence: 98,
        isGhanaianOpportunity: false,
      },
      {
        opportunityName: "Y Combinator Founder Fellowship & Equity Seed 2027",
        provider: "Y Combinator",
        category: "Incubator / Accelerator",
        country: "Global",
        location: "San Francisco, USA / Remote",
        locationMode: "Hybrid",
        description: "Y Combinator provides $500,000 seed funding, intensive founder mentorship, and direct pitch access to international venture capital investors for early-stage startup teams.",
        eligibility: "Early-stage technical co-founders worldwide.",
        requirements: "Working software prototype or compelling technical demo video.",
        requiredSkills: "Product Management, Software Engineering, Venture Strategy",
        careerRelevance: "Startup Founder, Chief Technology Officer, Product Architect",
        funding: "$500,000 Seed Investment ($125k for 7% + $375k uncapped MFN SAFE)",
        duration: "3 Months Sprint",
        applicationDeadline: "2026-10-15",
        officialWebsiteUrl: "https://www.ycombinator.com",
        officialApplicationUrl: "https://www.ycombinator.com/apply",
        contactEmail: "apply@ycombinator.com",
        contactPage: "https://www.ycombinator.com/about",
        sourceUrl: "https://www.ycombinator.com",
        confidence: 99,
        isGhanaianOpportunity: false,
      },
      {
        opportunityName: "Ghana Enterprise Foundation Youth Tech Incubator 2026",
        provider: "Ghana Enterprise Agency & Telecel Foundation",
        category: "Incubator / Accelerator",
        country: "Ghana",
        location: "Accra & Kumasi",
        locationMode: "Hybrid",
        description: "Seed funding and structured incubation program for technology-driven startups solving logistics, payments, and trade friction in Ghana.",
        eligibility: "Early-stage Ghanaian founders aged 18–35.",
        requirements: "Demonstrable product MVP and 2 founding team members.",
        requiredSkills: "Product Management, Financial Modeling, Software Architecture",
        careerRelevance: "Tech Entrepreneurship, Product Leadership, Venture Capital",
        funding: "GHS 50,000 Equity-free Seed Grant",
        duration: "6 Months",
        applicationDeadline: "2026-11-20",
        officialWebsiteUrl: "https://gea.gov.gh/incubator",
        officialApplicationUrl: "https://gea.gov.gh/apply-tech-incubator-2026",
        contactEmail: "incubator@gea.gov.gh",
        contactPage: "https://gea.gov.gh/contact",
        sourceUrl: "https://gea.gov.gh/news/youth-incubator-call",
        confidence: 96,
        isGhanaianOpportunity: true,
      }
    ];

    for (const disc of dynamicDiscoveries) {
      if (added.length >= maxQuota) break;

      // Rule 1: Mandatory URL and opportunity candidate verification
      const verification = verifyOpportunityCandidate({
        name: disc.opportunityName,
        provider: disc.provider,
        officialApplicationUrl: disc.officialApplicationUrl,
        officialWebsiteUrl: disc.officialWebsiteUrl,
        sourceUrl: disc.sourceUrl,
        deadline: disc.applicationDeadline,
        funding: disc.funding,
        eligibility: disc.eligibility,
      });

      if (!verification.isVerified) {
        continue; // Exclude unverified or invalid candidates from live detection
      }

      const normName = normalizeEntityName(disc.opportunityName || "");
      const normUrl = normalizeUrl(disc.officialApplicationUrl || disc.officialWebsiteUrl || disc.sourceUrl || "");

      const matchedOpp = this.matchExistingOpportunity(disc, existingOpportunities);
      let detectionType: DetectionType = "NEW";
      let changeDetails: ChangeDetail[] | undefined = undefined;

      if (matchedOpp) {
        changeDetails = this.detectChanges(disc, matchedOpp);
        if (changeDetails.length === 0) {
          if (normName) dipaOpportunityMemorySignatures.add(normName);
          if (normUrl) dipaOpportunityMemorySignatures.add(normUrl);
          continue;
        }
        detectionType = "UPDATE";
      } else {
        const inMemory = dipaOpportunityMemorySignatures.has(normName) || (normUrl && dipaOpportunityMemorySignatures.has(normUrl));
        const existsInIntel = currentIntel.some((rec) =>
          isEntityDuplicate(disc.opportunityName || "", disc.officialApplicationUrl || "", rec.opportunityName, rec.officialApplicationUrl)
        );

        if (inMemory || existsInIntel) {
          continue;
        }
      }

      const newRecord: OpportunityIntelRecord = {
        id: `opintel-${crypto.randomUUID()}`,
        opportunityName: disc.opportunityName || "Discovered Opportunity",
        provider: disc.provider || "Official Provider / Host",
        category: disc.category || "General Opportunity",
        country: disc.country || "Global",
        location: disc.location || "Global / Remote",
        locationMode: disc.locationMode || "Remote",
        description: disc.description || `${disc.opportunityName} provided by ${disc.provider}.`,
        eligibility: disc.eligibility || "Eligible youth and practical learners.",
        requirements: disc.requirements || "Standard application prerequisites.",
        requiredSkills: disc.requiredSkills,
        careerRelevance: disc.careerRelevance,
        funding: disc.funding || "Information provided by host",
        duration: disc.duration || "Varies",
        applicationDeadline: disc.applicationDeadline || "Open",
        officialWebsiteUrl: disc.officialWebsiteUrl,
        officialApplicationUrl: disc.officialApplicationUrl || disc.sourceUrl || "",
        contactEmail: disc.contactEmail,
        contactPage: disc.contactPage,
        sourceUrl: disc.sourceUrl || disc.officialApplicationUrl,
        dateDiscovered: timestamp,
        lastVerifiedDate: timestamp,
        detectionType,
        status: "PENDING_REVIEW",
        confidence: disc.confidence || 95,
        existingOpportunityId: matchedOpp?.id,
        changeDetails,
        isGhanaianOpportunity: disc.isGhanaianOpportunity ?? (disc.country === "Ghana"),

        opportunityType: disc.opportunityType || disc.category,
        eligibleCountries: disc.eligibleCountries || disc.country,
        targetParticipants: disc.targetParticipants,
        qualificationRequirements: disc.qualificationRequirements || disc.eligibility,
        experienceRequirements: disc.experienceRequirements,
        benefitsOutcomes: disc.benefitsOutcomes || disc.funding,
        applicationProcess: disc.applicationProcess,
        requiredDocuments: disc.requiredDocuments || disc.requirements,
        sourceReferences: disc.sourceReferences || "Official Opportunity Registry",
        sourceUpdateDate: disc.sourceUpdateDate || timestamp.substring(0, 10),
      };

      if (normName) dipaOpportunityMemorySignatures.add(normName);
      if (normUrl) dipaOpportunityMemorySignatures.add(normUrl);

      added.push(newRecord);
    }

    const noNewItems = added.length === 0 && maxQuota > 0;
    return { added, totalScanned: APPROVED_OPPORTUNITY_SOURCES.length, quotaReached: false, noNewItems };
  },

  enrichOpportunityIntelData(intel: OpportunityIntelRecord): {
    description: string;
    eligibility: string;
    requirements: string;
    funding: string;
  } {
    return {
      description: intel.description || `${intel.opportunityName} hosted by ${intel.provider}.`,
      eligibility: intel.eligibility || "Open to qualified learners and scholars.",
      requirements: intel.requirements || "Verified application materials required.",
      funding: intel.funding || "Host funding details",
    };
  },

  createOpportunityFromIntelRecord(intel: OpportunityIntelRecord): Opportunity {
    const enriched = this.enrichOpportunityIntelData(intel);
    return {
      id: crypto.randomUUID(),
      name: intel.opportunityName,
      provider: intel.provider,
      category: intel.category,
      country: intel.country,
      location: intel.location,
      cover: intel.coverImage || undefined,
      locationMode: intel.locationMode || "Remote",
      description: enriched.description,
      eligibility: enriched.eligibility,
      requirements: enriched.requirements,
      requiredSkills: intel.requiredSkills,
      careerRelevance: intel.careerRelevance,
      funding: enriched.funding,
      duration: intel.duration,
      deadline: intel.applicationDeadline,
      status: "published",
      published: true,
      officialWebsite: intel.officialWebsiteUrl,
      officialApplicationUrl: intel.officialApplicationUrl,
      contactEmail: intel.contactEmail,
      contactPage: intel.contactPage,
      sourceUrl: intel.sourceUrl,
      dateDiscovered: intel.dateDiscovered,
      lastVerifiedDate: intel.lastVerifiedDate,
      createdAt: new Date().toISOString(),

      opportunityType: intel.opportunityType || intel.category,
      eligibleCountries: intel.eligibleCountries || intel.country,
      targetParticipants: intel.targetParticipants,
      qualificationRequirements: intel.qualificationRequirements || intel.eligibility,
      experienceRequirements: intel.experienceRequirements,
      benefitsOutcomes: intel.benefitsOutcomes || intel.funding,
      applicationProcess: intel.applicationProcess,
      requiredDocuments: intel.requiredDocuments || intel.requirements,
      sourceReferences: intel.sourceReferences || intel.sourceUrl,
      sourceUpdateDate: intel.sourceUpdateDate || intel.lastVerifiedDate?.substring(0, 10),

      relatedCareerIds: intel.relatedCareerIds || [],
      relatedInstitutionIds: intel.relatedInstitutionIds || [],
      relatedScholarshipIds: intel.relatedScholarshipIds || [],
    };
  },

  applyIntelUpdateToOpportunity(intel: OpportunityIntelRecord, existing: Opportunity): Opportunity {
    const enriched = this.enrichOpportunityIntelData(intel);
    const updated = { ...existing };
    if (intel.opportunityName) updated.name = intel.opportunityName;
    if (intel.provider) updated.provider = intel.provider;
    if (intel.category) updated.category = intel.category;
    if (intel.country) updated.country = intel.country;
    if (intel.location) updated.location = intel.location;
    if (!existing.cover && intel.coverImage) updated.cover = intel.coverImage;
    if (intel.locationMode) updated.locationMode = intel.locationMode;
    if (intel.description) updated.description = enriched.description;
    if (intel.eligibility) updated.eligibility = enriched.eligibility;
    if (intel.requirements) updated.requirements = enriched.requirements;
    if (intel.requiredSkills) updated.requiredSkills = intel.requiredSkills;
    if (intel.careerRelevance) updated.careerRelevance = intel.careerRelevance;
    if (intel.funding) updated.funding = enriched.funding;
    if (intel.duration) updated.duration = intel.duration;
    if (intel.applicationDeadline) updated.deadline = intel.applicationDeadline;
    if (intel.officialWebsiteUrl) updated.officialWebsite = intel.officialWebsiteUrl;
    if (intel.officialApplicationUrl) updated.officialApplicationUrl = intel.officialApplicationUrl;
    if (intel.contactEmail) updated.contactEmail = intel.contactEmail;
    if (intel.contactPage) updated.contactPage = intel.contactPage;

    if (intel.opportunityType) updated.opportunityType = intel.opportunityType;
    if (intel.eligibleCountries) updated.eligibleCountries = intel.eligibleCountries;
    if (intel.targetParticipants) updated.targetParticipants = intel.targetParticipants;
    if (intel.qualificationRequirements) updated.qualificationRequirements = intel.qualificationRequirements;
    if (intel.experienceRequirements) updated.experienceRequirements = intel.experienceRequirements;
    if (intel.benefitsOutcomes) updated.benefitsOutcomes = intel.benefitsOutcomes;
    if (intel.applicationProcess) updated.applicationProcess = intel.applicationProcess;
    if (intel.requiredDocuments) updated.requiredDocuments = intel.requiredDocuments;
    if (intel.sourceReferences) updated.sourceReferences = intel.sourceReferences;
    if (intel.sourceUpdateDate) updated.sourceUpdateDate = intel.sourceUpdateDate;

    if (intel.relatedCareerIds) updated.relatedCareerIds = intel.relatedCareerIds;
    if (intel.relatedInstitutionIds) updated.relatedInstitutionIds = intel.relatedInstitutionIds;
    if (intel.relatedScholarshipIds) updated.relatedScholarshipIds = intel.relatedScholarshipIds;

    return updated;
  }
};
