import { createIcon } from '../../core/utils/uni-icon.js';
import type { DataViewUILogicBaseConstructor } from '../../core/view/data-view-base.js';
import { chartIconComponent } from './chart-icons.js';
import { ChartViewUILogic } from './chart-view.js';
import { type ChartViewData, chartViewModel } from './define.js';

// One UI for both: the bar wraps, the chart resizes with its box.
export const chartViewMeta = chartViewModel.createMeta({
  icon: createIcon('ChartPanelIcon'),
  // A tab shows the stored type, and follows it as the settings change.
  viewIcon: data => chartIconComponent((data as ChartViewData).chart),
  pcLogic: () => ChartViewUILogic as unknown as DataViewUILogicBaseConstructor,
  mobileLogic: () =>
    ChartViewUILogic as unknown as DataViewUILogicBaseConstructor,
});
