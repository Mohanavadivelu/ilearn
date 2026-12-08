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

const provNodes: Record<string, NodeDef> = {
  ams: {
    kind: 'slab',
    at: [0.165, 0.295],
    a: 1.25,
    b: 0.74,
    color: 'butter',
    label: 'system_server · AMS',
    tooltip: [
      'AMS & PackageManager',
      'Resolves content:// authority strings to the owning app, starts its process, and tracks URI grants.',
    ],
  },
  provProc: {
    kind: 'slab',
    at: [0.53, 0.295],
    a: 2.45,
    b: 0.92,
    color: 'sky',
    memKey: { key: 'pid', prefix: 'provider process · pid ' },
    tooltip: [
      'Provider Process',
      'Hosts the ContentProvider, SQLite/files, and writes rows into shared ashmem CursorWindows.',
    ],
  },
  oGrant: {
    kind: 'obj',
    on: 'ams',
    off: [0.05, 0],
    color: 'peach',
    memKey: { key: 'grant', prefix: 'URI Grant · ' },
    tooltip: [
      'Temporary URI Permission',
      'FLAG_GRANT_READ_URI_PERMISSION grants access to a single content:// file without broad storage permissions.',
    ],
  },
  oProv: {
    kind: 'obj',
    on: 'provProc',
    off: [-1.25, 0.2],
    color: 'mint',
    memKey: { key: 'prov', prefix: 'Provider ' },
    tooltip: [
      'NotesProvider instance',
      'Initialized BEFORE Application.onCreate()! Serves query/insert/update/delete over Binder threads.',
    ],
  },
  oWin: {
    kind: 'obj',
    on: 'provProc',
    off: [1.25, -0.2],
    color: 'lilac',
    memKey: { key: 'win', prefix: 'CursorWindow · ' },
    tooltip: [
      '2 MB ashmem CursorWindow',
      'Shared memory buffer transferring bulk query rows across processes without hitting Binder’s 1 MB cap.',
    ],
  },
  client: {
    kind: 'block',
    at: [0.155, 0.68],
    a: 0.56,
    b: 0.56,
    h: 0.95,
    color: 'sky',
    label: 'Client App',
    tooltip: ['Client Process', 'Requests data or files using a content://authority/path URI.'],
  },
  resolver: {
    kind: 'block',
    at: [0.385, 0.68],
    a: 0.58,
    b: 0.58,
    h: 1.35,
    color: 'peach',
    label: 'ContentResolver',
    tooltip: ['ContentResolver', 'Client-side proxy that resolves authorities via AMS and manages Binder & Cursor IPC.'],
  },
  provider: {
    kind: 'block',
    at: [0.615, 0.68],
    a: 0.58,
    b: 0.58,
    h: 1.55,
    color: 'mint',
    label: 'ContentProvider',
    tooltip: ['ContentProvider', 'Runs query/insert/update/delete on Binder worker threads (except onCreate on Main!).'],
  },
  storage: {
    kind: 'block',
    at: [0.845, 0.68],
    a: 0.56,
    b: 0.56,
    h: 1.25,
    color: 'lilac',
    label: 'SQLite / Files',
    tooltip: ['Backing Store', 'Private SQLite database or internal files directory shielded behind the Provider API.'],
  },
};

const provLinks: Record<string, LinkDef> = {
  ask: { a: 'client', ap: 'top', b: 'resolver', bp: 'top', bend: -38, kind: 'up', label: 'content:// URI', pillOffset: [0, -15] },
  ipcQuery: { a: 'resolver', ap: 'top', b: 'provider', bp: 'top', bend: -38, kind: 'ipc', label: 'Binder IPC', pillOffset: [0, -15] },
  dbRead: { a: 'provider', ap: 'top', b: 'storage', bp: 'top', bend: -38, kind: 'up', label: 'SQLite / File', pillOffset: [0, -15] },
  cursorRet: { a: 'provider', ap: 'left', b: 'resolver', bp: 'right', bend: 54, kind: 'new', label: 'CursorWindow (ashmem)', pillOffset: [0, 18] },
  notifyObs: { a: 'resolver', ap: 'left', b: 'client', bp: 'right', bend: 54, kind: 'up', label: 'ContentObserver', pillOffset: [0, 18] },
  grantArc: { a: 'oProv', ap: 'top', b: 'oGrant', bp: 'top', bend: -16, kind: 'bun' },
};

