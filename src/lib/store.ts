import { create } from "zustand";
import { supabase } from "@/integrations/supabase/client";
import { appwrite, account, databases, Query, ID } from "@/lib/appwrite";
import { deleteAppwriteUserAccount, resetPinWithRecoveryCodeServer, appwriteUpsertDocument, appwriteDeleteDocument } from "./appwriteServer";
import { callAdminFn } from "./edgeFn";

export { callAdminFn };
import { claimSession } from "@/lib/sessionGuard";
import type {
  Announcement,
  Book,
  Career,
  CareerIntelRecord,
  Opportunity,
  OpportunityIntelRecord,
  Institution,
  InstitutionIntelRecord,
  Level,
  Notification,
  ProgressState,
  SavedState,
  Scholarship,
  ScholarshipIntelRecord,
  IntelStatus,
  UploadedDoc,
  User,
  UserStatus,
  PortfolioProject,
  Certificate,
  CriticalThinkingLog,
  LeadershipActivity,
  UserFeedback,
  FeedbackCategory,
} from "./types";
import { dipaScholarshipIntelService, INITIAL_SCHOLARSHIP_INTEL } from "@/services/dipaScholarshipIntelService";
import { dipaCareerIntelService, INITIAL_CAREER_INTEL } from "@/services/dipaCareerIntelService";
import { dipaOpportunityIntelService, INITIAL_OPPORTUNITY_INTEL } from "@/services/dipaOpportunityIntelService";
import { dipaInstitutionIntelService, INITIAL_INSTITUTION_INTEL } from "@/services/dipaInstitutionIntelService";
import { computeRemainingWeeklyQuota, recordDipaLedgerAction, getSuppressedSignatures } from "@/services/dipaQuotaService";
import { detectLanguage, type LangCode } from "./i18n";
import { generateAdesuaId, generateRecoveryId, isValidPin } from "./id-generator";

export const uid = () => crypto.randomUUID();
export const now = () => new Date().toISOString();

async function callAdminPublish(entity: string, operation: string, payload: any) {
  await callAdminFn("admin-publish", { entity, operation, payload });
}

/* --------------------------------------------------------------------------
 * Appwrite document adapters
 *
 * Appwrite collections store nested data in `*_json` string attributes and have
 * no `id` attribute (the document id is `$id`). Writing the raw Postgres-shaped
 * row was rejected by Appwrite, and because the failure was swallowed the
 * publish only ever lived in local cache — which is exactly why materials and
 * institutions kept reappearing and vanishing. Everything now goes through
 * these adapters.
 * ------------------------------------------------------------------------ */

const JSON_ATTRS = new Set([
  "lessons",
  "versions",
  "lesson_source",
  "source_sections",
  "manifest",
  "ai_config",
  "skills",
  "goals",
  "career_interests",
]);

export function parseJsonAttr<T>(raw: unknown, fallback: T): T {
  if (raw === null || raw === undefined || raw === "") return fallback;
  if (typeof raw !== "string") return raw as T;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** Converts a Postgres-shaped row into a valid Appwrite document payload. */
export function toAppwriteDoc(row: Row): Row {
  const out: Row = {};
  for (const [key, value] of Object.entries(row)) {
    if (key === "id" || value === undefined) continue;
    if (JSON_ATTRS.has(key) || (value !== null && typeof value === "object")) {
      out[`${key}_json`] = JSON.stringify(value ?? (Array.isArray(value) ? [] : {}));
      continue;
    }
    out[key] = value;
  }
  if (!out.created_at) out.created_at = new Date().toISOString();
  out.updated_at = new Date().toISOString();
  return out;
}

/**
 * Persists a record to Appwrite through the server-key bridge, then mirrors it
 * to the legacy backend. A failure on BOTH is surfaced so the admin sees the
 * publish fail instead of believing it succeeded.
 */
async function persistRecord(collection: string, entity: string, id: string, row: Row) {
  const problems: string[] = [];
  try {
    await appwriteUpsertDocument(collection, id, toAppwriteDoc(row));
  } catch (e: any) {
    problems.push(e?.message || String(e));
  }
  try {
    await callAdminPublish(entity, "upsert", row);
  } catch (e: any) {
    problems.push(e?.message || String(e));
  }
  if (problems.length >= 2) {
    throw new Error(`Could not save this ${entity}. ${problems[0]}`);
  }
}

async function purgeRecord(collection: string, entity: string, id: string) {
  const problems: string[] = [];
  try {
    await appwriteDeleteDocument(collection, id);
  } catch (e: any) {
    problems.push(e?.message || String(e));
  }
  try {
    const tableMap: Record<string, string> = {
      books: "books",
      careers: "careers",
      opportunities: "opportunities",
      scholarships: "scholarships",
      institutions: "schools",
      announcements: "announcements",
    };
    const tableName = tableMap[collection] || collection;
    await (supabase as any).from(tableName).delete().eq("id", id);
  } catch (e: any) {
    /* ignore fallback error */
  }
  try {
    await callAdminPublish(entity, "delete", { id });
  } catch (e: any) {
    /* ignore fallback error */
  }
}



export interface PlatformSettings {
  platformName: string;
  supportEmail: string;
  testMode: boolean;
  dipaEnabled: boolean;
  paymentsEnabled: boolean;
  pwaPrompt: boolean;
  theme: "light" | "dark";
  language: LangCode;
  notifications: boolean;
  demoVideoUrl: string;
  demoVideoEnabled: boolean;
  demoVideoProvider: string;
  demoVideoTitle: string;
}

export interface AuditEntry {
  id: string;
  action: string;
  target: string;
  at: string;
}

export interface AdminMetrics {
  total_users: number;
  pending_users: number;
  info_requested: number;
  approved_users: number;
  suspended_users: number;
  online_users: number;
  new_users_7d: number;
  books_total: number;
  books_published: number;
  careers_published: number;
  schools_published: number;
  scholarships_published: number;
  announcements_published: number;
  unread_admin_notifications: number;
  assessments_taken: number;
  lessons_completed: number;
  institutions_total: number;
  active_subscriptions: number;
}

export interface CompetencyCategory {
  key: string;
  label: string;
  accuracy: number | null;
  submissions: number;
  graded: number;
  topClue: string | null;
}

export interface CompetencyLevel {
  level: string;
  learners: number;
  submissions: number;
  avgScore: number | null;
}

export interface CompetencySubmission {
  id: string;
  learner: string;
  level: string;
  category: string;
  activityType: string;
  topic: string;
  score: number | null;
  evaluation: string;
  at: string;
}

export interface CompetencyData {
  categories: CompetencyCategory[];
  levels: CompetencyLevel[];
  recent: CompetencySubmission[];
  totalSubmissions: number;
  gradedSubmissions: number;
  averageAccuracy: number | null;
  activeLearners: number;
}



const LOCAL_KEY = "adesua-prefs";
type LocalPrefs = Pick<PlatformSettings, "theme" | "language" | "notifications">;

function readPrefs(): LocalPrefs {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) return { ...defaultPrefs, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return defaultPrefs;
}
const defaultPrefs: LocalPrefs = {
  theme: "light",
  language: detectLanguage(),
  notifications: true,
};
function writePrefs(p: LocalPrefs) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(p));
}

const DEMO_VIDEO_KEY = "adesua-demo-video-config";
interface DemoVideoPrefs {
  demoVideoUrl: string;
  demoVideoEnabled: boolean;
  demoVideoProvider: string;
  demoVideoTitle: string;
}

function readDemoVideoPrefs(): DemoVideoPrefs {
  try {
    const raw = localStorage.getItem(DEMO_VIDEO_KEY);
    if (raw) return { ...defaultDemoVideoPrefs, ...JSON.parse(raw) };
  } catch (e) { /* ignore */ }
  return defaultDemoVideoPrefs;
}

const defaultDemoVideoPrefs: DemoVideoPrefs = {
  demoVideoUrl: "",
  demoVideoEnabled: true,
  demoVideoProvider: "youtube",
  demoVideoTitle: "Adesua Platform Overview",
};

function writeDemoVideoPrefs(p: DemoVideoPrefs) {
  try {
    localStorage.setItem(DEMO_VIDEO_KEY, JSON.stringify(p));
  } catch (e) { /* ignore */ }
}

const TEST_MODE_KEY = "adesua-test-mode";
function readTestMode(): boolean {
  try {
    const raw = localStorage.getItem(TEST_MODE_KEY);
    if (raw !== null) return JSON.parse(raw) === true;
  } catch (e) { /* ignore */ }
  return false;
}
function writeTestMode(v: boolean) {
  try {
    localStorage.setItem(TEST_MODE_KEY, JSON.stringify(v));
  } catch (e) { /* ignore */ }
}

const LAST_USER_KEY = "adesua-last-active-user-id";
function readLastUserId(): string | null {
  try {
    return localStorage.getItem(LAST_USER_KEY);
  } catch (e) { /* ignore */ }
  return null;
}
function writeLastUserId(uid: string | null) {
  try {
    if (uid) localStorage.setItem(LAST_USER_KEY, uid);
    else localStorage.removeItem(LAST_USER_KEY);
  } catch (e) { /* ignore */ }
}

/* ------------------------------ row mappers ------------------------------ */

type Row = Record<string, any>;

function toUser(r: Row): User {
  const docId = r.$id || r.id;
  const createdAt = r.$createdAt || r.created_at || new Date().toISOString();
  return {
    id: docId,
    adesuaId: r.adesua_id ?? "",
    recoveryCode: r.recovery_code ?? r.recovery_id ?? "",
    email: r.email ?? "",
    name: r.name ?? "",
    institution: r.institution_name ?? "",
    level: r.level || "SHS",
    accountType: r.account_type || "individual",
    status: r.status || "pending",
    createdAt: createdAt,
    lastSeen: r.last_seen || createdAt,
    plan: r.plan || "free",
    photo: r.photo_url ?? undefined,
    bio: r.bio ?? undefined,
    skills: r.skills ?? [],
    goals: r.goals ?? [],
    careerInterests: r.career_interests ?? [],
    documents: (r.documents as UploadedDoc[] | null) ?? [],
    notes: r.notes ?? undefined,
    rejectionReason: r.rejection_reason ?? undefined,
    requiredDocuments: r.required_documents ?? undefined,
    verificationHistory: r.verification_history ?? [],
    online: !!r.online,
    activeSessionToken: r.active_session_token ?? undefined,
  };
}

/**
 * Merge freshly fetched profile rows with any client-side fields and existing user data.
 * Guarantees network resiliency: if incoming is empty or partial (e.g. RLS restrictions
 * or transient socket drops), existing users and approved statuses are strictly preserved.
 */
function mergeUsers(incoming: User[], existing: User[]): User[] {
  if (!incoming || incoming.length === 0) return existing;

  const combined = [...incoming, ...existing];
  const mergedMap = new Map<string, User>();

  for (const u of combined) {
    if (!u) continue;
    const cleanAdesuaId = u.adesuaId ? u.adesuaId.trim().toUpperCase() : "";
    const cleanEmail = u.email ? u.email.trim().toLowerCase() : "";
    const key = cleanAdesuaId || cleanEmail || u.id;

    if (!key) continue;

    const old = mergedMap.get(key);
    if (!old) {
      const isLocallyApproved =
        localStorage.getItem(`adesua_approved_user_${u.id}`) === "true" ||
        (cleanAdesuaId && localStorage.getItem(`adesua_approved_user_${cleanAdesuaId}`) === "true");
      const finalStatus = isLocallyApproved && u.status === "pending" ? "approved" : u.status || "approved";
      const userObj = { ...u, status: finalStatus };
      if (userObj.status === "approved") {
        try {
          localStorage.setItem(`adesua_approved_user_${userObj.id}`, "true");
          if (cleanAdesuaId) localStorage.setItem(`adesua_approved_user_${cleanAdesuaId}`, "true");
        } catch (e) { /* ignore */ }
      }
      mergedMap.set(key, userObj);
    } else {
      const wasApproved =
        old.status === "approved" ||
        u.status === "approved" ||
        localStorage.getItem(`adesua_approved_user_${old.id}`) === "true" ||
        localStorage.getItem(`adesua_approved_user_${u.id}`) === "true" ||
        (cleanAdesuaId && localStorage.getItem(`adesua_approved_user_${cleanAdesuaId}`) === "true");

      const finalStatus = wasApproved
        ? "approved"
        : u.status !== "pending"
        ? u.status
        : old.status || "approved";

      const mergedUser: User = {
        ...old,
        ...u,
        id: old.id || u.id,
        adesuaId: old.adesuaId || u.adesuaId,
        email: old.email || u.email,
        status: finalStatus as UserStatus,
        accountType: u.accountType || old.accountType,
        documents: u.documents?.length ? u.documents : old.documents ?? [],
        notes: u.notes ?? old.notes,
        rejectionReason: u.rejectionReason ?? old.rejectionReason,
        requiredDocuments: u.requiredDocuments ?? old.requiredDocuments,
        verificationHistory: [
          ...(old.verificationHistory || []),
          ...(u.verificationHistory || []).filter(
            (vh) => !(old.verificationHistory || []).some((ovh) => ovh.at === vh.at && ovh.action === vh.action)
          ),
        ],
      };

      if (mergedUser.status === "approved") {
        try {
          localStorage.setItem(`adesua_approved_user_${mergedUser.id}`, "true");
          if (cleanAdesuaId) localStorage.setItem(`adesua_approved_user_${cleanAdesuaId}`, "true");
        } catch (e) { /* ignore */ }
      }

      mergedMap.set(key, mergedUser);
    }
  }

  return Array.from(mergedMap.values());
}

