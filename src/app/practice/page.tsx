import type { Metadata } from 'next';
import React from 'react';
import { QuizRunner } from '@/components/practice/QuizRunner';
import { activeCourse, getLesson } from '@/content/registry';

export const metadata: Metadata = {
  title: 'Scenario Practice — Android Internals',
  description: 'Test your intuition on Android Activity lifecycle edge cases.',
};

export default function PracticePage() {
  const lesson = getLesson(activeCourse.defaultLessonId)!;
  return <QuizRunner lesson={lesson} />;
}
