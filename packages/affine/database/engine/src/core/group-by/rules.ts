import hash from '@emotion/hash';
import {
  addDays,
  differenceInCalendarDays,
  format as fmt,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from 'date-fns';

import type { TypeInstance } from '../logical/type.js';
import { t } from '../logical/type-presets.js';
import { tagLabel } from '../component/tags/tag-label.js';
import { compareDateKeys } from './compare-date-keys.js';
import type { GroupByConfig, GroupNaming } from './types.js';
import {
  DATA_VIEW_DATE_TODAY,
  DATA_VIEW_DATE_TOMORROW,
  DATA_VIEW_DATE_YESTERDAY,
  DATA_VIEW_DATE_NEXT_7_DAYS,
  DATA_VIEW_DATE_NEXT_30_DAYS,
  DATA_VIEW_DATE_LAST_7_DAYS,
  DATA_VIEW_DATE_LAST_30_DAYS,
  DATA_VIEW_GROUP_NO_VALUE,
  DATA_VIEW_STATS_CHECKED,
  DATA_VIEW_STATS_UNCHECKED,
  DATA_VIEW_UNGROUPED,
} from '../../translations.js';
import { englishWording, type Wording } from '../utils/say.js';

// What a view groups by, and what each group's title reads. No Lit here: the
// views add their components in `define.ts`, a server calls `groupRows`.

type GroupLabel<MatchType, GroupValue> = (
  value: GroupValue | null,
  info: {
    type: MatchType;
    wording: Wording;
    propertyName: string;
  } & GroupNaming
) => string;
type Rule<
  Data extends NonNullable<unknown>,
  MatchType extends TypeInstance,
  GroupValue,
> = Omit<GroupByConfig<Data, MatchType, GroupValue>, 'view'> & {
  /** The words of the group's title, as its view draws them. */
  label: GroupLabel<MatchType, GroupValue>;
};
export type GroupByRule = Rule<NonNullable<unknown>, TypeInstance, unknown>;

const createRule = <
  Data extends Record<string, unknown>,
  MatchType extends TypeInstance,
  GroupValue = unknown,
>(
  rule: Rule<Data, MatchType, GroupValue>
): GroupByRule => {
  return rule as never as GroupByRule;
};
export const ungroups = {
  key: 'Ungroups',
  value: null,
};

/** The tags a select, a multi-select or a relation offers. */
export const tagsOf = (type: TypeInstance | undefined) => {
  const tag = type && t.array.is(type) ? type.element : type;
  return tag && t.tag.is(tag) ? tag.data : undefined;
};

export const numberGroupLabel = (value: number | null, wording: Wording) =>
  value == null
    ? wording(DATA_VIEW_UNGROUPED)
    : value >= 10
      ? '>= 100'
      : `${value * 10} - ${value * 10 + 9}`;

export const dateGroupLabel = (
  name: string,
  value: unknown,
  propertyName: string,
  wording: Wording
) =>
  name ||
  (value === null
    ? wording(DATA_VIEW_GROUP_NO_VALUE, { name: propertyName })
    : wording(DATA_VIEW_UNGROUPED));

const tagGroupLabel: GroupLabel<TypeInstance, string> = (
  value,
  { type, wording }
) => {
  const tag = tagsOf(type)?.find(tag => tag.id === value);
  return tag ? tagLabel(tag.value, wording) : wording(DATA_VIEW_UNGROUPED);
};

const WEEK_OPTS_MON = { weekStartsOn: 1 } as const;
const WEEK_OPTS_SUN = { weekStartsOn: 0 } as const;

/** English keeps the form it always had, any other language takes its own. */
const dateLabel = (
  date: Date | number,
  day: 'numeric' | undefined,
  { locale = 'en-US' }: GroupNaming
) =>
  /^en\b/i.test(locale)
    ? fmt(date, day ? 'MMM d yyyy' : 'MMM yyyy')
    : new Intl.DateTimeFormat(locale, {
        day,
        month: 'short',
        year: 'numeric',
      }).format(date);

const weekLabel = (start: number, naming: GroupNaming) =>
  `${dateLabel(start, 'numeric', naming)} – ${dateLabel(addDays(start, 6), 'numeric', naming)}`;

/**
 * A date property can be read at several grains — relative to today, by day,
 * by week, by month, by year. Each grain is its own group-by config, named so
 * that a stored `groupBy.name` can pick the grain back up on reload.
 */
const buildDateCfg = (
  name: string,
  grouper: (
    ms: number | null,
    now: number
  ) => { key: string; value: number | null }[],
  groupName: (v: number | null, naming: GroupNaming, wording: Wording) => string
): GroupByRule =>
  createRule({
    name,
    matchType: t.date.instance(),
    groupName: (_t, v: number | null, wording = englishWording, naming = {}) =>
      groupName(v, naming, wording),
    label: (v, { wording, propertyName, ...naming }) =>
      dateGroupLabel(groupName(v, naming, wording), v, propertyName, wording),
    defaultKeys: _t => [ungroups],
    valuesGroup: (v: number | null, _t, now = Date.now()) => grouper(v, now),
    addToGroup: (group: number | null, _old: number | null) => group,
  });

/** The bucket of a day near `now`, `undefined` beyond thirty days. */
const relativeBucket = (day: Date, now: number) => {
  const days = differenceInCalendarDays(day, now);
  if (days === 0) return ['today', DATA_VIEW_DATE_TODAY] as const;
  if (days === 1) return ['tomorrow', DATA_VIEW_DATE_TOMORROW] as const;
  if (days === -1) return ['yesterday', DATA_VIEW_DATE_YESTERDAY] as const;
  // An invalid date is near nothing.
  if (!(Math.abs(days) <= 30)) return;
  if (days > 7) return ['next30', DATA_VIEW_DATE_NEXT_30_DAYS] as const;
  if (days > 0) return ['next7', DATA_VIEW_DATE_NEXT_7_DAYS] as const;
  if (days < -7) return ['last30', DATA_VIEW_DATE_LAST_30_DAYS] as const;
  return ['last7', DATA_VIEW_DATE_LAST_7_DAYS] as const;
};

const dateRelativeCfg = buildDateCfg(
  'date-relative',
  (v, now) => {
    if (v == null) return [ungroups];
    const day = startOfDay(new Date(v));
    const near = relativeBucket(day, now);
    if (near) return [{ key: near[0], value: +day }];
    const month = startOfMonth(day);
    return [{ key: `${+month}`, value: +month }];
  },
  (v, naming, wording) => {
    if (v == null) return '';
    // The key says which: the 1st of a month kept whole may be near today.
    const near = Number.isFinite(Number(naming.key ?? NaN))
      ? undefined
      : relativeBucket(new Date(v), naming.now ?? Date.now());
    return near ? wording(near[1]) : dateLabel(v, undefined, naming);
  }
);

const dateDayCfg = buildDateCfg(
  'date-day',
  v => {
    if (v == null) return [ungroups];
    const day = startOfDay(new Date(v));
    return [{ key: `${+day}`, value: +day }];
  },
  (v, naming) => (v ? dateLabel(v, 'numeric', naming) : '')
);

const dateWeekSunCfg = buildDateCfg(
  'date-week-sun',
  v => {
    if (v == null) return [ungroups];
    const week = startOfWeek(new Date(v), WEEK_OPTS_SUN);
    return [{ key: `${+week}`, value: +week }];
  },
  (v, naming) => (v ? weekLabel(v, naming) : '')
);

const dateWeekMonCfg = buildDateCfg(
  'date-week-mon',
  v => {
    if (v == null) return [ungroups];
    const week = startOfWeek(new Date(v), WEEK_OPTS_MON);
    return [{ key: `${+week}`, value: +week }];
  },
  (v, naming) => (v ? weekLabel(v, naming) : '')
);

const dateMonthCfg = buildDateCfg(
  'date-month',
  v => {
    if (v == null) return [ungroups];
    const month = startOfMonth(new Date(v));
    return [{ key: `${+month}`, value: +month }];
  },
  (v, naming) => (v ? dateLabel(v, undefined, naming) : '')
);

const dateYearCfg = buildDateCfg(
  'date-year',
  v => {
    if (v == null) return [ungroups];
    const year = startOfYear(new Date(v));
    return [{ key: `${+year}`, value: +year }];
  },
  v => (v ? fmt(new Date(v), 'yyyy') : '')
);

/**
 * The grains a date property offers, in the order the picker shows them. The
 * first one is what `matcher.match` returns for a date property that has no
 * grain stored yet.
 */
export const dateGroupByRules = [
  dateRelativeCfg,
  dateDayCfg,
  dateWeekSunCfg,
  dateWeekMonCfg,
  dateMonthCfg,
  dateYearCfg,
];

export const valueGroupByRules = [
  createRule({
    name: 'select',
    label: tagGroupLabel,
    matchType: t.tag.instance(),
    groupName: (type, value: string | null) => {
      if (t.tag.is(type) && type.data) {
        return type.data.find(v => v.id === value)?.value ?? '';
      }
      return '';
    },
    defaultKeys: type => {
      if (t.tag.is(type) && type.data) {
        return [
          ungroups,
          ...type.data.map(v => ({
            key: v.id,
            value: v.id,
          })),
        ];
      }
      return [ungroups];
    },
    valuesGroup: (value, _type) => {
      if (value == null) {
        return [ungroups];
      }
      return [
        {
          key: `${value}`,
          value: value.toString(),
        },
      ];
    },
    addToGroup: v => v,
  }),
  createRule({
    name: 'multi-select',
    label: tagGroupLabel,
    matchType: t.array.instance(t.tag.instance()),
    groupName: (type, value: string | null) => {
      if (t.array.is(type) && t.tag.is(type.element) && type.element.data) {
        return type.element.data.find(v => v.id === value)?.value ?? '';
      }
      return '';
    },
    defaultKeys: type => {
      if (t.array.is(type) && t.tag.is(type.element) && type.element.data) {
        return [
          ungroups,
          ...type.element.data.map(v => ({
            key: v.id,
            value: v.id,
          })),
        ];
      }
      return [ungroups];
    },
    valuesGroup: (value, _type) => {
      if (value == null) {
        return [ungroups];
      }
      if (Array.isArray(value) && value.length) {
        return value.map(id => ({
          key: `${id}`,
          value: id,
        }));
      }
      return [ungroups];
    },
    addToGroup: (value, old) => {
      if (value == null) {
        return old;
      }
      return Array.isArray(old) ? [...old, value] : [value];
    },
    removeFromGroup: (value, old) => {
      if (Array.isArray(old)) {
        return old.filter(v => v !== value);
      }
      return old;
    },
  }),
  createRule({
    name: 'text',
    label: (value: string | null, { wording }) =>
      value || wording(DATA_VIEW_UNGROUPED),
    matchType: t.string.instance(),
    groupName: (_type, value: string | null) => {
      return `${value ?? ''}`;
    },
    defaultKeys: _type => {
      return [ungroups];
    },
    valuesGroup: (value, _type) => {
      if (typeof value !== 'string' || !value) {
        return [ungroups];
      }
      return [
        {
          key: hash(value),
          value,
        },
      ];
    },
    addToGroup: v => v,
  }),
  createRule({
    name: 'number',
    label: (value: number | null, { wording }) =>
      numberGroupLabel(value, wording),
    matchType: t.number.instance(),
    groupName: (_type, value: number | null) => {
      return `${value ?? ''}`;
    },
    defaultKeys: _type => {
      return [ungroups];
    },
    valuesGroup: (value: number | null, _type) => {
      if (typeof value !== 'number') {
        return [ungroups];
      }
      return [
        {
          key: `g:${Math.floor(value / 10)}`,
          value: Math.floor(value / 10),
        },
      ];
    },
    addToGroup: value => (typeof value === 'number' ? value * 10 : null),
  }),
  createRule({
    name: 'boolean',
    // A view draws the box and the property's name.
    label: (value: boolean | null, { wording }) =>
      wording(value ? DATA_VIEW_STATS_CHECKED : DATA_VIEW_STATS_UNCHECKED),
    matchType: t.boolean.instance(),
    groupName: (_type, value: boolean | null) => {
      return `${value?.toString() ?? ''}`;
    },
    defaultKeys: _type => {
      return [
        { key: 'true', value: true },
        { key: 'false', value: false },
      ];
    },
    valuesGroup: (value, _type) => {
      if (typeof value !== 'boolean') {
        return [
          {
            key: 'false',
            value: false,
          },
        ];
      }
      return [
        {
          key: value.toString(),
          value: value,
        },
      ];
    },
    addToGroup: v => v,
  }),
];

type Grouped = { config: Pick<GroupByConfig, 'name' | 'matchType'> };

export const isDateGroupInfo = (groupInfo: Grouped | undefined) =>
  groupInfo?.config.matchType.name === 'Date';

/**
 * Order the group keys. Date groups read chronologically — their keys are
 * timestamps, or the relative buckets from last30 to next30 — so the manual
 * drag order does not apply to them and `sortGroup` is bypassed.
 */
export const orderGroupKeys = (
  keys: string[],
  groupInfo: Grouped | undefined,
  sortGroup: (keys: string[]) => string[],
  sortAsc: boolean
) => {
  if (isDateGroupInfo(groupInfo)) {
    return [...keys].sort(compareDateKeys(groupInfo?.config.name, sortAsc));
  }
  return sortGroup(keys);
};
