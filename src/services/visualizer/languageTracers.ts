import type {
  ArrayMemoryVisual,
  CallFrame,
  CallFrameKind,
  ExecutionStep,
  ExecutionTraceResult,
  HeapObjectVisual,
  RecursionNode,
  SupportedLanguage,
} from '../../types/visualizer';
import { evaluateSafeExpression, type EvalContext } from './exprEvaluator';
import {
  detectVisualizationMode,
  formatRuntimeValue,
  isTruthy,
  LANGUAGE_NOTES,
  wrapInt8,
  type HeapStoreItem,
  type RuntimeVal,
  type ScopeFrame,
} from './traceShared';

const MAX_TRACE_STEPS = 160;

class ReturnSignal {
  value: RuntimeVal;
  constructor(value: RuntimeVal) {
    this.value = value;
  }
}

class BreakSignal {}
class ContinueSignal {}

class TracerRuntime {
  language: SupportedLanguage;
  sourceLines: string[];
  steps: ExecutionStep[] = [];
  heap = new Map<string, HeapStoreItem>();
  nextHeapId = 1;
  frames: ScopeFrame[] = [];
  nextFrameId = 1;
  recursionNodes: RecursionNode[] = [];
  outputLines: string[] = [];
  prevVarsSnapshot = new Map<string, string>();
  truncated = false;

  constructor(language: SupportedLanguage, sourceLines: string[]) {
    this.language = language;
    this.sourceLines = sourceLines;
  }

  allocArray = (
    values: RuntimeVal[],
    elementType: string,
    label?: string
  ): RuntimeVal => {
    const id = `arr@${this.nextHeapId++}`;
    this.heap.set(id, {
      id,
      label: label ?? `${elementType}[]`,
      kind: 'array',
      arrayValues: [...values],
      elementType,
    });
    return { kind: 'array-ref', refId: id };
  };

  currentFrame(): ScopeFrame {
    return this.frames[this.frames.length - 1];
  }

  getVar = (name: string): RuntimeVal | undefined => {
    for (let i = this.frames.length - 1; i >= 0; i--) {
      const entry = this.frames[i].locals.get(name);
      if (entry !== undefined) return entry.value;
    }
    return undefined;
  };

  setVar(name: string, value: RuntimeVal, typeLabel?: string): void {
    // Update existing frame if already declared, else bind in current frame
    for (let i = this.frames.length - 1; i >= 0; i--) {
      const existing = this.frames[i].locals.get(name);
      if (existing !== undefined) {
        this.frames[i].locals.set(name, {
          value,
          typeLabel: typeLabel ?? existing.typeLabel,
        });
        return;
      }
    }
    this.currentFrame().locals.set(name, {
      value,
      typeLabel: typeLabel ?? inferTypeLabel(value, this.language),
    });
  }

  declareVar(name: string, value: RuntimeVal, typeLabel: string): void {
    this.currentFrame().locals.set(name, { value, typeLabel });
  }

  private buildStepVisuals(): {
    variables: ExecutionStep['variables'];
    callStack: CallFrame[];
    arrays: ArrayMemoryVisual[];
    heapObjects: HeapObjectVisual[];
  } {
    const activeEnv = this.currentFrame().locals;
    const variables: ExecutionStep['variables'] = [];
    const nextSnapshot = new Map<string, string>();

    for (const [name, entry] of activeEnv.entries()) {
      const formatted = formatRuntimeValue(entry.value, this.heap, activeEnv);
      const prev = this.prevVarsSnapshot.get(name);
      const pointsToId =
        entry.value && typeof entry.value === 'object' && 'refId' in entry.value
          ? entry.value.refId
          : undefined;
      variables.push({
        name,
        value: formatted,
        typeLabel: entry.typeLabel,
        changed: prev !== formatted,
        pointsToId,
      });
      nextSnapshot.set(name, formatted);
    }
    this.prevVarsSnapshot = nextSnapshot;

    const callStack: CallFrame[] = this.frames.map((frame) => ({
      id: frame.id,
      name: frame.name,
      kind: frame.kind,
      params: frame.params.map((p) => ({
        name: p.name,
        value: formatRuntimeValue(p.value, this.heap, frame.locals),
      })),
      locals: Array.from(frame.locals.entries()).map(([k, v]) => ({
        name: k,
        value: formatRuntimeValue(v.value, this.heap, frame.locals),
        typeLabel: v.typeLabel,
      })),
      returnValue:
        frame.returnValue !== undefined
          ? formatRuntimeValue(frame.returnValue, this.heap, frame.locals)
          : undefined,
      depth: frame.depth,
    }));

    // Build array visuals linked to active pointer indices (low, mid, high, left, right, i, j)
    const arrays: ArrayMemoryVisual[] = [];
    const seenArrayIds = new Set<string>();
    const pointerCandidates = ['low', 'mid', 'high', 'left', 'right', 'i', 'j', 'idx'];

    for (const [varName, entry] of activeEnv.entries()) {
      if (
        entry.value &&
        typeof entry.value === 'object' &&
        entry.value.kind === 'array-ref' &&
        !seenArrayIds.has(entry.value.refId)
      ) {
        seenArrayIds.add(entry.value.refId);
        const heapItem = this.heap.get(entry.value.refId);
        if (!heapItem?.arrayValues) continue;
        const len = heapItem.arrayValues.length;
        const pointers: ArrayMemoryVisual['pointers'] = [];

        for (const pName of pointerCandidates) {
          const pVal = activeEnv.get(pName)?.value;
          if (typeof pVal === 'number' && Number.isInteger(pVal) && pVal >= 0 && pVal < len) {
            pointers.push({
              index: pVal,
              label: pName,
              tone: pName === 'mid' || pName === 'i' ? 'primary' : 'bound',
            });
          }
        }

        const lowVal = activeEnv.get('low')?.value;
        const highVal = activeEnv.get('high')?.value;
        const activeRange =
          typeof lowVal === 'number' && typeof highVal === 'number'
            ? { low: lowVal, high: highVal }
            : undefined;

        arrays.push({
          id: heapItem.id,
          name: varName,
          elementType: heapItem.elementType ?? 'value',
          values: heapItem.arrayValues.map((v) =>
            typeof v === 'number' || typeof v === 'string'
              ? v
              : formatRuntimeValue(v, this.heap)
          ),
          pointers,
          activeRange,
        });
      }
    }

    const heapObjects: HeapObjectVisual[] = [];
    for (const item of this.heap.values()) {
      if (item.kind === 'array' && item.arrayValues) {
        heapObjects.push({
          id: item.id,
          label: item.label,
          kind: 'array',
          fields: item.arrayValues.slice(0, 8).map((val, idx) => ({
            key: `[${idx}]`,
            value: formatRuntimeValue(val, this.heap),
          })),
        });
      }
    }

    for (const [varName, entry] of activeEnv.entries()) {
      if (
        entry.value &&
        typeof entry.value === 'object' &&
        entry.value.kind === 'pointer'
      ) {
        const targetVal = this.getVar(entry.value.targetName);
        heapObjects.push({
          id: `ptr-${varName}`,
          label: `Pointer ${varName} -> &${entry.value.targetName}`,
          kind: 'pointer-target',
          fields: [
            {
              key: `*${varName}`,
              value:
                targetVal !== undefined
                  ? formatRuntimeValue(targetVal, this.heap)
                  : 'uninitialized',
            },
          ],
        });
      }
    }

    return { variables, callStack, arrays, heapObjects };
  }

