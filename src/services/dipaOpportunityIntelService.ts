import type { Opportunity, OpportunityIntelRecord, DetectionType, ChangeDetail } from "@/lib/types";
import { normalizeEntityName, normalizeUrl, isEntityDuplicate } from "./dipaDeduplicationUtils";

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
    id: "src-ghana-digital-centers",
    name: "Ghana Digital Centers & Innovation Hubs",
    category: "Government Tech Hub",
    country: "Ghana",
    officialUrl: "https://digitalcenters.gov.gh/opportunities",
    targetCategories: ["Fellowship", "Training Programme", "Bootcamp", "Incubator / Accelerator"],
  },
  {
    id: "src-ctvet-apprenticeships",
    name: "Ghana CTVET National Youth Apprenticeship Portal",
    category: "TVET Authority",
    country: "Ghana",
    officialUrl: "https://ctvet.gov.gh/youth-opportunities",
    targetCategories: ["Apprenticeship", "TVET", "Training Programme"],
  },
  {
    id: "src-african-union-youth",
    name: "African Union Youth Opportunities Portal",
    category: "Continental Body",
    country: "Pan-African",
    officialUrl: "https://au.int/en/youth-opportunities",
    targetCategories: ["Fellowship", "Exchange Programme", "Research", "Graduate Programme"],
  },
  {
    id: "src-andela-google-africa",
    name: "Google for Africa & Tech Incubators Network",
    category: "Global Tech Industry",
    country: "Global / Remote",
    officialUrl: "https://andela.com/africa-tech-opportunities",
    targetCategories: ["Internship", "Bootcamp", "Competition", "Innovation Challenge"],
  },
];

