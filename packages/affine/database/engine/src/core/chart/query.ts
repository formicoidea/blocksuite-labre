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
  numberDisplay: z
    .strictObject({
      description: z.string().max(240).optional(),
      target: z.number().positive().optional(),
      unit: z.string().max(24).optional(),
      hideDescription: z.boolean().optional(),
      hideTarget: z.boolean().optional(),
      hideUnit: z.boolean().optional(),
    })
    .optional(),
  labels: z.boolean().optional(),
  arrows: z.boolean().optional(),
  legend: z.boolean().optional(),
  accent: accent.optional(),
};
const categories = {
  groupBy: id,
  sort: z.enum(['source', 'ascending', 'descending']).optional(),
};
const axes = { xId: id, yId: id };
const charts = z.discriminatedUnion('type', [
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
  z.object({ ...common, type: z.literal('pie'), measure, ...categories }),
  z.object({
    ...common,
    type: z.literal('treemap'),
    measure,
    ...categories,
    subGroupBy: id.optional(),
  }),
  z.object({ ...common, type: z.literal('scatter'), ...axes }),
  z.object({ ...common, type: z.literal('quadrant'), ...axes }),
  z.object({
    ...common,
    type: z.literal('boxplot'),
    groupBy: id,
    propertyId: id,
  }),
  z.object({ ...common, type: z.literal('graph'), relationId: id }),
  z.object({ ...common, type: z.literal('chord'), relationId: id }),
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
    mapDisplay: z
      .strictObject({
        mode: z.enum(['points', 'clusters', 'pies']),
        level: z.enum(['auto', 'continent', 'country', 'region']).optional(),
        zoneId: id.optional(),
        categoryId: id.optional(),
        weightId: id.optional(),
      })
      .optional(),
  }),
]);

// A transition uses either two current categories or one tracked category.
// Reject a mixture instead of silently drawing a different flow.
const flow = {
  ...common,
  type: z.literal('sankey'),
  measure: z.discriminatedUnion('operation', [
    z.object({ operation: z.literal('count-all') }),
    z.object({ operation: z.literal('sum'), propertyId: id }),
  ]),
};
const schema = z.union([
  charts,
  z
    .object({ ...flow, fromId: id, toId: id, stageId: z.never().optional() })
    .transform(({ stageId: _stage, ...query }) => query),
  z
    .object({
      ...flow,
      stageId: id,
      fromId: z.never().optional(),
      toId: z.never().optional(),
    })
    .transform(({ fromId: _from, toId: _to, ...query }) => query),
]);

/**
 * Return a new object containing just the serializable intent. Never write a
 * failed parse over the original: it may belong to a newer reader.
 */
export function parseChartQuery(input: unknown): ChartQuery | undefined {
  const result = schema.safeParse(input);
  if (!result.success) return;
  const query = result.data;
  if (
    (query.type === 'scatter' || query.type === 'quadrant') &&
    query.xId === query.yId
  )
    return;
  if (query.type === 'treemap' && query.groupBy === query.subGroupBy) return;
  if (
    query.type === 'sankey' &&
    'fromId' in query &&
    query.fromId === query.toId
  )
    return;
  if (query.type === 'map') {
    const { latitudeId, longitudeId, mapDisplay } = query;
    if (latitudeId === longitudeId) return;
    if (mapDisplay?.mode === 'pies' && !mapDisplay.categoryId) return;
    if (
      mapDisplay &&
      mapDisplay.mode !== 'points' &&
      (mapDisplay.weightId === latitudeId ||
        mapDisplay.weightId === longitudeId)
    )
      return;
  }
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
