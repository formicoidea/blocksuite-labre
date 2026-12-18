/**
 * A point is a reading, not a row number. Check the real P2 write and
 * projection path so a correction cannot drift from the accessible table.
 */
import { computed, signal } from '@preact/signals-core';
import { describe, expect, it, vi } from 'vitest';

import {
  calculateChartRows,
  chartReadingsFor,
  parseChartQuery,
  type ChartQuery,
  type ChartRows,
} from '../core/chart/index.js';
import {
  addSeriesPeriod,
  correctSeriesCell,
  createTimeSeries,
  type SeriesSource,
  type TimeSeries,
} from '../core/time-series/index.js';

const writer = (expectedRevision: number) => ({
  actorId: 'alice',
  at: 10,
  expectedRevision,
  canWrite: () => true,
});
const reader = { canRead: () => true };
const source: SeriesSource = {
  id: 'warehouse',
  status: 'ready',
  properties: [{ id: 'qty', type: 'number' }],
  rows: [
    { rowId: 'item', values: { qty: 40 } },
    { rowId: 'other', values: { qty: 100 } },
  ],
};
const rows: ChartRows = {
  status: 'ready',
  rowIds: ['item'],
  kind: () => 'number',
  cell: () => {
    throw Error('Must never read the live value in place of a historical one');
  },
};
const line: ChartQuery = {
  version: 1,
  type: 'line',
  sourceId: 'warehouse',
  viewId: 'view',
  measure: { operation: 'sum', propertyId: 'qty' },
  axis: { kind: 'readings' },
  threshold: { value: 30, label: 'Minimum', accent: 'red' },
};
const initial = createTimeSeries(
  source,
  {
    propertyIds: ['qty'],
    axis: { kind: 'relative' },
    step: { unit: 'millisecond', amount: 250 },
    first: { id: 'first', position: 0 },
  },
  writer(0)
);

function correction(state: TimeSeries, periodId: string, value: number) {
  return correctSeriesCell(
    state,
    {
      requestId: 'set-' + periodId,
      periodId,
      rowId: 'item',
      propertyId: 'qty',
      value,
    },
    writer(state.revision)
  );
}

describe('one line per visible row', () => {
  const split = { ...line, splitByRow: true };
  const current = { ...rows, rowIds: ['other', 'item'] };

  it('stores the split choice only for numeric readings and keeps aggregation by default', () => {
    expect(
      parseChartQuery({ ...split, seriesId: 'item', rowIds: ['other'] })
    ).toEqual(split);
    expect(parseChartQuery({ ...split, splitByRow: 1 })).toBeUndefined();
    expect(
      parseChartQuery({ ...split, measure: { operation: 'count-all' } })
    ).toBeUndefined();
    expect(
      parseChartQuery({
        ...split,
        axis: {
          kind: 'date',
          propertyId: 'date',
          period: 'day',
          timeZone: 'UTC',
        },
      })
    ).toBeUndefined();
    const readings = chartReadingsFor(initial, reader);
    const aggregate = calculateChartRows(current, line, readings);
    expect(aggregate).toMatchObject({
      points: [{ value: 140, rowIds: ['other', 'item'] }],
    });
    expect(
      calculateChartRows(current, { ...split, splitByRow: false }, readings)
    ).toEqual(aggregate);
  });

  it('keeps time order, gaps, blank members and zero in separate series while reading each snapshot once', () => {
    const next = addSeriesPeriod(
      initial,
      {
        ...source,
        rows: [...source.rows, { rowId: 'late', values: { qty: 2 } }],
      },
      { id: 'next', requestId: 'create' },
      writer(initial.revision)
    );
    const state = correction(next.state, 'next', 0);
    const readings = chartReadingsFor(state, reader);
    if (readings.status !== 'ready') throw Error('Expected readings');
    const value = vi.fn(readings.value);
    const result = calculateChartRows(
      { ...rows, rowIds: ['late', 'item'] },
      split,
      { ...readings, periods: [...readings.periods].reverse(), value }
    );
    expect(result).toMatchObject({
      status: 'ready',
      revision: state.revision,
      threshold: line.threshold,
      points: [
        {
          seriesId: 'late',
          readingId: 'first',
          x: 0,
          value: null,
          missing: 0,
          rowIds: [],
        },
        {
          seriesId: 'late',
          readingId: 'next',
          x: 250,
          value: null,
          missing: 1,
          rowIds: ['late'],
        },
        {
          seriesId: 'item',
          readingId: 'first',
          x: 0,
          value: 40,
          missing: 0,
          rowIds: ['item'],
        },
        {
          seriesId: 'item',
          readingId: 'next',
          x: 250,
          value: 0,
          missing: 0,
          rowIds: ['item'],
        },
      ],
    });
    expect(value.mock.calls).toEqual([
      ['first', 'late', 'qty'],
      ['first', 'item', 'qty'],
      ['next', 'late', 'qty'],
      ['next', 'item', 'qty'],
    ]);
  });

  it('discards all points on a denied or malformed historical value', () => {
    const readings = chartReadingsFor(initial, {
      canRead: (rowId, propertyId) => rowId !== 'item' || !propertyId,
    });
    if (readings.status !== 'ready') throw Error('Expected readings');
    expect(calculateChartRows(current, split, readings)).toEqual({
      status: 'unavailable',
    });
    expect(
      calculateChartRows(current, split, {
        ...readings,
        value: (_, rowId) => (rowId === 'item' ? NaN : 20),
      })
    ).toEqual({ status: 'error' });
  });

  it('refuses oversized plots without reading or truncating any row', () => {
    const readings = chartReadingsFor(initial, reader);
    if (readings.status !== 'ready') throw Error('Expected readings');
    const value = vi.fn(() => 0);
    const rowIds = Array.from({ length: 101 }, (_, i) => String(i));
    const periods = Array.from({ length: 101 }, (_, i) => ({
      id: String(i),
      position: i,
    }));
    const failure = { status: 'invalid', reason: 'too-many-groups' };
    expect(
      calculateChartRows({ ...rows, rowIds }, split, { ...readings, value })
    ).toEqual(failure);
    expect(
      calculateChartRows({ ...rows, rowIds: rowIds.slice(1) }, split, {
        ...readings,
        periods,
        value,
      })
    ).toEqual(failure);
    expect(
      calculateChartRows(
        current,
        { ...split, maxGroups: 1 },
        { ...readings, value }
      )
    ).toEqual(failure);
    expect(value).not.toHaveBeenCalled();
    expect(
      calculateChartRows(
        current,
        { ...split, maxGroups: 2 },
        { ...readings, value }
      ).status
    ).toBe('ready');
    expect(
      calculateChartRows({ ...rows, rowIds: [] }, split, readings)
    ).toMatchObject({ status: 'empty', points: [] });
  });
});