export const INITIAL_OPPORTUNITY_INTEL: OpportunityIntelRecord[] = [
  {
    id: "opintel-001",
    opportunityName: "Ghana Ministry of Communications AI & Data Talent Bootcamp",
    provider: "Ministry of Communications & Digitalisation (MoCD)",
    category: "Bootcamp",
    country: "Ghana",
    location: "Accra / Hybrid",
    locationMode: "Hybrid",
    description: "National intensive software bootcamp focused on building practical AI systems, cloud data engineering, and cyber resilience skills for Ghanaian youth.",
    eligibility: "SHS Graduates, TVET Students, and University Graduates with interest in digital technology.",
    requirements: "Basic computer competency test, 100% attendance commitment.",
    requiredSkills: "Python, SQL, Linux, Critical Thinking",
    careerRelevance: "AI Engineering, Data Analyst, Cloud DevOps, Cybersecurity Analyst",
    funding: "Fully Funded by Government Grant",
    duration: "16 Weeks",
    applicationDeadline: "2026-11-30",
    officialWebsiteUrl: "https://mocd.gov.gh",
    officialApplicationUrl: "https://mocd.gov.gh/apply-ai-bootcamp-2026",
    contactEmail: "info@mocd.gov.gh",
    contactPage: "https://mocd.gov.gh/contact",
    sourceUrl: "https://mocd.gov.gh/news/ai-bootcamp-launch-2026",
    dateDiscovered: "2026-08-20T08:00:00Z",
    lastVerifiedDate: "2026-08-23T10:00:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 98,
    isGhanaianOpportunity: true,
  },
  {
    id: "opintel-002",
    opportunityName: "Kumasi Innovation & Hardware Prototyping Challenge",
    provider: "Kumasi Hive & Suame Magazine Engineering Association",
    category: "Innovation Challenge",
    country: "Ghana",
    location: "Suame / Kumasi",
    locationMode: "In-person",
    description: "Practical engineering hackathon encouraging young tradespeople and university engineers to prototype local agricultural machinery and automated recycling tools.",
    eligibility: "Teams of 2–4 TVET apprentices or engineering students in Ghana.",
    requirements: "Demonstrable hardware prototype or CAD model addressing local waste or farming challenges.",
    requiredSkills: "Mechanical welding, Microcontrollers (Arduino/Raspberry Pi), CAD drafting",
    careerRelevance: "Mechatronics Engineering, Industrial Design, Agritech Founder",
    funding: "GHS 35,000 Seed Capital for winning teams",
    duration: "4 Weeks Sprint",
    applicationDeadline: "2026-10-25",
    officialWebsiteUrl: "https://kumasihive.com",
    officialApplicationUrl: "https://kumasihive.com/hardware-challenge-2026",
    contactEmail: "contact@kumasihive.com",
    contactPage: "https://kumasihive.com/about#contact",
    sourceUrl: "https://kumasihive.com/news/suame-challenge-2026",
    dateDiscovered: "2026-08-21T11:00:00Z",
    lastVerifiedDate: "2026-08-23T09:30:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 97,
    isGhanaianOpportunity: true,
  },
  {
    id: "opintel-003",
    opportunityName: "Sub-Saharan Africa Women in STEM Graduate Research Fellowship",
    provider: "UNESCO & African Academy of Sciences",
    category: "Research",
    country: "Africa (Continental)",
    location: "Regional Laboratories / Remote",
    locationMode: "Hybrid",
    description: "Post-tertiary research fellowship empowering female scientists and engineers in Sub-Saharan Africa to conduct climate change and public health technology research.",
    eligibility: "Female graduates in Science, Technology, Engineering, or Mathematics fields across Africa.",
    requirements: "Undergraduate degree (2nd Class Upper minimum), 2 recommendation letters, research proposal.",
    requiredSkills: "Scientific Writing, Data Analysis, Laboratory Research Methods",
    careerRelevance: "Biomedical Engineering, Environmental Scientist, Academic Researcher",
    funding: "$15,000 Annual Research Support Grant",
    duration: "2 Years",
    applicationDeadline: "2026-12-15",
    officialWebsiteUrl: "https://aasciences.africa",
    officialApplicationUrl: "https://aasciences.africa/fellowships/women-stem-2026",
    contactEmail: "grants@aasciences.africa",
    contactPage: "https://aasciences.africa/contact-us",
    sourceUrl: "https://aasciences.africa/announcements/women-stem-call",
    dateDiscovered: "2026-08-22T13:00:00Z",
    lastVerifiedDate: "2026-08-23T14:00:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 95,
    isGhanaianOpportunity: false,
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
      },
      {
        opportunityName: "West Africa Solar Systems Maintenance Apprenticeship",
        provider: "German Development Cooperation (GIZ) & CTVET Ghana",
        category: "Apprenticeship",
        country: "Ghana",
        location: "Tamale & Takoradi",
        locationMode: "In-person",
        description: "Specialized green energy technical apprenticeship providing tools, certification, and on-site solar installation training.",
        eligibility: "TVET graduates, JHS/SHS school leavers, and practical mechanics.",
        requirements: "Basic technical aptitude, physical fitness for installation work.",
        requiredSkills: "Electrical Safety, Solar Panel Mounting, Battery Systems, Circuit Testing",
        careerRelevance: "Renewable Energy Technician, Industrial Electrician",
        funding: "Subsidized Training + GHS 1,200 Monthly Allowance",
        duration: "1 Year",
        applicationDeadline: "2026-12-10",
        officialWebsiteUrl: "https://giz.de/ghana-energy",
        officialApplicationUrl: "https://ctvet.gov.gh/giz-solar-apply",
        contactEmail: "tvet-ghana@giz.de",
        contactPage: "https://giz.de/en/worldwide/338.html",
        sourceUrl: "https://ctvet.gov.gh/giz-solar-2026",
        confidence: 95,
        isGhanaianOpportunity: true,
      },
      {
        opportunityName: "Pan-African Fintech Innovation Competition 2026",
        provider: "Ecobank Group & Africa Fintech Network",
        category: "Competition",
        country: "Africa (Continental)",
        location: "Lomé / Remote",
        locationMode: "Remote",
        description: "Pan-African innovation challenge seeking financial technology software that enables cross-border trade, Mobile Money interoperability, and micro-savings.",
        eligibility: "Open to software developers, fintech startups, and university teams across Africa.",
        requirements: "Working API integration or functional payment application demo.",
        requiredSkills: "Fintech APIs, Payment Security, Mobile App Development",
        careerRelevance: "Fintech Product Manager, Backend Developer, Financial Analyst",
        funding: "$50,000 Cash Prize + Commercial Partnership with Ecobank",
        duration: "3 Months Sprint",
        applicationDeadline: "2026-10-30",
        officialWebsiteUrl: "https://ecobankfintechchallenge.com",
        officialApplicationUrl: "https://ecobankfintechchallenge.com/apply-2026",
        contactEmail: "ecobankfintech@ecobank.com",
        contactPage: "https://ecobankfintechchallenge.com/contact",
        sourceUrl: "https://ecobank.com/news/fintech-challenge-2026",
        confidence: 97,
        isGhanaianOpportunity: false,
      },
      {
        opportunityName: "Ghana Agricultural Technology & Irrigation Fellowship",
        provider: "University of Ghana Agribusiness Center & USAID",
        category: "Fellowship",
        country: "Ghana",
        location: "Legon, Accra & Northern Region",
        locationMode: "Hybrid",
        description: "Fellowship equipping young agricultural graduates with smart drip irrigation design, soil sensors, and drone farming technologies.",
        eligibility: "Agricultural Science, Mechanical Engineering, or IT graduates in Ghana.",
        requirements: "BSc/HND degree or equivalent practical farming innovation portfolio.",
        requiredSkills: "Drip Irrigation Design, Soil Chemistry Sensors, Agricultural Drones",
        careerRelevance: "Agronomist, Agricultural Systems Engineer, Farm Manager",
        funding: "Fully Funded + GHS 2,000 monthly living stipend",
        duration: "9 Months",
        applicationDeadline: "2026-11-15",
        officialWebsiteUrl: "https://ug.edu.gh/agribusiness",
        officialApplicationUrl: "https://ug.edu.gh/agribusiness/fellowship-2026",
        contactEmail: "agrifellowship@ug.edu.gh",
        contactPage: "https://ug.edu.gh/agribusiness/contact",
        sourceUrl: "https://ug.edu.gh/news/usaid-agritech-2026",
        confidence: 96,
        isGhanaianOpportunity: true,
      },
      {
        opportunityName: "Global Open Source & AI Developers Exchange Programme",
        provider: "GitHub Foundation & African Open Source Society",
        category: "Exchange Programme",
        country: "Global / Remote",
        location: "Remote",
        locationMode: "Remote",
        description: "6-month international exchange program pairing African developers with maintainers of high-impact open source tools globally.",
        eligibility: "Software developers, computer science students, and self-taught coders in Sub-Saharan Africa.",
        requirements: "At least 3 public GitHub repositories or open source pull requests.",
        requiredSkills: "Git GitHub, Open Source Contribution, Python/JS, Technical Documentation",
        careerRelevance: "Open Source Engineering, AI Researcher, Systems Developer",
        funding: "$1,000 Monthly Developer Honorarium",
        duration: "6 Months",
        applicationDeadline: "2026-12-01",
        officialWebsiteUrl: "https://github.com/social-impact",
        officialApplicationUrl: "https://github.com/social-impact/africa-exchange-2026",
        contactEmail: "africa-impact@github.com",
        contactPage: "https://github.com/about/contact",
        sourceUrl: "https://github.blog/africa-developer-exchange-2026",
        confidence: 98,
        isGhanaianOpportunity: false,
      }
    ];

    for (const disc of dynamicDiscoveries) {
      if (added.length >= maxQuota) break;

      const normName = normalizeEntityName(disc.opportunityName || "");
      const normUrl = normalizeUrl(disc.officialApplicationUrl || disc.officialWebsiteUrl || disc.sourceUrl || "");

      const inMemory = dipaOpportunityMemorySignatures.has(normName) || (normUrl && dipaOpportunityMemorySignatures.has(normUrl));
      const existsInIntel = currentIntel.some((rec) =>
        isEntityDuplicate(disc.opportunityName || "", disc.officialApplicationUrl || "", rec.opportunityName, rec.officialApplicationUrl)
      );

      if (inMemory || existsInIntel) {
        continue;
      }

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
      }

      const newRecord: OpportunityIntelRecord = {
        id: `opintel-${crypto.randomUUID()}`,
        opportunityName: disc.opportunityName || "Discovered Opportunity",
        provider: disc.provider || "Official Provider / Host",
        category: disc.category || "General Opportunity",
        country: disc.country || "Ghana",
        location: disc.location || "Ghana / Remote",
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
    return updated;
  }
};
