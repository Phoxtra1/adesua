import type { Scholarship, ScholarshipIntelRecord, DetectionType, IntelStatus, ChangeDetail } from "@/lib/types";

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
    targetGroups: ["SHS", "TVET", "University", "Technical University"],
  },
  {
    id: "src-getfund",
    name: "GETFund Ghana Tertiary & Vocational Grants Portal",
    category: "Government",
    country: "Ghana",
    isGhanaian: true,
    officialUrl: "https://getfund.org.gh/scholarships",
    targetGroups: ["TVET", "Technical University", "University"],
  },
  {
    id: "src-gnpc",
    name: "GNPC Foundation Local & STEM Scholarship Portal",
    category: "Foundation",
    country: "Ghana",
    isGhanaian: true,
    officialUrl: "https://gnpcfoundation.org/scholarships",
    targetGroups: ["SHS", "TVET", "Apprenticeship", "University"],
  },
  {
    id: "src-mcf-knust",
    name: "Mastercard Foundation Scholars Program at KNUST",
    category: "University",
    country: "Ghana",
    isGhanaian: true,
    officialUrl: "https://mcf.knust.edu.gh",
    targetGroups: ["SHS Graduates", "TVET", "University"],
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
    targetGroups: ["SHS", "TVET", "Apprenticeship"],
  },
  {
    id: "src-chevening",
    name: "UK Government Chevening Scholarships (Ghana Programme)",
    category: "Embassy",
    country: "United Kingdom",
    isGhanaian: false,
    officialUrl: "https://www.chevening.org/scholarship/ghana",
    targetGroups: ["University Graduates", "Technical University Graduates", "Research/Fellowship"],
  },
  {
    id: "src-commonwealth",
    name: "Commonwealth Scholarship Commission (CSC UK)",
    category: "International Org",
    country: "United Kingdom",
    isGhanaian: false,
    officialUrl: "https://cscuk.fcdo.gov.uk/scholarships",
    targetGroups: ["University", "Technical University", "Research/Fellowship"],
  },
  {
    id: "src-daad",
    name: "DAAD German Academic Exchange Service (West Africa Regional)",
    category: "International Org",
    country: "Germany",
    isGhanaian: false,
    officialUrl: "https://www.daad.de/en/study-and-research-in-germany/scholarships",
    targetGroups: ["University", "Technical University", "Research/Fellowship"],
  },
  {
    id: "src-eiffel",
    name: "Campus France Eiffel Excellence Scholarship Programme",
    category: "Government",
    country: "France",
    isGhanaian: false,
    officialUrl: "https://www.campusfrance.org/en/eiffel-scholarship-program-of-excellence",
    targetGroups: ["University Graduates", "Technical University Graduates"],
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
    academicProgrammes: "Engineering, Applied Sciences, Nursing, Agricultural Science, Information Technology, Vocational Trades",
    fundingCoverage: "Fully funded",
    eligibilityRequirements: "Must be a Ghanaian citizen, enrolled in an accredited public university or technical university in Ghana, maintaining strong academic performance.",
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
    academicProgrammes: "Sciences, Engineering, Agriculture, Computer Science, Health Sciences",
    fundingCoverage: "Fully funded",
    eligibilityRequirements: "Academically talented SHS or TVET graduates facing socio-economic disadvantage. Demonstrated leadership capabilities.",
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
        label: "Funding Stipend Allowance Increased",
        previousValue: "Fully funded (Tuition + Accommodation)",
        newValue: "Fully funded (Tuition + Accommodation + Laptop & Monthly Stipend)",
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
    academicProgrammes: "Electrical Engineering, Automotive Technology, Welding & Fabrication, ICT, Hospitality",
    fundingCoverage: "Partial",
    eligibilityRequirements: "Ghanaian nationals admitted to TVET institutions or Technical Universities for Higher National Diploma or Bachelor of Technology degrees.",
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
    degreeLevel: "University Graduates / Technical University Graduates / Research",
    academicProgrammes: "Public Policy, Sustainable Energy, Data Science, International Law, Health Economics",
    fundingCoverage: "Fully funded",
    languageProficiencyRequirement: "English Proficiency (IELTS 6.5 or equivalent) required only if candidate university requests proof.",
    eligibilityRequirements: "Ghanaian citizen with an undergraduate degree (2:1 or above) and at least 2 years work experience.",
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
    degreeLevel: "SHS / TVET / Apprenticeship",
    academicProgrammes: "General Agricultural Science, Technical Skills, Carpentry, Mechanical Crafts",
    fundingCoverage: "Partial",
    eligibilityRequirements: "Child or ward of a registered cocoa farmer in Ghana entering SHS or accredited TVET/Apprenticeship scheme.",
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
  },
  {
    id: "intel-006",
    scholarshipTitle: "Ashesi University MasterCard Scholars Grant 2027",
    provider: "Mastercard Foundation & Ashesi University",
    institution: "Ashesi University",
    country: "Ghana",
    degreeLevel: "SHS Graduates / University",
    academicProgrammes: "Computer Science, Management Information Systems, Business Administration, Engineering",
    fundingCoverage: "Fully funded",
    eligibilityRequirements: "Demonstrated academic capability, financial hardship, commitment to return and contribute to African development.",
    openingDate: "2026-10-01T08:00:00Z",
    applicationDeadline: "2027-03-31T23:59:59Z",
    applicationMethod: "Ashesi Admissions Portal",
    officialApplicationUrl: "https://www.ashesi.edu.gh/admissions/scholarships.html",
    sourceUrl: "https://www.ashesi.edu.gh/admissions/scholarships.html",
    dateDiscovered: "2026-08-23T09:30:00Z",
    lastVerifiedDate: "2026-08-23T09:30:00Z",
    detectionType: "REVIEW",
    status: "PENDING_REVIEW",
    confidence: 62,
    reviewNotes: "Requires administrator verification: Source website updated preliminary guidelines for 2027 intake, but exact intake quota is unconfirmed.",
    isGhanaianOpportunity: true,
  }
];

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

    const cleanTitle = (detected.scholarshipTitle || "").toLowerCase().trim();
    const cleanUrl = (detected.officialApplicationUrl || detected.sourceUrl || "").toLowerCase().trim();
    const cleanProvider = (detected.provider || "").toLowerCase().trim();

    return existingScholarships.find((schol) => {
      const scholName = (schol.name || "").toLowerCase().trim();
      const scholWeb = (schol.website || "").toLowerCase().trim();

      // 1. Direct official URL match
      if (cleanUrl && scholWeb && (cleanUrl.includes(scholWeb) || scholWeb.includes(cleanUrl))) {
        return true;
      }

      // 2. High title similarity or containment
      if (cleanTitle && scholName) {
        if (cleanTitle === scholName) return true;
        if (cleanTitle.includes(scholName) || scholName.includes(cleanTitle)) {
          // Provider match check
          if (!cleanProvider || scholName.includes(cleanProvider) || cleanTitle.includes(cleanProvider)) {
            return true;
          }
        }
      }

      return false;
    });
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
   * Dipa periodic scan and search detection engine.
   * Scans official sources, detects new items & updates, and prevents duplicate intelligence records.
   */
  async runDipaDetection(
    existingScholarships: Scholarship[],
    currentIntel: ScholarshipIntelRecord[]
  ): Promise<{ added: ScholarshipIntelRecord[]; totalScanned: number }> {
    const timestamp = new Date().toISOString();
    const added: ScholarshipIntelRecord[] = [];

    // Simulated fresh discoveries from official sources
    const dynamicDiscoveries: Partial<ScholarshipIntelRecord>[] = [
      {
        scholarshipTitle: "Ghana Scholarship Secretariat Foreign Tertiary Bursary 2026",
        provider: "Ghana Scholarship Secretariat",
        institution: "Partner Institutions Worldwide",
        country: "Ghana",
        degreeLevel: "Undergraduate / Postgraduate / Vocational",
        academicProgrammes: "Engineering, Medicine, Agriculture, Applied Sciences, Vocational Training",
        fundingCoverage: "Fully funded",
        eligibilityRequirements: "Ghanaian nationals with strong academic standing applying for bilateral foreign bursaries.",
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
        academicProgrammes: "Renewable Energy, Water Management, Health Sciences, Agribusiness",
        fundingCoverage: "Fully funded",
        eligibilityRequirements: "Citizens of West African countries who wish to pursue Master's or PhD studies in Ghana.",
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
        degreeLevel: "University Graduates / Technical University",
        academicProgrammes: "Engineering, Master's Level Science, Economics, Management",
        fundingCoverage: "Fully funded",
        languageProficiencyRequirement: "French language proficiency recommended for specific tracks; English tracks available.",
        eligibilityRequirements: "Foreign candidates up to 25 years old for Master level and up to 30 years old for PhD level.",
        openingDate: "2026-09-28T09:00:00Z",
        applicationDeadline: "2027-01-10T18:00:00Z",
        officialApplicationUrl: "https://www.campusfrance.org/en/eiffel-scholarship-program-of-excellence",
        sourceUrl: "https://www.campusfrance.org/en/eiffel-scholarship-program-of-excellence",
        confidence: 93,
        isGhanaianOpportunity: false,
      }
    ];

    for (const disc of dynamicDiscoveries) {
      // Check if already in currentIntel to avoid duplicate intelligence records
      const existsInIntel = currentIntel.some(
        (rec) =>
          rec.officialApplicationUrl === disc.officialApplicationUrl ||
          rec.scholarshipTitle.toLowerCase().trim() === (disc.scholarshipTitle || "").toLowerCase().trim()
      );

      if (!existsInIntel) {
        // Attempt match against existing published scholarships catalog
        const matchedScholarship = this.matchExistingScholarship(disc, existingScholarships);
        let detectionType: DetectionType = "NEW";
        let changeDetails: ChangeDetail[] | undefined = undefined;

        if (matchedScholarship) {
          changeDetails = this.detectChanges(disc, matchedScholarship);
          detectionType = changeDetails.length > 0 ? "UPDATE" : "REVIEW";
        }

        // If confidence is lower than 70%, force REVIEW detection type
        if ((disc.confidence || 0) < 70) {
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
          fundingCoverage: (disc.fundingCoverage as any) || "Partial",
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

        added.push(newIntelRecord);
      }
    }

    return { added, totalScanned: APPROVED_SCHOLARSHIP_SOURCES.length };
  },

  /**
   * Helper to build a clean Scholarship object from a verified Intel record.
   */
  createScholarshipFromIntelRecord(intel: ScholarshipIntelRecord): Scholarship {
    const funding: "Partial" | "Fully funded" =
      intel.fundingCoverage.toLowerCase().includes("fully") ? "Fully funded" : "Partial";

    return {
      id: crypto.randomUUID(),
      name: `${intel.provider} - ${intel.scholarshipTitle}`,
      location: intel.country,
      category: intel.degreeLevel,
      eligibility: intel.eligibilityRequirements,
      programsCovered: intel.academicProgrammes,
      website: intel.officialApplicationUrl || intel.sourceUrl,
      description: `Official detected scholarship opportunity from ${intel.provider} for ${intel.institution}.\n\nApplication Method: ${intel.applicationMethod || "Online"}\nDegree Scope: ${intel.degreeLevel}`,
      duration: "Full Program Duration",
      funding,
      published: true,
      createdAt: new Date().toISOString(),
      openingAt: intel.openingDate,
      closingAt: intel.applicationDeadline,
    };
  },

  /**
   * Helper to apply updates from an Intel record directly to an existing Scholarship.
   */
  applyIntelUpdateToScholarship(intel: ScholarshipIntelRecord, existing: Scholarship): Scholarship {
    const updated = { ...existing };

    if (intel.applicationDeadline) updated.closingAt = intel.applicationDeadline;
    if (intel.openingDate) updated.openingAt = intel.openingDate;
    if (intel.eligibilityRequirements) updated.eligibility = intel.eligibilityRequirements;
    if (intel.academicProgrammes) updated.programsCovered = intel.academicProgrammes;
    if (intel.officialApplicationUrl) updated.website = intel.officialApplicationUrl;
    if (intel.fundingCoverage) {
      updated.funding = intel.fundingCoverage.toLowerCase().includes("fully") ? "Fully funded" : "Partial";
    }

    return updated;
  }
};
