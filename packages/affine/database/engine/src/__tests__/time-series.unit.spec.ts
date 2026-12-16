/**
 * The same source is consumed by a grid, a chart and two clients with
 * different rights. These tests exercise genuine commands and projections:
 * re-creating rows or seeding blanks with zero would make a history lie.
 */
import { describe, expect, it } from 'vitest';

import {
  addSeriesPeriod,
  changeSeriesTracking,
  compareSeriesPeriods,
  correctSeriesCell,
  createTimeSeries,
  listSeriesPeriods,
  nextSeriesPosition,
  previewTimeSeries,
  projectSeriesPeriod,
  proposeSeriesPeriod,
  readSeriesCell,
  readSeriesPeriod,
  selectSeriesPeriod,
  seriesCompleteness,
  seriesLocalTime,
  seriesMetrics,
  seriesPoints,
  seriesSchemaChanges,
  setSeriesEnabled,
  setSeriesStep,
  startOfSeriesBucket,
  type SeriesConfiguration,
  type SeriesCorrection,
  type SeriesPeriodRequest,
  type SeriesReader,
  type SeriesRow,
  type SeriesSource,
  type SeriesWriter,
  type TimeSeries,
} from '../core/time-series/index.js';

const reader: SeriesReader = { canRead: () => true };
const writer = (state?: TimeSeries, actorId = 'lea'): SeriesWriter => ({
  actorId,
  at: Date.UTC(2026, 11, 17),
  expectedRevision: state?.revision ?? 0,
  canWrite: () => true,
});
const source: SeriesSource = {
  id: 'articles',
  status: 'ready',
  properties: [
    { id: 'name', type: 'text' },
    { id: 'stock', type: 'number', unit: 'pieces' },
    { id: 'region', type: 'select' },
    { id: 'supplier', type: 'relation' },
  ],
  rows: [
    {
      rowId: 'a',
      values: { name: 'A', stock: 40, region: 'north', supplier: ['s1'] },
    },
    {
      rowId: 'b',
      values: { name: 'B', stock: 12, region: 'east', supplier: ['s2'] },
    },
  ],
};
const config: SeriesConfiguration = {
  axis: { kind: 'absolute', timeZone: 'Europe/Paris' },
  step: { unit: 'week', amount: 1 },
  propertyIds: ['stock'],
  first: { id: 'dec1', position: Date.UTC(2026, 11, 1, 9) },
};
const activation = () => createTimeSeries(source, config, writer());
const next = (state: TimeSeries, id: string, position?: number) =>
  addSeriesPeriod(state, source, { id, position, requestId: id }, writer(state))
    .state;
function write(
  state: TimeSeries,
  periodId: string,
  rowId: string,
  value: number | null
) {
  return correctSeriesCell(
    state,
    {
      periodId,
      rowId,
      value,
      propertyId: 'stock',
      requestId: 'edit-' + state.revision,
    },
    writer(state)
  );
}
const readings = () => {
  const second = next(activation(), 'dec8');
  return next(write(write(second, 'dec8', 'a', 35), 'dec8', 'b', 0), 'dec15');
};

