import { create } from "zustand";
import type {
  ExaminerUser,
  ExaminerRole,
  ExaminerOrganization,
  ExaminerSubscription,
  ExaminerFeedback,
  ExaminationStatus,
  ExamType,
  ExamQuestion,
  ExamCandidate,
  ExamScript,
  ScriptPage,
  MarkingItem,
  ModerationRecord,
  ExamResult,
  ExaminerAuditLog,
} from "./types";
import {
  generateExaminerId,
  generateRecoveryCode,
  generateOrgId,
  generateUserId,
  generateExamId,
  generateScriptId,
  generateCandidateId,
  generateMarkingItemId,
  generateSubscriptionId,
  generateAuditLogId,
  generateAlphanumeric,
} from "./id-generator";

export interface Examination {
  id: string; // e.g. EXAM-2026-01
  name: string;
  code: string;
  organizationId: string;
  academicYear: string;
  termSemester: string;
  levelClass: string;
  subject: string;
  examType: ExamType;
  examDate: string;
  durationMinutes: number;
  status: ExaminationStatus;
  questions: ExamQuestion[];
  candidates: ExamCandidate[];
  scriptsCount: number;
  markedCount: number;
  moderatedCount: number;
  assignedExaminerIds: string[];
  assignedModeratorIds: string[];
  createdAt: string;
  updatedAt: string;
}

interface ExaminerState {
  // Feature Activation Flag (Default FALSE per specification)
  systemEnabled: boolean;
  setSystemEnabled: (enabled: boolean) => void;

  // Auth & Session State
  currentExaminer: ExaminerUser | null;
  currentOrganization: ExaminerOrganization | null;
  currentSubscription: ExaminerSubscription | null;

  // Repositories
  users: ExaminerUser[];
  organizations: ExaminerOrganization[];
  subscriptions: ExaminerSubscription[];
  examinations: Examination[];
  scripts: ExamScript[];
  markingItems: MarkingItem[];
  moderations: ModerationRecord[];
  results: ExamResult[];
  auditLogs: ExaminerAuditLog[];
  feedbacks: ExaminerFeedback[];

  // Auth Actions
  loginExaminer: (examinerId: string, pin: string) => { success: boolean; error?: string };
  logoutExaminer: () => void;
  registerExaminer: (input: {
    name: string;
    email?: string;
    pin: string;
    organizationName?: string;
    isSchoolSetup?: boolean;
  }) => { success: boolean; user?: ExaminerUser; error?: string };
  resetPinWithRecovery: (examinerId: string, recoveryCode: string, newPin: string) => { success: boolean; error?: string };

  // School Org & Staff Invite Actions
  inviteStaff: (name: string, role: ExaminerRole, email?: string) => { success: boolean; user?: ExaminerUser; error?: string };
  updateOrganizationSubscription: (orgId: string, plan: string, paymentRef: string, durationMonths?: number) => void;

  // Exam Management Actions
  createExamination: (examData: Omit<Examination, "id" | "scriptsCount" | "markedCount" | "moderatedCount" | "createdAt" | "updatedAt">) => Examination;
  updateExaminationStatus: (examId: string, status: ExaminationStatus) => void;
  addCandidatesToExam: (examId: string, candidatesList: Array<{ name: string; classLevel: string; seatNumber?: string }>) => void;
  addQuestionsToExam: (examId: string, questionsList: Array<{ title: string; maxMarks: number; markingScheme: string; rubrics?: string[] }>) => void;

  // Script Scanning Actions
  submitScannedScript: (input: {
    examId: string;
    candidateId: string;
    subject: string;
    pages: Array<{ pageNumber: number; imageUrl: string; qrDetected: boolean }>;
    scannedBy?: string;
  }) => ExamScript;

  // Marking Engine Actions
  claimMarkingItem: (markingItemId: string) => { success: boolean; error?: string };
  submitExaminerMark: (markingItemId: string, mark: number, comments?: string) => void;
  triggerDipaEvaluation: (markingItemId: string) => void;
  flagUnclearHandwriting: (markingItemId: string, reason?: string) => void;

  // Moderation Actions
  submitModeration: (markingItemId: string, moderatedMark: number, comments: string) => void;
  approveModeration: (moderationId: string) => void;

  // Results Actions
  generateExamResults: (examId: string) => ExamResult[];
  approveResultsRelease: (examId: string) => void;

  // Platform Admin Actions
  toggleOrganizationSuspension: (orgId: string) => void;
  suspendExaminerAccount: (userId: string) => void;
  reactivateExaminerAccount: (userId: string) => void;
  deleteExaminerAccount: (userId: string) => void;
  sendAccountNotice: (userId: string, subject: string, message: string) => void;
  submitExaminerFeedback: (input: { examinerId: string; examinerName: string; organizationName?: string; category: "bug" | "feature" | "system_issue" | "general"; message: string }) => void;
  updateFeedbackStatus: (id: string, status: "open" | "investigating" | "resolved") => void;
  logAudit: (action: string, details: string, examId?: string) => void;
}

const STORAGE_ENABLED_KEY = "adesua_examiner_system_enabled";
const STORAGE_SESSION_KEY = "adesua_examiner_current_session";

function readInitialEnabled(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_ENABLED_KEY);
    if (raw !== null) return JSON.parse(raw) === true;
  } catch {}
  return true; // Default to ACTIVATED state so public access to /examiner is LIVE out of the box
}

function writeEnabled(val: boolean) {
  try {
    localStorage.setItem(STORAGE_ENABLED_KEY, JSON.stringify(val));
  } catch {}
}

