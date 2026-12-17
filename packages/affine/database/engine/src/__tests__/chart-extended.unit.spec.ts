import { init, use } from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';
import { beforeAll, describe, expect, it } from 'vitest';

import type { ChartPoint, ChartResult } from '../core/chart/types.js';
import { chartPalette } from '../view-presets/chart/chart-palette.js';
import { loadChartEngine } from '../view-presets/chart/echarts-loader.js';
import {
  chartEventPointIndex,
  chartOption,
  chartPointTarget,
} from '../view-presets/chart/echarts-option.js';

type Ready = Extract<ChartResult, { status: 'ready' | 'empty' }>;
type Type = Ready['type'];
type SeriesData = { getRawDataItem(index: number): unknown; count(): number };
type Model = {
  getSeriesByIndex(index: number): {
    getData(dataType?: string): SeriesData;
  };
};

const SERIES = ['#111111', '#222222', '#333333', '#444444'];
/** The editor's palette without grey and slate. */
const PALETTE_SIZE = 8;
const SIZE = { width: 800, height: 500 };
const LOAD_TIMEOUT = 30000;

const point = (key: string, extra: Partial<ChartPoint> = {}): ChartPoint => ({
  key,
  label: key,
  value: 1,
  rowIds: [key],
  missing: 0,
  ...extra,
});

const ready = (type: Type, points: ChartPoint[]): Ready => ({
  status: 'ready',
  type,
  rowIds: points.flatMap(each => each.rowIds),
  points,
  excluded: [],
});

const inputOf = (result: Ready, labels = true) => ({
  result,
  labels,
  colors: {
    series: SERIES,
    threshold: '#ff0000',
    text: '#000000',
    secondaryText: '#555555',
    line: '#cccccc',
    area: '#eeeeee',
  },
  reducedMotion: true,
  labelOf: (each: ChartPoint) => each.label ?? '?',
  format: (value: number) => `${value}u`,
  formatX: String,
});

/** Draws for real (SVG, server side) and checks click and keyboard agree. */
function render(result: Ready, labels = true) {
  const option = chartOption(inputOf(result, labels));
  if (!option) throw new Error('no option');
  const instance = init(null, undefined, {
    renderer: 'svg',
    ssr: true,
    ...SIZE,
  });
  try {
    instance.setOption(option, true);
    const model = (instance as unknown as { getModel(): Model }).getModel();
    const clicked = result.points.map((_, index) => {
      const target = chartPointTarget(result.points, index, result.type);
      if (!target) return undefined;
      const data = model
        .getSeriesByIndex(target.seriesIndex)
        .getData(target.dataType)
        .getRawDataItem(target.dataIndex);
      return chartEventPointIndex(
        result.points,
        { ...target, data },
        result.type
      );
    });
    return { option, svg: instance.renderToSVGString(), clicked, model };
  } finally {
    instance.dispose();
  }
}

const count = (text: string, needle: string) => text.split(needle).length - 1;

beforeAll(async () => {
  await loadChartEngine();
  use(SVGRenderer);
}, LOAD_TIMEOUT);

describe('chartPalette', () => {
  it('rotates the icon palette from the accent and leaves grey and slate out', () => {
    const palette = chartPalette(value => value, 'teal');
    expect(palette[0]).toContain('callout-icon-teal');
    expect(palette).toHaveLength(PALETTE_SIZE);
    expect(palette.join()).not.toContain('grey');
    expect(palette.join()).not.toContain('text-secondary');
    expect(chartPalette(value => value)[0]).toContain('callout-icon-blue');
    expect(chartPalette(value => value, 'grey')[0]).toContain(
      'callout-icon-grey'
    );
    expect(chartPalette(value => value, 'slate')[0]).toContain(
      'text-secondary'
    );
    expect(chartPalette(() => '#53b2ef', 'unknown')[0]).toBe('#53b2ef');
  });
});

