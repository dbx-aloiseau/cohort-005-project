import { db } from "~/db";
import type { DenialReason } from "~/modules/permissions/course-permissions.server";
import { isBookmarked } from "~/lib/bookmarks.server";
import { getNote } from "~/lib/notes.server";
import { renderMarkdown } from "~/lib/markdown.server";
import {
  flattenCourseLessons,
  getCourseWithDetails,
  getLessonById,
  getModuleById,
  getUserById,
} from "./course-outline";
import {
  calculateWatchProgress,
  getLastWatchPosition,
  getLessonProgress,
  getLessonProgressForCourse,
  markLessonInProgress,
} from "./progress";
import { getLessonThread, renderThread } from "./thread";
import {
  getBestAttempt,
  getQuizByLessonId,
  getQuizWithQuestions,
} from "./quiz";

function findLesson(courseId: number, lessonId: number) {
  const courseWithDetails = getCourseWithDetails(courseId);
  const lesson = getLessonById(lessonId);
  const mod = lesson ? getModuleById(lesson.moduleId) : undefined;
  if (!courseWithDetails || !lesson || !mod) return null;

  const curriculum = courseWithDetails.modules.map((m) => ({
    id: m.id,
    title: m.title,
    lessons: m.lessons.map((l) => ({
      id: l.id,
      title: l.title,
    })),
  }));
  const course = {
    id: courseWithDetails.id,
    title: courseWithDetails.title,
    slug: courseWithDetails.slug,
  };
  return { courseWithDetails, course, lesson, mod, curriculum };
}

// Someone who can't view the content gets the lesson's title, its module and
// the course outline — never the body, video or quiz — plus the reason, so
// the page can show the right call to action.
export function loadLocked(
  courseId: number,
  lessonId: number,
  access: { enrolled: boolean; lockedReason: DenialReason }
) {
  const found = findLesson(courseId, lessonId);
  if (!found) return null;
  const { course, curriculum, mod, lesson } = found;
  return {
    view: "locked" as const,
    course,
    curriculum,
    module: { id: mod.id, title: mod.title },
    lesson: { id: lesson.id, title: lesson.title },
    enrolled: access.enrolled,
    lockedReason: access.lockedReason,
  };
}

function readProgress({
  currentUserId,
  canTake,
  courseId,
  lesson,
}: {
  currentUserId: number | null;
  canTake: boolean;
  courseId: number;
  lesson: {
    id: number;
    videoUrl: string | null;
    durationMinutes: number | null;
  };
}) {
  let lessonStatus: string | null = null;
  let lastWatchPosition = 0;
  let watchProgress = 0;
  const lessonProgressMap: Record<number, string> = {};

  // Progress is recorded only for people who can take the course, so a
  // Student under a Country Lock gets none.
  if (currentUserId && canTake) {
    markLessonInProgress(currentUserId, lesson.id);
    const progress = getLessonProgress(currentUserId, lesson.id);
    lessonStatus = progress?.status ?? null;

    for (const record of getLessonProgressForCourse(currentUserId, courseId)) {
      lessonProgressMap[record.lessonId] = record.status;
    }

    if (lesson.videoUrl) {
      lastWatchPosition = getLastWatchPosition(currentUserId, lesson.id);
      const videoDurationSeconds = (lesson.durationMinutes ?? 0) * 60;
      if (videoDurationSeconds > 0) {
        watchProgress = calculateWatchProgress(
          currentUserId,
          lesson.id,
          videoDurationSeconds
        );
      }
    }
  }
  return { lessonStatus, lastWatchPosition, watchProgress, lessonProgressMap };
}

function readQuiz(lessonId: number, currentUserId: number | null) {
  const quizRecord = getQuizByLessonId(lessonId);
  if (!quizRecord) return { quiz: null, bestAttempt: null };

  const quizData = getQuizWithQuestions(quizRecord.id);
  // Strip isCorrect from options so answers aren't leaked to the client
  const quiz = quizData
    ? {
        id: quizData.id,
        title: quizData.title,
        passingScore: quizData.passingScore,
        questions: quizData.questions.map((q) => ({
          id: q.id,
          questionText: q.questionText,
          questionType: q.questionType,
          position: q.position,
          options: q.options.map((o) => ({
            id: o.id,
            optionText: o.optionText,
          })),
        })),
      }
    : null;

  const best = currentUserId
    ? getBestAttempt(currentUserId, quizRecord.id)
    : undefined;
  const bestAttempt = best ? { score: best.score, passed: best.passed } : null;
  return { quiz, bestAttempt };
}

function adjacentLessons<T extends { id: number }>(
  allLessons: T[],
  lessonId: number
) {
  const currentIndex = allLessons.findIndex((l) => l.id === lessonId);
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;
  return { prevLesson, nextLesson };
}

// Only for someone who can view the content: comments, Bookmarks and Notes
// are confidential to the course.
export async function loadFull(
  courseId: number,
  lessonId: number,
  access: {
    currentUserId: number | null;
    enrolled: boolean;
    canTake: boolean;
    canModerate: boolean;
    instructorId: number;
  }
) {
  const found = findLesson(courseId, lessonId);
  if (!found) return null;
  const { courseWithDetails, course, curriculum, mod, lesson } = found;
  const { currentUserId } = access;

  const progress = readProgress({
    currentUserId,
    canTake: access.canTake,
    courseId,
    lesson,
  });
  const instructor = getUserById(access.instructorId);
  const comments = await renderThread(getLessonThread(lessonId));
  const bookmarked = currentUserId
    ? isBookmarked(db, currentUserId, lessonId)
    : false;
  const note = currentUserId ? getNote(db, currentUserId, lessonId) : undefined;
  const contentHtml = lesson.content
    ? await renderMarkdown(lesson.content)
    : null;

  return {
    view: "full" as const,
    course,
    curriculum,
    module: { id: mod.id, title: mod.title },
    lesson,
    contentHtml,
    ...progress,
    enrolled: access.enrolled,
    currentUserId,
    ...adjacentLessons(flattenCourseLessons(courseWithDetails), lessonId),
    ...readQuiz(lessonId, currentUserId),
    comments,
    canModerate: access.canModerate,
    instructorName: instructor?.name ?? "your instructor",
    bookmarked,
    note: note ? { body: note.body, updatedAt: note.updatedAt } : null,
  };
}