function fromUser(patch: Partial<User>): Row {
  const out: Row = {};
  if (patch.name !== undefined) out.name = patch.name;
  if (patch.institution !== undefined) out.institution_name = patch.institution;
  if (patch.level !== undefined) out.level = patch.level;
  if (patch.status !== undefined) out.status = patch.status;
  if (patch.plan !== undefined) out.plan = patch.plan;
  if (patch.photo !== undefined) out.photo_url = patch.photo;
  if (patch.bio !== undefined) out.bio = patch.bio;
  if (patch.skills !== undefined) out.skills = patch.skills;
  if (patch.goals !== undefined) out.goals = patch.goals;
  if (patch.careerInterests !== undefined)
    out.career_interests = patch.careerInterests;
  return out;
}

function toBook(r: Row): Book {
  const docId = r.$id || r.id;
  const createdAt = r.$createdAt || r.created_at || new Date().toISOString();
  const rawText = r.raw_content ?? r.raw ?? "";
  return {
    id: docId,
    title: r.title,
    author: r.author ?? "",
    kind: r.kind,
    category: r.category ?? "",
    subjectTag: r.subject_tag ?? undefined,
    level: r.level,
    price: r.price ?? undefined,
    description: r.description ?? "",
    raw: rawText || undefined,
    objectives: r.objectives ?? undefined,
    cover: r.cover_url ?? undefined,
    fileName: r.file_path ?? undefined,
    externalUrl: r.external_url ?? undefined,
    lessons: r.lessons ?? parseJsonAttr(r.lessons_json, []),
    status: r.status,
    dipaNotes: r.dipa_notes ?? undefined,
    customApplySolve: r.custom_apply_solve ?? undefined,
    customReflection: r.custom_reflection ?? undefined,
    customLeadershipScenario: r.custom_leadership_scenario ?? undefined,
    createdAt: createdAt,
    updatedAt: r.updated_at || createdAt,
    versions: r.versions ?? parseJsonAttr(r.versions_json, []),
    access: r.access,
    lessonSource: r.lesson_source ?? parseJsonAttr(r.lesson_source_json, undefined),
    sourceSections: r.source_sections ?? parseJsonAttr(r.source_sections_json, undefined),
    manifest: r.manifest ?? parseJsonAttr(r.manifest_json, undefined),
  };
}
function fromBook(b: Book): Row {
  const row: Row = {
    id: b.id,
    title: b.title,
    author: b.author,
    kind: b.kind,
    category: b.category,
    subject_tag: b.subjectTag ?? null,
    level: b.level,
    price: b.price ?? null,
    description: b.description,
    raw_content: b.raw ?? "",
    objectives: b.objectives ?? null,
    cover_url: b.cover ?? null,
    file_path: b.fileName ?? null,
    external_url: b.externalUrl ?? null,
    lessons: b.lessons ?? [],
    dipa_notes: b.dipaNotes ?? null,
    custom_apply_solve: b.customApplySolve ?? null,
    custom_reflection: b.customReflection ?? null,
    custom_leadership_scenario: b.customLeadershipScenario ?? null,
    access: b.access,
    status: b.status,
    versions: b.versions ?? [],
  };

  if (b.lessonSource) row.lesson_source = b.lessonSource;
  if (b.sourceSections) row.source_sections = b.sourceSections;
  if (b.manifest) row.manifest = b.manifest;

  return row;
}

function toCareer(r: Row): Career {
  const docId = r.$id || r.id;
  const createdAt = r.$createdAt || r.created_at || new Date().toISOString();
  return {
    id: docId,
    name: r.name,
    category: r.category ?? undefined,
    focusPrograms: r.focus_programs ?? "",
    cover: r.cover_url ?? undefined,
    description: r.description ?? "",
    income: r.income ?? "",
    training: r.training ?? "",
    apprenticeships: r.apprenticeships ?? "",
    startingAfterJhs: r.starting_after_jhs ?? undefined,
    partTime: r.part_time ?? "",
    opportunities: r.opportunities ?? "",
    benefits: r.benefits ?? "",
    risks: r.risks ?? "",
    challenges: r.challenges ?? "",
    jurisdictions: r.jurisdictions ?? "",
    published: !!r.published,
    customThinkDeeper: r.custom_think_deeper ?? undefined,
    createdAt: createdAt,
  };
}
function fromCareer(c: Career): Row {
  return {
    id: c.id,
    name: c.name,
    category: c.category ?? null,
    focus_programs: c.focusPrograms,
    cover_url: c.cover ?? null,
    description: c.description,
    income: c.income,
    training: c.training,
    apprenticeships: c.apprenticeships,
    starting_after_jhs: c.startingAfterJhs ?? null,
    part_time: c.partTime,
    opportunities: c.opportunities,
    benefits: c.benefits,
    risks: c.risks,
    challenges: c.challenges,
    jurisdictions: c.jurisdictions,
    published: c.published,
    custom_think_deeper: c.customThinkDeeper ?? null,
  };
}

function toOpportunity(r: Row): Opportunity {
  const docId = r.$id || r.id;
  const createdAt = r.$createdAt || r.created_at || new Date().toISOString();
  return {
    id: docId,
    name: r.name ?? r.opportunity_name ?? "",
    provider: r.provider ?? r.organization ?? "",
    category: r.category ?? "General Opportunity",
    country: r.country ?? "Ghana",
    location: r.location ?? "",
    locationMode: r.location_mode ?? r.locationMode ?? "Remote",
    description: r.description ?? "",
    eligibility: r.eligibility ?? "",
    requirements: r.requirements ?? "",
    requiredSkills: r.required_skills ?? r.requiredSkills ?? "",
    careerRelevance: r.career_relevance ?? r.careerRelevance ?? "",
    funding: r.funding ?? "",
    duration: r.duration ?? "",
    deadline: r.deadline ?? r.application_deadline ?? "",
    status: r.status ?? (r.published ? "published" : "draft"),
    published: r.published !== undefined ? !!r.published : true,
    officialWebsite: r.official_website ?? r.website ?? "",
    officialApplicationUrl: r.official_application_url ?? r.application_url ?? r.website ?? "",
    contactEmail: r.contact_email ?? r.email ?? "",
    contactPage: r.contact_page ?? "",
    sourceUrl: r.source_url ?? "",
    dateDiscovered: r.date_discovered ?? createdAt,
    lastVerifiedDate: r.last_verified_date ?? r.updated_at ?? createdAt,
    createdAt: createdAt,
  };
}
function fromOpportunity(o: Opportunity): Row {
  return {
    id: o.id,
    name: o.name,
    provider: o.provider,
    category: o.category,
    country: o.country,
    location: o.location,
    location_mode: o.locationMode ?? "Remote",
    description: o.description,
    eligibility: o.eligibility,
    requirements: o.requirements,
    required_skills: o.requiredSkills ?? null,
    career_relevance: o.careerRelevance ?? null,
    funding: o.funding ?? null,
    duration: o.duration ?? null,
    deadline: o.deadline ?? null,
    status: o.status,
    published: o.published,
    official_website: o.officialWebsite ?? null,
    official_application_url: o.officialApplicationUrl,
    contact_email: o.contactEmail ?? null,
    contact_page: o.contactPage ?? null,
    source_url: o.sourceUrl ?? null,
    date_discovered: o.dateDiscovered,
    last_verified_date: o.lastVerifiedDate,
  };
}

function toScholarship(r: Row): Scholarship {
  const docId = r.$id || r.id;
  const createdAt = r.$createdAt || r.created_at || new Date().toISOString();
  return {
    id: docId,
    name: r.name,
    location: r.location ?? "",
    category: r.category ?? "",
    eligibility: r.eligibility ?? "",
    programsCovered: r.programs_covered ?? "",
    website: r.website ?? "",
    cover: r.cover_url ?? undefined,
    description: r.description ?? "",
    duration: r.duration ?? "",
    funding: r.funding,
    published: !!r.published,
    createdAt: createdAt,
    openingAt: r.opening_at ?? undefined,
    closingAt: r.closing_at ?? undefined,
  };
}
function fromScholarship(s: Scholarship): Row {
  return {
    id: s.id,
    name: s.name,
    location: s.location,
    category: s.category,
    eligibility: s.eligibility,
    programs_covered: s.programsCovered,
    website: s.website,
    cover_url: s.cover ?? null,
    description: s.description,
    duration: s.duration,
    funding: s.funding,
    published: s.published,
    opening_at: s.openingAt ?? null,
    closing_at: s.closingAt ?? null,
  };
}

function toSchool(r: Row): Institution {
  const docId = r.$id || r.id;
  const createdAt = r.$createdAt || r.created_at || new Date().toISOString();
  return {
    id: docId,
    name: r.name,
    location: r.location ?? "",
    category: r.category ?? "",
    requirements: r.requirements ?? "",
    programs: r.programs ?? "",
    website: r.website ?? "",
    cover: r.cover_url ?? undefined,
    description: r.description ?? "",
    fees: r.fees ?? "",
    published: !!r.published,
    createdAt: createdAt,
  };
}
function fromSchool(i: Institution): Row {
  return {
    id: i.id,
    name: i.name,
    location: i.location,
    category: i.category,
    requirements: i.requirements,
    programs: i.programs,
    website: i.website,
    cover_url: i.cover ?? null,
    description: i.description,
    fees: i.fees,
    published: i.published,
  };
}

function toAnnouncement(r: Row): Announcement {
  const docId = r.$id || r.id;
  const createdAt = r.$createdAt || r.created_at || new Date().toISOString();
  return {
    id: docId,
    title: r.title,
    body: r.body ?? "",
    audience: r.audience === "all" ? "all" : [r.audience],
    status: r.status,
    scheduledFor: r.scheduled_for ?? undefined,
    createdAt: createdAt,
  };
}

function toNotification(r: Row): Notification {
  const docId = r.$id || r.id;
  const createdAt = r.$createdAt || r.created_at || new Date().toISOString();
  return {
    id: docId,
    audience: r.to_admin ? "admin" : (r.user_id ?? "all"),
    kind: r.kind,
    title: r.title,
    body: r.body ?? "",
    createdAt: createdAt,
    read: !!r.read,
    needsResponse: !!r.needs_response,
    response: r.response ?? undefined,
    fromUserId: r.from_user_id ?? undefined,
  };
}

/* --------------------------------- state --------------------------------- */

const emptyProgress: ProgressState = {
  reading: {},
  streak: 0,
  completedLessons: 0,
  achievements: [],
  assessments: [],
  answers: {},
};
const emptySaved: SavedState = {
  books: [],
  careers: [],
  scholarships: [],
  opportunities: [],
  institutions: [],
  assessments: [],
};

const planRank = { none: 0, basic: 1, growth: 2, pro: 3 } as const;
const needRank = { free: 0, basic: 1, growth: 2, pro: 3 } as const;

