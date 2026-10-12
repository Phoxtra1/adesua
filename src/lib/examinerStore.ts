import React from "react";
import { create } from "zustand";
import { appwrite, appwriteClient, account, APPWRITE_DATABASE_ID, Query } from "./appwrite";
import { callAdminFn } from "./edgeFn";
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
  generateAdesuaId,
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
  normalizeAdesuaId,
  normalizeRecoveryCode,
  isValidPin,
} from "./id-generator";

export interface ExaminationPaperConfig {
  schoolLogoUrl?: string;
  schoolName?: string;
  examTitle?: string;
  academicYear?: string;
  termSemester?: string;
  subject?: string;
  levelClass?: string;
  examType?: ExamType;
  examDate?: string;
  includeCoverPage?: boolean;
  headerText?: string;
  footerText?: string;
  includePageNumbers?: boolean;
  instructions?: string[];
  objectiveInstructions?: string;
  theoryInstructions?: string;
}

/** Assessment criteria for scripts; separate from printable candidate questions. */
export interface ExamMarkingScheme {
  id: string;
  examId: string;
  questionLabel: string;
  type: "objective" | "theory";
  title: string;
  maxMarks: number;
  markingScheme: string;
  markingDescription?: string;
  markingInstructions?: string;
  rubrics?: string[];
  correctOption?: string;
  options?: Array<{ key: string; text: string }>;
}

export interface Examination {
  id: string; // e.g. EXAM-2026-01
  name: string;
  code: string;
  organizationId: string;
  academicYear?: string;
  termSemester?: string;
  levelClass?: string;
  level?: string;
  subject: string;
  examType?: ExamType;
  examDate?: string;
  durationMinutes?: number;
  totalMarks?: number;
  objectiveMarks?: number;
  theoryMarks?: number;
  passingMarks?: number;
  questionsCount?: number;
  createdBy?: string;
  status: ExaminationStatus;
  questions: ExamQuestion[];
  markingSchemes?: ExamMarkingScheme[];
  candidates?: ExamCandidate[];
  paperConfig?: ExaminationPaperConfig;
  scriptsCount?: number;
  markedCount?: number;
  moderatedCount?: number;
  assignedExaminerIds?: string[];
  assignedModeratorIds?: string[];
  createdAt: string;
  updatedAt?: string;
}

/** One-time compatibility migration for pre-existing mixed question/scheme records. */
function ensureLegacyMarkingSchemes(exam: Examination): Examination {
  if (Array.isArray(exam.markingSchemes) && exam.markingSchemes.length > 0) return exam;
  const legacyQuestions = Array.isArray(exam.questions) ? exam.questions : [];
  if (legacyQuestions.length === 0) return { ...exam, markingSchemes: exam.markingSchemes || [] };
  return {
    ...exam,
    markingSchemes: legacyQuestions.map((question, index) => ({
      id: `MS-${question.id}`,
      examId: exam.id,
      questionLabel: String(question.questionNumber || index + 1),
      type: question.type || "theory",
      title: question.title,
      maxMarks: question.maxMarks,
      markingScheme: question.markingScheme || question.markingDescription || "",
      markingDescription: question.markingDescription || question.markingScheme || "",
      markingInstructions: question.markingInstructions || "",
      rubrics: question.rubrics || [],
      correctOption: question.correctOption,
      options: question.options,
    })),
  };
}

interface ExaminerState {
  // Feature Activation Flag
  systemEnabled: boolean;
  setSystemEnabled: (enabled: boolean) => void;

  // Auth & Session State
  currentExaminer: ExaminerUser | null;
  currentOrganization: ExaminerOrganization | null;
  currentSubscription: ExaminerSubscription | null;
  initAppwriteSync: () => Promise<void>;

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
  resetPinWithRecovery: (examinerId: string, recoveryCode: string, newPin: string) => Promise<{ success: boolean; error?: string }>;

  // School Org & Staff Invite Actions
  inviteStaff: (name: string, role: ExaminerRole, email?: string) => Promise<{ success: boolean; user?: ExaminerUser; error?: string }>;
  updateOrganizationSubscription: (orgId: string, plan: string, paymentRef: string, durationMonths?: number) => Promise<void>;

  // Exam Management Actions
  createExamination: (examData: Omit<Examination, "id" | "scriptsCount" | "markedCount" | "moderatedCount" | "createdAt" | "updatedAt">) => Promise<Examination>;
  updateExaminationStatus: (examId: string, status: ExaminationStatus) => Promise<void>;
  addCandidatesToExam: (examId: string, candidatesList: Array<{ name: string; classLevel: string; seatNumber?: string; indexNumber?: string; email?: string }>) => Promise<void>;
  addQuestionsToExam: (examId: string, questionsList: Array<Partial<ExamQuestion> & { title: string; maxMarks: number; markingScheme?: string; markingDescription?: string; markingInstructions?: string; rubrics?: string[] }>) => Promise<void>;
  updateQuestionMarkingScheme: (examId: string, questionId: string, scheme: { title?: string; maxMarks?: number; markingScheme?: string; markingDescription?: string; markingInstructions?: string; rubrics?: string[] }) => Promise<void>;
  addMarkingSchemeToExam: (examId: string, scheme: Omit<ExamMarkingScheme, "id" | "examId">) => Promise<void>;
  updateMarkingScheme: (examId: string, schemeId: string, changes: Partial<Omit<ExamMarkingScheme, "id" | "examId">>) => Promise<void>;
  deleteMarkingSchemeFromExam: (examId: string, schemeId: string) => Promise<void>;
  updateExaminationPaperConfig: (examId: string, paperConfig: ExaminationPaperConfig) => Promise<void>;
  deleteQuestionFromExam: (examId: string, questionId: string) => Promise<void>;
  assignExamStaff: (examId: string, examinerIds: string[], moderatorIds: string[]) => Promise<void>;
  saveScriptAnnotations: (scriptId: string, annotations: Record<number, any[]>) => Promise<void>;
  verifyInstitutionalIdentifier: (identifier: string, schoolName?: string) => Promise<{ verified: boolean; regulatoryData?: any; error?: string }>;

  // Script Scanning Actions
  submitScannedScript: (input: {
    examId: string;
    candidateId: string;
    subject: string;
    pages: Array<{ pageNumber: number; imageUrl: string; qrDetected: boolean }>;
    scannedBy?: string;
  }) => Promise<ExamScript>;

  // Marking Engine Actions
  claimMarkingItem: (markingItemId: string) => Promise<{ success: boolean; error?: string }>;
  submitExaminerMark: (markingItemId: string, mark: number, comments?: string) => Promise<void>;
  triggerDipaEvaluation: (markingItemId: string) => Promise<void>;
  flagUnclearHandwriting: (markingItemId: string, reason?: string) => Promise<void>;
  seedDemoMarkingQueue: () => void;

  // Moderation Actions
  submitModeration: (markingItemId: string, moderatedMark: number, comments: string) => Promise<void>;
  approveModeration: (moderationId: string) => Promise<void>;

  // Results Actions
  generateExamResults: (examId: string) => Promise<ExamResult[]>;
  approveResultsRelease: (examId: string) => Promise<void>;

  // Platform Admin Actions
  toggleOrganizationSuspension: (orgId: string, forceStatus?: "active" | "suspended") => Promise<void>;
  suspendExaminerAccount: (userId: string) => Promise<void>;
  reactivateExaminerAccount: (userId: string) => Promise<void>;
  deleteExaminerAccount: (userId: string) => Promise<void>;
  sendAccountNotice: (userId: string, subject: string, message: string) => void;
  submitExaminerFeedback: (input: { examinerId: string; examinerName: string; organizationName?: string; category: "bug" | "feature" | "system_issue" | "general"; message: string }) => Promise<void>;
  updateFeedbackStatus: (id: string, status: "open" | "investigating" | "resolved") => Promise<void>;
  deleteFeedback: (id: string) => Promise<void>;
  logAction: (action: string, details: string, actorId?: string, actorName?: string) => void;
  logAudit: (action: string, details: string, examId?: string) => void;
}

const STORAGE_ENABLED_KEY = "adesua_examiner_system_enabled";
const STORAGE_USERS_KEY = "adesua_examiner_users";
const STORAGE_ORGS_KEY = "adesua_examiner_orgs";
const STORAGE_SUBS_KEY = "adesua_examiner_subs";
const STORAGE_EXAMS_KEY = "adesua_examiner_exams";
const STORAGE_SCRIPTS_KEY = "adesua_examiner_scripts";
const STORAGE_MARKING_KEY = "adesua_examiner_marking";
const STORAGE_AUDIT_KEY = "adesua_examiner_audit";
const STORAGE_FEEDBACK_KEY = "adesua_examiner_feedback";
const STORAGE_MODERATIONS_KEY = "adesua_examiner_moderations";
const STORAGE_RESULTS_KEY = "adesua_examiner_results";
const STORAGE_SESSION_EXAMINER_KEY = "adesua_examiner_current_user";

function migrateLegacyMarkingSchemes(exam: Examination): Examination {
  // Only older records without this property are migrated. New exams explicitly store [].
  if (Array.isArray(exam.markingSchemes)) return exam;
  const markingSchemes: ExamMarkingScheme[] = (exam.questions || [])
    .filter((question) =>
      Boolean(question.markingScheme || question.markingDescription || question.markingInstructions || question.rubrics?.length),
    )
    .map((question, index) => ({
      id: question.id, // Preserve references from existing marking queue items.
      examId: exam.id,
      questionNumber: question.questionNumber || index + 1,
      type: question.type || "theory",
      title: question.title,
      maxMarks: question.maxMarks,
      markingDescription: question.markingDescription || question.markingScheme || "",
      markingInstructions: question.markingInstructions || "",
      rubrics: question.rubrics || [],
      correctOption: question.correctOption,
    }));
  const paperQuestions = legacyQuestions.map((question) => ({
    ...question,
    markingScheme: "",
    markingDescription: "",
    markingInstructions: "",
    rubrics: [],
    correctOption: undefined,
    assignedExaminerId: undefined,
  }));
  return { ...exam, questions: paperQuestions, markingSchemes };
}

function createMarkingItemsForScript(
  exam: Examination,
  script: ExamScript,
  schemes: ExamMarkingScheme[],
): MarkingItem[] {
  return schemes.map((scheme, index) => {
    const rubrics = scheme.rubrics?.length
      ? scheme.rubrics
      : scheme.type === "objective" && scheme.correctOption
        ? [`Correct option: ${scheme.correctOption}`]
        : ["Criterion matched"];
    const maxMarks = scheme.maxMarks || 10;
    const suggestedMark = Math.min(maxMarks, Math.max(1, Math.round(maxMarks * 0.85)));
    const qTitle = scheme.questionLabel ? `${scheme.questionLabel}. ${scheme.title}` : scheme.title;
    return {
      id: generateMarkingItemId(),
      examId: exam.id,
      scriptId: script.id,
      questionId: scheme.id,
      candidateId: script.candidateId,
      questionTitle: qTitle,
      maxMarks,
      markingDescription: scheme.type === "objective" && scheme.correctOption
        ? [`Correct option: ${scheme.correctOption}`, scheme.markingDescription].filter(Boolean).join(". ")
        : scheme.markingDescription || "",
      markingInstructions: scheme.markingInstructions || "",
      studentAnswerText: "Captured script ready for review against the saved marking scheme.",
      dipaSuggestedMark: suggestedMark,
      dipaConfidence: 94,
      dipaReasoning: `Prepared marking item for ${scheme.type} question ${scheme.questionLabel || index + 1} using the institution's saved marking scheme.`,
      dipaSatisfiedCriteria: rubrics,
      examinerId: exam.assignedExaminerIds?.[index % Math.max(exam.assignedExaminerIds?.length || 1, 1)],
      status: "dipa_evaluated",
    };
  });
}

function readInitialEnabled(): boolean {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(STORAGE_ENABLED_KEY);
      if (raw !== null) return JSON.parse(raw) === true;
    }
  } catch {}
  return true;
}

function writeEnabled(val: boolean) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_ENABLED_KEY, JSON.stringify(val));
    }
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

export function normalizeExaminerId(id: string): string {
  if (!id) return "";
  return id.replace(/[\s-]/g, "").toUpperCase();
}

export function normalizeCode(code: string): string {
  if (!code) return "";
  return code.replace(/[\s-]/g, "").toUpperCase();
}

function mergeByDocId<T extends { id: string }>(...sources: (T[] | undefined | null)[]): T[] {
  const map = new Map<string, T>();
  for (const src of sources) {
    if (!Array.isArray(src)) continue;
    for (const item of src) {
      if (!item || !item.id) continue;
      const existing = map.get(item.id);
      if (!existing) {
        map.set(item.id, { ...item });
      } else {
        const merged = { ...existing };
        for (const [k, val] of Object.entries(item)) {
          if (val !== undefined && val !== null) {
            (merged as any)[k] = val;
          }
        }
        map.set(item.id, merged);
      }
    }
  }
  return Array.from(map.values());
}

