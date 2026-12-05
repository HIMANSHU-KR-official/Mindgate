import type { EvaluatedQuestionResult } from './platform';

export type SupportedLanguage = 'java' | 'python' | 'c' | 'cpp' | 'javascript';

export type VisualizationMode =
  | 'Method Call Visualizer'
  | 'Loop Execution Visualizer'
  | 'Array Visualizer'
  | 'Recursion Tree'
  | 'Object & Memory Visualizer'
  | 'Searching Algorithm Visualizer'
  | 'Sorting Algorithm Visualizer'
  | 'Data Structure Visualizer';

export type CallFrameKind =
  | 'entry'
  | 'method'
  | 'static'
  | 'constructor'
  | 'library'
  | 'recursive'
  | 'function';

export interface VariableEntry {
  name: string;
  value: string;
  typeLabel: string;
  changed?: boolean;
  pointsToId?: string;
}

export interface CallFrame {
  id: string;
  name: string;
  kind: CallFrameKind;
  params: Array<{ name: string; value: string }>;
  locals: VariableEntry[];
  returnValue?: string;
  depth: number;
}

export interface ArrayMemoryVisual {
  id: string;
  name: string;
  elementType: string;
  values: Array<string | number>;
  pointers: Array<{ index: number; label: string; tone?: 'primary' | 'bound' }>;
  activeRange?: { low: number; high: number };
}

export interface HeapObjectVisual {
  id: string;
  label: string;
  kind: 'object' | 'array' | 'pointer-target';
  fields: Array<{ key: string; value: string }>;
}

export interface RecursionNode {
  id: string;
  callLabel: string;
  parentId?: string;
  status: 'active' | 'returned';
  returnValue?: string;
}

export interface ExecutionStep {
  stepNumber: number;
  lineNumber: number;
  phase: string;
  explanation: string;
  variables: VariableEntry[];
  callStack: CallFrame[];
  arrays: ArrayMemoryVisual[];
  heapObjects: HeapObjectVisual[];
  recursionNodes: RecursionNode[];
  loopState?: {
    iteration: number;
    condition: string;
    conditionResult: boolean;
  };
  outputLines: string[];
  highlightedContext?: string;
}

export interface LanguageModelNote {
  language: SupportedLanguage;
  displayName: string;
  runtimeModel: string;
  keySemantic: string;
}

export interface ExecutionTraceResult {
  status: 'ok' | 'unsupported';
  language: SupportedLanguage;
  mode: VisualizationMode;
  languageNote: LanguageModelNote;
  sourceLines: string[];
  steps: ExecutionStep[];
  unsupportedReason?: string;
  supportedConstructs?: string[];
  truncatedByStepLimit?: boolean;
}

export interface VisualizerLaunchContext {
  topicTitle: string;
  language: SupportedLanguage;
  code: string;
  title: string;
  questionContext?: EvaluatedQuestionResult;
}

export interface StepFollowUpItem {
  id: string;
  question: string;
  response: string;
}
