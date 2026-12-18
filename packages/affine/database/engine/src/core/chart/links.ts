import {
  categoryOf,
  isCategory,
  nodeLabel,
  type Category,
  type Complete,
  type Failure,
  type Rows,
} from './groups.js';
import type { ChartPoint, ChartQuery, ChartReadings } from './types.js';

type Relation = Extract<ChartQuery, { type: 'graph' | 'chord' }>;
type Flow = Extract<ChartQuery, { type: 'sankey' }>;
type Readings = Extract<ChartReadings, { status: 'ready' }>;
type Link = NonNullable<ChartPoint['link']>;
type Node = { id: string; label: string };

const MAX_LINKS = 10_000;

function linkPoint(link: Link, rowId: string, value: number): ChartPoint {
  return {
    key: 'link:' + JSON.stringify([link.source, link.target]),
    link,
    label: link.sourceLabel + ' → ' + link.targetLabel,
    rowIds: [rowId],
    missing: 0,
    value,
  };
}

/** A relation is a set. No fallback to a raw list of target ids or titles. */
export function relations(
  rows: Rows,
  query: Relation,
  result: Complete
): Failure | undefined {
  if (rows.kind(query.relationId) !== 'relation')
    return { status: 'invalid', reason: 'incompatible-property' };
  if (!rows.relations) return { status: 'unavailable' };
  const limit = Math.min(query.maxGroups ?? MAX_LINKS, MAX_LINKS);
  for (const rowId of rows.rowIds) {
    const targets = rows.relations(rowId, query.relationId);
    if (!targets.length) continue;
    const sourceLabel = rows.title?.(rowId) ?? '';
    const seen = new Set<string>();
    for (const target of targets) {
      if (!target.id || typeof target.title !== 'string')
        return { status: 'error' };
      if (seen.has(target.id)) continue;
      if (result.points.length >= limit)
        return { status: 'invalid', reason: 'too-many-groups' };
      seen.add(target.id);
      result.points.push(
        linkPoint(
          {
            source: rowId,
            target: target.id,
            sourceLabel,
            targetLabel: target.title,
          },
          rowId,
          1
        )
      );
    }
  }
  return;
}

type AddFlow = (
  rowId: string,
  source: Node,
  target: Node,
  weight: unknown,
  readingId?: string,
  arrivalIndex?: number
) => Failure | undefined;

function accumulate(result: Complete, limit: number): AddFlow {
  const links = new Map<string, ChartPoint>();
  return (rowId, source, target, weight, readingId, arrivalIndex) => {
    if (typeof weight !== 'number' || !Number.isFinite(weight))
      return { status: 'error' };
    if (weight < 0) return { status: 'invalid', reason: 'positive-total' };
    const key = JSON.stringify([source.id, target.id]);
    const existing = links.get(key);
    if (existing) {
      existing.rowIds.push(rowId);
      existing.value = (existing.value ?? 0) + weight;
      return;
    }
    if (links.size >= limit)
      return { status: 'invalid', reason: 'too-many-groups' };
    const point = linkPoint(
      {
        source: source.id,
        target: target.id,
        sourceLabel: source.label,
        targetLabel: target.label,
        ...(arrivalIndex !== undefined ? { arrivalIndex } : {}),
      },
      rowId,
      weight
    );
    if (readingId !== undefined) point.readingId = readingId;
    result.points.push(point);
    links.set(key, point);
    return;
  };
}

function stage(
  rows: Rows,
  propertyId: string,
  value: NonNullable<Category>,
  period?: { id: string; label: string }
): Node {
  const name = nodeLabel(rows, propertyId, value);
  return {
    // Repeated categories in different columns/periods must never form a cycle.
    id: JSON.stringify([propertyId, period?.id, value]),
    label: period ? period.label + ' · ' + name : name,
  };
}

