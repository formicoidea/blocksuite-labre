import { SeriesError } from './errors.js';
import { seriesMetrics } from './metrics.js';
import {
  findPeriod,
  lastPeriod,
  periodInfo,
  proposeSeriesPeriod,
  requireSeries,
  seriesSchemaChanges,
} from './state.js';
import type {
  SeriesEdit,
  SeriesObservation,
  SeriesPeriod,
  SeriesPoint,
  SeriesReader,
  SeriesRow,
  SeriesSnapshot,
  SeriesSource,
  SeriesValue,
  TimeSeries,
} from './types.js';

export type SeriesSelection = 'previous' | 'next' | 'latest' | { id: string };

/** The current period belongs to the viewer, never the source or a shared view. */
export function selectSeriesPeriod(
  state: TimeSeries,
  currentId: string | undefined,
  selection: SeriesSelection
): SeriesPeriod {
  requireSeries(state);
  if (selection === 'latest') return periodInfo(lastPeriod(state));
  if (typeof selection === 'object')
    return periodInfo(findPeriod(state, selection.id));
  const current =
    currentId == null ? lastPeriod(state) : findPeriod(state, currentId);
  const index = state.periods.indexOf(current);
  return periodInfo(
    state.periods[index + (selection === 'previous' ? -1 : 1)] ?? current
  );
}

export function listSeriesPeriods(state: TimeSeries): readonly SeriesPeriod[] {
  requireSeries(state);
  return state.periods.map(periodInfo);
}

function canReadCell(reader: SeriesReader, rowId: string, propertyId: string) {
  return reader.canRead(rowId) && reader.canRead(rowId, propertyId);
}

function observationValue(
  row: SeriesObservation | undefined,
  propertyId: string
): SeriesValue {
  return row && Object.hasOwn(row.values, propertyId)
    ? (row.values[propertyId] ?? null)
    : null;
}

export type SeriesCell =
  | { status: 'unavailable' | 'absent' }
  | { status: 'empty'; edit?: SeriesEdit }
  | { status: 'value'; value: SeriesValue; edit?: SeriesEdit };

/** Membership is separate from measurement. Do not expose membership to
 * a reader who can no longer read the row or the property. */
export function readSeriesCell(
  state: TimeSeries,
  reader: SeriesReader,
  periodId: string,
  rowId: string,
  propertyId: string
): SeriesCell {
  requireSeries(state);
  if (!canReadCell(reader, rowId, propertyId)) return { status: 'unavailable' };
  if (!state.properties.some(p => p.id === propertyId))
    throw new SeriesError('invalid-property');
  const period = findPeriod(state, periodId);
  if (!period.rowIds.includes(rowId)) return { status: 'absent' };
  const row = period.observations.find(r => r.rowId === rowId);
  const value = observationValue(row, propertyId);
  const edit =
    row?.edits && Object.hasOwn(row.edits, propertyId)
      ? row.edits[propertyId]
      : undefined;
  return value == null
    ? { status: 'empty', edit }
    : { status: 'value', value, edit };
}

export function readSeriesPeriod(
  state: TimeSeries,
  reader: SeriesReader,
  periodId: string
): readonly SeriesRow[] {
  requireSeries(state);
  return readSeriesSnapshot(findPeriod(state, periodId), reader);
}

/** For readers already iterating a checked series, e.g. one chart point
 * per period. Avoid looking up each period again by id. */
export function readSeriesSnapshot(
  period: SeriesSnapshot,
  reader: SeriesReader
): readonly SeriesRow[] {
  const observations = new Map(
    period.observations.map(row => [row.rowId, row])
  );
  const rows: SeriesRow[] = [];
  for (const rowId of period.rowIds) {
    if (!reader.canRead(rowId)) continue;
    const row = observations.get(rowId);
    const values = Object.fromEntries(
      Object.entries(row?.values ?? {}).filter(([id]) =>
        reader.canRead(rowId, id)
      )
    );
    rows.push({ rowId, values });
  }
  return rows;
}

/** Join only current common values and never fall back to yesterday's
 * temporal cell when the selected period is blank. */