interface State {
  ready: boolean;
  isAdmin: boolean;
  users: User[];
  currentUserId: string | null;
  notifications: Notification[];
  books: Book[];
  careers: Career[];
  opportunities: Opportunity[];
  scholarships: Scholarship[];
  institutions: Institution[];
  scholarshipIntel: ScholarshipIntelRecord[];
  careerIntel: CareerIntelRecord[];
  opportunityIntel: OpportunityIntelRecord[];
  institutionIntel: InstitutionIntelRecord[];
  announcements: Announcement[];
  settings: PlatformSettings;
  audit: AuditEntry[];
  metrics: AdminMetrics | null;
  competency: CompetencyData | null;
  progress: Record<string, ProgressState>;
  saved: Record<string, SavedState>;
  feedbackList: UserFeedback[];
  submitFeedback: (input: {
    category: FeedbackCategory;
    subject: string;
    message: string;
  }) => Promise<void>;
  updateFeedbackStatus: (
    id: string,
    status: UserFeedback["status"],
    adminNotes?: string
  ) => Promise<void>;
  deleteFeedback: (id: string) => Promise<void>;

  runDipaIntelScan: () => Promise<{ addedCount: number; totalScanned: number; quotaReached?: boolean; noNewItems?: boolean }>;
  updateScholarshipIntelStatus: (id: string, status: IntelStatus, reviewNotes?: string) => Promise<void>;
  removeScholarshipIntel: (id: string) => Promise<void>;
  createScholarshipFromIntel: (intelId: string) => Promise<Scholarship | null>;
  applyIntelUpdateToScholarship: (intelId: string) => Promise<Scholarship | null>;

  runDipaCareerIntelScan: () => Promise<{ addedCount: number; totalScanned: number; quotaReached?: boolean; noNewItems?: boolean }>;
  updateCareerIntelStatus: (id: string, status: IntelStatus, reviewNotes?: string) => Promise<void>;
  removeCareerIntel: (id: string) => Promise<void>;
  createCareerFromIntel: (intelId: string) => Promise<Career | null>;
  applyIntelUpdateToCareer: (intelId: string) => Promise<Career | null>;

  runDipaOpportunityScan: () => Promise<{ added: OpportunityIntelRecord[]; totalScanned: number; quotaReached?: boolean; noNewItems?: boolean }>;
  updateOpportunityIntelStatus: (id: string, status: IntelStatus, reviewNotes?: string) => Promise<void>;
  removeOpportunityIntel: (id: string) => Promise<void>;
  publishOpportunityIntel: (intelId: string) => Promise<Opportunity | null>;
  createOpportunityFromIntel: (intelId: string) => Promise<Opportunity | null>;
  applyIntelUpdateToOpportunity: (intelId: string) => Promise<Opportunity | null>;
  addOpportunity: (o: Opportunity) => Promise<void>;
  updateOpportunity: (id: string, patch: Partial<Opportunity>) => Promise<void>;
  deleteOpportunity: (id: string) => Promise<void>;

  runDipaInstitutionScan: () => Promise<{ addedCount: number; totalScanned: number; quotaReached?: boolean; noNewItems?: boolean }>;
  updateInstitutionIntelStatus: (id: string, status: IntelStatus, reviewNotes?: string) => Promise<void>;
  removeInstitutionIntel: (id: string) => Promise<void>;
  createInstitutionFromIntel: (intelId: string) => Promise<Institution | null>;
  applyIntelUpdateToInstitution: (intelId: string) => Promise<Institution | null>;

  runUnifiedDipaScan: () => Promise<{ addedCount: number; quotaReached?: boolean; noNewItems?: boolean }>;

  init: () => () => void;
  refresh: () => Promise<void>;
  refreshAdmin: () => Promise<void>;

  signUpWithPin: (input: {
    name: string;
    institution: string;
    level: Level;
    pin: string;
  }) => Promise<{
    ok: boolean;
    error?: string;
    adesuaId?: string;
    recoveryId?: string;
  }>;
  signInWithAdesuaId: (
    adesuaId: string,
    pin: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  resetPinWithRecoveryId: (
    recoveryId: string,
    newPin: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  signUp: (input: {
    email: string;
    password: string;
    name: string;
    institution: string;
    level: Level;
  }) => Promise<{ ok: boolean; error?: string; needsConfirmation?: boolean }>;
  signIn: (
    email: string,
    password: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  resetPassword: (email: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: (reason?: string) => Promise<void>;
  currentUser: () => User | undefined;

  updateUser: (id: string, patch: Partial<User>) => Promise<void>;
  setUserStatus: (id: string, status: UserStatus, note?: string) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  requestInfo: (id: string, message: string) => Promise<void>;
  sendMessage: (userId: string | null, title: string, body: string) => Promise<void>;
  respondToRequest: (
    notificationId: string,
    message: string,
    files: File[],
  ) => Promise<void>;
  setUserRole: (
    id: string,
    role: "admin" | "moderator" | "user",
    grant: boolean,
  ) => Promise<void>;
  markRead: (id: string) => Promise<void>;

  saveBook: (b: Book) => Promise<void>;
  removeBook: (id: string) => Promise<void>;
  saveCareer: (c: Career) => Promise<void>;
  removeCareer: (id: string) => Promise<void>;
  saveOpportunity: (o: Opportunity) => Promise<void>;
  removeOpportunity: (id: string) => Promise<void>;
  saveScholarship: (s: Scholarship) => Promise<void>;
  removeScholarship: (id: string) => Promise<void>;
  saveInstitution: (i: Institution) => Promise<void>;
  removeInstitution: (id: string) => Promise<void>;
  saveAnnouncement: (a: Announcement) => Promise<void>;
  removeAnnouncement: (id: string) => Promise<void>;

  setSettings: (patch: Partial<PlatformSettings>) => Promise<void>;

  toggleSaved: (kind: keyof Omit<SavedState, "assessments">, id: string) => Promise<void>;
  saveAssessmentReport: (careerId: string, report: any) => Promise<void>;
  setProgress: (patch: Partial<ProgressState>) => Promise<void>;
  recordAssessment: (
    section: string,
    score: number,
    total: number,
    answers: Record<string, number>,
  ) => Promise<void>;
  setSubscription: (plan: User["plan"]) => Promise<void>;
  hasAccess: (need: "free" | "basic" | "growth" | "pro") => boolean;
  uploadCover: (file: File) => Promise<string | null>;
}

const savedKindToType: Record<keyof SavedState, string> = {
  books: "book",
  careers: "career",
  scholarships: "scholarship",
  opportunities: "opportunity",
  institutions: "institution",
  assessments: "assessment",
  assessments: "assessment",
};

/** Guards against concurrent refresh() runs (prevents render flicker). */
let refreshRunning = false;

/**
 * Structural identity guard. Zustand triggers a re-render for every selector
 * that returns a new array reference, even when the data is byte-identical.
 * Repeated refreshes therefore repainted every admin card/list ("blinking").
 * `stable` returns the PREVIOUS reference whenever the payload did not change.
 */
function stable<T>(next: T, prev: T): T {
  try {
    return JSON.stringify(next) === JSON.stringify(prev) ? prev : next;
  } catch {
    return next;
  }
}

/* ------------------------- offline snapshot cache ------------------------- */

const CACHE_KEY = "adesua.cache.v2";
type CacheShape = {
  books: Book[];
  careers: Career[];
  opportunities: Opportunity[];
  scholarships: Scholarship[];
  institutions: Institution[];
  scholarshipIntel: ScholarshipIntelRecord[];
  careerIntel: CareerIntelRecord[];
  opportunityIntel: OpportunityIntelRecord[];
  institutionIntel: InstitutionIntelRecord[];
  announcements: Announcement[];
  users: User[];
  metrics: AdminMetrics | null;
};

function readCache(): Partial<CacheShape> {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as CacheShape) : {};
  } catch {
    return {};
  }
}

let cacheTimer: number | undefined;
function writeCache(c: Partial<CacheShape>) {
  if (typeof window === "undefined") return;
  if (cacheTimer) window.clearTimeout(cacheTimer);
  cacheTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(c));
    } catch {
      /* quota - ignore, the cache is best effort */
    }
  }, 400);
}

const isOffline = () =>
  typeof navigator !== "undefined" && navigator.onLine === false;

/** Throttle for *automatic* refresh triggers (reconnects, tab focus, events). */
let lastAutoRefresh = 0;
const AUTO_REFRESH_MS = 15000;

const FEEDBACK_STORAGE_KEY = "adesua_user_feedback_v2";

function readStoredFeedback(): UserFeedback[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) { /* ignore */ }
  return [];
}

const cachedBoot = readCache();

