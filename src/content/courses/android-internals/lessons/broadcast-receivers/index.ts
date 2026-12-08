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

const bcastNodes: Record<string, NodeDef> = {
  sys: {
    kind: 'slab',
    at: [0.165, 0.295],
    a: 1.25,
    b: 0.74,
    color: 'butter',
    label: 'system_server · AMS',
    tooltip: [
      'AMS BroadcastQueue',
      'Matches broadcast Intents against dynamic & manifest receivers and dispatches via Binder IPC.',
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
      'Receives broadcast Intents on the Main thread; priority is briefly elevated during onReceive().',
    ],
  },
  oQueue: {
    kind: 'obj',
    on: 'sys',
    off: [0.05, 0],
    color: 'peach',
    memKey: { key: 'q', prefix: 'Intent · ' },
    tooltip: [
      'Broadcast Intent',
      'System or app event queued inside AMS before delivery to eligible receivers.',
    ],
  },
  oDyn: {
    kind: 'obj',
    on: 'app',
    off: [-1.25, 0.2],
    color: 'mint',
    memKey: { key: 'rec', prefix: 'Receiver ' },
    tooltip: [
      'BroadcastReceiver instance',
      'Short-lived event handler; considered dead by Android the instant onReceive() returns.',
    ],
  },
  oPend: {
    kind: 'obj',
    on: 'app',
    off: [1.25, -0.2],
    color: 'lilac',
    memKey: { key: 'pend', prefix: 'PendingResult · ' },
    tooltip: [
      'goAsync() PendingResult',
      'Keeps the receiver active while a worker thread finishes brief async work before finish().',
    ],
  },
  event: {
    kind: 'block',
    at: [0.155, 0.68],
    a: 0.56,
    b: 0.56,
    h: 0.95,
    color: 'butter',
    label: 'System Event',
    tooltip: ['Event Source', 'OS trigger (Airplane mode, Battery low, Boot completed) or app sendBroadcast().'],
  },
  amsQ: {
    kind: 'block',
    at: [0.385, 0.68],
    a: 0.58,
    b: 0.58,
    h: 1.35,
    color: 'peach',
    label: 'BroadcastQueue',
    tooltip: ['AMS BroadcastQueue', 'Filters registered receivers, checks permissions/exported flags, enforces 10s ANR timeout.'],
  },
  recv: {
    kind: 'block',
    at: [0.615, 0.68],
    a: 0.58,
    b: 0.58,
    h: 1.55,
    color: 'mint',
    label: 'onReceive()',
    tooltip: ['Main Thread onReceive()', 'Runs synchronously on the Main thread. Returning ends the receiver’s lifetime!'],
  },
  worker: {
    kind: 'block',
    at: [0.845, 0.68],
    a: 0.56,
    b: 0.56,
    h: 1.15,
    color: 'lilac',
    label: 'Worker / Flow',
    tooltip: ['Worker Thread / Kotlin Flow', 'Handles goAsync() work off Main, or replaces local in-app broadcasts cleanly.'],
  },
  anr: {
    kind: 'block',
    at: [0.11, 0.835],
    a: 0.5,
    b: 0.5,
    h: 0.45,
    color: 'rose',
    label: 'ANR (10s)',
    tooltip: ['Broadcast ANR', 'Blocking onReceive() or forgetting pendingResult.finish() triggers an ANR after 10s!'],
  },
};

const bcastLinks: Record<string, LinkDef> = {
  emit: { a: 'event', ap: 'top', b: 'amsQ', bp: 'top', bend: -38, kind: 'ipc', label: 'sendBroadcast()', pillOffset: [0, -15] },
  deliver: { a: 'amsQ', ap: 'top', b: 'recv', bp: 'top', bend: -38, kind: 'up', label: 'Binder IPC', pillOffset: [0, -15] },
  blocked: { a: 'amsQ', ap: 'top', b: 'recv', bp: 'top', bend: -38, kind: 'dn', label: 'Blocked (API 26+)', pillOffset: [0, -15] },
  asyncGo: { a: 'recv', ap: 'top', b: 'worker', bp: 'top', bend: -38, kind: 'new', label: 'goAsync()', pillOffset: [0, -15] },
  finishGo: { a: 'worker', ap: 'left', b: 'recv', bp: 'right', bend: 54, kind: 'up', label: 'pending.finish()', pillOffset: [0, 18] },
  anrHit: { a: 'recv', ap: 'left', b: 'anr', bp: 'right', bend: 20, kind: 'dn', label: 'timeout > 10s!', pillOffset: [22, 16] },
  reg: { a: 'oDyn', ap: 'top', b: 'oQueue', bp: 'top', bend: -16, kind: 'bun' },
};

