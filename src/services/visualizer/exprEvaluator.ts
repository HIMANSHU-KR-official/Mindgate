import type { SupportedLanguage } from '../../types/visualizer';
import {
  formatRuntimeValue,
  isTruthy,
  wrapInt8,
  type HeapStoreItem,
  type RuntimeVal,
} from './traceShared';

export type FunctionInvoker = (
  name: string,
  args: RuntimeVal[],
  lineNumber: number,
  callKindOverride?: 'method' | 'static' | 'constructor' | 'library'
) => RuntimeVal;

export interface EvalContext {
  language: SupportedLanguage;
  lineNumber: number;
  getVar: (name: string) => RuntimeVal | undefined;
  getPointerTarget: (name: string) => string | undefined;
  heap: Map<string, HeapStoreItem>;
  allocArray: (values: RuntimeVal[], elementType: string, label?: string) => RuntimeVal;
  invokeFunction: FunctionInvoker;
}

type TokenKind =
  | 'num'
  | 'str'
  | 'bool'
  | 'null'
  | 'id'
  | 'op'
  | 'punc'
  | 'eof';

interface Token {
  kind: TokenKind;
  value: string;
}

const MULTI_OPS = [
  '===',
  '!==',
  '==',
  '!=',
  '<=',
  '>=',
  '&&',
  '||',
  '//',
  '++',
  '--',
  '->',
];

export function tokenizeExpression(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    // String literals "..." or '...'
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let str = '';
      i += 1;
      while (i < input.length && input[i] !== quote) {
        if (input[i] === '\\' && i + 1 < input.length) {
          str += input[i + 1];
          i += 2;
        } else {
          str += input[i];
          i += 1;
        }
      }
      i += 1; // closing quote
      tokens.push({ kind: 'str', value: str });
      continue;
    }

    // Numbers (including 1_000L, 3.5f)
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(input[i + 1] ?? ''))) {
      let numStr = '';
      while (i < input.length && /[0-9._]/.test(input[i])) {
        if (input[i] !== '_') numStr += input[i];
        i += 1;
      }
      if (i < input.length && /[lLfFdD]/.test(input[i])) {
        i += 1;
      }
      tokens.push({ kind: 'num', value: numStr });
      continue;
    }

    // Identifiers / keywords
    if (/[a-zA-Z_$]/.test(ch)) {
      let id = '';
      while (i < input.length && /[a-zA-Z0-9_$]/.test(input[i])) {
        id += input[i];
        i += 1;
      }
      if (id === 'true' || id === 'True') {
        tokens.push({ kind: 'bool', value: 'true' });
      } else if (id === 'false' || id === 'False') {
        tokens.push({ kind: 'bool', value: 'false' });
      } else if (id === 'null' || id === 'None' || id === 'nullptr') {
        tokens.push({ kind: 'null', value: 'null' });
      } else if (id === 'and' || id === 'or' || id === 'not') {
        tokens.push({ kind: 'op', value: id });
      } else {
        tokens.push({ kind: 'id', value: id });
      }
      continue;
    }

    const three = input.slice(i, i + 3);
    if (MULTI_OPS.includes(three)) {
      tokens.push({ kind: 'op', value: three });
      i += 3;
      continue;
    }

    const two = input.slice(i, i + 2);
    if (MULTI_OPS.includes(two)) {
      tokens.push({ kind: 'op', value: two });
      i += 2;
      continue;
    }

    if ('+-*/%<>!&|?:'.includes(ch)) {
      tokens.push({ kind: 'op', value: ch });
      i += 1;
      continue;
    }

    if ('()[]{},.'.includes(ch)) {
      tokens.push({ kind: 'punc', value: ch });
      i += 1;
      continue;
    }

    throw new Error(`Unsupported expression character "${ch}"`);
  }

  tokens.push({ kind: 'eof', value: '' });
  return tokens;
}

class ExprParser {
  private pos = 0;
  private tokens: Token[];
  private ctx: EvalContext;

  constructor(tokens: Token[], ctx: EvalContext) {
    this.tokens = tokens;
    this.ctx = ctx;
  }

