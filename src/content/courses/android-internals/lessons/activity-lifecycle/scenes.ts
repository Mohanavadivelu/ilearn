import type { LinkDef, MemoryMap, NodeDef, StatePreset } from '@/engine/types';

export const activityNodes: Record<string, NodeDef> = {
  sys: {
    kind: 'slab',
    at: [0.155, 0.29],
    a: 1.15,
    b: 0.74,
    color: 'butter',
    tooltip: [
      'system_server',
      'System process that holds your savedInstanceState Bundle even if your app dies.',
    ],
  },
  app: {
    kind: 'slab',
    at: [0.51, 0.28],
    a: 2.35,
    b: 0.92,
    color: 'sky',
    tooltip: [
      'app process',
      'Linux process hosting your Activity, Views, and ViewModel in one Dalvik/ART heap.',
    ],
  },
  oBun: {
    kind: 'obj',
    on: 'sys',
    off: [0.05, 0],
    color: 'lilac',
    memKey: { key: 'bun', prefix: 'Bundle · ' },
    tooltip: [
      'Bundle',
      'Serialized key-value map stored in system_server across rotation & process death.',
    ],
  },
  oAct: {
    kind: 'obj',
    on: 'app',
    off: [-1.25, 0.2],
    color: 'mint',
    memKey: { key: 'act', prefix: 'Activity ' },
    tooltip: [
      'MainActivity',
      'UI controller instance. Recreated on config changes and process death.',
    ],
  },
  oVm: {
    kind: 'obj',
    on: 'app',
    off: [1.25, -0.2],
    color: 'peach',
    memKey: { key: 'vm', prefix: 'ViewModel ' },
    tooltip: [
      'ViewModel',
      'Survives configuration changes in memory, but dies with the app process.',
    ],
  },
  init: {
    kind: 'block',
    at: [0.185, 0.675],
    a: 0.6,
    b: 0.6,
    h: 0.6,
    color: 'stone',
    label: 'Initialized',
    tooltip: [
      'INITIALIZED',
      'Instance allocated; views are not yet inflated and nothing is visible.',
    ],
  },
  created: {
    kind: 'block',
    at: [0.345, 0.675],
    a: 0.6,
    b: 0.6,
    h: 0.98,
    color: 'lilac',
    label: 'Created',
    tooltip: [
      'CREATED',
      'Views exist in memory after onCreate(), but the window is off-screen.',
    ],
  },
  started: {
    kind: 'block',
    at: [0.505, 0.675],
    a: 0.6,
    b: 0.6,
    h: 1.36,
    color: 'sky',
    label: 'Started',
    tooltip: [
      'STARTED',
      'Activity is visible and drawing frames, but does not receive touch input.',
    ],
  },
  resumed: {
    kind: 'block',
    at: [0.665, 0.675],
    a: 0.6,
    b: 0.6,
    h: 1.74,
    color: 'mint',
    label: 'Resumed',
    tooltip: [
      'RESUMED',
      'In the foreground: drawing frames AND receiving user touch events.',
    ],
  },
  destroyed: {
    kind: 'block',
    at: [0.095, 0.825],
    a: 0.52,
    b: 0.52,
    h: 0.46,
    color: 'rose',
    label: 'Destroyed',
    tooltip: [
      'DESTROYED',
      'onDestroy() ran; Activity & View references are eligible for GC.',
    ],
  },
  killed: {
    kind: 'block',
    at: [0.095, 0.825],
    a: 0.52,
    b: 0.52,
    h: 0.46,
    color: 'rose',
    label: 'Killed',
    tooltip: [
      'NO PROCESS',
      'lmkd terminated the process abruptly — onDestroy() never executed.',
    ],
  },
  phone: {
    kind: 'phone',
    at: [0.88, 0.825],
    tooltip: [
      'Device Screen',
      'Shows frames rendered at STARTED/RESUMED and touch input at RESUMED.',
    ],
  },
  // Step 7: Under the hood IPC / Looper layout
  iSys: {
    kind: 'slab',
    at: [0.14, 0.57],
    a: 1.2,
    b: 1.05,
    color: 'butter',
    label: 'system_server',
    labelPos: 's',
    tooltip: [
      'system_server',
      'Runs ActivityTaskManagerService (ATMS) to orchestrate every app lifecycle.',
    ],
  },
  atms: {
    kind: 'block',
    on: 'iSys',
    off: [0, 0],
    a: 0.56,
    b: 0.56,
    h: 1.3,
    color: 'butter',
    label: 'ATMS',
    tag: 'top',
    tooltip: [
      'ATMS',
      'Decides target lifecycle state and sends ClientTransaction items over Binder.',
    ],
  },
  iApp: {
    kind: 'slab',
    at: [0.59, 0.6],
    a: 3.1,
    b: 2.55,
    color: 'sky',
    label: 'app process · pid 12034',
    labelPos: 'sw',
    tooltip: [
      'app process',
      'Receives Binder IPC on a worker thread, then dispatches callbacks on main.',
    ],
  },
  binder: {
    kind: 'block',
    on: 'iApp',
    off: [-2.05, 1.45],
    a: 0.48,
    b: 0.48,
    h: 0.95,
    color: 'peach',
    label: 'Binder thread',
    tag: 'bot',
    tooltip: [
      'Binder thread',
      'Receives scheduleTransaction() IPC and posts EXECUTE_TRANSACTION to main.',
    ],
  },
  looper: {
    kind: 'block',
    on: 'iApp',
    off: [-1.35, -1.65],
    a: 1.3,
    b: 0.4,
    h: 0.45,
    color: 'stone',
    label: 'MessageQueue',
    tag: 'top',
    tooltip: [
      'MessageQueue',
      'FIFO queue on the main thread interleaving lifecycle, input, and vsync messages.',
    ],
  },
  exec: {
    kind: 'block',
    on: 'iApp',
    off: [1.65, -1.45],
    a: 0.54,
    b: 0.54,
    h: 1.15,
    color: 'lilac',
    label: 'TransactionExecutor',
    tag: 'right',
    tooltip: [
      'TransactionExecutor',
      'Steps through LifecycleStateRequests and invokes ActivityThread callbacks.',
    ],
  },
  act: {
    kind: 'block',
    on: 'iApp',
    off: [1.55, 1.65],
    a: 0.6,
    b: 0.6,
    h: 1.25,
    color: 'mint',
    label: 'MainActivity',
    tag: 'bot',
    tooltip: [
      'MainActivity',
      'Your overridden onCreate / onStart / onResume methods run synchronously on main.',
    ],
  },
  vsync: {
    kind: 'block',
    at: [0.87, 0.24],
    a: 0.38,
    b: 0.38,
    h: 0.55,
    color: 'peach',
    label: 'vsync',
    tag: 'top',
    tooltip: [
      'vsync',
      'Display refresh signal (~60–120 Hz) posted to the same main-thread queue.',
    ],
  },
  input: {
    kind: 'block',
    at: [0.74, 0.21],
    a: 0.38,
    b: 0.38,
    h: 0.55,
    color: 'rose',
    label: 'input',
    tag: 'top',
    tooltip: [
      'input',
      'Touch events wait behind slow lifecycle callbacks — >5s triggers an ANR.',
    ],
  },
};

