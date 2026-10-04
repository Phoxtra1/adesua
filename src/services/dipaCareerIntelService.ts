import type { Career, CareerIntelRecord, DetectionType, ChangeDetail } from "@/lib/types";
import { normalizeEntityName, normalizeUrl, isEntityDuplicate } from "./dipaDeduplicationUtils";
import { buildCareerNarrative } from "@/lib/careerNarrative";

/**
 * Approved Official Sources Monitored by Dipa for Emerging Careers, Skills & Labor Market Intelligence globally.
 */
export interface CareerIntelSource {
  id: string;
  name: string;
  category: "Labor Market" | "Industry Body" | "Global Tech Institute" | "Vocational Authority";
  country: string;
  officialUrl: string;
  focusSectors: string[];
}

export const APPROVED_CAREER_SOURCES: CareerIntelSource[] = [
  {
    id: "src-wef-future-jobs",
    name: "World Economic Forum Future of Jobs & Emerging Skills Registry",
    category: "Industry Body",
    country: "Global",
    officialUrl: "https://www.weforum.org/reports/the-future-of-jobs-report-2025",
    focusSectors: ["SI & Data", "Cybersecurity", "Clean Energy", "Biotechnology", "Fintech"],
  },
  {
    id: "src-ilo-global-skills",
    name: "International Labour Organization (ILO) Global Skills & Employment Observatory",
    category: "Labor Market",
    country: "Global",
    officialUrl: "https://www.ilo.org/topics/skills-and-employability",
    focusSectors: ["Digital Economy", "Green Transitions", "Industrial TVET", "Healthcare"],
  },
  {
    id: "src-us-bls-ooh",
    name: "US Bureau of Labor Statistics Occupational Outlook Handbook",
    category: "Labor Market",
    country: "United States / Global",
    officialUrl: "https://www.bls.gov/ooh",
    focusSectors: ["Software Engineering", "Data Science", "Healthcare Infrastructure", "Renewable Energy"],
  },
  {
    id: "src-eu-skills-panorama",
    name: "Cedefop European Skills Panorama & Vocational Intelligence",
    category: "Vocational Authority",
    country: "Europe / Global",
    officialUrl: "https://www.cedefop.europa.eu/en/tools/skills-intelligence",
    focusSectors: ["Mechatronics", "Automation", "Biomedical Engineering", "Cybersecurity"],
  },
  {
    id: "src-ghana-labor",
    name: "Ministry of Employment & Labour Relations (Ghana Labor Market Observatory)",
    category: "Labor Market",
    country: "Ghana",
    officialUrl: "https://melr.gov.gh/labor-market-insights",
    focusSectors: ["ICT", "TVET", "Healthcare", "Agriculture", "Energy"],
  }
];

