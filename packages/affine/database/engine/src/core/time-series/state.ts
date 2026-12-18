import { checkSeriesPosition, nextSeriesPosition } from './calendar.js';
import { SeriesError } from './errors.js';
import type {
  SeriesConfiguration,
  SeriesCorrection,
  SeriesObservation,
  SeriesPeriod,
  SeriesPeriodRequest,
  SeriesProperty,
  SeriesReceipt,
  SeriesRow,
  SeriesSnapshot,
  SeriesSource,
  SeriesStep,
  SeriesValue,
  SeriesWriter,
  TimeSeries,
} from './types.js';

function checkId(id: string) {
  if (typeof id !== 'string' || !id.trim()) throw new SeriesError('invalid-id');
}

function checkIds(ids: readonly string[]) {
  for (const id of ids) checkId(id);
  if (new Set(ids).size !== ids.length) throw new SeriesError('invalid-id');
}

export function requireSeries(state: TimeSeries, allowDisabled = false) {
  if (state.version !== 1) throw new SeriesError('incompatible-version');
  if (!allowDisabled && !state.enabled) throw new SeriesError('disabled');
}

function checkWriter(
  writer: SeriesWriter,
  rowId?: string,
  propertyId?: string
) {
  if (
    !writer.canWrite(rowId, propertyId) ||
    (rowId != null && !writer.canWrite(rowId))
  )
    throw new SeriesError('unavailable');
  checkId(writer.actorId);
  if (!Number.isSafeInteger(writer.at))
    throw new SeriesError('invalid-position');
}

function checkRevision(writer: SeriesWriter, current: number) {
  if (writer.expectedRevision !== current)
    throw new SeriesError('revision-conflict');
}

function checkSource(source: SeriesSource, expectedId: string) {
  if (source.id !== expectedId || source.status === 'unavailable')
    throw new SeriesError('unavailable');
  if (source.status !== 'ready') throw new SeriesError('incomplete');
  checkId(source.id);
  checkIds(source.rows.map(row => row.rowId));
  checkIds(source.properties.map(p => p.id));
}

export function seriesSchemaChanges(state: TimeSeries, source: SeriesSource) {
  requireSeries(state, true);
  checkSource(source, state.sourceId);
  const properties = new Map(source.properties.map(p => [p.id, p]));
  return state.properties.flatMap<{
    propertyId: string;
    reason: 'type' | 'unit' | 'removed';
  }>(({ id, type, unit }) => {
    const current = properties.get(id);
    if (!current) return [{ propertyId: id, reason: 'removed' as const }];
    if (current.type !== type)
      return [{ propertyId: id, reason: 'type' as const }];
    if (current.unit !== unit)
      return [{ propertyId: id, reason: 'unit' as const }];
    return [];
  });
}

function compatible(state: TimeSeries, source: SeriesSource) {
  if (seriesSchemaChanges(state, source).length)
    throw new SeriesError('incompatible-schema');
}

// Only JSON values cross this boundary. Copy nested values and sort keys so
// reordering fields in a transport cannot turn a replay into a new edit.
function copyValue(value: SeriesValue, path = new Set<object>()): SeriesValue {
  if (value === null || typeof value === 'string' || typeof value === 'boolean')
    return value;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'object' || path.has(value))
    throw new SeriesError('invalid-value');
  path.add(value);
  let result: SeriesValue;
  if (Array.isArray(value)) {
    result = Array.from(value, child => copyValue(child, path));
  } else {
    const proto: unknown = Object.getPrototypeOf(value);
    if (proto !== null && proto !== Object.prototype)
      throw new SeriesError('invalid-value');
    result = Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => [k, copyValue(v, path)])
    );
  }
  path.delete(value);
  return result;
}

function propertyOf(source: SeriesSource, id: string): SeriesProperty {
  const match = source.properties.find(p => p.id === id);
  if (!match || !match.type) throw new SeriesError('invalid-property');
  return { ...match };
}

function fromRow(row: SeriesRow, ids: readonly string[]) {
  return Object.fromEntries(
    ids.flatMap(id => {
      if (!Object.hasOwn(row.values, id)) return [];
      const value = row.values[id];
      return value == null ? [] : [[id, copyValue(value)]];
    })
  );
}

