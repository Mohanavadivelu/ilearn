import type { Metadata } from 'next';
import React from 'react';
import { CheatsheetView } from '@/components/cheatsheets/CheatsheetView';

export const metadata: Metadata = {
  title: 'Module 01: Components Cheatsheet — Android Internals',
  description:
    'Quick-reference threading, survival matrix, callback order, and adb commands across all 5 Android components.',
};

export default function CheatsheetsPage() {
  return <CheatsheetView />;
}