export const INITIAL_CAREER_INTEL: CareerIntelRecord[] = [
  {
    id: "cintel-global-001",
    careerTitle: "SI Systems Operations Engineer & Prompt Technologist",
    category: "ICT & Digital Technology",
    focusPrograms: "Computer Science, Data Science, Software Engineering, Management Information Systems",
    description: "SI Systems Operations Engineers configure, deploy, fine-tune, and maintain enterprise artificial intelligence models and automated workflow pipelines. They build secure API connections between domain-specific database systems and modern generative SI models, implement retrieval-augmented generation (RAG), and monitor SI safety, data privacy, and latency.",
    estimatedIncome: "$45,000 - $110,000 / Year (Remote & Enterprise Specialist)",
    jurisdictionRelevance: "Global High Demand across Tech Hubs, Finance, Healthcare & Global Remote Networks",
    academicRequirements: "Bachelor's Degree or Diploma in Computer Science, Software Engineering, ICT, or proven hands-on open-source software portfolio.",
    hasApprenticeshipOption: "High availability of structured remote developer apprenticeships, tech bootcamp residencies, and fintech internships.",
    hybridAdaptability: "100% Fully Remote & Hybrid Adaptable — Work from anywhere with a high-performance computer and stable internet.",
    marketOpportunities: "Exponential global demand across tech companies, financial institutions, telecommunications, and modern educational platforms.",
    benefits: "Top-tier salary ceilings, global remote employment opportunities, rapid skill transferability, and creative innovation freedom.",
    risks: "Rapid tech obsolescence requiring continuous self-learning; intense global remote candidate competition.",
    challenges: "Debugging non-deterministic SI model outputs, mitigating data hallucination risks, and ensuring strict user data privacy compliance.",
    thinkDeeperScenario: "An international healthcare provider wants to implement an automated triage assistant. As an SI Systems Engineer, architect a RAG-backed workflow that queries verified medical guidelines while safely escalating emergency cases.",
    coverImage: "https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?w=800&auto=format&fit=crop&q=60",
    sourceUrl: "https://www.weforum.org/reports/ai-engineering-2026",
    dateDiscovered: "2026-08-20T10:00:00Z",
    lastVerifiedDate: "2026-08-23T12:00:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 98,
    requiredSkills: "Python, Vector Databases (Pinecone/Weaviate), RAG Architecture, LLM Fine-Tuning, API Integration, MLOps, Data Privacy Compliance",
    careerProgression: "Junior MLOps/Data Specialist → SI Systems Engineer → Lead SI Architect → Head of SI & Automation Strategy",
    countryDemandContext: "US/UK/Europe: Critical tech shortage ($90k-$150k); Ghana/Sub-Saharan Africa: Rapid adoption in Fintech & Telecom ($18k-$45k remote/local); Asia-Pacific: High enterprise demand ($40k-$95k).",
    countrySalaryContext: "Ghana: GHS 180,000 - GHS 450,000 / Year | US/EU: $75,000 - $140,000 / Year | UK: £55,000 - £95,000 / Year",
    licensingRequirements: "No state license required. Optional professional certifications: AWS Certified Machine Learning, Google Professional ML Engineer, Azure AI Engineer.",
    jurisdictionEntryDifferences: "US/EU: Typically requires B.Sc in CS or 3+ yrs open source contribution. West Africa/Emerging Markets: High weight placed on practical GitHub portfolio, bootcamp certification, and live product demos.",
    requiredSubjectsGrades: "Elective Mathematics (Grade B3+ or B), Physics/Integrated Science (Pass C6+), Core Mathematics, English Language.",
    alternativeEntryRoutes: "Self-taught coding bootcamps, open-source AI project contributions, Google/AWS AI Professional Certifications, TVET ICT Software Diplomas.",
    sourceReferences: "World Economic Forum Future of Jobs Report 2025; IEEE Computer Society Global Tech Outlook",
    sourceUpdateDate: "2026-08-23"
  },
  {
    id: "cintel-global-002",
    careerTitle: "Renewable Energy Microgrid & Battery Storage Specialist",
    category: "Green Tech & Engineering",
    focusPrograms: "Electrical Engineering, Solar PV Systems, Renewable Energy Tech, Mechatronics",
    description: "Renewable Energy Microgrid Specialists design, simulate, install, and commission decentralized solar and battery energy storage systems (BESS) for commercial, industrial, and off-grid facilities globally.",
    estimatedIncome: "$42,000 - $95,000 / Year",
    jurisdictionRelevance: "High Demand across Europe, North America, Sub-Saharan Africa & Indo-Pacific Energy Transitions",
    academicRequirements: "Degree, HND, or Certified Vocational Master Craft Qualification in Electrical Engineering / Renewable Energy.",
    hasApprenticeshipOption: "Direct apprenticeships with global solar EPC contractors, utility companies, and clean energy developers.",
    hybridAdaptability: "Hybrid — Field site commissioning combined with remote battery telemetry monitoring.",
    marketOpportunities: "Rapid expansion backed by international net-zero legislation and commercial energy resilience investments.",
    benefits: "High job security, strong global salary mobility, direct positive environmental impact.",
    risks: "High-voltage DC electrical hazards, working at heights.",
    challenges: "Managing lithium battery thermal runaway safety protocols and grid interconnection compliance.",
    thinkDeeperScenario: "Design a 100kW hybrid solar microgrid with lithium battery storage for a hospital, calculating peak surge loads and emergency backup runtime.",
    coverImage: "https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop&q=60",
    sourceUrl: "https://www.ilo.org/green-careers-2026",
    dateDiscovered: "2026-08-21T14:30:00Z",
    lastVerifiedDate: "2026-08-23T11:15:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 97,
    requiredSkills: "Solar PV Simulation (PVSyst/HOMER), Electrical Wiring & High Voltage DC Safety, Lithium BESS Telemetry, Inverter Commissioning, Grid Code Compliance",
    careerProgression: "Solar Installation Technician → Microgrid Commissioning Engineer → Renewable Energy Project Director",
    countryDemandContext: "Ghana/West Africa: Massive commercial solar adoption driven by tariff optimization; Europe (Germany/UK): High utility-scale battery deployment; US: IRA tax credit expansion.",
    countrySalaryContext: "Ghana: GHS 120,000 - GHS 320,000 / Year | Germany/EU: €48,000 - €85,000 / Year | US: $65,000 - $115,000 / Year",
    licensingRequirements: "Ghana Energy Commission Certified Solar PV Installer License Class T2/T3; Certified Electrical Wiring Professional (CEWP). US: NABCEP Certification.",
    jurisdictionEntryDifferences: "Ghana/ECOWAS: Requires Energy Commission license for commercial sign-offs. Germany: Requires Master Craftsman (Meister) or Engineering Degree.",
    requiredSubjectsGrades: "Physics (B3+), Elective Mathematics (B3+), Chemistry/Applied Electricity, Core Mathematics, English.",
    alternativeEntryRoutes: "National Certificate II / Master Craft TVET Solar Installation Certificate, 2-year direct EPC installer apprenticeship + EC licensing exam.",
    sourceReferences: "ILO Green Jobs Observatory; Energy Commission Ghana Certified Installers Registry",
    sourceUpdateDate: "2026-08-23"
  }
];

