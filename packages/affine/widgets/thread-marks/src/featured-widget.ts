import { BookmarkIcon, FlagPanelIcon, StarIcon } from '@blocksuite/icons/lit';
import {
  FEATURED_MARK,
  type FeaturedEntry,
  featuredKey,
  FeaturedProvider,
  featuredTargetMode,
  type FeaturedTarget,
  resolveFeaturedTarget,
  translateKey,
} from '@labre/affine-shared/services';
import {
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

export const AFFINE_FEATURED_MARKS_WIDGET = 'affine-featured-marks-widget';

/**
 * Where a featured passage is marked, relative to the widget's origin:
 *
 * - `bar`: blocks, a thin bar in the left margin from the first block's top
 *   to the last one's bottom, its badge in the right gutter;
 * - `frame`: a canvas frame, an outline on its edge, its badge on the top
 *   edge left of the corner (the corner is the thread mark's).
 */
export type FeaturedMarkPlace =
  | {
      shape: 'bar';
      x: number;
      top: number;
      height: number;
      badgeX: number;
      /** Set when the badge is not at the passage's top (below a thread mark). */
      badgeTop?: number;
      /**
       * `badgeX` is the badge's right edge: its name, shown on hover and on
       * focus, then grows towards the text, never past the editor's edge.
       */
      badgeEnd?: boolean;
    }
  | { shape: 'frame'; x: number; y: number; width: number; height: number };

/**
 * The badge's form and place, under comparison with the PO (labre P6,
 * 2026-12-16): `original` (flag, right gutter), `margin-flag` (flag on the
 * bar, left of the drag handle), `bookmark` (same place, bookmark), `star`
 * (star, right gutter, kept inside the editor). Every host gets `original`;
 * only the P6 bench asks for another, through `data-featured-variant` on an
 * ancestor of the editor host: no setting, nothing persisted, no host API.
 * Once the PO chooses, the winner becomes the only form and this goes.
 */
type FeaturedMarkVariant = 'original' | 'margin-flag' | 'bookmark' | 'star';
const VARIANTS: readonly FeaturedMarkVariant[] = [
  'original',
  'margin-flag',
  'bookmark',
  'star',
];
const VARIANT_ATTRIBUTE = 'data-featured-variant';

/** `host` is absent only for the unit spec's fake std. */
function benchVariant(host: Element | undefined): FeaturedMarkVariant {
  const asked = host
    ?.closest(`[${VARIANT_ATTRIBUTE}]`)
    ?.getAttribute(VARIANT_ATTRIBUTE);
  return VARIANTS.find(variant => variant === asked) ?? 'original';
}

export interface PlacedFeaturedMark {
  entry: FeaturedEntry;
  place: FeaturedMarkPlace;
}

/** Gap between a passage's text and its bar, in pixels. */
const BAR_GAP = 8;
/**
 * Offset of the badge from a block's right edge: past the thread mark's slot
 * (a pill at `right + 8`, about 40px wide), so the two never overlap.
 */
const BADGE_GUTTER = 52;
/**
 * A variant's badge, icon alone (`.featured-badge.is-variant`): 20px, so it
 * fits the 24px gutter the shell leaves with its fil open, 2px from the text
 * and from the edge. Under 24px, WCAG 2.5.8 holds by spacing: nothing else
 * to click within 2px, the thread mark a row above.
 */
const BADGE_SIZE = 20;
/**
 * How far left of a block the drag handle reaches: 16px wide, offset 18px
 * for a list item (`DRAG_HANDLE_CONTAINER_*` in the drag-handle widget). It
 * spans the block's whole height, so nothing else fits in that column.
 */
const HANDLE_REACH = 34;
/** Room kept between a badge and its neighbour or the editor's edge. */
const BADGE_GAP = 2;
/** The thread mark's offset from a block's right edge (`widget.ts`). */
const THREAD_INSET = 8;
/** A thread mark's row in the right gutter: 24px tall, then a gap. */
const THREAD_ROW = 28;
/** Centres the 2px bar on the badge. */
const BAR_ON_BADGE = 9;
const VARIANT_ICONS = {
  original: FlagPanelIcon,
  'margin-flag': FlagPanelIcon,
  bookmark: BookmarkIcon,
  star: StarIcon,
} satisfies Record<FeaturedMarkVariant, () => unknown>;

type FramePlace = Extract<FeaturedMarkPlace, { shape: 'frame' }>;
/** Room between a frame's edge and a badge drawn outside it. */
const FRAME_GAP = 8;
/** Below the thread mark centred on a frame's top-right corner (24px). */
const THREAD_CORNER_CLEAR = 20;
const leftOfFrame = (place: FramePlace) =>
  `translate(${place.x}px, ${place.y}px) translate(calc(-100% - ${FRAME_GAP}px), 0)`;
/**
 * Where a frame's badge goes. The variants draw it outside the frame: its
 * title sits above its top-left corner, its content inside, its thread mark
 * on its top-right corner.
 */
const FRAME_BADGE = {
  original: (place: FramePlace) =>
    `translate(${place.x + place.width}px, ${place.y}px) translate(calc(-100% - 24px), -50%)`,
  'margin-flag': leftOfFrame,
  bookmark: leftOfFrame,
  star: (place: FramePlace) =>
    `translate(${place.x + place.width + FRAME_GAP}px, ${place.y + THREAD_CORNER_CLEAR}px)`,
} satisfies Record<FeaturedMarkVariant, (place: FramePlace) => string>;

const accentClass = (variant: FeaturedMarkVariant) =>
  variant === 'original' ? '' : 'is-variant';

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
 * The "Mise en avant" marks (labre lot C2), one widget for both views,
 * mounted on the root beside the thread marks. A passage keeps its own layout:
 * no fill, no glow, only a thin bar in the margin, or an outline on a frame,
 * in the blue of the icon palette, and a badge whose name is announced and
 * shown on hover and on focus. Activating the badge asks the host to show the
 * entry. It reads the seam and the layout and writes nothing; without the
 * seam it renders nothing.
 */
export class FeaturedMarksWidget extends WidgetComponent {
  static override styles = css`
    :host {
      position: absolute;
      top: 0;
      left: 0;
      width: 0;
      height: 0;
      overflow: visible;
      pointer-events: none;
      z-index: 1;
      --featured-accent: ${unsafeCSS(cssVarV2('block/callout/icon/blue'))};
    }

    /*
     * The variants under comparison take the activated icon blue, 3:1 or
     * more on the panel and the page in light and dark; the original keeps
     * its callout blue untouched.
     */
    .is-variant {
      --featured-accent: ${unsafeCSS(cssVarV2('icon/activated'))};
    }

    .featured-badge.is-variant {
      height: 20px;
      min-width: 20px;
      padding: 0 1px;
      border-radius: 10px;
    }

    /*
     * A variant's name floats above its badge, which never widens: grown in
     * the line, it covered the passage's first words. It starts at the
     * badge's outer edge (its right one when .is-end) and runs away from it.
     */
    .featured-badge.is-variant .featured-label {
      position: absolute;
      bottom: calc(100% + 4px);
      left: 0;
      padding: 2px 6px;
      border: 1px solid ${unsafeCSS(cssVarV2('layer/insideBorder/border'))};
      border-radius: 4px;
      background: ${unsafeCSS(cssVarV2('layer/background/overlayPanel'))};
      box-shadow: var(--affine-shadow-1);
    }

    .featured-badge.is-variant.is-end .featured-label {
      right: 0;
      left: auto;
    }

    .featured-bar,
    .featured-frame,
    .featured-badge {
      position: absolute;
      top: 0;
      left: 0;
      box-sizing: border-box;
    }

    .featured-bar {
      width: 2px;
      border-radius: 1px;
      background: var(--featured-accent);
      pointer-events: none;
    }

    .featured-frame {
      border: 2px solid var(--featured-accent);
      border-radius: 4px;
      pointer-events: none;
    }

    .featured-badge {
      display: flex;
      align-items: center;
      gap: 4px;
      height: 24px;
      min-width: 24px;
      padding: 0 4px;
      border-radius: 12px;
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

    .featured-badge svg {
      flex: none;
      width: 16px;
      height: 16px;
    }

    .featured-label {
      display: none;
      color: ${unsafeCSS(cssVarV2('text/primary'))};
      white-space: nowrap;
    }

    .featured-badge:is(:hover, :focus-visible) .featured-label {
      display: inline;
    }

    .featured-badge:focus-visible {
      outline: 2px solid
        var(--affine-focus-ring-color, var(--featured-accent));
      outline-offset: 2px;
    }

    /* The badge comes first, so its state reaches its own bar or outline. */
    .featured-badge:is(:hover, :focus-visible) + .featured-bar {
      width: 4px;
      /* Grows away from the text. */
      margin-left: -2px;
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
  }

  private _locateBlocks(
    blockIds: readonly string[],
    origin: DOMRect,
    variant: FeaturedMarkVariant
  ): FeaturedMarkPlace | null {
    const rects = blockIds
      .map(id => this.std.view.getBlock(id)?.getBoundingClientRect())
      .filter((rect): rect is DOMRect =>
        Boolean(rect && (rect.width > 0 || rect.height > 0))
      );
    if (rects.length === 0) return null;
    const left = Math.min(...rects.map(rect => rect.left));
    const right = Math.max(...rects.map(rect => rect.right));
    const top = Math.min(...rects.map(rect => rect.top));
    const bottom = Math.max(...rects.map(rect => rect.bottom));
    const original = {
      shape: 'bar',
      x: left - origin.left - BAR_GAP,
      top: top - origin.top,
      height: bottom - top,
      badgeX: right - origin.left + BADGE_GUTTER,
    } as const;
    if (variant === 'original') return original;

    // The variants stay inside what the editor shows (its client box, so
    // never under its scrollbar): a host panel beside it, the shell's fil,
    // would cover a badge drawn past it.
    const box = getViewportElement(this.std.host) ?? this.std.host;
    const edgeLeft = box.getBoundingClientRect().left + box.clientLeft;
    const edgeRight = edgeLeft + box.clientWidth;

    // On the bar, left of the drag handle, which owns the margin's column
    // beside the text over each block's whole height.
    const marginLeft = left - HANDLE_REACH - BADGE_GAP - BADGE_SIZE;
    if (variant !== 'star' && marginLeft >= edgeLeft + BADGE_GAP) {
      return {
        ...original,
        x: marginLeft + BAR_ON_BADGE - origin.left,
        badgeX: marginLeft - origin.left,
      };
    }
    // The right gutter, under the thread mark's row and aligned with it: the
    // star always, the left variants when the margin is too narrow for the
    // badge beside the handle (the shell with its fil open).
    const badgeRight = Math.max(
      Math.min(right + THREAD_INSET + BADGE_SIZE, edgeRight - BADGE_GAP),
      right + BADGE_GAP + BADGE_SIZE
    );
    return {
      ...original,
      badgeX: badgeRight - origin.left,
      badgeTop: top - origin.top + THREAD_ROW,
      badgeEnd: true,
    };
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
    origin: DOMRect,
    variant: FeaturedMarkVariant
  ): FeaturedMarkPlace | null {
    // A target of the other view carries no mark: a passage's blocks also
    // render in a canvas note, and were marked there a second time.
    const edgeless = isInsideEdgelessEditor(this.std.host);
    if ((featuredTargetMode(target) === 'edgeless') !== edgeless) return null;
    const live = resolveFeaturedTarget(this.std.store, target);
    if (!live) return null;
    return live.kind === 'frame'
      ? this._locateFrame(live.frameId, origin)
      : this._locateBlocks(live.blockIds, origin, variant);
  }

  private _badge(
    entry: FeaturedEntry,
    label: string,
    style: ReturnType<typeof styleMap>,
    variant: FeaturedMarkVariant,
    end: boolean
  ) {
    return html`<button
      class="featured-badge ${accentClass(variant)} ${end ? 'is-end' : ''}"
      data-testid="featured-mark"
      data-variant=${variant}
      data-entry-id=${entry.id}
      aria-label=${label}
      title=${label}
      style=${style}
      @pointerdown=${(event: PointerEvent) => event.stopPropagation()}
      @click=${(event: MouseEvent) => {
        event.stopPropagation();
        this.std.getOptional(FeaturedProvider)?.open?.(entry.id);
      }}
    >
      ${VARIANT_ICONS[variant]()}<span class="featured-label">${label}</span>
    </button>`;
  }

  private _mark(
    { entry, place }: PlacedFeaturedMark,
    label: string,
    variant: FeaturedMarkVariant
  ) {
    if (place.shape === 'frame') {
      const badge = styleMap({ transform: FRAME_BADGE[variant](place) });
      const outline = styleMap({
        width: `${place.width}px`,
        height: `${place.height}px`,
        transform: `translate(${place.x}px, ${place.y}px)`,
      });
      // Left of the frame, the name runs away from it, to the left.
      const end = variant === 'margin-flag' || variant === 'bookmark';
      return html`${this._badge(entry, label, badge, variant, end)}<div
          class="featured-frame ${accentClass(variant)}"
          style=${outline}
        ></div>`;
    }
    const badge = styleMap({
      transform: `translate(${place.badgeX}px, ${place.badgeTop ?? place.top}px)${place.badgeEnd ? ' translate(-100%, 0)' : ''}`,
    });
    const bar = styleMap({
      height: `${place.height}px`,
      transform: `translate(${place.x}px, ${place.top}px)`,
    });
    const end = place.badgeEnd ?? false;
    return html`${this._badge(entry, label, badge, variant, end)}<div
        class="featured-bar ${accentClass(variant)}"
        style=${bar}
      ></div>`;
  }

  override render() {
    const service = this.std.getOptional(FeaturedProvider);
    if (!service) return nothing;
    const entries = service.featured$.value;
    if (entries.length === 0) return nothing;

    const origin = this.getBoundingClientRect();
    const variant = benchVariant(this.std.host);
    const placed = placeFeaturedMarks(entries, target =>
      this._locate(target, origin, variant)
    );
    if (placed.length === 0) return nothing;
    const label = translateKey(this.std, ...FEATURED_MARK);
    return html`${repeat(
      placed,
      ({ entry }) => entry.id,
      mark => this._mark(mark, label, variant)
    )}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [AFFINE_FEATURED_MARKS_WIDGET]: FeaturedMarksWidget;
  }
}
