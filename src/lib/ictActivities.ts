export * from "@/lib/learningActivities";
import { getLearningActivityForLesson, type LearningActivity, type LearningSample } from "@/lib/learningActivities";
import type { Book, Lesson } from "@/lib/types";

export type IctActivity = LearningActivity;
export type IctSample = LearningSample;

export function getIctActivityForLesson(
  book: Book,
  lesson?: Lesson,
  userLevel?: string
): LearningActivity {
  return getLearningActivityForLesson(book, lesson, userLevel);
}