const dipaCareerMemorySignatures = new Set<string>();

INITIAL_CAREER_INTEL.forEach((item) => {
  if (item.sourceUrl) dipaCareerMemorySignatures.add(normalizeUrl(item.sourceUrl));
  if (item.careerTitle) dipaCareerMemorySignatures.add(normalizeEntityName(item.careerTitle));
});

export const dipaCareerIntelService = {
  matchExistingCareer(
    detected: Partial<CareerIntelRecord>,
    existingCareers: Career[]
  ): Career | undefined {
    if (!existingCareers || existingCareers.length === 0) return undefined;

    const detTitle = detected.careerTitle || "";
    const detUrl = detected.sourceUrl || "";

    return existingCareers.find((c) =>
      isEntityDuplicate(detTitle, detUrl, c.name || "", "")
    );
  },

  detectChanges(detected: Partial<CareerIntelRecord>, existing: Career): ChangeDetail[] {
    const changes: ChangeDetail[] = [];

    if (detected.estimatedIncome && existing.income && detected.estimatedIncome !== existing.income) {
      changes.push({
        field: "estimatedIncome",
        label: "Yearly Income Salary Range Updated",
        previousValue: existing.income,
        newValue: detected.estimatedIncome,
      });
    }

    if (detected.marketOpportunities && existing.opportunities && detected.marketOpportunities !== existing.opportunities) {
      changes.push({
        field: "marketOpportunities",
        label: "Market Opportunities & Demand Shift",
        previousValue: existing.opportunities,
        newValue: detected.marketOpportunities,
      });
    }

    if (detected.academicRequirements && existing.training && detected.academicRequirements !== existing.training) {
      changes.push({
        field: "academicRequirements",
        label: "Academic Training & Entry Requirements Updated",
        previousValue: existing.training,
        newValue: detected.academicRequirements,
      });
    }

    return changes;
  },

  async runDipaDetection(
    existingCareers: Career[],
    currentIntel: CareerIntelRecord[],
    maxQuota: number = 10,
    suppressedSignatures?: Set<string>
  ): Promise<{ added: CareerIntelRecord[]; totalScanned: number; quotaReached: boolean; noNewItems: boolean }> {
    if (maxQuota <= 0) {
      return { added: [], totalScanned: APPROVED_CAREER_SOURCES.length, quotaReached: true, noNewItems: false };
    }

    const timestamp = new Date().toISOString();
    const added: CareerIntelRecord[] = [];

    currentIntel.forEach((rec) => {
      if (rec.sourceUrl) dipaCareerMemorySignatures.add(normalizeUrl(rec.sourceUrl));
      if (rec.careerTitle) dipaCareerMemorySignatures.add(normalizeEntityName(rec.careerTitle));
    });
    existingCareers.forEach((c) => {
      if (c.name) dipaCareerMemorySignatures.add(normalizeEntityName(c.name));
    });
    if (suppressedSignatures) {
      suppressedSignatures.forEach((sig) => dipaCareerMemorySignatures.add(sig));
    }

    const dynamicDiscoveries: Partial<CareerIntelRecord>[] = [
      {
        careerTitle: "Cybersecurity Threat Hunter & Incident Response Specialist",
        category: "ICT & Digital Security",
        focusPrograms: "Cybersecurity, Computer Networks, Information Technology, Computer Science",
        description: "Cybersecurity Threat Hunters proactively identify hidden security vulnerabilities, malicious persistence mechanisms, and APT breaches across cloud and corporate network environments.",
        estimatedIncome: "$50,000 - $125,000 / Year (Global & Remote)",
        jurisdictionRelevance: "High Demand across Global Financial Services, Cloud Providers & Defense Tech",
        academicRequirements: "Degree/Diploma in Cybersecurity/Computer Science, or Industry Certifications (CompTIA Security+, CEH, CISSP).",
        hasApprenticeshipOption: "SOC Analyst traineeships, cybersecurity bootcamps, and bug bounty apprenticeship programs.",
        hybridAdaptability: "100% Fully Remote & Hybrid Adaptable.",
        marketOpportunities: "Severe global shortage of qualified cybersecurity specialists.",
        benefits: "Elite compensation, remote flexibility, high strategic value.",
        risks: "High-stress incident response shifts during active security breach events.",
        challenges: "Staying ahead of automated, SI-driven malware variants.",
        thinkDeeperScenario: "Investigate a suspicious encrypted outbound network connection originating from a domain controller.",
        coverImage: "https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://www.bls.gov/ooh/computer-and-information-technology/information-security-analysts.htm",
        confidence: 98,
      },
      {
        careerTitle: "Biomedical Instrumentation & Clinical Systems Specialist",
        category: "Healthcare & Engineering",
        focusPrograms: "Biomedical Engineering, Clinical Instrumentation, Electronics, Health Informatics",
        description: "Biomedical Instrumentation Specialists calibrate, maintain, and certify advanced hospital diagnostic and surgical equipment including MRI scanners, CT systems, dialysis units, and robotic surgery suites.",
        estimatedIncome: "$40,000 - $90,000 / Year",
        jurisdictionRelevance: "Global Demand across Teaching Hospitals, Medical Device Manufacturers & Clinical Labs",
        academicRequirements: "Degree or HND in Biomedical Engineering, Medical Physics, or Electronics Engineering.",
        hasApprenticeshipOption: "Hospital bio-engineering apprenticeships and medical device manufacturer field engineer traineeships.",
        hybridAdaptability: "On-site Hospital Maintenance combined with remote diagnostic telemetry.",
        marketOpportunities: "Expanding healthcare modernization and surgical technology investments.",
        benefits: "Direct life-saving impact, high career stability, specialized technical niche.",
        risks: "Exposure to medical radiation and bio-hazard environments.",
        challenges: "Troubleshooting complex multi-layer PCB circuits under emergency clinical pressure.",
        thinkDeeperScenario: "Calibrate a neonatal ICU ventilator experiencing flow sensor drift.",
        coverImage: "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://www.cedefop.europa.eu/biomedical-tech",
        confidence: 96,
      }
    ];

    for (const disc of dynamicDiscoveries) {
      if (added.length >= maxQuota) break;

      const normTitle = normalizeEntityName(disc.careerTitle || "");
      const normUrl = normalizeUrl(disc.sourceUrl || "");

      const inMemory = dipaCareerMemorySignatures.has(normTitle) || (normUrl && dipaCareerMemorySignatures.has(normUrl));
      const existsInIntel = currentIntel.some((rec) =>
        isEntityDuplicate(disc.careerTitle || "", disc.sourceUrl || "", rec.careerTitle, rec.sourceUrl || "")
      );

      if (inMemory || existsInIntel) {
        continue;
      }

      const matchedCareer = this.matchExistingCareer(disc, existingCareers);
      let detectionType: DetectionType = "NEW";
      let changeDetails: ChangeDetail[] | undefined = undefined;

      if (matchedCareer) {
        changeDetails = this.detectChanges(disc, matchedCareer);
        if (changeDetails.length === 0) {
          if (normTitle) dipaCareerMemorySignatures.add(normTitle);
          if (normUrl) dipaCareerMemorySignatures.add(normUrl);
          continue;
        }
        detectionType = "UPDATE";
      }

      const narrative = buildCareerNarrative({
        name: disc.careerTitle || "Emerging Professional Career",
        category: disc.category,
        focusPrograms: disc.focusPrograms,
        description: disc.description,
        training: disc.academicRequirements,
        apprenticeships: disc.hasApprenticeshipOption,
        partTime: disc.hybridAdaptability,
        opportunities: disc.marketOpportunities,
        benefits: disc.benefits,
        risks: disc.risks,
        challenges: disc.challenges,
        jurisdictions: disc.jurisdictionRelevance,
      });

      const newRecord: CareerIntelRecord = {
        id: `cintel-${crypto.randomUUID()}`,
        careerTitle: disc.careerTitle || "Emerging Professional Career",
        category: disc.category || "General Industry",
        focusPrograms: disc.focusPrograms || "Relevant Diploma / Technical Training",
        description: narrative.description,
        estimatedIncome: disc.estimatedIncome || "Competitive Market Income",
        jurisdictionRelevance: narrative.jurisdictions,
        academicRequirements: narrative.training,
        hasApprenticeshipOption: narrative.apprenticeships,
        hybridAdaptability: narrative.partTime,
        marketOpportunities: narrative.opportunities,
        benefits: narrative.benefits,
        risks: narrative.risks,
        challenges: narrative.challenges,
        thinkDeeperScenario: disc.thinkDeeperScenario,
        coverImage: disc.coverImage,
        sourceUrl: disc.sourceUrl,
        dateDiscovered: timestamp,
        lastVerifiedDate: timestamp,
        detectionType,
        status: "PENDING_REVIEW",
        confidence: disc.confidence || 92,
        existingCareerId: matchedCareer?.id,
        changeDetails,
        requiredSkills: disc.requiredSkills,
        careerProgression: disc.careerProgression,
        countryDemandContext: disc.countryDemandContext,
        countrySalaryContext: disc.countrySalaryContext,
        licensingRequirements: disc.licensingRequirements,
        jurisdictionEntryDifferences: disc.jurisdictionEntryDifferences,
        requiredSubjectsGrades: disc.requiredSubjectsGrades,
        alternativeEntryRoutes: disc.alternativeEntryRoutes,
        sourceReferences: disc.sourceReferences || "Official Industry & Labor Observatories",
        sourceUpdateDate: disc.sourceUpdateDate || timestamp.substring(0, 10),
      };

      if (normTitle) dipaCareerMemorySignatures.add(normTitle);
      if (normUrl) dipaCareerMemorySignatures.add(normUrl);

      added.push(newRecord);
    }

    const noNewItems = added.length === 0 && maxQuota > 0;
    return { added, totalScanned: APPROVED_CAREER_SOURCES.length, quotaReached: false, noNewItems };
  },

  enrichCareerIntelData(intel: CareerIntelRecord): {
    training: string;
    apprenticeships: string;
    startingAfterJhs: string;
    opportunities: string;
    benefits: string;
    risks: string;
    challenges: string;
    jurisdictions: string;
  } {
    const rawReqs = intel.academicRequirements || "";
    const rawAppr = intel.hasApprenticeshipOption || "";
    const rawCategory = intel.category || "";

    let startingAfterJhs = "";
    if (
      rawReqs.toLowerCase().includes("jhs") ||
      rawAppr.toLowerCase().includes("jhs") ||
      rawReqs.toLowerCase().includes("bece") ||
      rawAppr.toLowerCase().includes("bece")
    ) {
      startingAfterJhs = `${rawAppr ? rawAppr + "\n" : ""}${rawReqs}`;
    } else if (
      rawCategory.toLowerCase().includes("green") ||
      rawCategory.toLowerCase().includes("engineering") ||
      rawCategory.toLowerCase().includes("tvet")
    ) {
      startingAfterJhs =
        "Direct JHS/BECE Pathway: JHS graduates can gain immediate entry into 1 to 3-year National Certificate II & Master Craft programs, vocational technical institutes, or structured industrial apprenticeships.";
    } else if (
      rawCategory.toLowerCase().includes("ict") ||
      rawCategory.toLowerCase().includes("digital") ||
      rawCategory.toLowerCase().includes("tech")
    ) {
      startingAfterJhs =
        "Direct JHS/BECE Pathway: JHS graduates can start via hands-on TVET computer hardware/networking craft certifications, coding bootcamps, and practical trade apprenticeships.";
    } else {
      startingAfterJhs =
        "Direct JHS/BECE Pathway: BECE graduates can enroll in 1-2 year National Craft Certificate courses, direct trade apprenticeships, or specialized skill development modules.";
    }

    const training =
      rawReqs.startsWith("Accredited") || rawReqs.startsWith("Academic")
        ? rawReqs
        : `Accredited Qualification & Academic Pathways:\n${rawReqs}`;

    const apprenticeships =
      rawAppr.startsWith("Practical") || rawAppr.startsWith("Industry")
        ? rawAppr
        : `Practical Workshop & Apprenticeship Modules:\n${rawAppr}`;

    return {
      training,
      apprenticeships,
      startingAfterJhs,
      opportunities: intel.marketOpportunities || "Expanding regional and international demand.",
      benefits: intel.benefits || "Strong career growth and high practical impact.",
      risks: intel.risks || "Requires ongoing skill adaptation.",
      challenges: intel.challenges || "Technical and operational learning curve.",
      jurisdictions: intel.jurisdictionRelevance || "Global & Regional Market Demand",
    };
  },

  createCareerFromIntelRecord(intel: CareerIntelRecord): Career {
    const enriched = this.enrichCareerIntelData(intel);
    return {
      id: crypto.randomUUID(),
      name: intel.careerTitle,
      category: intel.category,
      focusPrograms: intel.focusPrograms,
      cover:
        intel.coverImage ||
        "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=800&auto=format&fit=crop&q=60",
      description: intel.description,
      income: intel.estimatedIncome,
      training: enriched.training,
      apprenticeships: enriched.apprenticeships,
      startingAfterJhs: enriched.startingAfterJhs,
      partTime: intel.hybridAdaptability,
      opportunities: enriched.opportunities,
      benefits: enriched.benefits,
      risks: enriched.risks,
      challenges: enriched.challenges,
      jurisdictions: enriched.jurisdictions,
      published: true,
      customThinkDeeper: intel.thinkDeeperScenario,
      createdAt: new Date().toISOString(),

      // Extensions
      requiredSkills: intel.requiredSkills,
      careerProgression: intel.careerProgression,
      countryDemandContext: intel.countryDemandContext,
      countrySalaryContext: intel.countrySalaryContext,
      licensingRequirements: intel.licensingRequirements,
      jurisdictionEntryDifferences: intel.jurisdictionEntryDifferences,
      admissionRequirements: intel.academicRequirements,
      requiredSubjectsGrades: intel.requiredSubjectsGrades,
      alternativeEntryRoutes: intel.alternativeEntryRoutes,
      sourceReferences: intel.sourceReferences || intel.sourceUrl,
      sourceUpdateDate: intel.sourceUpdateDate || intel.lastVerifiedDate?.substring(0, 10),

      // Cross-Intel Integration
      relatedInstitutionIds: intel.relatedInstitutionIds || [],
      relatedProgrammeNames: intel.relatedProgrammeNames || [],
      relatedScholarshipIds: intel.relatedScholarshipIds || [],
      relatedOpportunityIds: intel.relatedOpportunityIds || [],
    };
  },

  applyIntelUpdateToCareer(intel: CareerIntelRecord, existing: Career): Career {
    const enriched = this.enrichCareerIntelData(intel);
    const updated = { ...existing };
    if (intel.careerTitle) updated.name = intel.careerTitle;
    if (intel.category) updated.category = intel.category;
    if (intel.focusPrograms) updated.focusPrograms = intel.focusPrograms;
    if (intel.description) updated.description = intel.description;
    if (intel.estimatedIncome) updated.income = intel.estimatedIncome;
    if (intel.academicRequirements) updated.training = enriched.training;
    if (intel.hasApprenticeshipOption) updated.apprenticeships = enriched.apprenticeships;
    updated.startingAfterJhs = enriched.startingAfterJhs;
    if (intel.hybridAdaptability) updated.partTime = intel.hybridAdaptability;
    if (intel.marketOpportunities) updated.opportunities = enriched.opportunities;
    if (intel.benefits) updated.benefits = enriched.benefits;
    if (intel.risks) updated.risks = enriched.risks;
    if (intel.challenges) updated.challenges = enriched.challenges;
    if (intel.jurisdictionRelevance) updated.jurisdictions = enriched.jurisdictions;
    if (intel.thinkDeeperScenario) updated.customThinkDeeper = intel.thinkDeeperScenario;
    if (!existing.cover && intel.coverImage) updated.cover = intel.coverImage;

    if (intel.requiredSkills) updated.requiredSkills = intel.requiredSkills;
    if (intel.careerProgression) updated.careerProgression = intel.careerProgression;
    if (intel.countryDemandContext) updated.countryDemandContext = intel.countryDemandContext;
    if (intel.countrySalaryContext) updated.countrySalaryContext = intel.countrySalaryContext;
    if (intel.licensingRequirements) updated.licensingRequirements = intel.licensingRequirements;
    if (intel.jurisdictionEntryDifferences) updated.jurisdictionEntryDifferences = intel.jurisdictionEntryDifferences;
    if (intel.academicRequirements) updated.admissionRequirements = intel.academicRequirements;
    if (intel.requiredSubjectsGrades) updated.requiredSubjectsGrades = intel.requiredSubjectsGrades;
    if (intel.alternativeEntryRoutes) updated.alternativeEntryRoutes = intel.alternativeEntryRoutes;
    if (intel.sourceReferences) updated.sourceReferences = intel.sourceReferences;
    if (intel.sourceUpdateDate) updated.sourceUpdateDate = intel.sourceUpdateDate;

    if (intel.relatedInstitutionIds) updated.relatedInstitutionIds = intel.relatedInstitutionIds;
    if (intel.relatedProgrammeNames) updated.relatedProgrammeNames = intel.relatedProgrammeNames;
    if (intel.relatedScholarshipIds) updated.relatedScholarshipIds = intel.relatedScholarshipIds;
    if (intel.relatedOpportunityIds) updated.relatedOpportunityIds = intel.relatedOpportunityIds;

    return updated;
  }
};
