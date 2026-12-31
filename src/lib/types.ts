export type Level = "JHS" | "SHS" | "Tertiary" | "Professional";
export type AccountType = "individual" | "institution" | "admin";
export type UserStatus =
  | "pending"
  | "info_requested"
  | "approved"
  | "active"
  | "rejected"
  | "suspended";
export type Plan = "none" | "basic" | "growth" | "pro";

export interface UploadedDoc {
  id?: string;
  name: string;
  dataUrl?: string;
  /** Signed URL for private verification storage objects. */
  url?: string;
  path?: string;
  uploadedAt: string;
}

export interface User {
  id: string;
  pinHash?: string;
  adesuaId: string;
  email: string;
  recoveryCode?: string;
  pin?: string;
  name: string;
  institution: string;
  level: Level;
  /** Set only for JHS/SHS accounts created after the compulsory-assessment rollout. */
  careerAssessmentRequired?: boolean;
  accountType: AccountType;
  status: UserStatus;
  createdAt: string;
  lastSeen: string;
  plan: Plan;
  photo?: string;
  bio?: string;
  skills: string[];
  goals: string[];
  careerInterests: string[];
  documents: UploadedDoc[];
  online: boolean;
  rejectionReason?: string;
  notes?: string;
  verificationHistory?: { at: string; action: string; note?: string }[];
  requiredDocuments?: string[];
  activeSessionToken?: string;
  /** Optional profile facets used by referral, billing and examiner views. */
  institutionName?: string;
  referralCode?: string;
  isReferrer?: boolean;
  referredBy?: string;
  referralEarnings?: number;
  subscriptionPlan?: string;
  subscriptionStatus?: string;
  isPro?: boolean;
  examinerId?: string;
  organizationId?: string;
  organizationName?: string;
  primaryDeviceId?: string;
  trustedDeviceIds?: string[];
}

/** A learner is online only while signed in and their app has checked in within the last 5 minutes. */
export function isUserOnline(user?: User | null, maxInactivityMs = 5 * 60 * 1000): boolean {
  if (!user || user.online !== true || !user.lastSeen) return false;
  const lastSeenMs = new Date(user.lastSeen).getTime();
  if (isNaN(lastSeenMs)) return false;
  return Date.now() - lastSeenMs <= maxInactivityMs;
}

export interface Notification {
  id: string;
  audience: "all" | string;
  kind: "system" | "verification" | "announcement" | "reply";
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  needsResponse?: boolean;
  response?: { message: string; docs: UploadedDoc[]; at: string };
  fromUserId?: string;
  requiredDocuments?: string[];
  requiredInfoMessage?: string;
}

export type ContentKind = "adesua" | "third_party" | "external";
export type ContentStatus =
  | "draft"
  | "pending_review"
  | "approved"
  | "rejected"
  | "published"
  | "archived";

export interface Lesson {
  id?: string;
  sourceSectionId?: string;
  title: string;
  body: string;
  sourceContent?: string;
}

export type ProcessingStatus = "pending" | "processing" | "completed" | "failed";

export interface LessonSource {
  id: string;
  courseId: string;
  sourceContent: string;
  sourceCharacterCount: number;
  createdAt: string;
}

export interface SourceSection {
  id: string;
  sourceId: string;
  chapterNumber: number;
  lessonNumber: number;
  sourceContent: string;
  processingStatus: ProcessingStatus;
  generatedLessonId?: string;
  processedAt?: string;
  errorMessage?: string;
}

export interface ProcessingManifest {
  sourceId: string;
  totalSections: number;
  completedSections: number;
  failedSections: number;
  pendingSections: number;
  sourceCharacterCount: number;
  generatedCharacterCount: number;
  processingStatus: ProcessingStatus;
  startedAt: string;
  completedAt?: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  kind: ContentKind;
  category: string;
  subjectTag?: string;
  level: "JHS" | "SHS" | "Tertiary" | "Professional" | "General";
  price?: number;
  description: string;
  objectives?: string;
  cover?: string;
  fileName?: string;
  externalUrl?: string;
  raw?: string;
  lessons: Lesson[];
  status: ContentStatus;
  dipaNotes?: string;
  customApplySolve?: string;
  customReflection?: string;
  customLeadershipScenario?: string;
  customCaseStudy?: {
    caseIncidentName: string;
    challengeScenario: string;
    challengeQuestion: string;
    challengeHints?: string[];
    applyInstruction: string;
    samples: {
      id: string;
      label: string;
      text: string;
      isTarget?: boolean;
      cluesNote?: string;
    }[];
    applyPromptQuestion: string;
  };
  createdAt: string;
  updatedAt: string;
  versions: { at: string; note: string }[];
  access: "free" | "basic" | "growth" | "pro" | "one_time" | "external";
  lessonSource?: LessonSource;
  sourceSections?: SourceSection[];
  manifest?: ProcessingManifest;
}

