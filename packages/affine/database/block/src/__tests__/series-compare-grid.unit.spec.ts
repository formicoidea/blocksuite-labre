/**
 * The comparison of two readings drawn as the table itself (PO recette of
 * Dashboard V3: the smaller grid above the table was rejected).
 *
 * What it would have caught:
 * - a second grid beside the table, or the editable table left under the
 *   comparison: on a table view the block draws the grid alone;
 * - the grid taking another view's place, or staying once the comparison
 *   stops (the table must come back, editable);
 * - rows in another order or set than the view's (filter, sort, search);
 * - the compared property drawn elsewhere than in its column's place, or
 *   the change read the wrong way round (it is shown minus compared);
 * - an empty measure, a zero and a row the compared reading lacks drawn
 *   alike;
 * - the two dates cut (« Quant… Dec 15, 2… » against « Quanti… Dec 8, 20… »),
 *   the change's header as long as its formula, the property's name
 *   repeated when it is the only one, and a row twice the table's height
 *   (the title wrapped outside the table's cell box): PO recette, Stock;
 * - a click, a key or a paste reaching a cell's renderer or one of its
 *   controls, which could write;
 * - the choice between variable numbers not asking the host again;
 * - a column separator painted: the grid is read-only, and a read-only table
 *   differs from an editable one by its separators alone (PO rule of
 *   2026-12-17), each kept 1px wide so the columns stay the table's;
 * - nowhere to look (PO recette of 2026-12-17): the compared reading's
 *   column not set apart under a « Reference date » label, beside « Shown
 *   date », or a change tinted whatever its sign: a rise and a fall are
 *   marked, a zero is not, and an empty measure or a row the compared
 *   reading lacks is never marked as a fall.
 */
