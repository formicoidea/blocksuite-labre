import {
  CANCEL_LABEL,
  SAVE_LABEL,
} from '@labre/affine-components/translations';
import type { ChromeWording } from '@labre/affine-shared/services';

/**
 * The chart preset's wordings (PRD Dashboard V3 §D and §G). Spread into
 * `DATA_VIEW_WORDINGS`, so the manifest walks them with the engine's own.
 */

export const VIEW_NAME_CHART: ChromeWording = [
  'com.labre.data-view.view.default-name.chart',
  'Chart View',
];

/* ── Types ─────────────────────────────────────────────────────────────── */

export const CHART_CONFIGURE: ChromeWording = [
  'com.labre.data-view.chart.configure',
  'Configure chart',
];
export const CHART_TYPE: ChromeWording = [
  'com.labre.data-view.chart.type',
  'Chart type',
];
export const CHART_TYPE_BAR: ChromeWording = [
  'com.labre.data-view.chart.type.bar',
  'Bars',
];
export const CHART_TYPE_DONUT: ChromeWording = [
  'com.labre.data-view.chart.type.donut',
  'Donut',
];
export const CHART_TYPE_LINE: ChromeWording = [
  'com.labre.data-view.chart.type.line',
  'Line',
];
export const CHART_TYPE_MAP: ChromeWording = [
  'com.labre.data-view.chart.type.map',
  'Point map',
];

export const CHART_TYPE_PIE: ChromeWording = [
  'com.labre.data-view.chart.type.pie',
  'Pie',
];
export const CHART_TYPE_TREEMAP: ChromeWording = [
  'com.labre.data-view.chart.type.treemap',
  'Treemap',
];
export const CHART_TYPE_SCATTER: ChromeWording = [
  'com.labre.data-view.chart.type.scatter',
  'Scatter plot',
];
export const CHART_TYPE_QUADRANT: ChromeWording = [
  'com.labre.data-view.chart.type.quadrant',
  'Quadrant matrix',
];
export const CHART_TYPE_BOXPLOT: ChromeWording = [
  'com.labre.data-view.chart.type.boxplot',
  'Box plot',
];
export const CHART_TYPE_GRAPH: ChromeWording = [
  'com.labre.data-view.chart.type.graph',
  'Network graph',
];
export const CHART_TYPE_CHORD: ChromeWording = [
  'com.labre.data-view.chart.type.chord',
  'Chord diagram',
];
export const CHART_TYPE_SANKEY: ChromeWording = [
  'com.labre.data-view.chart.type.sankey',
  'Sankey flow',
];

/* ── Measure ───────────────────────────────────────────────────────────── */

export const CHART_MEASURE: ChromeWording = [
  'com.labre.data-view.chart.measure',
  'Measure',
];
export const CHART_MEASURE_COUNT: ChromeWording = [
  'com.labre.data-view.chart.measure.count',
  'Count rows',
];
export const CHART_MEASURE_SUM: ChromeWording = [
  'com.labre.data-view.chart.measure.sum',
  'Sum of {{property}}',
];
export const CHART_MEASURE_AVERAGE: ChromeWording = [
  'com.labre.data-view.chart.measure.average',
  'Average of {{property}}',
];
export const CHART_MEASURE_MIN: ChromeWording = [
  'com.labre.data-view.chart.measure.min',
  'Minimum of {{property}}',
];
export const CHART_MEASURE_MAX: ChromeWording = [
  'com.labre.data-view.chart.measure.max',
  'Maximum of {{property}}',
];

/* ── Axes ──────────────────────────────────────────────────────────────── */

