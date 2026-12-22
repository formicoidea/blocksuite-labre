import { timelessDay } from '@labre/affine-shared/utils';
import type { ReadonlySignal } from '@preact/signals-core';

import { cellStatusOf } from '../data-source/hydration.js';
import { t } from '../logical/type-presets.js';
import { isCurrentView } from '../statistics/current-view.js';
import { viewCalculationStatus } from '../statistics/view-status.js';
import type { SingleView } from '../view-manager/single-view.js';
import { calculateCompleteChart } from './calculate.js';
import { mapInputs } from './map-groups.js';
import { incompatibleThreshold, parseChartQuery } from './query.js';
import type {
  ChartPoint,
  ChartQuery,
  ChartReadings,
  ChartResult,
  ChartRows,
  MapGeography,
} from './types.js';

function dependencies(query: ChartQuery): string[] {
  if (query.type === 'map') {
    const ids = [query.latitudeId, query.longitudeId];
    const { categoryId, weightId } = mapInputs(query.mapDisplay);
    if (categoryId) ids.push(categoryId);
    if (weightId) ids.push(weightId);
    return ids;
  }
  if (query.type === 'scatter' || query.type === 'quadrant')
    return [query.xId, query.yId];
  if (query.type === 'graph' || query.type === 'chord')
    return [query.relationId];
  if (query.type === 'boxplot') return [query.groupBy, query.propertyId];
  const ids =
    query.measure.operation === 'count-all' ? [] : [query.measure.propertyId];
  if ('groupBy' in query) ids.push(query.groupBy);
  if (query.type === 'treemap' && query.subGroupBy) ids.push(query.subGroupBy);
  if (query.type === 'sankey') {
    if ('stageId' in query) ids.push(query.stageId);
    else ids.push(query.fromId, query.toId);
  }
  if (query.type === 'line' && query.axis.kind === 'date')
    ids.push(query.axis.propertyId);
  return ids;
}

type ReadyRows = Extract<ChartRows, { status: 'ready' }>;
type Target = { id: string; title: string };

// The read-only subset of the block's RelationHost (ADR 0062). The engine
// cannot import the block, which itself imports this package.
type RelationSource = {
  relationHost?: {
    currentSourceId?: string;
    sources$: ReadonlySignal<readonly Target[]>;
    rows$(sourceId: string): ReadonlySignal<readonly Target[] | undefined>;
  };
};

function readableRelations(
  view: SingleView,
  relationId: string,
  rowIds: readonly string[],
  sourceId: string | undefined
):
  | Pick<ReadyRows, 'relations'>
  | { status: 'loading' | 'unavailable' | 'error' }
  | { status: 'invalid'; reason: 'incompatible-property' } {
  const column = view.propertyGetOrCreate(relationId);
  if (column.type$.value !== 'relation')
    return { status: 'invalid', reason: 'incompatible-property' };
  const source = view.manager.dataSource;
  const { relationHost: host } = source as RelationSource;
  const data = column.data$.value as {
    sourceId?: unknown;
    reverseOf?: { sourceId?: unknown };
  };
  const target = data?.sourceId ?? data?.reverseOf?.sourceId;
  if (!host || typeof target !== 'string' || !target)
    return { status: 'unavailable' };
  let local: boolean;
  let allowed: readonly Target[] | undefined;
  try {
    local = target === host.currentSourceId || target === sourceId;
    if (!local && !host.sources$.value.some(item => item.id === target))
      return { status: 'unavailable' };
    allowed = host.rows$(target).value;
  } catch {
    // A disconnected provider cannot validate its previous list of targets.
    return { status: 'unavailable' };
  }
  if (!allowed) return { status: 'loading' };
  for (const rowId of rowIds) {
    const status = cellStatusOf(source, rowId, relationId);
    if (status === 'pending') return { status: 'loading' };
    if (status === 'error') return { status: 'error' };
  }

  // Intersect a self-relation with the displayed membership too. A filtered
  // row cannot reappear as somebody else's neighbour or affect its degree.
  const visible = local ? new Set(rowIds) : undefined;
  const targets = new Map(
    allowed
      .filter(row => !visible || visible.has(row.id))
      .map(row => [row.id, row])
  );
  return {
    relations(rowId) {
      // The relation column's JSON is an array of ids. Never use stringValue:
      // it falls back to the raw id when a title is unavailable.
      const links: unknown = column.cellGetOrCreate(rowId).jsonValue$.value;
      if (!Array.isArray(links)) return [];
      return links.flatMap((id: unknown) => {
        const row = typeof id === 'string' ? targets.get(id) : undefined;
        return row ? [{ id: row.id, title: safeTitle(row.title, row.id) }] : [];
      });
    },
  };
}

