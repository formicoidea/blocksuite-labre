import type { TemplateCategory } from '@labre/affine-gfx-template/catalogue';

import { wardleyMaps } from './maps.js';

/** Composed maps, headless: ADR 0045, second amendment of 2026-12-11. */
export const wardleyComposedTemplateCategory: TemplateCategory = {
  name: 'Wardley',
  // Reuses the senior button's own key — see `TemplateCategory.nameKey`.
  nameKey: 'com.labre.framework.wardley',
  templates: wardleyMaps,
};
