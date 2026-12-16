import type { ViewBasicDataType } from '@labre/affine-model';

import type { CalculationStatus } from '../data-source/hydration.js';
import { t } from '../logical/type-presets.js';
import type { SingleView } from '../view-manager/single-view.js';
import { viewCalculationStatus } from './view-status.js';

/** Same operation ids as table statistics. A count includes empty cells. */
export type ViewMeasure =
  | { operation: 'count-all' }
  | { operation: 'sum' | 'average' | 'min' | 'max'; propertyId: string };

/** The stored reference. An omitted source or database is the implicit one. */
export type ViewCalculation = Pick<
  ViewBasicDataType,
  'sourceId' | 'databaseId'
> & {
  viewId: string;
  measure: ViewMeasure;
  /** One exclusive category per row, keyed by property id. */
  groupBy?: string;
};

type Category = string | boolean | null;
export type ViewCalculationGroup = {
  key: Category;
  value: number | null;
  rowIds: string[];
};

/** Only complete results carry data. Empty counts are zero, empty measures null. */
export type ViewCalculationResult =
  | { status: Exclude<CalculationStatus, 'ready'> | 'invalid' }
  | {
      status: 'ready' | 'empty';
      value: number | null;
      rowIds: string[];
      groups: ViewCalculationGroup[];
    };

class Measure {
  readonly rowIds: string[] = [];
  private count = 0;
  private value: number | null = null;

  constructor(private readonly operation: ViewMeasure['operation']) {}

  add(rowId: string, value: number | null | undefined): void {
    this.rowIds.push(rowId);
    if (value == null) return;
    this.count++;
    switch (this.operation) {
      case 'min':
        this.value = Math.min(this.value ?? value, value);
        break;
      case 'max':
        this.value = Math.max(this.value ?? value, value);
        break;
      case 'sum':
      case 'average':
        this.value = (this.value ?? 0) + value;
        break;
    }
  }

  result(): number | null {
    if (this.operation === 'count-all') return this.rowIds.length;
    if (this.value == null) return null;
    return this.operation === 'average' ? this.value / this.count : this.value;
  }
}

/**
 * Read from a computed signal. The host resolves access before handing rows
 * to the current view. Its rows$ applies the ordinary filters and search
 * before any grouping or virtualization. No result or row is cached here.
 */
export function calculateView(
  view: SingleView,
  query: ViewCalculation
): ViewCalculationResult {
  const { measure, groupBy } = query;
  const { manager } = view;
  // A hosted data source follows the CURRENT view. A retained instance must
  // never measure another tab or silently follow a view to a new source.
  if (view.id !== query.viewId || view.id !== manager.currentViewId$.value) {
    return { status: 'unavailable' };
  }
  const stored: ViewBasicDataType | undefined = manager.viewDataGet(view.id);
  if (
    !stored ||
    stored.sourceId !== query.sourceId ||
    stored.databaseId !== query.databaseId
  ) {
    return { status: 'unavailable' };
  }
  const dependencies: string[] = [];
  if (measure.operation !== 'count-all') dependencies.push(measure.propertyId);
  if (groupBy != null) dependencies.push(groupBy);
  const status = viewCalculationStatus(view, dependencies);
  if (status !== 'ready') return { status };
  if (view.shownAsFallback$.value) return { status: 'invalid' };
  const column =
    measure.operation === 'count-all'
      ? undefined
      : view.propertyGetOrCreate(measure.propertyId);
  if (column) {
    const type = column.dataType$.value;
    if (!type || !t.number.is(type)) return { status: 'invalid' };
  }
  const category =
    groupBy == null ? undefined : view.propertyGetOrCreate(groupBy);
  const kind = category?.dataType$.value;
  if (category && (!kind || !(t.boolean.is(kind) || t.tag.is(kind)))) {
    return { status: 'invalid' };
  }

  const total = new Measure(measure.operation);
  const buckets = new Map<Category, Measure>();
  const seen = new Set<string>();
  for (const { rowId } of view.rows$.value) {
    if (seen.has(rowId)) return { status: 'incomplete' };
    seen.add(rowId);
    // JSON values carry the same scalar projection as the view's filters,
    // including numeric rollups. A date is not a number, nor is a list.
    const value = column?.cellGetOrCreate(rowId).jsonValue$.value;
    if (
      value != null &&
      (typeof value !== 'number' || !Number.isFinite(value))
    ) {
      return { status: 'error' };
    }
    total.add(rowId, value);
    if (category && kind) {
      const key = category.cellGetOrCreate(rowId).jsonValue$.value ?? null;
      if (
        key !== null &&
        !(
          (typeof key === 'boolean' && t.boolean.is(kind)) ||
          (typeof key === 'string' && t.tag.is(kind))
        )
      ) {
        return { status: 'error' };
      }
      const bucket = buckets.get(key) ?? new Measure(measure.operation);
      bucket.add(rowId, value);
      buckets.set(key, bucket);
    }
  }
  const value = total.result();
  const groups = Array.from(buckets, ([key, bucket]) => ({
    key,
    value: bucket.result(),
    rowIds: bucket.rowIds,
  }));
  if (
    (value != null && !Number.isFinite(value)) ||
    groups.some(group => group.value != null && !Number.isFinite(group.value))
  ) {
    return { status: 'error' };
  }
  return {
    status: total.rowIds.length ? 'ready' : 'empty',
    value,
    rowIds: total.rowIds,
    groups,
  };
}
