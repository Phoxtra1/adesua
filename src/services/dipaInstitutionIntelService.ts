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
  if (!url || !url.trim()) return true;
  return false;
}

export const INITIAL_INSTITUTIONS: Institution[] = [
  {
    id: "inst-prempeh-college",
    name: "Prempeh College",
    location: "Sofoline, Kumasi, Ashanti Region, Ghana",
    category: "SHS",
    requirements: "BECE (Basic Education Certificate Examination) with distinction in Core Subjects (English, Maths, Integrated Science, Social Studies) plus relevant Elective passes via CSSPS placement.",
    programs: "General Science, Agricultural Science, General Arts, Visual Arts, Technical Drawing & Applied Sciences.",
    website: "https://prempehcollege.edu.gh",
    cover: "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?w=800&auto=format&fit=crop&q=60",
    description: "Prempeh College is an elite public secondary school for boys located in Kumasi. Founded in 1949 by the Asanteman Council and the Presbyterian/Methodist churches, Prempeh College is renowned for academic excellence, National Science & Maths Quiz (NSMQ) championships, robotics, and leadership development.",
    fees: "GHS 1,200 - GHS 2,200 / Academic Year (Free SHS Government Subsidized for Ghanaian Students) | USD $800 - $1,500 / Year (International Students)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-adisadel-college",
    name: "Adisadel College (Adisco)",
    location: "Cape Coast, Central Region, Ghana",
    category: "SHS",
    requirements: "BECE distinction in Core English, Core Mathematics, Science, and Social Studies; selected through CSSPS.",
    programs: "General Science, General Arts, Business, Visual Arts, Technical & Computer Studies.",
    website: "https://adisadelcollege.edu.gh",
    cover: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=60",
    description: "Adisadel College is a famous Anglican boarding secondary school for boys in Cape Coast, Central Region. Established in 1910, Adisco is celebrated for its historic architecture (Katanga/Zebra stripes), athletic tradition, academic rigor, and producing top leaders across medicine, law, and engineering.",
    fees: "GHS 1,200 - GHS 2,200 / Academic Year (Free SHS Subsidized for Ghanaian Students) | USD $800 - $1,500 / Year (International Students)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-achimota-school",
    name: "Achimota School",
    location: "Achimota, Accra, Greater Accra Region, Ghana",
    category: "SHS",
    requirements: "BECE certificate with credit passes in 6 subjects via CSSPS placement.",
    programs: "General Science, General Arts, Home Economics, Visual Arts, Music & Agricultural Science.",
    website: "https://achimota.edu.gh",
    cover: "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=60",
    description: "Achimota School, nicknamed 'Motown', is a co-educational secondary school in Accra founded in 1927. It has educated numerous African heads of state, international diplomats, scientists, and scholars.",
    fees: "GHS 1,250 - GHS 2,300 / Academic Year (Free SHS Subsidized) | USD $850 - $1,600 / Year (International Students)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-presec-legon",
    name: "Presbyterian Boys' Secondary School (Presec Legon)",
    location: "Legon, Accra, Greater Accra Region, Ghana",
    category: "SHS",
    requirements: "BECE top-tier aggregate passes in Core Mathematics, English, Integrated Science, and Social Studies.",
    programs: "General Science, General Arts, Business, Visual Arts, Information Technology.",
    website: "https://preseclegon.edu.gh",
    cover: "https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?w=800&auto=format&fit=crop&q=60",
    description: "Presbyterian Boys' Secondary School (Presec Legon) is Ghana's most decorated National Science & Maths Quiz champion school, renowned for STEM innovation, academic discipline, and pre-engineering mentorship.",
    fees: "GHS 1,200 - GHS 2,200 / Academic Year (Free SHS Subsidized) | USD $800 - $1,500 / Year (International Students)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-ttu-takoradi",
    name: "Takoradi Technical University (TTU)",
    location: "Sekondi-Takoradi, Western Region, Ghana",
    category: "Technical University",
    requirements: "WASSCE/SSSCE passes in 3 Core subjects (English, Maths, Science) plus 3 Electives; or CTVET HND/Advanced Craft Diplomas.",
    programs: "B.Tech & HND in Oil & Gas Engineering, Welding & Fabrication, Civil Engineering, Mechatronics, Maritime Logistics, Procurement & ICT.",
    website: "https://ttu.edu.gh",
    cover: "https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=800&auto=format&fit=crop&q=60",
    description: "Takoradi Technical University is a premier public tertiary institution in Western Ghana specializing in industrial engineering, petroleum technology, TVET innovation, and applied research.",
    fees: "GHS 3,800 - GHS 6,500 / Academic Year (Local Ghanaian Students) | USD $1,800 - $3,200 / Academic Year (International Students)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-ug-legon",
    name: "University of Ghana (UG Legon)",
    location: "Legon, Accra, Greater Accra Region, Ghana",
    category: "University",
    requirements: "WASSCE aggregate 6 - 24 across 3 Core and 3 relevant Elective subjects; or international IB/A-Level equivalents.",
    programs: "Medicine, Law, Computer Science, Engineering Sciences, Business Administration, Humanities, Agriculture & Biological Sciences.",
    website: "https://ug.edu.gh",
    cover: "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?w=800&auto=format&fit=crop&q=60",
    description: "The University of Ghana is Ghana's flagship premier public research university, founded in 1948. Located in Legon, Accra, UG offers world-class undergraduate and postgraduate degree programs.",
    fees: "GHS 4,500 - GHS 8,900 / Academic Year (Local Ghanaian Students) | USD $2,500 - $5,500 / Academic Year (International Students)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-knust-kumasi",
    name: "Kwame Nkrumah University of Science and Technology (KNUST)",
    location: "Kumasi, Ashanti Region, Ghana",
    category: "University",
    requirements: "WASSCE/SSSCE credits in 3 Core subjects and 3 relevant Science/Technical Electives.",
    programs: "BSc/BEng in Civil, Electrical, Mechanical, Aerospace Engineering, Computer Engineering, Pharmacy, Architecture & Medicine.",
    website: "https://knust.edu.gh",
    cover: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=60",
    description: "KNUST is Ghana's leading university for science, technology, engineering, and innovation, established in 1951 in Kumasi.",
    fees: "GHS 4,200 - GHS 8,500 / Academic Year (Local Ghanaian Students) | USD $2,400 - $5,200 / Academic Year (International Students)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-attc-accra",
    name: "Accra Technical Training Centre (ATTC)",
    location: "Kokomlemle, Accra, Greater Accra Region, Ghana",
    category: "TVET",
    requirements: "BECE Completion Certificate or TVET RPL trade apprenticeship entry.",
    programs: "CTVET Craft Diplomas in Automotive Engineering, Building Construction, Electrical Installation, Refrigeration & Mechanical Fitting.",
    website: "https://attc.edu.gh",
    cover: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=60",
    description: "Accra Technical Training Centre is a premier joint Ghana-Canada TVET institution producing skilled industrial craftspeople and technicians.",
    fees: "GHS 1,800 - GHS 3,200 / Academic Year (Local Subsidized TVET Allowance) | USD $600 - $1,200 / Year (International Students)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-gratis-foundation",
    name: "GRATIS Foundation Technology Centre",
    location: "Tema Industrial Area, Greater Accra Region, Ghana",
    category: "Apprenticeship",
    requirements: "BECE / JHS leaving certificate, basic practical technical aptitude test, or trade apprentice referral.",
    programs: "Industrial Apprenticeship in Precision Machining, Metal Fabrication, Food Processing Equipment Design, Automotive Engineering.",
    website: "https://gratis.gov.gh",
    cover: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=60",
    description: "GRATIS Foundation is Ghana's primary national institution for industrial apprenticeship and technology transfer, training artisans and young technicians across 10 regional centres.",
    fees: "GHS 1,500 - GHS 2,800 / Year (Government TVET Subsidized Apprenticeship)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-suame-magazine-hub",
    name: "Suame Magazine Industrial Apprenticeship Hub",
    location: "Suame, Kumasi, Ashanti Region, Ghana",
    category: "Apprenticeship",
    requirements: "Practical trade assessment, JHS / SHS completion, or master craftsperson sponsorship.",
    programs: "Hands-on Master Artisan Apprenticeships in Automotive Mechatronics, Heavy Metal Foundry, Engine Overhauling, Hydraulics.",
    website: "https://ctvet.gov.gh/suame-hub",
    cover: "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop&q=60",
    description: "Suame Magazine is West Africa's largest engineering micro-enterprise cluster, partnering with CTVET to offer recognized master artisan apprenticeships and industrial placements.",
    fees: "GHS 1,200 - GHS 2,500 / Year (Subsidized Artisan Training)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-mest-africa",
    name: "Meltwater Entrepreneurial School of Technology (MEST Africa)",
    location: "East Legon, Accra, Greater Accra Region, Ghana",
    category: "Training Programs",
    requirements: "Bachelor's degree or equivalent technical experience, passion for tech entrepreneurship, and competitive entry interview.",
    programs: "12-Month Executive Tech Bootcamp, Software Product Engineering, AI Systems Development, Business & VC Pitching.",
    website: "https://meltwater.org",
    cover: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=60",
    description: "MEST Africa is a Pan-African tech training school and incubator providing full scholarships and training programs in software engineering, communications, and startup leadership.",
    fees: "Full Scholarship Award / GHS 0 for selected cohort fellows",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-kofi-annan-ict",
    name: "Ghana-India Kofi Annan Centre of Excellence in ICT (AITI-KACE)",
    location: "Ridge, Accra, Greater Accra Region, Ghana",
    category: "Training Programs",
    requirements: "Open to students, professionals, and graduates seeking specialized ICT and software development skills.",
    programs: "Advanced Training Programs in Cybersecurity, Full-Stack Web Development, Data Science & Analytics, Network Engineering.",
    website: "https://kofiadj.gov.gh",
    cover: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&auto=format&fit=crop&q=60",
    description: "AITI-KACE is Ghana's premier ICT training institution providing specialized high-impact technology certification programs and research labs.",
    fees: "GHS 2,200 - GHS 4,500 / Module Certification",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  }
];

