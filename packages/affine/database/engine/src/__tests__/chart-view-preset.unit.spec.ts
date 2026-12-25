import {
  effects as menuEffects,
  menu,
  popMenu,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { ColorScheme } from '@labre/affine-model';
import { ThemeProvider, ThemeService } from '@labre/affine-shared/services';
import type { BlockStdScope } from '@labre/std';
import { signal } from '@preact/signals-core';
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import type { CalculationStatus } from '../core/data-source/hydration.js';
import { coreEffects } from '../core/effect.js';
import { filterTraitKey } from '../core/filter/trait.js';
import { sortTraitKey } from '../core/sort/manager.js';
import { englishWording } from '../core/utils/wording.js';
import type { ViewManager } from '../core/view-manager/view-manager.js';
import { propertyModelPresets } from '../property-presets/pure-index.js';
import { ChartViewUILogic } from '../view-presets/chart/chart-view.js';
import {
  type ChartSettings,
  ChartSingleView,
  type ChartViewData,
} from '../view-presets/chart/define.js';
import { chartEffects } from '../view-presets/chart/effect.js';
import {
  type ChartEvent,
  chartClickTarget,
  chartOption,
} from '../view-presets/chart/echarts-option.js';
import {
  compatibleTypes,
  keepSplit,
  retarget,
} from '../view-presets/chart/settings.js';
import { parseThresholdValue } from '../view-presets/chart/threshold-form.js';
import { viewPresets } from '../view-presets/index.js';
import { popChartConfig } from '../view-presets/chart/chart-config.js';
import { popViewOptions } from '../widget-presets/tools/presets/view-options/view-options.js';

/**
 * The chart preset (Dashboard V3, P3 and P4) over the real engine
 * (`calculateChart`): the view draws what the engine computed on every
 * readable row, never a page of it, and reaches the same rows by mouse,
 * keyboard and data table. ECharts itself is mocked: what it paints is its
 * business, what it is GIVEN is ours.
 *
 * What it would have caught:
 * - a result drawn while the source is incomplete or no longer readable (D4);
 * - a write on mount (nothing is written on load);
 * - a point reachable only by pointer, or an aggregate opening one row
 *   picked for it (§6 contract 4);
 * - a data table that says less than the chart, a threshold lost from it (D3, D6);
 * - a map drawing an out-of-range latitude or a missing longitude, dropping
 *   the origin 0°, 0°, swapping GeoJSON's longitude-first order (G);
 * - an editing control left in a read-only view, or a configuration bar
 *   back in the chart's body (PO recette 2026-12-16: it is the toolbar's,
 *   where a table has "New", and the view settings');
 * - grouping or row colours offered on a chart, which draws neither;
 * - a filter, sort or search that leaves the chart unchanged or is not
 *   stored, or a search matching a value the view hides;
 * - two coordinate pickers that move each other, a map that zooms only with
 *   the wheel, a coordinate rounded in the data table, the method, the
 *   basemap or the exclusions left at rest under the chart (P4 recette).
 * - a threshold that cannot be saved: the label field taking the focus, a
 *   label refused after a first value (each field saved alone against the
 *   threshold the menu opened with), no explicit Save, a French decimal or a
 *   zero refused (P3 recette 2026-12-16);
 * - one line per row named by raw ids, a click or a key on its Nth line
 *   opening the first line's row, or a count left split (an invalid query).
 */

type ClickHandler = (params: ChartEvent & { dataIndex: number }) => void;

const instance = {
  setOption: vi.fn(),
  getOption: () => ({ geo: [{ zoom: 1 }] }),
  resize: vi.fn(),
  dispose: vi.fn(),
  dispatchAction: vi.fn(),
  click: undefined as ClickHandler | undefined,
  on(event: string, handler: ClickHandler) {
    if (event === 'click') this.click = handler;
  },
};
const loadWorldMap = vi.fn(async () => ({
  name: 'labre-world',
  credit: 'Natural Earth',
}));

vi.mock('../view-presets/chart/echarts-loader.js', () => ({
  loadChartEngine: async () => ({ init: () => instance, loadWorldMap }),
}));

beforeAll(() => {
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('dv-chart-view-ui')) chartEffects();
  if (!customElements.get('affine-menu')) menuEffects();
  globalThis.ResizeObserver ??= class {
    observe() {}
    disconnect() {}
    unobserve() {}
  } as unknown as typeof ResizeObserver;
});

afterEach(() => {
  document.body.innerHTML = '';
  vi.clearAllMocks();
  instance.click = undefined;
});

const TYPES: Record<string, string> = {
  title: 'title',
  status: 'select',
  qty: 'number',
  lat: 'number',
  lon: 'number',
  when: 'date',
};
const STATUS = {
  options: [
    { id: 'todo', value: 'Todo', color: 'var(--affine-tag-blue)' },
    { id: 'done', value: 'Done', color: 'var(--affine-tag-green)' },
  ],
};
// Five readable rows (G's recette): three valid positions, the origin among
// them, one latitude of 95°, one missing longitude. Quantities hold a zero, a
// blank and a negative (D2).
const PARIS_LAT = 48.8566;
const PARIS_LON = 2.3522;
const CAPE_TOWN_LAT = -33.92;
const CAPE_TOWN_LON = 18.42;
const TOO_FAR_NORTH = 95;
const SOMEWHERE = 10;
const PARIS = { lat: PARIS_LAT, lon: PARIS_LON };
const CAPE_TOWN = { lat: CAPE_TOWN_LAT, lon: CAPE_TOWN_LON };
const OUT_OF_RANGE = { lat: TOO_FAR_NORTH, lon: SOMEWHERE };
const NO_LONGITUDE = { lat: SOMEWHERE, lon: null };
const PARIS_QTY = 40;
const CAPE_TOWN_QTY = 35;
const NOWHERE_QTY = -5;
const QTY = { paris: PARIS_QTY, capeTown: CAPE_TOWN_QTY, nowhere: NOWHERE_QTY };
/** Rows per status: Todo has Paris and Origin, Done Cape Town and Beyond, Nowhere none. */
const PER_STATUS = 2;
const WITHOUT_STATUS = 1;
const VALUES: Record<string, Record<string, unknown>> = {
  r1: { title: 'Paris', status: 'todo', qty: QTY.paris, ...PARIS },
  r2: { title: 'Origin', status: 'todo', qty: 0, lat: 0, lon: 0 },
  r3: { title: 'Cape Town', status: 'done', qty: QTY.capeTown, ...CAPE_TOWN },
  r4: { title: 'Beyond', status: 'done', qty: null, ...OUT_OF_RANGE },
  r5: { title: 'Nowhere', qty: QTY.nowhere, ...NO_LONGITUDE },
};
const ROW_COUNT = Object.keys(VALUES).length;
const ORIGIN_INDEX = 1;
const THRESHOLD = 30;
/** Lit update, the engine's dynamic import, the draw: a few turns of the loop. */
const SETTLE_ROUNDS = 4;
/** One press of "zoom in" from the whole world. */
const ZOOMED_ONCE = 2;

type DrawnOption = {
  animation: boolean;
  aria: unknown;
  geo: unknown;
  xAxis: { data: string[] };
  series: {
    data: unknown[];
    markLine: { data: unknown[] };
    [key: string]: unknown;
  }[];
};

