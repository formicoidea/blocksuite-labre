import { overlayScale, toOverlayCoord } from '@labre/affine-shared/utils';

/**
 * A drawing element inside a frame preview that carries a page link
 * (`linkedDocId`, the hyperlink, never `pivotDocId`, which is an identity and
 * opens nothing: docs/element-link-integration.md).
 */
export interface LinkableElement {
  readonly id: string;
  readonly linkedDocId?: string;
  readonly elementBound: { x: number; y: number; w: number; h: number };
  /** A shape's or a text's label: a `Y.Text` or a string. */
  readonly text?: unknown;
  /** A group's title. */
  readonly title?: unknown;
  /**
   * A group's members. A Wardley component is a `wardleyNode` and its `text`
   * label in a group, and the group is what a click selects, so what
   * `Link` links: its name is its label's.
   */
  readonly childElements?: readonly { readonly text?: unknown }[];
}

/** Where a clickable area sits over the preview, in the preview's CSS px. */
export interface SurfaceRefLinkTarget {
  id: string;
  pageId: string;
  /** The element's own label, read from this document, never from the target. */
  name: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

type OverlayViewport = Parameters<typeof toOverlayCoord>[0];

/**
 * The page links a frame preview offers, in the order given (the caller's
 * layer order, bottom first, so the topmost element's area is the last one
 * drawn and wins where two overlap). An element without `linkedDocId` gives
 * none.
 */
export function linkTargets(
  elements: readonly LinkableElement[],
  viewport: OverlayViewport
): SurfaceRefLinkTarget[] {
  const scale = overlayScale(viewport);
  return elements.flatMap(el => {
    if (!el.linkedDocId) return [];
    const { x, y, w, h } = el.elementBound;
    const [left, top] = toOverlayCoord(viewport, x, y);
    return [
      {
        id: el.id,
        pageId: el.linkedDocId,
        name: nameOf(el),
        left,
        top,
        width: w * scale,
        height: h * scale,
      },
    ];
  });
}

function nameOf(el: LinkableElement): string {
  return (
    labelOf(el.text) ||
    labelOf(el.title) ||
    (el.childElements ?? []).map(child => labelOf(child.text)).find(Boolean) ||
    ''
  );
}

function labelOf(text: unknown): string {
  if (typeof text === 'string') return text.trim();
  // A Y.Text: its string is its content.
  if (text && typeof text === 'object') return String(text).trim();
  return '';
}
