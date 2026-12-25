import { seriesMetrics } from '../time-series/metrics.js';
import { functions } from './catalogue.js';
import { planFor } from './compile.js';
import { Calendar } from './date.js';
import { fail, failure, Fault } from './errors.js';
import { numberCall } from './number.js';
import type { Node } from './parser.js';
import { checkStyle, checkUrl, textCall } from './text.js';
import type {
  FormulaContext,
  FormulaDefinition,
  FormulaResult,
  FormulaValue as Value,
} from './types.js';
import {
  bool,
  compare,
  equal,
  identity,
  integer,
  isText,
  key,
  list,
  MAX_LIST,
  MAX_TEXT,
  numeric,
  text,
} from './value.js';

type Scope = ReadonlyMap<string, Value>;
type Call = Extract<Node, { kind: 'call' }>;

// A single evaluation owns its clock, dependent cells, locals and work budget.
// Re-evaluating the same definition after a correction or revocation always
// asks the host again. Avoid a wall-clock timeout: results must be repeatable.
class Evaluation {
  private remaining = 250000;
  // A composite expression can contain different windows. Only show a
  // coverage figure when it represents every rolling mean in the result.
  coverage: { measured: number; expected: number } | null | undefined;
  private readonly active = new Set<string>();
  private readonly values = new Map<string, Value>();
  private readonly schema;
  private readonly now;
  private calendarValue?: Calendar;

  constructor(private readonly context: FormulaContext) {
    this.now = context.now ?? Date.now();
    this.schema = context.properties
      ? new Map(context.properties.map(p => [p.id, p]))
      : undefined;
  }
  private get calendar() {
    return (this.calendarValue ??= new Calendar(
      this.now,
      this.context.timeZone,
      this.context.locale
    ));
  }
  private spend(cost = 1) {
    this.remaining -= cost;
    if (this.remaining < 0) fail('limit');
  }
  private check(v: Value, depth = 0) {
    if (depth > 32) fail('limit');
    this.spend();
    if (v === null || typeof v === 'boolean') return;
    if (typeof v === 'number') {
      numeric(v);
      return;
    }
    if (typeof v === 'string') {
      if (v.length > MAX_TEXT) fail('limit');
      this.spend(Math.ceil(v.length / 16));
      return;
    }
    if (Array.isArray(v)) {
      if (v.length > MAX_LIST) fail('limit');
      for (const item of v) this.check(item, depth + 1);
      return;
    }
    switch (v.kind) {
      case 'date':
        if (
          !Number.isSafeInteger(v.start) ||
          Math.abs(v.start) > 8640000000000000 ||
          (v.end !== undefined &&
            (!Number.isSafeInteger(v.end) ||
              v.end < v.start ||
              Math.abs(v.end) > 8640000000000000))
        )
          fail('invalid-date');
        return;
      case 'text':
        this.check(v.text, depth + 1);
        if (v.styles) {
          if (v.styles.length > 32) fail('limit');
          v.styles.forEach(checkStyle);
        }
        if (v.url !== undefined) {
          this.check(v.url, depth + 1);
          checkUrl(v.url);
        }
        return;
      case 'person':
        this.check(v.name, depth + 1);
        if (v.email !== undefined) this.check(v.email, depth + 1);
        this.check(v.id, depth + 1);
        return;
      case 'page':
        this.check(v.id, depth + 1);
        return;
      default:
        fail('type');
    }
  }
  private format = (v: Value): string => {
    if (v === null) return '';
    if (typeof v !== 'object') return String(v);
    if (Array.isArray(v)) return this.join(v, ', ');
    switch (v.kind) {
      case 'date':
        return this.calendar.format(v);
      case 'person':
        return v.name;
      case 'page':
        return this.context.pageName?.(v.id) ?? v.id;
      case 'text':
        return v.text;
    }
  };
  private join(items: Value[], separator: string) {
    let size = Math.max(0, items.length - 1) * separator.length;
    return items
      .map(v => {
        const s = this.format(v);
        size += s.length;
        if (size > MAX_TEXT) fail('limit');
        return s;
      })
      .join(separator);
  }