  recordStep(
    lineNumber: number,
    phase: string,
    explanation: string,
    loopState?: ExecutionStep['loopState']
  ): void {
    if (this.steps.length >= MAX_TRACE_STEPS) {
      this.truncated = true;
      throw new Error('__STEP_LIMIT__');
    }

    const visuals = this.buildStepVisuals();
    this.steps.push({
      stepNumber: this.steps.length + 1,
      lineNumber,
      phase,
      explanation,
      variables: visuals.variables,
      callStack: visuals.callStack,
      arrays: visuals.arrays,
      heapObjects: visuals.heapObjects,
      recursionNodes: this.recursionNodes.map((n) => ({ ...n })),
      loopState,
      outputLines: [...this.outputLines],
    });
  }
}

function inferTypeLabel(val: RuntimeVal, language: SupportedLanguage): string {
  if (val === null) return language === 'python' ? 'NoneType' : 'null';
  if (typeof val === 'boolean') return language === 'python' ? 'bool' : 'boolean';
  if (typeof val === 'number') {
    if (language === 'javascript') return 'number';
    if (language === 'python') return Number.isInteger(val) ? 'int' : 'float';
    return Number.isInteger(val) ? 'int' : 'double';
  }
  if (typeof val === 'string') return language === 'python' ? 'str' : 'String';
  if (val.kind === 'array-ref') return language === 'python' ? 'list' : 'array';
  if (val.kind === 'pointer') return 'pointer';
  return 'object';
}

/* -------------------------------------------------------------------------- */
/* PYTHON INDENTATION TRACER                                                  */
/* -------------------------------------------------------------------------- */

interface PyBlock {
  indent: number;
  lines: Array<{ lineNumber: number; indent: number; content: string }>;
}

interface PyFuncDef {
  name: string;
  params: string[];
  body: Array<{ lineNumber: number; indent: number; content: string }>;
}

function splitTopLevelCommas(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let current = '';

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      current += ch;
      if (ch === quote && text[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if ('([{'.includes(ch)) depth += 1;
    else if (')]}'.includes(ch)) depth -= 1;
    if (ch === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function stripPythonComment(line: string): string {
  let quote: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote && line[i - 1] !== '\\') quote = null;
    } else {
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '#') return line.slice(0, i);
    }
  }
  return line;
}

