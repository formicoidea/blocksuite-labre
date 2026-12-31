import { bindOpenDocGestures } from '@labre/affine-components/open-doc-dropdown-menu';
import type { BaseCellRenderer } from '@labre/affine-database-engine';
import { asksOpenDocMode } from '@labre/affine-shared/services';

import { relationHostOfView } from './host.js';

type Cell = Pick<BaseCellRenderer, 'view' | 'chromeStd'>;

/**
 * The click and the keys (Enter, Space) of a chip that opens a page through
 * the relation host. The chip also carries `data-open-doc`, its page: the row
 * behind it stays closed, and `bindPageChips` finds it.
 */
export const openPageChip = (cell: Cell, docId: string) => (event: Event) => {
  if (event instanceof KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
  } else if (
    event instanceof MouseEvent &&
    cell.chromeStd &&
    asksOpenDocMode(cell.chromeStd, event)
  ) {
    return;
  }
  event.stopPropagation();
  relationHostOfView(cell.view)?.openRow(docId);
};

/** The other ways to open the chips of a cell, once the host lists them. */
export const bindPageChips = (cell: BaseCellRenderer) => {
  if (!cell.chromeStd) return;
  bindOpenDocGestures(cell, {
    std: cell.chromeStd,
    disposables: cell.disposables,
    target: ({ target }) => {
      const pageId =
        target instanceof Element &&
        target.closest<HTMLElement>('[data-open-doc]')?.dataset.openDoc;
      return pageId
        ? {
            pageId,
            open: mode => relationHostOfView(cell.view)?.openRow(pageId, mode),
          }
        : null;
    },
  });
};