export function categoricalFlow(
  rows: Rows,
  query: Extract<Flow, { fromId: string }>,
  result: Complete
): Failure | undefined {
  const { fromId, toId, measure } = query;
  if (!isCategory(rows, fromId) || !isCategory(rows, toId))
    return { status: 'invalid', reason: 'incompatible-property' };
  const add = accumulate(
    result,
    Math.min(query.maxGroups ?? MAX_LINKS, MAX_LINKS)
  );
  for (const rowId of rows.rowIds) {
    const from = categoryOf(rows, fromId, rows.cell(rowId, fromId));
    const to = categoryOf(rows, toId, rows.cell(rowId, toId));
    if (from === undefined || to === undefined) return { status: 'error' };
    const weight =
      measure.operation === 'count-all'
        ? 1
        : rows.cell(rowId, measure.propertyId);
    if (from === null || to === null || weight == null) {
      result.excluded.push({ rowId, reason: 'missing-value' });
      continue;
    }
    const error = add(
      rowId,
      stage(rows, fromId, from),
      stage(rows, toId, to),
      weight
    );
    if (error) return error;
  }
  return;
}

/** Read one snapshot at a time. A gap severs the path, including a row
 * entering or leaving the source. Weight is measured in the arrival period. */
export function temporalFlow(
  rows: Rows,
  query: Extract<Flow, { stageId: string }>,
  result: Complete,
  readings: Readings,
  periods: Readings['periods']
): Failure | undefined {
  const { stageId, measure } = query;
  if (
    !readings.category ||
    !isCategory(rows, stageId) ||
    (readings.temporalPropertyIds &&
      !readings.temporalPropertyIds.includes(stageId))
  )
    return { status: 'invalid', reason: 'incompatible-property' };
  if (periods.length < 2 || !rows.rowIds.length) return;
  if (rows.rowIds.length * (periods.length - 1) > MAX_LINKS)
    return { status: 'invalid', reason: 'too-many-groups' };
  const add = accumulate(
    result,
    Math.min(query.maxGroups ?? MAX_LINKS, MAX_LINKS)
  );
  const dates =
    readings.axis.kind === 'absolute'
      ? new Intl.DateTimeFormat(undefined, {
          timeZone: readings.axis.timeZone,
          dateStyle: 'short',
        })
      : undefined;
  // Reserve room for the category. Only days with multiple readings need a time.
  const days = periods.map(period => dates?.format(period.position));
  const times =
    readings.axis.kind === 'absolute'
      ? new Intl.DateTimeFormat(undefined, {
          timeZone: readings.axis.timeZone,
          timeStyle: 'medium',
        })
      : undefined;
  const previous = new Map<string, Node>();
  const participating = new Set<string>();
  const contributed = new Set<string>();
  for (const [index, { id, label, position }] of periods.entries()) {
    const day = days[index];
    const timed = day && (day === days[index - 1] || day === days[index + 1]);
    const period = {
      id,
      label:
        label ||
        (timed ? day + ' ' + times?.format(position) : day) ||
        position + ' ms',
    };
    for (const rowId of rows.rowIds) {
      const current = readings.category(id, rowId, stageId);
      if (current !== undefined) participating.add(rowId);
      if (current == null) {
        previous.delete(rowId);
        continue;
      }
      const category = categoryOf(rows, stageId, current);
      if (category == null) return { status: 'error' };
      const from = previous.get(rowId);
      const to = stage(rows, stageId, category, period);
      previous.set(rowId, to);
      if (!from) continue;
      const weight =
        measure.operation === 'count-all'
          ? 1
          : readings.value(id, rowId, measure.propertyId);
      if (weight === undefined) return { status: 'incomplete' };
      if (weight === null) continue;
      const error = add(rowId, from, to, weight, id, index);
      if (error) return error;
      contributed.add(rowId);
    }
  }
  for (const rowId of participating)
    if (!contributed.has(rowId))
      result.excluded.push({ rowId, reason: 'missing-value' });
  return;
}
