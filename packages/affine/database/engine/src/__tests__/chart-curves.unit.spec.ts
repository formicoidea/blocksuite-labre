import { init, use } from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';
import { assert, expect, it } from 'vitest';

import { calculateChartRows } from '../core/chart/calculate.js';
import { loadChartEngine } from '../view-presets/chart/echarts-loader.js';
import {
  chartOption,
  chartPointIndex,
  chartPointPosition,
} from '../view-presets/chart/echarts-option.js';

it('draws one distinct line per row and maps its local positions back to authorized points', async () => {
  const result = calculateChartRows(
    {
      status: 'ready',
      rowIds: ['r1', 'r2'],
      kind: () => 'number',
      cell: () => undefined,
    },
    {
      version: 1,
      viewId: 'view',
      sourceId: 'src',
      type: 'line',
      axis: { kind: 'readings' },
      splitByRow: true,
      measure: { operation: 'sum', propertyId: 'stock' },
      threshold: { value: 1.5, label: 'Stock', accent: 'red' },
    },
    {
      status: 'ready',
      sourceId: 'src',
      axis: { kind: 'relative' },
      revision: 1,
      periods: [
        { id: 'p1', position: 0 },
        { id: 'p2', position: 25 },
        { id: 'p3', position: 60 },
      ],
      value: (id, row) => {
        if (row === 'r1') return id === 'p1' ? 0 : 2;
        if (id === 'p2') return null;
        return id === 'p1' ? 1 : 4;
      },
    }
  );
  assert(result.status === 'ready');
  const input = {
    result,
    colors: {
      area: 'white',
      line: 'grey',
      secondaryText: 'black',
      text: 'black',
      threshold: 'red',
      series: ['blue', 'green'],
    },
    reducedMotion: true,
    format: String,
    formatX: String,
    labelOf: () => '',
    seriesLabelOf: () => 'Stock',
  };
  const option = chartOption(input);
  assert(option);
  expect(option.xAxis).toMatchObject({ axisLabel: { hideOverlap: true } });
  expect(
    chartOption({
      ...input,
      result: {
        ...result,
        threshold: { value: 12, label: 'Target', accent: 'red' },
      },
    })?.yAxis
  ).toMatchObject({ max: 12 });
  expect(option.series).toMatchObject([
    {
      name: 'Stock',
      data: [
        [0, 0],
        [25, 2],
        [60, 2],
      ],
      itemStyle: { color: 'blue' },
      markLine: { label: { position: 'insideEndTop' }, data: [{ yAxis: 1.5 }] },
    },
    {
      name: 'Stock (2)',
      data: [
        [0, 1],
        [25, '-'],
        [60, 4],
      ],
      itemStyle: { color: 'green' },
      connectNulls: false,
      markLine: undefined,
    },
  ]);
  expect(chartOption({ ...input, legend: false })?.legend).toBeUndefined();
  expect(chartPointIndex(result, 0, 3)).toBe(-1);
  expect(chartPointIndex(result, 1, 2)).toBe(5);
  expect(chartPointPosition(result, 5)).toEqual({
    seriesIndex: 1,
    dataIndex: 2,
  });
  expect(result.points[5]).toMatchObject({ readingId: 'p3', rowIds: ['r2'] });
  await loadChartEngine();
  use(SVGRenderer);
  const instance = init(null, undefined, {
    renderer: 'svg',
    ssr: true,
    width: 800,
    height: 400,
  });
  try {
    instance.setOption(option, true);
    const svg = instance.renderToSVGString();
    expect(svg).toContain('Stock (2)');
    expect(svg).toContain('Stock 1.5');
  } finally {
    instance.dispose();
  }
}, 30000);
