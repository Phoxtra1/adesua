import { create } from "zustand";
import { persist } from "zustand/middleware";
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
  User,
  UserStatus,
} from "./types";
import { detectLanguage, type LangCode } from "./i18n";

const uid = () => Math.random().toString(36).slice(2, 10);
const now = () => new Date().toISOString();

function makeAdesuaId() {
  return "ADS-" + Math.floor(100000 + Math.random() * 900000);
}
function makeRecovery() {
  return (
    Math.random().toString(36).slice(2, 6) +
    "-" +
    Math.random().toString(36).slice(2, 6)
  ).toUpperCase();
}

export interface PlatformSettings {
  platformName: string;
  supportEmail: string;
  testMode: boolean;
  theme: "light" | "dark";
  language: LangCode;
  notifications: boolean;
  pwaPrompt: boolean;
  dipaEnabled: boolean;
}

export interface AuditEntry {
  id: string;
  action: string;
  target: string;
  at: string;
}

interface State {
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
  progress: Record<string, ProgressState>;
  saved: Record<string, SavedState>;

  register: (input: {
    name: string;
    institution: string;
    level: Level;
    pin: string;
  }) => User;
  signIn: (adesuaId: string, pin: string) => { ok: boolean; error?: string };
  signOut: () => void;
  currentUser: () => User | undefined;
  updateUser: (id: string, patch: Partial<User>) => void;
  setUserStatus: (id: string, status: UserStatus, note?: string) => void;
  requestInfo: (id: string, message: string) => void;
  respondToRequest: (
    notificationId: string,
    message: string,
    docs: { name: string; dataUrl: string }[],
  ) => void;
  deleteUser: (id: string) => void;
  notify: (n: Omit<Notification, "id" | "createdAt" | "read">) => void;
  markRead: (id: string) => void;

  saveBook: (b: Book) => void;
  removeBook: (id: string) => void;
  saveCareer: (c: Career) => void;
  removeCareer: (id: string) => void;
  saveInstitution: (i: Institution) => void;
  removeInstitution: (id: string) => void;
  saveScholarship: (s: Scholarship) => void;
  removeScholarship: (id: string) => void;
  saveAnnouncement: (a: Announcement) => void;
  removeAnnouncement: (id: string) => void;

  setSettings: (patch: Partial<PlatformSettings>) => void;
  log: (action: string, target: string) => void;

  toggleSaved: (kind: keyof SavedState, id: string) => void;
  setProgress: (patch: Partial<ProgressState>) => void;
  setSubscription: (plan: User["plan"]) => void;
  hasAccess: (need: "free" | "basic" | "growth" | "pro") => boolean;
}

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

const seedAdmin: User = {
  id: "admin",
  adesuaId: "ADS-000001",
  recoveryCode: "ADMIN-ROOT",
  pin: "1234",
  name: "Platform Administrator",
  institution: "Amineva Global",
  level: "Professional",
  accountType: "admin",
  status: "approved",
  createdAt: now(),
  lastSeen: now(),
  plan: "pro",
  skills: [],
  goals: [],
  careerInterests: [],
  documents: [],
  online: true,
};

const planRank = { none: 0, basic: 1, growth: 2, pro: 3 } as const;
const needRank = { free: 0, basic: 1, growth: 2, pro: 3 } as const;

