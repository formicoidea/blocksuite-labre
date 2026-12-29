import {
  addProperty,
  type DatabaseBlockComponent,
  databaseBlockProperties,
  DatabaseSeriesHostExtension,
  type SeriesViewState,
  updateCell,
} from '@labre/affine/blocks/database';
import type { DatabaseBlockModel } from '@labre/affine-model';
import { Text } from '@labre/store';
import { signal } from '@preact/signals-core';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { setupEditor } from '../utils/setup.js';

/**
 * **A base narrow in a wide window takes the narrow layout** (side panel
 * hosts, 2026-12-29): its layout follows its container, not the window.
 *
 * What it would have caught: `@media (max-width: 640px)` in the list view and
 * the series capsule. In a 320px panel of a wide window the list kept title
 * and values on one line, the title cut to about 80px, and the capsule kept
 * its arrows.
 */

const PANEL = 320;
const WIDE = 760;
const TITLE = 'A title long enough to need the whole line';

const SERIES: SeriesViewState = {
  enabled: true,
  axis: { kind: 'absolute', timeZone: 'UTC' },
  step: { amount: 1, unit: 'week' },
  properties: [{ id: 'stock', name: 'Stock', temporal: true }],
  periods: [
    { id: 'p1', position: Date.UTC(2026, 11, 1) },
    { id: 'p2', position: Date.UTC(2026, 11, 8) },
  ],
  rights: { configure: true, createPeriod: true, correct: true },
};

const series$ = signal<SeriesViewState | null>(SERIES);

let database: DatabaseBlockComponent;
let cleanup: () => void;

beforeEach(async () => {
  cleanup = await setupEditor('page', [
    DatabaseSeriesHostExtension({
      state: () => series$,
      draft: async () => ({ position: 0, rows: 0 }),
      compare: async () => null,
      run: async () => ({ status: 'done' }),
    }),
  ]);
  const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
  const id = doc.addBlock('affine:database', { columns: [] }, noteId);
  const model = doc.getModelById(id) as DatabaseBlockModel;
  const columns = ['Status', 'Owner', 'Quarter'].map(name =>
    addProperty(
      model,
      'end',
      databaseBlockProperties.selectColumnConfig.create(name, {
        options: [
          {
            id: 'one',
            value: `${name} value`,
            color: 'var(--affine-tag-blue)',
          },
        ],
      })
    )
  );
  const row = doc.addBlock('affine:paragraph', { text: new Text(TITLE) }, id);
  for (const columnId of columns) {
    updateCell(model, row, { columnId, value: 'one' });
  }
  doc.updateBlock(model, {
    views: [
      {
        id: 'list-1',
        name: 'List',
        mode: 'list',
        columns: model.props.columns.map(c => ({ id: c.id, hide: false })),
        filter: { type: 'group', op: 'and', conditions: [] },
      },
    ],
  });
  await wait(200);
  database = document.querySelector<DatabaseBlockComponent>('affine-database')!;
});

afterEach(() => cleanup());

const resize = async (width: number) => {
  database.style.width = `${width}px`;
  await wait(100);
};

const box = (selector: string) =>
  database.querySelector(selector)!.getBoundingClientRect();

const stepDisplay = () =>
  getComputedStyle(
    database
      .querySelector('affine-database-series-bar')!
      .shadowRoot!.querySelector('[data-testid="series-previous"]')!
  ).display;

describe('a base in a narrow container of a wide window', () => {
  test('the list puts the values under a full-width title', async () => {
    expect(window.innerWidth).toBeGreaterThan(640);
    await resize(PANEL);
    const row = box('.dv-list-row');
    expect(row.width).toBeLessThan(PANEL);
    expect(box('.dv-list-row-title').width).toBeGreaterThan(220);
    expect(box('.dv-list-row-properties').top).toBeGreaterThanOrEqual(
      box('.dv-list-row-title').bottom
    );
    // No value is cut: each chip shows its whole tag.
    for (const chip of database.querySelectorAll('.dv-list-row-property')) {
      expect(chip.scrollWidth).toBeLessThanOrEqual(chip.clientWidth);
    }
  });

  test('wide, the list keeps title and values on one line', async () => {
    await resize(WIDE);
    expect(box('.dv-list-row-properties').top).toBeLessThan(
      box('.dv-list-row-title').bottom
    );
  });

  test('the series capsule drops its arrows, and has them back wide', async () => {
    await resize(PANEL);
    expect(stepDisplay()).toBe('none');
    await resize(WIDE);
    expect(stepDisplay()).not.toBe('none');
  });
});
