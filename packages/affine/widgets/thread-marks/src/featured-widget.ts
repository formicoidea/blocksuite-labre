import { FlagPanelIcon } from '@blocksuite/icons/lit';
import {
  FEATURED_MARK,
  type FeaturedEntry,
  featuredKey,
  FeaturedProvider,
  featuredTargetMode,
  type FeaturedTarget,
  resolveFeaturedTarget,
  ThreadMarksProvider,
  translateKey,
} from '@labre/affine-shared/services';
import {
  getDragHandleLeftPadding,
  getViewportElement,
  isInsideEdgelessEditor,
  requestThrottledConnectedFrame,
} from '@labre/affine-shared/utils';
import { styleMap } from '@labre/global/lit';
import { WidgetComponent } from '@labre/std';
import { GfxBlockElementModel, GfxControllerIdentifier } from '@labre/std/gfx';
import { effect } from '@preact/signals-core';
import { cssVarV2 } from '@toeverything/theme/v2';
import { css, html, nothing, unsafeCSS } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import { AFFINE_THREAD_MARKS_WIDGET } from './widget.js';

export const AFFINE_FEATURED_MARKS_WIDGET = 'affine-featured-marks-widget';

/**
 * Where a featured passage is marked, relative to the widget's origin (PO
 * choice, labre P6, 2026-12-16):
 *
 * - `bar`: blocks, a bar in the left margin from the first block's top to
 *   the last one's bottom, exactly where the drag handle's grabber stands:
 *   the passage's handle, locked in blue (the drag handle takes the same
 *   blue over it, so one stroke shows, never two side by side, recette P6).
 *   In the page, its badge sits in the right gutter right after the thread
 *   mark's slot; in a canvas note, left of the bar at the passage's top, as a
 *   frame's (the thread mark holds the block's top-right corner there);
 * - `frame`: a canvas frame, an outline on its edge, its badge outside it,
 *   left of its top-left corner (its title sits above that corner, its thread
 *   mark on the top-right one).
 */
export type FeaturedMarkPlace =
  | {
      shape: 'bar';
      x: number;
      top: number;
      height: number;
      /**
       * The bar's width, scaled as the grabber it lies under (a canvas note
       * is drawn zoomed, #905); 4px when absent.
       */
      width?: number;
      /** The badge's right edge: its name grows from there, leftwards. */
      badgeX: number;
      /** Set when the badge is not at the passage's top (below a thread mark). */
      badgeTop?: number;
      /** The smaller badge, when the gutter is too narrow for the regular one. */
      compact?: boolean;
    }
  | { shape: 'frame'; x: number; y: number; width: number; height: number };

export interface PlacedFeaturedMark {
  entry: FeaturedEntry;
  place: FeaturedMarkPlace;
}

/** The drag handle's grabber width, the bar's at scale 1. */
const BAR_WIDTH = 4;
/** Outer edge of a 4px grabber centred in the 16px handle container. */
const GRABBER_INSET = (16 + BAR_WIDTH) / 2;
/**
 * Least offset of the badge from a block's right edge: past a one-digit
 * thread mark (a pill at `right + 8`, about 38px wide). A wider counter
 * pushes the badge further: its measured width plus `THREAD_CLEAR`.
 */
const BADGE_GUTTER = 52;
/**
 * Room between a thread mark and the badge: the badge's focus ring reaches
 * 4px out (2px offset, 2px wide), and 2px stay clear past it. Recette P6:
 * a counter at 12 overlapped the badge by 1.3px at the fixed offset.
 */
const THREAD_CLEAR = 6;
const BADGE_SIZE = 24;
/**
 * The compact badge (`.is-compact`): 20px, so it fits the 24px gutter the
 * shell leaves with its fil open, 2px from the text and from the edge. Under
 * 24px, WCAG 2.5.8 holds by spacing: nothing else to click within 2px, the
 * thread mark a row above. The frame's badge takes it too.
 */
