import { createIcon } from '../../core/utils/uni-icon.js';
import type { DataViewUILogicBaseConstructor } from '../../core/view/data-view-base.js';
import { ChartViewUILogic } from './chart-view.js';
import { chartViewModel } from './define.js';

// One UI for both: the bar wraps, the chart resizes with its box.
export const chartViewMeta = chartViewModel.createMeta({
  icon: createIcon('ChartPanelIcon'),
  pcLogic: () => ChartViewUILogic as unknown as DataViewUILogicBaseConstructor,
  mobileLogic: () =>
    ChartViewUILogic as unknown as DataViewUILogicBaseConstructor,
});
