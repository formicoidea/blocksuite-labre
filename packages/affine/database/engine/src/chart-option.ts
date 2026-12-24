// The ECharts option a chart view draws, from the result of `calculateChartRows`
// (`./calculations`). Pure entry for Node and workers: no Lit, no DOM, no ECharts.
export {
  CHART_MAP_CREDIT,
  CHART_MAP_NAME,
  chartWorldMap,
} from './core/chart/geography/index.js';
export {
  chartPalette,
  thresholdColor,
} from './view-presets/chart/chart-palette.js';
export { mapCategoryLabels } from './view-presets/chart/echarts-map.js';
export {
  CHART_FONT_SIZE,
  type ChartColors,
  chartOption,
  type ChartOptionInput,
} from './view-presets/chart/echarts-option.js';
export { fitMap, homeExtent } from './view-presets/chart/map-viewport.js';