import { effects as contextMenuEffects } from '@labre/affine-components/context-menu';
import { effects as dataViewEffects } from '@labre/affine-database-engine/effects';
import type { SingleView } from '@labre/affine-database-engine';
import {
  DatabaseBlockSchemaExtension,
  type DatabaseBlockModel,
  NoteBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import { FeatureFlagService } from '@labre/affine-shared/services';
import type { BlockStdScope } from '@labre/std';
import { Text } from '@labre/store';
import { TestWorkspace } from '@labre/store/test';
import { signal } from '@preact/signals-core';
import { LitElement } from 'lit';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { DatabaseBlockDataSource } from '../data-source.js';
import { HeaderAreaTextCell } from '../properties/title/text.js';
import {
  changeKind,
  type DatabaseSeriesCompareGrid,
} from '../time-series/compare-grid.js';
import { seriesEffects } from '../time-series/effects.js';
import {
  type DatabaseSeriesHost,
  DatabaseSeriesHostProvider,
  type SeriesComparisonTable,
  type SeriesViewState,
} from '../time-series/host.js';
import { renderSeriesCompareGrid } from '../time-series/mount.js';

beforeAll(() => {
  if (!customElements.get('affine-data-view-renderer')) dataViewEffects();
  if (!customElements.get('affine-menu')) contextMenuEffects();
  // The title column's renderer, without the block's other effects; its
  // rich text is the editor's, absent here.
  if (!customElements.get('rich-text')) {
    customElements.define('rich-text', class extends LitElement {});
  }
  if (!customElements.get('data-view-header-area-text')) {
    customElements.define('data-view-header-area-text', HeaderAreaTextCell);
  }
  if (!customElements.get('affine-database-series-bar')) seriesEffects();
});

afterEach(() => {
  document.body.innerHTML = '';
});

const YEAR = 2026;
const DECEMBER = 11;
const EIGHTH = 8;
const DEC_1 = Date.UTC(YEAR, DECEMBER, 1);
const DEC_8 = Date.UTC(YEAR, DECEMBER, EIGHTH);
/** The values of the four rows in the shown and the compared readings. */
const SHOWN = { a: 4, b: 0, d: 2 } as const;
const COMPARED = { a: 3, b: 0, c: 5 } as const;
const VALUE_STEP = 12;
/** The comparison's three columns, then the column after them. */
const LAST_FOUR = -4;
const TWO_ASKED = 2;
/** The table's row, without its 1px border. */
const ROW_HEIGHT = 34;

function model(): DatabaseBlockModel {
  const collection = new TestWorkspace({ id: 'series-compare-grid' });
  collection.meta.initialize();
  const doc = collection.createDoc('doc0');
  doc.load();
  const store = doc.getStore({
    extensions: [
      RootBlockSchemaExtension,
      NoteBlockSchemaExtension,
      ParagraphBlockSchemaExtension,
      DatabaseBlockSchemaExtension,
      FeatureFlagService,
    ],
  });
  const rootId = store.addBlock('affine:page', { title: new Text('page') });
  const noteId = store.addBlock('affine:note', {}, rootId);
  const databaseId = store.addBlock(
    'affine:database',
    { title: new Text('Stock') },
    noteId
  );
  return store.getModelById(databaseId) as DatabaseBlockModel;
}

/** A table whose quantities 4, 0, empty, 2 are the shown reading's. */
function table() {
  const ds = new DatabaseBlockDataSource(model());
  const viewId = ds.viewManager.viewAdd('table');
  ds.viewManager.setCurrentView(viewId);
  const quantity = ds.propertyAdd('end', { type: 'number', name: 'Quantity' });
  const value = ds.propertyAdd('end', { type: 'number', name: 'Value' });
  if (!quantity || !value) throw new Error('properties not added');
  const rows = ['a', 'b', 'c', 'd'].map(() => ds.rowAdd('end'));
  const view = ds.viewManager.viewGet(viewId);
  if (!view) throw new Error('view not added');
  const quantities = [SHOWN.a, SHOWN.b, undefined, SHOWN.d];
  rows.forEach((rowId, i) => {
    const q = quantities[i];
    if (q !== undefined) view.cellGetOrCreate(rowId, quantity).valueSet(q);
    view.cellGetOrCreate(rowId, value).valueSet((i + 1) * VALUE_STEP);
  });
  return { ds, view, quantity, value, rows };
}

function state(
  quantity: string,
  value: string,
  compareId: string | null = 'p1',
  valueTracked = true
): SeriesViewState {
  return {
    enabled: true,
    axis: { kind: 'absolute', timeZone: 'UTC' },
    step: { amount: 1, unit: 'week' },
    properties: [
      { id: quantity, name: 'Quantity', temporal: true },
      { id: value, name: 'Value', temporal: valueTracked },
    ],
    periods: [
      { id: 'p1', position: DEC_1 },
      { id: 'p2', position: DEC_8 },
    ],
    ...(compareId ? { compareId } : {}),
    rights: { configure: true, createPeriod: true, correct: true },
  };
}

/** Shown 8 déc., compared 1 déc.: 4 then 3, 0 and 0, empty then 5, absent. */
function comparison(propertyId: string, rows: string[]): SeriesComparisonTable {
  const [a = '', b = '', c = '', d = ''] = rows;
  return {
    propertyId,
    expected: rows.length,
    rows: [
      {
        rowId: a,
        title: 'A',
        shown: SHOWN.a,
        compared: COMPARED.a,
        change: SHOWN.a - COMPARED.a,
      },
      {
        rowId: b,
        title: 'B',
        shown: SHOWN.b,
        compared: COMPARED.b,
        change: SHOWN.b - COMPARED.b,
      },
      { rowId: c, title: 'C', shown: null, compared: COMPARED.c, change: null },
      {
        rowId: d,
        title: 'D',
        shown: SHOWN.d,
        compared: null,
        change: null,
        inCompared: false,
      },
    ],
  };
}

function fakeHost(series: SeriesViewState, rows: string[]) {
  const asked: string[] = [];
  const state$ = signal(series);
  const host: DatabaseSeriesHost = {
    state: () => state$,
    draft: async () => ({ position: DEC_8, rows: rows.length }),
    compare: async (_ref, propertyId) => {
      asked.push(propertyId);
      return comparison(propertyId, rows);
    },
    run: async () => ({ status: 'done' }),
  };
  return { host, asked, state$ };
}

const chrome = (host: DatabaseSeriesHost) => ({
  host,
  ref: { docId: 'doc', blockId: 'block', viewId: 'view' },
  t: ([, fallback]: readonly [string, string], params?: object) =>
    Object.entries(params ?? {}).reduce(
      (text, [key, value]) => text.replace(`{{${key}}}`, String(value)),
      fallback
    ),
  locale: 'en',
});

async function mount(
  view: SingleView,
  series: SeriesViewState,
  host: DatabaseSeriesHost
) {
  const grid = document.createElement(
    'affine-series-compare-grid'
  ) as DatabaseSeriesCompareGrid;
  grid.chrome = chrome(host);
  grid.series = series;
  grid.view = view;
  document.body.append(grid);
  await vi.waitUntil(() => typeof grid.result === 'object' && grid.result);
  await grid.updateComplete;
  return grid;
}

/** A header as read: its name, then its reading when it has one. */
const headers = (grid: HTMLElement) =>
  [...grid.querySelectorAll('[role="columnheader"]')].map(h =>
    [...h.querySelectorAll('.scg-name, .scg-period')]
      .map(part => part.textContent?.trim())
      .join(' ')
  );

const rowIds = (grid: HTMLElement) =>
  [...grid.querySelectorAll('[role="row"][data-row-id]')].map(
    r => (r as HTMLElement).dataset['rowId']
  );

/** The three comparison cells of a row: shown, compared, change. */
const compared = (grid: HTMLElement, rowId: string) =>
  [
    ...grid.querySelectorAll(
      `[data-row-id="${rowId}"] [data-column-kind]:not([data-column-kind="cell"])`
    ),
  ].map(cell => cell.textContent?.trim());

describe('the comparison of a table', () => {
  it('replaces only a table, and only while it compares', () => {
    const { ds, view, quantity, value, rows } = table();
    const { host, state$ } = fakeHost(state(quantity, value), rows);
    const std = {
      getOptional: (id: unknown) =>
        id === DatabaseSeriesHostProvider ? host : null,
      store: { id: 'doc' },
    } as unknown as BlockStdScope;
    const draw = (logic: unknown) =>
      renderSeriesCompareGrid(std, ds, 'block', logic as never);

    expect(draw({ view })).toBeDefined();
    view.propertyGetOrCreate(quantity).hideSet(true);
    expect(draw({ view })).toBeDefined();
    view.propertyGetOrCreate(value).hideSet(true);
    expect(draw({ view })).toBeUndefined();
    view.propertyGetOrCreate(quantity).hideSet(false);
    expect(draw({ view: { id: view.id, type: 'kanban' } })).toBeUndefined();
    state$.value = state(quantity, value, null);
    expect(draw({ view })).toBeUndefined();
  });

  it('never requests or offers a hidden measure, including while the grid is open', async () => {
    const { view, quantity, value, rows } = table();
    view.propertyGetOrCreate(quantity).hideSet(true);
    const series = state(quantity, value);
    const { host, asked } = fakeHost(series, rows);
    const grid = await mount(view, series, host);
    expect(asked).toEqual([value]);
    expect(
      grid.querySelector('[data-testid="series-compare-property"]')
    ).toBeNull();
    view.propertyGetOrCreate(quantity).hideSet(false);
    view.propertyGetOrCreate(value).hideSet(true);
    await vi.waitFor(() => expect(asked).toEqual([value, quantity]));
    expect(
      grid.querySelector('[data-testid="series-compare-property"]')
    ).toBeNull();
  });

  it('draws one grid: the view’s columns, the property as shown, compared and change', async () => {
    const { view, quantity, value, rows } = table();
    const series = state(quantity, value);
    const grid = await mount(view, series, fakeHost(series, rows).host);

    expect(grid.querySelectorAll('[role="table"]')).toHaveLength(1);
    const titles = headers(grid);
    expect(titles.slice(LAST_FOUR)).toEqual([
      'Quantity Dec 8, 2026',
      'Dec 1, 2026',
      'Change',
      'Value',
    ]);
    expect(rowIds(grid)).toEqual(view.rows$.value.map(r => r.rowId));
  });

  it('tells an absent row, an empty measure and a zero apart', async () => {
    const { ds, view, quantity, value, rows } = table();
    const series = state(quantity, value);
    const grid = await mount(view, series, fakeHost(series, rows).host);
    const [a = '', b = '', c = '', d = ''] = rows;

    expect(compared(grid, a)).toEqual(['4', '3', '+1']);
    expect(compared(grid, b)).toEqual(['0', '0', '0']);
    expect(compared(grid, c)).toEqual(['—', '5', '—']);
    expect(compared(grid, d)).toEqual(['2', 'Absent', '—']);

    // The latest view also shows new rows with no observation in either reading.
    const fresh = ds.rowAdd('end');
    await vi.waitUntil(() => rowIds(grid).includes(fresh));
    expect(compared(grid, fresh)).toEqual(['—', 'Absent', '—']);
  });

  it('follows the view’s search and order', async () => {
    const { view, quantity, value, rows } = table();
    const series = state(quantity, value);
    const grid = await mount(view, series, fakeHost(series, rows).host);
    const [a = '', , , d = ''] = rows;

    view.rowGetOrCreate(d).move('start');
    await grid.updateComplete;
    expect(rowIds(grid)[0]).toBe(d);

    // The search tool's own call (`SingleViewBase.setSearch`).
    (view as SingleView & { setSearch(text: string): void }).setSearch('48');
    await grid.updateComplete;
    expect(rowIds(grid)).toEqual([d]);
    expect(rowIds(grid)).not.toContain(a);
  });

  it('names the only tracked property once: the headers carry the two dates', async () => {
    const { view, quantity, value, rows } = table();
    const series = state(quantity, value, 'p1', false);
    const grid = await mount(view, series, fakeHost(series, rows).host);

    expect(headers(grid).slice(LAST_FOUR)).toEqual([
      'Dec 8, 2026',
      'Dec 1, 2026',
      'Change',
      'Value',
    ]);
    expect(
      grid.querySelector('[data-testid="series-compare-property"]')
    ).toBeNull();
    const title = (kind: string) =>
      grid
        .querySelector(`[role="columnheader"][data-column-kind="${kind}"]`)
        ?.getAttribute('title');
    expect(title('shown')).toBe('Quantity · Dec 8, 2026');
    expect(title('compared')).toBe('Quantity · Dec 1, 2026');
    expect(title('change')).toBe('Dec 8, 2026 minus Dec 1, 2026');
  });

  it('draws a cell in the table’s box and lets the readings grow to their date', async () => {
    const { view, quantity, value, rows } = table();
    const series = state(quantity, value);
    const grid = await mount(view, series, fakeHost(series, rows).host);

    const tracks =
      grid.querySelector<HTMLElement>('[role="table"]')?.style
        .gridTemplateColumns;
    // Gutter, title, the three comparison columns, Value, the filler.
    expect(tracks).toBe(
      '24px 261px minmax(181px, max-content) minmax(181px, max-content) ' +
        'minmax(101px, max-content) 181px minmax(40px, 1fr)'
    );
    const value$ = grid.querySelector<HTMLElement>('.scg-value');
    expect(value$?.dataset['wrap']).toBe('false');
    expect(value$?.querySelector<HTMLElement>('uni-lit')?.style.display).toBe(
      'contents'
    );
    // The table's line: 34px, then its border (themed, absent here).
    grid
      .querySelectorAll<HTMLElement>('[role="row"][data-row-id]')
      .forEach(row => expect(row.clientHeight).toBe(ROW_HEIGHT));
    // Each date whole, never cut by an ellipsis.
    grid
      .querySelectorAll<HTMLElement>('.scg-period')
      .forEach(period =>
        expect(period.scrollWidth).toBeLessThanOrEqual(period.clientWidth)
      );
  });

  it('keeps each column separator’s width but paints none', async () => {
    const { view, quantity, value, rows } = table();
    const series = state(quantity, value);
    const grid = await mount(view, series, fakeHost(series, rows).host);
    const cells = grid.querySelectorAll<HTMLElement>('.scg-th, .scg-td');

    expect(cells.length).toBeGreaterThan(0);
    cells.forEach(cell => {
      const style = getComputedStyle(cell);
      expect(style.borderRightWidth).toBe('1px');
      expect(style.borderRightColor).toBe('rgba(0, 0, 0, 0)');
    });
  });

  it('lets no click, key or paste reach a cell or its controls', async () => {
    const { view, quantity, value, rows } = table();
    const series = state(quantity, value);
    const grid = await mount(view, series, fakeHost(series, rows).host);
    const renderer = grid.querySelector<HTMLElement>('.scg-value uni-lit');
    if (!renderer) throw new Error('no cell drawn');
    // A renderer's own control (a row's icon, a formula's chip), focused.
    const control = document.createElement('button');
    renderer.append(control);
    control.focus();
    const reached = vi.fn();
    const events = ['click', 'keydown', 'keyup', 'paste', 'beforeinput'];
    events.forEach(type => {
      renderer.addEventListener(type, reached);
      control.addEventListener(type, reached);
    });

    renderer.click();
    control.click();
    ['keydown', 'keyup'].forEach(type =>
      control.dispatchEvent(
        new KeyboardEvent(type, { key: 'Enter', bubbles: true })
      )
    );
    control.dispatchEvent(new Event('paste', { bubbles: true }));
    control.dispatchEvent(new InputEvent('beforeinput', { bubbles: true }));
    for (const shiftKey of [true, false]) {
      const tab = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey,
        bubbles: true,
        cancelable: true,
      });
      expect(control.dispatchEvent(tab)).toBe(true);
    }
    expect(reached).not.toHaveBeenCalled();
    expect(grid.querySelector('input')).toBeNull();
    const [a = ''] = rows;
    expect(view.cellGetOrCreate(a, quantity).value$.value).toBe(SHOWN.a);
  });

  it('leaves the header’s picker its own click', async () => {
    const { view, quantity, value, rows } = table();
    const series = state(quantity, value);
    const grid = await mount(view, series, fakeHost(series, rows).host);
    const picker = grid.querySelector<HTMLElement>(
      '[data-testid="series-compare-property"]'
    );

    picker?.click();
    expect(picker?.getAttribute('aria-expanded')).toBe('true');
  });

  it('asks the host again for another variable number', async () => {
    const { view, quantity, value, rows } = table();
    const series = state(quantity, value);
    const { host, asked } = fakeHost(series, rows);
    const grid = await mount(view, series, host);
    expect(asked).toEqual([quantity]);

    grid
      .querySelector<HTMLElement>('[data-testid="series-compare-property"]')
      ?.click();
    const item = await vi.waitUntil(() =>
      document.querySelector<HTMLElement>(
        `[data-testid="series-compare-property-${value}"]`
      )
    );
    item.click();
    await vi.waitUntil(() => asked.length === TWO_ASKED);
    await vi.waitUntil(() => typeof grid.result === 'object' && grid.result);
    await grid.updateComplete;

    expect(asked).toEqual([quantity, value]);
    expect(headers(grid).slice(LAST_FOUR)).toEqual([
      'Quantity',
      'Value Dec 8, 2026',
      'Dec 1, 2026',
      'Change',
    ]);
  });

  it('labels the shown and the reference dates over their columns', async () => {
    const { view, quantity, value, rows } = table();
    const series = state(quantity, value);
    const grid = await mount(view, series, fakeHost(series, rows).host);
    const group = (kind: string) =>
      grid.querySelector<HTMLElement>(`[data-group-kind="${kind}"]`);

    expect(group('shown')?.textContent?.trim()).toBe('Shown date');
    expect(group('shown')?.title).toBe('Shown date · Dec 8, 2026');
    expect(group('compared')?.textContent?.trim()).toBe('Reference date');
    expect(group('compared')?.title).toBe('Reference date · Dec 1, 2026');
    // Over the same tracks as the header: each label above its column.
    const left = (element: Element | null | undefined) =>
      element?.getBoundingClientRect().left;
    expect(left(group('compared'))).toBe(
      left(grid.querySelector('.scg-th[data-column-kind="compared"]'))
    );
    // The body rows keep the table's height.
    grid
      .querySelectorAll<HTMLElement>('[role="row"][data-row-id]')
      .forEach(row => expect(row.clientHeight).toBe(ROW_HEIGHT));
  });

  it('marks a change by its sign, never an empty measure or an absent row', async () => {
    const { ds, view, quantity, value, rows } = table();
    const series = state(quantity, value);
    const grid = await mount(view, series, fakeHost(series, rows).host);
    const [a = '', b = '', c = '', d = ''] = rows;
    const change = (rowId: string) =>
      grid.querySelector<HTMLElement>(
        `[data-row-id="${rowId}"] [data-column-kind="change"]`
      );

    expect(change(a)?.dataset['change']).toBe('up');
    expect(change(a)?.textContent?.trim()).toBe('+1');
    expect(change(b)?.dataset['change']).toBe('zero');
    expect(change(c)?.dataset['change']).toBe('none');
    expect(change(d)?.dataset['change']).toBe('absent');
    expect(
      grid.querySelector(
        `[data-row-id="${d}"] [data-column-kind="compared"] .scg-absent`
      )
    ).not.toBeNull();
    const fresh = ds.rowAdd('end');
    await vi.waitUntil(() => rowIds(grid).includes(fresh));
    expect(change(fresh)?.dataset['change']).toBe('absent');
  });

  it('reads a fall as down, the sign kept beside the tint', () => {
    const row = { rowId: 'r', title: 'R', shown: 2, compared: 5 };
    expect(changeKind({ ...row, change: -3 })).toBe('down');
    expect(changeKind({ ...row, change: 3 })).toBe('up');
    expect(changeKind({ ...row, change: 0 })).toBe('zero');
    expect(changeKind({ ...row, change: null })).toBe('none');
    expect(changeKind({ ...row, change: null, inCompared: false })).toBe(
      'absent'
    );
    expect(changeKind(undefined)).toBe('absent');
  });
});