const BASE_N = ['sys', 'app', 'oQueue', 'oDyn', 'oPend', 'event', 'amsQ', 'recv', 'worker'];

const hud = (
  mode: string,
  modeC: string,
  thr: string,
  thrC: string,
  timer: string,
  timerC: string,
  sec: string,
  secC: string,
): HudMetric[] => [
  { icon: 'send', label: 'DELIVERY', value: mode, color: modeC },
  { icon: 'cpu', label: 'THREAD', value: thr, color: thrC },
  { icon: 'layers', label: 'ANR WINDOW', value: timer, color: timerC },
  { icon: 'eye', label: 'SCOPE', value: sec, color: secC },
];

const bcastLegend: LegendItem[] = [
  { kind: 'line', color: 'var(--peach-d)', label: 'system broadcast' },
  { kind: 'line', color: 'var(--mint-d)', label: 'delivered / finish' },
  { kind: 'line', color: 'var(--rose-d)', label: 'blocked / ANR' },
  { kind: 'dotted', color: 'var(--lilac-d)', label: 'goAsync / register' },
];

const M_INIT: MemoryMap = { q: ['—', 'none'], rec: ['—', 'none'], pend: ['—', 'none'], pid: ['15302', 'kept'] };
const M_REG: MemoryMap = { q: ['AIRPLANE', 'kept'], rec: ['@2f90', 'kept'], pend: ['—', 'none'], pid: ['15302', 'kept'] };

