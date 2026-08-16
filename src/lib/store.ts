import { create } from "zustand";
import { supabase } from "@/integrations/supabase/client";
import type {
  Announcement,
  Book,
  Career,
  Institution,
  Level,
  Notification,
  ProgressState,
  SavedState,
  Scholarship,
  UploadedDoc,
  User,
  UserStatus,
  PortfolioProject,
  Certificate,
  CriticalThinkingLog,
  LeadershipActivity,
} from "./types";
import { detectLanguage, type LangCode } from "./i18n";
import { generateAdesuaId, generateRecoveryId, isValidPin } from "./id-generator";

export const uid = () => crypto.randomUUID();
export const now = () => new Date().toISOString();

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

/* ------------------------------ row mappers ------------------------------ */

type Row = Record<string, any>;

function toUser(r: Row): User {
  return {
    id: r.id,
    adesuaId: r.adesua_id ?? "",
    recoveryCode: r.recovery_code ?? r.recovery_id ?? "",
    email: r.email ?? "",
    name: r.name ?? "",
    institution: r.institution_name ?? "",
    level: r.level,
    accountType: r.account_type,
    status: r.status,
    createdAt: r.created_at,
    lastSeen: r.last_seen,
    plan: r.plan,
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
  };
}

/**
 * Merge freshly fetched profile rows with any client-side fields that the
 * database does not (yet) persist, so an approve / reject / request-info
 * action is never wiped out by the next refresh().
 */
