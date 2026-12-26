import { computed, type ReadonlySignal } from '@preact/signals-core';

import { createTraitKey } from '../traits/key.js';
import type { Row, SingleView } from '../view-manager/index.js';
import { evalSort } from './eval.js';
import type { Sort, SortBy } from './types.js';

export class SortManager {
  readonly sort$ = computed(
    () => this.view.criteria?.effective$.value.sort ?? this.shared$.value
  );

  hasSort$ = computed(() => (this.sort$.value?.sortBy?.length ?? 0) > 0);

  setSortList = (sortList: SortBy[]) => {
    const sort = {
      manuallySort: [],
      ...this.sort$.value,
      sortBy: sortList,
    };
    if (this.view.criteria) this.view.criteria.update({ sort });
    else this.ops.setSortList(sort);
  };

  sort = (rows: Row[]) => {
    if (!this.sort$.value) {
      return rows;
    }
    const compare = evalSort(this.sort$.value, this.view);
    if (!compare) {
      return rows;
    }
    const newRows = rows.slice();
    newRows.sort(compare);
    return newRows;
  };

  sortList$ = computed(() => this.sort$.value?.sortBy ?? []);

  constructor(
    private readonly shared$: ReadonlySignal<Sort | undefined>,
    readonly view: SingleView,
    private readonly ops: {
      setSortList: (sortList: Sort) => void;
    }
  ) {}
}

export const sortTraitKey = createTraitKey<SortManager>('sort');