export interface Career {
  id: string;
  name: string;
  category?: string;
  focusPrograms: string;
  cover?: string;
  description: string;
  income: string;
  training: string;
  apprenticeships: string;
  startingAfterJhs?: string;
  partTime: string;
  opportunities: string;
  benefits: string;
  risks: string;
  challenges: string;
  jurisdictions: string;
  published: boolean;
  customThinkDeeper?: string;
  createdAt: string;

  // Refined Dipa Career Intel Extensions
  requiredSkills?: string;
  careerProgression?: string;
  countryDemandContext?: string;
  countrySalaryContext?: string;
  licensingRequirements?: string;
  jurisdictionEntryDifferences?: string;
  admissionRequirements?: string;
  requiredSubjectsGrades?: string;
  alternativeEntryRoutes?: string;
  sourceReferences?: string;
  sourceUpdateDate?: string;

  // Cross-Intel Integration
  relatedInstitutionIds?: string[];
  relatedProgrammeNames?: string[];
  relatedScholarshipIds?: string[];
  relatedOpportunityIds?: string[];
}

export interface Scholarship {
  id: string;
  name: string;
  location: string;
  category: string;
  eligibility: string;
  programsCovered: string;
  website: string;
  cover?: string;
  description: string;
  duration: string;
  funding: "Partial" | "Fully funded";
  published: boolean;
  createdAt: string;
  openingAt?: string;
  closingAt?: string;

  // Refined Dipa Scholarship Intel Extensions
  provider?: string;
  eligibleCountries?: string;
  studyDestination?: string;
  eligibleInstitutions?: string;
  educationLevel?: string;
  academicRequirements?: string;
  otherEligibilityRequirements?: string;
  eligibleFields?: string;
  fundingAmountCoverage?: string;
  applicationProcess?: string;
  requiredDocuments?: string;
  selectionCriteria?: string;
  officialApplicationUrl?: string;
  sourceReferences?: string;
  sourceUpdateDate?: string;

  // Cross-Intel Integration
  relatedCareerIds?: string[];
  relatedInstitutionIds?: string[];
  relatedOpportunityIds?: string[];
}

export interface Institution {
  id: string;
  name: string;
  location: string;
  category: string;
  requirements: string;
  programs: string;
  website: string;
  cover?: string;
  description: string;
  fees: string;
  institutionClass?: string;
  qualityRating?: string;
  published: boolean;
  createdAt: string;

  // Refined Dipa Institution Intel Extensions
  country?: string;
  region?: string;
  institutionType?: string;
  programmes?: string;
  qualificationLevels?: string;
  admissionRequirements?: string;
  requiredSubjectsGrades?: string;
  applicationProcess?: string;
  applicationDeadlinesIntake?: string;
  tuitionFeesInfo?: string;
  scholarshipsFundingInfo?: string;
  studentSupportInfo?: string;
  relatedCareerPathways?: string;
  studentEligibility?: string;
  sourceReferences?: string;
  sourceUpdateDate?: string;

  // Cross-Intel Integration
  relatedCareerIds?: string[];
  relatedScholarshipIds?: string[];
  relatedOpportunityIds?: string[];
}

export interface InstitutionIntelRecord {
  id: string;
  institutionName: string;
  location: string;
  category: "SHS" | "TVET" | "Technical University" | "University" | "Apprenticeship" | "Training Programs" | string;
  estimatedCost: string;
  officialWebsiteUrl: string;
  coverImage?: string;
  campusDescription: string;
  availablePrograms: string;
  entryRequirements: string;
  institutionClass?: string;
  qualityRating?: string;
  sourceUrl?: string;
  dateDiscovered: string;
  lastVerifiedDate: string;
  detectionType: DetectionType;
  status: IntelStatus;
  confidence: number;
  existingInstitutionId?: string;
  changeDetails?: ChangeDetail[];
  reviewNotes?: string;

