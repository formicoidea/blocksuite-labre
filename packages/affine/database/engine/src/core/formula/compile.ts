import { functions } from './catalogue.js';
import { fail, failure, type Span } from './errors.js';
import { type Node, parse, MAX_SOURCE } from './parser.js';
import type {
  FormulaCompileResult,
  FormulaDefinition,
  FormulaProperty,
} from './types.js';

type Reference = Span & { key: string; byName: boolean; series: boolean };
type Plan = { root: Node; references: Reference[] };
const listExpressions = new Set([
  'map',
  'filter',
  'some',
  'every',
  'find',
  'findIndex',
  'sort',
]);

function inspect(expression: string): Plan {
  const root = parse(expression);
  const references: Reference[] = [];
  function visit(
    node: Node,
    scope: ReadonlySet<string>,
    depth: number,
    series = false
  ): void {
    if (depth > 64) fail('limit', node);
    if (node.kind === 'literal') return;
    if (node.kind === 'variable') {
      if (!scope.has(node.name)) fail('unknown-variable', node);
      return;
    }
    const { name, args } = node;
    if (name === 'prop' || name === 'propId') {
      const arg = args.at(-1);
      if (
        args.length !== (node.method ? 2 : 1) ||
        arg?.kind !== 'literal' ||
        typeof arg.value !== 'string'
      )
        fail('syntax', node);
      if (node.method) visit(args[0]!, scope, depth + 1);
      references.push({
        start: node.nameStart!,
        end: node.end,
        key: arg.value,
        byName: name === 'prop',
        series,
      });
      return;
    }
    if (node.nameStart !== undefined) {
      const fn = functions.get(name);
      if (!fn && name !== 'and' && name !== 'or')
        fail('unknown-function', node);
      if (fn ? args.length < fn.min || args.length > fn.max : args.length !== 2)
        fail('arity', node);
      if (fn?.family === 'series') {
        // The property reference identifies a column, never a computed value
        // or a reference through another page with different access rights.
        const [ref, window] = args;
        if (
          ref?.kind !== 'call' ||
          ref.method ||
          (ref.name !== 'prop' && ref.name !== 'propId')
        )
          fail('type', ref ?? node);
        if (
          window &&
          (window.kind !== 'literal' ||
            typeof window.value !== 'number' ||
            !Number.isSafeInteger(window.value) ||
            window.value < 1)
        )
          fail('invalid-number', window);
        visit(ref, scope, depth + 1, true);
        return;
      }
    }
    if (name === 'let' || name === 'lets') {
      if (args.length % 2 === 0) fail('arity', node);
      const inner = new Set(scope);
      for (let i = 0; i < args.length - 1; i += 2) {
        const binding = args[i]!;
        if (binding.kind !== 'variable') fail('syntax', binding);
        visit(args[i + 1]!, inner, depth + 1);
        inner.add(binding.name);
      }
      visit(args.at(-1)!, inner, depth + 1);
      return;
    }
    args.forEach((arg, index) => {
      const local =
        index === 1 && listExpressions.has(name)
          ? new Set([...scope, 'current', 'index'])
          : scope;
      visit(arg, local, depth + 1);
    });
  }
  visit(root, new Set(), 0);
  return { root, references };
}

// Parse the canonical expression, never trust a persisted list of dependencies.
// This cache stores only syntax, never a resolved name, a value or a reader.
const plans = new Map<string, Plan>();
export function planFor(definition: FormulaDefinition): Plan {
  if (definition?.version !== 1) fail('version');
  const source = definition.expression;
  const cached = plans.get(source);
  if (cached) return cached;
  const plan = inspect(source);
  const unstable = plan.references.find(r => r.byName);
  if (unstable) fail('missing-property', unstable);
  if (plans.size >= 128) plans.delete(plans.keys().next().value!);
  plans.set(source, plan);
  return plan;
}

/** Direct, parsed references only. Consumers follow nested dependencies
 * with their existing access checks. Quoted examples never trigger a read. */
export function formulaUsesSeries(definition: FormulaDefinition): boolean {
  try {
    return planFor(definition).references.some(ref => ref.series);
  } catch {
    // Invalid definitions are reported by evaluateFormula.
    return false;
  }
}

function rewrite(
  source: string,
  references: Reference[],
  replace: (ref: Reference) => string
): string {
  let text = '';
  let offset = 0;
  for (const ref of references) {
    text += source.slice(offset, ref.start) + replace(ref);
    offset = ref.end;
  }
  return text + source.slice(offset);
}

function lookup(properties: readonly FormulaProperty[]) {
  const byId = new Map<string, FormulaProperty>();
  const byName = new Map<string, FormulaProperty | null>();
  for (const p of properties) {
    if (!p.id || byId.has(p.id)) fail('ambiguous-property');
    byId.set(p.id, p);
    byName.set(p.name, byName.has(p.name) ? null : p);
  }
  return { byId, byName };
}

export function compileFormula(
  expression: string,
  properties: readonly FormulaProperty[] = [],
  propertyId?: string
): FormulaCompileResult {
  try {
    const { references } = inspect(expression);
    const { byId, byName } = lookup(properties);
    const dependencies = new Set<string>();
    const complete = new Set<string>();
    const active = new Set<string>(propertyId ? [propertyId] : []);
    function check(id: string, ref: Reference) {
      if (active.has(id)) fail('cycle', ref);
      if (complete.has(id)) return;
      if (active.size >= 64 || complete.size > 1024) fail('limit', ref);
      const property = byId.get(id);
      if (!property) fail('missing-property', ref);
      active.add(id);
      if (property.definition) {
        for (const nested of planFor(property.definition).references)
          check(nested.key, ref);
      }
      active.delete(id);
      complete.add(id);
    }
    const bound = rewrite(expression, references, ref => {
      const property = ref.byName ? byName.get(ref.key) : byId.get(ref.key);
      if (property === null) fail('ambiguous-property', ref);
      if (!property) fail('missing-property', ref);
      check(property.id, ref);
      if (ref.series && (property.definition || property.temporal === false)) {
        fail('type', ref);
      }
      dependencies.add(property.id);
      return 'propId(' + JSON.stringify(property.id) + ')';
    });
    if (bound.length > MAX_SOURCE) fail('limit');
    return {
      status: 'ready',
      definition: {
        version: 1,
        expression: bound,
        dependencies: [...dependencies],
      },
    };
  } catch (e) {
    return failure(e);
  }
}

/** Use the current label only if saving it again would resolve the same id. */
export function formatFormula(
  definition: FormulaDefinition,
  properties: readonly FormulaProperty[]
): string {
  try {
    const { byId, byName } = lookup(properties);
    return rewrite(
      definition.expression,
      planFor(definition).references,
      ref => {
        const p = byId.get(ref.key);
        return p && byName.get(p.name) === p
          ? 'prop(' + JSON.stringify(p.name) + ')'
          : 'propId(' + JSON.stringify(ref.key) + ')';
      }
    );
  } catch {
    return definition.expression;
  }
}
