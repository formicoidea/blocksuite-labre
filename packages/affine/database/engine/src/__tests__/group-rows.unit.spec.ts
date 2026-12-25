/**
 * A server publishes the groups and the totals a view shows. A group hidden by
 * its author must be recognised wherever the process runs: a date group is
 * stored under the author's midnight, so a view hidden in Paris was read as
 * visible in UTC, and publishing it would have shown its rows.
 */
import { afterEach, describe, expect, it } from 'vitest';

import type { GroupProperty } from '../core/common/types.js';
import { groupPropertiesOps } from '../core/group-by/group-properties.js';
import { groupRows, type RowGroupsInput } from '../core/group-by/group-rows.js';
import { dateGroupByRules } from '../core/group-by/rules.js';
import { t } from '../core/logical/type-presets.js';
import {
  columnTotal,
  type ColumnTotalInput,
} from '../core/statistics/column-total.js';
import type { Wording } from '../core/utils/say.js';
import { propertyModelPresets } from '../property-presets/pure-index.js';

const before = process.env.TZ;
afterEach(() => {
  if (before === undefined) delete process.env.TZ;
  else process.env.TZ = before;
});

const FRENCH: Record<string, string> = {
  'com.labre.data-view.group.date.today': 'Aujourd’hui',
  'com.labre.data-view.group.date.last-7-days': '7 derniers jours',
  'com.labre.data-view.group.no-value': 'Aucune {{name}}',
  'com.labre.data-view.group.ungrouped': 'Sans groupe',
  'com.labre.data-view.stats.checked.short': 'Cochées',
  'com.labre.data-view.stats.sum': 'Somme',
};
const french: Wording = ([key, fallback], params) =>
  (FRENCH[key] ?? fallback).replace('{{name}}', String(params?.name));

const date = t.date.instance();
const NOON = Date.UTC(2026, 11, 24, 12);
const groups = (
  name: string,
  type: RowGroupsInput['type'],
  values: readonly unknown[],
  rest: Partial<RowGroupsInput> = {}
) =>
  groupRows({
    type,
    groupBy: { name },
    rows: values.map((value, i) => ({ rowId: `r${i}`, value })),
    propertyName: 'Due',
    now: NOON,
    ...rest,
  });
const hide = (key: string, manuallyCardSort: string[] = []): GroupProperty => ({
  key,
  hide: true,
  manuallyCardSort,
});

/** The key `zone` stores for the group `day` falls in. */
const keyIn = (zone: string, name: string, day: string) => {
  process.env.TZ = zone;
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  const rule = dateGroupByRules.find(rule => rule.name === name)!;
  return rule.valuesGroup(new Date(y, m - 1, d).getTime(), date, NOON)[0]!.key;
};

describe('a date group stored in another zone', () => {
  const PARIS = 'Europe/Paris';
  const zones = [
    [PARIS, 'UTC'],
    ['UTC', PARIS],
    [PARIS, 'America/New_York'],
    ['America/Los_Angeles', 'Asia/Tokyo'],
    // Its clock change skips midnight.
    ['America/Santiago', PARIS],
    [PARIS, 'America/Santiago'],
  ] as const;
  // An ordinary day, New Year, the clock changes of Paris and of Santiago.
  const days = [
    '2026-12-24',
    '2027-01-01',
    '2026-03-29',
    '2026-10-25',
    '2026-04-05',
    '2026-09-06',
  ];
  const names = dateGroupByRules
    .map(rule => rule.name)
    // Its near buckets are names, its far ones the months below.
    .filter(name => name !== 'date-relative');

  it.each(zones)('hides in %s, stays hidden in %s', (author, reader) => {
    for (const name of names) {
      for (const day of days) {
        const key = keyIn(author, name, day);
        process.env.TZ = reader;
        const shown = groups(name, date, [day, '2020-06-17'], {
          groupProperties: [hide(key)],
        });
        expect(
          shown?.flatMap(group => group.ids),
          `${name} ${day}`
        ).toEqual(['r1']);
      }
    }
    const month = keyIn(author, 'date-relative', '2026-03-29');
    process.env.TZ = reader;
    expect(
      groups('date-relative', date, ['2026-03-29', '2026-12-24'], {
        groupProperties: [hide(month)],
      })?.flatMap(group => group.ids)
    ).toEqual(['r1']);
  });

  it('keeps its manual order, and its hiding when a view writes', () => {
    const key = keyIn(PARIS, 'date-day', '2026-12-24');
    process.env.TZ = 'UTC';
    const stored: GroupProperty[] = [
      { ...hide(key, ['r1', 'r0']), hide: false },
    ];
    const day = '2026-12-24';
    expect(
      groups('date-day', date, [day, day], { groupProperties: stored })?.find(
        group => group.ids.length
      )?.ids
    ).toEqual(['r1', 'r0']);

    let written: GroupProperty[] = [];
    const here = `${Date.UTC(2026, 11, 24)}`;
    groupPropertiesOps(
      () => ({ name: 'date-day' }),
      () => [hide(key, ['r1'])],
      next => (written = next)
    ).changeGroupSort(['Ungroups', here]);
    expect(written).toEqual([
      { key: 'Ungroups', hide: false, manuallyCardSort: [] },
      hide(here, ['r1']),
    ]);
  });

  it('leaves the keys of any other group as they are', () => {
    // An option whose id reads as a number is no midnight.
    const type = t.tag.instance([{ id: '3600000', value: 'A', color: '' }]);
    expect(
      groups('select', type, ['3600000', null], {
        groupProperties: [hide('3600000')],
      })
    ).toEqual([{ key: 'Ungroups', label: 'Ungroups', ids: ['r1'] }]);
  });
});

