import {
  effects as menuEffects,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { popPropertyMenu } from '../core/common/property-menu.js';
import type { PropertyMetaConfig } from '../core/property/property-config.js';
import type { ViewManager } from '../core/view-manager/view-manager.js';
import { coreEffects } from '../core/effect.js';
import { propertyPresets } from '../property-presets/index.js';
import { viewPresets } from '../view-presets/index.js';
import {
  drawnWidth,
  dropRects,
  fittingColumns,
  freezeConfig,
  frozenColumns,
} from '../view-presets/table/freeze.js';
import { TableSingleView } from '../view-presets/table/table-view-manager.js';

/**
 * "Freeze up to this column" (ADR 0070): a view stores the property that ends
 * its frozen columns. Drawing them is held by
 * `database-frozen-columns.spec.ts` in the integration tests.
 *
 * What it would have caught:
 * - a default that writes when a base opens, or that freezes on a computer;
 * - a boundary kept as a position: another column frozen once one moves;
 * - a hidden boundary that freezes the wrong columns or forgets its place;
 * - a deleted one that takes the phone's title out of sight;
 * - a first column let go because it is wide, or that takes the whole table;
 * - frozen columns that leave no room to scroll the others;
 * - the entries offered on a view drawn in place of another, which writes
 *   nothing;
 * - a dragged column dropped on one it cannot see, under the frozen ones.
 */

const textMeta =
  propertyPresets.textPropertyConfig as unknown as PropertyMetaConfig;
const WIDTH = 100;
/** A title's column, then its gutter and separators: 24 + 3 * 101 = 327. */
const ROOMY = 1000;

function setup(frozenThrough?: string | null, mode = 'table') {
  const ids = signal(['title', 'a', 'b', 'c']);
  const viewData = signal<Record<string, unknown>>({
    id: 'v',
    name: 'View',
    mode,
    columns: ids.value.map(id => ({ id, hide: false, width: WIDTH })),
    filter: { type: 'group', op: 'and', conditions: [] },
    header: { titleColumn: 'title' },
    ...(frozenThrough !== undefined && { frozenThrough }),
  });
  const viewDataUpdate = vi.fn(
    (_: string, update: (data: object) => Record<string, unknown>) => {
      viewData.value = { ...viewData.value, ...update(viewData.value) };
    }
  );
  const readonly$ = signal(false);
  const services = new Map<unknown, unknown>();
  const dataSource = {
    rows$: signal([]),
    properties$: ids,
    readonly$,
    featureFlags$: signal({}),
    propertyMetas$: signal([textMeta]),
    provider: { getAll: () => new Map() },
    viewDataGet: () => viewData.value,
    viewDataUpdate,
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
  const view = new TableSingleView(manager, 'v');
  const visible$ = signal(ROOMY);
  const computer$ = frozenColumns(view, visible$);
  const phone$ = frozenColumns(view, visible$, true);
  return {
    ids,
    view,
    viewData,
    viewDataUpdate,
    readonly$,
    visible$,
    computer: () => [...computer$.value.lefts.keys()],
    phone: () => [...phone$.value.lefts.keys()],
    computer$,
    phone$,
  };
}

describe('the frozen columns of a table view', () => {
  it('are none by default, the title on a phone, and nothing is written', () => {
    const { computer, phone, viewDataUpdate, computer$, phone$ } = setup();
    expect(computer()).toEqual([]);
    expect(computer$.value.end).toBe(0);
    expect(phone()).toEqual(['title']);
    expect(phone$.value.boundary).toBeUndefined();
    expect(viewDataUpdate).not.toHaveBeenCalled();
  });

  it('lead up to the boundary, each at its place', () => {
    const { computer$, phone$, readonly$, view, viewData } = setup();
    view.freezeThrough('a');
    expect(viewData.value.frozenThrough).toBe('a');
    // After the rows' gutter, which neither a reader nor a phone has.
    expect(computer$.value).toEqual({
      lefts: new Map([
        ['title', 24],
        ['a', 125],
      ]),
      end: 226,
      boundary: 'a',
    });
    expect([...phone$.value.lefts.values()]).toEqual([0, 101]);
    readonly$.value = true;
    expect([...computer$.value.lefts.values()]).toEqual([0, 101]);
  });

  it('are none on every screen once switched off', () => {
    const { computer, phone, view } = setup('a');
    view.freezeThrough(null);
    expect(computer()).toEqual([]);
    expect(phone()).toEqual([]);
  });

  it('follow their boundary when it moves', () => {
    const { computer, view } = setup('a');
    view.propertyGetOrCreate('a').move({ id: 'c', before: true });
    expect(computer()).toEqual(['title', 'b', 'a']);
    view.propertyGetOrCreate('c').move('start');
    expect(computer()).toEqual(['c', 'title', 'b', 'a']);
  });

  it('wait while their boundary is hidden, and skip a hidden column', () => {
    const { computer, phone, view } = setup('b');
    view.propertyGetOrCreate('b').hideSet(true);
    expect(computer()).toEqual([]);
    expect(phone()).toEqual(['title']);
    view.propertyGetOrCreate('b').hideSet(false);
    view.propertyGetOrCreate('a').hideSet(true);
    expect(computer()).toEqual(['title', 'b']);
  });

  it('ignore a boundary that was deleted', () => {
    const { computer, phone, ids } = setup('b');
    ids.value = ['title', 'a', 'c'];
    expect(computer()).toEqual([]);
    expect(phone()).toEqual(['title']);
  });

  it('take at most half of the shown table, the first one apart', () => {
    const { computer, phone, visible$ } = setup('b');
    // The gutter and three columns: 327px. Without it: 303.
    visible$.value = 654;
    expect(computer()).toEqual(['title', 'a', 'b']);
    visible$.value = 653;
    expect(computer()).toEqual(['title', 'a']);
    expect(phone()).toEqual(['title', 'a', 'b']);
    visible$.value = 200;
    expect(computer()).toEqual(['title']);
    expect(phone()).toEqual(['title']);
    // The boundary is still there for a wider one.
    visible$.value = ROOMY;
    expect(computer()).toEqual(['title', 'a', 'b']);
  });

  it('keep a wide first column, less the room another one needs', () => {
    const { computer$, phone$, visible$, view, viewData } = setup('b');
    view.propertyGetOrCreate('title').updateWidth(600);
    const stored = JSON.stringify(viewData.value);
    const drawn = (visible: number) => {
      visible$.value = visible;
      return [computer$, phone$].map(({ value }) => {
        expect([...value.lefts.keys()]).toEqual(['title']);
        return drawnWidth(value, view.propertyGetOrCreate('title'));
      });
    };
    // More than half, and a default column (180px) still has its room.
    expect(drawn(ROOMY)).toEqual([600, 600]);
    expect(drawn(805)).toEqual([600, 600]);
    // Past that it narrows with the table, gutter and separator included.
    expect(drawn(804)).toEqual([599, 600]);
    expect(drawn(400)).toEqual([195, 219]);
    // A phone's width: half, as its title always was (#803).
    expect(drawn(327)).toEqual([138, 162]);
    // Not measured yet.
    expect(drawn(0)).toEqual([600, 600]);
    expect(JSON.stringify(viewData.value)).toBe(stored);
  });

  it('draw the others at their stored width', () => {
    const { computer$, visible$, view } = setup('a');
    visible$.value = 200;
    expect(drawnWidth(computer$.value, view.propertyGetOrCreate('a'))).toBe(
      WIDTH
    );
  });

  it('never let a column in after one that does not fit', () => {
    expect(fittingColumns([100, 400, 50], 0, 500)).toBe(1);
    expect(fittingColumns([], 24, 500)).toBe(0);
  });

  it('change nothing for a reader', () => {
    const { view, readonly$, viewData } = setup('a');
    readonly$.value = true;
    view.freezeThrough(null);
    expect(viewData.value.frozenThrough).toBe('a');
  });
});

describe('a column dragged over frozen ones', () => {
  it('reaches them where they stay, and none that passes under them', () => {
    const rect = (left: number) => ({ left, right: left + 100 });
    const rects = new Map([
      ['title', rect(0)],
      // Measured with the table scrolled by 150: b is under the title.
      ['b', rect(-50)],
      ['c', rect(150)],
    ]);
    const frozen = { lefts: new Map([['title', 0]]), end: 101 };
    expect([...dropRects(rects, frozen, 0).keys()]).toEqual(['title', 'c']);
    // Scrolled back by 150 during the drag, b is in sight again.
    const back = dropRects(rects, frozen, -150);
    expect(back.get('title')).toEqual(rect(-150));
    expect([...back.keys()]).toEqual(['title', 'b', 'c']);
  });
});

describe('the column menu', () => {
  beforeAll(() => {
    if (!customElements.get('uni-lit')) coreEffects();
    if (!customElements.get('affine-menu')) menuEffects();
  });
  afterEach(() => {
    document.body.innerHTML = '';
  });

  const offered = async (
    view: TableSingleView,
    column: string,
    phone = false
  ) => {
    document.body.innerHTML = '';
    popPropertyMenu(
      popupTargetFromElement(document.body),
      view.propertyGetOrCreate(column),
      {
        viewScoped: [
          freezeConfig(view, column, ([, fallback]) => fallback ?? '', phone),
        ],
      }
    );
    await new Promise(resolve => requestAnimationFrame(resolve));
    const entry = (id: string) =>
      document.body.querySelector<HTMLElement>(`[data-testid="${id}"]`);
    return {
      freeze: entry('dv-column-freeze'),
      unfreeze: entry('dv-column-unfreeze'),
    };
  };

  it('freezes up to any column, and unfreezes from every one', async () => {
    const { view, viewData } = setup();
    const first = await offered(view, 'a');
    expect(first.freeze?.textContent).toContain('Freeze up to this column');
    expect(first.unfreeze).toBeNull();
    first.freeze!.click();
    expect(viewData.value.frozenThrough).toBe('a');

    const boundary = await offered(view, 'a');
    expect(boundary.freeze).toBeNull();
    expect(boundary.unfreeze?.textContent).toContain('Unfreeze columns');
    const other = await offered(view, 'c');
    expect(other.freeze).not.toBeNull();
    other.unfreeze!.click();
    expect(viewData.value.frozenThrough).toBeNull();
  });

  it('offers nothing on a view drawn in place of another', async () => {
    const { view } = setup('a', 'a-kind-this-app-lacks');
    expect(view.shownAsFallback$.value).toBe(true);
    for (const phone of [false, true])
      expect(await offered(view, 'b', phone)).toEqual({
        freeze: null,
        unfreeze: null,
      });
  });

  it('lets a phone unfreeze the title nobody froze', async () => {
    const { view } = setup();
    expect((await offered(view, 'a', true)).unfreeze).not.toBeNull();
    view.freezeThrough(null);
    expect((await offered(view, 'a', true)).unfreeze).toBeNull();
  });
});