export function periodInfo(period: SeriesPeriod): SeriesPeriod {
  checkId(period.id);
  const label = period.label?.trim();
  return {
    id: period.id,
    position: period.position,
    ...(label ? { label } : {}),
  };
}

export function createTimeSeries(
  source: SeriesSource,
  config: SeriesConfiguration,
  writer: SeriesWriter
): TimeSeries {
  checkWriter(writer);
  checkRevision(writer, 0);
  checkSource(source, source.id);
  if (!config.propertyIds.length) throw new SeriesError('invalid-property');
  checkIds(config.propertyIds);
  const properties = config.propertyIds.map(id => propertyOf(source, id));
  const first = periodInfo(config.first);
  if (config.axis.kind === 'relative' && first.position !== 0)
    throw new SeriesError('invalid-position');
  nextSeriesPosition(first.position, config.axis, config.step);
  const observations = source.rows.flatMap(row => {
    const values = fromRow(row, config.propertyIds);
    return Object.keys(values).length ? [{ rowId: row.rowId, values }] : [];
  });
  return {
    version: 1,
    sourceId: source.id,
    revision: 1,
    enabled: true,
    axis: { ...config.axis },
    step: { ...config.step },
    properties,
    periods: [
      { ...first, rowIds: source.rows.map(row => row.rowId), observations },
    ],
    receipts: [],
  };
}

export function lastPeriod(state: TimeSeries): SeriesSnapshot {
  const latest = state.periods.at(-1);
  if (!latest) throw new SeriesError('period-not-found');
  return latest;
}

export function findPeriod(state: TimeSeries, id: string): SeriesSnapshot {
  const period = state.periods.find(p => p.id === id);
  if (!period) throw new SeriesError('period-not-found');
  return period;
}

export function proposeSeriesPeriod(state: TimeSeries): number {
  requireSeries(state);
  return nextSeriesPosition(lastPeriod(state).position, state.axis, state.step);
}

function replay(state: TimeSeries, receipt: SeriesReceipt) {
  checkId(receipt.requestId);
  const original = state.receipts.find(
    r => r.actorId === receipt.actorId && r.requestId === receipt.requestId
  );
  if (original && original.intent !== receipt.intent)
    throw new SeriesError('request-conflict');
  return original;
}

export type SeriesPeriodResult = {
  readonly state: TimeSeries;
  readonly period: SeriesPeriod;
  readonly status: 'created' | 'existing';
};

/** Retry against the latest committed state after a failed host CAS. A
 * replay takes precedence over both the default step and revision check. */
export function addSeriesPeriod(
  state: TimeSeries,
  source: SeriesSource,
  request: SeriesPeriodRequest,
  writer: SeriesWriter
): SeriesPeriodResult {
  checkWriter(writer);
  requireSeries(state);
  compatible(state, source);
  const { requestId, id, position, label } = request;
  if (position !== undefined) checkSeriesPosition(position, state.axis);
  const receipt = {
    actorId: writer.actorId,
    requestId,
    periodId: id,
    suggestedAt: position === undefined ? state.revision : undefined,
    intent: JSON.stringify(['add', position, label?.trim() || null]),
  };
  const original = replay(state, receipt);
  if (original)
    return {
      state,
      period: periodInfo(findPeriod(state, original.periodId)),
      status: 'existing',
    };
  // Two clients may have requested the same default at the same revision.
  // A retried CAS must not advance a second time on the refreshed state.
  if (position === undefined && writer.expectedRevision !== state.revision) {
    const peer = state.receipts.find(
      r => r.suggestedAt === writer.expectedRevision
    );
    if (peer)
      return {
        state,
        period: periodInfo(findPeriod(state, peer.periodId)),
        status: 'existing',
      };
  }
  const target = position ?? proposeSeriesPeriod(state);
  const existing = state.periods.find(p => p.position === target);
  if (existing)
    return { state, period: periodInfo(existing), status: 'existing' };
  checkRevision(writer, state.revision);
  if (state.periods.some(p => p.id === id))
    throw new SeriesError('period-conflict');
  const period = periodInfo({ id, position: target, label });
  const snapshot = {
    ...period,
    rowIds: source.rows.map(row => row.rowId),
    observations: [],
  };
  const periods = [...state.periods, snapshot].sort(
    (a, b) => a.position - b.position
  );
  return {
    state: {
      ...state,
      revision: state.revision + 1,
      periods,
      receipts: [...state.receipts, receipt],
    },
    period,
    status: 'created',
  };
}