export const CHART_X_AXIS: ChromeWording = [
  'com.labre.data-view.chart.x-axis',
  'Date axis',
];
/** The line's axis on a source that keeps successive readings (P2, D5). */
export const CHART_AXIS_READINGS: ChromeWording = [
  'com.labre.data-view.chart.axis.readings',
  'By reading',
];
/** A readings line: the rows' values combined, or one line per row (P3). */
export const CHART_SERIES: ChromeWording = [
  'com.labre.data-view.chart.series',
  'Lines drawn',
];
export const CHART_SERIES_COMBINED: ChromeWording = [
  'com.labre.data-view.chart.series.combined',
  'One combined line',
];
export const CHART_SERIES_PER_ROW: ChromeWording = [
  'com.labre.data-view.chart.series.per-row',
  'One line per row',
];
export const CHART_PERIOD_DAY: ChromeWording = [
  'com.labre.data-view.chart.period.day',
  'By day',
];
export const CHART_PERIOD_WEEK: ChromeWording = [
  'com.labre.data-view.chart.period.week',
  'By week',
];
export const CHART_PERIOD_MONTH: ChromeWording = [
  'com.labre.data-view.chart.period.month',
  'By month',
];
export const CHART_LATITUDE: ChromeWording = [
  'com.labre.data-view.chart.latitude',
  'Latitude',
];
export const CHART_LONGITUDE: ChromeWording = [
  'com.labre.data-view.chart.longitude',
  'Longitude',
];
export const CHART_MAP_HINT: ChromeWording = [
  'com.labre.data-view.chart.map-hint',
  'WGS 84 decimal degrees. Latitude from −90 to 90, longitude from −180 to 180. No coordinates are sent to an external map service.',
];
/** A map's credit line: `credit` is the outline's source, a proper name. */
export const CHART_MAP_NAVIGATION: ChromeWording = [
  'com.labre.data-view.chart.map-navigation',
  'Map navigation',
];
export const CHART_MAP_ZOOM_IN: ChromeWording = [
  'com.labre.data-view.chart.map-zoom-in',
  'Zoom in on the map',
];
export const CHART_MAP_ZOOM_OUT: ChromeWording = [
  'com.labre.data-view.chart.map-zoom-out',
  'Zoom out of the map',
];
export const CHART_MAP_RECENTER: ChromeWording = [
  'com.labre.data-view.chart.map-recenter',
  'Recenter map',
];
export const CHART_SWAP_COORDINATES: ChromeWording = [
  'com.labre.data-view.chart.swap-coordinates',
  'Swap latitude and longitude',
];
export const CHART_MAP_CREDIT: ChromeWording = [
  'com.labre.data-view.chart.map-credit',
  'Basemap: {{credit}}',
];
export const CHART_SUB_GROUP_BY: ChromeWording = [
  'com.labre.data-view.chart.sub-group-by',
  'Then group by',
];
export const CHART_NONE: ChromeWording = [
  'com.labre.data-view.chart.none',
  'None',
];
export const CHART_X: ChromeWording = [
  'com.labre.data-view.chart.x',
  'Horizontal axis',
];
export const CHART_Y: ChromeWording = [
  'com.labre.data-view.chart.y',
  'Vertical axis',
];
export const CHART_SWAP_AXES: ChromeWording = [
  'com.labre.data-view.chart.swap-axes',
  'Swap axes',
];
export const CHART_DISTRIBUTION: ChromeWording = [
  'com.labre.data-view.chart.distribution',
  'Distribution of',
];
export const CHART_RELATION: ChromeWording = [
  'com.labre.data-view.chart.relation',
  'Linked through',
];
export const CHART_FLOW: ChromeWording = [
  'com.labre.data-view.chart.flow',
  'Flow',
];
export const CHART_FLOW_BETWEEN: ChromeWording = [
  'com.labre.data-view.chart.flow.between',
  'Between two properties',
];
export const CHART_FLOW_STAGES: ChromeWording = [
  'com.labre.data-view.chart.flow.stages',
  'Changes between readings',
];
export const CHART_FLOW_FROM: ChromeWording = [
  'com.labre.data-view.chart.flow.from',
  'From',
];
export const CHART_FLOW_TO: ChromeWording = [
  'com.labre.data-view.chart.flow.to',
  'To',
];
export const CHART_FLOW_STAGE: ChromeWording = [
  'com.labre.data-view.chart.flow.stage',
  'Stage',
];
export const CHART_SWAP_FLOW: ChromeWording = [
  'com.labre.data-view.chart.swap-flow',
  'Swap from and to',
];
export const CHART_NOT_SET: ChromeWording = [
  'com.labre.data-view.chart.not-set',
  'Choose…',
];

