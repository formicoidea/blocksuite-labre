import { hostLocale, translateKey } from '@labre/affine-shared/services';
import type {
  DataSource,
  DataViewUILogicBase,
} from '@labre/affine-database-engine';
import { TableViewAreaSelection } from '@labre/affine-database-engine/view-presets';
import type { BlockStdScope } from '@labre/std';
import { html, nothing } from 'lit';

import { HostedDataSourceBase } from '../external-data-source.js';
import { DatabaseSeriesHostProvider, type SeriesViewRef } from './host.js';
import type { SeriesChrome } from './new-period-panel.js';

/** `Intl`'s choice when the host names no locale. */
const DEFAULT_LOCALE = 'en';

/** The chrome of `viewId`'s series, or `undefined` with no host seam. */
export function seriesChromeOf(
  std: BlockStdScope,
  dataSource: DataSource,
  blockId: string,
  viewId: string
): SeriesChrome | undefined {
  const host = std.getOptional(DatabaseSeriesHostProvider);
  if (!host) return undefined;
  const sourceId =
    dataSource instanceof HostedDataSourceBase
      ? dataSource.currentSourceId$.value
      : undefined;
  const ref: SeriesViewRef = {
    docId: std.store.id,
    blockId,
    viewId,
    ...(sourceId === undefined ? {} : { sourceId }),
  };
  return {
    host,
    ref,
    t: ([key, fallback], params) => translateKey(std, key, fallback, params),
    locale: hostLocale(std) ?? DEFAULT_LOCALE,
  };
}

/** A table's UI logic, by shape: the selection the table view draws. */
interface TableLogic {
  selectionController: { selection: unknown };
  view: {
    properties$: { peek(): readonly { id: string }[] };
    groupTrait?: {
      visibleGroups$: { peek(): readonly { key: string }[] | undefined };
    };
  };
}

const isTableLogic = (logic: unknown): logic is TableLogic =>
  typeof logic === 'object' &&
  logic !== null &&
  'selectionController' in logic &&
  'view' in logic;

/**
 * « Create and enter » (PRD J): the first variable cell of the first drawn
 * row, in editing, on a table; the view's own first cell elsewhere.
 * ponytail: the first visible group, folded or not; `firstDrawnRow` of the
 * engine once it is exported.
 */
export function focusSeriesCell(
  logic: DataViewUILogicBase,
  propertyIds: readonly string[]
) {
  requestAnimationFrame(() => {
    if (!isTableLogic(logic)) {
      logic.focusFirstCell();
      return;
    }
    const columnIndex = logic.view.properties$
      .peek()
      .findIndex(p => propertyIds.includes(p.id));
    if (columnIndex < 0) {
      logic.focusFirstCell();
      return;
    }
    const groupKey = logic.view.groupTrait?.visibleGroups$.peek()?.[0]?.key;
    // The table's own API, as its `editRowTitle` uses it.
    const controller = logic.selectionController;
    controller.selection = TableViewAreaSelection.create({
      ...(groupKey === undefined ? {} : { groupKey }),
      focus: { rowIndex: 0, columnIndex },
      isEditing: true,
    });
  });
}

/** The header's series bar; nothing without the host seam. */
export function renderSeriesBar(
  std: BlockStdScope,
  dataSource: DataSource,
  blockId: string,
  logic: DataViewUILogicBase | undefined
) {
  if (!logic) return nothing;
  const chrome = seriesChromeOf(std, dataSource, blockId, logic.view.id);
  if (!chrome) return nothing;
  return html`<affine-database-series-bar
    .chrome=${chrome}
    .onEnter=${(_: unknown, ids: string[]) => focusSeriesCell(logic, ids)}
  ></affine-database-series-bar>`;
}
