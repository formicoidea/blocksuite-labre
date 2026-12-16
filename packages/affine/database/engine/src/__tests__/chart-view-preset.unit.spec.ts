import {
  effects as menuEffects,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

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
import { chartOption } from '../view-presets/chart/echarts-option.js';
import { compatibleTypes, retarget } from '../view-presets/chart/settings.js';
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
 */

const instance = {
  setOption: vi.fn(),
  getOption: () => ({ geo: [{ zoom: 1 }] }),
  resize: vi.fn(),
  dispose: vi.fn(),
  dispatchAction: vi.fn(),
  click: undefined as ((params: { dataIndex: number }) => void) | undefined,
  on(_event: 'click', handler: (params: { dataIndex: number }) => void) {
    this.click = handler;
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

async function mount(context: ReturnType<typeof setup>) {
  const logic = new ChartViewUILogic(context.root as never, context.view);
  const ui = document.createElement('dv-chart-view-ui');
  ui.logic = logic;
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

describe('chart view', () => {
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
    expect(context.openDetailPanel).toHaveBeenCalledWith(
      expect.objectContaining({ rowId: 'r2' })
    );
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

  it('keeps help and data under the chart, never a configuration, even writable', async () => {
    for (const readonly of [false, true]) {
      const { ui } = await mount(setup(bars, { readonly }));
      expect(ui.querySelector('[data-testid="dv-chart-type"]')).toBeNull();
      expect(ui.querySelector('[data-testid="dv-chart-config"]')).toBeNull();
      expect(
        ui.querySelector('[data-testid="dv-chart-help-toggle"]')
      ).not.toBeNull();
      expect(
        ui.querySelector('[data-testid="dv-chart-data-toggle"]')
      ).not.toBeNull();
      document.body.innerHTML = '';
    }
  });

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
      geo: { id: 'labre-geo', zoom: 2 },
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
const menuText = () =>
  document.querySelector('affine-menu')?.textContent?.replace(/\s+/g, ' ') ??
  '';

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
    for (const id of [
      'dv-chart-type',
      'dv-chart-measure',
      'dv-chart-group-by',
      'dv-chart-options',
    ]) {
      expect(menuEntry(id)).not.toBeNull();
    }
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

describe('chart settings', () => {
  const fields = [
    { id: 'status', kind: 'tag' as const },
    { id: 'qty', kind: 'number' as const },
    { id: 'when', kind: 'date' as const },
  ];

  it('offers only the types the schema can answer', () => {
    expect(compatibleTypes(fields)).toEqual(['number', 'bar', 'donut', 'line']);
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
