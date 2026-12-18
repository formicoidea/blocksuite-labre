import { fail, type Span } from './errors.js';

// A deliberately small language. Dot is call sugar, never object access.
// No property lookup on a JS object is driven by an expression.
type Token = Span & {
  value: string;
  kind: 'string' | 'number' | 'identifier' | 'operator' | 'end';
};
export type Node = Span &
  (
    | { kind: 'literal'; value: number | boolean | string | null }
    | { kind: 'variable'; name: string }
    | {
        kind: 'call';
        name: string;
        args: Node[];
        method: boolean;
        nameStart?: number;
      }
  );
export const MAX_SOURCE = 8192;

function scan(source: string): Token[] {
  if (typeof source !== 'string') fail('syntax');
  if (source.length > MAX_SOURCE) fail('limit');
  const tokens: Token[] = [];
  const pattern =
    /\s+|"(?:[^"\\\r\n]|\\.)*"|(?:\d+\.\d+|\d+|\.\d+)(?:[eE][+-]?\d+)?|[\p{L}_][\p{L}\p{M}\d_]*|!==?|===?|<=|>=|&&|\|\||[()[\].,:?+\-*/%^!><]/uy;
  for (let start = 0; start < source.length;) {
    pattern.lastIndex = start;
    const raw = pattern.exec(source)?.[0];
    if (!raw) fail('syntax', { start, end: start + 1 });
    const end = start + raw.length;
    if (!/^\s/.test(raw)) {
      if (tokens.length >= 2048) fail('limit', { start, end });
      let kind: Token['kind'] = 'operator';
      let value = raw;
      if (raw.startsWith('"')) {
        kind = 'string';
        try {
          value = JSON.parse(raw) as string;
        } catch {
          fail('syntax', { start, end });
        }
      } else if (/^(?:[0-9]|\.\d)/.test(raw)) kind = 'number';
      else if (/^[\p{L}_]/u.test(raw)) kind = 'identifier';
      tokens.push({ value, kind, start, end });
    }
    start = end;
  }
  tokens.push({
    kind: 'end',
    value: '',
    start: source.length,
    end: source.length,
  });
  return tokens;
}

const precedence = new Map(
  [
    ['or', '||'],
    ['and', '&&'],
    ['==', '!=', '===', '!=='],
    ['<', '<=', '>', '>='],
    ['+', '-'],
    ['*', '/', '%'],
    ['^'],
  ].flatMap((ops, i) => ops.map(op => [op, i + 1] as const))
);

export function parse(source: string): Node {
  const tokens = scan(source);
  let pos = 0;
  const peek = () => tokens[pos]!;
  const take = () => tokens[pos++]!;
  const is = (value: string) =>
    peek().kind === 'operator' && peek().value === value;
  function need(value: string) {
    if (!is(value)) fail('syntax', peek());
    return take();
  }
  function sequence(close: string, depth: number): Node[] {
    const args: Node[] = [];
    if (!is(close)) {
      args.push(expression(0, depth + 1));
      while (is(',')) {
        take();
        args.push(expression(0, depth + 1));
      }
    }
    need(close);
    return args;
  }
  function call(token: Token, depth: number, receiver?: Node): Node {
    if (token.kind !== 'identifier') fail('syntax', token);
    need('(');
    const args = sequence(')', depth);
    if (receiver) args.unshift(receiver);
    return {
      kind: 'call',
      name: token.value,
      nameStart: token.start,
      start: receiver?.start ?? token.start,
      end: tokens[pos - 1]!.end,
      args,
      method: !!receiver,
    };
  }
  function primary(depth: number): Node {
    const token = take();
    const { start, end, value } = token;
    if (token.kind === 'number') {
      if (!Number.isFinite(Number(value))) fail('invalid-number', token);
      return { kind: 'literal', value: Number(value), start, end };
    }
    if (token.kind === 'string') return { kind: 'literal', value, start, end };
    if (value === '(') {
      const inner = expression(0, depth + 1);
      need(')');
      return inner;
    }
    if (value === '[') {
      const args = sequence(']', depth);
      return {
        kind: 'call',
        name: '[]',
        args,
        method: false,
        start,
        end: tokens[pos - 1]!.end,
      };
    }
    if (['-', '+', '!', 'not'].includes(value)) {
      const inner = expression(7, depth + 1);
      return {
        kind: 'call',
        name: value === 'not' ? '!' : value === '!' ? value : 'unary' + value,
        args: [inner],
        method: false,
        start,
        end: inner.end,
      };
    }
    if (token.kind !== 'identifier') fail('syntax', token);
    if (value === 'true' || value === 'false' || value === 'null')
      return {
        kind: 'literal',
        value: value === 'null' ? null : value === 'true',
        start,
        end,
      };
    if (is('(')) return call(token, depth);
    return { kind: 'variable', name: value, start, end };
  }
  function expression(min: number, depth: number): Node {
    if (depth > 64) fail('limit', peek());
    let left = primary(depth);
    while (is('.')) {
      take();
      left = call(take(), depth, left);
    }
    for (;;) {
      const op = peek();
      const rank = op.kind === 'string' ? undefined : precedence.get(op.value);
      if (rank === undefined || rank < min) break;
      take();
      const right = expression(op.value === '^' ? rank : rank + 1, depth + 1);
      left = {
        kind: 'call',
        name: op.value,
        args: [left, right],
        method: false,
        start: left.start,
        end: right.end,
      };
    }
    if (min === 0 && is('?')) {
      take();
      const yes = expression(0, depth + 1);
      need(':');
      const no = expression(0, depth + 1);
      left = {
        kind: 'call',
        name: 'if',
        args: [left, yes, no],
        method: false,
        start: left.start,
        end: no.end,
      };
    }
    return left;
  }
  const root = expression(0, 0);
  if (peek().kind !== 'end') fail('syntax', peek());
  return root;
}
