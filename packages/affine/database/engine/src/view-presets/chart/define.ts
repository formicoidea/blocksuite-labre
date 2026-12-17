import type { ViewBasicDataType } from '@labre/affine-model';
import { computed, signal } from '@preact/signals-core';
import { requiresMapGeography } from '../../core/chart/geography/load.js';

import {
  calculateChart,
  type ChartQuery,
  type ChartReadings,
  type ChartResult,
  type MapGeography,
} from '../../core/chart/index.js';
import { viewType } from '../../core/view/data-view.js';
import type { ViewManager } from '../../core/view-manager/view-manager.js';
import {
  FlatSingleView,
  type FlatViewDataType,
  flatViewDefaultData,
} from '../flat/flat-view-manager.js';
import { VIEW_NAME_CHART } from './translations.js';

export const chartViewType = viewType('chart');

type ViewScope = 'viewId' | 'sourceId' | 'databaseId';
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

/**
 * What a chart view stores under `chart`: the engine's query without the
 * view's own scope, which the view supplies when it asks. Business intent
 * only, versioned, never an ECharts option (PRD §6, contract 1).
 */
export type ChartSettings = DistributiveOmit<ChartQuery, ViewScope>;

export type ChartViewData = FlatViewDataType<typeof chartViewType.type> &
  Pick<ViewBasicDataType, 'sourceId' | 'databaseId'> & {
    /** Unknown to an older reader, kept as stored by `dataUpdate`'s spread. */
    chart?: ChartSettings;
  };

const BARS_DRAWN = 100;
/** Past a dozen slices a donut stops reading as parts of a whole. */
const SLICES_DRAWN = 12;
/** The largest series the §6 performance recette measures. */
const POINTS_DRAWN = 10_000;
/** A force layout or a ring of links stops reading, and settling, past this. */
const NODES_DRAWN = 500;
const RENDER_LIMIT: Record<ChartQuery['type'], number | undefined> = {
  number: undefined,
  bar: BARS_DRAWN,
  donut: SLICES_DRAWN,
  line: POINTS_DRAWN,
  map: POINTS_DRAWN,
  pie: SLICES_DRAWN,
  treemap: BARS_DRAWN,
  scatter: POINTS_DRAWN,
  quadrant: POINTS_DRAWN,
  boxplot: BARS_DRAWN,
  sankey: BARS_DRAWN,
  graph: NODES_DRAWN,
  chord: BARS_DRAWN,
};
export const chartRenderLimit = (type: ChartQuery['type']) =>
  RENDER_LIMIT[type];

/**
 * What a host's source may add for time series (P2), read structurally so a
 * source without it changes nothing: no readings axis is offered, a reading
 * point opens its row. `chartReadings` reads a signal, so a correction
 * recomputes the chart at the same revision as the table.
 */
export type ChartReadingsSource = {
  chartReadings?(): ChartReadings | undefined;
  openChartReading?(readingId: string, rowId?: string): void;
};

/** "How many rows?": always computable, whatever the source's schema. */
export const defaultChartSettings = (): ChartSettings => ({
  version: 1,
  type: 'number',
  measure: { operation: 'count-all' },
});

/**
 * The chart preset (Dashboard V3, P3 and P4): the flat views' columns, filter
 * and sort, plus one chart. Rows reach the engine through `rows$`, so the
 * filter applies before any measure and nothing on screen pages the result.
 */
export class ChartSingleView extends FlatSingleView<ChartViewData> {
  override get type(): string {
    return this.data$.value?.mode ?? chartViewType.type;
  }

  readonly settings$ = computed(() => this.data$.value?.chart);

  /** The stored settings scoped to this view, as the engine expects them. */
  readonly query$ = computed(() => {
    const stored = this.data$.value;
    const settings = stored?.chart;
    if (!stored || !settings) return undefined;
    const limit = chartRenderLimit(settings.type);
    return {
      ...(limit === undefined ? {} : { maxGroups: limit }),
      ...settings,
      viewId: this.id,
      sourceId: stored.sourceId,
      databaseId: stored.databaseId,
    } as ChartQuery;
  });

  /** A gesture changes this viewer's breakdown, never the saved view. */
  readonly geography$ = signal<MapGeography | 'failed' | undefined>(undefined);

  /** Recomputed on any data, filter, schema or access change it reads. */
  readonly result$ = computed((): ChartResult => {
    const query = this.query$.value;
    if (!query) return { status: 'invalid', reason: 'configuration' };
    const geography =
      query.type === 'map' && requiresMapGeography(query.mapDisplay)
        ? this.geography$.value
        : undefined;
    if (geography === 'failed') return { status: 'error' };
    if (
      query.type === 'map' &&
      requiresMapGeography(query.mapDisplay) &&
      !geography
    ) {
      return { status: 'loading' };
    }
    return calculateChart(
      this,
      query,
      this.readingsSource.chartReadings?.(),
      geography
    );
  });

  get readingsSource(): ChartReadingsSource {
    return this.manager.dataSource as ChartReadingsSource;
  }

  /** Whether this source keeps successive readings to draw a line over. */
  readonly hasReadings$ = computed(
    () => this.readingsSource.chartReadings?.() !== undefined
  );

  settingsSet(settings: ChartSettings) {
    if (this.readonly$.value) return;
    this.dataUpdate(() => ({ chart: settings }));
  }
}

export const chartViewModel = chartViewType.createModel<ChartViewData>({
  defaultName: VIEW_NAME_CHART[1],
  defaultNameKey: VIEW_NAME_CHART[0],
  dataViewManager: ChartSingleView,
  defaultData: (viewManager: ViewManager) => ({
    ...flatViewDefaultData(viewManager),
    chart: defaultChartSettings(),
  }),
});
