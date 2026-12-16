import { DataViewHeaderToolsChart } from './chart-tool.js';
import { ChartViewUI } from './chart-view.js';

export function chartEffects() {
  customElements.define('dv-chart-view-ui', ChartViewUI);
  customElements.define(
    'data-view-header-tools-chart',
    DataViewHeaderToolsChart
  );
}
