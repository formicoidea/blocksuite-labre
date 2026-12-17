/**
 * Zones on the map, drawn by a real ECharts in the DOM-less SVG renderer:
 * proportional bubbles and pies stay on their coordinates through pan and
 * zoom, a zero never becomes a slice, and every drawn item reads back to
 * its point for a click and for the keyboard.
 */
import { init, use } from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';
import { assert, expect, it } from 'vitest';

import type { ChartPoint, MapDisplay } from '../core/chart/types.js';
import { loadChartEngine } from '../view-presets/chart/echarts-loader.js';
import { bubbleRadius } from '../view-presets/chart/echarts-map.js';
import {
  chartEventPointIndex,
  chartOption,
  type ChartOptionInput,
  chartPointTarget,
  navigateMap,
} from '../view-presets/chart/echarts-option.js';

type Item = { pointIndex: number; name?: string; value: unknown };
type Series = {
  type: string;
  center?: number[];
  radius?: number;
  data: Item[];
  tooltip: { formatter: (params: unknown) => string };
};
type Built = {
  series: Series[];
  legend?: { data: string[] };
  geo: Record<string, unknown>;
};

const PARIS: [number, number] = [2.35, 48.86];
const BERLIN: [number, number] = [13.4, 52.52];
const MADRID: [number, number] = [-3.7, 40.42];
const LIMA: [number, number] = [-77.04, -12.05];

const zone = (id: string, name: string) => ({
  id,
  name,
  level: 'country' as const,
});
const part = (
  zoneId: string,
  coordinates: [number, number],
  category: string | null,
  label: string | null,
  value: number | null
): ChartPoint => ({
  key: `${zoneId}:${String(category)}`,
  label,
  category,
  value,
  rowIds: [`${zoneId}-row`],
  missing: 0,
  coordinates,
  zone: zone(zoneId, zoneId.toUpperCase()),
});

it('keeps literal suffixes and homonyms distinct across legend, tooltips and data', () => {
  const points = [
    ...PIES,
    part('fr', PARIS, 'other', 'Alpha (2)', 1),
    part('fr', PARIS, 'c', 'Alpha', 2),
  ];
  const option = build(input(points, { mode: 'pies' }, 'world'));
  expect(option.legend?.data).toEqual([
    'Alpha',
    'Beta',
    'Alpha (2)',
    'Alpha (2) (2)',
  ]);
  expect(option.series[1]?.data.map(p => p.name)).toEqual([
    'Alpha',
    'Beta',
    'Alpha (2) (2)',
    'Alpha (2)',
  ]);
});

const PIES: ChartPoint[] = [
  part('fr', PARIS, 'a', 'Alpha', 30),
  part('fr', PARIS, 'b', 'Beta', 10),
  part('de', BERLIN, 'b', 'Beta', 40),
  part('de', BERLIN, 'a', 'Alpha', 0),
  part('de', BERLIN, 'c', 'Alpha', 120),
  part('es', MADRID, 'a', 'Alpha', 0),
  part('es', MADRID, 'b', 'Beta', null),
];

const input = (
  points: ChartPoint[],
  mapDisplay: MapDisplay | undefined,
  worldMap?: string,
  extra: Partial<ChartOptionInput> = {}
): ChartOptionInput => ({
  result: {
    status: 'ready',
    type: 'map',
    rowIds: [],
    points,
    excluded: [],
  },
  mapDisplay,
  worldMap,
  reducedMotion: true,
  colors: {
    area: 'white',
    line: 'grey',
    secondaryText: 'black',
    text: 'black',
    threshold: 'red',
    series: ['blue', 'green', 'orange'],
  },
  format: String,
  formatX: String,
  labelOf: point => point.label ?? 'Empty',
  zoneLabelOf: point => `Zone ${point.zone?.name ?? ''}`,
  ...extra,
});

const build = (value: ChartOptionInput) => {
  const option = chartOption(value);
  assert(option);
  return option as unknown as Built & Record<string, unknown>;
};