export function tracePythonCode(source: string): ExecutionTraceResult {
  const rawLines = source.split('\n');
  const parsedLines: Array<{ lineNumber: number; indent: number; content: string }> = [];

  for (let i = 0; i < rawLines.length; i++) {
    const cleaned = stripPythonComment(rawLines[i]).replace(/\s+$/, '');
    if (!cleaned.trim()) continue;
    if (cleaned.trim().startsWith('import ') || cleaned.trim().startsWith('from ')) {
      return unsupportedResult(
        'python',
        rawLines,
        'External module imports are disabled in the safe browser trace sandbox.',
        ['def functions & recursion', 'for / range / enumerate / while loops', 'lists, variables & aliasing', 'if / elif / else & print()']
      );
    }
    const indent = cleaned.length - cleaned.trimStart().length;
    parsedLines.push({ lineNumber: i + 1, indent, content: cleaned.trim() });
  }

  if (parsedLines.length === 0) {
    return unsupportedResult('python', rawLines, 'No executable Python statements found.');
  }

  const runtime = new TracerRuntime('python', rawLines);
  const functions = new Map<string, PyFuncDef>();
  const topLevelLines: Array<{ lineNumber: number; indent: number; content: string }> = [];

  // Extract top-level def blocks
  let idx = 0;
  while (idx < parsedLines.length) {
    const item = parsedLines[idx];
    const defMatch = item.indent === 0 ? item.content.match(/^def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*:$/) : null;
    if (defMatch) {
      const fnName = defMatch[1];
      const params = defMatch[2]
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      const body: Array<{ lineNumber: number; indent: number; content: string }> = [];
      idx += 1;
      while (idx < parsedLines.length && parsedLines[idx].indent > item.indent) {
        body.push(parsedLines[idx]);
        idx += 1;
      }
      functions.set(fnName, { name: fnName, params, body });
      continue;
    }
    topLevelLines.push(item);
    idx += 1;
  }

  const makeEvalCtx = (lineNumber: number): EvalContext => ({
    language: 'python',
    lineNumber,
    getVar: runtime.getVar,
    getPointerTarget: () => undefined,
    heap: runtime.heap,
    allocArray: runtime.allocArray,
    invokeFunction: (name, args, callLine) => {
      const fn = functions.get(name);
      if (!fn) {
        throw new Error(`Function "${name}" is not defined in this trace`);
      }
      const isRecursive = runtime.frames.some((f) => f.name === name);
      const parentRec = runtime.recursionNodes.findLast((n) => n.status === 'active');
      const recNodeId = `rec-${runtime.nextFrameId}`;
      if (isRecursive || functions.size > 0) {
        runtime.recursionNodes.push({
          id: recNodeId,
          callLabel: `${name}(${args.map((a) => formatRuntimeValue(a, runtime.heap)).join(', ')})`,
          parentId: parentRec?.id,
          status: 'active',
        });
      }

      const frame: ScopeFrame = {
        id: `frame-${runtime.nextFrameId++}`,
        name,
        kind: isRecursive ? 'recursive' : 'function',
        params: fn.params.map((p, pIdx) => ({ name: p, value: args[pIdx] ?? null })),
        locals: new Map(),
        depth: runtime.frames.length,
      };
      fn.params.forEach((p, pIdx) => {
        const val = args[pIdx] ?? null;
        frame.locals.set(p, { value: val, typeLabel: inferTypeLabel(val, 'python') });
      });

      runtime.frames.push(frame);
      runtime.recordStep(
        callLine,
        'Function call',
        `Call ${name}(${args.map((a) => formatRuntimeValue(a, runtime.heap)).join(', ')}). A new stack frame is pushed.`
      );

      let retVal: RuntimeVal = null;
      try {
        executePyBlock({ indent: fn.body[0]?.indent ?? 4, lines: fn.body });
      } catch (sig) {
        if (sig instanceof ReturnSignal) {
          retVal = sig.value;
        } else {
          runtime.frames.pop();
          throw sig;
        }
      }

      frame.returnValue = retVal;
      const recEntry = runtime.recursionNodes.find((n) => n.id === recNodeId);
      if (recEntry) {
        recEntry.status = 'returned';
        recEntry.returnValue = formatRuntimeValue(retVal, runtime.heap);
      }

      runtime.recordStep(
        callLine,
        'Function return',
        `${name}() returns ${formatRuntimeValue(retVal, runtime.heap)} and pops its frame.`
      );
      runtime.frames.pop();
      return retVal;
    },
  });

  function collectChildBlock(
    lines: PyBlock['lines'],
    startIndex: number,
    parentIndent: number
  ): { block: PyBlock['lines']; nextIndex: number } {
    const block: PyBlock['lines'] = [];
    let i = startIndex;
    while (i < lines.length && lines[i].indent > parentIndent) {
      block.push(lines[i]);
      i += 1;
    }
    return { block, nextIndex: i };
  }

  function executePyBlock(block: PyBlock): void {
    const { lines } = block;
    let i = 0;

    while (i < lines.length) {
      const current = lines[i];
      const text = current.content;
      const ctx = makeEvalCtx(current.lineNumber);

      if (text === 'pass') {
        runtime.recordStep(current.lineNumber, 'No-op', 'pass executes as an explicit no-operation placeholder.');
        i += 1;
        continue;
      }

      if (text === 'break') {
        runtime.recordStep(current.lineNumber, 'Loop control', 'break exits the innermost enclosing loop immediately.');
        throw new BreakSignal();
      }

      if (text === 'continue') {
        runtime.recordStep(current.lineNumber, 'Loop control', 'continue skips the remaining body and jumps to the next iteration.');
        throw new ContinueSignal();
      }

      if (text.startsWith('return')) {
        const expr = text.slice(6).trim();
        const val = expr ? evaluateSafeExpression(expr, ctx) : null;
        runtime.currentFrame().returnValue = val;
        runtime.recordStep(
          current.lineNumber,
          'Return',
          `Prepare to return ${formatRuntimeValue(val, runtime.heap)}.`
        );
        throw new ReturnSignal(val);
      }

      // print(...)
      const printMatch = text.match(/^print\s*\((.*)\)$/);
      if (printMatch) {
        const args = splitTopLevelCommas(printMatch[1]).map((arg) =>
          evaluateSafeExpression(arg, ctx)
        );
        const lineOut = args
          .map((v) => formatRuntimeValue(v, runtime.heap).replace(/^"|"$/g, ''))
          .join(' ');
        runtime.outputLines.push(lineOut);
        runtime.recordStep(current.lineNumber, 'Output', `print() outputs: ${lineOut}`);
        i += 1;
        continue;
      }

      // if / elif / else chain
      if (text.startsWith('if ') && text.endsWith(':')) {
        const branches: Array<{ condExpr: string | null; lineNumber: number; body: PyBlock['lines'] }> = [];
        const firstBody = collectChildBlock(lines, i + 1, current.indent);
        branches.push({
          condExpr: text.slice(3, -1).trim(),
          lineNumber: current.lineNumber,
          body: firstBody.block,
        });
        let cursor = firstBody.nextIndex;

        while (cursor < lines.length && lines[cursor].indent === current.indent) {
          const nextLine = lines[cursor];
          if (nextLine.content.startsWith('elif ') && nextLine.content.endsWith(':')) {
            const sub = collectChildBlock(lines, cursor + 1, nextLine.indent);
            branches.push({
              condExpr: nextLine.content.slice(5, -1).trim(),
              lineNumber: nextLine.lineNumber,
              body: sub.block,
            });
            cursor = sub.nextIndex;
          } else if (nextLine.content === 'else:') {
            const sub = collectChildBlock(lines, cursor + 1, nextLine.indent);
            branches.push({
              condExpr: null,
              lineNumber: nextLine.lineNumber,
              body: sub.block,
            });
            cursor = sub.nextIndex;
            break;
          } else {
            break;
          }
        }

        for (const branch of branches) {
          if (branch.condExpr === null) {
            runtime.recordStep(branch.lineNumber, 'Branch', 'Condition fell through to else branch.');
            executePyBlock({ indent: branch.body[0]?.indent ?? current.indent + 4, lines: branch.body });
            break;
          }
          const condResult = isTruthy(
            evaluateSafeExpression(branch.condExpr, makeEvalCtx(branch.lineNumber))
          );
          runtime.recordStep(
            branch.lineNumber,
            'Branch check',
            `Evaluate condition "${branch.condExpr}" -> ${condResult}.`
          );
          if (condResult) {
            executePyBlock({ indent: branch.body[0]?.indent ?? current.indent + 4, lines: branch.body });
            break;
          }
        }

        i = cursor;
        continue;
      }

      // while loop
      if (text.startsWith('while ') && text.endsWith(':')) {
        const condExpr = text.slice(6, -1).trim();
        const bodyRes = collectChildBlock(lines, i + 1, current.indent);
        let cursor = bodyRes.nextIndex;
        let elseBody: PyBlock['lines'] = [];

        if (cursor < lines.length && lines[cursor].indent === current.indent && lines[cursor].content === 'else:') {
          const elseRes = collectChildBlock(lines, cursor + 1, current.indent);
          elseBody = elseRes.block;
          cursor = elseRes.nextIndex;
        }

        let iter = 0;
        let broke = false;
        while (true) {
          iter += 1;
          const condVal = isTruthy(evaluateSafeExpression(condExpr, makeEvalCtx(current.lineNumber)));
          runtime.recordStep(
            current.lineNumber,
            'Loop check',
            `While check "${condExpr}" (iteration ${iter}) -> ${condVal}.`,
            { iteration: iter, condition: condExpr, conditionResult: condVal }
          );
          if (!condVal) break;

          try {
            executePyBlock({ indent: bodyRes.block[0]?.indent ?? current.indent + 4, lines: bodyRes.block });
          } catch (sig) {
            if (sig instanceof BreakSignal) {
              broke = true;
              break;
            }
            if (sig instanceof ContinueSignal) {
              continue;
            }
            throw sig;
          }
        }

        if (!broke && elseBody.length > 0) {
          runtime.recordStep(lines[bodyRes.nextIndex].lineNumber, 'Loop else', 'While loop finished normally without break; running else block.');
          executePyBlock({ indent: elseBody[0].indent, lines: elseBody });
        }

        i = cursor;
        continue;
      }

      // for loop: for x in range(...) / enumerate(...) / iterable
      const forMatch = text.match(/^for\s+(.+?)\s+in\s+(.+):$/);
      if (forMatch) {
        const targetVars = forMatch[1].split(',').map((s) => s.trim());
        const iterExpr = forMatch[2].trim();
        const bodyRes = collectChildBlock(lines, i + 1, current.indent);
        let cursor = bodyRes.nextIndex;
        let elseBody: PyBlock['lines'] = [];

        if (cursor < lines.length && lines[cursor].indent === current.indent && lines[cursor].content === 'else:') {
          const elseRes = collectChildBlock(lines, cursor + 1, current.indent);
          elseBody = elseRes.block;
          cursor = elseRes.nextIndex;
        }

        const items = resolvePythonIterable(iterExpr, makeEvalCtx(current.lineNumber), runtime);
        let broke = false;

        for (let k = 0; k < items.length; k++) {
          const item = items[k];
          if (targetVars.length === 2 && Array.isArray(item)) {
            runtime.setVar(targetVars[0], item[0], 'int');
            runtime.setVar(targetVars[1], item[1], inferTypeLabel(item[1], 'python'));
          } else {
            const single = Array.isArray(item) ? item[1] : item;
            runtime.setVar(targetVars[0], single, inferTypeLabel(single, 'python'));
          }

          runtime.recordStep(
            current.lineNumber,
            'Loop iteration',
            `Bind ${targetVars.join(', ')} for iteration ${k + 1} of ${items.length}.`,
            { iteration: k + 1, condition: iterExpr, conditionResult: true }
          );

          try {
            executePyBlock({ indent: bodyRes.block[0]?.indent ?? current.indent + 4, lines: bodyRes.block });
          } catch (sig) {
            if (sig instanceof BreakSignal) {
              broke = true;
              break;
            }
            if (sig instanceof ContinueSignal) {
              continue;
            }
            throw sig;
          }
        }

        if (!broke && elseBody.length > 0) {
          runtime.recordStep(lines[bodyRes.nextIndex].lineNumber, 'Loop else', 'For loop finished normally without break; entering else block.');
          executePyBlock({ indent: elseBody[0].indent, lines: elseBody });
        }

        i = cursor;
        continue;
      }

      // Indexed assignment arr[idx] = expr
      const idxAssignMatch = text.match(/^([a-zA-Z_]\w*)\[(.+?)\]\s*=\s*(.+)$/);
      if (idxAssignMatch) {
        const arrRef = runtime.getVar(idxAssignMatch[1]);
        const idxVal = Number(evaluateSafeExpression(idxAssignMatch[2], ctx));
        const rhsVal = evaluateSafeExpression(idxAssignMatch[3], ctx);
        if (arrRef && typeof arrRef === 'object' && arrRef.kind === 'array-ref') {
          const arr = runtime.heap.get(arrRef.refId)?.arrayValues;
          if (!arr || idxVal < 0 || idxVal >= arr.length) {
            throw new Error(`List index ${idxVal} out of bounds`);
          }
          arr[idxVal] = rhsVal;
          runtime.recordStep(
            current.lineNumber,
            'List mutation',
            `Update ${idxAssignMatch[1]}[${idxVal}] = ${formatRuntimeValue(rhsVal, runtime.heap)} on heap object ${arrRef.refId}.`
          );
        }
        i += 1;
        continue;
      }

      // Compound assignment +=, -=, *=
      const augMatch = text.match(/^([a-zA-Z_]\w*)\s*(\+=|-=|\*=)\s*(.+)$/);
      if (augMatch) {
        const curVal = runtime.getVar(augMatch[1]);
        const rhsVal = evaluateSafeExpression(augMatch[3], ctx);
        if (typeof curVal === 'number' && typeof rhsVal === 'number') {
          const updated =
            augMatch[2] === '+=' ? curVal + rhsVal : augMatch[2] === '-=' ? curVal - rhsVal : curVal * rhsVal;
          runtime.setVar(augMatch[1], updated);
          runtime.recordStep(current.lineNumber, 'Update variable', `Update ${augMatch[1]} to ${updated}.`);
        }
        i += 1;
        continue;
      }

      // Simple or tuple assignment a = expr or a, b = expr1, expr2
      const assignMatch = text.match(/^([a-zA-Z_]\w*(?:\s*,\s*[a-zA-Z_]\w*)*)\s*=\s*(.+)$/);
      if (assignMatch) {
        const lhsNames = assignMatch[1].split(',').map((s) => s.trim());
        const rhsExprs = splitTopLevelCommas(assignMatch[2]);
        const rhsVals = rhsExprs.map((expr) => evaluateSafeExpression(expr, ctx));
        lhsNames.forEach((name, k) => {
          const val = rhsVals[k] ?? rhsVals[0] ?? null;
          runtime.setVar(name, val, inferTypeLabel(val, 'python'));
        });
        const aliasNote =
          lhsNames.length === 1 && rhsVals[0] && typeof rhsVals[0] === 'object' && rhsVals[0].kind === 'array-ref'
            ? ` (${lhsNames[0]} references mutable list ${rhsVals[0].refId})`
            : '';
        runtime.recordStep(
          current.lineNumber,
          'Assign',
          `Assign ${lhsNames.join(', ')} = ${rhsVals.map((v) => formatRuntimeValue(v, runtime.heap)).join(', ')}${aliasNote}.`
        );
        i += 1;
        continue;
      }

      // Standalone expression (e.g., function call)
      evaluateSafeExpression(text, ctx);
      runtime.recordStep(current.lineNumber, 'Evaluate', `Executed statement: ${text}`);
      i += 1;
    }
  }

  try {
    runtime.frames.push({
      id: `frame-${runtime.nextFrameId++}`,
      name: '<module>',
      kind: 'entry',
      params: [],
      locals: new Map(),
      depth: 0,
    });
    executePyBlock({ indent: 0, lines: topLevelLines });
  } catch (err) {
    if (err instanceof Error && err.message === '__STEP_LIMIT__') {
      // Truncated cleanly
    } else {
      return unsupportedResult(
        'python',
        rawLines,
        err instanceof Error ? err.message : 'Unsupported Python construct encountered.'
      );
    }
  }

  return {
    status: 'ok',
    language: 'python',
    mode: detectVisualizationMode(source, runtime.steps),
    languageNote: LANGUAGE_NOTES.python,
    sourceLines: rawLines,
    steps: runtime.steps,
    truncatedByStepLimit: runtime.truncated,
  };
}

