import { FrameworkBackgroundElementModel } from '@labre/affine-model';
import { DisposableGroup } from '@labre/global/disposable';
import { Bound } from '@labre/global/gfx';
import {
  generateKeyBetween,
  type GfxController,
  GfxExtension,
  type GfxModel,
  type GfxPrimitiveElementModel,
} from '@labre/std/gfx';

import { indexOverBackgrounds, type StackedElement } from './stacking-index.js';

export { indexOverBackgrounds, type StackedElement } from './stacking-index.js';

/**
 * Where a top-level element belongs in the stack, once the rule "a framework
 * background is a FLOOR, never a lid" is applied. `null` means "leave it
 * alone".
 *
 * ## The rule
 *
 * A background is the canvas the user draws ON. It must therefore stay under
 * everything that overlaps it, and boards must still be able to overlap each
 * other — a board dropped on a board is a cross-reading, not a mistake. Two
 * cases, and they are the same sentence read from either side:
 *
 * 1. `element` is NOT a background — a shape, a node, a foreign framework's
 *    artefact. If a background it overlaps sits ABOVE it, it has been buried:
 *    raise it just above that background ({@link indexOverBackgrounds}), which
 *    is still below every artefact already drawn there. Otherwise nothing.
 * 2. `element` IS a background. If another background it overlaps sits above
 *    it, the same raise applies — superposed boards stack in the order they
 *    were placed, each still under its own artefacts — unless it ENCLOSES that
 *    background, in which case it is the sheet the other is drawn on and stays
 *    under it ({@link encloses}). Otherwise, if it was just PLACED and covers
 *    an artefact it overlaps, it is acting as a lid: lower it to just above
 *    the floor it lies on, or to the back of the surface when it lies on bare
 *    canvas. Otherwise nothing.
 *
 * `gesture` says which: `'placed'` (created, pasted, duplicated, inserted from
 * a template or an import) or `'moved'`. A move never lowers a board (ADR
 * 0033): the user may have put it above an artefact on purpose, from the
 * selection pane or with "bring forward", and their own drag of that board
 * must not undo it. Moved over free elements, a board now covers them.
 *
 * `siblings` are the OTHER top-level elements of the surface — canvas elements
 * and blocks alike, since the surface paints both by index — with `element`
 * itself removed. Nested elements are left out by the caller: a group's child
 * is ordered by its ancestor's index, so moving it would change nothing.
 *
 * ## Idempotence, which is what makes undo safe
 *
 * The function never returns the index the element already has, so a second
 * call about the same element on an unchanged board answers `null`: the rule
 * has a fixed point and reaches it in one step. It answers about the element
 * the user just placed or moved, and about that one only — which is what makes
 * two superposed boards settle in the order the gestures happened rather than
 * in some order the surface would have to arbitrate.
 *
 * That is the whole undo/redo argument, and it restates the frame manager's
 * (`_watchFrameMoved`, #223): an index restored by undo is one the rule had
 * already accepted when it was written, so replaying the rule over a restored
 * state writes nothing — no corrupted depth, and no extra entry pushed onto
 * the history stack.
 */
export function stackingIndexFor(
  element: StackedElement,
  siblings: readonly StackedElement[],
  gesture: 'placed' | 'moved' = 'placed'
): string | null {
  const box = Bound.deserialize(element.xywh);
  const overlapping = siblings.filter(sibling =>
    Bound.deserialize(sibling.xywh).isOverlapWithBound(box)
  );
  // The stack {@link indexOverBackgrounds} is allowed to land ON, which is the
  // same carve-out as `buried`'s applied to the DESTINATION rather than to the
  // question. The recette of 2026-09-15 needed both halves: a frame buried under
  // a PEER board is raised, and the depth it was raised to was read off the
  // unfiltered list — whose topmost overlapping background is the frame's OWN
  // inner subject. So the sheet cleared the peer and landed just above the thing
  // drawn on it, which is the very state `encloses` exists to prevent.
  //
  // DEMOTED, not removed: what it encloses is not a floor it may stand on, but
  // it is still something the minted key has to stay UNDER. Dropping those
  // entries would take the upper bound away with them and `generateKeyBetween`
  // would append past its own content instead of slotting in below it.
  const floors = siblings.map(sibling =>
    encloses(element, box, sibling)
      ? { ...sibling, isBackground: false }
      : sibling
  );

  const buried = overlapping.some(
    sibling =>
      sibling.isBackground &&
      sibling.index > element.index &&
      !encloses(element, box, sibling)
  );
  // Only where it is PLACED (ADR 0033): a board lowered by its own move would
  // undo the depth a user gave it by hand, so a move never lowers one.
  const lidding =
    gesture === 'placed' &&
    element.isBackground &&
    overlapping.some(
      sibling => !sibling.isBackground && sibling.index < element.index
    );

  const next = buried
    ? indexOverBackgrounds(floors, box)
    : lidding
      ? // Down to the floor it lies on, or to the back of the surface when
        // there is none — the depth `createWardleyArea` mints by hand. The back
        // is measured against EVERY sibling: "under everything" means under the
        // content too, enclosed or not.
        (indexOverBackgrounds(floors, box) ?? backOf(siblings))
      : null;

  return next === element.index ? null : next;
}