/* ── Options ───────────────────────────────────────────────────────────── */

export const CHART_OPTIONS: ChromeWording = [
  'com.labre.data-view.chart.options',
  'Chart display',
];
export const CHART_SORT_SOURCE: ChromeWording = [
  'com.labre.data-view.chart.sort.source',
  'Source order',
];
export const CHART_SORT_ASCENDING: ChromeWording = [
  'com.labre.data-view.chart.sort.ascending',
  'Smallest first',
];
export const CHART_SORT_DESCENDING: ChromeWording = [
  'com.labre.data-view.chart.sort.descending',
  'Largest first',
];
export const CHART_ORIENTATION_VERTICAL: ChromeWording = [
  'com.labre.data-view.chart.orientation.vertical',
  'Vertical bars',
];
export const CHART_ORIENTATION_HORIZONTAL: ChromeWording = [
  'com.labre.data-view.chart.orientation.horizontal',
  'Horizontal bars',
];
export const CHART_LABELS: ChromeWording = [
  'com.labre.data-view.chart.labels',
  'Value labels',
];
/** A chord's direction: an arrow where each ribbon reaches its target. */
export const CHART_ARROWS: ChromeWording = [
  'com.labre.data-view.chart.arrows',
  'Direction arrows',
];
export const CHART_LEGEND: ChromeWording = [
  'com.labre.data-view.chart.legend',
  'Show legend',
];
export const CHART_ACCENT: ChromeWording = [
  'com.labre.data-view.chart.accent',
  'Accent',
];
export const CHART_THRESHOLD: ChromeWording = [
  'com.labre.data-view.chart.threshold',
  'Threshold',
];
export const CHART_THRESHOLD_VALUE: ChromeWording = [
  'com.labre.data-view.chart.threshold.value',
  'Threshold value',
];
export const CHART_THRESHOLD_LABEL: ChromeWording = [
  'com.labre.data-view.chart.threshold.label',
  'Label',
];
/** The shared verbs, listed by `@labre/affine-components`, not here. */
export const CHART_THRESHOLD_SAVE = SAVE_LABEL;
export const CHART_THRESHOLD_CANCEL = CANCEL_LABEL;
/** The decimal comma is accepted too: the example stays neutral. */
export const CHART_THRESHOLD_INVALID: ChromeWording = [
  'com.labre.data-view.chart.threshold.invalid',
  'Enter a number, such as 12.5 or -3. Leave it empty to remove the threshold.',
];
export const CHART_THRESHOLD_REMOVE: ChromeWording = [
  'com.labre.data-view.chart.threshold.remove',
  'Remove threshold',
];
export const CHART_THRESHOLD_DROPPED: ChromeWording = [
  'com.labre.data-view.chart.threshold.dropped',
  'The threshold was removed: this chart type has no numeric axis.',
];

/* ── Help ──────────────────────────────────────────────────────────────── */

export const CHART_HELP: ChromeWording = [
  'com.labre.data-view.chart.help',
  'How is this calculated?',
];
export const CHART_HELP_BODY: ChromeWording = [
  'com.labre.data-view.chart.help.body',
  'Every row you can read in the source is taken, then this view’s filters, then the grouping and the measure. Scrolling and paging never change the result. Empty values are ignored by sums and averages, zeros are kept. A count of no rows is 0, an average of no values is empty. Multi-select properties cannot group, to avoid counting a row twice.',
];

/* ── Reading the chart ─────────────────────────────────────────────────── */