export const activityLinks: Record<string, LinkDef> = {
  launchIpc: { a: 'sys', ap: 'right', b: 'app', bp: 'left', bend: -14, kind: 'ipc', label: 'START', pillOffset: [0, -14] },
  alloc: { a: 'oAct', ap: 'front', b: 'created', bp: 'top', bend: -22, kind: 'new' },
  up1: { a: 'init', ap: 'top', b: 'created', bp: 'top', bend: -24, kind: 'up', label: 'onCreate()', pillOffset: [0, -14] },
  up2: { a: 'created', ap: 'top', b: 'started', bp: 'top', bend: -24, kind: 'up', label: 'onStart()', pillOffset: [0, -14] },
  up3: { a: 'started', ap: 'top', b: 'resumed', bp: 'top', bend: -24, kind: 'up', label: 'onResume()', pillOffset: [0, -14] },
  dn1: { a: 'resumed', ap: 'left', b: 'started', bp: 'right', bend: 14, kind: 'dn', label: 'onPause()', pillOffset: [0, 15] },
  dn2: { a: 'started', ap: 'left', b: 'created', bp: 'right', bend: 14, kind: 'dn', label: 'onStop()', pillOffset: [0, 15] },
  destroy: { a: 'created', ap: 'left', b: 'destroyed', bp: 'right', bend: 16, kind: 'dn', label: 'onDestroy()', pillOffset: [18, 15] },
  recreate: { a: 'destroyed', ap: 'top', b: 'init', bp: 'left', bend: -24, kind: 'new' },
  kill: { a: 'created', ap: 'left', b: 'killed', bp: 'right', bend: 16, kind: 'kill', label: 'no callback', pillOffset: [18, 15] },
  relaunch: { a: 'killed', ap: 'top', b: 'init', bp: 'left', bend: -24, kind: 'new' },
  io: { a: 'phone', ap: 'edge', b: 'resumed', bp: 'right', bend: -14, kind: 'io' },
  save: { a: 'oAct', ap: 'left', b: 'oBun', bp: 'right', bend: -14, kind: 'bun' },
  ipc: { a: 'atms', ap: 'right', b: 'binder', bp: 'left', bend: -26, kind: 'ipc', label: 'Binder IPC', pillOffset: [0, -16] },
  post: { a: 'binder', ap: 'top', b: 'looper', bp: 'left', bend: -24, kind: 'up', label: 'post()', pillOffset: [-28, -14] },
  disp: { a: 'looper', ap: 'right', b: 'exec', bp: 'top', bend: -22, kind: 'up', label: 'dispatch', pillOffset: [14, -15] },
  call: { a: 'exec', ap: 'front', b: 'act', bp: 'right', bend: 26, kind: 'up', label: 'onCreate → onResume', pillOffset: [66, 22] },
  vs: { a: 'vsync', ap: 'front', b: 'looper', bp: 'top', bend: -10, kind: 'feed' },
  inp: { a: 'input', ap: 'front', b: 'looper', bp: 'top', bend: -8, kind: 'feed' },
};