function resolvePythonIterable(
  iterExpr: string,
  ctx: EvalContext,
  runtime: TracerRuntime
): Array<RuntimeVal | [number, RuntimeVal]> {
  const rangeMatch = iterExpr.match(/^range\s*\((.*)\)$/);
  if (rangeMatch) {
    const args = splitTopLevelCommas(rangeMatch[1]).map((a) =>
      Number(evaluateSafeExpression(a, ctx))
    );
    let start = 0;
    let stop = 0;
    let step = 1;
    if (args.length === 1) {
      stop = args[0];
    } else if (args.length === 2) {
      [start, stop] = args;
    } else if (args.length === 3) {
      [start, stop, step] = args;
    }
    if (step === 0) throw new Error('range() step argument must not be zero');
    const out: RuntimeVal[] = [];
    for (let v = start; step > 0 ? v < stop : v > stop; v += step) {
      out.push(v);
      if (out.length > 40) break;
    }
    return out;
  }

  const enumMatch = iterExpr.match(/^enumerate\s*\((.+)\)$/);
  if (enumMatch) {
    const inner = evaluateSafeExpression(enumMatch[1], ctx);
    if (inner && typeof inner === 'object' && inner.kind === 'array-ref') {
      const arr = runtime.heap.get(inner.refId)?.arrayValues ?? [];
      return arr.map((v, idx) => [idx, v]);
    }
  }

  const val = evaluateSafeExpression(iterExpr, ctx);
  if (typeof val === 'string') {
    return val.split('');
  }
  if (val && typeof val === 'object' && val.kind === 'array-ref') {
    return runtime.heap.get(val.refId)?.arrayValues ?? [];
  }
  throw new Error(`Unsupported iterable "${iterExpr}"`);
}

/* -------------------------------------------------------------------------- */
/* C-FAMILY (JAVA, C, C++, JAVASCRIPT) BRACE TRACER                           */
/* -------------------------------------------------------------------------- */

type CStmt =
  | { kind: 'simple'; lineNumber: number; text: string }
  | {
      kind: 'if';
      lineNumber: number;
      branches: Array<{ condition: string | null; lineNumber: number; body: CStmt[] }>;
    }
  | { kind: 'while'; lineNumber: number; condition: string; body: CStmt[] }
  | {
      kind: 'for';
      lineNumber: number;
      init: string;
      condition: string;
      update: string;
      body: CStmt[];
    }
  | {
      kind: 'foreach';
      lineNumber: number;
      varName: string;
      varType: string;
      iterable: string;
      body: CStmt[];
    };

interface CFuncDef {
  name: string;
  kind: CallFrameKind;
  params: Array<{ name: string; typeLabel: string }>;
  body: CStmt[];
}

interface CharWithLine {
  ch: string;
  line: number;
}

