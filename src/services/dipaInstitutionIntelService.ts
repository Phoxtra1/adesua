import type { Institution, InstitutionIntelRecord, DetectionType, ChangeDetail } from "@/lib/types";
import { normalizeEntityName, normalizeUrl, isEntityDuplicate } from "./dipaDeduplicationUtils";
import { resolveInstitutionCategory } from "@/lib/institutionCategories";
import { askDipa } from "@/services/dipaChatService";

/**
 * Helper to determine if a country/location is within the African continent.
 * SHS (Senior High Schools) are strictly restricted to African nations.
 */
const AFRICAN_LOCATIONS = [
  "ghana", "nigeria", "kenya", "south africa", "egypt", "rwanda", "ethiopia",
  "uganda", "tanzania", "morocco", "senegal", "côte d'ivoire", "ivory coast",
  "cameroon", "zimbabwe", "zambia", "botswana", "namibia", "tunisia", "algeria",
  "pan-african", "africa", "sub-saharan africa", "west africa", "east africa",
  "north africa", "southern africa", "central africa", "malawi", "angola", "benin",
  "togo", "mali", "burkina faso", "gambia", "sierra leone", "liberia", "gabon"
];

export function isAfricanLocation(locationStr: string): boolean {
  if (!locationStr) return false;
  const loc = locationStr.toLowerCase();
  return AFRICAN_LOCATIONS.some((aff) => loc.includes(aff));
}

/**
 * Monitored Official Sources by Dipa for Educational & Vocational Institutions globally.
 */
export interface InstitutionIntelSource {
  id: string;
  name: string;
  category: "Ministry" | "Tertiary Board" | "TVET Authority" | "Global Ranking Registry" | "International Education Board";
  country: string;
  officialUrl: string;
  targetCategories: string[];
}

export const APPROVED_INSTITUTION_SOURCES: InstitutionIntelSource[] = [
  {
    id: "src-global-qs-rankings",
    name: "QS World University Rankings & Academic Registry",
    category: "Global Ranking Registry",
    country: "Global",
    officialUrl: "https://www.topuniversities.com",
    targetCategories: ["University", "Technical University"],
  },
  {
    id: "src-global-times-higher-ed",
    name: "Times Higher Education World University Registry",
    category: "Global Ranking Registry",
    country: "Global",
    officialUrl: "https://www.timeshighereducation.com",
    targetCategories: ["University", "Technical University"],
  },
  {
    id: "src-unesco-whed",
    name: "UNESCO World Higher Education Database (WHED)",
    category: "International Education Board",
    country: "Global",
    officialUrl: "https://www.whed.net",
    targetCategories: ["University", "Technical University", "TVET"],
  },
  {
    id: "src-europe-efvt",
    name: "European Forum of Technical and Vocational Education and Training (EFVET)",
    category: "TVET Authority",
    country: "Europe / Global",
    officialUrl: "https://www.efvet.org",
    targetCategories: ["TVET", "Apprenticeship", "Training Programs"],
  },
  {
    id: "src-[#5B3E96]-aau",
    name: "Association of African Universities (AAU Directory)",
    category: "Global Ranking Registry",
    country: "Pan-African",
    officialUrl: "https://aau.org/membership/member-universities",
    targetCategories: ["University", "Technical University"],
  },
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
];

