import {
  type CalculationStatus,
  valuesStateOf,
} from '../data-source/hydration.js';
import { filterMatcher } from '../filter/filter-fn/matcher.js';
import { filterTraitKey } from '../filter/trait.js';
import type { Filter, SingleFilter } from '../filter/types.js';
import type { SingleView } from '../view-manager/single-view.js';

function conditions(filter: Filter): SingleFilter[] {
  return filter.type === 'filter'
    ? [filter]
    : filter.conditions.flatMap(conditions);
}

// The table allows unfinished filters while editing. A definitive measure
// cannot treat an obsolete operator or missing operand as matching every row.
function validCondition(view: SingleView, filter: SingleFilter): boolean {
  const type = view.propertyGetOrCreate(filter.left.name).dataType$.value;
  return (
    !!type &&
    filterMatcher.filterListBySelfType(type).some(
      fn =>
        fn.name === filter.function &&
        fn.args.every((arg, index) => {
          const value = filter.args[index]?.value;
          return value != null && arg.valueValidate(value);
        })
    )
  );
}

/**
 * Check every input, including a filter on a hidden property. Do not look at
 * the filtered rows to discover the dependencies: a pending cell may have
 * excluded its own row. The host can signal revocation even while loading.
 */
export function viewCalculationStatus(
  view: SingleView,
  propertyIds: readonly string[]
): CalculationStatus | 'invalid' {
  const source = view.manager.dataSource;
  const ids = new Set(propertyIds);
  const filter = view.traitGet(filterTraitKey)?.filter$.value;
  const active = filter ? conditions(filter) : [];
  for (const condition of active) ids.add(condition.left.name);
  for (const id of view.searchPropertyIds$?.value ?? []) ids.add(id);
  const status = source.calculationStatus?.([...ids]);
  if (status && status !== 'ready') return status;
  if (source.sourceMissing$?.value) return 'unavailable';
  const values = valuesStateOf(source).status;
  if (values !== 'ready') return values;
  // During a drag, rows$ is intentionally frozen at the old membership.
  if (view.isLocked$.value) return 'incomplete';
  const schema = source.properties$.value;
  for (const id of ids) {
    if (!schema.includes(id)) return 'invalid';
  }
  return active.every(condition => validCondition(view, condition))
    ? 'ready'
    : 'invalid';
}
