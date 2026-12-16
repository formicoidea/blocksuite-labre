import { t } from '../logical/type-presets.js';
import { isCurrentView } from '../statistics/current-view.js';
import { viewCalculationStatus } from '../statistics/view-status.js';
import type { SingleView } from '../view-manager/single-view.js';
import { calculateCompleteChart } from './calculate.js';
import { incompatibleThreshold, parseChartQuery } from './query.js';
import type {
  ChartPoint,
  ChartQuery,
  ChartReadings,
  ChartResult,
  ChartRows,
} from './types.js';

function dependencies(query: ChartQuery): string[] {
  if (query.type === 'map') return [query.latitudeId, query.longitudeId];
  const ids =
    query.measure.operation === 'count-all' ? [] : [query.measure.propertyId];
  if (query.type === 'donut' || query.type === 'bar') ids.push(query.groupBy);
  if (query.type === 'line' && query.axis.kind === 'date')
    ids.push(query.axis.propertyId);
  return ids;
}

/**
 * Call in a computed signal. The host resolves the entire authorized source,
 * including derived cells, before the table filters or groups it. Reading
 * rows$ (not a rendered page) keeps membership and drill-down in sync.
 */
export function calculateChart(
  view: SingleView,
  query: ChartQuery,
  readings?: ChartReadings
): ChartResult {
  const config = parseChartQuery(query);
  if (!config)
    return {
      status: 'invalid',
      reason: incompatibleThreshold(query) ? 'threshold' : 'configuration',
    };
  if (!isCurrentView(view, config)) return { status: 'unavailable' };
  const status = viewCalculationStatus(view, dependencies(config));
  if (status !== 'ready')
    return status === 'invalid'
      ? { status, reason: 'incompatible-property' }
      : { status };
  if (view.shownAsFallback$.value)
    return { status: 'invalid', reason: 'configuration' };
  const rows: ChartRows = {
    status: 'ready',
    rowIds: view.rows$.value.map(row => row.rowId),
    kind: id => {
      const type = view.propertyGetOrCreate(id).dataType$.value;
      if (type) {
        if (t.number.is(type)) return 'number';
        if (t.tag.is(type)) return 'tag';
        if (t.boolean.is(type)) return 'boolean';
        if (t.date.is(type)) return 'date';
      }
      return;
    },
    cell: (rowId, id) =>
      view.propertyGetOrCreate(id).cellGetOrCreate(rowId).jsonValue$.value,
    label: (id, tag) => {
      const type = view.propertyGetOrCreate(id).dataType$.value;
      if (!type || !t.tag.is(type)) return;
      return type.data?.find(option => option.id === tag)?.value;
    },
  };
  return calculateCompleteChart(rows, config, readings);
}

/** Re-evaluate the live view on activation, after a reorder or permission change. */
export function resolveChartPoint(
  view: SingleView,
  query: ChartQuery,
  key: string,
  readings?: ChartReadings
): ChartPoint | undefined {
  const result = calculateChart(view, query, readings);
  if (result.status !== 'ready') return;
  return result.points.find(
    point => point.key === key && point.rowIds.length > 0
  );
}