  private read(id: string, row: string): Value {
    const cacheKey = JSON.stringify([row, id]);
    if (this.values.has(cacheKey)) return this.values.get(cacheKey)!;
    const property = this.schema?.get(id);
    if (this.schema && !property) fail('missing-property');
    if (this.active.has(cacheKey)) fail('cycle');
    if (this.active.size >= 64) fail('limit');
    this.active.add(cacheKey);
    const value = property?.definition
      ? this.run(property.definition, row)
      : this.context.read(id, row);
    this.active.delete(cacheKey);
    if (value === undefined) fail('unavailable');
    this.values.set(cacheKey, value);
    return value;
  }

  run(definition: FormulaDefinition, row: string): Value {
    const { root, references } = planFor(definition);
    if (this.schema) {
      for (const ref of references)
        if (!this.schema.has(ref.key)) fail('missing-property', ref);
    }
    return this.evaluate(root, row, new Map());
  }

  private evaluate(node: Node, row: string, scope: Scope): Value {
    try {
      this.spend();
      let value: Value;
      switch (node.kind) {
        case 'literal':
          value = node.value;
          break;
        case 'variable': {
          if (!scope.has(node.name)) fail('unknown-variable');
          value = scope.get(node.name)!;
          break;
        }
        case 'call':
          value = this.call(node, row, scope);
          break;
      }
      this.check(value);
      return Object.is(value, -0) ? 0 : value;
    } catch (e) {
      if (e instanceof Fault) {
        e.span ??= node;
        throw e;
      }
      return fail('unavailable', node);
    }
  }
  private series(name: string, args: Node[], row: string): Value {
    // inspect has already checked arity, the direct reference and window.
    const [ref, size] = args;
    const input = ref?.kind === 'call' && ref.args[0];
    if (!input || input.kind !== 'literal' || typeof input.value !== 'string')
      fail('type');
    const id = input.value;
    const property = this.schema?.get(id);
    if (property?.definition || property?.temporal === false) fail('type');
    // A temporal read never grants access to a cell the host cannot read.
    const current = this.read(id, row);
    if (current !== null) numeric(current);
    const history = this.context.history?.(id, row);
    if (!history || !Number.isSafeInteger(history.length) || history.length < 1)
      fail('unavailable');
    const window = size?.kind === 'literal' ? integer(size.value) : 1;
    const flow = name === 'cumulativeFlow';
    const length = flow
      ? history.length
      : Math.min(history.length, size ? window : 2);
    this.spend(length);
    const values = Array.from({ length }, (_, index) => {
      const value = history.valueAt(history.length - length + index);
      if (value === undefined) fail('unavailable');
      return value === null ? null : numeric(value);
    });
    const point = seriesMetrics(values, window, flow ? 'flow' : 'stock').at(
      -1
    )!;
    switch (name) {
      case 'previous':
        return point.previous;
      case 'change':
        return point.change;
      case 'relativeChange':
        return point.relativeChange;
      case 'measuredCount':
        return point.measured;
      case 'periodCount':
        return point.expected;
      case 'cumulativeFlow':
        return point.cumulative;
      case 'movingAverage': {
        const { measured, expected } = point;
        if (this.coverage === undefined) this.coverage = { measured, expected };
        else if (
          this.coverage?.measured !== measured ||
          this.coverage.expected !== expected
        )
          this.coverage = null;
        return point.movingAverage;
      }
      default:
        return fail('unknown-function');
    }
  }

