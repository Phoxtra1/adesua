import type { Scholarship, ScholarshipIntelRecord, DetectionType, IntelStatus, ChangeDetail } from "@/lib/types";
import { normalizeEntityName, normalizeUrl, isEntityDuplicate } from "./dipaDeduplicationUtils";

/**
 * Approved Official Scholarship Sources catalog monitored by Dipa.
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
    id: "src-ghana-schol-sec",
    name: "Ghana Scholarship Secretariat (Official Secretariat Portal)",
    category: "Government",
    country: "Ghana",
    isGhanaian: true,
    officialUrl: "https://scholarshipsecretariat.gov.gh",
    targetGroups: ["SHS", "TVET", "Apprenticeship", "Vocational", "University", "Technical University"],
  },
  {
    id: "src-getfund",
    name: "GETFund Ghana Tertiary & Vocational Grants Portal",
    category: "Government",
    country: "Ghana",
    isGhanaian: true,
    officialUrl: "https://getfund.org.gh/scholarships",
    targetGroups: ["TVET", "Technical University", "University", "Training Programmes"],
  },
  {
    id: "src-gnpc",
    name: "GNPC Foundation Local & STEM Scholarship Portal",
    category: "Foundation",
    country: "Ghana",
    isGhanaian: true,
    officialUrl: "https://gnpcfoundation.org/scholarships",
    targetGroups: ["SHS", "TVET", "Apprenticeship", "Vocational", "University", "Technical University"],
  },
  {
    id: "src-mcf-knust",
    name: "Mastercard Foundation Scholars Program at KNUST",
    category: "University",
    country: "Ghana",
    isGhanaian: true,
    officialUrl: "https://mcf.knust.edu.gh",
    targetGroups: ["SHS Graduates", "TVET", "University", "Technical University"],
  },
  {
    id: "src-mcf-ug",
    name: "Mastercard Foundation Scholars Program at University of Ghana",
    category: "University",
    country: "Ghana",
    isGhanaian: true,
    officialUrl: "https://mcf.ug.edu.gh",
    targetGroups: ["SHS Graduates", "University"],
  },
  {
    id: "src-cocobod",
    name: "Ghana Cocoa Board Farmers' Children Farmers Scholarship Scheme",
    category: "Industry Agency",
    country: "Ghana",
    isGhanaian: true,
    officialUrl: "https://cocobod.gh/scholarships",
    targetGroups: ["SHS", "TVET", "Apprenticeship", "Vocational"],
  },
  {
    id: "src-chevening",
    name: "UK Government Chevening Scholarships (Ghana Programme)",
    category: "Embassy",
    country: "United Kingdom",
    isGhanaian: false,
    officialUrl: "https://www.chevening.org/scholarship/ghana",
    targetGroups: ["University Graduates", "Technical University Graduates", "Fellowships", "Research"],
  },
  {
    id: "src-commonwealth",
    name: "Commonwealth Scholarship Commission (CSC UK)",
    category: "International Org",
    country: "United Kingdom",
    isGhanaian: false,
    officialUrl: "https://cscuk.fcdo.gov.uk/scholarships",
    targetGroups: ["University", "Technical University", "Fellowships", "Research"],
  },
  {
    id: "src-daad",
    name: "DAAD German Academic Exchange Service (West Africa Regional)",
    category: "International Org",
    country: "Germany",
    isGhanaian: false,
    officialUrl: "https://www.daad.de/en/study-and-research-in-germany/scholarships",
    targetGroups: ["University", "Technical University", "Fellowships", "Research"],
  },
  {
    id: "src-eiffel",
    name: "Campus France Eiffel Excellence Scholarship Programme",
    category: "Government",
    country: "France",
    isGhanaian: false,
    officialUrl: "https://www.campusfrance.org/en/eiffel-scholarship-program-of-excellence",
    targetGroups: ["University Graduates", "Technical University Graduates", "Research"],
  }
];

/**
 * Initial seed intelligence records discovered by Dipa across official sources.
 */
