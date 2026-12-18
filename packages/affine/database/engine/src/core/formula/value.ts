import { fail } from './errors.js';
import type { FormulaValue as Value } from './types.js';

export const MAX_TEXT = 65536;
export const MAX_LIST = 10000;
export function isText(v: Value) {
  return (
    typeof v === 'string' ||
    (typeof v === 'object' &&
      v !== null &&
      !Array.isArray(v) &&
      v.kind === 'text')
  );
}
export function text(v: Value): string {
  if (typeof v === 'string') return v;
  if (v && typeof v === 'object' && !Array.isArray(v) && v.kind === 'text')
    return v.text;
  return fail('type');
}
export function numeric(v: Value): number {
  if (typeof v !== 'number') fail('type');
  if (!Number.isFinite(v)) fail('invalid-number');
  return v;
}
export function integer(v: Value): number {
  const n = numeric(v);
  return Number.isSafeInteger(n) ? n : fail('invalid-number');
}
export function bool(v: Value): boolean {
  return typeof v === 'boolean' ? v : fail('type');
}
export function list(v: Value): Value[] {
  if (!Array.isArray(v)) fail('type');
  if (v.length > MAX_LIST) fail('limit');
  return v;
}
export function date(v: Value) {
  if (!v || typeof v !== 'object' || Array.isArray(v) || v.kind !== 'date')
    return fail('type');
  return v;
}
export function identity(v: Value) {
  if (!v || typeof v !== 'object' || Array.isArray(v) || v.kind !== 'page')
    return fail('type');
  return v.id;
}

export function equal(a: Value, b: Value): boolean {
  if (a === b) return true;
  if (isText(a) && isText(b)) return text(a) === text(b);
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((v, i) => equal(v, b[i]!));
  if (
    !a ||
    !b ||
    typeof a !== 'object' ||
    typeof b !== 'object' ||
    Array.isArray(a) ||
    Array.isArray(b)
  )
    return false;
  if (a.kind === 'date' && b.kind === 'date')
    return a.start === b.start && a.end === b.end;
  return (
    (a.kind === 'page' || a.kind === 'person') &&
    a.kind === b.kind &&
    a.id === b.id
  );
}
export function compare(a: Value, b: Value): number {
  if (a === b) return 0;
  if (a === null || b === null) return a === null ? 1 : -1;
  if (isText(a) && isText(b))
    return text(a) === text(b) ? 0 : text(a) < text(b) ? -1 : 1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return +a - +b;
  return date(a).start - date(b).start;
}

export function key(v: Value): string {
  return JSON.stringify(v, (_k, x: Value) => {
    if (x && typeof x === 'object' && !Array.isArray(x)) {
      if (x.kind === 'text') return x.text;
      if (x.kind === 'page' || x.kind === 'person')
        return { id: x.id, kind: x.kind };
      if (x.kind === 'date') return { start: x.start, end: x.end };
    }
    return x;
  });
}