function setup(
  chart: ChartSettings,
  options: { readonly?: boolean; source?: Record<string, unknown> } = {}
) {
  const status = signal<CalculationStatus>('ready');
  const readonly$ = signal(options.readonly ?? false);
  const viewData = signal<ChartViewData>({
    id: 'v',
    name: 'Chart',
    mode: 'chart',
    columns: Object.keys(TYPES).map(id => ({ id, hide: id !== 'title' })),
    filter: { type: 'group', op: 'and', conditions: [] },
    chart,
  });
  const viewDataUpdate = vi.fn(
    (_id: string, updater: (data: ChartViewData) => Partial<ChartViewData>) => {
      viewData.value = { ...viewData.value, ...updater(viewData.value) };
    }
  );
  const dataSource = {
    calculationStatus: () => status.value,
    rows$: signal(Object.keys(VALUES)),
    properties$: signal(Object.keys(TYPES)),
    readonly$,
    featureFlags$: signal({}),
    viewDataGet: () => viewData.value,
    viewDataUpdate,
    cellValueGet: (rowId: string, id: string) => VALUES[rowId]?.[id] ?? null,
    propertyTypeGet: (id: string) => TYPES[id],
    propertyNameGet: (id: string) => id,
    propertyDataGet: (id: string) => (id === 'status' ? STATUS : {}),
    propertyReadonlyGet: () => false,
    propertyMetaGet: (type: string) =>
      Object.values(propertyModelPresets).find(p => p.type === type) ??
      propertyModelPresets.textPropertyModelConfig,
    serviceGet: () => null,
    viewMetaGet: () => viewPresets.chartViewMeta,
    ...options.source,
  };
  const manager = {
    dataSource,
    readonly$,
    viewMetas: [viewPresets.chartViewMeta],
    currentViewId$: signal('v'),
    viewDataGet: () => viewData.value,
  } as unknown as ViewManager;
  const view = new ChartSingleView(manager, 'v');
  const openDetailPanel = vi.fn();
  const root = { config: { headerWidget: undefined }, openDetailPanel };
  return {
    view,
    root,
    status,
    readonly$,
    viewData,
    viewDataUpdate,
    openDetailPanel,
  };
}

async function settle(
  ui: HTMLElement & { updateComplete: Promise<boolean> },
  rounds = SETTLE_ROUNDS
): Promise<void> {
  if (!rounds) return;
  await ui.updateComplete;
  await new Promise(resolve => setTimeout(resolve, 0));
  await settle(ui, rounds - 1);
}

async function mount(context: ReturnType<typeof setup>, std?: BlockStdScope) {
  const logic = new ChartViewUILogic(context.root as never, context.view);
  const ui = document.createElement('dv-chart-view-ui');
  ui.logic = logic;
  if (std) ui.std = std;
  document.body.append(ui);
  await settle(ui);
  return { ui, logic };
}

const lastOption = () =>
  instance.setOption.mock.lastCall?.[0] as DrawnOption | undefined;

const bars: ChartSettings = {
  version: 1,
  type: 'bar',
  groupBy: 'status',
  measure: { operation: 'count-all' },
};
const floor = { value: THRESHOLD, label: 'Floor', accent: 'red' };

const perRow = {
  version: 1,
  type: 'line',
  axis: { kind: 'readings' },
  measure: { operation: 'sum', propertyId: 'qty' },
  splitByRow: true,
} as ChartSettings;
const TITLES = Object.values(VALUES).map(row => row.title);
const WEEK = 7;
const ORIGIN_QTY = 10;
/** Paris and Origin measured in the first reading, Paris alone in the second. */
const PARIS_ORIGIN = { r1: PARIS_QTY, r2: ORIGIN_QTY };
const PARIS_ALONE = { r1: CAPE_TOWN_QTY };

/** A source keeping two weekly readings (P2): `values` per reading, per row. */
const readings = (values: Record<string, Record<string, number | null>>) => ({
  status: 'ready' as const,
  sourceId: 'stock',
  revision: 1,
  axis: { kind: 'relative' as const },
  periods: [
    { id: 'first', position: 0, label: 'Dec 1' },
    { id: 'second', position: WEEK, label: 'Dec 8' },
  ],
  value: (readingId: string, rowId: string) => values[readingId]?.[rowId],
});

