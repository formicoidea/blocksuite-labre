import { DatabaseSeriesCompareGrid } from './compare-grid.js';
import { DatabaseSeriesComparison } from './comparison.js';
import { DatabaseSeriesNewPeriod } from './new-period-panel.js';
import { DatabaseSeriesBar } from './series-bar.js';
import { DatabaseSeriesSettings } from './settings-panel.js';

export function seriesEffects() {
  customElements.define('affine-database-series-bar', DatabaseSeriesBar);
  customElements.define('affine-series-new-period', DatabaseSeriesNewPeriod);
  customElements.define('affine-series-settings', DatabaseSeriesSettings);
  customElements.define('affine-series-comparison', DatabaseSeriesComparison);
  customElements.define(
    'affine-series-compare-grid',
    DatabaseSeriesCompareGrid
  );
}
