import type { Metadata } from 'next';
import React from 'react';
import { QuizRunner } from '@/components/practice/QuizRunner';

export const metadata: Metadata = {
  title: 'Module 01 Scenario Practice — Android Internals',
  description:
    '20 interactive scenarios testing Activities, Fragments, Services, Broadcast Receivers, and Content Providers.',
};

export default function PracticePage() {
  return <QuizRunner />;
}