describe('reading axes', () => {
  it('discards partial results on a host failure and recovers when data returns', () => {
    const sourceReadings = chartReadingsFor(initial, reader);
    if (sourceReadings.status !== 'ready') throw Error('Expected readings');
    const failing = signal(true);
    const result = computed(() =>
      calculateChartRows(rows, line, {
        ...sourceReadings,
        periods: [
          { id: 'first', position: 0 },
          { id: 'next', position: 250 },
        ],
        value(id) {
          if (id === 'first') return 40;
          if (failing.value) throw Error('Host failed');
          return 35;
        },
      })
    );
    expect(result.value).toEqual({ status: 'error' });
    failing.value = false;
    expect(result.value).toMatchObject({
      status: 'ready',
      points: [{ value: 40 }, { value: 35 }],
    });
  });

  it('keeps elapsed time, stable reading ids, a true gap, and zero when correcting historical stock', () => {
    let state = initial;
    for (const position of [250, 400, 500]) {
      const id = 'at-' + position;
      state = addSeriesPeriod(
        state,
        source,
        { id, position, requestId: id },
        writer(state.revision)
      ).state;
    }
    const current = signal(
      correction(correction(state, 'at-250', 35), 'at-500', 0)
    );
    const result = computed(() =>
      calculateChartRows(rows, line, chartReadingsFor(current.value, reader))
    );
    expect(result.value).toMatchObject({
      status: 'ready',
      axisKind: 'relative',
      threshold: { value: 30 },
      revision: current.value.revision,
      points: [
        { x: 0, value: 40, rowIds: ['item'], readingId: 'first' },
        { x: 250, value: 35, rowIds: ['item'], readingId: 'at-250' },
        {
          x: 400,
          value: null,
          missing: 1,
          rowIds: ['item'],
          readingId: 'at-400',
        },
        { x: 500, value: 0, missing: 0, rowIds: ['item'], readingId: 'at-500' },
      ],
    });
    current.value = correction(current.value, 'first', 42);
    expect(result.value).toMatchObject({
      revision: current.value.revision,
      points: [
        { value: 42, key: 'reading:first' },
        { value: 35 },
        { value: null },
        { value: 0 },
      ],
    });
  });

  it('counts membership only for periods that include the row, even if a measurement is absent', () => {
    const next = addSeriesPeriod(
      initial,
      {
        ...source,
        rows: [...source.rows, { rowId: 'late', values: { qty: 2 } }],
      },
      { id: 'next', requestId: 'create' },
      writer(initial.revision)
    );
    const current = { ...rows, rowIds: ['item', 'late'] };
    expect(
      calculateChartRows(
        current,
        { ...line, measure: { operation: 'count-all' } },
        chartReadingsFor(next.state, reader)
      )
    ).toMatchObject({
      points: [
        { value: 1, rowIds: ['item'] },
        { value: 2, rowIds: ['item', 'late'] },
      ],
    });
    expect(
      calculateChartRows(current, line, chartReadingsFor(next.state, reader))
    ).toMatchObject({
      points: [
        { value: 40, missing: 0 },
        { value: null, missing: 2 },
      ],
    });
  });

  it('does not present a stale or inaccessible measurement as a blank', () => {
    let granted = true;
    const readings = chartReadingsFor(initial, {
      canRead: (_, id) => !id || granted,
    });
    expect(calculateChartRows(rows, line, readings).status).toBe('ready');
    granted = false;
    expect(calculateChartRows(rows, line, readings)).toEqual({
      status: 'unavailable',
    });
    expect(
      calculateChartRows(
        rows,
        line,
        chartReadingsFor({ ...initial, enabled: false }, reader)
      )
    ).toEqual({ status: 'unavailable' });
    expect(
      calculateChartRows(rows, { ...line, sourceId: 'different' }, readings)
    ).toEqual({ status: 'unavailable' });
    expect(calculateChartRows(rows, line, { status: 'incomplete' })).toEqual({
      status: 'incomplete',
    });
    expect(
      calculateChartRows(
        rows,
        { ...line, measure: { operation: 'sum', propertyId: 'unknown' } },
        chartReadingsFor(initial, reader)
      )
    ).toEqual({ status: 'invalid', reason: 'incompatible-property' });
  });
});
