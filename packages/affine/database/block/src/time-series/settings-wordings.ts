import type { ChromeWording } from '@labre/affine-shared/services';

/**
 * « Track over time » drawn as the other view settings menus (PO recette,
 * Dashboard V3): a back arrow instead of « Cancel », short field labels, the
 * explanations in (i) tooltips. The tooltips reuse the former hints' keys.
 */
export const SETTINGS_WORDINGS = {
  back: ['com.labre.database.series.settings.back', 'Back to view settings'],
  current: ['com.labre.database.series.settings.current', 'Current values'],
  tracked: ['com.labre.database.series.settings.tracked', 'Tracked properties'],
} as const satisfies Record<string, ChromeWording>;
