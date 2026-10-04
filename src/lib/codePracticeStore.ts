import { create } from "zustand";
import { CODE_PRACTICE_CATALOG, type Technology, type PracticeLesson } from "./codePracticeData";
import { useApp } from "./store";

interface CodePracticeState {
  activeTechId: string;
  activeLessonId: string;
  activeStep: "learn" | "try" | "challenge" | "build";
  userCode: Record<string, string>;
  completedLessons: string[];
  completedChallenges: string[];
  completedProjects: string[];
  completedOrientations: string[];
  
  setActiveTech: (techId: string) => void;
  setActiveLesson: (lessonId: string) => void;
  setActiveStep: (step: "learn" | "try" | "challenge" | "build") => void;
  setCode: (lessonId: string, code: string) => void;
  resetCode: (lessonId: string, starterCode: string) => void;
  completeLesson: (lessonId: string) => void;
  completeChallenge: (lessonId: string) => void;
  completeProject: (projectId: string) => void;
  completeOrientation: (techId: string) => void;
  getLessonProgress: (techId: string) => number;
  isOrientationCompleted: (techId: string) => boolean;
  isTrackCompleted: (techId: string) => boolean;
}

const STORAGE_KEY = "adesua_code_practice_state_v1";

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

function saveState(state: Partial<CodePracticeState>) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        userCode: state.userCode,
        completedLessons: state.completedLessons,
        completedChallenges: state.completedChallenges,
        completedProjects: state.completedProjects,
        completedOrientations: state.completedOrientations,
        activeTechId: state.activeTechId,
      })
    );
  } catch {}
}

const saved = loadSavedState() || {};

export const useCodePractice = create<CodePracticeState>()((set, get) => ({
  activeTechId: saved.activeTechId || "python",
  activeLessonId: "py-intro-1",
  activeStep: "learn",
  userCode: saved.userCode || {},
  completedLessons: saved.completedLessons || [],
  completedChallenges: saved.completedChallenges || [],
  completedProjects: saved.completedProjects || [],
  completedOrientations: saved.completedOrientations || [],

  setActiveTech: (techId) => {
    const tech = CODE_PRACTICE_CATALOG.find((t) => t.id === techId);
    const firstLesson = tech?.lessons[0]?.id || "";
    set({ activeTechId: techId, activeLessonId: firstLesson, activeStep: "learn" });
    saveState(get());
  },

  setActiveLesson: (lessonId) => {
    set({ activeLessonId: lessonId, activeStep: "learn" });
  },

  setActiveStep: (step) => {
    set({ activeStep: step });
  },

  setCode: (lessonId, code) => {
    const nextUserCode = { ...get().userCode, [lessonId]: code };
    set({ userCode: nextUserCode });
    saveState({ ...get(), userCode: nextUserCode });
  },

  resetCode: (lessonId, starterCode) => {
    const nextUserCode = { ...get().userCode, [lessonId]: starterCode };
    set({ userCode: nextUserCode });
    saveState({ ...get(), userCode: nextUserCode });
  },

  completeLesson: (lessonId) => {
    const { completedLessons } = get();
    if (!completedLessons.includes(lessonId)) {
      const nextCompleted = [...completedLessons, lessonId];
      set({ completedLessons: nextCompleted });
      saveState({ ...get(), completedLessons: nextCompleted });

      // Sync completed count with main Adesua progress and record activity log
      try {
        const appState = useApp.getState();
        appState.setProgress({ completedLessons: nextCompleted.length });
        if (appState.currentUserId) {
          void appState.recordUserActivity({
            userId: appState.currentUserId,
            type: "career_activity",
            action: "Completed Code Practice Exercise",
            details: `Lesson ID: ${lessonId}`,
            itemId: lessonId,
          });
        }
      } catch {}
    }
  },

  completeChallenge: (lessonId) => {
    const { completedChallenges } = get();
    if (!completedChallenges.includes(lessonId)) {
      const nextCompleted = [...completedChallenges, lessonId];
      set({ completedChallenges: nextCompleted });
      saveState({ ...get(), completedChallenges: nextCompleted });
    }
    get().completeLesson(lessonId);
  },

  completeProject: (projectId) => {
    const { completedProjects } = get();
    if (!completedProjects.includes(projectId)) {
      const nextProjects = [...completedProjects, projectId];
      set({ completedProjects: nextProjects });
      saveState({ ...get(), completedProjects: nextProjects });
    }
  },

  completeOrientation: (techId) => {
    const { completedOrientations } = get();
    if (!completedOrientations.includes(techId)) {
      const nextOrientations = [...completedOrientations, techId];
      set({ completedOrientations: nextOrientations });
      saveState({ ...get(), completedOrientations: nextOrientations });
    }
  },

  getLessonProgress: (techId) => {
    const tech = CODE_PRACTICE_CATALOG.find((t) => t.id === techId);
    if (!tech || tech.lessons.length === 0) return 0;
    const { completedLessons } = get();
    const done = tech.lessons.filter((l) => completedLessons.includes(l.id)).length;
    return Math.round((done / tech.lessons.length) * 100);
  },

  isOrientationCompleted: (techId) => {
    return get().completedOrientations.includes(techId);
  },

  isTrackCompleted: (techId) => {
    const tech = CODE_PRACTICE_CATALOG.find((t) => t.id === techId);
    if (!tech || tech.lessons.length === 0) return false;
    const { completedLessons } = get();
    return tech.lessons.every((l) => completedLessons.includes(l.id));
  },
}));