  // Extended Refined Intel Fields
  country?: string;
  region?: string;
  institutionType?: string;
  qualificationLevels?: string;
  requiredSubjectsGrades?: string;
  applicationProcess?: string;
  applicationDeadlinesIntake?: string;
  scholarshipsFundingInfo?: string;
  studentSupportInfo?: string;
  studentEligibility?: string;
  sourceReferences?: string;
  sourceUpdateDate?: string;

  // Cross-Intel Integration
  relatedCareerIds?: string[];
  relatedScholarshipIds?: string[];
  relatedOpportunityIds?: string[];
}

export type DetectionType = "NEW" | "UPDATE" | "CLOSED" | "REOPENED" | "REVIEW";
export type IntelStatus = "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "REVIEW_LATER" | "ACTIONED";

export interface ChangeDetail {
  field: string;
  label: string;
  previousValue?: string;
  newValue?: string;
}

export interface ScholarshipIntelRecord {
  id: string;
  scholarshipTitle: string;
  provider: string;
  institution: string;
  country: string;
  degreeLevel: string;
  academicProgrammes: string;
  description?: string;
  fundingCoverage: "Partial" | "Fully funded" | string;
  eligibilityRequirements: string;
  languageProficiencyRequirement?: string;
  openingDate?: string;
  applicationDeadline?: string;
  applicationMethod?: string;
  officialApplicationUrl: string;
  sourceUrl: string;
  dateDiscovered: string;
  lastVerifiedDate: string;
  detectionType: DetectionType;
  status: IntelStatus;
  confidence: number;
  existingScholarshipId?: string;
  changeDetails?: ChangeDetail[];
  reviewNotes?: string;
  isGhanaianOpportunity?: boolean;
  coverImage?: string;

  // Extended Refined Intel Fields
  eligibleCountries?: string;
  studyDestination?: string;
  eligibleInstitutions?: string;
  academicRequirements?: string;
  eligibleFields?: string;
  requiredDocuments?: string;
  selectionCriteria?: string;
  sourceReferences?: string;
  sourceUpdateDate?: string;

  // Cross-Intel Integration
  relatedCareerIds?: string[];
  relatedInstitutionIds?: string[];
  relatedOpportunityIds?: string[];
}

export interface CareerIntelRecord {
  id: string;
  careerTitle: string;
  category: string;
  focusPrograms: string;
  description: string;
  estimatedIncome: string;
  jurisdictionRelevance: string;
  academicRequirements: string;
  hasApprenticeshipOption: string;
  hybridAdaptability: string;
  marketOpportunities: string;
  benefits: string;
  risks: string;
  challenges: string;
  thinkDeeperScenario?: string;
  coverImage?: string;
  sourceUrl?: string;
  dateDiscovered: string;
  lastVerifiedDate: string;
  detectionType: DetectionType;
  status: IntelStatus;
  confidence: number;
  existingCareerId?: string;
  changeDetails?: ChangeDetail[];
  reviewNotes?: string;

  // Extended Refined Intel Fields
  requiredSkills?: string;
  careerProgression?: string;
  countryDemandContext?: string;
  countrySalaryContext?: string;
  licensingRequirements?: string;
  jurisdictionEntryDifferences?: string;
  requiredSubjectsGrades?: string;
  alternativeEntryRoutes?: string;
  sourceReferences?: string;
  sourceUpdateDate?: string;

  // Cross-Intel Integration
  relatedInstitutionIds?: string[];
  relatedProgrammeNames?: string[];
  relatedScholarshipIds?: string[];
  relatedOpportunityIds?: string[];
}

export type OpportunityCategory =
  | "Internship"
  | "Apprenticeship"
  | "Fellowship"
  | "Volunteering"
  | "Event"
  | "Training Programme"
  | "Bootcamp"
  | "Competition"
  | "Innovation Challenge"
  | "Entrepreneurship"
  | "Startup Programme"
  | "Incubator / Accelerator"
  | "Graduate Programme"
  | "Entry-level"
  | "Research"
  | "Exchange Programme"
  | "Professional Development"
  | "General Opportunity";

