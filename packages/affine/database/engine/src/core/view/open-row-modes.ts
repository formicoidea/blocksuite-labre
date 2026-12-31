import {
  type MenuConfig,
  popFilterableSimpleMenu,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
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
 * `false` where there are none, or on a link: the browser keeps its menu.
 */
export const popOpenRowMenu = (
  root: DataViewRootUILogic,
  view: SingleView,
  rowId: string,
  event: Event,
  anchor: HTMLElement
): boolean => {
  const items = clickFollowsLink(event)
    ? []
    : openRowModeActions(root, view, rowId);
  if (!items.length) return false;
  event.preventDefault();
  popFilterableSimpleMenu(popupTargetFromElement(anchor), items);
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
  if (event.type === 'auxclick') {
    root.openDetailPanel({ view, rowId, newTab: true });
  }
};
