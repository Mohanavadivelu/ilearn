import React from 'react';
import { LessonWorkbench } from '@/components/lesson/LessonWorkbench';
import { activeCourse, getLesson } from '@/content/registry';

export default function HomePage() {
  const lesson = getLesson(activeCourse.defaultLessonId)!;
  return <LessonWorkbench lesson={lesson} />;
}