export type OpportunityStatus =
  | "draft"
  | "pending_review"
  | "published"
  | "rejected"
  | "closed"
  | "expired";

export type OpportunityLocationMode = "Remote" | "Hybrid" | "In-person";

export interface Opportunity {
  id: string;
  name: string;
  provider: string;
  category: OpportunityCategory | string;
  country: string;
  location: string;
  locationMode?: OpportunityLocationMode;
  description: string;
  eligibility: string;
  requirements: string;
  requiredSkills?: string;
  careerRelevance?: string;
  funding?: string;
  duration?: string;
  deadline?: string;
  status: OpportunityStatus;
  published: boolean;
  officialWebsite?: string;
  officialApplicationUrl: string;
  contactEmail?: string;
  contactPage?: string;
  sourceUrl?: string;
  dateDiscovered: string;
  lastVerifiedDate: string;
  createdAt: string;
  updatedAt?: string;
  cover?: string;

  // Refined Dipa Opportunity Intel Extensions
  opportunityType?: string;
  eligibleCountries?: string;
  targetParticipants?: string;
  qualificationRequirements?: string;
  experienceRequirements?: string;
  benefitsOutcomes?: string;
  applicationProcess?: string;
  requiredDocuments?: string;
  sourceReferences?: string;
  sourceUpdateDate?: string;

  // Cross-Intel Integration
  relatedCareerIds?: string[];
  relatedInstitutionIds?: string[];
  relatedScholarshipIds?: string[];
}

export interface OpportunityIntelRecord {
  id: string;
  opportunityName: string;
  provider: string;
  category: OpportunityCategory | string;
  country: string;
  location: string;
  locationMode?: OpportunityLocationMode;
  description: string;
  eligibility: string;
  requirements: string;
  requiredSkills?: string;
  careerRelevance?: string;
  funding?: string;
  duration?: string;
  applicationDeadline?: string;
  officialWebsiteUrl?: string;
  officialApplicationUrl: string;
  contactEmail?: string;
  contactPage?: string;
  sourceUrl?: string;
  dateDiscovered: string;
  lastVerifiedDate: string;
  detectionType: DetectionType;
  status: IntelStatus;
  confidence: number;
  existingOpportunityId?: string;
  changeDetails?: ChangeDetail[];
  reviewNotes?: string;
  isGhanaianOpportunity?: boolean;
  coverImage?: string;

  // Extended Refined Intel Fields
  opportunityType?: string;
  eligibleCountries?: string;
  targetParticipants?: string;
  qualificationRequirements?: string;
  experienceRequirements?: string;
  benefitsOutcomes?: string;
  applicationProcess?: string;
  requiredDocuments?: string;
  sourceReferences?: string;
  sourceUpdateDate?: string;

  // Cross-Intel Integration
  relatedCareerIds?: string[];
  relatedInstitutionIds?: string[];
  relatedScholarshipIds?: string[];
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: "all" | string[];
  status: "draft" | "published" | "scheduled";
  scheduledFor?: string;
  createdAt: string;
}

export interface AssessmentResult {
  section: string;
  score: number;
  total: number;
  completedAt: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  description: string;
  kind: "tech" | "tvet" | "business" | "academic" | "other";
  link?: string;
  createdAt: string;
}

export interface Certificate {
  id: string;
  title: string;
  issuer: string;
  issuedAt: string;
  category: string;
  code: string;
}

export interface BadgeItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt: string;
  category: "ict" | "leadership" | "critical_thinking" | "assessment" | "general";
}

export interface CriticalThinkingLog {
  id: string;
  contextTitle: string;
  prompt: string;
  response: string;
  feedback?: string;
  completedAt: string;
}

export interface LeadershipActivity {
  id: string;
  scenarioTitle: string;
  decision: string;
  reflection: string;
  completedAt: string;
}

export interface CapacityBuild {
  id: string;
  challengeId: string;
  challengeTitle: string;
  outputTitle: string;
  outputType: string;
  summary: string;
  solutionProposal: string;
  completedAt: string;
  evaluationScore?: number;
  feedback?: string;
}

