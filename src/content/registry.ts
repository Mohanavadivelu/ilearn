import type { CourseConfig, LessonSpec } from '@/engine/types';
import { androidInternalsCourse } from './courses/android-internals/course';
import { activityLifecycleLesson } from './courses/android-internals/lessons/activity-lifecycle';

export const activeCourse: CourseConfig = androidInternalsCourse;

export const lessonsById: Record<string, LessonSpec> = {
  [activityLifecycleLesson.id]: activityLifecycleLesson,
};

export function getLesson(id: string): LessonSpec | undefined {
  return lessonsById[id];
}

export function getAllLessons(): LessonSpec[] {
  return Object.values(lessonsById);
}

export function getTotalPlannedLessonCount(course: CourseConfig = activeCourse): number {
  return course.modules.reduce((sum, mod) => sum + mod.lessons.length, 0);
}
