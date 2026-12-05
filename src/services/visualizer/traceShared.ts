import type {
  CallFrameKind,
  ExecutionStep,
  LanguageModelNote,
  SupportedLanguage,
  VisualizationMode,
} from '../../types/visualizer';

export type RuntimeVal =
  | number
  | string
  | boolean
  | null
  | { kind: 'array-ref'; refId: string }
  | { kind: 'object-ref'; refId: string }
  | { kind: 'pointer'; targetName: string };

export interface HeapStoreItem {
  id: string;
  label: string;
  kind: 'array' | 'object';
  arrayValues?: RuntimeVal[];
  elementType?: string;
  fields?: Record<string, RuntimeVal>;
}

export interface ScopeFrame {
  id: string;
  name: string;
  kind: CallFrameKind;
  params: Array<{ name: string; value: RuntimeVal }>;
  locals: Map<string, { value: RuntimeVal; typeLabel: string }>;
  returnValue?: RuntimeVal;
  depth: number;
}

export const LANGUAGE_NOTES: Record<SupportedLanguage, LanguageModelNote> = {
  java: {
    language: 'java',
    displayName: 'Java',
    runtimeModel: 'JVM stack frames & heap objects/arrays',
    keySemantic:
      'Execution enters at main(String[] args). Primitives store raw values on the stack; arrays and objects live on the heap and are accessed through references.',
  },
  python: {
    language: 'python',
    displayName: 'Python',
    runtimeModel: 'Module / call-frame name bindings to objects',
    keySemantic:
      'Variables are names bound to objects. Assigning a list creates an alias pointing to the same mutable list object unless copied.',
  },
  c: {
    language: 'c',
    displayName: 'C',
    runtimeModel: 'Stack frames, typed values & memory pointers',
    keySemantic:
      'Execution begins in main(). Function arguments pass by value; pointers (&x, *p) hold addresses allowing direct reads and writes to another variable.',
  },
  cpp: {
    language: 'cpp',
    displayName: 'C++',
    runtimeModel: 'Stack frames, arrays, pointers & references',
    keySemantic:
      'Execution begins in main(). Supports both value variables and aliases/pointers while managing scope lifetimes deterministically.',
  },
  javascript: {
    language: 'javascript',
    displayName: 'JavaScript',
    runtimeModel: 'Execution contexts & single-threaded call stack',
    keySemantic:
      'Top-level statements execute in the global context, pushing new stack frames on function calls and popping them on return.',
  },
};

export function formatRuntimeValue(
  val: RuntimeVal,
  heap: Map<string, HeapStoreItem>,
  env?: Map<string, { value: RuntimeVal; typeLabel: string }>
): string {
  if (val === null) return 'null';
  if (typeof val === 'string') return `"${val}"`;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (val.kind === 'array-ref') {
    const item = heap.get(val.refId);
    if (!item || !item.arrayValues) return `ref(${val.refId})`;
    const preview = item.arrayValues
      .slice(0, 10)
      .map((el) => formatRuntimeValue(el, heap))
      .join(', ');
    return `[${preview}] (${val.refId})`;
  }
  if (val.kind === 'object-ref') {
    const item = heap.get(val.refId);
    if (!item || !item.fields) return `obj(${val.refId})`;
    const pairs = Object.entries(item.fields)
      .map(([k, v]) => `${k}: ${formatRuntimeValue(v, heap)}`)
      .join(', ');
    return `{ ${pairs} } (${val.refId})`;
  }
  if (val.kind === 'pointer') {
    const deref = env?.get(val.targetName)?.value;
    return deref !== undefined
      ? `&${val.targetName} (-> ${formatRuntimeValue(deref, heap)})`
      : `&${val.targetName}`;
  }
  return String(val);
}

export function isTruthy(val: RuntimeVal): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  if (typeof val === 'string') return val.length > 0;
  return val !== null;
}

export function wrapInt8(n: number): number {
  const truncated = Math.trunc(n);
  return ((((truncated + 128) % 256) + 256) % 256) - 128;
}

export function detectVisualizationMode(
  source: string,
  steps: ExecutionStep[]
): VisualizationMode {
  const lower = source.toLowerCase();

  if (lower.includes('binarysearch') || (lower.includes('low') && lower.includes('high') && lower.includes('mid'))) {
    return 'Searching Algorithm Visualizer';
  }
  if ((lower.includes('swap') || (lower.includes('for') && lower.includes('arr[j'))) && steps.some((s) => s.arrays.length > 0)) {
    return 'Sorting Algorithm Visualizer';
  }
  if (steps.some((s) => s.recursionNodes.length > 1)) {
    return 'Recursion Tree';
  }
  if (
    steps.some((s) => s.heapObjects.some((h) => h.kind !== 'array')) ||
    lower.includes('new ') ||
    lower.includes('&')
  ) {
    return 'Object & Memory Visualizer';
  }
  if (steps.some((s) => s.arrays.length > 0)) {
    return 'Array Visualizer';
  }
  if (steps.some((s) => s.callStack.length > 1)) {
    return 'Method Call Visualizer';
  }
  if (steps.some((s) => s.loopState !== undefined)) {
    return 'Loop Execution Visualizer';
  }
  return 'Method Call Visualizer';
}