export interface ProgressState {
  reading: Record<string, number>;
  streak: number;
  completedLessons: number;
  achievements: string[];
  assessments: AssessmentResult[];
  answers: Record<string, number>;
  criticalThinkingLogs?: CriticalThinkingLog[];
  leadershipActivities?: LeadershipActivity[];
  certificates?: Certificate[];
  projects?: PortfolioProject[];
  capacityProgress?: {
    completedStages: string[];
    completedChallenges: string[];
    challengeStepAnswers: Record<string, Record<string, string>>;
    submittedBuilds: CapacityBuild[];
  };
}

export interface SavedState {
  books: string[];
  careers: string[];
  scholarships: string[];
  opportunities: string[];
  institutions: string[];
  assessments: string[];
}

export type FeedbackCategory =
  | "suggestion"
  | "complaint"
  | "problem"
  | "feature_request"
  | "improvement"
  | "general";

export interface UserFeedback {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userLevel?: string;
  userInstitution?: string;
  category: FeedbackCategory;
  subject: string;
  message: string;
  createdAt: string;
  status: "pending" | "reviewed" | "resolved";
  adminNotes?: string;
}

export interface UserActivityLog {
  id: string;
  userId: string;
  userName?: string;
  userLevel?: string;
  type: "session" | "formula_access" | "material_access" | "material_complete" | "career_activity" | "assessment";
  action: string;
  details?: string;
  itemId?: string;
  timestamp: string;
}

/* ==========================================================================
 * ADESUA EXAMINER SYSTEM DATA TYPES
 * ========================================================================== */

export type ExaminerRole =
  | "platform_manager"
  | "platform_admin"
  | "chief_examiner"
  | "senior_examiner"
  | "school_admin"
  | "examiner"
  | "scanner_operator"
  | "marker"
  | "moderator"
  | "results_officer";

export interface ExaminerUser {
  id: string;
  examinerId: string; // e.g. EX-892341
  name: string;
  email?: string;
  pin: string; // 6-digit PIN
  pinHash?: string;
  recoveryCode: string;
  organizationId: string; // School/Org ID
  organizationName?: string;
  role: ExaminerRole;
  status: "active" | "suspended" | "pending";
  createdAt: string;
  updatedAt?: string;
  lastLogin?: string;
}

