/** Calendar lines used to invent earlier dates and duplicate labels around a single point. */
import { init, use } from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';
import { assert, expect, it } from 'vitest';

import { calculateChartRows } from '../core/chart/calculate.js';
import type { ChartPoint } from '../core/chart/types.js';
import {
  nextSeriesPosition,
  seriesLocalTime,
} from '../core/time-series/calendar.js';
import { loadChartEngine } from '../view-presets/chart/echarts-loader.js';
import {
  chartOption,
  chartPointIndex,
  chartPointPosition,
  type ChartOptionInput,
} from '../view-presets/chart/echarts-option.js';

function datedLine(
  timeZone: string,
  dates: number[],
  period: 'day' | 'week' | 'month' = 'day'
) {
  const result = calculateChartRows(
    {
      status: 'ready',
      rowIds: dates.map((_, i) => String(i)),
      kind: () => 'date',
      cell: id => dates[Number(id)],
    },
    {
      version: 1,
      viewId: 'v',
      type: 'line',
      axis: { kind: 'date', propertyId: 'date', period, timeZone },
      measure: { operation: 'count-all' },
    }
  );
  assert(result.status === 'ready');
  const formatX = new Intl.DateTimeFormat('fr-FR', {
    timeZone,
    dateStyle: 'medium',
  }).format;
  const labelOf = (p: ChartPoint) => p.label ?? formatX(p.x!);
  return {
    result,
    formatX,
    labelOf,
    format: String,
    reducedMotion: true,
    colors: {
      area: 'white',
      line: 'grey',
      secondaryText: 'black',
      text: 'black',
      threshold: 'red',
      series: ['blue'],
    },
  } satisfies ChartOptionInput;
}

function checkPeriods(input: ChartOptionInput, dates: number[]) {
  const axis = chartOption(input)!.xAxis as {
    axisTick: { customValues: number[] };
    axisLabel: { customValues: number[]; formatter: (x: number) => string };
  };
  expect(axis.axisTick.customValues).toEqual(dates);
  expect(axis.axisLabel.customValues).toEqual(dates);
  const labels = dates.map(axis.axisLabel.formatter);
  expect(labels).toEqual(input.result.points.map(input.labelOf));
  expect(new Set(labels).size).toBe(dates.length);
}

for (const timeZone of ['Europe/Paris', 'UTC', 'America/New_York']) {
  for (const unit of ['day', 'week', 'month'] as const) {
    it.each([1, 2, 40])(
      `${timeZone} keeps %i ${unit} buckets aligned across both clock changes`,
      count => {
        for (const month of [3, 10]) {
          const dates = [
            seriesLocalTime(
              {
                year: 2026,
                month,
                day: unit === 'week' ? (month === 3 ? 2 : 5) : 1,
              },
              timeZone
            ),
          ];
          while (dates.length < count) {
            dates.push(
              nextSeriesPosition(
                dates.at(-1)!,
                { kind: 'absolute', timeZone },
                { amount: 1, unit }
              )
            );
          }
          checkPeriods(datedLine(timeZone, dates, unit), dates);
          if (unit === 'day' && count === 40) {
            const hours = dates
              .slice(1)
              .map((x, i) => (x - dates[i]!) / 3600000);
            expect(hours).toContain(
              timeZone === 'UTC' ? 24 : month === 3 ? 23 : 25
            );
          }
        }
      }
    );
  }
}

it.each([3, 12])(
  'uses the supplied labels for readings every %i months, including a missing value',
  months => {
    const dates = [0, 1, 3].map(i => Date.UTC(2025, months * i, 1));
    const result = calculateChartRows(
      {
        status: 'ready',
        rowIds: ['r'],
        kind: () => 'number',
        cell: () => undefined,
      },
      {
        version: 1,
        viewId: 'v',
        type: 'line',
        axis: { kind: 'readings' },
        measure: { operation: 'sum', propertyId: 'n' },
      },
      {
        status: 'ready',
        sourceId: 's',
        revision: 1,
        axis: { kind: 'absolute', timeZone: 'UTC' },
        periods: dates.map((position, i) => ({
          id: String(i),
          position,
          label:
            months === 3
              ? ['Q1', 'Q2', 'Q4'][i]!
              : String(new Date(position).getUTCFullYear()),
        })),
        value: id => (id === '1' ? null : 5),
      }
    );
    assert(result.status === 'ready');
    const input = { ...datedLine('UTC', dates), result };
    checkPeriods(input, dates);
    expect(chartOption(input)?.series).toMatchObject([
      {
        connectNulls: false,
        data: [
          [dates[0], 5],
          [dates[1], '-'],
          [dates[2], 5],
        ],
      },
    ]);
  }
);

it('keeps elapsed gaps and never draws a date twice for intraday readings', async () => {
  await loadChartEngine();
  use(SVGRenderer);
  const dates = [1, 2, 5].map(day => Date.UTC(2026, 0, day));
  const input = datedLine('UTC', dates);
  const chart = init(null, undefined, {
    renderer: 'svg',
    ssr: true,
    width: 720,
    height: 300,
  });
  try {
    chart.setOption(chartOption(input)!, true);
    const [a, b, c] = dates.map(x =>
      chart.convertToPixel({ xAxisIndex: 0 }, x)
    );
    expect(c! - b!).toBeCloseTo(3 * (b! - a!));
    expect(chart.renderToSVGString().match(/\d+ janv\. 2026/g)).toEqual(
      dates.map(input.formatX)
    );
    input.result.points[1]!.x = dates[0]! + 3600000;
    chart.setOption(chartOption(input)!, true);
    expect(chart.renderToSVGString().match(/\d+ janv\. 2026/g)).toEqual([
      input.formatX(dates[0]!),
      input.formatX(dates[2]!),
    ]);
  } finally {
    chart.dispose();
  }
}, 30000);

it('centres one day and prints only its table label on desktop and mobile', async () => {
  await loadChartEngine();
  use(SVGRenderer);
  const input = datedLine('Europe/Paris', [
    Date.UTC(2026, 11, 21, 23),
    Date.UTC(2026, 11, 22, 18),
  ]);
  const [point] = input.result.points;
  assert(point);
  expect(point.value).toBe(2);
  expect(input.labelOf(point)).toBe('22 déc. 2026');
  for (const width of [320, 530]) {
    const chart = init(null, undefined, {
      renderer: 'svg',
      ssr: true,
      width,
      height: 300,
    });
    try {
      const option = chartOption(input)!;
      chart.setOption(option, true);
      const svg = chart.renderToSVGString();
      expect(svg.match(/\d+ déc\. 2026/g)).toEqual([input.labelOf(point)]);
      const axis = option.xAxis as { min: number; max: number };
      const pixel = (x: number) => chart.convertToPixel({ xAxisIndex: 0 }, x);
      expect(pixel(point.x!)).toBeCloseTo(
        (pixel(axis.min) + pixel(axis.max)) / 2
      );
    } finally {
      chart.dispose();
    }
  }
}, 30000);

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