  private call({ name, args, method }: Call, row: string, scope: Scope): Value {
    if (functions.get(name)?.family === 'series')
      return this.series(name, args, row);
    const get = (i: number) => this.evaluate(args[i]!, row, scope);
    switch (name) {
      case 'propId':
        return this.read(
          text(get(args.length - 1)),
          method ? identity(get(0)) : row
        );
      case 'if':
        return bool(get(0)) ? get(1) : get(2);
      case 'ifs': {
        for (let i = 0; i < args.length - 1; i += 2)
          if (bool(get(i))) return get(i + 1);
        return args.length % 2 ? get(args.length - 1) : null;
      }
      case 'let':
      case 'lets': {
        const inner = new Map(scope);
        for (let i = 0; i < args.length - 1; i += 2) {
          const n = args[i]!;
          if (n.kind !== 'variable') fail('syntax');
          inner.set(n.name, this.evaluate(args[i + 1]!, row, inner));
        }
        return this.evaluate(args.at(-1)!, row, inner);
      }
      case 'and':
      case '&&':
        return bool(get(0)) && bool(get(1));
      case 'or':
      case '||':
        return bool(get(0)) || bool(get(1));
      case '!':
        return !bool(get(0));
      case 'map':
      case 'find':
      case 'findIndex':
      case 'some':
      case 'every':
      case 'filter':
      case 'sort': {
        const items = list(get(0));
        const evaluate = (v: Value, i: number) => {
          const local = new Map(scope);
          local.set('current', v);
          local.set('index', i);
          return this.evaluate(args[1]!, row, local);
        };
        const matches = (v: Value, i: number) => bool(evaluate(v, i));
        switch (name) {
          case 'find':
            return items.find(matches) ?? null;
          case 'findIndex':
            return items.findIndex(matches);
          case 'some':
            return items.some(matches);
          case 'every':
            return items.every(matches);
          case 'filter':
            return items.filter(matches);
          case 'map':
            return items.map(evaluate);
          default:
            return items
              .map((value, i) => ({
                value,
                key: args.length === 2 ? evaluate(value, i) : value,
              }))
              .sort((a, b) => compare(a.key, b.key))
              .map(x => x.value);
        }
      }
    }
    const values = args.map((_, i) => get(i));
    const a = values[0]!,
      b = values[1]!,
      c = values[2]!;
    switch (name) {
      case '[]':
        return values;
      case 'empty':
        return (
          a === null ||
          a === false ||
          a === 0 ||
          (isText(a) && text(a) === '') ||
          (Array.isArray(a) && !a.length)
        );
      case '==':
      case '===':
      case 'equal':
        return equal(a, b);
      case '!=':
      case '!==':
      case 'unequal':
        return !equal(a, b);
      case '>':
      case '>=':
      case '<':
      case '<=': {
        if (a === null || b === null) return false;
        const cmp = compare(a, b);
        return name === '>'
          ? cmp > 0
          : name === '>='
            ? cmp >= 0
            : name === '<'
              ? cmp < 0
              : cmp <= 0;
      }
      case '+':
        if (isText(a) && isText(b)) return text(a) + text(b);
        break;
      case 'id':
        return values.length ? identity(a) : row;
      case 'email':
      case 'name': {
        if (
          !a ||
          typeof a !== 'object' ||
          Array.isArray(a) ||
          a.kind !== 'person'
        )
          fail('type');
        return name === 'name' ? a.name : (a.email ?? null);
      }
      case 'at':
        return list(a).at(integer(b)) ?? null;
      case 'first':
        return list(a)[0] ?? null;
      case 'last':
        return list(a).at(-1) ?? null;
      case 'slice':
        return list(a).slice(
          integer(b),
          c === undefined ? undefined : integer(c)
        );
      case 'concat':
        return values.flatMap(list);
      case 'flat':
        return list(a).flatMap(v => (Array.isArray(v) ? v : [v]));
      case 'reverse':
        return [...list(a)].reverse();
      case 'join':
        return this.join(list(a), text(b));
      case 'split':
        return text(a).split(text(b), MAX_LIST + 1);
      case 'unique': {
        const seen = new Set<string>();
        return list(a).filter(v => {
          const k = key(v);
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
      }
      case 'includes':
        return list(a).some(v => equal(v, b));
    }
    switch (functions.get(name)?.family) {
      case 'text':
        return textCall(
          name,
          values,
          this.context.locale ?? 'en-US',
          this.format
        );
      case 'date':
        return this.calendar.call(name, values);
      default:
        return numberCall(name, values);
    }
  }
}

export function evaluateFormula(
  definition: FormulaDefinition,
  context: FormulaContext
): FormulaResult {
  try {
    const evaluation = new Evaluation(context);
    const value = evaluation.run(definition, context.rowId);
    return {
      status: 'ready',
      value,
      ...(evaluation.coverage ? { coverage: evaluation.coverage } : {}),
    };
  } catch (e) {
    return failure(e);
  }
}
