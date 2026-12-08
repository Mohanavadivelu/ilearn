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

const fragNodes: Record<string, NodeDef> = {
  fm: {
    kind: 'slab',
    at: [0.165, 0.295],
    a: 1.25,
    b: 0.74,
    color: 'butter',
    label: 'FragmentManager',
    tooltip: [
      'FragmentManager',
      'Tracks active fragments, back-stack entries, and FragmentState saved across recreation.',
    ],
  },
  host: {
    kind: 'slab',
    at: [0.515, 0.295],
    a: 2.35,
    b: 0.92,
    color: 'sky',
    label: 'MainActivity · host',
    tooltip: [
      'MainActivity host',
      'Holds the FragmentContainerView and owns the FragmentManager & Activity ViewModelStore.',
    ],
  },
  oBack: {
    kind: 'obj',
    on: 'fm',
    off: [0.05, 0],
    color: 'lilac',
    memKey: { key: 'back', prefix: 'BackStack · ' },
    tooltip: [
      'BackStackRecord',
      'Keeps NotesFragment in CREATED without its View so pressing Back can rebuild the UI fast.',
    ],
  },
  oFrag: {
    kind: 'obj',
    on: 'host',
    off: [-1.25, 0.2],
    color: 'mint',
    memKey: { key: 'frag', prefix: 'Fragment ' },
    tooltip: [
      'NotesFragment instance',
      'Outlives its own View! Stays alive in memory while parked on the Fragment back stack.',
    ],
  },
  oView: {
    kind: 'obj',
    on: 'host',
    off: [1.25, -0.2],
    color: 'peach',
    memKey: { key: 'view', prefix: 'ViewTree ' },
    tooltip: [
      'Fragment View & viewLifecycleOwner',
      'Created in onCreateView() and destroyed in onDestroyView() whenever replaced on the back stack.',
    ],
  },
  attached: {
    kind: 'block',
    at: [0.18, 0.675],
    a: 0.58,
    b: 0.58,
    h: 0.6,
    color: 'stone',
    label: 'Attached',
    tooltip: ['ATTACHED', 'onAttach(context) ran; Fragment is bound to its host Activity.'],
  },
  fCreated: {
    kind: 'block',
    at: [0.345, 0.675],
    a: 0.58,
    b: 0.58,
    h: 0.98,
    color: 'lilac',
    label: 'CREATED',
    tooltip: [
      'CREATED (No View)',
      'Fragment object exists, arguments & ViewModel work, but View hierarchy is absent.',
    ],
  },
  vCreated: {
    kind: 'block',
    at: [0.51, 0.675],
    a: 0.58,
    b: 0.58,
    h: 1.36,
    color: 'sky',
    label: 'View Ready',
    tooltip: [
      'VIEW CREATED',
      'onCreateView() + onViewCreated() finished; viewLifecycleOwner is now initialized.',
    ],
  },
  resumed: {
    kind: 'block',
    at: [0.675, 0.675],
    a: 0.58,
    b: 0.58,
    h: 1.74,
    color: 'mint',
    label: 'Resumed',
    tooltip: [
      'RESUMED',
      'Both Fragment lifecycle and viewLifecycleOwner are RESUMED and interactive.',
    ],
  },
  detached: {
    kind: 'block',
    at: [0.095, 0.825],
    a: 0.52,
    b: 0.52,
    h: 0.46,
    color: 'rose',
    label: 'Destroyed',
    tooltip: [
      'DESTROYED',
      'onDestroy() and onDetach() ran; Fragment instance is eligible for garbage collection.',
    ],
  },
  phone: {
    kind: 'phone',
    at: [0.88, 0.825],
    tooltip: ['FragmentContainerView', 'Renders the active Fragment View inside the host Activity.'],
  },
};