export interface ExaminerOrganization {
  id: string;
  name: string;
  code: string;
  country: string;
  address?: string;
  chiefExaminerId: string;
  chiefExaminerName?: string;
  allocatedSeats?: number;
  licenseSeats?: number;
  plan?: string;
  status?: "active" | "suspended" | "pending";
  subscriptionPlan: "none" | "term_standard" | "term_premium" | "annual_enterprise";
  subscriptionStatus: "active" | "expired" | "pending" | "suspended";
  subscriptionStart?: string;
  subscriptionEnd?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ExaminerSubscription {
  id: string;
  organizationId: string;
  plan: string;
  amountUsd: number;
  status: "active" | "expired" | "pending";
  paymentRef?: string;
  periodStart: string;
  periodEnd: string;
  createdAt: string;
}

export interface ExaminerFeedback {
  id: string;
  examinerId: string;
  examinerName: string;
  organizationName?: string;
  category: "bug" | "feature" | "system_issue" | "general";
  message: string;
  status: "open" | "investigating" | "resolved";
  createdAt: string;
}

export type ExaminationStatus =
  | "draft"
  | "ready"
  | "processing"
  | "marking"
  | "marking_in_progress"
  | "moderation"
  | "completed"
  | "results_ready"
  | "released";

export type ExamType =
  | "classwork"
  | "assignment"
  | "homework"
  | "test"
  | "quiz"
  | "practice_paper"
  | "mock"
  | "midterm"
  | "terminal"
  | "internal"
  | "standardized"
  | "continuous_assessment"
  | "other";

export interface QuestionOption {
  key: string; // e.g. "A", "B", "C", "D"
  text: string;
}

export interface SubQuestion {
  id: string;
  label: string; // e.g. "(a)", "(b)", "(c)"
  text: string;
  maxMarks: number;
  markingScheme?: string;
  rubrics?: string[];
}

export interface ExamQuestion {
  id: string;
  examId?: string;
  questionNumber?: number;
  type?: "objective" | "theory";
  title: string;
  maxMarks: number;
  /** Legacy marking fields are retained only to read older saved exams. New marking criteria live in ExamMarkingScheme. */
  markingScheme?: string;
  markingDescription?: string;
  markingInstructions?: string;
  rubrics?: string[];
  assignedExaminerId?: string;
  options?: QuestionOption[];
  correctOption?: string; // e.g. "A"
  subQuestions?: SubQuestion[];
  sectionInstructions?: string;
}

export interface ExamCandidate {
  id: string;
  examId: string;
  candidateId: string; // e.g. AD26-0047
  indexNumber?: string; // Human-facing Index Number
  name: string;
  classLevel: string;
  seatNumber?: string;
  email?: string;
  qrCodeData?: string;
  totalScore?: number;
  objectiveScore?: number;
  theoryScore?: number;
  score?: number;
  dipaEvaluated?: boolean;
  status?: string;
}

export interface PenAnnotation {
  id: string;
  pageNumber: number;
  type: "tick" | "cross" | "circle" | "highlight" | "strikethrough" | "text" | "score_box" | "pen_stroke";
  x: number; // Percentage (0-100) or pixel
  y: number; // Percentage (0-100) or pixel
  width?: number;
  height?: number;
  text?: string;
  score?: number;
  color?: string;
  pathData?: string; // SVG path data or points for freehand pen stroke
}

export interface ScriptPage {
  id?: string;
  scriptId?: string;
  pageNumber: number;
  imageUrl: string;
  qrDetected: boolean;
  detectedCandidateId?: string;
  detectedQuestionId?: string;
  status?: "valid" | "flagged" | "missing" | "unclear";
  annotations?: PenAnnotation[];
}

export interface ExamScript {
  id: string; // e.g. SCR-8F72K91
  examId: string;
  candidateId: string;
  indexNumber?: string;
  subject: string;
  status: "scanned" | "processing" | "marking" | "moderated" | "completed";
  pages: ScriptPage[];
  pagesCount: number;
  qrData: string;
  flagged: boolean;
  flagReason?: string;
  scannedAt: string;
  scannedBy?: string;
  originalPages?: ScriptPage[]; // Strictly preserved original script pages
  objectiveAnswers?: Record<string, string>; // questionId -> selected option e.g. "A"
  markedAt?: string;
  markedBy?: string;
  overallScore?: number;
  objectiveScore?: number;
  theoryScore?: number;
  overallGrade?: string;
  examinerComments?: string;
}

export interface MarkingItem {
  id: string;
  examId: string;
  scriptId: string;
  questionId: string;
  candidateId: string;
  questionTitle: string;
  maxMarks: number;
  markingDescription?: string;
  markingInstructions?: string;
  studentAnswerText?: string;
  studentAnswerImage?: string;
  dipaSuggestedMark?: number;
  dipaConfidence?: number; // 0 - 100
  dipaReasoning?: string;
  dipaSatisfiedCriteria?: string[];
  examinerId?: string;
  examinerMark?: number;
  examinerComments?: string;
  status: "pending" | "dipa_evaluated" | "examiner_marked" | "moderated" | "unclear_handwriting";
  claimedBy?: string;
  claimedAt?: string;
  markedAt?: string;
}

export interface ModerationRecord {
  id: string;
  examId: string;
  scriptId: string;
  questionId: string;
  originalMark: number;
  moderatedMark: number;
  moderatorId: string;
  moderatorName: string;
  comments: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface ExamResult {
  id: string;
  examId: string;
  candidateId: string;
  candidateName: string;
  subject?: string;
  totalMarks: number;
  maxTotalMarks?: number;
  maxPossibleMarks?: number;
  percentage?: number;
  percentageScore?: number;
  classRank?: number;
  grade: string; // e.g. A1, B2, C3
  status: "draft" | "verified" | "approved" | "released" | "generated";
  approvedBy?: string;
  approvedAt?: string;
}

export interface ExaminerAuditLog {
  id: string;
  examId?: string;
  organizationId?: string;
  actorId: string;
  actorName: string;
  actorRole: ExaminerRole;
  action: string;
  details: string;
  timestamp: string;
}

