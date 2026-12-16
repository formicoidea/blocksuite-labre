import { SeriesError } from '../time-series/errors.js';
import { listSeriesPeriods, readSeriesSnapshot } from '../time-series/read.js';
import type {
  SeriesReader,
  SeriesRow,
  TimeSeries,
} from '../time-series/types.js';
import type { ChartReadings } from './types.js';

/**
 * Bind a P2 snapshot inside the current calculation. Keep only the active
 * period indexed, and check row and property rights again before reading a
 * value. A stale membership invalidates the whole result, including row ids.
 */
export function chartReadingsFor(
  state: TimeSeries,
  reader: SeriesReader
): ChartReadings {
  if (state.version !== 1 || !state.enabled) return { status: 'unavailable' };
  const byId = new Map(state.periods.map(p => [p.id, p]));
  const properties = new Set(state.properties.map(p => p.id));
  let active: string | undefined;
  let index = new Map<string, SeriesRow>();
  const cell = (id: string, rowId: string, propertyId?: string) => {
    if (
      !reader.canRead(rowId) ||
      (propertyId !== undefined && !reader.canRead(rowId, propertyId))
    )
      throw new SeriesError('unavailable');
    if (propertyId !== undefined && !properties.has(propertyId))
      throw new SeriesError('invalid-property');
    if (active !== id) {
      const period = byId.get(id);
      if (!period) throw new SeriesError('period-not-found');
      const rows = readSeriesSnapshot(period, reader);
      index = new Map(rows.map(row => [row.rowId, row]));
      active = id;
    }
    const row = index.get(rowId);
    if (!row) return;
    if (propertyId === undefined || !Object.hasOwn(row.values, propertyId))
      return null;
    return row.values[propertyId] ?? null;
  };
  return {
    status: 'ready',
    axis: state.axis,
    revision: state.revision,
    sourceId: state.sourceId,
    periods: listSeriesPeriods(state),
    temporalPropertyIds: [...properties],
    category: (id, rowId, propertyId) => {
      const value = cell(id, rowId, propertyId);
      if (
        value != null &&
        typeof value !== 'string' &&
        typeof value !== 'boolean'
      )
        throw new SeriesError('invalid-value');
      return value;
    },
    value: (id, rowId, propertyId) => {
      const value = cell(id, rowId, propertyId);
      if (value != null && typeof value !== 'number')
        throw new SeriesError('invalid-value');
      return value;
    },
  };
}
