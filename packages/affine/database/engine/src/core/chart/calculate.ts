import type { ViewMeasure } from '../statistics/view-calculation.js';
import { Measure } from '../statistics/measure.js';
import {
  checkSeriesPosition,
  startOfSeriesBucket,
} from '../time-series/calendar.js';
import { SeriesError } from '../time-series/errors.js';
import { boxes, pairs } from './distribution.js';
import {
  categoryLabel,
  categoryOf,
  isCategory,
  nodeLabel,
  type Category,
  type Complete,
  type Failure,
  type Rows,
} from './groups.js';
import { categoricalFlow, relations, temporalFlow } from './links.js';
import {
  incompatibleThreshold,
  parseChartQuery,
  validTimeZone,
} from './query.js';
import type {
  ChartQuery,
  ChartReadings,
  ChartResult,
  ChartRows,
  ChartPoint,
} from './types.js';

type Line = Extract<ChartQuery, { type: 'line' }>;
type Bars = Extract<ChartQuery, { type: 'bar' | 'donut' | 'pie' | 'treemap' }>;
type TemporalFlow = Extract<ChartQuery, { type: 'sankey'; stageId: string }>;
type MapQuery = Extract<ChartQuery, { type: 'map' }>;

/** Split curves materialize the full row × reading product, including gaps. */
const MAX_SPLIT_POINTS = 10_000;
const MAX_SPLIT_SERIES = 100;

function addRow(
  rows: Rows,
  measure: ViewMeasure,
  target: Measure,
  rowId: string
): boolean {
  const value =
    measure.operation === 'count-all'
      ? null
      : rows.cell(rowId, measure.propertyId);
  if (value != null && (typeof value !== 'number' || !Number.isFinite(value)))
    return false;
  target.add(rowId, value);
  return true;
}

function point(key: string, label: string | null, metric: Measure): ChartPoint {
  return {
    key,
    label,
    value: metric.result(),
    rowIds: metric.rowIds,
    missing: metric.missing,
  };
}

function categories(
  rows: Rows,
  query: Bars,
  result: Complete
): Failure | undefined {
  const sub = query.type === 'treemap' ? query.subGroupBy : undefined;
  const leaf = sub ?? query.groupBy;
  if (!isCategory(rows, query.groupBy) || (sub && !isCategory(rows, sub)))
    return { status: 'invalid', reason: 'incompatible-property' };
  const groups = new Map<
    string,
    { category: Category; parent: Category; metric: Measure }
  >();
  for (const rowId of rows.rowIds) {
    const category = categoryOf(rows, leaf, rows.cell(rowId, leaf));
    const parent = sub
      ? categoryOf(rows, query.groupBy, rows.cell(rowId, query.groupBy))
      : null;
    if (category === undefined || parent === undefined)
      return { status: 'error' };
    const key =
      'category:' + JSON.stringify(sub ? [parent, category] : category);
    const group = groups.get(key) ?? {
      category,
      parent,
      metric: new Measure(query.measure.operation),
    };
    if (!addRow(rows, query.measure, group.metric, rowId))
      return { status: 'error' };
    groups.set(key, group);
  }
  for (const [key, { category, parent, metric }] of groups) {
    result.points.push({
      ...point(key, categoryLabel(rows, leaf, category), metric),
      category,
      ...(sub
        ? {
            parentKey: JSON.stringify(parent),
            parentLabel: nodeLabel(rows, query.groupBy, parent),
          }
        : {}),
    });
  }
  if (query.sort && query.sort !== 'source') {
    const direction = query.sort === 'ascending' ? 1 : -1;
    result.points.sort(({ value: a }, { value: b }) =>
      a === b ? 0 : a == null ? 1 : b == null ? -1 : direction * (a - b)
    );
  }
  return;
}

function checkArea(result: Complete): Failure | undefined {
  const reason = result.type === 'donut' ? 'donut' : 'positive-total';
  let total = 0;
  for (const { value } of result.points) {
    if (value === null) continue;
    if (value < 0) return { status: 'invalid', reason };
    total += value;
  }
  if (!Number.isFinite(total)) return { status: 'error' };
  if (result.points.length && total <= 0) return { status: 'invalid', reason };
  return;
}