  private peek(offset = 0): Token {
    return this.tokens[this.pos + offset] ?? { kind: 'eof', value: '' };
  }

  private consume(): Token {
    const tok = this.peek();
    this.pos += 1;
    return tok;
  }

  private match(kind: TokenKind, value?: string): boolean {
    const tok = this.peek();
    if (tok.kind !== kind) return false;
    if (value !== undefined && tok.value !== value) return false;
    this.pos += 1;
    return true;
  }

  parse(): RuntimeVal {
    const result = this.parseTernary();
    if (this.peek().kind !== 'eof') {
      throw new Error(`Unexpected token "${this.peek().value}"`);
    }
    return result;
  }

  private parseTernary(): RuntimeVal {
    const cond = this.parseOr();
    if (this.match('op', '?')) {
      const whenTrue = this.parseTernary();
      if (!this.match('op', ':')) {
        throw new Error('Expected ":" in ternary expression');
      }
      const whenFalse = this.parseTernary();
      return isTruthy(cond) ? whenTrue : whenFalse;
    }
    return cond;
  }

  private parseOr(): RuntimeVal {
    let left = this.parseAnd();
    while (this.match('op', '||') || this.match('op', 'or')) {
      const right = this.parseAnd();
      left = isTruthy(left) || isTruthy(right);
    }
    return left;
  }

  private parseAnd(): RuntimeVal {
    let left = this.parseEquality();
    while (this.match('op', '&&') || this.match('op', 'and')) {
      const right = this.parseEquality();
      left = isTruthy(left) && isTruthy(right);
    }
    return left;
  }

  private parseEquality(): RuntimeVal {
    let left = this.parseComparison();
    while (
      this.peek().kind === 'op' &&
      ['==', '===', '!=', '!=='].includes(this.peek().value)
    ) {
      const op = this.consume().value;
      const right = this.parseComparison();
      const equal = left === right;
      left = op === '==' || op === '===' ? equal : !equal;
    }
    return left;
  }

  private parseComparison(): RuntimeVal {
    let left = this.parseAdditive();
    while (
      this.peek().kind === 'op' &&
      ['<', '<=', '>', '>='].includes(this.peek().value)
    ) {
      const op = this.consume().value;
      const right = this.parseAdditive();
      if (typeof left !== 'number' || typeof right !== 'number') {
        throw new Error(`Cannot compare non-numeric values with ${op}`);
      }
      if (op === '<') left = left < right;
      else if (op === '<=') left = left <= right;
      else if (op === '>') left = left > right;
      else left = left >= right;
    }
    return left;
  }

  private parseAdditive(): RuntimeVal {
    let left = this.parseMultiplicative();
    while (
      this.peek().kind === 'op' &&
      (this.peek().value === '+' || this.peek().value === '-')
    ) {
      const op = this.consume().value;
      const right = this.parseMultiplicative();
      if (op === '+') {
        if (typeof left === 'string' || typeof right === 'string') {
          const lStr =
            typeof left === 'string'
              ? left
              : formatRuntimeValue(left, this.ctx.heap).replace(/^"|"$/g, '');
          const rStr =
            typeof right === 'string'
              ? right
              : formatRuntimeValue(right, this.ctx.heap).replace(/^"|"$/g, '');
          left = lStr + rStr;
        } else if (typeof left === 'number' && typeof right === 'number') {
          left = left + right;
        } else {
          throw new Error('Unsupported operands for +');
        }
      } else {
        if (typeof left === 'number' && typeof right === 'number') {
          left = left - right;
        } else {
          throw new Error('Unsupported operands for -');
        }
      }
    }
    return left;
  }

