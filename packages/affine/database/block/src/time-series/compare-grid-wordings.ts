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
} as const satisfies Record<string, ChromeWording>;
