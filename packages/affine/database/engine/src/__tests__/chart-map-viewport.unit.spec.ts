import { init, use } from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';
import { assert, beforeAll, expect, it, vi } from 'vitest';

import { calculateChartRows } from '../core/chart/calculate.js';
import { locateZone, zones } from '../core/chart/geography/atlas.js';
import { relativePosition } from '../core/chart/geography/scale.js';
import type { ChartPoint, MapDisplay } from '../core/chart/types.js';
import type { ChartSettings } from '../view-presets/chart/define.js';
import {
  loadChartEngine,
  type ChartEngine,
  type ChartInstance,
} from '../view-presets/chart/echarts-loader.js';
import { chartOption } from '../view-presets/chart/echarts-option.js';
import { createMapLayer } from '../view-presets/chart/map-layer.js';
import { MapSession } from '../view-presets/chart/map-session.js';
import {
  fitMap,
  homeExtent,
  visibleExtent,
} from '../view-presets/chart/map-viewport.js';

// Register the real engine once. The full suite may load the chart modules
// from a cold transform cache, which is not part of a viewport calculation.
let engine: ChartEngine;
beforeAll(async () => {
  engine = await loadChartEngine();
  use(SVGRenderer);
});

type Pair = [number, number];
const paris: Pair = [2.35, 48.86];
const newYork: Pair = [-74, 40.71];
const fiji: Pair[] = [
  [179.378397, -16.569018],
  [-179.9, -16.7],
];
const atlas = { zones, locateZone, level: 'auto' as const };
const map = (mapDisplay?: MapDisplay) =>
  ({
    version: 1,
    type: 'map',
    latitudeId: 'lat',
    longitudeId: 'lon',
    mapDisplay,
  }) as const satisfies ChartSettings;
const result = (positions: Pair[], display?: MapDisplay) => {
  const data = calculateChartRows(
    {
      status: 'ready',
      rowIds: positions.map((_, i) => String(i)),
      kind: id => (id === 'cat' ? 'boolean' : 'number'),
      cell: (row, id) =>
        id === 'cat'
          ? row === '0'
          : positions[Number(row)]?.[id === 'lon' ? 0 : 1],
    },
    { ...map(display), viewId: 'v' },
    undefined,
    atlas
  );
  assert(data.status === 'ready');
  return data;
};
const frame = (clientWidth: number, clientHeight: number) =>
  ({ clientWidth, clientHeight }) as HTMLElement;
const driver = (zoom: number, center: Pair = [0, 0]) =>
  ({
    getOption: () => ({ geo: [{ zoom, center }] }),
  }) as unknown as ChartInstance;
function mockEngine() {
  return { openMapLayer: async () => createMapLayer(() => {}) } as ChartEngine;
}

it('opens a selected continent on countries and never gets coarser when zooming in', async () => {
  const settings = map({ mode: 'clusters', zoneId: 'EU' });
  const data = result([paris], settings.mapDisplay);
  expect(data.mapLevel).toBe('country');
  expect(data.points[0]?.zone?.id).toBe('FRA');
  const session = new MapSession();
  session.updateScope(settings, data);
  await session.prepare(mockEngine(), frame(960, 460), data, settings);
  const change = vi.fn();
  const home = session.home;
  session.move(driver(home.zoom * 1.01, home.center), false, change);
  expect(change).not.toHaveBeenCalled();
  session.move(driver(16, home.center), false, change);
  expect(change).toHaveBeenLastCalledWith('region');
  session.move(driver(home.zoom, home.center), true, change);
  expect(change).toHaveBeenLastCalledWith('auto');
  session.dispose();
});

