import { menu, type MenuConfig } from '@labre/affine-components/context-menu';
import type { Wording } from '@labre/affine-database-engine';
import { PlusIcon } from '@blocksuite/icons/lit';

import { ADD_ROW_WORDINGS } from './add-row-wordings.js';
import {
  type SeriesCommand,
  type SeriesViewState,
  shownPeriod,
} from './host.js';

/** The bar's `send` adds `ref`. */
export type AddRowCommand = Omit<
  Extract<SeriesCommand, { type: 'add-row' }>,
  'ref'
>;

/**
 * « Add an existing row » in the reading's menu: puts a row the shown, older
 * reading lacks into it, without its measures (PO, Dashboard V3). The host
 * lists only rows absent from that reading that this viewer may add, so an
 * empty list or the latest reading hides the entry. The row reads by its
 * title, never its id. The caller's `send` adds the view and reports a
 * refusal, as for every other gesture of the bar.
 */
export function addReadingRowMenu(
  t: Wording,
  series: SeriesViewState,
  send: (command: AddRowCommand) => unknown
): MenuConfig {
  const shown = shownPeriod(series);
  const rows = series.availableRows ?? [];
  const past = shown !== undefined && shown !== series.periods.at(-1);
  return menu.subMenu({
    name: t(ADD_ROW_WORDINGS.entry),
    prefix: PlusIcon(),
    testId: 'series-add-row',
    hide: () => !series.rights.correct || !past || rows.length === 0,
    options: {
      title: { text: t(ADD_ROW_WORDINGS.entry) },
      search: { placeholder: t(ADD_ROW_WORDINGS.search) },
      testId: 'series-add-row-menu',
      items: rows.map(row =>
        menu.action({
          name: row.title.trim() || t(ADD_ROW_WORDINGS.untitled),
          testId: `series-add-row-${row.id}`,
          select: () => {
            if (!shown) return;
            send({
              type: 'add-row',
              rowId: row.id,
              periodId: shown.id,
              // One intent per pick: a replay of it finds the same row.
              requestId: crypto.randomUUID(),
            });
          },
        })
      ),
    },
  });
}