const COMPACT_SIZE = 20;
/** Room kept between a badge and its neighbour or the editor's edge. */
const BADGE_GAP = 2;
/** The thread mark's offset from a block's right edge (`widget.ts`). */
const THREAD_INSET = 8;
/** A thread mark's row in the right gutter: 24px tall, then a gap. */
const THREAD_ROW = 28;
/** Room between a frame's edge and its badge. */
const FRAME_GAP = 8;

/**
 * The marks to draw: one per target, whatever the number of entries the host
 * sends for it (two people featuring the same passage are one mark), and none
 * for a target `locate` cannot place (gone, of the other view, hidden). Pure,
 * so that rule is held by a test.
 */
export function placeFeaturedMarks(
  entries: readonly FeaturedEntry[],
  locate: (target: FeaturedTarget) => FeaturedMarkPlace | null
): PlacedFeaturedMark[] {
  const seen = new Set<string>();
  const placed: PlacedFeaturedMark[] = [];
  entries.forEach(entry => {
    const key = featuredKey('', entry.target);
    if (seen.has(key)) return;
    seen.add(key);
    const place = locate(entry.target);
    if (place) placed.push({ entry, place });
  });
  return placed;
}

/**
 * Two badges never share a spot: a line featured on its own inside a
 * featured group, or as the group's first line, keeps a flag of its own,
 * pushed down a thread row below the one it would cover (recette P6). The
 * outer passage keeps the top spot. Frames keep theirs: two frames have two
 * corners. Pure, so the rule is held by a test.
 */
export function stackFeaturedBadges(
  placed: readonly PlacedFeaturedMark[]
): PlacedFeaturedMark[] {
  const bars = placed
    .flatMap(({ place }, index) =>
      place.shape === 'bar'
        ? [{ place, index, top: place.badgeTop ?? place.top }]
        : []
    )
    .sort((a, b) => a.top - b.top || b.place.height - a.place.height);
  const result = [...placed];
  bars.reduce<{ x: number; top: number }[]>((taken, { place, index, top }) => {
    const free = taken
      .filter(spot => Math.abs(spot.x - place.badgeX) < BADGE_SIZE)
      .reduce(
        (lowest, spot) =>
          Math.abs(spot.top - lowest) < THREAD_ROW
            ? spot.top + THREAD_ROW
            : lowest,
        top
      );
    const mark = result[index];
    if (free !== top && mark) {
      result[index] = { ...mark, place: { ...place, badgeTop: free } };
    }
    return [...taken, { x: place.badgeX, top: free }];
  }, []);
  return result;
}

/**
 * The "Mise en avant" marks (labre lot C2), one widget for both views,
 * mounted on the root beside the thread marks. A passage keeps its own layout:
 * no fill, only a thin bar in the margin, or an outline on a frame, under a
 * light diffuse halo, and a round flag whose name is announced and floats
 * above it on hover and on focus. Activating the badge asks the host to show the
 * entry. It reads the seam and the layout and writes nothing; without the
 * seam it renders nothing.
 */
