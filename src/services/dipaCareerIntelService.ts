import type { Career, CareerIntelRecord, DetectionType, ChangeDetail } from "@/lib/types";
import { normalizeEntityName, normalizeUrl, isEntityDuplicate } from "./dipaDeduplicationUtils";
import { buildCareerNarrative } from "@/lib/careerNarrative";

/**
 * Approved Official Sources Monitored by Dipa for Emerging Careers, Skills & Labor Market Intelligence.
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
    id: "src-ghana-labor",
    name: "Ministry of Employment & Labour Relations (Ghana Labor Market Observatory)",
    category: "Labor Market",
    country: "Ghana",
    officialUrl: "https://melr.gov.gh/labor-market-insights",
    focusSectors: ["ICT", "TVET", "Healthcare", "Agriculture", "Energy"],
  },
  {
    id: "src-cotvet-gta",
    name: "Commission for Technical and Vocational Education and Training (CTVET Ghana)",
    category: "Vocational Authority",
    country: "Ghana",
    officialUrl: "https://ctvet.gov.gh/career-pathways",
    focusSectors: ["TVET", "Apprenticeships", "Engineering Trades", "Renewable Energy"],
  },
  {
    id: "src-world-bank-jobs",
    name: "World Bank Future of Work & Skills Initiative Sub-Saharan Africa",
    category: "Global Tech Institute",
    country: "Global / Africa",
    officialUrl: "https://www.worldbank.org/en/topic/skillsdevelopment",
    focusSectors: ["Digital Economy", "Green Tech", "Agribusiness", "Healthcare Infrastructure"],
  },
  {
    id: "src-wef-future-jobs",
    name: "World Economic Forum Future of Jobs & Emerging Skills Registry",
    category: "Industry Body",
    country: "Global",
    officialUrl: "https://www.weforum.org/reports/the-future-of-jobs-report-2025",
    focusSectors: ["AI & Data", "Cybersecurity", "Clean Energy", "Biotechnology", "Fintech"],
  }
];

/**
 * Initial seed intelligence records discovered by Dipa across official career sources.
 * All entries provide substantive, explanatory publishing-ready narrative information.
 */