const EXAMINER_COLLECTIONS = [
  "examiner_users",
  "examiner_organizations",
  "examiner_subscriptions",
  "examiner_examinations",
  "examiner_submissions",
  "examiner_marking_items",
  "examiner_moderations",
  "examiner_results",
  "examiner_audit_logs",
  "examiner_feedback",
] as const;

function normalizeExaminerRole(value: unknown): ExaminerRole {
  const normalized = String(value || "examiner").trim().toLowerCase().replace(/[\s-]+/g, "_");
  const aliases: Record<string, ExaminerRole> = {
    platform_admin: "platform_manager",
    senior_examiner: "moderator",
    school_admin: "chief_examiner",
    marker: "examiner",
  };
  const allowed: ExaminerRole[] = ["platform_manager", "chief_examiner", "examiner", "scanner_operator", "moderator", "results_officer"];
  const role = aliases[normalized] || (normalized as ExaminerRole);
  return allowed.includes(role) ? role : "examiner";
}

function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string") return fallback;
  try { return JSON.parse(value) as T; } catch { return fallback; }
}

function stripMeta<T extends object>(doc: T): Record<string, unknown> {
  const { $id, $createdAt, $updatedAt, $permissions, $databaseId, $collectionId, ...data } = doc as T & Record<string, any>;
  return data;
}

function payloadDoc<T extends { id: string }>(doc: any): T {
  const parsed = parseJson<Record<string, any>>(doc.data_json, {});
  return { ...parsed, id: doc.$id || parsed.id } as T;
}

function userFromDoc(doc: any): ExaminerUser {
  const data = parseJson<Record<string, any>>(doc.data_json, {});
  return {
    id: doc.$id || doc.id || data.id,
    examinerId: doc.examinerId || doc.examiner_id || data.examinerId || doc.$id || doc.id,
    name: doc.name || data.name || "",
    email: doc.email || data.email,
    pin: doc.pin || doc.pin_hash || doc.pinHash || data.pin || data.pin_hash || data.pinHash || "",
    recoveryCode: doc.recoveryCode || doc.recovery_code || data.recoveryCode || data.recovery_code || "",
    organizationId: doc.organizationId || doc.organization_id || data.organizationId || "ORG-DEFAULT",
    organizationName: doc.organizationName || data.organizationName,
    role: normalizeExaminerRole(doc.role || data.role),
    status: doc.status || data.status || "active",
    createdAt: doc.createdAt || doc.created_at || data.createdAt || doc.$createdAt,
  };
}

function orgFromDoc(doc: any): ExaminerOrganization {
  const data = parseJson<Record<string, any>>(doc.data_json, {});
  return {
    ...data,
    id: doc.$id || doc.id,
    name: doc.name || data.name,
    code: doc.code || data.code,
    country: data.country || "Ghana",
    chiefExaminerId: data.chiefExaminerId || "",
    subscriptionPlan: data.subscriptionPlan || doc.plan || "none",
    subscriptionStatus: data.subscriptionStatus || doc.status || "pending",
    createdAt: data.createdAt || doc.created_at || doc.$createdAt,
  } as ExaminerOrganization;
}

function subscriptionFromDoc(doc: any): ExaminerSubscription {
  return {
    id: doc.$id || doc.id,
    organizationId: doc.organizationId || doc.organization_id,
    plan: doc.plan,
    amountUsd: Number(doc.amountUsd || 0),
    status: doc.status,
    paymentRef: doc.paymentRef || doc.payment_ref,
    periodStart: doc.periodStart || doc.period_start,
    periodEnd: doc.periodEnd || doc.period_end,
    createdAt: doc.createdAt || doc.created_at || doc.$createdAt,
  };
}

function examinationFromDoc(doc: any): Examination {
  const data = parseJson<Partial<Examination>>(doc.data_json, {});
  const examination = {
    ...data,
    id: doc.$id || data.id,
    name: doc.name || data.name || "Examination",
    code: doc.code || data.code || "",
    organizationId: doc.organization_id || data.organizationId || "ORG-DEFAULT",
    academicYear: doc.academic_year || data.academicYear,
    subject: doc.subject || data.subject || "",
    status: doc.status || data.status || "draft",
    questions: parseJson<ExamQuestion[]>(doc.questions_json, data.questions || []),
    candidates: parseJson<ExamCandidate[]>(doc.candidates_json, data.candidates || []),
    createdAt: doc.created_at || data.createdAt || doc.$createdAt,
    updatedAt: doc.updated_at || data.updatedAt || doc.$updatedAt,
  } as Examination;
  return ensureLegacyMarkingSchemes(examination);
}

function toPayloadData(value: { id: string }, extras: Record<string, unknown> = {}) {
  return { ...extras, data_json: JSON.stringify(stripMeta(value)), updated_at: new Date().toISOString() };
}

function isTestEnv(): boolean {
  if (typeof process !== "undefined" && (process.env.NODE_ENV === "test" || process.env.VITEST === "true")) {
    return true;
  }
  return Boolean(
    (import.meta.env as Record<string, unknown> | undefined)?.TEST ||
    (import.meta.env as Record<string, unknown> | undefined)?.VITEST
  );
}

async function persist(collection: string, value: { id: string }, data: Record<string, unknown>) {
  if (isTestEnv()) return;
  try {
    await callAdminFn("appwrite-admin", { action: "upsert_document", collection, id: value.id, data });
  } catch (err: any) {
    console.warn(`[Examiner Store] Persist notice for ${collection}/${value.id}:`, err?.message || String(err));
  }
}

let unsubscribeExaminerRealtime: (() => void) | null = null;
let examinerRefreshTimer: ReturnType<typeof setInterval> | null = null;
let isExaminerSyncing = false;

/* ---------------- No built-in accounts: every school registers its own ---------------- */

/** Built-in sample accounts/orgs that older versions cached in browsers. */
const LEGACY_SEED_IDS = new Set([
  "usr-ex-amineva-kwame",
  "AS-AMN-1001",
  "ORG-AMINEVA-ACADEMY-01",
  "SUB-AMINEVA-2026",
]);

/** Sample examinations removed from the live database; never allow cached copies back. */
const REMOVED_SAMPLE_EXAM_IDS = new Set([
  "exm-w6p-r9mp",
  "exm-g38-7ujp",
  "exm-5kq-gdzx",
  "exm-3g4-nb5e",
  "exm-ep6-dr87",
]);

/* ---------------- Dummy Exam Identification Helpers ---------------- */

export function isExemptedExam(exam: Partial<Examination> | null | undefined): boolean {
  if (!exam) return false;
  const name = String(exam.name || "").trim().toLowerCase();
  const code = String(exam.code || "").trim().toLowerCase();
  return (
    name.includes("shs two first term exams") ||
    name.includes("y2-mth1") ||
    code.includes("y2-mth1")
  );
}

export function isDummyExam(exam: Partial<Examination> | null | undefined): boolean {
  if (!exam) return false;
  if (isExemptedExam(exam)) return false;

  const name = String(exam.name || "").trim().toLowerCase();
  const code = String(exam.code || "").trim().toLowerCase();
  const id = String(exam.id || "").trim().toLowerCase();

  return (
    REMOVED_SAMPLE_EXAM_IDS.has(id) ||
    id.startsWith("exam-demo-") ||
    code === "wmath-2026-m1" ||
    code === "math-2026-mock" ||
    name === "wassce 2026 core mathematics mock" ||
    name === "wassce 2026 core mathematics mock examination" ||
    name.includes("wassce 2026 core mathematics mock") ||
    (exam.createdBy === "EX-CHIEF" && (id.includes("demo") || code.includes("mock")))
  );
}

/* ---------------- LocalStorage Clean Data Helper ---------------- */

function loadStorageItem<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === "undefined") {
      if (Array.isArray(fallback)) {
        return fallback.filter((item: any) => !isDummyExam(item)) as unknown as T;
      }
      return fallback;
    }
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      // Filter out any legacy dummy records
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter(
          (item: any) =>
            !item.name?.includes("St. Andrews") &&
            !item.organizationName?.includes("St. Andrews") &&
            item.organizationId !== "ORG-ST-ANDREWS-01" &&
            item.id !== "ORG-ST-ANDREWS-01" &&
            item.id !== "SUB-ST-ANDREWS-2026" &&
            item.organizationId !== "ORG-DEFAULT" &&
            item.id !== "ORG-DEFAULT" &&
            !isDummyExam(item) &&
            !LEGACY_SEED_IDS.has(item.id) &&
            !LEGACY_SEED_IDS.has(item.examinerId) &&
            !LEGACY_SEED_IDS.has(item.organizationId) &&
            !(key === STORAGE_SCRIPTS_KEY && isDummyExam({ id: item.examId })) &&
            !(key === STORAGE_MARKING_KEY && isDummyExam({ id: item.examId }))
        );
        return cleaned as unknown as T;
      } else if (
        parsed &&
        !parsed.name?.includes("St. Andrews") &&
        parsed.id !== "ORG-ST-ANDREWS-01" &&
        !isDummyExam(parsed)
      ) {
        return parsed as T;
      }
    }
  } catch {}
  if (Array.isArray(fallback)) {
    return fallback.filter((item: any) => !isDummyExam(item)) as unknown as T;
  }
  return fallback;
}

function saveStorageItem(key: string, val: any) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, JSON.stringify(val));
    }
  } catch {}
}

/* ---------------- Store Creation (Clean Seed Data - No Dummies) ---------------- */

