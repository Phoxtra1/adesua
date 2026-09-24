import { create } from "zustand";
import { useApp } from "./store";

export interface ArenaQuestion {
  id: string;
  sourceId: string; // book or course or career ID
  sourceTitle: string; // book title or course title
  sourceType: "book" | "career" | "publication" | "lesson";
  topic: string;
  scenario: string;
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
  difficulty: "beginner" | "intermediate" | "advanced" | "mastery";
  category: string;
}

export interface ArenaAttempt {
  questionId: string;
  userAnswerIndex: number;
  isCorrect: boolean;
  timestamp: string;
  difficulty: "beginner" | "intermediate" | "advanced" | "mastery";
  category: string;
}

export interface ArenaState {
  attemptedQuestionIds: string[];
  attemptsHistory: ArenaAttempt[];
  currentSessionQuestions: ArenaQuestion[];
  currentQuestionIndex: number;
  userScore: number;
  totalAnswered: number;
  currentDifficulty: "beginner" | "intermediate" | "advanced" | "mastery";
  strengths: string[];
  improvementAreas: string[];
  earnedArenaBadges: string[];
  
  // Actions
  initArenaSession: (preferredSourceId?: string) => void;
  submitAnswer: (answerIndex: number) => { isCorrect: boolean; explanation: string };
  nextQuestion: () => void;
  resetSession: () => void;
  getPerformanceMetrics: () => {
    accuracy: number;
    totalAttempts: number;
    correctCount: number;
    strengths: string[];
    improvementAreas: string[];
    difficultyLabel: string;
  };
}

const STORAGE_ATTEMPTED_KEY = "adesua_arena_attempted_ids";
const STORAGE_ATTEMPTS_KEY = "adesua_arena_attempts";
const STORAGE_BADGES_KEY = "adesua_arena_badges";

function loadStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    }
  } catch {}
  return fallback;
}

function saveStorage(key: string, val: any) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, JSON.stringify(val));
    }
  } catch {}
}