const BASE_N = ['ams', 'provProc', 'oGrant', 'oProv', 'oWin', 'client', 'resolver', 'provider', 'storage'];

const hud = (
  ipc: string,
  ipcC: string,
  mem: string,
  memC: string,
  thr: string,
  thrC: string,
  sec: string,
  secC: string,
): HudMetric[] => [
  { icon: 'send', label: 'TRANSPORT', value: ipc, color: ipcC },
  { icon: 'layers', label: 'BUFFER', value: mem, color: memC },
  { icon: 'cpu', label: 'THREAD', value: thr, color: thrC },
  { icon: 'eye', label: 'ACCESS', value: sec, color: secC },
];

const provLegend: LegendItem[] = [
  { kind: 'line', color: 'var(--mint-d)', label: 'URI / query / observe' },
  { kind: 'line', color: 'var(--peach-d)', label: 'Binder IPC' },
  { kind: 'dotted', color: 'var(--lilac-d)', label: 'ashmem CursorWindow / grant' },
];

const M_INIT: MemoryMap = { grant: ['—', 'none'], prov: ['—', 'none'], win: ['—', 'none'], pid: ['16044', 'kept'] };
const M_LIVE: MemoryMap = { grant: ['—', 'none'], prov: ['@5c1a', 'kept'], win: ['2 MB ashmem', 'kept'], pid: ['16044', 'kept'] };