export class FeaturedMarksWidget extends WidgetComponent {
  static override styles = css`
    /*
     * The host's colour first (Labre feeds its brand blue, --lab-link), then
     * the focus ring's, then the chrome accent: a host that sets nothing
     * paints the accent of its theme.
     */
    :host {
      position: absolute;
      top: 0;
      left: 0;
      width: 0;
      height: 0;
      overflow: visible;
      pointer-events: none;
      z-index: 1;
      --featured-accent: var(
        --labre-featured-color,
        var(--affine-focus-ring-color, var(--affine-primary-color))
      );
      --featured-halo: color-mix(
        in srgb,
        var(--featured-accent) 40%,
        transparent
      );
    }

    .featured-bar,
    .featured-frame,
    .featured-badge {
      position: absolute;
      top: 0;
      left: 0;
      box-sizing: border-box;
    }

    /* The halo is the bar's and the outline's alone, never the badge's. */
    .featured-bar {
      width: var(--featured-bar-width, 4px);
      border-radius: 2px;
      background: var(--featured-accent);
      box-shadow: 0 0 6px var(--featured-halo);
      pointer-events: none;
    }

    .featured-frame {
      border: 2px solid var(--featured-accent);
      border-radius: 4px;
      box-shadow: 0 0 10px var(--featured-halo);
      pointer-events: none;
    }

    .featured-badge {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      padding: 0;
      border-radius: 50%;
      border: 1px solid ${unsafeCSS(cssVarV2('layer/insideBorder/border'))};
      background: ${unsafeCSS(cssVarV2('layer/background/overlayPanel'))};
      box-shadow: var(--affine-shadow-1);
      color: var(--featured-accent);
      font: inherit;
      font-size: 12px;
      line-height: 16px;
      cursor: pointer;
      pointer-events: auto;
    }

    .featured-badge.is-compact {
      width: 20px;
      height: 20px;
    }

    .featured-badge svg {
      flex: none;
      width: 16px;
      height: 16px;
    }

    /*
     * The name floats above its badge, which never widens: grown in the line,
     * it covered the passage's first words. It starts at the badge's right
     * edge and runs leftwards, so it stays inside the editor and, on a frame,
     * away from it.
     */
    .featured-label {
      display: none;
      position: absolute;
      bottom: calc(100% + 4px);
      right: 0;
      padding: 2px 6px;
      border: 1px solid ${unsafeCSS(cssVarV2('layer/insideBorder/border'))};
      border-radius: 4px;
      background: ${unsafeCSS(cssVarV2('layer/background/overlayPanel'))};
      box-shadow: var(--affine-shadow-1);
      color: ${unsafeCSS(cssVarV2('text/primary'))};
      white-space: nowrap;
      pointer-events: none;
    }

    .featured-badge:is(:hover, :focus-visible) .featured-label {
      display: block;
    }

    /*
     * A ring 2px off the round badge: neither its grey hairline at rest nor
     * the thicker bar on hover, so keyboard focus reads on its own.
     */
    .featured-badge:focus-visible {
      outline: 2px solid
        var(--affine-focus-ring-color, var(--featured-accent));
      outline-offset: 2px;
    }

    /* The badge comes first, so its state reaches its own bar or outline. */
    .featured-badge:is(:hover, :focus-visible) + .featured-bar {
      width: calc(var(--featured-bar-width, 4px) * 1.5);
      /* Grows away from the text. */
      margin-left: calc(var(--featured-bar-width, 4px) * -0.5);
    }

    .featured-badge:is(:hover, :focus-visible)
      + .featured-frame {
      border-width: 3px;
    }

    @media (prefers-reduced-motion: no-preference) {
      .featured-bar,
      .featured-frame {
        transition:
          width 150ms ease,
          border-width 150ms ease;
      }
    }

    @media (pointer: coarse) {
      .featured-badge::after {
        content: '';
        position: absolute;
        inset: -10px;
      }
    }
  `;

  private readonly _refresh = requestThrottledConnectedFrame(() => {
    this.requestUpdate();
  }, this);

  override connectedCallback() {
    super.connectedCallback();
    const { _disposables, std } = this;
    // Without the seam, follow nothing: a host with no featured passage pays
    // nothing on a pan or a keystroke.
    if (!std.getOptional(FeaturedProvider)) return;

    _disposables.add(std.store.slots.blockUpdated.subscribe(this._refresh));
    _disposables.add(std.view.viewUpdated.subscribe(this._refresh));
    _disposables.addFromEvent(window, 'resize', this._refresh);
    _disposables.addFromEvent(window, 'scroll', this._refresh, true);
    // A block grows with its text, and a text edit is no block update.
    const doc = std.store.spaceDoc;
    doc.on('update', this._refresh);
    _disposables.add(() => doc.off('update', this._refresh));

    const gfx = std.getOptional(GfxControllerIdentifier);
    if (gfx) {
      _disposables.add(gfx.viewport.viewportUpdated.subscribe(this._refresh));
    }
    _disposables.add(
      effect(() => {
        std.getOptional(FeaturedProvider)?.featured$.value;
        this._refresh();
      })
    );
    // A counter that widens moves the badge: measured a frame later, once the
    // thread marks widget has drawn it.
    const threads = std.getOptional(ThreadMarksProvider);
    if (threads) {
      _disposables.add(
        effect(() => {
          threads.marks$.value;
          requestAnimationFrame(() => this._refresh());
        })
      );
    }
  }

