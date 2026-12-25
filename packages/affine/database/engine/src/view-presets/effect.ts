import { chartEffects } from './chart/effect.js';
import { feedEffects } from './feed/effect.js';
import { galleryEffects } from './gallery/effect.js';
import { kanbanEffects } from './kanban/effect.js';
import { listEffects } from './list/effect.js';
import { miniAppEffects } from './mini-app/effect.js';
import { tableEffects } from './table/effect.js';

export function viewPresetsEffects() {
  chartEffects();
  feedEffects();
  galleryEffects();
  kanbanEffects();
  listEffects();
  miniAppEffects();
  tableEffects();
}