describe('chart view', () => {
  // Canvas colours used to stay on the first theme until the data changed.
  it('repaints labels and axes on a document theme switch without changing data', async () => {
    const root = document.documentElement;
    const previous = root.dataset.theme;
    try {
      root.setAttribute('data-theme', 'light');
      const { ui } = await mount(setup({ ...bars, labels: true }));
      const canvas = ui.querySelector<HTMLElement>('.dv-chart-canvas')!;
      canvas.style.setProperty('--affine-text-primary-color', 'white');
      canvas.style.setProperty('--affine-text-secondary-color', 'silver');
      root.setAttribute('data-theme', 'dark');
      await settle(ui);
      expect(
        getComputedStyle(canvas)
          .getPropertyValue('--affine-text-primary-color')
          .trim()
      ).toBe('white');
      expect(lastOption()).toMatchObject({
        yAxis: { axisLabel: { color: 'silver' } },
        series: [{ label: { color: 'white' } }],
      });
      canvas.style.setProperty('--affine-text-primary-color', 'black');
      root.setAttribute('data-theme', 'light');
      await settle(ui);
      expect(lastOption()?.series[0]?.label).toMatchObject({ color: 'black' });
      expect(instance.setOption).toHaveBeenCalledTimes(3);
    } finally {
      if (previous === undefined) delete root.dataset.theme;
      else root.dataset.theme = previous;
    }
  });

  it('follows the canvas theme independently of the app and unsubscribes on removal', async () => {
    const app = signal(ColorScheme.Light);
    const canvas = signal(ColorScheme.Dark);
    const host = document.createElement('div');
    host.append(document.createElement('affine-edgeless-root'));
    const theme = new ThemeService({
      host,
      store: { id: 'doc' },
      getOptional: () => ({
        getAppTheme: () => app,
        getEdgelessTheme: () => canvas,
      }),
    } as unknown as BlockStdScope);
    const { ui } = await mount(setup(bars), {
      getOptional: (key: unknown) =>
        key === ThemeProvider ? theme : undefined,
    } as unknown as BlockStdScope);
    app.value = ColorScheme.Dark;
    await settle(ui);
    expect(instance.setOption).toHaveBeenCalledTimes(1);
    ui.querySelector<HTMLElement>('.dv-chart-canvas')!.style.setProperty(
      '--affine-text-secondary-color',
      'gray'
    );
    canvas.value = ColorScheme.Light;
    await settle(ui);
    expect(lastOption()).toMatchObject({
      yAxis: { axisLabel: { color: 'gray' } },
    });
    expect(instance.setOption).toHaveBeenCalledTimes(2);
    ui.remove();
    const update = vi.spyOn(ui, 'requestUpdate');
    canvas.value = ColorScheme.Dark;
    await Promise.resolve();
    expect(update).not.toHaveBeenCalled();
  });

  it('repaints the map on a theme change without losing its pan and zoom', async () => {
    const { ui } = await mount(
      setup({
        version: 1,
        type: 'map',
        latitudeId: 'lat',
        longitudeId: 'lon',
      })
    );
    const viewport = { center: [12, 24], zoom: 4 };
    const spy = vi
      .spyOn(instance, 'getOption')
      .mockReturnValue({ geo: [viewport] });
    const root = document.documentElement;
    const previous = root.dataset.theme;
    try {
      const canvas = ui.querySelector<HTMLElement>('.dv-chart-canvas')!;
      canvas.dispatchEvent(new PointerEvent('pointerdown'));
      document.dispatchEvent(new PointerEvent('pointerup'));
      await settle(ui);
      canvas.style.setProperty('--affine-background-secondary-color', 'navy');
      root.setAttribute('data-theme', previous === 'dark' ? 'light' : 'dark');
      await settle(ui);
      expect(lastOption()?.geo).toMatchObject({
        ...viewport,
        itemStyle: { areaColor: expect.stringContaining('navy') },
      });
      expect(instance.dispose).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
      root.setAttribute('data-theme', previous ?? 'light');
      await settle(ui);
      if (previous === undefined) delete root.dataset.theme;
    }
  });

  it('reserves the formatted bar label plus its gap and inset along the value axis', () => {
    const result = setup(bars).view.result$.value;
    if (result.status !== 'ready') throw new Error('Expected bars');
    const measureLabel = vi.fn((text: string) => ({
      width: text.includes('€') ? 107.25 : 16,
      height: 15.5,
    }));
    const input = {
      result: {
        ...result,
        points: result.points.map((point, index) => ({
          ...point,
          value: index === 1 ? 1234567.89 : point.value,
        })),
      },
      colors: {
        series: ['blue'],
        threshold: 'red',
        text: 'black',
        secondaryText: 'grey',
        line: 'grey',
        area: 'white',
      },
      labels: true,
      measureLabel,
      reducedMotion: true,
      format: (value: number) =>
        value === 1234567.89 ? '1 234 567,89 €' : String(value),
      formatX: String,
      labelOf: () => '',
    };
    expect(chartOption({ ...input, labels: false })?.grid).toMatchObject({
      right: 16,
      top: 24,
    });
    expect(measureLabel).not.toHaveBeenCalled();
    expect(
      chartOption({ ...input, orientation: 'horizontal' })?.grid
    ).toMatchObject({ right: 121, top: 24 });
    expect(measureLabel).toHaveBeenCalledWith('1 234 567,89 €');
    expect(chartOption(input)?.grid).toMatchObject({ right: 16, top: 29 });
  });

  it('paints at 12px and remeasures with the host font when it loads', async () => {
    let ready = false;
    let finish!: () => void;
    const loading = new Promise<void>(resolve => {
      finish = resolve;
    });
    const load = vi.fn(() => loading);
    const descriptor = Object.getOwnPropertyDescriptor(document, 'fonts');
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { check: () => ready, load },
    });
    const style = document.createElement('style');
    style.textContent = '.dv-chart-canvas { font-family: Inter, sans-serif }';
    document.head.append(style);
    try {
      const { ui } = await mount(setup(bars));
      expect(load).toHaveBeenCalledWith('12px Inter, sans-serif');
      expect(lastOption()).toMatchObject({
        textStyle: { fontSize: 12, fontFamily: 'sans-serif' },
      });
      ready = true;
      finish();
      await settle(ui);
      expect(instance.setOption).toHaveBeenCalledTimes(2);
      expect(lastOption()).toMatchObject({
        textStyle: { fontSize: 12, fontFamily: 'Inter, sans-serif' },
      });
    } finally {
      style.remove();
      if (descriptor) Object.defineProperty(document, 'fonts', descriptor);
      else Reflect.deleteProperty(document, 'fonts');
    }
  });

  it('draws the engine’s complete result and writes nothing on mount', async () => {
    const context = setup(bars);
    await mount(context);
    const option = lastOption();
    expect(option?.xAxis.data).toEqual(['Todo', 'Done', 'No value']);
    // Todo: Paris and Origin; Done: Cape Town and Beyond; none: Nowhere.
    expect(option?.series[0]?.data).toEqual([
      PER_STATUS,
      PER_STATUS,
      WITHOUT_STATUS,
    ]);
    expect(option?.aria).toMatchObject({ decal: { show: true } });
    expect(context.viewDataUpdate).not.toHaveBeenCalled();
  });

  it('loads the real atlas lazily and keeps pie totals and exclusions available in the table', async () => {
    const context = setup({
      version: 1,
      type: 'map',
      latitudeId: 'lat',
      longitudeId: 'lon',
      mapDisplay: {
        mode: 'pies',
        categoryId: 'status',
        level: 'country',
        weightId: 'qty',
      },
    });
    const { ui } = await mount(context);
    await vi.waitFor(() => expect(lastOption()?.series[0]?.type).toBe('pie'), {
      timeout: 10000,
    });
    expect(lastOption()?.series).toHaveLength(2);
    expect(JSON.stringify(lastOption()?.geo)).not.toContain('var(--');
    expect(ui.textContent).not.toContain('France');
    ui.querySelector<HTMLElement>(
      '[data-testid="dv-chart-data-toggle"]'
    )?.click();
    await settle(ui);
    const table = ui.querySelector('[data-testid="dv-chart-table"]');
    expect(table?.textContent).toContain('France');
    expect(table?.textContent).toContain('Todo');
    expect(table?.textContent).toContain('South Africa');
    expect(table?.textContent).toContain('Done');
    expect(table?.textContent).toContain('40');
    expect(table?.textContent).toContain('35');
    expect(
      ui.querySelector('[data-testid="dv-chart-excluded"]')?.textContent
    ).toContain('3 rows not drawn');
    expect(context.viewDataUpdate).not.toHaveBeenCalled();
  });

  it('explains all-zero zone totals and still offers their values', async () => {
    const context = setup(
      {
        version: 1,
        type: 'map',
        latitudeId: 'lat',
        longitudeId: 'lon',
        mapDisplay: { mode: 'clusters', weightId: 'qty' },
      },
      {
        source: {
          cellValueGet: (row: string, id: string) =>
            id === 'qty' ? 0 : VALUES[row]?.[id],
        },
      }
    );
    const { ui } = await mount(context);
    await vi.waitFor(() =>
      expect(ui.textContent).toContain('All area totals are zero')
    );
    expect(ui.querySelector('[data-testid="dv-chart-canvas"]')).toBeNull();
    ui.querySelector<HTMLElement>(
      '[data-testid="dv-chart-data-toggle"]'
    )?.click();
    await settle(ui);
    expect(
      ui.querySelector('[data-testid="dv-chart-table"] tbody')?.textContent
    ).toContain('0');
  });

  it('keeps the previous level and zoom controls if a read-only zoom would exceed the group budget', async () => {
    const chart = {
      version: 1,
      type: 'map',
      latitudeId: 'lat',
      longitudeId: 'lon',
      maxGroups: 1,
      mapDisplay: { mode: 'clusters' },
    } as const;
    const context = setup(chart, { readonly: true });
    context.view.geography$.value = {
      level: 'auto',
      zones: [],
      locateZone: ([lon], level) => ({
        id: level === 'continent' ? 'one' : String(lon),
        name: 'Zone',
        level,
        center: [0, 0],
      }),
    };
    const { ui, logic } = await mount(context);
    expect(context.view.result$.value).toMatchObject({
      mapLevel: 'continent',
      status: 'ready',
    });
    const spy = vi
      .spyOn(instance, 'getOption')
      .mockReturnValue({ geo: [{ zoom: 4 }] });
    try {
      ui.querySelector<HTMLElement>(
        '[data-testid="dv-chart-zoom-in"]'
      )?.click();
      await settle(ui);
      expect(context.view.result$.value).toMatchObject({
        mapLevel: 'continent',
        status: 'ready',
      });
      expect(ui.textContent).toContain('too many groups');
      expect(
        ui.querySelector('[data-testid="dv-chart-zoom-out"]')
      ).not.toBeNull();
      ui.querySelector<HTMLElement>(
        '[data-testid="dv-chart-zoom-reset"]'
      )?.click();
      await settle(ui);
      expect(ui.textContent).not.toContain('too many groups');
      expect(logic.activeIndex$.peek()).toBeUndefined();
      expect(context.viewDataUpdate).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it.each(['incomplete', 'unavailable', 'loading'] as const)(
    'withholds the result while the source is %s',
    async state => {
      const context = setup({ ...bars, type: 'number' } as ChartSettings);
      const { ui } = await mount(context);
      expect(ui.querySelector('.dv-chart-number-value')?.textContent).toBe(
        String(ROW_COUNT)
      );
      context.status.value = state;
      await settle(ui);
      expect(ui.querySelector('.dv-chart-number-value')).toBeNull();
      expect(
        ui
          .querySelector('[data-testid="dv-chart-state"]')
          ?.getAttribute('data-state')
      ).toBe(state);
      if (state === 'loading') {
        const ring = ui.querySelector<HTMLElement>('.dv-chart-spinner');
        const box = ring?.parentElement;
        expect(box?.dataset.type).toBe('number');
        expect(box?.getAttribute('aria-busy')).toBe('true');
        expect(box?.getAttribute('role')).toBe('status');
      }
    }
  );

  it('reaches points by keyboard: arrows announce, Enter lists contributors', async () => {
    const context = setup(bars);
    const { ui } = await mount(context);
    const canvas = ui.querySelector<HTMLElement>(
      '[data-testid="dv-chart-canvas"]'
    );
    expect(canvas?.getAttribute('role')).toBe('img');
    expect(canvas?.tabIndex).toBe(0);
    canvas?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await settle(ui);
    expect(
      ui.querySelector('[data-testid="dv-chart-live"]')?.textContent
    ).toContain('Todo: 2, 2 rows');
    canvas?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await settle(ui);
    const rows = ui.querySelectorAll<HTMLElement>(
      '[data-testid="dv-chart-contributors"] [data-testid="dv-chart-row"]'
    );
    expect([...rows].map(row => row.dataset.rowId)).toEqual(['r1', 'r2']);
    expect(context.openDetailPanel).not.toHaveBeenCalled();
    rows[ORIGIN_INDEX]?.click();
    expect(context.openDetailPanel).toHaveBeenCalledWith(
      expect.objectContaining({ rowId: 'r2' })
    );
  });

  // The list held the focus and heard no Escape: the key went up and did
  // something else (it left a host's full page), the list still open.
  describe('Escape in the list of contributors', () => {
    const LIST = '[data-testid="dv-chart-contributors"]';
    const ROW = `${LIST} [data-testid="dv-chart-row"]`;
    const escape = (target: Element | null | undefined) =>
      target?.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
          cancelable: true,
        })
      );
    const above = vi.fn();

    beforeEach(() => document.addEventListener('keydown', above));
    afterEach(() => document.removeEventListener('keydown', above));

    const openFromCanvas = async () => {
      const { ui } = await mount(setup(bars));
      const canvas = ui.querySelector<HTMLElement>(
        '[data-testid="dv-chart-canvas"]'
      );
      canvas?.focus();
      for (const key of ['ArrowRight', 'Enter']) {
        canvas?.dispatchEvent(new KeyboardEvent('keydown', { key }));
      }
      await settle(ui);
      expect(document.activeElement).toBe(ui.querySelector(ROW));
      return { ui, canvas };
    };

    it('closes the list, goes back to the chart, and stops there', async () => {
      const { ui, canvas } = await openFromCanvas();
      escape(document.activeElement);
      await settle(ui);
      expect(ui.querySelector(LIST)).toBeNull();
      expect(document.activeElement).toBe(canvas);
      expect(above).not.toHaveBeenCalled();
      // Nothing left to close: the next one is the host's.
      escape(canvas);
      expect(above).toHaveBeenCalledOnce();
    });

    it('goes back to the row of the data table it was opened from', async () => {
      const { ui } = await mount(setup(bars));
      ui.querySelector<HTMLElement>(
        '[data-testid="dv-chart-data-toggle"]'
      )?.click();
      await settle(ui);
      const open = ui.querySelector<HTMLElement>(
        '[data-testid="dv-chart-open-point"]'
      );
      open?.focus();
      open?.click();
      await settle(ui);
      ui.querySelector<HTMLElement>(ROW)?.focus();
      escape(document.activeElement);
      await settle(ui);
      expect(ui.querySelector(LIST)).toBeNull();
      expect(document.activeElement).toBe(open);
      expect(above).not.toHaveBeenCalled();
    });

    it('leaves the key to an open menu, and to a field that took it', async () => {
      const { ui } = await openFromCanvas();
      const row = document.activeElement as HTMLElement;
      popMenu(popupTargetFromElement(row), {
        options: { items: [menu.action({ name: 'Copy', select: () => {} })] },
      });
      expect(document.querySelector('affine-menu')).not.toBeNull();
      escape(row);
      await settle(ui);
      expect(document.querySelector('affine-menu')).toBeNull();
      expect(ui.querySelector(LIST)).not.toBeNull();

      const field = document.createElement('input');
      field.addEventListener('keydown', event => event.preventDefault());
      ui.querySelector(LIST)?.append(field);
      escape(field);
      await settle(ui);
      expect(ui.querySelector(LIST)).not.toBeNull();
    });
  });

  it('holds the same result and the threshold in the data table', async () => {
    const context = setup({
      ...bars,
      measure: { operation: 'sum', propertyId: 'qty' },
      threshold: floor,
    } as ChartSettings);
    const { ui } = await mount(context);
    expect(lastOption()?.series[0]?.markLine.data).toEqual([
      { yAxis: THRESHOLD },
    ]);
    ui.querySelector<HTMLElement>(
      '[data-testid="dv-chart-data-toggle"]'
    )?.click();
    await settle(ui);
    const table = ui.querySelector('[data-testid="dv-chart-table"]');
    const cells = [...(table?.querySelectorAll('tbody tr') ?? [])].map(row => [
      row.children[0]?.textContent?.trim(),
      row.children[1]?.textContent?.trim(),
    ]);
    expect(cells).toEqual([
      ['Todo', String(QTY.paris)],
      ['Done', String(QTY.capeTown)],
      ['No value', String(QTY.nowhere)],
    ]);
    expect(table?.querySelector('tfoot')?.textContent).toContain(
      `Floor: ${THRESHOLD}`
    );
    // No "Rows" column: a point opens from its title, as the table view's
    // rows do, by an icon named aloud and never read into the cell's text.
    const heads = [...(table?.querySelectorAll('thead th') ?? [])];
    expect(heads.map(head => head.textContent?.trim())).toEqual([
      'Category',
      'Value',
      'Empty values',
    ]);
    expect(table?.querySelector('tfoot th')?.getAttribute('colspan')).toBe(
      String(heads.length)
    );
    const opens = [
      ...(table?.querySelectorAll<HTMLButtonElement>(
        'tbody th[scope="row"] > [data-testid="dv-chart-open-point"]'
      ) ?? []),
    ];
    expect(opens.map(open => open.getAttribute('aria-label'))).toEqual([
      'Open 2 rows',
      'Open 2 rows',
      'Open row',
    ]);
    expect(opens.map(open => open.title)).toEqual(
      opens.map(open => open.getAttribute('aria-label'))
    );
    expect(opens.every(open => open.querySelector('svg'))).toBe(true);
    // A single row opens; a group lists its contributors, never one row.
    opens[2]?.click();
    expect(context.openDetailPanel).toHaveBeenCalledWith(
      expect.objectContaining({ rowId: 'r5' })
    );
    context.openDetailPanel.mockClear();
    opens[0]?.click();
    await settle(ui);
    const rows = ui.querySelectorAll<HTMLElement>(
      '[data-testid="dv-chart-contributors"] [data-testid="dv-chart-row"]'
    );
    expect([...rows].map(row => row.dataset.rowId)).toEqual(['r1', 'r2']);
    expect(context.openDetailPanel).not.toHaveBeenCalled();
  });

  it('maps three of five positions, keeps the origin and explains two exclusions', async () => {
    const context = setup({
      version: 1,
      type: 'map',
      latitudeId: 'lat',
      longitudeId: 'lon',
    });
    const { ui } = await mount(context);
    const option = lastOption();
    expect(loadWorldMap).toHaveBeenCalledOnce();
    expect(option?.geo).toMatchObject({ map: 'labre-world', roam: 'move' });
    expect(option?.series[0]).toMatchObject({ coordinateSystem: 'geo' });
    // GeoJSON order, longitude first (RFC 7946 §3.1.1).
    expect(option?.series[0]?.data).toEqual([
      [PARIS.lon, PARIS.lat],
      [0, 0],
      [CAPE_TOWN.lon, CAPE_TOWN.lat],
    ]);
    // At rest, only the map: method, basemap and exclusions on demand.
    expect(ui.textContent).not.toContain('Basemap: Natural Earth');
    expect(ui.textContent).not.toContain('WGS 84');
    expect(ui.querySelector('[data-testid="dv-chart-excluded"]')).toBeNull();
    ui.querySelector<HTMLElement>(
      '[data-testid="dv-chart-help-toggle"]'
    )?.click();
    ui.querySelector<HTMLElement>(
      '[data-testid="dv-chart-data-toggle"]'
    )?.click();
    await settle(ui);
    const help = ui.querySelector('[data-testid="dv-chart-help"]');
    expect(help?.textContent).toContain('Basemap: Natural Earth');
    expect(help?.textContent).toContain('WGS 84');
    const excluded = ui.querySelector('[data-testid="dv-chart-excluded"]');
    expect(excluded?.textContent).toContain('2 rows not drawn');
    expect(excluded?.textContent).toContain('Latitude outside −90 to 90');
    expect(excluded?.textContent).toContain('No longitude');
    // A point is one row: the click opens it, no list in between.
    instance.click?.({ dataIndex: ORIGIN_INDEX });
    expect(instance.dispatchAction).toHaveBeenLastCalledWith({
      type: 'hideTip',
    });
    expect(context.openDetailPanel).toHaveBeenCalledWith(
      expect.objectContaining({ rowId: 'r2' })
    );
  });

  it.each(['graph', 'chord'] as const)(
    'opens the exact %s endpoint even with duplicate titles and rechecks access before opening',
    async type => {
      const openRelation = vi.fn();
      const targets = signal([{ id: 'other-row', title: 'Paris' }]);
      const context = setup(
        { version: 1, type, relationId: 'status' },
        {
          source: {
            relationHost: {
              currentSourceId: 'stock',
              sources$: signal([{ id: 'other', title: 'Projects' }]),
              rows$: () => targets,
              openRow: openRelation,
            },
            propertyTypeGet: (id: string) =>
              id === 'status' ? 'relation' : TYPES[id],
            propertyDataGet: (id: string) =>
              id === 'status' ? { sourceId: 'other' } : {},
            propertyMetaGet: (kind: string) =>
              kind === 'relation' || kind === 'title'
                ? {
                    config: {
                      rawValue: {
                        toJson: ({ value }: { value: unknown }) => value,
                      },
                    },
                  }
                : propertyModelPresets.textPropertyModelConfig,
            cellValueGet: (id: string, field: string) => {
              if (field !== 'status') return VALUES[id]?.[field] ?? null;
              return id === 'r1' ? ['other-row'] : [];
            },
          },
        }
      );
      await mount(context);
      const { openDetailPanel } = context;
      const series = lastOption()?.series[0];
      const nodes = series?.data;
      expect(nodes).toMatchObject([
        { id: 'r1', name: 'Paris' },
        { id: 'other-row', name: 'Paris' },
      ]);
      const source = { dataIndex: 0, dataType: 'node', data: nodes?.[0] };
      const target = { dataIndex: 1, dataType: 'node', data: nodes?.[1] };
      instance.click?.(target);
      expect(openRelation).toHaveBeenLastCalledWith('other-row');
      instance.click?.(source);
      expect(openRelation).toHaveBeenLastCalledWith('r1');
      expect(openDetailPanel).not.toHaveBeenCalled();
      // A click on a link still opens the row that supplied the relation.
      instance.click?.({
        dataIndex: 0,
        dataType: 'edge',
        data: { pointIndex: 0 },
      });
      expect(openDetailPanel).toHaveBeenCalledTimes(1);
      expect(openDetailPanel).toHaveBeenLastCalledWith(
        expect.objectContaining({ rowId: 'r1' })
      );
      openDetailPanel.mockClear();
      instance.click?.({ ...source, data: { id: 'unrelated' } });
      instance.click?.({ ...source, data: { name: 'Paris' } });
      // Revoke the target without giving the canvas time to redraw.
      targets.value = [];
      instance.click?.(target);
      expect(openRelation).toHaveBeenCalledTimes(2);
      expect(openDetailPanel).not.toHaveBeenCalled();
    }
  );

  it('does not open a document for a Sankey category', () => {
    const link = {
      source: 'a',
      target: 'b',
      sourceLabel: 'Paris',
      targetLabel: 'Lyon',
    };
    expect(
      chartClickTarget(
        [
          {
            link,
            key: 'a-b',
            rowIds: ['r1'],
            value: 1,
            label: null,
            missing: 0,
          },
        ],
        { dataType: 'node', data: { id: 'a' }, dataIndex: 0 },
        'sankey'
      )
    ).toBeUndefined();
  });

  it('draws a source’s readings at their real positions and opens a row at its reading', async () => {
    const week = 7;
    const firstMeasure = 40;
    const secondMeasure = 35;
    const openChartReading = vi.fn();
    const values: Record<string, Record<string, number | null>> = {
      first: { r1: firstMeasure, r2: null },
      second: { r1: secondMeasure },
    };
    const context = setup(
      {
        version: 1,
        type: 'line',
        axis: { kind: 'readings' },
        measure: { operation: 'sum', propertyId: 'qty' },
      },
      {
        source: {
          openChartReading,
          chartReadings: () => ({
            status: 'ready',
            sourceId: 'stock',
            revision: 1,
            axis: { kind: 'relative' },
            periods: [
              { id: 'first', position: 0, label: 'Dec 1' },
              { id: 'second', position: week, label: 'Dec 8' },
            ],
            value: (readingId: string, rowId: string) =>
              values[readingId]?.[rowId],
          }),
        },
      }
    );
    const { ui } = await mount(context);
    expect(lastOption()?.series[0]?.data).toEqual([
      [0, firstMeasure],
      [week, secondMeasure],
    ]);
    // One contributor: straight to the row at that reading.
    instance.click?.({ dataIndex: 1 });
    expect(openChartReading).toHaveBeenCalledWith('second', 'r1');
    // Two members, one without a measurement: the list, then the reading.
    instance.click?.({ dataIndex: 0 });
    await settle(ui);
    const rows = ui.querySelectorAll<HTMLElement>(
      '[data-testid="dv-chart-contributors"] [data-testid="dv-chart-row"]'
    );
    rows[ORIGIN_INDEX]?.click();
    expect(openChartReading).toHaveBeenLastCalledWith('first', 'r2');
    expect(context.openDetailPanel).not.toHaveBeenCalled();
  });

  it('offers bars when a donut cannot be drawn', async () => {
    const context = setup({
      version: 1,
      type: 'donut',
      groupBy: 'status',
      measure: { operation: 'sum', propertyId: 'qty' },
    });
    const { ui } = await mount(context);
    ui.querySelector<HTMLElement>('[data-testid="dv-chart-use-bars"]')?.click();
    expect(context.viewData.value.chart).toMatchObject({
      type: 'bar',
      groupBy: 'status',
      measure: { operation: 'sum', propertyId: 'qty' },
    });
  });

  it.each([false, true])(
    'keeps help and data under the chart, never a configuration (read-only: %s)',
    async readonly => {
      const { ui } = await mount(setup(bars, { readonly }));
      expect(ui.querySelector('[data-testid="dv-chart-type"]')).toBeNull();
      expect(ui.querySelector('[data-testid="dv-chart-config"]')).toBeNull();
      expect(
        ui.querySelector('[data-testid="dv-chart-help-toggle"]')
      ).not.toBeNull();
      expect(
        ui.querySelector('[data-testid="dv-chart-data-toggle"]')
      ).not.toBeNull();
    }
  );

  it('draws the filtered, sorted and searched rows, and stores filter and sort', async () => {
    const context = setup({ ...bars, type: 'number' } as ChartSettings);
    const { ui } = await mount(context);
    const count = () =>
      ui.querySelector('.dv-chart-number-value')?.textContent?.trim();
    expect(count()).toBe(String(ROW_COUNT));
    context.view.traitGet(filterTraitKey)?.filterSet({
      type: 'group',
      op: 'and',
      conditions: [
        {
          type: 'filter',
          left: { type: 'ref', name: 'qty' },
          function: 'greatThan',
          args: [{ type: 'literal', value: THRESHOLD }],
        },
      ],
    });
    await settle(ui);
    // Paris (40) and Cape Town (35).
    expect(count()).toBe('2');
    expect(context.viewData.value.filter.conditions).toHaveLength(1);
    // Search reads the shown properties only: the title, never the hidden qty.
    context.view.setSearch('Cape');
    await settle(ui);
    expect(count()).toBe('1');
    context.view.setSearch(String(QTY.capeTown));
    await settle(ui);
    expect(count()).toBe('0');
  });

  it('orders the categories by the view’s sort and stores it', async () => {
    const context = setup(bars);
    await mount(context);
    expect(lastOption()?.xAxis.data).toEqual(['Todo', 'Done', 'No value']);
    context.view
      .traitGet(sortTraitKey)
      ?.setSortList([{ ref: { type: 'ref', name: 'qty' }, desc: false }]);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(context.viewData.value.sort?.sortBy).toHaveLength(1);
    const { ui } = await mount(context);
    await settle(ui);
    // Nowhere (-5) now reads before every Todo row.
    expect(lastOption()?.xAxis.data[0]).not.toBe('Todo');
  });

  it('draws one line per row, named by title, each point opening its row at its reading', async () => {
    const openChartReading = vi.fn();
    const context = setup(perRow, {
      source: {
        openChartReading,
        chartReadings: () =>
          readings({ first: PARIS_ORIGIN, second: PARIS_ALONE }),
      },
    });
    const { ui } = await mount(context);
    // One series per readable row, in the view's order, never a raw id.
    expect(lastOption()?.series.map(series => series.name)).toEqual(TITLES);
    // Origin (second series), first reading.
    instance.click?.({ seriesIndex: 1, dataIndex: 0 });
    expect(openChartReading).toHaveBeenCalledWith('first', 'r2');
    // Origin is not in the second reading: a gap opens nothing.
    instance.click?.({ seriesIndex: 1, dataIndex: 1 });
    expect(openChartReading).toHaveBeenCalledOnce();

    const canvas = ui.querySelector<HTMLElement>(
      '[data-testid="dv-chart-canvas"]'
    );
    expect(canvas?.getAttribute('aria-label')).toContain(
      `one line per row, ${TITLES.length} lines`
    );
    canvas?.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
    expect(instance.dispatchAction).toHaveBeenLastCalledWith({
      type: 'highlight',
      seriesIndex: TITLES.length - 1,
      dataIndex: 1,
    });
    canvas?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await settle(ui);
    expect(
      ui.querySelector('[data-testid="dv-chart-live"]')?.textContent?.trim()
    ).toBe(`Paris, Dec 1: ${PARIS_QTY}`);
    canvas?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(openChartReading).toHaveBeenLastCalledWith('first', 'r1');

    ui.querySelector<HTMLElement>(
      '[data-testid="dv-chart-data-toggle"]'
    )?.click();
    await settle(ui);
    const table = ui.querySelector('[data-testid="dv-chart-table"]');
    expect(table?.querySelector('thead th')?.textContent?.trim()).toBe('Line');
    const [first] = table?.querySelectorAll('tbody tr') ?? [];
    expect(
      [...(first?.children ?? [])]
        .slice(0, 3)
        .map(cell => cell.textContent?.trim())
    ).toEqual(['Paris', 'Dec 1', String(PARIS_QTY)]);
    // The title of a missing reading stays in the grid, with no phantom
    // action or keyboard stop. The same row's measured reading can open.
    const origin = [...(table?.querySelectorAll('tbody tr') ?? [])].filter(
      row => row.querySelector('th')?.textContent?.trim() === TITLES[1]
    );
    expect(origin).toHaveLength(2);
    const action = '[data-testid="dv-chart-open-point"]';
    expect(origin[0]?.querySelector(action)).toBeTruthy();
    expect(origin[1]?.querySelector(action)).toBeNull();
  });

  it('numbers two rows of the same title, so their lines never share a name', async () => {
    const context = setup(perRow, {
      source: {
        chartReadings: () =>
          readings({ first: PARIS_ORIGIN, second: PARIS_ALONE }),
        cellValueGet: (rowId: string, id: string) =>
          id === 'title' && rowId === 'r2'
            ? 'Paris'
            : (VALUES[rowId]?.[id] ?? null),
      },
    });
    await mount(context);
    expect(
      lastOption()
        ?.series.map(series => series.name)
        .slice(0, 2)
    ).toEqual(['Paris', 'Paris (2)']);
  });

  it('zooms and recentres the map by buttons, coordinates whole in the table', async () => {
    const context = setup({
      version: 1,
      type: 'map',
      latitudeId: 'lat',
      longitudeId: 'lon',
    });
    const { ui } = await mount(context);
    const zoom = (action: string) =>
      ui.querySelector<HTMLButtonElement>(
        `[data-testid="dv-chart-zoom-${action}"]`
      );
    expect(zoom('in')?.tagName).toBe('BUTTON');
    expect(zoom('in')?.getAttribute('aria-label')).toBe('Zoom in on the map');
    zoom('in')?.click();
    expect(instance.setOption).toHaveBeenLastCalledWith({
      geo: { id: 'labre-geo', zoom: ZOOMED_ONCE },
    });
    const draws = instance.setOption.mock.calls.length;
    zoom('reset')?.click();
    expect(instance.setOption).toHaveBeenCalledTimes(draws + 1);
    // A Lit update (a menu, a focus) redraws nothing: the zoom stays.
    ui.requestUpdate();
    await settle(ui);
    expect(instance.setOption).toHaveBeenCalledTimes(draws + 1);
    ui.querySelector<HTMLElement>(
      '[data-testid="dv-chart-data-toggle"]'
    )?.click();
    await settle(ui);
    expect(
      ui.querySelector('[data-testid="dv-chart-table"] tbody')?.textContent
    ).toContain('48.8566');
    expect(zoom('in')).not.toBeNull();
  });
});

