import type {
  GoalItem,
  HudMetric,
  LegendItem,
  LessonSpec,
  LinkDef,
  MemoryMap,
  NodeDef,
  QuizQuestion,
  StepSpec,
} from '@/engine/types';

const svcNodes: Record<string, NodeDef> = {
  ams: {
    kind: 'slab',
    at: [0.165, 0.295],
    a: 1.25,
    b: 0.74,
    color: 'butter',
    label: 'system_server · AMS',
    tooltip: [
      'ActivityManagerService',
      'Enforces background service limits, foreground notification 5s deadline, and restart policies.',
    ],
  },
  app: {
    kind: 'slab',
    at: [0.53, 0.295],
    a: 2.45,
    b: 0.92,
    color: 'sky',
    memKey: { key: 'pid', prefix: 'app process · pid ' },
    tooltip: [
      'App Process',
      'Hosts your Activity, Service, Main thread, and background coroutine worker pool.',
    ],
  },
  oNotif: {
    kind: 'obj',
    on: 'ams',
    off: [0.05, 0],
    color: 'peach',
    memKey: { key: 'notif', prefix: 'Notification · ' },
    tooltip: [
      'Foreground Notification',
      'Mandatory visible status bar notification proving to the user your app is actively working.',
    ],
  },
  oSvc: {
    kind: 'obj',
    on: 'app',
    off: [-1.25, 0.2],
    color: 'mint',
    memKey: { key: 'svc', prefix: 'SyncService ' },
    tooltip: [
      'SyncService instance',
      'Singleton per Service class in your process; runs callbacks on the Main thread.',
    ],
  },
  oWork: {
    kind: 'obj',
    on: 'app',
    off: [1.25, -0.2],
    color: 'lilac',
    memKey: { key: 'job', prefix: 'Job · ' },
    tooltip: [
      'Background Coroutine / Worker',
      'Offloads I/O or CPU work onto Dispatchers.IO so the Main thread stays responsive.',
    ],
  },
  client: {
    kind: 'block',
    at: [0.155, 0.68],
    a: 0.56,
    b: 0.56,
    h: 0.95,
    color: 'sky',
    label: 'Activity',
    tooltip: ['Activity Client', 'Calls startService(), startForegroundService(), or bindService().'],
  },
  mainThr: {
    kind: 'block',
    at: [0.385, 0.68],
    a: 0.58,
    b: 0.58,
    h: 1.35,
    color: 'peach',
    label: 'Main Thread',
    tooltip: [
      'Main Thread (UI)',
      'Executes Service.onCreate(), onStartCommand(), and onBind() — blocking here causes ANR!',
    ],
  },
  worker: {
    kind: 'block',
    at: [0.615, 0.68],
    a: 0.58,
    b: 0.58,
    h: 1.55,
    color: 'mint',
    label: 'Worker Pool',
    tooltip: [
      'Dispatchers.IO / Thread Pool',
      'Runs actual network uploads, audio decoding, or database sync off the UI thread.',
    ],
  },
  stopped: {
    kind: 'block',
    at: [0.845, 0.68],
    a: 0.56,
    b: 0.56,
    h: 0.85,
    color: 'stone',
    label: 'Stopped',
    tooltip: [
      'STOPPED / DESTROYED',
      'stopSelf() triggers onDestroy() so the Service stops burning RAM & battery.',
    ],
  },
  workMgr: {
    kind: 'block',
    at: [0.845, 0.68],
    a: 0.58,
    b: 0.58,
    h: 1.3,
    color: 'lilac',
    label: 'WorkManager',
    tooltip: [
      'WorkManager',
      'Persists deferrable jobs in SQLite + JobScheduler so work survives process death and reboots.',
    ],
  },
  killed: {
    kind: 'block',
    at: [0.11, 0.835],
    a: 0.5,
    b: 0.5,
    h: 0.45,
    color: 'rose',
    label: 'Killed',
    tooltip: ['KILLED BY OS', 'Idle background services are stopped by Android 8+ or reclaimed by lmkd.'],
  },
};

