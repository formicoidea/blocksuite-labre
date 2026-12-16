import type { ChromeWording } from '@labre/affine-shared/services';

/**
 * The text equivalent of the charts past bars, donut, line and map: table
 * columns, announced points, help and validation. Every name shown is a
 * title or a label, never an id.
 */

/* ── Table ─────────────────────────────────────────────────────────────── */

/** A point that is one row (scatter, quadrant). */
export const CHART_TABLE_ROW: ChromeWording = [
  'com.labre.data-view.chart.table.row',
  'Row title',
];
/** A treemap's outer group. */
export const CHART_TABLE_PARENT: ChromeWording = [
  'com.labre.data-view.chart.table.parent',
  'Group',
];
export const CHART_TABLE_LOWER_WHISKER: ChromeWording = [
  'com.labre.data-view.chart.table.lower-whisker',
  'Lower whisker',
];
export const CHART_TABLE_FIRST_QUARTILE: ChromeWording = [
  'com.labre.data-view.chart.table.first-quartile',
  'First quartile',
];
export const CHART_TABLE_THIRD_QUARTILE: ChromeWording = [
  'com.labre.data-view.chart.table.third-quartile',
  'Third quartile',
];
export const CHART_TABLE_UPPER_WHISKER: ChromeWording = [
  'com.labre.data-view.chart.table.upper-whisker',
  'Upper whisker',
];
export const CHART_TABLE_OUTLIERS: ChromeWording = [
  'com.labre.data-view.chart.table.outliers',
  'Outliers',
];
/** One outlier in the table: `title` is its row's title. */
export const CHART_OUTLIER: ChromeWording = [
  'com.labre.data-view.chart.outlier',
  '{{title}} ({{value}})',
];

/* ── Labels and announced points ───────────────────────────────────────── */

/** A treemap cell under its group. */
export const CHART_NESTED_LABEL: ChromeWording = [
  'com.labre.data-view.chart.nested-label',
  '{{parent}} › {{label}}',
];
/** A link of a graph, a chord or a flow between stages. */
export const CHART_LINK_LABEL: ChromeWording = [
  'com.labre.data-view.chart.link-label',
  '{{source}} to {{target}}',
];
/** A flow between two properties: `from` and `to` are their names. */
export const CHART_FLOW_LABEL: ChromeWording = [
  'com.labre.data-view.chart.flow-label',
  '{{source}} ({{from}}) to {{target}} ({{to}})',
];
/** `xName` and `yName` are the axes' property names. */
export const CHART_XY_POINT: ChromeWording = [
  'com.labre.data-view.chart.xy-point',
  '{{label}}: {{xName}} {{x}}, {{yName}} {{y}}',
];
export const CHART_BOX_POINT: ChromeWording = [
  'com.labre.data-view.chart.box-point',
  '{{label}}: median {{median}}, quartiles {{q1}} to {{q3}}, whiskers {{low}} to {{high}}, outliers: {{outliers}}',
];

/* ── Help ──────────────────────────────────────────────────────────────── */

export const CHART_HELP_PIE: ChromeWording = [
  'com.labre.data-view.chart.help.pie',
  'Each slice is a group’s share of the total. Shares need a total above zero: a negative value cannot be a slice.',
];
export const CHART_HELP_TREEMAP: ChromeWording = [
  'com.labre.data-view.chart.help.treemap',
  'Each rectangle’s area is a group’s share of the total; with a second grouping, rectangles nest inside their group. Areas need a total above zero: a negative value cannot be drawn.',
];
export const CHART_HELP_XY: ChromeWording = [
  'com.labre.data-view.chart.help.xy',
  'Each point is a row: {{x}} sets its horizontal position, {{y}} its vertical position. A row without both numbers is listed apart, with the excluded rows.',
];
export const CHART_HELP_BOXPLOT: ChromeWording = [
  'com.labre.data-view.chart.help.boxplot',
  'For each group, the box runs from the first to the third quartile of {{property}} and the line inside it marks the median; quartiles are interpolated between values. As in Tukey’s rule, the whiskers reach the furthest values within 1.5 times the box’s length beyond it; values further out are outliers, drawn as separate points.',
];
export const CHART_HELP_GRAPH: ChromeWording = [
  'com.labre.data-view.chart.help.graph',
  'Each node is a row and each link a value of {{relation}}. Only rows you can read are shown.',
];
export const CHART_HELP_CHORD: ChromeWording = [
  'com.labre.data-view.chart.help.chord',
  'Each arc is a row and each ribbon joins two rows linked by {{relation}}. Only rows you can read are shown.',
];
export const CHART_HELP_SANKEY: ChromeWording = [
  'com.labre.data-view.chart.help.sankey',
  'Each flow goes from a category of {{from}} to a category of {{to}}.',
];
export const CHART_HELP_SANKEY_STAGES: ChromeWording = [
  'com.labre.data-view.chart.help.sankey-stages',
  'Each flow follows rows from their {{stage}} in one period to their {{stage}} in the next. Only adjacent periods are joined: a row missing from a period ends its flow there.',
];
export const CHART_HELP_FLOW_COUNT: ChromeWording = [
  'com.labre.data-view.chart.help.flow-count',
  'A flow’s width is the number of rows that follow it.',
];
export const CHART_HELP_FLOW_SUM: ChromeWording = [
  'com.labre.data-view.chart.help.flow-sum',
  'A flow’s width is the sum of {{property}} over the rows that follow it.',
];
export const CHART_HELP_STAGES_SUM: ChromeWording = [
  'com.labre.data-view.chart.help.stages-sum',
  'A flow’s width is the sum of {{property}} over the rows that follow it, as read in the arrival period.',
];

/* ── Validation ────────────────────────────────────────────────────────── */

export const CHART_STATE_POSITIVE_TOTAL: ChromeWording = [
  'com.labre.data-view.chart.state.positive-total',
  'This chart draws shares of a total, and the total here is zero or below. Show it as bars to read negative values.',
];
export const CHART_EXCLUDED_INVALID_VALUE: ChromeWording = [
  'com.labre.data-view.chart.excluded.invalid-value',
  'Invalid value',
];

export const CHART_DETAIL_WORDINGS: readonly ChromeWording[] = [
  CHART_TABLE_ROW,
  CHART_TABLE_PARENT,
  CHART_TABLE_LOWER_WHISKER,
  CHART_TABLE_FIRST_QUARTILE,
  CHART_TABLE_THIRD_QUARTILE,
  CHART_TABLE_UPPER_WHISKER,
  CHART_TABLE_OUTLIERS,
  CHART_OUTLIER,
  CHART_NESTED_LABEL,
  CHART_LINK_LABEL,
  CHART_FLOW_LABEL,
  CHART_XY_POINT,
  CHART_BOX_POINT,
  CHART_HELP_PIE,
  CHART_HELP_TREEMAP,
  CHART_HELP_XY,
  CHART_HELP_BOXPLOT,
  CHART_HELP_GRAPH,
  CHART_HELP_CHORD,
  CHART_HELP_SANKEY,
  CHART_HELP_SANKEY_STAGES,
  CHART_HELP_FLOW_COUNT,
  CHART_HELP_FLOW_SUM,
  CHART_HELP_STAGES_SUM,
  CHART_STATE_POSITIVE_TOTAL,
  CHART_EXCLUDED_INVALID_VALUE,
];
