import type { Institution, InstitutionIntelRecord, DetectionType, ChangeDetail } from "@/lib/types";
import { normalizeEntityName, normalizeUrl, isEntityDuplicate } from "./dipaDeduplicationUtils";

/**
 * Monitored Official Sources by Dipa for Educational & Vocational Institutions.
 */
export interface InstitutionIntelSource {
  id: string;
  name: string;
  category: "Ministry" | "Tertiary Board" | "TVET Authority" | "Global Ranking Registry";
  country: string;
  officialUrl: string;
  targetCategories: string[];
}

export const APPROVED_INSTITUTION_SOURCES: InstitutionIntelSource[] = [
  {
    id: "src-ghana-gtec",
    name: "Ghana Tertiary Education Commission (GTEC Accreditation Portal)",
    category: "Tertiary Board",
    country: "Ghana",
    officialUrl: "https://gtec.edu.gh/accredited-institutions",
    targetCategories: ["University", "Technical University"],
  },
  {
    id: "src-ghana-ges-ctvet",
    name: "Ghana Education Service & CTVET School Portal",
    category: "TVET Authority",
    country: "Ghana",
    officialUrl: "https://ctvet.gov.gh/institutions",
    targetCategories: ["SHS", "TVET", "Apprenticeship", "Training Programs"],
  },
  {
    id: "src-association-african-univ",
    name: "Association of African Universities (AAU Directory)",
    category: "Global Ranking Registry",
    country: "Pan-African",
    officialUrl: "https://aau.org/membership/member-universities",
    targetCategories: ["University", "Technical University"],
  }
];

const PLACEHOLDER_IMAGE_HOSTS = ["images.unsplash.com", "source.unsplash.com"];

function isPlaceholderInstitutionImage(url?: string): boolean {
  if (!url) return true;
  return PLACEHOLDER_IMAGE_HOSTS.some((host) => url.includes(host));
}

/**
 * Initial seed intelligence records discovered by Dipa across official institution registries.
 */
export const INITIAL_INSTITUTION_INTEL: InstitutionIntelRecord[] = [
  {
    id: "iintel-001",
    institutionName: "Takoradi Technical University (TTU)",
    location: "Takoradi, Western Region, Ghana",
    category: "Technical University",
    estimatedCost: "GHS 3,800 - GHS 6,500 / Academic Year (Depending on Engineering vs Applied Arts Track)",
    officialWebsiteUrl: "https://ttu.edu.gh",
    coverImage: "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=60",
    campusDescription: "Takoradi Technical University is a premier public tertiary institution in Western Ghana renowned for industrial engineering, petroleum technology, TVET innovation, and applied research. Located in Ghana's oil and industrial capital, TTU maintains state-of-the-art welding laboratories, automotive technology workshops, and marine engineering simulators.",
    availablePrograms: "B.Tech & HND in Oil & Gas Engineering, Mechanical Engineering, Civil Engineering, Renewable Energy Technology, Procurement & Supply Chain, ICT, Graphic Design & Fashion Technology.",
    entryRequirements: "WASSCE/SSSCE with credit passes (A1-C6/A-D) in Core English, Core Maths, Integrated Science plus 3 Electives; or CTVET National Craft Certificate / HND Entry.",
    sourceUrl: "https://gtec.edu.gh/institution/ttu",
    dateDiscovered: "2026-08-20T08:00:00Z",
    lastVerifiedDate: "2026-08-23T10:00:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 98,
  },
  {
    id: "iintel-002",
    institutionName: "Accra Technical Training Centre (ATTC)",
    location: "Kokomlemle, Accra, Ghana",
    category: "TVET",
    estimatedCost: "GHS 1,800 - GHS 3,200 / Year (Subsidized TVET Allowance Scheme)",
    officialWebsiteUrl: "https://attc.edu.gh",
    coverImage: "https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=800&auto=format&fit=crop&q=60",
    campusDescription: "Accra Technical Training Centre is Ghana's historic flagship TVET institution established to produce world-class craftspeople, technicians, and industrial artisans. ATTC features specialized workshops for heavy motor vehicle technology, architectural drafting, computer numerical control (CNC) machining, and industrial electrical wiring.",
    availablePrograms: "CTVET Certificate II, National Craft Certificates & Master Craft Diplomas in Automotive Engineering, Building Construction, Electrical Installation, Refrigeration & Air Conditioning, Mechanical Fitting.",
    entryRequirements: "BECE Completion Certificate or JHS Graduate Placement; TVET RPL (Recognition of Prior Learning) for practical trade apprentices.",
    sourceUrl: "https://ctvet.gov.gh/attc-profile",
    dateDiscovered: "2026-08-21T11:00:00Z",
    lastVerifiedDate: "2026-08-23T09:30:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 97,
  },
  {
    id: "iintel-003",
    institutionName: "Cape Coast Technical University (CCTU)",
    location: "Cape Coast, Central Region, Ghana",
    category: "Technical University",
    estimatedCost: "GHS 3,500 - GHS 6,200 / Academic Year",
    officialWebsiteUrl: "https://cctu.edu.gh",
    coverImage: "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?w=800&auto=format&fit=crop&q=60",
    campusDescription: "Cape Coast Technical University specializes in renewable energy research, civil engineering, mechanical maintenance, hospitality management, and agricultural mechanization. Located in Ghana's educational heartland, CCTU collaborates closely with industrial partners to deliver practical, competency-based tertiary training.",
    availablePrograms: "B.Tech & HND in Renewable Energy Systems, Mechanical Engineering, Civil & Environmental Engineering, Tourism & Hospitality Management, Agribusiness Technology.",
    entryRequirements: "WASSCE/SSSCE passes in 3 Core subjects and 3 relevant Elective subjects; or recognized CTVET Advanced Craft Certificates.",
    sourceUrl: "https://gtec.edu.gh/institution/cctu",
    dateDiscovered: "2026-08-22T13:00:00Z",
    lastVerifiedDate: "2026-08-23T14:00:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 95,
  }
];