export const useApp = create<State>()(
  persist(
    (set, get) => ({
      users: [seedAdmin],
      currentUserId: null,
      notifications: [],
      books: [],
      careers: [],
      institutions: [],
      scholarships: [],
      announcements: [],
      audit: [],
      progress: {},
      saved: {},
      settings: {
        platformName: "Adesua",
        supportEmail: "support@amineva.com",
        testMode: false,
        theme: "light",
        language: detectLanguage(),
        notifications: true,
        pwaPrompt: true,
        dipaEnabled: true,
      },

      currentUser: () => get().users.find((u) => u.id === get().currentUserId),

      register: ({ name, institution, level, pin }) => {
        const user: User = {
          id: uid(),
          adesuaId: makeAdesuaId(),
          recoveryCode: makeRecovery(),
          pin,
          name,
          institution,
          level,
          accountType: "individual",
          status: "pending",
          createdAt: now(),
          lastSeen: now(),
          plan: "none",
          skills: [],
          goals: [],
          careerInterests: [],
          documents: [],
          online: true,
        };
        set((s) => ({
          users: [user, ...s.users],
          currentUserId: user.id,
          notifications: [
            {
              id: uid(),
              audience: user.id,
              kind: "system",
              title: "Account created",
              body: `Your Adesua ID is ${user.adesuaId}. Your account is pending approval.`,
              createdAt: now(),
              read: false,
            },
            ...s.notifications,
          ],
          audit: [
            { id: uid(), action: "Registration", target: name, at: now() },
            ...s.audit,
          ],
        }));
        return user;
      },

      signIn: (adesuaId, pin) => {
        const u = get().users.find(
          (x) => x.adesuaId.toLowerCase() === adesuaId.trim().toLowerCase(),
        );
        if (!u) return { ok: false, error: "No account with that Adesua ID." };
        if (u.pin !== pin) return { ok: false, error: "Incorrect PIN." };
        if (u.status === "suspended")
          return { ok: false, error: "This account is suspended." };
        set((s) => ({
          currentUserId: u.id,
          users: s.users.map((x) =>
            x.id === u.id ? { ...x, online: true, lastSeen: now() } : x,
          ),
        }));
        return { ok: true };
      },

      signOut: () =>
        set((s) => ({
          currentUserId: null,
          users: s.users.map((x) =>
            x.id === s.currentUserId ? { ...x, online: false } : x,
          ),
        })),

      updateUser: (id, patch) =>
        set((s) => ({
          users: s.users.map((u) => (u.id === id ? { ...u, ...patch } : u)),
        })),

      setUserStatus: (id, status, note) => {
        const user = get().users.find((u) => u.id === id);
        set((s) => ({
          users: s.users.map((u) => (u.id === id ? { ...u, status } : u)),
          notifications: [
            {
              id: uid(),
              audience: id,
              kind: "system",
              title:
                status === "approved"
                  ? "Account approved"
                  : status === "rejected"
                    ? "Account rejected"
                    : `Account ${status}`,
              body:
                note ??
                (status === "approved"
                  ? "Your account has been approved. Your dashboard is now open."
                  : `Your account status is now ${status}.`),
              createdAt: now(),
              read: false,
            },
            ...s.notifications,
          ],
          audit: [
            {
              id: uid(),
              action: `Set status ${status}`,
              target: user?.name ?? id,
              at: now(),
            },
            ...s.audit,
          ],
        }));
      },

      requestInfo: (id, message) =>
        set((s) => ({
          users: s.users.map((u) =>
            u.id === id ? { ...u, status: "info_requested" } : u,
          ),
          notifications: [
            {
              id: uid(),
              audience: id,
              kind: "verification",
              title: "Additional information required",
              body: message,
              createdAt: now(),
              read: false,
              needsResponse: true,
            },
            ...s.notifications,
          ],
        })),

      respondToRequest: (notificationId, message, docs) =>
        set((s) => {
          const n = s.notifications.find((x) => x.id === notificationId);
          const userId = n?.audience as string;
          const stamped = docs.map((d) => ({ ...d, uploadedAt: now() }));
          return {
            notifications: [
              {
                id: uid(),
                audience: "admin",
                kind: "reply",
                title: "Verification response received",
                body: message,
                createdAt: now(),
                read: false,
                fromUserId: userId,
              },
              ...s.notifications.map((x) =>
                x.id === notificationId
                  ? {
                      ...x,
                      needsResponse: false,
                      response: { message, docs: stamped, at: now() },
                    }
                  : x,
              ),
            ],
            users: s.users.map((u) =>
              u.id === userId
                ? { ...u, documents: [...u.documents, ...stamped] }
                : u,
            ),
          };
        }),

      deleteUser: (id) =>
        set((s) => ({
          users: s.users.filter((u) => u.id !== id),
          currentUserId: s.currentUserId === id ? null : s.currentUserId,
        })),

      notify: (n) =>
        set((s) => ({
          notifications: [
            { ...n, id: uid(), createdAt: now(), read: false },
            ...s.notifications,
          ],
        })),

      markRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n,
          ),
        })),

      saveBook: (b) =>
        set((s) => ({
          books: s.books.some((x) => x.id === b.id)
            ? s.books.map((x) => (x.id === b.id ? b : x))
            : [b, ...s.books],
        })),
      removeBook: (id) =>
        set((s) => ({ books: s.books.filter((b) => b.id !== id) })),

      saveCareer: (c) =>
        set((s) => ({
          careers: s.careers.some((x) => x.id === c.id)
            ? s.careers.map((x) => (x.id === c.id ? c : x))
            : [c, ...s.careers],
        })),
      removeCareer: (id) =>
        set((s) => ({ careers: s.careers.filter((c) => c.id !== id) })),

      saveInstitution: (i) =>
        set((s) => ({
          institutions: s.institutions.some((x) => x.id === i.id)
            ? s.institutions.map((x) => (x.id === i.id ? i : x))
            : [i, ...s.institutions],
        })),
      removeInstitution: (id) =>
        set((s) => ({
          institutions: s.institutions.filter((i) => i.id !== id),
        })),

      saveScholarship: (sc) =>
        set((s) => ({
          scholarships: s.scholarships.some((x) => x.id === sc.id)
            ? s.scholarships.map((x) => (x.id === sc.id ? sc : x))
            : [sc, ...s.scholarships],
        })),
      removeScholarship: (id) =>
        set((s) => ({
          scholarships: s.scholarships.filter((x) => x.id !== id),
        })),

      saveAnnouncement: (a) =>
        set((s) => ({
          announcements: s.announcements.some((x) => x.id === a.id)
            ? s.announcements.map((x) => (x.id === a.id ? a : x))
            : [a, ...s.announcements],
        })),
      removeAnnouncement: (id) =>
        set((s) => ({
          announcements: s.announcements.filter((a) => a.id !== id),
        })),

      setSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),

      log: (action, target) =>
        set((s) => ({
          audit: [{ id: uid(), action, target, at: now() }, ...s.audit],
        })),

      toggleSaved: (kind, id) =>
        set((s) => {
          const key = s.currentUserId ?? "anon";
          const cur = s.saved[key] ?? emptySaved;
          const list = cur[kind];
          return {
            saved: {
              ...s.saved,
              [key]: {
                ...cur,
                [kind]: list.includes(id)
                  ? list.filter((x) => x !== id)
                  : [...list, id],
              },
            },
          };
        }),

      setProgress: (patch) =>
        set((s) => {
          const key = s.currentUserId ?? "anon";
          return {
            progress: {
              ...s.progress,
              [key]: { ...(s.progress[key] ?? emptyProgress), ...patch },
            },
          };
        }),

      setSubscription: (plan) =>
        set((s) => ({
          users: s.users.map((u) =>
            u.id === s.currentUserId ? { ...u, plan } : u,
          ),
        })),

      hasAccess: (need) => {
        const s = get();
        if (s.settings.testMode) return true;
        const u = s.currentUser();
        if (!u) return need === "free";
        return planRank[u.plan] >= needRank[need];
      },
    }),
    { name: "adesua-store" },
  ),
);

export function useProgress() {
  return useApp(
    (s) => s.progress[s.currentUserId ?? "anon"] ?? emptyProgress,
  );
}
export function useSaved() {
  return useApp((s) => s.saved[s.currentUserId ?? "anon"] ?? emptySaved);
}
export { emptyProgress, emptySaved, uid, now };
