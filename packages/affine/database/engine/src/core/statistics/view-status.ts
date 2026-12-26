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

type Status = CalculationStatus | 'invalid';

function inputsOf(view: SingleView, propertyIds: readonly string[]) {
  const ids = new Set(propertyIds);
  const filter = view.traitGet(filterTraitKey)?.filter$.value;
  const active = filter ? conditions(filter) : [];
  for (const condition of active) ids.add(condition.left.name);
  for (const id of view.searchPropertyIds$?.value ?? []) ids.add(id);
  return { ids, active };
}

function sourceStatus(view: SingleView, ids: ReadonlySet<string>): Status {
  const source = view.manager.dataSource;
  const status = source.calculationStatus?.([...ids]);
  if (status && status !== 'ready') return status;
  if (source.sourceMissing$?.value) return 'unavailable';
  return valuesStateOf(source).status;
}

const inSchema = (view: SingleView, ids: Iterable<string>) => {
  const schema = view.manager.dataSource.properties$.value;
  return [...ids].every(
    id =>
      schema.includes(id) ||
      view.manager.dataSource.workspacePropertyMap$?.value.has(id)
  );
};

/**
 * Check every input, including a filter on a hidden property. Do not look at
 * the filtered rows to discover the dependencies: a pending cell may have
 * excluded its own row. The host can signal revocation even while loading.
 * For a definitive result (`calculateView`, a chart, an indicator): a frozen
 * membership or an unfinished filter withholds it.
 */
export function viewCalculationStatus(
  view: SingleView,
  propertyIds: readonly string[]
): Status {
  const { ids, active } = inputsOf(view, propertyIds);
  const status = sourceStatus(view, ids);
  if (status !== 'ready') return status;
  // During a drag, rows$ is intentionally frozen at the old membership.
  if (view.isLocked$.value) return 'incomplete';
  if (!inSchema(view, ids)) return 'invalid';
  return active.every(condition => validCondition(view, condition))
    ? 'ready'
    : 'invalid';
}

/**
 * The data half of `viewCalculationStatus`, for what counts the rows on
 * screen (a group's count, a column's footer): loading, a missing source,
 * pending values, or one of its own properties gone. A cell being edited
 * (`lockRows`) and an unfinished filter, which `evalFilter` lets rows
 * through, do not hide these numbers: they describe the rows shown.
 */
export function viewValuesStatus(
  view: SingleView,
  propertyIds: readonly string[]
): Status {
  const status = sourceStatus(view, inputsOf(view, propertyIds).ids);
  if (status !== 'ready') return status;
  return inSchema(view, propertyIds) ? 'ready' : 'invalid';
}