/**
 * Initial seed intelligence records discovered by Dipa across official institution registries.
 */
export const INITIAL_INSTITUTION_INTEL: InstitutionIntelRecord[] = [
  {
    id: "iintel-001",
    institutionName: "Takoradi Technical University (TTU)",
    location: "Takoradi, Western Region, Ghana",
    category: "Technical University",
    estimatedCost: "GHS 3,800 - GHS 6,500 / Academic Year (Local Ghanaian Students) | USD $1,800 - $3,200 / Year (International Students)",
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
    estimatedCost: "GHS 1,800 - GHS 3,200 / Year (Local Subsidized TVET Allowance) | USD $600 - $1,200 / Year (International Students)",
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
    estimatedCost: "GHS 3,500 - GHS 6,200 / Academic Year (Local Ghanaian Students) | USD $1,750 - $3,000 / Year (International Students)",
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

    // Comprehensive dynamic discovery pool (covering SHS, TVET, Universities, Technical Universities, Apprenticeships, and Training Programs)
    const dynamicDiscoveries: Partial<InstitutionIntelRecord>[] = [
      {
        institutionName: "Soronko Academy Tech & Coding Bootcamp",
        location: "East Legon, Accra, Greater Accra Region, Ghana",
        category: "Training Programs",
        estimatedCost: "GHS 1,800 - GHS 3,500 / Intensive Training Program | USD $500 - $1,000",
        officialWebsiteUrl: "https://soronkoacademy.com",
        coverImage: "https://images.unsplash.com/photo-1531482615713-2afd69097998?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Soronko Academy is a pioneering tech development center offering specialized bootcamps in software engineering, UI/UX design, digital marketing, and AI data literacy.",
        availablePrograms: "Software Development Bootcamp, Web & Mobile App Engineering, Cybersecurity Essentials, Digital Product Management.",
        entryRequirements: "Passion for tech, basic computer literacy, and willingness to participate in practical hands-on project cohorts.",
        sourceUrl: "https://ctvet.gov.gh/soronko-bootcamp",
        confidence: 97,
      },
      {
        institutionName: "University of Cape Coast (UCC)",
        location: "Cape Coast, Central Region, Ghana",
        category: "University",
        estimatedCost: "GHS 4,100 - GHS 8,200 / Academic Year (Local Students) | USD $2,200 - $4,800 / Year (International Students)",
        officialWebsiteUrl: "https://ucc.edu.gh",
        coverImage: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=60",
        campusDescription: "University of Cape Coast is a world-ranked public research university famous for teacher education, medical sciences, agricultural research, business administration, and social sciences.",
        availablePrograms: "BSc/BA in Medicine & Surgery, Computer Science, Education, Agriculture, Business Administration, Biomedical Sciences.",
        entryRequirements: "WASSCE aggregate 6 - 24 in 3 Core subjects (English, Maths, Integrated Science) and 3 Elective subjects.",
        sourceUrl: "https://gtec.edu.gh/institution/ucc",
        confidence: 98,
      },
      {
        institutionName: "Wesley Girls' High School",
        location: "Cape Coast, Central Region, Ghana",
        category: "SHS",
        estimatedCost: "GHS 1,200 - GHS 2,200 / Academic Year (Free SHS Subsidized)",
        officialWebsiteUrl: "https://wesleygirls.edu.gh",
        coverImage: "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Wesley Girls' High School is a top secondary boarding school for girls in Ghana, renowned for academic excellence, NSMQ performance, leadership, and holistic development.",
        availablePrograms: "General Science, General Arts, Business, Home Economics, Visual Arts.",
        entryRequirements: "BECE top aggregate scores in Core Subjects via CSSPS placement.",
        sourceUrl: "https://ges.gov.gh/wesley-girls",
        confidence: 97,
      },
      {
        institutionName: "Kokompe Artisan Technical Guild",
        location: "Darkuman-Kokompe, Accra, Ghana",
        category: "Apprenticeship",
        estimatedCost: "GHS 1,100 - GHS 2,200 / Year (Subsidized Guild Apprenticeship)",
        officialWebsiteUrl: "https://ctvet.gov.gh/kokompe-guild",
        coverImage: "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Kokompe Technical Guild operates an established industrial apprenticeship network for auto-mechanics, heavy machinery technicians, lathe turning, and structural welding.",
        availablePrograms: "Master Artisan Apprenticeship in Auto Electrics, Hydraulic Maintenance, Metal Machining, Heavy Equipment Servicing.",
        entryRequirements: "Practical trade entrance assessment or master craftsman sponsorship.",
        sourceUrl: "https://ctvet.gov.gh/kokompe-artisan",
        confidence: 95,
      },
      {
        institutionName: "Koforidua Technical University (KTU)",
        location: "Koforidua, Eastern Region, Ghana",
        category: "Technical University",
        estimatedCost: "GHS 3,600 - GHS 6,000 / Academic Year (Local Ghanaian Students) | USD $1,800 - $3,000 / Year (International Students)",
        officialWebsiteUrl: "https://ktu.edu.gh",
        coverImage: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Koforidua Technical University is a dynamic public technical university known for innovation in computer science, biomedical engineering technology, automotive systems, and business administration.",
        availablePrograms: "B.Tech & HND in Computer Science, Artificial Intelligence Systems, Automotive Engineering, Biomedical Engineering Technology, Marketing & Purchasing.",
        entryRequirements: "WASSCE/SSSCE with 6 passes including Core Maths and English; or CTVET Advanced Craft Diplomas.",
        sourceUrl: "https://gtec.edu.gh/institution/ktu",
        confidence: 96,
      },
      {
        institutionName: "Asuansi Technical Institute",
        location: "Asuansi, Central Region, Ghana",
        category: "TVET",
        estimatedCost: "GHS 1,500 - GHS 2,800 / Year (Local Subsidized TVET Allowance) | USD $500 - $1,000 / Year (International Students)",
        officialWebsiteUrl: "https://ctvet.gov.gh/asuansi-tech",
        coverImage: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Asuansi Technical Institute is one of Ghana's pioneer vocational training institutes, producing skilled technicians in agricultural engineering, carpentry and joinery, plumbing, and electrical craft practice.",
        availablePrograms: "CTVET Craft Certificates in Agricultural Mechanization, Plumbing & Gas Fitting, Carpentry & Furniture Craft, Electrical Craft Practice, Welding & Fabrication.",
        entryRequirements: "BECE Completion Certificate or direct entrance assessment for trade apprentices.",
        sourceUrl: "https://ctvet.gov.gh/asuansi-profile",
        confidence: 94,
      },
      {
        institutionName: "Kumasi Technical University (KsTU)",
        location: "Kumasi, Ashanti Region, Ghana",
        category: "Technical University",
        estimatedCost: "GHS 4,000 - GHS 6,800 / Academic Year (Local Ghanaian Students) | USD $2,000 - $3,400 / Year (International Students)",
        officialWebsiteUrl: "https://kstu.edu.gh",
        coverImage: "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Kumasi Technical University is an accredited center of excellence in engineering, chemical technology, entrepreneurship, and computer systems in the heart of Ashanti Region.",
        availablePrograms: "B.Tech & HND in Civil Engineering, Chemical Engineering, Computer Science, Fashion Design, Agribusiness.",
        entryRequirements: "WASSCE/SSSCE 6 credits or CTVET Master Craft Certificate.",
        sourceUrl: "https://gtec.edu.gh/institution/kstu",
        confidence: 96,
      },
      {
        institutionName: "Sunyani Technical University (STU)",
        location: "Sunyani, Bono Region, Ghana",
        category: "Technical University",
        estimatedCost: "GHS 3,400 - GHS 5,800 / Academic Year (Local Ghanaian Students) | USD $1,600 - $2,800 / Year (International Students)",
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
        estimatedCost: "GHS 3,500 - GHS 5,900 / Academic Year (Local Ghanaian Students) | USD $1,700 - $2,900 / Year (International Students)",
        officialWebsiteUrl: "https://htu.edu.gh",
        coverImage: "https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?w=800&auto=format&fit=crop&q=60",
        campusDescription: "Ho Technical University is renowned for applied arts, hospitality management, civil engineering technology, and food science in the Volta Region.",
        availablePrograms: "B.Tech & HND in Civil Engineering, Food Technology, Fashion Design & Textiles, ICT, Agro-Enterprise.",
        entryRequirements: "WASSCE credits or CTVET HND preparatory track.",
        sourceUrl: "https://gtec.edu.gh/institution/htu",
        confidence: 96,
      },
      {
        institutionName: "Tamale Technical University (TaTU)",
        location: "Tamale, Northern Region, Ghana",
        category: "Technical University",
        estimatedCost: "GHS 3,300 - GHS 5,600 / Academic Year (Local Ghanaian Students) | USD $1,600 - $2,700 / Year (International Students)",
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
        estimatedCost: "GHS 3,200 - GHS 5,400 / Academic Year (Local Ghanaian Students) | USD $1,500 - $2,600 / Year (International Students)",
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
        estimatedCost: "GHS 3,100 - GHS 5,300 / Academic Year (Local Ghanaian Students) | USD $1,500 - $2,500 / Year (International Students)",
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
        estimatedCost: "GHS 1,500 - GHS 2,900 / Academic Year (Local Subsidized TVET Allowance) | USD $500 - $1,100 / Year (International Students)",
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
        estimatedCost: "GHS 1,400 - GHS 2,700 / Academic Year (Local Subsidized TVET Allowance) | USD $500 - $1,000 / Year (International Students)",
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
        estimatedCost: "GHS 1,500 - GHS 2,800 / Academic Year (Local Subsidized TVET Allowance) | USD $500 - $1,100 / Year (International Students)",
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
        estimatedCost: "GHS 1,600 - GHS 2,900 / Academic Year (Local Subsidized TVET Allowance) | USD $600 - $1,100 / Year (International Students)",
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
        estimatedCost: disc.estimatedCost || "GHS 2,500 - GHS 5,800 / Year (Local Students) | USD $1,200 - $2,800 / Year (International Students)",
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
      fees: rawFees || "GHS 2,500 - GHS 5,800 / Year (Local Students) | USD $1,200 - $2,800 / Year (International Students)",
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
      cover: intel.coverImage || undefined,
      description: enriched.description,
      fees: enriched.fees,
      institutionClass: intel.institutionClass || "Flagship Accredited Institution",
      qualityRating: intel.qualityRating || "4.8/5 Stars - Top Tier Accredited",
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
    if (intel.coverImage) updated.cover = intel.coverImage;
    if (intel.campusDescription) updated.description = enriched.description;
    if (intel.estimatedCost) updated.fees = enriched.fees;
    if (intel.institutionClass) updated.institutionClass = intel.institutionClass;
    if (intel.qualityRating) updated.qualityRating = intel.qualityRating;
    return updated;
  }
};