export const CHART_SHOW_DATA: ChromeWording = [
  'com.labre.data-view.chart.show-data',
  'Show data',
];
export const CHART_HIDE_DATA: ChromeWording = [
  'com.labre.data-view.chart.hide-data',
  'Hide data',
];
export const CHART_TABLE_CATEGORY: ChromeWording = [
  'com.labre.data-view.chart.table.category',
  'Category',
];
/** The data table's column of a line per row: each row's line. */
export const CHART_TABLE_SERIES = CHART_TYPE_LINE;
export const CHART_TABLE_VALUE: ChromeWording = [
  'com.labre.data-view.chart.table.value',
  'Value',
];
export const CHART_TABLE_ROWS: ChromeWording = [
  'com.labre.data-view.chart.table.rows',
  'Rows',
];
export const CHART_TABLE_MISSING: ChromeWording = [
  'com.labre.data-view.chart.table.missing',
  'Empty values',
];
export const CHART_OPEN_ROW: ChromeWording = [
  'com.labre.data-view.chart.open-row',
  'Open row',
];
export const CHART_OPEN_ROWS: ChromeWording = [
  'com.labre.data-view.chart.open-rows',
  'Open {{count}} rows',
];
export const CHART_ROWS_OF: ChromeWording = [
  'com.labre.data-view.chart.rows-of',
  '{{count}} rows in {{label}}',
];
export const CHART_SHOW_MORE: ChromeWording = [
  'com.labre.data-view.chart.show-more',
  'Show more rows',
];
export const CHART_CLOSE_ROWS: ChromeWording = [
  'com.labre.data-view.chart.close-rows',
  'Close',
];
export const CHART_NO_VALUE: ChromeWording = [
  'com.labre.data-view.chart.no-value',
  'No value',
];
export const CHART_YES: ChromeWording = [
  'com.labre.data-view.chart.yes',
  'Yes',
];
export const CHART_NO: ChromeWording = ['com.labre.data-view.chart.no', 'No'];
export const CHART_UNTITLED: ChromeWording = [
  'com.labre.data-view.chart.untitled',
  'Untitled',
];
export const CHART_SINGLE_POINT_SUMMARY: ChromeWording = [
  'com.labre.data-view.chart.single-point-summary',
  '{{type}} chart, 1 point. Press Enter to open its rows.',
];
export const CHART_SUMMARY: ChromeWording = [
  'com.labre.data-view.chart.summary',
  '{{type}} chart, {{count}} points. Use the arrow keys to move between points, Enter to open their rows.',
];
export const CHART_SPLIT_SUMMARY: ChromeWording = [
  'com.labre.data-view.chart.split-summary',
  '{{type}} chart, one line per row, {{series}} lines, {{count}} points. Use the arrow keys to move between points, Enter to open the row.',
];
/** A second row of the same title, numbered so two lines never share a name. */
export const CHART_SERIES_TWIN: ChromeWording = [
  'com.labre.data-view.chart.series-twin',
  '{{title}} ({{count}})',
];
/** One row's point on a line per row: `series` is the row's title. */
export const CHART_SERIES_POINT: ChromeWording = [
  'com.labre.data-view.chart.series-point',
  '{{series}}, {{label}}: {{value}}',
];
export const CHART_SINGLE_ROW_POINT: ChromeWording = [
  'com.labre.data-view.chart.single-row-point',
  '{{label}}: {{value}}, 1 row',
];
export const CHART_POINT: ChromeWording = [
  'com.labre.data-view.chart.point',
  '{{label}}: {{value}}, {{count}} rows',
];
export const CHART_UNNAMED_THRESHOLD: ChromeWording = [
  'com.labre.data-view.chart.unnamed-threshold',
  'Threshold: {{value}}',
];
export const CHART_THRESHOLD_ROW: ChromeWording = [
  'com.labre.data-view.chart.threshold-row',
  'Threshold {{label}}: {{value}}',
];
export const CHART_ONE_ROW: ChromeWording = [
  'com.labre.data-view.chart.one-row',
  '1 row',
];
export const CHART_ROWS_COUNT: ChromeWording = [
  'com.labre.data-view.chart.rows-count',
  '{{count}} rows',
];

