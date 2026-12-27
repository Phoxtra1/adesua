import { create } from "zustand";

const PHASE_STORE_KEY = "adesua-phase-config-v2";

export interface PhaseScheduleState {
  phase3Active: boolean;
  phase4Active: boolean;
  scheduledPhase3Time: string; // ISO date string
  scheduledPhase4Time: string; // ISO date string
  autoUpdateEnabled: boolean;
  lastAutoUpdateCheck: string;

  setPhaseSchedule: (phase: 3 | 4, isoDateOrHours: string | number) => void;
  togglePhaseActive: (phase: 3 | 4, active: boolean) => void;
  checkAutoUpdates: () => void;
}

type PersistedPhaseConfig = Partial<
  Pick<
    PhaseScheduleState,
    | "phase3Active"
    | "phase4Active"
    | "scheduledPhase3Time"
    | "scheduledPhase4Time"
    | "autoUpdateEnabled"
    | "lastAutoUpdateCheck"
  >
>;

// Default activation times: Phase 3 in 6 hours, Phase 4 in 12 hours (or customizable).
const now = Date.now();
const defaultP3 = new Date(now + 6 * 60 * 60 * 1000).toISOString();
const defaultP4 = new Date(now + 12 * 60 * 60 * 1000).toISOString();

function isValidDateString(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

/**
 * Browser storage is optional state, never a prerequisite for mounting the
 * administrative console. Invalid or blocked storage must not crash startup.
 */
function readPersistedPhaseConfig(): PersistedPhaseConfig {
  if (typeof localStorage === "undefined") return {};

  let raw: string | null;
  try {
    raw = localStorage.getItem(PHASE_STORE_KEY);
  } catch (error) {
    console.warn("[Adesua] Could not read phase settings; using defaults.", error);
    return {};
  }

  if (!raw) return {};

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Saved phase settings are not a valid object.");
    }

    const value = parsed as Record<string, unknown>;
    return {
      ...(typeof value.phase3Active === "boolean" ? { phase3Active: value.phase3Active } : {}),
      ...(typeof value.phase4Active === "boolean" ? { phase4Active: value.phase4Active } : {}),
      ...(isValidDateString(value.scheduledPhase3Time) ? { scheduledPhase3Time: value.scheduledPhase3Time } : {}),
      ...(isValidDateString(value.scheduledPhase4Time) ? { scheduledPhase4Time: value.scheduledPhase4Time } : {}),
      ...(typeof value.autoUpdateEnabled === "boolean" ? { autoUpdateEnabled: value.autoUpdateEnabled } : {}),
      ...(isValidDateString(value.lastAutoUpdateCheck) ? { lastAutoUpdateCheck: value.lastAutoUpdateCheck } : {}),
    };
  } catch (error) {
    console.warn("[Adesua] Discarding invalid saved phase settings; using defaults.", error);
    try {
      localStorage.removeItem(PHASE_STORE_KEY);
    } catch {
      // Ignore storage restrictions; the in-memory defaults remain usable.
    }
    return {};
  }
}

function persistPhaseConfig(state: PhaseScheduleState): void {
  if (typeof localStorage === "undefined") return;
  const persisted: PersistedPhaseConfig = {
    phase3Active: state.phase3Active,
    phase4Active: state.phase4Active,
    scheduledPhase3Time: state.scheduledPhase3Time,
    scheduledPhase4Time: state.scheduledPhase4Time,
    autoUpdateEnabled: state.autoUpdateEnabled,
    lastAutoUpdateCheck: state.lastAutoUpdateCheck,
  };
  try {
    localStorage.setItem(PHASE_STORE_KEY, JSON.stringify(persisted));
  } catch (error) {
    console.warn("[Adesua] Could not persist phase settings; current session remains usable.", error);
  }
}

export const usePhaseStore = create<PhaseScheduleState>((set, get) => {
  const saved = readPersistedPhaseConfig();

  return {
    phase3Active: saved.phase3Active ?? true,
    phase4Active: saved.phase4Active ?? true,
    scheduledPhase3Time: saved.scheduledPhase3Time || defaultP3,
    scheduledPhase4Time: saved.scheduledPhase4Time || defaultP4,
    autoUpdateEnabled: saved.autoUpdateEnabled ?? true,
    lastAutoUpdateCheck: saved.lastAutoUpdateCheck || new Date().toISOString(),

    setPhaseSchedule: (phase: 3 | 4, isoDateOrHours: string | number) => {
      const targetDate = typeof isoDateOrHours === "number"
        ? new Date(Date.now() + isoDateOrHours * 60 * 60 * 1000)
        : new Date(isoDateOrHours);
      if (!Number.isFinite(targetDate.getTime())) {
        throw new Error("Enter a valid phase activation date or number of hours.");
      }

      const updated = {
        ...get(),
        [phase === 3 ? "scheduledPhase3Time" : "scheduledPhase4Time"]: targetDate.toISOString(),
      };
      set(updated);
      persistPhaseConfig(updated);
    },

    togglePhaseActive: (phase: 3 | 4, active: boolean) => {
      const updated = {
        ...get(),
        [phase === 3 ? "phase3Active" : "phase4Active"]: active,
      };
      set(updated);
      persistPhaseConfig(updated);
    },

    checkAutoUpdates: () => {
      const state = get();
      if (!state.autoUpdateEnabled) return;

      const currentTime = Date.now();
      const p3Time = new Date(state.scheduledPhase3Time).getTime();
      const p4Time = new Date(state.scheduledPhase4Time).getTime();

      let p3 = state.phase3Active;
      let p4 = state.phase4Active;

      if (!p3 && currentTime >= p3Time) p3 = true;
      if (!p4 && currentTime >= p4Time) p4 = true;

      if (p3 !== state.phase3Active || p4 !== state.phase4Active) {
        const updated = {
          ...state,
          phase3Active: p3,
          phase4Active: p4,
          lastAutoUpdateCheck: new Date().toISOString(),
        };
        set(updated);
        persistPhaseConfig(updated);
      }
    },
  };
});
