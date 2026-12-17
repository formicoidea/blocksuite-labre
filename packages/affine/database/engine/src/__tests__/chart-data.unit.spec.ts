/**
 * The standalone calculation is also the renderer's accessible table.
 * Ambiguous geometry, a truncated group list, and a negative slice would
 * all turn valid-looking pixels into incorrect answers.
 */
import { describe, expect, it } from 'vitest';

import {
  calculateChartRows,
  parseChartQuery,
  type ChartQuery,
  type ChartRows,
} from '../core/chart/index.js';

const ref = { version: 1, viewId: 'view', sourceId: 'stock' } as const;
const measure = { operation: 'sum', propertyId: 'stock' } as const;
const total = { ...ref, type: 'number', measure } as const;
const bars = { ...ref, type: 'bar', groupBy: 'category', measure } as const;

describe('number display settings', () => {
  it('retains the editable presentation without changing the result', () => {
    const numberDisplay = {
      description: 'Orders',
      unit: 'kg',
      target: 10_000,
      hideDescription: false,
      hideTarget: true,
      hideUnit: false,
    };
    const displayed = { ...total, numberDisplay };
    expect(parseChartQuery(displayed)).toEqual(displayed);
    const input = rows({ stock: 5 }, { stock: 0 });
    expect(calculateChartRows(input, displayed)).toEqual(
      calculateChartRows(input, total)
    );
  });

  it.each([
    { target: 0 },
    { target: -1 },
    { target: Infinity },
    { target: '100' },
    { description: 'x'.repeat(241) },
    { unit: 'x'.repeat(25) },
    { hideUnit: 1 },
    { formatter: '<b>test</b>' },
  ])('rejects invalid presentation %o', numberDisplay => {
    expect(parseChartQuery({ ...total, numberDisplay })).toBeUndefined();
  });
});
const map = {
  ...ref,
  type: 'map',
  latitudeId: 'lat',
  longitudeId: 'lon',
} as const;
const threshold = { value: 30, label: 'Minimum', accent: 'red' };
const rows = (
  ...values: Record<string, unknown>[]
): Extract<ChartRows, { status: 'ready' }> => ({
  status: 'ready',
  rowIds: values.map((_, i) => String(i)),
  cell: (row, id) => values[Number(row)]?.[id],
  kind: id =>
    id === 'category'
      ? 'tag'
      : id === 'done'
        ? 'boolean'
        : id === 'date'
          ? 'date'
          : id === 'list'
            ? undefined
            : 'number',
  label: (_, tag) => (tag === 'ok' ? 'Complete' : undefined),
});

