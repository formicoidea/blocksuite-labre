/**
 * A date without time is a calendar day, the same for every reader. It reaches
 * the engine as the reader's midnight, while a chart cuts its periods in the
 * zone it recorded: east of that zone each date fell on the day before, and on
 * the month before for a 1st. A stored condition keeps its author's midnight,
 * so "before the 22nd" kept the 22nd for a reader further east.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { calculateChart, calculateChartRows } from '../core/chart/index.js';
import { evalFilter } from '../core/filter/eval.js';
import { dateFilter } from '../core/filter/filter-fn/date.js';
import { dateGroupByConfigs } from '../core/group-by/define.js';
import { t } from '../core/logical/type-presets.js';
import { seriesLocalTime } from '../core/time-series/calendar.js';
import { datePropertyModelConfig } from '../property-presets/date/define.js';
import { fixture } from './view-calculation-fixture.js';

const before = process.env.TZ;
afterEach(() => {
  if (before === undefined) delete process.env.TZ;
  else process.env.TZ = before;
});

const PARIS = 'Europe/Paris';
/** East and west of Paris, and a zone whose clock change skips midnight. */
const READERS = [
  PARIS,
  'Asia/Tokyo',
  'Pacific/Auckland',
  'Asia/Kolkata',
  'America/New_York',
  'America/Los_Angeles',
  'America/Santiago',
];
/** Ordinary days, a 1st, and the changes of Paris, New York and Santiago. */
const DAYS = [
  '2026-12-22',
  '2026-12-01',
  '2026-03-29',
  '2026-10-25',
  '2026-03-08',
  '2026-11-01',
  '2026-04-05',
  '2026-09-06',
];

const parts = (day: string) =>
  day.split('-').map(Number) as [number, number, number];
/** The day as a host hands it over: midnight on the reader's clock. */
const midnight = (day: string) => {
  const [y, m, d] = parts(day);
  return new Date(y, m - 1, d).getTime();
};
const startIn = (day: string, zone: string) => {
  const [year, month, d] = parts(day);
  return seriesLocalTime({ year, month, day: d }, zone);
};
const query = (period: 'day' | 'week' | 'month', timeZone = PARIS) => ({
  version: 1 as const,
  viewId: 'v',
  sourceId: 'stock',
  type: 'line' as const,
  measure: { operation: 'count-all' as const },
  axis: { kind: 'date' as const, propertyId: 'qty', period, timeZone },
});

/** A table whose one row holds `value` in a date column. */
function viewOf(value: number) {
  const { view, first, qtyType } = fixture(1);
  qtyType.value = 'date';
  first.value = value;
  return view;
}
const xOf = (result: ReturnType<typeof calculateChart>) => {
  if (result.status !== 'ready') throw new Error(JSON.stringify(result));
  return result.points.map(point => point.x);
};

describe.each(READERS)('a date without time read in %s', reader => {
  beforeEach(() => {
    process.env.TZ = reader;
  });

  it.each(DAYS)('%s is that day in a chart, a table and a group', day => {
    const value = midnight(day);
    for (const zone of [PARIS, 'America/New_York', 'America/Santiago']) {
      expect(xOf(calculateChart(viewOf(value), query('day', zone)))).toEqual([
        startIn(day, zone),
      ]);
      expect(xOf(calculateChart(viewOf(value), query('month', zone)))).toEqual([
        startIn(day.slice(0, 8) + '01', zone),
      ]);
    }
    expect(
      datePropertyModelConfig.config.rawValue.toString({
        value,
        data: {},
      } as never)
    ).toBe(day);
    const byDay = dateGroupByConfigs.find(c => c.name === 'date-day')!;
    expect(byDay.valuesGroup(value, t.date.instance())).toEqual([
      { key: `${value}`, value },
    ]);
  });

  it('starts its week on the same Monday', () => {
    // 28 December 2026 is a Monday.
    const monday = midnight('2026-12-28');
    const sunday = midnight('2026-12-27');
    expect(xOf(calculateChart(viewOf(monday), query('week')))).toEqual([
      startIn('2026-12-28', PARIS),
    ]);
    expect(xOf(calculateChart(viewOf(sunday), query('week')))).toEqual([
      startIn('2026-12-21', PARIS),
    ]);
  });

  it('keeps an instant with a time in the zone of the chart', () => {
    const late = Date.parse('2026-12-21T22:47:12Z');
    expect(xOf(calculateChart(viewOf(late), query('day')))).toEqual([
      startIn('2026-12-21', PARIS),
    ]);
  });
});

it('takes a calendar day as it is, and leaves out what is not one', () => {
  const values = ['2026-12-22', '2026-02-30', '2026-12-22T10:00:00Z', 'soon'];
  const result = calculateChartRows(
    {
      status: 'ready',
      rowIds: values,
      kind: () => 'date',
      cell: rowId => rowId,
    },
    query('day', 'America/New_York')
  );
  expect(result).toMatchObject({
    status: 'ready',
    points: [
      { x: startIn('2026-12-22', 'America/New_York'), rowIds: ['2026-12-22'] },
    ],
    excluded: values.slice(1).map(rowId => ({ rowId, reason: 'invalid-date' })),
  });
});

describe('a stored condition', () => {
  const keeps = (name: 'before' | 'after', value: number, date: number) =>
    evalFilter(
      {
        type: 'filter',
        left: { type: 'ref', name: 'due' },
        function: name,
        args: [{ type: 'literal', value }],
      },
      { due: date }
    );
  const wording = (([, text]: [string, string]) => text) as never;

  const AUTHORS = ['Pacific/Honolulu', 'UTC', ...READERS];
  // Too far east or west to be told apart elsewhere, still right at home.
  const HOME = ['Pacific/Kiritimati', 'Pacific/Pago_Pago', 'Pacific/Chatham'];
  it.each([
    ...READERS.concat('UTC').flatMap(r => AUTHORS.map(a => [a, r])),
    ...HOME.map(zone => [zone, zone]),
  ])('of an author in %s means the picked day in %s', (author, reader) => {
    for (const day of DAYS) {
      const value = startIn(day, author!);
      process.env.TZ = reader;
      const [y, m, d] = parts(day);
      const near = (offset: number) => new Date(y, m - 1, d + offset).getTime();
      expect([-1, 0, 1].map(n => keeps('before', value, near(n)))).toEqual([
        true,
        false,
        false,
      ]);
      expect([-1, 0, 1].map(n => keeps('after', value, near(n)))).toEqual([
        false,
        false,
        true,
      ]);
      const shown = dateFilter[0]!.shortString(wording, {
        value,
        type: t.date.instance(),
      });
      expect(shown).toBe(` < ${day.replaceAll('-', '/')}`);
      // A row added under the condition gets a day of its own, timeless too.
      expect(dateFilter[0]!.defaultValue!([value])).toBe(near(-1));
      expect(dateFilter[1]!.defaultValue!([value])).toBe(near(1));
    }
  });

  it('compares a date with a time, or to "Today", by the instant', () => {
    process.env.TZ = 'Asia/Tokyo';
    const value = startIn('2026-12-22', PARIS);
    expect(keeps('before', value, value - 1)).toBe(true);
    expect(keeps('after', value, value + 1)).toBe(true);
    const now = new Date(2026, 11, 22, 14, 3, 9, 41).getTime();
    expect(keeps('before', now, midnight('2026-12-22'))).toBe(true);
    expect(keeps('after', now, midnight('2026-12-23'))).toBe(true);
  });
});