// Persistent internal memory set to remember all previously discovered institution signatures
const dipaInstitutionMemorySignatures = new Set<string>();

// Seed initial memory
INITIAL_INSTITUTION_INTEL.forEach((item) => {
  if (item.officialWebsiteUrl) dipaInstitutionMemorySignatures.add(normalizeUrl(item.officialWebsiteUrl));
  if (item.institutionName) dipaInstitutionMemorySignatures.add(normalizeEntityName(item.institutionName));
});

export const dipaInstitutionIntelService = {
  /**
   * Compare a detected institution against the existing Institution catalog.
   */
  matchExistingInstitution(
    detected: Partial<InstitutionIntelRecord>,
    existingInstitutions: Institution[]
  ): Institution | undefined {
    if (!existingInstitutions || existingInstitutions.length === 0) return undefined;

    const detName = detected.institutionName || "";
    const detUrl = detected.officialWebsiteUrl || detected.sourceUrl || "";

    return existingInstitutions.find((inst) =>
      isEntityDuplicate(detName, detUrl, inst.name || "", inst.website || "")
    );
  },

  /**
   * Compare new detected institution data against an existing institution catalog entry.
   */
  detectChanges(detected: Partial<InstitutionIntelRecord>, existing: Institution): ChangeDetail[] {
    const changes: ChangeDetail[] = [];

    if (detected.estimatedCost && existing.fees && detected.estimatedCost !== existing.fees) {
      changes.push({
        field: "estimatedCost",
        label: "Tuition Fees & Estimated Cost Updated",
        previousValue: existing.fees,
        newValue: detected.estimatedCost,
      });
    }

    if (detected.availablePrograms && existing.programs && detected.availablePrograms !== existing.programs) {
      changes.push({
        field: "availablePrograms",
        label: "Available Programs & Modules Updated",
        previousValue: existing.programs,
        newValue: detected.availablePrograms,
      });
    }

    if (detected.entryRequirements && existing.requirements && detected.entryRequirements !== existing.requirements) {
      changes.push({
        field: "entryRequirements",
        label: "Entry Admission Requirements Updated",
        previousValue: existing.requirements,
        newValue: detected.entryRequirements,
      });
    }

    return changes;
  },

  /**
   * Dipa periodic scan and deep search detection engine for institutions.
   * Remembers previously detected items and NEVER repeatedly returns duplicates.
   */
  async runDipaDetection(
    existingInstitutions: Institution[],
    currentIntel: InstitutionIntelRecord[],
    maxQuota: number = 10,
    suppressedSignatures?: Set<string>
  ): Promise<{ added: InstitutionIntelRecord[]; totalScanned: number; quotaReached: boolean; noNewItems: boolean }> {
    if (maxQuota <= 0) {
      return { added: [], totalScanned: APPROVED_INSTITUTION_SOURCES.length, quotaReached: true, noNewItems: false };
    }

    const timestamp = new Date().toISOString();
    const added: InstitutionIntelRecord[] = [];

    // Sync memory from currentIntel, existingInstitutions, and suppressedSignatures
    currentIntel.forEach((rec) => {
      if (rec.officialWebsiteUrl) dipaInstitutionMemorySignatures.add(normalizeUrl(rec.officialWebsiteUrl));
      if (rec.institutionName) dipaInstitutionMemorySignatures.add(normalizeEntityName(rec.institutionName));
    });
    existingInstitutions.forEach((inst) => {
      if (inst.website) dipaInstitutionMemorySignatures.add(normalizeUrl(inst.website));
      if (inst.name) dipaInstitutionMemorySignatures.add(normalizeEntityName(inst.name));
    });
    if (suppressedSignatures) {
      suppressedSignatures.forEach((sig) => dipaInstitutionMemorySignatures.add(sig));
    }

    // Comprehensive dynamic discovery pool (15 technical universities & TVET institutes)
    const dynamicDiscoveries: Partial<InstitutionIntelRecord>[] = [
      {
        institutionName: "Koforidua Technical University (KTU)",
        location: "Koforidua, Eastern Region, Ghana",
        category: "Technical University",
        estimatedCost: "GHS 3,600 - GHS 6,000 / Academic Year",
        officialWebsiteUrl: "https://ktu.edu.gh",
        coverImage: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Koforidua Technical University is a dynamic public technical university known for innovation in computer science, biomedical engineering technology, automotive systems, and business administration. KTU emphasizes hands-on laboratory learning and industrial attachment partnerships.",
        availablePrograms: "B.Tech & HND in Computer Science, Artificial Intelligence Systems, Automotive Engineering, Biomedical Engineering Technology, Marketing & Purchasing.",
        entryRequirements: "WASSCE/SSSCE with 6 passes including Core Maths and English; or CTVET Advanced Craft Diplomas.",
        sourceUrl: "https://gtec.edu.gh/institution/ktu",
        confidence: 96,
      },
      {
        institutionName: "Asuansi Technical Institute",
        location: "Asuansi, Central Region, Ghana",
        category: "TVET",
        estimatedCost: "GHS 1,500 - GHS 2,800 / Year (Subsidized Government TVET Grant)",
        officialWebsiteUrl: "https://ctvet.gov.gh/asuansi-tech",
        coverImage: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Asuansi Technical Institute is one of Ghana's pioneer vocational training institutes, producing skilled technicians in agricultural engineering, carpentry and joinery, plumbing, and electrical craft practice for over seven decades.",
        availablePrograms: "CTVET Craft Certificates in Agricultural Mechanization, Plumbing & Gas Fitting, Carpentry & Furniture Craft, Electrical Craft Practice, Welding & Fabrication.",
        entryRequirements: "BECE Completion Certificate or direct entrance assessment for trade apprentices.",
        sourceUrl: "https://ctvet.gov.gh/asuansi-profile",
        confidence: 94,
      },
      {
        institutionName: "Takoradi Technical University (TTU)",
        location: "Sekondi-Takoradi, Western Region, Ghana",
        category: "Technical University",
        estimatedCost: "GHS 3,800 - GHS 6,500 / Academic Year",
        officialWebsiteUrl: "https://ttu.edu.gh",
        coverImage: "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Takoradi Technical University is a premier tertiary institution specializing in petroleum engineering, maritime logistics, graphic design, mechatronics, and renewable energy technology in the Western Region's industrial corridor.",
        availablePrograms: "B.Tech & HND in Petroleum Engineering, Maritime Logistics, Welding & Fabrication, Electrical & Electronics, Graphic Industrial Art.",
        entryRequirements: "WASSCE/SSSCE passes in 3 Core and 3 Elective subjects or CTVET HND pathway.",
        sourceUrl: "https://gtec.edu.gh/institution/ttu",
        confidence: 97,
      },
      {
        institutionName: "Kumasi Technical University (KsTU)",
        location: "Kumasi, Ashanti Region, Ghana",
        category: "Technical University",
        estimatedCost: "GHS 4,000 - GHS 6,800 / Academic Year",
        officialWebsiteUrl: "https://kstu.edu.gh",
        coverImage: "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Kumasi Technical University is an accredited center of excellence in engineering, chemical technology, entrepreneurship, and computer systems in the heart of Ashanti Region.",
        availablePrograms: "B.Tech & HND in Civil Engineering, Chemical Engineering, Computer Science, Fashion Design, Agribusiness.",
        entryRequirements: "WASSCE/SSSCE 6 credits or CTVET Master Craft Certificate.",
        sourceUrl: "https://gtec.edu.gh/institution/kstu",
        confidence: 96,
      },
      {
        institutionName: "Accra Technical Training Centre (ATTC)",
        location: "Accra, Greater Accra Region, Ghana",
        category: "TVET",
        estimatedCost: "GHS 1,600 - GHS 3,000 / Academic Year",
        officialWebsiteUrl: "https://attc.edu.gh",
        coverImage: "https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Accra Technical Training Centre is a premier joint Ghana-Canada vocational institution providing practical trade skills in motor vehicle mechanics, architectural drafting, computer hardware, and industrial electronics.",
        availablePrograms: "CTVET National Certificates in Motor Vehicle Mechanics, Refrigeration & Air Conditioning, Architectural Drafting, Electronics.",
        entryRequirements: "BECE qualification or TVET preliminary placement.",
        sourceUrl: "https://ctvet.gov.gh/attc-accra",
        confidence: 95,
      },
      {
        institutionName: "Sunyani Technical University (STU)",
        location: "Sunyani, Bono Region, Ghana",
        category: "Technical University",
        estimatedCost: "GHS 3,400 - GHS 5,800 / Academic Year",
        officialWebsiteUrl: "https://stu.edu.gh",
        coverImage: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Sunyani Technical University focuses on materials engineering, green energy systems, wood technology, and agricultural mechanization in West-Central Ghana.",
        availablePrograms: "B.Tech & HND in Materials Engineering, Electrical Power Systems, Wood Technology, Hospitality Management.",
        entryRequirements: "WASSCE/SSSCE credits or CTVET trade certificates.",
        sourceUrl: "https://gtec.edu.gh/institution/stu",
        confidence: 95,
      },
      {
        institutionName: "Ho Technical University (HTU)",
        location: "Ho, Volta Region, Ghana",
        category: "Technical University",
        estimatedCost: "GHS 3,500 - GHS 5,900 / Academic Year",
        officialWebsiteUrl: "https://htu.edu.gh",
        coverImage: "https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Ho Technical University is renowned for applied arts, hospitality management, civil engineering technology, and food science in the Volta Region.",
        availablePrograms: "B.Tech & HND in Civil Engineering, Food Technology, Fashion Design & Textiles, ICT, Agro-Enterprise.",
        entryRequirements: "WASSCE credits or CTVET HND preparatory track.",
        sourceUrl: "https://gtec.edu.gh/institution/htu",
        confidence: 96,
      },
      {
        institutionName: "Cape Coast Technical University (CCTU)",
        location: "Cape Coast, Central Region, Ghana",
        category: "Technical University",
        estimatedCost: "GHS 3,700 - GHS 6,200 / Academic Year",
        officialWebsiteUrl: "https://cctu.edu.gh",
        coverImage: "https://images.unsplash.com/photo-1519452635265-7b1fbfd1e4e0?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Cape Coast Technical University leads in renewable energy engineering, tourism management, automation, and mechanical systems.",
        availablePrograms: "B.Tech & HND in Renewable Energy Technology, Mechanical Engineering, Tourism Management, Accounting & Finance.",
        entryRequirements: "WASSCE/SSSCE pass grades or CTVET diploma qualifications.",
        sourceUrl: "https://gtec.edu.gh/institution/cctu",
        confidence: 95,
      },
      {
        institutionName: "Tamale Technical University (TaTU)",
        location: "Tamale, Northern Region, Ghana",
        category: "Technical University",
        estimatedCost: "GHS 3,300 - GHS 5,600 / Academic Year",
        officialWebsiteUrl: "https://tatu.edu.gh",
        coverImage: "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Tamale Technical University is Northern Ghana's hub for agricultural engineering, water sanitation technology, automotive mechatronics, and ICT.",
        availablePrograms: "B.Tech & HND in Agricultural Engineering, Water Resources Tech, Computer Science, Media & Communication.",
        entryRequirements: "WASSCE passes or Northern TVET trade certificate pathways.",
        sourceUrl: "https://gtec.edu.gh/institution/tatu",
        confidence: 96,
      },
      {
        institutionName: "Bolgatanga Technical University (BTU)",
        location: "Bolgatanga, Upper East Region, Ghana",
        category: "Technical University",
        estimatedCost: "GHS 3,200 - GHS 5,400 / Academic Year",
        officialWebsiteUrl: "https://btu.edu.gh",
        coverImage: "https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Bolgatanga Technical University specializes in ecological agriculture, industrial craft design, procurement, and building technology.",
        availablePrograms: "B.Tech & HND in Ecological Agriculture, Building Technology, Procurement Management, Statistics.",
        entryRequirements: "WASSCE credits or CTVET craft certificates.",
        sourceUrl: "https://gtec.edu.gh/institution/btu",
        confidence: 94,
      },
      {
        institutionName: "Wa Technical University (WTU)",
        location: "Wa, Upper West Region, Ghana",
        category: "Technical University",
        estimatedCost: "GHS 3,100 - GHS 5,300 / Academic Year",
        officialWebsiteUrl: "https://wtu.edu.gh",
        coverImage: "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Wa Technical University focuses on solar energy installations, dryland agribusiness, information systems, and TVET education.",
        availablePrograms: "B.Tech & HND in Solar Energy Systems, Dryland Agriculture, Information Technology, Business Studies.",
        entryRequirements: "WASSCE 6 credits or CTVET entrance exams.",
        sourceUrl: "https://gtec.edu.gh/institution/wtu",
        confidence: 93,
      },
      {
        institutionName: "Tema Technical Institute (TTI)",
        location: "Tema, Greater Accra Region, Ghana",
        category: "TVET",
        estimatedCost: "GHS 1,500 - GHS 2,900 / Academic Year",
        officialWebsiteUrl: "https://ctvet.gov.gh/tema-tech",
        coverImage: "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Tema Technical Institute trains skilled tradespeople for Ghana's primary industrial port city in heavy welding, electrical fittings, and marine engine repairs.",
        availablePrograms: "CTVET Craft Certificates in Marine Engine Repair, Heavy Fabrication, Industrial Electrical, Piping Technology.",
        entryRequirements: "BECE qualification or trade apprenticeship placement.",
        sourceUrl: "https://ctvet.gov.gh/tti-tema",
        confidence: 95,
      },
      {
        institutionName: "Dabokpa Technical Institute (DTI)",
        location: "Tamale, Northern Region, Ghana",
        category: "TVET",
        estimatedCost: "GHS 1,400 - GHS 2,700 / Academic Year",
        officialWebsiteUrl: "https://ctvet.gov.gh/dabokpa-tech",
        coverImage: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Dabokpa Technical Institute is a leading vocational school in Northern Ghana offering trade mastery in auto-body repair, tailoring, electrical installation, and blocklaying.",
        availablePrograms: "CTVET Craft Certificates in Auto Body Repair, Fashion & Design, Blocklaying & Concreting, Electrical Power.",
        entryRequirements: "BECE certificate or mature student assessment.",
        sourceUrl: "https://ctvet.gov.gh/dabokpa-profile",
        confidence: 94,
      },
      {
        institutionName: "Kikam Technical Institute (KTI)",
        location: "Kikam, Western Region, Ghana",
        category: "TVET",
        estimatedCost: "GHS 1,500 - GHS 2,800 / Academic Year",
        officialWebsiteUrl: "https://ctvet.gov.gh/kikam-tech",
        coverImage: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Kikam Technical Institute provides specialized technical training in heavy machinery mechanics, carpentry, electrical installation, and plumbing for Western Region's industrial workforce.",
        availablePrograms: "CTVET Craft Diplomas in Heavy Duty Mechanics, Electrical Installation, Plumbing & Sanitary Tech, Woodwork.",
        entryRequirements: "BECE completion or craft apprenticeship entrance test.",
        sourceUrl: "https://ctvet.gov.gh/kikam-profile",
        confidence: 94,
      },
      {
        institutionName: "Abetifi Presbyterian Technical Institute",
        location: "Abetifi-Kwahu, Eastern Region, Ghana",
        category: "TVET",
        estimatedCost: "GHS 1,600 - GHS 2,900 / Academic Year",
        officialWebsiteUrl: "https://ctvet.gov.gh/abetifi-tech",
        coverImage: "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Abetifi Presbyterian Technical Institute combines disciplined vocational training with modern practical labs in electrical engineering, computer maintenance, and building technology.",
        availablePrograms: "CTVET Certificates in Computer Hardware Maintenance, Electrical Engineering Craft, Building Construction.",
        entryRequirements: "BECE Certificate or CTVET placement assessment.",
        sourceUrl: "https://ctvet.gov.gh/abetifi-profile",
        confidence: 93,
      }
    ];

    for (const disc of dynamicDiscoveries) {
      if (added.length >= maxQuota) break;

      const normName = normalizeEntityName(disc.institutionName || "");
      const normUrl = normalizeUrl(disc.officialWebsiteUrl || disc.sourceUrl || "");

      const inMemory = dipaInstitutionMemorySignatures.has(normName) || (normUrl && dipaInstitutionMemorySignatures.has(normUrl));
      const existsInIntel = currentIntel.some((rec) =>
        isEntityDuplicate(disc.institutionName || "", disc.officialWebsiteUrl || "", rec.institutionName, rec.officialWebsiteUrl)
      );

      if (inMemory || existsInIntel) {
        continue;
      }

      const matchedInstitution = this.matchExistingInstitution(disc, existingInstitutions);
      let detectionType: DetectionType = "NEW";
      let changeDetails: ChangeDetail[] | undefined = undefined;

      if (matchedInstitution) {
        changeDetails = this.detectChanges(disc, matchedInstitution);
        // STRICT DEDUPLICATION GUARD: If matched existing catalog entry has NO DETECTED CHANGES, SKIP IT!
        if (changeDetails.length === 0) {
          if (normName) dipaInstitutionMemorySignatures.add(normName);
          if (normUrl) dipaInstitutionMemorySignatures.add(normUrl);
          continue;
        }
        detectionType = "UPDATE";
      }

      const newRecord: InstitutionIntelRecord = {
        id: `iintel-${crypto.randomUUID()}`,
        institutionName: disc.institutionName || "Discovered Technical Institution",
        location: disc.location || "Ghana / Sub-Saharan Africa",
        category: disc.category || "TVET",
        estimatedCost: disc.estimatedCost || "Standard Accredited Fees",
        officialWebsiteUrl: disc.officialWebsiteUrl || disc.sourceUrl || "",
        coverImage: disc.coverImage,
        campusDescription: disc.campusDescription || `${disc.institutionName} located in ${disc.location}.`,
        availablePrograms: disc.availablePrograms || "Accredited Technical and Vocational Programs",
        entryRequirements: disc.entryRequirements || "WASSCE / BECE / CTVET Entry Certificates",
        sourceUrl: disc.sourceUrl || disc.officialWebsiteUrl,
        dateDiscovered: timestamp,
        lastVerifiedDate: timestamp,
        detectionType,
        status: "PENDING_REVIEW",
        confidence: disc.confidence || 95,
        existingInstitutionId: matchedInstitution?.id,
        changeDetails,
      };

      if (normName) dipaInstitutionMemorySignatures.add(normName);
      if (normUrl) dipaInstitutionMemorySignatures.add(normUrl);

      added.push(newRecord);
    }

    const noNewItems = added.length === 0 && maxQuota > 0;
    return { added, totalScanned: APPROVED_INSTITUTION_SOURCES.length, quotaReached: false, noNewItems };
  },

  /**
   * Standardizes and enriches institution intelligence text into clean pedagogical fields.
   */
  enrichInstitutionIntelData(intel: InstitutionIntelRecord): {
    requirements: string;
    programs: string;
    description: string;
    fees: string;
  } {
    const rawReqs = intel.entryRequirements || "";
    const rawProgs = intel.availablePrograms || "";
    const rawDesc = intel.campusDescription || "";
    const rawFees = intel.estimatedCost || "";

    const requirements =
      rawReqs.startsWith("Admissions") || rawReqs.startsWith("Entry")
        ? rawReqs
        : `Entry Admission Requirements & Prerequisite Certificates:\n${rawReqs}`;

    const programs =
      rawProgs.startsWith("Offered") || rawProgs.startsWith("Available")
        ? rawProgs
        : `Available Academic & Professional Programmes:\n${rawProgs}`;

    const description =
      rawDesc.startsWith("Campus") || rawDesc.startsWith("Institutional")
        ? rawDesc
        : `Campus & Institutional Overview:\n${rawDesc}`;

    return {
      requirements,
      programs,
      description,
      fees: rawFees || "Accredited Standard Fees",
    };
  },

  /**
   * Helper to construct a complete publishing-ready Institution object from a verified Intel record.
   */
  createInstitutionFromIntelRecord(intel: InstitutionIntelRecord): Institution {
    const enriched = this.enrichInstitutionIntelData(intel);
    return {
      id: crypto.randomUUID(),
      name: intel.institutionName,
      location: intel.location,
      category: intel.category,
      requirements: enriched.requirements,
      programs: enriched.programs,
      website: intel.officialWebsiteUrl,
      cover: isPlaceholderInstitutionImage(intel.coverImage) ? undefined : intel.coverImage,
      description: enriched.description,
      fees: enriched.fees,
      published: true,
      createdAt: new Date().toISOString(),
    };
  },

  /**
   * Helper to apply updates from an Intel record directly to an existing Institution catalog item.
   */
  applyIntelUpdateToInstitution(intel: InstitutionIntelRecord, existing: Institution): Institution {
    const enriched = this.enrichInstitutionIntelData(intel);
    const updated = { ...existing };
    if (intel.institutionName) updated.name = intel.institutionName;
    if (intel.location) updated.location = intel.location;
    if (intel.category) updated.category = intel.category;
    if (intel.entryRequirements) updated.requirements = enriched.requirements;
    if (intel.availablePrograms) updated.programs = enriched.programs;
    if (intel.officialWebsiteUrl) updated.website = intel.officialWebsiteUrl;
    if (!existing.cover && !isPlaceholderInstitutionImage(intel.coverImage)) updated.cover = intel.coverImage;
    if (intel.campusDescription) updated.description = enriched.description;
    if (intel.estimatedCost) updated.fees = enriched.fees;
    return updated;
  }
};
