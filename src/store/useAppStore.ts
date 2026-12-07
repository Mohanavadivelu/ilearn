'use client';

import { create } from 'zustand';
import { localStorageAdapter } from './storageAdapter';

export type ThemeMode = 'light' | 'dark';

interface AppState {
  hydrated: boolean;
  theme: ThemeMode | null;
  seenStepsByLesson: Record<string, number[]>;
  completedLessons: string[];
  lastStepByLesson: Record<string, number>;
  progressDrawerOpen: boolean;
  quizAnswers: Record<string, number | null>;
  paletteOpen: boolean;
  sidebarOpen: boolean;
  toastMessage: string | null;

  hydrate: () => void;
  toggleTheme: () => void;
  markStepSeen: (lessonId: string, stepIndex: number) => void;
  markLessonComplete: (lessonId: string, lessonTitle?: string) => void;
  setProgressDrawerOpen: (open: boolean) => void;
  setQuizAnswer: (questionId: string, optionIndex: number) => void;
  resetQuizAnswers: () => void;
  setPaletteOpen: (open: boolean) => void;
  setSidebarOpen: (open: boolean) => void;
  showToast: (message: string) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

function persistJson(key: string, value: unknown) {
  localStorageAdapter.setItem(key, JSON.stringify(value));
}

function readJson<T>(key: string, fallback: T): T {
  const raw = localStorageAdapter.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const useAppStore = create<AppState>((set, get) => ({
  hydrated: false,
  theme: null,
  seenStepsByLesson: { 'activity-lifecycle': [0] },
  completedLessons: [],
  lastStepByLesson: { 'activity-lifecycle': 0 },
  progressDrawerOpen: false,
  quizAnswers: {},
  paletteOpen: false,
  sidebarOpen: false,
  toastMessage: null,

  hydrate: () => {
    if (get().hydrated || typeof window === 'undefined') return;
    const savedTheme = localStorageAdapter.getItem('ai:theme') as ThemeMode | null;
    const seen = readJson<Record<string, number[]>>('ai:seenByLesson', {
      'activity-lifecycle': [0],
    });
    const done = readJson<string[]>('ai:completedLessons', []);
    const last = readJson<Record<string, number>>('ai:lastByLesson', {
      'activity-lifecycle': 0,
    });
    const progOpen = localStorageAdapter.getItem('ai:progOpen') === '1';
    const quiz = readJson<Record<string, number | null>>('ai:quizAnswers', {});

    if (savedTheme === 'light' || savedTheme === 'dark') {
      document.documentElement.dataset.theme = savedTheme;
    }

    set({
      hydrated: true,
      theme: savedTheme,
      seenStepsByLesson: seen,
      completedLessons: done,
      lastStepByLesson: last,
      progressDrawerOpen: progOpen,
      quizAnswers: quiz,
    });
  },

  toggleTheme: () => {
    if (typeof window === 'undefined') return;
    const current = get().theme;
    const isDarkNow = current
      ? current === 'dark'
      : window.matchMedia('(prefers-color-scheme: dark)').matches;
    const next: ThemeMode = isDarkNow ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorageAdapter.setItem('ai:theme', next);
    set({ theme: next });
  },

  markStepSeen: (lessonId, stepIndex) => {
    const prev = get().seenStepsByLesson[lessonId] ?? [0];
    const nextList = prev.includes(stepIndex) ? prev : [...prev, stepIndex];
    const seenStepsByLesson = { ...get().seenStepsByLesson, [lessonId]: nextList };
    const lastStepByLesson = { ...get().lastStepByLesson, [lessonId]: stepIndex };
    persistJson('ai:seenByLesson', seenStepsByLesson);
    persistJson('ai:lastByLesson', lastStepByLesson);
    set({ seenStepsByLesson, lastStepByLesson });
  },

  markLessonComplete: (lessonId, lessonTitle) => {
    const prev = get().completedLessons;
    if (prev.includes(lessonId)) return;
    const completedLessons = [...prev, lessonId];
    persistJson('ai:completedLessons', completedLessons);
    set({ completedLessons });
    get().showToast(`Lesson complete! ${lessonTitle ?? lessonId} marked done.`);
  },

  setProgressDrawerOpen: (open) => {
    localStorageAdapter.setItem('ai:progOpen', open ? '1' : '0');
    set({ progressDrawerOpen: open });
  },

  setQuizAnswer: (questionId, optionIndex) => {
    const quizAnswers = { ...get().quizAnswers, [questionId]: optionIndex };
    persistJson('ai:quizAnswers', quizAnswers);
    set({ quizAnswers });
  },

  resetQuizAnswers: () => {
    persistJson('ai:quizAnswers', {});
    set({ quizAnswers: {} });
    get().showToast('Quiz reset');
  },

  setPaletteOpen: (open) => set({ paletteOpen: open }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  showToast: (message) => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toastMessage: message });
    toastTimer = setTimeout(() => {
      set({ toastMessage: null });
    }, 2200);
  },
}));
