export type RunMode = "pyodide" | "vscode";

export type StudioMode = "ide" | "visualizer" | "projects";

export interface ThirtyDaysIndexSummary {
  day: number;
  title: string;
  counts: {
    level1: number;
    level2: number;
    level3: number;
  };
}

export interface VisualizerPreset {
  id: string;
  title: string;
  description: string;
  code: string;
}

export interface MiniProjectSpec {
  title: string;
  summary: string;
  requirements: string[];
  stretchGoal: string;
  starterCode: string;
}

export interface CurriculumTopic {
  id: string;
  day: number;
  title: string;
  subtitle: string;
  startSec: number;
  endSec: number;
  startLabel: string;
  endLabel: string;
  runMode: RunMode;
  vscodeReason?: string;
  practicePythonIds: number[];
  thirtyDaysChapters: number[];
  starterCode: string;
  defaultStdin: string;
  visualizerPreset: VisualizerPreset;
  miniProject: MiniProjectSpec;
  isPlaceholder?: boolean;
}

export interface CurriculumDay {
  day: number;
  phase: 1 | 2 | 3 | 4;
  title: string;
  timeRangeLabel: string;
  isPlaceholder?: boolean;
  topics: CurriculumTopic[];
}

export interface PracticePythonExercise {
  synced: boolean;
  id: number;
  title: string;
  difficulty: string;
  url: string;
  problemMarkdown: string;
  extrasMarkdown: string;
  conceptsMarkdown?: string;
  message?: string;
}

export interface ThirtyDaysChapter {
  synced: boolean;
  day: number;
  title: string;
  markdownPath?: string;
  markdown: string;
  exercises: {
    level1: string[];
    level2: string[];
    level3: string[];
  };
  message?: string;
}

export interface TraceHeapObject {
  id: string;
  type: string;
  label: string;
  items?: Array<{ key?: string; value: string; refId?: string }>;
  rawRepr: string;
}

export interface TraceFrameVar {
  name: string;
  value: string;
  refId?: string;
  type: string;
}

export interface TraceFrame {
  name: string;
  line: number;
  isGlobal: boolean;
  locals: TraceFrameVar[];
}

export interface TraceStep {
  stepIndex: number;
  line: number;
  prevLine: number | null;
  event: "line" | "call" | "return" | "exception";
  funcName: string;
  stdout: string;
  frames: TraceFrame[];
  heap: Record<string, TraceHeapObject>;
  exceptionMessage?: string;
}

export interface TraceResult {
  steps: TraceStep[];
  truncated: boolean;
  error?: string;
}
