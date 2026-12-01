import { menu } from '@labre/affine-components/context-menu';
import { WrapIcon } from '@blocksuite/icons/lit';
import { unsafeCSS } from 'lit';

import { DATA_VIEW_PROPERTY_WRAP } from '../../translations.js';
import type { Wording } from '../../core/utils/wording.js';
import type { TableProperty } from './table-view-manager.js';

/**
 * "Wrap text" in a table column's menu, beside "Hide In View": like it, it
 * writes this view only (labre recette of 2026-11-25). Off, the default, the
 * column's cells hold one line ending in an ellipsis.
 */
export const wrapToggleConfig = (column: TableProperty, wording: Wording) =>
  menu.dynamic(() => [
    menu.toggleSwitch({
      name: wording(DATA_VIEW_PROPERTY_WRAP),
      prefix: WrapIcon(),
      on: column.wrap$.value,
      onChange: on => column.wrapSet(on),
      testId: 'dv-column-wrap',
    }),
  ]);

/**
 * One line ending in an ellipsis for a cell of a column that does not wrap,
 * whatever its renderer draws (title, rich text, link, chips): every level
 * clips, since the inline editor holds the text in an inline-block that an
 * ellipsis on its line alone would hide whole. A cell being edited wraps, so
 * the caret is never scrolled out of sight. `!important` because the
 * inline editor writes `white-space: break-spaces` on its text spans' own
 * style. The cell's focus ring is drawn by the table's selection layer, outside the cell, so the clip never cuts
 * it; a button a renderer pins inside its own box stays inside it. Chips
 * keep their width and the row of chips is cut instead: shrunk together,
 * three tags read as three ellipses.
 */
export const cellWrapStyles = (tag: string) =>
  unsafeCSS(`
    ${tag}[data-wrap='false']:not([data-editing='true']) uni-lit * {
      white-space: nowrap !important;
      text-wrap: nowrap !important;
      text-overflow: ellipsis;
      overflow: hidden;
      flex-wrap: nowrap;
      min-width: 0;
      max-width: 100%;
    }
    ${tag}[data-wrap='false']:not([data-editing='true']) uni-lit .select-selected {
      flex-shrink: 0;
    }
  `);
