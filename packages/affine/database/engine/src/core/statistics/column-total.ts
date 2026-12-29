import type { NumberPropertyDataType } from '../../property-presets/number/types.js';
import {
  formatTotal,
  readNumberFormat,
} from '../../property-presets/number/utils/formatter.js';
import type { TypeInstance } from '../logical/type.js';
import { t } from '../logical/type-presets.js';
import { typeSystem } from '../logical/type-system.js';
import { englishWording, sayLabel, type Wording } from '../utils/say.js';
import { statsFunctions } from './index.js';
import type { StatisticsConfig } from './types.js';

/**
 * The statistics a column of `type` offers, by group. The one written for the
 * most precise type wins, and one without `impl` withdraws the operation.
 */
export const statsFunctionsOf = (type: TypeInstance | undefined) => {
  const groups: Record<string, Record<string, StatisticsConfig>> = {};

  statsFunctions.forEach(func => {
    if (!typeSystem.unify(type, func.dataType)) {
      return;
    }
    if (!groups[func.group]) {
      groups[func.group] = {};
    }
    const oldFunc = groups[func.group]?.[func.type];
    if (!oldFunc || typeSystem.unify(func.dataType, oldFunc.dataType)) {
      if (!func.impl) {
        delete groups[func.group]?.[func.type];
      } else {
        const group = groups[func.group];
        if (group) {
          group[func.type] = func;
        }
      }
    }
  });
  return groups;
};

export type ColumnTotalInput = {
  /** The column's stored `statCalcType`. */
  operation: string;
  /** What the column holds: `t.number.instance()`, `t.boolean.instance()`… */
  type: TypeInstance;
  /** One per row of the view or of the group, the unset cells included. */
  values: readonly unknown[];
  /**
   * What the column's property type counts as empty. Absent: null, `''` and
   * `[]`, but never a date. A table counts no progress as empty, so a progress
   * column passes `() => false`. It counts the empty dates of a formula or a
   * rollup, so such a column passes `value => value == null`.
   */
  isEmpty?: (value: unknown) => boolean;
  /** English when absent. */
  wording?: Wording;
  /**
   * The format of the numbers totalled: a number property's `data`, or what
   * its type's `numberFormat` answers. Absent or unusable, a bare number. A count and a
   * percentage of rows never take it.
   */
  numberFormat?: NumberPropertyDataType;
  /** The reader's, for `numberFormat`; absent, the browser's or Node's. */
  locale?: string;
};
export type ColumnTotal = { name: string; value: string };

/** What a table writes under a column, `null` when it offers no such total. */
export function columnTotal({
  operation,
  type,
  values,
  isEmpty = value =>
    !t.date.is(type) &&
    (value == null ||
      value === '' ||
      (Array.isArray(value) && value.length === 0)),
  wording = englishWording,
  numberFormat,
  locale,
}: ColumnTotalInput): ColumnTotal | null {
  const func = Object.values(statsFunctionsOf(type))
    .flatMap(group => Object.values(group))
    .find(func => func.type === operation);
  if (!func) return null;
  const written = readNumberFormat(numberFormat);
  const jsonValue = {
    isEmpty: ({ value }: { value: unknown }) => isEmpty(value),
  };
  return {
    name: sayLabel(wording, func.displayName ?? '', func.displayWording),
    value:
      func.impl?.(values, {
        meta: { config: { jsonValue } },
        wording,
        format: written && (value => formatTotal(value, written, locale)),
      }) ?? '',
  };
}
