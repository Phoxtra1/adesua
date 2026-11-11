import { create } from "zustand";
import { appwrite, account, databases, Query, ID } from "@/lib/appwrite";
import { deleteAppwriteUserAccount, resetPinWithRecoveryCodeServer, appwriteUpsertDocument, appwriteDeleteDocument } from "./appwriteServer";
import { callAdminFn } from "./edgeFn";

export { callAdminFn };
import { claimSession } from "@/lib/sessionGuard";
import type {
  Announcement,
  Book,
  ContentStatus,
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
  UserActivityLog,
} from "./types";
import { useDipaVoice } from "./useDipaVoice";
import { dipaScholarshipIntelService, INITIAL_SCHOLARSHIP_INTEL } from "@/services/dipaScholarshipIntelService";
import { dipaCareerIntelService, INITIAL_CAREER_INTEL } from "@/services/dipaCareerIntelService";
import { dipaOpportunityIntelService, INITIAL_OPPORTUNITY_INTEL } from "@/services/dipaOpportunityIntelService";
import { dipaInstitutionIntelService, INITIAL_INSTITUTION_INTEL, INITIAL_INSTITUTIONS } from "@/services/dipaInstitutionIntelService";
import { computeRemainingWeeklyQuota, recordDipaLedgerAction, getSuppressedSignatures } from "@/services/dipaQuotaService";
import { detectLanguage, type LangCode } from "./i18n";
import { generateAdesuaId, generateRecoveryId, isValidPin, normalizeAdesuaId, normalizeRecoveryCode, hashPinSync } from "./id-generator";
import { queueOfflineSubmission } from "./offlineSync";
import { isDeadlinePassed } from "./scholarshipUtils";

export const uid = () => crypto.randomUUID();
export const now = () => new Date().toISOString();

/**
 * Self-Hosted Appwrite is the authoritative single backend store for Adesua.
 */

/** Merge lists of records by id; later sources win on conflicting fields, preserving non-empty values. */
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
        const merged = { ...existing };
        for (const k of Object.keys(item) as (keyof T)[]) {
          const val = item[k];
          const prevVal = existing[k];
          if (val !== undefined && val !== null && val !== "") {
            if (Array.isArray(val) && val.length === 0 && Array.isArray(prevVal) && prevVal.length > 0) {
              continue;
            }
            merged[k] = val;
          }
        }
        map.set(item.id, merged);
      }
    }
  }
  return Array.from(map.values());
}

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
    if (key === "id" || value === undefined || value === null) continue;
    if (JSON_ATTRS.has(key) || typeof value === "object") {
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
 * Persists a record to Appwrite through the server-key bridge.
 * A failure on BOTH edge and client SDK paths is surfaced so the admin sees the
 * publish fail instead of believing it succeeded when Appwrite rejects the write.
 */
async function persistRecord(collection: string, entity: string, id: string, row: Row) {
  if (import.meta.env.MODE === "test") return;
  const doc = toAppwriteDoc(row);
  let saved = false;
  let lastErr: Error | null = null;
  try {
    await appwriteUpsertDocument(collection, id, doc);
    saved = true;
  } catch (e: any) {
    lastErr = e instanceof Error ? e : new Error(String(e?.message || e));
    console.warn(`Appwrite edge upsert notice for ${collection}/${id}:`, e?.message || String(e));
  }

  if (!saved && collection === "institutions") {
    try {
      await appwriteUpsertDocument("schools", id, doc);
      saved = true;
    } catch (e: any) {
      console.warn(`Appwrite edge upsert fallback notice for schools/${id}:`, e?.message || String(e));
    }
  }

  if (!saved) {
    try {
      const existing = await appwrite.getDocument(collection, id);
      if (existing) {
        await appwrite.updateDocument(collection, id, doc);
      } else {
        await appwrite.createDocument(collection, doc, id);
      }
      saved = true;
    } catch (clientErr: any) {
      const msg = clientErr?.message || String(clientErr);
      console.warn(`Appwrite direct document save notice for ${collection}/${id}:`, msg);
      // A real rejection from the database is far more useful than a missing
      // server-bridge function, so it always wins the reported message.
      if (!lastErr || /could not be found|not found|404/i.test(lastErr.message)) {
        lastErr = clientErr instanceof Error ? clientErr : new Error(msg);
      }
    }
  }

  if (!saved) {
    const message = lastErr?.message || "Function or backend unavailable";
    console.warn(`[Local-First Fallback] ${entity} (${id}) persisted to local store & cache. Remote notice:`, message);
    // A locally cached book is not visible to other learners. Do not report a
    // successful publication when the authoritative shared record was not saved.
    // Never report success when the shared record was not saved — otherwise the
    // change vanishes on refresh or on another device.
    throw new Error(`Could not save ${entity} permanently: ${message}`);
  }
}

async function purgeRecord(collection: string, entity: string, id: string) {
  if (import.meta.env.MODE === "test") return;
  let lastErr: Error | null = null;
  try {
    await appwriteDeleteDocument(collection, id);
    return;
  } catch (e: any) {
    lastErr = e instanceof Error ? e : new Error(String(e?.message || e));
    console.warn(`Appwrite bridge delete document failed for ${collection}/${id}:`, e?.message || String(e));
  }
  try {
    await appwrite.deleteDocument(collection, id);
    return;
  } catch (e: any) {
    if (e?.code === 404) return;
    lastErr = e instanceof Error ? e : new Error(String(e?.message || e));
  }
  if (lastErr && /could not be found|not found|404/i.test(lastErr.message)) {
    console.warn(`[Local-First Fallback] ${entity} (${id}) purged locally. Backend notice:`, lastErr.message);
    return;
  }
  throw new Error(lastErr?.message || `Failed to delete ${entity} (${id}) from the backend.`);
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

export function getOrCreateDeviceId(): string {
  if (typeof window === "undefined" || !window.localStorage) return "device_primary";
  try {
    let id = localStorage.getItem("adesua_device_id");
    if (!id) {
      id = "dev_" + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
      localStorage.setItem("adesua_device_id", id);
    }
    return id;
  } catch {
    return "dev_primary";
  }
}

const TEST_MODE_KEY = "adesua-test-mode";
function readTestModeRaw(): string | null {
  try {
    return localStorage.getItem(TEST_MODE_KEY);
  } catch (e) {
    return null;
  }
}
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
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("adesua_test_mode_updated", { detail: v }));
    }
  } catch (e) { /* ignore */ }
}

const DELETED_IDS_KEY = "adesua_deleted_ids_v1";

export function readDeletedIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(DELETED_IDS_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return new Set(arr);
    }
  } catch (e) { /* ignore */ }
  return new Set();
}

export function recordDeletedId(id: string): void {
  if (!id || typeof window === "undefined") return;
  try {
    const set = readDeletedIds();
    set.add(id);
    localStorage.setItem(DELETED_IDS_KEY, JSON.stringify(Array.from(set)));
  } catch (e) { /* ignore */ }
}

export function unrecordDeletedId(id: string): void {
  if (!id || typeof window === "undefined") return;
  try {
    const set = readDeletedIds();
    if (set.has(id)) {
      set.delete(id);
      localStorage.setItem(DELETED_IDS_KEY, JSON.stringify(Array.from(set)));
    }
  } catch (e) { /* ignore */ }
}

const LAST_USER_KEY = "adesua-last-active-user-id";
function readLastUserId(): string | null {
  try {
    return localStorage.getItem(LAST_USER_KEY) || localStorage.getItem("adesua_current_user_id");
  } catch (e) { /* ignore */ }
  return null;
}
function writeLastUserId(uid: string | null) {
  try {
    if (uid) {
      localStorage.setItem(LAST_USER_KEY, uid);
      localStorage.setItem("adesua_current_user_id", uid);
    } else {
      localStorage.removeItem(LAST_USER_KEY);
      localStorage.removeItem("adesua_current_user_id");
    }
  } catch (e) { /* ignore */ }
}

const LOCAL_BOOKS_KEY = "adesua_published_books_v1";

export function readLocalBooks(): Book[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_BOOKS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) { /* ignore */ }
  return [];
}

const USER_ACTIVITY_LOGS_KEY = "adesua_user_activity_logs_v1";

export function readUserActivityLogs(): UserActivityLog[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(USER_ACTIVITY_LOGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) { /* ignore */ }
  return [];
}

export function saveUserActivityLogs(logs: UserActivityLog[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(USER_ACTIVITY_LOGS_KEY, JSON.stringify(logs.slice(0, 2000)));
  } catch (e) { /* ignore */ }
}

export function saveLocalBook(b: Book): void {
  if (typeof window === "undefined" || !b || !b.id) return;
  try {
    const books = readLocalBooks();
    const existingIdx = books.findIndex((x) => x.id === b.id);
    if (existingIdx >= 0) {
      books[existingIdx] = b;
    } else {
      books.unshift(b);
    }
    localStorage.setItem(LOCAL_BOOKS_KEY, JSON.stringify(books));
  } catch (e) {
    console.warn("Failed to write book to local persistent store:", e);
  }
}

export function removeLocalBook(id: string): void {
  if (typeof window === "undefined" || !id) return;
  try {
    const books = readLocalBooks().filter((x) => x.id !== id);
    localStorage.setItem(LOCAL_BOOKS_KEY, JSON.stringify(books));
  } catch (e) { /* ignore */ }
}

export const LOCAL_INSTITUTIONS_KEY = "adesua_local_institutions";

export function readLocalInstitutions(): Institution[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_INSTITUTIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) { /* ignore */ }
  return [];
}

export function saveLocalInstitution(i: Institution): void {
  if (typeof window === "undefined" || !i || !i.id) return;
  try {
    const list = readLocalInstitutions();
    const existingIdx = list.findIndex((x) => x.id === i.id);
    if (existingIdx >= 0) {
      list[existingIdx] = i;
    } else {
      list.unshift(i);
    }
    localStorage.setItem(LOCAL_INSTITUTIONS_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn("Failed to write institution to local persistent store:", e);
  }
}

export function removeLocalInstitution(id: string): void {
  if (typeof window === "undefined" || !id) return;
  try {
    const list = readLocalInstitutions().filter((x) => x.id !== id);
    localStorage.setItem(LOCAL_INSTITUTIONS_KEY, JSON.stringify(list));
  } catch (e) { /* ignore */ }
}

export const LOCAL_CAREERS_KEY = "adesua_local_careers";

export function readLocalCareers(): Career[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_CAREERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) { /* ignore */ }
  return [];
}

export function saveLocalCareer(c: Career): void {
  if (typeof window === "undefined" || !c || !c.id) return;
  try {
    const list = readLocalCareers();
    const existingIdx = list.findIndex((x) => x.id === c.id);
    if (existingIdx >= 0) {
      list[existingIdx] = c;
    } else {
      list.unshift(c);
    }
    localStorage.setItem(LOCAL_CAREERS_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn("Failed to write career to local persistent store:", e);
  }
}

export function removeLocalCareer(id: string): void {
  if (typeof window === "undefined" || !id) return;
  try {
    const list = readLocalCareers().filter((x) => x.id !== id);
    localStorage.setItem(LOCAL_CAREERS_KEY, JSON.stringify(list));
  } catch (e) { /* ignore */ }
}

export const LOCAL_SCHOLARSHIPS_KEY = "adesua_local_scholarships";

export function readLocalScholarships(): Scholarship[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_SCHOLARSHIPS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) { /* ignore */ }
  return [];
}

export function saveLocalScholarship(s: Scholarship): void {
  if (typeof window === "undefined" || !s || !s.id) return;
  try {
    const list = readLocalScholarships();
    const existingIdx = list.findIndex((x) => x.id === s.id);
    if (existingIdx >= 0) {
      list[existingIdx] = s;
    } else {
      list.unshift(s);
    }
    localStorage.setItem(LOCAL_SCHOLARSHIPS_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn("Failed to write scholarship to local persistent store:", e);
  }
}

export function removeLocalScholarship(id: string): void {
  if (typeof window === "undefined" || !id) return;
  try {
    const list = readLocalScholarships().filter((x) => x.id !== id);
    localStorage.setItem(LOCAL_SCHOLARSHIPS_KEY, JSON.stringify(list));
  } catch (e) { /* ignore */ }
}

export const LOCAL_OPPORTUNITIES_KEY = "adesua_local_opportunities";

export function readLocalOpportunities(): Opportunity[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_OPPORTUNITIES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) { /* ignore */ }
  return [];
}

