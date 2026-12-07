import { db } from "~/db";
import { quizzes } from "~/db/schema";
import { eq } from "drizzle-orm";
import { computeResult } from "./quiz";

/**
 * The chosen option per question, from form fields named
 * "question-{questionId}" whose value is the option id.
 */
export function parseQuizAnswers(
  entries: Iterable<[string, FormDataEntryValue]>
): Record<number, number> {
  const selectedAnswers: Record<number, number> = {};
  for (const [key, value] of entries) {
    if (key.startsWith("question-")) {
      const questionId = Number(key.replace("question-", ""));
      const optionId = Number(value);
      if (!isNaN(questionId) && !isNaN(optionId)) {
        selectedAnswers[questionId] = optionId;
      }
    }
  }
  return selectedAnswers;
}

export type SubmitQuizResult =
  | { ok: true; quizResult: NonNullable<ReturnType<typeof computeResult>> }
  | { ok: false; reason: "not-found" | "scoring-failed" };

export type QuizSubmission = {
  userId: number;
  lessonId: number;
  quizId: number;
  entries: Iterable<[string, FormDataEntryValue]>;
};

export function submit({
  userId,
  lessonId,
  quizId,
  entries,
}: QuizSubmission): SubmitQuizResult {
  // Scope the quiz to this lesson so a quiz elsewhere can't be reached by
  // posting its id to this route.
  const quiz = db.select().from(quizzes).where(eq(quizzes.id, quizId)).get();
  if (!quiz || quiz.lessonId !== lessonId) {
    return { ok: false, reason: "not-found" };
  }
  const quizResult = computeResult(userId, quizId, parseQuizAnswers(entries));
  if (!quizResult) return { ok: false, reason: "scoring-failed" };
  return { ok: true, quizResult };
}
