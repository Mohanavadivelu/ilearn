import type { Metadata } from 'next';
import React from 'react';
import { CheatsheetView } from '@/components/cheatsheets/CheatsheetView';

export const metadata: Metadata = {
  title: 'Activity Lifecycle Cheatsheet — Android Internals',
  description:
    'Quick-reference Android lifecycle callback order, survival matrix, and adb testing commands.',
};

export default function CheatsheetsPage() {
  return <CheatsheetView />;
}