const provSteps: StepSpec[] = [
  {
    id: 'uri-lookup',
    shortLabel: 'URI Lookup',
    tag: ['DISCOVERY', 'var(--sky-d)'],
    title: 'URI Resolution: how content:// finds another app',
    body: [
      'A <code>ContentProvider</code> is Android’s sandbox-safe way to share structured data or files across processes. Clients never touch another app’s SQLite file directly—they query a <span class="hl">content://authority/path</span> URI through <code>ContentResolver</code>.',
      '<code>ContentResolver</code> asks <code>AMS</code> to resolve the authority via <code>PackageManager</code>, wakes the target process if needed, and receives a Binder proxy to it.',
    ],
    callout: {
      kind: 'why',
      label: 'WHY NOT DIRECT FILES?',
      html: 'Every Android app runs under its own Linux UID. <code>ContentProvider</code> lets you expose only specific rows, columns, or single files without opening your private directory.',
    },
    diff: [
      { kind: 'add', text: 'Client queries content://com.example.notes/items' },
      { kind: 'chg', text: 'AMS resolves authority → NotesProvider (pid 16044)' },
      { kind: 'add', text: 'ContentResolver acquires Binder IContentProvider proxy' },
    ],
    layout: 'custom',
    nodes: BASE_N,
    links: ['ask', 'ipcQuery', 'dbRead'],
    initialState: 'client',
    initialMemory: M_INIT,
    initialHud: hud('Resolving', 'var(--sky-d)', 'None', 'var(--mut)', 'Client IO', 'var(--sky-d)', 'Checking', 'var(--butter-d)'),
    actionLine: 'Client app calls contentResolver.query(Uri.parse("content://com.example.notes/items")).',
    sequence: [
      { link: 'ask', sys: ['ContentResolver', 'Resolve authority "com.example.notes" via AMS'] },
      {
        link: 'ipcQuery',
        sys: ['ActivityManager', 'Acquired provider com.example.notes/.NotesProvider (pid 16044)'],
        memory: { prov: ['@5c1a', 'new'] },
        hud: hud('Binder IPC', 'var(--peach-d)', 'Ready', 'var(--sky-d)', 'Binder pool', 'var(--mint-d)', 'Allowed', 'var(--mint-d)'),
      },
    ],
  },
  {
    id: 'startup-order',
    shortLabel: 'Early Init',
    tag: ['COLD START', 'var(--rose-d)'],
    title: 'Gotcha: ContentProvider.onCreate() runs BEFORE Application.onCreate()',
    body: [
      'When Android starts your process, it instantiates every declared <code>ContentProvider</code> and calls its <code>onCreate()</code> on the <span class="hl">Main thread BEFORE Application.onCreate()</span>.',
      'Many third-party SDKs historically abused empty ContentProviders to auto-initialize without asking you—silently adding hundreds of milliseconds to your cold start time!',
    ],
    callout: {
      kind: 'tip',
      label: 'USE JETPACK APP STARTUP',
      html: 'Keep <code>ContentProvider.onCreate()</code> nearly empty (defer DB opening until first query) and consolidate SDK initialization with <code>androidx.startup</code> (one single provider).',
    },
    diff: [
      { kind: 'add', text: 'NotesProvider.onCreate() runs first on Main thread' },
      { kind: 'chg', text: 'Application.onCreate() & Activity wait until providers finish' },
      { kind: 'chg', text: 'Defer heavy DB init until first query() on Binder thread' },
    ],
    layout: 'custom',
    nodes: BASE_N,
    links: ['ipcQuery', 'dbRead'],
    initialState: 'provider',
    initialMemory: M_INIT,
    initialHud: hud('Cold Start', 'var(--butter-d)', 'None', 'var(--mut)', 'Main thread!', 'var(--rose-d)', 'Init Order', 'var(--butter-d)'),
    actionLine: 'App process 16044 cold-starts. Watch startup callback order in Logcat.',
    sequence: [
      {
        hit: 'provider',
        callbacks: ['1. NotesProvider.onCreate()  // runs BEFORE Application!'],
        memory: { prov: ['@5c1a', 'new'] },
      },
      { waitMs: 550 },
      { sys: ['MyApplication', '2. Application.onCreate()'] },
      { sys: ['MainActivity', '3. MainActivity.onCreate() — delayed if providers were slow!'] },
      { hud: hud('Started', 'var(--mint-d)', 'Lazy DB', 'var(--mint-d)', 'Main free', 'var(--mint-d)', 'Fast Start', 'var(--mint-d)') },
    ],
  },
  {
    id: 'cursor-window',
    shortLabel: 'CursorWindow',
    tag: ['SHARED MEMORY', 'var(--lilac-d)'],
    title: 'Binder + CursorWindow (ashmem): moving rows fast',
    body: [
      'Binder’s per-process transaction buffer is capped at <strong>1 MB</strong>—too small for large SQLite result sets. So how do Contacts or MediaStore return thousands of rows?',
      'The provider fills a <span class="hl">2 MB shared-memory CursorWindow (ashmem)</span> and passes only its file descriptor over Binder. Both processes read the same physical RAM pages with zero extra copies!',
    ],
    callout: {
      kind: 'tip',
      label: 'ALWAYS CLOSE YOUR CURSOR',
      html: 'Wrap queries in Kotlin’s <code>cursor?.use { ... }</code>. Leaking an unclosed <code>Cursor</code> holds open an ashmem file descriptor and triggers StrictMode warnings.',
    },
    diff: [
      { kind: 'add', text: 'Provider queries SQLite on a Binder worker thread' },
      { kind: 'add', text: 'Rows written into 2 MB ashmem CursorWindow' },
      { kind: 'chg', text: 'Client reads shared memory directly via Cursor FD' },
    ],
    layout: 'custom',
    nodes: BASE_N,
    links: ['ask', 'ipcQuery', 'dbRead', 'cursorRet'],
    initialState: 'resolver',
    initialMemory: { grant: ['—', 'none'], prov: ['@5c1a', 'kept'], win: ['—', 'none'], pid: ['16044', 'kept'] },
    initialHud: hud('Binder IPC', 'var(--peach-d)', 'Allocating', 'var(--lilac-d)', 'Binder pool', 'var(--mint-d)', 'Read-only', 'var(--sky-d)'),
    actionLine: 'Client queries 500 notes. Provider streams rows through ashmem CursorWindow.',
    sequence: [
      { link: 'ipcQuery', callbacks: ['query(uri, projection, selection, args)  // Binder thread'] },
      { link: 'dbRead', sys: ['SQLiteDatabase', 'SELECT _id, title FROM notes -> 500 rows'] },
      {
        memory: { win: ['2 MB ashmem', 'new'] },
        link: 'cursorRet',
        flows: [{ linkId: 'cursorRet', cls: 'fr', rate: 1.5, speed: 78 }],
        sys: ['CursorWindow', 'Mapped ashmem FD into client process (zero bulk Binder copy)'],
        hud: hud('ashmem FD', 'var(--lilac-d)', '2 MB Window', 'var(--lilac-d)', 'Binder pool', 'var(--mint-d)', 'Streaming', 'var(--mint-d)'),
      },
    ],
  },
  {
    id: 'crud-notify',
    shortLabel: 'CRUD & Obs',
    tag: ['REACTIVE', 'var(--mint-d)'],
    title: 'CRUD routing & ContentObserver live updates',
    body: [
      'A ContentProvider exposes four uniform operations: <code>query</code>, <code>insert</code>, <code>update</code>, and <code>delete</code>, using <code>UriMatcher</code> to route collection URIs (<code>/items</code>) vs. single-row URIs (<code>/items/#</code>).',
      'When data mutates, the provider calls <code>contentResolver.notifyChange(uri, null)</code> so every subscribed <span class="hl">ContentObserver</span> in other apps refreshes automatically.',
    ],
    callout: {
      kind: 'tip',
      label: 'THREADING DIFFERENCE',
      html: 'Unlike <code>onCreate()</code>, calls to <code>query()</code> / <code>insert()</code> / <code>update()</code> / <code>delete()</code> arrive concurrently on <strong>Binder worker threads</strong>—make your provider thread-safe!',
    },
    diff: [
      { kind: 'add', text: 'insert() writes new row to SQLite on Binder thread' },
      { kind: 'chg', text: 'notifyChange(uri) signals system ContentService' },
      { kind: 'add', text: 'Client ContentObserver triggers live UI refresh' },
    ],
    layout: 'custom',
    nodes: BASE_N,
    links: ['ask', 'ipcQuery', 'dbRead', 'notifyObs'],
    initialState: 'client',
    initialMemory: M_LIVE,
    initialHud: hud('Binder IPC', 'var(--peach-d)', '2 MB Window', 'var(--lilac-d)', 'Binder pool', 'var(--mint-d)', 'Read/Write', 'var(--mint-d)'),
    actionLine: 'Provider inserts a new note and notifies observing clients.',
    sequence: [
      { link: 'ipcQuery', callbacks: ['insert(content://com.example.notes/items, values)'] },
      { link: 'dbRead', sys: ['SQLiteDatabase', 'INSERT INTO notes -> rowId=43'] },
      {
        link: 'notifyObs',
        callbacks: ['contentResolver.notifyChange(uri, null) -> ContentObserver.onChange()'],
        hud: hud('Notified', 'var(--mint-d)', 'Synced', 'var(--mint-d)', 'Binder pool', 'var(--mint-d)', 'Reactive', 'var(--mint-d)'),
      },
    ],
  },
  {
    id: 'file-provider',
    shortLabel: 'FileProvider',
    tag: ['FILE SHARING', 'var(--peach-d)'],
    title: 'FileProvider: sharing one file safely with temporary URI grants',
    body: [
      'Since Android 7 (API 24), passing a raw <code>file://</code> URI to another app crashes with <code>FileUriExposedException</code>.',
      'Instead, declare Jetpack’s <code>FileProvider</code> to wrap your private file in a <code>content://</code> URI and attach <span class="hl">FLAG_GRANT_READ_URI_PERMISSION</span>. <code>AMS</code> grants the receiver temporary read access to <em>only that single file</em> until its task finishes.',
    ],
    callout: {
      kind: 'tip',
      label: 'ZERO STORAGE PERMISSIONS',
      html: 'Using <code>FileProvider</code> + <code>FLAG_GRANT_READ_URI_PERMISSION</code> works cleanly across every Android version without requesting scary broad storage permissions.',
    },
    diff: [
      { kind: 'del', text: 'file:// URIs blocked by FileUriExposedException' },
      { kind: 'add', text: 'FileProvider generates content://.../report.pdf' },
      { kind: 'add', text: 'AMS issues scoped temporary READ grant to target app' },
    ],
    layout: 'custom',
    nodes: BASE_N,
    links: ['ask', 'ipcQuery', 'grantArc', 'dbRead'],
    initialState: 'provider',
    initialMemory: { grant: ['—', 'none'], prov: ['FileProvider', 'kept'], win: ['—', 'none'], pid: ['16044', 'kept'] },
    initialHud: hud('File FD', 'var(--peach-d)', 'ParcelFileDesc', 'var(--sky-d)', 'Binder pool', 'var(--mint-d)', 'Pending Grant', 'var(--butter-d)'),
    actionLine: 'Your app shares a private PDF to a PDF viewer via FileProvider.',
    sequence: [
      { packetLink: 'grantArc' },
      {
        memory: { grant: ['READ (1 file)', 'new'] },
        sys: ['UriGrantsManager', 'Granted temporary READ on content://.../cache/report.pdf'],
      },
      {
        link: 'ask',
        callbacks: ['openFile(uri, "r") -> ParcelFileDescriptor (read-only)'],
        hud: hud('Scoped FD', 'var(--mint-d)', '1 File Only', 'var(--mint-d)', 'Binder pool', 'var(--mint-d)', 'Temp READ', 'var(--mint-d)'),
      },
    ],
  },
  {
    id: 'security',
    shortLabel: 'Security',
    tag: ['HARDENING', 'var(--rose-d)'],
    title: 'Security & performance pitfalls to avoid',
    body: [
      'Always keep <code>android:exported="false"</code> unless other apps genuinely need your provider—and when exporting, guard paths with custom permissions or <code>grantUriPermissions</code>.',
      'Never concatenate untrusted client strings into SQL (use <code>?</code> selection args to block <span class="hl">SQL injection</span>), and always call <code>ContentResolver.query()</code> off the client’s Main thread.',
    ],
    callout: {
      kind: 'warn',
      label: 'COMMON VULNERABILITY',
      html: 'Exported providers that interpolate <code>selection</code> or accept unvalidated <code>../</code> path traversal segments are one of the top Android security bugs.',
    },
    diff: [
      { kind: 'add', text: 'android:exported="false" + path-permission guards' },
      { kind: 'add', text: 'Parameterized `?` queries block SQL injection' },
      { kind: 'chg', text: 'Client queries run on Dispatchers.IO, never Main' },
    ],
    layout: 'custom',
    nodes: BASE_N,
    links: ['ask', 'ipcQuery', 'dbRead'],
    initialState: 'provider',
    initialMemory: { grant: ['Scoped', 'kept'], prov: ['@5c1a', 'kept'], win: ['Parameterized', 'kept'], pid: ['16044', 'kept'] },
    initialHud: hud('Hardened', 'var(--mint-d)', 'Validated', 'var(--mint-d)', 'Client IO', 'var(--mint-d)', 'exported=false', 'var(--mint-d)'),
    actionLine: 'Auditing ContentProvider export flags, SQL parameterization, and client threading.',
    sequence: [
      { link: 'ask', sys: ['Client', 'withContext(Dispatchers.IO) { contentResolver.query(...) }'] },
      { link: 'ipcQuery', callbacks: ['Parameterized query: WHERE _id = ?  args=[42]'] },
      { link: 'dbRead', note: 'Private by default, canonicalized paths, zero Main-thread disk I/O.' },
    ],
  },
  {
    id: 'recap',
    shortLabel: 'Recap',
    tag: ['RECAP', 'solid'],
    title: 'Module 01 Complete! All 5 Android Components mastered',
    recap: [
      '<strong>URI abstraction:</strong> <code>ContentResolver</code> resolves <code>content://</code> authorities through AMS to share data cleanly across process sandboxes.',
      '<strong>Startup order:</strong> <code>ContentProvider.onCreate()</code> runs <strong>before</strong> <code>Application.onCreate()</code> on Main—keep it instant.',
      '<strong>CursorWindow (ashmem):</strong> Transfers bulk query rows via 2 MB shared memory instead of Binder’s 1 MB cap; always close Cursors.',
      '<strong>FileProvider & Security:</strong> Use temporary URI grants instead of <code>file://</code>, default <code>exported="false"</code>, and parameterize SQL.',
    ],
    callout: {
      kind: 'nextup',
      label: 'MODULE 01 COMPLETE',
      html: 'You’ve completed all 5 lessons in <strong>01. Components</strong>! Jump into the <strong>20-question Practice Hub</strong> or review the full <strong>Components Cheatsheet</strong>.',
    },
    layout: 'custom',
    nodes: BASE_N,
    links: ['ask', 'ipcQuery', 'dbRead', 'cursorRet'],
    initialState: 'provider',
    initialMemory: M_LIVE,
    highlightNodes: ['client', 'resolver', 'provider', 'storage'],
    initialHud: hud('Binder + FD', 'var(--mint-d)', '2 MB ashmem', 'var(--lilac-d)', 'Binder pool', 'var(--mint-d)', 'Module Done!', 'var(--mint-d)'),
    actionLine: 'Module 01 (Components) complete! Ready for the 20-scenario Practice Quiz.',
    sequence: [{ note: 'All 5 lessons of 01. Components are now unlocked and searchable via Ctrl+K.' }],
  },
];

