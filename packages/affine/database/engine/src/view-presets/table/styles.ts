import { css } from '@labre/affine-shared/styles';
import { cssVarV2 } from '@toeverything/theme/v2';

/**
 * What a read-only table differs by from an editable one, and the only thing:
 * its column separators (PO rule of 2026-12-17: without them a table reads
 * more easily). The root of a table whose view is read-only sets it
 * transparent, so every separator keeps its 1px and the geometry, row rules,
 * focus, headers and density stay those of the editable table. A table with
 * computed columns is not read-only: only `view.readonly$` counts.
 */
export const COLUMN_DIVIDER = '--dv-column-divider';

export const columnDividerColor = (fallback: string) =>
  `var(${COLUMN_DIVIDER}, ${fallback})`;

export const readonlyTableDividers = (host: HTMLElement, readonly: boolean) => {
  if (readonly) host.style.setProperty(COLUMN_DIVIDER, 'transparent');
  else host.style.removeProperty(COLUMN_DIVIDER);
};

export const cellDivider = css({
  height: '100%',
  width: '1px',
  backgroundColor: columnDividerColor(cssVarV2.database.border),
});