describe('chart configuration and exact totals', () => {
  it('only serializes versioned intent, including nested settings', () => {
    const expected = {
      ...bars,
      orientation: 'horizontal',
      threshold,
      labels: true,
      arrows: true,
      legend: false,
      accent: 'blue',
    };
    const parsed = parseChartQuery({
      ...expected,
      threshold: { ...threshold, rowIds: ['secret'] },
      measure: { ...measure, private: 'cell' },
      points: [1],
      rowIds: ['secret'],
      graphic: { onclick: 'x' },
    });
    expect(parsed).toEqual(expected);
    expect(parseChartQuery(JSON.parse(JSON.stringify(parsed)))).toEqual(
      expected
    );
    for (const input of [
      null,
      {},
      [],
      { ...total, version: 2 },
      { ...total, type: 'arbitrary' },
      { ...total, measure: { operation: 'sum' } },
      { ...bars, accent: 'url(https://example.invalid)' },
      { ...bars, threshold: { ...threshold, value: NaN } },
      { ...map, latitudeId: 'lon' },
      { ...bars, maxGroups: 0 },
    ])
      expect(parseChartQuery(input)).toBeUndefined();
  });

  it('retains the difference between an empty count and an absent measure', () => {
    expect(
      calculateChartRows(rows(), {
        ...total,
        measure: { operation: 'count-all' },
      })
    ).toMatchObject({ status: 'empty', points: [{ value: 0 }] });
    expect(calculateChartRows(rows(), total)).toMatchObject({
      status: 'empty',
      points: [{ value: null }],
    });
    expect(calculateChartRows(rows({ stock: null }), total)).toMatchObject({
      status: 'ready',
      points: [{ value: null, missing: 1 }],
    });
    expect(
      calculateChartRows(rows({ stock: 0 }, { stock: null }), total)
    ).toMatchObject({ status: 'ready', points: [{ value: 0, missing: 1 }] });
  });

  it('refuses invalid scalars and duplicate rows rather than emitting any results', () => {
    expect(
      calculateChartRows({ ...rows({ stock: 1 }), rowIds: ['0', '0'] }, total)
    ).toEqual({ status: 'incomplete' });
    for (const stock of [[1], true, '1', NaN, Infinity])
      expect(calculateChartRows(rows({ stock }), total)).toEqual({
        status: 'error',
      });
    expect(
      calculateChartRows(
        rows({ stock: Number.MAX_VALUE }, { stock: Number.MAX_VALUE }),
        total
      )
    ).toEqual({ status: 'error' });
    expect(calculateChartRows(rows(), { ...bars, groupBy: 'list' })).toEqual({
      status: 'invalid',
      reason: 'incompatible-property',
    });
    for (const status of [
      'error',
      'loading',
      'unavailable',
      'incomplete',
    ] as const)
      expect(calculateChartRows({ status }, total)).toEqual({ status });
  });

  it('sorts numerically with blanks last, preserves stable group identity, and never truncates', () => {
    const source = rows(
      { category: null, stock: 0 },
      { category: 'ok', stock: 15 },
      { category: 'ok', stock: 20 },
      { category: 'null', stock: null }
    );
    expect(
      calculateChartRows(source, { ...bars, threshold, sort: 'descending' })
    ).toMatchObject({
      status: 'ready',
      threshold,
      points: [
        { value: 35, rowIds: ['1', '2'], label: 'Complete', category: 'ok' },
        {
          value: 0,
          rowIds: ['0'],
          label: null,
          category: null,
          key: 'category:null',
        },
        {
          value: null,
          missing: 1,
          rowIds: ['3'],
          category: 'null',
          key: 'category:"null"',
        },
      ],
    });
    expect(calculateChartRows(source, { ...bars, maxGroups: 2 })).toEqual({
      status: 'invalid',
      reason: 'too-many-groups',
    });
    expect(
      calculateChartRows(
        rows({ done: false }, { done: true }, { done: null }),
        { ...bars, groupBy: 'done', measure: { operation: 'count-all' } }
      )
    ).toMatchObject({
      points: [
        { category: false, value: 1 },
        { category: true, value: 1 },
        { category: null, value: 1 },
      ],
    });
  });

  it('rejects non-positive totals and negative slices, or a stale threshold on an incompatible type', () => {
    const donut = { ...bars, type: 'donut' } as const;
    expect(
      calculateChartRows(rows({ stock: 0 }, { category: 'x', stock: 1 }), donut)
        .status
    ).toBe('ready');
    for (const stock of [null, 0, -1])
      expect(calculateChartRows(rows({ stock }), donut)).toEqual({
        status: 'invalid',
        reason: 'donut',
      });
    expect(
      calculateChartRows(
        rows({ category: 'a', stock: -1 }, { category: 'b', stock: 2 }),
        donut
      )
    ).toEqual({ status: 'invalid', reason: 'donut' });
    for (const query of [total, donut, map]) {
      const stale: ChartQuery = { ...query, ...{ threshold } };
      expect(calculateChartRows(rows(), stale)).toEqual({
        status: 'invalid',
        reason: 'threshold',
      });
    }
  });
});