const frame = () =>
  new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
const menuEntry = (testId: string) =>
  document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
/**
 * A run of whitespace, folded to one space: matches the gap in "a \n b",
 * nothing in "ab".
 * https://regex101.com/?regex=%5Cs%2B&testString=a%20%0A%20b
 */
const WHITESPACE = /\s+/g;
const menuText = () =>
  document
    .querySelector('affine-menu')
    ?.textContent?.replace(WHITESPACE, ' ') ?? '';

describe('chart configuration', () => {
  it('opens from the toolbar where a table has New, never read-only', async () => {
    const context = setup(bars);
    const { logic } = await mount(context);
    const tool = document.createElement('data-view-header-tools-chart');
    tool.dataViewLogic = logic;
    document.body.append(tool);
    await tool.updateComplete;
    const button = tool.querySelector<HTMLElement>(
      '[data-testid="dv-tools-chart-config"]'
    );
    expect(button?.getAttribute('aria-haspopup')).toBe('menu');
    expect(button?.textContent).toContain('Configure chart');
    button?.click();
    await frame();
    expect(menuEntry('dv-chart-config')).not.toBeNull();
    const entries = [
      'dv-chart-type',
      'dv-chart-measure',
      'dv-chart-group-by',
      'dv-chart-options',
    ];
    expect(entries.filter(id => !menuEntry(id))).toEqual([]);
    context.readonly$.value = true;
    tool.requestUpdate();
    await tool.updateComplete;
    expect(
      tool.querySelector('[data-testid="dv-tools-chart-config"]')
    ).toBeNull();
  });

  it('is an entry of the view settings, which offer no grouping nor row colours', async () => {
    const context = setup(bars);
    const { logic } = await mount(context);
    const anchor = document.createElement('div');
    document.body.append(anchor);
    popViewOptions(
      popupTargetFromElement(anchor),
      logic as never,
      undefined,
      englishWording
    );
    await frame();
    expect(menuEntry('dv-view-setting-chart')?.textContent).toContain(
      'Configure chart'
    );
    expect(menuText()).toContain('Filter');
    expect(menuText()).toContain('Sort');
    expect(menuText()).not.toContain('Group');
    expect(menuEntry('dv-view-setting-color-rules')).toBeNull();
    menuEntry('dv-view-setting-chart')?.click();
    await frame();
    expect(menuEntry('dv-chart-config')).not.toBeNull();
  });

  it('assigns latitude and longitude independently, even to an incomplete map', async () => {
    const context = setup({
      version: 1,
      type: 'map',
      latitudeId: 'lat',
      longitudeId: 'lon',
    });
    const { logic } = await mount(context);
    const anchor = document.createElement('div');
    document.body.append(anchor);
    popChartConfig(popupTargetFromElement(anchor), logic, englishWording);
    await frame();
    expect(menuEntry('dv-chart-latitude')).not.toBeNull();
    expect(menuEntry('dv-chart-longitude')).not.toBeNull();
    // The same column for both: the other stays, the chart asks to be fixed.
    menuEntry('dv-chart-latitude')?.click();
    await frame();
    const menus = document.querySelectorAll('affine-menu');
    const lon = [
      ...(menus[menus.length - 1]?.querySelectorAll<HTMLElement>(
        'affine-menu-button'
      ) ?? []),
    ].find(button => button.textContent?.trim() === 'lon');
    lon?.click();
    expect(context.viewData.value.chart).toMatchObject({
      latitudeId: 'lon',
      longitudeId: 'lon',
    });
    expect(context.view.result$.value.status).toBe('invalid');
    document.body.innerHTML = '';
    document.body.append(anchor);
    popChartConfig(popupTargetFromElement(anchor), logic, englishWording);
    await frame();
    expect(menuEntry('dv-chart-latitude')).not.toBeNull();
    expect(menuEntry('dv-chart-longitude')).not.toBeNull();
  });

  it('swaps the two coordinates in one action, both still configurable', async () => {
    const context = setup({
      version: 1,
      type: 'map',
      latitudeId: 'lat',
      longitudeId: 'lon',
    });
    const { logic } = await mount(context);
    const anchor = document.createElement('div');
    document.body.append(anchor);
    popChartConfig(popupTargetFromElement(anchor), logic, englishWording);
    await frame();
    menuEntry('dv-chart-swap-coordinates')?.click();
    expect(context.viewData.value.chart).toMatchObject({
      latitudeId: 'lon',
      longitudeId: 'lat',
    });
    expect(context.viewDataUpdate).toHaveBeenCalledOnce();
    popChartConfig(popupTargetFromElement(anchor), logic, englishWording);
    await frame();
    expect(menuEntry('dv-chart-latitude')?.textContent).toContain('lon');
    expect(menuEntry('dv-chart-longitude')?.textContent).toContain('lat');
  });
});

