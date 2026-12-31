import type { GroupBy, GroupProperty } from '../../core/common/types.js';
import type { FilterGroup } from '../../core/filter/types.js';
import type { Sort } from '../../core/sort/types.js';
import { type BasicViewDataType, viewType } from '../../core/view/data-view.js';
import { VIEW_NAME_TABLE } from '../../translations.js';
import { TableSingleView } from './table-view-manager.js';

export const tableViewType = viewType('table');

export type TableViewColumn = {
  id: string;
  width: number;
  statCalcType?: string;
  hide?: boolean;
  /**
   * Whether this column's cells wrap onto several lines (`true`) or hold one
   * line ending in an ellipsis (absent, the default). Written only as `true`,
   * removed when switched off, so a view that never used it stores nothing
   * (ADR 0035 amendment of 2026-12-01). A client that does not know the key
   * ignores it; the table keeps every key of a column it rewrites.
   */
  wrap?: boolean;
};
type DataType = {
  columns: TableViewColumn[];
  filter: FilterGroup;
  groupBy?: GroupBy;
  groupProperties?: GroupProperty[];
  sort?: Sort;
  header?: {
    titleColumn?: string;
    iconColumn?: string;
    imageColumn?: string;
  };
  /**
   * The last of the leading columns that stay in place while the others
   * scroll, for everyone (ADR 0070). It names a property, so the boundary
   * follows it when it moves, waits while it is hidden, and is ignored once
   * it is deleted. `null`: nothing is frozen. Absent, the default: each
   * renderer's own rule (the phone keeps its title), nothing is written.
   */
  frozenThrough?: string | null;
};
export type TableViewData = BasicViewDataType<
  typeof tableViewType.type,
  DataType
>;
export const tableViewModel = tableViewType.createModel<TableViewData>({
  defaultName: VIEW_NAME_TABLE[1],
  defaultNameKey: VIEW_NAME_TABLE[0],
  dataViewManager: TableSingleView,
  defaultData: viewManager => {
    return {
      mode: 'table',
      columns: [],
      filter: {
        type: 'group',
        op: 'and',
        conditions: [],
      },
      header: {
        titleColumn: viewManager.dataSource.properties$.value.find(
          id => viewManager.dataSource.propertyTypeGet(id) === 'title'
        ),
        iconColumn: 'type',
      },
    };
  },
});