export function buildContextualFollowUpQuestions(
  step: ExecutionStep | undefined,
  languageNote: LanguageModelNote
): string[] {
  if (!step) return [];

  const questions: string[] = [];
  if (step.callStack.length > 1) {
    questions.push('Why was this method called?');
    questions.push('Why does execution return to the caller afterward?');
  }
  if (step.variables.length > 0) {
    questions.push('Where did the current variable values come from?');
  }
  if (step.loopState) {
    questions.push('What happens if this loop condition changes?');
  }
  if (step.arrays.length > 0) {
    questions.push('How are array indices or references changing here?');
  }
  if (languageNote.language === 'java' && step.explanation.includes('Arrays.')) {
    questions.push('How does this library method work?');
  }
  if (questions.length < 3) {
    questions.push('What is the key idea at this step?');
  }
  return questions.slice(0, 4);
}

export function answerStepFollowUp(
  step: ExecutionStep,
  languageNote: LanguageModelNote,
  question: string
): string {
  const q = question.toLowerCase();
  const topFrame = step.callStack[step.callStack.length - 1];
  const callerFrame =
    step.callStack.length > 1 ? step.callStack[step.callStack.length - 2] : null;

  if (q.includes('why') && (q.includes('called') || q.includes('method') || q.includes('function'))) {
    if (topFrame && callerFrame) {
      const argStr =
        topFrame.params.length > 0
          ? topFrame.params.map((p) => `${p.name}=${p.value}`).join(', ')
          : 'no arguments';
      return `${callerFrame.name} invoked ${topFrame.name} (${topFrame.kind}) with ${argStr} so a dedicated stack frame can isolate this sub-task before returning control to ${callerFrame.name}.`;
    }
    return `Execution is currently inside ${topFrame?.name ?? 'the entry point'} (line ${step.lineNumber}). ${languageNote.keySemantic}`;
  }

  if (q.includes('return')) {
    if (callerFrame && topFrame) {
      return `When ${topFrame.name} finishes (or hits return${topFrame.returnValue ? ` ${topFrame.returnValue}` : ''}), its stack frame is popped and control resumes at the call site inside ${callerFrame.name}.`;
    }
    return `Once the entry function completes line ${step.lineNumber}, the call stack becomes empty and execution finishes.`;
  }

  if (q.includes('where') || q.includes('value') || q.includes('come from') || q.includes('variable')) {
    if (step.variables.length === 0) {
      return `No local variables are bound in the active scope at line ${step.lineNumber} yet.`;
    }
    const changed = step.variables.filter((v) => v.changed);
    const focus = changed.length > 0 ? changed : step.variables.slice(0, 3);
    const summary = focus.map((v) => `${v.name} = ${v.value} (${v.typeLabel})`).join('; ');
    return `At line ${step.lineNumber}, active state holds: ${summary}. Remember in ${languageNote.displayName}: ${languageNote.keySemantic}`;
  }

  if (q.includes('condition') || q.includes('loop') || q.includes('change')) {
    if (step.loopState) {
      return `The loop condition (${step.loopState.condition}) currently evaluates to ${step.loopState.conditionResult}. Changing "<" to "<=" or altering the step update changes how many iterations run—or whether an off-by-one/infinite loop occurs.`;
    }
    return `At line ${step.lineNumber}, changing a comparison operator or branch condition redirects which lines execute next. Step forward or edit the condition in the code panel to observe the difference.`;
  }

  if (q.includes('library')) {
    return `Library helpers (such as Arrays.copyOf, Arrays.toString, print, or len) run trusted built-in routines using the arguments passed from your frame, then hand control back to your next line.`;
  }

  if (q.includes('array') || q.includes('index') || q.includes('reference') || q.includes('memory')) {
    if (step.arrays.length > 0) {
      const arr = step.arrays[0];
      const ptrs =
        arr.pointers.length > 0
          ? arr.pointers.map((p) => `${p.label}=${p.index}`).join(', ')
          : 'no active pointer tags';
      return `${arr.name} currently holds [${arr.values.join(', ')}] with ${ptrs}. ${languageNote.keySemantic}`;
    }
  }

  return `At step ${step.stepNumber} (line ${step.lineNumber}): ${step.explanation} Try predicting what the next line will change before clicking Next Step.`;
}