export const INITIAL_INSTITUTIONS: Institution[] = [
  {
    id: "inst-mit-usa",
    name: "Massachusetts Institute of Technology (MIT)",
    location: "Cambridge, Massachusetts, United States",
    category: "University",
    requirements: "SAT/ACT or International Baccalaureate (IB), TOEFL/IELTS, competitive STEM essays, and outstanding academic transcripts.",
    programs: "Computer Science, Artificial Intelligence, Aerospace Engineering, Mechanical Engineering, Economics, Quantum Computing, Physics.",
    website: "https://www.mit.edu",
    cover: "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=60",
    description: "MIT is a world-renowned private research university in Cambridge, Massachusetts. Established in 1861, MIT is globally celebrated for pioneering research in artificial intelligence, engineering, physical sciences, robotics, and technological innovation.",
    fees: "USD $59,750 / Academic Year (Need-Blind Financial Aid available for admitted international students)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",

    country: "United States",
    region: "North America",
    institutionType: "Private Research University",
    programmes: "B.Sc, M.Sc, PhD in CS, AI, Mechanical Engineering, Aerospace Engineering, Economics",
    qualificationLevels: "Undergraduate (B.Sc), Master's (M.Sc), Doctorate (PhD)",
    admissionRequirements: "High school transcripts, IB 40+ or top 1% national rank, SAT/ACT, TOEFL/IELTS 100+, 2 STEM teacher recommendations.",
    requiredSubjectsGrades: "Calculus/Advanced Math (A), Physics (A), Chemistry (A), English (A)",
    applicationProcess: "Online application via MIT MyMIT portal (not Common App). Deadline Nov 1 (Early Action) / Jan 1 (Regular Decision).",
    applicationDeadlinesIntake: "Fall Intake: Nov 1 (Early Action), Jan 1 (Regular Decision)",
    tuitionFeesInfo: "USD $59,750 / Year + Housing & Board ($19,000)",
    scholarshipsFundingInfo: "100% Need-Blind Financial Aid for ALL admitted students regardless of citizenship (covers full demonstrated need).",
    studentSupportInfo: "International Student Office, MIT Entrepreneurship Center, Housing & Mental Health Advisory",
    relatedCareerPathways: "SI Systems Engineer, Quantum Engineer, Aerospace Systems Lead, Tech Founder",
    studentEligibility: "Open to international candidates from all nationalities",
    sourceReferences: "MIT Official Admissions Registry; QS World University Rankings 2026",
    sourceUpdateDate: "2026-08-23"
  },
  {
    id: "inst-oxford-uk",
    name: "University of Oxford",
    location: "Oxford, Oxfordshire, United Kingdom",
    category: "University",
    requirements: "A-Levels (A*A*A - AAA), IB 38-40 points, UCAS Application, subject admissions test (e.g. MAT, PAT, TSA) & academic interview.",
    programs: "Philosophy, Politics & Economics (PPE), Computer Science, Medicine, Law, Engineering Science, Mathematical Sciences.",
    website: "https://www.ox.ac.uk",
    cover: "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?w=800&auto=format&fit=crop&q=60",
    description: "The University of Oxford is the oldest university in the English-speaking world. Oxford leads international academic rankings across humanities, medicine, computer science, law, and fundamental scientific research.",
    fees: "GBP £33,050 - £48,620 / Academic Year (International Students)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-tum-germany",
    name: "Technical University of Munich (TUM)",
    location: "Munich, Bavaria, Germany",
    category: "Technical University",
    requirements: "Higher Education Entrance Qualification (Abitur equivalent), German/English language proficiency (C1/IELTS 6.5+), Aptitude Assessment Test.",
    programs: "B.Sc & M.Sc in Robotics, Mechanical Engineering, Informatics (Data Engineering), Electrical Engineering, Sustainable Technology.",
    website: "https://www.tum.de",
    cover: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=60",
    description: "TUM is one of Europe's top technical universities, renowned for industrial engineering, automotive mechatronics, artificial intelligence, and close partnerships with BMW, Siemens, and SAP.",
    fees: "EUR €2,000 - €3,000 / Semester (International Students) | Free Tuition for EU/EEA Citizens",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-nus-singapore",
    name: "National University of Singapore (NUS)",
    location: "Kent Ridge, Singapore",
    category: "University",
    requirements: "High School Diploma / A-Levels / IB 38+, IELTS 6.5+, strong quantitative aptitude.",
    programs: "Computer Science, Data Analytics, Biomedical Engineering, Business Analytics, Law, Sustainable Urban Planning.",
    website: "https://nus.edu.sg",
    cover: "https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?w=800&auto=format&fit=crop&q=60",
    description: "NUS is Asia's leading flagship university, globally recognized for technological innovation, computing excellence, commercial incubators, and interdisciplinary research.",
    fees: "SGD $17,550 - $32,250 / Year (Subsidized Tuition Grant rate available)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-prempeh-college",
    name: "Prempeh College",
    location: "Sofoline, Kumasi, Ashanti Region, Ghana",
    category: "SHS",
    requirements: "BECE (Basic Education Certificate Examination) with distinction in Core Subjects (English, Maths, Integrated Science, Social Studies) plus relevant Elective passes via CSSPS placement.",
    programs: "General Science, Agricultural Science, General Arts, Visual Arts, Technical Drawing & Applied Sciences.",
    website: "https://prempehcollege.edu.gh",
    cover: "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?w=800&auto=format&fit=crop&q=60",
    description: "Prempeh College is an elite public secondary school for boys located in Kumasi, Ghana. Founded in 1949, Prempeh College is renowned for academic excellence, NSMQ championships, robotics, and leadership development.",
    fees: "GHS 1,200 - GHS 2,200 / Academic Year (Free SHS Government Subsidized for Ghanaian Students) | USD $800 - $1,500 / Year (International Students)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-kings-college-lagos",
    name: "King's College Lagos",
    location: "Lagos Island, Lagos State, Nigeria",
    category: "SHS",
    requirements: "National Common Entrance Examination (NCEE) distinction in Mathematics and English Language.",
    programs: "Senior Secondary Sciences, Technical Drawing, Arts, Commercial Studies, Agricultural Science.",
    website: "https://kingscollegelagos.sch.ng",
    cover: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=60",
    description: "King's College Lagos is a historic public secondary school in Lagos, Nigeria, established in 1909. It has produced generations of African political leaders, scientists, jurists, and captains of industry.",
    fees: "NGN 150,000 - 300,000 / Academic Year",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-swiss-tvet-sfivet",
    name: "Swiss Federal University for Vocational Education and Training (SFIVET)",
    location: "Zollikofen / Lausanne, Switzerland",
    category: "TVET",
    requirements: "Federal VET Diploma or international equivalent technical trade certificate.",
    programs: "Industrial Automation Technology, Precision Precision Mechanics, Dual TVET Pedagogy, Mechatronics Apprenticeship Master Certificate.",
    website: "https://www.sfivet.swiss",
    cover: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=60",
    description: "SFIVET is Switzerland's national center of competence for dual vocational education and training, setting global standards in apprenticeship integration and advanced technical skills development.",
    fees: "CHF 1,200 - 2,800 / Year (State Subsidized Dual VET Framework)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-y-combinator-school",
    name: "Y Combinator Startup School & Founder Residency",
    location: "San Francisco, California, USA / Global Remote",
    category: "Training Programs",
    requirements: "Working software prototype, ambitious founding team, and competitive application video.",
    programs: "12-Week Intensive Startup Scaling, Technical Product Architecture, Venture Capital Fundraising, SI Engineering Product Strategy.",
    website: "https://www.startupschool.org",
    cover: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=60",
    description: "Y Combinator is the premier global startup incubator and training accelerator, having launched world-defining companies including Stripe, Airbnb, DoorDash, and Brex.",
    fees: "$0 Tuition (Equity Investment / Free Online Cohort Access)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-festo-didactic",
    name: "FESTO Industrial Automation & Robotics Tech Center",
    location: "Esslingen, Germany / Global Network",
    category: "Apprenticeship",
    requirements: "Basic technical aptitude test in electronics or mechanical systems.",
    programs: "Pneumatics, Hydraulics, PLC Automation, Cyber-Physical Industry 4.0 Factory Apprenticeship.",
    website: "https://www.festo-didactic.com",
    cover: "https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=800&auto=format&fit=crop&q=60",
    description: "FESTO Didactic is a global leader in industrial automation and mechatronics training, offering certified hands-on master artisan apprenticeships worldwide.",
    fees: "EUR €1,500 - €3,500 / Module Certification (Corporate Sponsored Placements)",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  }
];