/** The entry named `text` in the newest menu (the sub-menu last opened). */
const lastMenuEntry = (text: string) => {
  const menus = document.querySelectorAll('affine-menu');
  return [
    ...(menus[menus.length - 1]?.querySelectorAll<HTMLElement>(
      'affine-menu-button'
    ) ?? []),
  ].find(button => button.textContent?.trim() === text);
};

async function openConfig(logic: ChartViewUILogic) {
  const anchor = document.createElement('div');
  document.body.append(anchor);
  popChartConfig(popupTargetFromElement(anchor), logic, englishWording);
  await frame();
}

describe('chart lines per row', () => {
  const withReadings = {
    source: {
      chartReadings: () =>
        readings({ first: PARIS_ORIGIN, second: PARIS_ALONE }),
    },
  };

  it('switches a readings line to one line per row, and back when counting', async () => {
    const context = setup(
      { ...perRow, splitByRow: undefined } as ChartSettings,
      withReadings
    );
    const { logic } = await mount(context);
    await openConfig(logic);
    expect(menuEntry('dv-chart-series')?.textContent).toContain(
      'One combined line'
    );
    menuEntry('dv-chart-series')?.click();
    await frame();
    menuEntry('dv-chart-series-per-row')?.click();
    expect(context.viewData.value.chart).toMatchObject({ splitByRow: true });
    expect(context.view.result$.value.status).toBe('ready');
    // A row has no count of its own: counting drops the split, never stores an invalid query.
    await openConfig(logic);
    menuEntry('dv-chart-measure')?.click();
    await frame();
    lastMenuEntry('Count rows')?.click();
    expect(context.viewData.value.chart).not.toHaveProperty('splitByRow');
    expect(context.view.result$.value.status).toBe('ready');
    await openConfig(logic);
    expect(menuEntry('dv-chart-series')).toBeNull();
  });
});

