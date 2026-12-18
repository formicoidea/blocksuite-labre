import { createIcon } from '../../core/utils/uni-icon.js';
import type { DataViewUILogicBaseConstructor } from '../../core/view/data-view-base.js';
import { feedViewModel } from './define.js';
import { FeedViewUILogic } from './feed-view.js';

// One UI for both: a single column of posts reads the same on a phone.
export const feedViewMeta = feedViewModel.createMeta({
  icon: createIcon('JournalIcon'),
  pcLogic: () => FeedViewUILogic as unknown as DataViewUILogicBaseConstructor,
  mobileLogic: () =>
    FeedViewUILogic as unknown as DataViewUILogicBaseConstructor,
});
