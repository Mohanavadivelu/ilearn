'use client';

import React, { useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { CommandPalette } from '../search/CommandPalette';
import { Topbar } from './Topbar';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { hydrate, paletteOpen, setPaletteOpen, setSidebarOpen, toastMessage } = useAppStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(!paletteOpen);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen, setPaletteOpen, setSidebarOpen]);

  return (
    <>
      <Topbar />
      {children}
      <CommandPalette />
      <div className={`toast${toastMessage ? ' show' : ''}`} role="status" aria-live="polite">
        {toastMessage ?? ''}
      </div>
    </>
  );
}
