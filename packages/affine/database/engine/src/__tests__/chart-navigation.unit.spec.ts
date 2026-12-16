import { init, use } from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';
import { assert, expect, it } from 'vitest';

import { calculateChartRows } from '../core/chart/calculate.js';
import { loadChartEngine } from '../view-presets/chart/echarts-loader.js';
import {
  chartOption,
  navigateMap,
} from '../view-presets/chart/echarts-option.js';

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