function safeTitle(value: unknown, id: string): string {
  return typeof value === 'string' && value.trim() !== id ? value : '';
}

/**
 * Call in a computed signal. The host resolves the entire authorized source,
 * including derived cells, before the table filters or groups it. Reading
 * rows$ (not a rendered page) keeps membership and drill-down in sync.
 */
export function calculateChart(
  view: SingleView,
  query: ChartQuery,
  readings?: ChartReadings,
  geography?: MapGeography
): ChartResult {
  const config = parseChartQuery(query);
  if (!config)
    return {
      status: 'invalid',
      reason: incompatibleThreshold(query) ? 'threshold' : 'configuration',
    };
  if (!isCurrentView(view, config)) return { status: 'unavailable' };
  const inputs = dependencies(config);
  const status = viewCalculationStatus(view, inputs);
  if (status !== 'ready')
    return status === 'invalid'
      ? { status, reason: 'incompatible-property' }
      : { status };
  if (view.shownAsFallback$.value)
    return { status: 'invalid', reason: 'configuration' };
  const source = view.manager.dataSource;
  // The table materializes each row's cells while evaluating a filter.
  // Check map dependencies before that projection can touch a pending cell.
  if (config.type === 'map' && source.cellStatus) {
    for (const rowId of source.rows$.value) {
      for (const id of inputs) {
        const state = cellStatusOf(source, rowId, id);
        if (state === 'pending') return { status: 'loading' };
        if (state === 'error') return { status: 'error' };
      }
    }
  }
  const rowIds = view.rows$.value.map(row => row.rowId);
  const links =
    'relationId' in config
      ? readableRelations(view, config.relationId, rowIds, config.sourceId)
      : {};
  if ('status' in links) return links;
  const title =
    'relationId' in config || 'xId' in config
      ? view.propertiesRaw$.value.find(
          property => property.type$.value === 'title'
        )
      : undefined;
  const rows: ChartRows = {
    status: 'ready',
    rowIds,
    ...links,
    title: rowId =>
      safeTitle(title?.cellGetOrCreate(rowId).jsonValue$.value, rowId),
    kind: id => {
      const column = view.propertyGetOrCreate(id);
      if (column.type$.value === 'relation') return 'relation';
      const type = column.dataType$.value;
      if (type) {
        if (t.number.is(type)) return 'number';
        if (t.tag.is(type)) return 'tag';
        if (t.boolean.is(type)) return 'boolean';
        if (t.date.is(type)) return 'date';
      }
      return;
    },
    cell: (rowId, id) => {
      const column = view.propertyGetOrCreate(id);
      const value = column.cellGetOrCreate(rowId).jsonValue$.value;
      const type = column.dataType$.value;
      // The chart cuts its periods in its own zone, not in the reader's.
      return typeof value === 'number' && type && t.date.is(type)
        ? (timelessDay(value) ?? value)
        : value;
    },
    label: (id, tag) => {
      const type = view.propertyGetOrCreate(id).dataType$.value;
      if (!type || !t.tag.is(type)) return;
      return type.data?.find(option => option.id === tag)?.value;
    },
  };
  return calculateCompleteChart(rows, config, readings, geography);
}

/** Re-evaluate the live view on activation, after a reorder or permission change. */
export function resolveChartPoint(
  view: SingleView,
  query: ChartQuery,
  key: string,
  readings?: ChartReadings,
  geography?: MapGeography
): ChartPoint | undefined {
  const result = calculateChart(view, query, readings, geography);
  if (result.status !== 'ready') return;
  return result.points.find(
    point => point.key === key && point.rowIds.length > 0
  );
}