const svcLinks: Record<string, LinkDef> = {
  start: { a: 'client', ap: 'top', b: 'mainThr', bp: 'top', bend: -38, kind: 'up', label: 'startService()', pillOffset: [0, -15] },
  fgsStart: { a: 'client', ap: 'top', b: 'mainThr', bp: 'top', bend: -38, kind: 'ipc', label: 'startForegroundService()', pillOffset: [0, -15] },
  bind: { a: 'client', ap: 'top', b: 'mainThr', bp: 'top', bend: -38, kind: 'up', label: 'bindService()', pillOffset: [0, -15] },
  binderRet: { a: 'mainThr', ap: 'left', b: 'client', bp: 'right', bend: 54, kind: 'new', label: 'IBinder proxy', pillOffset: [0, 18] },
  offload: { a: 'mainThr', ap: 'top', b: 'worker', bp: 'top', bend: -38, kind: 'up', label: 'Dispatchers.IO', pillOffset: [0, -15] },
  finish: { a: 'worker', ap: 'top', b: 'stopped', bp: 'top', bend: -38, kind: 'dn', label: 'stopSelf()', pillOffset: [0, -15] },
  enqueue: { a: 'worker', ap: 'top', b: 'workMgr', bp: 'top', bend: -38, kind: 'new', label: 'WorkManager', pillOffset: [0, -15] },
  promote: { a: 'oSvc', ap: 'left', b: 'oNotif', bp: 'right', bend: 18, kind: 'ipc', label: 'startForeground()', pillOffset: [12, 18] },
  osKill: { a: 'mainThr', ap: 'left', b: 'killed', bp: 'right', bend: 20, kind: 'kill', label: 'OS stop / lmkd', pillOffset: [22, 16] },
  recreate: { a: 'killed', ap: 'top', b: 'mainThr', bp: 'left', bend: -28, kind: 'new', label: 'START_STICKY', pillOffset: [-24, -14] },
};

const BASE_N = ['ams', 'app', 'oNotif', 'oSvc', 'oWork', 'client', 'mainThr', 'worker', 'stopped'];

const hud = (
  thr: string,
  thrC: string,
  prio: string,
  prioC: string,
  notif: string,
  notifC: string,
  state: string,
  stateC: string,
): HudMetric[] => [
  { icon: 'cpu', label: 'THREAD', value: thr, color: thrC },
  { icon: 'layers', label: 'PRIORITY', value: prio, color: prioC },
  { icon: 'eye', label: 'NOTIFICATION', value: notif, color: notifC },
  { icon: 'send', label: 'SERVICE', value: state, color: stateC },
];

const svcLegend: LegendItem[] = [
  { kind: 'line', color: 'var(--mint-d)', label: 'start / offload' },
  { kind: 'line', color: 'var(--peach-d)', label: 'foreground IPC' },
  { kind: 'line', color: 'var(--rose-d)', label: 'stop / block' },
  { kind: 'dotted', color: 'var(--lilac-d)', label: 'IBinder / restart' },
];

const M_EMPTY: MemoryMap = { svc: ['—', 'none'], job: ['—', 'none'], notif: ['—', 'none'], pid: ['14210', 'kept'] };
const M_RUNNING: MemoryMap = { svc: ['@6a1f', 'kept'], job: ['uploading', 'kept'], notif: ['—', 'none'], pid: ['14210', 'kept'] };
const M_FGS: MemoryMap = { svc: ['@6a1f', 'kept'], job: ['uploading', 'kept'], notif: ['Syncing 40%', 'kept'], pid: ['14210', 'kept'] };

