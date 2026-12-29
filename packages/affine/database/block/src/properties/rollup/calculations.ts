import {
  type NumberFormat,
  readNumberFormat,
} from '@labre/affine-database-engine/calculations';

/**
 * The rollup's calculations (ADR 0062), pure: no Lit, no editor, so a host
 * holds its own computation against this list cheaply (the Labre app keeps
 * a parity test between its math and these ids).
 *
 * The ids are STORED (`data.calculation` of a `rollup` column): append-only,
 * never renamed, never removed. Absent means `show-original`.
 */
export const ROLLUP_CALCULATIONS = [
  'show-original',
  'show-unique',
  'count-all',
  'count-values',
  'count-unique',
  'count-empty',
  'count-not-empty',
  'percent-empty',
  'percent-not-empty',
  'sum',
  'average',
  'median',
  'min',
  'max',
  'range',
  'earliest-date',
  'latest-date',
  'date-range',
  'checked',
  'unchecked',
  'percent-checked',
  'percent-unchecked',
] as const;

export type RollupCalculation = (typeof ROLLUP_CALCULATIONS)[number];

/**
 * The value a host computes for a rollup cell and hands the library as the
 * cell's raw value; never stored. `null` (or no value at all) is an empty
 * cell.
 *
 * - `number`: counts, sums, statistics. `format: 'percent'` is a RATIO in
 *   [0, 1] (`0.5` reads 50 %); `format: 'days'` a whole or fractional
 *   number of days (`date-range`). `numberFormat` is the format of the number
 *   property computed (its `data`), for a value in its unit: a sum, an
 *   average, never a count. Beside `format` it is not read.
 * - `date`: epoch milliseconds (`earliest-date`, `latest-date`).
 * - `list`: the target values as text (`show-original`, `show-unique`);
 *   an item with a `docId` is a page the cell opens on a click.
 */
export type RollupValue =
  | {
      kind: 'number';
      value: number | null;
      format?: 'percent' | 'days';
      /** Apart from `format`, whose unknown ids an older version refuses. */
      numberFormat?: { format: NumberFormat; decimal?: number };
    }
  | { kind: 'date'; value: number | null }
  | { kind: 'list'; items: { text: string; docId?: string }[] };

export type RollupValueKind = RollupValue['kind'];

const ANY_TYPE: readonly RollupCalculation[] = [
  'show-original',
  'show-unique',
  'count-all',
  'count-values',
  'count-unique',
  'count-empty',
  'count-not-empty',
  'percent-empty',
  'percent-not-empty',
];

const BY_TARGET_TYPE: Record<string, readonly RollupCalculation[]> = {
  number: ['sum', 'average', 'median', 'min', 'max', 'range'],
  date: ['earliest-date', 'latest-date', 'date-range'],
  'created-time': ['earliest-date', 'latest-date', 'date-range'],
  checkbox: ['checked', 'unchecked', 'percent-checked', 'percent-unchecked'],
};

/**
 * The calculations a rollup offers over a target column of `targetType`,
 * in {@link ROLLUP_CALCULATIONS} order. A rollup never rolls up a rollup:
 * `'rollup'` offers none.
 */
export function rollupCalculationsFor(targetType: string): RollupCalculation[] {
  if (targetType === 'rollup') return [];
  const extra = BY_TARGET_TYPE[targetType] ?? [];
  return ROLLUP_CALCULATIONS.filter(
    id => ANY_TYPE.includes(id) || extra.includes(id)
  );
}

function isRollupCalculation(value: unknown): value is RollupCalculation {
  return (
    typeof value === 'string' &&
    (ROLLUP_CALCULATIONS as readonly string[]).includes(value)
  );
}

/**
 * The stored calculation; absent or an id this build does not know (a
 * newer client's) reads as `show-original`, whose cell shows whatever
 * the host computed.
 */
export function readRollupCalculation(value: unknown): RollupCalculation {
  return isRollupCalculation(value) ? value : 'show-original';
}

const DATE_KIND: readonly RollupCalculation[] = [
  'earliest-date',
  'latest-date',
];
const LIST_KIND: readonly RollupCalculation[] = [
  'show-original',
  'show-unique',
];

/** The kind of value a calculation yields. */
export function rollupValueKind(
  calculation: RollupCalculation
): RollupValueKind {
  if (LIST_KIND.includes(calculation)) return 'list';
  if (DATE_KIND.includes(calculation)) return 'date';
  return 'number';
}

/** The largest time a `Date` holds, either side of the epoch (ECMA-262). */
const MAX_DATE_MS = 8.64e15;

/**
 * A host's value as the library reads it: anything that is not a
 * {@link RollupValue} reads as an empty cell, never an error.
 */
export function readRollupValue(value: unknown): RollupValue | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const candidate = value as Record<string, unknown>;
  const number = candidate.value;
  const numberOk =
    number === null || (typeof number === 'number' && Number.isFinite(number));
  if (candidate.kind === 'number' && numberOk) {
    const format = candidate.format;
    const read = { kind: 'number' as const, value: number as number | null };
    if (format === 'percent' || format === 'days') return { ...read, format };
    const numberFormat = readNumberFormat(candidate.numberFormat);
    return numberFormat ? { ...read, numberFormat } : read;
  }
  // A time a `Date` cannot hold (beyond ±8.64e15 ms) would throw a
  // RangeError in every formatter: read as no value.
  const dateOk =
    number === null ||
    (typeof number === 'number' && Math.abs(number) <= MAX_DATE_MS);
  if (candidate.kind === 'date' && numberOk && dateOk) {
    return { kind: 'date', value: number as number | null };
  }
  if (candidate.kind === 'list' && Array.isArray(candidate.items)) {
    const items = candidate.items.flatMap(item => {
      if (typeof item !== 'object' || item === null) return [];
      const { text, docId } = item as { text?: unknown; docId?: unknown };
      if (typeof text !== 'string') return [];
      return [typeof docId === 'string' ? { text, docId } : { text }];
    });
    return { kind: 'list', items };
  }
  return undefined;
}
