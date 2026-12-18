import { computed, signal } from '@preact/signals-core';
import { vi } from 'vitest';

import type {
  CalculationStatus,
  ValuesState,
} from '../core/data-source/hydration.js';
import type { FilterGroup } from '../core/filter/types.js';
import {
  calculateView,
  type ViewCalculation,
} from '../core/statistics/view-calculation.js';
import type { ViewManager } from '../core/view-manager/view-manager.js';
import { propertyModelPresets } from '../property-presets/pure-index.js';
import { TableSingleView } from '../view-presets/table/table-view-manager.js';

// Use the table's actual hidden-column filter and JSON projections. A test
// feeding the calculation an already filtered array could miss a total
// computed on the first page or a stale filter after a correction.
const filter: FilterGroup = {
  type: 'group',
  op: 'and',
  conditions: [
    {
      type: 'group',
      op: 'or',
      conditions: [
        {
          type: 'filter',
          left: { type: 'ref', name: 'open' },
          function: 'isChecked',
          args: [],
        },
      ],
    },
  ],
};
export const query: ViewCalculation = {
  viewId: 'v',
  sourceId: 'stock',
  measure: { operation: 'count-all' },
};

export function fixture(size = 16) {
  const status = signal<CalculationStatus>('ready');
  const valuesState$ = signal<ValuesState>({ status: 'ready', since: 0 });
  const calculationStatus = vi.fn((_ids: readonly string[]) => status.value);
  const columns = signal(['open', 'qty', 'team']);
  const currentViewId$ = signal('v');
  const sourceId = signal('stock');
  const closed = signal(false);
  const first = signal<number | null>(0);
  const rows$ = signal(Array.from({ length: size }, (_, i) => String(i)));
  const currentFilter = signal(filter);
  const qtyType = signal('number');
  const openType = signal('checkbox');
  const viewDataGet = () => ({
    id: 'v',
    mode: 'table',
    sourceId: sourceId.value,
    columns: [{ id: 'open', hide: true }],
    filter: currentFilter.value,
  });
  const cellValueGet = vi.fn((rowId: string, id: string) => {
    const index = Number(rowId);
    if (id === 'open') return index % 5 === 0 && (index !== 0 || !closed.value);
    if (id === 'team') return index === 0 ? null : '__proto__';
    if (id === 'qty')
      return index === 0 ? first.value : index === 5 ? null : index;
    return null;
  });
  const dataSource = {
    calculationStatus,
    valuesState$,
    rows$,
    properties$: columns,
    propertyTypeGet: (id: string) =>
      id === 'open' ? openType.value : id === 'qty' ? qtyType.value : 'select',
    propertyDataGet: () => ({ options: [] }),
    propertyMetaGet: (type: string) =>
      Object.values(propertyModelPresets).find(p => p.type === type),
    viewMetaGet: () => ({ type: 'table' }),
    viewDataGet,
    cellValueGet,
  };
  const view = new TableSingleView(
    { dataSource, currentViewId$, viewDataGet } as unknown as ViewManager,
    'v'
  );
  const count = computed(() => calculateView(view, query));
  return {
    view,
    dataSource,
    status,
    rows$,
    currentViewId$,
    sourceId,
    closed,
    first,
    columns,
    currentFilter,
    qtyType,
    openType,
    count,
  };
}