export const activityStates: Record<string, StatePreset> = {
  init: { label: 'INITIALIZED', onScreen: 'No', getsInput: 'No', process: 'Foreground', tone: 'stone' },
  created: { label: 'CREATED', onScreen: 'No', getsInput: 'No', process: 'Cached', tone: 'lilac' },
  started: { label: 'STARTED', onScreen: 'Yes', getsInput: 'No', process: 'Visible', tone: 'sky' },
  resumed: { label: 'RESUMED', onScreen: 'Yes', getsInput: 'Yes', process: 'Foreground', tone: 'mint' },
  destroyed: { label: 'DESTROYED', onScreen: 'No', getsInput: 'No', process: 'Foreground', tone: 'rose' },
  killed: { label: 'NO PROCESS', onScreen: 'No', getsInput: 'No', process: 'Gone', tone: 'rose' },
};

export const LIFE_NODES = ['sys', 'app', 'oBun', 'oAct', 'oVm', 'init', 'created', 'started', 'resumed', 'phone'];
export const LAUNCH_LINKS = ['launchIpc', 'alloc', 'up1', 'up2', 'up3', 'dn1', 'dn2', 'io'];
export const LIFE_LINKS = ['up1', 'up2', 'up3', 'dn1', 'dn2', 'io', 'save'];
export const INT_NODES = ['iSys', 'atms', 'iApp', 'binder', 'looper', 'exec', 'act', 'vsync', 'input'];
export const INT_LINKS = ['ipc', 'post', 'disp', 'call', 'vs', 'inp'];

export const MEM_EMPTY: MemoryMap = {
  act: ['—', 'none'],
  vm: ['—', 'none'],
  bun: ['—', 'none'],
  pid: ['12034', 'kept'],
};

export const MEM_RUNNING: MemoryMap = {
  act: ['@4f2a', 'kept'],
  vm: ['@77b1', 'kept'],
  bun: ['—', 'none'],
  pid: ['12034', 'kept'],
};

export const MEM_SAVED: MemoryMap = {
  ...MEM_RUNNING,
  bun: ['3 keys', 'kept'],
};