function stripCommentsPreserveLines(source: string): CharWithLine[] {
  const out: CharWithLine[] = [];
  let line = 1;
  let quote: string | null = null;
  let i = 0;

  while (i < source.length) {
    const ch = source[i];
    if (ch === '\n') {
      out.push({ ch: '\n', line });
      line += 1;
      i += 1;
      continue;
    }

    if (quote) {
      out.push({ ch, line });
      if (ch === quote && source[i - 1] !== '\\') quote = null;
      i += 1;
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      out.push({ ch, line });
      i += 1;
      continue;
    }

    // Single-line //
    if (ch === '/' && source[i + 1] === '/') {
      while (i < source.length && source[i] !== '\n') i += 1;
      continue;
    }

    // Block /* ... */
    if (ch === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') line += 1;
        i += 1;
      }
      i += 2;
      continue;
    }

    out.push({ ch, line });
    i += 1;
  }

  return out;
}

function parseCStatements(chars: CharWithLine[]): CStmt[] {
  const stmts: CStmt[] = [];
  let i = 0;

  const skipWs = () => {
    while (i < chars.length && /\s/.test(chars[i].ch)) i += 1;
  };

  const readBalanced = (openCh: string, closeCh: string): string => {
    skipWs();
    if (chars[i]?.ch !== openCh) throw new Error(`Expected "${openCh}"`);
    i += 1;
    let depth = 1;
    let text = '';
    let quote: string | null = null;
    while (i < chars.length && depth > 0) {
      const c = chars[i].ch;
      if (quote) {
        text += c;
        if (c === quote && chars[i - 1]?.ch !== '\\') quote = null;
      } else {
        if (c === '"' || c === "'") quote = c;
        else if (c === openCh) depth += 1;
        else if (c === closeCh) depth -= 1;
        if (depth > 0) text += c;
      }
      i += 1;
    }
    return text.trim();
  };

  const readBraceBlock = (): CStmt[] => {
    skipWs();
    if (chars[i]?.ch === '{') {
      i += 1;
      const start = i;
      let depth = 1;
      let quote: string | null = null;
      while (i < chars.length && depth > 0) {
        const c = chars[i].ch;
        if (quote) {
          if (c === quote && chars[i - 1]?.ch !== '\\') quote = null;
        } else {
          if (c === '"' || c === "'") quote = c;
          else if (c === '{') depth += 1;
          else if (c === '}') depth -= 1;
        }
        i += 1;
      }
      return parseCStatements(chars.slice(start, i - 1));
    }
    // Single-statement block without braces
    const single = readSimpleText();
    return single ? [{ kind: 'simple', lineNumber: single.line, text: single.text }] : [];
  };

  const readSimpleText = (): { text: string; line: number } | null => {
    skipWs();
    if (i >= chars.length) return null;
    const startLine = chars[i].line;
    let text = '';
    let quote: string | null = null;
    let braceDepth = 0;

    while (i < chars.length) {
      const c = chars[i].ch;
      if (quote) {
        text += c;
        if (c === quote && chars[i - 1]?.ch !== '\\') quote = null;
        i += 1;
        continue;
      }
      if (c === '"' || c === "'") {
        quote = c;
        text += c;
        i += 1;
        continue;
      }
      if (c === '{') braceDepth += 1;
      if (c === '}') {
        if (braceDepth === 0) break;
        braceDepth -= 1;
      }
      if (c === ';' && braceDepth === 0) {
        i += 1;
        break;
      }
      text += c;
      i += 1;
    }

    const trimmed = text.trim();
    return trimmed ? { text: trimmed, line: startLine } : null;
  };

  const peekWord = (): string => {
    let k = i;
    while (k < chars.length && /\s/.test(chars[k].ch)) k += 1;
    let word = '';
    while (k < chars.length && /[a-zA-Z0-9_]/.test(chars[k].ch)) {
      word += chars[k].ch;
      k += 1;
    }
    return word;
  };

  while (i < chars.length) {
    skipWs();
    if (i >= chars.length) break;

    if (chars[i].ch === ';') {
      i += 1;
      continue;
    }

    // Skip #include directives
    if (chars[i].ch === '#') {
      while (i < chars.length && chars[i].ch !== '\n') i += 1;
      continue;
    }

    const startLine = chars[i].line;
    const kw = peekWord();

    if (kw === 'if') {
      i += 2;
      const branches: Array<{ condition: string | null; lineNumber: number; body: CStmt[] }> = [];
      const cond = readBalanced('(', ')');
      const body = readBraceBlock();
      branches.push({ condition: cond, lineNumber: startLine, body });

      while (true) {
        skipWs();
        if (peekWord() !== 'else') break;
        const elseLine = chars[i].line;
        i += 4;
        skipWs();
        if (peekWord() === 'if') {
          i += 2;
          const nextCond = readBalanced('(', ')');
          const nextBody = readBraceBlock();
          branches.push({ condition: nextCond, lineNumber: elseLine, body: nextBody });
        } else {
          const elseBody = readBraceBlock();
          branches.push({ condition: null, lineNumber: elseLine, body: elseBody });
          break;
        }
      }
      stmts.push({ kind: 'if', lineNumber: startLine, branches });
      continue;
    }

    if (kw === 'while') {
      i += 5;
      const cond = readBalanced('(', ')');
      const body = readBraceBlock();
      stmts.push({ kind: 'while', lineNumber: startLine, condition: cond, body });
      continue;
    }

    if (kw === 'for') {
      i += 3;
      const header = readBalanced('(', ')');
      const body = readBraceBlock();

      // Check for-each: int n : nums OR const x of nums
      const javaForeach = header.match(/^(?:int|long|double|String|char|var|let|const)\s+([a-zA-Z_$]\w*)\s*(?::|of)\s*(.+)$/);
      if (javaForeach) {
        stmts.push({
          kind: 'foreach',
          lineNumber: startLine,
          varName: javaForeach[1],
          varType: 'auto',
          iterable: javaForeach[2].trim(),
          body,
        });
      } else {
        const parts = header.split(';').map((s) => s.trim());
        stmts.push({
          kind: 'for',
          lineNumber: startLine,
          init: parts[0] ?? '',
          condition: parts[1] ?? 'true',
          update: parts[2] ?? '',
          body,
        });
      }
      continue;
    }

    const simple = readSimpleText();
    if (simple) {
      stmts.push({ kind: 'simple', lineNumber: simple.line, text: simple.text });
    }
  }

  return stmts;
}