function periods(
  rows: Rows,
  query: Line | TemporalFlow,
  result: Complete,
  readings?: ChartReadings
): Failure | undefined {
  if (!readings) return { status: 'invalid', reason: 'configuration' };
  if (readings.status !== 'ready') return { status: readings.status };
  if (query.sourceId !== undefined && readings.sourceId !== query.sourceId)
    return { status: 'unavailable' };
  const { measure } = query;
  result.axisKind = readings.axis.kind;
  result.revision = readings.revision;
  if (readings.axis.kind === 'absolute') {
    if (!validTimeZone(readings.axis.timeZone))
      return { status: 'invalid', reason: 'configuration' };
    result.timeZone = readings.axis.timeZone;
  }
  const periodCount = readings.periods.length;
  if (query.type === 'line' && query.splitByRow) {
    if (!periodCount || !rows.rowIds.length) return;
    const pointLimit = Math.min(
      query.maxGroups ?? MAX_SPLIT_POINTS,
      MAX_SPLIT_POINTS
    );
    if (
      rows.rowIds.length > MAX_SPLIT_SERIES ||
      periodCount * rows.rowIds.length > pointLimit
    )
      return { status: 'invalid', reason: 'too-many-groups' };
  }
  const ids = new Set<string>();
  const positions = new Set<number>();
  for (const { id, position } of readings.periods) {
    if (!id || ids.has(id) || positions.has(position))
      return { status: 'incomplete' };
    checkSeriesPosition(position, readings.axis);
    ids.add(id);
    positions.add(position);
  }
  // Read one period at a time so the host can reuse its active snapshot.
  // Emit each series contiguously, in view order, with time increasing.
  const sorted = [...readings.periods].sort((a, b) => a.position - b.position);
  if (query.type === 'sankey')
    return temporalFlow(rows, query, result, readings, sorted);
  for (const [periodIndex, { id, position, label }] of sorted.entries()) {
    const metric = query.splitByRow
      ? undefined
      : new Measure(measure.operation);
    for (const [rowIndex, rowId] of rows.rowIds.entries()) {
      const value = readings.value(
        id,
        rowId,
        measure.operation === 'count-all' ? undefined : measure.propertyId
      );
      if (value != null && !Number.isFinite(value)) return { status: 'error' };
      if (metric) {
        if (value !== undefined) metric.add(rowId, value);
      } else {
        result.points[rowIndex * periodCount + periodIndex] = {
          key: 'reading-row:' + JSON.stringify([id, rowId]),
          seriesId: rowId,
          readingId: id,
          x: position,
          label: label ?? null,
          rowIds: value === undefined ? [] : [rowId],
          missing: value === null ? 1 : 0,
          value: value ?? null,
        };
      }
    }
    if (metric)
      result.points.push({
        ...point('reading:' + id, label ?? null, metric),
        x: position,
        readingId: id,
      });
  }
  return;
}

function curve(
  rows: Rows,
  query: Line,
  result: Complete,
  readings?: ChartReadings
): Failure | undefined {
  const { axis, measure } = query;
  if (axis.kind === 'readings') return periods(rows, query, result, readings);
  if (rows.kind(axis.propertyId) !== 'date')
    return { status: 'invalid', reason: 'incompatible-property' };
  result.axisKind = 'absolute';
  result.timeZone = axis.timeZone;
  const groups = new Map<number, Measure>();
  for (const rowId of rows.rowIds) {
    const timestamp = rows.cell(rowId, axis.propertyId);
    if (
      typeof timestamp !== 'number' ||
      !Number.isSafeInteger(timestamp) ||
      !Number.isFinite(new Date(timestamp).getTime())
    ) {
      result.excluded.push({
        rowId,
        reason: timestamp == null ? 'missing-date' : 'invalid-date',
      });
      continue;
    }
    const x = startOfSeriesBucket(timestamp, axis.period, axis.timeZone);
    const metric = groups.get(x) ?? new Measure(measure.operation);
    if (!addRow(rows, measure, metric, rowId)) return { status: 'error' };
    groups.set(x, metric);
  }
  for (const [x, metric] of groups)
    result.points.push({ ...point('date:' + x, null, metric), x });
  result.points.sort((a, b) => (a.x ?? 0) - (b.x ?? 0));
  return;
}