async function worldMap() {
  const engine = await loadChartEngine();
  use(SVGRenderer);
  return (await engine.loadWorldMap()).name;
}

function render(option: Record<string, unknown>) {
  const instance = init(null, undefined, {
    renderer: 'svg',
    ssr: true,
    width: 800,
    height: 400,
  });
  instance.setOption(option, true);
  return instance;
}

/** A filled mark in a series colour: see the comment where it is used. */
const PALETTE_FILL = /fill="(blue|green|orange)"/g;

type Layout = { cx: number; cy: number; r: number };
/** ECharts' own layout of a pie, after its coordinate system moved. */
const pieLayout = (instance: ReturnType<typeof init>, seriesIndex: number) =>
  (
    instance as unknown as {
      getModel(): {
        getSeriesByIndex(index: number): {
          getData(): { getItemLayout(index: number): Layout };
        };
      };
    }
  )
    .getModel()
    .getSeriesByIndex(seriesIndex)
    .getData()
    .getItemLayout(0);

const pixel = (
  instance: ReturnType<typeof init>,
  coordinates: [number, number]
) => instance.convertToPixel({ geoIndex: 0 }, coordinates) as number[];

it('draws one proportional pie per zone, never a zero, with one colour per category', () => {
  const option = build(input(PIES, { mode: 'pies' }, 'world'));
  // Madrid has no positive part: no pie, rather than two equal slices.
  expect(option.series.map(series => series.center)).toEqual([BERLIN, PARIS]);
  const [berlin, paris] = option.series;
  assert(berlin && paris);
  expect(berlin.data.map(item => item.pointIndex)).toEqual([2, 4]);
  expect(paris.data.map(item => item.pointIndex)).toEqual([0, 1]);
  // Area, not radius, follows the total: 160 against 40 is twice the radius.
  expect(berlin.radius).toBeCloseTo(2 * Number(paris.radius));
  expect(paris.radius).toBe(bubbleRadius(40, 160));
  // Two raw categories share the label Alpha and stay apart.
  expect(option.legend?.data).toEqual(['Alpha', 'Beta', 'Alpha (2)']);
  const colorOf = (series: Series, name: string) =>
    (
      series.data.find(item => item.name === name) as unknown as {
        itemStyle: { color: string };
      }
    ).itemStyle.color;
  expect(colorOf(berlin, 'Beta')).toBe(colorOf(paris, 'Beta'));
  expect(colorOf(paris, 'Alpha')).not.toBe(colorOf(berlin, 'Alpha (2)'));
  expect(option.geo).toMatchObject({ bottom: 40 });
  expect(
    build(input(PIES, { mode: 'pies' }, 'world', { legend: false }))
  ).not.toHaveProperty('legend');
});

it('reads every drawn slice and bubble back to its point, by click and by keyboard', () => {
  const displays: MapDisplay[] = [{ mode: 'pies' }, { mode: 'clusters' }];
  displays.forEach(display => {
    const points = PIES;
    const option = build(input(points, display, 'world'));
    points.forEach((_, index) => {
      const target = chartPointTarget(points, index, 'map', display);
      const item = target
        ? option.series[target.seriesIndex]?.data[target.dataIndex]
        : undefined;
      const drawn =
        typeof item?.value === 'number' || Array.isArray(item?.value);
      if (!drawn) return;
      expect(item?.pointIndex).toBe(index);
      expect(
        chartEventPointIndex(points, { ...target, data: item }, 'map')
      ).toBe(index);
    });
  });
  // A zero part draws nothing for the keyboard to land on.
  expect(chartPointTarget(PIES, 3, 'map', { mode: 'pies' })).toBeUndefined();
  // Default points stay positional.
  expect(chartPointTarget(PIES, 3, 'map')).toEqual({
    seriesIndex: 0,
    dataIndex: 3,
  });
});