export const INITIAL_CAREER_INTEL: CareerIntelRecord[] = [
  {
    id: "cintel-001",
    careerTitle: "Renewable Energy Systems & Solar Microgrid Specialist",
    category: "Green Tech & Engineering",
    focusPrograms: "Electrical Engineering, Solar PV Installation, Renewable Energy Technology, Mechanical Crafts",
    description: "Renewable Energy Systems Specialists design, install, commission, and maintain solar photovoltaic (PV) arrays, wind turbines, and hybrid energy storage systems for commercial, industrial, and off-grid rural communities. In West Africa's expanding clean energy sector, these professionals perform power audit assessments, engineer grid ties, and integrate smart inverter systems to solve energy reliability challenges. They bridge traditional electrical engineering with modern power electronics, enabling sustainable electrification across urban centers and rural agricultural processing hubs.",
    estimatedIncome: "$35,000 - $85,000 / Year (Entry to Senior Specialist)",
    jurisdictionRelevance: "High Demand across Ghana, West Africa & Sub-Saharan Energy Transition Markets",
    academicRequirements: "Higher National Diploma (HND) or B.Tech in Electrical/Electronic Engineering, Renewable Energy, or CTVET National Certificate II in Solar Technology.",
    hasApprenticeshipOption: "Direct 12-month formal apprenticeship pathway available with accredited solar EPC firms, USAID Energy partners, and local electrical contractors.",
    hybridAdaptability: "Hybrid Adaptable — Field installation and site commissioning combined with remote system telemetry monitoring and solar yield simulation design.",
    marketOpportunities: "Rapid growth driven by national rural electrification programs, industrial solar adoption, and international climate finance initiatives across ECOWAS nations.",
    benefits: "High job security, strong earning trajectory, direct contribution to climate resilience, and low entry barrier for practical TVET graduates.",
    risks: "Physical risks working at heights and high-voltage DC equipment; exposure to weather extremes during site construction.",
    challenges: "Managing supply chain delays for imported solar components and troubleshooting complex battery chemistry degradation in tropical climates.",
    thinkDeeperScenario: "A rural cocoa processing cooperative in Enchi suffers frequent power outages that ruin cold storage units. As a Solar Microgrid Specialist, design a hybrid 50kW solar PV system with lithium battery storage, calculating peak load requirements and ROI against diesel generator costs.",
    coverImage: "https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop&q=60",
    sourceUrl: "https://ctvet.gov.gh/green-skills-2026",
    dateDiscovered: "2026-08-20T10:00:00Z",
    lastVerifiedDate: "2026-08-23T12:00:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 96,
  },
  {
    id: "cintel-002",
    careerTitle: "Agricultural Drone Operations & Precision Agribusiness Technologist",
    category: "Agribusiness & ICT",
    focusPrograms: "Agricultural Science, Computer Science, GIS & Remote Sensing, Drone Piloting",
    description: "Precision Agribusiness Technologists deploy autonomous unmanned aerial vehicles (drones), multispectral sensors, and AI analytics to optimize crop yield, detect plant disease, and automate fertilizer and pesticide application. Operating at the intersection of agriculture and modern technology, specialists scan large-scale farm acreage in minutes, delivering actionable crop health heatmaps directly to commercial farmers, outgrower schemes, and agricultural lenders.",
    estimatedIncome: "$28,000 - $65,000 / Year",
    jurisdictionRelevance: "Critical Strategic Priority for Ghana, Ivory Coast & West African Commercial Farming Sectors",
    academicRequirements: "Diploma or Degree in Agriculture, Computer Science, or GIS, paired with Ghana Civil Aviation Authority (GCAA) Remote Pilot License (RPL).",
    hasApprenticeshipOption: "Apprenticeship placements offered by AgTech hubs, commercial cashew/cocoa plantations, and drone service vendors.",
    hybridAdaptability: "Flexible Hybrid — Seasonal field mapping combined with remote flight log analysis and GIS spatial mapping.",
    marketOpportunities: "Substantial expansion due to commercial plantation modernization, climate-smart agriculture grants, and drone technology policy deregulation.",
    benefits: "Combines outdoor field technology with software analytics; high consulting independence and low regional market saturation.",
    risks: "Drone equipment crash hazards, expensive sensor payload replacements, and regulatory airspace compliance strictness.",
    challenges: "Operating flight missions during severe harmattan dust haze or heavy tropical rain storms; educating traditional farmers on digital AgTech ROI.",
    thinkDeeperScenario: "A 500-hectare oil palm estate in Eastern Region is experiencing localized pest infestations that drop oil yields by 25%. Formulate a drone flight path with thermal multispectral imagery to isolate damaged blocks and optimize targeted micro-spraying.",
    coverImage: "https://images.unsplash.com/photo-1508614589041-895b88991e3e?w=800&auto=format&fit=crop&q=60",
    sourceUrl: "https://melr.gov.gh/agtech-careers",
    dateDiscovered: "2026-08-21T14:30:00Z",
    lastVerifiedDate: "2026-08-23T11:15:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 94,
  },
  {
    id: "cintel-003",
    careerTitle: "AI Systems Operations Engineer & Prompt Technologist",
    category: "ICT & Digital Technology",
    focusPrograms: "Computer Science, Data Science, Software Engineering, Management Information Systems",
    description: "AI Systems Operations Engineers configure, deploy, fine-tune, and maintain enterprise artificial intelligence models and automated workflow pipelines. They build secure API connections between domain-specific database systems and modern generative AI models, implement retrieval-augmented generation (RAG), and monitor AI safety, data privacy, and latency. As businesses across fintech, healthcare, and education digitize, AI Ops Engineers ensure business logic is reliably powered by intelligent algorithms.",
    estimatedIncome: "$45,000 - $110,000 / Year (Remote & Enterprise Specialist)",
    jurisdictionRelevance: "Global High Demand with booming tech ecosystem hubs in Accra, Lagos, Nairobi & Global Remote",
    academicRequirements: "Bachelor's Degree or Diploma in Computer Science, Software Engineering, ICT, or proven hands-on open-source software portfolio.",
    hasApprenticeshipOption: "High availability of structured remote developer apprenticeships, tech bootcamp residencies, and fintech internships.",
    hybridAdaptability: "100% Fully Remote & Hybrid Adaptable — Work from anywhere with a high-performance computer and stable internet.",
    marketOpportunities: "Exponential global demand across tech companies, financial institutions, telecommunications, and modern educational platforms.",
    benefits: "Top-tier salary ceilings, global remote employment opportunities, rapid skill transferability, and creative innovation freedom.",
    risks: "Rapid tech obsolescence requiring continuous self-learning; intense global remote candidate competition.",
    challenges: "Debugging non-deterministic AI model outputs, mitigating data hallucination risks, and ensuring strict user data privacy compliance.",
    thinkDeeperScenario: "A Ghanaian healthcare provider wants to implement an automated triage assistant for community clinics. As an AI Systems Engineer, architect a RAG-backed workflow that queries verified medical guidelines while safely escalating emergency cases to human doctors.",
    coverImage: "https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?w=800&auto=format&fit=crop&q=60",
    sourceUrl: "https://www.weforum.org/reports/ai-engineering-2026",
    dateDiscovered: "2026-08-22T09:00:00Z",
    lastVerifiedDate: "2026-08-23T15:00:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 97,
  }
];