function extractCFamilyFunctions(
  chars: CharWithLine[],
  language: SupportedLanguage
): { functions: Map<string, CFuncDef>; topLevelBody: CStmt[]; entryName: string } {
  const functions = new Map<string, CFuncDef>();
  let workingChars = chars;

  // Unwrap Java class Main { ... }
  if (language === 'java') {
    const raw = chars.map((c) => c.ch).join('');
    const classMatch = raw.match(/\bclass\s+[A-Za-z_]\w*\s*\{/);
    if (classMatch && classMatch.index !== undefined) {
      const openIdx = raw.indexOf('{', classMatch.index);
      let depth = 1;
      let endIdx = openIdx + 1;
      while (endIdx < raw.length && depth > 0) {
        if (raw[endIdx] === '{') depth += 1;
        else if (raw[endIdx] === '}') depth -= 1;
        endIdx += 1;
      }
      workingChars = chars.slice(openIdx + 1, endIdx - 1);
    }
  }

  const remainingChars: CharWithLine[] = [];
  let i = 0;

  while (i < workingChars.length) {
    // Skip whitespace & directives
    if (workingChars[i].ch === '#') {
      while (i < workingChars.length && workingChars[i].ch !== '\n') i += 1;
      continue;
    }

    // Look ahead from current position for a function definition signature: ... name(...) { ... }
    const sliceStr = workingChars.slice(i, i + 160).map((c) => c.ch).join('');
    const fnSigMatch = sliceStr.match(
      /^\s*((?:(?:public|private|protected|static|final|inline|const|function)\s+)*[a-zA-Z_][\w<>[\]*&\s]*?)\s+([a-zA-Z_$]\w*)\s*\(([^)]*)\)\s*\{/
    );
    const jsFnMatch =
      language === 'javascript'
        ? sliceStr.match(/^\s*function\s+([a-zA-Z_$]\w*)\s*\(([^)]*)\)\s*\{/)
        : null;

    if (jsFnMatch) {
      const fnName = jsFnMatch[1];
      const rawParams = jsFnMatch[2];
      const bracePos = sliceStr.indexOf('{');
      let cursor = i + bracePos + 1;
      let depth = 1;
      let quote: string | null = null;
      const bodyStart = cursor;
      while (cursor < workingChars.length && depth > 0) {
        const ch = workingChars[cursor].ch;
        if (quote) {
          if (ch === quote && workingChars[cursor - 1]?.ch !== '\\') quote = null;
        } else {
          if (ch === '"' || ch === "'") quote = ch;
          else if (ch === '{') depth += 1;
          else if (ch === '}') depth -= 1;
        }
        cursor += 1;
      }
      const params = rawParams
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => ({ name: p.replace(/^.*\s+/, ''), typeLabel: 'any' }));
      functions.set(fnName, {
        name: fnName,
        kind: 'function',
        params,
        body: parseCStatements(workingChars.slice(bodyStart, cursor - 1)),
      });
      i = cursor;
      continue;
    }

    if (fnSigMatch && !/^(if|for|while|switch)\b/.test(fnSigMatch[1].trim())) {
      const modifiers = fnSigMatch[1].trim();
      const fnName = fnSigMatch[2];
      const rawParams = fnSigMatch[3];
      const bracePos = sliceStr.indexOf('{');
      let cursor = i + bracePos + 1;
      let depth = 1;
      let quote: string | null = null;
      const bodyStart = cursor;
      while (cursor < workingChars.length && depth > 0) {
        const ch = workingChars[cursor].ch;
        if (quote) {
          if (ch === quote && workingChars[cursor - 1]?.ch !== '\\') quote = null;
        } else {
          if (ch === '"' || ch === "'") quote = ch;
          else if (ch === '{') depth += 1;
          else if (ch === '}') depth -= 1;
        }
        cursor += 1;
      }

      const params = rawParams
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => {
          const parts = p.replace(/\[\]/g, '[] ').trim().split(/\s+/);
          const pName = parts[parts.length - 1].replace(/^[*&]+/, '');
          const pType = parts.slice(0, -1).join(' ') || 'auto';
          return { name: pName, typeLabel: pType };
        });

      const kind: CallFrameKind =
        fnName === 'main'
          ? 'entry'
          : modifiers.includes('static')
            ? 'static'
            : 'method';

      functions.set(fnName, {
        name: fnName,
        kind,
        params,
        body: parseCStatements(workingChars.slice(bodyStart, cursor - 1)),
      });
      i = cursor;
      continue;
    }

    remainingChars.push(workingChars[i]);
    i += 1;
  }

  const filteredRemaining = remainingChars.filter((c, idx) => {
    const ch = c.ch;
    if (ch === ';') return true;
    const prev = remainingChars[idx - 1]?.ch ?? '';
    return !(ch === '\n' && prev === '\n');
  });

  const cleanTop = filteredRemaining.filter((c) => {
    const lineText = filteredRemaining
      .filter((x) => x.line === c.line)
      .map((x) => x.ch)
      .join('')
      .trim();
    return !lineText.startsWith('using namespace ');
  });

  const entryName =
    language === 'javascript'
      ? '<global>'
      : functions.has('main')
        ? 'main'
        : '<entry>';

  return {
    functions,
    topLevelBody: parseCStatements(cleanTop),
    entryName,
  };
}