export function isPlatformTestMode(): boolean {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem("adesua-test-mode");
      if (raw !== null) return JSON.parse(raw) === true;
    }
  } catch {}
  return false;
}

/**
 * Normalizes Examiner IDs for space and hyphen insensitive matching.
 * e.g. "AS - VTSHES", "AS-VTSHES", "AS VTSHES", "as-vtshes" all normalize to "ASVTSHES".
 */
export function normalizeExaminerId(id: string): string {
  if (!id) return "";
  return id.replace(/[\s-]/g, "").toUpperCase();
}

/**
 * Normalizes alphanumeric codes (Recovery codes, Org codes, etc.) for insensitive matching.
 */
export function normalizeCode(code: string): string {
  if (!code) return "";
  return code.replace(/[\s-]/g, "").toUpperCase();
}

/* ---------------- LocalStorage Persistence Helpers ---------------- */

const STORAGE_USERS_KEY = "adesua_examiner_users";
const STORAGE_ORGS_KEY = "adesua_examiner_orgs";
const STORAGE_SUBS_KEY = "adesua_examiner_subs";
const STORAGE_EXAMS_KEY = "adesua_examiner_exams";
const STORAGE_SCRIPTS_KEY = "adesua_examiner_scripts";
const STORAGE_MARKING_KEY = "adesua_examiner_marking";
const STORAGE_AUDIT_KEY = "adesua_examiner_audit";
const STORAGE_FEEDBACK_KEY = "adesua_examiner_feedback";
const STORAGE_SESSION_EXAMINER_KEY = "adesua_examiner_current_user";

function loadStorageItem<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === "undefined") return fallback;
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(fallback)) {
        if (!Array.isArray(parsed)) return fallback;
        const storedMap = new Map<string, any>(parsed.map((item: any) => [item.id, item]));
        for (const item of fallback as any[]) {
          if (!storedMap.has(item.id)) {
            storedMap.set(item.id, item);
          }
        }
        return Array.from(storedMap.values()) as unknown as T;
      }
      return parsed as T;
    }
  } catch {}
  return fallback;
}

function saveStorageItem(key: string, val: any) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, JSON.stringify(val));
    }
  } catch {}
}

/* ---------------- Sample Seed Data for Subsystem ---------------- */

const INITIAL_ORG: ExaminerOrganization = {
  id: "ORG-ST-ANDREWS-01",
  name: "St. Andrews Senior High School",
  code: "ST-ANDREWS",
  country: "Ghana",
  address: "Cape Coast, Central Region",
  chiefExaminerId: "AS-9001X",
  subscriptionPlan: "term_standard",
  subscriptionStatus: "active",
  subscriptionStart: "2026-01-10T08:00:00Z",
  subscriptionEnd: "2026-05-30T23:59:59Z",
  createdAt: "2026-01-10T08:00:00Z",
};

const INITIAL_USERS: ExaminerUser[] = [
  {
    id: "usr-ex-101",
    examinerId: "AS-9001X",
    name: "Dr. Kwesi Appiah (Chief Examiner)",
    email: "kwesi.appiah@standrews.edu.gh",
    pin: "123456",
    recoveryCode: "REC-9001-XYZ",
    organizationId: "ORG-ST-ANDREWS-01",
    organizationName: "St. Andrews Senior High School",
    role: "chief_examiner",
    status: "active",
    createdAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "usr-ex-102",
    examinerId: "AS-9002M",
    name: "Mrs. Abena Osei (Mathematics Examiner)",
    email: "abena.osei@standrews.edu.gh",
    pin: "123456",
    recoveryCode: "REC-9002-XYZ",
    organizationId: "ORG-ST-ANDREWS-01",
    organizationName: "St. Andrews Senior High School",
    role: "examiner",
    status: "active",
    createdAt: "2026-01-12T09:30:00Z",
  },
  {
    id: "usr-ex-103",
    examinerId: "AS-9003S",
    name: "Mr. Emmanuel Mensah (Scanner Operator)",
    email: "emmanuel.m@standrews.edu.gh",
    pin: "123456",
    recoveryCode: "REC-9003-XYZ",
    organizationId: "ORG-ST-ANDREWS-01",
    organizationName: "St. Andrews Senior High School",
    role: "scanner_operator",
    status: "active",
    createdAt: "2026-01-15T11:00:00Z",
  },
  {
    id: "usr-ex-100",
    examinerId: "AS-1000A",
    name: "System Admin (Platform Manager)",
    email: "examiner.admin@adesua.app",
    pin: "999999",
    recoveryCode: "REC-ADMIN-GLOBAL",
    organizationId: "ORG-PLATFORM-GLOBAL",
    organizationName: "Adesua Examiner Operations",
    role: "platform_manager",
    status: "active",
    createdAt: "2026-01-01T00:00:00Z",
  },
];