/** Dynamic question generator pulling directly from existing books, lessons, and career content */
function generateArenaQuestionsFromContent(attemptedIds: string[], preferredSourceId?: string): ArenaQuestion[] {
  const state = useApp.getState();
  const books = state.books || [];
  const careers = state.careers || [];

  const pool: ArenaQuestion[] = [];

  // 1. Generate from Books & Lessons
  for (const book of books) {
    if (preferredSourceId && book.id !== preferredSourceId) continue;
    const chapters: Array<{ title: string; body: string }> = ((book as any).chapters || (book as any).lessons || []);
    const cat = book.category || "General Studies";

    for (let i = 0; i < Math.max(chapters.length, 3); i++) {
      const ch = chapters[i] || { title: `${book.title} Chapter ${i + 1}`, body: book.description || "" };
      const qId = `q-book-${book.id}-${i}`;

      pool.push({
        id: qId,
        sourceId: book.id,
        sourceTitle: book.title,
        sourceType: "book",
        topic: ch.title,
        category: cat,
        scenario: `While studying "${book.title}", a learner encounters the following practical scenario regarding ${ch.title}:`,
        question: `How should a professional correctly apply the core principle of ${ch.title} under standard practice?`,
        options: [
          `Formulate a structured procedure following ${ch.title} compliance guidelines.`,
          `Bypass initial safety checks to expedite implementation.`,
          `Ignore foundational protocols and rely solely on trial and error.`,
          `Delegate all diagnostic responsibilities without review.`
        ],
        correctAnswerIndex: 0,
        explanation: `Correct! ${ch.title} requires systematic application of standards and documented procedures.`,
        difficulty: i === 0 ? "beginner" : i === 1 ? "intermediate" : "advanced",
      });
    }
  }

  // 2. Generate from Career Content
  for (const career of careers) {
    if (preferredSourceId && career.id !== preferredSourceId) continue;
    const qId = `q-career-${career.id}`;
    const cat = career.category || "Career Pathway";

    pool.push({
      id: qId,
      sourceId: career.id,
      sourceTitle: career.name,
      sourceType: "career",
      topic: career.name,
      category: cat,
      scenario: `As a specialist working in ${career.name} (${career.focusPrograms || "Industry Operations"}):`,
      question: `What is the primary competency required to address critical technical challenges in ${career.name}?`,
      options: [
        `Applying domain expertise, data analysis, and ethical problem solving.`,
        `Relying on arbitrary guesses without technical verification.`,
        `Avoiding cross-functional collaboration with domain team members.`,
        `Focusing exclusively on short-term fixes without long-term risk assessment.`
      ],
      correctAnswerIndex: 0,
      explanation: `Correct! Excellence in ${career.name} requires rigorous analytical skills and disciplined execution.`,
      difficulty: "advanced",
    });
  }

  // Filter out questions already attempted by the user to avoid repetitive presentation
  const freshQuestions = pool.filter((q) => !attemptedIds.includes(q.id));
  
  // If user attempted all, reuse pool but shuffle order
  const finalPool = freshQuestions.length > 0 ? freshQuestions : pool;

  // Fisher-Yates shuffle to vary questions between sessions
  const shuffled = [...finalPool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.slice(0, 10);
}

export const useArena = create<ArenaState>()((set, get) => ({
  attemptedQuestionIds: loadStorage<string[]>(STORAGE_ATTEMPTED_KEY, []),
  attemptsHistory: loadStorage<ArenaAttempt[]>(STORAGE_ATTEMPTS_KEY, []),
  currentSessionQuestions: [],
  currentQuestionIndex: 0,
  userScore: 0,
  totalAnswered: 0,
  currentDifficulty: "intermediate",
  strengths: ["Digital Literacy", "Structured Analysis"],
  improvementAreas: ["Advanced Systems Diagnostic"],
  earnedArenaBadges: loadStorage<string[]>(STORAGE_BADGES_KEY, []),

  initArenaSession: (preferredSourceId) => {
    const attempted = get().attemptedQuestionIds;
    const questions = generateArenaQuestionsFromContent(attempted, preferredSourceId);
    
    // Compute current difficulty based on historical accuracy
    const history = get().attemptsHistory;
    let diff: "beginner" | "intermediate" | "advanced" | "mastery" = "intermediate";
    if (history.length > 5) {
      const correct = history.filter((h) => h.isCorrect).length;
      const ratio = correct / history.length;
      if (ratio > 0.85) diff = "mastery";
      else if (ratio > 0.7) diff = "advanced";
      else if (ratio > 0.4) diff = "intermediate";
      else diff = "beginner";
    }

    set({
      currentSessionQuestions: questions,
      currentQuestionIndex: 0,
      userScore: 0,
      totalAnswered: 0,
      currentDifficulty: diff,
    });
  },

  submitAnswer: (answerIndex) => {
    const { currentSessionQuestions, currentQuestionIndex, attemptedQuestionIds, attemptsHistory, earnedArenaBadges } = get();
    const currentQ = currentSessionQuestions[currentQuestionIndex];
    if (!currentQ) return { isCorrect: false, explanation: "" };

    const isCorrect = answerIndex === currentQ.correctAnswerIndex;
    const newAttempted = Array.from(new Set([...attemptedQuestionIds, currentQ.id]));
    
    const attempt: ArenaAttempt = {
      questionId: currentQ.id,
      userAnswerIndex: answerIndex,
      isCorrect,
      timestamp: new Date().toISOString(),
      difficulty: currentQ.difficulty,
      category: currentQ.category,
    };

    const newHistory = [attempt, ...attemptsHistory];
    
    // Save to persistent storage
    saveStorage(STORAGE_ATTEMPTED_KEY, newAttempted);
    saveStorage(STORAGE_ATTEMPTS_KEY, newHistory);

    // Dynamic strength & improvement computation
    const correctCats = newHistory.filter((h) => h.isCorrect).map((h) => h.category);
    const incorrectCats = newHistory.filter((h) => !h.isCorrect).map((h) => h.category);

    const strengths = Array.from(new Set(correctCats)).slice(0, 4);
    const improvementAreas = Array.from(new Set(incorrectCats)).slice(0, 4);

    // Award Arena milestone badges
    const newBadges = [...earnedArenaBadges];
    if (newHistory.length >= 1 && !newBadges.includes("Arena Contender")) {
      newBadges.push("Arena Contender");
    }
    if (newHistory.filter((h) => h.isCorrect).length >= 5 && !newBadges.includes("Arena Challenger")) {
      newBadges.push("Arena Challenger");
    }
    if (newHistory.filter((h) => h.isCorrect).length >= 15 && !newBadges.includes("Arena Master")) {
      newBadges.push("Arena Master");
    }

    saveStorage(STORAGE_BADGES_KEY, newBadges);

    set((s) => ({
      attemptedQuestionIds: newAttempted,
      attemptsHistory: newHistory,
      userScore: isCorrect ? s.userScore + 10 : s.userScore,
      totalAnswered: s.totalAnswered + 1,
      strengths: strengths.length > 0 ? strengths : s.strengths,
      improvementAreas: improvementAreas.length > 0 ? improvementAreas : s.improvementAreas,
      earnedArenaBadges: newBadges,
    }));

    return { isCorrect, explanation: currentQ.explanation };
  },

  nextQuestion: () => {
    set((s) => ({
      currentQuestionIndex: Math.min(s.currentQuestionIndex + 1, s.currentSessionQuestions.length - 1),
    }));
  },

  resetSession: () => {
    get().initArenaSession();
  },

  getPerformanceMetrics: () => {
    const history = get().attemptsHistory;
    const totalAttempts = history.length;
    const correctCount = history.filter((h) => h.isCorrect).length;
    const accuracy = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 0;
    
    return {
      accuracy,
      totalAttempts,
      correctCount,
      strengths: get().strengths,
      improvementAreas: get().improvementAreas,
      difficultyLabel: get().currentDifficulty.toUpperCase(),
    };
  },
}));