describe('the groups a view shows', () => {
  it('says "Today" from the given instant, in the host words', () => {
    process.env.TZ = 'UTC';
    const values = ['2026-12-24', '2026-12-20', '2026-02-30', null];
    const read = (wording?: Wording) =>
      groups('date-relative', date, values, { wording })?.map(g => [
        g.label,
        g.ids,
      ]);
    expect(read()).toEqual([
      ['No Due', ['r2', 'r3']],
      ['Last 7 days', ['r1']],
      ['Today', ['r0']],
    ]);
    expect(read(french)?.map(([label]) => label)).toEqual([
      'Aucune Due',
      '7 derniers jours',
      'Aujourd’hui',
    ]);
    expect(
      groups('date-day', date, ['2026-12-24', '2026-12-25'], {
        groupBy: { name: 'date-day', sort: { desc: true } },
      })
        ?.filter(group => group.ids.length)
        .map(group => group.label)
    ).toEqual(['Dec 25 2026', 'Dec 24 2026']);
  });

  it('names a month kept whole by its name, near today or not', () => {
    process.env.TZ = 'UTC';
    // From 24 December, the 28th of January is beyond 30 days and its 1st is not.
    const labels = groups('date-relative', date, ['2027-01-28', '2027-01-10'])
      ?.filter(group => group.ids.length)
      .map(group => group.label);
    expect(labels).toEqual(['Jan 2027', 'Next 30 days']);
  });

  it('writes the dates in the language of the host', () => {
    process.env.TZ = 'UTC';
    const label = (name: string, locale?: string) =>
      groups(name, date, ['2026-08-24'], { locale })?.find(g => g.ids.length)
        ?.label;
    expect(label('date-relative', 'fr-FR')).toBe('août 2026');
    expect(label('date-month', 'fr-FR')).toBe('août 2026');
    expect(label('date-day', 'fr-FR')).toBe('24 août 2026');
    expect(label('date-week-mon', 'fr-FR')).toBe('24 août 2026 – 30 août 2026');
    expect(label('date-year', 'fr-FR')).toBe('2026');
    expect(label('date-day', 'en-GB')).toBe('Aug 24 2026');
    expect(label('date-day')).toBe('Aug 24 2026');
  });

  it('keeps the empty groups and the manual orders of a select', () => {
    const type = t.tag.instance([
      { id: 'todo', value: 'To do', color: '' },
      { id: 'done', value: 'Done', color: '' },
      { id: 'blank', value: ' ', color: '' },
    ]);
    expect(
      groups('select', type, ['todo', 'gone', 'todo'], {
        groupProperties: [
          { key: 'done', hide: false, manuallyCardSort: [] },
          { key: 'todo', hide: false, manuallyCardSort: ['r2'] },
          hide('Ungroups'),
        ],
      })
    ).toEqual([
      { key: 'done', label: 'Done', ids: [] },
      { key: 'todo', label: 'To do', ids: ['r2', 'r0'] },
      { key: 'blank', label: 'Untitled', ids: [] },
      { key: 'gone', label: 'Ungroups', ids: ['r1'] },
    ]);
  });

  it('titles the other types as their views do', () => {
    const labels = (...args: Parameters<typeof groups>) =>
      groups(...args)?.map(group => [group.label, group.ids.length]);
    expect(labels('number', t.number.instance(), [3, 12, 250, null])).toEqual([
      ['Ungroups', 1],
      ['0 - 9', 1],
      ['10 - 19', 1],
      ['>= 100', 1],
    ]);
    expect(
      labels('boolean', t.boolean.instance(), [true, null], { wording: french })
    ).toEqual([
      ['Cochées', 1],
      ['Unchecked', 1],
    ]);
    expect(labels('text', t.richText.instance(), ['Ada', ''])).toEqual([
      ['Ungroups', 1],
      ['Ada', 1],
    ]);
    const tags = t.array.instance(
      t.tag.instance([{ id: 'a', value: 'A', color: '' }])
    );
    expect(labels('multi-select', tags, [['a'], []])).toEqual([
      ['Ungroups', 1],
      ['A', 1],
    ]);
  });

  it('groups nothing under a rule it does not know', () => {
    // Falling back on the type would ignore what the unknown rule hides.
    expect(
      groups('gone', t.string.instance(), ['x'], {
        groupProperties: [hide('x')],
      })
    ).toBeUndefined();
  });

  it('keeps an option named like a property of every object', () => {
    const ids = ['constructor', '__proto__'];
    const type = t.tag.instance(
      ids.map(id => ({ id, value: `<${id}>`, color: '' }))
    );
    expect(groups('select', type, ids)?.slice(1)).toEqual([
      { key: 'constructor', label: '<constructor>', ids: ['r0'] },
      { key: '__proto__', label: '<__proto__>', ids: ['r1'] },
    ]);
  });

  it('reads an invalid date as no date', () => {
    for (const rule of dateGroupByRules) {
      expect(groups(rule.name, date, [NaN, 1e20])).toEqual([
        { key: 'Ungroups', label: 'No Due', ids: ['r0', 'r1'] },
      ]);
    }
  });

  it('hides just after midnight, on the clock of the author', () => {
    const key = keyIn('Europe/Paris', 'date-day', '2026-12-25');
    // 00:30 on the 25th in Paris, still the 24th in UTC.
    const now = Date.UTC(2026, 11, 24, 23, 30);
    const shown = (name: string, hidden: string) =>
      groups(name, date, [now, '2026-12-24'], {
        now,
        groupProperties: [hide(hidden)],
      })?.flatMap(group => group.ids);
    expect(shown('date-day', key)).toEqual(['r1']);
    expect(shown('date-relative', 'today')).toEqual(['r1']);
  });
});