/* ── States (D4) ───────────────────────────────────────────────────────── */

export const CHART_STATE_LOADING: ChromeWording = [
  'com.labre.data-view.chart.state.loading',
  'Reading every row of the source…',
];
export const CHART_STATE_EMPTY: ChromeWording = [
  'com.labre.data-view.chart.state.empty',
  'No row matches this view.',
];
export const CHART_STATE_INCOMPLETE: ChromeWording = [
  'com.labre.data-view.chart.state.incomplete',
  'Some rows could not be read yet. No result is shown until every row is.',
];
export const CHART_STATE_UNAVAILABLE: ChromeWording = [
  'com.labre.data-view.chart.state.unavailable',
  'This source is not available to you.',
];
export const CHART_STATE_ERROR: ChromeWording = [
  'com.labre.data-view.chart.state.error',
  'The chart could not be calculated.',
];
export const CHART_RETRY: ChromeWording = [
  'com.labre.data-view.chart.retry',
  'Try again',
];
export const CHART_STATE_CONFIGURATION: ChromeWording = [
  'com.labre.data-view.chart.state.configuration',
  'This chart needs to be configured again: a property it uses changed or disappeared.',
];
export const CHART_STATE_DONUT: ChromeWording = [
  'com.labre.data-view.chart.state.donut',
  'A donut needs values of zero or more with a positive total.',
];
export const CHART_USE_BARS: ChromeWording = [
  'com.labre.data-view.chart.use-bars',
  'Show as bars',
];
export const CHART_STATE_TOO_MANY: ChromeWording = [
  'com.labre.data-view.chart.state.too-many',
  'Too many groups to draw. Group by a broader property; the total is unchanged.',
];
export const CHART_STATE_RENDER: ChromeWording = [
  'com.labre.data-view.chart.state.render',
  'The chart could not be drawn. The data table below holds the same result.',
];
export const CHART_EXCLUDED: ChromeWording = [
  'com.labre.data-view.chart.excluded',
  '{{count}} rows not drawn',
];
export const CHART_EXCLUDED_MISSING_DATE: ChromeWording = [
  'com.labre.data-view.chart.excluded.missing-date',
  'No date',
];
export const CHART_EXCLUDED_INVALID_DATE: ChromeWording = [
  'com.labre.data-view.chart.excluded.invalid-date',
  'Unreadable date',
];
export const CHART_EXCLUDED_MISSING_LATITUDE: ChromeWording = [
  'com.labre.data-view.chart.excluded.missing-latitude',
  'No latitude',
];
export const CHART_EXCLUDED_INVALID_LATITUDE: ChromeWording = [
  'com.labre.data-view.chart.excluded.invalid-latitude',
  'Latitude outside −90 to 90',
];
export const CHART_EXCLUDED_MISSING_LONGITUDE: ChromeWording = [
  'com.labre.data-view.chart.excluded.missing-longitude',
  'No longitude',
];
export const CHART_EXCLUDED_INVALID_LONGITUDE: ChromeWording = [
  'com.labre.data-view.chart.excluded.invalid-longitude',
  'Longitude outside −180 to 180',
];

