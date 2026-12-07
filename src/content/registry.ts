import type { CourseConfig, LessonSpec, QuizQuestion } from '@/engine/types';
import { androidInternalsCourse } from './courses/android-internals/course';
import { activityLifecycleLesson } from './courses/android-internals/lessons/activity-lifecycle';
import { broadcastReceiversLesson } from './courses/android-internals/lessons/broadcast-receivers';
import { contentProvidersLesson } from './courses/android-internals/lessons/content-providers';
import { fragmentLifecycleLesson } from './courses/android-internals/lessons/fragment-lifecycle';
import { servicesLesson } from './courses/android-internals/lessons/services';

export const activeCourse: CourseConfig = androidInternalsCourse;

export const allLessons: LessonSpec[] = [
  activityLifecycleLesson,
  fragmentLifecycleLesson,
  servicesLesson,
  broadcastReceiversLesson,
  contentProvidersLesson,
];

export const lessonsById: Record<string, LessonSpec> = Object.fromEntries(
  allLessons.map((lesson) => [lesson.id, lesson]),
);

export function getLesson(id: string): LessonSpec | undefined {
  return lessonsById[id];
}

export function getAllLessons(): LessonSpec[] {
  return allLessons;
}

export interface TaggedQuizQuestion extends QuizQuestion {
  lessonId: string;
  lessonTitle: string;
  reviewStepId: string;
}

export function getAllQuizQuestions(): TaggedQuizQuestion[] {
  return allLessons.flatMap((lesson) =>
    lesson.quiz.map((q) => ({
      ...q,
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      reviewStepId: lesson.steps[q.reviewStep]?.id ?? lesson.steps[0].id,
    })),
  );
}

export function getTotalPlannedLessonCount(course: CourseConfig = activeCourse): number {
  return course.modules.reduce((sum, mod) => sum + mod.lessons.length, 0);
}
