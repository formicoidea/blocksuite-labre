import { createIcon } from '../../core/utils/uni-icon.js';
import type { DataViewUILogicBaseConstructor } from '../../core/view/data-view-base.js';
import { miniAppViewModel } from './define.js';
import { MiniAppViewUILogic } from './mini-app-view.js';

const logic = () =>
  MiniAppViewUILogic as unknown as DataViewUILogicBaseConstructor;
export const miniAppViewMeta = miniAppViewModel.createMeta({
  icon: createIcon('FileIconHtmlIcon'),
  pcLogic: logic,
  mobileLogic: logic,
});
