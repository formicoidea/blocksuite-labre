import { localDateOfDay } from '@labre/affine-shared/headless';

import type { GroupBy, GroupProperty } from '../common/types.js';
import type { TypeInstance } from '../logical/type.js';
import { t } from '../logical/type-presets.js';
import { startOfCalendarDay } from '../time-series/calendar.js';
import { englishWording, type Wording } from '../utils/say.js';
import { groupPropertiesOps } from './group-properties.js';
import {
  dateGroupByRules,
  type GroupByRule,
  orderGroupKeys,
  valueGroupByRules,
} from './rules.js';

/**
 * Every group of `rows`, the ones the type always offers included when empty,
 * each with its rows in the order given. Unsorted, hidden groups included.
 */
export function bucketRows<Row>(
  rule: Pick<GroupByRule, 'defaultKeys' | 'valuesGroup'>,
  type: TypeInstance,
  rows: readonly Row[],
  valueOf: (row: Row) => unknown,
  now?: number
): Record<string, { value: unknown; rows: Row[] }> {
  // No prototype: an option may be named "constructor".
  const groups: Record<string, { value: unknown; rows: Row[] }> =
    Object.create(null);
  for (const { key, value } of rule.defaultKeys(type)) {
    groups[key] = { value, rows: [] };
  }
  for (const row of rows) {
    for (const { key, value } of rule.valuesGroup(valueOf(row), type, now)) {
      (groups[key] ??= { value, rows: [] }).rows.push(row);
    }
  }
  return groups;
}

/**
 * Days are read on the clock of the process: a host sets it to the author's zone
 * (`TZ`). On another one, a date with a time, "Today" and its neighbours may
 * fall in the next day, and a row of a hidden group comes out.
 */
export type RowGroupsInput = {
  /** What the property holds: `t.tag.instance(options)`, `t.date.instance()`… */
  type: TypeInstance;
  /** The view's stored `groupBy`. */
  groupBy: Pick<GroupBy, 'name' | 'sort'>;
  /** The view's stored `groupProperties`: hidden groups and manual orders. */
  groupProperties?: readonly GroupProperty[];
  /**
   * In the view's order. A date is an instant in milliseconds, or
   * `YYYY-MM-DD` when it has no time: a calendar day belongs to no zone.
   */
  rows: readonly { rowId: string; value: unknown }[];
  /** Named by the group of the rows without a date. */
  propertyName: string;
  /** What "Today" and "Last 7 days" are counted from. */
  now: number;
  /** English when absent. */
  wording?: Wording;
  /** Of the month names, `fr-FR`; English when absent. */
  locale?: string;
};
export type RowGroup = { key: string; label: string; ids: string[] };

/**
 * The groups a view shows, in its order: hidden groups left out, empty ones
 * kept. `undefined` when `groupBy.name` is no rule of the library: what it hides
 * is then unknown.
 */
export function groupRows({
  type,
  groupBy,
  groupProperties = [],
  rows,
  propertyName,
  now,
  wording = englishWording,
  locale,
}: RowGroupsInput): RowGroup[] | undefined {
  const config = [...valueGroupByRules, ...dateGroupByRules].find(
    rule => rule.name === groupBy.name
  );
  if (!config) return;
  const valueOf = ({ value }: { value: unknown }) => {
    if (value == null || !t.date.is(type)) return value;
    const at =
      typeof value === 'string'
        ? localDateOfDay(startOfCalendarDay(value, 'UTC'))
        : Number(value);
    return Number.isNaN(new Date(at).getTime()) ? null : at;
  };
  const groups = bucketRows(config, type, rows, valueOf, now);
  const { sortGroup, sortRow, groupHidden } = groupPropertiesOps(
    () => config,
    () => groupProperties,
    () => {}
  );
  return orderGroupKeys(
    Object.keys(groups),
    { config },
    sortGroup,
    !groupBy.sort?.desc
  ).flatMap(key => {
    const group = groups[key];
    if (!group || groupHidden(key)) return [];
    return {
      key,
      label: config.label(group.value, {
        type,
        wording,
        propertyName,
        key,
        locale,
        now,
      }),
      ids: sortRow(key, group.rows).map(row => row.rowId),
    };
  });
}