describe('periods and observations', () => {
  it('corrects one period, recomputes variations and distinguishes a zero from a blank', () => {
    const initial = readings();
    const compare = (state: TimeSeries) =>
      compareSeriesPeriods(state, reader, 'dec1', 'dec8', 'stock');
    expect(compare(initial)[0]?.change).toBe(-5);
    const changed = write(initial, 'dec1', 'a', 42);
    expect(compare(changed)[0]?.change).toBe(-7);
    expect(compare(initial)[0]?.change).toBe(-5);
    expect(
      seriesPoints(changed, reader, 'a', 'stock').map(p => p.value)
    ).toEqual([42, 35, null]);
    expect(
      seriesPoints(changed, reader, 'b', 'stock').map(p => p.value)
    ).toEqual([12, 0, null]);
    expect(readSeriesCell(changed, reader, 'dec1', 'a', 'stock')).toEqual({
      status: 'value',
      value: 42,
      edit: { actorId: 'lea', at: writer().at, revision: changed.revision },
    });
    const cleared = write(changed, 'dec1', 'a', null);
    expect(readSeriesCell(cleared, reader, 'dec1', 'a', 'stock')).toMatchObject(
      { status: 'empty', edit: { revision: cleared.revision } }
    );
    expect(seriesCompleteness(changed, reader, 'dec8', 'stock')).toEqual({
      measured: 2,
      expected: 2,
    });
    expect(seriesCompleteness(changed, reader, 'dec15', 'stock')).toEqual({
      measured: 0,
      expected: 2,
    });
    expect(changed.periods.at(-1)?.observations).toHaveLength(0);
  });

  it('joins current common properties by stable row id; tracking a new column seeds one period only', () => {
    const initial = readings();
    const updated = {
      ...source,
      rows: source.rows.map(row => ({
        ...row,
        values: { ...row.values, name: row.rowId.toUpperCase() + ' renamed' },
      })),
    };
    const changed = changeSeriesTracking(
      initial,
      updated,
      'region',
      'dec8',
      writer(initial)
    );
    const values = (id: string) =>
      projectSeriesPeriod(changed, updated, reader, id)[0]?.values;
    expect(values('dec1')).toEqual({
      name: 'A renamed',
      stock: 40,
      supplier: ['s1'],
    });
    expect(values('dec8')).toEqual({
      name: 'A renamed',
      stock: 35,
      supplier: ['s1'],
      region: 'north',
    });
    expect(values('dec15')).toEqual({ name: 'A renamed', supplier: ['s1'] });
    expect(() =>
      changeSeriesTracking(
        initial,
        updated,
        'region',
        'missing',
        writer(initial)
      )
    ).toThrow('period-not-found');
    expect(() =>
      changeSeriesTracking(changed, updated, 'region', 'dec1', writer(changed))
    ).toThrow('invalid-property');
    expect(() => seriesPoints(changed, reader, 'a', 'region')).toThrow(
      'invalid-value'
    );
  });

  it('takes membership from a complete source, previews within rights, omits later rows from earlier periods', () => {
    const rows: SeriesRow[] = Array.from({ length: 5 }, (_, i) => ({
      rowId: String(i),
      values: { stock: i },
    }));
    const five = { ...source, rows };
    const first = createTimeSeries(five, config, writer());
    const partial = { ...five, status: 'incomplete' as const };
    expect(() =>
      addSeriesPeriod(
        first,
        partial,
        { requestId: 'r', id: 'p' },
        writer(first)
      )
    ).toThrow('incomplete');
    const before = JSON.stringify(first);
    expect(
      previewTimeSeries(first, five, { canRead: id => id !== '4' })
    ).toMatchObject({
      rowCount: 4,
      temporal: ['stock'],
      common: ['name', 'region', 'supplier'],
      next: Date.UTC(2026, 11, 8, 9),
    });
    expect(JSON.stringify(first)).toBe(before);
    const second = addSeriesPeriod(
      first,
      five,
      { requestId: 'r', id: 'p' },
      writer(first)
    ).state;
    const six = {
      ...five,
      rows: [...rows, { rowId: '5', values: { stock: 5, region: 'north' } }],
    };
    const third = addSeriesPeriod(
      second,
      six,
      { requestId: 'r2', id: 'q' },
      writer(second)
    ).state;
    expect(readSeriesPeriod(third, reader, 'p')).toHaveLength(5);
    expect(readSeriesCell(third, reader, 'p', '5', 'stock')).toEqual({
      status: 'absent',
    });
    expect(readSeriesCell(third, reader, 'q', '5', 'stock').status).toBe(
      'empty'
    );
    expect(
      compareSeriesPeriods(third, reader, 'p', 'q', 'stock').at(-1)
    ).toMatchObject({
      rowId: '5',
      presentFrom: false,
      presentTo: true,
      change: null,
    });
    expect(() => write(third, 'dec1', '5', 45)).toThrow('row-not-present');
    expect(() =>
      changeSeriesTracking(third, six, 'region', 'dec1', writer(third))
    ).toThrow('row-not-present');
  });

  it('keeps the latest proposal after a backdate and independent personal navigation', () => {
    const first = createTimeSeries(
      source,
      {
        ...config,
        first: { id: 'zero', position: 0 },
        axis: { kind: 'relative' },
        step: { unit: 'millisecond', amount: 250 },
      },
      writer()
    );
    const state = next(next(next(first, 'b'), 'd'), 'c', 400);
    expect(listSeriesPeriods(state).map(p => p.position)).toEqual([
      0, 250, 400, 500,
    ]);
    expect(proposeSeriesPeriod(state)).toBe(750);
    const lea = selectSeriesPeriod(state, undefined, 'previous');
    const sam = selectSeriesPeriod(state, undefined, 'latest');
    expect(lea).toEqual({ id: 'c', position: 400 });
    expect(sam).toEqual({ id: 'd', position: 500 });
    expect(selectSeriesPeriod(state, sam.id, 'next')).toEqual(sam);
    expect(selectSeriesPeriod(state, lea.id, { id: 'zero' }).position).toBe(0);
    expect(selectSeriesPeriod(state, lea.id, 'previous').position).toBe(250);
    expect(selectSeriesPeriod(state, 'zero', 'previous').position).toBe(0);
    expect(
      proposeSeriesPeriod(
        setSeriesStep(state, { unit: 'second', amount: 1 }, writer(state))
      )
    ).toBe(1500);
    expect(proposeSeriesPeriod(state)).toBe(750);
  });
});

