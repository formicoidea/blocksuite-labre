import { hostLocale, translateKey } from '@labre/affine-shared/services';
import type {
  DataSource,
  DataViewUILogicBase,
} from '@labre/affine-database-engine';
import { TableViewAreaSelection } from '@labre/affine-database-engine/view-presets';
import type { BlockStdScope } from '@labre/std';
import { html, nothing } from 'lit';

import { HostedDataSourceBase } from '../external-data-source.js';
import {
  DatabaseSeriesHostProvider,
  type SeriesViewRef,
  comparisonColumns,
  temporalPropertyIds,
} from './host.js';
import { popNewPeriodPanel, type SeriesChrome } from './new-period-panel.js';
import { DATABASE_SERIES_NEW } from './translations.js';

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

/**
 * « New reading » for the host's menu beside « New »
 * (`DatabaseNewRowMenuRequest.newReading`): the panel opens under that
 * menu's anchor and, once the reading is shown, enters the view the menu
 * came from. `undefined` when the view has no series the viewer may add a
 * reading to; the capsule's menu offers it in every case.
 */
export function seriesNewReading(
  std: BlockStdScope,
  dataSource: DataSource,
  blockId: string,
  viewId: string,
  anchor: HTMLElement,
  logic: () => DataViewUILogicBase | undefined
): { label: string; open: () => void } | undefined {
  const chrome = seriesChromeOf(std, dataSource, blockId, viewId);
  const series = chrome?.host.state(chrome.ref).peek();
  if (!chrome || !series?.enabled || !series.rights.createPeriod) {
    return undefined;
  }
  return {
    label: chrome.t(DATABASE_SERIES_NEW),
    open: () => {
      if (!anchor.isConnected) return;
      popNewPeriodPanel(anchor, chrome, series, () => {
        const current = logic();
        if (current?.view.id === viewId) {
          focusSeriesCell(current, temporalPropertyIds(series));
        }
      });
    },
  };
}

/**
 * The series capsule, an item of the view's toolbar row; nothing without
 * the host seam.
 */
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
    .comparisonView=${comparesInGrid(logic) ? logic.view : undefined}
    .onEnter=${(_: unknown, ids: string[]) => focusSeriesCell(logic, ids)}
  ></affine-database-series-bar>`;
}

/** A table compares in its own grid; the other views under the capsule. */
const comparesInGrid = (logic: DataViewUILogicBase) =>
  logic.view.type === 'table';

/**
 * The comparison drawn in place of a table view while its viewer compares
 * two readings (`affine-series-compare-grid`), for the block's
 * `viewPlaceholder`; `undefined` otherwise, and the view draws as usual,
 * editable. Read in the data view's render, so starting or stopping the
 * comparison redraws it.
 */
export function renderSeriesCompareGrid(
  std: BlockStdScope,
  dataSource: DataSource,
  blockId: string,
  logic: DataViewUILogicBase
) {
  if (!comparesInGrid(logic)) return undefined;
  const chrome = seriesChromeOf(std, dataSource, blockId, logic.view.id);
  const series = chrome?.host.state(chrome.ref).value;
  if (
    !chrome ||
    !series?.enabled ||
    !series.compareId ||
    !comparisonColumns(logic.view, series).length
  )
    return undefined;
  return html`<affine-series-compare-grid
    .chrome=${chrome}
    .series=${series}
    .view=${logic.view}
  ></affine-series-compare-grid>`;
}
