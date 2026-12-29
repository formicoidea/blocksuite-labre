import {
  NumberFormatSchema,
  propertyType,
  t,
} from '@labre/affine-database-engine';
import zod from 'zod';

import { DATABASE_TYPE_ROLLUP } from '../../translations.js';
import {
  readRollupCalculation,
  readRollupValue,
  type RollupCalculation,
  type RollupValue,
  rollupValueKind,
} from './calculations.js';

export const rollupColumnType = propertyType('rollup');

/** `rollup` column data; every key optional, none written on load. */
export type RollupPropertyData = {
  /** A `relation` column of THIS source. */
  relationPropertyId?: string;
  /** A column of the relation's target source (`title` allowed, never a rollup). */
  targetPropertyId?: string;
  /** Absent: `show-original`. */
  calculation?: RollupCalculation;
};

export const rollupPropertyDataSchema = zod.object({
  relationPropertyId: zod.string().optional(),
  targetPropertyId: zod.string().optional(),
  // Any string: an id a newer client appends still parses, and reads as
  // `show-original` here (`readRollupCalculation`).
  calculation: zod
    .custom<RollupCalculation>(value => typeof value === 'string')
    .optional(),
});

export const rollupValueSchema = zod.union([
  zod.object({
    kind: zod.literal('number'),
    value: zod.number().nullable(),
    format: zod.enum(['percent', 'days']).optional(),
    // A format this build does not know costs the format, not the value.
    numberFormat: zod
      .object({ format: NumberFormatSchema, decimal: zod.number().optional() })
      .optional()
      .catch(undefined),
  }),
  zod.object({ kind: zod.literal('date'), value: zod.number().nullable() }),
  zod.object({
    kind: zod.literal('list'),
    items: zod.array(
      zod.object({ text: zod.string(), docId: zod.string().optional() })
    ),
  }),
]);

const PERCENT = 100;

/** A number as text keeps at most two decimals. */
const HUNDREDTHS = 100;

/** Two digits for a month or a day. */
const DAY_DIGITS = 2;

const pad = (n: number) => String(n).padStart(DAY_DIGITS, '0');

/**
 * `YYYY-MM-DD` in the reader's time zone, the day the cell shows (it
 * formats in local time): UTC would put a late-evening date a day off.
 */
const localDay = (ms: number) => {
  const date = new Date(ms);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/** A number as text, at most two decimals. */
const round = (value: number) => Math.round(value * HUNDREDTHS) / HUNDREDTHS;

/**
 * A rollup value as plain text (copy, export, the string filters): no
 * locale here (no editor at hand); the cell formats with the host's.
 */
export function rollupValueText(value: RollupValue | undefined): string {
  if (!value) return '';
  if (value.kind === 'list') return value.items.map(i => i.text).join(', ');
  if (value.value === null) return '';
  if (value.kind === 'date') return localDay(value.value);
  if (value.format === 'percent') return `${round(value.value * PERCENT)}%`;
  // A duration keeps its unit: `d`, the day's symbol, the same in every
  // language this text is read in (no locale here).
  if (value.format === 'days') return `${round(value.value)} d`;
  return String(round(value.value));
}

/**
 * The rollup's values are the host's, computed and never stored (ADR
 * 0062): `HostedDataSourceBase.propertyReadonlyGet` refuses every write,
 * and the parse helpers here produce nothing to write.
 */
export const rollupPropertyModelConfig = rollupColumnType.modelConfig<
  RollupPropertyData,
  RollupValue | undefined,
  number | string | null
>({
  name: DATABASE_TYPE_ROLLUP[1],
  nameWording: DATABASE_TYPE_ROLLUP,
  propertyData: {
    schema: rollupPropertyDataSchema,
    default: () => ({}),
  },
  jsonValue: {
    schema: zod.union([zod.number(), zod.string(), zod.null()]),
    isEmpty: ({ value }) => value == null || value === '',
    // The calculation decides what the cell holds, so what the filters,
    // sorts and statistics offer.
    type: ({ data }) => {
      const kind = rollupValueKind(readRollupCalculation(data.calculation));
      if (kind === 'number') return t.number.instance();
      if (kind === 'date') return t.date.instance();
      return t.string.instance();
    },
  },
  rawValue: {
    schema: rollupValueSchema.optional(),
    default: () => undefined,
    toString: ({ value }) => rollupValueText(readRollupValue(value)),
    fromString: () => ({ value: undefined }),
    toJson: ({ value }) => {
      const read = readRollupValue(value);
      if (!read) return null;
      if (read.kind === 'list') return rollupValueText(read);
      return read.value;
    },
    fromJson: () => undefined,
  },
  // The one format of the non-empty cells; never a currency picked among two.
  // A share is a ratio, as a percent property stores it.
  numberFormat: ({ rawValues }) => {
    const [first, ...others] = rawValues.flatMap(raw => {
      const value = readRollupValue(raw);
      return value?.kind === 'number' && value.value !== null
        ? [
            value.format === 'percent'
              ? { format: value.format }
              : value.numberFormat,
          ]
        : [];
    });
    const same = others.every(
      other =>
        other?.format === first?.format &&
        (other?.decimal ?? 0) === (first?.decimal ?? 0)
    );
    return same ? first : undefined;
  },
});
