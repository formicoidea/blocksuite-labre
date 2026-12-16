/**
 * The table and chart share the same hidden filter and the same complete
 * source. A test of prefiltered arrays alone would miss a stale tab, a
 * viewport total or a drill-down retained after revocation.
 */
import { computed } from '@preact/signals-core';
import { describe, expect, it } from 'vitest';

import {
  calculateChart,
  resolveChartPoint,
  type ChartQuery,
} from '../core/chart/index.js';
import { calculateView } from '../core/statistics/view-calculation.js';
import { fixture, query } from './view-calculation-fixture.js';

const count: ChartQuery = {
  version: 1,
  viewId: 'v',
  sourceId: 'stock',
  type: 'number',
  measure: { operation: 'count-all' },
};
const bars: ChartQuery = {
  version: 1,
  viewId: 'v',
  sourceId: 'stock',
  type: 'bar',
  groupBy: 'team',
  measure: { operation: 'sum', propertyId: 'qty' },
};

describe('live chart membership', () => {
  it('resolves a split point by row and reading after reordering, dropping filtered or revoked rows', () => {
    const { view, rows$, closed, status } = fixture(6);
    const line: ChartQuery = {
      ...query,
      version: 1,
      type: 'line',
      axis: { kind: 'readings' },
      measure: { operation: 'sum', propertyId: 'qty' },
      splitByRow: true,
    };
    const readings = {
      status: 'ready',
      sourceId: 'stock',
      revision: 1,
      axis: { kind: 'relative' },
      periods: [
        { id: 'first', position: 0 },
        { id: 'next', position: 250 },
      ],
      value: (id: string, rowId: string) =>
        Number(rowId) + (id === 'first' ? 0 : 10),
    } as const;
    const result = calculateChart(view, line, readings);
    if (result.status !== 'ready') throw Error('Expected series');
    expect(result.points.map(p => p.seriesId)).toEqual(['0', '0', '5', '5']);
    expect(new Set(result.points.map(p => p.key)).size).toBe(4);
    const key = result.points[1]?.key;
    if (!key) throw Error('Missing point');
    rows$.value = [...rows$.value].reverse();
    const resolve = () => resolveChartPoint(view, line, key, readings);
    expect(resolve()).toMatchObject({
      rowIds: ['0'],
      readingId: 'next',
      value: 10,
    });
    closed.value = true;
    expect(resolve()).toBeUndefined();
    closed.value = false;
    status.value = 'unavailable';
    expect(resolve()).toBeUndefined();
  });

  it.each([
    [1200, 240],
    [900, 180],
  ])(
    'reads all %i visible-to-reader rows before the filter',
    (size, expected) => {
      const { view, closed, status, rows$, count: table } = fixture(size);
      const chart = computed(() => calculateChart(view, count));
      expect(chart.value).toMatchObject({
        status: 'ready',
        points: [{ value: expected }],
      });
      expect(table.value).toMatchObject({ status: 'ready', value: expected });
      closed.value = true;
      expect(chart.value).toMatchObject({
        status: 'ready',
        points: [{ value: expected - 1 }],
      });
      expect(table.value).toMatchObject({ value: expected - 1 });
      status.value = 'incomplete';
      rows$.value = rows$.value.slice(0, 50);
      expect(chart.value).toEqual({ status: 'incomplete' });
      expect(table.value).toEqual({ status: 'incomplete' });
      expect(resolveChartPoint(view, count, 'total')).toBeUndefined();
    }
  );

  it.each(['count-all', 'sum', 'average', 'min', 'max'] as const)(
    'agrees on %s including zero, missing values and exclusive grouping',
    operation => {
      const { view } = fixture();
      const measure =
        operation === 'count-all'
          ? { operation }
          : { operation, propertyId: 'qty' };
      const table = calculateView(view, { ...query, measure, groupBy: 'team' });
      const chart = calculateChart(view, { ...bars, measure });
      if (table.status !== 'ready' || chart.status !== 'ready')
        throw Error('missing data');
      expect(chart.rowIds).toEqual(table.rowIds);
      expect(
        chart.points.map(({ category, value, rowIds }) => ({
          key: category,
          value,
          rowIds,
        }))
      ).toEqual(table.groups);
      expect(chart.points[1]?.missing).toEqual(
        operation === 'count-all' ? 0 : 1
      );
    }
  );

  it('resolves a fresh group on activation and discards all contributors when the viewer loses access', () => {
    const { view, first, status, dataSource } = fixture();
    const chart = computed(() => calculateChart(view, bars));
    const initial = chart.value;
    if (initial.status !== 'ready') throw Error('missing result');
    const key = initial.points[0]?.key;
    if (!key) throw Error('missing key');
    expect(initial.points[0]?.value).toBe(0);
    first.value = 30;
    expect(
      resolveChartPoint(view, { ...bars, sort: 'ascending' }, key)
    ).toMatchObject({ value: 30, rowIds: ['0'] });
    expect(chart.value).toMatchObject({
      points: [{ value: 30 }, { value: 25 }],
    });
    dataSource.cellValueGet.mockClear();
    for (const state of [
      'loading',
      'incomplete',
      'unavailable',
      'error',
    ] as const) {
      status.value = state;
      expect(chart.value).toEqual({ status: state });
      expect(resolveChartPoint(view, bars, key)).toBeUndefined();
    }
    expect(dataSource.cellValueGet).not.toHaveBeenCalled();
  });

  it('invalidates a changed source, tab, filter type, property kind, missing dependency or frozen membership', () => {
    const { view, currentViewId$, sourceId, columns, qtyType, openType } =
      fixture();
    const chart = computed(() => calculateChart(view, bars));
    expect(chart.value.status).toBe('ready');
    openType.value = 'text';
    expect(chart.value.status).toBe('invalid');
    openType.value = 'checkbox';
    qtyType.value = 'date';
    expect(chart.value.status).toBe('invalid');
    qtyType.value = 'number';
    columns.value = ['qty', 'open'];
    expect(chart.value.status).toBe('invalid');
    columns.value = ['open', 'team', 'qty'];
    expect(chart.value.status).toBe('ready');
    view.lockRows(true);
    expect(chart.value).toEqual({ status: 'incomplete' });
    view.lockRows(false);
    sourceId.value = 'other';
    expect(chart.value).toEqual({ status: 'unavailable' });
    sourceId.value = 'stock';
    currentViewId$.value = 'other';
    expect(chart.value).toEqual({ status: 'unavailable' });
  });

  it('reads the geographic properties as dependencies, even when a caller only needs a count of rejections', () => {
    const { view, columns, dataSource, qtyType } = fixture();
    const map: ChartQuery = {
      type: 'map',
      version: 1,
      viewId: 'v',
      sourceId: 'stock',
      latitudeId: 'qty',
      longitudeId: 'lon',
    };
    columns.value = ['qty', 'open', 'lon'];
    const typeOf = dataSource.propertyTypeGet;
    dataSource.propertyTypeGet = id => (id === 'lon' ? 'number' : typeOf(id));
    const chart = computed(() => calculateChart(view, map));
    expect(chart.value).toMatchObject({
      status: 'empty',
      points: [],
      excluded: [
        { reason: 'missing-longitude' },
        { reason: 'missing-latitude' },
        { reason: 'missing-longitude' },
        { reason: 'missing-longitude' },
      ],
    });
    expect(dataSource.calculationStatus).toHaveBeenCalledWith([
      'qty',
      'lon',
      'open',
    ]);
    qtyType.value = 'date';
    expect(chart.value.status).toBe('invalid');
  });
});