describe('date curves', () => {
  const axis = {
    kind: 'date',
    propertyId: 'date',
    period: 'day',
    timeZone: 'Europe/Paris',
  } as const;
  const line = { ...ref, type: 'line', measure, axis } as const;
  it('keeps elapsed distances over the spring change, skips missing dates and distinguishes zero from a gap', () => {
    const source = rows(
      { date: Date.parse('2026-03-30T08:00:00Z'), stock: 0 },
      { date: Date.parse('2026-03-28T23:30:00Z'), stock: null },
      { date: Date.parse('2026-03-28T19:00:00Z'), stock: 35 },
      { date: null, stock: 12 },
      { date: 'unknown', stock: 20 }
    );
    expect(calculateChartRows(source, { ...line, threshold })).toMatchObject({
      status: 'ready',
      threshold,
      timeZone: 'Europe/Paris',
      points: [
        { x: Date.parse('2026-03-27T23:00:00Z'), value: 35, rowIds: ['2'] },
        {
          x: Date.parse('2026-03-28T23:00:00Z'),
          value: null,
          missing: 1,
          rowIds: ['1'],
        },
        { x: Date.parse('2026-03-29T22:00:00Z'), value: 0, rowIds: ['0'] },
      ],
      excluded: [
        { rowId: '3', reason: 'missing-date' },
        { rowId: '4', reason: 'invalid-date' },
      ],
    });
  });
  it.each([
    ['week', '2026-02-22T23:00:00Z'],
    ['month', '2026-01-31T23:00:00Z'],
  ] as const)('groups by a local %s', (period, x) => {
    expect(
      calculateChartRows(
        rows(
          { date: Date.parse('2026-02-23T12:00Z'), stock: 1 },
          { date: Date.parse('2026-02-28T14:00Z'), stock: 2 }
        ),
        { ...line, axis: { ...axis, period } }
      )
    ).toMatchObject({ points: [{ x: Date.parse(x), value: 3 }] });
  });
  it('rejects an unknown zone instead of silently taking the machine zone', () => {
    expect(
      parseChartQuery({
        ...line,
        axis: { ...axis, timeZone: 'Somewhere/Unknown' },
      })
    ).toBeUndefined();
  });
});

describe('explicit WGS 84 point charts', () => {
  it('outputs three GeoJSON positions out of five readable rows and keeps both zeroes', () => {
    const source = rows(
      { lat: 48.8566, lon: 2.3522 },
      { lat: 0, lon: 0 },
      { lat: -90, lon: 180 },
      { lat: 95, lon: 5 },
      { lat: 20, lon: null }
    );
    expect(calculateChartRows(source, map)).toMatchObject({
      status: 'ready',
      points: [
        { coordinates: [2.3522, 48.8566], rowIds: ['0'] },
        { coordinates: [0, 0], rowIds: ['1'] },
        { coordinates: [180, -90], rowIds: ['2'] },
      ],
      excluded: [
        { rowId: '3', reason: 'invalid-latitude' },
        { rowId: '4', reason: 'missing-longitude' },
      ],
    });
    const { rowIds, ...rest } = source;
    expect(
      calculateChartRows(
        { ...rest, rowIds: rowIds.slice(0, 1) },
        { ...map, longitudeId: 'lat', latitudeId: 'lon' }
      )
    ).toMatchObject({
      points: [{ coordinates: [48.8566, 2.3522] }],
      excluded: [],
    });
  });
  it('requires two distinct numeric properties and counts each rejected row just once', () => {
    expect(
      calculateChartRows(rows(), { ...map, longitudeId: 'date' }).status
    ).toBe('invalid');
    expect(
      calculateChartRows(
        rows(
          { lat: 90, lon: -180.1 },
          { lat: NaN, lon: 190 },
          { lat: null, lon: null }
        ),
        map
      )
    ).toMatchObject({
      status: 'empty',
      points: [],
      excluded: [
        { reason: 'invalid-longitude' },
        { reason: 'invalid-latitude' },
        { reason: 'missing-latitude' },
      ],
    });
  });
});