describe('extended charts', () => {
  it('draws a full pie with named slices and leader lines', () => {
    const result = ready('pie', [
      point('a', { label: 'Same', value: 3 }),
      point('b', { label: 'Same', value: 1 }),
    ]);
    const { option, svg, clicked } = render(result);
    expect(option.series).toMatchObject([
      { type: 'pie', radius: ['0%', '72%'], labelLine: { show: true } },
    ]);
    expect(count(svg, 'Same: 3u')).toBe(1);
    expect(svg).toContain('Same: 1u');
    expect(svg.toLowerCase()).toContain(SERIES[1]);
    expect(clicked).toEqual([0, 1]);
  });

  it('keeps holes in a scatter and colours quadrants around a centred origin', () => {
    const result = ready('quadrant', [
      point('ne', { xy: [3, 4] }),
      point('nw', { xy: [-7, 2] }),
      point('none'),
      point('sw', { xy: [-1, -1] }),
    ]);
    const { option, svg, clicked } = render(result);
    const xAxis = option.xAxis as { min: Function; max: Function };
    expect(xAxis.min({ min: -7, max: 3 })).toBe(-7);
    expect(xAxis.max({ min: -0.42, max: 0.3 })).toBe(0.5);
    expect(option.series).toMatchObject([
      {
        data: [
          { itemStyle: { color: SERIES[0] } },
          { itemStyle: { color: SERIES[1] } },
          { value: ['-', '-'] },
          { itemStyle: { color: SERIES[2] } },
        ],
      },
    ]);
    expect(svg).toContain('nw');
    expect(clicked).toEqual([0, 1, 2, 3]);
    expect(render(ready('scatter', result.points)).clicked).toEqual([
      0, 1, 2, 3,
    ]);
  });

  it('lays boxes horizontally and ties each outlier to its box', () => {
    const result = ready('boxplot', [
      point('a', { label: 'Alpha', box: [1, 2, 3, 4, 5], outliers: [] }),
      point('b', {
        label: 'Beta <b>',
        box: [2, 3, 4, 5, 6],
        outliers: [
          { value: 20, rowId: 'x' },
          { value: -9, rowId: 'y' },
        ],
      }),
    ]);
    const { option, svg, clicked, model } = render(result);
    expect(option.yAxis).toMatchObject({ type: 'category', inverse: true });
    expect(svg).toContain('Alpha');
    const outliers = model.getSeriesByIndex(1).getData();
    expect(outliers.count()).toBe(2);
    expect(
      chartEventPointIndex(
        result.points,
        { seriesIndex: 1, dataIndex: 1, data: outliers.getRawDataItem(1) },
        'boxplot'
      )
    ).toBe(1);
    expect(clicked).toEqual([0, 1]);
    const [box] = option.series as {
      tooltip: { formatter: (params: unknown) => string };
    }[];
    expect(
      box?.tooltip.formatter({ name: 'Beta <b>', value: [2, 3, 4, 5, 6] })
    ).toBe('Beta &lt;b&gt;<br>2u · [3u | <b>4u</b> | 5u] · 6u');
  });

  const links = [
    point('e1', {
      value: 2,
      link: {
        source: 'n1',
        target: 'n2',
        sourceLabel: 'Alpha',
        targetLabel: 'Alpha',
      },
    }),
    point('e2', {
      value: 5,
      link: {
        source: 'n2',
        target: 'n3',
        sourceLabel: 'Alpha',
        targetLabel: 'Gamma',
      },
    }),
    point('loop', {
      value: 1,
      link: {
        source: 'n3',
        target: 'n3',
        sourceLabel: 'Gamma',
        targetLabel: 'Gamma',
      },
    }),
    point('none'),
  ];

  it.each(['graph', 'chord'] as const)(
    'draws a %s whose twin labels stay two nodes',
    type => {
      const result = ready(type, links);
      const { svg, clicked, model, option } = render(result);
      expect(option.series).toMatchObject([
        { labelLayout: { hideOverlap: true } },
      ]);
      expect(model.getSeriesByIndex(0).getData().count()).toBe(3);
      expect(count(svg, '>Alpha<')).toBe(2);
      expect(svg.toLowerCase()).toContain(SERIES[2]);
      expect(clicked).toEqual([0, 1, 2, undefined]);
      const node = model.getSeriesByIndex(0).getData().getRawDataItem(0);
      expect(
        chartEventPointIndex(
          result.points,
          { seriesIndex: 0, dataIndex: 0, dataType: 'node', data: node },
          type
        )
      ).toBe(-1);
    }
  );

  it('draws a temporal sankey and leaves its self-loop out', () => {
    const steps = [
      point('s1', {
        value: 4,
        link: {
          arrivalIndex: 2,
          source: 'p1:a',
          target: 'p2:a',
          sourceLabel: 'A · Jan',
          targetLabel: 'A · Feb',
        },
      }),
      point('s2', {
        value: 2,
        link: {
          arrivalIndex: 2,
          source: 'p1:a',
          target: 'p2:b',
          sourceLabel: 'A · Jan',
          targetLabel: 'A · Feb',
        },
      }),
      point('self', {
        value: 1,
        link: {
          source: 'p2:b',
          target: 'p2:b',
          sourceLabel: 'A · Feb',
          targetLabel: 'A · Feb',
        },
      }),
    ];
    const { svg, clicked, model } = render(ready('sankey', steps));
    expect(model.getSeriesByIndex(0).getData('edge').count()).toBe(2);
    expect(count(svg, 'A · Feb')).toBe(2);
    const nodes = model.getSeriesByIndex(0).getData();
    expect(nodes.getRawDataItem(0)).toMatchObject({ depth: 1 });
    expect(nodes.getRawDataItem(1)).toMatchObject({ depth: 2 });
    expect(svg).toContain('4u');
    expect(clicked).toEqual([0, 1, undefined]);
  });

  it('nests a treemap on two levels and reads groups as no point', () => {
    const result = ready('treemap', [
      point('a', { label: 'Same', parentLabel: 'North', value: 4 }),
      point('b', { label: 'Lone', value: 2 }),
      point('c', { label: 'Same', parentLabel: 'North', value: 3 }),
      point('d', { label: 'Other', parentLabel: 'South', value: 1 }),
    ]);
    const { option, svg, clicked, model } = render(result);
    expect(option.series).toMatchObject([
      {
        data: [
          { name: 'North', children: [{ pointIndex: 0 }, { pointIndex: 2 }] },
          { name: 'Lone', pointIndex: 1 },
          { name: 'South', children: [{ pointIndex: 3 }] },
        ],
      },
    ]);
    expect(svg).toContain('North');
    expect(count(svg, 'Same')).toBe(2);
    expect(clicked).toEqual([0, 1, 2, 3]);
    const group = model.getSeriesByIndex(0).getData().getRawDataItem(1);
    expect(
      chartEventPointIndex(
        result.points,
        { dataIndex: 1, data: group },
        'treemap'
      )
    ).toBe(-1);
    expect(render(ready('treemap', [point('x'), point('y')])).clicked).toEqual([
      0, 1,
    ]);
  });

  it('reads the older shapes by position and rejects a forged index', () => {
    const points = [point('a'), point('b')];
    expect(
      chartEventPointIndex(
        points,
        { seriesIndex: 0, dataIndex: 1, data: 7 },
        'bar'
      )
    ).toBe(1);
    expect(chartEventPointIndex(points, { dataIndex: 1 }, 'graph')).toBe(-1);
    expect(
      chartEventPointIndex(points, { data: { pointIndex: 9 } }, 'pie')
    ).toBe(-1);
    expect(chartPointTarget(points, 1, 'bar')).toEqual({
      seriesIndex: 0,
      dataIndex: 1,
    });
    expect(render(ready('donut', points)).clicked).toEqual([0, 1]);
  });
});
