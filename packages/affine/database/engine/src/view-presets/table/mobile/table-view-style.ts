import { css } from '@labre/affine-shared/styles';
import { cssVarV2 } from '@toeverything/theme/v2';

import { ROW_COLOR_PROPERTY } from '../../../core/view/color-rules.js';

/**
 * The view element itself never scrolls: the inner wrapper does.
 *
 * Upstream disabled horizontal scrolling of the mobile table altogether "to
 * prevent crashes on iOS Safari" (AFFiNE#12203, blocksuite#8784), which left
 * every column past the first unreachable on a phone. The scroll now lives on
 * ONE inner element, contained (`overscroll-behavior`) so it never chains into
 * the page; the host stays clipped as before.
 * ponytail: unverified on a real iOS Safari here; if the crash comes back, the
 * fallback is a paged column switcher, not `hidden` again.
 */
export const mobileTableViewHost = css({
  display: 'block',
  position: 'relative',
  width: '100%',
  overflowX: 'hidden',
  overflowY: 'hidden',
  // The query container the frozen title's cap reads (#803).
  containerType: 'inline-size',
});

/**
 * The share of the visible table the frozen title may take on a phone
 * (#803): at its stored 260px it took 261 of a 327px scroller and covered
 * the column being edited. The cap is a view rule only; the stored width
 * is untouched and shows again on a wider screen.
 *
 * A container query unit rather than a measured cap: `cqw` follows the
 * host's width through rotation and resizing with no observer, and the
 * header cell and the row cells read the same container, so they cap to
 * the same width and the columns stay aligned. The container is the host,
 * not the scroller: a box's own properties never resolve `cqw` against
 * itself, and the scroller's `scroll-padding-left` needs the same cap.
 *
 * `container-type: inline-size` contains the host, with two constraints:
 * - its inline size no longer depends on its content: it holds only because
 *   the host is a block at `width: 100%`; inside a shrink-to-fit parent (a
 *   float, an inline-block, a `width: max-content` box) it would collapse
 *   to 0;
 * - it becomes the containing block of `position: fixed` descendants: a
 *   fixed child added later would be placed against the host and clipped by
 *   its `overflow: hidden`, so a popup must portal out (as menus do).
 */
const MOBILE_FROZEN_TITLE_MAX = '50cqw';

/** The divider drawn right of every cell (`cellDivider`), frozen with it. */
export const MOBILE_FROZEN_DIVIDER_WIDTH = 1;

/**
 * The frozen title cell's rendered width: its stored width, capped so the
 * cell and its divider together take at most half the table.
 */
export const mobileFrozenTitleWidth = (storedWidth: number) =>
  `min(${storedWidth}px, ${MOBILE_FROZEN_TITLE_MAX} - ${MOBILE_FROZEN_DIVIDER_WIDTH}px)`;

export const mobileTableViewWrapper = css({
  position: 'relative',
  width: '100%',
  paddingBottom: '4px',
  overflowX: 'auto',
  overflowY: 'hidden',
  overscrollBehaviorX: 'contain',
});

/**
 * The title column stays in view while the others scroll under it: opaque,
 * with the row's colour painted over the page colour.
 */
export const mobileStickyTitle = css({
  position: 'sticky',
  left: 0,
  zIndex: 1,
  backgroundColor: 'var(--affine-background-primary-color)',
  backgroundImage: `linear-gradient(var(${ROW_COLOR_PROPERTY}, transparent), var(${ROW_COLOR_PROPERTY}, transparent))`,
});

export const mobileTableViewContainer = css({
  position: 'relative',
  width: 'fit-content',
  minWidth: '100%',
});

export const mobileCellDivider = css({
  width: '1px',
  height: '100%',
  backgroundColor: cssVarV2.layer.insideBorder.border,
});