export function projectSeriesPeriod(
  state: TimeSeries,
  source: SeriesSource,
  reader: SeriesReader,
  periodId: string
): readonly SeriesRow[] {
  if (seriesSchemaChanges(state, source).length)
    throw new SeriesError('incompatible-schema');
  const current = new Map(source.rows.map(row => [row.rowId, row]));
  const tracked = new Set(state.properties.map(p => p.id));
  const commonIds = source.properties
    .map(p => p.id)
    .filter(id => !tracked.has(id));
  return readSeriesPeriod(state, reader, periodId).flatMap(
    ({ rowId, values }) => {
      const row = current.get(rowId);
      if (!row) return [];
      const common = Object.fromEntries(
        commonIds.flatMap(id =>
          Object.hasOwn(row.values, id) && reader.canRead(rowId, id)
            ? [[id, row.values[id] ?? null]]
            : []
        )
      );
      return [{ rowId, values: { ...common, ...values } }];
    }
  );
}

function numeric(value: SeriesValue): number | null {
  if (value === null) return null;
  if (typeof value !== 'number' || !Number.isFinite(value))
    throw new SeriesError('invalid-value');
  return value;
}

export function seriesPoints(
  state: TimeSeries,
  reader: SeriesReader,
  rowId: string,
  propertyId: string
): readonly SeriesPoint[] {
  requireSeries(state);
  if (!canReadCell(reader, rowId, propertyId)) return [];
  if (!state.properties.some(p => p.id === propertyId))
    throw new SeriesError('invalid-property');
  return state.periods.map(period => ({
    periodId: period.id,
    position: period.position,
    value: numeric(
      observationValue(
        period.observations.find(row => row.rowId === rowId),
        propertyId
      )
    ),
  }));
}

export type SeriesComparison = {
  rowId: string;
  from: number | null;
  to: number | null;
  presentFrom: boolean;
  presentTo: boolean;
  change: number | null;
  relativeChange: number | null;
};

function numericRows(
  period: SeriesSnapshot,
  reader: SeriesReader,
  propertyId: string
) {
  const values = new Map<string, number | null>();
  const observations = new Map(
    period.observations.map(row => [row.rowId, row])
  );
  for (const rowId of period.rowIds) {
    if (!canReadCell(reader, rowId, propertyId)) continue;
    values.set(
      rowId,
      numeric(observationValue(observations.get(rowId), propertyId))
    );
  }
  return values;
}

export function compareSeriesPeriods(
  state: TimeSeries,
  reader: SeriesReader,
  fromId: string,
  toId: string,
  propertyId: string
): readonly SeriesComparison[] {
  requireSeries(state);
  if (!state.properties.some(p => p.id === propertyId))
    throw new SeriesError('invalid-property');
  const left = numericRows(findPeriod(state, fromId), reader, propertyId);
  const right = numericRows(findPeriod(state, toId), reader, propertyId);
  const ids = new Set([...left.keys(), ...right.keys()]);
  return Array.from(ids, rowId => {
    const from = left.get(rowId) ?? null;
    const to = right.get(rowId) ?? null;
    const diff = seriesMetrics([from, to], 1).at(-1);
    return {
      rowId,
      from,
      to,
      presentFrom: left.has(rowId),
      presentTo: right.has(rowId),
      change: diff?.change ?? null,
      relativeChange: diff?.relativeChange ?? null,
    };
  });
}

export function seriesCompleteness(
  state: TimeSeries,
  reader: SeriesReader,
  periodId: string,
  propertyId: string
) {
  requireSeries(state);
  if (!state.properties.some(p => p.id === propertyId))
    throw new SeriesError('invalid-property');
  const period = findPeriod(state, periodId);
  const present = new Set(
    period.rowIds.filter(id => canReadCell(reader, id, propertyId))
  );
  const measured = period.observations.filter(
    row => present.has(row.rowId) && observationValue(row, propertyId) !== null
  ).length;
  return { measured, expected: present.size };
}

/** Counts never refer to a filtered view or to rows the reader cannot see.
 * Works while paused so the host can preview the impact before resuming. */
export function previewTimeSeries(
  state: TimeSeries,
  source: SeriesSource,
  reader: SeriesReader
) {
  const changes = seriesSchemaChanges(state, source);
  const temporal = new Set(state.properties.map(p => p.id));
  return {
    enabled: state.enabled,
    changes,
    periodCount: state.periods.length,
    rowCount: source.rows.filter(r => reader.canRead(r.rowId)).length,
    temporal: [...temporal],
    common: source.properties.map(p => p.id).filter(id => !temporal.has(id)),
    latest: periodInfo(lastPeriod(state)),
    next: state.enabled ? proposeSeriesPeriod(state) : null,
  };
}
