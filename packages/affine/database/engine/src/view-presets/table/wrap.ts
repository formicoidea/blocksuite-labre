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
 * One line ending in an ellipsis for a cell of a column that does not wrap.
 * Only what holds text clips: the inline editor (title, rich text), the link
 * and the row of chips, at every level, since the inline editor holds its
 * text in an inline-block that an ellipsis on its line alone would hide
 * whole. Every other renderer (checkbox and its animation, progress, the
 * title's icon) draws as before. A cell being edited wraps, so the caret is
 * never scrolled out of sight. `!important` because the inline editor writes
 * `white-space: break-spaces` on its text spans' own style. The cell's focus
 * ring is drawn by the table's selection layer, outside the cell, so the clip
 * never cuts it. Chips keep their width and the row of chips is cut instead:
 * shrunk together, three tags read as three ellipses. The plain-text cell (a
 * hosted source's text and title) is one line on its own, so a column set
 * to wrap lifts its rule instead; its editor stays a one-line input
 * (labre recette of the 4.5.0).
 */
export const cellWrapStyles = (tag: string) => {
  const cell = `${tag}[data-wrap='false']:not([data-editing='true']) uni-lit`;
  const text = [
    'rich-text',
    'affine-database-link-cell',
    '.affine-select-cell-container',
  ];
  return unsafeCSS(`
    ${text.map(t => `${cell} ${t}, ${cell} ${t} *`).join(', ')} {
      white-space: nowrap !important;
      text-wrap: nowrap !important;
      text-overflow: ellipsis;
      overflow: hidden;
      flex-wrap: nowrap;
      min-width: 0;
      max-width: 100%;
    }
    ${cell} .select-selected {
      flex-shrink: 0;
    }
    ${tag}[data-wrap='true'] affine-database-text-cell span {
      white-space: normal;
      overflow-wrap: anywhere;
    }
  `);
};