/**
 * Whether `element` is the SHEET `sibling` is drawn on — a background that
 * strictly encloses another background.
 *
 * The carve-out the "superposed boards" clause needs, and the recette of
 * 2026-09-15 is what named it: a UML diagram frame holds inner backgrounds of
 * its own — a use case subject (§18.1.4), an activity partition (§15.6.4), a
 * composite state (§14.2.4), a combined fragment (§17.6.4) — and a C4 board
 * holds boundaries. Every one of them is drawn INSIDE the sheet and therefore
 * above it, which made the sheet permanently "buried" under its own content:
 * moving or resizing it raised it just above the topmost background it
 * overlapped, and when that background was the topmost element of the stack the
 * opaque sheet went to the very front and hid everything drawn on it.
 *
 * Two superposed PEER boards are a different gesture and keep the old answer.
 * The discriminator is containment and not mere overlap: a sheet is bigger than
 * what is drawn on it, so `element` is its floor only when it wholly encloses
 * it AND covers more ground than it. Equal boxes — two boards dropped on the
 * same spot — enclose each other, which is no statement at all, so they are
 * peers and the raise still applies.
 */
function encloses(
  element: StackedElement,
  box: Bound,
  sibling: StackedElement
): boolean {
  if (!element.isBackground) return false;
  const inner = Bound.deserialize(sibling.xywh);
  return box.contains(inner) && inner.w * inner.h < box.w * box.h;
}

/** A key below every sibling: the back of the surface. */
function backOf(siblings: readonly StackedElement[]): string | null {
  const lowest = siblings.reduce<string | null>(
    (min, sibling) =>
      min === null || sibling.index < min ? sibling.index : min,
    null
  );
  return lowest === null ? null : generateKeyBetween(null, lowest);
}

/**
 * The top-level elements of a surface as {@link StackedElement}s — blocks as
 * well as canvas elements, since the surface paints both by index — minus the
 * one being placed.
 *
 * Read off `gfx.layer.layers` because that is the list the canvas draws from,
 * and shared because both callers of the depth rules need exactly this list:
 * the frame manager (#223) and {@link BackgroundStackingExtension}.
 */
export function stackedElementsOf(
  gfx: GfxController,
  exclude?: GfxModel
): StackedElement[] {
  return gfx.layer.layers.reduce<StackedElement[]>(
    (all, layer) =>
      all.concat(
        layer.elements
          .filter(element => element.group === null && element !== exclude)
          .map(element => ({
            index: element.index,
            xywh: element.xywh,
            isBackground: element instanceof FrameworkBackgroundElementModel,
          }))
      ),
    []
  );
}

/**
 * Keeps {@link stackingIndexFor}'s rule true on a live surface: a framework
 * background is a floor, never a lid — whatever framework it belongs to, and
 * whichever of the two elements arrived first.
 *
 * ENGINE behaviour, not tooling, so it is registered unconditionally: a board
 * whose framework flag is off still has to sit under what the user drops on it
 * (`docs/adr/0009`).
 *
 * Two gestures produce a wrong depth, and they are the two this listens for:
 * an element CREATED (every creation site mints the top of the stack, so a
 * board drawn last covers what it was drawn around) and an element MOVED onto
 * a board that is above it. A board moved over free elements it then hides is
 * deliberately NOT one of them (ADR 0033): a board's depth after it is placed
 * is the user's. Anything else — a resize, a colour, a rename — cannot change
 * who covers whom.
 *
 * Frames are BLOCKS: their own two gestures are already handled, at creation
 * by `frameIndexAt` and on a move by `_watchFrameMoved` (#223), so this never
 * writes a frame's index. They are read as siblings all the same — a board
 * lowered under a frame must go under the frame.
 *
 * A remote change is ignored: the client that made it ran this same rule and
 * synced the index it decided on. Applying it again here would be a second
 * writer for one gesture.
 */
export class BackgroundStackingExtension extends GfxExtension {
  static override key = 'background-stacking';

  private readonly _disposable = new DisposableGroup();

  constructor(gfx: GfxController) {
    super(gfx);

    const surface = gfx.surface;
    if (!surface) return;

    this._disposable.add(
      surface.elementAdded.subscribe(({ id, local }) => {
        if (local) this._restack(surface.getElementById(id), 'placed');
      })
    );
    this._disposable.add(
      surface.elementUpdated.subscribe(({ id, props, local }) => {
        if (local && props['xywh']) {
          this._restack(surface.getElementById(id), 'moved');
        }
      })
    );
  }

  private _restack(
    model: GfxPrimitiveElementModel | null,
    gesture: 'placed' | 'moved'
  ) {
    // A nested element is ordered by its ancestor's index — `compare` reads
    // that and ignores the child's own, so restacking it would change nothing.
    if (!model || model.group !== null) return;

    const index = stackingIndexFor(
      {
        index: model.index,
        xywh: model.xywh,
        isBackground: model instanceof FrameworkBackgroundElementModel,
      },
      stackedElementsOf(this.gfx, model),
      gesture
    );
    if (index !== null) this.gfx.updateElement(model, { index });
  }

  override unmounted(): void {
    this._disposable.dispose();
  }
}