  private _locateBlocks(
    blockIds: readonly string[],
    origin: DOMRect
  ): FeaturedMarkPlace | null {
    const blocks = blockIds.flatMap(id => {
      const block = this.std.view.getBlock(id);
      if (!block) return [];
      const rect = block.getBoundingClientRect();
      return rect.width > 0 || rect.height > 0 ? [{ id, rect, block }] : [];
    });
    if (blocks.length === 0) return null;
    const rects = blocks.map(({ rect }) => rect);
    // A canvas note is drawn zoomed (the viewport's zoom and the note's own
    // scale): the handle's offsets, in CSS pixels, scale with it.
    const [first] = blocks;
    const scale =
      first && first.block.offsetWidth > 0
        ? first.rect.width / first.block.offsetWidth
        : 1;
    const left = Math.min(...rects.map(rect => rect.left));
    const right = Math.max(...rects.map(rect => rect.right));
    const top = Math.min(...rects.map(rect => rect.top));
    const bottom = Math.max(...rects.map(rect => rect.bottom));
    const bar = {
      shape: 'bar',
      x:
        left -
        origin.left -
        (GRABBER_INSET +
          getDragHandleLeftPadding(blocks.map(({ block }) => block))) *
          scale,
      top: top - origin.top,
      height: bottom - top,
      width: BAR_WIDTH * scale,
    } as const;
    if (isInsideEdgelessEditor(this.std.host)) {
      return { ...bar, badgeX: bar.x - FRAME_GAP, compact: true };
    }

    // The badge stays inside what the editor shows (its client box, so never
    // under its scrollbar): a host panel beside it, the shell's fil, would
    // cover a badge drawn past it.
    const box = getViewportElement(this.std.host) ?? this.std.host;
    const edgeRight =
      box.getBoundingClientRect().left + box.clientLeft + box.clientWidth;
    // Past the thread mark on the passage's first row, which sits at its
    // block's right edge plus THREAD_INSET.
    const badgeLeft = Math.max(
      right + BADGE_GUTTER,
      ...blocks
        .filter(({ rect }) => rect.top === top)
        .map(
          ({ id, rect }) =>
            rect.right + THREAD_INSET + this._threadMarkWidth(id) + THREAD_CLEAR
        )
    );
    const besideThread = badgeLeft + BADGE_SIZE;
    if (besideThread <= edgeRight - BADGE_GAP) {
      return { ...bar, badgeX: besideThread - origin.left };
    }
    // Too narrow (the shell with its fil open): the compact badge, under the
    // thread mark's row and aligned with it, never on the text.
    const badgeRight = Math.max(
      Math.min(right + THREAD_INSET + COMPACT_SIZE, edgeRight - BADGE_GAP),
      right + BADGE_GAP + COMPACT_SIZE
    );
    return {
      ...bar,
      badgeX: badgeRight - origin.left,
      badgeTop: top - origin.top + THREAD_ROW,
      compact: true,
    };
  }

  /**
   * The width of a block's thread mark, measured: the counter is not capped.
   * Its width, unlike its place, does not wait for the thread marks widget's
   * next frame after a resize or a scroll. 0 when there is none.
   */
  private _threadMarkWidth(blockId: string): number {
    const mark = this.std.host
      .querySelector(AFFINE_THREAD_MARKS_WIDGET)
      ?.shadowRoot?.querySelector(
        `.thread-mark[data-target-id="${CSS.escape(blockId)}"]`
      );
    return mark?.getBoundingClientRect().width ?? 0;
  }