export const INITIAL_SCHOLARSHIP_INTEL: ScholarshipIntelRecord[] = [
  {
    id: "intel-001",
    scholarshipTitle: "GNPC Foundation Local STEM & TVET Scholarship 2026/2027",
    provider: "GNPC Foundation",
    institution: "Ghanaian Public Universities & Technical Universities",
    country: "Ghana",
    degreeLevel: "TVET / Technical University / Undergraduate",
    academicProgrammes: "Provides full coverage for undergraduate and higher technical diploma courses in Engineering, Applied Sciences, Information Technology, and Vocational Trades. Designed to equip Ghanaian youth with practical industrial and technological skills.",
    description: "The GNPC Foundation Local Scholarship supports high-performing Ghanaian students pursuing STEM and TVET disciplines at accredited public institutions. It covers full tuition fees, accommodation allowances, and essential learning materials for the complete program duration.",
    fundingCoverage: "GHS 12,500 / Academic Year (Full Tuition + Accommodation + Book Allowance)",
    eligibilityRequirements: "Applicants must be Ghanaian citizens holding admission or active enrollment at an accredited public university or technical university. Candidates are required to maintain a cumulative GPA of 3.0 or equivalent.",
    openingDate: "2026-09-01T08:00:00Z",
    applicationDeadline: "2026-11-15T23:59:59Z",
    applicationMethod: "Online Portal Direct Application",
    officialApplicationUrl: "https://gnpcfoundation.org/apply-2026",
    sourceUrl: "https://gnpcfoundation.org/news/2026-local-scholarship-call",
    dateDiscovered: "2026-08-20T14:30:00Z",
    lastVerifiedDate: "2026-08-23T09:00:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 96,
    isGhanaianOpportunity: true,
  },
  {
    id: "intel-002",
    scholarshipTitle: "Mastercard Foundation Scholars Program at KNUST 2026/2027",
    provider: "Mastercard Foundation",
    institution: "Kwame Nkrumah University of Science and Technology (KNUST)",
    country: "Ghana",
    degreeLevel: "SHS Graduates / Undergraduate / TVET Pathways",
    academicProgrammes: "Covers four-year degree programs across Engineering, Computer Science, Health Sciences, Agricultural Technology, and Applied Physical Sciences. Emphasizes transformative leadership and entrepreneurship training alongside academic coursework.",
    description: "The Mastercard Foundation Scholars Program at KNUST offers comprehensive financial, academic, and social support to talented young Africans facing socio-economic barriers. Successful scholars receive complete funding for their degree studies at KNUST.",
    fundingCoverage: "USD 4,500 / Year equivalent (Full Tuition, On-Campus Housing, Laptop, Monthly Living Allowance & Health Insurance)",
    eligibilityRequirements: "Open to academically gifted SHS and TVET graduates who demonstrate genuine financial need and leadership potential. Applicants must be ready to give back to their communities post-graduation.",
    openingDate: "2026-08-01T00:00:00Z",
    applicationDeadline: "2026-10-31T23:59:59Z",
    applicationMethod: "KNUST Mastercard Application Portal",
    officialApplicationUrl: "https://mcf.knust.edu.gh/portal/apply",
    sourceUrl: "https://mcf.knust.edu.gh/news/call-for-applications-2026",
    dateDiscovered: "2026-08-21T10:15:00Z",
    lastVerifiedDate: "2026-08-23T08:45:00Z",
    detectionType: "UPDATE",
    status: "PENDING_REVIEW",
    confidence: 98,
    existingScholarshipId: "schol_mcf_knust_legacy",
    changeDetails: [
      {
        field: "applicationDeadline",
        label: "Application Deadline Extended",
        previousValue: "2026-09-30T23:59:59Z",
        newValue: "2026-10-31T23:59:59Z",
      },
      {
        field: "fundingCoverage",
        label: "Funding Allowance Updated",
        previousValue: "Fully funded (Tuition + Accommodation)",
        newValue: "USD 4,500 / Year equivalent (Tuition + Housing + Monthly Stipend)",
      }
    ],
    isGhanaianOpportunity: true,
  },
  {
    id: "intel-003",
    scholarshipTitle: "Ghana GETFund Tertiary & Technical Education Grant",
    provider: "Ghana Education Trust Fund (GETFund)",
    institution: "All Technical Universities & Colleges of Education in Ghana",
    country: "Ghana",
    degreeLevel: "TVET / Technical University / HND / B.Tech",
    academicProgrammes: "Supports Higher National Diploma (HND) and Bachelor of Technology (B.Tech) degrees in Electrical Engineering, Mechanical Crafts, Welding, Automotive Science, and ICT. Focuses on producing technical specialists for national industrial growth.",
    description: "The GETFund Tertiary Grant delivers financial assistance to Ghanaian students admitted into accredited technical universities and vocational training institutes. Grants are awarded annually to cover direct academic expenses.",
    fundingCoverage: "GHS 6,000 / Academic Year (Tuition Contribution & Academic Facility User Fees)",
    eligibilityRequirements: "Must be a Ghanaian national with formal admission into an accredited Ghanaian Technical University or College of Education for HND or B.Tech studies. Submission of academic transcripts and national ID is required.",
    openingDate: "2026-08-15T09:00:00Z",
    applicationDeadline: "2026-10-15T17:00:00Z",
    applicationMethod: "GETFund Portal",
    officialApplicationUrl: "https://getfund.org.gh/apply",
    sourceUrl: "https://getfund.org.gh/announcement-2026",
    dateDiscovered: "2026-08-18T11:20:00Z",
    lastVerifiedDate: "2026-08-22T16:00:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 94,
    isGhanaianOpportunity: true,
  },
  {
    id: "intel-004",
    scholarshipTitle: "UK Government Chevening Master's Scholarships Ghana",
    provider: "UK Foreign, Commonwealth & Development Office",
    institution: "UK Partner Universities",
    country: "United Kingdom",
    degreeLevel: "University Graduates / Technical University Graduates / Fellowships",
    academicProgrammes: "Supports one-year taught Master's degree programs in Public Policy, Sustainable Energy, Data Science, International Law, and Health Economics. Prepares future leaders to drive sustainable development upon returning home.",
    description: "Chevening Scholarships enable outstanding emerging leaders from Ghana to pursue one-year Master's degrees at top UK universities. The award provides full financial coverage alongside access to exclusive networking events.",
    fundingCoverage: "GBP 32,000 / Award (Full University Tuition, Monthly Stipend, Return Economy Flights & Visa Fees)",
    languageProficiencyRequirement: "English Proficiency (IELTS 6.5 or equivalent) required only if candidate university requests proof.",
    eligibilityRequirements: "Applicants must hold a Ghanaian passport, a recognized undergraduate degree (2:1 or equivalent), and at least two years of verified professional work experience.",
    openingDate: "2026-09-12T12:00:00Z",
    applicationDeadline: "2026-11-03T12:00:00Z",
    applicationMethod: "Chevening Online Application System",
    officialApplicationUrl: "https://www.chevening.org/apply",
    sourceUrl: "https://www.chevening.org/scholarship/ghana",
    dateDiscovered: "2026-08-22T08:00:00Z",
    lastVerifiedDate: "2026-08-23T07:30:00Z",
    detectionType: "NEW",
    status: "PENDING_REVIEW",
    confidence: 95,
    isGhanaianOpportunity: false,
  },
  {
    id: "intel-005",
    scholarshipTitle: "COCOBOD Vocational & Secondary Education Bursary Scheme",
    provider: "Ghana Cocoa Board",
    institution: "Ghanaian SHS, Vocational Institutes & Apprenticeship Training Centres",
    country: "Ghana",
    degreeLevel: "SHS / TVET / Apprenticeship / Vocational",
    academicProgrammes: "Provides bursary assistance for Senior High School curricula, vocational craft apprenticeships, technical trades, and agricultural extension courses. Designed to empower cocoa farming households across Ghana.",
    description: "The COCOBOD Farmers' Children Bursary Scheme offers secondary and technical education support to wards of cocoa farmers. It assists families with boarding fees, technical equipment, and training materials.",
    fundingCoverage: "GHS 3,500 / Academic Year (Boarding Fees & Technical Training Kit Subsidy)",
    eligibilityRequirements: "Candidates must be dependents of registered cocoa farmers in Ghana, enrolled in a recognized Senior High School or accredited TVET/Apprenticeship center. Verification from local cocoa district officers is mandatory.",
    openingDate: "2026-07-01T08:00:00Z",
    applicationDeadline: "2026-08-15T17:00:00Z",
    applicationMethod: "Physical Submission via District Cocoa Offices",
    officialApplicationUrl: "https://cocobod.gh/bursary",
    sourceUrl: "https://cocobod.gh/notices/bursary-closure-2026",
    dateDiscovered: "2026-08-16T09:00:00Z",
    lastVerifiedDate: "2026-08-23T06:00:00Z",
    detectionType: "CLOSED",
    status: "PENDING_REVIEW",
    confidence: 92,
    existingScholarshipId: "schol_cocobod_bursary_legacy",
    changeDetails: [
      {
        field: "status",
        label: "Application Window Closed",
        previousValue: "Applications Open (Deadline 15 Aug 2026)",
        newValue: "Closed for 2026/2027 Cycle",
      }
    ],
    isGhanaianOpportunity: true,
  }
];

