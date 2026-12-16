/**
 * A point is a reading, not a row number. Check the real P2 write and
 * projection path so a correction cannot drift from the accessible table.
 */
import { computed, signal } from '@preact/signals-core';
import { describe, expect, it } from 'vitest';

import {
  calculateChartRows,
  chartReadingsFor,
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