  private parseMultiplicative(): RuntimeVal {
    let left = this.parseUnary();
    while (
      this.peek().kind === 'op' &&
      ['*', '/', '//', '%'].includes(this.peek().value)
    ) {
      const op = this.consume().value;
      const right = this.parseUnary();
      if (typeof left !== 'number' || typeof right !== 'number') {
        throw new Error(`Unsupported operands for ${op}`);
      }
      if (op === '*') left = left * right;
      else if (op === '%') left = left % right;
      else if (op === '//') left = Math.floor(left / right);
      else {
        if (right === 0) throw new Error('Division by zero');
        if (
          (this.ctx.language === 'java' ||
            this.ctx.language === 'c' ||
            this.ctx.language === 'cpp') &&
          Number.isInteger(left) &&
          Number.isInteger(right)
        ) {
          left = Math.trunc(left / right);
        } else {
          left = left / right;
        }
      }
    }
    return left;
  }

  private parseUnary(): RuntimeVal {
    // Cast syntax: (int) x, (byte) x, (double) x
    if (
      this.peek().kind === 'punc' &&
      this.peek().value === '(' &&
      this.peek(1).kind === 'id' &&
      ['int', 'byte', 'double', 'float', 'long', 'short'].includes(this.peek(1).value) &&
      this.peek(2).kind === 'punc' &&
      this.peek(2).value === ')'
    ) {
      this.consume(); // (
      const castType = this.consume().value;
      this.consume(); // )
      const val = this.parseUnary();
      if (typeof val === 'number') {
        if (castType === 'byte') return wrapInt8(val);
        if (castType === 'int' || castType === 'long' || castType === 'short') {
          return Math.trunc(val);
        }
        return val;
      }
      if (typeof val === 'string' && val.length === 1) {
        return val.charCodeAt(0);
      }
      return val;
    }

    if (this.match('op', '-')) {
      const v = this.parseUnary();
      if (typeof v !== 'number') throw new Error('Unary - requires a number');
      return -v;
    }

    if (this.match('op', '!') || this.match('op', 'not')) {
      return !isTruthy(this.parseUnary());
    }

    if (this.match('op', '&')) {
      const target = this.consume();
      if (target.kind !== 'id') throw new Error('Address-of (&) requires a variable name');
      return { kind: 'pointer', targetName: target.value };
    }

    if (this.match('op', '*')) {
      const ptrTok = this.parseUnary();
      if (ptrTok && typeof ptrTok === 'object' && ptrTok.kind === 'pointer') {
        const deref = this.ctx.getVar(ptrTok.targetName);
        if (deref === undefined) throw new Error(`Undefined pointer target ${ptrTok.targetName}`);
        return deref;
      }
      throw new Error('Cannot dereference non-pointer value');
    }

    return this.parsePostfix();
  }

  private parsePostfix(): RuntimeVal {
    let val = this.parsePrimary();

    while (true) {
      if (this.match('punc', '[')) {
        const indexVal = this.parseTernary();
        if (!this.match('punc', ']')) throw new Error('Expected "]"');
        if (typeof indexVal !== 'number') {
          throw new Error('Array/string index must be numeric');
        }
        if (typeof val === 'string') {
          if (indexVal < 0 || indexVal >= val.length) {
            throw new Error(`String index ${indexVal} out of bounds`);
          }
          val = val[indexVal];
        } else if (val && typeof val === 'object' && val.kind === 'array-ref') {
          const arr = this.ctx.heap.get(val.refId)?.arrayValues;
          if (!arr) throw new Error('Missing array reference');
          const resolvedIdx =
            this.ctx.language === 'python' && indexVal < 0
              ? arr.length + indexVal
              : indexVal;
          if (resolvedIdx < 0 || resolvedIdx >= arr.length) {
            throw new Error(`Index ${indexVal} out of bounds (length ${arr.length})`);
          }
          val = arr[resolvedIdx];
        } else {
          throw new Error('Indexing is only supported on arrays and strings');
        }
        continue;
      }

      if (this.match('punc', '.')) {
        const propTok = this.consume();
        if (propTok.kind !== 'id') throw new Error('Expected property name');

        // Method call like Math.floor(...) or Arrays.copyOf(...) or obj.method(...)
        if (this.match('punc', '(')) {
          const args = this.parseArgList();
          val = this.invokeDottedCall(val, propTok.value, args);
        } else if (propTok.value === 'length') {
          if (typeof val === 'string') val = val.length;
          else if (val && typeof val === 'object' && val.kind === 'array-ref') {
            val = this.ctx.heap.get(val.refId)?.arrayValues?.length ?? 0;
          } else {
            throw new Error('.length not available on this value');
          }
        } else if (
          val &&
          typeof val === 'object' &&
          val.kind === 'object-ref'
        ) {
          const fields = this.ctx.heap.get(val.refId)?.fields;
          val = fields?.[propTok.value] ?? null;
        } else {
          throw new Error(`Unsupported property ".${propTok.value}"`);
        }
        continue;
      }

      break;
    }

    return val;
  }

