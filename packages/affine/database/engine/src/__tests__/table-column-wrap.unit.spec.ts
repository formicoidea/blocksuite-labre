import {
  effects as menuEffects,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { popPropertyMenu } from '../core/common/property-menu.js';
import { coreEffects } from '../core/effect.js';
import {
  createStandaloneCell,
  type StandaloneCellSource,
} from '../core/index.js';
import type { PropertyMetaConfig } from '../core/property/property-config.js';
import type { ViewManager } from '../core/view-manager/view-manager.js';
import { propertyPresetsEffects } from '../property-presets/effect.js';
import { propertyPresets } from '../property-presets/index.js';
import { viewPresets } from '../view-presets/index.js';
import {
  type TableProperty,
  TableSingleView,
} from '../view-presets/table/table-view-manager.js';
import { textValueStyle } from '../property-presets/text/cell-renderer-css.js';
import {
  cellWrapStyles,
  wrapToggleConfig,
} from '../view-presets/table/wrap.js';

/**
 * "Wrap text", per table column (labre recette of 2026-11-25, ADR 0035
 * amendment of 2026-12-01): off by default, so a cell holds one line ending
 * in an ellipsis; on, stored as `wrap: true` in this view's own column
 * entry, next to its width and hide, and removed again when switched off.
 *
 * What it would have caught: a default that writes on load (every base would
 * gain a key the day it opens), `wrap: false` left behind (a stored value
 * that says nothing), the setting dropped by the next resize of another
 * column (the table rewrites every column entry it knows; a newer client's
 * key must survive an older shape), a junk value read as "on", or the
 * `viewScoped` slot of the shared property menu moved away from "Hide In
 * View". It does not mount the three table headers that pass the toggle into
 * that slot (desktop, virtual, phone): dropping one of those calls stays
 * green here.
 */

beforeAll(() => {
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('affine-database-text-cell')) {
    propertyPresetsEffects();
  }
  if (!customElements.get('affine-menu')) menuEffects();
});

afterEach(() => {
  document.body.innerHTML = '';
});

const textMeta =
  propertyPresets.textPropertyConfig as unknown as PropertyMetaConfig;

function setup(columns: Record<string, unknown>[], header?: unknown) {
  const viewData = signal<Record<string, unknown>>({
    id: 'view-1',
    name: 'View',
    mode: 'table',
    columns,
    filter: { type: 'group', op: 'and', conditions: [] },
    ...(header === undefined ? {} : { header }),
  });
  const viewDataUpdate = vi.fn(
    (
      _id: string,
      updater: (data: Record<string, unknown>) => Record<string, unknown>
    ) => {
      viewData.value = { ...viewData.value, ...updater(viewData.value) };
    }
  );
  const readonly$ = signal(false);
  const services = new Map<unknown, unknown>();
  const dataSource = {
    rows$: signal([]),
    properties$: signal(['title', 'note']),
    readonly$,
    featureFlags$: signal({}),
    propertyMetas$: signal([textMeta]),
    provider: { getAll: () => new Map() },
    viewDataGet: () => viewData.value,
    viewDataUpdate,
    cellValueGet: () => undefined,
    propertyTypeGet: (id: string) => (id === 'title' ? 'title' : 'text'),
    propertyTypeCanSet: () => false,
    propertyNameGet: (id: string) => id,
    propertyDataGet: () => ({}),
    propertyReadonlyGet: () => false,
    propertyMetaGet: () => textMeta,
    propertyCanDelete: () => false,
    propertyCanDuplicate: () => false,
    serviceGet: () => null,
    viewMetaGet: () => viewPresets.tableViewMeta,
    serviceGetOrCreate: (key: unknown, create: () => unknown) => {
      if (!services.has(key)) services.set(key, create());
      return services.get(key);
    },
  };
  const manager = { dataSource, readonly$ } as unknown as ViewManager;
  const view = new TableSingleView(manager, 'view-1');
  const column = (id: string) =>
    view.propertyGetOrCreate(id) as unknown as TableProperty;
  const stored = () =>
    viewData.value['columns'] as Record<string, unknown>[] | undefined;
  return { view, column, stored, viewDataUpdate };
}

/** Widths as a table stores them, for the shapes the tests compare. */
const TITLE_WIDTH = 260;
const NOTE_WIDTH = 180;
const RESIZED_WIDTH = 300;
// A run of whitespace in a menu label: matches the line break and indent in
// "Wrap⏎  text", nothing in "Wraptext".
// https://regex101.com/?regex=%5Cs%2B&testString=Wrap%0A%20%20text
const WHITESPACE_RUN = /\s+/g;

