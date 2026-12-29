import type { Group } from '../../../core/group-by/trait.js';
import type { ColumnTotalInput } from '../../../core/statistics/column-total.js';
import type { Cell } from '../../../core/view-manager/cell.js';
import type { Property } from '../../../core/view-manager/property.js';
import { numberLocale } from '../../../property-presets/number/utils/locale.js';

/** The cells a footer totals: its group's, or the whole view's. */
export const totalledCells = (column: Property, group?: Group): Cell[] =>
  group
    ? group.rows.map(row => column.cellGetOrCreate(row.rowId))
    : column.cells$.value;

/** How a footer writes its total: as the column's own cells are. */
export function totalFormat(
  column: Property,
  group?: Group
): Pick<ColumnTotalInput, 'numberFormat' | 'locale'> {
  if (!column.view.featureFlags$.value.enable_number_formatting) return {};
  return {
    numberFormat: column.meta$.value?.config.numberFormat?.({
      data: column.data$.value,
      rawValues: totalledCells(column, group).map(cell => cell.value$.value),
    }),
    locale: numberLocale(column.view),
  };
}