/** Replace at most one observation; a cleared cell retains correction metadata. */
export function correctSeriesCell(
  state: TimeSeries,
  correction: SeriesCorrection,
  writer: SeriesWriter
): TimeSeries {
  const { requestId, periodId, rowId, propertyId } = correction;
  checkId(rowId);
  checkId(propertyId);
  checkWriter(writer, rowId, propertyId);
  requireSeries(state);
  const value = copyValue(correction.value);
  const receipt = {
    actorId: writer.actorId,
    requestId,
    periodId,
    intent: JSON.stringify(['correct', periodId, rowId, propertyId, value]),
  };
  if (replay(state, receipt)) return state;
  checkRevision(writer, state.revision);
  const period = findPeriod(state, periodId);
  if (!period.rowIds.includes(rowId)) throw new SeriesError('row-not-present');
  if (!state.properties.some(p => p.id === propertyId))
    throw new SeriesError('invalid-property');
  const old = period.observations.find(row => row.rowId === rowId);
  const revision = state.revision + 1;
  const values = { ...old?.values, [propertyId]: value };
  if (value === null) delete values[propertyId];
  const edit = { actorId: writer.actorId, at: writer.at, revision };
  const observation: SeriesObservation = {
    rowId,
    values,
    edits: { ...old?.edits, [propertyId]: edit },
  };
  const observations = old
    ? period.observations.map(row => (row === old ? observation : row))
    : [...period.observations, observation];
  return {
    ...state,
    revision,
    receipts: [...state.receipts, receipt],
    periods: state.periods.map(p =>
      p === period ? { ...p, observations } : p
    ),
  };
}

/** A common column becomes temporal only at the selected period.
 * Refuse to lose values for rows which did not yet exist at that time. */
export function changeSeriesTracking(
  state: TimeSeries,
  source: SeriesSource,
  propertyId: string,
  periodId: string,
  writer: SeriesWriter
): TimeSeries {
  checkWriter(writer);
  requireSeries(state);
  checkRevision(writer, state.revision);
  compatible(state, source);
  const period = findPeriod(state, periodId);
  if (state.properties.some(p => p.id === propertyId))
    throw new SeriesError('invalid-property');
  const property = propertyOf(source, propertyId);
  const present = new Set(period.rowIds);
  const observations = new Map(
    period.observations.map(row => [row.rowId, row])
  );
  for (const row of source.rows) {
    const cells = fromRow(row, [propertyId]);
    if (!Object.hasOwn(cells, propertyId)) continue;
    if (!present.has(row.rowId)) throw new SeriesError('row-not-present');
    const old = observations.get(row.rowId);
    observations.set(row.rowId, {
      ...old,
      rowId: row.rowId,
      values: { ...old?.values, ...cells },
    });
  }
  return {
    ...state,
    revision: state.revision + 1,
    properties: [...state.properties, property],
    periods: state.periods.map(p =>
      p === period ? { ...p, observations: [...observations.values()] } : p
    ),
  };
}

export function setSeriesEnabled(
  state: TimeSeries,
  source: SeriesSource,
  enabled: boolean,
  writer: SeriesWriter
): TimeSeries {
  checkWriter(writer);
  requireSeries(state, true);
  checkRevision(writer, state.revision);
  compatible(state, source);
  return enabled === state.enabled
    ? state
    : { ...state, enabled, revision: state.revision + 1 };
}

export function setSeriesStep(
  state: TimeSeries,
  step: SeriesStep,
  writer: SeriesWriter
): TimeSeries {
  checkWriter(writer);
  requireSeries(state);
  checkRevision(writer, state.revision);
  nextSeriesPosition(lastPeriod(state).position, state.axis, step);
  if (step.amount === state.step.amount && step.unit === state.step.unit)
    return state;
  return { ...state, step: { ...step }, revision: state.revision + 1 };
}