describe('chart threshold', () => {
  async function openThreshold(logic: ChartViewUILogic) {
    await openConfig(logic);
    menuEntry('dv-chart-options')?.click();
    await frame();
    await reopenThreshold();
  }
  async function reopenThreshold() {
    menuEntry('dv-chart-threshold')?.click();
    // The menu focuses its search field, then the form its value (two frames).
    await frame();
    await frame();
    await frame();
  }
  const field = (name: string) =>
    document.querySelector<HTMLInputElement>(
      `[data-testid="dv-chart-threshold-${name}"]`
    );
  const type = (name: string, text: string) => {
    const input = field(name);
    if (!input) return;
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const press = (key: string) =>
    field('value')?.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true })
    );
  const stored = (context: ReturnType<typeof setup>) => {
    const chart = context.viewData.value.chart;
    return chart && 'threshold' in chart ? chart.threshold : undefined;
  };
  const SUM = { operation: 'sum', propertyId: 'qty' } as const;
  const DECIMAL = 12.5;

  it('saves value and label together with Save, French decimals, value field first', async () => {
    const context = setup({ ...bars, measure: SUM } as ChartSettings);
    const { logic } = await mount(context);
    await openThreshold(logic);
    // The value takes the focus, never the label (P3 recette).
    expect(document.activeElement).toBe(field('value'));
    type('value', '12,5');
    type('label', 'Floor');
    field('save')?.click();
    expect(stored(context)).toEqual({
      value: DECIMAL,
      label: 'Floor',
      accent: 'red',
    });
    expect(field('value')).toBeNull();
    // Reopened in the same menu, it reads what was just saved.
    await reopenThreshold();
    expect(field('value')?.value).toBe('12.5');
    expect(field('label')?.value).toBe('Floor');
  });

  it('refuses a non-number aloud, keeps zero, cancels, removes when emptied', async () => {
    const context = setup({
      ...bars,
      measure: SUM,
      threshold: floor,
    } as ChartSettings);
    const { logic } = await mount(context);
    await openThreshold(logic);
    type('value', 'abc');
    press('Enter');
    await frame();
    expect(stored(context)).toEqual(floor);
    expect(field('value')?.getAttribute('aria-invalid')).toBe('true');
    expect(field('error')?.getAttribute('role')).toBe('alert');
    // Zero is a threshold, not an absence.
    type('value', '0');
    await frame();
    expect(field('error')).toBeNull();
    press('Enter');
    expect(stored(context)).toEqual({ ...floor, value: 0 });
    // Cancel and Escape leave the chart as it was.
    await reopenThreshold();
    type('value', '-1 250,75');
    field('cancel')?.click();
    expect(field('value')).toBeNull();
    await reopenThreshold();
    type('value', '7');
    press('Escape');
    expect(field('value')).toBeNull();
    expect(stored(context)).toEqual({ ...floor, value: 0 });
    // Emptied, the threshold goes.
    await reopenThreshold();
    type('value', '');
    field('save')?.click();
    expect(stored(context)).toBeUndefined();
  });
});

