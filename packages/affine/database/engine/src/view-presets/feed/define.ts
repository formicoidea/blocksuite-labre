import { viewType } from '../../core/view/data-view.js';
import {
  FlatSingleView,
  type FlatViewDataType,
  flatViewDefaultData,
} from '../flat/flat-view-manager.js';
import { VIEW_NAME_FEED } from './translations.js';

export const feedViewType = viewType('feed');

/**
 * The gallery's and the list's stored shape, mode aside: the properties
 * shown under each post (`columns[].hide`), the filter, the sort. Nothing
 * else is stored: what a reader unfolded and where they stopped reading are
 * theirs, kept in memory (`reading-state.ts`).
 */
export type FeedViewData = FlatViewDataType<typeof feedViewType.type>;

export class FeedSingleView extends FlatSingleView<FeedViewData> {
  override get type(): string {
    return this.data$.value?.mode ?? feedViewType.type;
  }
}

export const feedViewModel = feedViewType.createModel<FeedViewData>({
  defaultName: VIEW_NAME_FEED[1],
  defaultNameKey: VIEW_NAME_FEED[0],
  dataViewManager: FeedSingleView,
  defaultData: flatViewDefaultData,
});