const fragLinks: Record<string, LinkDef> = {
  up1: { a: 'attached', ap: 'top', b: 'fCreated', bp: 'top', bend: -38, kind: 'up', label: 'onCreate()', pillOffset: [0, -15] },
  up2: { a: 'fCreated', ap: 'top', b: 'vCreated', bp: 'top', bend: -38, kind: 'up', label: 'onCreateView()', pillOffset: [0, -15] },
  up3: { a: 'vCreated', ap: 'top', b: 'resumed', bp: 'top', bend: -38, kind: 'up', label: 'onStart / Resume', pillOffset: [0, -15] },
  dnView: { a: 'resumed', ap: 'left', b: 'fCreated', bp: 'right', bend: 58, kind: 'dn', label: 'onDestroyView()', pillOffset: [0, 18] },
  dnAll: { a: 'fCreated', ap: 'left', b: 'detached', bp: 'right', bend: 18, kind: 'dn', label: 'onDestroy()', pillOffset: [18, 16] },
  recreate: { a: 'detached', ap: 'top', b: 'attached', bp: 'left', bend: -30, kind: 'new' },
  saveBack: { a: 'oFrag', ap: 'top', b: 'oBack', bp: 'top', bend: -16, kind: 'bun' },
  leakArc: { a: 'oFrag', ap: 'right', b: 'oView', bp: 'left', bend: 10, kind: 'dn', label: 'leaked binding!', pillOffset: [10, 6] },
  io: { a: 'phone', ap: 'edge', b: 'resumed', bp: 'right', bend: -22, kind: 'io' },
};

const BASE_NODES = ['fm', 'host', 'oBack', 'oFrag', 'oView', 'attached', 'fCreated', 'vCreated', 'resumed', 'phone'];
const BASE_LINKS = ['up1', 'up2', 'up3', 'dnView', 'saveBack', 'io'];

const hud = (
  frag: string,
  fragC: string,
  view: string,
  viewC: string,
  back: string,
  backC: string,
  obs: string,
  obsC: string,
): HudMetric[] => [
  { icon: 'layers', label: 'FRAGMENT', value: frag, color: fragC },
  { icon: 'eye', label: 'VIEW OWNER', value: view, color: viewC },
  { icon: 'list', label: 'BACK STACK', value: back, color: backC },
  { icon: 'cpu', label: 'OBSERVERS', value: obs, color: obsC },
];

const M_INIT: MemoryMap = { frag: ['—', 'none'], view: ['—', 'none'], back: ['—', 'none'] };
const M_LIVE: MemoryMap = { frag: ['@8b3c', 'kept'], view: ['@3e19', 'kept'], back: ['—', 'none'] };
const M_STACKED: MemoryMap = { frag: ['@8b3c', 'kept'], view: ['@3e19', 'lost'], back: ['1 entry', 'kept'] };

const fragLegend: LegendItem[] = [
  { kind: 'dot', color: 'var(--peach-d)', label: 'touch input' },
  { kind: 'dot', color: 'var(--mint-d)', label: 'frame drawn' },
  { kind: 'square', color: 'var(--lilac)', label: 'back-stack state' },
  { kind: 'line', color: 'var(--mint-d)', label: 'attach / inflate' },
  { kind: 'line', color: 'var(--rose-d)', label: 'destroy view / leak' },
];