const svcSteps: StepSpec[] = [
  {
    id: 'main-thread',
    shortLabel: 'Main Thread',
    tag: ['BIG MYTH', 'var(--rose-d)'],
    title: 'Myth busted: Services still run on the Main thread',
    body: [
      'A <code>Service</code> has no UI, so many developers assume it runs on a background thread. It does <span class="hl">not</span>.',
      '<code>onCreate()</code> and <code>onStartCommand()</code> run directly on your app’s <strong>Main (UI) thread</strong>. Doing blocking disk or network work inside <code>onStartCommand</code> freezes animations and triggers an ANR after 20 seconds (or 5s on input).',
    ],
    callout: {
      kind: 'warn',
      label: 'WATCH OUT',
      html: 'A Service is a <em>lifecycle/priority</em> container, not a thread. Always launch a coroutine or worker thread inside it.',
    },
    diff: [
      { kind: 'add', text: 'SyncService @6a1f created on Main thread' },
      { kind: 'chg', text: 'onStartCommand() blocks UI frames if work is inline' },
      { kind: 'chg', text: 'Worker Pool sits idle until you dispatch to it' },
    ],
    layout: 'custom',
    nodes: BASE_N,
    links: ['start', 'offload', 'finish'],
    initialState: 'client',
    initialMemory: M_EMPTY,
    initialHud: hud('Main thread', 'var(--peach-d)', 'Foreground', 'var(--mint-d)', 'None', 'var(--mut)', 'IDLE', 'var(--mut)'),
    actionLine: 'Activity calls startService(Intent(this, SyncService::class.java)).',
    sequence: [
      { sys: ['ActivityManager', 'startService com.example.app/.SyncService'] },
      {
        link: 'start',
        callbacks: ['onCreate()  // thread=main', 'onStartCommand(intent, flags, startId=1)'],
        memory: { svc: ['@6a1f', 'new'] },
        hud: hud('Main thread!', 'var(--rose-d)', 'Service', 'var(--sky-d)', 'None', 'var(--mut)', 'RUNNING', 'var(--mint-d)'),
      },
      { note: 'Notice Worker Pool was never touched — everything ran on Main.' },
    ],
  },
  {
    id: 'offload',
    shortLabel: 'Offload',
    tag: ['CONCURRENCY', 'var(--mint-d)'],
    title: 'Dispatch to a Worker Pool, then call stopSelf()',
    body: [
      'Inside <code>onStartCommand</code>, launch work onto <code>Dispatchers.IO</code> (or an executor) and return immediately so the Main thread returns to drawing frames.',
      'Unlike an Activity, Android never auto-stops a started Service when its job finishes—you <span class="hl">must call stopSelf(startId)</span> to avoid leaking memory and battery.',
    ],
    callout: {
      kind: 'tip',
      label: 'USE stopSelf(startId)',
      html: 'Passing <code>startId</code> ensures you don’t accidentally kill a newer request that arrived while the first job was still finishing.',
    },
    diff: [
      { kind: 'add', text: 'Upload job dispatched to Dispatchers.IO Worker Pool' },
      { kind: 'chg', text: 'Main thread stays free for 60–120fps frames' },
      { kind: 'del', text: 'stopSelf(startId) cleanly calls onDestroy()' },
    ],
    layout: 'custom',
    nodes: BASE_N,
    links: ['start', 'offload', 'finish'],
    initialState: 'mainThr',
    initialMemory: { svc: ['@6a1f', 'kept'], job: ['—', 'none'], notif: ['—', 'none'], pid: ['14210', 'kept'] },
    initialHud: hud('Main thread', 'var(--peach-d)', 'Service', 'var(--sky-d)', 'None', 'var(--mut)', 'STARTED', 'var(--sky-d)'),
    actionLine: 'SyncService offloads upload to Dispatchers.IO and stops itself when done.',
    sequence: [
      {
        link: 'offload',
        callbacks: ['scope.launch(Dispatchers.IO) { uploadNotes() }'],
        memory: { job: ['uploading', 'new'] },
        flows: [{ linkId: 'offload', cls: 'fr', rate: 1.4, speed: 74 }],
        hud: hud('Worker Pool', 'var(--mint-d)', 'Service', 'var(--sky-d)', 'None', 'var(--mut)', 'WORKING', 'var(--mint-d)'),
      },
      { waitMs: 900 },
      {
        link: 'finish',
        callbacks: ['stopSelf(startId = 1)', 'onDestroy()'],
        memory: { job: ['uploading', 'lost'], svc: ['@6a1f', 'lost'] },
        flows: [],
        hud: hud('Idle', 'var(--mut)', 'Cached', 'var(--butter-d)', 'None', 'var(--mut)', 'STOPPED', 'var(--mut)'),
      },
    ],
  },
  {
    id: 'bg-limits',
    shortLabel: 'BG Limits',
    tag: ['ANDROID 8+', 'var(--rose-d)'],
    title: 'Background execution limits: ~60s before the OS cuts you off',
    body: [
      'Since Android 8 (API 26), once your app leaves the foreground, any plain background Service gets only a <span class="hl">brief ~1 minute grace window</span> before Android stops it to save battery.',
      'Worse, calling <code>startService()</code> while your app is already in the background throws <code>IllegalStateException</code>.',
    ],
    callout: {
      kind: 'why',
      label: 'WHY ANDROID DID THIS',
      html: 'Unchecked background services drained batteries and starved foreground apps of RAM. Today, background work must either be user-visible (Foreground Service) or OS-scheduled (WorkManager).',
    },
    diff: [
      { kind: 'chg', text: 'App moves to background; grace timer starts' },
      { kind: 'del', text: 'AMS stops idle background SyncService @6a1f' },
      { kind: 'del', text: 'startService() from background throws IllegalStateException' },
    ],
    layout: 'custom',
    nodes: [...BASE_N, 'killed'],
    links: ['start', 'offload', 'osKill'],
    initialState: 'mainThr',
    initialMemory: M_RUNNING,
    initialHud: hud('Worker Pool', 'var(--mint-d)', 'Background', 'var(--butter-d)', 'None', 'var(--rose-d)', 'RUNNING', 'var(--butter-d)'),
    actionLine: 'User presses Home. App enters idle background state.',
    sequence: [
      { sys: ['ActivityManager', 'App com.example.app moved to background — 60s service window'] },
      { waitMs: 700 },
      {
        link: 'osKill',
        callbacks: ['onDestroy()  // stopped by background execution limit'],
        memory: { svc: ['@6a1f', 'lost'], job: ['uploading', 'lost'] },
        hud: hud('None', 'var(--rose-d)', 'Cached', 'var(--rose-d)', 'None', 'var(--rose-d)', 'STOPPED', 'var(--rose-d)'),
      },
    ],
  },
  {
    id: 'foreground',
    shortLabel: 'Foreground',
    tag: ['USER VISIBLE', 'var(--peach-d)'],
    title: 'Foreground Service: Notification + 5-second deadline',
    body: [
      'For work the user notices right now (music playback, turn-by-turn navigation, active file upload), call <code>startForegroundService()</code> and promote it with <code>startForeground(id, notification)</code> within <span class="hl">5 seconds</span>.',
      'Android elevates your process priority so <code>lmkd</code> avoids killing it, and Android 14+ requires declaring an explicit <code>foregroundServiceType</code> (e.g., <code>dataSync</code>, <code>mediaPlayback</code>).',
    ],
    callout: {
      kind: 'warn',
      label: '5-SECOND CRASH',
      html: 'If you call <code>startForegroundService()</code> and forget <code>startForeground()</code> within 5s, Android crashes your app with <code>ForegroundServiceDidNotStartInTimeException</code>.',
    },
    diff: [
      { kind: 'add', text: 'Notification posted in system_server status bar' },
      { kind: 'chg', text: 'Process OOM priority elevated to Foreground Service' },
      { kind: 'add', text: 'Upload continues safely while app is minimized' },
    ],
    layout: 'custom',
    nodes: BASE_N,
    links: ['fgsStart', 'promote', 'offload', 'finish'],
    initialState: 'client',
    initialMemory: M_EMPTY,
    initialHud: hud('Main thread', 'var(--peach-d)', 'Background', 'var(--butter-d)', 'Pending (5s)', 'var(--rose-d)', 'STARTING', 'var(--peach-d)'),
    actionLine: 'Activity launches SyncService as a Foreground Service.',
    sequence: [
      {
        link: 'fgsStart',
        callbacks: ['onCreate()', 'onStartCommand() -> must call startForeground() in 5s'],
        memory: { svc: ['@6a1f', 'new'] },
      },
      { link: 'promote', hit: 'oNotif' },
      {
        memory: { notif: ['Syncing 40%', 'new'] },
        sys: ['NotificationManager', 'Posted persistent FGS notification #101 (type=dataSync)'],
        hud: hud('Main thread', 'var(--mint-d)', 'FGS (High)', 'var(--mint-d)', 'Visible', 'var(--mint-d)', 'FOREGROUND', 'var(--mint-d)'),
      },
      {
        link: 'offload',
        callbacks: ['Uploading on Dispatchers.IO while user switches apps'],
        memory: { job: ['uploading', 'new'] },
        flows: [{ linkId: 'offload', cls: 'fr', rate: 1.5, speed: 78 }],
      },
    ],
  },
  {
    id: 'bound',
    shortLabel: 'Bound',
    tag: ['CLIENT-SERVER', 'var(--sky-d)'],
    title: 'Bound Service: live IBinder connection to your UI',
    body: [
      'A <strong>Bound Service</strong> acts like a local or cross-process RPC server. The Activity calls <code>bindService()</code>, the Service returns an <code>IBinder</code> from <code>onBind()</code>, and the Activity invokes methods directly.',
      'Its lifetime is tied to its clients: when the last client calls <code>unbindService()</code> (and nobody called <code>startService</code>), Android <span class="hl">automatically destroys</span> the Service.',
    ],
    callout: {
      kind: 'tip',
      label: 'HYBRID PATTERN',
      html: 'Media players often do <strong>both</strong>: <code>startForegroundService()</code> so audio survives leaving the UI, plus <code>bindService()</code> so the player screen controls playback live.',
    },
    diff: [
      { kind: 'add', text: 'Activity binds via ServiceConnection & receives IBinder' },
      { kind: 'chg', text: 'Direct method calls between Activity & SyncService' },
      { kind: 'chg', text: 'Auto-destroys when last bound client unbinds' },
    ],
    layout: 'custom',
    nodes: BASE_N,
    links: ['bind', 'binderRet', 'offload'],
    initialState: 'client',
    initialMemory: M_EMPTY,
    initialHud: hud('Main thread', 'var(--sky-d)', 'Bound', 'var(--sky-d)', 'Not needed', 'var(--mut)', 'BINDING', 'var(--sky-d)'),
    actionLine: 'Activity binds to SyncService to observe live upload progress.',
    sequence: [
      {
        link: 'bind',
        callbacks: ['onCreate()', 'onBind(intent) -> LocalBinder'],
        memory: { svc: ['@6a1f', 'new'] },
      },
      {
        link: 'binderRet',
        sys: ['ServiceConnection', 'onServiceConnected(name, binder) — live handle ready'],
        flows: [{ linkId: 'binderRet', cls: 'in', rate: 1.2, speed: 72 }],
        hud: hud('Main thread', 'var(--mint-d)', 'Bound (1)', 'var(--mint-d)', 'Not needed', 'var(--mut)', 'BOUND', 'var(--mint-d)'),
      },
    ],
  },
  {
    id: 'restart',
    shortLabel: 'Restart & WM',
    tag: ['RESILIENCE', 'var(--lilac-d)'],
    title: 'Restart policies vs. WorkManager',
    body: [
      'What if <code>lmkd</code> kills a running Service? The integer returned by <code>onStartCommand</code> tells Android what to do: <code>START_NOT_STICKY</code> (stay dead), <code>START_STICKY</code> (recreate with <code>intent = null</code>), or <code>START_REDELIVER_INTENT</code> (recreate and replay the last Intent).',
      'For deferrable, guaranteed work (uploading logs, syncing backups, surviving reboots), skip Services altogether and schedule <span class="hl">WorkManager</span>.',
    ],
    callout: {
      kind: 'tip',
      label: 'MODERN ANDROID DECISION',
      html: 'Immediate &amp; user-visible → <strong>Foreground Service</strong>. Guaranteed &amp; deferrable (even across reboots) → <strong>WorkManager</strong>.',
    },
    diff: [
      { kind: 'del', text: 'lmkd kills process pid 14210 under memory pressure' },
      { kind: 'add', text: 'START_STICKY asks AMS to respawn with null intent' },
      { kind: 'add', text: 'WorkManager persists constraints + retries in SQLite' },
    ],
    layout: 'custom',
    nodes: ['ams', 'app', 'oNotif', 'oSvc', 'oWork', 'client', 'mainThr', 'worker', 'workMgr', 'killed'],
    links: ['osKill', 'recreate', 'offload', 'enqueue'],
    initialState: 'mainThr',
    initialMemory: M_FGS,
    initialHud: hud('Worker Pool', 'var(--mint-d)', 'FGS', 'var(--mint-d)', 'Visible', 'var(--mint-d)', 'RUNNING', 'var(--mint-d)'),
    actionLine: 'Extreme memory pressure kills pid 14210; compare START_STICKY vs WorkManager.',
    sequence: [
      {
        link: 'osKill',
        sys: ['lowmemorykiller', "Kill 'com.example.app' (14210)"],
        memory: { svc: ['@6a1f', 'lost'], job: ['uploading', 'lost'], pid: ['14210', 'lost'] },
        hud: hud('None', 'var(--rose-d)', 'Gone', 'var(--rose-d)', 'Cleared', 'var(--rose-d)', 'KILLED', 'var(--rose-d)'),
      },
      { waitMs: 700 },
      {
        link: 'recreate',
        sys: ['ActivityManager', 'Restarting START_STICKY SyncService (new pid 14802, intent=null)'],
        memory: { pid: ['14802', 'new'], svc: ['@9d40', 'new'] },
        hud: hud('Main thread', 'var(--lilac-d)', 'Restarted', 'var(--lilac-d)', 'Re-post!', 'var(--butter-d)', 'STICKY', 'var(--lilac-d)'),
      },
      {
        link: 'enqueue',
        sys: ['WorkManager', 'Persisted UploadWorker queued with NetworkType.CONNECTED'],
        hud: hud('WorkManager', 'var(--mint-d)', 'Guaranteed', 'var(--mint-d)', 'Optional', 'var(--mut)', 'DURABLE', 'var(--mint-d)'),
      },
    ],
  },
  {
    id: 'recap',
    shortLabel: 'Recap',
    tag: ['RECAP', 'solid'],
    title: 'Services mental model: thread, visibility, durability',
    recap: [
      '<strong>No free thread:</strong> Service callbacks run on the <strong>Main thread</strong> — offload heavy work to coroutines/threads.',
      '<strong>Background limits:</strong> Plain background services are stopped shortly after the app leaves the foreground (Android 8+).',
      '<strong>Foreground Service:</strong> Call <code>startForeground(id, notification)</code> within 5s and declare a valid Android 14 service type.',
      '<strong>Bound Service:</strong> Returns an <code>IBinder</code> for live client calls; auto-destroys when the last client unbinds.',
      '<strong>WorkManager:</strong> Default choice for guaranteed, deferrable background jobs that survive process death and reboots.',
    ],
    callout: {
      kind: 'nextup',
      label: 'NEXT IN MODULE 01',
      html: 'Up next: <strong>Lesson 4 — Broadcast Receivers</strong>. Trace system-wide events through <code>AMS BroadcastQueue</code> and the 10-second ANR timer.',
    },
    layout: 'custom',
    nodes: ['ams', 'app', 'oNotif', 'oSvc', 'oWork', 'client', 'mainThr', 'worker', 'workMgr'],
    links: ['fgsStart', 'promote', 'offload', 'enqueue'],
    initialState: 'worker',
    initialMemory: M_FGS,
    highlightNodes: ['client', 'mainThr', 'worker', 'workMgr'],
    initialHud: hud('Worker Pool', 'var(--mint-d)', 'FGS / WM', 'var(--mint-d)', 'Visible', 'var(--mint-d)', 'COMPLETE', 'var(--mint-d)'),
    actionLine: 'Lesson 3 complete! Service threads, Foreground Services, Binding, and WorkManager in view.',
    sequence: [{ note: 'Hover any node to inspect AMS, Main Thread, Worker Pool, or WorkManager.' }],
  },
];