describe('a table column wrap setting', () => {
  it('is off by default and writes nothing until a gesture', () => {
    const { column, viewDataUpdate } = setup([
      { id: 'title', hide: false, width: TITLE_WIDTH },
      { id: 'note', hide: false, width: NOTE_WIDTH },
    ]);
    expect(column('note').wrap$.value).toBe(false);
    column('note').wrapSet(false);
    expect(viewDataUpdate).not.toHaveBeenCalled();
  });

  it('stores wrap: true on that column alone and removes it when off', () => {
    const { column, stored } = setup([
      { id: 'title', hide: false, width: TITLE_WIDTH },
      { id: 'note', hide: false, width: NOTE_WIDTH },
    ]);

    column('note').wrapSet(true);
    expect(stored()).toEqual([
      { id: 'title', hide: false, width: TITLE_WIDTH },
      { id: 'note', hide: false, width: NOTE_WIDTH, wrap: true },
    ]);
    expect(column('note').wrap$.value).toBe(true);
    expect(column('title').wrap$.value).toBe(false);

    column('note').wrapSet(false);
    expect(stored()).toEqual([
      { id: 'title', hide: false, width: TITLE_WIDTH },
      { id: 'note', hide: false, width: NOTE_WIDTH },
    ]);
    expect(stored()?.[1]).not.toHaveProperty('wrap');
  });

  it('survives a rewrite of another column, unknown keys included', () => {
    const { column, stored } = setup([
      { id: 'title', hide: false, width: TITLE_WIDTH, futureKey: 'kept' },
      { id: 'note', hide: false, width: NOTE_WIDTH, wrap: true },
    ]);

    column('title').updateWidth(RESIZED_WIDTH);
    column('note').hideSet(true);

    expect(stored()).toEqual([
      { id: 'title', hide: false, width: RESIZED_WIDTH, futureKey: 'kept' },
      { id: 'note', hide: true, width: NOTE_WIDTH, wrap: true },
    ]);
  });

  it('reads anything but true as off, without throwing', () => {
    const { column } = setup([
      { id: 'title', hide: false, width: TITLE_WIDTH, wrap: 'yes' },
      { id: 'note', hide: false, width: NOTE_WIDTH, wrap: 1 },
    ]);
    expect(column('title').wrap$.value).toBe(false);
    expect(column('note').wrap$.value).toBe(false);
  });
});

// Labre recette of the 4.5.0: a hosted source's text and title columns are
// the plain-text cell, which held one line on its own (a flex box, so its
// ellipsis never drew), and "Wrap text" did not reach it.
describe('the plain-text cell', () => {
  it('puts its text in a box that can draw an ellipsis', async () => {
    const cell = document.createElement(
      'affine-database-text-cell'
    ) as HTMLElement & {
      cell: unknown;
      isEditing$: unknown;
      updateComplete: Promise<unknown>;
    };
    cell.cell = createStandaloneCell(textMeta, {
      propertyId: 'note',
      name$: signal('Note'),
      data$: signal({}),
      value$: signal('A long title'),
      readonly$: signal(false),
      valueSet: () => {},
    } as unknown as StandaloneCellSource);
    cell.isEditing$ = signal(false);
    document.body.append(cell);
    await cell.updateComplete;
    const text = cell.querySelector('span');
    expect(text?.textContent).toBe('A long title');
    expect(text?.className).toBe(textValueStyle);
  });

  it('wraps in a column set to wrap', () => {
    const rules = cellWrapStyles('x-cell').cssText;
    expect(rules).toContain(
      "x-cell[data-wrap='true'] affine-database-text-cell span"
    );
  });
});

// Labre recette of the 4.5.0: a hosted base inserted in a page drew its rows
// without the open and "..." buttons. Its view stored a header with no title
// column (created before the source loaded), and a stored header won.
describe('a table view title column', () => {
  const columns = [{ id: 'title' }, { id: 'note' }];

  it.each([
    ['no header', undefined],
    ['a header with no title column', { iconColumn: 'type' }],
    ['a stale title column', { titleColumn: 'gone' }],
  ])('falls back to the source title with %s', (_case, header) => {
    const { view } = setup(columns, header);
    expect(view.mainProperties$.value.titleColumn).toBe('title');
  });

  it('keeps a stored title column that names a property', () => {
    const { view, viewDataUpdate } = setup(columns, { titleColumn: 'note' });
    expect(view.mainProperties$.value.titleColumn).toBe('note');
    expect(viewDataUpdate).not.toHaveBeenCalled();
  });
});

describe('the column menu', () => {
  it('offers "Wrap text" right after "Hide In View", and flips it', async () => {
    const { column, stored } = setup([
      { id: 'title', hide: false, width: TITLE_WIDTH },
      { id: 'note', hide: false, width: NOTE_WIDTH },
    ]);
    const note = column('note');
    popPropertyMenu(popupTargetFromElement(document.body), note, {
      viewScoped: [wrapToggleConfig(note, ([, fallback]) => fallback ?? '')],
    });
    await new Promise(resolve => requestAnimationFrame(resolve));

    const labels = [
      ...document.body.querySelectorAll<HTMLElement>('affine-menu-button'),
    ].map(button => button.textContent?.replace(WHITESPACE_RUN, ' ').trim());
    const hide = labels.indexOf('Hide In View');
    expect(hide).toBeGreaterThanOrEqual(0);
    expect(labels[hide + 1]).toBe('Wrap text');

    document.body
      .querySelector<HTMLElement>('[data-testid="dv-column-wrap"]')!
      .click();
    expect(stored()?.[1]).toEqual({
      id: 'note',
      hide: false,
      width: NOTE_WIDTH,
      wrap: true,
    });
  });
});