export const CHART_VIEW_WORDINGS: readonly ChromeWording[] = [
  VIEW_NAME_CHART,
  CHART_CONFIGURE,
  CHART_TYPE,
  CHART_TYPE_BAR,
  CHART_TYPE_DONUT,
  CHART_TYPE_LINE,
  CHART_TYPE_MAP,
  CHART_TYPE_PIE,
  CHART_TYPE_TREEMAP,
  CHART_TYPE_SCATTER,
  CHART_TYPE_QUADRANT,
  CHART_TYPE_BOXPLOT,
  CHART_TYPE_GRAPH,
  CHART_TYPE_CHORD,
  CHART_TYPE_SANKEY,
  CHART_MEASURE,
  CHART_MEASURE_COUNT,
  CHART_MEASURE_SUM,
  CHART_MEASURE_AVERAGE,
  CHART_MEASURE_MIN,
  CHART_MEASURE_MAX,
  CHART_X_AXIS,
  CHART_AXIS_READINGS,
  CHART_SERIES,
  CHART_SERIES_COMBINED,
  CHART_SERIES_PER_ROW,
  CHART_PERIOD_DAY,
  CHART_PERIOD_WEEK,
  CHART_PERIOD_MONTH,
  CHART_LATITUDE,
  CHART_LONGITUDE,
  CHART_MAP_HINT,
  CHART_MAP_CREDIT,
  CHART_MAP_NAVIGATION,
  CHART_MAP_ZOOM_IN,
  CHART_MAP_ZOOM_OUT,
  CHART_MAP_RECENTER,
  CHART_SWAP_COORDINATES,
  CHART_SUB_GROUP_BY,
  CHART_NONE,
  CHART_X,
  CHART_Y,
  CHART_SWAP_AXES,
  CHART_DISTRIBUTION,
  CHART_RELATION,
  CHART_FLOW,
  CHART_FLOW_BETWEEN,
  CHART_FLOW_STAGES,
  CHART_FLOW_FROM,
  CHART_FLOW_TO,
  CHART_FLOW_STAGE,
  CHART_SWAP_FLOW,
  CHART_NOT_SET,
  CHART_OPTIONS,
  CHART_SORT_SOURCE,
  CHART_SORT_ASCENDING,
  CHART_SORT_DESCENDING,
  CHART_ORIENTATION_VERTICAL,
  CHART_ORIENTATION_HORIZONTAL,
  CHART_LABELS,
  CHART_ARROWS,
  CHART_LEGEND,
  CHART_ACCENT,
  CHART_THRESHOLD,
  CHART_THRESHOLD_VALUE,
  CHART_THRESHOLD_LABEL,
  CHART_THRESHOLD_INVALID,
  CHART_THRESHOLD_REMOVE,
  CHART_THRESHOLD_DROPPED,
  CHART_HELP,
  CHART_HELP_BODY,
  CHART_SHOW_DATA,
  CHART_HIDE_DATA,
  CHART_TABLE_CATEGORY,
  CHART_TABLE_VALUE,
  CHART_TABLE_ROWS,
  CHART_TABLE_MISSING,
  CHART_OPEN_ROW,
  CHART_OPEN_ROWS,
  CHART_ROWS_OF,
  CHART_SHOW_MORE,
  CHART_CLOSE_ROWS,
  CHART_NO_VALUE,
  CHART_YES,
  CHART_NO,
  CHART_UNTITLED,
  CHART_SINGLE_POINT_SUMMARY,
  CHART_SUMMARY,
  CHART_SPLIT_SUMMARY,
  CHART_SERIES_TWIN,
  CHART_SERIES_POINT,
  CHART_SINGLE_ROW_POINT,
  CHART_POINT,
  CHART_UNNAMED_THRESHOLD,
  CHART_THRESHOLD_ROW,
  CHART_ONE_ROW,
  CHART_ROWS_COUNT,
  CHART_STATE_LOADING,
  CHART_STATE_EMPTY,
  CHART_STATE_INCOMPLETE,
  CHART_STATE_UNAVAILABLE,
  CHART_STATE_ERROR,
  CHART_RETRY,
  CHART_STATE_CONFIGURATION,
  CHART_STATE_DONUT,
  CHART_USE_BARS,
  CHART_STATE_TOO_MANY,
  CHART_STATE_RENDER,
  CHART_EXCLUDED,
  CHART_EXCLUDED_MISSING_DATE,
  CHART_EXCLUDED_INVALID_DATE,
  CHART_EXCLUDED_MISSING_LATITUDE,
  CHART_EXCLUDED_INVALID_LATITUDE,
  CHART_EXCLUDED_MISSING_LONGITUDE,
  CHART_EXCLUDED_INVALID_LONGITUDE,
];