function coordinates(
  rows: Rows,
  query: MapQuery,
  result: Complete
): Failure | undefined {
  const { latitudeId, longitudeId } = query;
  if (rows.kind(latitudeId) !== 'number' || rows.kind(longitudeId) !== 'number')
    return { status: 'invalid', reason: 'incompatible-property' };
  for (const rowId of rows.rowIds) {
    const latitude = rows.cell(rowId, latitudeId);
    const longitude = rows.cell(rowId, longitudeId);
    if (
      typeof latitude !== 'number' ||
      !Number.isFinite(latitude) ||
      Math.abs(latitude) > 90
    ) {
      result.excluded.push({
        rowId,
        reason: latitude == null ? 'missing-latitude' : 'invalid-latitude',
      });
    } else if (
      typeof longitude !== 'number' ||
      !Number.isFinite(longitude) ||
      Math.abs(longitude) > 180
    ) {
      result.excluded.push({
        rowId,
        reason: longitude == null ? 'missing-longitude' : 'invalid-longitude',
      });
    } else {
      result.points.push({
        key: 'row:' + rowId,
        label: null,
        value: null,
        missing: 0,
        rowIds: [rowId],
        coordinates: [longitude, latitude],
      });
    }
  }
  return;
}

/**
 * Headless entry for an already authorized, filtered source. A calculation
 * never persists data or truncates the table to fit the renderer.
 */
export function calculateChartRows(
  rows: ChartRows,
  query: ChartQuery,
  readings?: ChartReadings
): ChartResult {
  if (rows.status !== 'ready') return { status: rows.status };
  const config = parseChartQuery(query);
  if (!config)
    return {
      status: 'invalid',
      reason: incompatibleThreshold(query) ? 'threshold' : 'configuration',
    };
  return calculateCompleteChart(rows, config, readings);
}

export function calculateCompleteChart(
  rows: Rows,
  query: ChartQuery,
  readings?: ChartReadings
): ChartResult {
  if (new Set(rows.rowIds).size !== rows.rowIds.length)
    return { status: 'incomplete' };
  const result: Complete = {
    status: 'ready',
    type: query.type,
    rowIds: [...rows.rowIds],
    points: [],
    excluded: [],
  };
  if ('threshold' in query && query.threshold)
    result.threshold = query.threshold;
  let failure: Failure | undefined;
  try {
    if (
      'measure' in query &&
      query.measure.operation !== 'count-all' &&
      rows.kind(query.measure.propertyId) !== 'number'
    )
      return { status: 'invalid', reason: 'incompatible-property' };
    switch (query.type) {
      case 'number': {
        const metric = new Measure(query.measure.operation);
        for (const rowId of rows.rowIds)
          if (!addRow(rows, query.measure, metric, rowId))
            return { status: 'error' };
        result.points.push(point('total', null, metric));
        break;
      }
      case 'pie':
      case 'treemap':
      case 'donut':
      case 'bar':
        failure = categories(rows, query, result);
        break;
      case 'line':
        failure = curve(rows, query, result, readings);
        break;
      case 'scatter':
      case 'quadrant':
        failure = pairs(rows, query, result);
        break;
      case 'boxplot':
        failure = boxes(rows, query, result);
        break;
      case 'graph':
      case 'chord':
        failure = relations(rows, query, result);
        break;
      case 'sankey':
        failure =
          'stageId' in query
            ? periods(rows, query, result, readings)
            : categoricalFlow(rows, query, result);
        break;
      case 'map':
        failure = coordinates(rows, query, result);
        break;
    }
  } catch (error) {
    // A provider can fail while reading any historical cell or target.
    // Never leave stale contributors in the reading signal.
    if (error instanceof SeriesError) {
      if (error.code === 'unavailable') return { status: 'unavailable' };
      if (error.code === 'invalid-property')
        return { status: 'invalid', reason: 'incompatible-property' };
    }
    return { status: 'error' };
  }
  if (failure) return failure;
  if (
    query.type === 'pie' ||
    query.type === 'treemap' ||
    query.type === 'donut' ||
    query.type === 'sankey'
  ) {
    const error = checkArea(result);
    if (error) return error;
  }
  if (query.maxGroups !== undefined && result.points.length > query.maxGroups)
    return { status: 'invalid', reason: 'too-many-groups' };
  if (result.points.some(p => p.value != null && !Number.isFinite(p.value)))
    return { status: 'error' };
  if (!result.rowIds.length || !result.points.length) result.status = 'empty';
  return result;
}