  private _locateFrame(
    frameId: string,
    origin: DOMRect
  ): FeaturedMarkPlace | null {
    const gfx = this.std.get(GfxControllerIdentifier);
    const model = gfx.getElementById(frameId);
    if (!(model instanceof GfxBlockElementModel)) return null;
    // What this viewer does not see carries no mark (ADR 0031).
    if (gfx.localVisibility.isHidden(model)) return null;
    const bound = model.elementBound;
    const [x, y] = gfx.viewport.toViewCoord(bound.x, bound.y);
    const { zoom } = gfx.viewport;
    return {
      shape: 'frame',
      x: x + gfx.viewport.left - origin.left,
      y: y + gfx.viewport.top - origin.top,
      width: bound.w * zoom,
      height: bound.h * zoom,
    };
  }

  private _locate(
    target: FeaturedTarget,
    origin: DOMRect
  ): FeaturedMarkPlace | null {
    // A frame lives on the canvas alone; a passage's blocks are marked
    // wherever they render, a canvas note included (recette P6).
    const edgeless = isInsideEdgelessEditor(this.std.host);
    if (featuredTargetMode(target) === 'edgeless' && !edgeless) return null;
    const live = resolveFeaturedTarget(this.std.store, target);
    if (!live) return null;
    return live.kind === 'frame'
      ? this._locateFrame(live.frameId, origin)
      : this._locateBlocks(live.blockIds, origin);
  }

  private _badge(
    entry: FeaturedEntry,
    label: string,
    transform: string,
    compact: boolean
  ) {
    return html`<button
      class="featured-badge ${compact ? 'is-compact' : ''}"
      data-testid="featured-mark"
      data-entry-id=${entry.id}
      aria-label=${label}
      style=${styleMap({ transform: `${transform} translate(-100%, 0)` })}
      @pointerdown=${(event: PointerEvent) => event.stopPropagation()}
      @click=${(event: MouseEvent) => {
        event.stopPropagation();
        this.std.getOptional(FeaturedProvider)?.open?.(entry.id);
      }}
    >
      ${FlagPanelIcon()}<span class="featured-label">${label}</span>
    </button>`;
  }

  private _mark({ entry, place }: PlacedFeaturedMark, label: string) {
    if (place.shape === 'frame') {
      const outline = styleMap({
        width: `${place.width}px`,
        height: `${place.height}px`,
        transform: `translate(${place.x}px, ${place.y}px)`,
      });
      const badge = `translate(${place.x - FRAME_GAP}px, ${place.y}px)`;
      return html`${this._badge(entry, label, badge, true)}<div
          class="featured-frame"
          style=${outline}
        ></div>`;
    }
    const badge = `translate(${place.badgeX}px, ${place.badgeTop ?? place.top}px)`;
    const bar = styleMap({
      '--featured-bar-width':
        place.width === undefined ? undefined : `${place.width}px`,
      height: `${place.height}px`,
      transform: `translate(${place.x}px, ${place.top}px)`,
    });
    return html`${this._badge(entry, label, badge, place.compact ?? false)}<div
        class="featured-bar"
        style=${bar}
      ></div>`;
  }

  override render() {
    const service = this.std.getOptional(FeaturedProvider);
    if (!service) return nothing;
    const entries = service.featured$.value;
    if (entries.length === 0) return nothing;

    const origin = this.getBoundingClientRect();
    const placed = stackFeaturedBadges(
      placeFeaturedMarks(entries, target => this._locate(target, origin))
    );
    if (placed.length === 0) return nothing;
    const label = translateKey(this.std, ...FEATURED_MARK);
    return html`${repeat(
      placed,
      ({ entry }) => entry.id,
      mark => this._mark(mark, label)
    )}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [AFFINE_FEATURED_MARKS_WIDGET]: FeaturedMarksWidget;
  }
}