describe('write isolation and current access', () => {
  it('resolves a repeated default and simultaneous clients to the original period', () => {
    const first = activation();
    const request: SeriesPeriodRequest = {
      id: 'dec8',
      requestId: 'r',
      label: '  Count  ',
    };
    const result = addSeriesPeriod(first, source, request, writer(first));
    expect(result).toMatchObject({
      period: {
        id: 'dec8',
        label: 'Count',
        position: Date.UTC(2026, 11, 8, 9),
      },
      status: 'created',
    });
    const peer = writer(first, 'sam');
    for (const position of [undefined, result.period.position]) {
      const other = addSeriesPeriod(
        result.state,
        source,
        { id: 'other', requestId: 's', position },
        peer
      );
      expect(other.status).toBe('existing');
      expect(other.period).toEqual(result.period);
      expect(other.state).toBe(result.state);
    }
    const newest = next(result.state, 'dec15');
    const retried = addSeriesPeriod(
      newest,
      source,
      { ...request, id: 'retry' },
      writer(first)
    );
    expect(retried.status).toBe('existing');
    expect(retried.period).toEqual(result.period);
    expect(retried.state).toBe(newest);
    expect(() =>
      addSeriesPeriod(
        newest,
        source,
        { ...request, position: 0 },
        writer(newest)
      )
    ).toThrow('request-conflict');
    expect(() =>
      addSeriesPeriod(
        newest,
        source,
        { ...request, requestId: 'again' },
        writer(newest)
      )
    ).toThrow('period-conflict');
    expect(() =>
      addSeriesPeriod(
        newest,
        source,
        { id: 'x', requestId: 'new', position: 123 },
        writer(first)
      )
    ).toThrow('revision-conflict');
  });

  it('deduplicates corrections, refuses stale writes and reauthorizes before replay', () => {
    const first = activation();
    const command: SeriesCorrection = {
      requestId: 'x',
      periodId: 'dec1',
      propertyId: 'stock',
      rowId: 'a',
      value: 0,
    };
    const changed = correctSeriesCell(first, command, writer(first));
    expect(correctSeriesCell(changed, command, writer(first))).toBe(changed);
    expect(() =>
      correctSeriesCell(changed, { ...command, value: 4 }, writer(first))
    ).toThrow('request-conflict');
    expect(() =>
      correctSeriesCell(changed, { ...command, value: 4 }, writer(first, 'sam'))
    ).toThrow('revision-conflict');
    expect(() =>
      correctSeriesCell(changed, command, {
        ...writer(first),
        canWrite: () => false,
      })
    ).toThrow('unavailable');
    const denied = { ...writer(first), canWrite: () => false };
    expect(() =>
      addSeriesPeriod(first, source, { requestId: 'r', id: 'p' }, denied)
    ).toThrow('unavailable');
    expect(() => setSeriesEnabled(first, source, false, denied)).toThrow(
      'unavailable'
    );
    expect(() =>
      changeSeriesTracking(first, source, 'region', 'dec1', denied)
    ).toThrow('unavailable');
    expect(readSeriesPeriod(changed, reader, 'dec1')).toEqual([
      { rowId: 'a', values: { stock: 0 } },
      { rowId: 'b', values: { stock: 12 } },
    ]);
  });

  it('drops revoked rows and redacts unreadable cells on every read, including denominator and edit metadata', () => {
    const state = readings();
    const revoked = new Set<string>();
    const current: SeriesReader = {
      canRead: (id, property) =>
        !revoked.has(id) && !revoked.has(property ?? ''),
    };
    expect(readSeriesPeriod(state, current, 'dec8')).toHaveLength(2);
    revoked.add('a');
    expect(seriesPoints(state, current, 'a', 'stock')).toEqual([]);
    expect(readSeriesPeriod(state, current, 'dec8')).toEqual([
      { rowId: 'b', values: { stock: 0 } },
    ]);
    expect(seriesCompleteness(state, current, 'dec8', 'stock')).toEqual({
      measured: 1,
      expected: 1,
    });
    expect(
      compareSeriesPeriods(state, current, 'dec1', 'dec8', 'stock')
    ).toHaveLength(1);
    expect(readSeriesCell(state, current, 'dec8', 'a', 'stock')).toEqual({
      status: 'unavailable',
    });
    revoked.add('stock');
    expect(seriesCompleteness(state, current, 'dec8', 'stock')).toEqual({
      measured: 0,
      expected: 0,
    });
    expect(readSeriesPeriod(state, current, 'dec8')).toEqual([
      { rowId: 'b', values: {} },
    ]);
    expect(
      compareSeriesPeriods(state, current, 'dec1', 'dec8', 'stock')
    ).toEqual([]);
    expect(readSeriesCell(state, current, 'dec8', 'b', 'stock')).toEqual({
      status: 'unavailable',
    });
  });

  it('previews type, unit and removal impacts, and resumes without rewriting history', () => {
    const state = readings();
    const paused = setSeriesEnabled(state, source, false, writer(state));
    expect(() => readSeriesPeriod(paused, reader, 'dec1')).toThrow('disabled');
    expect(() => write(paused, 'dec1', 'a', 60)).toThrow('disabled');
    for (const reason of ['type', 'unit', 'removed']) {
      const changed = {
        ...source,
        properties:
          reason === 'removed'
            ? []
            : [
                {
                  id: 'stock',
                  type: reason === 'type' ? 'text' : 'number',
                  unit: 'litres',
                },
              ],
      };
      expect(seriesSchemaChanges(paused, changed)).toEqual([
        { propertyId: 'stock', reason },
      ]);
      expect(() =>
        setSeriesEnabled(paused, changed, true, writer(paused))
      ).toThrow('incompatible-schema');
      expect(() => projectSeriesPeriod(state, changed, reader, 'dec1')).toThrow(
        'incompatible-schema'
      );
    }
    const resumed = setSeriesEnabled(paused, source, true, writer(paused));
    expect(resumed.periods).toEqual(state.periods);
    expect(
      seriesPoints(resumed, reader, 'a', 'stock').map(p => p.value)
    ).toEqual([40, 35, null]);
    const future = { ...state, version: 2 } as unknown as TimeSeries;
    expect(() => write(future, 'dec1', 'a', 60)).toThrow(
      'incompatible-version'
    );
    expect(() =>
      setSeriesEnabled(future, source, false, writer(state))
    ).toThrow('incompatible-version');
  });

  it('rejects duplicate ids, foreign sources, NaN and cyclic cell values; treats property ids as data', () => {
    expect(() =>
      createTimeSeries(
        { ...source, rows: [...source.rows, ...source.rows] },
        config,
        writer()
      )
    ).toThrow('invalid-id');
    expect(() =>
      createTimeSeries(
        source,
        { ...config, propertyIds: ['missing'] },
        writer()
      )
    ).toThrow('invalid-property');
    const first = activation();
    expect(() =>
      previewTimeSeries(first, { ...source, id: 'other' }, reader)
    ).toThrow('unavailable');
    expect(() => write(first, 'dec1', 'a', NaN)).toThrow('invalid-value');
    const cyclic: Record<string, Record<string, unknown>> = {};
    cyclic.self = cyclic;
    const hostile = {
      ...source,
      properties: [{ id: '__proto__', type: 'number' }],
      rows: [{ rowId: 'constructor', values: { ['__proto__']: 0 } }],
    };
    const state = createTimeSeries(
      hostile,
      { ...config, propertyIds: ['__proto__'] },
      writer()
    );
    expect(
      readSeriesCell(state, reader, 'dec1', 'constructor', '__proto__')
    ).toMatchObject({ status: 'value', value: 0 });
    expect(() =>
      correctSeriesCell(
        state,
        {
          requestId: 'e',
          rowId: 'constructor',
          periodId: 'dec1',
          propertyId: '__proto__',
          value: cyclic as never,
        },
        writer(state)
      )
    ).toThrow('invalid-value');
  });
});