const bcastSteps: StepSpec[] = [
  {
    id: 'system-event',
    shortLabel: 'Publish',
    tag: ['PUB / SUB', 'var(--peach-d)'],
    title: 'System Broadcast: publish-subscribe via AMS BroadcastQueue',
    body: [
      'A <code>BroadcastReceiver</code> lets apps subscribe to system-wide or cross-app events (airplane mode toggled, timezone changed, boot completed) without coupling senders to receivers.',
      'The sender hands an <code>Intent</code> to <code>ActivityManagerService</code>’s <span class="hl">BroadcastQueue</span>, which finds every matching receiver and delivers it over Binder IPC.',
    ],
    callout: {
      kind: 'why',
      label: 'ONE-TO-MANY ROUTING',
      html: 'Because one system broadcast can wake dozens of apps simultaneously, Android heavily restricts which background apps are allowed to receive implicit broadcasts.',
    },
    diff: [
      { kind: 'add', text: 'System emits ACTION_AIRPLANE_MODE_CHANGED Intent' },
      { kind: 'chg', text: 'AMS BroadcastQueue matches subscribed receivers' },
      { kind: 'add', text: 'Binder IPC invokes NetReceiver.onReceive() on Main' },
    ],
    layout: 'custom',
    nodes: BASE_N,
    links: ['emit', 'deliver', 'reg'],
    initialState: 'event',
    initialMemory: { q: ['—', 'none'], rec: ['@2f90', 'kept'], pend: ['—', 'none'], pid: ['15302', 'kept'] },
    initialHud: hud('Queued', 'var(--butter-d)', 'system_server', 'var(--butter-d)', 'Idle', 'var(--mut)', 'System', 'var(--sky-d)'),
    actionLine: 'User toggles Airplane Mode in Quick Settings.',
    sequence: [
      {
        link: 'emit',
        sys: ['BroadcastQueue', 'Enqueue ACTION_AIRPLANE_MODE_CHANGED'],
        memory: { q: ['AIRPLANE', 'new'] },
      },
      {
        link: 'deliver',
        callbacks: ['onReceive(context, intent)  // state=true'],
        hud: hud('Delivered', 'var(--mint-d)', 'Main thread', 'var(--mint-d)', '< 10s', 'var(--mint-d)', 'Dynamic', 'var(--mint-d)'),
      },
    ],
  },
  {
    id: 'dynamic',
    shortLabel: 'Dynamic',
    tag: ['CONTEXT-BOUND', 'var(--mint-d)'],
    title: 'Dynamic Receiver: lives only as long as its Context',
    body: [
      'Calling <code>Context.registerReceiver()</code> subscribes at runtime—for example in <code>Activity.onStart()</code>—and stays active only while your process and that Context are alive.',
      'You <span class="hl">must pair it with unregisterReceiver()</span> in <code>onStop()</code> (or <code>onDestroy()</code>), otherwise Activity destruction throws <code>IntentReceiverLeaked</code>.',
    ],
    callout: {
      kind: 'tip',
      label: 'SYMMETRIC PAIRING',
      html: 'Register in <code>onStart</code> → unregister in <code>onStop</code>. Or wrap registration inside a <code>callbackFlow</code> with <code>awaitClose { unregisterReceiver(r) }</code>.',
    },
    diff: [
      { kind: 'add', text: 'registerReceiver() registers @2f90 inside AMS' },
      { kind: 'chg', text: 'Receives events only while Activity is active' },
      { kind: 'del', text: 'unregisterReceiver() removes subscription cleanly' },
    ],
    layout: 'custom',
    nodes: BASE_N,
    links: ['reg', 'emit', 'deliver'],
    initialState: 'recv',
    initialMemory: M_INIT,
    initialHud: hud('Unregistered', 'var(--mut)', 'Main thread', 'var(--sky-d)', 'Idle', 'var(--mut)', 'Dynamic', 'var(--sky-d)'),
    actionLine: 'Activity registers NetReceiver dynamically in onStart(), then unregisters in onStop().',
    sequence: [
      { memory: { rec: ['@2f90', 'new'] }, callbacks: ['registerReceiver(netReceiver, filter, RECEIVER_NOT_EXPORTED)'] },
      { packetLink: 'reg' },
      { memory: { q: ['Subscribed', 'new'] }, hud: hud('Listening', 'var(--mint-d)', 'Main thread', 'var(--mint-d)', 'Idle', 'var(--mut)', 'Active', 'var(--mint-d)') },
      { waitMs: 700 },
      { callbacks: ['unregisterReceiver(netReceiver)  // onStop()'], memory: { rec: ['@2f90', 'lost'], q: ['Subscribed', 'lost'] }, hud: hud('Removed', 'var(--mut)', 'Main thread', 'var(--mut)', 'Idle', 'var(--mut)', 'Cleaned', 'var(--mint-d)') },
    ],
  },
  {
    id: 'manifest',
    shortLabel: 'Manifest',
    tag: ['ANDROID 8+', 'var(--butter-d)'],
    title: 'Static Manifest Receiver: cold-starts apps, heavily restricted',
    body: [
      'Declaring <code>&lt;receiver&gt;</code> in <code>AndroidManifest.xml</code> lets Android cold-start your process just to deliver an Intent—even if your app isn’t running.',
      'To stop "broadcast storms", Android 8 (API 26) <span class="hl">blocked most implicit broadcasts</span> (like <code>CONNECTIVITY_ACTION</code>) for manifest receivers. Only explicit intents and exempt broadcasts (like <code>BOOT_COMPLETED</code>, <code>LOCALE_CHANGED</code>) still wake static receivers.',
    ],
    callout: {
      kind: 'tip',
      label: 'CONNECTIVITY CHANGES',
      html: 'Never use a manifest receiver for network status. Use <code>ConnectivityManager.registerDefaultNetworkCallback()</code> or <code>WorkManager</code> constraints instead.',
    },
    diff: [
      { kind: 'del', text: 'Implicit CONNECTIVITY_ACTION blocked for manifest receivers' },
      { kind: 'add', text: 'Exempt broadcasts (BOOT_COMPLETED) still cold-start process' },
      { kind: 'chg', text: 'Use ConnectivityManager / WorkManager for background triggers' },
    ],
    layout: 'custom',
    nodes: BASE_N,
    links: ['emit', 'blocked'],
    initialState: 'event',
    initialMemory: { q: ['—', 'none'], rec: ['Manifest', 'kept'], pend: ['—', 'none'], pid: ['cold', 'kept'] },
    initialHud: hud('Implicit', 'var(--butter-d)', 'system_server', 'var(--butter-d)', 'Idle', 'var(--mut)', 'Manifest', 'var(--butter-d)'),
    actionLine: 'Wi-Fi reconnects while app process is not running.',
    sequence: [
      { link: 'emit', sys: ['BroadcastQueue', 'ACTION_CONNECTIVITY_CHANGE (implicit)'], memory: { q: ['CONNECTIVITY', 'new'] } },
      {
        link: 'blocked',
        sys: ['BroadcastQueue', 'Background execution not allowed: skipping manifest receiver'],
        hud: hud('Blocked!', 'var(--rose-d)', 'No wake-up', 'var(--rose-d)', 'N/A', 'var(--mut)', 'API 26+ Rule', 'var(--rose-d)'),
      },
    ],
  },
  {
    id: 'anr-window',
    shortLabel: '10s ANR',
    tag: ['MAIN THREAD', 'var(--rose-d)'],
    title: 'The 10-second ANR clock & instant death on return',
    body: [
      '<code>onReceive()</code> executes on the <span class="hl">Main thread</span>. If it blocks for more than <strong>10 seconds</strong> (foreground broadcast), Android triggers an ANR.',
      'Equally dangerous: if you spawn a raw fire-and-forget thread and return from <code>onReceive()</code>, Android immediately marks the receiver dead and drops your process to cached—<code>lmkd</code> can kill your thread mid-flight!',
    ],
    callout: {
      kind: 'warn',
      label: 'NEVER FIRE-AND-FORGET',
      html: 'Once <code>onReceive()</code> returns, the BroadcastReceiver is finished. For work longer than a few milliseconds, use <code>goAsync()</code> (brief) or enqueue <code>WorkManager</code> (long).',
    },
    diff: [
      { kind: 'chg', text: 'onReceive() runs synchronously on Main thread' },
      { kind: 'del', text: 'Blocking > 10s triggers Broadcast ANR' },
      { kind: 'del', text: 'Returning drops process priority immediately' },
    ],
    layout: 'custom',
    nodes: [...BASE_N, 'anr'],
    links: ['emit', 'deliver', 'anrHit'],
    initialState: 'recv',
    initialMemory: M_REG,
    initialHud: hud('Active', 'var(--butter-d)', 'Main thread', 'var(--rose-d)', '9.8s / 10s', 'var(--rose-d)', 'Blocking!', 'var(--rose-d)'),
    actionLine: 'Bad pattern: synchronous network/disk work inside onReceive().',
    sequence: [
      { callbacks: ['onReceive() -> synchronous DB migration on Main...'] },
      { waitMs: 700 },
      {
        link: 'anrHit',
        sys: ['ActivityManager', 'ANR in com.example.app — Broadcast of Intent { AIRPLANE }'],
        hud: hud('TIMED OUT', 'var(--rose-d)', 'Main blocked', 'var(--rose-d)', '> 10s ANR!', 'var(--rose-d)', 'Killed', 'var(--rose-d)'),
      },
    ],
  },
  {
    id: 'go-async',
    shortLabel: 'goAsync()',
    tag: ['ASYNC HANDOFF', 'var(--lilac-d)'],
    title: 'goAsync(): keep the receiver alive on a worker thread',
    body: [
      'Need to read DataStore or write a quick row off the Main thread? Call <code>val pending = goAsync()</code> inside <code>onReceive()</code>.',
      '<code>goAsync()</code> hands you a <code>PendingResult</code> that tells Android "keep this process elevated until I call <span class="hl">pending.finish()</span>"—while freeing the Main thread immediately. Note: the 10-second total budget still applies!',
    ],
    callout: {
      kind: 'tip',
      label: 'ALWAYS CALL finish() IN finally',
      html: 'Wrap your coroutine in <code>try { ... } finally { pending.finish() }</code> so an exception never leaks the <code>PendingResult</code> and causes a silent ANR.',
    },
    diff: [
      { kind: 'add', text: 'goAsync() returns PendingResult & frees Main thread' },
      { kind: 'add', text: 'Worker thread completes brief I/O safely' },
      { kind: 'chg', text: 'pending.finish() releases receiver before 10s limit' },
    ],
    layout: 'custom',
    nodes: BASE_N,
    links: ['deliver', 'asyncGo', 'finishGo'],
    initialState: 'recv',
    initialMemory: M_REG,
    initialHud: hud('Active', 'var(--mint-d)', 'Main thread', 'var(--peach-d)', '0.1s / 10s', 'var(--mint-d)', 'goAsync()', 'var(--lilac-d)'),
    actionLine: 'NetReceiver calls goAsync() and hands off I/O to Dispatchers.IO.',
    sequence: [
      {
        link: 'asyncGo',
        callbacks: ['val pending = goAsync()', 'scope.launch(Dispatchers.IO) { persistFlag() }'],
        memory: { pend: ['Active', 'new'] },
        hud: hud('Extended', 'var(--lilac-d)', 'Worker Pool', 'var(--mint-d)', '0.4s / 10s', 'var(--mint-d)', 'Safe', 'var(--mint-d)'),
      },
      { waitMs: 700 },
      {
        link: 'finishGo',
        callbacks: ['pending.finish()  // receiver cleanly released'],
        memory: { pend: ['Done', 'lost'] },
        hud: hud('Finished', 'var(--mint-d)', 'Idle', 'var(--mut)', '0.6s (OK)', 'var(--mint-d)', 'Released', 'var(--mint-d)'),
      },
    ],
  },
  {
    id: 'security',
    shortLabel: 'Security',
    tag: ['ANDROID 14+', 'var(--sky-d)'],
    title: 'RECEIVER_NOT_EXPORTED & replacing local broadcasts',
    body: [
      'Starting in Android 14 (API 34), every dynamic <code>registerReceiver()</code> for non-system broadcasts <span class="hl">must explicitly pass</span> <code>RECEIVER_EXPORTED</code> or <code>RECEIVER_NOT_EXPORTED</code>—otherwise it throws a <code>SecurityException</code>.',
      'And for events strictly <em>inside</em> your own app, don’t use BroadcastReceivers (or deprecated <code>LocalBroadcastManager</code>): use Kotlin <code>SharedFlow</code> / <code>StateFlow</code> in a shared repository!',
    ],
    callout: {
      kind: 'why',
      label: 'WHY THIS PREVENTS EXPLOITS',
      html: 'Exported receivers accept forged Intents from any malicious app on the device. Defaulting to <code>RECEIVER_NOT_EXPORTED</code> closes that entire attack surface.',
    },
    diff: [
      { kind: 'add', text: 'RECEIVER_NOT_EXPORTED blocks forged external Intents' },
      { kind: 'chg', text: 'In-app events move to Kotlin SharedFlow / StateFlow' },
      { kind: 'chg', text: 'Long background tasks hand off to WorkManager' },
    ],
    layout: 'custom',
    nodes: BASE_N,
    links: ['emit', 'deliver', 'asyncGo'],
    initialState: 'amsQ',
    initialMemory: { q: ['INTERNAL', 'kept'], rec: ['@2f90', 'kept'], pend: ['—', 'none'], pid: ['15302', 'kept'] },
    initialHud: hud('Protected', 'var(--mint-d)', 'Main thread', 'var(--sky-d)', 'Fast', 'var(--mint-d)', 'NOT_EXPORTED', 'var(--mint-d)'),
    actionLine: 'External app attempts to spoof an internal broadcast; AMS rejects it.',
    sequence: [
      { sys: ['BroadcastQueue', 'Rejected external Intent -> receiver marked RECEIVER_NOT_EXPORTED'] },
      { link: 'deliver', callbacks: ['Only trusted system / same-app Intents delivered'] },
      { link: 'asyncGo', note: 'Tip: For intra-app events, prefer Kotlin SharedFlow over broadcasts.' },
    ],
  },
  {
    id: 'recap',
    shortLabel: 'Recap',
    tag: ['RECAP', 'solid'],
    title: 'Broadcast Receivers mental model',
    recap: [
      '<strong>AMS BroadcastQueue:</strong> Routes pub-sub Intents across processes over Binder IPC.',
      '<strong>Dynamic vs. Manifest:</strong> Pair dynamic receivers with <code>unregisterReceiver()</code>; Android 8+ blocks most implicit manifest broadcasts.',
      '<strong>10-second Main-thread rule:</strong> Never block <code>onReceive()</code> or spawn untracked threads—use <code>goAsync()</code> + <code>finish()</code> or enqueue <code>WorkManager</code>.',
      '<strong>Lock down scope:</strong> Pass <code>RECEIVER_NOT_EXPORTED</code> on Android 14+, and use Kotlin <code>Flow</code> for in-app communication.',
    ],
    callout: {
      kind: 'nextup',
      label: 'FINAL LESSON IN MODULE 01',
      html: 'Up next: <strong>Lesson 5 — Content Providers</strong>. See how apps share structured data & files across processes via <code>content://</code> URIs and shared-memory <code>CursorWindow</code>.',
    },
    layout: 'custom',
    nodes: BASE_N,
    links: ['emit', 'deliver', 'asyncGo'],
    initialState: 'recv',
    initialMemory: M_REG,
    highlightNodes: ['event', 'amsQ', 'recv', 'worker'],
    initialHud: hud('Protected', 'var(--mint-d)', 'Main + IO', 'var(--mint-d)', '< 10s', 'var(--mint-d)', 'NOT_EXPORTED', 'var(--mint-d)'),
    actionLine: 'Lesson 4 complete! BroadcastQueue, goAsync(), and Android 14 security mastered.',
    sequence: [{ note: 'Hover any node to review BroadcastQueue, onReceive(), or PendingResult.' }],
  },
];