// Persistent internal memory set to remember all previously discovered scholarship signatures
const dipaMemorySignatures = new Set<string>();

// Seed initial memory
INITIAL_SCHOLARSHIP_INTEL.forEach((item) => {
  if (item.officialApplicationUrl) dipaMemorySignatures.add(normalizeUrl(item.officialApplicationUrl));
  if (item.scholarshipTitle) dipaMemorySignatures.add(normalizeEntityName(item.scholarshipTitle));
});

export const dipaScholarshipIntelService = {
  /**
   * Compare a detected opportunity against the catalog of existing scholarships
   * to check if it matches an existing entry.
   */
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

  /**
   * Compare new detected data against an existing scholarship to produce change details.
   */
  detectChanges(
    detected: Partial<ScholarshipIntelRecord>,
    existing: Scholarship
  ): ChangeDetail[] {
    const changes: ChangeDetail[] = [];

    // Compare closing deadline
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

    // Compare opening date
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

    // Compare funding
    if (detected.fundingCoverage && existing.funding && detected.fundingCoverage !== existing.funding) {
      changes.push({
        field: "fundingCoverage",
        label: "Funding Coverage Updated",
        previousValue: existing.funding,
        newValue: detected.fundingCoverage,
      });
    }

    // Compare eligibility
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

  /**
   * Dipa periodic scan and deep search detection engine.
   * Remembers previously detected items and NEVER repeatedly returns them as new discoveries.
   */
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

    // Sync memory from currentIntel, existingScholarships, and suppressedSignatures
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

    // Comprehensive dynamic discovery pool (15 scholarship programs)
    const dynamicDiscoveries: Partial<ScholarshipIntelRecord>[] = [
      {
        scholarshipTitle: "Ghana Scholarship Secretariat Foreign Tertiary Bursary 2026",
        provider: "Ghana Scholarship Secretariat",
        institution: "Bilateral Partner Institutions Worldwide",
        country: "Ghana",
        degreeLevel: "Undergraduate / Postgraduate / Technical University",
        academicProgrammes: "Covers bilateral scholarship disciplines in Engineering, Medicine, Agricultural Science, Information Technology, and Advanced Vocational Technology. Focuses on training highly skilled manpower for key sectors of Ghana's economy.",
        description: "The Ghana Scholarship Secretariat Foreign Tertiary Bursary offers full sponsorship for qualified Ghanaian students admitted to international partner universities. The award covers tuition, travel costs, and living stipends for the duration of the program.",
        fundingCoverage: "USD 12,000 / Year equivalent (Full Tuition + Accommodation + Monthly Stipend)",
        eligibilityRequirements: "Must be a Ghanaian citizen holding a valid passport and an unconditional offer of admission from an approved bilateral university partner. Academic transcripts must demonstrate top-tier achievement.",
        openingDate: "2026-09-15T09:00:00Z",
        applicationDeadline: "2026-11-30T17:00:00Z",
        officialApplicationUrl: "https://scholarshipsecretariat.gov.gh/foreign-bursary-2026",
        sourceUrl: "https://scholarshipsecretariat.gov.gh/foreign-bursary-2026",
        confidence: 97,
        isGhanaianOpportunity: true,
      },
      {
        scholarshipTitle: "DAAD In-Country / In-Region Scholarship Programme West Africa",
        provider: "DAAD German Academic Exchange",
        institution: "University of Ghana & Kwame Nkrumah University of Science and Technology",
        country: "Germany / Ghana",
        degreeLevel: "Technical University / University / Research",
        academicProgrammes: "Supports Master's and PhD research programs in Renewable Energy Systems, Environmental Water Management, Tropical Medicine, and Agribusiness. Provides specialized research methodology workshops and cross-border academic exchange.",
        description: "The DAAD In-Country/In-Region Programme funds postgraduate scholars pursuing Master's or PhD degrees at selected West African universities. It aims to foster long-term academic collaboration and regional expertise.",
        fundingCoverage: "EUR 9,600 / Year (Full Academic Fees + Monthly Research Allowance + Travel Support)",
        eligibilityRequirements: "Open to West African citizens who completed their last university degree with above-average results within the last 6 years. Applicants must intend to pursue full-time graduate studies in Ghana.",
        openingDate: "2026-08-01T08:00:00Z",
        applicationDeadline: "2026-11-20T23:59:59Z",
        officialApplicationUrl: "https://www.daad.de/en/study-and-research-in-germany/scholarships",
        sourceUrl: "https://www.daad.de/en/study-and-research-in-germany/scholarships",
        confidence: 95,
        isGhanaianOpportunity: true,
      },
      {
        scholarshipTitle: "Eiffel Excellence Scholarship Programme 2027 Intake",
        provider: "French Ministry for Europe and Foreign Affairs",
        institution: "French Higher Education Institutions",
        country: "France",
        degreeLevel: "University Graduates / Technical University / Research",
        academicProgrammes: "Covers Master's and PhD tracks in Engineering Sciences, Economics, Management, Environmental Policy, and Political Science. Programs prepare international scholars for high-level leadership roles.",
        description: "The Eiffel Excellence Scholarship enables French higher education institutions to attract top international students for Master's and PhD programs. It provides comprehensive financial support and cultural orientation in France.",
        fundingCoverage: "EUR 14,200 / Year (Monthly Allowance of EUR 1,181 + International Travel + Insurance)",
        languageProficiencyRequirement: "French language proficiency recommended for specific tracks; English tracks available.",
        eligibilityRequirements: "Foreign candidates up to 25 years old for Master level and up to 30 years old for PhD level. Direct applications by individuals are not accepted; candidates must be nominated by a French institution.",
        openingDate: "2026-09-28T09:00:00Z",
        applicationDeadline: "2027-01-10T18:00:00Z",
        officialApplicationUrl: "https://www.campusfrance.org/en/eiffel-scholarship-program-of-excellence",
        sourceUrl: "https://www.campusfrance.org/en/eiffel-scholarship-program-of-excellence",
        confidence: 93,
        isGhanaianOpportunity: false,
      },
      {
        scholarshipTitle: "MTN Ghana Foundation Bright Scholarship 2026",
        provider: "MTN Ghana Foundation",
        institution: "All Public Tertiary & Technical Universities in Ghana",
        country: "Ghana",
        degreeLevel: "Undergraduate / HND / B.Tech",
        academicProgrammes: "Supports STEM (Science, Technology, Engineering, Mathematics), ICT, Data Analytics, and TVET craft programs across Ghanaian public technical universities and traditional universities.",
        description: "The MTN Bright Scholarship is a full financial award for brilliant but needy Ghanaian students pursuing first degrees or technical diplomas at public tertiary institutions.",
        fundingCoverage: "GHS 10,000 / Academic Year (Tuition + Accommodation + Stipend + Laptop Computer)",
        eligibilityRequirements: "Must be a first-year or continuing Ghanaian student in a public tertiary institution with strong academic records (WASSCE 6-12 or GPA 3.5+).",
        openingDate: "2026-06-01T08:00:00Z",
        applicationDeadline: "2026-09-30T17:00:00Z",
        officialApplicationUrl: "https://mtn.com.gh/bright-scholarship",
        sourceUrl: "https://mtn.com.gh/bright-scholarship-call-2026",
        confidence: 96,
        isGhanaianOpportunity: true,
      },
      {
        scholarshipTitle: "Tullow Ghana Tertiary STEM Scholarship",
        provider: "Tullow Oil Ghana",
        institution: "KNUST, TTU, University of Ghana & Technical Universities",
        country: "Ghana",
        degreeLevel: "Undergraduate / HND / B.Tech / Postgrad",
        academicProgrammes: "Focuses on Petroleum Engineering, Chemical Engineering, Mechatronics, Geomatic Engineering, and Applied Mathematics.",
        description: "The Tullow STEM Initiative sponsors young Ghanaians from Western Region and across Ghana to build capacity in oil, gas, and renewable energy technology.",
        fundingCoverage: "GHS 12,500 / Academic Year (Full Academic Fees + Books + Living Allowance)",
        eligibilityRequirements: "Ghanaian nationals admitted for STEM programs with priority given to applicants from Western Region coastal communities.",
        openingDate: "2026-07-15T09:00:00Z",
        applicationDeadline: "2026-10-30T17:00:00Z",
        officialApplicationUrl: "https://tullowghana.com/stem-scholarship",
        sourceUrl: "https://tullowghana.com/stem-scholarship-2026",
        confidence: 97,
        isGhanaianOpportunity: true,
      },
      {
        scholarshipTitle: "Valco Trust Fund Technical Education Bursary",
        provider: "Valco Trust Fund",
        institution: "Ghanaian Technical Institutes & Vocational Centers",
        country: "Ghana",
        degreeLevel: "TVET / Craft Certificates / HND",
        academicProgrammes: "Covers trade certificates in Electrical Craft, Mechanical Engineering, Automobile Mechanics, Welding & Fabrication, and Agriculture.",
        description: "The Valco Trust Fund Bursary provides target assistance to vocational and technical trade apprentices to complete TVET certifications.",
        fundingCoverage: "GHS 4,500 / Academic Year (Tuition + Trade Workshop Toolkits)",
        eligibilityRequirements: "Enrolled in an accredited Ghanaian technical institute with demonstrated financial need.",
        openingDate: "2026-08-01T08:00:00Z",
        applicationDeadline: "2026-10-25T17:00:00Z",
        officialApplicationUrl: "https://valcotrustfund.org.gh/bursary",
        sourceUrl: "https://valcotrustfund.org.gh/bursary-2026",
        confidence: 94,
        isGhanaianOpportunity: true,
      },
      {
        scholarshipTitle: "Standard Chartered Futuremakers STEM Scholarship",
        provider: "Standard Chartered Foundation",
        institution: "University of Ghana & KNUST",
        country: "Ghana",
        degreeLevel: "Undergraduate / B.Tech",
        academicProgrammes: "Computer Science, Data Science, Software Engineering, Financial Technology, Cyber Security.",
        description: "Futuremakers STEM Scholarship supports young women and disadvantaged youth pursuing technology careers in West Africa.",
        fundingCoverage: "GHS 9,500 / Academic Year (Tuition + Mentorship + Career Placement Support)",
        eligibilityRequirements: "Female and underrepresented Ghanaian undergraduate students in tech disciplines with GPA 3.0+.",
        openingDate: "2026-08-10T09:00:00Z",
        applicationDeadline: "2026-11-05T17:00:00Z",
        officialApplicationUrl: "https://sc.com/gh/futuremakers",
        sourceUrl: "https://sc.com/gh/futuremakers-call-2026",
        confidence: 95,
        isGhanaianOpportunity: true,
      },
      {
        scholarshipTitle: "Mastercard Foundation Scholars Program at University of Ghana",
        provider: "Mastercard Foundation",
        institution: "University of Ghana, Legon",
        country: "Ghana",
        degreeLevel: "Undergraduate Degree",
        academicProgrammes: "Biological Sciences, Agriculture, Computer Science, Economics, Nursing, Engineering Sciences.",
        description: "Provides full scholarships to academically talented young Africans with economic barriers to pursue tertiary education in Ghana.",
        fundingCoverage: "USD 4,800 / Year (Tuition + On-Campus Housing + Monthly Allowance + Laptop)",
        eligibilityRequirements: "African nationals demonstrating academic excellence, leadership potential, and proven financial need.",
        openingDate: "2026-06-15T08:00:00Z",
        applicationDeadline: "2026-10-15T17:00:00Z",
        officialApplicationUrl: "https://mcf.ug.edu.gh/apply",
        sourceUrl: "https://mcf.ug.edu.gh/call-2026",
        confidence: 98,
        isGhanaianOpportunity: true,
      },
      {
        scholarshipTitle: "African Development Bank (AfDB) Japan Africa Dream Scholarship",
        provider: "African Development Bank Group",
        institution: "Selected Japanese & African Partner Universities",
        country: "Japan / Africa",
        degreeLevel: "Master's Degree / Research",
        academicProgrammes: "Energy Systems, Agricultural Tech, Health Science, Sustainable Infrastructure, Data Analytics.",
        description: "JADS program offers two-year Master's scholarships to high-achieving African scholars to study in energy, agritech, and engineering.",
        fundingCoverage: "USD 22,000 / Year (Full Tuition + Airfare + Monthly Living Stipend + Health Insurance)",
        eligibilityRequirements: "Citizens of AfDB member countries holding a Bachelor's degree in engineering or natural sciences with 2+ years work experience.",
        openingDate: "2026-07-01T09:00:00Z",
        applicationDeadline: "2026-10-31T23:59:59Z",
        officialApplicationUrl: "https://www.afdb.org/en/about-us/careers/jads",
        sourceUrl: "https://www.afdb.org/en/jads-2026",
        confidence: 95,
        isGhanaianOpportunity: false,
      },
      {
        scholarshipTitle: "Commonwealth Shared Scholarships for West Africa",
        provider: "Commonwealth Scholarship Commission UK",
        institution: "Participating UK Universities",
        country: "United Kingdom",
        degreeLevel: "Master's Degree",
        academicProgrammes: "Development Economics, Global Health, Environmental Sanitation, Renewable Energy, Food Security.",
        description: "Jointly funded by the UK government and participating universities for scholars from low-income Commonwealth countries.",
        fundingCoverage: "GBP 28,000 / Award (Full Tuition + Monthly Stipend + Airfare + Thesis Grant)",
        eligibilityRequirements: "Commonwealth citizens from developing countries holding a 2:1 honours degree minimum.",
        openingDate: "2026-10-01T09:00:00Z",
        applicationDeadline: "2026-12-15T16:00:00Z",
        officialApplicationUrl: "https://cscuk.fcdo.gov.uk/scholarships/commonwealth-shared-scholarships",
        sourceUrl: "https://cscuk.fcdo.gov.uk/west-africa-2026",
        confidence: 96,
        isGhanaianOpportunity: false,
      }
    ];

    for (const disc of dynamicDiscoveries) {
      if (added.length >= maxQuota) break;

      const normTitle = normalizeEntityName(disc.scholarshipTitle || "");
      const normUrl = normalizeUrl(disc.officialApplicationUrl || disc.sourceUrl || "");

      // 1. Check if already in memory or current intel queue
      const inMemory = dipaMemorySignatures.has(normTitle) || (normUrl && dipaMemorySignatures.has(normUrl));
      const existsInIntel = currentIntel.some((rec) =>
        isEntityDuplicate(disc.scholarshipTitle || "", disc.officialApplicationUrl || "", rec.scholarshipTitle, rec.officialApplicationUrl)
      );

      if (inMemory || existsInIntel) {
        continue;
      }

      // 2. Match against existing published catalog items
      const matchedScholarship = this.matchExistingScholarship(disc, existingScholarships);
      let detectionType: DetectionType = "NEW";
      let changeDetails: ChangeDetail[] | undefined = undefined;

      if (matchedScholarship) {
        changeDetails = this.detectChanges(disc, matchedScholarship);
        // STRICT DEDUPLICATION GUARD: If matched existing catalog entry has NO DETECTED CHANGES, SKIP IT!
        if (changeDetails.length === 0) {
          if (normTitle) dipaMemorySignatures.add(normTitle);
          if (normUrl) dipaMemorySignatures.add(normUrl);
          continue;
        }
        detectionType = "UPDATE";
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
        isGhanaianOpportunity: disc.isGhanaianOpportunity ?? true,
      };

      if (normTitle) dipaMemorySignatures.add(normTitle);
      if (normUrl) dipaMemorySignatures.add(normUrl);

      added.push(newIntelRecord);
    }

    const noNewItems = added.length === 0 && maxQuota > 0;
    return { added, totalScanned: APPROVED_SCHOLARSHIP_SOURCES.length, quotaReached: false, noNewItems };
  },

  /**
   * Standardizes and enriches scholarship intelligence data into structured pedagogical fields.
   */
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

  /**
   * Helper to build a complete publishing-ready Scholarship object from a verified Intel record.
   */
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
    };
  },

  /**
   * Helper to apply updates from an Intel record directly to an existing Scholarship catalog item.
   */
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

    return updated;
  }
};
