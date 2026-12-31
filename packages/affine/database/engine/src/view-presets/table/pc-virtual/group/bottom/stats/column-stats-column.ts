import { DatabaseColumnStatsCell } from '../../../../stats/column-stats-column';

/** The table's totals cell, under the virtual table's own tag. */
export class VirtualDatabaseColumnStatsCell extends DatabaseColumnStatsCell {}

declare global {
  interface HTMLElementTagNameMap {
    'affine-database-virtual-column-stats-cell': VirtualDatabaseColumnStatsCell;
  }
}