describe('chart settings', () => {
  const fields = [
    { id: 'status', kind: 'tag' as const },
    { id: 'qty', kind: 'number' as const },
    { id: 'when', kind: 'date' as const },
  ];

  it('offers only the types the schema can answer', () => {
    expect(compatibleTypes(fields)).toEqual([
      'number',
      'bar',
      'line',
      'boxplot',
      'donut',
      'pie',
      'treemap',
    ]);
    expect(
      compatibleTypes([...fields, { id: 'lon', kind: 'number' }])
    ).toContain('map');
    expect(compatibleTypes([{ id: 'qty', kind: 'number' }])).toEqual([
      'number',
    ]);
    // A line without a date needs the source's readings.
    expect(compatibleTypes([{ id: 'qty', kind: 'number' }], true)).toEqual([
      'number',
      'line',
    ]);
  });

  it('keeps the measure and says when a threshold cannot follow', () => {
    const withThreshold = {
      ...bars,
      measure: { operation: 'sum', propertyId: 'qty' },
      threshold: floor,
    } as ChartSettings;
    const line = retarget(withThreshold, 'line', fields, 'Europe/Paris');
    expect(line.thresholdDropped).toBe(false);
    expect(line.settings).toMatchObject({
      type: 'line',
      measure: { operation: 'sum', propertyId: 'qty' },
      axis: { kind: 'date', propertyId: 'when', timeZone: 'Europe/Paris' },
      threshold: floor,
    });
    const donut = retarget(withThreshold, 'donut', fields, 'Europe/Paris');
    expect(donut.thresholdDropped).toBe(true);
    expect(donut.settings).not.toHaveProperty('threshold');
  });

  it('keeps one line per row across a numeric change, drops it where it cannot apply', () => {
    const average = {
      ...perRow,
      measure: { operation: 'average', propertyId: 'lat' },
    } as ChartSettings;
    expect(keepSplit(average)).toMatchObject({ splitByRow: true });
    const count = {
      ...perRow,
      measure: { operation: 'count-all' },
    } as ChartSettings;
    expect(keepSplit(count)).not.toHaveProperty('splitByRow');
    const dated = {
      ...perRow,
      axis: {
        kind: 'date',
        propertyId: 'when',
        period: 'month',
        timeZone: 'UTC',
      },
    } as ChartSettings;
    expect(keepSplit(dated)).not.toHaveProperty('splitByRow');
    expect(
      keepSplit({ ...perRow, splitByRow: false } as ChartSettings)
    ).not.toHaveProperty('splitByRow');
    expect(
      retarget(perRow, 'bar', fields, 'UTC', true).settings
    ).not.toHaveProperty('splitByRow');
    expect(
      retarget(perRow, 'line', fields, 'UTC', true).settings
    ).toMatchObject({ splitByRow: true });
  });

  it.each([
    ['12,5', 12.5],
    ['-1 250,75', -1250.75],
    ['1 000,5', 1000.5],
    ['−3', -3],
    ['0', 0],
    ['-0', 0],
    ['1.5', 1.5],
    [',5', 0.5],
  ])('reads the threshold %s as %d', (text, value) => {
    expect(parseThresholdValue(text)).toBe(value);
  });

  it.each(['', 'abc', '1e3', '0x10', '1,2,3', 'Infinity', '12,5 €'])(
    'refuses the threshold %j',
    text => {
      expect(parseThresholdValue(text)).toBeUndefined();
    }
  );

  it('breaks a line where a measure is missing, never smooths or bridges it', () => {
    // Irregular positions on purpose: 1 then 9, a measured 3 then a blank.
    const first = 1;
    const last = 9;
    const measured = 3;
    const option = chartOption({
      result: {
        status: 'ready',
        type: 'line',
        rowIds: ['a', 'b'],
        excluded: [],
        axisKind: 'absolute',
        points: [
          {
            key: 'd1',
            label: null,
            value: measured,
            rowIds: ['a'],
            missing: 0,
            x: first,
          },
          {
            key: 'd2',
            label: null,
            value: null,
            rowIds: ['b'],
            missing: 1,
            x: last,
          },
        ],
      },
      colors: {
        series: ['#000'],
        threshold: '#f00',
        text: '#000',
        secondaryText: '#666',
        line: '#ccc',
        area: '#eee',
      },
      reducedMotion: true,
      labelOf: () => '',
      format: String,
      formatX: String,
    }) as DrawnOption;
    expect(option.animation).toBe(false);
    expect(option.series[0]).toMatchObject({
      smooth: false,
      connectNulls: false,
    });
    // Real positions, not indices: irregular gaps kept.
    expect(option.series[0]?.data).toEqual([
      [first, measured],
      [last, '-'],
    ]);
  });
});