  private invokeDottedCall(
    target: RuntimeVal,
    methodName: string,
    args: RuntimeVal[]
  ): RuntimeVal {
    if (typeof target === 'string' && target.startsWith('__ns:')) {
      const ns = target.slice(5);
      if (ns === 'Math') {
        const n = Number(args[0] ?? 0);
        if (methodName === 'floor') return Math.floor(n);
        if (methodName === 'ceil') return Math.ceil(n);
        if (methodName === 'abs') return Math.abs(n);
        if (methodName === 'max') return Math.max(...args.map(Number));
        if (methodName === 'min') return Math.min(...args.map(Number));
      }
      if (ns === 'Arrays') {
        if (methodName === 'copyOf' && args[0] && typeof args[0] === 'object' && args[0].kind === 'array-ref') {
          const src = this.ctx.heap.get(args[0].refId)?.arrayValues ?? [];
          const newLen = Number(args[1] ?? src.length);
          const copied: RuntimeVal[] = Array.from({ length: newLen }, (_, i) =>
            i < src.length ? src[i] : 0
          );
          return this.ctx.allocArray(copied, 'int', 'Arrays.copyOf');
        }
        if (methodName === 'toString' && args[0] && typeof args[0] === 'object' && args[0].kind === 'array-ref') {
          const src = this.ctx.heap.get(args[0].refId)?.arrayValues ?? [];
          return `[${src.join(', ')}]`;
        }
        if (methodName === 'binarySearch' && args[0] && typeof args[0] === 'object' && args[0].kind === 'array-ref') {
          const src = (this.ctx.heap.get(args[0].refId)?.arrayValues ?? []).map(Number);
          const key = Number(args[1]);
          let low = 0;
          let high = src.length - 1;
          while (low <= high) {
            const mid = low + Math.floor((high - low) / 2);
            if (src[mid] === key) return mid;
            if (src[mid] < key) low = mid + 1;
            else high = mid - 1;
          }
          return -(low) - 1;
        }
      }
    }

    if (typeof target === 'string' && methodName === 'length') {
      return target.length;
    }

    if (typeof target === 'string' && methodName === 'equals') {
      return target === args[0];
    }

    if (target && typeof target === 'object' && target.kind === 'array-ref') {
      const arr = this.ctx.heap.get(target.refId)?.arrayValues;
      if (arr && methodName === 'push') {
        arr.push(...args);
        return arr.length;
      }
      if (arr && methodName === 'append') {
        arr.push(args[0] ?? null);
        return null;
      }
      if (arr && methodName === 'pop') {
        return arr.pop() ?? null;
      }
    }

    throw new Error(`Unsupported method call ".${methodName}()"`);
  }

  private parseArgList(): RuntimeVal[] {
    const args: RuntimeVal[] = [];
    if (this.match('punc', ')')) return args;
    do {
      args.push(this.parseTernary());
    } while (this.match('punc', ','));
    if (!this.match('punc', ')')) {
      throw new Error('Expected ")" after arguments');
    }
    return args;
  }

