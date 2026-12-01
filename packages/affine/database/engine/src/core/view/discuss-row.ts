import { menu } from '@labre/affine-components/context-menu';
import { THREAD_DISCUSS } from '@labre/affine-shared/services';
import { CommentIcon } from '@blocksuite/icons/lit';

import type { DataViewRootUILogic } from '../data-view.js';
import type { Wording } from '../utils/wording.js';
import type { SingleView } from '../view-manager/single-view.js';

/**
 * "Discuss" in one row's menu, the same entry in every preset's row or card
 * menu, right after "Open" (labre recette of 2026-11-25). Hidden when the
 * caller gives no `discussRow` (no thread seam in the host): the library
 * holds no discussion of its own, it only asks.
 */
export const discussRowAction = (
  root: DataViewRootUILogic,
  view: SingleView,
  rowId: string,
  wording: Wording
) =>
  menu.action({
    name: wording(THREAD_DISCUSS),
    prefix: CommentIcon(),
    hide: () => !root.config.discussRow,
    select: () => {
      root.config.discussRow?.({ view, rowId });
    },
  });