export const useApp = create<State>()((set, get) => ({
  ready: false,
  isAdmin: false,
  // Hydrated from the offline snapshot so the dashboards render real content
  // immediately - with or without a network connection.
  users: cachedBoot.users ?? [],
  currentUserId: readLastUserId(),
  notifications: [],
  books: cachedBoot.books ?? [],
  careers: cachedBoot.careers ?? [],
  opportunities: cachedBoot.opportunities ?? [],
  scholarships: cachedBoot.scholarships ?? [],
  institutions: cachedBoot.institutions ?? [],
  scholarshipIntel: (cachedBoot as any).scholarshipIntel ?? INITIAL_SCHOLARSHIP_INTEL,
  careerIntel: (cachedBoot as any).careerIntel ?? INITIAL_CAREER_INTEL,
  opportunityIntel: (cachedBoot as any).opportunityIntel ?? INITIAL_OPPORTUNITY_INTEL,
  institutionIntel: (cachedBoot as any).institutionIntel ?? INITIAL_INSTITUTION_INTEL,
  announcements: cachedBoot.announcements ?? [],
  audit: [],
  metrics: cachedBoot.metrics ?? null,
  competency: null,
  progress: {},
  saved: {},
  feedbackList: readStoredFeedback(),

  submitFeedback: async (input) => {
    const user = get().currentUser();
    const newFb: UserFeedback = {
      id: crypto.randomUUID(),
      userId: user?.id ?? get().currentUserId ?? "anonymous",
      userName: user?.name ?? "Learner",
      userEmail: user?.email ?? "",
      userLevel: user?.level,
      userInstitution: user?.institution,
      category: input.category,
      subject: input.subject,
      message: input.message,
      createdAt: new Date().toISOString(),
      status: "pending",
    };

    const nextList = [newFb, ...get().feedbackList];
    set({ feedbackList: nextList });
    try {
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(nextList));
    } catch (e) { /* ignore */ }

    try {
      await supabase.from("user_feedback").insert({
        id: newFb.id,
        user_id: newFb.userId,
        user_name: newFb.userName,
        user_email: newFb.userEmail,
        user_level: newFb.userLevel,
        user_institution: newFb.userInstitution,
        category: newFb.category,
        subject: newFb.subject,
        message: newFb.message,
        created_at: newFb.createdAt,
        status: newFb.status,
      });
    } catch (e) { /* ignore */ }

    try {
      await supabase.from("notifications").insert({
        user_id: null,
        to_admin: true,
        kind: "system",
        title: `[${input.category.toUpperCase()}] ${input.subject}`,
        body: `From ${user?.name ?? "Learner"} (${user?.email}): ${input.message}`,
        created_at: new Date().toISOString(),
        read: false,
      });
    } catch (e) { /* ignore */ }
  },

  updateFeedbackStatus: async (id, status, adminNotes) => {
    const nextList = get().feedbackList.map((fb) =>
      fb.id === id ? { ...fb, status, adminNotes: adminNotes ?? fb.adminNotes } : fb
    );
    set({ feedbackList: nextList });
    try {
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(nextList));
    } catch (e) { /* ignore */ }

    try {
      await supabase.from("user_feedback").update({
        status,
        admin_notes: adminNotes,
      }).eq("id", id);
    } catch (e) { /* ignore */ }
  },

  deleteFeedback: async (id) => {
    const nextList = get().feedbackList.filter((fb) => fb.id !== id);
    set({ feedbackList: nextList });
    try {
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(nextList));
    } catch (e) { /* ignore */ }

    try {
      await supabase.from("user_feedback").delete().eq("id", id);
    } catch (e) { /* ignore */ }
  },
  settings: {
    platformName: "Adesua",
    supportEmail: "support@amineva.com",
    testMode: readTestMode(),
    dipaEnabled: true,
    paymentsEnabled: false,
    pwaPrompt: true,
    ...readPrefs(),
    ...readDemoVideoPrefs(),
  },

  init: () => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      const nextUserId = session?.user.id ?? null;

      if (event === "SIGNED_OUT") {
        writeLastUserId(null);
        set({ currentUserId: null });
      } else if (nextUserId) {
        writeLastUserId(nextUserId);
        set({ currentUserId: nextUserId });
      }
      setTimeout(() => void get().refresh(), 0);
    });

    void supabase.auth.getSession().then(({ data }) => {
      const activeUserId = data.session?.user.id ?? readLastUserId();
      if (activeUserId) {
        writeLastUserId(activeUserId);
        set({ currentUserId: activeUserId });
      }
      void get().refresh();
    });

    // Fetch and sync real user feedback submissions from Supabase
    void (supabase
      .from("user_feedback")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data && data.length > 0) {
          const dbList: UserFeedback[] = data.map((row) => ({
            id: row.id,
            userId: row.user_id || "anonymous",
            userName: row.user_name || "Learner",
            userEmail: row.user_email || "",
            userLevel: row.user_level,
            userInstitution: row.user_institution,
            category: row.category as UserFeedback["category"],
            subject: row.subject,
            message: row.message,
            createdAt: row.created_at,
            status: (row.status || "pending") as UserFeedback["status"],
            adminNotes: row.admin_notes,
          }));

          const dbIds = new Set(dbList.map((i) => i.id));
          const localOnly = get().feedbackList.filter((i) => !dbIds.has(i.id));
          const merged = [...dbList, ...localOnly];
          set({ feedbackList: merged });
          try {
            localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(merged));
          } catch (e) { /* ignore */ }
        }
      }) as unknown as Promise<void>).catch(() => {});

    let disposed = false;
    let attempt = 0;
    let retryTimer: number | undefined;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    // Catch-up fetch after a reconnect: rows changed while the socket was down
    // never arrive as events, so re-pull and merge by id (no duplicates).
    const catchUpNotifications = async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error || !data) return;
      const fresh = data.map(toNotification);
      const freshIds = new Set(fresh.map((n) => n.id));
      set((state) => ({
        notifications: [
          ...fresh,
          ...state.notifications.filter((n) => !freshIds.has(n.id)),
        ].slice(0, 200),
      }));
    };

    const upsertNotification = (payload: Row) => {
      const row = payload.new as Row;
      if (payload.eventType === "DELETE") {
        const oldRow = payload.old as Row;
        set((state) => ({
          notifications: state.notifications.filter((item) => item.id !== oldRow.id),
        }));
        return;
      }
      if (!row?.id) return;
      const incoming = toNotification(row);
      set((state) => ({
        notifications: [
          incoming,
          ...state.notifications.filter((item) => item.id !== incoming.id),
        ].slice(0, 200),
      }));
    };

    // Automatic (non user-initiated) refreshes are throttled: reconnects, tab
    // focus changes and broadcast events used to each fire a full reload,
    // which is what repainted the admin dashboard over and over.
    const autoRefresh = () => {
      if (isOffline()) return;
      const nowMs = Date.now();
      if (nowMs - lastAutoRefresh < AUTO_REFRESH_MS) return;
      lastAutoRefresh = nowMs;
      void get().refresh();
    };

    const scheduleReconnect = () => {
      if (disposed || retryTimer) return;
      const delay = Math.min(30000, 1000 * 2 ** attempt) + Math.random() * 500;
      attempt += 1;
      retryTimer = window.setTimeout(() => {
        retryTimer = undefined;
        connect();
      }, delay);
    };

    const connect = () => {
      if (disposed) return;
      if (channel) {
        const stale = channel;
        channel = null;
        void supabase.removeChannel(stale);
      }

      channel = supabase
        .channel(`adesua-live-${crypto.randomUUID()}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "notifications" },
          (payload) => upsertNotification(payload as unknown as Row),
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "profiles" },
          (payload) => {
            const row = payload.new as Row;
            if (!row?.id) return;
            const incoming = toUser(row);
            set((state) => ({
              users: state.users.some((item) => item.id === incoming.id)
                ? state.users.map((item) =>
                    item.id === incoming.id
                      ? mergeUsers([incoming], [item])[0]
                      : item,
                  )
                : [...state.users, incoming],
            }));
          },
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "announcements" },
          () => autoRefresh(),
        )
        .subscribe((status) => {
          if (disposed) return;
          if (status === "SUBSCRIBED") {
            attempt = 0;
            void catchUpNotifications();
            autoRefresh();
            return;
          }
          if (
            status === "CHANNEL_ERROR" ||
            status === "TIMED_OUT" ||
            status === "CLOSED"
          ) {
            scheduleReconnect();
          }
        });
    };

    // Browser-level recovery hooks: coming back online or refocusing the tab
    // forces an immediate reconnect instead of waiting on the backoff timer.
    const wake = () => {
      if (disposed || isOffline()) return;
      if (retryTimer) {
        window.clearTimeout(retryTimer);
        retryTimer = undefined;
      }
      attempt = 0;
      // Only rebuild the socket when it is actually down. Reconnecting on every
      // tab focus tore down a healthy channel and forced a full reload.
      if (channel && (channel as any).state === "joined") {
        autoRefresh();
        return;
      }
      connect();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") wake();
    };

    window.addEventListener("online", wake);
    document.addEventListener("visibilitychange", onVisible);

    connect();

    return () => {
      disposed = true;
      if (retryTimer) window.clearTimeout(retryTimer);
      window.removeEventListener("online", wake);
      document.removeEventListener("visibilitychange", onVisible);
      sub.subscription.unsubscribe();
      if (channel) void supabase.removeChannel(channel);
    };
  },


  refresh: async () => {
    // Coalesce overlapping refreshes (auth events, realtime reconnects and
    // manual saves can fire together) so the UI never re-renders in bursts.
    if (refreshRunning) return;
    // Offline: never wipe or re-render the cached snapshot. The UI keeps the
    // last good data and picks up again on the "online" event.
function mergeByDocId<T extends { id: string }>(...sources: (T[] | undefined | null)[]): T[] {
  const map = new Map<string, T>();
  for (const list of sources) {
    if (!list) continue;
    for (const item of list) {
      if (!item || !item.id) continue;
      const existing = map.get(item.id);
      if (!existing) {
        map.set(item.id, item);
      } else {
        map.set(item.id, { ...existing, ...item });
      }
    }
  }
  return Array.from(map.values());
}

    if (isOffline()) {
      if (!get().ready) set({ ready: true });
      return;
    }
    refreshRunning = true;
    if (!get().ready) set({ ready: true });

    try {
      await (async () => {
        const uidNow = get().currentUserId;

        const [
          settingsRes,
          booksRes,
          careersRes,
          opportunitiesRes,
          scholarshipsRes,
          schoolsRes,
          profilesRes,
          appwriteBooksRes,
          appwriteCareersRes,
          appwriteOppsRes,
          appwriteScholsRes,
          appwriteInstsRes,
          appwriteAnnsRes,
          appwriteProfilesRes,
        ] = await Promise.all([
          (supabase as any).from("platform_settings").select("*").maybeSingle().catch(() => ({ data: null, error: true })),
          (supabase as any).from("books").select("*").order("created_at", { ascending: false }).catch(() => ({ data: null, error: true })),
          (supabase as any).from("careers").select("*").order("created_at", { ascending: false }).catch(() => ({ data: null, error: true })),
          (supabase as any).from("opportunities").select("*").order("created_at", { ascending: false }).catch(() => ({ data: null, error: true })),
          (supabase as any).from("scholarships").select("*").order("created_at", { ascending: false }).catch(() => ({ data: null, error: true })),
          (supabase as any).from("schools").select("*").order("created_at", { ascending: false }).catch(() => ({ data: null, error: true })),
          (supabase as any).from("profiles").select("*").order("created_at", { ascending: false }).catch(() => ({ data: null, error: true })),

          appwrite.listDocuments("books", [Query.orderDesc("$createdAt"), Query.limit(5000)]).catch(() => ({ documents: [] })),
          appwrite.listDocuments("careers", [Query.orderDesc("$createdAt"), Query.limit(5000)]).catch(() => ({ documents: [] })),
          appwrite.listDocuments("opportunities", [Query.orderDesc("$createdAt"), Query.limit(5000)]).catch(() => ({ documents: [] })),
          appwrite.listDocuments("scholarships", [Query.orderDesc("$createdAt"), Query.limit(5000)]).catch(() => ({ documents: [] })),
          appwrite.listDocuments("institutions", [Query.orderDesc("$createdAt"), Query.limit(5000)]).then((res: any) => res?.documents?.length ? res : appwrite.listDocuments("schools", [Query.orderDesc("$createdAt"), Query.limit(5000)])).catch(() => ({ documents: [] })),
          appwrite.listDocuments("announcements", [Query.orderDesc("$createdAt"), Query.limit(5000)]).catch(() => ({ documents: [] })),
          appwrite.listDocuments("profiles", [Query.orderDesc("$createdAt"), Query.limit(5000)]).catch(() => ({ documents: [] })),
        ]);

        const prefs = readPrefs();
        const s = settingsRes.data as any;
        const isEditingAdmin = window.location.pathname.startsWith("/admin");
        const prev = get();

        const keep = <T,>(res: { data: Row[] | null; error: unknown }, map: (r: Row) => T, fallback: T[]): T[] => {
          if (res.error || !res.data) return fallback;
          return res.data.map(map);
        };

        const sbBooks = keep(booksRes as any, toBook, []);
        const apBooks = (appwriteBooksRes?.documents ?? []).map(toBook);
        const mergedBooks = mergeByDocId(apBooks, sbBooks);

        const sbCareers = keep(careersRes as any, toCareer, []);
        const apCareers = (appwriteCareersRes?.documents ?? []).map(toCareer);
        const mergedCareers = mergeByDocId(apCareers, sbCareers);

        const sbOpps = (opportunitiesRes as any).error || !(opportunitiesRes as any).data ? [] : (opportunitiesRes as any).data.map(toOpportunity);
        const apOpps = (appwriteOppsRes?.documents ?? []).map(toOpportunity);
        const mergedOpps = mergeByDocId(apOpps, sbOpps) as Opportunity[];

        const sbSchols = keep(scholarshipsRes as any, toScholarship, []);
        const apSchols = (appwriteScholsRes?.documents ?? []).map(toScholarship);
        const mergedSchols = mergeByDocId(apSchols, sbSchols);

        const sbInsts = keep(schoolsRes as any, toSchool, []);
        const apInsts = (appwriteInstsRes?.documents ?? []).map(toSchool);
        const mergedInsts = mergeByDocId(apInsts, sbInsts);

        const sbUsers = (profilesRes as any).error || !(profilesRes as any).data || (profilesRes as any).data.length === 0 ? [] : (profilesRes as any).data.map(toUser);
        const apUsers = (appwriteProfilesRes?.documents ?? []).map(toUser);
        const mergedUsersList = mergeUsers(mergeByDocId(apUsers, sbUsers), []);

        const apAnns = (appwriteAnnsRes?.documents ?? []).map(toAnnouncement);

        set({
          settings: settingsRes.error
            ? prev.settings
            : stable({
                platformName: s?.platform_name ?? "Adesua",
                supportEmail: s?.support_email ?? "support@amineva.com",
                testMode: !!s?.test_mode,
                dipaEnabled: s?.dipa_enabled ?? true,
                paymentsEnabled: !!s?.payments_enabled,
                pwaPrompt: s?.pwa_prompt ?? true,
                demoVideoUrl: s?.demo_video_url ?? prev.settings.demoVideoUrl ?? readDemoVideoPrefs().demoVideoUrl,
                demoVideoEnabled: s?.demo_video_enabled ?? (prev.settings.demoVideoEnabled !== undefined ? prev.settings.demoVideoEnabled : readDemoVideoPrefs().demoVideoEnabled),
                demoVideoProvider: s?.demo_video_provider ?? prev.settings.demoVideoProvider ?? readDemoVideoPrefs().demoVideoProvider,
                demoVideoTitle: s?.demo_video_title ?? prev.settings.demoVideoTitle ?? readDemoVideoPrefs().demoVideoTitle,
                ...prefs,
              }, prev.settings),
          books: stable(mergedBooks, prev.books),
          careers: stable(mergedCareers, prev.careers),
          opportunities: stable(mergedOpps, prev.opportunities),
          scholarships: stable(mergedSchols, prev.scholarships),
          institutions: stable(mergedInsts, prev.institutions),
          users: stable(mergedUsersList, prev.users),
        });

        {
          const snap = get();
          writeCache({
            books: snap.books,
            careers: snap.careers,
            opportunities: snap.opportunities,
            scholarships: snap.scholarships,
            institutions: snap.institutions,
            scholarshipIntel: snap.scholarshipIntel,
            careerIntel: snap.careerIntel,
            opportunityIntel: snap.opportunityIntel,
            institutionIntel: snap.institutionIntel,
            announcements: snap.announcements,
            users: snap.users,
            metrics: snap.metrics,
          });
        }

        if (!uidNow) {
          const mergedAnns = mergeByDocId(apAnns, prev.announcements);
          set({
            ready: true,
            isAdmin: isEditingAdmin,
            announcements: stable(mergedAnns, prev.announcements),
            metrics: prev.metrics ?? null,
          });
          if (isEditingAdmin) {
            await get().refreshAdmin().catch(() => {});
          }
          return;
        }

        const [
          rolesRes,
          notifRes,
          annRes,
          progressRes,
          assessRes,
          savedRes,
          projectsRes,
        ] = await Promise.all([
          (supabase as any).from("user_roles").select("role").eq("user_id", uidNow).catch(() => ({ data: null, error: true })),
          (supabase as any).from("notifications").select("*").eq("user_id", uidNow).order("created_at", { ascending: false }).limit(200).catch(() => ({ data: null, error: true })),
          (supabase as any).from("announcements").select("*").order("created_at", { ascending: false }).catch(() => ({ data: null, error: true })),
          (supabase as any).from("progress").select("*").eq("user_id", uidNow).maybeSingle().catch(() => ({ data: null, error: true })),
          (supabase as any).from("assessments").select("*").eq("user_id", uidNow).order("completed_at", { ascending: false }).catch(() => ({ data: null, error: true })),
          (supabase as any).from("saved_items").select("*").eq("user_id", uidNow).catch(() => ({ data: null, error: true })),
          (supabase as any).from("portfolio_items").select("*").eq("user_id", uidNow).order("created_at", { ascending: false }).catch(() => ({ data: null, error: true })),
        ]);

        const isAdmin = isEditingAdmin || ((rolesRes as any).data ?? []).some((r: Row) => r.role === "admin");

        const savedState: SavedState = { ...emptySaved };
        ((savedRes as any).data ?? []).forEach((r: Row) => {
          const key = (Object.keys(savedKindToType) as (keyof SavedState)[]).find(
            (k) => savedKindToType[k] === r.item_type,
          );
          if (key) savedState[key] = [...savedState[key], r.item_id];
        });

        const sbAnns = (annRes as any).error || !(annRes as any).data ? [] : (annRes as any).data.map(toAnnouncement);
        const mergedAnns = mergeByDocId(apAnns, sbAnns, prev.announcements);

        const p = (progressRes as any).data;
        set({
          ready: true,
          isAdmin,
          notifications: stable(
            (notifRes as any).error
              ? get().notifications
              : ((notifRes as any).data ?? []).map(toNotification),
            get().notifications,
          ),
          announcements: stable(mergedAnns, prev.announcements),
          progress: {
            [uidNow]: {
              reading: (p?.reading as Record<string, number>) ?? {},
              streak: p?.streak ?? 0,
              completedLessons: p?.completed_lessons ?? 0,
              achievements: p?.achievements ?? [],
              answers: (p?.answers as Record<string, number>) ?? {},
              assessments: ((assessRes as any).data ?? []).map((a: Row) => ({
                section: a.section,
                score: a.score,
                total: a.total,
                completedAt: a.completed_at,
              })),
              projects: ((projectsRes as any).data ?? []).map((pj: Row) => ({
                id: pj.id,
                title: pj.title,
                description: pj.description ?? "",
                kind: (pj.kind as any) ?? "other",
                link: pj.link ?? undefined,
                createdAt: pj.created_at,
              })),
            },
          },
          saved: { [uidNow]: savedState },
        });

        if (isAdmin) await get().refreshAdmin().catch(() => {});
      })();
    } catch (e) {
      console.warn("Refresh notice:", e);
    } finally {
      refreshRunning = false;
      if (!get().ready) set({ ready: true });
    }
  },

  refreshAdmin: async () => {
    // Administrative reads are served by the privileged admin-data edge
    // function, so the console no longer depends on an is_admin(auth.uid())
    // session for visibility.
    try {
      const data = await callAdminFn<{
        profiles: Row[];
        audit: Row[];
        notifications: Row[];
        announcements: Row[];
        documents: Record<string, UploadedDoc[]>;
        metrics: AdminMetrics;
        competency: CompetencyData;
      }>("admin-data", {});

      const docs = data.documents ?? {};
      const users = (data.profiles ?? []).map((r) => {
        const u = toUser(r);
        return { ...u, documents: docs[r.id] ?? u.documents ?? [] };
      });

      set((s) => ({
        metrics: stable(data.metrics ?? s.metrics ?? null, s.metrics),
        competency: stable(data.competency ?? s.competency ?? null, s.competency),
        users: stable(mergeUsers(users, []), s.users),
        announcements: stable(
          (data.announcements ?? []).map(toAnnouncement),
          s.announcements,
        ),
        notifications: s.currentUserId
          ? s.notifications
          : stable(
              (data.notifications ?? []).map(toNotification),
              s.notifications,
            ),
        audit: stable(
          (data.audit ?? []).map((r: Row) => ({
            id: r.id,
            action: r.action,
            target: r.target,
            at: r.created_at,
          })),
          s.audit,
        ),
      }));

      const snap = get();
      writeCache({
        books: snap.books,
        careers: snap.careers,
        opportunities: snap.opportunities,
        scholarships: snap.scholarships,
        scholarshipIntel: snap.scholarshipIntel,
        careerIntel: snap.careerIntel,
        opportunityIntel: snap.opportunityIntel,
        announcements: snap.announcements,
        users: snap.users,
        metrics: snap.metrics,
      });
    } catch (e) {
      console.error("admin data load failed", e);
    }
  },


  /* ------------------------------- auth ---------------------------------- */

  signUpWithPin: async ({ name, institution, level, pin }) => {
    if (!isValidPin(pin)) {
      return { ok: false, error: "PIN must be exactly 6 numeric digits." };
    }
    const adesuaId = generateAdesuaId();
    const recoveryId = generateRecoveryId();
    const cleanId = adesuaId.toLowerCase().replace(/[^a-z0-9]/g, "");
    const syntheticEmail = `adesua_${cleanId}@adesua.app`;
    const authPassword = `PIN_${pin}`;
    const docId = ID.unique();

    // 1. Appwrite primary identity attempt
    try {
      await account.deleteSession("current").catch(() => {});
      await account.create(docId, syntheticEmail, authPassword, name);
      await account.createEmailPasswordSession(syntheticEmail, authPassword);
    } catch (aErr: any) {
      console.warn("Appwrite user account creation notice:", aErr?.message || aErr);
    }

    try {
      await appwrite.createDocument(
        "profiles",
        {
          adesua_id: adesuaId,
          recovery_code: recoveryId,
          email: syntheticEmail,
          name,
          institution_name: institution,
          level,
          status: "pending",
          account_type: "individual",
          plan: "free",
          online: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        docId
      );
    } catch (e: any) {
      console.warn("Appwrite profile document creation failed:", e?.message || e);
    }

    // 2. Secondary Supabase Auth & Profile sync
    try {
      const { data } = await supabase.auth.signUp({
        email: syntheticEmail,
        password: authPassword,
        options: {
          data: {
            name,
            institution_name: institution,
            level,
            adesua_id: adesuaId,
            recovery_code: recoveryId,
            pin,
          },
        },
      });

      if (data?.user) {
        await supabase.from("profiles").upsert({
          id: data.user.id,
          adesua_id: adesuaId,
          recovery_code: recoveryId,
          email: syntheticEmail,
          name,
          institution_name: institution,
          level,
          status: "pending",
          account_type: "individual",
        } as any);
      }
    } catch (e) { /* ignore */ }

    // 3. Store local PIN credential for resilient offline / quota-exceeded fallback
    try {
      localStorage.setItem(`adesua_pin_${cleanId}`, pin);
      localStorage.setItem(`adesua_pin_by_id_${adesuaId.trim().toUpperCase()}`, pin);
    } catch (e) { /* ignore */ }

    // 4. Populate active user session in Zustand state & local cache
    const newUser: User = {
      id: docId,
      adesuaId: adesuaId,
      recoveryCode: recoveryId,
      email: syntheticEmail,
      name,
      institution,
      level,
      accountType: "individual",
      status: "pending",
      createdAt: new Date().toISOString(),
      lastSeen: new Date().toISOString(),
      plan: "none",
      online: true,
      skills: [],
      goals: [],
      careerInterests: [],
      documents: [],
      verificationHistory: [],
    };

    const currentUsers = get().users;
    const nextUsers = mergeUsers([newUser], currentUsers);
    set({ users: nextUsers, currentUserId: docId, ready: true });
    writeCache({ ...readCache(), users: nextUsers });
    try {
      localStorage.setItem("adesua_current_user_id", docId);
    } catch (e) { /* ignore */ }

    await get().refresh();
    return { ok: true, adesuaId, recoveryId };
  },

  signInWithAdesuaId: async (adesuaIdInput, pin) => {
    const clean = adesuaIdInput.trim().toUpperCase();
    if (!clean) return { ok: false, error: "Please enter your Adesua ID." };
    if (!isValidPin(pin)) return { ok: false, error: "PIN must be 6 numeric digits." };

    let foundUser: User | null = null;
    const cleanId = clean.toLowerCase().replace(/[^a-z0-9]/g, "");
    const derivedEmail = `adesua_${cleanId}@adesua.app`;

    // 1. Check Appwrite profile document first
    let appwriteDoc: any = null;
    try {
      const appwriteRes = await appwrite.listDocuments("profiles", [
        Query.equal("adesua_id", clean),
      ]);
      appwriteDoc = appwriteRes.documents[0] ?? null;
    } catch (aErr) {
      console.warn("Appwrite profile lookup notice:", aErr);
    }

    // 2. Verify PIN with Appwrite
    const loginEmail = appwriteDoc?.email || derivedEmail;
    let verified = false;
    for (const password of [`PIN_${pin}`, pin]) {
      try {
        await account.deleteSession("current").catch(() => {});
        await account.createEmailPasswordSession(loginEmail, password);
        verified = true;
        break;
      } catch (err: any) {
        // Appwrite auth notice
      }
    }

    // 2.5 Fallback Supabase authentication
    if (!verified) {
      for (const password of [`PIN_${pin}`, pin]) {
        try {
          const { error } = await supabase.auth.signInWithPassword({
            email: loginEmail,
            password: password,
          });
          if (!error) {
            verified = true;
            break;
          }
        } catch (err) { /* ignore */ }
      }
    }

    // 3. Fallback PIN verification if Appwrite Cloud is unavailable or rate-limited (402)
    const storedPin =
      localStorage.getItem(`adesua_pin_${cleanId}`) ||
      localStorage.getItem(`adesua_pin_by_id_${clean}`);

    if (!verified && storedPin && storedPin === pin) {
      verified = true;
    }

    // 4. Locate user record across Appwrite, Supabase, and local cache
    if (appwriteDoc) {
      foundUser = {
        id: appwriteDoc.$id,
        adesuaId: appwriteDoc.adesua_id || clean,
        recoveryCode: appwriteDoc.recovery_code || "",
        email: appwriteDoc.email || derivedEmail,
        name: appwriteDoc.name || "Learner",
        institution: appwriteDoc.institution_name || "",
        level: appwriteDoc.level || "SHS",
        accountType: appwriteDoc.account_type || "individual",
        status: appwriteDoc.status || "pending",
        createdAt: appwriteDoc.created_at || new Date().toISOString(),
        lastSeen: new Date().toISOString(),
        plan: appwriteDoc.plan || "none",
        online: true,
        skills: [],
        goals: [],
        careerInterests: [],
        documents: [],
        verificationHistory: [],
      };
    }

    if (!foundUser) {
      try {
        const { data: sbProfile } = await supabase
          .from("profiles")
          .select("*")
          .ilike("adesua_id", clean)
          .maybeSingle();
        if (sbProfile) foundUser = toUser(sbProfile);
      } catch (e) { /* ignore */ }
    }

    if (!foundUser) {
      const localMatch = get().users.find(
        (u) => u.adesuaId && u.adesuaId.trim().toUpperCase() === clean,
      );
      if (localMatch) foundUser = localMatch;
    }

    // If user is verified by Appwrite session but no profile document was returned (e.g. 402 billing limit on DB read)
    if (!foundUser && verified) {
      foundUser = {
        id: ID.unique(),
        adesuaId: clean,
        recoveryCode: "",
        email: derivedEmail,
        name: "Learner",
        institution: "",
        level: "SHS",
        accountType: "individual",
        status: "approved",
        createdAt: new Date().toISOString(),
        lastSeen: new Date().toISOString(),
        plan: "none",
        online: true,
        skills: [],
        goals: [],
        careerInterests: [],
        documents: [],
        verificationHistory: [],
      };
    }

    if (!verified && !foundUser) {
      return { ok: false, error: "Adesua ID or PIN is incorrect." };
    }

    if (!foundUser) {
      return { ok: false, error: "This Adesua ID is no longer active. Contact support." };
    }

    // If local PIN exists and didn't match, reject
    if (!verified && storedPin && storedPin !== pin) {
      return { ok: false, error: "Adesua ID or PIN is incorrect." };
    }

    const userId = foundUser.id;
    const nextUsers = mergeUsers([{ ...foundUser, online: true }], get().users);
    set({ users: nextUsers, currentUserId: userId, ready: true });
    writeCache({ ...readCache(), users: nextUsers });

    try {
      localStorage.setItem("adesua_current_user_id", userId);
      localStorage.setItem(`adesua_pin_${cleanId}`, pin);
      localStorage.setItem(`adesua_pin_by_id_${clean}`, pin);
    } catch (e) { /* ignore */ }

    try {
      await appwrite.updateDocument("profiles", userId, {
        online: true,
        last_seen: new Date().toISOString(),
      }).catch(() => {});
    } catch (e) { /* ignore */ }

    try {
      await supabase.auth.signInWithPassword({ email: loginEmail, password: `PIN_${pin}` });
    } catch (e) { /* ignore */ }

    await get().refresh();
    return { ok: true };
  },

  resetPinWithRecoveryId: async (recoveryIdInput, newPin) => {
    return await resetPinWithRecoveryCodeServer(recoveryIdInput, newPin);
  },


  signUp: async ({ email, password, name, institution, level }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: { name, institution_name: institution, level },
      },
    });
    if (error) return { ok: false, error: error.message };
    if (!data.session) return { ok: true, needsConfirmation: true };
    await get().refresh();
    return { ok: true };
  },

  signIn: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: error.message };
    await get().refresh();
    return { ok: true };
  },

  signInWithGoogle: async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    return error ? { ok: false, error: error.message } : { ok: true };
  },

  resetPassword: async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return error ? { ok: false, error: error.message } : { ok: true };
  },

  signOut: async (reason?: string) => {
    if (reason) {
      try {
        localStorage.setItem("adesua_logout_reason", reason);
      } catch (e) { /* ignore */ }
    } else {
      try {
        localStorage.setItem("adesua_logout_reason", "manual");
      } catch (e) { /* ignore */ }
    }
    const id = get().currentUserId;
    if (id) {
      try {
        await supabase.from("profiles").update({ online: false, last_seen: new Date().toISOString() }).eq("id", id);
      } catch (e) { /* ignore */ }
      set((state) => ({
        users: state.users.map((u) => (u.id === id ? { ...u, online: false } : u)),
      }));
    }
    // End the Appwrite identity session first — it is the auth authority.
    try {
      await account.deleteSession("current");
    } catch (e) { /* ignore */ }
    await supabase.auth.signOut();
    set({ currentUserId: null, isAdmin: false });
  },

  currentUser: () => get().users.find((u) => u.id === get().currentUserId),

  /* ------------------------------- users --------------------------------- */

  updateUser: async (id, patch) => {
    const row = fromUser(patch);
    if (Object.keys(row).length === 0) return;
    const isSelf = get().currentUserId === id;
    if (isSelf) {
      const { error } = await supabase.from("profiles").update(row as never).eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      await callAdminFn("approve-user", { user_id: id, action: "update_profile", patch: row });
    }
    await get().refresh();
  },

  setUserStatus: async (id, status, note) => {
    let serverStatus: UserStatus | null = null;
    try {
      const res = await callAdminFn<{ ok: boolean; status?: UserStatus }>("approve-user", {
        user_id: id,
        status: status,
        action: status,
        note: note ?? null,
      });
      if (res?.status) {
        serverStatus = res.status as UserStatus;
      }
    } catch (err: any) {
      console.warn("callAdminFn approve-user failed, trying RPC/direct update fallback...", err);
      const { error: rpcErr } = await supabase.rpc("set_user_status", {
        _user_id: id,
        _status: status,
        _note: note ?? null,
      });

      if (rpcErr) {
        const { data: updatedRows, error: directErr } = await supabase
          .from("profiles")
          .update({ status, updated_at: new Date().toISOString() })
          .eq("id", id)
          .select("id,status");

        if (directErr || !updatedRows || updatedRows.length === 0) {
          console.error("Direct profile update failed or returned no rows:", directErr);
          throw new Error(err?.message || directErr?.message || "User profile row not found or update failed.");
        }
        serverStatus = updatedRows[0].status as UserStatus;
      }
    }

    // Read the status back from the server before mutating local state
    const { data: readBack, error: readBackErr } = await supabase
      .from("profiles")
      .select("status")
      .eq("id", id)
      .single();

    if (readBackErr || !readBack) {
      if (!serverStatus) {
        throw new Error(readBackErr?.message || "Failed to confirm user status from server.");
      }
    }

    const confirmedStatus: UserStatus = (readBack?.status as UserStatus) || serverStatus || status;

    // Only write the local "approved" flag after server confirmation
    if (confirmedStatus === "approved") {
      try {
        localStorage.setItem(`adesua_approved_user_${id}`, "true");
      } catch (e) { /* ignore */ }
    } else {
      try {
        localStorage.removeItem(`adesua_approved_user_${id}`);
      } catch (e) { /* ignore */ }
    }

    // Mutate local state using confirmed status
    const timestamp = new Date().toISOString();
    const actionMap: Record<string, string> = {
      approved: "Approved",
      rejected: "Rejected",
      suspended: "Suspended",
      pending: "Restored to Pending",
      info_requested: "Information Requested",
    };
    const actionStr = actionMap[confirmedStatus] || `Status updated to ${confirmedStatus}`;

    set((s) => ({
      users: s.users.map((u) => {
        if (u.id === id) {
          const history = u.verificationHistory || [];
          return {
            ...u,
            status: confirmedStatus,
            rejectionReason: confirmedStatus === "rejected" ? note : u.rejectionReason,
            notes: note ? note : u.notes,
            verificationHistory: [
              ...history,
              { at: timestamp, action: actionStr, note },
            ],
          };
        }
        return u;
      }),
    }));

    // Sync cache and refresh store state
    const snap = get();
    writeCache({ users: snap.users });
    try {
      await get().refreshAdmin();
    } catch {
      /* ignore */
    }
  },

  deleteUser: async (id) => {
    const targetUser = get().users.find(
      (u) => u.id === id || (u.adesuaId && u.adesuaId === id)
    );
    const targetAdesuaId = targetUser?.adesuaId || id;
    const targetEmail = targetUser?.email;
    // A removal must be confirmed by at least one server before the row leaves
    // the list, otherwise the next refresh brings the learner straight back.
    let serverRemoved = false;

    // 1. Delete Appwrite User Auth account using secret API Key
    if (targetUser?.id) {
      const ok = await deleteAppwriteUserAccount(targetUser.id, targetAdesuaId);
      if (ok) serverRemoved = true;
    }

    // 2. Delete from Appwrite database profiles collection
    try {
      if (targetUser?.id) {
        await appwriteDeleteDocument("profiles", targetUser.id).then(
          () => { serverRemoved = true; },
          () => {},
        );
        await appwrite.deleteDocument("profiles", targetUser.id).catch(() => {});
      }
      if (targetAdesuaId) {
        const docs = await appwrite.listDocuments("profiles", [
          Query.equal("adesua_id", targetAdesuaId),
        ]);
        for (const doc of docs.documents) {
          await appwriteDeleteDocument("profiles", doc.$id).then(
            () => { serverRemoved = true; },
            () => {},
          );
          await appwrite.deleteDocument("profiles", doc.$id).catch(() => {});
        }
      }
    } catch (e) {
      console.warn("Appwrite user deletion error:", e);
    }

    // 3. Delete from Supabase profiles table
    try {
      if (targetUser?.id) {
        await supabase.from("profiles").delete().eq("id", targetUser.id);
      }
      if (targetAdesuaId) {
        await supabase.from("profiles").delete().eq("adesua_id", targetAdesuaId);
      }
    } catch (e) { /* ignore */ }

    // 4. Remove local storage approval and PIN flags
    try {
      localStorage.removeItem(`adesua_approved_user_${id}`);
      if (targetUser?.id) localStorage.removeItem(`adesua_approved_user_${targetUser.id}`);
      if (targetAdesuaId) {
        localStorage.removeItem(`adesua_approved_user_${targetAdesuaId}`);
        const cleanId = targetAdesuaId.toLowerCase().replace(/[^a-z0-9]/g, "");
        localStorage.removeItem(`adesua_pin_${cleanId}`);
        localStorage.removeItem(`adesua_pin_by_id_${targetAdesuaId.trim().toUpperCase()}`);
      }
    } catch (e) { /* ignore */ }

    // 5. Inform backend edge function
    try {
      await callAdminFn("approve-user", {
        user_id: targetUser?.id || id,
        action: "delete",
      });
      serverRemoved = true;
    } catch (e: any) {
      if (!serverRemoved) {
        throw new Error(e?.message || "Could not remove this learner. Please try again.");
      }
    }

    // 6. Instant UI update: Filter out all matching user entries from state & cache
    set((s) => ({
      users: s.users.filter(
        (u) =>
          u.id !== id &&
          u.adesuaId !== targetAdesuaId &&
          (!targetUser?.id || u.id !== targetUser.id) &&
          (!targetEmail || u.email !== targetEmail)
      ),
    }));

    const snap = get();
    writeCache({ users: snap.users });
  },

  requestInfo: async (id, message) => {
    await callAdminFn("approve-user", {
      user_id: id,
      action: "request_info",
      note: message,
    });
    await get().refresh();
  },

  sendMessage: async (userId, title, body) => {
    await callAdminFn("admin-notify", {
      action: "send",
      user_id: userId ?? null,
      audience: userId ? "user" : "all",
      title,
      body,
      kind: userId ? "verification" : "system",
      needs_response: Boolean(userId),
    });
    await get().refresh();
  },

  respondToRequest: async (notificationId, message, files) => {
    const userId = get().currentUserId;
    if (!userId) throw new Error("User authentication required");

    const uploadedDocs: { path: string; name: string }[] = [];

    for (const file of files) {
      const path = `${userId}/${crypto.randomUUID()}-${file.name}`;
      const { error } = await supabase.storage.from("verification").upload(path, file);
      if (error) {
        // Private bucket policies may not allow a direct learner upload; fall
        // back to a short-lived signed upload token issued server-side.
        const signed = await callAdminFn<{ token: string }>("admin-storage", {
          action: "upload_url",
          bucket: "verification",
          path,
        });
        const { error: tokenErr } = await supabase.storage
          .from("verification")
          .uploadToSignedUrl(path, signed.token, file);
        if (tokenErr) throw new Error(tokenErr.message);
      }
      uploadedDocs.push({ path, name: file.name });
    }

    // The database function records the reply, stores the documents and moves
    // the profile back to "pending" server-side.
    const { error: respondError } = await supabase.rpc("respond_to_request", {
      _notification_id: notificationId,
      _message: message,
      _docs: uploadedDocs,
    });

    if (respondError) throw new Error(respondError.message);

    await get().refresh();
  },

  setUserRole: async (id, role, grant) => {
    await callAdminFn("approve-user", {
      user_id: id,
      action: "set_role",
      role,
      grant,
    });
    await get().refresh();
  },


  markRead: async (id) => {
    await supabase.from("notifications").update({ read: true }).eq("id", id);
    set((s) => ({
      notifications: s.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n,
      ),
    }));
  },

  /* ------------------------------ content -------------------------------- */

  saveBook: async (b) => {
    const current = get().books;
    const exists = current.some((x) => x.id === b.id);
    const nextBooks = exists
      ? current.map((x) => (x.id === b.id ? b : x))
      : [b, ...current];
    await persistRecord("books", "book", b.id, fromBook(b));
    set({ books: nextBooks });
    writeCache({ ...readCache(), books: nextBooks });
  },
  removeBook: async (id) => {
    const current = get().books;
    const existing = current.find((x) => x.id === id);
    if (!existing) return;
    const updated = { ...existing, status: "draft" as const };
    await get().saveBook(updated);
  },
  saveCareer: async (c) => {
    const current = get().careers;
    const exists = current.some((x) => x.id === c.id);
    const nextCareers = exists
      ? current.map((x) => (x.id === c.id ? c : x))
      : [c, ...current];
    await persistRecord("careers", "career", c.id, fromCareer(c));
    set({ careers: nextCareers });
    writeCache({ ...readCache(), careers: nextCareers });
  },
  removeCareer: async (id) => {
    const current = get().careers;
    const existing = current.find((x) => x.id === id);
    if (!existing) return;
    const updated = { ...existing, published: false };
    await get().saveCareer(updated);
  },
  saveOpportunity: async (o) => {
    const opps = get().opportunities;
    const exists = opps.some((item) => item.id === o.id);
    const nextOpps = exists
      ? opps.map((item) => (item.id === o.id ? o : item))
      : [o, ...opps];
    await persistRecord("opportunities", "opportunity", o.id, fromOpportunity(o));
    set({ opportunities: nextOpps });
    writeCache({ ...readCache(), opportunities: nextOpps });
  },
  removeOpportunity: async (id) => {
    const current = get().opportunities;
    const existing = current.find((x) => x.id === id);
    if (!existing) return;
    const updated = { ...existing, published: false, status: "draft" };
    await get().saveOpportunity(updated as any);
  },
  addOpportunity: async (o) => {
    await get().saveOpportunity(o);
  },
  updateOpportunity: async (id, patch) => {
    const existing = get().opportunities.find((x) => x.id === id);
    if (!existing) return;
    const updated = { ...existing, ...patch, updatedAt: new Date().toISOString() };
    await get().saveOpportunity(updated);
  },
  deleteOpportunity: async (id) => {
    await get().removeOpportunity(id);
  },
  saveScholarship: async (s) => {
    const current = get().scholarships;
    const exists = current.some((x) => x.id === s.id);
    const nextSchols = exists
      ? current.map((x) => (x.id === s.id ? s : x))
      : [s, ...current];
    await persistRecord("scholarships", "scholarship", s.id, fromScholarship(s));
    set({ scholarships: nextSchols });
    writeCache({ ...readCache(), scholarships: nextSchols });
  },
  removeScholarship: async (id) => {
    const current = get().scholarships;
    const existing = current.find((x) => x.id === id);
    if (!existing) return;
    const updated = { ...existing, published: false, status: "draft" };
    await get().saveScholarship(updated as any);
  },

  /* ------------------------ Scholarship Intel ------------------------ */
  runDipaIntelScan: async () => {
    const remainingQuota = computeRemainingWeeklyQuota(get(), "scholarships");
    if (remainingQuota <= 0) {
      return { addedCount: 0, totalScanned: 0, quotaReached: true, noNewItems: false };
    }
    const { scholarships, scholarshipIntel } = get();
    const suppressedSignatures = getSuppressedSignatures(scholarships, scholarshipIntel);
    const result = await dipaScholarshipIntelService.runDipaDetection(scholarships, scholarshipIntel, remainingQuota, suppressedSignatures);

    if (result.added.length > 0) {
      result.added.forEach((rec) => {
        recordDipaLedgerAction("scholarships", "DISCOVERED", rec.scholarshipTitle);
      });
      const nextIntel = [...result.added, ...scholarshipIntel];
      set({ scholarshipIntel: nextIntel });
      writeCache({ ...readCache(), scholarshipIntel: nextIntel });
    }
    return {
      addedCount: result.added.length,
      totalScanned: result.totalScanned,
      quotaReached: false,
      noNewItems: result.noNewItems,
    };
  },

  updateScholarshipIntelStatus: async (id, status, reviewNotes) => {
    const nextIntel = get().scholarshipIntel.map((item) => {
      if (item.id === id) {
        return {
          ...item,
          status,
          reviewNotes: reviewNotes !== undefined ? reviewNotes : item.reviewNotes,
          lastVerifiedDate: new Date().toISOString(),
        };
      }
      return item;
    });
    set({ scholarshipIntel: nextIntel });
    writeCache({ ...readCache(), scholarshipIntel: nextIntel });
  },

  removeScholarshipIntel: async (id) => {
    const nextIntel = get().scholarshipIntel.filter((item) => item.id !== id);
    set({ scholarshipIntel: nextIntel });
    writeCache({ ...readCache(), scholarshipIntel: nextIntel });
  },

  createScholarshipFromIntel: async (intelId) => {
    const intel = get().scholarshipIntel.find((x) => x.id === intelId);
    if (!intel) return null;
    const newSchol = dipaScholarshipIntelService.createScholarshipFromIntelRecord(intel);
    await get().saveScholarship(newSchol);
    recordDipaLedgerAction("scholarships", "PUBLISHED", intel.scholarshipTitle);
    // Drop published record from active discovery queue
    const nextIntel = get().scholarshipIntel.filter((x) => x.id !== intelId);
    set({ scholarshipIntel: nextIntel });
    writeCache({ ...readCache(), scholarshipIntel: nextIntel });
    return newSchol;
  },

  applyIntelUpdateToScholarship: async (intelId) => {
    const intel = get().scholarshipIntel.find((x) => x.id === intelId);
    if (!intel || !intel.existingScholarshipId) return null;
    const existingSchol = get().scholarships.find((s) => s.id === intel.existingScholarshipId);
    if (!existingSchol) return null;
    const updatedSchol = dipaScholarshipIntelService.applyIntelUpdateToScholarship(intel, existingSchol);
    await get().saveScholarship(updatedSchol);
    recordDipaLedgerAction("scholarships", "PUBLISHED", intel.scholarshipTitle);
    // Drop published record from active discovery queue
    const nextIntel = get().scholarshipIntel.filter((x) => x.id !== intelId);
    set({ scholarshipIntel: nextIntel });
    writeCache({ ...readCache(), scholarshipIntel: nextIntel });
    return updatedSchol;
  },

  /* -------------------------- Career Intel -------------------------- */
  runDipaCareerIntelScan: async () => {
    const remainingQuota = computeRemainingWeeklyQuota(get(), "careers");
    if (remainingQuota <= 0) {
      return { addedCount: 0, totalScanned: 0, quotaReached: true, noNewItems: false };
    }
    const { careers, careerIntel } = get();
    const suppressedSignatures = getSuppressedSignatures(careers, careerIntel);
    const result = await dipaCareerIntelService.runDipaDetection(careers, careerIntel, remainingQuota, suppressedSignatures);

    if (result.added.length > 0) {
      result.added.forEach((rec) => {
        recordDipaLedgerAction("careers", "DISCOVERED", rec.careerTitle);
      });
      const nextIntel = [...result.added, ...careerIntel];
      set({ careerIntel: nextIntel });
      writeCache({ ...readCache(), careerIntel: nextIntel });
    }
    return {
      addedCount: result.added.length,
      totalScanned: result.totalScanned,
      quotaReached: false,
      noNewItems: result.noNewItems,
    };
  },

  updateCareerIntelStatus: async (id, status, reviewNotes) => {
    const nextIntel = get().careerIntel.map((item) => {
      if (item.id === id) {
        return {
          ...item,
          status,
          reviewNotes: reviewNotes !== undefined ? reviewNotes : item.reviewNotes,
          lastVerifiedDate: new Date().toISOString(),
        };
      }
      return item;
    });
    set({ careerIntel: nextIntel });
    writeCache({ ...readCache(), careerIntel: nextIntel });
  },

  removeCareerIntel: async (id) => {
    await purgeRecord("careerIntel", "careerIntel", id);
    const nextIntel = get().careerIntel.filter((item) => item.id !== id);
    set({ careerIntel: nextIntel });
    writeCache({ ...readCache(), careerIntel: nextIntel });
  },

  createCareerFromIntel: async (intelId) => {
    const intel = get().careerIntel.find((x) => x.id === intelId);
    if (!intel) return null;
    const newCareer = dipaCareerIntelService.createCareerFromIntelRecord(intel);
    await get().saveCareer(newCareer);
    recordDipaLedgerAction("careers", "PUBLISHED", intel.careerTitle);
    // Drop published record from active discovery queue
    const nextIntel = get().careerIntel.filter((x) => x.id !== intelId);
    set({ careerIntel: nextIntel });
    writeCache({ ...readCache(), careerIntel: nextIntel });
    return newCareer;
  },

  applyIntelUpdateToCareer: async (intelId) => {
    const intel = get().careerIntel.find((x) => x.id === intelId);
    if (!intel || !intel.existingCareerId) return null;
    const existing = get().careers.find((c) => c.id === intel.existingCareerId);
    if (!existing) return null;
    const updated = dipaCareerIntelService.applyIntelUpdateToCareer(intel, existing);
    await get().saveCareer(updated);
    recordDipaLedgerAction("careers", "PUBLISHED", intel.careerTitle);
    // Drop published record from active discovery queue
    const nextIntel = get().careerIntel.filter((x) => x.id !== intelId);
    set({ careerIntel: nextIntel });
    writeCache({ ...readCache(), careerIntel: nextIntel });
    return updated;
  },

  /* ------------------------ Opportunity Intel ------------------------ */
  runDipaOpportunityScan: async () => {
    const remainingQuota = computeRemainingWeeklyQuota(get(), "opportunities");
    if (remainingQuota <= 0) {
      return { added: [], totalScanned: 0, quotaReached: true, noNewItems: false };
    }
    const { opportunities, opportunityIntel } = get();
    const suppressedSignatures = getSuppressedSignatures(opportunities, opportunityIntel);
    const result = await dipaOpportunityIntelService.runDipaDetection(opportunities, opportunityIntel, remainingQuota, suppressedSignatures);

    if (result.added.length > 0) {
      result.added.forEach((rec) => {
        recordDipaLedgerAction("opportunities", "DISCOVERED", rec.opportunityName);
      });
      const nextIntel = [...result.added, ...opportunityIntel];
      set({ opportunityIntel: nextIntel });
      writeCache({ ...readCache(), opportunityIntel: nextIntel });
    }
    return {
      added: result.added,
      totalScanned: result.totalScanned,
      quotaReached: false,
      noNewItems: result.noNewItems,
    };
  },

  runUnifiedDipaScan: async () => {
    let totalAdded = 0;
    const scholRes = await get().runDipaIntelScan();
    totalAdded += scholRes.addedCount;
    const careerRes = await get().runDipaCareerIntelScan();
    totalAdded += careerRes.addedCount;
    const oppRes = await get().runDipaOpportunityScan();
    totalAdded += oppRes.added.length;
    const instRes = await get().runDipaInstitutionScan();
    totalAdded += instRes.addedCount;

    const remaining = computeRemainingWeeklyQuota(get());
    return { addedCount: totalAdded, quotaReached: remaining <= 0 };
  },

  saveInstitution: async (i) => {
    const current = get().institutions;
    const exists = current.some((x) => x.id === i.id);
    const nextInsts = exists
      ? current.map((x) => (x.id === i.id ? i : x))
      : [i, ...current];
    await persistRecord("institutions", "school", i.id, fromSchool(i));
    set({ institutions: nextInsts });
    writeCache({ ...readCache(), institutions: nextInsts });
  },
  removeInstitution: async (id) => {
    const current = get().institutions;
    const existing = current.find((x) => x.id === id);
    if (!existing) return;
    const updated = { ...existing, published: false, status: "draft" };
    await get().saveInstitution(updated as any);
  },

  /* ------------------------ Institution Intel ------------------------ */
  runDipaInstitutionScan: async () => {
    const remainingQuota = computeRemainingWeeklyQuota(get(), "institutions");
    if (remainingQuota <= 0) {
      return { addedCount: 0, totalScanned: 0, quotaReached: true, noNewItems: false };
    }
    const { institutions, institutionIntel } = get();
    const suppressedSignatures = getSuppressedSignatures(institutions, institutionIntel);
    const result = await dipaInstitutionIntelService.runDipaDetection(institutions, institutionIntel, remainingQuota, suppressedSignatures);

    if (result.added.length > 0) {
      result.added.forEach((rec) => {
        recordDipaLedgerAction("institutions", "DISCOVERED", rec.institutionName);
      });
      const nextIntel = [...result.added, ...institutionIntel];
      set({ institutionIntel: nextIntel });
      writeCache({ ...readCache(), institutionIntel: nextIntel });
    }
    return {
      addedCount: result.added.length,
      totalScanned: result.totalScanned,
      quotaReached: false,
      noNewItems: result.noNewItems,
    };
  },

  updateInstitutionIntelStatus: async (id, status, reviewNotes) => {
    const nextIntel = get().institutionIntel.map((item) => {
      if (item.id === id) {
        return {
          ...item,
          status,
          reviewNotes: reviewNotes !== undefined ? reviewNotes : item.reviewNotes,
          lastVerifiedDate: new Date().toISOString(),
        };
      }
      return item;
    });
    set({ institutionIntel: nextIntel });
    writeCache({ ...readCache(), institutionIntel: nextIntel });
  },

  removeInstitutionIntel: async (id) => {
    const nextIntel = get().institutionIntel.filter((item) => item.id !== id);
    set({ institutionIntel: nextIntel });
    writeCache({ ...readCache(), institutionIntel: nextIntel });
  },

  createInstitutionFromIntel: async (intelId) => {
    const intel = get().institutionIntel.find((x) => x.id === intelId);
    if (!intel) return null;
    const newInst = dipaInstitutionIntelService.createInstitutionFromIntelRecord(intel);
    await get().saveInstitution(newInst);
    recordDipaLedgerAction("institutions", "PUBLISHED", intel.institutionName);
    // Drop published record from active discovery queue
    const nextIntel = get().institutionIntel.filter((x) => x.id !== intelId);
    set({ institutionIntel: nextIntel });
    writeCache({ ...readCache(), institutionIntel: nextIntel });
    return newInst;
  },

  applyIntelUpdateToInstitution: async (intelId) => {
    const intel = get().institutionIntel.find((x) => x.id === intelId);
    if (!intel || !intel.existingInstitutionId) return null;
    const existing = get().institutions.find((i) => i.id === intel.existingInstitutionId);
    if (!existing) return null;
    const updated = dipaInstitutionIntelService.applyIntelUpdateToInstitution(intel, existing);
    await get().saveInstitution(updated);
    recordDipaLedgerAction("institutions", "PUBLISHED", intel.institutionName);
    // Drop published record from active discovery queue
    const nextIntel = get().institutionIntel.filter((x) => x.id !== intelId);
    set({ institutionIntel: nextIntel });
    writeCache({ ...readCache(), institutionIntel: nextIntel });
    return updated;
  },

  updateOpportunityIntelStatus: async (id, status, reviewNotes) => {
    const nextIntel = get().opportunityIntel.map((item) => {
      if (item.id === id) {
        return {
          ...item,
          status,
          reviewNotes: reviewNotes !== undefined ? reviewNotes : item.reviewNotes,
          lastVerifiedDate: new Date().toISOString(),
        };
      }
      return item;
    });
    set({ opportunityIntel: nextIntel });
    writeCache({ ...readCache(), opportunityIntel: nextIntel });
  },

  removeOpportunityIntel: async (id) => {
    const nextIntel = get().opportunityIntel.filter((item) => item.id !== id);
    set({ opportunityIntel: nextIntel });
    writeCache({ ...readCache(), opportunityIntel: nextIntel });
  },

  publishOpportunityIntel: async (intelId) => {
    const intel = get().opportunityIntel.find((x) => x.id === intelId);
    if (!intel) return null;
    let publishedOpp: Opportunity | null = null;
    if (intel.existingOpportunityId) {
      const existing = get().opportunities.find((o) => o.id === intel.existingOpportunityId);
      if (existing) {
        publishedOpp = dipaOpportunityIntelService.applyIntelUpdateToOpportunity(intel, existing);
      } else {
        publishedOpp = dipaOpportunityIntelService.createOpportunityFromIntelRecord(intel);
      }
    } else {
      publishedOpp = dipaOpportunityIntelService.createOpportunityFromIntelRecord(intel);
    }

    if (publishedOpp) {
      await get().saveOpportunity(publishedOpp);
      recordDipaLedgerAction("opportunities", "PUBLISHED", intel.opportunityName);
      // Drop published record from active discovery queue
      const nextIntel = get().opportunityIntel.filter((x) => x.id !== intelId);
      set({ opportunityIntel: nextIntel });
      writeCache({ ...readCache(), opportunityIntel: nextIntel });
    }
    return publishedOpp;
  },

  createOpportunityFromIntel: async (intelId) => {
    return get().publishOpportunityIntel(intelId);
  },

  applyIntelUpdateToOpportunity: async (intelId) => {
    return get().publishOpportunityIntel(intelId);
  },
  saveAnnouncement: async (a) => {
    const current = get().announcements;
    const exists = current.some((x) => x.id === a.id);
    const nextAnns = exists
      ? current.map((x) => (x.id === a.id ? a : x))
      : [a, ...current];
    set({ announcements: nextAnns });
    writeCache({ ...readCache(), announcements: nextAnns });
    const annPayload = {
      id: a.id,
      title: a.title,
      body: a.body,
      audience: Array.isArray(a.audience) ? a.audience[0] : a.audience || "all",
      status: a.status,
      scheduled_for: a.scheduledFor ?? null,
      created_at: a.createdAt,
    };
    await persistRecord("announcements", "announcement", a.id, annPayload);
    if (a.status === "published") {
      try {
        await callAdminFn("broadcast-announcement", { announcement_id: a.id });
      } catch (e) { /* ignore */ }
    }
  },
  removeAnnouncement: async (id) => {
    const nextAnns = get().announcements.filter((x) => x.id !== id);
    await purgeRecord("announcements", "announcement", id);
    set({ announcements: nextAnns });
    writeCache({ ...readCache(), announcements: nextAnns });
  },

  /* ------------------------------ settings ------------------------------- */

  setSettings: async (patch) => {
    const next = { ...get().settings, ...patch };
    set({ settings: next });
    writePrefs({
      theme: next.theme,
      language: next.language,
      notifications: next.notifications,
    });
    const demoPrefs: DemoVideoPrefs = {
      demoVideoUrl: next.demoVideoUrl ?? "",
      demoVideoEnabled: next.demoVideoEnabled !== false,
      demoVideoProvider: next.demoVideoProvider ?? "youtube",
      demoVideoTitle: next.demoVideoTitle ?? "Adesua Platform Overview",
    };
    writeDemoVideoPrefs(demoPrefs);

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("adesua_demo_video_updated", { detail: demoPrefs }));
    }

    const remote: Row = {};
    if (patch.platformName !== undefined) remote.platform_name = patch.platformName;
    if (patch.supportEmail !== undefined) remote.support_email = patch.supportEmail;
    if (patch.testMode !== undefined) {
      writeTestMode(patch.testMode);
      remote.test_mode = patch.testMode;
    }
    if (patch.dipaEnabled !== undefined) remote.dipa_enabled = patch.dipaEnabled;
    if (patch.paymentsEnabled !== undefined)
      remote.payments_enabled = patch.paymentsEnabled;
    if (patch.pwaPrompt !== undefined) remote.pwa_prompt = patch.pwaPrompt;
    if (patch.demoVideoUrl !== undefined) remote.demo_video_url = patch.demoVideoUrl;
    if (patch.demoVideoEnabled !== undefined) remote.demo_video_enabled = patch.demoVideoEnabled;
    if (patch.demoVideoProvider !== undefined) remote.demo_video_provider = patch.demoVideoProvider;
    if (patch.demoVideoTitle !== undefined) remote.demo_video_title = patch.demoVideoTitle;

    if (Object.keys(remote).length) {
      try {
        await callAdminPublish("settings", "update_settings", remote);
        await get().refresh();
      } catch (e) {
        console.warn("Server settings update notice:", e);
      }
    }
  },

  /* ------------------------------ learner -------------------------------- */

  toggleSaved: async (kind, id) => {
    const userId = get().currentUserId;
    if (!userId) return;
    const current = get().saved[userId] ?? emptySaved;
    const itemType = savedKindToType[kind as keyof typeof savedKindToType];
    if ((current[kind] as string[]).includes(id)) {
      await supabase
        .from("saved_items")
        .delete()
        .eq("user_id", userId)
        .eq("item_type", itemType)
        .eq("item_id", id);
    } else {
      await supabase
        .from("saved_items")
        .insert({ user_id: userId, item_type: itemType, item_id: id });
    }
    await get().refresh();
  },

  saveAssessmentReport: async (careerId, report) => {
    const userId = get().currentUserId;
    if (!userId) return;

    // Convert report to JSON string and store in saved_items metadata (if possible) or assessments.
    // Wait, we can use the `assessments` table for this!
    // `recordAssessment` already writes to `assessments` table.
    // "await supabase.from('assessments').insert({ user_id: userId, section, score, total, answers });"
    // Let's use `assessments` table and serialize report into `answers` JSON.
    await supabase.from("assessments").insert({
      user_id: userId,
      section: "Dipa Career Assessment: " + careerId,
      score: report.suitabilityScore || 0,
      total: 100,
      answers: report
    });
    await get().refresh();
  },

  setProgress: async (patch) => {
    const userId = get().currentUserId;
    if (!userId) return;
    const current = get().progress[userId] ?? emptyProgress;
    const next = { ...current, ...patch };
    set({ progress: { ...get().progress, [userId]: next } });
    await supabase.from("progress").upsert({
      user_id: userId,
      reading: next.reading,
      streak: next.streak,
      completed_lessons: next.completedLessons,
      achievements: next.achievements,
      answers: next.answers,
    });
    await supabase.rpc("touch_progress");
  },

  recordAssessment: async (section, score, total, answers) => {
    const userId = get().currentUserId;
    if (!userId) return;
    await supabase
      .from("assessments")
      .insert({ user_id: userId, section, score, total, answers });
    await get().refresh();
  },

  setSubscription: async (plan) => {
    await callAdminFn("subscription-manage", { plan });
    await get().refresh();
  },


  hasAccess: (need) => {
    const s = get();
    if (s.settings.testMode) return true;
    const u = s.currentUser();
    if (!u) return need === "free";
    return planRank[u.plan] >= needRank[need];
  },

  uploadCover: async (file) => {
    try {
      const fileId = ID.unique();
      const uploaded = await appwrite.uploadFile("covers", file, fileId);
      if (uploaded?.$id) {
        return appwrite.getFileViewUrl("covers", uploaded.$id);
      }
    } catch (e) {
      console.warn("Appwrite cover upload notice:", e);
    }
    return null;
  },

}));

export function useProgress() {
  return useApp((s) => s.progress[s.currentUserId ?? ""] ?? emptyProgress);
}
export function useSaved() {
  return useApp((s) => s.saved[s.currentUserId ?? ""] ?? emptySaved);
}
export { emptyProgress, emptySaved };
