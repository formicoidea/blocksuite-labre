import type { ChromeWording } from '@labre/affine-shared/services';

import { DATA_VIEW_TYPE_NUMBER } from '../../translations.js';
import type { ChartType } from './settings-rules.js';
import {
  CHART_TYPE_BAR,
  CHART_TYPE_BOXPLOT,
  CHART_TYPE_CHORD,
  CHART_TYPE_DONUT,
  CHART_TYPE_GRAPH,
  CHART_TYPE_LINE,
  CHART_TYPE_MAP,
  CHART_TYPE_PIE,
  CHART_TYPE_QUADRANT,
  CHART_TYPE_SANKEY,
  CHART_TYPE_SCATTER,
  CHART_TYPE_TREEMAP,
} from './translations.js';

export * from './settings-rules.js';

/** Keyed by the stored `type`, so a new type is a compile error here. */
export const CHART_TYPE_WORDINGS: Record<ChartType, ChromeWording> = {
  // The property type's word: a chart of one number reads the same.
  number: DATA_VIEW_TYPE_NUMBER,
  bar: CHART_TYPE_BAR,
  donut: CHART_TYPE_DONUT,
  line: CHART_TYPE_LINE,
  map: CHART_TYPE_MAP,
  pie: CHART_TYPE_PIE,
  treemap: CHART_TYPE_TREEMAP,
  scatter: CHART_TYPE_SCATTER,
  quadrant: CHART_TYPE_QUADRANT,
  boxplot: CHART_TYPE_BOXPLOT,
  graph: CHART_TYPE_GRAPH,
  chord: CHART_TYPE_CHORD,
  sankey: CHART_TYPE_SANKEY,
};