  private parsePrimary(): RuntimeVal {
    const tok = this.peek();

    if (tok.kind === 'num') {
      this.consume();
      return Number(tok.value);
    }
    if (tok.kind === 'str') {
      this.consume();
      return tok.value;
    }
    if (tok.kind === 'bool') {
      this.consume();
      return tok.value === 'true';
    }
    if (tok.kind === 'null') {
      this.consume();
      return null;
    }

    // Parenthesized sub-expression
    if (this.match('punc', '(')) {
      const inner = this.parseTernary();
      if (!this.match('punc', ')')) throw new Error('Expected ")"');
      return inner;
    }

    // Array literal [...]
    if (this.match('punc', '[')) {
      const items: RuntimeVal[] = [];
      if (!this.match('punc', ']')) {
        do {
          items.push(this.parseTernary());
        } while (this.match('punc', ','));
        if (!this.match('punc', ']')) throw new Error('Expected "]"');
      }
      return this.ctx.allocArray(items, 'auto');
    }

    // Brace array literal {...} in Java/C/C++
    if (this.match('punc', '{')) {
      const items: RuntimeVal[] = [];
      if (!this.match('punc', '}')) {
        do {
          items.push(this.parseTernary());
        } while (this.match('punc', ','));
        if (!this.match('punc', '}')) throw new Error('Expected "}"');
      }
      return this.ctx.allocArray(items, 'int');
    }

    if (tok.kind === 'id') {
      this.consume();

      // Java new int[]{...} or new int[size]
      if (tok.value === 'new') {
        const typeTok = this.consume();
        if (typeTok.kind !== 'id') throw new Error('Expected type after new');
        if (this.match('punc', '[')) {
          if (this.match('punc', ']')) {
            if (!this.match('punc', '{')) {
              throw new Error('Expected "{" initializer after new type[]');
            }
            const items: RuntimeVal[] = [];
            if (!this.match('punc', '}')) {
              do {
                items.push(this.parseTernary());
              } while (this.match('punc', ','));
              if (!this.match('punc', '}')) throw new Error('Expected "}"');
            }
            return this.ctx.allocArray(items, typeTok.value, `new ${typeTok.value}[]`);
          }
          const sizeVal = this.parseTernary();
          if (!this.match('punc', ']')) throw new Error('Expected "]"');
          const size = Math.max(0, Math.min(32, Number(sizeVal)));
          const defaultVal: RuntimeVal =
            typeTok.value === 'String' ? null : typeTok.value === 'boolean' ? false : 0;
          const items = Array.from({ length: size }, () => defaultVal);
          return this.ctx.allocArray(items, typeTok.value, `new ${typeTok.value}[${size}]`);
        }
        if (this.match('punc', '(')) {
          const args = this.parseArgList();
          if (typeTok.value === 'String') {
            return String(args[0] ?? '');
          }
          return this.ctx.invokeFunction(typeTok.value, args, this.ctx.lineNumber, 'constructor');
        }
      }

      // Function call id(...)
      if (this.match('punc', '(')) {
        const args = this.parseArgList();
        if (tok.value === 'len' && args[0] !== undefined) {
          if (typeof args[0] === 'string') return args[0].length;
          if (args[0] && typeof args[0] === 'object' && args[0].kind === 'array-ref') {
            return this.ctx.heap.get(args[0].refId)?.arrayValues?.length ?? 0;
          }
        }
        if (tok.value === 'max') return Math.max(...args.map(Number));
        if (tok.value === 'min') return Math.min(...args.map(Number));
        if (tok.value === 'abs') return Math.abs(Number(args[0] ?? 0));
        if (tok.value === 'int') return Math.trunc(Number(args[0] ?? 0));
        return this.ctx.invokeFunction(tok.value, args, this.ctx.lineNumber);
      }

      if (tok.value === 'Math' || tok.value === 'Arrays' || tok.value === 'System') {
        return `__ns:${tok.value}`;
      }

      const found = this.ctx.getVar(tok.value);
      if (found === undefined) {
        throw new Error(`Variable "${tok.value}" is not defined at line ${this.ctx.lineNumber}`);
      }
      return found;
    }

    throw new Error(`Unexpected token "${tok.value}" at line ${this.ctx.lineNumber}`);
  }
}

export function evaluateSafeExpression(expr: string, ctx: EvalContext): RuntimeVal {
  const tokens = tokenizeExpression(expr);
  const parser = new ExprParser(tokens, ctx);
  return parser.parse();
}