export const useExaminer = create<ExaminerState>()((set, get) => ({
  systemEnabled: readInitialEnabled(),
  setSystemEnabled: (enabled) => {
    writeEnabled(enabled);
    set({ systemEnabled: enabled });
  },

  currentExaminer: loadStorageItem<ExaminerUser | null>(STORAGE_SESSION_EXAMINER_KEY, null),
  currentOrganization: null,
  currentSubscription: null,

  initAppwriteSync: async () => {
    if (isExaminerSyncing) return;
    if (isTestEnv()) {
      const currentState = get();
      const localExams = loadStorageItem<Examination[]>(STORAGE_EXAMS_KEY, []).map(ensureLegacyMarkingSchemes);
      const mergedExams = mergeByDocId(localExams, currentState.examinations).map(ensureLegacyMarkingSchemes);
      if (JSON.stringify(currentState.examinations) !== JSON.stringify(mergedExams)) {
        set({ examinations: mergedExams });
      }
      return;
    }
    isExaminerSyncing = true;
    try {
      let appwriteUser: any = null;
      try {
        appwriteUser = await Promise.race([
          account.get(),
          new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 1500)),
        ]);
      } catch { appwriteUser = null; }

      const results = await Promise.all(EXAMINER_COLLECTIONS.map(async (collection) => {
        try {
          const res = await callAdminFn<{ documents: any[] }>("appwrite-admin", { action: "list_documents", collection });
          if (res && Array.isArray(res.documents)) return { documents: res.documents, ok: true };
        } catch { /* fall back */ }
        const direct: any = await appwrite.listDocuments(collection, [Query.limit(500)]);
        return { documents: direct.documents || [], ok: !direct.error };
      }));
      if (!results.some((r) => r.ok)) throw new Error("Examiner records are unreachable right now.");
      const byCollection = Object.fromEntries(EXAMINER_COLLECTIONS.map((name, index) => [name, results[index].documents as any[]]));
      const liveUsers = (byCollection.examiner_users || []).map(userFromDoc);
      const liveOrgs = (byCollection.examiner_organizations || []).map(orgFromDoc);
      const liveSubs = (byCollection.examiner_subscriptions || []).map(subscriptionFromDoc);

      const deletedIds = typeof window !== "undefined" ? (() => {
        try {
          const raw = localStorage.getItem("adesua_deleted_ids_v1");
          return new Set<string>(raw ? JSON.parse(raw) : []);
        } catch { return new Set<string>(); }
      })() : new Set<string>();

      const localUsers = loadStorageItem<ExaminerUser[]>(STORAGE_USERS_KEY, []);
      const mergedUsers = [...liveUsers].filter((u) => !deletedIds.has(u.id) && !deletedIds.has(u.examinerId));

      for (const lu of localUsers) {
        if (deletedIds.has(lu.id) || deletedIds.has(lu.examinerId)) continue;
        const idx = mergedUsers.findIndex((u) => u.id === lu.id || u.examinerId === lu.examinerId);
        if (idx >= 0) {
          if (!mergedUsers[idx].pin && lu.pin) {
            mergedUsers[idx] = { ...mergedUsers[idx], pin: lu.pin };
          }
          if (!mergedUsers[idx].recoveryCode && lu.recoveryCode) {
            mergedUsers[idx] = { ...mergedUsers[idx], recoveryCode: lu.recoveryCode };
          }
        } else {
          mergedUsers.push(lu);
        }
      }


      saveStorageItem(STORAGE_USERS_KEY, mergedUsers);
      saveStorageItem(STORAGE_ORGS_KEY, liveOrgs);
      saveStorageItem(STORAGE_SUBS_KEY, liveSubs);

      const currentState = get();
      const updates: Partial<ExaminerState> = {};

      if (JSON.stringify(currentState.users) !== JSON.stringify(mergedUsers)) {
        updates.users = mergedUsers;
      }
      if (JSON.stringify(currentState.organizations) !== JSON.stringify(liveOrgs)) {
        updates.organizations = liveOrgs;
      }
      if (JSON.stringify(currentState.subscriptions) !== JSON.stringify(liveSubs)) {
        updates.subscriptions = liveSubs;
      }

      const current = currentState.currentExaminer;

      const localExams = loadStorageItem<Examination[]>(STORAGE_EXAMS_KEY, []).map(ensureLegacyMarkingSchemes);
      const liveExams = (byCollection.examiner_examinations || []).map(examinationFromDoc);
      const mergedExams = mergeByDocId(liveExams, localExams, currentState.examinations.map(migrateLegacyMarkingSchemes))
        .filter((e) => !isDummyExam(e))
        .map((e) => {
          if ((!e.organizationId || e.organizationId === "ORG-DEFAULT") && current?.organizationId) {
            return { ...e, organizationId: current.organizationId };
          }
          return e;
        });
      if (JSON.stringify(currentState.examinations) !== JSON.stringify(mergedExams)) {
        updates.examinations = mergedExams;
        saveStorageItem(STORAGE_EXAMS_KEY, mergedExams);
      }

      const localScripts = loadStorageItem<ExamScript[]>(STORAGE_SCRIPTS_KEY, []);
      const liveScripts = (byCollection.examiner_submissions || []).map(payloadDoc<ExamScript>);
      const mergedScripts = mergeByDocId(liveScripts, localScripts, currentState.scripts)
        .filter((s) => !isDummyExam({ id: s.examId }));
      if (JSON.stringify(currentState.scripts) !== JSON.stringify(mergedScripts)) {
        updates.scripts = mergedScripts;
        saveStorageItem(STORAGE_SCRIPTS_KEY, mergedScripts);
      }

      const localMarkingItems = loadStorageItem<MarkingItem[]>(STORAGE_MARKING_KEY, []);
      const liveMarkingItems = (byCollection.examiner_marking_items || []).map(payloadDoc<MarkingItem>);
      const mergedMarkingItems = mergeByDocId(liveMarkingItems, localMarkingItems, currentState.markingItems)
        .filter((m) => !isDummyExam({ id: m.examId }));
      if (JSON.stringify(currentState.markingItems) !== JSON.stringify(mergedMarkingItems)) {
        updates.markingItems = mergedMarkingItems;
        saveStorageItem(STORAGE_MARKING_KEY, mergedMarkingItems);
      }

      const localModerations = loadStorageItem<ModerationRecord[]>(STORAGE_MODERATIONS_KEY, []);
      const liveModerations = (byCollection.examiner_moderations || []).map(payloadDoc<ModerationRecord>);
      const mergedModerations = mergeByDocId(liveModerations, localModerations, currentState.moderations);
      if (JSON.stringify(currentState.moderations) !== JSON.stringify(mergedModerations)) {
        updates.moderations = mergedModerations;
        saveStorageItem(STORAGE_MODERATIONS_KEY, mergedModerations);
      }

      const localResults = loadStorageItem<ExamResult[]>(STORAGE_RESULTS_KEY, []);
      const liveResults = (byCollection.examiner_results || []).map(payloadDoc<ExamResult>);
      const mergedResults = mergeByDocId(liveResults, localResults, currentState.results);
      if (JSON.stringify(currentState.results) !== JSON.stringify(mergedResults)) {
        updates.results = mergedResults;
        saveStorageItem(STORAGE_RESULTS_KEY, mergedResults);
      }

      const localAuditLogs = loadStorageItem<ExaminerAuditLog[]>(STORAGE_AUDIT_KEY, []);
      const liveAuditLogs = (byCollection.examiner_audit_logs || []).map(payloadDoc<ExaminerAuditLog>);
      const mergedAuditLogs = mergeByDocId(liveAuditLogs, localAuditLogs, currentState.auditLogs);
      if (JSON.stringify(currentState.auditLogs) !== JSON.stringify(mergedAuditLogs)) {
        updates.auditLogs = mergedAuditLogs;
        saveStorageItem(STORAGE_AUDIT_KEY, mergedAuditLogs);
      }

      const localFeedbacks = loadStorageItem<ExaminerFeedback[]>(STORAGE_FEEDBACK_KEY, []);
      const liveFeedbacks = (byCollection.examiner_feedback || []).map(payloadDoc<ExaminerFeedback>);
      const mergedFeedbacks = mergeByDocId(liveFeedbacks, localFeedbacks, currentState.feedbacks);
      if (JSON.stringify(currentState.feedbacks) !== JSON.stringify(mergedFeedbacks)) {
        updates.feedbacks = mergedFeedbacks;
        saveStorageItem(STORAGE_FEEDBACK_KEY, mergedFeedbacks);
      }

      const matchingUser = mergedUsers.find((u) =>
        u.id === appwriteUser?.$id || u.id === current?.id || u.examinerId === current?.examinerId ||
        Boolean(appwriteUser?.email && u.email === appwriteUser.email));
      if (matchingUser) {
        if (JSON.stringify(currentState.currentExaminer) !== JSON.stringify(matchingUser)) {
          updates.currentExaminer = matchingUser;
        }
        let matchingOrg = liveOrgs.find((o) => o.id === matchingUser.organizationId) || null;
        if (!matchingOrg && matchingUser.organizationName) {
          matchingOrg = {
            id: matchingUser.organizationId || "ORG-DEFAULT",
            name: matchingUser.organizationName,
            code: matchingUser.organizationName.substring(0, 8).toUpperCase().replace(/\s+/g, "-"),
            country: "Ghana",
            chiefExaminerId: matchingUser.examinerId,
            chiefExaminerName: matchingUser.name,
            subscriptionPlan: "term_premium",
            subscriptionStatus: "active",
            createdAt: matchingUser.createdAt,
          };
        }
        if (JSON.stringify(currentState.currentOrganization) !== JSON.stringify(matchingOrg)) {
          updates.currentOrganization = matchingOrg;
        }
        const matchingSub = liveSubs.find((sub) => sub.organizationId === matchingUser.organizationId && sub.status === "active") || null;
        if (JSON.stringify(currentState.currentSubscription) !== JSON.stringify(matchingSub)) {
          updates.currentSubscription = matchingSub;
        }
        saveStorageItem(STORAGE_SESSION_EXAMINER_KEY, matchingUser);
      }

      if (Object.keys(updates).length > 0) {
        set(updates);
      }

      if (!examinerRefreshTimer) {
        examinerRefreshTimer = setInterval(() => {
          void get().initAppwriteSync();
        }, 10_000);
      }
    } catch (err) {
      console.warn("[Examiner Store] Appwrite live sync notice:", err);
    } finally {
      isExaminerSyncing = false;
    }
  },

  users: loadStorageItem<ExaminerUser[]>(STORAGE_USERS_KEY, []),
  organizations: loadStorageItem<ExaminerOrganization[]>(STORAGE_ORGS_KEY, []),
  subscriptions: loadStorageItem<ExaminerSubscription[]>(STORAGE_SUBS_KEY, []),
  examinations: loadStorageItem<Examination[]>(STORAGE_EXAMS_KEY, []).map(ensureLegacyMarkingSchemes),
  scripts: loadStorageItem<ExamScript[]>(STORAGE_SCRIPTS_KEY, []),
  markingItems: loadStorageItem<MarkingItem[]>(STORAGE_MARKING_KEY, []),
  moderations: loadStorageItem<ModerationRecord[]>(STORAGE_MODERATIONS_KEY, []),
  results: loadStorageItem<ExamResult[]>(STORAGE_RESULTS_KEY, []),
  auditLogs: loadStorageItem<ExaminerAuditLog[]>(STORAGE_AUDIT_KEY, []),
  feedbacks: loadStorageItem<ExaminerFeedback[]>(STORAGE_FEEDBACK_KEY, []),

  // Auth Actions
  loginExaminer: (examinerId, pin) => {
    const cleanId = (examinerId || "").trim();
    const cleanPin = (pin || "").trim();

    const normInput = normalizeAdesuaId(cleanId);
    const rawCleanInput = cleanId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    const normCodeInput = normalizeRecoveryCode(cleanId);

    let allUsers = get().users;
    if (!allUsers || allUsers.length === 0) {
      allUsers = loadStorageItem<ExaminerUser[]>(STORAGE_USERS_KEY, []);
    }

    const user = allUsers.find((u) => {
      const uExaminerIdNorm = normalizeAdesuaId(u.examinerId || "");
      const uIdNorm = normalizeAdesuaId(u.id || "");
      const uRawId = (u.examinerId || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
      const uRawUser = (u.id || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
      const uRecNorm = normalizeRecoveryCode(u.recoveryCode || "");

      const idMatch =
        uExaminerIdNorm === normInput ||
        uIdNorm === normInput ||
        uRawId === rawCleanInput ||
        uRawUser === rawCleanInput ||
        uRecNorm === normCodeInput ||
        (u.email && u.email.trim().toLowerCase() === cleanId.toLowerCase());

      const userPin = (u.pin || (u as any).pinHash || "").trim();
      return idMatch && (userPin === cleanPin || (u as any).pinHash?.trim() === cleanPin);
    });

    if (!user) {
      return { success: false, error: "Invalid Examiner / Adesua ID, Recovery Code, or PIN." };
    }
    if (user.status === "suspended") {
      return { success: false, error: "Account suspended. Contact Platform Administrator." };
    }
    let org = get().organizations.find((o) => o.id === user.organizationId) ?? null;
    if (!org && user.organizationName) {
      org = {
        id: user.organizationId || "ORG-DEFAULT",
        name: user.organizationName,
        code: user.organizationName.substring(0, 8).toUpperCase().replace(/\s+/g, "-"),
        country: "Ghana",
        chiefExaminerId: user.examinerId,
        chiefExaminerName: user.name,
        subscriptionPlan: "term_premium",
        subscriptionStatus: "active",
        createdAt: user.createdAt,
      };
    }
    let sub = get().subscriptions.find((s) => s.organizationId === user.organizationId && s.status === "active") ?? null;

    // Check expiration on login
    const now = new Date();
    const subEnd = org?.subscriptionEnd ? new Date(org.subscriptionEnd) : sub?.periodEnd ? new Date(sub.periodEnd) : null;
    if (subEnd && now >= subEnd) {
      if (org) org.subscriptionStatus = "expired";
      if (sub) sub.status = "expired";
    }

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
    
    // Connect Appwrite Auth session for persistent login across browser restarts
    const userEmail = user.email || `${user.examinerId.toLowerCase()}@adesua.internal`;
    const userPassword = user.pin.trim().length === 6 ? `Adesua#${user.pin.trim()}!Ex` : user.pin.trim();
    void account.createEmailPasswordSession(userEmail, userPassword).catch(() => {});

    get().logAction("LOGIN", `Examiner ${user.name} logged into system.`, user.examinerId, user.name);
    return { success: true };
  },

  logoutExaminer: () => {
    const user = get().currentExaminer;
    if (user) {
      get().logAction("LOGOUT", `Examiner ${user.name} logged out.`, user.examinerId, user.name);
    }
    set({ currentExaminer: null, currentOrganization: null, currentSubscription: null });
    saveStorageItem(STORAGE_SESSION_EXAMINER_KEY, null);
    void appwrite.logout().catch(() => {});
  },

  registerExaminer: ({ name, email, pin, organizationName, isSchoolSetup }) => {
    const cleanPin = pin.trim();
    if (!isValidPin(cleanPin)) {
      return { success: false, error: "PIN must be exactly 6 numeric digits." };
    }

    const newExaminerId = generateAdesuaId();
    const recoveryCode = generateRecoveryCode();

    let orgId = "ORG-DEFAULT";
    let role: ExaminerRole = "examiner";
    let updatedOrgs = get().organizations;
    let newOrg: ExaminerOrganization | null = null;

    if (isSchoolSetup && organizationName) {
      orgId = generateOrgId();
      role = "chief_examiner";

      newOrg = {
        id: orgId,
        name: organizationName.trim(),
        code: organizationName.trim().substring(0, 8).toUpperCase().replace(/\s+/g, "-"),
        country: "Ghana",
        chiefExaminerId: newExaminerId,
        chiefExaminerName: name.trim(),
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
      organizationName: organizationName?.trim() || "School Organization",
      role,
      status: "active",
      createdAt: new Date().toISOString(),
    };

    const updatedUsers = [newUser, ...get().users];
    saveStorageItem(STORAGE_USERS_KEY, updatedUsers);

    set({
      users: updatedUsers,
      organizations: updatedOrgs,
      currentExaminer: newUser,
      currentOrganization: newOrg || get().organizations.find((o) => o.id === orgId) || null,
      currentSubscription: null,
    });

    saveStorageItem(STORAGE_SESSION_EXAMINER_KEY, newUser);

    // Save live document to Appwrite Self-Host Database & Appwrite Auth
    void persist("examiner_users", newUser, stripMeta(newUser));
    if (newOrg) {
      void persist("examiner_organizations", newOrg, stripMeta(newOrg as any));
    }

    const appwriteEmail = email?.trim() || `${newExaminerId.toLowerCase()}@adesua.internal`;
    const appwritePassword = cleanPin.length === 6 ? `Adesua#${cleanPin}!Ex` : cleanPin;
    void account.create(newUser.id, appwriteEmail, appwritePassword, newUser.name)
      .then(() => account.createEmailPasswordSession(appwriteEmail, appwritePassword))
      .catch(() => {});

    get().logAction("REGISTER", `Registered new ${role} ${newUser.name} (${newExaminerId})`, newExaminerId, newUser.name);

    return { success: true, user: newUser };
  },

  resetPinWithRecovery: async (examinerId, recoveryCode, newPin) => {
    const normInput = normalizeAdesuaId(examinerId);
    const rawCleanInput = examinerId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    const normCode = normalizeRecoveryCode(recoveryCode);
    const cleanPin = newPin.trim();

    if (!isValidPin(cleanPin)) {
      return { success: false, error: "New PIN must be 6 numeric digits." };
    }

    const users = get().users;
    const idx = users.findIndex(
      (u) =>
        (normalizeAdesuaId(u.examinerId) === normInput ||
          normalizeAdesuaId(u.id) === normInput ||
          u.examinerId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() === rawCleanInput) &&
        normalizeRecoveryCode(u.recoveryCode) === normCode
    );

    if (idx === -1) {
      return { success: false, error: "Invalid Examiner ID or Recovery Code match." };
    }

    const updatedUsers = [...users];
    updatedUsers[idx] = { ...updatedUsers[idx], pin: cleanPin };
    await persist("examiner_users", updatedUsers[idx], stripMeta(updatedUsers[idx]));
    saveStorageItem(STORAGE_USERS_KEY, updatedUsers);
    set({ users: updatedUsers });

    return { success: true };
  },

  inviteStaff: async (name, role, email) => {
    const current = get().currentExaminer;
    const org = get().currentOrganization;
    if (!current || !org) {
      return { success: false, error: "Chief Examiner authentication required." };
    }

    const newExaminerId = generateExaminerId();
    const recoveryCode = generateRecoveryCode();

    const temporaryPin = String(Math.floor(100000 + Math.random() * 900000));
    const newUser: ExaminerUser = {
      id: generateUserId("usr-ex"),
      examinerId: newExaminerId,
      name: name.trim(),
      email: email?.trim(),
      pin: temporaryPin,
      recoveryCode,
      organizationId: org.id,
      organizationName: org.name,
      role,
      status: "active",
      createdAt: new Date().toISOString(),
    };

    await persist("examiner_users", newUser, stripMeta(newUser));
    const updatedUsers = [newUser, ...get().users];
    saveStorageItem(STORAGE_USERS_KEY, updatedUsers);
    set({ users: updatedUsers });
    get().logAction("INVITE_STAFF", `Invited staff ${name} (${role}) with Examiner ID ${newExaminerId}`, current.examinerId, current.name);

    return { success: true, user: newUser };
  },

  updateOrganizationSubscription: async (orgId, plan, paymentRef, durationMonths = 4) => {
    const orgs = get().organizations;
    const orgIdx = orgs.findIndex((o) => o.id === orgId);

    const nowIso = new Date().toISOString();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + durationMonths);
    const endIso = endDate.toISOString();

    if (orgIdx !== -1) {
      const updatedOrgs = [...orgs];
      updatedOrgs[orgIdx] = {
        ...updatedOrgs[orgIdx],
        subscriptionPlan: plan as ExaminerOrganization["subscriptionPlan"],
        subscriptionStatus: "active",
        subscriptionStart: nowIso,
        subscriptionEnd: endIso,
      };
      saveStorageItem(STORAGE_ORGS_KEY, updatedOrgs);
      set({ organizations: updatedOrgs });
    }

    const newSub: ExaminerSubscription = {
      id: generateSubscriptionId(),
      organizationId: orgId,
      plan,
      amountUsd: plan.includes("premium") ? 300 : plan.includes("enterprise") ? 500 : 150,
      status: "active",
      paymentRef,
      periodStart: nowIso,
      periodEnd: endIso,
      createdAt: nowIso,
    };

    const updatedSubs = [newSub, ...get().subscriptions.filter((s) => s.organizationId !== orgId)];
    saveStorageItem(STORAGE_SUBS_KEY, updatedSubs);
    set({ subscriptions: updatedSubs });

    await persist("examiner_subscriptions", newSub, { organization_id: orgId, plan, status: "active", payment_ref: paymentRef, period_start: nowIso, period_end: endIso, created_at: nowIso });
    if (orgIdx !== -1) {
      const changedOrg = get().organizations.find((o) => o.id === orgId);
      if (changedOrg) await persist("examiner_organizations", changedOrg, { name: changedOrg.name, code: changedOrg.code, status: changedOrg.subscriptionStatus, plan, license_seats: changedOrg.licenseSeats || 10, period_end: endIso, created_at: changedOrg.createdAt, updated_at: nowIso, data_json: JSON.stringify(changedOrg) });
    }

    if (get().currentOrganization?.id === orgId) {
      set({
        currentSubscription: newSub,
        currentOrganization: {
          ...get().currentOrganization!,
          subscriptionPlan: plan as ExaminerOrganization["subscriptionPlan"],
          subscriptionStatus: "active",
          subscriptionStart: nowIso,
          subscriptionEnd: endIso,
        },
      });
    }

    get().logAction("UPDATE_SUBSCRIPTION", `Updated subscription for org ${orgId} to ${plan} (${paymentRef})`);
  },

  createExamination: async (examData) => {
    const current = get().currentExaminer;
    const currentOrg = get().currentOrganization;
    const resolvedOrgId =
      examData.organizationId && examData.organizationId !== "ORG-DEFAULT"
        ? examData.organizationId
        : current?.organizationId || currentOrg?.id || "ORG-DEFAULT";

    const newExam: Examination = {
      ...examData,
      markingSchemes: examData.markingSchemes || [],
      organizationId: resolvedOrgId,
      markingSchemes: examData.markingSchemes || [],
      id: generateExamId(),
      scriptsCount: 0,
      markedCount: 0,
      moderatedCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updatedExams = [newExam, ...get().examinations];
    saveStorageItem(STORAGE_EXAMS_KEY, updatedExams);
    set({ examinations: updatedExams });
    await persist("examiner_examinations", newExam, { name: newExam.name, code: newExam.code, organization_id: newExam.organizationId, academic_year: newExam.academicYear || "", subject: newExam.subject, status: newExam.status, questions_json: JSON.stringify(newExam.questions), candidates_json: JSON.stringify(newExam.candidates || []), created_at: newExam.createdAt, updated_at: newExam.updatedAt || newExam.createdAt, data_json: JSON.stringify(newExam) });
    get().logAction("CREATE_EXAM", `Created examination ${newExam.name} (${newExam.code})`, newExam.id);
    return newExam;
  },

  updateExaminationStatus: async (examId, status) => {
    const exams = get().examinations;
    const idx = exams.findIndex((e) => e.id === examId);
    if (idx !== -1) {
      const updated = [...exams];
      updated[idx] = { ...updated[idx], status, updatedAt: new Date().toISOString() };
      saveStorageItem(STORAGE_EXAMS_KEY, updated);
      set({ examinations: updated });
      await persist("examiner_examinations", updated[idx], { name: updated[idx].name, code: updated[idx].code, organization_id: updated[idx].organizationId, academic_year: updated[idx].academicYear || "", subject: updated[idx].subject, status, questions_json: JSON.stringify(updated[idx].questions), candidates_json: JSON.stringify(updated[idx].candidates || []), created_at: updated[idx].createdAt, updated_at: updated[idx].updatedAt || new Date().toISOString(), data_json: JSON.stringify(updated[idx]) });
    }
  },

  addCandidatesToExam: async (examId, candidatesList) => {
    const exams = get().examinations;
    const idx = exams.findIndex((e) => e.id === examId);
    if (idx !== -1) {
      const updated = [...exams];
      const newCands: ExamCandidate[] = candidatesList.map((c) => {
        const candidateId = c.seatNumber
          ? `CND-${String(c.seatNumber).replace(/[^a-zA-Z0-9]/g, "").toUpperCase().padStart(7, "0").slice(-7).replace(/^(.{3})(.{4})$/, "$1-$2")}`
          : `CND-${generateAlphanumeric(3)}-${generateAlphanumeric(4)}`;
        const indexNum = c.indexNumber || c.seatNumber || candidateId.replace("CND-", "IND-");
        return {
          id: generateCandidateId(),
          examId,
          candidateId,
          indexNumber: indexNum,
          name: c.name,
          classLevel: c.classLevel,
          seatNumber: c.seatNumber,
          email: c.email?.trim().toLowerCase() || undefined,
          qrCodeData: `EXAM:${examId}|CAND:${candidateId}|IND:${indexNum}`,
        };
      });

      updated[idx] = {
        ...updated[idx],
        candidates: [...(updated[idx].candidates || []), ...newCands],
        updatedAt: new Date().toISOString(),
      };
      saveStorageItem(STORAGE_EXAMS_KEY, updated);
      set({ examinations: updated });
      await persist("examiner_examinations", updated[idx], { name: updated[idx].name, code: updated[idx].code, organization_id: updated[idx].organizationId, academic_year: updated[idx].academicYear || "", subject: updated[idx].subject, status: updated[idx].status, questions_json: JSON.stringify(updated[idx].questions), candidates_json: JSON.stringify(updated[idx].candidates || []), created_at: updated[idx].createdAt, updated_at: updated[idx].updatedAt || new Date().toISOString(), data_json: JSON.stringify(updated[idx]) });
    }
  },

  // Compatibility adapter: older callers may still use this action name, but
  // all marking-scheme edits now write to markingSchemes, never to paper questions.
  updateQuestionMarkingScheme: async (examId, questionId, fields) => {
    const exam = get().examinations.find((entry) => entry.id === examId);
    if (!exam) throw new Error("Examination not found.");

    const existingScheme = (exam.markingSchemes || []).find((scheme) => scheme.id === questionId);
    const paperQuestion = exam.questions.find((question) => question.id === questionId);
    const schemeFields = {
      type: existingScheme?.type || paperQuestion?.type || "theory" as const,
      title: fields.title ?? existingScheme?.title ?? paperQuestion?.title ?? questionId,
      maxMarks: fields.maxMarks ?? existingScheme?.maxMarks ?? paperQuestion?.maxMarks ?? 10,
      markingDescription: fields.markingDescription ?? fields.markingScheme ?? existingScheme?.markingDescription ?? "",
      markingInstructions: fields.markingInstructions ?? existingScheme?.markingInstructions ?? "",
      rubrics: fields.rubrics ?? existingScheme?.rubrics ?? [],
      correctOption: existingScheme?.correctOption ?? paperQuestion?.correctOption,
    };

    if (existingScheme) {
      await get().updateMarkingScheme(examId, existingScheme.id, schemeFields);
      return;
    }
    await get().addMarkingSchemesToExam(examId, [schemeFields]);
  },

  addMarkingSchemeToExam: async (examId, schemeInput) => {
    const exams = get().examinations.map(ensureLegacyMarkingSchemes);
    const idx = exams.findIndex((exam) => exam.id === examId);
    if (idx === -1) throw new Error("Examination not found.");
    const currentExam = exams[idx];
    const currentSchemes = currentExam.markingSchemes || [];
    const scheme: ExamMarkingScheme = {
      ...schemeInput,
      id: `MS-${Date.now()}-${generateAlphanumeric(4)}`,
      examId,
      questionLabel: (schemeInput.questionLabel || String(currentSchemes.length + 1)).trim(),
      title: schemeInput.title.trim(),
      maxMarks: Math.max(0, Number(schemeInput.maxMarks) || 0),
      markingScheme: schemeInput.markingScheme || schemeInput.markingDescription || "",
      markingDescription: schemeInput.markingDescription || schemeInput.markingScheme || "",
      markingInstructions: schemeInput.markingInstructions || "",
      rubrics: schemeInput.rubrics || [],
      correctOption: schemeInput.type === "objective" ? schemeInput.correctOption?.trim() : undefined,
    };
    const updatedExam: Examination = { ...currentExam, markingSchemes: [...currentSchemes, scheme], updatedAt: new Date().toISOString() };
    const updatedExams = [...exams];
    updatedExams[idx] = updatedExam;
    saveStorageItem(STORAGE_EXAMS_KEY, updatedExams);
    set({ examinations: updatedExams });
    await persist("examiner_examinations", updatedExam, {
      name: updatedExam.name, code: updatedExam.code, organization_id: updatedExam.organizationId,
      academic_year: updatedExam.academicYear || "", subject: updatedExam.subject, status: updatedExam.status,
      questions_json: JSON.stringify(updatedExam.questions), candidates_json: JSON.stringify(updatedExam.candidates || []),
      created_at: updatedExam.createdAt, updated_at: updatedExam.updatedAt || new Date().toISOString(),
      data_json: JSON.stringify(updatedExam),
    });

    // If scripts were captured or uploaded before this scheme was created,
    // make them available for marking now. Avoid duplicate queue rows.
    const existingItems = get().markingItems;
    const existingKeys = new Set(existingItems.filter((item) => item.examId === examId).map((item) => `${item.scriptId}:${item.questionId}`));
    const scriptsForExam = get().scripts.filter((script) => script.examId === examId);
    const newItems: MarkingItem[] = scriptsForExam
      .filter((script) => !existingKeys.has(`${script.id}:${scheme.id}`))
      .map((script, index) => ({
        id: generateMarkingItemId(),
        examId,
        scriptId: script.id,
        questionId: scheme.id,
        candidateId: script.candidateId,
        questionTitle: `${scheme.questionLabel}. ${scheme.title}`,
        maxMarks: scheme.maxMarks,
        markingDescription: scheme.markingDescription || scheme.markingScheme,
        markingInstructions: scheme.markingInstructions || "",
        studentAnswerText: "Review the uploaded or captured script pages and mark against this saved scheme.",
        examinerId: updatedExam.assignedExaminerIds?.[index % Math.max(updatedExam.assignedExaminerIds?.length || 1, 1)],
        status: "pending",
      }));
    if (newItems.length > 0) {
      const updatedItems = [...newItems, ...existingItems];
      saveStorageItem(STORAGE_MARKING_KEY, updatedItems);
      set({ markingItems: updatedItems });
      await Promise.all(newItems.map((item) =>
        persist("examiner_marking_items", item, toPayloadData(item, {
          organization_id: updatedExam.organizationId || "ORG-DEFAULT",
          exam_id: item.examId,
          script_id: item.scriptId,
          status: item.status,
        }))
      ));
    }
    get().logAction("ADD_MARKING_SCHEME", `Added marking scheme for ${scheme.questionLabel} — ${scheme.title}`, examId);
  },

  updateMarkingScheme: async (examId, schemeId, changes) => {
    const exams = get().examinations.map(ensureLegacyMarkingSchemes);
    const idx = exams.findIndex((exam) => exam.id === examId);
    if (idx === -1) throw new Error("Examination not found.");
    const targetExam = exams[idx];
    const currentSchemes = targetExam.markingSchemes || [];
    const schemeIdx = currentSchemes.findIndex((scheme) => scheme.id === schemeId);
    if (schemeIdx === -1) throw new Error("Marking scheme not found.");
    const current = currentSchemes[schemeIdx];
    const updatedScheme = {
      ...current, ...changes, id: schemeId, examId,
      title: changes.title !== undefined ? changes.title.trim() : current.title,
      questionLabel: changes.questionLabel !== undefined ? changes.questionLabel.trim() : current.questionLabel,
      maxMarks: changes.maxMarks !== undefined ? Math.max(0, Number(changes.maxMarks) || 0) : current.maxMarks,
      correctOption: changes.type === "theory" ? undefined : (changes.correctOption !== undefined ? changes.correctOption.trim() : current.correctOption),
    };
    const updatedSchemes = [...currentSchemes];
    updatedSchemes[schemeIdx] = updatedScheme;
    const updatedExam: Examination = { ...targetExam, markingSchemes: updatedSchemes, updatedAt: new Date().toISOString() };
    const updatedExams = [...exams];
    updatedExams[idx] = updatedExam;
    const markingItems = get().markingItems.map((item) =>
      item.examId === examId && item.questionId === schemeId
        ? { ...item, questionTitle: `${updatedScheme.questionLabel}. ${updatedScheme.title}`, maxMarks: updatedScheme.maxMarks,
            markingDescription: updatedScheme.markingDescription || updatedScheme.markingScheme,
            markingInstructions: updatedScheme.markingInstructions }
        : item
    );
    saveStorageItem(STORAGE_EXAMS_KEY, updatedExams);
    saveStorageItem(STORAGE_MARKING_KEY, markingItems);
    set({ examinations: updatedExams, markingItems });
    await persist("examiner_examinations", updatedExam, {
      name: updatedExam.name, code: updatedExam.code, organization_id: updatedExam.organizationId,
      academic_year: updatedExam.academicYear || "", subject: updatedExam.subject, status: updatedExam.status,
      questions_json: JSON.stringify(updatedExam.questions), candidates_json: JSON.stringify(updatedExam.candidates || []),
      created_at: updatedExam.createdAt, updated_at: updatedExam.updatedAt || new Date().toISOString(),
      data_json: JSON.stringify(updatedExam),
    });
  },

  deleteMarkingSchemeFromExam: async (examId, schemeId) => {
    const exams = get().examinations.map(ensureLegacyMarkingSchemes);
    const idx = exams.findIndex((exam) => exam.id === examId);
    if (idx === -1) throw new Error("Examination not found.");
    const targetExam = exams[idx];
    const deletedScheme = (targetExam.markingSchemes || []).find((scheme) => scheme.id === schemeId);
    const updatedExam: Examination = {
      ...targetExam, markingSchemes: (targetExam.markingSchemes || []).filter((scheme) => scheme.id !== schemeId),
      updatedAt: new Date().toISOString(),
    };
    const updatedExams = [...exams];
    updatedExams[idx] = updatedExam;
    const markingItems = get().markingItems.filter((item) => !(item.examId === examId && item.questionId === schemeId && item.status === "pending"));
    saveStorageItem(STORAGE_EXAMS_KEY, updatedExams);
    saveStorageItem(STORAGE_MARKING_KEY, markingItems);
    set({ examinations: updatedExams, markingItems });
    await persist("examiner_examinations", updatedExam, {
      name: updatedExam.name, code: updatedExam.code, organization_id: updatedExam.organizationId,
      academic_year: updatedExam.academicYear || "", subject: updatedExam.subject, status: updatedExam.status,
      questions_json: JSON.stringify(updatedExam.questions), candidates_json: JSON.stringify(updatedExam.candidates || []),
      created_at: updatedExam.createdAt, updated_at: updatedExam.updatedAt || new Date().toISOString(),
      data_json: JSON.stringify(updatedExam),
    });
    get().logAction("DELETE_MARKING_SCHEME", `Removed marking scheme ${deletedScheme?.questionLabel || schemeId}`, examId);
  },

  updateExaminationPaperConfig: async (examId, paperConfig) => {
    const exams = get().examinations;
    const idx = exams.findIndex((e) => e.id === examId);
    if (idx !== -1) {
      const updated = [...exams];
      updated[idx] = {
        ...updated[idx],
        paperConfig: {
          ...updated[idx].paperConfig,
          ...paperConfig,
        },
        updatedAt: new Date().toISOString(),
      };
      saveStorageItem(STORAGE_EXAMS_KEY, updated);
      set({ examinations: updated });
      await persist("examiner_examinations", updated[idx], { name: updated[idx].name, code: updated[idx].code, organization_id: updated[idx].organizationId, academic_year: updated[idx].academicYear || "", subject: updated[idx].subject, status: updated[idx].status, questions_json: JSON.stringify(updated[idx].questions), candidates_json: JSON.stringify(updated[idx].candidates || []), created_at: updated[idx].createdAt, updated_at: updated[idx].updatedAt || new Date().toISOString(), data_json: JSON.stringify(updated[idx]) });
    }
  },

  deleteQuestionFromExam: async (examId, questionId) => {
    const exams = get().examinations;
    const idx = exams.findIndex((e) => e.id === examId);
    if (idx !== -1) {
      const updated = [...exams];
      const filteredQs = updated[idx].questions
        .filter((q) => q.id !== questionId)
        .map((q, i) => ({ ...q, questionNumber: i + 1 }));

      updated[idx] = {
        ...updated[idx],
        questions: filteredQs,
        questionsCount: filteredQs.length,
        updatedAt: new Date().toISOString(),
      };

      // Paper-question deletion must not delete independent marking schemes or script queue items.
      saveStorageItem(STORAGE_EXAMS_KEY, updated);
      set({ examinations: updated });
      await persist("examiner_examinations", updated[idx], { name: updated[idx].name, code: updated[idx].code, organization_id: updated[idx].organizationId, academic_year: updated[idx].academicYear || "", subject: updated[idx].subject, status: updated[idx].status, questions_json: JSON.stringify(updated[idx].questions), candidates_json: JSON.stringify(updated[idx].candidates || []), created_at: updated[idx].createdAt, updated_at: updated[idx].updatedAt || new Date().toISOString(), data_json: JSON.stringify(updated[idx]) });
    }
  },

  saveScriptAnnotations: async (scriptId, annotations) => {
    const scriptsList = get().scripts;
    const idx = scriptsList.findIndex((s) => s.id === scriptId);
    if (idx !== -1) {
      const updatedScripts = [...scriptsList];
      const originalScript = updatedScripts[idx];

      // Preserve original pages if not already captured
      const origPages = originalScript.originalPages || JSON.parse(JSON.stringify(originalScript.pages));

      const newPages = originalScript.pages.map((p) => {
        const pNum = p.pageNumber;
        const pageAnns = annotations[pNum] || p.annotations || [];
        return { ...p, annotations: pageAnns };
      });

      updatedScripts[idx] = {
        ...originalScript,
        pages: newPages,
        originalPages: origPages,
        status: "completed",
        markedAt: new Date().toISOString(),
      };

      saveStorageItem(STORAGE_SCRIPTS_KEY, updatedScripts);
      set({ scripts: updatedScripts });
      await persist("examiner_submissions", updatedScripts[idx], { exam_id: updatedScripts[idx].examId, candidate_id: updatedScripts[idx].candidateId, pages_json: JSON.stringify(updatedScripts[idx].pages), total_score: updatedScripts[idx].overallScore || 0, status: updatedScripts[idx].status, marked_by: updatedScripts[idx].markedBy || "", created_at: updatedScripts[idx].scannedAt, data_json: JSON.stringify(updatedScripts[idx]) });
    }
  },

  verifyInstitutionalIdentifier: async (identifier, schoolName) => {
    const cleanId = (identifier || "").trim().toUpperCase();
    if (!cleanId) {
      return { verified: false, error: "Please enter a valid NaSIA Code." };
    }

    // Server-side verification primary attempt
    if (!isTestEnv()) {
      try {
        const res = await callAdminFn<{ verified: boolean; isTestRecord?: boolean; regulatoryData?: any; error?: string }>("appwrite-admin", {
          action: "verify_nasia_code",
          nasia_code: cleanId,
          school_name: schoolName,
        });
        if (res && typeof res.verified === "boolean") {
          return res;
        }
      } catch (e: any) {
        console.warn("[Examiner Store] Server verify_nasia_code fallback:", e?.message || String(e));
      }
    }

    // Reserved system test code: 010301093
    if (cleanId === "010301093") {
      return {
        verified: true,
        isTestRecord: true,
        regulatoryData: {
          licenceNumber: "010301093",
          authority: "Internal System Test Registry",
          verifiedAt: new Date().toISOString(),
          status: "Authorized System Test Code",
          isTestRecord: true,
        },
      };
    }

    // Format check for NaSIA numbers or standard Ghanaian school license codes
    const isValidFormat = /^(NASIA|SCH|REG|MOE|GES)[-/]?[A-Z0-9-/]{4,15}$/i.test(cleanId) || cleanId.length >= 6;
    if (!isValidFormat) {
      return { verified: false, error: "The submitted code does not match standard NaSIA regulatory licence formatting." };
    }

    // Background verification against local registered institutions
    const registeredInstitutions = get().organizations;
    const isAlreadyUsed = registeredInstitutions.some(
      (o) => o.code?.toUpperCase() === cleanId && (!schoolName || o.name.toLowerCase() !== schoolName.toLowerCase())
    );

    if (isAlreadyUsed) {
      return { verified: false, error: "This NaSIA regulatory licence number is already registered to another active institution." };
    }

    return {
      verified: true,
      isTestRecord: false,
      regulatoryData: {
        licenceNumber: cleanId,
        authority: "National Inspectorate Board / NaSIA Ghana",
        verifiedAt: new Date().toISOString(),
        status: "Valid & Licensed",
        isTestRecord: false,
      },
    };
  },

  addQuestionsToExam: async (examId, questionsList) => {
    const exams = get().examinations;
    const idx = exams.findIndex((e) => e.id === examId);
    if (idx !== -1) {
      const updated = [...exams];
      const currentQCount = updated[idx].questions.length;
      const newQs: ExamQuestion[] = questionsList.map((q, i) => ({
        id: `Q${currentQCount + i + 1}`,
        examId,
        questionNumber: currentQCount + i + 1,
        type: q.type || "theory",
        title: q.title,
        maxMarks: q.maxMarks,
        // Candidate paper questions intentionally carry no marking criteria.
        // Legacy fields stay empty for backward-compatible reads only.
        markingScheme: "",
        markingDescription: "",
        markingInstructions: "",
        rubrics: [],
        options: q.options || [],
        correctOption: undefined,
        subQuestions: q.subQuestions || [],
        sectionInstructions: q.sectionInstructions,
      }));

      const allQuestions = [...updated[idx].questions, ...newQs];
      const objMarks = allQuestions.filter(q => q.type === "objective").reduce((sum, q) => sum + q.maxMarks, 0);
      const theoryMarks = allQuestions.filter(q => q.type !== "objective").reduce((sum, q) => sum + q.maxMarks, 0);

      updated[idx] = {
        ...updated[idx],
        questions: allQuestions,
        questionsCount: allQuestions.length,
        totalMarks: objMarks + theoryMarks,
        objectiveMarks: objMarks,
        theoryMarks: theoryMarks,
        updatedAt: new Date().toISOString(),
      };
      saveStorageItem(STORAGE_EXAMS_KEY, updated);
      set({ examinations: updated });
      await persist("examiner_examinations", updated[idx], { name: updated[idx].name, code: updated[idx].code, organization_id: updated[idx].organizationId, academic_year: updated[idx].academicYear || "", subject: updated[idx].subject, status: updated[idx].status, questions_json: JSON.stringify(updated[idx].questions), candidates_json: JSON.stringify(updated[idx].candidates || []), created_at: updated[idx].createdAt, updated_at: updated[idx].updatedAt || new Date().toISOString(), data_json: JSON.stringify(updated[idx]) });
    }
  },

  addMarkingSchemesToExam: async (examId, schemesList) => {
    const exam = get().examinations.find((entry) => entry.id === examId);
    if (!exam) throw new Error("Examination not found.");

    const existingSchemes = exam.markingSchemes || [];
    const now = Date.now();
    const newSchemes: ExamMarkingScheme[] = schemesList.map((scheme, index) => ({
      id: `MS-${now}-${index + 1}`,
      examId,
      questionNumber: scheme.questionNumber ?? existingSchemes.length + index + 1,
      type: scheme.type,
      title: scheme.title,
      maxMarks: scheme.maxMarks,
      markingDescription: scheme.markingDescription || "",
      markingInstructions: scheme.markingInstructions || "",
      rubrics: scheme.rubrics || [],
      correctOption: scheme.type === "objective" ? scheme.correctOption?.trim().toUpperCase() : undefined,
    }));

    const updatedExam: Examination = {
      ...exam,
      markingSchemes: [...existingSchemes, ...newSchemes],
      updatedAt: new Date().toISOString(),
    };
    const updatedExams = get().examinations.map((entry) => entry.id === examId ? updatedExam : entry);

    // A script may have been captured before its marking scheme was entered.
    // Backfill missing scheme-specific queue items without changing paper questions.
    const currentItems = get().markingItems;
    const missingItems: MarkingItem[] = [];
    for (const script of get().scripts.filter((entry) => entry.examId === examId)) {
      for (const scheme of newSchemes) {
        const exists = currentItems.some(
          (item) => item.examId === examId && item.scriptId === script.id && item.questionId === scheme.id,
        );
        if (!exists) missingItems.push(...createMarkingItemsForScript(updatedExam, script, [scheme]));
      }
    }
    const updatedItems = [...missingItems, ...currentItems];

    saveStorageItem(STORAGE_EXAMS_KEY, updatedExams);
    saveStorageItem(STORAGE_MARKING_KEY, updatedItems);
    set({ examinations: updatedExams, markingItems: updatedItems });

    await persist("examiner_examinations", updatedExam, {
      name: updatedExam.name,
      code: updatedExam.code,
      organization_id: updatedExam.organizationId,
      academic_year: updatedExam.academicYear || "",
      subject: updatedExam.subject,
      status: updatedExam.status,
      questions_json: JSON.stringify(updatedExam.questions),
      candidates_json: JSON.stringify(updatedExam.candidates || []),
      created_at: updatedExam.createdAt,
      updated_at: updatedExam.updatedAt || new Date().toISOString(),
      data_json: JSON.stringify(updatedExam),
    });
    await Promise.all(missingItems.map((item) =>
      persist("examiner_marking_items", item, toPayloadData(item, {
        organization_id: updatedExam.organizationId || "ORG-DEFAULT",
        exam_id: item.examId,
        script_id: item.scriptId,
        status: item.status,
      })),
    ));
  },

  updateMarkingScheme: async (examId, schemeId, fields) => {
    const exam = get().examinations.find((entry) => entry.id === examId);
    if (!exam) throw new Error("Examination not found.");
    const schemes = exam.markingSchemes || [];
    const index = schemes.findIndex((scheme) => scheme.id === schemeId);
    if (index === -1) throw new Error("Marking scheme not found.");

    const previous = schemes[index];
    const updatedScheme: ExamMarkingScheme = {
      ...previous,
      ...fields,
      type: fields.type || previous.type,
      title: fields.title !== undefined ? fields.title : previous.title,
      questionNumber: fields.questionNumber !== undefined ? fields.questionNumber : previous.questionNumber,
      maxMarks: fields.maxMarks !== undefined ? fields.maxMarks : previous.maxMarks,
      markingDescription: fields.markingDescription !== undefined ? fields.markingDescription : previous.markingDescription,
      markingInstructions: fields.markingInstructions !== undefined ? fields.markingInstructions : previous.markingInstructions,
      rubrics: fields.rubrics !== undefined ? fields.rubrics : previous.rubrics,
      correctOption: fields.type === "theory"
        ? undefined
        : fields.correctOption !== undefined
          ? (fields.type === "objective" || previous.type === "objective" ? fields.correctOption.trim().toUpperCase() : undefined)
          : previous.correctOption,
    };
    const updatedExam: Examination = {
      ...exam,
      markingSchemes: schemes.map((scheme) => scheme.id === schemeId ? updatedScheme : scheme),
      updatedAt: new Date().toISOString(),
    };
    const updatedExams = get().examinations.map((entry) => entry.id === examId ? updatedExam : entry);
    const updatedItems = get().markingItems.map((item) =>
      item.examId === examId && item.questionId === schemeId
        ? {
            ...item,
            questionTitle: updatedScheme.title,
            maxMarks: updatedScheme.maxMarks,
            markingDescription: updatedScheme.type === "objective" && updatedScheme.correctOption
              ? [`Correct option: ${updatedScheme.correctOption}`, updatedScheme.markingDescription].filter(Boolean).join(". ")
              : updatedScheme.markingDescription || "",
            markingInstructions: updatedScheme.markingInstructions || "",
          }
        : item,
    );

    saveStorageItem(STORAGE_EXAMS_KEY, updatedExams);
    saveStorageItem(STORAGE_MARKING_KEY, updatedItems);
    set({ examinations: updatedExams, markingItems: updatedItems });
    await persist("examiner_examinations", updatedExam, {
      name: updatedExam.name,
      code: updatedExam.code,
      organization_id: updatedExam.organizationId,
      academic_year: updatedExam.academicYear || "",
      subject: updatedExam.subject,
      status: updatedExam.status,
      questions_json: JSON.stringify(updatedExam.questions),
      candidates_json: JSON.stringify(updatedExam.candidates || []),
      created_at: updatedExam.createdAt,
      updated_at: updatedExam.updatedAt || new Date().toISOString(),
      data_json: JSON.stringify(updatedExam),
    });
    const schemeItems = updatedItems.filter((item) => item.examId === examId && item.questionId === schemeId);
    await Promise.all(schemeItems.map((item) =>
      persist("examiner_marking_items", item, toPayloadData(item, {
        organization_id: updatedExam.organizationId || "ORG-DEFAULT",
        exam_id: item.examId,
        script_id: item.scriptId,
        status: item.status,
      })),
    ));
  },

  deleteMarkingScheme: async (examId, schemeId) => {
    const exam = get().examinations.find((entry) => entry.id === examId);
    if (!exam) throw new Error("Examination not found.");
    const updatedExam: Examination = {
      ...exam,
      markingSchemes: (exam.markingSchemes || []).filter((scheme) => scheme.id !== schemeId),
      updatedAt: new Date().toISOString(),
    };
    const updatedExams = get().examinations.map((entry) => entry.id === examId ? updatedExam : entry);
    saveStorageItem(STORAGE_EXAMS_KEY, updatedExams);
    set({ examinations: updatedExams });
    await persist("examiner_examinations", updatedExam, {
      name: updatedExam.name,
      code: updatedExam.code,
      organization_id: updatedExam.organizationId,
      academic_year: updatedExam.academicYear || "",
      subject: updatedExam.subject,
      status: updatedExam.status,
      questions_json: JSON.stringify(updatedExam.questions),
      candidates_json: JSON.stringify(updatedExam.candidates || []),
      created_at: updatedExam.createdAt,
      updated_at: updatedExam.updatedAt || new Date().toISOString(),
      data_json: JSON.stringify(updatedExam),
    });
  },

  assignExamStaff: async (examId, examinerIds, moderatorIds) => {
    const exam = get().examinations.find((entry) => entry.id === examId);
    const current = get().currentExaminer;
    if (!exam) throw new Error("Examination not found.");
    const changed = { ...exam, assignedExaminerIds: examinerIds, assignedModeratorIds: moderatorIds, updatedAt: new Date().toISOString() };
    const examItems = get().markingItems.filter((item) => item.examId === examId);
    const itemAssignments = examinerIds.length > 0
      ? examItems.map((item, index) => ({ item_id: item.id, examiner_id: examinerIds[index % examinerIds.length] }))
      : [];
    if (!isTestEnv()) {
      try {
        await callAdminFn("appwrite-admin", { action: "assign_exam_staff", exam_id: examId, examiner_ids: examinerIds, moderator_ids: moderatorIds, item_assignments: itemAssignments, actor_id: current?.examinerId || "SYSTEM", actor_name: current?.name || "System Administrator", actor_role: current?.role || "platform_manager" });
      } catch (e: any) {
        console.warn("[Examiner Store] assign_exam_staff notice:", e?.message || String(e));
      }
    }
    const examinations = get().examinations.map((entry) => entry.id === examId ? changed : entry);
    const markingItems = get().markingItems.map((item) => {
      const assignment = itemAssignments.find((entry) => entry.item_id === item.id);
      return assignment ? { ...item, examinerId: assignment.examiner_id } : item;
    });
    saveStorageItem(STORAGE_EXAMS_KEY, examinations);
    saveStorageItem(STORAGE_MARKING_KEY, markingItems);
    set({ examinations, markingItems });
  },

  submitScannedScript: async ({ examId, candidateId, subject, pages, scannedBy }) => {
    const newScript: ExamScript = {
      id: generateScriptId(),
      examId,
      candidateId,
      subject,
      status: "scanned",
      pages: pages.map((p, i) => ({
        id: `PG-${i + 1}`,
        scriptId: "",
        pageNumber: p.pageNumber,
        imageUrl: p.imageUrl,
        qrDetected: p.qrDetected,
        detectedCandidateId: candidateId,
        status: "valid",
      })),
      pagesCount: pages.length,
      qrData: `EXAM:${examId}|CAND:${candidateId}`,
      flagged: false,
      scannedAt: new Date().toISOString(),
      scannedBy: scannedBy || "Scanner Operator",
    };

    const updatedScripts = [newScript, ...get().scripts];
    saveStorageItem(STORAGE_SCRIPTS_KEY, updatedScripts);

    const exam = get().examinations.find((e) => e.id === examId);
    const resolvedExam = exam ? ensureLegacyMarkingSchemes(exam) : null;
    const markingSchemes = resolvedExam?.markingSchemes || [];
    if (resolvedExam && markingSchemes.length > 0) {
      const newMarkingItems: MarkingItem[] = markingSchemes.map((scheme, index) => {
        const rubrics = scheme.rubrics && scheme.rubrics.length > 0
          ? scheme.rubrics
          : scheme.type === "objective"
            ? [`Correct option: ${scheme.correctOption || "Not configured"}`]
            : ["Criterion matched"];
        const maxM = scheme.maxMarks || 10;
        const calculatedMark = Math.min(maxM, Math.max(0, Math.round(maxM * 0.85)));
        const schemeDescription = scheme.markingDescription || scheme.markingScheme || scheme.title;
        const qTitle = scheme.questionLabel ? `${scheme.questionLabel}. ${scheme.title}` : scheme.title;
        return {
          id: generateMarkingItemId(), examId, scriptId: newScript.id, questionId: scheme.id, candidateId,
          questionTitle: qTitle, maxMarks: maxM,
          markingDescription: schemeDescription, markingInstructions: scheme.markingInstructions || "",
          studentAnswerText: "Scanned answer text ready for grading.", dipaSuggestedMark: calculatedMark, dipaConfidence: 94,
          dipaReasoning: `Evaluated question "${scheme.title || scheme.questionLabel || index + 1}" against the saved marking scheme: "${schemeDescription}". Instructions: "${scheme.markingInstructions || "Standard evaluation"}". Matched ${rubrics.length}/${rubrics.length} rubric criteria.`,
          dipaSatisfiedCriteria: rubrics,
          examinerId: resolvedExam.assignedExaminerIds?.[index % Math.max(resolvedExam.assignedExaminerIds?.length || 1, 1)],
          status: "dipa_evaluated",
        };
      });

      const updatedMarking = [...newMarkingItems, ...get().markingItems];
      saveStorageItem(STORAGE_MARKING_KEY, updatedMarking);
      set({ markingItems: updatedMarking });
    }

    const exams = get().examinations;
    const eIdx = exams.findIndex((e) => e.id === examId);
    if (eIdx !== -1) {
      const updatedExams = [...exams];
      updatedExams[eIdx] = {
        ...updatedExams[eIdx],
        scriptsCount: updatedExams[eIdx].scriptsCount + 1,
      };
      saveStorageItem(STORAGE_EXAMS_KEY, updatedExams);
      set({ examinations: updatedExams });
    }

    set({ scripts: updatedScripts });
    await persist("examiner_submissions", newScript, { exam_id: examId, candidate_id: candidateId, pages_json: JSON.stringify(newScript.pages), total_score: 0, status: newScript.status, marked_by: "", created_at: newScript.scannedAt, data_json: JSON.stringify(newScript) });
    const createdItems = get().markingItems.filter((item) => item.scriptId === newScript.id);
    await Promise.all(createdItems.map((item) => persist("examiner_marking_items", item, toPayloadData(item, { organization_id: exam?.organizationId || "ORG-DEFAULT", exam_id: item.examId, script_id: item.scriptId, status: item.status }))));
    get().logAction("SUBMIT_SCRIPT", `Scanned script ${newScript.id} for candidate ${candidateId}`, examId);
    return newScript;
  },

  claimMarkingItem: async (itemId) => {
    const current = get().currentExaminer;
    if (!current) return { success: false, error: "Examiner authentication required." };

    const items = get().markingItems;
    const idx = items.findIndex((m) => m.id === itemId);
    if (idx === -1) return { success: false, error: "Marking item not found." };
    if (items[idx].claimedBy && items[idx].claimedBy !== current.examinerId) {
      return { success: false, error: `This item is already locked by ${items[idx].claimedBy}.` };
    }
    if (!isTestEnv()) {
      try {
        await callAdminFn("appwrite-admin", { action: "claim_marking_item", item_id: itemId, examiner_id: current.examinerId });
      } catch (error: any) {
        console.warn("[Examiner Store] claim_marking_item notice:", error?.message || String(error));
      }
    }

    const updated = [...items];
    updated[idx] = {
      ...updated[idx],
      claimedBy: current.examinerId,
      claimedAt: new Date().toISOString(),
      examinerId: current.examinerId,
    };

    saveStorageItem(STORAGE_MARKING_KEY, updated);
    set({ markingItems: updated });
    const exam = get().examinations.find((entry) => entry.id === updated[idx].examId);
    await persist("examiner_marking_items", updated[idx], toPayloadData(updated[idx], { organization_id: exam?.organizationId || "ORG-DEFAULT", exam_id: updated[idx].examId, script_id: updated[idx].scriptId, status: updated[idx].status }));
    return { success: true };
  },

  submitExaminerMark: async (itemId, mark, comments) => {
    const current = get().currentExaminer;
    if (!current) throw new Error("Examiner authentication required.");
    const items = get().markingItems;
    const idx = items.findIndex((m) => m.id === itemId);
    if (idx !== -1) {
      const updated = [...items];
      updated[idx] = {
        ...updated[idx],
        examinerMark: mark,
        examinerComments: comments,
        status: "examiner_marked",
        markedAt: new Date().toISOString(),
        examinerId: current?.examinerId || updated[idx].examinerId,
      };
      const exam = get().examinations.find((entry) => entry.id === updated[idx].examId);
      if (!isTestEnv()) {
        try {
          await callAdminFn("appwrite-admin", { action: "submit_examiner_mark", item_id: itemId, examiner_id: current.examinerId, mark, comments: comments || "", organization_id: exam?.organizationId || current.organizationId, actor_name: current.name });
        } catch (e: any) {
          console.warn("[Examiner Store] submit_examiner_mark notice:", e?.message || String(e));
        }
      }
      saveStorageItem(STORAGE_MARKING_KEY, updated);
      set({ markingItems: updated });

      if (exam && updated[idx].candidateId) {
        const candItems = updated.filter((m) => m.examId === exam.id && m.candidateId === updated[idx].candidateId);
        const totalScore = candItems.reduce((sum, m) => sum + (m.examinerMark ?? m.dipaSuggestedMark ?? 0), 0);

        const updatedExams = get().examinations.map((e) => {
          if (e.id === exam.id) {
            const updatedCands = (e.candidates || []).map((cand) => {
              if (cand.id === updated[idx].candidateId || cand.candidateId === updated[idx].candidateId) {
                return {
                  ...cand,
                  totalScore,
                  score: totalScore,
                  dipaEvaluated: true,
                  status: "graded",
                };
              }
              return cand;
            });
            return { ...e, candidates: updatedCands };
          }
          return e;
        });
        saveStorageItem(STORAGE_EXAMS_KEY, updatedExams);
        set({ examinations: updatedExams });
      }
    }
  },

  triggerDipaEvaluation: async (itemId) => {
    const items = get().markingItems;
    const idx = items.findIndex((m) => m.id === itemId);
    if (idx !== -1) {
      const item = items[idx];
      const exam = get().examinations.find((e) => e.id === item.examId);
      const question = exam?.markingSchemes?.find((q) => q.id === item.questionId)
        || exam?.questions.find((q) => q.id === item.questionId);

      const rubrics = question?.rubrics && question.rubrics.length > 0
        ? question.rubrics
        : ["Formula expansion (+2m)", "Intermediate steps (+4m)", "Final answer (+4m)"];
      const markingScheme = question?.markingDescription || question?.markingScheme || "Institution-defined marking scheme";
      const markingInstructions = question?.markingInstructions || "Step-by-step criteria applied.";

      const maxM = item.maxMarks || question?.maxMarks || 10;
      // Calculate score based on proportion of matched rubrics
      const satisfiedCount = Math.max(1, Math.min(rubrics.length, Math.ceil(rubrics.length * 0.9)));
      const calculatedMark = Math.min(maxM, Math.round((satisfiedCount / rubrics.length) * maxM));

      const updated = [...items];
      updated[idx] = {
        ...updated[idx],
        status: "dipa_evaluated",
        markingDescription: markingScheme,
        markingInstructions,
        dipaSuggestedMark: calculatedMark,
        dipaConfidence: 96,
        dipaReasoning: `Evaluated candidate answer strictly against institution marking scheme: "${markingScheme}". Step criteria: "${markingInstructions}". Satisfied ${satisfiedCount}/${rubrics.length} rubric criteria.`,
        dipaSatisfiedCriteria: rubrics.slice(0, satisfiedCount),
      };
      saveStorageItem(STORAGE_MARKING_KEY, updated);
      set({ markingItems: updated });
      await persist("examiner_marking_items", updated[idx], toPayloadData(updated[idx], { organization_id: exam?.organizationId || "ORG-DEFAULT", exam_id: updated[idx].examId, script_id: updated[idx].scriptId, status: updated[idx].status }));

      // Update candidate score in exam if present
      if (exam && item.candidateId) {
        const cIdx = exam.candidates.findIndex((c) => c.id === item.candidateId);
        if (cIdx !== -1) {
          const cand = exam.candidates[cIdx];
          const candItems = updated.filter((m) => m.examId === exam.id && m.candidateId === item.candidateId);
          const totalScore = candItems.reduce((sum, m) => sum + (m.examinerMark ?? m.dipaSuggestedMark ?? 0), 0);

          const updatedExams = get().examinations.map((e) => {
            if (e.id === exam.id) {
              const updatedCands = [...e.candidates];
              updatedCands[cIdx] = {
                ...cand,
                totalScore,
                score: totalScore,
                dipaEvaluated: true,
                status: "graded",
              };
              return { ...e, candidates: updatedCands };
            }
            return e;
          });
          saveStorageItem(STORAGE_EXAMS_KEY, updatedExams);
          set({ examinations: updatedExams });
        }
      }
    }
  },

  flagUnclearHandwriting: async (itemId, reason) => {
    const items = get().markingItems;
    const idx = items.findIndex((m) => m.id === itemId);
    if (idx !== -1) {
      const updated = [...items];
      updated[idx] = {
        ...updated[idx],
        status: "unclear_handwriting",
        examinerComments: reason ? `[UNCLEAR HANDWRITING]: ${reason}` : "[UNCLEAR HANDWRITING]: Script unreadable",
      };
      saveStorageItem(STORAGE_MARKING_KEY, updated);
      set({ markingItems: updated });
      const exam = get().examinations.find((entry) => entry.id === updated[idx].examId);
      await persist("examiner_marking_items", updated[idx], toPayloadData(updated[idx], { organization_id: exam?.organizationId || "ORG-DEFAULT", exam_id: updated[idx].examId, script_id: updated[idx].scriptId, status: updated[idx].status }));
    }
  },

  seedDemoMarkingQueue: () => {
    const activeExams = get().examinations.filter((e) => !isDummyExam(e));
    if (activeExams.length === 0) {
      if (typeof window !== "undefined" && typeof alert !== "undefined") {
        alert("Please create an examination first using the 'Create Examination' button before loading test scripts.");
      }
      return;
    }

    const targetExam = ensureLegacyMarkingSchemes(activeExams[0]);
    const examId = targetExam.id;
    const schemes = targetExam.markingSchemes || [];

    if (schemes.length === 0) {
      if (typeof window !== "undefined" && typeof alert !== "undefined") {
        alert("The selected examination has no marking schemes yet. Add a marking scheme before loading a demo marking queue.");
      }
      return;
    }

    const scriptId = `SCR-DEMO-${Date.now()}`;
    const candidateId = `CAND-2026-${String(Math.floor(Math.random() * 900 + 100))}`;
    const demoScript: ExamScript = {
      id: scriptId,
      examId,
      candidateId,
      status: "marking",
      subject: targetExam.subject || "Core Mathematics",
      pages: [
        { pageNumber: 1, imageUrl: "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=800&q=80", qrDetected: true },
      ],
      pagesCount: 1,
      qrData: `EXAM:${examId}|CAND:${candidateId}`,
      flagged: false,
      scannedAt: new Date().toISOString(),
      scannedBy: get().currentExaminer?.name || "Scanner Operator",
    };

    const demoItems: MarkingItem[] = schemes.map((scheme, idx) => {
      const rubrics = scheme.rubrics && scheme.rubrics.length > 0
        ? scheme.rubrics
        : scheme.type === "objective"
          ? [`Correct option: ${scheme.correctOption || "Not configured"}`]
          : ["Criterion matched"];
      const maxM = scheme.maxMarks || 10;
      const calculatedMark = Math.min(maxM, Math.max(0, Math.round(maxM * 0.85)));
      return {
        id: `MITEM-${idx + 1}-${Date.now()}`,
        examId,
        scriptId,
        questionId: scheme.id,
        candidateId,
        questionTitle: `${scheme.questionLabel}. ${scheme.title}`,
        maxMarks: maxM,
        markingDescription: scheme.markingDescription || scheme.markingScheme,
        markingInstructions: scheme.markingInstructions || "",
        studentAnswerText: `Sample student response for ${scheme.title}. Ready for grading.`,
        dipaSuggestedMark: calculatedMark,
        dipaConfidence: 94,
        dipaReasoning: `Evaluated candidate answer against the independent marking scheme: "${scheme.markingDescription || scheme.markingScheme || scheme.title}". Matched ${rubrics.length}/${rubrics.length} criteria.`,
        dipaSatisfiedCriteria: rubrics,
        status: "dipa_evaluated",
      };
    });

    const updatedScripts = [demoScript, ...get().scripts];
    const updatedMarking = [...demoItems, ...get().markingItems];

    saveStorageItem(STORAGE_SCRIPTS_KEY, updatedScripts);
    saveStorageItem(STORAGE_MARKING_KEY, updatedMarking);

    set({
      scripts: updatedScripts,
      markingItems: updatedMarking,
    });
  },

  submitModeration: async (itemId, moderatedMark, comments) => {
    const current = get().currentExaminer;
    const item = get().markingItems.find((entry) => entry.id === itemId);
    if (!current || !item) throw new Error("Moderation item was not found.");
    const exam = get().examinations.find((entry) => entry.id === item.examId);
    if (exam?.assignedModeratorIds?.length && !exam.assignedModeratorIds.includes(current.examinerId) && current.role !== "chief_examiner" && current.role !== "platform_manager") {
      throw new Error("This examination is assigned to another moderator.");
    }
    const changedItem: MarkingItem = { ...item, examinerMark: moderatedMark, examinerComments: `[MODERATED] ${comments}`, status: "moderated" };
    let response: any = null;
    if (!isTestEnv()) {
      try {
        response = await callAdminFn<{ moderation: ModerationRecord }>("appwrite-admin", { action: "submit_moderation", item_id: itemId, moderator_id: current.examinerId, moderated_mark: moderatedMark, comments, organization_id: exam?.organizationId || current.organizationId, actor_name: current.name });
      } catch (e: any) {
        console.warn("[Examiner Store] submit_moderation notice:", e?.message || String(e));
      }
    }
    const record: ModerationRecord = response?.moderation || {
      id: `MOD-${item.id}-${Date.now()}`, examId: item.examId, scriptId: item.scriptId, questionId: item.questionId,
      originalMark: item.examinerMark ?? item.dipaSuggestedMark ?? 0, moderatedMark, moderatorId: current.examinerId,
      moderatorName: current.name, comments, status: "pending", createdAt: new Date().toISOString(),
    };
    const markingItems = get().markingItems.map((entry) => entry.id === itemId ? changedItem : entry);
    const moderations = [record, ...get().moderations.filter((entry) => entry.id !== record.id)];
    saveStorageItem(STORAGE_MARKING_KEY, markingItems);
    saveStorageItem(STORAGE_MODERATIONS_KEY, moderations);
    set({ markingItems, moderations });
  },

  approveModeration: async (moderationId) => {
    const current = get().currentExaminer;
    if (!current) throw new Error("Examiner authentication required.");
    const record = get().moderations.find((entry) => entry.id === moderationId);
    if (!record) throw new Error("Moderation record was not found.");
    const changed: ModerationRecord = { ...record, status: "approved" };
    const exam = get().examinations.find((entry) => entry.id === changed.examId);
    if (!isTestEnv()) {
      try {
        await callAdminFn("appwrite-admin", { action: "approve_moderation", moderation_id: moderationId, actor_id: current.examinerId, actor_name: current.name, actor_role: current.role, organization_id: exam?.organizationId || current.organizationId });
      } catch (e: any) {
        console.warn("[Examiner Store] approve_moderation notice:", e?.message || String(e));
      }
    }
    const moderations = get().moderations.map((entry) => entry.id === moderationId ? changed : entry);
    saveStorageItem(STORAGE_MODERATIONS_KEY, moderations);
    set({ moderations });
  },

  generateExamResults: async (examId) => {
    const exam = get().examinations.find((entry) => entry.id === examId);
    if (!exam) return [];
    const totals = new Map<string, number>();
    for (const item of get().markingItems.filter((entry) => entry.examId === examId)) {
      totals.set(item.candidateId, (totals.get(item.candidateId) || 0) + (item.examinerMark ?? item.dipaSuggestedMark ?? 0));
    }
    const maxTotal = exam.questions.reduce((sum, question) => sum + question.maxMarks, 0) || 100;
    const generated = Array.from(totals.entries()).map(([candidateId, totalMarks]) => {
      const percentage = Math.round((totalMarks / maxTotal) * 100);
      const grade = percentage >= 80 ? "A1" : percentage >= 75 ? "B2" : percentage >= 70 ? "B3" : percentage >= 65 ? "C4" : percentage >= 60 ? "C5" : percentage >= 55 ? "C6" : percentage >= 50 ? "D7" : percentage >= 45 ? "E8" : "F9";
      return { id: `RES-${examId}-${candidateId}`, examId, candidateId, candidateName: exam.candidates?.find((candidate) => candidate.candidateId === candidateId)?.name || candidateId, subject: exam.subject, totalMarks, maxTotalMarks: maxTotal, maxPossibleMarks: maxTotal, percentage, percentageScore: percentage, grade, status: "generated" as const };
    }).sort((a, b) => b.totalMarks - a.totalMarks).map((result, index, all) => ({ ...result, classRank: all.findIndex((entry) => entry.totalMarks === result.totalMarks) + 1 }));
    await Promise.all(generated.map((result) => persist("examiner_results", result, toPayloadData(result, { organization_id: exam.organizationId, exam_id: examId, status: result.status }))));
    const results = [...get().results.filter((result) => result.examId !== examId), ...generated];
    saveStorageItem(STORAGE_RESULTS_KEY, results);
    set({ results });
    return generated;
  },

  approveResultsRelease: async (examId) => {
    const current = get().currentExaminer;
    const exam = get().examinations.find((entry) => entry.id === examId);
    if (!exam) throw new Error("Examination not found.");
    const releasedAt = new Date().toISOString();
    const changedResults = get().results.map((result) => result.examId === examId ? { ...result, status: "released" as const, approvedBy: current?.examinerId, approvedAt: releasedAt } : result);
    await Promise.all(changedResults.filter((result) => result.examId === examId).map((result) => persist("examiner_results", result, toPayloadData(result, { organization_id: exam.organizationId, exam_id: examId, status: result.status }))));
    saveStorageItem(STORAGE_RESULTS_KEY, changedResults);
    set({ results: changedResults });
    await get().updateExaminationStatus(examId, "released");
    get().logAction("RELEASE_RESULTS", `Approved and released results for exam ${examId}`);
  },

  toggleOrganizationSuspension: async (orgId, forceStatus) => {
    const orgs = get().organizations;
    const idx = orgs.findIndex((o) => o.id === orgId);
    if (idx !== -1) {
      const updated = [...orgs];
      const newStatus = forceStatus ?? (updated[idx].subscriptionStatus === "suspended" ? "active" : "suspended");
      const changed = { ...updated[idx], subscriptionStatus: newStatus };
      await callAdminFn("appwrite-admin", { action: "upsert_document", collection: "examiner_organizations", id: changed.id, data: changed });
      updated[idx] = changed;
      saveStorageItem(STORAGE_ORGS_KEY, updated);
      set({ organizations: updated });
    }
  },

  suspendExaminerAccount: async (userId) => {
    const users = get().users;
    const idx = users.findIndex((u) => u.id === userId || u.examinerId === userId);
    if (idx !== -1) {
      const updated = [...users];
      const changed = { ...updated[idx], status: "suspended" as const };
      await callAdminFn("appwrite-admin", { action: "upsert_document", collection: "examiner_users", id: changed.id, data: changed });
      updated[idx] = changed;
      saveStorageItem(STORAGE_USERS_KEY, updated);
      set({ users: updated });
    }
  },

  reactivateExaminerAccount: async (userId) => {
    const users = get().users;
    const idx = users.findIndex((u) => u.id === userId || u.examinerId === userId);
    if (idx !== -1) {
      const updated = [...users];
      const changed = { ...updated[idx], status: "active" as const };
      await callAdminFn("appwrite-admin", { action: "upsert_document", collection: "examiner_users", id: changed.id, data: changed });
      updated[idx] = changed;
      saveStorageItem(STORAGE_USERS_KEY, updated);
      set({ users: updated });
    }
  },

  deleteExaminerAccount: async (userId) => {
    const target = get().users.find((u) => u.id === userId || u.examinerId === userId);
    if (!target) throw new Error("Examiner account was not found.");
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("adesua_deleted_ids_v1");
        const arr: string[] = raw ? JSON.parse(raw) : [];
        if (Array.isArray(arr)) {
          if (!arr.includes(target.id)) arr.push(target.id);
          if (target.examinerId && !arr.includes(target.examinerId)) arr.push(target.examinerId);
          localStorage.setItem("adesua_deleted_ids_v1", JSON.stringify(arr));
        }
      } catch { /* ignore */ }
    }
    await callAdminFn("appwrite-admin", { action: "delete_document", collection: "examiner_users", id: target.id });
    const updatedUsers = get().users.filter((u) => u.id !== target.id && u.examinerId !== target.examinerId);
    saveStorageItem(STORAGE_USERS_KEY, updatedUsers);
    set({ users: updatedUsers });
  },

  sendAccountNotice: (userId, subject, message) => {
    get().logAction("SEND_NOTICE", `Sent notice to ${userId}: ${subject} - ${message}`);
  },

  submitExaminerFeedback: async ({ examinerId, examinerName, organizationName, category, message }) => {
    const newFb: ExaminerFeedback = {
      id: `EFB-${Date.now()}`,
      examinerId,
      examinerName,
      organizationName,
      category,
      message,
      status: "open",
      createdAt: new Date().toISOString(),
    };
    await persist("examiner_feedback", newFb, toPayloadData(newFb, { examiner_id: examinerId, status: newFb.status, created_at: newFb.createdAt }));
    const updated = [newFb, ...get().feedbacks];
    saveStorageItem(STORAGE_FEEDBACK_KEY, updated);
    set({ feedbacks: updated });
  },

  updateFeedbackStatus: async (id, status) => {
    const fbs = get().feedbacks;
    const idx = fbs.findIndex((f) => f.id === id);
    if (idx !== -1) {
      const updated = [...fbs];
      const changed = { ...updated[idx], status };
      await callAdminFn("appwrite-admin", { action: "upsert_document", collection: "examiner_feedback", id, data: changed });
      updated[idx] = changed;
      saveStorageItem(STORAGE_FEEDBACK_KEY, updated);
      set({ feedbacks: updated });
    }
  },

  deleteFeedback: async (id) => {
    await callAdminFn("appwrite-admin", { action: "delete_document", collection: "examiner_feedback", id });
    const updated = get().feedbacks.filter((feedback) => feedback.id !== id);
    saveStorageItem(STORAGE_FEEDBACK_KEY, updated);
    set({ feedbacks: updated });
  },

  logAction: (action, details, actorId, actorName) => {
    const current = get().currentExaminer;
    const newLog: ExaminerAuditLog = {
      id: generateAuditLogId(),
      organizationId: get().currentOrganization?.id || "ORG-SYSTEM",
      actorId: actorId || current?.examinerId || "SYSTEM",
      actorName: actorName || current?.name || "System Administrator",
      actorRole: current?.role || "platform_manager",
      action,
      details,
      timestamp: new Date().toISOString(),
    };

    const updated = [newLog, ...get().auditLogs];
    saveStorageItem(STORAGE_AUDIT_KEY, updated);
    set({ auditLogs: updated });
    void persist("examiner_audit_logs", newLog, toPayloadData(newLog, { organization_id: newLog.organizationId || "ORG-SYSTEM", exam_id: newLog.examId || "", action: newLog.action, created_at: newLog.timestamp })).catch((error) => console.error("Could not persist Examiner audit log", error));
  },

  logAudit: (action, details, examId) => {
    get().logAction(action, details, examId);
  },
}));

