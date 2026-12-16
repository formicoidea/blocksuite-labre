import type { ChromeWording } from '@labre/affine-shared/services';

/** « Add an existing row » to an older reading (PO, Dashboard V3). */
export const ADD_ROW_WORDINGS = {
  entry: ['com.labre.database.series.add-row', 'Add an existing row'],
  search: ['com.labre.database.series.add-row.search', 'Find a row'],
  untitled: ['com.labre.database.series.add-row.untitled', 'Untitled'],
} as const satisfies Record<string, ChromeWording>;