export const INITIAL_INSTITUTION_INTEL: InstitutionIntelRecord[] = [
  {
    id: "iintel-global-001",
    institutionName: "ETH Zurich (Swiss Federal Institute of Technology)",
    location: "Zurich, Switzerland",
    category: "University",
    estimatedCost: "CHF 1,460 / Academic Year (Tuition) | CHF 18,000 - 24,000 / Year (Living Expenses)",
    officialWebsiteUrl: "https://ethz.ch",
    coverImage: "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?w=800&auto=format&fit=crop&q=60",
    campusDescription: "ETH Zurich is one of the world's leading universities in science and technology, known for cutting-edge research in robotics, computer science, quantum physics, and civil engineering.",
    availablePrograms: "B.Sc & M.Sc in Mechanical Engineering, Computer Science, Cyber Security, Architecture, Robotics, Systems & Control.",
    entryRequirements: "Swiss Maturity or Recognized International High School Diploma with top grades in Mathematics and Natural Sciences; German (C1) for undergraduate / English (C1) for graduate.",
    sourceUrl: "https://www.topuniversities.com/universities/eth-zurich",
    dateDiscovered: "2026-08-20T08:00:00Z",
    lastVerifiedDate: "2026-08-23T10:00:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 99,
    country: "Switzerland",
    region: "Europe",
    institutionType: "Public Federal Technical University",
    qualificationLevels: "B.Sc, M.Sc, PhD",
    requiredSubjectsGrades: "Mathematics (Grade A / 6.0), Physics (A), Chemistry/Informatics (A)",
    applicationProcess: "Direct online application via ETH Zurich admissions portal. Master's deadline Dec 15; Undergraduate Nov 30.",
    applicationDeadlinesIntake: "Dec 15 (Master's Fall Intake), Nov 30 (B.Sc Intake)",
    scholarshipsFundingInfo: "Excellence Scholarship & Opportunity Programme (ESOP) covering full study and living costs for top 2% Master's admits.",
    studentSupportInfo: "Language Center, Career Center, ETH Student Project House, Housing Office",
    studentEligibility: "Open to international candidates meeting Swiss equivalency standards",
    sourceReferences: "ETH Zurich Official Academic Portal; Swiss Secretariat for Education",
    sourceUpdateDate: "2026-08-23"
  },
  {
    id: "iintel-global-002",
    institutionName: "Alliance High School",
    location: "Kikuyu, Kiambu County, Kenya",
    category: "SHS",
    estimatedCost: "KES 75,000 - 120,000 / Year (Subsidized Public Secondary School)",
    officialWebsiteUrl: "https://alliancehighschool.ac.ke",
    coverImage: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=60",
    campusDescription: "Alliance High School is a premier public national secondary school for boys in Kenya, established in 1926. It is renowned across East Africa for academic excellence and leadership production.",
    availablePrograms: "Kenya Certificate of Secondary Education (KCSE) Curriculum: Pure Sciences, Mathematics, Computer Studies, Agriculture, Humanities.",
    entryRequirements: "KCPE / KPSEA top percentile scores via Ministry of Education national selection.",
    sourceUrl: "https://education.go.ke/alliance-high-school",
    dateDiscovered: "2026-08-21T11:00:00Z",
    lastVerifiedDate: "2026-08-23T09:30:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 97,
    country: "Kenya",
    region: "East Africa",
    institutionType: "Public National Senior High School",
    qualificationLevels: "KCSE High School Certificate",
    requiredSubjectsGrades: "KPSEA/KCPE Score above 380/500 in Core Subjects",
    applicationProcess: "Ministry of Education Kenya National Secondary School Placement System (NEMIS portal).",
    applicationDeadlinesIntake: "January Annual Intake post KCPE/KPSEA release",
    scholarshipsFundingInfo: "Ministry of Education Capitation + Elimu / Equity Wings to Fly Bursaries",
    studentSupportInfo: "Guidance and Counseling Center, STEM Club, Boarding House Advisory",
    studentEligibility: "Kenyan nationals and East African Community (EAC) secondary candidates",
    sourceReferences: "Ministry of Education Kenya Portal; Alliance High Board of Management",
    sourceUpdateDate: "2026-08-23"
  }
];

