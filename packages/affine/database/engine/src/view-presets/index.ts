import { chartViewMeta } from './chart/index.js';
import { feedViewMeta } from './feed/index.js';
import { galleryViewMeta } from './gallery/index.js';
import { kanbanViewMeta } from './kanban/index.js';
import { listViewMeta } from './list/index.js';
import { miniAppViewMeta } from './mini-app/renderer.js';
import { tableViewMeta } from './table/index.js';

export * from './chart/index.js';
export * from './convert.js';
export * from './feed/index.js';
export * from './flat/flat-view-manager.js';
export * from './gallery/index.js';
export * from './kanban/index.js';
export * from './list/index.js';
export * from './mini-app/define.js';
export * from './mini-app/renderer.js';
export * from './table/index.js';

export const viewPresets = {
  tableViewMeta: tableViewMeta,
  kanbanViewMeta: kanbanViewMeta,
  galleryViewMeta: galleryViewMeta,
  listViewMeta: listViewMeta,
  feedViewMeta,
  chartViewMeta,
  miniAppViewMeta,
};