const bcastGoals: GoalItem[] = [
  { text: 'How AMS BroadcastQueue routes Intents over Binder', unlockStep: 0 },
  { text: 'Dynamic registerReceiver() lifecycle & cleanup', unlockStep: 1 },
  { text: 'Android 8+ limits on manifest implicit broadcasts', unlockStep: 2 },
  { text: 'The 10-second Main-thread ANR window', unlockStep: 3 },
  { text: 'Offloading brief work safely with goAsync()', unlockStep: 4 },
  { text: 'Android 14 RECEIVER_NOT_EXPORTED & Flow alternative', unlockStep: 5 },
];

const bcastQuiz: QuizQuestion[] = [
  {
    id: 'bcast-anr-window',
    question:
      'Why is spawning a raw Thread inside BroadcastReceiver.onReceive() and returning immediately unsafe?',
    options: [
      'Android forbids creating threads from BroadcastReceivers',
      'Once onReceive() returns, Android considers the receiver finished and may kill the cached process mid-work',
      'Threads spawned from onReceive() run on the Main thread anyway',
      'It automatically triggers a SecurityException on Android 14',
    ],
    answerIndex: 1,
    reviewStep: 3,
    explanationHtml:
      'Returning from <code>onReceive()</code> tells AMS the receiver is done, dropping your process priority immediately. Use <code>goAsync()</code> + <code>pending.finish()</code> for brief async work or <code>WorkManager</code> for longer jobs.',
  },
  {
    id: 'bcast-api26-manifest',
    question:
      'You declare a manifest <receiver> for CONNECTIVITY_ACTION on Android 14. Why does onReceive() never fire when Wi-Fi toggles in the background?',
    options: [
      'Wi-Fi broadcasts require a Foreground Service',
      'Android 8 (API 26+) blocks most implicit broadcasts for static manifest receivers to prevent wake-up storms',
      'Manifest receivers only work in debug builds',
      'You forgot to call goAsync()',
    ],
    answerIndex: 1,
    reviewStep: 2,
    explanationHtml:
      'Since Android 8, most implicit broadcasts cannot wake static manifest receivers. Use <code>ConnectivityManager.registerDefaultNetworkCallback()</code> or <code>WorkManager</code> network constraints.',
  },
  {
    id: 'bcast-goasync',
    question: 'When using goAsync() inside onReceive(), what must you always call once the worker finishes?',
    options: [
      'stopSelf()',
      'unregisterReceiver()',
      'pendingResult.finish()',
      'abortBroadcast()',
    ],
    answerIndex: 2,
    reviewStep: 4,
    explanationHtml:
      'Calling <code>pendingResult.finish()</code> (ideally inside a <code>finally</code> block) signals AMS that your async work is complete before the 10-second ANR timer expires.',
  },
  {
    id: 'bcast-android14-flag',
    question:
      'What is required on Android 14 (API 34+) when calling Context.registerReceiver() for an app-defined custom broadcast?',
    options: [
      'Passing either RECEIVER_EXPORTED or RECEIVER_NOT_EXPORTED explicitly',
      'Declaring a Foreground Service type',
      'Wrapping it in LocalBroadcastManager',
      'Requesting POST_NOTIFICATIONS permission',
    ],
    answerIndex: 0,
    reviewStep: 5,
    explanationHtml:
      'Android 14 enforces explicit export flags on runtime receivers—prefer <code>RECEIVER_NOT_EXPORTED</code> (or Kotlin <code>SharedFlow</code> for in-app events).',
  },
];

export const broadcastReceiversLesson: LessonSpec = {
  id: 'broadcast-receivers',
  moduleId: 'components',
  lessonNumber: 4,
  moduleTotal: 5,
  moduleTitle: '01. Components',
  title: 'Broadcast Receivers',
  summary:
    'Trace system events through AMS BroadcastQueue, avoid the 10-second Main-thread ANR trap with goAsync(), and lock down receivers on Android 14.',
  durationMin: 8,
  difficulty: 'Beginner',
  visualStyle: 'studio',
  defaultLogTag: 'NetReceiver',
  consolePreset: {
    title: 'Logcat',
    command: 'adb logcat -s NetReceiver BroadcastQueue',
  },
  nextLessonId: 'content-providers',
  nextLessonTitle: 'Content Providers',
  legend: bcastLegend,
  nodes: bcastNodes,
  links: bcastLinks,
  states: {},
  steps: bcastSteps,
  goals: bcastGoals,
  quiz: bcastQuiz,
};
