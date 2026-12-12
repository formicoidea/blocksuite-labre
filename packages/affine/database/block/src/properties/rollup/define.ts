import { propertyType, t } from '@labre/affine-database-engine';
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

/** `YYYY-MM-DD`, the head of an ISO string. */
const ISO_DAY_LENGTH = 10;

const isoDay = (ms: number) =>
  new Date(ms).toISOString().slice(0, ISO_DAY_LENGTH);

/**
 * A rollup value as plain text (copy, export, the string filters): no
 * locale here (no editor at hand); the cell formats with the host's.
 */
export function rollupValueText(value: RollupValue | undefined): string {
  if (!value) return '';
  if (value.kind === 'list') return value.items.map(i => i.text).join(', ');
  if (value.value === null) return '';
  if (value.kind === 'date') return isoDay(value.value);
  if (value.format === 'percent') {
    return `${Math.round(value.value * PERCENT * HUNDREDTHS) / HUNDREDTHS}%`;
  }
  return String(Math.round(value.value * HUNDREDTHS) / HUNDREDTHS);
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
});
