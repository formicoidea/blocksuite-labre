/**
 * Issue #803: in a base's table on a 375px phone, the frozen (sticky) title
 * column kept its stored 260px and took 261px of a 327px scroller. Scrolled
 * sideways it covered the next column, its header and the cell being edited:
 * a value typed there stayed invisible. The view now caps the frozen title
 * at half the table's visible width (the stored width is untouched), the
 * scroller reserves the frozen width as its scroll padding, and a cell
 * entering editing scrolls itself clear of the title.
 *
 * What it would have caught:
 * - a frozen title wider than half the scroller (261 of 327px before);
 * - a header title and a row title of different widths (columns misaligned);
 * - a second column less than half visible after a half-column scroll
 *   (66 of 180px before the cap);
 * - an edited cell left under the frozen title (its left edge at 81px,
 *   the title ending at 261px).
 *
 * Why a browser-mode spec that mounts the phone table itself: the layout
 * needs a real engine (happy-dom computes no boxes, no sticky, no container
 * query), and the data view picks its phone renderer from the module-level
 * `IS_MOBILE`, which only a module mock can flip; the integration suite
 * shares one page across specs, where a mock is order-dependent and leaks.
 * The phone table (`mobile-data-view-table-ui` and its logic) is mounted
 * directly over an in-memory source, as `mobile-base-editing.unit.spec.ts`
 * does, in a 327px box: the width of a base on a 375px phone page. The box
 * carries the border box `editor-host` gives every block
 * (`framework/std/src/view/element/lit-host.ts`), the only host a data view
 * renders in.
 */
import { effects as menuEffects } from '@labre/affine-components/context-menu';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';

import { coreEffects } from '../core/effect.js';
import type { PropertyMetaConfig } from '../core/property/property-config.js';
import type { ViewManager } from '../core/view-manager/view-manager.js';
import { propertyPresetsEffects } from '../property-presets/effect.js';
import { propertyPresets } from '../property-presets/index.js';
import { viewPresets } from '../view-presets/index.js';
import { mobileEffects } from '../view-presets/table/mobile/effect.js';
import { mobileTableViewWrapper } from '../view-presets/table/mobile/table-view-style.js';
import { MobileTableViewUILogic } from '../view-presets/table/mobile/table-view-ui-logic.js';
import { TableSingleView } from '../view-presets/table/table-view-manager.js';

/** A base on a 375px phone page: the page's gutters leave it 327px. */
const TABLE_WIDTH = 327;
const COLUMN_WIDTH = 180;
/** The share of the table the frozen title may take on a phone. */
const MAX_TITLE_SHARE = 0.5;
/** Half a column: the second column slides under the title. */
const HALF_COLUMN = COLUMN_WIDTH * MAX_TITLE_SHARE;
/** Subpixel rounding between two boxes laid out on the same edge. */
const EPSILON = 1;
const SETTLE_FRAMES = 3;

beforeAll(() => {
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('affine-database-text-cell')) {
    propertyPresetsEffects();
  }
  if (!customElements.get('mobile-menu')) menuEffects();
  if (!customElements.get('mobile-table-row')) mobileEffects();
});

afterEach(() => {
  document.body.replaceChildren();
});

const textMeta =
  propertyPresets.textPropertyConfig as unknown as PropertyMetaConfig;

