import type { CheatsheetSpec } from '@/engine/types';

export const androidCheatsheet: CheatsheetSpec = {
  title: 'Activity Lifecycle Cheatsheet',
  crumb: '01. Components / Reference',
  subtitle:
    'Quick-reference callback order (Android 9 / API 28+), state survival matrix, and adb commands for testing process death.',
  survivalRows: [
    {
      mechanism: 'Activity fields & Views',
      homeReturn: true,
      configChange: false,
      processDeath: false,
      bestFor: 'Transient frame state, view refs',
    },
    {
      mechanism: 'ViewModel (in-memory)',
      homeReturn: true,
      configChange: true,
      processDeath: false,
      bestFor: 'Loaded UI state, coroutine scopes',
    },
    {
      mechanism: 'onSaveInstanceState / SavedStateHandle',
      homeReturn: true,
      configChange: true,
      processDeath: true,
      bestFor: 'Small UI keys, scroll pos, IDs (< 500 KB)',
    },
    {
      mechanism: 'Room / DataStore',
      homeReturn: true,
      configChange: true,
      processDeath: true,
      bestFor: 'User drafts, app data, preferences',
    },
  ],
  callbackRows: [
    {
      action: 'Cold Launch',
      callbacksHtml: '<code>onCreate</code> → <code>onStart</code> → <code>onResume</code>',
    },
    {
      action: 'Press Home',
      callbacksHtml:
        '<code>onPause</code> → <code>onStop</code> → <code>onSaveInstanceState</code>',
    },
    {
      action: 'Return from Recents',
      callbacksHtml: '<code>onRestart</code> → <code>onStart</code> → <code>onResume</code>',
    },
    {
      action: 'Permission Dialog',
      callbacksHtml: '<code>onPause</code> (dismiss → <code>onResume</code>)',
    },
    {
      action: 'Rotate Device',
      callbacksHtml:
        '<code>onPause</code> → <code>onStop</code> → <code>onSaveInstanceState</code> → <code>onDestroy</code> → new <code>onCreate</code> → <code>onStart</code> → <code>onRestoreInstanceState</code> → <code>onResume</code>',
    },
    {
      action: 'Killed by lmkd',
      callbacksHtml: '<em>None!</em> Process vanishes without <code>onDestroy</code>',
    },
  ],
  adbCommands: [
    {
      command: 'adb logcat -s MainActivity',
      description: 'Stream only your activity lifecycle logs',
    },
    {
      command: 'adb shell am kill com.example.app',
      description: 'Simulate lmkd process death while app is backgrounded',
    },
    {
      command: 'adb shell dumpsys activity activities | grep Resumed',
      description: 'Inspect the current top-resumed activity in ATMS',
    },
    {
      command: 'adb shell settings put global always_finish_activities 1',
      description: "Force immediate destruction on leave (Don't keep activities)",
    },
  ],
};