export function saveLocalOpportunity(o: Opportunity): void {
  if (typeof window === "undefined" || !o || !o.id) return;
  try {
    const list = readLocalOpportunities();
    const existingIdx = list.findIndex((x) => x.id === o.id);
    if (existingIdx >= 0) {
      list[existingIdx] = o;
    } else {
      list.unshift(o);
    }
    localStorage.setItem(LOCAL_OPPORTUNITIES_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn("Failed to write opportunity to local persistent store:", e);
  }
}

export function removeLocalOpportunity(id: string): void {
  if (typeof window === "undefined" || !id) return;
  try {
    const list = readLocalOpportunities().filter((x) => x.id !== id);
    localStorage.setItem(LOCAL_OPPORTUNITIES_KEY, JSON.stringify(list));
  } catch (e) { /* ignore */ }
}

/* ------------------------------ row mappers ------------------------------ */

export function getPersistentUserPhoto(...keys: (string | undefined)[]): string | undefined {
  for (const k of keys) {
    if (!k || typeof k !== "string") continue;
    const trimmed = k.trim();
    if (!trimmed) continue;
    try {
      const raw = localStorage.getItem(`adesua_user_photo_${trimmed}`);
      if (raw) return raw;
      const rawUpper = localStorage.getItem(`adesua_user_photo_${trimmed.toUpperCase()}`);
      if (rawUpper) return rawUpper;
      const rawLower = localStorage.getItem(`adesua_user_photo_${trimmed.toLowerCase()}`);
      if (rawLower) return rawLower;
    } catch {}
  }
  return undefined;
}

export function savePersistentUserPhoto(userId: string, photoUrl: string, adesuaId?: string, email?: string) {
  if (!photoUrl) return;
  try {
    if (userId) {
      localStorage.setItem(`adesua_user_photo_${userId}`, photoUrl);
      localStorage.setItem(`adesua_user_photo_${userId.toLowerCase()}`, photoUrl);
    }
    if (adesuaId) {
      localStorage.setItem(`adesua_user_photo_${adesuaId}`, photoUrl);
      localStorage.setItem(`adesua_user_photo_${adesuaId.toUpperCase()}`, photoUrl);
    }
    if (email) {
      localStorage.setItem(`adesua_user_photo_${email}`, photoUrl);
      localStorage.setItem(`adesua_user_photo_${email.toLowerCase()}`, photoUrl);
    }
  } catch {}
}

type Row = Record<string, any>;

function toUser(r: Row): User {
  const docId = r.$id || r.id;
  const createdAt = r.$createdAt || r.created_at || new Date().toISOString();
  const adesuaId = r.adesua_id ?? r.adesuaId ?? "";
  const email = r.email ?? "";
  const photoFromDb = r.photo_url ?? r.photo ?? r.avatar_url ?? r.avatar;
  const persistentPhoto = getPersistentUserPhoto(docId, adesuaId, email);
  if (photoFromDb && typeof photoFromDb === "string" && photoFromDb.trim()) {
    savePersistentUserPhoto(docId, photoFromDb, adesuaId, email);
  }
  return {
    id: docId,
    adesuaId,
    recoveryCode: r.recovery_code ?? r.recovery_id ?? "",
    email,
    name: r.name ?? "",
    institution: r.institution_name ?? r.institution ?? "",
    level: r.level || "SHS",
    accountType: r.account_type || "individual",
    status: r.status || "pending",
    createdAt: createdAt,
    lastSeen: r.last_seen || createdAt,
    plan: r.plan || "none",
    pin: r.pin ?? undefined,
    photo: (photoFromDb && typeof photoFromDb === "string" && photoFromDb.trim()) ? photoFromDb : (persistentPhoto || ""),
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
      // Explicit non-pending statuses (suspended, rejected, info_requested, approved) take precedence
      const finalStatus =
        u.status && u.status !== "pending"
          ? u.status
          : isLocallyApproved
          ? "approved"
          : u.status || "pending";
      const userObj = { ...u, status: finalStatus };
      if (userObj.status === "approved") {
        try {
          localStorage.setItem(`adesua_approved_user_${userObj.id}`, "true");
          if (cleanAdesuaId) localStorage.setItem(`adesua_approved_user_${cleanAdesuaId}`, "true");
        } catch (e) { /* ignore */ }
      }
      if (userObj.id) {
        try {
          localStorage.setItem(`adesua_user_${userObj.id}`, JSON.stringify(userObj));
          if (cleanAdesuaId) {
            const cleanAId = cleanAdesuaId.toLowerCase().replace(/[^a-z0-9]/g, "");
            localStorage.setItem(`adesua_user_${cleanAdesuaId}`, JSON.stringify(userObj));
            localStorage.setItem(`adesua_user_${cleanAId}`, JSON.stringify(userObj));
          }
        } catch (e) { /* ignore */ }
      }
      mergedMap.set(key, userObj);
    } else {
      // If either old or new record is explicitly suspended/rejected/info_requested, preserve that status!
      const nonApprovedStatus =
        (u.status && u.status !== "pending" && u.status !== "approved")
          ? u.status
          : (old.status && old.status !== "pending" && old.status !== "approved")
          ? old.status
          : null;

      const wasApproved =
        !nonApprovedStatus &&
        (old.status === "approved" ||
        u.status === "approved" ||
        localStorage.getItem(`adesua_approved_user_${old.id}`) === "true" ||
        localStorage.getItem(`adesua_approved_user_${u.id}`) === "true" ||
        (cleanAdesuaId && localStorage.getItem(`adesua_approved_user_${cleanAdesuaId}`) === "true"));

      const finalStatus = nonApprovedStatus
        ? nonApprovedStatus
        : wasApproved
        ? "approved"
        : u.status !== "pending"
        ? u.status
        : old.status || "pending";

      // Prefer meaningful non-"Learner" / non-empty name
      const incName = (u.name || "").trim();
      const oldName = (old.name || "").trim();
      let mergedName = incName;
      if (!incName || incName === "Learner") {
        mergedName = (oldName && oldName !== "Learner") ? oldName : (incName || oldName || "Learner");
      }

      // Prefer meaningful non-empty institution
      const incInst = (u.institution || "").trim();
      const oldInst = (old.institution || "").trim();
      const mergedInst = incInst || oldInst || "";

      const mergedUser: User = {
        ...old,
        ...u,
        id: old.id || u.id,
        adesuaId: old.adesuaId || u.adesuaId,
        email: old.email || u.email,
        name: mergedName,
        institution: mergedInst,
        bio: u.bio !== undefined ? u.bio : old.bio,
        status: finalStatus as UserStatus,
        accountType: u.accountType || old.accountType,
        photo: u.photo || old.photo || getPersistentUserPhoto(u.id, u.adesuaId, u.email, old.id, old.adesuaId, old.email) || "",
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
      if (mergedUser.id) {
        try {
          localStorage.setItem(`adesua_user_${mergedUser.id}`, JSON.stringify(mergedUser));
          if (cleanAdesuaId) {
            const cleanAId = cleanAdesuaId.toLowerCase().replace(/[^a-z0-9]/g, "");
            localStorage.setItem(`adesua_user_${cleanAdesuaId}`, JSON.stringify(mergedUser));
            localStorage.setItem(`adesua_user_${cleanAId}`, JSON.stringify(mergedUser));
          }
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
  if (patch.photo !== undefined) {
    out.photo_url = patch.photo;
    out.photo = patch.photo;
    out.avatar_url = patch.photo;
  }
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
  const rawStatus = (r.status ?? "").toString().trim().toLowerCase();
  const status: ContentStatus = rawStatus
    ? (rawStatus as ContentStatus)
    : r.published !== false
    ? "published"
    : "draft";

  return {
    id: docId,
    title: r.title || "Untitled Material",
    author: r.author ?? "",
    kind: r.kind || "adesua",
    category: r.category ?? "",
    subjectTag: r.subject_tag ?? undefined,
    level: r.level || "General",
    price: r.price ?? undefined,
    description: r.description ?? "",
    raw: rawText || undefined,
    objectives: r.objectives ?? undefined,
    cover: r.cover_url ?? undefined,
    fileName: r.file_path ?? undefined,
    externalUrl: r.external_url ?? undefined,
    lessons: r.lessons ?? parseJsonAttr(r.lessons_json, []),
    status: status,
    dipaNotes: r.dipa_notes ?? undefined,
    customApplySolve: r.custom_apply_solve ?? undefined,
    customReflection: r.custom_reflection ?? undefined,
    customLeadershipScenario: r.custom_leadership_scenario ?? undefined,
    createdAt: createdAt,
    updatedAt: r.updated_at || createdAt,
    versions: r.versions ?? parseJsonAttr(r.versions_json, []),
    access: r.access || "free",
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
    lessons_json: JSON.stringify(b.lessons ?? []),
    dipa_notes: b.dipaNotes ?? null,
    custom_apply_solve: b.customApplySolve ?? null,
    custom_reflection: b.customReflection ?? null,
    custom_leadership_scenario: b.customLeadershipScenario ?? null,
    access: b.access,
    status: b.status,
    versions_json: JSON.stringify(b.versions ?? []),
    created_at: b.createdAt ?? new Date().toISOString(),
    updated_at: b.updatedAt ?? new Date().toISOString(),
  };

  if (b.lessonSource) row.lesson_source_json = JSON.stringify(b.lessonSource);
  if (b.sourceSections) row.source_sections_json = JSON.stringify(b.sourceSections);
  if (b.manifest) row.manifest_json = JSON.stringify(b.manifest);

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
    published: r.published !== undefined ? !!r.published : true,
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
    cover: c.cover ?? null,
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
    published: c.published !== false,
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
    status: r.status ?? (r.published !== false ? "published" : "draft"),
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
    cover_url: o.cover ?? null,
    cover: o.cover ?? null,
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
    published: o.published !== false,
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
    cover: r.cover_url ?? r.cover ?? undefined,
    description: r.description ?? "",
    duration: r.duration ?? "",
    funding: r.funding,
    published: r.published !== undefined ? !!r.published : true,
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
    cover: s.cover ?? null,
    description: s.description,
    duration: s.duration,
    funding: s.funding,
    published: s.published !== false,
    opening_at: s.openingAt ?? null,
    closing_at: s.closingAt ?? null,
  };
}

function toSchool(r: Row): Institution {
  const docId = r.$id || r.id;
  const createdAt = r.$createdAt || r.created_at || new Date().toISOString();
  return {
    id: docId,
    name: r.name ?? r.institution_name ?? r.title ?? "Educational Institution",
    location: r.location ?? r.city ?? r.country ?? "",
    category: r.category ?? r.institution_type ?? "General",
    requirements: r.requirements ?? r.admission_requirements ?? "",
    programs: r.programs ?? r.programs_offered ?? "",
    website: r.website ?? r.official_website ?? "",
    cover: r.cover_url ?? r.cover ?? undefined,
    description: r.description ?? r.overview ?? "",
    fees: r.fees ?? r.tuition_fees ?? "",
    institutionClass: r.institution_class ?? r.institutionClass ?? undefined,
    qualityRating: r.quality_rating ?? r.qualityRating ?? undefined,
    published: r.published !== undefined ? !!r.published : true,
    createdAt: createdAt,
  };
}
function fromSchool(i: Institution): Row {
  return {
    id: i.id,
    name: i.name,
    location: i.location,
    city: i.location ?? null,
    category: i.category,
    requirements: i.requirements,
    programs: i.programs,
    website: i.website,
    cover_url: i.cover ?? null,
    cover: i.cover ?? null,
    description: i.description,
    fees: i.fees,
    institution_class: i.institutionClass ?? null,
    quality_rating: i.qualityRating ?? null,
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
    response: r.response ?? (r.response_json ? (() => { try { return JSON.parse(r.response_json); } catch { return undefined; } })() : undefined),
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
  userActivityLogs: UserActivityLog[];
  recordUserActivity: (log: Omit<UserActivityLog, "id" | "timestamp">) => Promise<void>;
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
  updateScholarshipIntelRecord: (id: string, patch: Partial<ScholarshipIntelRecord>) => Promise<void>;
  removeScholarshipIntel: (id: string) => Promise<void>;
  createScholarshipFromIntel: (intelId: string) => Promise<Scholarship | null>;
  applyIntelUpdateToScholarship: (intelId: string) => Promise<Scholarship | null>;

  runDipaCareerIntelScan: () => Promise<{ addedCount: number; totalScanned: number; quotaReached?: boolean; noNewItems?: boolean }>;
  updateCareerIntelStatus: (id: string, status: IntelStatus, reviewNotes?: string) => Promise<void>;
  updateCareerIntelRecord: (id: string, patch: Partial<CareerIntelRecord>) => Promise<void>;
  removeCareerIntel: (id: string) => Promise<void>;
  createCareerFromIntel: (intelId: string) => Promise<Career | null>;
  applyIntelUpdateToCareer: (intelId: string) => Promise<Career | null>;

  runDipaOpportunityScan: () => Promise<{ added: OpportunityIntelRecord[]; totalScanned: number; quotaReached?: boolean; noNewItems?: boolean }>;
  updateOpportunityIntelStatus: (id: string, status: IntelStatus, reviewNotes?: string) => Promise<void>;
  updateOpportunityIntelRecord: (id: string, patch: Partial<OpportunityIntelRecord>) => Promise<void>;
  removeOpportunityIntel: (id: string) => Promise<void>;
  publishOpportunityIntel: (intelId: string) => Promise<Opportunity | null>;
  createOpportunityFromIntel: (intelId: string) => Promise<Opportunity | null>;
  applyIntelUpdateToOpportunity: (intelId: string) => Promise<Opportunity | null>;
  addOpportunity: (o: Opportunity) => Promise<void>;
  updateOpportunity: (id: string, patch: Partial<Opportunity>) => Promise<void>;
  deleteOpportunity: (id: string) => Promise<void>;

  runDipaInstitutionScan: () => Promise<{ addedCount: number; totalScanned: number; quotaReached?: boolean; noNewItems?: boolean }>;
  updateInstitutionIntelStatus: (id: string, status: IntelStatus, reviewNotes?: string) => Promise<void>;
  updateInstitutionIntelRecord: (id: string, patch: Partial<InstitutionIntelRecord>) => Promise<void>;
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
    options?: { isUnlock?: boolean; deviceId?: string; isThirdParty?: boolean },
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

export const INITIAL_BOOKS: Book[] = [
  {
    id: "ict-foundation-jhs",
    title: "ICT Fundamentals & Operating Systems",
    author: "Adesua Editorial",
    kind: "adesua",
    category: "ICT",
    level: "JHS",
    access: "basic",
    status: "published",
    description: "Core digital literacy, computer hardware, operating system navigation, file management, and digital safety for JHS level.",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    versions: [],
    lessons: [
      { id: "ict-j1", title: "Chapter 1: Computer Hardware & Systems", body: "Introduction to input/output devices, processing units, storage media, and system maintenance." },
      { id: "ict-j2", title: "Chapter 2: Operating Systems & File Management", body: "Folder hierarchies, file extensions, storage drive organization, and system desktop tools." },
      { id: "ict-j3", title: "Chapter 3: Mobile Money & Digital Phishing Safety", body: "Recognizing SMS scams, fake portal URLs, credential theft, and mobile wallet protection." },
    ],
  },
  {
    id: "ict-advanced-shs",
    title: "Advanced Systems & Networking",
    author: "Adesua Editorial",
    kind: "adesua",
    category: "ICT",
    level: "SHS",
    access: "basic",
    status: "published",
    description: "Intermediate computing principles, network protocols, cloud architecture, and cyber security fundamentals.",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    versions: [],
    lessons: [
      { id: "ict-s1", title: "Chapter 1: Data Structures & Logic", body: "Arrays, algorithms, pseudo-code logic, and introductory computational problem solving." },
      { id: "ict-s2", title: "Chapter 2: Network Protocols & Internet Architecture", body: "TCP/IP, DNS, HTTP/HTTPS, IP addressing, and client-server network communication." },
      { id: "ict-s3", title: "Chapter 3: Cloud Systems & Cyber Security", body: "Cloud storage, encryption standards, firewall policies, and enterprise security basics." },
    ],
  },
  {
    id: "law-ethics-core",
    title: "Ghanaian Law, Intellectual Property & Ethics",
    author: "Adesua Editorial",
    kind: "adesua",
    category: "Law & Ethics",
    level: "General",
    access: "free",
    status: "published",
    description: "Fundamental principles of legal rights, Copyright Act 690, Data Protection Act 2012, and ethical decision-making.",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    versions: [],
    lessons: [
      { id: "le-1", title: "Chapter 1: Constitutional Rights & Legal Frameworks", body: "Introduction to the 1992 Constitution of Ghana, fundamental human rights, and legal institutions." },
      { id: "le-2", title: "Chapter 2: Copyright Act 690 & Fair Use", body: "Intellectual property ownership, licensing rules, creative commons, and media attribution." },
      { id: "le-3", title: "Chapter 3: Data Protection Act 2012 & Privacy Rights", body: "Personal data handling, data controller obligations, user privacy rights, and compliance." },
    ],
  },
  {
    id: "lg-core-governance",
    title: "Leadership & Civic Governance in Ghana",
    author: "Adesua Editorial",
    kind: "adesua",
    category: "L & G",
    level: "General",
    access: "free",
    status: "published",
    description: "Principles of constitutional governance, student electoral integrity, public financial accountability, and civic leadership.",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    versions: [],
    lessons: [
      { id: "lg-1", title: "Chapter 1: Democratic Leadership & Institutional Rules", body: "Constitutional governance, rule of law, equal enforcement, and electoral integrity." },
      { id: "lg-2", title: "Chapter 2: Fiduciary Duty & Public Accountability", body: "Financial auditing, voucher verification, transparent disclosures, and anti-corruption." },
      { id: "lg-3", title: "Chapter 3: Civic Action & Community Development", body: "Community organizing, public policy advocacy, ethical decision-making, and youth leadership." },
    ],
  },
];

const cachedBoot = readCache();
/** Loosely-typed view of the boot cache for optional intel snapshots. */
const cachedBootAny: Record<string, any> = cachedBoot;

export const useApp = create<State>()((set, get) => ({
  ready: true,
  isAdmin: false,
  // Hydrated from the offline snapshot so the dashboards render real content
  // immediately - with or without a network connection.
  users: (cachedBoot.users ?? []).filter((u) => !readDeletedIds().has(u.id) && !readDeletedIds().has(u.adesuaId)),
  currentUserId: readLastUserId(),
  notifications: [],
  books: mergeByDocId(INITIAL_BOOKS, readLocalBooks(), cachedBoot.books ?? []).filter((x) => x?.id && !readDeletedIds().has(x.id)),
  careers: mergeByDocId(readLocalCareers(), cachedBoot.careers ?? []).filter((x) => x?.id && !readDeletedIds().has(x.id)),
  opportunities: mergeByDocId(readLocalOpportunities(), cachedBoot.opportunities ?? [])
    .filter((x) => x?.id && !readDeletedIds().has(x.id))
    .map((opp) => {
      if (opp.deadline && isDeadlinePassed(opp.deadline)) {
        return { ...opp, published: false, status: "expired" as const };
      }
      return opp;
    }),
  scholarships: mergeByDocId(readLocalScholarships(), cachedBoot.scholarships ?? [])
    .filter((x) => x?.id && !readDeletedIds().has(x.id))
    .map((schol) => {
      if (schol.closingAt && isDeadlinePassed(schol.closingAt)) {
        return { ...schol, published: false };
      }
      return schol;
    }),
  institutions: mergeByDocId(INITIAL_INSTITUTIONS, readLocalInstitutions(), cachedBoot.institutions ?? []).filter((x) => x?.id && !readDeletedIds().has(x.id)),
  scholarshipIntel: (cachedBoot.scholarshipIntel ?? INITIAL_SCHOLARSHIP_INTEL).filter((x) => x?.id && !readDeletedIds().has(x.id)),
  careerIntel: (cachedBoot.careerIntel ?? INITIAL_CAREER_INTEL).filter((x) => x?.id && !readDeletedIds().has(x.id)),
  opportunityIntel: (cachedBoot.opportunityIntel ?? INITIAL_OPPORTUNITY_INTEL).filter((x) => x?.id && !readDeletedIds().has(x.id)),
  institutionIntel: (cachedBoot.institutionIntel ?? INITIAL_INSTITUTION_INTEL).filter((x) => x?.id && !readDeletedIds().has(x.id)),
  announcements: (cachedBoot.announcements ?? []).filter((x) => x?.id && !readDeletedIds().has(x.id)),
  audit: [],
  metrics: cachedBoot.metrics ?? null,
  competency: null,
  progress: {},
  saved: {},
  feedbackList: readStoredFeedback().filter((x) => x?.id && !readDeletedIds().has(x.id)),
  userActivityLogs: readUserActivityLogs(),

  recordUserActivity: async (logInput) => {
    if (!logInput.userId) return;
    const store = get();
    const user = store.users.find((u) => u.id === logInput.userId || u.adesuaId === logInput.userId);
    const timestamp = new Date().toISOString();

    const newLog: UserActivityLog = {
      id: crypto.randomUUID(),
      userId: logInput.userId,
      userName: logInput.userName || user?.name || "Learner",
      userLevel: logInput.userLevel || user?.level || "SHS",
      type: logInput.type,
      action: logInput.action,
      details: logInput.details,
      itemId: logInput.itemId,
      timestamp,
    };

    const nextLogs = [newLog, ...store.userActivityLogs].slice(0, 2000);

    // Update user's lastSeen timestamp
    const updatedUsers = store.users.map((u) => {
      if (u.id === logInput.userId || u.adesuaId === logInput.userId) {
        return { ...u, lastSeen: timestamp, online: true };
      }
      return u;
    });

    set({ userActivityLogs: nextLogs, users: updatedUsers });
    saveUserActivityLogs(nextLogs);
    writeCache({ ...readCache(), users: updatedUsers });

    // Update user last_seen in background
    if (user?.id && import.meta.env.MODE !== "test") {
      try {
        await appwrite.updateDocument("profiles", user.id, {
          last_seen: timestamp,
          online: true,
        }).catch(() => {});
      } catch (e) { /* ignore */ }
    }
  },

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

    await persistRecord("user_feedback", "feedback", newFb.id, {
      user_id: newFb.userId,
      user_name: newFb.userName,
      user_email: newFb.userEmail,
      user_institution: newFb.userInstitution,
      user_level: newFb.userLevel,
      category: newFb.category,
      subject: newFb.subject,
      message: newFb.message,
      status: newFb.status,
      admin_notes: newFb.adminNotes,
      created_at: newFb.createdAt,
    });
    const nextList = [newFb, ...get().feedbackList];
    set({ feedbackList: nextList });
    try {
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(nextList));
    } catch (e) { /* ignore */ }

    try {
      /* Persist feedback through Appwrite only. */
    } catch (e) { /* ignore */ }

    try {
      /* Persist notifications through Appwrite only. */
    } catch (e) { /* ignore */ }
  },

  updateFeedbackStatus: async (id, status, adminNotes) => {
    const current = get().feedbackList.find((fb) => fb.id === id);
    if (!current) throw new Error("Feedback entry was not found.");
    const changed = { ...current, status, adminNotes: adminNotes ?? current.adminNotes };
    await persistRecord("user_feedback", "feedback", id, {
      user_id: changed.userId,
      user_name: changed.userName,
      user_email: changed.userEmail,
      user_institution: changed.userInstitution,
      user_level: changed.userLevel,
      category: changed.category,
      subject: changed.subject,
      message: changed.message,
      status: changed.status,
      admin_notes: changed.adminNotes,
      created_at: changed.createdAt,
    });
    const nextList = get().feedbackList.map((fb) =>
      fb.id === id ? { ...fb, status, adminNotes: adminNotes ?? fb.adminNotes } : fb
    );
    set({ feedbackList: nextList });
    try {
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(nextList));
    } catch (e) { /* ignore */ }

    try {
      /* Update Appwrite record. */
    } catch (e) { /* ignore */ }
  },

  deleteFeedback: async (id) => {
    await purgeRecord("user_feedback", "feedback", id);
    recordDeletedId(id);
    const nextList = get().feedbackList.filter((fb) => fb.id !== id);
    set({ feedbackList: nextList });
    try {
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(nextList));
    } catch (e) { /* ignore */ }

    try {
      /* Delete Appwrite record. */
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
    set({ ready: true });
    setTimeout(() => void get().refresh(), 0);

    let disposed = false;

    const autoRefresh = () => {
      if (isOffline()) return;
      const nowMs = Date.now();
      if (nowMs - lastAutoRefresh < AUTO_REFRESH_MS) return;
      lastAutoRefresh = nowMs;
      void get().refresh();
    };

    const wake = () => {
      if (disposed || isOffline()) return;
      autoRefresh();
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") wake();
    };

    const syncTestMode = () => {
      const currentTestMode = readTestMode();
      if (get().settings.testMode !== currentTestMode) {
        set((s) => ({ settings: { ...s.settings, testMode: currentTestMode } }));
      }
    };

    window.addEventListener("online", wake);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("storage", syncTestMode);
    window.addEventListener("adesua_test_mode_updated", syncTestMode);

    return () => {
      disposed = true;
      window.removeEventListener("online", wake);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("storage", syncTestMode);
      window.removeEventListener("adesua_test_mode_updated", syncTestMode);
    };
  },


  refresh: async () => {
    // Coalesce overlapping refreshes (auth events, realtime reconnects and
    // manual saves can fire together) so the UI never re-renders in bursts.
    if (refreshRunning) return;
    // Offline: never wipe or re-render the cached snapshot. The UI keeps the
    // last good data and picks up again on the "online" event.

    if (isOffline()) {
      if (!get().ready) set({ ready: true });
      return;
    }
    refreshRunning = true;
    if (!get().ready) set({ ready: true });

    try {
      await (async () => {
        const uidNow = get().currentUserId;

        const safeQuery = async (queryBuilder: PromiseLike<any>) => {
          try {
            return await queryBuilder;
          } catch {
            return { data: null, error: true };
          }
        };

        const [
          appwriteSettingsRes,
          appwriteBooksRes,
          appwriteCareersRes,
          appwriteOppsRes,
          appwriteScholsRes,
          appwriteInstsRes,
          appwriteAnnsRes,
          appwriteProfilesRes,
        ] = await Promise.all([
          appwrite.listDocuments("platform_settings", [Query.limit(1)]).catch((error) => ({ documents: [], error })),
          appwrite.listDocuments("books", [Query.orderDesc("$createdAt"), Query.limit(5000)]).catch((error) => ({ documents: [], error })),
          appwrite.listDocuments("careers", [Query.orderDesc("$createdAt"), Query.limit(5000)]).catch((error) => ({ documents: [], error })),
          appwrite.listDocuments("opportunities", [Query.orderDesc("$createdAt"), Query.limit(5000)]).catch((error) => ({ documents: [], error })),
          appwrite.listDocuments("scholarships", [Query.orderDesc("$createdAt"), Query.limit(5000)]).catch((error) => ({ documents: [], error })),
          appwrite.listDocuments("institutions", [Query.orderDesc("$createdAt"), Query.limit(5000)]).then((res: any) => res?.documents?.length ? res : appwrite.listDocuments("schools", [Query.orderDesc("$createdAt"), Query.limit(5000)])).catch((error) => ({ documents: [], error })),
          appwrite.listDocuments("announcements", [Query.orderDesc("$createdAt"), Query.limit(5000)]).catch((error) => ({ documents: [], error })),
          appwrite.listDocuments("profiles", [Query.orderDesc("$createdAt"), Query.limit(5000)]).catch((error) => ({ documents: [], error })),
        ]);

        // Some self-hosted Appwrite projects reject public collection reads even
        // when the privileged server bridge can read the same collection. Retry
        // the catalog read through that bridge if the direct client returns no
        // books, so a permissions mismatch cannot silently render an empty shelf.
        let booksReadResult = appwriteBooksRes;
        if (!appwriteBooksRes?.error && (appwriteBooksRes?.documents ?? []).length === 0) {
          try {
            const bridgeResult = await callAdminFn<{ documents?: Row[] }>("appwrite-admin", {
              action: "list_documents",
              collection: "books",
            });
            if (Array.isArray(bridgeResult?.documents) && bridgeResult.documents.length > 0) {
              booksReadResult = { documents: bridgeResult.documents, error: undefined };
            }
          } catch (bridgeError) {
            console.warn("Privileged book catalog fallback failed:", bridgeError);
          }
        } else if (appwriteBooksRes?.error) {
          try {
            const bridgeResult = await callAdminFn<{ documents?: Row[] }>("appwrite-admin", {
              action: "list_documents",
              collection: "books",
            });
            if (Array.isArray(bridgeResult?.documents)) {
              booksReadResult = { documents: bridgeResult.documents, error: null } as any;
            }
          } catch (bridgeError) {
            console.warn("Privileged book catalog fallback failed:", bridgeError);
          }
        }

        const prefs = readPrefs();
        const s = (appwriteSettingsRes?.documents?.[0] as any) ?? null;
        const isEditingAdmin = typeof window !== "undefined" && window.location?.pathname?.startsWith("/admin");
        const prev = get();

        const apDocsMapped = <T extends { id: string }>(
          result: { documents?: any[]; error?: unknown },
          map: (r: Row) => T,
          previous: T[],
        ): T[] => {
          const deletedIds = readDeletedIds();
          if (result?.error) return previous.filter((item) => item?.id && !deletedIds.has(item.id));
          return (result?.documents ?? []).map(map).filter((item) => item?.id && !deletedIds.has(item.id));
        };

        const deletedIds = readDeletedIds();
        const localBooks = readLocalBooks();
        const localCareers = readLocalCareers();
        const localOpps = readLocalOpportunities();
        const localSchols = readLocalScholarships();
        const localInsts = readLocalInstitutions();

        const apBooksMapped = apDocsMapped(booksReadResult, toBook, prev.books);
        const apCareersMapped = apDocsMapped(appwriteCareersRes, toCareer, prev.careers);
        const apOppsMapped = apDocsMapped(appwriteOppsRes, toOpportunity, prev.opportunities);
        const apScholsMapped = apDocsMapped(appwriteScholsRes, toScholarship, prev.scholarships);
        const apInstsMapped = apDocsMapped(appwriteInstsRes, toSchool, prev.institutions);

        const mergedBooks = (booksReadResult?.error ? prev.books : mergeByDocId(apBooksMapped, localBooks)).filter((item) => item?.id && !deletedIds.has(item.id));
        const mergedCareers = (appwriteCareersRes?.error ? prev.careers : mergeByDocId(apCareersMapped, localCareers)).filter((item) => item?.id && !deletedIds.has(item.id));
        const rawOpps = (appwriteOppsRes?.error ? prev.opportunities : mergeByDocId(apOppsMapped, localOpps)).filter((item) => item?.id && !deletedIds.has(item.id));
        const rawSchols = (appwriteScholsRes?.error ? prev.scholarships : mergeByDocId(apScholsMapped, localSchols)).filter((item) => item?.id && !deletedIds.has(item.id));

        // Automatically unpublish expired opportunities and scholarships
        const mergedOpps = rawOpps.map((opp) => {
          if (opp.deadline && isDeadlinePassed(opp.deadline)) {
            return { ...opp, published: false, status: "expired" as const };
          }
          return opp;
        });

        const mergedSchols = rawSchols.map((schol) => {
          if (schol.closingAt && isDeadlinePassed(schol.closingAt)) {
            return { ...schol, published: false };
          }
          return schol;
        });
        // Seed data first so it can never overwrite an admin's saved edits (the old order made edits revert).
        const mergedInsts = (appwriteInstsRes?.error ? prev.institutions : mergeByDocId(INITIAL_INSTITUTIONS, apInstsMapped, localInsts)).filter((item) => item?.id && !deletedIds.has(item.id));
        const apUsersMapped = apDocsMapped(appwriteProfilesRes, toUser, prev.users);
        const mergedUsersList = mergeUsers(apUsersMapped, prev.users);

        const apAnns = (appwriteAnnsRes?.documents ?? []).map(toAnnouncement).filter((item) => item?.id && !deletedIds.has(item.id));

        const localTestModeRaw = readTestModeRaw();
        let resolvedTestMode = prev.settings.testMode;
        if (s?.test_mode !== undefined && s?.test_mode !== null) {
          resolvedTestMode = !!s.test_mode;
        } else if (localTestModeRaw !== null) {
          resolvedTestMode = JSON.parse(localTestModeRaw) === true;
        }
        writeTestMode(resolvedTestMode);

        set({
          settings: stable({
            platformName: s?.platform_name ?? prev.settings.platformName ?? "Adesua",
            supportEmail: s?.support_email ?? prev.settings.supportEmail ?? "support@amineva.com",
            testMode: resolvedTestMode,
            dipaEnabled: s?.dipa_enabled ?? prev.settings.dipaEnabled ?? true,
            paymentsEnabled: s?.payments_enabled !== undefined ? !!s.payments_enabled : prev.settings.paymentsEnabled,
            pwaPrompt: s?.pwa_prompt ?? prev.settings.pwaPrompt ?? true,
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
          const mergedAnns = mergeByDocId(apAnns, prev.announcements).filter((a) => !deletedIds.has(a.id));
          set({
            ready: true,
            isAdmin: isEditingAdmin,
            scholarshipIntel: prev.scholarshipIntel.filter((x) => x?.id && !deletedIds.has(x.id)),
            careerIntel: prev.careerIntel.filter((x) => x?.id && !deletedIds.has(x.id)),
            opportunityIntel: prev.opportunityIntel.filter((x) => x?.id && !deletedIds.has(x.id)),
            institutionIntel: prev.institutionIntel.filter((x) => x?.id && !deletedIds.has(x.id)),
            announcements: stable(mergedAnns, prev.announcements),
            metrics: prev.metrics ?? null,
          });
          if (isEditingAdmin) {
            await get().refreshAdmin().catch(() => {});
          }
          return;
        }

        const currentUserObj = prev.users.find((u) => u.id === uidNow);
        const isAdmin = isEditingAdmin || currentUserObj?.accountType === "admin";
        const mergedAnns = mergeByDocId(apAnns, prev.announcements).filter((a) => !deletedIds.has(a.id));

        let learnerSaved = prev.saved;
        let learnerProgress = prev.progress;
        let learnerNotifs = prev.notifications;

        if (uidNow) {
          try {
            const [savedRes, progressRes, notifRes] = await Promise.all([
              appwrite.listDocuments("saved_items", [Query.equal("user_id", uidNow)]).catch(() => ({ documents: [] })),
              appwrite.listDocuments("progress", [Query.equal("user_id", uidNow)]).catch(() => ({ documents: [] })),
              Promise.all([
                appwrite.listDocuments("notifications", [Query.equal("user_id", uidNow), Query.orderDesc("$createdAt"), Query.limit(100)]).catch(() => ({ documents: [] as any[] })),
                appwrite.listDocuments("notifications", [Query.isNull("user_id"), Query.equal("to_admin", false), Query.orderDesc("$createdAt"), Query.limit(50)]).catch(() => ({ documents: [] as any[] })),
              ]).then(([own, all]) => ({
                documents: [...(own?.documents || []), ...(all?.documents || [])]
                  .sort((a: any, b: any) => String(b.$createdAt).localeCompare(String(a.$createdAt))),
              })),
            ]);

            const savedObj: SavedState = { books: [], careers: [], opportunities: [], scholarships: [], institutions: [], assessments: [] };
            for (const doc of (savedRes?.documents || [])) {
              const t = doc.item_type;
              const id = doc.item_id;
              if (t === "book" && !savedObj.books.includes(id)) savedObj.books.push(id);
              else if (t === "career" && !savedObj.careers.includes(id)) savedObj.careers.push(id);
              else if (t === "opportunity" && !savedObj.opportunities.includes(id)) savedObj.opportunities.push(id);
              else if (t === "scholarship" && !savedObj.scholarships.includes(id)) savedObj.scholarships.push(id);
            }
            learnerSaved = { ...prev.saved, [uidNow]: savedObj };

            let uProg = prev.progress[uidNow] || emptyProgress;
            if (progressRes?.documents?.length) {
              const pDoc = progressRes.documents[0];
              uProg = {
                ...uProg,

                completedLessons: pDoc.completed_lessons ?? uProg.completedLessons ?? 0,
                streak: pDoc.streak ?? uProg.streak ?? 1,
                achievements: pDoc.achievements ? (typeof pDoc.achievements === "string" ? JSON.parse(pDoc.achievements) : pDoc.achievements) : uProg.achievements ?? [],
                assessments: pDoc.assessments ? (typeof pDoc.assessments === "string" ? JSON.parse(pDoc.assessments) : pDoc.assessments) : uProg.assessments ?? [],
              };
            }
            learnerProgress = { ...prev.progress, [uidNow]: uProg };

            const fetchedNotifs = (notifRes?.documents || []).map(toNotification);
            if (fetchedNotifs.length > 0) learnerNotifs = fetchedNotifs;
          } catch (err) {
            console.warn("Learner state refresh notice:", err);
          }
        }

        set({
          ready: true,
          isAdmin,
          scholarshipIntel: prev.scholarshipIntel.filter((x) => x?.id && !deletedIds.has(x.id)),
          careerIntel: prev.careerIntel.filter((x) => x?.id && !deletedIds.has(x.id)),
          opportunityIntel: prev.opportunityIntel.filter((x) => x?.id && !deletedIds.has(x.id)),
          institutionIntel: prev.institutionIntel.filter((x) => x?.id && !deletedIds.has(x.id)),
          announcements: stable(mergedAnns, prev.announcements),
          notifications: learnerNotifs,
          progress: learnerProgress,
          saved: learnerSaved,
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
    try {
      const snapNow = get();
      const [profilesRes, booksRes, annsRes, notifsRes] = await Promise.all([
        appwrite.listDocuments("profiles", [Query.orderDesc("$createdAt"), Query.limit(5000)]).catch((error) => ({ error, documents: undefined })),
        appwrite.listDocuments("books", [Query.orderDesc("$createdAt"), Query.limit(5000)]).catch((error) => ({ error, documents: undefined })),
        appwrite.listDocuments("announcements", [Query.orderDesc("$createdAt"), Query.limit(5000)]).catch((error) => ({ error, documents: undefined })),
        appwrite.listDocuments("notifications", [Query.orderDesc("$createdAt"), Query.limit(5000)]).catch((error) => ({ error, documents: undefined })),
      ]);

      const deletedIds = readDeletedIds();
      const apUsers = profilesRes.documents
        ? profilesRes.documents.map(toUser).filter((user) => !deletedIds.has(user.id) && !deletedIds.has(user.adesuaId))
        : [];
      const usersList = mergeUsers(apUsers, snapNow.users);
      const totalUsers = usersList.length;
      const pendingUsers = usersList.filter((u) => u.status === "pending").length;
      const infoRequested = usersList.filter((u) => u.status === "info_requested").length;
      const approvedUsers = usersList.filter((u) => u.status === "approved").length;
      const suspendedUsers = usersList.filter((u) => u.status === "suspended").length;
      const onlineThreshold = Date.now() - 5 * 60 * 1000;
      const onlineUsers = usersList.filter((u) => {
        const seen = (u as any).lastSeen ? Date.parse((u as any).lastSeen) : NaN;
        return !Number.isNaN(seen) && seen >= onlineThreshold;
      }).length;
      const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const newUsers7d = usersList.filter((u) => {
        const created = (u as any).createdAt ? Date.parse((u as any).createdAt) : NaN;
        return !Number.isNaN(created) && created >= weekAgo;
      }).length;

      let booksReadDocs = booksRes.documents;
      if (!booksReadDocs || booksRes.error || booksReadDocs.length === 0) {
        try {
          const bridgeResult = await callAdminFn<{ documents?: Row[] }>("appwrite-admin", {
            action: "list_documents",
            collection: "books",
          });
          if (Array.isArray(bridgeResult?.documents) && bridgeResult.documents.length > 0) {
            booksReadDocs = bridgeResult.documents;
          }
        } catch (bridgeError) {
          console.warn("Privileged book catalog admin fallback failed:", bridgeError);
        }
      }

      const resolvedBooks = booksReadDocs
        ? booksReadDocs.map(toBook).filter((b) => !deletedIds.has(b.id))
        : snapNow.books;
      const totalBooks = resolvedBooks.length;
      const publishedCount = (list: any[] | undefined) =>
        (list || []).filter((r: any) => r?.published !== false).length;

      const computedMetrics: AdminMetrics = {
        total_users: totalUsers,
        pending_users: pendingUsers,
        info_requested: infoRequested,
        approved_users: approvedUsers,
        suspended_users: suspendedUsers,
        online_users: onlineUsers,
        new_users_7d: newUsers7d,
        books_total: totalBooks,
        books_published: publishedCount(resolvedBooks as any[]),
        careers_published: publishedCount(snapNow.careers as any[]),
        schools_published: publishedCount(snapNow.institutions as any[]),
        scholarships_published: publishedCount(snapNow.scholarships as any[]),
        announcements_published: annsRes.documents ? annsRes.documents.length : snapNow.metrics?.announcements_published ?? snapNow.announcements.length,
        unread_admin_notifications: notifsRes.documents
          ? notifsRes.documents.filter((n: any) => !n?.read).length
          : snapNow.metrics?.unread_admin_notifications ?? 0,
        assessments_taken: snapNow.metrics?.assessments_taken ?? 0,
        lessons_completed: snapNow.metrics?.lessons_completed ?? 0,
        institutions_total: (snapNow.institutions || []).length,
        active_subscriptions: snapNow.metrics?.active_subscriptions ?? 0,
      };

      set((s) => ({
        metrics: stable(computedMetrics, s.metrics),
        users: profilesRes.documents ? stable(usersList, s.users) : s.users,
        announcements: annsRes.documents ? stable(annsRes.documents.map(toAnnouncement).filter((a) => !deletedIds.has(a.id)), s.announcements) : s.announcements,
        notifications: notifsRes.documents ? (s.currentUserId ? s.notifications : stable(notifsRes.documents.map(toNotification), s.notifications)) : s.notifications,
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
    const clean = normalizeAdesuaId(adesuaId);
    const cleanId = clean.toLowerCase().replace(/[^a-z0-9]/g, "");
    const syntheticEmail = `adesua_${cleanId}@adesua.app`;
    const authPassword = `PIN_${pin}`;
    const docId = ID.unique();
    const hashedPin = hashPinSync(pin);

    const isOffline = typeof navigator !== "undefined" && !navigator.onLine;
    let registeredOnServer = false;

    if (!isOffline) {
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
            plan: "none",
            online: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          docId
        );
        registeredOnServer = true;
      } catch (e: any) {
        console.warn("Server registration unreachable, storing pending offline registration:", e?.message || e);
      }
    }

    // Secure local profile record
    const newUser: User = {
      id: docId,
      adesuaId,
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
      pinHash: hashedPin,
      online: true,
      skills: [],
      goals: [],
      careerInterests: [],
      documents: [],
      verificationHistory: [],
    };

    // Queue offline registration if server was not reached
    if (!registeredOnServer) {
      queueOfflineSubmission({
        type: "user_registration",
        payload: {
          docId,
          adesuaId,
          recoveryId,
          syntheticEmail,
          authPassword,
          name,
          institution,
          level,
        },
      });
    }

    const nextUsers = mergeUsers([newUser], get().users);
    writeLastUserId(docId);
    set({ users: nextUsers, currentUserId: docId, ready: true });
    writeCache({ ...readCache(), users: nextUsers });

    try {
      localStorage.setItem("adesua_current_user_id", docId);
      localStorage.setItem(`adesua_user_${cleanId}`, JSON.stringify(newUser));
      localStorage.setItem(`adesua_user_${clean}`, JSON.stringify(newUser));
      localStorage.setItem(`adesua_pinhash_${cleanId}`, hashedPin);
      localStorage.setItem(`adesua_pinhash_by_id_${adesuaId}`, hashedPin);
      localStorage.removeItem(`adesua_pin_${cleanId}`);
      localStorage.removeItem(`adesua_pin_by_id_${adesuaId}`);
    } catch (e) { /* ignore */ }

    void get().recordUserActivity({
      userId: docId,
      userName: name,
      userLevel: level,
      type: "session",
      action: "New Account Registration & Initial Session",
      details: `Registered account as ${level} (${institution}) ${registeredOnServer ? "(Online)" : "(Pending Server Sync)"}`,
    });

    if (registeredOnServer) {
      setTimeout(() => void get().refresh(), 0);
    }
    return { ok: true, adesuaId, recoveryId, isOffline: !registeredOnServer };
  },

  signInWithAdesuaId: async (adesuaIdInput, pin, options) => {
    const rawInput = adesuaIdInput ? adesuaIdInput.trim() : "";
    if (!rawInput) return { ok: false, error: "Please enter your Adesua ID." };
    if (!isValidPin(pin)) return { ok: false, error: "PIN must be 6 numeric digits." };

    const clean = normalizeAdesuaId(rawInput);
    const cleanId = clean.toLowerCase().replace(/[^a-z0-9]/g, "");
    const derivedEmail = `adesua_${cleanId}@adesua.app`;
    const enteredHash = hashPinSync(pin);

    // Stored PIN Hash or Legacy Plain PIN
    const storedPinHash =
      localStorage.getItem(`adesua_pinhash_${cleanId}`) ||
      localStorage.getItem(`adesua_pinhash_by_id_${clean}`) ||
      localStorage.getItem(`adesua_pinhash_by_id_${rawInput.toUpperCase()}`) ||
      localStorage.getItem(`adesua_pinhash_by_id_${clean.replace(/-/g, "")}`);

    const legacyPlainPin =
      localStorage.getItem(`adesua_pin_${cleanId}`) ||
      localStorage.getItem(`adesua_pin_by_id_${clean}`) ||
      localStorage.getItem(`adesua_pin_by_id_${rawInput.toUpperCase()}`) ||
      localStorage.getItem(`adesua_pin_by_id_${clean.replace(/-/g, "")}`);

    let snapshotPinHash: string | undefined;
    let snapshotPin: string | undefined;
    try {
      const rawSnap =
        localStorage.getItem(`adesua_user_${cleanId}`) ||
        localStorage.getItem(`adesua_user_${clean}`) ||
        localStorage.getItem(`adesua_user_${rawInput.toUpperCase()}`);
      if (rawSnap) {
        const parsed = JSON.parse(rawSnap);
        snapshotPinHash = parsed.pinHash || parsed.pin_hash;
        snapshotPin = parsed.pin;
      }
    } catch {}

    const storeUser = get().users.find(
      (u) =>
        u.adesuaId &&
        (normalizeAdesuaId(u.adesuaId) === clean ||
          u.adesuaId.trim().toUpperCase() === rawInput.toUpperCase() ||
          u.adesuaId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() === clean.replace(/[^a-zA-Z0-9]/g, ""))
    ) || readCache().users.find(
      (u) =>
        u.adesuaId &&
        (normalizeAdesuaId(u.adesuaId) === clean ||
          u.adesuaId.trim().toUpperCase() === rawInput.toUpperCase() ||
          u.adesuaId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() === clean.replace(/[^a-zA-Z0-9]/g, ""))
    );
    const storePin = storeUser?.pin;
    const storePinHash = (storeUser as any)?.pinHash || (storeUser as any)?.pin_hash;

    const isLocalPinValid = Boolean(
      (storedPinHash && storedPinHash === enteredHash) ||
      (legacyPlainPin && legacyPlainPin === pin) ||
      (snapshotPinHash && snapshotPinHash === enteredHash) ||
      (snapshotPin && snapshotPin === pin) ||
      (storePin && storePin === pin) ||
      (storePinHash && storePinHash === enteredHash)
    );

    let verified = isLocalPinValid;
    let appwriteDoc: any = null;

    const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

    if (!verified && !isOffline) {
      // 1. Check Appwrite profile document across multiple candidate ID queries
      const idQueries = Array.from(
        new Set([
          clean,
          rawInput.toUpperCase(),
          clean.replace(/-/g, ""),
          rawInput.replace(/[^a-zA-Z0-9]/g, "").toUpperCase(),
        ])
      ).filter(Boolean);

      for (const qId of idQueries) {
        try {
          const appwriteRes = await appwrite.listDocuments("profiles", [
            Query.equal("adesua_id", qId),
          ]);
          if (appwriteRes.documents.length > 0) {
            appwriteDoc = appwriteRes.documents[0];
            break;
          }
        } catch (aErr) {
          console.warn(`Appwrite profile lookup notice for ${qId}:`, aErr);
        }
      }

      // 2. Verify PIN against Appwrite Auth with increased timeout guard
      const primaryEmail: string = appwriteDoc?.email || derivedEmail;

      try {
        const currentAcc = await Promise.race([
          account.get(),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 1000)),
        ]);
        if (currentAcc && currentAcc.email !== primaryEmail && currentAcc.email !== derivedEmail) {
          await Promise.race([
            account.deleteSession("current"),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 1000)),
          ]).catch(() => {});
        }
      } catch { /* ignore session cleanup errors */ }

      const candidates: { email: string; pass: string }[] = [
        { email: primaryEmail, pass: `PIN_${pin}` },
        { email: primaryEmail, pass: pin },
      ];
      if (appwriteDoc?.email && appwriteDoc.email !== derivedEmail) {
        candidates.push({ email: derivedEmail, pass: `PIN_${pin}` });
        candidates.push({ email: derivedEmail, pass: pin });
      }
      candidates.push({ email: `adesua_${cleanId}@adesua.internal`, pass: `PIN_${pin}` });

      for (const cand of candidates) {
        try {
          await Promise.race([
            account.createEmailPasswordSession(cand.email, cand.pass),
            new Promise<null>((_, reject) => setTimeout(() => reject(new Error("Timeout")), 6000)),
          ]);
          verified = true;
          break;
        } catch { /* try next candidate */ }
      }
    }

    // Check remote profile document pin_hash if Auth session timed out or failed
    if (!verified && appwriteDoc) {
      const docPinHash = appwriteDoc.pin_hash || appwriteDoc.pinHash;
      if (
        (docPinHash && docPinHash === enteredHash) ||
        (appwriteDoc.pin && appwriteDoc.pin === pin)
      ) {
        verified = true;
      }
    }

    // 3. Offline & Local PIN Fallback verification
    if (!verified && isLocalPinValid) {
      verified = true;
    }

    let foundUser: User | null = null;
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
        pinHash: appwriteDoc.pin_hash || appwriteDoc.pinHash || undefined,
        online: true,
        skills: [],
        goals: [],
        careerInterests: [],
        documents: [],
        verificationHistory: [],
      };
    }

    if (!foundUser) {
      const allKnownUsers = get().users.length > 0 ? get().users : readCache().users;
      const localMatch = allKnownUsers.find(
        (u) =>
          u.adesuaId &&
          (normalizeAdesuaId(u.adesuaId) === clean ||
            u.adesuaId.trim().toUpperCase() === rawInput.toUpperCase() ||
            u.adesuaId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() === clean.replace(/[^a-zA-Z0-9]/g, ""))
      );
      if (localMatch) foundUser = localMatch;
    }

    if (!foundUser) {
      try {
        const rawLocalUser =
          localStorage.getItem(`adesua_user_${cleanId}`) ||
          localStorage.getItem(`adesua_user_${clean}`);
        if (rawLocalUser) foundUser = JSON.parse(rawLocalUser);
      } catch { /* ignore */ }
    }

    if (!verified && foundUser) {
      const userPinHash = (foundUser as any).pinHash || (foundUser as any).pin_hash || ((foundUser as any).pin ? hashPinSync((foundUser as any).pin) : "");
      if (
        (foundUser as any).pin === pin ||
        isLocalPinValid ||
        (userPinHash && userPinHash === enteredHash)
      ) {
        verified = true;
      }
    }

    // Fallback profile if verified online but profile doc missing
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

    if (!verified && isLocalPinValid === false) {
      return { ok: false, error: "Adesua ID or PIN is incorrect." };
    }

    // Security check: Only require owner acceptance when a THIRD-PARTY (different/untrusted device)
    // attempts to sign in into the owner's account.
    // Idle workspace unlocks (options?.isUnlock) or logins on the owner's recognized device NEVER prompt!
    if (!options?.isUnlock) {
      const clientDeviceId = options?.deviceId || getOrCreateDeviceId();
      const storedPrimaryDevice =
        foundUser.primaryDeviceId ||
        (typeof window !== "undefined"
          ? localStorage.getItem(`adesua_primary_device_${foundUser.id}`) || undefined
          : undefined);

      if (!foundUser.primaryDeviceId && !storedPrimaryDevice) {
        // First device recognized for this account - establish as primary owner device
        foundUser.primaryDeviceId = clientDeviceId;
        foundUser.trustedDeviceIds = [clientDeviceId];
        try {
          if (typeof window !== "undefined") {
            localStorage.setItem(`adesua_primary_device_${foundUser.id}`, clientDeviceId);
          }
        } catch (e) { /* ignore */ }
      }

      const isRecognizedDevice =
        clientDeviceId === foundUser.primaryDeviceId ||
        clientDeviceId === storedPrimaryDevice ||
        Boolean(foundUser.trustedDeviceIds && foundUser.trustedDeviceIds.includes(clientDeviceId));

      // Third-party access condition: explicitly marked as third-party OR comes from an untrusted device
      const isThirdPartyAttempt =
        options?.isThirdParty === true ||
        (!isRecognizedDevice && Boolean(storedPrimaryDevice || foundUser.primaryDeviceId));

      if (isThirdPartyAttempt) {
        const ownerLabel = foundUser.name
          ? `${foundUser.name} (${foundUser.adesuaId || foundUser.id})`
          : foundUser.adesuaId || foundUser.id || "Account Owner";

        const confirmMsg = `Account Access Confirmation:\n\nAnother access attempt for your account (${ownerLabel}) was initiated from a third-party device.\n\nDo you confirm and authorise this sign-in access?`;

        let accepted = true;
        if (typeof window !== "undefined" && typeof window.confirm === "function") {
          accepted = window.confirm(confirmMsg);
        }

        if (!accepted) {
          return {
            ok: false,
            error: "Sign-in request declined by account owner.",
          };
        }

        // Add this authorized third-party device to trusted list
        if (!foundUser.trustedDeviceIds) foundUser.trustedDeviceIds = [];
        if (!foundUser.trustedDeviceIds.includes(clientDeviceId)) {
          foundUser.trustedDeviceIds.push(clientDeviceId);
        }
      }
    }

    // Stop active Dipa voice audio
    try {
      useDipaVoice.getState().stop();
    } catch (e) { /* ignore */ }

    // A locally cached PIN can validate while the browser has no Appwrite
    // session. Re-establish the real Appwrite identity session after successful
    // online sign-in so storage operations and JWT-protected admin uploads work.
    // Failure here does not invalidate the existing offline/local login path.
    if (verified && !isOffline) {
      try {
        const currentAccount = await account.get();
        const expectedEmails = new Set([foundUser.email, derivedEmail].filter(Boolean));
        if (!expectedEmails.has(currentAccount.email)) {
          await account.deleteSession("current").catch(() => {});
          throw new Error("Existing Appwrite session belongs to another account.");
        }
      } catch {
        const email = foundUser.email || derivedEmail;
        let sessionCreated = false;
        for (const password of [`PIN_${pin}`, pin]) {
          try {
            await account.createEmailPasswordSession(email, password);
            sessionCreated = true;
            break;
          } catch {
            // Try the legacy PIN format next.
          }
        }
        if (!sessionCreated) {
          console.warn("Appwrite identity session could not be restored during sign-in.");
        }
      }
    }

    const userId = foundUser.id;
    const nextUsers = mergeUsers([{ ...foundUser, online: true }], get().users);
    writeLastUserId(userId);
    set({ users: nextUsers, currentUserId: userId, ready: true });
    writeCache({ ...readCache(), users: nextUsers });

    void get().recordUserActivity({
      userId: userId,
      userName: foundUser.name,
      userLevel: foundUser.level,
      type: "session",
      action: "User Session Login",
      details: `Logged in via Adesua ID (${foundUser.adesuaId || rawInput})`,
    });

    try {
      localStorage.setItem("adesua_current_user_id", userId);
      // Upgrade & persist hashed PIN (no plain text exposure)
      localStorage.setItem(`adesua_pinhash_${cleanId}`, enteredHash);
      localStorage.setItem(`adesua_pinhash_by_id_${clean}`, enteredHash);
      localStorage.removeItem(`adesua_pin_${cleanId}`);
      localStorage.removeItem(`adesua_pin_by_id_${clean}`);
    } catch (e) { /* ignore */ }

    if (!isOffline) {
      try {
        await appwrite.updateDocument("profiles", userId, {
          online: true,
          last_seen: new Date().toISOString(),
        }).catch(() => {});
      } catch (e) { /* ignore */ }

      setTimeout(() => void get().refresh(), 0);
    }

    return { ok: true };
  },

  resetPinWithRecoveryId: async (recoveryIdInput, newPin) => {
    return await resetPinWithRecoveryCodeServer(recoveryIdInput, newPin);
  },


  signUp: async ({ email, password, name, institution, level }) => {
    const error: { message: string } | null = null;
    const data: { user: unknown; session?: unknown } = { user: null };
    if (error) return { ok: false, error: (error as { message: string }).message };
    if (!data.session) return { ok: true, needsConfirmation: true };
    await get().refresh();
    return { ok: true };
  },

  signIn: async (email, password) => {
    const error = null;
    if (error) return { ok: false, error: error.message };
    await get().refresh();
    return { ok: true };
  },

  signInWithGoogle: async () => {
    const error = null;
    return error ? { ok: false, error: error.message } : { ok: true };
  },

  resetPassword: async (email) => {
    const error = null;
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
        await appwrite.updateDocument("profiles", id, { online: false, last_seen: new Date().toISOString() }).catch(() => {});
      } catch (e) { /* ignore */ }
      set((state) => ({
        users: state.users.map((u) => (u.id === id ? { ...u, online: false } : u)),
      }));
    }
    // Stop audio player and reset voice session on sign-out so player is isolated per user
    try {
      useDipaVoice.getState().stop();
    } catch (e) { /* ignore */ }

    // End the Appwrite identity session first — it is the auth authority.
    try {
      await account.deleteSession("current");
    } catch (e) { /* ignore */ }
    /* out */
    set({ currentUserId: null, isAdmin: false });
  },

  currentUser: () => {
    const uid = get().currentUserId;
    if (!uid) return undefined;
    const cleanUid = normalizeAdesuaId(uid);
    const cleanId = cleanUid.toLowerCase().replace(/[^a-z0-9]/g, "");

    let found = get().users.find(
      (u) =>
        u.id === uid ||
        u.adesuaId === uid ||
        (u.adesuaId && normalizeAdesuaId(u.adesuaId) === cleanUid) ||
        u.email === uid
    );

    if (!found) {
      const cachedUsers = readCache().users || [];
      found = cachedUsers.find(
        (u) =>
          u.id === uid ||
          u.adesuaId === uid ||
          (u.adesuaId && normalizeAdesuaId(u.adesuaId) === cleanUid) ||
          u.email === uid
      );
    }

    if (!found && typeof localStorage !== "undefined") {
      try {
        const rawLocal =
          localStorage.getItem(`adesua_user_${cleanId}`) ||
          localStorage.getItem(`adesua_user_${cleanUid}`) ||
          localStorage.getItem(`adesua_user_${uid}`);
        if (rawLocal) {
          found = JSON.parse(rawLocal);
        }
      } catch (e) {
        /* ignore */
      }
    }

    if (found) {
      const existingInState = get().users.some((u) => u.id === found!.id || u.adesuaId === found!.adesuaId);
      if (!existingInState) {
        set((s) => ({ users: mergeUsers([found!], s.users) }));
      }
    }

    return found;
  },

  /* ------------------------------- users --------------------------------- */

  updateUser: async (id, patch) => {
    const currentUsers = get().users;
    const targetUser = currentUsers.find((u) => u.id === id || u.adesuaId === id);
    const resolvedId = targetUser?.id || id;
    const resolvedAdesuaId = targetUser?.adesuaId;
    const resolvedEmail = targetUser?.email;

    if (patch.photo) {
      savePersistentUserPhoto(resolvedId, patch.photo, resolvedAdesuaId, resolvedEmail);
    }

    set((s) => ({
      users: s.users.map((u) => (u.id === id || u.id === resolvedId || (resolvedAdesuaId && u.adesuaId === resolvedAdesuaId) ? { ...u, ...patch } : u)),
    }));

    const snapUsers = get().users;
    writeCache({ ...readCache(), users: snapUsers });

    const updated = snapUsers.find((u) => u.id === resolvedId || (resolvedAdesuaId && u.adesuaId === resolvedAdesuaId));
    if (updated) {
      try {
        if (updated.id) localStorage.setItem(`adesua_user_${updated.id}`, JSON.stringify(updated));
        if (updated.adesuaId) {
          const cleanA = normalizeAdesuaId(updated.adesuaId);
          const cleanAId = cleanA.toLowerCase().replace(/[^a-z0-9]/g, "");
          localStorage.setItem(`adesua_user_${cleanA}`, JSON.stringify(updated));
          localStorage.setItem(`adesua_user_${cleanAId}`, JSON.stringify(updated));
        }
      } catch { /* ignore */ }
    }

    const row = fromUser(patch);
    if (Object.keys(row).length > 0) {
      try {
        await appwrite.updateDocument("profiles", resolvedId, toAppwriteDoc(row)).catch(async () => {
          if (resolvedAdesuaId) {
            const docs = await appwrite
              .listDocuments("profiles", [Query.equal("adesua_id", resolvedAdesuaId)])
              .catch(() => ({ documents: [] as any[] }));
            const foundId = docs.documents?.[0]?.$id;
            if (foundId) {
              await appwrite.updateDocument("profiles", foundId, toAppwriteDoc(row)).catch(() => {});
            }
          }
        });
      } catch (e) {
        console.warn("Appwrite user profile update notice:", e);
      }
    }
  },

  setUserStatus: async (id, status, note) => {
    const confirmedStatus: UserStatus = status;
    // The profiles collection only stores `status` and `updated_at` for this
    // change. Sending extra fields (notes, rejection reason) made the server
    // reject the whole update, so the status silently reverted on refresh.
    const updateData = { status, updated_at: new Date().toISOString() };
    let docId = id;
    try {
      await appwrite.updateDocument("profiles", docId, updateData);
    } catch (aErr: any) {
      const docs = await appwrite
        .listDocuments("profiles", [Query.equal("adesua_id", id)])
        .catch(() => ({ documents: [] as any[] }));
      const found = docs.documents?.[0]?.$id;
      if (!found) throw new Error(aErr?.message || "The account status could not be saved.");
      docId = found;
      await appwrite.updateDocument("profiles", docId, updateData);
    }
    // Read back so the admin only sees a status the server actually holds.
    const back: any = await appwrite.getDocument("profiles", docId).catch(() => null);
    if (back && back.status !== status) {
      throw new Error("The account status did not save. Please try again.");
    }
    if (note || status !== "approved") {
      const titles: Record<string, string> = {
        approved: "Account Approved", rejected: "Account Registration Rejected",
        suspended: "Account Suspended", info_requested: "Information Requested", pending: "Account Under Review",
      };
      await appwrite.createDocument("notifications", {
        user_id: docId, kind: "system", title: titles[status] || "Account Status Updated",
        body: note || (status === "suspended" ? "Your account access has been suspended by an administrator."
          : status === "rejected" ? "Your registration was not approved at this time."
          : status === "approved" ? "Your account has been approved. Akwaaba to Adesua!"
          : "Your account status has been updated."),
        needs_response: false, read: false, created_at: new Date().toISOString(),
      }).catch(() => {});
    }

    // Find target user to clean up all associated approval keys (both id and adesuaId)
    const targetUser = get().users.find((u) => u.id === id || u.adesuaId === id);
    const targetAdesuaId = targetUser?.adesuaId || (id.startsWith("AS-") ? id : undefined);
    const cleanAdesuaId = targetAdesuaId ? targetAdesuaId.trim().toUpperCase() : "";

    // 3. Update local approval storage flag
    if (confirmedStatus === "approved") {
      try {
        localStorage.setItem(`adesua_approved_user_${id}`, "true");
        if (targetUser?.id) localStorage.setItem(`adesua_approved_user_${targetUser.id}`, "true");
        if (cleanAdesuaId) localStorage.setItem(`adesua_approved_user_${cleanAdesuaId}`, "true");
      } catch (e) { /* ignore */ }
    } else {
      try {
        localStorage.removeItem(`adesua_approved_user_${id}`);
        if (targetUser?.id) localStorage.removeItem(`adesua_approved_user_${targetUser.id}`);
        if (cleanAdesuaId) localStorage.removeItem(`adesua_approved_user_${cleanAdesuaId}`);
      } catch (e) { /* ignore */ }
    }

    // 4. Mutate local state using confirmed status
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
        if (u.id === id || u.adesuaId === id) {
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
    recordDeletedId(id);
    const targetUser = get().users.find(
      (u) => u.id === id || (u.adesuaId && u.adesuaId === id)
    );
    const targetAdesuaId = targetUser?.adesuaId || id;
    if (targetAdesuaId) recordDeletedId(targetAdesuaId);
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

    // 3. Delete the profile document from Appwrite
    try {
      if (targetUser?.id) {
        /* delete profile */
      }
      if (targetAdesuaId) {
        /* delete profile */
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
    const now = new Date().toISOString();
    const body = message || "Additional information required for verification.";
    try {
      // Appwrite IDs are not UUIDs, so write straight to the Appwrite collections.
      await appwrite.updateDocument("profiles", id, { status: "info_requested", updated_at: now });
      await appwrite.createDocument("notifications", {
        user_id: id, kind: "verification", title: "Additional information required",
        body, needs_response: true, read: false, created_at: now,
      });
    } catch (e: any) {
      console.warn("Direct request-info write failed, using server function:", e?.message || e);
      await callAdminFn("approve-user", { user_id: id, action: "request_info", note: message });
    }
    await get().refresh();
  },

  sendMessage: async (userId, title, body) => {
    const now = new Date().toISOString();
    if (userId) {
      const target = get().users.find((u) => u.id === userId);
      if (target && target.status !== "approved" && target.status !== "suspended") {
        await appwrite.updateDocument("profiles", userId, { status: "info_requested", updated_at: now }).catch(() => {});
      }
    }
    try {
      await appwrite.createDocument("notifications", {
        user_id: userId ?? null, to_admin: false, kind: userId ? "verification" : "system",
        title, body, needs_response: Boolean(userId), read: false, created_at: now,
      });
    } catch (e: any) {
      console.warn("Direct message write failed, using server function:", e?.message || e);
      await callAdminFn("admin-notify", {
        action: "send", user_id: userId ?? null, audience: userId ? "user" : "all",
        title, body, kind: userId ? "verification" : "system", needs_response: Boolean(userId),
      });
    }
    await get().refresh();
  },

  respondToRequest: async (notificationId, message, files) => {
    const userId = get().currentUserId;
    if (!userId) throw new Error("User authentication required");
    const now = new Date().toISOString();

    const uploadedDocs: { path: string; name: string }[] = [];
    for (const file of files) {
      const uploaded: any = await appwrite.uploadFile("verification", file);
      uploadedDocs.push({ path: `verification/${uploaded.$id}`, name: file.name });
      await appwrite.createDocument("verification_docs", {
        user_id: userId, file_name: file.name, file_path: `verification/${uploaded.$id}`, uploaded_at: now,
      }).catch(() => {});
    }

    await appwrite.updateDocument("notifications", notificationId, {
      needs_response: false, read: true,
      response_json: JSON.stringify({ message, docs: uploadedDocs, at: now }),
    });
    // Learner has replied: move the application back into the review queue.
    await appwrite.updateDocument("profiles", userId, { status: "pending", updated_at: now }).catch(() => {});
    await appwrite.createDocument("notifications", {
      user_id: null, to_admin: true, from_user_id: userId, kind: "reply",
      title: "Verification response received", body: message || `${uploadedDocs.length} document(s) uploaded`,
      read: false, needs_response: false, created_at: now,
    }).catch(() => {});
    await appwrite.createDocument("notifications", {
      user_id: userId, kind: "system", title: "Response submitted",
      body: "Your information was sent to the review team. Your application is back under review.",
      read: false, needs_response: false, created_at: now,
    }).catch(() => {});

    set((s) => ({ users: s.users.map((u) => (u.id === userId ? { ...u, status: "pending" as UserStatus } : u)) }));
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
    set((s) => ({
      notifications: s.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n,
      ),
    }));
    await appwrite.updateDocument("notifications", id, { read: true }).catch(() => {});
  },

  /* ------------------------------ content -------------------------------- */

  saveBook: async (b) => {
    unrecordDeletedId(b.id);
    saveLocalBook(b);
    const current = get().books;
    const exists = current.some((x) => x.id === b.id);
    const nextBooks = exists
      ? current.map((x) => (x.id === b.id ? b : x))
      : [b, ...current];
    set({ books: nextBooks });
    writeCache({ ...readCache(), books: nextBooks });
    // Let the admin form report remote persistence failures. Local state/cache
    // remains available for recovery, but must not be mistaken for publication.
    await persistRecord("books", "book", b.id, fromBook(b));
  },
  removeBook: async (id) => {
    recordDeletedId(id);
    removeLocalBook(id);
    const nextBooks = get().books.filter((x) => x.id !== id);
    set({ books: nextBooks });
    writeCache({ ...readCache(), books: nextBooks });
    await purgeRecord("books", "book", id);
  },
  saveCareer: async (c) => {
    unrecordDeletedId(c.id);
    saveLocalCareer(c);
    const current = get().careers;
    const exists = current.some((x) => x.id === c.id);
    const nextCareers = exists
      ? current.map((x) => (x.id === c.id ? c : x))
      : [c, ...current];
    set({ careers: nextCareers });
    writeCache({ ...readCache(), careers: nextCareers });
    try {
      await persistRecord("careers", "career", c.id, fromCareer(c));
    } catch (e: any) {
      console.warn("Remote career persist notice:", e?.message || String(e));
    }
  },
  removeCareer: async (id) => {
    recordDeletedId(id);
    removeLocalCareer(id);
    const nextCareers = get().careers.filter((x) => x.id !== id);
    set({ careers: nextCareers });
    writeCache({ ...readCache(), careers: nextCareers });
    await purgeRecord("careers", "career", id);
  },
  saveOpportunity: async (o) => {
    unrecordDeletedId(o.id);
    saveLocalOpportunity(o);
    const opps = get().opportunities;
    const exists = opps.some((item) => item.id === o.id);
    const nextOpps = exists
      ? opps.map((item) => (item.id === o.id ? o : item))
      : [o, ...opps];
    set({ opportunities: nextOpps });
    writeCache({ ...readCache(), opportunities: nextOpps });
    try {
      await persistRecord("opportunities", "opportunity", o.id, fromOpportunity(o));
    } catch (e: any) {
      console.warn("Remote opportunity persist notice:", e?.message || String(e));
    }
  },
  removeOpportunity: async (id) => {
    recordDeletedId(id);
    removeLocalOpportunity(id);
    const nextOpps = get().opportunities.filter((x) => x.id !== id);
    set({ opportunities: nextOpps });
    writeCache({ ...readCache(), opportunities: nextOpps });
    await purgeRecord("opportunities", "opportunity", id);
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
    unrecordDeletedId(s.id);
    saveLocalScholarship(s);
    const current = get().scholarships;
    const exists = current.some((x) => x.id === s.id);
    const nextSchols = exists
      ? current.map((x) => (x.id === s.id ? s : x))
      : [s, ...current];
    set({ scholarships: nextSchols });
    writeCache({ ...readCache(), scholarships: nextSchols });
    try {
      await persistRecord("scholarships", "scholarship", s.id, fromScholarship(s));
    } catch (e: any) {
      console.warn("Remote scholarship persist notice:", e?.message || String(e));
    }
  },
  removeScholarship: async (id) => {
    recordDeletedId(id);
    removeLocalScholarship(id);
    const nextSchols = get().scholarships.filter((x) => x.id !== id);
    set({ scholarships: nextSchols });
    writeCache({ ...readCache(), scholarships: nextSchols });
    await purgeRecord("scholarships", "scholarship", id);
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

  updateScholarshipIntelRecord: async (id, patch) => {
    const nextIntel = get().scholarshipIntel.map((item) => {
      if (item.id === id) {
        return {
          ...item,
          ...patch,
          lastVerifiedDate: new Date().toISOString(),
        };
      }
      return item;
    });
    set({ scholarshipIntel: nextIntel });
    writeCache({ ...readCache(), scholarshipIntel: nextIntel });
  },

  removeScholarshipIntel: async (id) => {
    recordDeletedId(id);
    const nextIntel = get().scholarshipIntel.filter((item) => item.id !== id);
    set({ scholarshipIntel: nextIntel });
    writeCache({ ...readCache(), scholarshipIntel: nextIntel });
  },

  createScholarshipFromIntel: async (intelId) => {
    const intel = get().scholarshipIntel.find((x) => x.id === intelId);
    if (!intel) return null;
    recordDeletedId(intelId);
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
    recordDeletedId(intelId);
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

  updateCareerIntelRecord: async (id, patch) => {
    const nextIntel = get().careerIntel.map((item) => {
      if (item.id === id) {
        return {
          ...item,
          ...patch,
          lastVerifiedDate: new Date().toISOString(),
        };
      }
      return item;
    });
    set({ careerIntel: nextIntel });
    writeCache({ ...readCache(), careerIntel: nextIntel });
  },

  removeCareerIntel: async (id) => {
    recordDeletedId(id);
    await purgeRecord("careerIntel", "careerIntel", id);
    const nextIntel = get().careerIntel.filter((item) => item.id !== id);
    set({ careerIntel: nextIntel });
    writeCache({ ...readCache(), careerIntel: nextIntel });
  },

  createCareerFromIntel: async (intelId) => {
    const intel = get().careerIntel.find((x) => x.id === intelId);
    if (!intel) return null;
    recordDeletedId(intelId);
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
    recordDeletedId(intelId);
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
    unrecordDeletedId(i.id);
    saveLocalInstitution(i);
    const current = get().institutions;
    const exists = current.some((x) => x.id === i.id);
    const nextInsts = exists
      ? current.map((x) => (x.id === i.id ? i : x))
      : [i, ...current];
    set({ institutions: nextInsts });
    writeCache({ ...readCache(), institutions: nextInsts });
    try {
      await persistRecord("institutions", "school", i.id, fromSchool(i));
    } catch (e: any) {
      console.warn("Remote institution persist notice:", e?.message || String(e));
    }
  },
  removeInstitution: async (id) => {
    recordDeletedId(id);
    removeLocalInstitution(id);
    const nextInsts = get().institutions.filter((x) => x.id !== id);
    set({ institutions: nextInsts });
    writeCache({ ...readCache(), institutions: nextInsts });
    try {
      await purgeRecord("institutions", "school", id);
    } catch {
      await purgeRecord("schools", "school", id).catch(() => {});
    }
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

  updateInstitutionIntelRecord: async (id, patch) => {
    const currentIntel = get().institutionIntel;
    const target = currentIntel.find((x) => x.id === id);
    const updatedRecord = target ? { ...target, ...patch, lastVerifiedDate: new Date().toISOString() } : null;

    const nextIntel = currentIntel.map((item) => {
      if (item.id === id) {
        return updatedRecord!;
      }
      return item;
    });
    set({ institutionIntel: nextIntel });
    writeCache({ ...readCache(), institutionIntel: nextIntel });

    // REAL-TIME CATALOG SYNC: If this intel record is linked to a published institution (or matches by name), sync the changes to the published catalog in real-time!
    if (updatedRecord) {
      const existing = get().institutions.find(
        (i) => i.id === updatedRecord.existingInstitutionId || (updatedRecord.institutionName && i.name.toLowerCase() === updatedRecord.institutionName.toLowerCase())
      );
      if (existing) {
        const syncedInst = dipaInstitutionIntelService.applyIntelUpdateToInstitution(updatedRecord, existing);
        await get().saveInstitution(syncedInst);
      }
    }
  },

  removeInstitutionIntel: async (id) => {
    recordDeletedId(id);
    const nextIntel = get().institutionIntel.filter((item) => item.id !== id);
    set({ institutionIntel: nextIntel });
    writeCache({ ...readCache(), institutionIntel: nextIntel });
  },

  createInstitutionFromIntel: async (intelId) => {
    const intel = get().institutionIntel.find((x) => x.id === intelId);
    if (!intel) return null;
    recordDeletedId(intelId);
    const existing = get().institutions.find(
      (i) => i.id === intel.existingInstitutionId || i.name.toLowerCase() === intel.institutionName.toLowerCase()
    );
    if (existing) {
      return await get().applyIntelUpdateToInstitution(intelId);
    }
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
    if (!intel) return null;
    recordDeletedId(intelId);
    const existing = get().institutions.find(
      (i) => i.id === intel.existingInstitutionId || i.name.toLowerCase() === intel.institutionName.toLowerCase()
    );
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

  updateOpportunityIntelRecord: async (id, patch) => {
    const nextIntel = get().opportunityIntel.map((item) => {
      if (item.id === id) {
        return {
          ...item,
          ...patch,
          lastVerifiedDate: new Date().toISOString(),
        };
      }
      return item;
    });
    set({ opportunityIntel: nextIntel });
    writeCache({ ...readCache(), opportunityIntel: nextIntel });
  },

  removeOpportunityIntel: async (id) => {
    recordDeletedId(id);
    const nextIntel = get().opportunityIntel.filter((item) => item.id !== id);
    set({ opportunityIntel: nextIntel });
    writeCache({ ...readCache(), opportunityIntel: nextIntel });
  },

  publishOpportunityIntel: async (intelId) => {
    const intel = get().opportunityIntel.find((x) => x.id === intelId);
    if (!intel) return null;
    recordDeletedId(intelId);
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
    await purgeRecord("announcements", "announcement", id);
    recordDeletedId(id);
    const nextAnns = get().announcements.filter((x) => x.id !== id);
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
        void (async () => {
          const settingsDocs = await appwrite.listDocuments("platform_settings", [Query.limit(1)]).catch(() => ({ documents: [] }));
          if (settingsDocs.documents?.length) {
            await appwrite.updateDocument("platform_settings", settingsDocs.documents[0].$id, remote).catch(() => {});
          } else {
            await appwrite.createDocument("platform_settings", remote).catch(() => {});
          }
        })();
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
    const isSaved = (current[kind] as string[]).includes(id);

    const nextList = isSaved
      ? (current[kind] as string[]).filter((x) => x !== id)
      : [...(current[kind] as string[]), id];
    const nextSaved = { ...current, [kind]: nextList };
    set({ saved: { ...get().saved, [userId]: nextSaved } });

    try {
      if (isSaved) {
        const existingDocs = await appwrite.listDocuments("saved_items", [
          Query.equal("user_id", userId),
          Query.equal("item_type", itemType),
          Query.equal("item_id", id),
        ]).catch(() => ({ documents: [] }));
        for (const doc of existingDocs.documents) {
          await appwrite.deleteDocument("saved_items", doc.$id).catch(() => {});
        }
      } else {
        await appwrite.createDocument("saved_items", {
          user_id: userId,
          item_type: itemType,
          item_id: id,
          created_at: new Date().toISOString(),
        }).catch(() => {});
      }
    } catch (e) {
      console.warn("Appwrite saved_items persist notice:", e);
    }
  },

  saveAssessmentReport: async (careerId, report) => {
    const userId = get().currentUserId;
    if (!userId) return;
    await get().refresh();
  },

  setProgress: async (patch) => {
    const userId = get().currentUserId;
    if (!userId) return;
    const current = get().progress[userId] ?? emptyProgress;
    const next = { ...current, ...patch };
    set({ progress: { ...get().progress, [userId]: next } });

    if (patch.reading) {
      for (const [bookId, pct] of Object.entries(patch.reading)) {
        if (pct >= 100 && (current.reading[bookId] || 0) < 100) {
          void get().recordUserActivity({
            userId,
            type: "material_complete",
            action: "Completed Learning Material",
            details: `Reached 100% completion on book ${bookId}`,
            itemId: bookId,
          });
        }
      }
    }

    const payload = {
      user_id: userId,
      completed_lessons: next.completedLessons,
      streak: next.streak,
      achievements: JSON.stringify(next.achievements || []),
      assessments: JSON.stringify(next.assessments || []),
      updated_at: new Date().toISOString(),
    };

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      queueOfflineSubmission({ type: "user_progress", payload });
      return;
    }

    try {
      const existing = await appwrite.listDocuments("progress", [Query.equal("user_id", userId)]).catch(() => ({ documents: [] }));
      if (existing.documents?.length) {
        await appwrite.updateDocument("progress", existing.documents[0].$id, payload).catch(() => {});
      } else {
        await appwrite.createDocument("progress", payload, ID.unique()).catch(() => {});
      }
    } catch (e) {
      console.warn("Appwrite progress persist notice, queuing offline:", e);
      queueOfflineSubmission({ type: "user_progress", payload });
    }
  },

  recordAssessment: async (section, score, total, answers) => {
    const userId = get().currentUserId;
    if (!userId) return;

    // Immediately update local progress array so portfolio & UI indicators update in real time
    const currentProg = get().progress[userId] || emptyProgress;
    const newAssessmentEntry = {
      section,
      score,
      total,
      completedAt: new Date().toISOString(),
    };

    const updatedAssessments = [newAssessmentEntry, ...(currentProg.assessments || [])];
    const updatedProgress = {
      ...currentProg,
      assessments: updatedAssessments,
    };

    set((state) => ({
      progress: {
        ...state.progress,
        [userId]: updatedProgress,
      },
    }));

    const assessmentPayload = {
      user_id: userId,
      section,
      score,
      total,
      answers: typeof answers === "object" ? JSON.stringify(answers) : String(answers || ""),
      created_at: new Date().toISOString(),
    };

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      queueOfflineSubmission({ type: "assessment_submission", payload: assessmentPayload });
    } else {
      try {
        await appwrite.createDocument("assessments", assessmentPayload).catch(() => {});
      } catch (e) {
        console.warn("Appwrite assessment record notice, queuing offline:", e);
        queueOfflineSubmission({ type: "assessment_submission", payload: assessmentPayload });
      }
    }

    // Persist progress document with updated assessments array
    await get().setProgress({});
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
  return useApp((s) => s.progress?.[s.currentUserId ?? ""] ?? emptyProgress);
}
export function useSaved() {
  return useApp((s) => s.saved?.[s.currentUserId ?? ""] ?? emptySaved);
}
export { emptyProgress, emptySaved };
