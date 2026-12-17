import type { ChromeWording } from '@labre/affine-shared/services';

/** The comparison drawn in the table itself (PO recette, Dashboard V3). */
export const COMPARE_GRID_WORDINGS = {
  grid: [
    'com.labre.database.series.compare.grid',
    'Comparison of {{shown}} with {{compared}}, read-only',
  ],
  changeTitle: [
    'com.labre.database.series.compare.grid.change-title',
    '{{shown}} minus {{compared}}',
  ],
  absent: ['com.labre.database.series.compare.grid.absent', 'Absent'],
  absentTitle: [
    'com.labre.database.series.compare.grid.absent-title',
    'This row is not in the compared reading',
  ],
  property: [
    'com.labre.database.series.compare.grid.property',
    'Property to compare',
  ],
  /** Over the shown reading's column: the table's own date. */
  shownGroup: [
    'com.labre.database.series.compare.grid.shown-group',
    'Shown date',
  ],
  /** Over the compared reading's column, the one shaded. */
  comparedGroup: [
    'com.labre.database.series.compare.grid.compared-group',
    'Reference date',
  ],
} as const satisfies Record<string, ChromeWording>;
