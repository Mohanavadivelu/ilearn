import type { LessonSpec } from '@/engine/types';
import { activityQuiz } from './quiz';
import { activityLinks, activityNodes, activityStates } from './scenes';
import { activityGoals, activitySteps } from './steps';

export const activityLifecycleLesson: LessonSpec = {
  id: 'activity-lifecycle',
  moduleId: 'components',
  lessonNumber: 1,
  moduleTotal: 5,
  moduleTitle: '01. Components',
  title: 'Activity Lifecycle',
  summary:
    'Follow one activity as the user launches, leaves, rotates and loses your app: which callbacks fire, in what order, and what survives.',
  durationMin: 9,
  difficulty: 'Beginner',
  visualStyle: 'studio',
  defaultLogTag: 'MainActivity',
  consolePreset: {
    title: 'Logcat',
    command: 'adb logcat -s MainActivity',
  },
  nextLessonId: 'fragment-lifecycle',
  nextLessonTitle: 'Fragment Lifecycle',
  nodes: activityNodes,
  links: activityLinks,
  states: activityStates,
  steps: activitySteps,
  goals: activityGoals,
  quiz: activityQuiz,
};
