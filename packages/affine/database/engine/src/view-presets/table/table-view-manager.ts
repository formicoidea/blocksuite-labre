import {
  insertPositionToIndex,
  type InsertToPosition,
} from '@labre/affine-shared/utils';
import { computed, type ReadonlySignal } from '@preact/signals-core';

import { matchesFilter } from '../../core/filter/eval.js';
import { FilterTrait, filterTraitKey } from '../../core/filter/trait.js';
import type { FilterGroup } from '../../core/filter/types.js';
import { emptyFilterGroup } from '../../core/filter/utils.js';
import { groupPropertiesOps } from '../../core/group-by/group-properties.js';
import { GroupTrait, groupTraitKey } from '../../core/group-by/trait.js';
import { SortManager, sortTraitKey } from '../../core/sort/manager.js';
import { PropertyBase } from '../../core/view-manager/property.js';
import { type Row, RowBase } from '../../core/view-manager/row.js';
import {
  type SingleView,
  SingleViewBase,
} from '../../core/view-manager/single-view.js';
import type { ViewManager } from '../../core/view-manager/view-manager.js';
import { DEFAULT_COLUMN_MIN_WIDTH, DEFAULT_COLUMN_WIDTH } from './consts.js';
import type { TableViewData } from './define.js';

export class TableSingleView extends SingleViewBase<TableViewData> {
  propertiesRaw$ = computed(() => {
    return this.orderedPropertyIds(this.data$.value?.columns).map(id =>
      this.propertyGetOrCreate(id)
    );
  });

  properties$ = computed(() => {
    return this.propertiesRaw$.value.filter(property => !property.hide$.value);
  });

  /**
   * The leading columns the view asks to freeze (`frozenThrough`): none when
   * a person switched it off, `undefined` when nobody chose or when the
   * boundary is hidden or gone, which leaves it to the renderer.
   */
  frozenProperties$ = computed(() => {
    const through = this.data$.value?.frozenThrough;
    if (through === null) return [];
    const shown = this.properties$.value;
    const boundary = shown.findIndex(property => property.id === through);
    return boundary < 0 ? undefined : shown.slice(0, boundary + 1);
  });

  private readonly filter$ = computed(() => {
    return (
      this.criteria?.effective$.value.filter ??
      this.data$.value?.filter ??
      emptyFilterGroup
    );
  });

  private readonly groupBy$ = computed(() => {
    return this.data$.value?.groupBy;
  });

  private readonly sortList$ = computed(() => {
    return this.data$.value?.sort;
  });

  private readonly sortManager = this.traitSet(
    sortTraitKey,
    new SortManager(this.sortList$, this, {
      setSortList: sortList => {
        this.dataUpdate(data => {
          return {
            sort: {
              ...data.sort,
              ...sortList,
            },
          };
        });
      },
    })
  );

  detailProperties$ = computed(() => {
    return this.propertiesRaw$.value.filter(
      property => !property.workspace && property.type$.value !== 'title'
    );
  });

  filterTrait = this.traitSet(
    filterTraitKey,
    new FilterTrait(this.filter$, this, {
      filterSet: (filter: FilterGroup) => {
        this.dataUpdate(() => {
          return {
            filter,
          };
        });
      },
    })
  );

  groupTrait: GroupTrait = this.traitSet(
    groupTraitKey,
    new GroupTrait(this.groupBy$, this, {
      groupBySet: groupBy => {
        this.dataUpdate(() => {
          return {
            groupBy,
          };
        });
      },
      ...groupPropertiesOps(
        () => this.groupTrait.groupInfo$.value?.config,
        () => this.groupProperties,
        groupProperties => {
          this.dataUpdate(() => ({ groupProperties }));
        }
      ),
    })
  );

  /**
   * The view's title column: the stored one while it names a property of the
   * source, else the source's title property. A view stores its header when
   * it is created, and one created before a hosted source loaded its
   * properties (or before its source changed) stored no title, or a stale
   * one: its rows lost the open and "..." buttons (labre recette of the
   * 4.5.0, a hosted base inserted in a page). Read only, nothing is written.
   */
  mainProperties$ = computed(() => {
    const header = this.data$.value?.header;
    const properties = this.propertiesRaw$.value;
    const stored = header?.titleColumn;
    const titleColumn = properties.some(property => property.id === stored)
      ? stored
      : properties.find(property => property.type$.value === 'title')?.id;
    return header
      ? { ...header, titleColumn }
      : { titleColumn, iconColumn: 'type' };
  });

  readonly$ = computed(() => {
    return this.manager.readonly$.value;
  });

  /** Freezes the columns up to `propertyId`, or none with `null`. */
  freezeThrough(propertyId: string | null): void {
    this.dataUpdate(() => ({ frozenThrough: propertyId }));
  }

  get groupProperties() {
    return this.data$.value?.groupProperties ?? [];
  }

