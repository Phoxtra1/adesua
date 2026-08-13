import { useApp } from "@/lib/store";
import type { AssessmentResult } from "@/lib/types";

export const assessmentService = {
  getHistory(): AssessmentResult[] {
    const store = useApp.getState();
    const uid = store.currentUserId;
    if (!uid) return [];
    return store.progress[uid]?.assessments ?? [];
  },

  async saveAssessment(
    section: string,
    score: number,
    total: number,
    answers: Record<string, number>,
  ): Promise<void> {
    const store = useApp.getState();
    await store.recordAssessment(section, score, total, answers);
  }
};