it('preserves a manual position through resize, then fits the new aspect ratio on reset', async () => {
  const session = new MapSession();
  const data = result([paris, newYork]);
  const settings = map();
  session.updateScope(settings, data);
  await session.prepare(engine, frame(1600, 400), data, settings);
  const first = session.home;
  const pan: Pair = [0.1, -0.6];
  session.move(driver(12, pan), false, () => {});
  const mobile = frame(300, 700);
  expect(session.resize(mobile)).toBe(true);
  const moved = await session.prepare(engine, mobile, data, settings);
  expect(moved?.mapViewport).toEqual({ zoom: 12, center: pan });
  expect(session.home.zoom).toBeLessThan(first.zoom);
  session.move(driver(session.home.zoom, session.home.center), true, () => {});
  const scene = await session.prepare(engine, mobile, data, settings);
  assert(scene?.map);
  const instance = render(300, 700, scene.map.name, data, scene.mapViewport);
  try {
    for (const coord of [paris, newYork]) {
      const [x, y] = instance.convertToPixel({ geoIndex: 0 }, coord) as Pair;
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(300);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(700);
    }
    expect(instance.renderToSVGString()).not.toContain('NaN');
  } finally {
    instance.dispose();
    session.dispose();
  }
});

function render(
  width: number,
  height: number,
  worldMap: string,
  data: ReturnType<typeof result>,
  mapViewport: ReturnType<typeof fitMap>,
  mapMeridian: 0 | 180 = 0,
  mapDisplay?: MapDisplay,
  mapRadius?: number
) {
  const option = chartOption({
    result: data,
    worldMap,
    mapViewport,
    mapMeridian,
    mapDisplay,
    mapRadius,
    reducedMotion: true,
    labelOf: (p: ChartPoint) => p.label ?? '',
    format: String,
    formatX: String,
    colors: {
      text: 'black',
      secondaryText: 'grey',
      area: 'white',
      line: 'grey',
      threshold: 'red',
      series: ['blue', 'green'],
    },
  });
  assert(option);
  const instance = init(null, undefined, {
    renderer: 'svg',
    ssr: true,
    width,
    height,
  });
  instance.setOption(option, true);
  return instance;
}

it.each(['points', 'clusters', 'pies'] as const)(
  'fits both sides of the dateline with %s and preserves WGS 84 values',
  async mode => {
    const settings = map(
      mode === 'pies' ? { mode, categoryId: 'cat' } : { mode }
    );
    const data = result(fiji, settings.mapDisplay);
    if (mode !== 'points') {
      expect(data.mapBounds).toEqual([179.378397, -16.7, -179.9, -16.569018]);
      expect(data.mapLevel).toBe('region');
      expect(data.points[0]?.zone?.id).toBe('FJ-N');
    }

    const session = new MapSession();
    session.updateScope(settings, data);
    const scene = await session.prepare(
      engine,
      frame(900, 480),
      data,
      settings
    );
    assert(scene?.map);
    expect(scene.mapMeridian).toBe(180);
    expect(scene.mapViewport.zoom).toBeGreaterThan(10);
    const before = JSON.stringify(data);
    const instance = render(
      900,
      480,
      scene.map.name,
      data,
      scene.mapViewport,
      scene.mapMeridian,
      settings.mapDisplay
    );
    try {
      expect(JSON.stringify(data)).toBe(before);
      const svg = instance.renderToSVGString();
      expect(svg).not.toContain('NaN');
      expect(svg).toContain('fill="blue"');
      for (const point of data.points) {
        assert(point.coordinates);
        const coord = relativePosition(point.coordinates, scene.mapMeridian);
        const [x, y] = instance.convertToPixel({ geoIndex: 0 }, coord) as Pair;
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(900);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(480);
      }
    } finally {
      instance.dispose();
      session.dispose();
    }
  }
);

it('filters remote countries and islands before expanding a detailed viewport and frees the slot', () => {
  let ids: string[] = [];
  const register = vi.fn(
    (
      _id: string,
      data: Parameters<Parameters<typeof createMapLayer>[0]>[1]
    ) => {
      ids = data.features.map(f => f.properties.name);
    }
  );
  const layer = createMapLayer(register);
  const size = { width: 960, height: 460 };
  const detail = { meridian: 0 as const };
  const view = {
    ...fitMap(size, homeExtent([{ coordinates: paris }]).bounds),
    zoom: 256,
  };
  const id = layer.render(view, size, detail).name;
  expect(ids).toContain('FR-IDF');
  expect(
    ids.some(id => id.startsWith('CA-') || id === 'CAN' || id === 'ATA')
  ).toBe(false);
  expect(ids.length).toBeLessThan(25);
  expect(layer.changes(view, size, detail)).toBe(false);
  expect(layer.render(view, size, detail).name).toBe(id);
  expect(register).toHaveBeenCalledTimes(1);
  const other = fitMap(size, homeExtent([{ coordinates: newYork }]).bounds);
  expect(layer.changes(other, size, detail)).toBe(true);
  layer.render(other, size, detail);
  expect(ids).toContain('US-NY');
  layer.dispose();
  expect(ids).toEqual([]);
});

