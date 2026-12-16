import type { ViewBasicDataType } from '@labre/affine-model';
import type { SingleView } from '../view-manager/single-view.js';
import type { ViewCalculation } from './view-calculation.js';

export function isCurrentView(
  view: SingleView,
  query: Pick<ViewCalculation, 'viewId' | 'sourceId' | 'databaseId'>
): boolean {
  const { manager } = view;
  // A hosted data source follows the CURRENT view. A retained instance must
  // never measure another tab or silently follow a view to a new source.
  if (view.id !== query.viewId || view.id !== manager.currentViewId$.value) {
    return false;
  }
  const stored: ViewBasicDataType | undefined = manager.viewDataGet(view.id);
  if (
    !stored ||
    stored.sourceId !== query.sourceId ||
    stored.databaseId !== query.databaseId
  ) {
    return false;
  }
  return true;
}