describe('time axes and derived values', () => {
  it('keeps a local weekly hour over DST, distinguishes fixed hours, clamps month ends and years', () => {
    const axis = { kind: 'absolute', timeZone: 'Europe/Paris' } as const;
    const before = Date.parse('2026-03-22T09:00:00.123Z');
    expect(nextSeriesPosition(before, axis, { amount: 1, unit: 'week' })).toBe(
      Date.parse('2026-03-29T08:00:00.123Z')
    );
    expect(
      nextSeriesPosition(before, axis, { amount: 168, unit: 'hour' })
    ).toBe(Date.parse('2026-03-29T09:00:00.123Z'));
    const january = Date.UTC(2024, 0, 31, 9);
    const leap = nextSeriesPosition(january, axis, {
      unit: 'month',
      amount: 1,
    });
    expect(leap).toBe(Date.UTC(2024, 1, 29, 9));
    expect(nextSeriesPosition(leap, axis, { unit: 'year', amount: 1 })).toBe(
      Date.UTC(2025, 1, 28, 9)
    );
    expect(startOfSeriesBucket(before, 'day', axis.timeZone)).toBe(
      Date.UTC(2026, 2, 21, 23)
    );
    expect(startOfSeriesBucket(before, 'week', axis.timeZone)).toBe(
      Date.UTC(2026, 2, 15, 23)
    );
    expect(startOfSeriesBucket(before, 'month', axis.timeZone)).toBe(
      Date.UTC(2026, 1, 28, 23)
    );
    expect(startOfSeriesBucket(before, 'year', axis.timeZone)).toBe(
      Date.UTC(2025, 11, 31, 23)
    );
  });

  it('advances across gaps, prefers the earlier folded time, and accepts fractional-hour offsets', () => {
    const local = { year: 2026, month: 3, day: 29, hour: 2, minute: 30 };
    expect(seriesLocalTime(local, 'Europe/Paris')).toBe(
      Date.UTC(2026, 2, 29, 1, 30)
    );
    expect(
      seriesLocalTime({ ...local, month: 10, day: 25 }, 'Europe/Paris')
    ).toBe(Date.UTC(2026, 9, 25, 0, 30));
    expect(seriesLocalTime(local, 'Asia/Kathmandu')).toBe(
      Date.UTC(2026, 2, 28, 20, 45)
    );
    expect(() => seriesLocalTime({ ...local, month: 2 }, 'UTC')).toThrow(
      'invalid-position'
    );
    expect(() => seriesLocalTime(local, 'Bad/Zone')).toThrow('invalid-axis');
  });

  it('rejects ambiguous or invalid simulation input', () => {
    const relative = { kind: 'relative' } as const;
    expect(() =>
      createTimeSeries(source, { ...config, axis: relative }, writer())
    ).toThrow('invalid-position');
    expect(() =>
      nextSeriesPosition(250, relative, { unit: 'week', amount: 1 })
    ).toThrow('invalid-step');
    expect(() =>
      nextSeriesPosition(-1, relative, { unit: 'second', amount: 1 })
    ).toThrow('invalid-position');
    expect(() =>
      nextSeriesPosition(0, relative, { unit: 'minute', amount: 0 })
    ).toThrow('invalid-step');
    expect(() =>
      nextSeriesPosition(0, relative, { unit: 'minute', amount: 0.5 })
    ).toThrow('invalid-step');
    expect(() =>
      nextSeriesPosition(Number.MAX_SAFE_INTEGER, relative, {
        unit: 'second',
        amount: 1,
      })
    ).toThrow('invalid-position');
    expect(nextSeriesPosition(0, relative, { unit: 'minute', amount: 2 })).toBe(
      120000
    );
  });

  it('averages only measured values in a window of periods, never bridges missing variations or invents a stock total', () => {
    const points = seriesMetrics([40, 35, null, 0, 10], 2);
    expect(points[1]).toMatchObject({
      previous: 40,
      change: -5,
      relativeChange: -0.125,
      movingAverage: 37.5,
      cumulative: null,
    });
    expect(points[2]).toMatchObject({
      change: null,
      movingAverage: 35,
      expected: 2,
      measured: 1,
    });
    expect(points[3]).toMatchObject({
      previous: null,
      change: null,
      movingAverage: 0,
    });
    expect(points[4]).toMatchObject({
      change: 10,
      relativeChange: null,
      movingAverage: 5,
    });
    expect(
      seriesMetrics([2, 0, 3, null, 1], 2, 'flow').map(p => p.cumulative)
    ).toEqual([2, 2, 5, null, 6]);
    expect(seriesMetrics([null, null], 3).at(-1)).toMatchObject({
      movingAverage: null,
      expected: 2,
      measured: 0,
    });
    expect(() => seriesMetrics([0], 0)).toThrow('invalid-window');
    expect(() => seriesMetrics([Infinity], 1)).toThrow('invalid-value');
  });
});