function mergeUsers(incoming: User[], existing: User[]): User[] {
  const prev = new Map(existing.map((u) => [u.id, u]));
  return incoming.map((u) => {
    const old = prev.get(u.id);
    if (!old) return u;
    return {
      ...u,
      documents: u.documents?.length ? u.documents : old.documents ?? [],
      notes: u.notes ?? old.notes,
      rejectionReason: u.rejectionReason ?? old.rejectionReason,
      requiredDocuments: u.requiredDocuments ?? old.requiredDocuments,
      verificationHistory: u.verificationHistory?.length
        ? u.verificationHistory
        : old.verificationHistory ?? [],
    };
  });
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
  return {
    id: r.id,
    title: r.title,
    author: r.author ?? "",
    kind: r.kind,
    category: r.category ?? "",
    subjectTag: r.subject_tag ?? undefined,
    level: r.level,
    price: r.price ?? undefined,
    description: r.description ?? "",
    objectives: r.objectives ?? undefined,
    cover: r.cover_url ?? undefined,
    fileName: r.file_path ?? undefined,
    externalUrl: r.external_url ?? undefined,
    lessons: r.lessons ?? [],
    status: r.status,
    dipaNotes: r.dipa_notes ?? undefined,
    customApplySolve: r.custom_apply_solve ?? undefined,
    customReflection: r.custom_reflection ?? undefined,
    customLeadershipScenario: r.custom_leadership_scenario ?? undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    versions: r.versions ?? [],
    access: r.access,
  };
}
function fromBook(b: Book): Row {
  return {
    id: b.id,
    title: b.title,
    author: b.author,
    kind: b.kind,
    category: b.category,
    subject_tag: b.subjectTag ?? null,
    level: b.level,
    price: b.price ?? null,
    description: b.description,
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
}

function toCareer(r: Row): Career {
  return {
    id: r.id,
    name: r.name,
    focusPrograms: r.focus_programs ?? "",
    cover: r.cover_url ?? undefined,
    description: r.description ?? "",
    income: r.income ?? "",
    training: r.training ?? "",
    apprenticeships: r.apprenticeships ?? "",
    partTime: r.part_time ?? "",
    opportunities: r.opportunities ?? "",
    benefits: r.benefits ?? "",
    risks: r.risks ?? "",
    challenges: r.challenges ?? "",
    jurisdictions: r.jurisdictions ?? "",
    published: !!r.published,
    customThinkDeeper: r.custom_think_deeper ?? undefined,
    createdAt: r.created_at,
  };
}
function fromCareer(c: Career): Row {
  return {
    id: c.id,
    name: c.name,
    focus_programs: c.focusPrograms,
    cover_url: c.cover ?? null,
    description: c.description,
    income: c.income,
    training: c.training,
    apprenticeships: c.apprenticeships,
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

function toSchool(r: Row): Institution {
  return {
    id: r.id,
    name: r.name,
    location: r.location ?? "",
    category: r.category,
    requirements: r.requirements ?? "",
    programs: r.programs ?? "",
    website: r.website ?? "",
    cover: r.cover_url ?? undefined,
    description: r.description ?? "",
    fees: r.fees ?? "",
    published: !!r.published,
    createdAt: r.created_at,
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

function toScholarship(r: Row): Scholarship {
  return {
    id: r.id,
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
    createdAt: r.created_at,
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
  };
}

function toAnnouncement(r: Row): Announcement {
  return {
    id: r.id,
    title: r.title,
    body: r.body ?? "",
    audience: r.audience === "all" ? "all" : [r.audience],
    status: r.status,
    scheduledFor: r.scheduled_for ?? undefined,
    createdAt: r.created_at,
  };
}

function toNotification(r: Row): Notification {
  return {
    id: r.id,
    audience: r.to_admin ? "admin" : (r.user_id ?? "all"),
    kind: r.kind,
    title: r.title,
    body: r.body ?? "",
    createdAt: r.created_at,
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
  institutions: [],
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
  institutions: Institution[];
  scholarships: Scholarship[];
  announcements: Announcement[];
  settings: PlatformSettings;
  audit: AuditEntry[];
  metrics: AdminMetrics | null;
  progress: Record<string, ProgressState>;
  saved: Record<string, SavedState>;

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
  signOut: () => Promise<void>;
  currentUser: () => User | undefined;

  updateUser: (id: string, patch: Partial<User>) => Promise<void>;
  setUserStatus: (id: string, status: UserStatus, note?: string) => Promise<void>;
  requestInfo: (id: string, message: string) => Promise<void>;
  respondToRequest: (
    notificationId: string,
    message: string,
    files: File[],
  ) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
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
  saveInstitution: (i: Institution) => Promise<void>;
  removeInstitution: (id: string) => Promise<void>;
  saveScholarship: (s: Scholarship) => Promise<void>;
  removeScholarship: (id: string) => Promise<void>;
  saveAnnouncement: (a: Announcement) => Promise<void>;
  removeAnnouncement: (id: string) => Promise<void>;

  setSettings: (patch: Partial<PlatformSettings>) => Promise<void>;

  toggleSaved: (kind: keyof SavedState, id: string) => Promise<void>;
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
  institutions: "school",
};

export const useApp = create<State>()((set, get) => ({
  ready: false,
  isAdmin: false,
  users: [],
  currentUserId: null,
  notifications: [],
  books: [],
  careers: [],
  institutions: [],
  scholarships: [],
  announcements: [],
  audit: [],
  metrics: null,
  progress: {},
  saved: {},
  settings: {
    platformName: "Adesua",
    supportEmail: "support@amineva.com",
    testMode: false,
    dipaEnabled: true,
    paymentsEnabled: false,
    pwaPrompt: true,
    ...readPrefs(),
  },

  init: () => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      set({ currentUserId: session?.user.id ?? null });
      setTimeout(() => void get().refresh(), 0);
    });

    void supabase.auth.getSession().then(({ data }) => {
      set({ currentUserId: data.session?.user.id ?? null });
      void get().refresh();
    });

    const channel = supabase
      .channel("adesua-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        () => void get().refresh(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        () => void get().refresh(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "announcements" },
        () => void get().refresh(),
      )
      .subscribe();

    return () => {
      sub.subscription.unsubscribe();
      void supabase.removeChannel(channel);
    };
  },

  refresh: async () => {
    const uidNow = get().currentUserId;

    const [settingsRes, booksRes, careersRes, schoolsRes, scholarshipsRes] =
      await Promise.all([
        supabase.from("platform_settings").select("*").maybeSingle(),
        supabase.from("books").select("*").order("created_at", { ascending: false }),
        supabase.from("careers").select("*").order("created_at", { ascending: false }),
        supabase.from("schools").select("*").order("created_at", { ascending: false }),
        supabase
          .from("scholarships")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

    const prefs = readPrefs();
    const s = settingsRes.data;
    set({
      settings: {
        platformName: s?.platform_name ?? "Adesua",
        supportEmail: s?.support_email ?? "support@amineva.com",
        testMode: !!s?.test_mode,
        dipaEnabled: s?.dipa_enabled ?? true,
        paymentsEnabled: !!s?.payments_enabled,
        pwaPrompt: s?.pwa_prompt ?? true,
        ...prefs,
      },
      books: (booksRes.data ?? []).map(toBook),
      careers: (careersRes.data ?? []).map(toCareer),
      institutions: (schoolsRes.data ?? []).map(toSchool),
      scholarships: (scholarshipsRes.data ?? []).map(toScholarship),
    });

    if (!uidNow) {
      set({
        ready: true,
        isAdmin: false,
        users: [],
        notifications: [],
        announcements: [],
        audit: [],
        metrics: null,
      });
      return;
    }

    const [
      profilesRes,
      rolesRes,
      notifRes,
      annRes,
      progressRes,
      assessRes,
      savedRes,
      projectsRes,
    ] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("role").eq("user_id", uidNow),
      supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200),
      supabase
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("progress").select("*").eq("user_id", uidNow).maybeSingle(),
      supabase
        .from("assessments")
        .select("*")
        .eq("user_id", uidNow)
        .order("completed_at", { ascending: false }),
      supabase.from("saved_items").select("*").eq("user_id", uidNow),
      supabase
        .from("portfolio_items")
        .select("*")
        .eq("user_id", uidNow)
        .order("created_at", { ascending: false }),
    ]);

    const isAdmin = (rolesRes.data ?? []).some((r: Row) => r.role === "admin");

    const savedState: SavedState = { ...emptySaved };
    (savedRes.data ?? []).forEach((r: Row) => {
      const key = (Object.keys(savedKindToType) as (keyof SavedState)[]).find(
        (k) => savedKindToType[k] === r.item_type,
      );
      if (key) savedState[key] = [...savedState[key], r.item_id];
    });

    const p = progressRes.data;
    set({
      ready: true,
      isAdmin,
      users: mergeUsers((profilesRes.data ?? []).map(toUser), get().users),
      notifications: (notifRes.data ?? []).map(toNotification),
      announcements: (annRes.data ?? []).map(toAnnouncement),
      progress: {
        [uidNow]: {
          reading: (p?.reading as Record<string, number>) ?? {},
          streak: p?.streak ?? 0,
          completedLessons: p?.completed_lessons ?? 0,
          achievements: p?.achievements ?? [],
          answers: (p?.answers as Record<string, number>) ?? {},
          assessments: (assessRes.data ?? []).map((a: Row) => ({
            section: a.section,
            score: a.score,
            total: a.total,
            completedAt: a.completed_at,
          })),
          projects: (projectsRes.data ?? []).map((pj: Row) => ({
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

    if (isAdmin) await get().refreshAdmin();
  },

  refreshAdmin: async () => {
    const [metricsRes, auditRes] = await Promise.all([
      supabase.rpc("admin_metrics"),
      supabase
        .from("audit_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
    set({
      metrics: (metricsRes.data as unknown as AdminMetrics) ?? null,
      audit: (auditRes.data ?? []).map((r: Row) => ({
        id: r.id,
        action: r.action,
        target: r.target,
        at: r.created_at,
      })),
    });
  },

  /* ------------------------------- auth ---------------------------------- */

  signUpWithPin: async ({ name, institution, level, pin }) => {
    if (!isValidPin(pin)) {
      return { ok: false, error: "PIN must be exactly 6 numeric digits." };
    }
    const adesuaId = generateAdesuaId();
    const recoveryId = generateRecoveryId();
    const cleanId = adesuaId.toLowerCase().replace(/[^a-z0-9]/g, "");
    const syntheticEmail = `adesua_${cleanId}@adesua.internal`;
    const authPassword = `PIN_${pin}`;

    const { data, error } = await supabase.auth.signUp({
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

    if (error && !error.message.includes("already registered")) {
      return { ok: false, error: error.message };
    }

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


    await get().refresh();
    return { ok: true, adesuaId, recoveryId };
  },

  signInWithAdesuaId: async (adesuaIdInput, pin) => {
    const clean = adesuaIdInput.trim().toUpperCase();
    if (!clean) return { ok: false, error: "Please enter your Adesua ID." };
    if (!isValidPin(pin)) return { ok: false, error: "PIN must be 6 numeric digits." };

    const cleanId = clean.replace(/[^A-Z0-9]/g, "").toLowerCase();
    const syntheticEmail = `adesua_${cleanId}@adesua.internal`;
    const authPassword = `PIN_${pin}`;

    let { error } = await supabase.auth.signInWithPassword({
      email: syntheticEmail,
      password: authPassword,
    });

    if (error) {
      // Direct profiles search fallback
      const { data: profile } = await supabase
        .from("profiles")
        .select("email, id")
        .ilike("adesua_id", clean)
        .maybeSingle();

      if (profile?.email) {
        const retry = await supabase.auth.signInWithPassword({
          email: profile.email,
          password: authPassword,
        });
        error = retry.error;
      }
    }

    if (error) {
      return { ok: false, error: "Invalid Adesua ID or 6-digit PIN." };
    }

    await get().refresh();
    return { ok: true };
  },

  resetPinWithRecoveryId: async (recoveryIdInput, newPin) => {
    const cleanRec = recoveryIdInput.trim().toUpperCase();
    if (!cleanRec) return { ok: false, error: "Please enter your Recovery ID." };
    if (!isValidPin(newPin))
      return { ok: false, error: "New PIN must be 6 numeric digits." };

    const { data, error } = await supabase.functions.invoke("reset-pin", {
      body: { recovery_code: cleanRec, new_pin: newPin },
    });
    if (error) {
      return { ok: false, error: "Recovery details did not match any account." };
    }
    const payload = data as { ok?: boolean; error?: string } | null;
    if (!payload?.ok) {
      return { ok: false, error: payload?.error ?? "Could not reset your PIN." };
    }
    return { ok: true };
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

  signOut: async () => {
    const id = get().currentUserId;
    if (id) await supabase.from("profiles").update({ online: false }).eq("id", id);
    await supabase.auth.signOut();
    set({ currentUserId: null, isAdmin: false, users: [], notifications: [] });
  },

  currentUser: () => get().users.find((u) => u.id === get().currentUserId),

  /* ------------------------------- users --------------------------------- */

  updateUser: async (id, patch) => {
    const row = fromUser(patch);
    if (Object.keys(row).length === 0) return;
    await supabase.from("profiles").update(row as never).eq("id", id);
    await get().refresh();
  },

  setUserStatus: async (id, status, note) => {
    // Invoke Edge Function for privileged status operations with fallback to RPC
    let edgeSuccess = false;
    try {
      const { data, error } = await supabase.functions.invoke("approve-user", {
        body: { user_id: id, status, note: note ?? null },
      });
      if (!error && data?.ok) {
        edgeSuccess = true;
      }
    } catch {
      // Edge function call failed or not deployed; fallback to RPC
    }

    if (!edgeSuccess) {
      const { error } = await supabase.rpc("set_user_status", {
        _user_id: id,
        _status: status,
        _note: note ?? null,
      });
      if (error) throw new Error(error.message);
    }

    // Immediately mutate frontend state for offline resiliency / frontend-only flow
    const timestamp = new Date().toISOString();
    const actionMap: Record<string, string> = {
      approved: "Approved",
      rejected: "Rejected",
      suspended: "Suspended",
      pending: "Restored to Pending",
    };
    const actionStr = actionMap[status] || `Status updated to ${status}`;

    set((s) => ({
      users: s.users.map((u) => {
        if (u.id === id) {
          const history = u.verificationHistory || [];
          return {
            ...u,
            status,
            rejectionReason: status === "rejected" ? note : u.rejectionReason,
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

    try {
      await get().refresh();
    } catch {
      // ignore
    }
  },

  requestInfo: async (id, message) => {
    // Invoke Edge Function for info_requested status with message as note
    let edgeSuccess = false;
    try {
      const { data, error } = await supabase.functions.invoke("approve-user", {
        body: { user_id: id, status: "info_requested", note: message },
      });
      if (!error && data?.ok) {
        edgeSuccess = true;
      }
    } catch {
      // Fallback to RPC
    }

    if (!edgeSuccess) {
      const { error } = await supabase.rpc("request_user_info", {
        _user_id: id,
        _message: message,
      });
      if (error) throw new Error(error.message);
    }

    const timestamp = new Date().toISOString();
    const notifId = crypto.randomUUID();

    set((s) => {
      const updatedUsers = s.users.map((u) => {
        if (u.id === id) {
          const history = u.verificationHistory || [];
          return {
            ...u,
            status: "info_requested" as any,
            requiredDocuments: u.requiredDocuments || ["Learner ID", "National ID"],
            verificationHistory: [
              ...history,
              { at: timestamp, action: "Admin requested additional information", note: message },
            ],
          };
        }
        return u;
      });

      const newNotif: Notification = {
        id: notifId,
        audience: id,
        kind: "verification",
        title: "Additional Information Required",
        body: message,
        createdAt: timestamp,
        read: false,
        needsResponse: true,
        requiredInfoMessage: message,
        requiredDocuments: ["Learner ID", "National ID"],
      };

      return {
        users: updatedUsers,
        notifications: [newNotif, ...s.notifications],
      };
    });

    try {
      await get().refresh();
    } catch {
      // ignore
    }
  },

  respondToRequest: async (notificationId, message, files) => {
    const userId = get().currentUserId;
    if (!userId) return;

    const uploadedDocs: UploadedDoc[] = [];

    // Simulate file upload or perform live FileReader reading for visual demo
    for (const file of files) {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
      uploadedDocs.push({
        name: file.name,
        dataUrl,
        uploadedAt: new Date().toISOString(),
      });
    }

    const docsParam = uploadedDocs.map((d) => ({ path: d.name, name: d.name }));
    const { error: respondError } = await supabase.rpc("respond_to_request", {
      _notification_id: notificationId,
      _message: message,
      _docs: docsParam,
    });
    if (respondError) throw new Error(respondError.message);

    const timestamp = new Date().toISOString();

    set((s) => {
      const updatedUsers = s.users.map((u) => {
        if (u.id === userId) {
          const history = u.verificationHistory || [];
          return {
            ...u,
            status: "pending" as any, // Moves back to pending/under review
            documents: [...(u.documents || []), ...uploadedDocs],
            verificationHistory: [
              ...history,
              { at: timestamp, action: "User submitted verification documents", note: message },
            ],
          };
        }
        return u;
      });

      const updatedNotifs = s.notifications.map((n) => {
        if (n.id === notificationId) {
          return {
            ...n,
            needsResponse: false,
            read: true,
            response: {
              message,
              docs: uploadedDocs,
              at: timestamp,
            },
          };
        }
        return n;
      });

      return {
        users: updatedUsers,
        notifications: updatedNotifs,
      };
    });

    try {
      await get().refresh();
    } catch {
      // ignore
    }
  },

  deleteUser: async (id) => {
    let edgeSuccess = false;
    try {
      const { data, error } = await supabase.functions.invoke("approve-user", {
        body: { user_id: id, action: "delete_user" },
      });
      if (!error && data?.ok) edgeSuccess = true;
    } catch {}

    if (!edgeSuccess) {
      await supabase.from("profiles").delete().eq("id", id);
    }

    set((s) => ({ users: s.users.filter((u) => u.id !== id) }));
    try {
      await get().refresh();
    } catch {
      // ignore
    }
  },

  setUserRole: async (id, role, grant) => {
    await supabase.rpc("set_user_role", {
      _user_id: id,
      _role: role,
      _grant: grant,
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
    let edgeSuccess = false;
    try {
      const { data, error } = await supabase.functions.invoke("admin-publish", {
        body: { entity: "book", operation: "upsert", payload: fromBook(b) },
      });
      if (!error && data?.ok) edgeSuccess = true;
    } catch {}
    if (!edgeSuccess) {
      await supabase.from("books").upsert(fromBook(b) as never);
    }
    await get().refresh();
  },
  removeBook: async (id) => {
    let edgeSuccess = false;
    try {
      const { data, error } = await supabase.functions.invoke("admin-publish", {
        body: { entity: "book", operation: "delete", payload: { id } },
      });
      if (!error && data?.ok) edgeSuccess = true;
    } catch {}
    if (!edgeSuccess) {
      await supabase.from("books").delete().eq("id", id);
    }
    await get().refresh();
  },
  saveCareer: async (c) => {
    let edgeSuccess = false;
    try {
      const { data, error } = await supabase.functions.invoke("admin-publish", {
        body: { entity: "career", operation: "upsert", payload: fromCareer(c) },
      });
      if (!error && data?.ok) edgeSuccess = true;
    } catch {}
    if (!edgeSuccess) {
      await supabase.from("careers").upsert(fromCareer(c) as never);
    }
    await get().refresh();
  },
  removeCareer: async (id) => {
    let edgeSuccess = false;
    try {
      const { data, error } = await supabase.functions.invoke("admin-publish", {
        body: { entity: "career", operation: "delete", payload: { id } },
      });
      if (!error && data?.ok) edgeSuccess = true;
    } catch {}
    if (!edgeSuccess) {
      await supabase.from("careers").delete().eq("id", id);
    }
    await get().refresh();
  },
  saveInstitution: async (i) => {
    let edgeSuccess = false;
    try {
      const { data, error } = await supabase.functions.invoke("admin-publish", {
        body: { entity: "school", operation: "upsert", payload: fromSchool(i) },
      });
      if (!error && data?.ok) edgeSuccess = true;
    } catch {}
    if (!edgeSuccess) {
      await supabase.from("schools").upsert(fromSchool(i) as never);
    }
    await get().refresh();
  },
  removeInstitution: async (id) => {
    let edgeSuccess = false;
    try {
      const { data, error } = await supabase.functions.invoke("admin-publish", {
        body: { entity: "school", operation: "delete", payload: { id } },
      });
      if (!error && data?.ok) edgeSuccess = true;
    } catch {}
    if (!edgeSuccess) {
      await supabase.from("schools").delete().eq("id", id);
    }
    await get().refresh();
  },
  saveScholarship: async (s) => {
    let edgeSuccess = false;
    try {
      const { data, error } = await supabase.functions.invoke("admin-publish", {
        body: { entity: "scholarship", operation: "upsert", payload: fromScholarship(s) },
      });
      if (!error && data?.ok) edgeSuccess = true;
    } catch {}
    if (!edgeSuccess) {
      await supabase.from("scholarships").upsert(fromScholarship(s) as never);
    }
    await get().refresh();
  },
  removeScholarship: async (id) => {
    let edgeSuccess = false;
    try {
      const { data, error } = await supabase.functions.invoke("admin-publish", {
        body: { entity: "scholarship", operation: "delete", payload: { id } },
      });
      if (!error && data?.ok) edgeSuccess = true;
    } catch {}
    if (!edgeSuccess) {
      await supabase.from("scholarships").delete().eq("id", id);
    }
    await get().refresh();
  },
  saveAnnouncement: async (a) => {
    const annPayload = {
      id: a.id,
      title: a.title,
      body: a.body,
      audience: Array.isArray(a.audience) ? a.audience[0] : "all",
      status: a.status,
      scheduled_for: a.scheduledFor ?? null,
    };
    let edgeSuccess = false;
    try {
      const { data, error } = await supabase.functions.invoke("admin-publish", {
        body: { entity: "announcement", operation: "upsert", payload: annPayload },
      });
      if (!error && data?.ok) edgeSuccess = true;
    } catch {}
    if (!edgeSuccess) {
      await supabase.from("announcements").upsert(annPayload);
    }
    if (a.status === "published") {
      await supabase.functions.invoke("broadcast-announcement", {
        body: { announcement_id: a.id },
      });
    }
    await get().refresh();
  },
  removeAnnouncement: async (id) => {
    let edgeSuccess = false;
    try {
      const { data, error } = await supabase.functions.invoke("admin-publish", {
        body: { entity: "announcement", operation: "delete", payload: { id } },
      });
      if (!error && data?.ok) edgeSuccess = true;
    } catch {}
    if (!edgeSuccess) {
      await supabase.from("announcements").delete().eq("id", id);
    }
    await get().refresh();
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
    const remote: Row = {};
    if (patch.platformName !== undefined) remote.platform_name = patch.platformName;
    if (patch.supportEmail !== undefined) remote.support_email = patch.supportEmail;
    if (patch.testMode !== undefined) remote.test_mode = patch.testMode;
    if (patch.dipaEnabled !== undefined) remote.dipa_enabled = patch.dipaEnabled;
    if (patch.paymentsEnabled !== undefined)
      remote.payments_enabled = patch.paymentsEnabled;
    if (patch.pwaPrompt !== undefined) remote.pwa_prompt = patch.pwaPrompt;
    if (Object.keys(remote).length) {
      let edgeSuccess = false;
      try {
        const { data, error } = await supabase.functions.invoke("admin-publish", {
          body: { entity: "settings", operation: "update_settings", payload: remote },
        });
        if (!error && data?.ok) edgeSuccess = true;
      } catch {}
      if (!edgeSuccess && get().isAdmin) {
        await supabase.from("platform_settings").update(remote as never).eq("id", true);
      }
    }
  },

  /* ------------------------------ learner -------------------------------- */

  toggleSaved: async (kind, id) => {
    const userId = get().currentUserId;
    if (!userId) return;
    const current = get().saved[userId] ?? emptySaved;
    const itemType = savedKindToType[kind];
    if (current[kind].includes(id)) {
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
    set({
      saved: {
        ...get().saved,
        [userId]: {
          ...current,
          [kind]: current[kind].includes(id)
            ? current[kind].filter((x) => x !== id)
            : [...current[kind], id],
        },
      },
    });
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
    const { error } = await supabase.functions.invoke("subscription-manage", {
      body: { plan },
    });
    if (!error) await get().refresh();
  },

  hasAccess: (need) => {
    const s = get();
    if (s.settings.testMode) return true;
    const u = s.currentUser();
    if (!u) return need === "free";
    return planRank[u.plan] >= needRank[need];
  },

  uploadCover: async (file) => {
    const path = `${crypto.randomUUID()}-${file.name}`;
    const { error } = await supabase.storage.from("covers").upload(path, file);
    if (error) return null;
    const { data } = await supabase.storage
      .from("covers")
      .createSignedUrl(path, 60 * 60 * 24 * 365);
    return data?.signedUrl ?? null;
  },
}));

export function useProgress() {
  return useApp((s) => s.progress[s.currentUserId ?? ""] ?? emptyProgress);
}
export function useSaved() {
  return useApp((s) => s.saved[s.currentUserId ?? ""] ?? emptySaved);
}
export { emptyProgress, emptySaved };