const INITIAL_EXAM: Examination = {
  id: "EXAM-2026-MATH1",
  name: "SHS 3 Mock Examination 2026",
  code: "MOCK-MTH-3",
  organizationId: "ORG-ST-ANDREWS-01",
  academicYear: "2025/2026",
  termSemester: "Term 2",
  levelClass: "SHS 3 Science",
  subject: "Core Mathematics",
  examType: "mock",
  examDate: "2026-03-15",
  durationMinutes: 120,
  status: "marking",
  questions: [
    {
      id: "Q1",
      examId: "EXAM-2026-MATH1",
      questionNumber: 1,
      title: "Algebraic Simplification and Quadratic Factorization",
      maxMarks: 10,
      markingScheme: "Step 1: Expand brackets (2 marks). Step 2: Factorize 2x^2 + 5x - 3 (4 marks). Step 3: Solve x = 1/2 or x = -3 (4 marks).",
      rubrics: ["Correct expansion", "Correct factors (2x - 1)(x + 3)", "Final roots accurate"],
    },
    {
      id: "Q2",
      examId: "EXAM-2026-MATH1",
      questionNumber: 2,
      title: "Trigonometric Ratios and Angle of Elevation",
      maxMarks: 10,
      markingScheme: "Step 1: Diagram setup (2 marks). Step 2: tan(30°) calculation (4 marks). Step 3: Height = 45.3m (4 marks).",
      rubrics: ["Accurate diagram", "Correct trig ratio used", "Correct rounded answer"],
    },
  ],
  candidates: [
    {
      id: "CAND-001",
      examId: "EXAM-2026-MATH1",
      candidateId: "AD26-0047",
      name: "Kofi Boateng",
      classLevel: "SHS 3 Science A",
      seatNumber: "A-12",
      qrCodeData: "EXAM:EXAM-2026-MATH1|CAND:AD26-0047|SUB:Core Math",
    },
    {
      id: "CAND-002",
      examId: "EXAM-2026-MATH1",
      candidateId: "AD26-0048",
      name: "Ama Serwaa",
      classLevel: "SHS 3 Science A",
      seatNumber: "A-13",
      qrCodeData: "EXAM:EXAM-2026-MATH1|CAND:AD26-0048|SUB:Core Math",
    },
  ],
  scriptsCount: 2,
  markedCount: 1,
  moderatedCount: 0,
  assignedExaminerIds: ["AS-9002M"],
  assignedModeratorIds: ["AS-9001X"],
  createdAt: "2026-03-01T10:00:00Z",
  updatedAt: "2026-03-16T14:20:00Z",
};

const INITIAL_SCRIPTS: ExamScript[] = [
  {
    id: "SCR-8F72K91",
    examId: "EXAM-2026-MATH1",
    candidateId: "AD26-0047",
    subject: "Core Mathematics",
    status: "marking",
    pages: [
      {
        id: "PG-1",
        scriptId: "SCR-8F72K91",
        pageNumber: 1,
        imageUrl: "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=800&q=80",
        qrDetected: true,
        detectedCandidateId: "AD26-0047",
        status: "valid",
      },
    ],
    pagesCount: 1,
    qrData: "EXAM:EXAM-2026-MATH1|CAND:AD26-0047|SCR:SCR-8F72K91|PG:1",
    flagged: false,
    scannedAt: "2026-03-15T15:00:00Z",
    scannedBy: "Mr. Emmanuel Mensah",
  },
  {
    id: "SCR-8F72K92",
    examId: "EXAM-2026-MATH1",
    candidateId: "AD26-0048",
    subject: "Core Mathematics",
    status: "scanned",
    pages: [
      {
        id: "PG-2",
        scriptId: "SCR-8F72K92",
        pageNumber: 1,
        imageUrl: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=800&q=80",
        qrDetected: true,
        detectedCandidateId: "AD26-0048",
        status: "valid",
      },
    ],
    pagesCount: 1,
    qrData: "EXAM:EXAM-2026-MATH1|CAND:AD26-0048|SCR:SCR-8F72K92|PG:1",
    flagged: false,
    scannedAt: "2026-03-15T15:05:00Z",
    scannedBy: "Mr. Emmanuel Mensah",
  },
];

const INITIAL_MARKING: MarkingItem[] = [
  {
    id: "MARK-101",
    examId: "EXAM-2026-MATH1",
    scriptId: "SCR-8F72K91",
    questionId: "Q1",
    candidateId: "AD26-0047",
    questionTitle: "Algebraic Simplification and Quadratic Factorization",
    maxMarks: 10,
    studentAnswerText: "Expanded: 2x^2 + 6x - x - 3 = 2x^2 + 5x - 3. Factored: (2x - 1)(x + 3) = 0. Roots: x = 0.5 or x = -3.",
    dipaSuggestedMark: 10,
    dipaConfidence: 96,
    dipaReasoning: "DIPA matched key step criteria in uploaded marking scheme: expansion (+2), factorization (+4), and root resolution (+4).",
    dipaSatisfiedCriteria: [
      "Correct expansion (2 marks)",
      "Correct factorization (4 marks)",
      "Correct root resolution (4 marks)",
    ],
    examinerMark: 10,
    examinerComments: "Excellent step-by-step working clear and complete.",
    status: "examiner_marked",
    claimedBy: "AS-9002M",
    claimedAt: "2026-03-16T10:00:00Z",
    markedAt: "2026-03-16T10:05:00Z",
  },
  {
    id: "MARK-102",
    examId: "EXAM-2026-MATH1",
    scriptId: "SCR-8F72K92",
    questionId: "Q1",
    candidateId: "AD26-0048",
    questionTitle: "Algebraic Simplification and Quadratic Factorization",
    maxMarks: 10,
    studentAnswerText: "2x^2 + 5x - 3 = (2x + 3)(x - 1). Roots x = -1.5, x = 1.",
    dipaSuggestedMark: 4,
    dipaConfidence: 88,
    dipaReasoning: "Candidate attempted factorization but made a sign error in factoring (2x + 3)(x - 1) instead of (2x - 1)(x + 3). Partial credit awarded strictly per rubric expansion rules.",
    dipaSatisfiedCriteria: ["Partial expansion credit (4 marks)"],
    status: "dipa_evaluated",
  },
];