const provGoals: GoalItem[] = [
  { text: 'How content:// URIs resolve across processes via AMS', unlockStep: 0 },
  { text: 'Why ContentProvider.onCreate() runs before Application', unlockStep: 1 },
  { text: 'Shared-memory CursorWindow (ashmem) vs. 1 MB Binder limit', unlockStep: 2 },
  { text: 'Concurrent Binder CRUD & ContentObserver notifications', unlockStep: 3 },
  { text: 'FileProvider & temporary FLAG_GRANT_READ_URI_PERMISSION', unlockStep: 4 },
  { text: 'Preventing exported leaks & SQL injection', unlockStep: 5 },
];

const provQuiz: QuizQuestion[] = [
  {
    id: 'prov-startup-order',
    question: 'When an Android app process cold-starts, when does ContentProvider.onCreate() run?',
    options: [
      'After MainActivity.onResume()',
      'On a background thread after Application.onCreate()',
      'On the Main thread BEFORE Application.onCreate()',
      'Only the first time another app queries it',
    ],
    answerIndex: 2,
    reviewStep: 1,
    explanationHtml:
      'Android initializes declared <code>ContentProvider</code>s on the Main thread <strong>before</strong> <code>Application.onCreate()</code>—which is why heavy SDK init providers slow down cold startup.',
  },
  {
    id: 'prov-cursor-window',
    question:
      'How does Android return thousands of query rows from a ContentProvider without hitting Binder’s 1 MB transaction limit?',
    options: [
      'It writes rows into a temporary JSON file on external storage',
      'It fills a 2 MB shared-memory CursorWindow (ashmem) and passes its file descriptor over Binder',
      'It opens a local TCP socket between the two apps',
      'It disables Binder limits for ContentProviders',
    ],
    answerIndex: 1,
    reviewStep: 2,
    explanationHtml:
      'Query rows are written into an <code>ashmem</code> shared-memory <code>CursorWindow</code> (~2 MB) mapped into both processes, avoiding copying bulk row data over Binder.',
  },
  {
    id: 'prov-fileprovider',
    question:
      'What is the modern, safe way to share a single private PDF file from your app to an external viewer app?',
    options: [
      'Pass a file:// URI directly in an Intent',
      'Copy the PDF to world-readable /sdcard/Download',
      'Wrap it in a FileProvider content:// URI with FLAG_GRANT_READ_URI_PERMISSION',
      'Request MANAGE_EXTERNAL_STORAGE permission',
    ],
    answerIndex: 2,
    reviewStep: 4,
    explanationHtml:
      '<code>FileProvider</code> + <code>FLAG_GRANT_READ_URI_PERMISSION</code> issues a temporary scoped read grant to just that single file without exposing directories or throwing <code>FileUriExposedException</code>.',
  },
  {
    id: 'prov-threading',
    question:
      'On which thread do cross-process calls to ContentProvider.query() and insert() execute inside the provider process?',
    options: [
      'Always on the Main thread',
      'Concurrently on Binder worker threads',
      'On RenderThread',
      'On the client app’s Main thread',
    ],
    answerIndex: 1,
    reviewStep: 3,
    explanationHtml:
      'While <code>ContentProvider.onCreate()</code> runs on the Main thread, incoming cross-process <code>query/insert/update/delete</code> calls execute concurrently on Binder pool threads.',
  },
];

export const contentProvidersLesson: LessonSpec = {
  id: 'content-providers',
  moduleId: 'components',
  lessonNumber: 5,
  moduleTotal: 5,
  moduleTitle: '01. Components',
  title: 'Content Providers',
  summary:
    'Understand cross-process content:// URI resolution, cold-start provider overhead, ashmem CursorWindows, FileProvider grants, and SQL hardening.',
  durationMin: 8,
  difficulty: 'Intermediate',
  visualStyle: 'studio',
  defaultLogTag: 'NotesProvider',
  consolePreset: {
    title: 'Logcat',
    command: 'adb logcat -s NotesProvider ContentResolver',
  },
  legend: provLegend,
  nodes: provNodes,
  links: provLinks,
  states: {},
  steps: provSteps,
  goals: provGoals,
  quiz: provQuiz,
};
