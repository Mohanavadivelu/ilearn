import type { QuizQuestion } from '@/engine/types';

export const activityQuiz: QuizQuestion[] = [
  {
    id: 'permission-dialog',
    question:
      'A runtime camera permission dialog appears over MainActivity. Which lifecycle callback fires?',
    options: [
      'onPause() only — MainActivity stays STARTED and visible',
      'onPause() followed by onStop()',
      'No callback fires because dialogs are always inside your window',
      'onDestroy() and onCreate()',
    ],
    answerIndex: 0,
    reviewStep: 3,
    explanationHtml:
      'A system permission dialog is a separate transparent activity. Your activity remains visible behind it, so Android calls only <code>onPause()</code>; frames keep drawing while touches pause.',
  },
  {
    id: 'rotation-survival',
    question:
      'The user rotates the device from portrait to landscape. Which objects survive into the new landscape screen?',
    options: [
      'Only the Activity instance (@4f2a)',
      'The ViewModel (@77b1) and the savedInstanceState Bundle',
      'Nothing — Android kills the entire process on rotation',
      'Only the View hierarchy',
    ],
    answerIndex: 1,
    reviewStep: 4,
    explanationHtml:
      'Rotation destroys and recreates the Activity and its Views, but keeps the process alive — so the same <code>ViewModel</code> instance is handed over alongside the restored <code>Bundle</code>.',
  },
  {
    id: 'process-death',
    question:
      'Your app is in the background and lmkd kills its process to free RAM for the camera. Does onDestroy() run?',
    options: [
      'Yes, Android always waits for onDestroy() before killing a process',
      'Yes, but only on Android 10 and higher',
      'No — the process terminates immediately with zero callbacks',
      'Only if a ViewModel is attached',
    ],
    answerIndex: 2,
    reviewStep: 5,
    explanationHtml:
      '<code>lmkd</code> terminates cached processes directly at the OS level. Neither <code>onDestroy()</code> nor <code>ViewModel.onCleared()</code> runs — persist critical state in <code>onStop</code> / <code>SavedStateHandle</code>.',
  },
  {
    id: 'atms-main-thread',
    question:
      'Who triggers onCreate() and onResume(), and on which thread do they run?',
    options: [
      'Your Application class on a background Binder thread',
      'ATMS sends a ClientTransaction over Binder, dispatched on the Main thread',
      'SurfaceFlinger invokes them directly on RenderThread',
      'The JVM invokes them asynchronously across a thread pool',
    ],
    answerIndex: 1,
    reviewStep: 6,
    explanationHtml:
      '<code>ActivityTaskManagerService</code> in <code>system_server</code> sends a <code>ClientTransaction</code> over Binder. A Binder worker posts it to the main thread’s <code>MessageQueue</code>, where <code>TransactionExecutor</code> runs your callbacks sequentially.',
  },
];