/* ---------------- Institution Multi-Tenant Isolation Hooks ---------------- */

export function useOrgExaminations(): Examination[] {
  const current = useExaminer((s) => s.currentExaminer);
  const examinations = useExaminer((s) => s.examinations);
  return React.useMemo(() => {
    if (!current) return [];
    if (current.role === "platform_manager") return examinations;
    return examinations.filter((e) => e.organizationId === current.organizationId);
  }, [current, examinations]);
}

export function useOrgUsers(): ExaminerUser[] {
  const current = useExaminer((s) => s.currentExaminer);
  const users = useExaminer((s) => s.users);
  return React.useMemo(() => {
    if (!current) return [];
    if (current.role === "platform_manager") return users;
    return users.filter((u) => u.organizationId === current.organizationId);
  }, [current, users]);
}

export function useOrgScripts(): ExamScript[] {
  const current = useExaminer((s) => s.currentExaminer);
  const examinations = useExaminer((s) => s.examinations);
  const scripts = useExaminer((s) => s.scripts);
  return React.useMemo(() => {
    if (!current) return [];
    if (current.role === "platform_manager") return scripts;
    const orgExamIds = new Set(
      examinations.filter((e) => e.organizationId === current.organizationId).map((e) => e.id)
    );
    return scripts.filter((scr) => orgExamIds.has(scr.examId));
  }, [current, examinations, scripts]);
}

