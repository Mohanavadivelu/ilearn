import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import React from 'react';
import { LessonWorkbench } from '@/components/lesson/LessonWorkbench';
import { getAllLessons, getLesson } from '@/content/registry';

export function generateStaticParams() {
  return getAllLessons().map((lesson) => ({ lesson: lesson.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lesson: string }>;
}): Promise<Metadata> {
  const { lesson: lessonId } = await params;
  const lesson = getLesson(lessonId);
  if (!lesson) return { title: 'Lesson Not Found — Android Internals' };
  return {
    title: `${lesson.title} — Android Internals`,
    description: lesson.summary,
  };
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ lesson: string }>;
}) {
  const { lesson: lessonId } = await params;
  const lesson = getLesson(lessonId);
  if (!lesson) notFound();
  return <LessonWorkbench lesson={lesson} />;
}
