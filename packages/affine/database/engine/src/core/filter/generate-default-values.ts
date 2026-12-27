import type { Variable } from '../expression/index.js';
import type { DVJSON } from '../property/types.js';
import { evalFilter } from './eval.js';
import { filterMatcher } from './filter-fn/matcher.js';
import type { Filter, FilterGroup, SingleFilter } from './types.js';

function defaultOf(rule: SingleFilter): DVJSON | undefined {
  const values = rule.args.map(arg => arg.value);
  const fn = filterMatcher.getFiltersByName(rule.function).find(
    fn =>
      fn.defaultValue &&
      fn.args.length === values.length &&
      fn.args.every((arg, i) => {
        const value = values[i];
        return (
          value != null &&
          (!Array.isArray(value) || value.length > 0) &&
          arg.valueValidate(value)
        );
      })
  );
  return fn?.defaultValue?.(values) ?? undefined;
}

/** Only this column is known before creation. Another column may still
 * satisfy an alternative, so its conditions cannot veto this choice. */
export function acceptsField(
  rule: Filter,
  id: string,
  value: unknown
): boolean {
  if (rule.type === 'filter')
    return rule.left.name !== id || evalFilter(rule, { [id]: value });
  const accepts = (child: Filter) => acceptsField(child, id, value);
  return rule.op === 'or'
    ? rule.conditions.some(accepts)
    : rule.conditions.every(accepts);
}

type Defaults = Record<string, DVJSON>;

export type CreationGroup = {
  columnId: string;
  belongs(value: DVJSON): boolean;
  add(value: DVJSON): DVJSON;
};

function suggestions(rules: SingleFilter[]) {
  const values = new Map<string, DVJSON>();
  const required = new Set<DVJSON>();
  for (const rule of rules) {
    const value = defaultOf(rule);
    if (value == null) continue;
    if (rule.function === 'containsAll' && Array.isArray(value)) {
      for (const tag of value) required.add(tag);
    } else values.set(JSON.stringify(value), value);
  }
  if (required.size) {
    const tags = [...required];
    values.set(JSON.stringify(tags), tags);
  }
  return [...values.values()];
}

// A native suggestion need not be the only legal value. A numeric group
// has a range, so prefer a fitting suggestion over its lower boundary.
function inGroup(
  group: CreationGroup,
  choices: DVJSON[],
  accepts: (value: DVJSON) => boolean
) {
  const matching = choices.filter(
    value => group.belongs(value) && accepts(value)
  );
  if (matching.length === 1) return matching[0];
  const anchor = group.add(null);
  if (group.belongs(anchor) && accepts(anchor)) return anchor;
  if (
    matching.length &&
    matching.every((v): v is number => typeof v === 'number')
  )
    return matching.reduce((a, b) => Math.min(a, b));
  for (const value of choices) {
    if (!Array.isArray(value) || group.belongs(value)) continue;
    const extended = group.add(value);
    if (group.belongs(extended) && accepts(extended)) return extended;
  }
  return undefined;
}

/** Carry mandatory terms into each alternative. Sibling disjunctions are
 * processed independently, never multiplied into a product of rows. */
export function creationDefaults(
  filter: FilterGroup,
  group?: CreationGroup
): Defaults | undefined {
  const solve = (node: Filter, outer: SingleFilter[]): Defaults | undefined => {
    const required = outer.slice();
    const alternatives: FilterGroup[] = [];
    const collect = (rule: Filter): void => {
      if (rule.type === 'filter') required.push(rule);
      else if (rule.op === 'and') rule.conditions.forEach(collect);
      else alternatives.push(rule);
    };
    collect(node);
    const result: Defaults = Object.create(null);
    if (alternatives.length) {
      // Resolve an entire branch before choosing a group value. An outer
      // bound alone may offer no suitable value while a child equality does.
      const ambiguous = new Set<string>();
      for (const alternative of alternatives) {
        let common: Defaults | undefined;
        for (const child of alternative.conditions) {
          const branch = solve(child, required);
          if (!branch) continue;
          if (!common) common = branch;
          else
            for (const id of Object.keys(common)) {
              if (JSON.stringify(common[id]) !== JSON.stringify(branch[id]))
                delete common[id];
            }
        }
        if (!common) return;
        for (const [id, value] of Object.entries(common)) {
          if (ambiguous.has(id)) continue;
          if (
            id in result &&
            JSON.stringify(result[id]) !== JSON.stringify(value)
          ) {
            ambiguous.add(id);
            delete result[id];
          } else result[id] = value;
        }
      }
      return result;
    }
    const fields = new Map<string, SingleFilter[]>();
    for (const rule of required) {
      const id = rule.left.name;
      const list = fields.get(id);
      if (list) list.push(rule);
      else fields.set(id, [rule]);
    }
    for (const [id, rules] of fields) {
      const choices = suggestions(rules);
      const accepts = (value: DVJSON) =>
        rules.every(rule => evalFilter(rule, { [id]: value })) &&
        acceptsField(filter, id, value);
      if (group?.columnId === id) {
        const selected = inGroup(group, choices, accepts);
        if (selected === undefined) return;
        if (selected !== null) result[id] = selected;
        continue;
      }
      const valid = choices.filter(accepts);
      // A rejected equality rules out this branch. A missing suggestion
      // (for example a negative text condition) proves no contradiction.
      if (
        !valid.length &&
        rules.some(rule => rule.function === 'equal' && defaultOf(rule) != null)
      )
        return;
      if (valid.length === 1 && valid[0] != null) result[id] = valid[0];
    }
    return result;
  };
  const result = solve(filter, []);
  if (result && group && !(group.columnId in result)) {
    const value = group.add(null);
    if (!group.belongs(value) || !acceptsField(filter, group.columnId, value))
      return;
  }
  return result;
}

export function generateDefaultValues(
  filter: FilterGroup,
  _vars: Variable[]
): Record<string, DVJSON> {
  return creationDefaults(filter) ?? Object.create(null);
}
