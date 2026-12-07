import type { CourseConfig } from '@/engine/types';
import { androidCheatsheet } from './cheatsheet';

export const androidInternalsCourse: CourseConfig = {
  id: 'android-internals',
  brandPrefix: 'Android',
  brandHighlight: 'Internals',
  defaultLessonId: 'activity-lifecycle',
  consolePreset: {
    title: 'Logcat',
    command: 'adb logcat -s MainActivity',
  },
  modules: [
    {
      id: 'components',
      number: '01',
      title: 'Components',
      colorVar: 'var(--mint)',
      lessons: [
        { id: 'activity-lifecycle', title: 'Activity lifecycle', available: true },
        { id: 'fragment-lifecycle', title: 'Fragment lifecycle', available: false },
        { id: 'services', title: 'Services', available: false },
        { id: 'broadcast-receivers', title: 'Broadcast receivers', available: false },
        { id: 'content-providers', title: 'Content providers', available: false },
      ],
    },
    {
      id: 'main-thread',
      number: '02',
      title: 'The main thread',
      colorVar: 'var(--peach)',
      lessons: [
        { id: 'looper-handler', title: 'Looper and Handler', available: false },
        { id: 'message-queue', title: 'MessageQueue and idle handlers', available: false },
        { id: 'anrs', title: 'ANRs', available: false },
        { id: 'coroutines-main', title: 'Coroutines on Main', available: false },
      ],
    },
    {
      id: 'processes-ipc',
      number: '03',
      title: 'Processes and IPC',
      colorVar: 'var(--lilac)',
      lessons: [
        { id: 'zygote-cold-start', title: 'Zygote and cold start', available: false },
        { id: 'binder', title: 'Binder', available: false },
        { id: 'process-priority', title: 'Process priority', available: false },
        { id: 'lmkd-process-death', title: 'lmkd and process death', available: false },
      ],
    },
    {
      id: 'drawing-frame',
      number: '04',
      title: 'Drawing a frame',
      colorVar: 'var(--sky)',
      lessons: [
        { id: 'choreographer-vsync', title: 'Choreographer and vsync', available: false },
        { id: 'measure-layout-draw', title: 'Measure, layout, draw', available: false },
        { id: 'render-thread', title: 'RenderThread', available: false },
        { id: 'surface-flinger', title: 'SurfaceFlinger', available: false },
      ],
    },
    {
      id: 'memory',
      number: '05',
      title: 'Memory',
      colorVar: 'var(--rose)',
      lessons: [
        { id: 'heap-gc', title: 'Heap and garbage collection', available: false },
        { id: 'leaks', title: 'Leaks', available: false },
        { id: 'bitmaps', title: 'Bitmaps', available: false },
      ],
    },
    {
      id: 'jetpack-compose',
      number: '06',
      title: 'Jetpack Compose',
      colorVar: 'var(--butter)',
      lessons: [
        { id: 'composition', title: 'Composition', available: false },
        { id: 'recomposition', title: 'Recomposition', available: false },
        { id: 'snapshot-state', title: 'Snapshot state', available: false },
      ],
    },
    {
      id: 'startup-speed',
      number: '07',
      title: 'Startup and speed',
      colorVar: 'var(--stone)',
      lessons: [
        { id: 'cold-warm-hot', title: 'Cold, warm and hot start', available: false },
        { id: 'baseline-profiles', title: 'Baseline profiles', available: false },
        { id: 'macrobenchmark', title: 'Macrobenchmark', available: false },
      ],
    },
  ],
  cheatsheet: androidCheatsheet,
};
