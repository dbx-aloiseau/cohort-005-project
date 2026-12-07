import { loadFull, loadLocked } from "./lib/load";
import { getCommentById } from "./lib/thread";
import { markLessonComplete as markComplete } from "./lib/progress";
import {
  parseQuizAnswers as parseAnswers,
  submit,
  type QuizSubmission,
  type SubmitQuizResult,
} from "./lib/submit-quiz";

/** The Lesson page for someone who cannot view its content; null if not found. */
export const loadLockedLesson = loadLocked;

/** The Lesson page for someone who can view its content; null if not found. */
export const loadFullLesson = loadFull;

export type LockedLessonData = NonNullable<ReturnType<typeof loadLocked>>;
export type FullLessonData = NonNullable<Awaited<ReturnType<typeof loadFull>>>;

/** The Lesson a comment belongs to, or undefined if there is no such comment. */
export function commentLessonId(commentId: number): number | undefined {
  return getCommentById(commentId)?.lessonId;
}

export function markLessonComplete(
  userId: number,
  lessonId: number,
  now: Date
): void {
  markComplete(userId, lessonId, now);
}

export type { QuizSubmission, SubmitQuizResult };

/**
 * The chosen option per question, from form fields named
 * "question-{questionId}" whose value is the option id.
 */
export function parseQuizAnswers(
  entries: Iterable<[string, FormDataEntryValue]>
): Record<number, number> {
  return parseAnswers(entries);
}

/** Scores and records a quiz attempt from the submitted form entries. */
export function submitQuiz(submission: QuizSubmission): SubmitQuizResult {
  return submit(submission);
}