const fragSteps: StepSpec[] = [
  {
    id: 'attach',
    shortLabel: 'Attach',
    tag: ['TWO LIFECYCLES', 'var(--mint-d)'],
    title: 'Attach & Create: Fragment exists before its View',
    body: [
      'A Fragment has <span class="hl">two separate lifecycles</span>: the Fragment instance itself, and its View tree (<code>viewLifecycleOwner</code>).',
      'First, <code>FragmentManager</code> attaches <code>NotesFragment</code> to <code>MainActivity</code> and calls <code>onCreate</code>. At this point arguments and ViewModels are ready, but <span class="hl">no View exists yet</span>.',
    ],
    callout: {
      kind: 'tip',
      label: 'TIP',
      html: 'Read <code>arguments</code> and initialize non-UI state in <code>onCreate</code>. Never touch Views or <code>viewLifecycleOwner</code> until <code>onViewCreated</code>.',
    },
    diff: [
      { kind: 'add', text: 'NotesFragment @8b3c attached to MainActivity' },
      { kind: 'chg', text: 'Fragment state: INITIALIZED → CREATED' },
      { kind: 'chg', text: 'viewLifecycleOwner: Not yet created' },
    ],
    layout: 'custom',
    nodes: BASE_NODES,
    links: BASE_LINKS,
    initialState: 'attached',
    initialMemory: M_INIT,
    initialScreen: 'splash',
    initialHud: hud('ATTACHED', 'var(--mut)', 'None', 'var(--rose-d)', 'Empty', 'var(--mut)', '0 active', 'var(--mut)'),
    actionLine: 'MainActivity commits a FragmentTransaction adding NotesFragment.',
    sequence: [
      { sys: ['FragmentManager', 'add(R.id.container, NotesFragment)'] },
      {
        link: 'up1',
        callbacks: ['onAttach(context)', 'onCreate(savedInstanceState = null)'],
        memory: { frag: ['@8b3c', 'new'] },
        hud: hud('CREATED', 'var(--lilac-d)', 'None', 'var(--rose-d)', 'Empty', 'var(--mut)', '0 active', 'var(--mut)'),
      },
    ],
  },
  {
    id: 'inflate',
    shortLabel: 'Inflate',
    tag: ['VIEW LIFECYCLE', 'var(--sky-d)'],
    title: 'Inflate View: viewLifecycleOwner comes alive',
    body: [
      '<code>onCreateView</code> inflates the layout and creates a brand-new <code>viewLifecycleOwner</code>. Right after, <code>onViewCreated</code> runs—this is the safe place to bind views and collect Flows.',
      'Then both the Fragment and its <code>viewLifecycleOwner</code> climb together through <code>onStart</code> and <code>onResume</code>.',
    ],
    callout: {
      kind: 'tip',
      label: 'BEST PRACTICE',
      html: 'Bind adapters and call <code>viewLifecycleOwner.lifecycleScope.launch</code> inside <code>onViewCreated</code> so collection automatically cancels when the View is destroyed.',
    },
    diff: [
      { kind: 'add', text: 'ViewTree @3e19 inflated & attached to container' },
      { kind: 'add', text: 'viewLifecycleOwner climbs to RESUMED' },
      { kind: 'add', text: 'Frames + touch events stream to NotesFragment' },
    ],
    layout: 'custom',
    nodes: BASE_NODES,
    links: BASE_LINKS,
    initialState: 'fCreated',
    initialMemory: { frag: ['@8b3c', 'kept'], view: ['—', 'none'], back: ['—', 'none'] },
    initialScreen: 'splash',
    initialHud: hud('CREATED', 'var(--lilac-d)', 'None', 'var(--rose-d)', 'Empty', 'var(--mut)', '0 active', 'var(--mut)'),
    actionLine: 'FragmentManager moves NotesFragment into view creation and RESUMED.',
    sequence: [
      {
        link: 'up2',
        callbacks: ['onCreateView() -> ViewTree @3e19', 'onViewCreated(view)'],
        memory: { view: ['@3e19', 'new'] },
        hud: hud('CREATED', 'var(--lilac-d)', 'CREATED', 'var(--sky-d)', 'Empty', 'var(--mut)', '1 (view)', 'var(--mint-d)'),
      },
      {
        link: 'up3',
        callbacks: ['onStart()', 'onResume()'],
        screen: 'app',
        flows: [
          { linkId: 'io', cls: 'in', rate: 1.1, speed: 64 },
          { linkId: 'io', rev: true, cls: 'fr', rate: 1.65, speed: 82 },
        ],
        hud: hud('RESUMED', 'var(--mint-d)', 'RESUMED', 'var(--mint-d)', 'Empty', 'var(--mut)', '1 (view)', 'var(--mint-d)'),
      },
    ],
  },
  {
    id: 'backstack',
    shortLabel: 'Back Stack',
    tag: ['DETACH VIEW', 'var(--rose-d)'],
    title: 'Replace + addToBackStack: View dies, Fragment lives!',
    body: [
      'When you navigate to DetailFragment via <code>replace().addToBackStack()</code>, Android runs <code>onPause</code> → <code>onStop</code> → <code>onDestroyView</code> on <code>NotesFragment</code>.',
      'Crucially, <span class="hl">onDestroy() does NOT run</span>. <code>NotesFragment @8b3c</code> stays alive in memory in <code>CREATED</code>, while its <code>ViewTree @3e19</code> is torn down to free UI RAM.',
    ],
    callout: {
      kind: 'warn',
      label: 'WATCH OUT',
      html: 'Clear your ViewBinding reference (<code>_binding = null</code>) in <code>onDestroyView()</code>! Otherwise the surviving Fragment holds the dead View hierarchy in memory.',
    },
    diff: [
      { kind: 'del', text: 'ViewTree @3e19 destroyed (onDestroyView ran)' },
      { kind: 'add', text: 'BackStackRecord parked in FragmentManager' },
      { kind: 'chg', text: 'Fragment @8b3c stays alive in CREATED state' },
    ],
    layout: 'custom',
    nodes: BASE_NODES,
    links: BASE_LINKS,
    initialState: 'resumed',
    initialMemory: M_LIVE,
    initialScreen: 'app',
    initialHud: hud('RESUMED', 'var(--mint-d)', 'RESUMED', 'var(--mint-d)', 'Empty', 'var(--mut)', '1 (view)', 'var(--mint-d)'),
    actionLine: 'User taps a note. FragmentManager replaces NotesFragment onto the back stack.',
    sequence: [
      { sys: ['FragmentManager', 'replace(DetailFragment).addToBackStack("list")'] },
      {
        link: 'dnView',
        callbacks: ['onPause()', 'onStop()', 'onDestroyView()  // ViewTree @3e19 gone'],
        memory: { view: ['@3e19', 'lost'] },
        screen: 'home',
        flows: [],
        hud: hud('CREATED', 'var(--lilac-d)', 'DESTROYED', 'var(--rose-d)', '1 entry', 'var(--butter-d)', '0 active', 'var(--mint-d)'),
      },
      { packetLink: 'saveBack' },
      { memory: { back: ['1 entry', 'new'] } },
      { note: 'NotesFragment @8b3c is STILL alive — onDestroy() was NOT called.' },
    ],
  },
  {
    id: 'leak',
    shortLabel: 'Leak Trap',
    tag: ['COMMON BUG', 'var(--rose-d)'],
    title: 'The classic bug: observing with this instead of viewLifecycleOwner',
    body: [
      'Suppose in <code>onViewCreated</code> you pass <code>this</code> (the Fragment) to <code>liveData.observe(this)</code> instead of <code>viewLifecycleOwner</code>.',
      'When pushed to the back stack, <code>this</code> is never destroyed—so the observer <span class="hl">stays subscribed</span> and leaks the old binding. On return, <code>onViewCreated</code> registers a <strong>second</strong> duplicate observer!',
    ],
    callout: {
      kind: 'warn',
      label: 'RULE OF THUMB',
      html: 'Inside a Fragment, <strong>always</strong> use <code>viewLifecycleOwner</code> for LiveData, <code>repeatOnLifecycle</code>, and UI listeners—never <code>this</code>.',
    },
    diff: [
      { kind: 'del', text: 'Observer registered with this survives onDestroyView()' },
      { kind: 'del', text: 'Duplicate callbacks fire & old ViewTree @3e19 leaks' },
      { kind: 'add', text: 'Fix: observe with viewLifecycleOwner + null out binding' },
    ],
    layout: 'custom',
    nodes: BASE_NODES,
    links: [...BASE_LINKS, 'leakArc'],
    initialState: 'fCreated',
    initialMemory: M_STACKED,
    initialScreen: 'home',
    initialHud: hud('CREATED', 'var(--lilac-d)', 'DESTROYED', 'var(--rose-d)', '1 entry', 'var(--butter-d)', '1 LEAKED!', 'var(--rose-d)'),
    actionLine: 'Anti-pattern: liveData.observe(this) was used in onViewCreated().',
    sequence: [
      { note: 'ViewTree @3e19 was destroyed, yet Fragment @8b3c still holds a lambda referencing it.' },
      { link: 'leakArc', hit: 'oView' },
      { sys: ['LeakCanary', 'Retained ViewTree @3e19 via NotesFragment._binding + Observer'] },
      { waitMs: 700 },
      { note: 'Switching to viewLifecycleOwner automatically unsubscribes in onDestroyView().' },
      { hud: hud('CREATED', 'var(--lilac-d)', 'DESTROYED', 'var(--rose-d)', '1 entry', 'var(--butter-d)', '0 (fixed)', 'var(--mint-d)') },
    ],
  },
  {
    id: 'pop',
    shortLabel: 'Pop Back',
    tag: ['RETURN', 'var(--sky-d)'],
    title: 'Press Back: fresh View, exact same Fragment instance',
    body: [
      'When the user taps Back from DetailFragment, <code>FragmentManager</code> pops the back stack. Because <code>NotesFragment @8b3c</code> never died, <code>onAttach</code> and <code>onCreate</code> are <span class="hl">skipped</span>.',
      'Android jumps straight to <code>onCreateView</code>, creating a brand-new <code>ViewTree @7c04</code> and a fresh <code>viewLifecycleOwner</code>, then resumes it.',
    ],
    callout: {
      kind: 'tip',
      label: 'TIP',
      html: 'Because a Fragment can run <code>onCreateView</code> → <code>onDestroyView</code> many times in one lifetime, keep heavy setup in <code>ViewModel</code>, not in <code>onCreateView</code>.',
    },
    diff: [
      { kind: 'chg', text: 'Reuses Fragment @8b3c (onCreate skipped)' },
      { kind: 'add', text: 'Inflates brand-new ViewTree @7c04 & viewLifecycleOwner' },
      { kind: 'del', text: 'BackStack entry popped' },
    ],
    layout: 'custom',
    nodes: BASE_NODES,
    links: BASE_LINKS,
    initialState: 'fCreated',
    initialMemory: M_STACKED,
    initialScreen: 'home',
    initialHud: hud('CREATED', 'var(--lilac-d)', 'DESTROYED', 'var(--rose-d)', '1 entry', 'var(--butter-d)', '0 active', 'var(--mut)'),
    actionLine: 'User presses the Back button to return to NotesFragment.',
    sequence: [
      { packetLink: 'saveBack', packetRev: true },
      { memory: { back: ['—', 'none'] } },
      {
        link: 'up2',
        callbacks: ['onCreateView() -> ViewTree @7c04', 'onViewCreated(view)'],
        memory: { view: ['@7c04', 'new'] },
        hud: hud('CREATED', 'var(--lilac-d)', 'CREATED', 'var(--sky-d)', 'Empty', 'var(--mut)', '1 (view)', 'var(--mint-d)'),
      },
      {
        link: 'up3',
        callbacks: ['onStart()', 'onResume()'],
        screen: 'app',
        flows: [
          { linkId: 'io', cls: 'in', rate: 1.1, speed: 64 },
          { linkId: 'io', rev: true, cls: 'fr', rate: 1.65, speed: 82 },
        ],
        hud: hud('RESUMED', 'var(--mint-d)', 'RESUMED', 'var(--mint-d)', 'Empty', 'var(--mut)', '1 (view)', 'var(--mint-d)'),
      },
    ],
  },
  {
    id: 'recreate',
    shortLabel: 'Recreate',
    tag: ['CONFIG CHANGE', 'var(--lilac-d)'],
    title: 'Rotation: FragmentManager rebuilds via no-arg constructor',
    body: [
      'When the host Activity rotates, both the Activity and every hosted Fragment are destroyed (<code>onDestroyView</code> → <code>onDestroy</code> → <code>onDetach</code>).',
      '<code>FragmentManager</code> saves each Fragment’s class name, <code>arguments</code> Bundle, and <code>onSaveInstanceState</code>, then instantiates a new <code>@c410</code> via <code>FragmentFactory</code>. Passing data via constructor args crashes on recreation!',
    ],
    callout: {
      kind: 'warn',
      label: 'NEVER USE CUSTOM CONSTRUCTORS',
      html: 'Pass inputs through <code>arguments = bundleOf(...)</code> (or a custom <code>FragmentFactory</code>). Android recreates fragments using a no-arg constructor after rotation or process death.',
    },
    diff: [
      { kind: 'del', text: 'Fragment @8b3c & ViewTree @7c04 destroyed' },
      { kind: 'add', text: 'FragmentFactory creates @c410 with saved arguments Bundle' },
      { kind: 'chg', text: 'Fragment ViewModel survives rotation untouched' },
    ],
    layout: 'custom',
    nodes: [...BASE_NODES, 'detached'],
    links: [...BASE_LINKS, 'dnAll', 'recreate'],
    initialState: 'resumed',
    initialMemory: { frag: ['@8b3c', 'kept'], view: ['@7c04', 'kept'], back: ['—', 'none'] },
    initialScreen: 'app',
    initialHud: hud('RESUMED', 'var(--mint-d)', 'RESUMED', 'var(--mint-d)', 'Empty', 'var(--mut)', '1 (view)', 'var(--mint-d)'),
    actionLine: 'User rotates phone to landscape. Host Activity + Fragment recreate.',
    sequence: [
      { orient: 'l' },
      {
        link: 'dnView',
        callbacks: ['onDestroyView()', 'onSaveInstanceState(outState)'],
        memory: { view: ['@7c04', 'lost'] },
      },
      { packetLink: 'saveBack' },
      { memory: { back: ['FragmentState', 'new'] } },
      {
        link: 'dnAll',
        callbacks: ['onDestroy()', 'onDetach()'],
        memory: { frag: ['@8b3c', 'lost'] },
        hud: hud('DESTROYED', 'var(--rose-d)', 'DESTROYED', 'var(--rose-d)', 'Saved', 'var(--lilac-d)', '0 active', 'var(--mut)'),
      },
      { link: 'recreate', memory: { frag: ['@c410', 'new'] } },
      { packetLink: 'saveBack', packetRev: true },
      {
        link: 'up1',
        callbacks: ['onAttach()', 'onCreate(savedInstanceState = Bundle)'],
      },
      {
        link: 'up2',
        callbacks: ['onCreateView() -> ViewTree @9a12', 'onViewCreated()'],
        memory: { view: ['@9a12', 'new'] },
      },
      {
        link: 'up3',
        callbacks: ['onStart()', 'onResume()'],
        flows: [
          { linkId: 'io', cls: 'in', rate: 1.1, speed: 64 },
          { linkId: 'io', rev: true, cls: 'fr', rate: 1.65, speed: 82 },
        ],
        hud: hud('RESUMED', 'var(--mint-d)', 'RESUMED', 'var(--mint-d)', 'Restored', 'var(--mint-d)', '1 (view)', 'var(--mint-d)'),
      },
    ],
  },
  {
    id: 'recap',
    shortLabel: 'Recap',
    tag: ['RECAP', 'solid'],
    title: 'Fragment mental model: separate instance from View',
    recap: [
      '<strong>Two lifecycles:</strong> Fragment instance (<code>onCreate</code>..<code>onDestroy</code>) outlives its View (<code>onCreateView</code>..<code>onDestroyView</code>).',
      '<strong>Back stack destroys Views only:</strong> <code>replace().addToBackStack()</code> triggers <code>onDestroyView</code> while the Fragment stays alive in <code>CREATED</code>.',
      '<strong>Prevent leaks:</strong> Always observe with <code>viewLifecycleOwner</code> and clear ViewBinding in <code>onDestroyView</code>.',
      '<strong>Safe recreation:</strong> Pass data via <code>arguments</code> Bundle, never custom constructor parameters.',
    ],
    callout: {
      kind: 'nextup',
      label: 'NEXT IN MODULE 01',
      html: 'Up next: <strong>Lesson 3 — Services</strong>. Learn why a Service has no UI yet still runs on the Main thread!',
    },
    layout: 'custom',
    nodes: BASE_NODES,
    links: BASE_LINKS,
    initialState: 'resumed',
    initialMemory: { frag: ['@c410', 'kept'], view: ['@9a12', 'kept'], back: ['Saved', 'kept'] },
    initialScreen: 'app',
    highlightNodes: ['attached', 'fCreated', 'vCreated', 'resumed'],
    initialHud: hud('RESUMED', 'var(--mint-d)', 'RESUMED', 'var(--mint-d)', 'Synced', 'var(--mint-d)', 'viewOwner', 'var(--mint-d)'),
    actionLine: 'Lesson 2 complete! Both Fragment and View lifecycles mastered.',
    sequence: [{ note: 'Hover any block to review FragmentManager, ViewTree, or lifecycle states.' }],
  },
];