export function traceCFamilyCode(
  language: SupportedLanguage,
  source: string
): ExecutionTraceResult {
  const rawLines = source.split('\n');

  if (/\b(async|await|setTimeout|Promise|fetch)\b/.test(source)) {
    return unsupportedResult(
      language,
      rawLines,
      'Asynchronous event-loop callbacks (async/await/setTimeout) require runtime scheduling beyond the synchronous trace sandbox.',
      ['variables & arrays', 'if / else branching', 'for / while loops', 'functions, recursion & pointers']
    );
  }

  const chars = stripCommentsPreserveLines(source);
  const { functions, topLevelBody, entryName } = extractCFamilyFunctions(chars, language);
  const runtime = new TracerRuntime(language, rawLines);

  const makeEvalCtx = (lineNumber: number): EvalContext => ({
    language,
    lineNumber,
    getVar: runtime.getVar,
    getPointerTarget: (name) => {
      const v = runtime.getVar(name);
      return v && typeof v === 'object' && v.kind === 'pointer' ? v.targetName : undefined;
    },
    heap: runtime.heap,
    allocArray: runtime.allocArray,
    invokeFunction: (name, args, callLine, callKindOverride) => {
      const fn = functions.get(name);
      if (!fn) {
        throw new Error(`Function "${name}" is not defined in this trace`);
      }

      const isRecursive = runtime.frames.some((f) => f.name === name);
      const kind: CallFrameKind = callKindOverride ?? (isRecursive ? 'recursive' : fn.kind);
      const parentRec = runtime.recursionNodes.findLast((n) => n.status === 'active');
      const recNodeId = `rec-${runtime.nextFrameId}`;

      if (isRecursive || functions.size > 1) {
        runtime.recursionNodes.push({
          id: recNodeId,
          callLabel: `${name}(${args.map((a) => formatRuntimeValue(a, runtime.heap)).join(', ')})`,
          parentId: parentRec?.id,
          status: 'active',
        });
      }

      const frame: ScopeFrame = {
        id: `frame-${runtime.nextFrameId++}`,
        name,
        kind,
        params: fn.params.map((p, idx) => ({ name: p.name, value: args[idx] ?? null })),
        locals: new Map(),
        depth: runtime.frames.length,
      };
      fn.params.forEach((p, idx) => {
        const val = args[idx] ?? null;
        frame.locals.set(p.name, { value: val, typeLabel: p.typeLabel });
      });

      const caller = runtime.currentFrame()?.name ?? 'runtime';
      runtime.frames.push(frame);
      runtime.recordStep(
        callLine,
        `${kind === 'static' ? 'Static method' : kind === 'recursive' ? 'Recursive' : 'Function'} call`,
        `${caller}() calls ${name}(${args.map((a) => formatRuntimeValue(a, runtime.heap)).join(', ')}) — pushing a new frame onto the call stack.`
      );

      let retVal: RuntimeVal = null;
      try {
        executeStmts(fn.body);
      } catch (sig) {
        if (sig instanceof ReturnSignal) {
          retVal = sig.value;
        } else {
          runtime.frames.pop();
          throw sig;
        }
      }

      frame.returnValue = retVal;
      const recEntry = runtime.recursionNodes.find((n) => n.id === recNodeId);
      if (recEntry) {
        recEntry.status = 'returned';
        recEntry.returnValue = formatRuntimeValue(retVal, runtime.heap);
      }

      runtime.recordStep(
        callLine,
        'Return to caller',
        `${name}() returns ${formatRuntimeValue(retVal, runtime.heap)} and pops its frame back to ${caller}().`
      );
      runtime.frames.pop();
      return retVal;
    },
  });

  function executeSimple(lineNumber: number, rawText: string): void {
    const text = rawText.trim();
    if (!text) return;
    const ctx = makeEvalCtx(lineNumber);

    if (text === 'break') {
      runtime.recordStep(lineNumber, 'Loop control', 'break exits the current loop immediately.');
      throw new BreakSignal();
    }
    if (text === 'continue') {
      runtime.recordStep(lineNumber, 'Loop control', 'continue skips to the next iteration.');
      throw new ContinueSignal();
    }

    if (text.startsWith('return')) {
      const expr = text.slice(6).trim();
      const val = expr ? evaluateSafeExpression(expr, ctx) : null;
      runtime.currentFrame().returnValue = val;
      runtime.recordStep(
        lineNumber,
        'Return statement',
        `Return ${formatRuntimeValue(val, runtime.heap)} from ${runtime.currentFrame().name}().`
      );
      throw new ReturnSignal(val);
    }

    // Print statements: System.out.println(...) / console.log(...) / printf(...) / cout << ...
    const javaPrint = text.match(/^System\.out\.print(?:ln)?\s*\((.*)\)$/);
    const jsLog = text.match(/^console\.log\s*\((.*)\)$/);
    const cPrintf = text.match(/^printf\s*\((.*)\)$/);
    if (javaPrint || jsLog || cPrintf) {
      const inner = (javaPrint ?? jsLog ?? cPrintf)![1].trim();
      const args = inner ? splitTopLevelCommas(inner) : [];
      let rendered = '';
      if (cPrintf && args.length > 0) {
        const fmt = String(evaluateSafeExpression(args[0], ctx)).replace(/\\n/g, '');
        let argIdx = 1;
        rendered = fmt.replace(/%[dfs]/g, () => {
          const val = args[argIdx] ? evaluateSafeExpression(args[argIdx++], ctx) : '';
          return formatRuntimeValue(val, runtime.heap).replace(/^"|"$/g, '');
        });
      } else {
        rendered = args
          .map((a) => formatRuntimeValue(evaluateSafeExpression(a, ctx), runtime.heap).replace(/^"|"$/g, ''))
          .join(' ');
      }
      runtime.outputLines.push(rendered);
      runtime.recordStep(lineNumber, 'Library output call', `Output printed: ${rendered}`);
      return;
    }

    if (text.startsWith('cout')) {
      const parts = text
        .split('<<')
        .slice(1)
        .map((p) => p.trim())
        .filter((p) => p !== 'endl' && p !== '"\\n"');
      const rendered = parts
        .map((p) => formatRuntimeValue(evaluateSafeExpression(p, ctx), runtime.heap).replace(/^"|"$/g, ''))
        .join('');
      runtime.outputLines.push(rendered);
      runtime.recordStep(lineNumber, 'Stream output', `cout prints: ${rendered}`);
      return;
    }

    // Dereference pointer write: *p = expr;
    const ptrWrite = text.match(/^\*\s*([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (ptrWrite) {
      const ptrVal = runtime.getVar(ptrWrite[1]);
      const rhs = evaluateSafeExpression(ptrWrite[2], ctx);
      if (ptrVal && typeof ptrVal === 'object' && ptrVal.kind === 'pointer') {
        runtime.setVar(ptrVal.targetName, rhs);
        runtime.recordStep(
          lineNumber,
          'Pointer write',
          `Dereference *${ptrWrite[1]} to update ${ptrVal.targetName} = ${formatRuntimeValue(rhs, runtime.heap)}.`
        );
        return;
      }
    }

    // Array element assignment: arr[idx] = expr
    const arrWrite = text.match(/^([a-zA-Z_$]\w*)\[(.+?)\]\s*=\s*(.+)$/);
    if (arrWrite) {
      const arrRef = runtime.getVar(arrWrite[1]);
      const idxVal = Number(evaluateSafeExpression(arrWrite[2], ctx));
      const rhsVal = evaluateSafeExpression(arrWrite[3], ctx);
      if (arrRef && typeof arrRef === 'object' && arrRef.kind === 'array-ref') {
        const arr = runtime.heap.get(arrRef.refId)?.arrayValues;
        if (!arr || idxVal < 0 || idxVal >= arr.length) {
          throw new Error(`Array index ${idxVal} out of bounds`);
        }
        arr[idxVal] = rhsVal;
        runtime.recordStep(
          lineNumber,
          'Array mutation',
          `Update ${arrWrite[1]}[${idxVal}] = ${formatRuntimeValue(rhsVal, runtime.heap)} inside heap ${arrRef.refId}.`
        );
        return;
      }
    }

    // Increment / decrement: i++, i--, ++i, --i
    const incMatch = text.match(/^([a-zA-Z_$]\w*)(\+\+|--)$|^(\+\+|--)([a-zA-Z_$]\w*)$/);
    if (incMatch) {
      const name = incMatch[1] ?? incMatch[4];
      const op = incMatch[2] ?? incMatch[3];
      const cur = runtime.getVar(name);
      if (typeof cur === 'number') {
        const nextVal = op === '++' ? cur + 1 : cur - 1;
        runtime.setVar(name, nextVal);
        runtime.recordStep(lineNumber, 'Update counter', `${name} updates from ${cur} to ${nextVal}.`);
        return;
      }
    }

    // Typed variable / array declaration: int[] a = {1, 2}; or int a = 5, b = 10; or let mid = ...;
    const declMatch = text.match(
      /^(let|const|var|byte|short|int|long|float|double|boolean|bool|char|String|int\s*\[\]|double\s*\[\]|String\s*\[\]|int\s*\*)\s+(.+)$/
    );
    if (declMatch) {
      const declType = declMatch[1].replace(/\s+/g, '');
      const clauses = splitTopLevelCommas(declMatch[2]);
      for (const clause of clauses) {
        const cArrMatch = clause.match(/^([a-zA-Z_$]\w*)\s*\[\s*\d*\s*\]\s*=\s*(.+)$/);
        if (cArrMatch) {
          const val = evaluateSafeExpression(cArrMatch[2], ctx);
          runtime.declareVar(cArrMatch[1], val, `${declType}[]`);
          runtime.recordStep(
            lineNumber,
            'Array allocation',
            `Allocate ${cArrMatch[1]} = ${formatRuntimeValue(val, runtime.heap)}.`
          );
          continue;
        }
        const eqIdx = clause.indexOf('=');
        if (eqIdx === -1) {
          const name = clause.trim();
          const defVal: RuntimeVal = declType === 'boolean' || declType === 'bool' ? false : 0;
          runtime.declareVar(name, defVal, declType);
          runtime.recordStep(lineNumber, 'Declare variable', `Declare ${declType} ${name} (uninitialized/default).`);
        } else {
          const name = clause.slice(0, eqIdx).trim().replace(/^\*/, '');
          const rhs = clause.slice(eqIdx + 1).trim();
          let val = evaluateSafeExpression(rhs, ctx);
          if (declType === 'byte' && typeof val === 'number') {
            val = wrapInt8(val);
          }
          runtime.declareVar(name, val, declType);
          runtime.recordStep(
            lineNumber,
            'Initialize variable',
            `Initialize ${declType} ${name} = ${formatRuntimeValue(val, runtime.heap, runtime.currentFrame().locals)}.`
          );
        }
      }
      return;
    }

    // Compound assignment +=, -=, *=
    const augMatch = text.match(/^([a-zA-Z_$]\w*)\s*(\+=|-=|\*=)\s*(.+)$/);
    if (augMatch) {
      const cur = runtime.getVar(augMatch[1]);
      const rhs = evaluateSafeExpression(augMatch[3], ctx);
      if (typeof cur === 'number' && typeof rhs === 'number') {
        const entry = runtime.currentFrame().locals.get(augMatch[1]);
        let nextVal =
          augMatch[2] === '+=' ? cur + rhs : augMatch[2] === '-=' ? cur - rhs : cur * rhs;
        if (entry?.typeLabel === 'byte') nextVal = wrapInt8(nextVal);
        runtime.setVar(augMatch[1], nextVal);
        runtime.recordStep(
          lineNumber,
          'Update variable',
          `Update ${augMatch[1]} to ${nextVal}${entry?.typeLabel === 'byte' ? ' (8-bit byte)' : ''}.`
        );
        return;
      }
    }

    // Plain assignment: name = expr
    const assignMatch = text.match(/^([a-zA-Z_$]\w*)\s*=\s*(.+)$/);
    if (assignMatch) {
      const rhs = evaluateSafeExpression(assignMatch[2], ctx);
      const existing = runtime.currentFrame().locals.get(assignMatch[1]);
      const finalVal =
        existing?.typeLabel === 'byte' && typeof rhs === 'number' ? wrapInt8(rhs) : rhs;
      runtime.setVar(assignMatch[1], finalVal);
      runtime.recordStep(
        lineNumber,
        'Assign variable',
        `Set ${assignMatch[1]} = ${formatRuntimeValue(finalVal, runtime.heap, runtime.currentFrame().locals)}.`
      );
      return;
    }

    // Fallback expression evaluation (e.g., standalone function call)
    evaluateSafeExpression(text, ctx);
    runtime.recordStep(lineNumber, 'Execute statement', `Executed: ${text}`);
  }

  function executeStmts(stmts: CStmt[]): void {
    for (const stmt of stmts) {
      if (stmt.kind === 'simple') {
        executeSimple(stmt.lineNumber, stmt.text);
        continue;
      }

      if (stmt.kind === 'if') {
        for (const branch of stmt.branches) {
          if (branch.condition === null) {
            runtime.recordStep(branch.lineNumber, 'Else branch', 'Previous conditions were false; entering else branch.');
            executeStmts(branch.body);
            break;
          }
          const res = isTruthy(
            evaluateSafeExpression(branch.condition, makeEvalCtx(branch.lineNumber))
          );
          runtime.recordStep(
            branch.lineNumber,
            'Condition check',
            `Evaluate if (${branch.condition}) -> ${res}.`
          );
          if (res) {
            executeStmts(branch.body);
            break;
          }
        }
        continue;
      }

      if (stmt.kind === 'while') {
        let iter = 0;
        while (true) {
          iter += 1;
          const condRes = isTruthy(
            evaluateSafeExpression(stmt.condition, makeEvalCtx(stmt.lineNumber))
          );
          runtime.recordStep(
            stmt.lineNumber,
            'Loop condition',
            `Check while (${stmt.condition}) [pass ${iter}] -> ${condRes}.`,
            { iteration: iter, condition: stmt.condition, conditionResult: condRes }
          );
          if (!condRes) break;

          try {
            executeStmts(stmt.body);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        continue;
      }

      if (stmt.kind === 'for') {
        if (stmt.init) {
          executeSimple(stmt.lineNumber, stmt.init);
        }
        let iter = 0;
        while (true) {
          iter += 1;
          const condRes = isTruthy(
            evaluateSafeExpression(stmt.condition, makeEvalCtx(stmt.lineNumber))
          );
          runtime.recordStep(
            stmt.lineNumber,
            'For-loop check',
            `Check loop condition (${stmt.condition}) [pass ${iter}] -> ${condRes}.`,
            { iteration: iter, condition: stmt.condition, conditionResult: condRes }
          );
          if (!condRes) break;

          try {
            executeStmts(stmt.body);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) {
              if (stmt.update) executeSimple(stmt.lineNumber, stmt.update);
              continue;
            }
            throw sig;
          }
          if (stmt.update) {
            executeSimple(stmt.lineNumber, stmt.update);
          }
        }
        continue;
      }

      if (stmt.kind === 'foreach') {
        const iterVal = evaluateSafeExpression(stmt.iterable, makeEvalCtx(stmt.lineNumber));
        const values =
          iterVal && typeof iterVal === 'object' && iterVal.kind === 'array-ref'
            ? runtime.heap.get(iterVal.refId)?.arrayValues ?? []
            : [];
        for (let k = 0; k < values.length; k++) {
          runtime.declareVar(stmt.varName, values[k], inferTypeLabel(values[k], language));
          runtime.recordStep(
            stmt.lineNumber,
            'For-each pass',
            `Bind loop copy ${stmt.varName} = ${formatRuntimeValue(values[k], runtime.heap)} (pass ${k + 1}/${values.length}).`,
            { iteration: k + 1, condition: `${stmt.varName} in ${stmt.iterable}`, conditionResult: true }
          );
          try {
            executeStmts(stmt.body);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
      }
    }
  }

  try {
    runtime.frames.push({
      id: `frame-${runtime.nextFrameId++}`,
      name: entryName,
      kind: 'entry',
      params: [],
      locals: new Map(),
      depth: 0,
    });

    if (language === 'javascript') {
      executeStmts(topLevelBody);
    } else if (functions.has('main')) {
      const mainFn = functions.get('main')!;
      runtime.recordStep(
        1,
        'Program entry',
        `${LANGUAGE_NOTES[language].displayName} runtime enters at main().`
      );
      try {
        executeStmts(mainFn.body);
      } catch (sig) {
        if (!(sig instanceof ReturnSignal)) throw sig;
      }
    } else if (topLevelBody.length > 0) {
      executeStmts(topLevelBody);
    } else {
      return unsupportedResult(
        language,
        rawLines,
        `No main() entry point or top-level statements found for ${LANGUAGE_NOTES[language].displayName}.`
      );
    }
  } catch (err) {
    if (!(err instanceof Error && err.message === '__STEP_LIMIT__')) {
      return unsupportedResult(
        language,
        rawLines,
        err instanceof Error ? err.message : 'Unsupported construct in trace.'
      );
    }
  }

  if (runtime.steps.length === 0) {
    return unsupportedResult(
      language,
      rawLines,
      'No executable statements could be traced in this snippet.'
    );
  }

  return {
    status: 'ok',
    language,
    mode: detectVisualizationMode(source, runtime.steps),
    languageNote: LANGUAGE_NOTES[language],
    sourceLines: rawLines,
    steps: runtime.steps,
    truncatedByStepLimit: runtime.truncated,
  };
}

function unsupportedResult(
  language: SupportedLanguage,
  sourceLines: string[],
  reason: string,
  supportedConstructs = [
    'Variables, primitive arithmetic & casts',
    '1D Arrays & index pointer tracking',
    'if / else if / else branching',
    'for / for-each / while loops',
    'Functions, helper methods & recursion',
  ]
): ExecutionTraceResult {
  return {
    status: 'unsupported',
    language,
    mode: 'Method Call Visualizer',
    languageNote: LANGUAGE_NOTES[language],
    sourceLines,
    steps: [],
    unsupportedReason: reason,
    supportedConstructs,
  };
}
