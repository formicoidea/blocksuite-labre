import type { MenuConfig } from '@labre/affine-components/context-menu';
import { openDocMenuItems } from '@labre/affine-components/open-doc-dropdown-menu';

import type { DataViewRootUILogic } from '../data-view.js';
import type { SingleView } from '../view-manager/single-view.js';

/**
 * The ways to open one row once, the same entries in every preset's row or
 * card menu, right after "Open", which keeps the view's own. None when the
 * caller gives no `openRowActions`.
 */
export const openRowModeActions = (
  root: DataViewRootUILogic,
  view: SingleView,
  rowId: string
): MenuConfig[] =>
  openDocMenuItems(root.config.openRowActions?.({ view, rowId }) ?? []);