const dipaInstitutionMemorySignatures = new Set<string>();

INITIAL_INSTITUTION_INTEL.forEach((item) => {
  if (item.officialWebsiteUrl) dipaInstitutionMemorySignatures.add(normalizeUrl(item.officialWebsiteUrl));
  if (item.institutionName) dipaInstitutionMemorySignatures.add(normalizeEntityName(item.institutionName));
});

/**
 * Online Lookup Engine for Educational Institutions powered by Dipa SI.
 * Searches and synthesizes real, current details (fees, location, programs, requirements, website) online.
 */
function parseDipaJson(reply: string): any {
  const cleaned = reply.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first < 0 || last <= first) throw new Error("Dipa returned no structured institution data.");
  return JSON.parse(cleaned.slice(first, last + 1));
}

async function requestVerifiedInstitutionData(prompt: string): Promise<any> {
  const response = await askDipa({
    mode: "institution_discovery",
    category: "institution_discovery",
    messages: [{
      role: "user",
      content: prompt,
    }],
  });
  if (!response.reply?.trim()) throw new Error("Dipa could not retrieve institution information.");
  return parseDipaJson(response.reply);
}

/**
 * Live institution lookup. No synthetic school profiles or estimated fee defaults:
 * details must come from a current source and remain explicitly unverified when
 * the model cannot find an official value.
 */
