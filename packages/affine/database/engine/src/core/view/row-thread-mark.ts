import { THREAD_DISCUSS } from '@labre/affine-shared/services';
import { CommentIcon } from '@blocksuite/icons/lit';
import { cssVarV2 } from '@toeverything/theme/v2';
import { css, html, nothing, unsafeCSS } from 'lit';

import type { DataViewRootUILogic } from '../data-view.js';
import type { Wording } from '../utils/wording.js';
import type { SingleView } from '../view-manager/single-view.js';

/** What the host says of one row's discussion: how many, and whether unread. */
export interface RowThreadMark {
  count: number;
  unread: boolean;
}

/**
 * The bubble that says a row has a discussion (labre, PO request of
 * 2026-12-01), in every view, the table's title cell, a kanban card, a
 * gallery card and a list row. It shows at rest, where the open and "..."
 * pair appears on hover, and slides left when the pair shows
 * (`--dv-row-ops-shift`, set by each view on its own hover rule). A click
 * opens the row's discussion, the request "Discuss" sends.
 *
 * The host says which rows have one (`rowThreadMark`, the database block
 * reads `ThreadMarksExtension`'s `marks$`, ADR 0038 amendment of
 * 2026-12-01). The library holds no discussion: no mark, or a count at 0 or
 * below, draws nothing. Drawn read-only as well: reading a discussion writes
 * nothing here.
 */
export const renderRowThreadMark = (
  root: DataViewRootUILogic,
  view: SingleView,
  rowId: string,
  wording: Wording
) => {
  const mark = root.config.rowThreadMark?.(rowId);
  if (!mark || mark.count <= 0) return nothing;
  const label = wording(THREAD_DISCUSS);
  return html`<button
    class="dv-row-thread-mark"
    data-testid="dv-row-thread-mark"
    ?data-unread="${mark.unread}"
    aria-label="${label}"
    title="${label}"
    @pointerdown="${(event: PointerEvent) => event.stopPropagation()}"
    @click="${(event: MouseEvent) => {
      event.stopPropagation();
      root.config.discussRow?.({ view, rowId });
    }}"
  >
    ${CommentIcon({ width: '16px', height: '16px' })}
    <span>${mark.count}</span>
  </button>`;
};

/**
 * Whether a click landed on a discussion bubble, for a row or card that
 * listens to clicks in the capture phase (it hears the click before the
 * bubble can stop it): the bubble opens the discussion, never the row.
 */
export const clickOnThreadMark = (event: Event): boolean =>
  event
    .composedPath()
    .some(
      target =>
        target instanceof Element && target.matches('.dv-row-thread-mark')
    );

/**
 * The room a row's title leaves the bubble at rest: a 16px icon, a count of
 * up to two digits, its padding and border, and 4px of air.
 */
export const ROW_THREAD_MARK_ROOM = 48;

/**
 * The bubble's own drawing, the thread-marks widget's (a rounded chip, its
 * icon and count, the accent colour when unread). Placed by each view.
 */
export const rowThreadMarkStyles = css`
  .dv-row-thread-mark {
    display: flex;
    align-items: center;
    gap: 2px;
    height: 24px;
    padding: 0 6px 0 4px;
    border-radius: 12px;
    border: 1px solid ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
    background: ${unsafeCSS(cssVarV2.layer.background.overlayPanel)};
    box-shadow: var(--affine-shadow-1);
    color: ${unsafeCSS(cssVarV2.text.secondary)};
    font-size: 12px;
    line-height: 20px;
    cursor: pointer;
    transform: translateX(calc(-1 * var(--dv-row-ops-shift, 0px)));
    transition: transform 200ms ease;
  }

  .dv-row-thread-mark[data-unread] {
    color: ${unsafeCSS(cssVarV2.text.emphasis)};
  }

  @media (prefers-reduced-motion: reduce) {
    .dv-row-thread-mark {
      transition: none;
    }
  }

  /* A 44px touch target around the drawn 24px bubble (B5, ADR 0035 §1), as
     its neighbours have: a finger that misses it does not open the row. */
  @media (pointer: coarse) {
    .dv-row-thread-mark {
      position: relative;
    }
    .dv-row-thread-mark::after {
      content: '';
      position: absolute;
      inset: -10px -4px;
    }
  }
`;
