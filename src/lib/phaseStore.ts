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

// Default activation times: Phase 3 in 6 hours, Phase 4 in 12 hours (or customizable)
const now = Date.now();
const defaultP3 = new Date(now + 6 * 60 * 60 * 1000).toISOString();
const defaultP4 = new Date(now + 12 * 60 * 60 * 1000).toISOString();

export const usePhaseStore = create<PhaseScheduleState>((set, get) => {
  const saved = localStorage.getItem(PHASE_STORE_KEY);
  const parsed = saved ? JSON.parse(saved) : null;

  return {
    phase3Active: parsed?.phase3Active ?? true, // Active by default or auto-activated when due
    phase4Active: parsed?.phase4Active ?? true,
    scheduledPhase3Time: parsed?.scheduledPhase3Time || defaultP3,
    scheduledPhase4Time: parsed?.scheduledPhase4Time || defaultP4,
    autoUpdateEnabled: parsed?.autoUpdateEnabled ?? true,
    lastAutoUpdateCheck: parsed?.lastAutoUpdateCheck || new Date().toISOString(),

    setPhaseSchedule: (phase: 3 | 4, isoDateOrHours: string | number) => {
      let targetIso: string;
      if (typeof isoDateOrHours === "number") {
        targetIso = new Date(Date.now() + isoDateOrHours * 60 * 60 * 1000).toISOString();
      } else {
        targetIso = new Date(isoDateOrHours).toISOString();
      }

      const state = get();
      const updated = {
        ...state,
        [phase === 3 ? "scheduledPhase3Time" : "scheduledPhase4Time"]: targetIso,
      };
      localStorage.setItem(PHASE_STORE_KEY, JSON.stringify(updated));
      set(updated);
    },

    togglePhaseActive: (phase: 3 | 4, active: boolean) => {
      const state = get();
      const updated = {
        ...state,
        [phase === 3 ? "phase3Active" : "phase4Active"]: active,
      };
      localStorage.setItem(PHASE_STORE_KEY, JSON.stringify(updated));
      set(updated);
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
        localStorage.setItem(PHASE_STORE_KEY, JSON.stringify(updated));
        set(updated);
      }
    },
  };
});