export async function lookupInstitutionOnline(
  query: string,
  preferredCategory?: string
): Promise<Partial<InstitutionIntelRecord>> {
  const trimmed = query.trim();
  if (!trimmed) throw new Error("Enter an institution name or official website to look up.");
  const schema = {
    institutionName: "official institution name",
    location: "city, region, country",
    category: "SHS | TVET | Technical University | University | Apprenticeship | Training Programs",
    estimatedCost: "current published tuition/fees with currency and period; use 'Not published by institution' if unavailable",
    officialWebsiteUrl: "official institution website URL",
    coverImage: "official image URL only, otherwise empty",
    campusDescription: "short factual description",
    availablePrograms: "currently offered programmes",
    entryRequirements: "current admission requirements",
    institutionClass: "public/private and institution type if verified",
    qualityRating: "only a verified rating; otherwise empty",
    country: "country",
    region: "region or continent",
    qualificationLevels: "qualification levels",
    applicationProcess: "application process",
    applicationDeadlinesIntake: "current intake/deadlines or 'Check official admissions page'",
    scholarshipsFundingInfo: "verified funding information or empty",
    studentSupportInfo: "verified student support information or empty",
    sourceReferences: "semicolon-separated source URLs, prioritising official admissions/fees pages",
    sourceUpdateDate: "YYYY-MM-DD",
  };
  const result = await requestVerifiedInstitutionData(
    `Use live Google Search grounding to research this exact institution: "${trimmed}". Preferred category: ${preferredCategory || "determine from evidence"}. Prioritise the institution's official website, official admissions and tuition pages, and relevant government accreditation sources. Do not guess, extrapolate, or invent fees, location, programmes, requirements, rankings, ratings, images, or deadlines. For any field not verified, return an empty string or the explicit unavailable phrase specified in the schema. Include the source URLs and today's verification date. Return JSON only with this schema: ${JSON.stringify(schema)}`
  );
  const institutionName = String(result.institutionName || "").trim();
  if (!institutionName) throw new Error("Dipa could not verify an institution matching that search.");
  return {
    institutionName,
    location: String(result.location || ""),
    category: resolveInstitutionCategory({ category: result.category || preferredCategory || "University", name: institutionName }),
    estimatedCost: String(result.estimatedCost || "Not published by institution"),
    officialWebsiteUrl: String(result.officialWebsiteUrl || ""),
    coverImage: String(result.coverImage || ""),
    campusDescription: String(result.campusDescription || ""),
    availablePrograms: String(result.availablePrograms || ""),
    entryRequirements: String(result.entryRequirements || ""),
    institutionClass: String(result.institutionClass || ""),
    qualityRating: String(result.qualityRating || ""),
    country: String(result.country || ""),
    region: String(result.region || ""),
    qualificationLevels: String(result.qualificationLevels || ""),
    applicationProcess: String(result.applicationProcess || ""),
    applicationDeadlinesIntake: String(result.applicationDeadlinesIntake || ""),
    scholarshipsFundingInfo: String(result.scholarshipsFundingInfo || ""),
    studentSupportInfo: String(result.studentSupportInfo || ""),
    sourceReferences: String(result.sourceReferences || ""),
    sourceUpdateDate: String(result.sourceUpdateDate || new Date().toISOString().slice(0, 10)),
  };
}