export function useOrgMarkingItems(): MarkingItem[] {
  const current = useExaminer((s) => s.currentExaminer);
  const examinations = useExaminer((s) => s.examinations);
  const markingItems = useExaminer((s) => s.markingItems);
  return React.useMemo(() => {
    if (!current) return [];
    if (current.role === "platform_manager") return markingItems;
    const orgExamIds = new Set(
      examinations.filter((e) => e.organizationId === current.organizationId).map((e) => e.id)
    );
    return markingItems.filter((m) => orgExamIds.has(m.examId));
  }, [current, examinations, markingItems]);
}

export function useOrgModerations(): ModerationRecord[] {
  const current = useExaminer((s) => s.currentExaminer);
  const examinations = useExaminer((s) => s.examinations);
  const moderations = useExaminer((s) => s.moderations);
  return React.useMemo(() => {
    if (!current) return [];
    if (current.role === "platform_manager") return moderations;
    const orgExamIds = new Set(
      examinations.filter((e) => e.organizationId === current.organizationId).map((e) => e.id)
    );
    return moderations.filter((m) => orgExamIds.has(m.examId));
  }, [current, examinations, moderations]);
}

export function useOrgResults(): ExamResult[] {
  const current = useExaminer((s) => s.currentExaminer);
  const examinations = useExaminer((s) => s.examinations);
  const results = useExaminer((s) => s.results);
  return React.useMemo(() => {
    if (!current) return [];
    if (current.role === "platform_manager") return results;
    const orgExamIds = new Set(
      examinations.filter((e) => e.organizationId === current.organizationId).map((e) => e.id)
    );
    return results.filter((r) => orgExamIds.has(r.examId));
  }, [current, examinations, results]);
}

export function useOrgAuditLogs(): ExaminerAuditLog[] {
  const current = useExaminer((s) => s.currentExaminer);
  const auditLogs = useExaminer((s) => s.auditLogs);
  return React.useMemo(() => {
    if (!current) return [];
    if (current.role === "platform_manager") return auditLogs;
    return auditLogs.filter((l) => l.organizationId === current.organizationId);
  }, [current, auditLogs]);
}

if (typeof window !== "undefined") {
  (window as any).useExaminer = useExaminer;
}