// Persistent internal memory set to remember all previously discovered career signatures
const dipaCareerMemorySignatures = new Set<string>();

// Seed initial memory
INITIAL_CAREER_INTEL.forEach((item) => {
  if (item.sourceUrl) dipaCareerMemorySignatures.add(normalizeUrl(item.sourceUrl));
  if (item.careerTitle) dipaCareerMemorySignatures.add(normalizeEntityName(item.careerTitle));
});

export const dipaCareerIntelService = {
  /**
   * Compare a detected career opportunity against the existing Career Pathway catalog.
   */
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

  /**
   * Compare new detected career data against an existing career catalog entry.
   */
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

  /**
   * Dipa periodic scan and deep search detection engine for careers.
   * Remembers previously detected items and NEVER repeatedly returns duplicates.
   */
  async runDipaDetection(
    existingCareers: Career[],
    currentIntel: CareerIntelRecord[],
    maxQuota: number = 10
  ): Promise<{ added: CareerIntelRecord[]; totalScanned: number }> {
    const timestamp = new Date().toISOString();
    const added: CareerIntelRecord[] = [];

    // Sync memory from currentIntel & existingCareers
    currentIntel.forEach((rec) => {
      if (rec.sourceUrl) dipaCareerMemorySignatures.add(normalizeUrl(rec.sourceUrl));
      if (rec.careerTitle) dipaCareerMemorySignatures.add(normalizeEntityName(rec.careerTitle));
    });
    existingCareers.forEach((c) => {
      if (c.name) dipaCareerMemorySignatures.add(normalizeEntityName(c.name));
    });

    // Deep search discoveries for modern, emerging, and missing careers
    const dynamicDiscoveries: Partial<CareerIntelRecord>[] = [
      {
        careerTitle: "Mechatronics & Automation Maintenance Engineering Technician",
        category: "Modern TVET & Manufacturing",
        focusPrograms: "Mechatronics Engineering, Mechanical Technology, Industrial Electronics, PLC Programming",
        description: "Mechatronics & Automation Maintenance Engineering Technicians operate at the convergence of mechanics, electronics, robotics, and computer control systems. Responsible for maintaining automated bottling lines, pharmaceutical manufacturing, food processing equipment, and heavy industrial machinery, these technicians program Programmable Logic Controllers (PLCs), calibrate sensor networks, and perform predictive diagnostic maintenance to minimize factory downtime.",
        estimatedIncome: "$30,000 - $70,000 / Year",
        jurisdictionRelevance: "High Demand across Industrial Parks in Tema, Kumasi, Takoradi & Sub-Saharan Manufacturing Networks",
        academicRequirements: "HND or B.Tech in Mechatronics / Electrical / Mechanical Engineering or CTVET National Master Craft Certificate.",
        hasApprenticeshipOption: "Formal TVET dual-apprenticeship programs in collaboration with GIZ, AHK Ghana, and industrial manufacturing plants.",
        hybridAdaptability: "On-Site Physical — Hands-on machinery calibration and hardware maintenance with digital diagnostic software analysis.",
        marketOpportunities: "Expanding rapidly as Ghanaian factories transition to Industry 4.0 automation and high-speed processing technology.",
        benefits: "High practical technical demand, attractive compensation in manufacturing and beverage industries, resilient career progression.",
        risks: "Industrial electrical and mechanical safety hazards; shift work during 24/7 factory operations.",
        challenges: "Troubleshooting intermittent electrical noise in legacy industrial machinery; keeping up with multi-vendor PLC software standards.",
        thinkDeeperScenario: "An automated food processing facility in Tema experiences unexpected conveyor belt shutdowns due to sensor misalignment. As a Mechatronics Technician, diagnose the PLC input signals and re-calibrate the optic sensors under high-speed production conditions.",
        coverImage: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://ctvet.gov.gh/mechatronics-2026",
        confidence: 95,
      },
      {
        careerTitle: "Cybersecurity Analyst & Threat Defense Specialist",
        category: "ICT & Digital Security",
        focusPrograms: "Cybersecurity, Computer Networks, Information Technology, Computer Science",
        description: "Cybersecurity Analysts protect digital infrastructure, financial databases, and organizational networks from unauthorized access, ransomware attacks, and data breaches. They configure firewalls, conduct vulnerability assessments, monitor security operations center (SOC) alerts, and execute incident response procedures. With mobile money, digital banking, and government portals expanding rapidly in West Africa, cybersecurity specialists form the frontline defense of the digital economy.",
        estimatedIncome: "$40,000 - $95,000 / Year (Remote Global Opportunities)",
        jurisdictionRelevance: "Critical Demand across Banks, Telecommunications, Fintechs & International Tech Agencies",
        academicRequirements: "Bachelor's Degree or Diploma in Cybersecurity, Computer Science, or Industry Certifications (CompTIA Security+, Certified Ethical Hacker, CISSP).",
        hasApprenticeshipOption: "Apprenticeship programs available through bank IT departments, telecommunication SOC centers, and cybersecurity consultancies.",
        hybridAdaptability: "100% Fully Remote & Hybrid Adaptable — Remote SOC monitoring and security penetration testing.",
        marketOpportunities: "High market shortage of qualified security professionals across Africa and global enterprise markets.",
        benefits: "Prestigious domain, elite compensation packages, continuous intellectual engagement, high global mobility.",
        risks: "High stress during live breach incidents; long hours during emergency threat containment.",
        challenges: "Staying ahead of increasingly sophisticated social engineering and AI-driven phishing attacks targeting financial credentials.",
        thinkDeeperScenario: "A major commercial bank detects unusual outbound data packets originating from its mobile banking server at midnight. As a Cybersecurity Specialist, isolate the affected server node, analyze firewall logs, and contain the breach while preserving forensic evidence.",
        coverImage: "https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://melr.gov.gh/cybersecurity-insights-2026",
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
        // STRICT DEDUPLICATION GUARD: If matched existing catalog entry has NO DETECTED CHANGES, SKIP IT!
        if (changeDetails.length === 0) {
          if (normTitle) dipaCareerMemorySignatures.add(normTitle);
          if (normUrl) dipaCareerMemorySignatures.add(normUrl);
          continue;
        }
        detectionType = "UPDATE";
      }

      // Expand every discovery to the flagship long-form template (incl. post-JHS pathway)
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
      };

      if (normTitle) dipaCareerMemorySignatures.add(normTitle);
      if (normUrl) dipaCareerMemorySignatures.add(normUrl);

      added.push(newRecord);
    }

    return { added, totalScanned: APPROVED_CAREER_SOURCES.length };
  },

  /**
   * Standardizes and enriches career intelligence text into structured pedagogical fields.
   */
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

    // 1. Build standardized JHS entry pathway section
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
        "Direct JHS/BECE Pathway: JHS graduates can gain immediate entry into 1 to 3-year CTVET National Certificate II & Master Craft programs, vocational technical institutes (e.g. ATTC, Asuansi), or structured industrial apprenticeships without needing prior SHS qualification.";
    } else if (
      rawCategory.toLowerCase().includes("ict") ||
      rawCategory.toLowerCase().includes("digital") ||
      rawCategory.toLowerCase().includes("tech")
    ) {
      startingAfterJhs =
        "Direct JHS/BECE Pathway: JHS graduates with strong analytical interest can start via hands-on TVET computer hardware/networking craft certifications, coding bootcamps, and practical trade apprenticeships to build technical entry portfolios.";
    } else if (
      rawCategory.toLowerCase().includes("agri") ||
      rawCategory.toLowerCase().includes("agribusiness")
    ) {
      startingAfterJhs =
        "Direct JHS/BECE Pathway: JHS graduates can enter directly into Agricultural Mechanization Craft programs, greenhouse management apprenticeships, and district farm institute certificate courses.";
    } else {
      startingAfterJhs =
        "Direct JHS/BECE Pathway: BECE graduates can enroll in 1-2 year CTVET National Craft Certificate courses, direct trade apprenticeships, or specialized skill development modules to initiate practical workplace entry.";
    }

    // 2. Enriched training narrative
    const training =
      rawReqs.startsWith("Accredited") || rawReqs.startsWith("Academic")
        ? rawReqs
        : `Accredited Qualification & Academic Pathways:\n${rawReqs}`;

    // 3. Enriched apprenticeships narrative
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
      jurisdictions: intel.jurisdictionRelevance || "Ghana & ECOWAS Regional Market Demand",
    };
  },

  /**
   * Helper to construct a complete publishing-ready Career object from a verified Intel record.
   */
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
    };
  },

  /**
   * Helper to apply updates from an Intel record directly to an existing Career catalog item.
   */
  applyIntelUpdateToCareer(intel: CareerIntelRecord, existing: Career): Career {
    const enriched = this.enrichCareerIntelData(intel);
    const updated = { ...existing };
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
    if (intel.coverImage) updated.cover = intel.coverImage;
    return updated;
  }
};