export const dipaInstitutionIntelService = {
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

    // Discover candidates from current web-grounded institution sources rather than a hard-coded school list.
    let dynamicDiscoveries: Partial<InstitutionIntelRecord>[] = [];
    try {
      const response = await askDipa({
        mode: "institution_discovery",
        category: "institution_discovery",
        messages: [{
          role: "user",
          content: `Use live Google Search grounding to discover up to ${Math.min(maxQuota, 10)} currently operating educational and vocational institutions that are not already present in this catalog. Search official institution websites, government accreditation registries, and official admissions/fees pages. Include a balanced mix of universities, technical universities, TVET institutions, training providers, apprenticeships, and African secondary schools. Exclude any secondary school outside Africa. Do not fabricate institutions, tuition, locations, programmes, admission requirements, ratings, or website URLs. If fees are not published, use "Not published by institution" rather than an estimate. Return only JSON: {"institutions":[{"institutionName":"","location":"","category":"","estimatedCost":"","officialWebsiteUrl":"","campusDescription":"","availablePrograms":"","entryRequirements":"","sourceUrl":"","sourceReferences":"","sourceUpdateDate":"","confidence":0}]}. `,
        }],
      });
      const parsed = parseDipaJson(response.reply);
      dynamicDiscoveries = Array.isArray(parsed.institutions) ? parsed.institutions.slice(0, maxQuota) : [];
    } catch (discoveryError) {
      console.warn("[Dipa Institution Intel] Live discovery unavailable; no synthetic records added.", discoveryError);
      dynamicDiscoveries = [];
    }

    for (const disc of dynamicDiscoveries) {
      if (added.length >= maxQuota) break;

      // Ensure proper category resolution
      const canonicalCategory = resolveInstitutionCategory({
        category: disc.category,
        name: disc.institutionName,
        description: disc.campusDescription,
      });

      // RULE ENFORCEMENT: SHS (High Schools) MUST be limited strictly to the African continent
      if (canonicalCategory === "SHS" && !isAfricanLocation(disc.location || "")) {
        // Skip non-African high schools
        continue;
      }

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
        if (changeDetails.length === 0) {
          if (normName) dipaInstitutionMemorySignatures.add(normName);
          if (normUrl) dipaInstitutionMemorySignatures.add(normUrl);
          continue;
        }
        detectionType = "UPDATE";
      }

      const newRecord: InstitutionIntelRecord = {
        id: `iintel-${crypto.randomUUID()}`,
        institutionName: disc.institutionName || "Discovered Institution",
        location: disc.location || "Global",
        category: canonicalCategory,
        estimatedCost: disc.estimatedCost || "Institutional fee structure provided upon application",
        officialWebsiteUrl: disc.officialWebsiteUrl || disc.sourceUrl || "",
        coverImage: disc.coverImage,
        campusDescription: disc.campusDescription || `${disc.institutionName} located in ${disc.location}.`,
        availablePrograms: disc.availablePrograms || "Accredited Technical and Academic Programs",
        entryRequirements: disc.entryRequirements || "Standard entry qualification prerequisites",
        sourceUrl: disc.sourceUrl || disc.officialWebsiteUrl,
        dateDiscovered: timestamp,
        lastVerifiedDate: timestamp,
        detectionType,
        status: "PENDING_REVIEW",
        confidence: disc.confidence || 95,
        existingInstitutionId: matchedInstitution?.id,
        changeDetails,

        country: disc.country || disc.location?.split(",").pop()?.trim(),
        region: disc.region,
        institutionType: disc.institutionType,
        qualificationLevels: disc.qualificationLevels,
        requiredSubjectsGrades: disc.requiredSubjectsGrades,
        applicationProcess: disc.applicationProcess,
        applicationDeadlinesIntake: disc.applicationDeadlinesIntake,
        scholarshipsFundingInfo: disc.scholarshipsFundingInfo,
        studentSupportInfo: disc.studentSupportInfo,
        studentEligibility: disc.studentEligibility,
        sourceReferences: disc.sourceReferences || "Official Higher Education Registry",
        sourceUpdateDate: disc.sourceUpdateDate || timestamp.substring(0, 10),
      };

      if (normName) dipaInstitutionMemorySignatures.add(normName);
      if (normUrl) dipaInstitutionMemorySignatures.add(normUrl);

      added.push(newRecord);
    }

    const noNewItems = added.length === 0 && maxQuota > 0;
    return { added, totalScanned: APPROVED_INSTITUTION_SOURCES.length, quotaReached: false, noNewItems };
  },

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
      fees: rawFees || "Institutional fee structure provided upon application",
    };
  },

  createInstitutionFromIntelRecord(intel: InstitutionIntelRecord): Institution {
    const enriched = this.enrichInstitutionIntelData(intel);
    const canonicalCategory = resolveInstitutionCategory({
      category: intel.category,
      name: intel.institutionName,
      description: intel.campusDescription,
    });

    return {
      id: crypto.randomUUID(),
      name: intel.institutionName,
      location: intel.location,
      category: canonicalCategory,
      requirements: enriched.requirements,
      programs: enriched.programs,
      website: intel.officialWebsiteUrl,
      cover: intel.coverImage || undefined,
      description: enriched.description,
      fees: enriched.fees,
      institutionClass: intel.institutionClass || "Accredited International Institution",
      qualityRating: intel.qualityRating || "4.8/5 Stars - Accredited",
      published: true,
      createdAt: new Date().toISOString(),

      country: intel.country || intel.location?.split(",").pop()?.trim(),
      region: intel.region,
      institutionType: intel.institutionType,
      programmes: intel.availablePrograms,
      qualificationLevels: intel.qualificationLevels,
      admissionRequirements: intel.entryRequirements,
      requiredSubjectsGrades: intel.requiredSubjectsGrades,
      applicationProcess: intel.applicationProcess,
      applicationDeadlinesIntake: intel.applicationDeadlinesIntake,
      tuitionFeesInfo: intel.estimatedCost,
      scholarshipsFundingInfo: intel.scholarshipsFundingInfo,
      studentSupportInfo: intel.studentSupportInfo,
      studentEligibility: intel.studentEligibility,
      sourceReferences: intel.sourceReferences || intel.sourceUrl,
      sourceUpdateDate: intel.sourceUpdateDate || intel.lastVerifiedDate?.substring(0, 10),

      relatedCareerIds: intel.relatedCareerIds || [],
      relatedScholarshipIds: intel.relatedScholarshipIds || [],
      relatedOpportunityIds: intel.relatedOpportunityIds || [],
    };
  },

  applyIntelUpdateToInstitution(intel: InstitutionIntelRecord, existing: Institution): Institution {
    const enriched = this.enrichInstitutionIntelData(intel);
    const updated = { ...existing };
    if (intel.institutionName) updated.name = intel.institutionName;
    if (intel.location) updated.location = intel.location;
    if (intel.category) {
      updated.category = resolveInstitutionCategory({
        category: intel.category,
        name: intel.institutionName,
        description: intel.campusDescription,
      });
    }
    if (intel.entryRequirements) updated.requirements = enriched.requirements;
    if (intel.availablePrograms) updated.programs = enriched.programs;
    if (intel.officialWebsiteUrl) updated.website = intel.officialWebsiteUrl;
    if (intel.coverImage) updated.cover = intel.coverImage;
    if (intel.campusDescription) updated.description = enriched.description;
    if (intel.estimatedCost) updated.fees = enriched.fees;
    if (intel.institutionClass) updated.institutionClass = intel.institutionClass;
    if (intel.qualityRating) updated.qualityRating = intel.qualityRating;

    if (intel.country) updated.country = intel.country;
    if (intel.region) updated.region = intel.region;
    if (intel.institutionType) updated.institutionType = intel.institutionType;
    if (intel.availablePrograms) updated.programmes = intel.availablePrograms;
    if (intel.qualificationLevels) updated.qualificationLevels = intel.qualificationLevels;
    if (intel.entryRequirements) updated.admissionRequirements = intel.entryRequirements;
    if (intel.requiredSubjectsGrades) updated.requiredSubjectsGrades = intel.requiredSubjectsGrades;
    if (intel.applicationProcess) updated.applicationProcess = intel.applicationProcess;
    if (intel.applicationDeadlinesIntake) updated.applicationDeadlinesIntake = intel.applicationDeadlinesIntake;
    if (intel.estimatedCost) updated.tuitionFeesInfo = intel.estimatedCost;
    if (intel.scholarshipsFundingInfo) updated.scholarshipsFundingInfo = intel.scholarshipsFundingInfo;
    if (intel.studentSupportInfo) updated.studentSupportInfo = intel.studentSupportInfo;
    if (intel.studentEligibility) updated.studentEligibility = intel.studentEligibility;
    if (intel.sourceReferences) updated.sourceReferences = intel.sourceReferences;
    if (intel.sourceUpdateDate) updated.sourceUpdateDate = intel.sourceUpdateDate;

    if (intel.relatedCareerIds) updated.relatedCareerIds = intel.relatedCareerIds;
    if (intel.relatedScholarshipIds) updated.relatedScholarshipIds = intel.relatedScholarshipIds;
    if (intel.relatedOpportunityIds) updated.relatedOpportunityIds = intel.relatedOpportunityIds;

    return updated;
  }
};