const svcGoals: GoalItem[] = [
  { text: 'Why Service callbacks still run on the Main thread', unlockStep: 0 },
  { text: 'Offloading work & calling stopSelf(startId)', unlockStep: 1 },
  { text: 'Android 8+ background execution limits', unlockStep: 2 },
  { text: 'Foreground Service 5s notification contract', unlockStep: 3 },
  { text: 'Bound Services & IBinder client lifetimes', unlockStep: 4 },
  { text: 'START_STICKY vs. WorkManager durability', unlockStep: 5 },
];

const svcQuiz: QuizQuestion[] = [
  {
    id: 'svc-main-thread',
    question:
      'Which thread executes a Service’s onCreate() and onStartCommand() callbacks by default?',
    options: [
      'A dedicated background ServiceThread created by Android',
      'The app’s Main (UI) thread',
      'A Binder IPC worker thread',
      'Dispatchers.IO automatically',
    ],
    answerIndex: 1,
    reviewStep: 0,
    explanationHtml:
      'A Service runs in your process’s <strong>Main thread</strong> by default. Heavy work inside <code>onStartCommand()</code> will block UI rendering and trigger an ANR unless you dispatch to a worker thread or coroutine.',
  },
  {
    id: 'svc-fgs-deadline',
    question:
      'What happens if you call startForegroundService() and fail to call startForeground(id, notification) within 5 seconds?',
    options: [
      'Android silently converts it into a background service',
      'Android schedules it inside WorkManager instead',
      'Android crashes the app with ForegroundServiceDidNotStartInTimeException',
      'The service pauses until the user opens the app',
    ],
    answerIndex: 2,
    reviewStep: 3,
    explanationHtml:
      'Calling <code>startForegroundService()</code> enters a strict 5-second contract: your Service must post a visible notification via <code>startForeground()</code> or the OS throws a fatal exception.',
  },
  {
    id: 'svc-bound-lifetime',
    question:
      'A Service was started ONLY via bindService() by two Activities. When does Android call onDestroy() on it?',
    options: [
      'Immediately after onBind() returns',
      'Only when stopSelf() is called',
      'Automatically after both Activities call unbindService()',
      'Never — bound services stay alive until reboot',
    ],
    answerIndex: 2,
    reviewStep: 4,
    explanationHtml:
      'A purely bound Service lives only while at least one client is bound to it. Once the last client unbinds, Android automatically calls <code>onUnbind()</code> and <code>onDestroy()</code>.',
  },
  {
    id: 'svc-workmanager',
    question:
      'You need to sync offline edits to your server whenever the device gets Wi-Fi, even if the user reboots their phone. What should you use?',
    options: [
      'A plain background Service with startService()',
      'A Bound Service',
      'WorkManager with a NetworkType constraint',
      'An Activity onStop() coroutine',
    ],
    answerIndex: 2,
    reviewStep: 5,
    explanationHtml:
      '<code>WorkManager</code> persists jobs and constraints in SQLite and delegates to JobScheduler, guaranteeing execution across process death and device reboots.',
  },
];

export const servicesLesson: LessonSpec = {
  id: 'services',
  moduleId: 'components',
  lessonNumber: 3,
  moduleTotal: 5,
  moduleTitle: '01. Components',
  title: 'Services',
  summary:
    'Bust the background-thread myth, navigate Android 8+ background limits, master Foreground & Bound Services, and know when to pick WorkManager.',
  durationMin: 9,
  difficulty: 'Beginner',
  visualStyle: 'studio',
  defaultLogTag: 'SyncService',
  consolePreset: {
    title: 'Logcat',
    command: 'adb logcat -s SyncService',
  },
  nextLessonId: 'broadcast-receivers',
  nextLessonTitle: 'Broadcast Receivers',
  legend: svcLegend,
  nodes: svcNodes,
  links: svcLinks,
  states: {},
  steps: svcSteps,
  goals: svcGoals,
  quiz: svcQuiz,
};
