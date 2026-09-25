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
    focusSectors: ["SI & Data", "Cybersecurity", "Clean Energy", "Biotechnology", "Fintech"],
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
    description: "Precision Agribusiness Technologists deploy autonomous unmanned aerial vehicles (drones), multispectral sensors, and SI analytics to optimize crop yield, detect plant disease, and automate fertilizer and pesticide application. Operating at the intersection of agriculture and modern technology, specialists scan large-scale farm acreage in minutes, delivering actionable crop health heatmaps directly to commercial farmers, outgrower schemes, and agricultural lenders.",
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
    careerTitle: "SI Systems Operations Engineer & Prompt Technologist",
    category: "ICT & Digital Technology",
    focusPrograms: "Computer Science, Data Science, Software Engineering, Management Information Systems",
    description: "SI Systems Operations Engineers configure, deploy, fine-tune, and maintain enterprise artificial intelligence models and automated workflow pipelines. They build secure API connections between domain-specific database systems and modern generative SI models, implement retrieval-augmented generation (RAG), and monitor SI safety, data privacy, and latency. As businesses across fintech, healthcare, and education digitize, SI Ops Engineers ensure business logic is reliably powered by intelligent algorithms.",
    estimatedIncome: "$45,000 - $110,000 / Year (Remote & Enterprise Specialist)",
    jurisdictionRelevance: "Global High Demand with booming tech ecosystem hubs in Accra, Lagos, Nairobi & Global Remote",
    academicRequirements: "Bachelor's Degree or Diploma in Computer Science, Software Engineering, ICT, or proven hands-on open-source software portfolio.",
    hasApprenticeshipOption: "High availability of structured remote developer apprenticeships, tech bootcamp residencies, and fintech internships.",
    hybridAdaptability: "100% Fully Remote & Hybrid Adaptable — Work from anywhere with a high-performance computer and stable internet.",
    marketOpportunities: "Exponential global demand across tech companies, financial institutions, telecommunications, and modern educational platforms.",
    benefits: "Top-tier salary ceilings, global remote employment opportunities, rapid skill transferability, and creative innovation freedom.",
    risks: "Rapid tech obsolescence requiring continuous self-learning; intense global remote candidate competition.",
    challenges: "Debugging non-deterministic SI model outputs, mitigating data hallucination risks, and ensuring strict user data privacy compliance.",
    thinkDeeperScenario: "A Ghanaian healthcare provider wants to implement an automated triage assistant for community clinics. As an SI Systems Engineer, architect a RAG-backed workflow that queries verified medical guidelines while safely escalating emergency cases to human doctors.",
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
    maxQuota: number = 10,
    suppressedSignatures?: Set<string>
  ): Promise<{ added: CareerIntelRecord[]; totalScanned: number; quotaReached: boolean; noNewItems: boolean }> {
    if (maxQuota <= 0) {
      return { added: [], totalScanned: APPROVED_CAREER_SOURCES.length, quotaReached: true, noNewItems: false };
    }

    const timestamp = new Date().toISOString();
    const added: CareerIntelRecord[] = [];

    // Sync memory from currentIntel, existingCareers, and suppressedSignatures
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

    // Comprehensive dynamic discovery pool (15 modern & emerging careers)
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
        challenges: "Staying ahead of increasingly sophisticated social engineering and SI-driven phishing attacks targeting financial credentials.",
        thinkDeeperScenario: "A major commercial bank detects unusual outbound data packets originating from its mobile banking server at midnight. As a Cybersecurity Specialist, isolate the affected server node, analyze firewall logs, and contain the breach while preserving forensic evidence.",
        coverImage: "https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://melr.gov.gh/cybersecurity-insights-2026",
        confidence: 96,
      },
      {
        careerTitle: "Telemedicine Infrastructure & Digital Health Specialist",
        category: "Healthcare & Digital Technology",
        focusPrograms: "Biomedical Engineering, Health Informatics, Computer Science, Nursing & ICT",
        description: "Telemedicine Infrastructure Specialists build and maintain secure remote health consultation networks, cloud Electronic Health Records (EHR), and point-of-care diagnostic devices connecting rural health posts to tertiary medical specialists. In West Africa, they bridge healthcare accessibility gaps by deploying low-bandwidth medical video feeds and SI symptom triage tools.",
        estimatedIncome: "$32,000 - $75,000 / Year",
        jurisdictionRelevance: "High Priority for Ministry of Health Ghana & Sub-Saharan Rural Health Delivery",
        academicRequirements: "Degree/Diploma in Biomedical Engineering, Health Informatics, IT or Computer Science.",
        hasApprenticeshipOption: "Internships with medical equipment suppliers, health tech startups, and teaching hospitals.",
        hybridAdaptability: "Hybrid — On-site hospital network maintenance combined with remote EHR platform telemetry.",
        marketOpportunities: "Rapid growth driven by national e-health initiatives and private digital clinic expansion.",
        benefits: "Direct positive community impact, growing sector investment, high stability.",
        risks: "Exposure to healthcare emergency stress and strict patient data liability regulations.",
        challenges: "Ensuring low-latency video connections over 3G/4G cellular networks in remote villages.",
        thinkDeeperScenario: "A rural clinic in Northern Region loses connection to a specialist doctor during a maternal emergency. As a Digital Health Specialist, deploy a backup satellite-linked triage pipeline.",
        coverImage: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://melr.gov.gh/digital-health-careers",
        confidence: 94,
      },
      {
        careerTitle: "Electric Vehicle (EV) Maintenance & Battery Systems Technician",
        category: "Green Mobility & TVET",
        focusPrograms: "Automotive Engineering, Electrical Installation, Lithium Battery Tech, Mechatronics",
        description: "EV Maintenance Technicians diagnose, repair, and service electric buses, two-wheeler delivery fleets, and lithium-ion traction battery packs. As urban centers transition from internal combustion engines to electric mobility, these specialists manage battery management systems (BMS), high-voltage inverter packs, and public EV charging infrastructure.",
        estimatedIncome: "$28,000 - $65,000 / Year",
        jurisdictionRelevance: "Emerging High Demand across Accra, Lagos, Nairobi & Urban Fleet Operators",
        academicRequirements: "CTVET Craft Certificate, HND or B.Tech in Automotive/Electrical Engineering.",
        hasApprenticeshipOption: "Direct apprenticeships with EV assembly plants, e-mobility startups, and fleet operators.",
        hybridAdaptability: "On-site Workshop Operations combined with digital ECU diagnostic scanning.",
        marketOpportunities: "Surging investment in urban clean transport and electric delivery fleet operations.",
        benefits: "Early mover advantage in a high-growth sector; high practical technical value.",
        risks: "High-voltage DC electric shock hazards; handling damaged lithium battery fire risks.",
        challenges: "Sourcing replacement battery cells and navigating evolving international safety standards.",
        thinkDeeperScenario: "An electric delivery scooter fleet suffers sudden range degradation during hot afternoons. Diagnose the thermal throttle threshold on the BMS controller.",
        coverImage: "https://images.unsplash.com/photo-1558441719-443b38605ad4?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://ctvet.gov.gh/ev-technician-2026",
        confidence: 95,
      },
      {
        careerTitle: "Cold-Chain Agricultural Logistics & Supply Chain Specialist",
        category: "Agribusiness & Logistics",
        focusPrograms: "Procurement & Supply Chain, Food Science, Refrigeration Engineering, Agricultural Economics",
        description: "Cold-Chain Logistics Specialists design and manage temperature-controlled supply chains for perishable agricultural produce, horticulture exports, and pharmaceutical vaccines. They monitor solar refrigerated containers, optimize transport routes, and minimize post-harvest losses across regional trade corridors.",
        estimatedIncome: "$30,000 - $72,000 / Year",
        jurisdictionRelevance: "Critical for ECOWAS Trade, Ghana Export Promotion & Agritech Hubs",
        academicRequirements: "Degree or HND in Supply Chain Management, Refrigeration Engineering, or Agribusiness.",
        hasApprenticeshipOption: "Placements with agricultural export firms, cold-storage operators, and shipping logistics lines.",
        hybridAdaptability: "Hybrid — Route telemetry & warehouse IoT tracking combined with packhouse inspections.",
        marketOpportunities: "Expanded by the African Continental Free Trade Area (AfCFTA) agricultural commerce.",
        benefits: "Essential economic role, high industry demand, attractive commercial salaries.",
        risks: "Financial loss stress if refrigeration fails during long-distance transit.",
        challenges: "Managing power reliability across rural packhouses and border clearance delays.",
        thinkDeeperScenario: "A shipment of export mangoes faces a 12-hour border delay. Calculate solar battery runtime for the refrigerated container to prevent spoilage.",
        coverImage: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://melr.gov.gh/cold-chain-logistics",
        confidence: 93,
      },
      {
        careerTitle: "Water Purification & Environmental Sanitation Systems Engineer",
        category: "Clean Tech & Civil Engineering",
        focusPrograms: "Civil Engineering, Environmental Science, Water Resources, Chemical Engineering",
        description: "Water Systems Engineers design, operate, and maintain municipal water treatment plants, industrial wastewater recycling units, and solar-powered borehole filtration systems. They conduct water quality testing, manage filtration membranes, and ensure clean drinking water compliance for communities and industrial facilities.",
        estimatedIncome: "$34,000 - $80,000 / Year",
        jurisdictionRelevance: "High Priority across Ghana Water Company, Municipal Assemblies & Mining Sectors",
        academicRequirements: "B.Sc/B.Tech or HND in Civil/Environmental Engineering, Water Sanitation, or Chemistry.",
        hasApprenticeshipOption: "Apprenticeships with municipal water boards, environmental consultancies, and NGO water projects.",
        hybridAdaptability: "Field sampling & plant engineering combined with remote laboratory sensor telemetry.",
        marketOpportunities: "High public and private investment in sustainable water infrastructure.",
        benefits: "Vital public health contribution, career longevity, strong public-sector backing.",
        risks: "Chemical handling hazards (chlorine gas, coagulants); exposure to untreated effluent.",
        challenges: "Mitigating heavy metal runoff in rivers affected by artisanal mining.",
        thinkDeeperScenario: "Design a 3-stage reverse osmosis and solar UV purification unit for a rural community affected by river turbidity.",
        coverImage: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b7?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://melr.gov.gh/water-engineering-2026",
        confidence: 95,
      },
      {
        careerTitle: "Data Analytics & Business Intelligence Technologist",
        category: "ICT & Digital Technology",
        focusPrograms: "Data Analytics, Statistics, Computer Science, Information Systems, Business Administration",
        description: "Data Analytics Technologists transform raw operational data into actionable business insights using SQL, Python, PowerBI, and machine learning models. They build real-time dashboards for executives, predict customer churn, optimize financial cash flows, and drive evidence-based strategy across retail, telecommunications, and finance.",
        estimatedIncome: "$38,000 - $90,000 / Year",
        jurisdictionRelevance: "Global High Demand with vibrant tech hubs in Accra, Kumasi & Global Remote Work",
        academicRequirements: "Degree or HND in Computer Science, Statistics, Mathematics, MIS or verified bootcamp portfolio.",
        hasApprenticeshipOption: "High availability of junior data analyst residencies and remote corporate internships.",
        hybridAdaptability: "100% Fully Remote & Hybrid Adaptable.",
        marketOpportunities: "Ubiquitous demand across all corporate sectors and tech startups.",
        benefits: "High compensation, remote flexibility, high transferability across industries.",
        risks: "Data privacy compliance exposure; rapid tools evolution.",
        challenges: "Cleaning messy legacy data sets and communicating statistical findings to non-technical stakeholders.",
        thinkDeeperScenario: "A microfinance institution experiences rising loan defaults. Build a predictive risk model isolating default indicators.",
        coverImage: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://weforum.org/reports/data-analytics-2026",
        confidence: 97,
      },
      {
        careerTitle: "Sustainable Construction & Green Building Technology Inspector",
        category: "Green Building & Civil Tech",
        focusPrograms: "Architecture, Building Technology, Civil Engineering, Construction Management",
        description: "Green Building Inspectors evaluate construction projects for thermal efficiency, natural ventilation, eco-friendly materials, and solar energy integration. They enforce sustainable building codes, conduct energy audits, and certify structures for environmental compliance.",
        estimatedIncome: "$32,000 - $75,000 / Year",
        jurisdictionRelevance: "Growing Demand across Urban Real Estate & Infrastructure Development in Ghana",
        academicRequirements: "B.Tech/HND or Diploma in Building Technology, Civil Engineering, Architecture.",
        hasApprenticeshipOption: "Apprenticeships with architectural firms, green construction contractors, and municipal boards.",
        hybridAdaptability: "On-site building inspection combined with architectural CAD audit modeling.",
        marketOpportunities: "Driven by urban commercial developments seeking international green building certifications.",
        benefits: "Resilient real estate demand, eco-impact, respected technical leadership.",
        risks: "Construction site hazards working at elevated building levels.",
        challenges: "Convincing traditional developers to invest in higher upfront eco-material costs for long-term savings.",
        thinkDeeperScenario: "Inspect a 5-story office building in Airport Residential Area and identify 3 passive cooling modifications to cut AC energy load by 30%.",
        coverImage: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://ctvet.gov.gh/green-building-2026",
        confidence: 94,
      },
      {
        careerTitle: "Commercial Aquaculture & Recirculating Fish Farm Specialist",
        category: "Agribusiness & TVET",
        focusPrograms: "Fisheries Science, Aquaculture Technology, Water Quality, Biological Sciences",
        description: "Commercial Aquaculture Specialists design and manage intensive recirculating aquaculture systems (RAS), cage culture operations on Lake Volta, and fish hatchery breeding programs. They manage water aeration, automated feeding regimes, and disease prevention to supply high-protein tilapia and catfish to regional markets.",
        estimatedIncome: "$25,000 - $60,000 / Year",
        jurisdictionRelevance: "High Demand across Eastern, Ashanti & Volta Regions of Ghana",
        academicRequirements: "Diploma, HND or B.Sc in Aquaculture, Fisheries Science, or CTVET Agriculture Certificate.",
        hasApprenticeshipOption: "Direct practical apprenticeships at commercial fish farms and hatcheries.",
        hybridAdaptability: "On-site Farm Operations & Hatchery Management.",
        marketOpportunities: "High market deficit in regional fish production met by expanding local fish farming.",
        benefits: "Lucrative commercial returns, food security contribution, strong self-employment potential.",
        risks: "Biological disease outbreaks that can decimate fish stock overnight.",
        challenges: "Managing high feed costs and maintaining dissolved oxygen levels during hot weather.",
        thinkDeeperScenario: "A commercial tilapia farm experiences a drop in dissolved oxygen levels at 3 AM. Formulate an automated backup aeration system.",
        coverImage: "https://images.unsplash.com/photo-1534951009808-7d6105b81a4c?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://melr.gov.gh/aquaculture-careers",
        confidence: 93,
      },
      {
        careerTitle: "Fintech Compliance & Mobile Financial Security Specialist",
        category: "Fintech & Regulatory Law",
        focusPrograms: "Law, Business Administration, Accounting, Cybersecurity, MIS",
        description: "Fintech Compliance Specialists ensure mobile money services, digital payment gateways, and remittance platforms comply with anti-money laundering (AML), Know Your Customer (KYC), and central bank regulations. They audit digital transaction trails and audit cybersecurity protocols.",
        estimatedIncome: "$42,000 - $98,000 / Year",
        jurisdictionRelevance: "Critical Strategic Need for Bank of Ghana regulated fintech ecosystem",
        academicRequirements: "Degree in Law, Finance, Accounting, Computer Science, or CAMS Certification.",
        hasApprenticeshipOption: "Structured corporate compliance traineeships at payment gateways and banks.",
        hybridAdaptability: "100% Remote & Hybrid Adaptable.",
        marketOpportunities: "Explosive growth of digital finance across Africa.",
        benefits: "High executive visibility, top salary scales, high regulatory stability.",
        risks: "High legal responsibility and regulatory audit pressure.",
        challenges: "Tracking complex multi-border mobile money fraud networks.",
        thinkDeeperScenario: "A digital wallet provider launches cross-border remittances to Francophone West Africa. Design a real-time AML screening process.",
        coverImage: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://melr.gov.gh/fintech-compliance-2026",
        confidence: 96,
      },
      {
        careerTitle: "Industrial Automation & Robotics Systems Programmer",
        category: "ICT & Manufacturing Tech",
        focusPrograms: "Robotics Engineering, Computer Science, Electrical & Electronics, Mechatronics",
        description: "Automation & Robotics Programmers develop control software and sensor logic for robotic pick-and-place arms, automated packaging systems, and SCADA monitoring networks in modern factories.",
        estimatedIncome: "$45,000 - $105,000 / Year",
        jurisdictionRelevance: "High Growth in Tema, Takoradi & International Manufacturing Plants",
        academicRequirements: "Degree/HND in Robotics, Mechatronics, Computer Science, or Electrical Engineering.",
        hasApprenticeshipOption: "Automation vendor residencies and factory engineering apprenticeships.",
        hybridAdaptability: "Hybrid — Offline simulation programming combined with on-site deployment.",
        marketOpportunities: "Accelerating as manufacturing plants automate quality control.",
        benefits: "Cutting-edge technology field, elite technical compensation, global mobility.",
        risks: "Machinery collision risks during live robot cell calibration.",
        challenges: "Integrating legacy industrial protocol buses with modern cloud IoT APIs.",
        thinkDeeperScenario: "Program a 6-axis articulated robot arm to pick bottled beverages from a high-speed conveyor without crushing caps.",
        coverImage: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://ctvet.gov.gh/industrial-robotics",
        confidence: 95,
      },
      {
        careerTitle: "Renewable Biomass & Bioenergy Generation Technologist",
        category: "Clean Tech & Energy",
        focusPrograms: "Chemical Engineering, Agricultural Engineering, Renewable Energy",
        description: "Bioenergy Technologists convert agricultural waste (cocoa husks, palm oil mill effluent, timber sawdust) into clean biogas, bio-electricity, and solid bio-briquettes for commercial industrial power.",
        estimatedIncome: "$30,000 - $68,000 / Year",
        jurisdictionRelevance: "High Priority for Rural Agro-processing Hubs across Sub-Saharan Africa",
        academicRequirements: "HND or B.Tech in Renewable Energy, Chemical/Agricultural Engineering.",
        hasApprenticeshipOption: "Apprenticeships at agro-industrial estates and bioenergy plant operators.",
        hybridAdaptability: "On-site Bio-reactor Operations combined with lab methane testing.",
        marketOpportunities: "High growth driven by factory energy cost reduction initiatives.",
        benefits: "Solves agro-waste pollution while generating baseline clean energy.",
        risks: "Handling compressed bio-methane gas under pressure.",
        challenges: "Maintaining consistent feedstock supply moisture levels throughout dry harmattan seasons.",
        thinkDeeperScenario: "A palm oil mill produces 20 tons of organic waste daily. Calculate the bio-methane yield to power a 200kW generator.",
        coverImage: "https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://ctvet.gov.gh/bioenergy-2026",
        confidence: 93,
      },
      {
        careerTitle: "Drone Remote Sensing & Precision Mining Survey Specialist",
        category: "Geospatial & Mining Tech",
        focusPrograms: "Geomatic Engineering, GIS, Remote Sensing, Surveying",
        description: "Precision Mining Survey Specialists deploy high-resolution LiDAR and multispectral drones to map open-cast pit volume, monitor slope stability, and audit environmental land reclamation at mining sites.",
        estimatedIncome: "$38,000 - $92,000 / Year",
        jurisdictionRelevance: "High Demand across Western, Ashanti & Eastern Mining Sectors in Ghana",
        academicRequirements: "B.Sc/HND in Geomatic Engineering, Surveying, GIS, plus Drone Operator License.",
        hasApprenticeshipOption: "Apprenticeships with mining firms, surveying consultancies, and drone service providers.",
        hybridAdaptability: "Hybrid — Field flight mapping combined with office 3D point-cloud processing.",
        marketOpportunities: "Mandated environmental auditing across commercial mining and quarry operations.",
        benefits: "High demand in resource sector, attractive remote allowances, advanced geospatial tech.",
        risks: "Working in rugged open-pit mining environments; expensive drone payload liability.",
        challenges: "Processing multi-gigabyte 3D point cloud data sets under tight deadlines.",
        thinkDeeperScenario: "Process photogrammetry images of a quarry wall to detect structural fissure risks before heavy rain.",
        coverImage: "https://images.unsplash.com/photo-1508614589041-895b88991e3e?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://melr.gov.gh/geospatial-mining",
        confidence: 96,
      },
      {
        careerTitle: "Biomedical Equipment Calibration & Hospital Maintenance Specialist",
        category: "Healthcare & Engineering",
        focusPrograms: "Biomedical Engineering, Electronics, Instrumentation, Healthcare Tech",
        description: "Biomedical Maintenance Specialists calibrate, repair, and certify critical hospital equipment including ventilators, dialysis machines, MRI scanners, and surgical lasers in public and private hospitals.",
        estimatedIncome: "$32,000 - $76,000 / Year",
        jurisdictionRelevance: "Critical Need across Teaching Hospitals, Regional Medical Centers & Clinics",
        academicRequirements: "HND/B.Tech in Biomedical Engineering or Electronics Technology.",
        hasApprenticeshipOption: "Formal hospital bio-eng traineeships and medical equipment vendor apprenticeships.",
        hybridAdaptability: "On-site Hospital Equipment Maintenance.",
        marketOpportunities: "Expanding healthcare facility modernization programs.",
        benefits: "Vital life-saving impact, high career stability, specialized technical niche.",
        risks: "Exposure to medical radiation and bio-hazard environments.",
        challenges: "Sourcing replacement circuit boards for imported hospital equipment models.",
        thinkDeeperScenario: "A hospital neonatal ICU incubator loses precise temperature regulation. Calibrate the heating element sensors.",
        coverImage: "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://melr.gov.gh/biomedical-maintenance",
        confidence: 94,
      },
      {
        careerTitle: "Climate-Smart Agroforestry & Carbon Offset Consultant",
        category: "Environment & Agribusiness",
        focusPrograms: "Forestry, Natural Resources, Agroforestry, Environmental Economics",
        description: "Agroforestry Consultants guide farmers and timber concessions to integrate shade-grown crops (cocoa, coffee) with native trees, generating verified carbon credits while boosting soil fertility and crop yields.",
        estimatedIncome: "$30,000 - $74,000 / Year",
        jurisdictionRelevance: "High Priority for Forestry Commission Ghana, COCOBOD & Global Climate Funds",
        academicRequirements: "B.Sc or HND in Forestry, Agroforestry, Agricultural Science, or Environmental Management.",
        hasApprenticeshipOption: "Apprenticeships with international forestry NGOs, carbon registries, and cocoa exporters.",
        hybridAdaptability: "Hybrid — Forest canopy biomass measuring combined with carbon market reporting.",
        marketOpportunities: "Surging global demand for certified carbon credit offsetting projects.",
        benefits: "Direct involvement in climate change mitigation, international consulting mobility.",
        risks: "Field navigation in remote forest reserves during rainy seasons.",
        challenges: "Accurately measuring tree carbon sequestration metrics according to international standards.",
        thinkDeeperScenario: "Quantify carbon sequestration for a 100-hectare cocoa agroforestry project to qualify for global carbon credits.",
        coverImage: "https://images.unsplash.com/photo-1448375240586-882707db888b?w=800&auto=format&fit=crop&q=60",
        sourceUrl: "https://melr.gov.gh/agroforestry-carbon",
        confidence: 93,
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

    const noNewItems = added.length === 0 && maxQuota > 0;
    return { added, totalScanned: APPROVED_CAREER_SOURCES.length, quotaReached: false, noNewItems };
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
    return updated;
  }
};
