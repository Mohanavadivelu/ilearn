import type { CheatsheetSpec } from '@/engine/types';

export const androidCheatsheet: CheatsheetSpec = {
  title: 'Module 01: Components Cheatsheet',
  crumb: '01. Components / Complete Reference',
  subtitle:
    'Quick-reference threading, survival rules, callback order (Android 9+ / API 28+), and adb inspection commands across all 5 Android components.',
  componentSummary: [
    {
      id: 'activity-lifecycle',
      title: 'Activity',
      thread: 'Main thread',
      startedBy: 'ATMS ClientTransaction (startActivity)',
      pitfall: 'Assuming onDestroy() runs on process death',
      modernBest: 'ViewModel + SavedStateHandle; persist drafts in onStop()',
    },
    {
      id: 'fragment-lifecycle',
      title: 'Fragment',
      thread: 'Main thread',
      startedBy: 'FragmentManager transactions',
      pitfall: 'Observing with this instead of viewLifecycleOwner (leaks Views)',
      modernBest: 'Observe with viewLifecycleOwner; null ViewBinding in onDestroyView()',
    },
    {
      id: 'services',
      title: 'Service',
      thread: 'Main thread (!)',
      startedBy: 'startService / startForegroundService / bindService',
      pitfall: 'Blocking Main thread or missing 5s startForeground() deadline',
      modernBest: 'Foreground Service for user-visible work; WorkManager for deferrable jobs',
    },
    {
      id: 'broadcast-receivers',
      title: 'BroadcastReceiver',
      thread: 'Main thread (10s ANR)',
      startedBy: 'AMS BroadcastQueue (dynamic or manifest)',
      pitfall: 'Spawning untracked threads after returning from onReceive()',
      modernBest: 'goAsync() + finish(), RECEIVER_NOT_EXPORTED (API 34+), Flow for in-app',
    },
    {
      id: 'content-providers',
      title: 'ContentProvider',
      thread: 'onCreate: Main · CRUD: Binder pool',
      startedBy: 'ContentResolver + AMS authority lookup',
      pitfall: 'Slow init in onCreate() (runs BEFORE Application.onCreate())',
      modernBest: 'Jetpack App Startup, FileProvider + temp URI grants, close Cursors',
    },
  ],
  survivalRows: [
    {
      mechanism: 'Activity / Fragment Views',
      homeReturn: true,
      configChange: false,
      processDeath: false,
      bestFor: 'Transient frame state, view refs (clear binding in onDestroyView)',
    },
    {
      mechanism: 'ViewModel (in-memory)',
      homeReturn: true,
      configChange: true,
      processDeath: false,
      bestFor: 'Loaded UI state, coroutine scopes across rotation & back stack',
    },
    {
      mechanism: 'onSaveInstanceState / SavedStateHandle / arguments',
      homeReturn: true,
      configChange: true,
      processDeath: true,
      bestFor: 'Small UI keys, scroll pos, Fragment args (< 500 KB)',
    },
    {
      mechanism: 'Room / DataStore / WorkManager DB',
      homeReturn: true,
      configChange: true,
      processDeath: true,
      bestFor: 'User drafts, app data, guaranteed background jobs across reboots',
    },
  ],
  callbackRows: [
    {
      action: 'Activity Cold Launch',
      callbacksHtml: '<code>onCreate</code> → <code>onStart</code> → <code>onResume</code>',
    },
    {
      action: 'Press Home',
      callbacksHtml:
        '<code>onPause</code> → <code>onStop</code> → <code>onSaveInstanceState</code>',
    },
    {
      action: 'Permission Dialog',
      callbacksHtml: '<code>onPause</code> (dismiss → <code>onResume</code>)',
    },
    {
      action: 'Fragment → Back Stack',
      callbacksHtml:
        '<code>onPause</code> → <code>onStop</code> → <code>onDestroyView</code> (Fragment stays <code>CREATED</code>)',
    },
    {
      action: 'Pop Fragment Back Stack',
      callbacksHtml:
        '<code>onCreateView</code> → <code>onViewCreated</code> → <code>onStart</code> → <code>onResume</code> (no <code>onCreate</code>)',
    },
    {
      action: 'Process Cold Start',
      callbacksHtml:
        '<code>ContentProvider.onCreate</code> → <code>Application.onCreate</code> → <code>Activity.onCreate</code>',
    },
  ],
  adbCommands: [
    {
      command: 'adb logcat -s MainActivity NotesFragment SyncService',
      description: 'Stream lifecycle logs for Activity, Fragment, and Service together',
    },
    {
      command: 'adb shell am kill com.example.app',
      description: 'Simulate lmkd process death while your app is cached in background',
    },
    {
      command: 'adb shell dumpsys activity services com.example.app',
      description: 'Inspect active Started, Foreground, and Bound Services + OOM priority',
    },
    {
      command: 'adb shell am broadcast -a android.intent.action.AIRPLANE_MODE --ez state true',
      description: 'Trigger a test broadcast through AMS BroadcastQueue',
    },
    {
      command: 'adb shell content query --uri content://com.example.notes/items',
      description: 'Query an exported ContentProvider directly from the shell',
    },
  ],
};
