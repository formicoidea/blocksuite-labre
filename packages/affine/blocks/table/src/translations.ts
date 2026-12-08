import type { ChromeWording } from '@labre/affine-shared/services';

/**
 * This package's own wordings, declared beside the code that renders them —
 * the two header toggles of the row and column menus (ADR 0043). The menus'
 * older labels ("Insert Left", "Delete"…) are still literals held by
 * `literals.baseline.json`; they move here in their own pass.
 */

export const TABLE_HEADER_ROW: ChromeWording = [
  'com.labre.table.header-row',
  'Header row',
];

export const TABLE_HEADER_COLUMN: ChromeWording = [
  'com.labre.table.header-column',
  'Header column',
];

/**
 * The "/" menu's Table item (#804), declared the way the callout's is: the
 * item keeps `name: 'Table'` as its search key and resolves these for display.
 */
export const TABLE_SLASH_NAME: ChromeWording = [
  'com.labre.table.slash-menu.name',
  'Table',
];

export const TABLE_SLASH_DESCRIPTION: ChromeWording = [
  'com.labre.table.slash-menu.description',
  'Create a simple table.',
];

/** The tooltip caption repeats the item's name, as the callout's does. */
export const TABLE_SLASH_CAPTION = TABLE_SLASH_NAME;

/**
 * Every wording declared above, in declaration order — walked by
 * `PACKAGE_WORDINGS` in `packages/affine/all/src/translations.ts`.
 */
export const TABLE_WORDINGS: readonly ChromeWording[] = [
  TABLE_HEADER_ROW,
  TABLE_HEADER_COLUMN,
  TABLE_SLASH_NAME,
  TABLE_SLASH_DESCRIPTION,
];
