import { init, use } from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';
import { assert, expect, it, vi } from 'vitest';

import { calculateChartRows } from '../core/chart/calculate.js';
import { loadChartEngine } from '../view-presets/chart/echarts-loader.js';
import {
  chartOption,
  navigateMap,
} from '../view-presets/chart/echarts-option.js';

import { equalEarth } from '../view-presets/chart/equal-earth.js';
import { attachMapZoom } from '../view-presets/chart/map-navigation.js';

it('matches the PROJ spherical Equal Earth reference and reverses the transformation', () => {
  // https://proj.org/en/stable/operations/projections/eqearth.html
  const [x, y] = equalEarth.project([122, 47]);
  expect(x).toBeCloseTo(1.55, 2);
  expect(y).toBeCloseTo(-0.89, 2);
  const samples: [number, number][] = [
    [0, 0],
    [180, 0],
    [-180, 89.999],
    [49, -71],
    [2.352212345, 48.856612345],
  ];
  for (const point of samples) {
    const [lon, lat] = equalEarth.unproject(equalEarth.project(point));
    expect(lon).toBeCloseTo(point[0], 8);
    expect(lat).toBeCloseTo(point[1], 8);
  }
  expect(equalEarth.unproject([0, 5])[1]).toBeCloseTo(-90, 4);
});

it('keeps named coordinates precise and pans, zooms and recentres a real map locally', async () => {
  const values: Record<string, number> = {
    northing: 48.856612345,
    easting: 2.352212345,
  };
  const result = calculateChartRows(
    {
      status: 'ready',
      rowIds: ['point'],
      kind: () => 'number',
      cell: (_, field) => values[field],
    },
    {
      version: 1,
      type: 'map',
      latitudeId: 'northing',
      longitudeId: 'easting',
      viewId: 'v',
    }
  );
  assert(result.status === 'ready');
  expect(result.points[0]?.coordinates).toEqual([
    values.easting,
    values.northing,
  ]);
  const engine = await loadChartEngine();
  const map = await engine.loadWorldMap();
  const option = chartOption({
    result,
    worldMap: map.name,
    reducedMotion: true,
    colors: {
      area: 'white',
      line: 'grey',
      secondaryText: 'black',
      text: 'black',
      threshold: 'red',
      series: ['blue'],
    },
    format: String,
    formatX: String,
    labelOf: point => point.key,
  });
  assert(option);
  // A real ECharts transform in the DOM-less renderer. happy-dom does not
  // implement a CanvasRenderingContext2D.
  use(SVGRenderer);
  const instance = init(null, undefined, {
    renderer: 'svg',
    ssr: true,
    width: 800,
    height: 400,
  });
  try {
    instance.setOption(option, true);
    const at = (lng: number) =>
      instance.convertToPixel({ geoIndex: 0 }, [lng, 0]) as number[];
    const x = (lng: number) => Number(at(lng)[0]);
    // Inspect the painted land as well as coordinates. A geoRoam dispatch
    // without the native drag can change the latter but leave the land fixed.
    const land = () => {
      const svg = new DOMParser().parseFromString(
        instance.renderToSVGString(),
        'image/svg+xml'
      );
      const coast = [...svg.querySelectorAll('path')].find(
        path => path.getAttribute('fill') === 'white'
      );
      assert(coast);
      return [coast.getAttribute('d'), coast.getAttribute('transform')];
    };
    const original = land();
    const start = x(0);
    const oldStep = x(10) - start;
    const north = instance.convertToPixel(
      { geoIndex: 0 },
      [10, 60]
    ) as number[];
    expect(Number(north[1])).toBeLessThan(Number(at(0)[1]));
    expect(Number(north[0]) - start).toBeLessThan(x(10) - start);
    const point = [values.easting, values.northing];
    const pixel = () =>
      instance.convertToPixel({ geoIndex: 0 }, point) as number[];
    const [px, py] = pixel();
    const host = document.createElement('div');
    Object.defineProperties(host, {
      clientWidth: { value: 800 },
      clientHeight: { value: 400 },
    });
    vi.spyOn(host, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 800, 400)
    );
    const moved = vi.fn();
    const detach = attachMapZoom(host, instance, moved);
    const pointer = (kind: string) => new PointerEvent(kind, { pointerId: 5 });
    document.dispatchEvent(pointer('pointerup'));
    expect(moved).not.toHaveBeenCalled();
    host.dispatchEvent(pointer('pointerdown'));
    document.dispatchEvent(pointer('pointerup'));
    expect(moved).toHaveBeenCalledOnce();
    host.dispatchEvent(pointer('pointerdown'));
    document.dispatchEvent(pointer('pointercancel'));
    expect(moved).toHaveBeenCalledTimes(2);
    const wheel = (ctrlKey: boolean) =>
      host.dispatchEvent(
        Object.assign(
          new WheelEvent('wheel', { deltaY: -100, cancelable: true }),
          { clientX: px, clientY: py, ctrlKey }
        )
      );
    expect(wheel(false)).toBe(true);
    expect(wheel(true)).toBe(false);
    await new Promise(resolve => requestAnimationFrame(resolve));
    expect(pixel()[0]).toBeCloseTo(Number(px), 1);
    expect(pixel()[1]).toBeCloseTo(Number(py), 1);
    expect(land()).not.toEqual(original);
    expect(x(10) - x(0)).toBeCloseTo(2 * oldStep);
    detach();
    expect(wheel(true)).toBe(true);
    navigateMap(instance, 'reset');
    const step = x(10) - start;
    expect(step).toBeGreaterThan(0);
    navigateMap(instance, 'in');
    expect(x(10) - start).toBeCloseTo(step * 2);
    expect(land()).not.toEqual(original);
    navigateMap(instance, 'out');
    expect(x(10) - start).toBeCloseTo(step);
    instance.dispatchAction({
      type: 'geoRoam',
      componentType: 'geo',
      geoIndex: 0,
      dx: 50,
      dy: 0,
    });
    expect(x(0)).toBeCloseTo(start + 50);
    navigateMap(instance, 'in');
    expect(x(0)).toBeCloseTo(start + 100);
    navigateMap(instance, 'reset');
    expect(x(0)).toBeCloseTo(start);
    expect(land()).toEqual(original);
    expect(x(10) - start).toBeCloseTo(step);
  } finally {
    instance.dispose();
  }
}, 30000);
