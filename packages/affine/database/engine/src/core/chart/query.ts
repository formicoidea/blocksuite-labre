import { z } from 'zod';

import type { ChartQuery } from './types.js';

const id = z.string().min(1);
const accent = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/);
const threshold = z
  .object({ value: z.number(), label: z.string(), accent })
  .optional();
const measure = z.discriminatedUnion('operation', [
  z.object({ operation: z.literal('count-all') }),
  z.object({
    operation: z.enum(['sum', 'average', 'min', 'max']),
    propertyId: id,
  }),
]);
const common = {
  version: z.literal(1),
  viewId: id,
  sourceId: id.optional(),
  databaseId: id.optional(),
  maxGroups: z.int().positive().optional(),
  labels: z.boolean().optional(),
  legend: z.boolean().optional(),
  accent: accent.optional(),
};
const categories = {
  groupBy: id,
  sort: z.enum(['source', 'ascending', 'descending']).optional(),
};
const schema = z.discriminatedUnion('type', [
  z.object({ ...common, type: z.literal('number'), measure }),
  z.object({
    ...common,
    type: z.literal('bar'),
    measure,
    ...categories,
    threshold,
    orientation: z.enum(['horizontal', 'vertical']).optional(),
  }),
  z.object({ ...common, type: z.literal('donut'), measure, ...categories }),
  z.object({
    ...common,
    type: z.literal('line'),
    measure,
    threshold,
    splitByRow: z.boolean().optional(),
    axis: z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('readings') }),
      z.object({
        kind: z.literal('date'),
        propertyId: id,
        period: z.enum(['day', 'week', 'month']),
        timeZone: id,
      }),
    ]),
  }),
  z.object({
    ...common,
    type: z.literal('map'),
    latitudeId: id,
    longitudeId: id,
  }),
]);

/**
 * Return a new object containing just the serializable intent. Never write a
 * failed parse over the original: it may belong to a newer reader.
 */
export function parseChartQuery(input: unknown): ChartQuery | undefined {
  const result = schema.safeParse(input);
  if (!result.success) return;
  const query = result.data;
  if (query.type === 'map' && query.latitudeId === query.longitudeId) return;
  if (
    query.type === 'line' &&
    query.splitByRow &&
    (query.axis.kind !== 'readings' || query.measure.operation === 'count-all')
  )
    return;
  if (
    query.type === 'line' &&
    query.axis.kind === 'date' &&
    !validTimeZone(query.axis.timeZone)
  )
    return;
  if (incompatibleThreshold(input)) return;
  return query;
}

export function incompatibleThreshold(input: unknown): boolean {
  return (
    typeof input === 'object' &&
    input !== null &&
    'threshold' in input &&
    input.threshold !== undefined &&
    'type' in input &&
    input.type !== 'bar' &&
    input.type !== 'line'
  );
}

export function validTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    return true;
  } catch {
    return false;
  }
}