  get name(): string {
    return this.data$.value?.name ?? '';
  }

  override get type(): string {
    return this.data$.value?.mode ?? 'table';
  }

  constructor(viewManager: ViewManager, viewId: string) {
    super(viewManager, viewId);
  }

  isShow(rowId: string): boolean {
    return matchesFilter(this.filter$.value, this.propertiesRaw$.value, rowId);
  }

  propertyGetOrCreate(columnId: string): TableProperty {
    return new TableProperty(this, columnId);
  }

  override rowGetOrCreate(rowId: string): TableRow {
    return new TableRow(this, rowId);
  }

  override rowsMapping(rows: Row[]) {
    return this.sortManager.sort(super.rowsMapping(rows));
  }

  readonly computedProperties$: ReadonlySignal<TableColumnData[]> = computed(
    () => {
      return this.propertiesRaw$.value.map(property => {
        return {
          // Every key a column already stores survives a rewrite of another
          // (a key a newer client wrote, `wrap` before it), so a resize here
          // never drops a setting made elsewhere.
          ...property.viewData$.value,
          id: property.id,
          hide: property.hide$.value,
          width: property.width$.value,
          statCalcType: property.statCalcOp$.value,
        };
      });
    }
  );
}

type TableColumnData = TableViewData['columns'][number];

export class TableProperty extends PropertyBase {
  override hideSet(hide: boolean): void {
    this.viewDataUpdate(data => {
      return {
        ...data,
        hide,
      };
    });
  }
  override move(position: InsertToPosition): void {
    this.tableView.dataUpdate(() => {
      const columnIndex = this.tableView.computedProperties$.value.findIndex(
        v => v.id === this.id
      );
      if (columnIndex < 0) {
        return {};
      }
      const columns = [...this.tableView.computedProperties$.value];
      const [column] = columns.splice(columnIndex, 1);
      if (!column) return {};
      const index = insertPositionToIndex(position, columns);
      columns.splice(index, 0, column);
      return {
        columns,
      };
    });
  }

  hide$ = computed(() => {
    const hideFromViewData = this.viewData$.value?.hide;
    if (hideFromViewData != null) {
      return hideFromViewData;
    }
    if (this.workspace) return true;
    const defaultShow = this.meta$.value?.config.fixed?.defaultShow;
    if (defaultShow != null) {
      return !defaultShow;
    }
    return false;
  });

  /** Whether this column's cells wrap; one line with an ellipsis otherwise. */
  wrap$ = computed(() => this.viewData$.value?.wrap === true);

  /** Stores `wrap: true`, or removes the key: off is the absent default. */
  wrapSet(wrap: boolean): void {
    if (this.wrap$.peek() === wrap) return;
    this.tableView.dataUpdate(() => ({
      columns: this.tableView.computedProperties$.value.map(column => {
        if (column.id !== this.id) return column;
        const { wrap: _, ...rest } = column;
        return wrap ? { ...rest, wrap: true } : rest;
      }),
    }));
  }

  statCalcOp$ = computed(() => {
    return this.viewData$.value?.statCalcType;
  });

  width$: ReadonlySignal<number> = computed(() => {
    const column = this.viewData$.value;
    if (column?.width != null) {
      return column.width;
    }
    const type = this.type$.value;
    if (type === 'title') {
      return 260;
    }
    return DEFAULT_COLUMN_WIDTH;
  });

  get minWidth() {
    return this.meta$.value?.config.minWidth ?? DEFAULT_COLUMN_MIN_WIDTH;
  }

  constructor(
    private readonly tableView: TableSingleView,
    columnId: string
  ) {
    super(tableView as SingleView, columnId);
  }

  viewDataUpdate(
    updater: (viewData: TableColumnData) => Partial<TableColumnData>
  ): void {
    this.tableView.dataUpdate(() => {
      return {
        columns: this.tableView.computedProperties$.value.map(v =>
          v.id === this.id ? { ...v, ...updater(v) } : v
        ),
      };
    });
  }

  viewData$ = computed(() => {
    return this.tableView.data$.value?.columns.find(v => v.id === this.id);
  });

  updateStatCalcOp(type?: string): void {
    this.viewDataUpdate(data => {
      return {
        ...data,
        statCalcType: type,
      };
    });
  }

  updateWidth(width: number): void {
    this.viewDataUpdate(data => {
      return {
        ...data,
        width,
      };
    });
  }
}
export class TableRow extends RowBase {
  override move(
    position: InsertToPosition,
    fromGroup?: string,
    toGroup?: string
  ): void {
    if (toGroup == null) {
      super.move(position);
      return;
    }
    this.tableView.groupTrait.moveCardTo(
      this.rowId,
      fromGroup,
      toGroup,
      position
    );
  }
  constructor(
    readonly tableView: TableSingleView,
    rowId: string
  ) {
    super(tableView, rowId);
  }
}