/** One row, a title and two text columns, at their default widths (260, 180). */
function source() {
  const properties = ['title', 'owner', 'notes'];
  const viewData = signal<Record<string, unknown>>({
    id: 'view-1',
    name: 'View',
    mode: 'table',
    columns: properties.map(id => ({ id, hide: false })),
    filter: { type: 'group', op: 'and', conditions: [] },
  });
  const services = new Map<unknown, unknown>();
  const readonly$ = signal(false);
  const dataSource = {
    rows$: signal(['r1']),
    properties$: signal(properties),
    readonly$,
    featureFlags$: signal({
      enable_number_formatting: false,
      enable_table_virtual_scroll: false,
    }),
    propertyMetas$: signal([textMeta]),
    provider: { getAll: () => new Map() },
    viewDataGet: () => viewData.value,
    viewDataUpdate: (
      _id: string,
      updater: (data: Record<string, unknown>) => Record<string, unknown>
    ) => {
      viewData.value = { ...viewData.value, ...updater(viewData.value) };
    },
    cellValueGet: (_rowId: string, propertyId: string) =>
      propertyId === 'title' ? 'Alpha' : undefined,
    cellValueChange: vi.fn(),
    rowAdd: vi.fn(),
    rowDelete: vi.fn(),
    propertyAdd: vi.fn(),
    propertyTypeGet: (id: string) => (id === 'title' ? 'title' : 'text'),
    propertyTypeCanSet: () => true,
    propertyNameGet: (id: string) => id,
    propertyNameSet: vi.fn(),
    propertyDataGet: () => ({}),
    propertyDataSet: vi.fn(),
    propertyReadonlyGet: () => false,
    propertyMetaGet: () => textMeta,
    propertyCanDelete: () => true,
    propertyCanDuplicate: () => true,
    serviceGet: () => null,
    serviceGetOrCreate: (key: unknown, create: () => unknown) => {
      if (!services.has(key)) services.set(key, create());
      return services.get(key);
    },
    viewMetaGet: () => viewPresets.tableViewMeta,
    cellStatus: () => 'ready',
  };
  const manager = {
    dataSource,
    readonly$,
    viewMetas: [viewPresets.tableViewMeta],
  } as unknown as ViewManager;
  const selection$ = signal<unknown>(undefined);
  const root = {
    config: {
      headerWidget: undefined,
      virtualPadding$: signal(0),
      eventTrace: vi.fn(),
    },
    selection$,
    setSelection: (selection: unknown) => {
      selection$.value = selection;
    },
    openDetailPanel: vi.fn(),
  };
  return { manager, root };
}

const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
const frames = (count: number) =>
  Array.from({ length: count }).reduce<Promise<unknown>>(
    chain => chain.then(frame),
    Promise.resolve()
  );

async function mountPhoneTable() {
  const style = document.createElement('style');
  style.textContent =
    '.phone-base, .phone-base *, .phone-base *::before, .phone-base *::after { box-sizing: border-box; }';
  const base = document.createElement('div');
  base.className = 'phone-base';
  base.style.width = `${TABLE_WIDTH}px`;
  document.body.append(style, base);

  const { manager, root } = source();
  const view = new TableSingleView(manager, 'view-1');
  const logic = new MobileTableViewUILogic(root as never, view);
  const ui = document.createElement('mobile-data-view-table-ui');
  ui.logic = logic;
  base.append(ui);
  await frames(SETTLE_FRAMES);

  const query = (selector: string) => ui.querySelector<HTMLElement>(selector)!;
  const title = query('mobile-table-header [data-column-index="0"]');
  return {
    title,
    stickyTitle: title.parentElement!,
    rowTitle: query('mobile-table-row [data-column-index="0"]'),
    second: query('mobile-table-header [data-column-index="1"]'),
    rowSecond: query('mobile-table-row [data-column-index="1"]'),
    scroller: query(`.${mobileTableViewWrapper}`),
  };
}

const rect = (el: Element) => el.getBoundingClientRect();

describe('#803 the frozen title column on a phone', () => {
  test('takes at most half the table, header and rows aligned', async () => {
    const { title, stickyTitle, rowTitle, scroller } = await mountPhoneTable();
    expect(rect(scroller).width).toBe(TABLE_WIDTH);
    expect(rect(stickyTitle).width / rect(scroller).width).toBeLessThanOrEqual(
      MAX_TITLE_SHARE
    );
    expect(Math.abs(rect(title).width - rect(rowTitle).width)).toBeLessThan(
      EPSILON
    );
  });

  test('leaves the next column visible when scrolled', async () => {
    const { second, stickyTitle, scroller } = await mountPhoneTable();
    scroller.scrollLeft = HALF_COLUMN;
    await frames(1);
    const visible =
      Math.min(rect(second).right, rect(scroller).right) -
      Math.max(rect(second).left, rect(stickyTitle).right);
    expect(visible).toBeGreaterThanOrEqual(
      rect(second).width * MAX_TITLE_SHARE
    );
  });

  test('scrolls an edited cell out from under the title', async () => {
    const { rowSecond, stickyTitle, scroller } = await mountPhoneTable();
    scroller.scrollLeft = COLUMN_WIDTH;
    await frames(1);
    rowSecond.click();
    await frames(SETTLE_FRAMES);
    expect(rowSecond.dataset['editing']).toBe('true');
    expect(rect(rowSecond).left).toBeGreaterThanOrEqual(
      rect(stickyTitle).right - EPSILON
    );
  });
});