it('sizes cluster bubbles by area, keeps holes and escapes names in tooltips', () => {
  const points = [
    { ...part('fr', PARIS, null, null, 25), zone: zone('fr', '<b>x</b>') },
    part('de', BERLIN, null, null, 100),
    part('es', MADRID, null, null, 0),
  ];
  const option = build(
    input(points, { mode: 'clusters' }, 'world', { zoneLabelOf: undefined })
  );
  const [bubbles] = option.series;
  assert(bubbles);
  expect(option.series).toHaveLength(1);
  const sizes = bubbles.data.map(
    item => (item as unknown as { symbolSize?: number }).symbolSize
  );
  expect(sizes[1]).toBeCloseTo(2 * Number(sizes[0]));
  expect(bubbles.data[2]).toEqual({ value: '-', pointIndex: 2 });
  const tip = bubbles.tooltip.formatter({
    name: bubbles.data[0]?.name,
    marker: '',
    value: bubbles.data[0]?.value,
  });
  expect(tip).toBe('&lt;b&gt;x&lt;/b&gt;<br>25');
  const pie = build(input(PIES, { mode: 'pies' }, 'world')).series[0];
  expect(pie?.tooltip.formatter({ name: '<i>', marker: '', value: 40 })).toBe(
    'Zone DE · 160<br>&lt;i&gt;: 40'
  );
});

it('opens on the given viewport and keeps the default points', () => {
  const option = build(
    input(PIES, undefined, 'world', {
      mapViewport: { center: [0.1, -0.2], zoom: 4 },
    })
  );
  expect(option.geo).toMatchObject({ center: [0.1, -0.2], zoom: 4 });
  expect(option.geo).toMatchObject({ bottom: 0, preserveAspect: 'contain' });
  expect(option.series).toHaveLength(1);
  expect(option.series[0]?.data).toEqual(PIES.map(point => point.coordinates));
});

it('keeps pies and bubbles on their coordinates through zoom and pan on a real map', async () => {
  const map = await worldMap();
  const points = [...PIES, part('pe', LIMA, 'a', 'Alpha', 5)];
  const instance = render(build(input(points, { mode: 'pies' }, map)));
  try {
    const svg = () => instance.renderToSVGString();
    // Five positive parts in three pies, plus three legend icons. Matches
    // 'fill="blue"', rejects 'fill="white"' (the land).
    // https://regex101.com/?regex=fill%3D%22(blue%7Cgreen%7Corange)%22&testString=fill%3D%22blue%22%20fill%3D%22white%22
    expect(svg().match(PALETTE_FILL)).toHaveLength(5 + 3);
    const follows = () => {
      [BERLIN, PARIS, LIMA].forEach((center, seriesIndex) => {
        const layout = pieLayout(instance, seriesIndex);
        const [x, y] = pixel(instance, center);
        expect(layout.cx).toBeCloseTo(Number(x), 1);
        expect(layout.cy).toBeCloseTo(Number(y), 1);
      });
    };
    follows();
    const radius = pieLayout(instance, 0).r;
    const before = pixel(instance, PARIS);
    navigateMap(instance, 'in');
    follows();
    instance.dispatchAction({
      type: 'geoRoam',
      componentType: 'geo',
      geoIndex: 0,
      dx: 60,
      dy: -20,
    });
    follows();
    expect(pixel(instance, PARIS)).not.toEqual(before);
    // A pie keeps its pixel size: zooming in spreads the zones apart.
    expect(pieLayout(instance, 0).r).toBeCloseTo(radius);
  } finally {
    instance.dispose();
  }
  const clusters = render(build(input(points, { mode: 'clusters' }, map)));
  try {
    // The inside label shows the weight of bubbles large enough for it.
    expect(clusters.renderToSVGString()).toContain('>120<');
  } finally {
    clusters.dispose();
  }
}, 30000);

it('draws the same marks on the bare graticule when the outline is missing', async () => {
  await worldMap();
  const instance = render(build(input(PIES, { mode: 'pies' })));
  try {
    expect(instance.renderToSVGString().match(PALETTE_FILL)).toHaveLength(
      4 + 3
    );
  } finally {
    instance.dispose();
  }
}, 30000);