it('uses a bounded zoom on a single position and keeps world data inside the frame', () => {
  const size = { width: 860, height: 440 };
  const one = fitMap(size, homeExtent([{ coordinates: paris }]).bounds);
  expect(one.zoom).toBeGreaterThan(1);
  expect(Number.isFinite(one.zoom)).toBe(true);
  const { bounds, meridian } = homeExtent([
    { coordinates: [-122, 39] },
    { coordinates: [1, 44] },
    { coordinates: [120, 0] },
  ]);
  assert(bounds);
  expect(meridian).toBe(0);
  const visible = visibleExtent(fitMap(size, bounds), size);
  expect(visible[0]).toBeLessThanOrEqual(bounds[0]);
  expect(visible[2]).toBeGreaterThanOrEqual(bounds[2]);
});

it.each(['clusters', 'pies'] as const)(
  'leaves room between neighbouring Icelandic %s and enlarges them on zoom',
  async mode => {
    const settings = map({
      mode,
      zoneId: 'ISL',
      ...(mode === 'pies' ? { categoryId: 'cat' } : {}),
    });
    const data = result(
      zones.filter(zone => zone.parentId === 'ISL').map(z => z.center),
      settings.mapDisplay
    );

    const session = new MapSession();
    session.updateScope(settings, data);
    const host = frame(930, 480);
    const scene = await session.prepare(engine, host, data, settings);
    assert(scene?.map);
    const instance = render(
      930,
      480,
      scene.map.name,
      data,
      scene.mapViewport,
      scene.mapMeridian,
      settings.mapDisplay,
      scene.mapRadius
    );
    try {
      const centers = data.points.map(point => {
        assert(point.coordinates);
        return instance.convertToPixel(
          { geoIndex: 0 },
          point.coordinates
        ) as Pair;
      });
      expect(centers).toHaveLength(8);
      for (const [i, [x, y]] of centers.entries()) {
        for (const [otherX, otherY] of centers.slice(i + 1)) {
          expect(Math.hypot(x - otherX, y - otherY)).toBeGreaterThanOrEqual(
            2 * scene.mapRadius + 3
          );
        }
      }
      const option = instance.getOption().series as {
        radius?: number;
        data?: { symbolSize?: number }[];
      }[];
      expect(
        mode === 'pies'
          ? option[0]?.radius
          : Number(option[0]?.data?.[0]?.symbolSize) / 2
      ).toBe(scene.mapRadius);
      session.move(
        driver(session.home.zoom * 2, session.home.center),
        false,
        () => {}
      );
      const zoomed = await session.prepare(engine, host, data, settings);
      expect(zoomed?.mapRadius).toBeGreaterThan(scene.mapRadius);
    } finally {
      instance.dispose();
      session.dispose();
    }
  }
);

it('keeps an offshore point visible in a viewport with no administrative polygons', async () => {
  const pos: Pair = [-130, -40];
  const data = result([pos]);

  const session = new MapSession();
  const settings = map();
  session.updateScope(settings, data);
  await session.prepare(engine, frame(900, 480), data, settings);
  session.move(driver(256, session.home.center), false, () => {});
  const scene = await session.prepare(engine, frame(900, 480), data, settings);
  assert(scene?.map);
  const instance = render(
    900,
    480,
    scene.map.name,
    data,
    scene.mapViewport,
    scene.mapMeridian
  );
  try {
    const [x, y] = instance.convertToPixel({ geoIndex: 0 }, pos) as Pair;
    expect(x).toBeCloseTo(450);
    expect(y).toBeCloseTo(240);
    expect(instance.renderToSVGString()).not.toContain('NaN');
  } finally {
    instance.dispose();
    session.dispose();
  }
});