const fragGoals: GoalItem[] = [
  { text: 'Fragment lifecycle vs. viewLifecycleOwner', unlockStep: 0 },
  { text: 'Where to inflate & bind views safely', unlockStep: 1 },
  { text: 'What happens to Views on the back stack', unlockStep: 2 },
  { text: 'Why observing with this leaks memory', unlockStep: 3 },
  { text: 'Returning from back stack skips onCreate', unlockStep: 4 },
  { text: 'Why Fragment arguments use a Bundle', unlockStep: 5 },
];

const fragQuiz: QuizQuestion[] = [
  {
    id: 'frag-backstack-callback',
    question:
      'Fragment A is replaced by Fragment B with addToBackStack(). What is the furthest teardown callback run on Fragment A?',
    options: [
      'onDestroyView() — Fragment A stays alive in CREATED',
      'onDestroy() and onDetach()',
      'onPause() only',
      'onStop() — its View hierarchy stays inflated in RAM',
    ],
    answerIndex: 0,
    reviewStep: 2,
    explanationHtml:
      '<code>replace().addToBackStack()</code> destroys Fragment A’s View (<code>onDestroyView()</code>) while keeping the Fragment instance alive in <code>CREATED</code>.',
  },
  {
    id: 'frag-lifecycle-owner',
    question:
      'Which LifecycleOwner should you pass to LiveData.observe() inside onViewCreated()?',
    options: [
      'this (the Fragment itself)',
      'requireActivity()',
      'viewLifecycleOwner',
      'ProcessLifecycleOwner.get()',
    ],
    answerIndex: 2,
    reviewStep: 3,
    explanationHtml:
      'Passing <code>viewLifecycleOwner</code> automatically removes the observer in <code>onDestroyView()</code>, preventing duplicate observers and leaked Views after back-stack navigation.',
  },
  {
    id: 'frag-pop-backstack',
    question:
      'When the user presses Back to return to Fragment A from the back stack, does onCreate() run again?',
    options: [
      'Yes, FragmentManager always instantiates a fresh Fragment',
      'No — FragmentManager reuses the existing instance and jumps straight to onCreateView()',
      'Only if the Fragment has a ViewModel',
      'No callbacks run at all',
    ],
    answerIndex: 1,
    reviewStep: 4,
    explanationHtml:
      'Because Fragment A remained in <code>CREATED</code> while on the back stack, popping back skips <code>onAttach</code>/<code>onCreate</code> and immediately calls <code>onCreateView()</code>.',
  },
  {
    id: 'frag-constructor-args',
    question:
      'Why should you pass parameters to a Fragment using arguments = bundleOf(...) instead of a custom constructor?',
    options: [
      'Kotlin does not support Fragment constructors',
      'Bundles execute faster than constructor parameters',
      'FragmentManager recreates fragments via a no-arg constructor after rotation or process death',
      'ViewModels can only read Bundle arguments',
    ],
    answerIndex: 2,
    reviewStep: 5,
    explanationHtml:
      'On configuration change or process death, Android rebuilds your Fragment via reflection / <code>FragmentFactory</code> using the default no-arg constructor and re-attaches its saved <code>arguments</code> Bundle.',
  },
];

export const fragmentLifecycleLesson: LessonSpec = {
  id: 'fragment-lifecycle',
  moduleId: 'components',
  lessonNumber: 2,
  moduleTotal: 5,
  moduleTitle: '01. Components',
  title: 'Fragment Lifecycle',
  summary:
    'Understand why a Fragment has two lifecycles, what happens on the back stack, and how to avoid the classic viewLifecycleOwner leak.',
  durationMin: 8,
  difficulty: 'Beginner',
  visualStyle: 'studio',
  defaultLogTag: 'NotesFragment',
  consolePreset: {
    title: 'Logcat',
    command: 'adb logcat -s NotesFragment',
  },
  nextLessonId: 'services',
  nextLessonTitle: 'Services',
  legend: fragLegend,
  nodes: fragNodes,
  links: fragLinks,
  states: {},
  steps: fragSteps,
  goals: fragGoals,
  quiz: fragQuiz,
};
