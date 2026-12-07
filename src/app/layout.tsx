import type { Metadata } from 'next';
import { JetBrains_Mono } from 'next/font/google';
import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import './globals.css';

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Android Internals — Interactive Visual Course',
  description:
    'Master Android internals through interactive isometric diagrams, live Logcat streams, scenario quizzes, and cheatsheets.',
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('ai:theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t;}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jetbrainsMono.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body suppressHydrationWarning>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