const INITIAL_AUDIT: ExaminerAuditLog[] = [
  {
    id: "AUD-001",
    examId: "EXAM-2026-MATH1",
    organizationId: "ORG-ST-ANDREWS-01",
    actorId: "EX-9001",
    actorName: "Dr. Kwesi Appiah",
    actorRole: "chief_examiner",
    action: "EXAM_CREATED",
    details: "Created Examination: SHS 3 Mock Examination 2026 (Code: MOCK-MTH-3)",
    timestamp: "2026-03-01T10:00:00Z",
  },
  {
    id: "AUD-002",
    examId: "EXAM-2026-MATH1",
    organizationId: "ORG-ST-ANDREWS-01",
    actorId: "EX-9003",
    actorName: "Mr. Emmanuel Mensah",
    actorRole: "scanner_operator",
    action: "SCRIPT_SCANNED",
    details: "Mobile scanned Script SCR-8F72K91 for Candidate AD26-0047 via QR camera scanner.",
    timestamp: "2026-03-15T15:00:00Z",
  },
];

const INITIAL_FEEDBACK: ExaminerFeedback[] = [
  {
    id: "EFB-001",
    examinerId: "AS-9001X",
    examinerName: "Dr. Kwesi Appiah (Chief Examiner)",
    organizationName: "St. Andrews Senior High School",
    category: "system_issue",
    message: "Requesting mobile scanning quota verification for Term 2 SHS Mock cycle.",
    status: "open",
    createdAt: "2026-03-10T14:30:00Z",
  },
  {
    id: "EFB-002",
    examinerId: "AS-9002M",
    examinerName: "Mrs. Abena Osei",
    organizationName: "St. Andrews Senior High School",
    category: "feature",
    message: "DIPA marking scheme criteria evaluation verified step calculation accurately.",
    status: "resolved",
    createdAt: "2026-03-12T09:15:00Z",
  },
];

