import {
  type MenuConfig,
  popMenu,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import {
  focusRestorer,
  isDragEnd,
  isOnSelectedText,
  openDocMenuItems,
  type Press,
  pressOf,
} from '@labre/affine-components/open-doc-dropdown-menu';

import type { DataViewRootUILogic } from '../data-view.js';
import type { SingleView } from '../view-manager/single-view.js';

/**
 * The ways to open one row once, the same entries in every preset's row or
 * card menu. None when the caller gives no `openRowActions`.
 */
export const openRowModeActions = (
  root: DataViewRootUILogic,
  view: SingleView,
  rowId: string
): MenuConfig[] =>
  openDocMenuItems(root.config.openRowActions?.({ view, rowId }) ?? []);

/**
 * What opens the row in its menu: the modes the host lists, or `open`, the
 * preset's own entry, when it lists none.
 */
export const openRowEntries = (
  root: DataViewRootUILogic,
  view: SingleView,
  rowId: string,
  open: MenuConfig
): MenuConfig[] => {
  const modes = openRowModeActions(root, view, rowId);
  return modes.length ? modes : [open];
};

let press: Press | null = null;

/** Every press in a data view, before anything inside answers it. */
export const notePress = (event: PointerEvent) => {
  press = pressOf(event);
};

const landsOn = (event: Event, selector: string) =>
  event
    .composedPath()
    .some(target => target instanceof Element && target.matches(selector));

/**
 * Whether a click lands on something that opens a page or an address of its
 * own (`a[href]`, or `data-open-doc` on a page reference and an internal link
 * that is no `<a>`), shadow roots included: the row stays closed.
 */
export const clickFollowsLink = (event: Event): boolean =>
  landsOn(event, 'a[href], [data-open-doc]');

/**
 * A reader's row menu: the ways to open the row and nothing that edits.
 * `false` where there are none, on a link or on text the reader selected: the
 * browser keeps its menu.
 */
export const popOpenRowMenu = (
  root: DataViewRootUILogic,
  view: SingleView,
  rowId: string,
  event: MouseEvent,
  anchor: HTMLElement
): boolean => {
  const items =
    clickFollowsLink(event) || isOnSelectedText(press, event)
      ? []
      : openRowModeActions(root, view, rowId);
  if (!items.length) return false;
  event.preventDefault();
  const restoreFocus = focusRestorer();
  const { menu } = popMenu(popupTargetFromElement(anchor), {
    options: {
      items,
      onClose: () => {
        rowLeaves.disconnect();
        restoreFocus();
      },
    },
  });
  const rowLeaves = new MutationObserver(() => {
    if (!anchor.isConnected) menu.close();
  });
  rowLeaves.observe(anchor.getRootNode(), { childList: true, subtree: true });
  return true;
};

/**
 * The middle button opens the row in a tab where a click opens it, once the
 * host lists its modes. For `mousedown` too, which would start the browser's
 * autoscroll.
 */
export const middleClickRow = (
  root: DataViewRootUILogic,
  view: SingleView,
  rowId: string,
  event: MouseEvent
): void => {
  if (
    event.button !== 1 ||
    clickFollowsLink(event) ||
    // These answer a click by themselves.
    landsOn(event, 'button, dv-standalone-cell[data-editable="true"]') ||
    !openRowModeActions(root, view, rowId).length
  ) {
    return;
  }
  event.preventDefault();
  if (event.type === 'auxclick' && !isDragEnd(press, event)) {
    root.openDetailPanel({ view, rowId, newTab: true });
  }
};