describe('the total under a column', () => {
  const total = (
    operation: string,
    type: ColumnTotalInput['type'],
    values: readonly unknown[],
    rest: Partial<ColumnTotalInput> = {}
  ) => columnTotal({ operation, type, values, ...rest });

  it('reads as in the table, in the host words', () => {
    const number = t.number.instance();
    expect(total('sum', number, [1.5, null, 2])).toEqual({
      name: 'Sum',
      value: '3.5',
    });
    expect(total('sum', number, [null], { wording: french })).toEqual({
      name: 'Somme',
      value: 'None',
    });
    expect(total('count-all', number, [1, null])?.value).toBe('2');
  });

  it('takes the operation of the most precise type', () => {
    const box = t.boolean.instance();
    expect(total('count-empty', box, [true, false, undefined])).toEqual({
      name: 'Unchecked',
      value: '2',
    });
    expect(total('count-values', box, [true])).toBeNull();
    expect(total('sum', t.string.instance(), ['1'])).toBeNull();
  });

  it('counts as empty what the property types do', () => {
    const samples: Record<string, unknown[]> = {
      date: [null, 5],
      image: [null, 'x'],
      'multi-select': [undefined, [], ['x']],
      number: [null, 0],
      select: [null, 'x'],
      text: ['', 'a'],
    };
    for (const { type, config } of Object.values(propertyModelPresets)) {
      const values = samples[type];
      // A checkbox has its own functions, a progress passes its own rule.
      if (!values) {
        expect(['checkbox', 'progress']).toContain(type);
        continue;
      }
      const { jsonValue } = config as unknown as {
        jsonValue: {
          type(c: unknown): ColumnTotalInput['type'];
          isEmpty(c: unknown): boolean;
        };
      };
      const kind = jsonValue.type({ data: { options: [] } });
      expect(total('count-empty', kind, values), type).toEqual(
        total('count-empty', kind, values, {
          isEmpty: value => jsonValue.isEmpty({ value }),
        })
      );
    }
  });
});