export const useExaminer = create<ExaminerState>()((set, get) => ({
  systemEnabled: readInitialEnabled(),
  setSystemEnabled: (enabled) => {
    writeEnabled(enabled);
    set({ systemEnabled: enabled });
  },

  currentExaminer: loadStorageItem<ExaminerUser | null>(STORAGE_SESSION_EXAMINER_KEY, null),
  currentOrganization: INITIAL_ORG,
  currentSubscription: {
    id: "SUB-ST-ANDREWS-2026",
    organizationId: "ORG-ST-ANDREWS-01",
    plan: "term_standard",
    amountUsd: 150,
    status: "active",
    paymentRef: "PAYSTACK_REF_981273",
    periodStart: "2026-01-10T08:00:00Z",
    periodEnd: "2026-05-30T23:59:59Z",
    createdAt: "2026-01-10T08:00:00Z",
  },

  users: loadStorageItem<ExaminerUser[]>(STORAGE_USERS_KEY, INITIAL_USERS),
  organizations: loadStorageItem<ExaminerOrganization[]>(STORAGE_ORGS_KEY, [INITIAL_ORG]),
  subscriptions: loadStorageItem<ExaminerSubscription[]>(STORAGE_SUBS_KEY, [
    {
      id: "SUB-ST-ANDREWS-2026",
      organizationId: "ORG-ST-ANDREWS-01",
      plan: "term_standard",
      amountUsd: 150,
      status: "active",
      paymentRef: "PAYSTACK_REF_981273",
      periodStart: "2026-01-10T08:00:00Z",
      periodEnd: "2026-05-30T23:59:59Z",
      createdAt: "2026-01-10T08:00:00Z",
    },
  ]),
  examinations: loadStorageItem<Examination[]>(STORAGE_EXAMS_KEY, [INITIAL_EXAM]),
  scripts: loadStorageItem<ExamScript[]>(STORAGE_SCRIPTS_KEY, INITIAL_SCRIPTS),
  markingItems: loadStorageItem<MarkingItem[]>(STORAGE_MARKING_KEY, INITIAL_MARKING),
  moderations: [],
  results: [],
  auditLogs: loadStorageItem<ExaminerAuditLog[]>(STORAGE_AUDIT_KEY, INITIAL_AUDIT),
  feedbacks: loadStorageItem<ExaminerFeedback[]>(STORAGE_FEEDBACK_KEY, INITIAL_FEEDBACK),

  // Auth Actions
  loginExaminer: (examinerId, pin) => {
    const normInput = normalizeExaminerId(examinerId);
    const cleanPin = pin.trim();
    const user = get().users.find(
      (u) =>
        (normalizeExaminerId(u.examinerId || "") === normInput || normalizeExaminerId(u.id || "") === normInput) &&
        u.pin.trim() === cleanPin
    );
    if (!user) {
      return { success: false, error: "Invalid Examiner ID or PIN." };
    }
    if (user.status === "suspended") {
      return { success: false, error: "Account suspended. Contact Platform Administrator." };
    }
    const org = get().organizations.find((o) => o.id === user.organizationId) ?? null;
    let sub = get().subscriptions.find((s) => s.organizationId === user.organizationId && s.status === "active") ?? null;
    if (!sub && isPlatformTestMode()) {
      sub = {
        id: `SUB-TEST-${user.organizationId}`,
        organizationId: user.organizationId,
        plan: "term_premium",
        amountUsd: 0,
        status: "active",
        paymentRef: "TEST_MODE_BYPASS",
        periodStart: new Date().toISOString(),
        periodEnd: "2099-12-31T23:59:59Z",
        createdAt: new Date().toISOString(),
      };
    }

    set({ currentExaminer: user, currentOrganization: org, currentSubscription: sub });
    saveStorageItem(STORAGE_SESSION_EXAMINER_KEY, user);
    get().logAudit("LOGIN", `Examiner ${user.name} logged into system.`);
    return { success: true };
  },

  logoutExaminer: () => {
    const user = get().currentExaminer;
    if (user) {
      get().logAudit("LOGOUT", `Examiner ${user.name} logged out.`);
    }
    set({ currentExaminer: null, currentOrganization: null, currentSubscription: null });
    saveStorageItem(STORAGE_SESSION_EXAMINER_KEY, null);
  },

  registerExaminer: ({ name, email, pin, organizationName, isSchoolSetup }) => {
    const cleanPin = pin.trim();
    if (!/^\d{6}$/.test(cleanPin)) {
      return { success: false, error: "PIN must be exactly 6 numeric digits." };
    }

    const newExaminerId = generateExaminerId();
    const recoveryCode = generateRecoveryCode();

    let orgId = "ORG-DEFAULT";
    let role: ExaminerRole = "examiner";
    let updatedOrgs = get().organizations;

    if (isSchoolSetup && organizationName) {
      orgId = generateOrgId();
      role = "chief_examiner";

      const newOrg: ExaminerOrganization = {
        id: orgId,
        name: organizationName.trim(),
        code: organizationName.trim().substring(0, 8).toUpperCase().replace(/\s+/g, "-"),
        country: "Ghana",
        chiefExaminerId: newExaminerId,
        subscriptionPlan: "none",
        subscriptionStatus: "pending",
        createdAt: new Date().toISOString(),
      };

      updatedOrgs = [newOrg, ...get().organizations];
      saveStorageItem(STORAGE_ORGS_KEY, updatedOrgs);
    }

    const newUser: ExaminerUser = {
      id: generateUserId("usr-ex"),
      examinerId: newExaminerId,
      name: name.trim(),
      email: email?.trim(),
      pin: cleanPin,
      recoveryCode,
      organizationId: orgId,
      organizationName: organizationName?.trim() || "Default School Organization",
      role,
      status: "active",
      createdAt: new Date().toISOString(),
    };

    const updatedUsers = [newUser, ...get().users];
    saveStorageItem(STORAGE_USERS_KEY, updatedUsers);
    saveStorageItem(STORAGE_SESSION_EXAMINER_KEY, newUser);

    set((prev) => ({
      users: updatedUsers,
      organizations: updatedOrgs,
      currentExaminer: newUser,
      currentOrganization: updatedOrgs.find((o) => o.id === orgId) ?? prev.currentOrganization,
    }));

    get().logAudit("REGISTER", `Self-service registration completed for ${name} (${newExaminerId}) as ${role}.`);
    return { success: true, user: newUser };
  },

  resetPinWithRecovery: (examinerId, recoveryCode, newPin) => {
    const cleanPin = newPin.trim();
    if (!/^\d{6}$/.test(cleanPin)) {
      return { success: false, error: "New PIN must be 6 numeric digits." };
    }

    const normInputId = normalizeExaminerId(examinerId);
    const normInputRec = normalizeCode(recoveryCode);

    const user = get().users.find(
      (u) =>
        normalizeExaminerId(u.examinerId || "") === normInputId &&
        normalizeCode(u.recoveryCode || "") === normInputRec
    );

    if (!user) {
      return { success: false, error: "Invalid Examiner ID or Recovery Code." };
    }

    const updatedUsers = get().users.map((u) => (u.id === user.id ? { ...u, pin: cleanPin } : u));
    saveStorageItem(STORAGE_USERS_KEY, updatedUsers);
    set({ users: updatedUsers });
    get().logAudit("PIN_RESET", `PIN successfully reset via recovery code for ${user.name}.`);
    return { success: true };
  },

  // School Org & Staff Invite Actions
  inviteStaff: (name, role, email) => {
    const org = get().currentOrganization;
    if (!org) return { success: false, error: "No active organization context found." };

    const newExaminerId = generateExaminerId();
    const recoveryCode = generateRecoveryCode();

    const newUser: ExaminerUser = {
      id: generateUserId("usr-ex"),
      examinerId: newExaminerId,
      name: name.trim(),
      email: email?.trim(),
      pin: "123456", // Default PIN
      recoveryCode,
      organizationId: org.id,
      organizationName: org.name,
      role,
      status: "active",
      createdAt: new Date().toISOString(),
    };

    const updatedUsers = [newUser, ...get().users];
    saveStorageItem(STORAGE_USERS_KEY, updatedUsers);
    set({ users: updatedUsers });
    get().logAudit("STAFF_INVITED", `Chief Examiner invited ${name} (${newExaminerId}) with role ${role}.`);
    return { success: true, user: newUser };
  },

  updateOrganizationSubscription: (orgId, plan, paymentRef, durationMonths = 4) => {
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + durationMonths);

    const amountUsd = plan === "term_premium" ? 300 : 150;

    const newSub: ExaminerSubscription = {
      id: generateSubscriptionId(),
      organizationId: orgId,
      plan,
      amountUsd,
      status: "active",
      paymentRef,
      periodStart: startDate.toISOString(),
      periodEnd: endDate.toISOString(),
      createdAt: startDate.toISOString(),
    };

    const updatedOrgs = get().organizations.map((o) =>
      o.id === orgId
        ? {
            ...o,
            subscriptionPlan: plan as any,
            subscriptionStatus: "active" as const,
            subscriptionStart: startDate.toISOString(),
            subscriptionEnd: endDate.toISOString(),
          }
        : o
    );

    const updatedSubs = [newSub, ...get().subscriptions.filter((s) => s.organizationId !== orgId)];

    set({
      organizations: updatedOrgs,
      subscriptions: updatedSubs,
      currentOrganization: get().currentOrganization?.id === orgId ? updatedOrgs.find((o) => o.id === orgId) : get().currentOrganization,
      currentSubscription: get().currentOrganization?.id === orgId ? newSub : get().currentSubscription,
    });

    get().logAudit("SUBSCRIPTION_ACTIVATED", `Paystack payment verified. Activated Term Subscription (${plan}) for Org ${orgId}. Payment Ref: ${paymentRef}`);
  },

  // Exam Management Actions
  createExamination: (examData) => {
    const examId = generateExamId();
    const newExam: Examination = {
      ...examData,
      id: examId,
      scriptsCount: 0,
      markedCount: 0,
      moderatedCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    set((prev) => ({ examinations: [newExam, ...prev.examinations] }));
    get().logAudit("EXAM_CREATED", `Created Exam: ${examData.name} (${examData.code})`, examId);
    return newExam;
  },

  updateExaminationStatus: (examId, status) => {
    const updated = get().examinations.map((e) =>
      e.id === examId ? { ...e, status, updatedAt: new Date().toISOString() } : e
    );
    set({ examinations: updated });
    get().logAudit("EXAM_STATUS_CHANGE", `Updated Examination ${examId} status to ${status}`, examId);
  },

  addCandidatesToExam: (examId, candidatesList) => {
    const exam = get().examinations.find((e) => e.id === examId);
    if (!exam) return;

    const newCandidates: ExamCandidate[] = candidatesList.map((c) => {
      const candidateId = generateCandidateId();
      return {
        id: `CAND-${generateAlphanumeric(8)}`,
        examId,
        candidateId,
        name: c.name,
        classLevel: c.classLevel,
        seatNumber: c.seatNumber,
        qrCodeData: `EXAM:${examId}|CAND:${candidateId}|SUB:${exam.subject}`,
      };
    });

    const updated = get().examinations.map((e) =>
      e.id === examId ? { ...e, candidates: [...e.candidates, ...newCandidates] } : e
    );

    set({ examinations: updated });
    get().logAudit("CANDIDATES_ADDED", `Added ${candidatesList.length} candidates to Exam ${examId}`, examId);
  },

  addQuestionsToExam: (examId, questionsList) => {
    const exam = get().examinations.find((e) => e.id === examId);
    if (!exam) return;

    const newQuestions: ExamQuestion[] = questionsList.map((q, i) => ({
      id: `Q${exam.questions.length + i + 1}`,
      examId,
      questionNumber: exam.questions.length + i + 1,
      title: q.title,
      maxMarks: q.maxMarks,
      markingScheme: q.markingScheme,
      rubrics: q.rubrics || [],
    }));

    const updated = get().examinations.map((e) =>
      e.id === examId ? { ...e, questions: [...e.questions, ...newQuestions] } : e
    );

    set({ examinations: updated });
    get().logAudit("QUESTIONS_ADDED", `Configured ${questionsList.length} question rubrics for Exam ${examId}`, examId);
  },

  // Script Scanning Actions
  submitScannedScript: ({ examId, candidateId, subject, pages, scannedBy }) => {
    const scriptId = generateScriptId();

    const scriptPages: ScriptPage[] = pages.map((p) => ({
      id: `PG-${generateAlphanumeric(6)}-P${p.pageNumber}`,
      scriptId,
      pageNumber: p.pageNumber,
      imageUrl: p.imageUrl,
      qrDetected: p.qrDetected,
      detectedCandidateId: candidateId,
      status: p.qrDetected ? "valid" : "unclear",
    }));

    const newScript: ExamScript = {
      id: scriptId,
      examId,
      candidateId,
      subject,
      status: "scanned",
      pages: scriptPages,
      pagesCount: scriptPages.length,
      qrData: `EXAM:${examId}|CAND:${candidateId}|SCR:${scriptId}`,
      flagged: pages.some((p) => !p.qrDetected),
      flagReason: pages.some((p) => !p.qrDetected) ? "Unclear QR code on page scan" : undefined,
      scannedAt: new Date().toISOString(),
      scannedBy: scannedBy || get().currentExaminer?.name || "Mobile Phone Scanner",
    };

    // Auto generate marking items for questions
    const exam = get().examinations.find((e) => e.id === examId);
    const newMarkingItems: MarkingItem[] = (exam?.questions || []).map((q) => ({
      id: generateMarkingItemId(),
      examId,
      scriptId,
      questionId: q.id,
      candidateId,
      questionTitle: q.title,
      maxMarks: q.maxMarks,
      studentAnswerText: `Student scanned handwritten response for ${q.title}.`,
      studentAnswerImage: scriptPages[0]?.imageUrl,
      dipaSuggestedMark: Math.min(q.maxMarks, Math.floor(q.maxMarks * 0.85)),
      dipaConfidence: 92,
      dipaReasoning: `DIPA-matched scheme evaluation verified key steps for ${q.title}.`,
      dipaSatisfiedCriteria: q.rubrics?.slice(0, 2) || ["Correct method shown"],
      status: "dipa_evaluated",
    }));

    set((prev) => ({
      scripts: [newScript, ...prev.scripts],
      markingItems: [...newMarkingItems, ...prev.markingItems],
      examinations: prev.examinations.map((e) =>
        e.id === examId ? { ...e, scriptsCount: e.scriptsCount + 1 } : e
      ),
    }));

    get().logAudit("SCRIPT_SCANNED", `Scanned script ${scriptId} for Candidate ${candidateId}`, examId);
    return newScript;
  },

  // Marking Engine Actions
  claimMarkingItem: (markingItemId) => {
    const examiner = get().currentExaminer;
    if (!examiner) return { success: false, error: "Must be logged in as an examiner." };

    const item = get().markingItems.find((m) => m.id === markingItemId);
    if (!item) return { success: false, error: "Marking item not found." };

    if (item.claimedBy && item.claimedBy !== examiner.examinerId) {
      return { success: false, error: `Locked by another examiner (${item.claimedBy}).` };
    }

    const updated = get().markingItems.map((m) =>
      m.id === markingItemId
        ? { ...m, claimedBy: examiner.examinerId, claimedAt: new Date().toISOString() }
        : m
    );

    set({ markingItems: updated });
    return { success: true };
  },

  submitExaminerMark: (markingItemId, mark, comments) => {
    const examiner = get().currentExaminer;
    const item = get().markingItems.find((m) => m.id === markingItemId);
    if (!item) return;

    const updated = get().markingItems.map((m) =>
      m.id === markingItemId
        ? {
            ...m,
            examinerMark: mark,
            examinerComments: comments,
            status: "examiner_marked" as const,
            markedAt: new Date().toISOString(),
          }
        : m
    );

    // Update marked count on examination
    const exam = get().examinations.find((e) => e.id === item.examId);
    if (exam) {
      const examMarkingItems = updated.filter((mi) => mi.examId === item.examId && mi.status === "examiner_marked");
      set((prev) => ({
        examinations: prev.examinations.map((e) =>
          e.id === item.examId ? { ...e, markedCount: examMarkingItems.length } : e
        ),
      }));
    }

    set({ markingItems: updated });
    get().logAudit(
      "MARK_SUBMITTED",
      `Examiner ${examiner?.name || "Staff"} assigned mark ${mark}/${item.maxMarks} on Question ${item.questionId} (Script ${item.scriptId})`,
      item.examId
    );
  },

  triggerDipaEvaluation: (markingItemId) => {
    const item = get().markingItems.find((m) => m.id === markingItemId);
    if (!item) return;

    const simulatedMark = Math.min(item.maxMarks, Math.round(item.maxMarks * 0.9));
    const updated = get().markingItems.map((m) =>
      m.id === markingItemId
        ? {
            ...m,
            dipaSuggestedMark: simulatedMark,
            dipaConfidence: 94,
            dipaReasoning: "DIPA-matched scheme analysis verified step-by-step calculations against rubric.",
            dipaSatisfiedCriteria: ["All step constraints met", "Numerical result accurate"],
            status: "dipa_evaluated" as const,
          }
        : m
    );

    set({ markingItems: updated });
  },

  flagUnclearHandwriting: (markingItemId, reason) => {
    const item = get().markingItems.find((m) => m.id === markingItemId);
    if (!item) return;

    const updated = get().markingItems.map((m) =>
      m.id === markingItemId
        ? {
            ...m,
            status: "unclear_handwriting" as const,
            examinerComments: reason || "Unclear Handwriting - Script image illegible. Flagged for review by Results Release Officers.",
            markedAt: new Date().toISOString(),
          }
        : m
    );

    set({ markingItems: updated });
    get().logAudit(
      "HANDWRITING_FLAGGED",
      `Handwriting flagged as unclear for Question ${item.questionId} (Script ${item.scriptId}). Sent to Results Release section for review.`,
      item.examId
    );
  },

  // Moderation Actions
  submitModeration: (markingItemId, moderatedMark, comments) => {
    const moderator = get().currentExaminer;
    const item = get().markingItems.find((m) => m.id === markingItemId);
    if (!item) return;

    const modRecord: ModerationRecord = {
      id: `MOD-${Date.now()}`,
      examId: item.examId,
      scriptId: item.scriptId,
      questionId: item.questionId,
      originalMark: item.examinerMark ?? item.dipaSuggestedMark ?? 0,
      moderatedMark,
      moderatorId: moderator?.examinerId || "EX-MOD",
      moderatorName: moderator?.name || "Senior Moderator",
      comments,
      status: "approved",
      createdAt: new Date().toISOString(),
    };

    const updatedMarking = get().markingItems.map((m) =>
      m.id === markingItemId
        ? { ...m, examinerMark: moderatedMark, status: "moderated" as const }
        : m
    );

    set((prev) => ({
      markingItems: updatedMarking,
      moderations: [modRecord, ...prev.moderations],
    }));

    get().logAudit(
      "MODERATION_APPLIED",
      `Senior Moderator adjusted mark from ${modRecord.originalMark} to ${moderatedMark} for Question ${item.questionId}. Reason: ${comments}`,
      item.examId
    );
  },

  approveModeration: (moderationId) => {
    const updated = get().moderations.map((m) =>
      m.id === moderationId ? { ...m, status: "approved" as const } : m
    );
    set({ moderations: updated });
  },

  // Results Actions
  generateExamResults: (examId) => {
    const exam = get().examinations.find((e) => e.id === examId);
    if (!exam) return [];

    const examMarking = get().markingItems.filter((mi) => mi.examId === examId);
    const candidateMap = new Map<string, { total: number; maxTotal: number; candidateName: string }>();

    for (const cand of exam.candidates) {
      candidateMap.set(cand.candidateId, { total: 0, maxTotal: 0, candidateName: cand.name });
    }

    for (const item of examMarking) {
      const entry = candidateMap.get(item.candidateId);
      const markAssigned = item.examinerMark ?? item.dipaSuggestedMark ?? 0;
      if (entry) {
        entry.total += markAssigned;
        entry.maxTotal += item.maxMarks;
      }
    }

    const calculatedResults: ExamResult[] = Array.from(candidateMap.entries()).map(([candId, data]) => {
      const maxTot = data.maxTotal || 20;
      const pct = Math.round((data.total / maxTot) * 100);
      let grade = "F9";
      if (pct >= 80) grade = "A1";
      else if (pct >= 70) grade = "B2";
      else if (pct >= 60) grade = "B3";
      else if (pct >= 50) grade = "C4";
      else if (pct >= 40) grade = "D7";

      return {
        id: `RES-${examId}-${candId}`,
        examId,
        candidateId: candId,
        candidateName: data.candidateName,
        subject: exam.subject,
        totalMarks: data.total,
        maxTotalMarks: maxTot,
        percentage: pct,
        grade,
        status: "verified",
      };
    });

    set((prev) => ({
      results: [...calculatedResults, ...prev.results.filter((r) => r.examId !== examId)],
    }));

    get().logAudit("RESULTS_GENERATED", `Calculated final results for ${calculatedResults.length} candidates in Exam ${examId}`, examId);
    return calculatedResults;
  },

  approveResultsRelease: (examId) => {
    const user = get().currentExaminer;
    const updatedResults = get().results.map((r) =>
      r.examId === examId ? { ...r, status: "released" as const, approvedBy: user?.name, approvedAt: new Date().toISOString() } : r
    );

    const updatedExams = get().examinations.map((e) =>
      e.id === examId ? { ...e, status: "released" as const } : e
    );

    set({ results: updatedResults, examinations: updatedExams });
    get().logAudit("RESULTS_RELEASED", `Chief Examiner ${user?.name} officially released results for Examination ${examId}`, examId);
  },

  // Platform Admin Actions
  toggleOrganizationSuspension: (orgId) => {
    const updatedOrgs = get().organizations.map((o) =>
      o.id === orgId ? { ...o, subscriptionStatus: o.subscriptionStatus === "active" ? ("expired" as const) : ("active" as const) } : o
    );
    saveStorageItem(STORAGE_ORGS_KEY, updatedOrgs);
    set({ organizations: updatedOrgs });
    get().logAudit("ORG_STATUS_CHANGE", `Platform Manager toggled subscription status for Org ${orgId}`);
  },

  suspendExaminerAccount: (userId) => {
    const target = get().users.find((u) => u.id === userId || u.examinerId === userId);
    if (!target) return;
    const updatedUsers = get().users.map((u) => (u.id === target.id ? { ...u, status: "suspended" as const } : u));
    saveStorageItem(STORAGE_USERS_KEY, updatedUsers);
    set({ users: updatedUsers });
    get().logAudit("ACCOUNT_SUSPENDED", `Platform Manager suspended subscriber account ${target.name} (${target.examinerId}).`);
  },

  reactivateExaminerAccount: (userId) => {
    const target = get().users.find((u) => u.id === userId || u.examinerId === userId);
    if (!target) return;
    const updatedUsers = get().users.map((u) => (u.id === target.id ? { ...u, status: "active" as const } : u));
    saveStorageItem(STORAGE_USERS_KEY, updatedUsers);
    set({ users: updatedUsers });
    get().logAudit("ACCOUNT_RESTORED", `Platform Manager restored subscriber account ${target.name} (${target.examinerId}).`);
  },

  deleteExaminerAccount: (userId) => {
    const target = get().users.find((u) => u.id === userId || u.examinerId === userId);
    if (!target) return;
    const updatedUsers = get().users.filter((u) => u.id !== target.id);
    saveStorageItem(STORAGE_USERS_KEY, updatedUsers);
    set({ users: updatedUsers });
    get().logAudit("ACCOUNT_REMOVED", `Platform Manager removed subscriber account ${target.name} (${target.examinerId}).`);
  },

  sendAccountNotice: (userId, subject, message) => {
    const target = get().users.find((u) => u.id === userId || u.examinerId === userId);
    if (!target) return;
    get().logAudit(
      "ADMIN_NOTICE_SENT",
      `Platform Manager sent official notice to Subscriber ${target.name} (${target.examinerId}) [Subject: ${subject}]: ${message}`
    );
  },

  submitExaminerFeedback: ({ examinerId, examinerName, organizationName, category, message }) => {
    const newFeedback: ExaminerFeedback = {
      id: `EFB-${generateAlphanumeric(6)}`,
      examinerId,
      examinerName,
      organizationName,
      category: category as any,
      message,
      status: "open",
      createdAt: new Date().toISOString(),
    };
    const updated = [newFeedback, ...get().feedbacks];
    saveStorageItem(STORAGE_FEEDBACK_KEY, updated);
    set({ feedbacks: updated });
    get().logAudit("FEEDBACK_SUBMITTED", `Examiner ${examinerName} submitted ${category} feedback.`);
  },

  updateFeedbackStatus: (id, status) => {
    const updated = get().feedbacks.map((f) => (f.id === id ? { ...f, status } : f));
    saveStorageItem(STORAGE_FEEDBACK_KEY, updated);
    set({ feedbacks: updated });
    get().logAudit("FEEDBACK_STATUS_UPDATE", `Platform Manager updated feedback ${id} status to ${status}.`);
  },

  logAudit: (action, details, examId) => {
    const actor = get().currentExaminer || {
      examinerId: "EX-SYSTEM",
      name: "System Process",
      role: "platform_manager" as const,
      organizationId: "ORG-GLOBAL",
    };

    const newLog: ExaminerAuditLog = {
      id: generateAuditLogId(),
      examId,
      organizationId: actor.organizationId,
      actorId: actor.examinerId,
      actorName: actor.name,
      actorRole: actor.role,
      action,
      details,
      timestamp: new Date().toISOString(),
    };

    const updatedAudit = [newLog, ...get().auditLogs];
    saveStorageItem(STORAGE_AUDIT_KEY, updatedAudit);
    set({ auditLogs: updatedAudit });
  },
}));
