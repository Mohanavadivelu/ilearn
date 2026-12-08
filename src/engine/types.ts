export type ColorTone =
  | 'mint'
  | 'rose'
  | 'lilac'
  | 'sky'
  | 'butter'
  | 'peach'
  | 'stone';

export type NodeKind = 'block' | 'slab' | 'obj' | 'phone';
export type BlockTagPos = 'top' | 'bot' | 'right';
export type SlabLabelPos = 's' | 'sw';
export type PortName = 'top' | 'front' | 'left' | 'right' | 'edge';
export type LinkKind = 'up' | 'dn' | 'new' | 'bun' | 'kill' | 'ipc' | 'io' | 'feed';

export type MemoryStatus = 'none' | 'new' | 'kept' | 'lost';
export type MemoryEntry = [string, MemoryStatus];
export type MemoryMap = Record<string, MemoryEntry>;

export type PhoneScreen = 'home' | 'splash' | 'app' | 'dialog' | 'camera';
export type PhoneOrientation = 'p' | 'l';

export interface NodeDef {
  kind: NodeKind;
  at?: [number, number];
  on?: string;
  off?: [number, number];
  a?: number;
  b?: number;
  h?: number;
  color?: ColorTone;
  label?: string;
  tag?: BlockTagPos;
  labelPos?: SlabLabelPos;
  memKey?: { key: string; prefix: string };
  tooltip: [string, string];
}

export interface LinkDef {
  a: string;
  ap: PortName;
  b: string;
  bp: PortName;
  bend: number;
  kind: LinkKind;
  label?: string;
  pillOffset?: [number, number];
}

export interface FlowDef {
  linkId: string;
  rev?: boolean;
  cls: 'in' | 'fr';
  rate: number;
  speed: number;
}

export interface HudMetric {
  icon: 'layers' | 'eye' | 'hand' | 'cpu' | 'send' | 'list';
  label: string;
  value: string;
  color: string;
}

export interface LegendItem {
  kind: 'dot' | 'square' | 'line' | 'dotted';
  color: string;
  label: string;
}

export interface StatePreset {
  label: string;
  onScreen: 'Yes' | 'No';
  getsInput: 'Yes' | 'No';
  process: 'Foreground' | 'Visible' | 'Cached' | 'Gone';
  tone: ColorTone;
}

export interface SequenceItem {
  waitMs?: number;
  note?: string;
  sys?: [string, string];
  hit?: string;
  orient?: PhoneOrientation;
  packetLink?: string;
  packetRev?: boolean;
  link?: string;
  screen?: PhoneScreen;
  memory?: Partial<MemoryMap>;
  callbacks?: string[];
  logTag?: string;
  states?: string[];
  activateNode?: string;
  intHud?: [string, string, string, string];
  hud?: HudMetric[];
  flows?: FlowDef[];
}

export interface StepCallout {
  kind: 'tip' | 'warn' | 'why' | 'nextup';
  label: string;
  html: string;
}

export interface StepDiff {
  kind: 'add' | 'chg' | 'del';
  text: string;
}

export interface StepSpec {
  id: string;
  shortLabel: string;
  tag: [string, string];
  title: string;
  body?: string[];
  recap?: string[];
  callout: StepCallout;
  diff?: StepDiff[];
  layout: 'life' | 'int' | 'custom';
  nodes: string[];
  links: string[];
  initialState: string;
  initialMemory: MemoryMap;
  initialScreen?: PhoneScreen;
  initialHud?: HudMetric[];
  legend?: LegendItem[];
  flows?: FlowDef[];
  highlightNodes?: string[];
  actionLine: string;
  sequence: SequenceItem[];
}

export interface GoalItem {
  text: string;
  unlockStep: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  reviewStep: number;
  explanationHtml: string;
}

export interface LogEntry {
  id: number;
  time: string;
  kind: 'ac' | 'nt' | 'sys' | 'cb';
  tag?: string;
  message: string;
  linkKind?: LinkKind;
}

export interface LessonSpec {
  id: string;
  moduleId: string;
  lessonNumber: number;
  moduleTotal: number;
  moduleTitle: string;
  title: string;
  summary: string;
  durationMin: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  visualStyle?: 'classic' | 'studio';
  defaultLogTag?: string;
  consolePreset?: {
    title: string;
    command: string;
  };
  nextLessonId?: string;
  nextLessonTitle?: string;
  legend?: LegendItem[];
  nodes: Record<string, NodeDef>;
  links: Record<string, LinkDef>;
  states: Record<string, StatePreset>;
  steps: StepSpec[];
  goals: GoalItem[];
  quiz: QuizQuestion[];
}

export interface ModuleLessonMeta {
  id: string;
  title: string;
  available: boolean;
}

export interface ModuleMeta {
  id: string;
  number: string;
  title: string;
  colorVar: string;
  lessons: ModuleLessonMeta[];
}

export interface CheatsheetRow {
  mechanism: string;
  homeReturn: boolean;
  configChange: boolean;
  processDeath: boolean;
  bestFor: string;
}

export interface CallbackScenarioRow {
  action: string;
  callbacksHtml: string;
}

export interface AdbCommand {
  command: string;
  description: string;
}

export interface ComponentQuickRef {
  id: string;
  title: string;
  thread: string;
  startedBy: string;
  pitfall: string;
  modernBest: string;
}

export interface CheatsheetSpec {
  title: string;
  crumb: string;
  subtitle: string;
  componentSummary: ComponentQuickRef[];
  survivalRows: CheatsheetRow[];
  callbackRows: CallbackScenarioRow[];
  adbCommands: AdbCommand[];
}

export interface CourseConfig {
  id: string;
  brandPrefix: string;
  brandHighlight: string;
  defaultLessonId: string;
  consolePreset: {
    title: string;
    command: string;
  };
  modules: ModuleMeta[];
  cheatsheet: CheatsheetSpec;
}
