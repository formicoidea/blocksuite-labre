import type { SurfaceBlockModel } from '@labre/affine-block-surface';
import {
  applyCreationLayer,
  indexOverBackgrounds,
  Overlay,
  stackedElementsOf,
} from '@labre/affine-block-surface';
import type { FrameBlockModel } from '@labre/affine-model';
import { FrameworkBackgroundElementModel } from '@labre/affine-model';
import {
  EditPropsStore,
  getChromeAccentColor,
  translateKey,
} from '@labre/affine-shared/services';
import { DisposableGroup } from '@labre/global/disposable';
import { BlockSuiteError, ErrorCode } from '@labre/global/exceptions';
import {
  Bound,
  deserializeXYWH,
  type IVec,
  type SerializedXYWH,
} from '@labre/global/gfx';
import {
  generateKeyBetween,
  generateKeyBetweenV2,
  getTopElements,
  GfxBlockElementModel,
  type GfxController,
  GfxExtension,
  GfxExtensionIdentifier,
  type GfxModel,
  type GfxPrimitiveElementModel,
  isGfxGroupCompatibleModel,
  renderableInEdgeless,
} from '@labre/std/gfx';
import { type BlockModel, Text } from '@labre/store';
import * as Y from 'yjs';

import { FRAME_SEED_NAME } from './translations';

const FRAME_PADDING = 40;

export type NavigatorMode = 'fill' | 'fit';

export class FrameOverlay extends Overlay {
  static override overlayName: string = 'frame';

  private _disposable = new DisposableGroup();

  private _frame: FrameBlockModel | null = null;

  private _innerElements = new Set<GfxModel>();

  private readonly _prevXYWH: SerializedXYWH | null = null;

  private get _frameManager() {
    return this.gfx.std.get(EdgelessFrameManagerIdentifier);
  }

  constructor(gfx: GfxController) {
    super(gfx);
  }

  private _reset() {
    this._disposable.dispose();
    this._disposable = new DisposableGroup();

    this._frame = null;
    this._innerElements.clear();
  }

  override clear() {
    if (this._frame === null && this._innerElements.size === 0) return;
    this._reset();
    this._renderer?.refresh();
  }

  highlight(
    frame: FrameBlockModel,
    highlightElementsInBound = false,
    highlightOutline = true
  ) {
    if (!highlightElementsInBound && !highlightOutline) return;

    let needRefresh = false;

    if (highlightOutline && this._prevXYWH !== frame.xywh) {
      needRefresh = true;
    }

    let innerElements = new Set<GfxModel>();
    if (highlightElementsInBound) {
      innerElements = new Set(
        getTopElements(
          this._frameManager.getElementsInFrameBound(frame)
        ).concat(
          this._frameManager.getChildElementsInFrame(frame).filter(child => {
            return frame.intersectsBound(child.elementBound);
          })
        )
      );
      if (!areSetsEqual(this._innerElements, innerElements)) {
        needRefresh = true;
      }
    }

    if (!needRefresh) return;

    this._reset();
    if (highlightOutline) this._frame = frame;
    if (highlightElementsInBound) this._innerElements = innerElements;

    const subscription = frame.deleted.subscribe(() => {
      subscription.unsubscribe();
      this.clear();
    });

    this._disposable.add(subscription);
    this._renderer?.refresh();
  }

  override render(ctx: CanvasRenderingContext2D): void {
    ctx.beginPath();
    // The accent read from the theme, not a literal: a canvas context cannot
    // take a `var(…)`, so the token is resolved here (DESIGN.md, The Borrowed
    // Blue Rule).
    ctx.strokeStyle = getChromeAccentColor(this.gfx.std);
    ctx.lineWidth = 2 / this.gfx.viewport.zoom;
    const radius = 2 / this.gfx.viewport.zoom;

    if (this._frame) {
      const { x, y, w, h } = this._frame.elementBound;
      ctx.roundRect(x, y, w, h, radius);
      ctx.stroke();
    }

    this._innerElements.forEach(element => {
      const [x, y, w, h] = deserializeXYWH(element.xywh);
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate((element.rotate * Math.PI) / 180);
      ctx.roundRect(-w / 2, -h / 2, w, h, radius);
      ctx.translate(-x - w / 2, -y - h / 2);
      ctx.stroke();
    });
  }
}

export const EdgelessFrameManagerIdentifier =
  GfxExtensionIdentifier<EdgelessFrameManager>('frame-manager');

export class EdgelessFrameManager extends GfxExtension {
  static override key = 'frame-manager';

  private readonly _disposable = new DisposableGroup();

  /** Canvas elements added locally, waiting for the adoption microtask. */
  private readonly _pendingAdoptions: GfxPrimitiveElementModel[] = [];

  private _pendingAdoptionTicks = 0;

  /**
   * Every frame, in presentation order (`framePresentationComparator`): by
   * `presentationIndex`, and the legacy frames that have none AFTER the keyed
   * ones, ordered among themselves by their stacking `index`.
   */
  get frames() {
    return Object.values(this.gfx.doc.blocks.value)
      .map(({ model }) => model)
      .filter(isFrameBlock)
      .sort(EdgelessFrameManager.framePresentationComparator);
  }

  constructor(gfx: GfxController) {
    super(gfx);
    this._watchElementAdded();
    this._watchFrameMoved();
  }

  static framePresentationComparator<
    T extends
      | FrameBlockModel
      | { props: { index: string; presentationIndex?: string } },
  >(a: T, b: T) {
    function stringCompare(a: string, b: string) {
      if (a < b) return -1;
      if (a > b) return 1;
      return 0;
    }

    const isModel = (
      x:
        | FrameBlockModel
        | { props: { index: string; presentationIndex?: string } }
    ): x is FrameBlockModel => {
      return 'presentationIndex$' in x;
    };

    if (
      isModel(a) &&
      isModel(b) &&
      a.props.presentationIndex$.value &&
      b.props.presentationIndex$.value
    ) {
      return stringCompare(
        a.props.presentationIndex$.value,
        b.props.presentationIndex$.value
      );
    } else if (a.props.presentationIndex && b.props.presentationIndex) {
      return stringCompare(
        a.props.presentationIndex,
        b.props.presentationIndex
      );
    } else if (a.props.presentationIndex) {
      return -1;
    } else if (b.props.presentationIndex) {
      return 1;
    } else {
      return stringCompare(a.props.index, b.props.index);
    }
  }

  private _addChildrenToLegacyFrame(frame: FrameBlockModel) {
    if (frame.props.childElementIds !== undefined) return;
    const elements = this.getElementsInFrameBound(frame);
    const childElements = elements.filter(
      element => this.getParentFrame(element) === null && element !== frame
    );

    frame.addChildren(childElements);
  }

  private _addFrameBlock(bound: Bound) {
    const surfaceModel = this.gfx.surface as SurfaceBlockModel;
    const props = this.gfx.std
      .get(EditPropsStore)
      .applyLastProps('affine:frame', {
        // Translated HERE and once: the title is document content the moment
        // it lands (ADR 0023), so the host's catalogue is asked at placement
        // and never again — a renamed frame keeps its name.
        title: new Text(
          new Y.Text(
            translateKey(this.gfx.std, ...FRAME_SEED_NAME, {
              n: this.frames.length + 1,
            })
          )
        ),
        xywh: bound.serialize(),
        index: this.frameIndexAt(bound),
        presentationIndex: this.generatePresentationIndex(),
      });
    // The viewer's active layer, like every new model (ADR 0031 §6). Not
    // through the stamped CRUD `addBlock`: it would replace the index
    // `frameIndexAt` just chose.
    applyCreationLayer(this.gfx.std, props);

    const id = this.gfx.doc.addBlock('affine:frame', props, surfaceModel);
    const frameModel = this.gfx.getElementById(id);

    if (!frameModel || !isFrameBlock(frameModel)) {
      throw new BlockSuiteError(
        ErrorCode.GfxBlockElementError,
        'Frame model is not found'
      );
    }

    return frameModel;
  }

  /**
   * The index a frame gets when it is placed at `bound`.
   *
   * A frame's index is deliberately at the BACK of the stack, so it renders
   * behind everything it owns. On a bare canvas that is right. On a framework
   * board it is not: a Wardley map — a C4 board, a BPMN pool, any
   * `FrameworkBackgroundElementModel` — is an OPAQUE canvas element, so a
   * frame sent behind the whole surface goes behind the paint and only the
   * part overhanging the board stays visible. The back of the SURFACE and the
   * back of the BOARD are two different depths.
   *
   * So the frame lands just above the topmost background it covers, which is
   * still behind every artefact drawn on that board — the depth a Wardley zone
   * already needed, for the same reason, in #213. See
   * {@link indexOverBackgrounds}.
   */
  frameIndexAt(bound: Bound) {
    return (
      indexOverBackgrounds(stackedElementsOf(this.gfx), bound) ??
      this.gfx.layer.generateIndex(true)
    );
  }

  /**
   * A frame DROPPED onto a framework background is raised above it, exactly as
   * a frame drawn there is ({@link frameIndexAt}) — same gesture, arriving a
   * moment later.
   *
   * Only ever upwards, and only while the frame is actually BELOW a background
   * it overlaps. So a frame already above one is left alone (a drag writes an
   * index at most once, and only on the move that buries it), and undo is safe
   * for the same reason: the restored position is the one the frame came from,
   * where nothing overlapping was above it. A frame the author sent to the
   * back on purpose is only raised again if they move it — on a board, moving
   * a frame means wanting to see it.
   */
  private _watchFrameMoved() {
    this._disposable.add(
      this.gfx.doc.slots.blockUpdated.subscribe(payload => {
        if (
          payload.type !== 'update' ||
          !payload.isLocal ||
          payload.flavour !== 'affine:frame' ||
          payload.props.key !== 'xywh'
        ) {
          return;
        }

        const frame = this.gfx.getElementById(payload.id);
        // A nested frame keeps its parent's ordering: `compare` reads the
        // ancestor's index, so raising the child would change nothing.
        if (!frame || !isFrameBlock(frame) || frame.group !== null) return;

        const siblings = stackedElementsOf(this.gfx, frame);
        const box = frame.elementBound;
        const buried = siblings.some(
          element =>
            element.isBackground &&
            element.index > frame.index &&
            Bound.deserialize(element.xywh).isOverlapWithBound(box)
        );
        if (!buried) return;

        const over = indexOverBackgrounds(siblings, box);
        if (over !== null) {
          this.gfx.updateElement(frame, { index: over });
        }
      })
    );
  }

  private _watchElementAdded() {
    if (!this.gfx.surface) {
      return;
    }

    const { surface: surfaceModel, doc } = this.gfx;

    this._disposable.add(
      surfaceModel.elementAdded.subscribe(({ id, local }) => {
        const element = surfaceModel.getElementById(id);
        if (element && local && !surfaceModel.store.readonly) {
          // The entire frame detection logic must be in microtask for timing reasons:
          //
          // 1. For connectors: When elementAdded fires, connectors have invalid bounds [0,0,0,0]
          //    because their path/bounds are calculated in a separate microtask of updateConnectorPath by connector-watcher.
          //    We need to wait for that calculation to complete before frame detection.
          //
          // 2. For shapes: Although they have valid bounds immediately, processing them in microtask
          //    ensures consistent timing and allows other initialization to complete first.
          //
          // 3. Group compatibility: Some elements may need to establish their group relationships
          //    before being considered for frame membership.
          //
          // By embedding the entire logic in microtask (or right before the
          // undo step closes, when that comes first), we ensure:
          // - Connectors have proper bounds calculated (not [0,0,0,0])
          // - getFrameFromPoint() works correctly with valid element centers
          // - All element initialization is complete before frame detection
          //
          // One transaction (one update for the peers) adopts everything a
          // single transaction added — a paste of N elements no longer sends N
          // adoptions. Only the LAST microtask queued does the work, so each
          // element is decided no earlier than its own microtask would have
          // been, connector paths included.
          this._pendingAdoptions.push(element);
          this._pendingAdoptionTicks++;
          doc.beforeCapture(() => {
            if (--this._pendingAdoptionTicks > 0) return;

            const elements = this._pendingAdoptions.splice(0);
            // A microtask later: the document may be closed by now.
            if (surfaceModel.store.disposed || surfaceModel.store.readonly) {
              return;
            }
            const { frames } = this;
            doc.transact(() => {
              elements.forEach(element =>
                this._adoptIfInFrame(element, frames)
              );
            });
          });
        }
      })
    );

    this._disposable.add(
      doc.slots.blockUpdated.subscribe(payload => {
        // Local adds only, exactly like the canvas-element half above. A block
        // added by a remote peer was already adopted THERE: the frame's
        // `childElementIds` arrives with the same sync. Adopting it again here
        // is a duplicate write on every receiving peer — and a readonly viewer
        // cannot write at all, which is how this surfaced (#251). See #242 for
        // the rule: a cascade reacts to local transactions, the receiving peer
        // trusts the sync.
        if (!payload.isLocal || doc.readonly) return;

        if (
          payload.type === 'add' &&
          payload.model instanceof GfxBlockElementModel &&
          renderableInEdgeless(doc, surfaceModel, payload.model)
        ) {
          // Same guard as the canvas half: a block that already has a parent
          // (restored by undo with its group, or created by a transaction that
          // also wrote its container) is not the frame's to take. Adopting it
          // makes two containers claim one child, and the next duplicate
          // copies that child twice.
          if (payload.model.group) return;

          const frame = this.getFrameFromPoint(
            payload.model.elementBound.center,
            isFrameBlock(payload.model) ? [payload.model] : []
          );
          if (!frame) return;

          if (
            isFrameBlock(payload.model) &&
            payload.model.containsBound(frame.elementBound)
          ) {
            return;
          }
          // A block that encloses the frame is a backdrop, not frame content —
          // adopting it would bury the frame behind its own child (see
          // `_enclosesFrame`).
          if (this._enclosesFrame(payload.model, frame)) {
            return;
          }
          this._adoptNewlyCreatedElement(frame, payload.model);
        }
      })
    );
  }

  /** A canvas element just added locally: the frame under it adopts it. */
  private _adoptIfInFrame(element: GfxModel, frames: FrameBlockModel[]) {
    const { center } = element.elementBound;
    const frame = this.getFrameFromPoint(center, [], frames);
    if (!frame) return;

    // if the container created with a frame, skip it.
    if (isGfxGroupCompatibleModel(element) && element.hasChild(frame)) {
      return;
    }

    // Only add elements that aren't already grouped, and never let the frame
    // swallow a backdrop that encloses it (e.g. a Wardley map background the
    // frame was drawn on top of).
    if (!element.group && !this._enclosesFrame(element, frame)) {
      this._adoptNewlyCreatedElement(frame, element);
    }
  }

  /**
   * Whether `element` fully encloses `frame`.
   *
   * A frame always renders behind everything it owns (`compare` short-circuits
   * on the ancestor relationship, ignoring indexes) and "bring to front" only
   * reorders top-level siblings — a grouped child is no longer one. So if a
   * frame auto-adopted an element that encloses it (a Wardley map background
   * the frame was drawn on top of, matched only because its center happened to
   * fall inside the frame), the frame would be permanently buried behind its
   * own child with no way to raise it. Such a backdrop must never become frame
   * content. Mirrors the existing frame-inside-frame guard for canvas elements.
   */
  private _enclosesFrame(element: GfxModel, frame: FrameBlockModel) {
    // A framework background is never frame content, whatever its geometry:
    // the geometric test below has a hole (a frame TALLER than the map
    // satisfies center-in-frame adoption without being fully enclosed), and
    // since PF2 the model says outright what the geometry only hinted at.
    if (element instanceof FrameworkBackgroundElementModel) return true;
    return element.elementBound.contains(frame.elementBound);
  }

  /**
   * Adopt an element that was just created inside the frame's bounds.
   *
   * The element's index was generated in the top-level band; once it is
   * prefixed by the frame's back-of-stack index, it can tie with or sort
   * below its new siblings' indexes, making the render order degenerate
   * (broken by map iteration order on every layer rebuild). Reassign the
   * element an index strictly above all its siblings so a newly created
   * element always lands on top inside the frame — mirroring the behavior
   * outside frames. Frames themselves are skipped: a frame's index is
   * intentionally at the back so it renders behind its content.
   */
  private _adoptNewlyCreatedElement(frame: FrameBlockModel, element: GfxModel) {
    // An element that is ALREADY a child (undo re-add: childElementIds are
    // restored in the same transaction, observers fire after) keeps its
    // restored index — reindexing would corrupt undo and push a fresh op
    // onto the history stack. Only a genuinely new adoption is reindexed.
    const alreadyChild = frame.hasChild(element);

    this.addElementsToFrame(frame, [element]);

    if (alreadyChild || isFrameBlock(element) || !frame.hasChild(element)) {
      return;
    }

    const highestSibling = frame.childElements.reduce<string | null>(
      (max, child) =>
        child !== element && (max === null || child.index > max)
          ? child.index
          : max,
      null
    );

    if (highestSibling !== null && element.index <= highestSibling) {
      this.gfx.updateElement(element, {
        index: generateKeyBetween(highestSibling, null),
      });
    }
  }

  /**
   * Reset parent of elements to the frame
   */
  addElementsToFrame(frame: FrameBlockModel, elements: GfxModel[]) {
    if (frame.isLocked()) return;

    if (frame.props.childElementIds === undefined) {
      this._addChildrenToLegacyFrame(frame);
    }

    elements = elements.filter(
      el => el !== frame && !frame.childElements.includes(el)
    );

    if (elements.length === 0) return;

    frame.addChildren(elements);
  }

  createFrameOnBound(bound: Bound) {
    const frameModel = this._addFrameBlock(bound);

    this.addElementsToFrame(
      frameModel,
      getTopElements(this.getElementsInFrameBound(frameModel))
    );

    this.gfx.doc.captureSync();

    this.gfx.selection.set({
      elements: [frameModel.id],
      editing: false,
    });

    return frameModel;
  }

  createFrameOnElements(elements: GfxModel[]) {
    // make sure all elements are in the same level
    for (const element of elements) {
      if (element.group !== elements[0].group) return;
    }

    const parentFrameBound = this.getParentFrame(elements[0])?.elementBound;

    let bound = this.gfx.selection.selectedBound;

    if (parentFrameBound?.contains(bound)) {
      bound.x -= Math.min(0.5 * (bound.x - parentFrameBound.x), FRAME_PADDING);
      bound.y -= Math.min(0.5 * (bound.y - parentFrameBound.y), FRAME_PADDING);
      bound.w += Math.min(
        0.5 * (parentFrameBound.x + parentFrameBound.w - bound.x - bound.w),
        FRAME_PADDING
      );
      bound.h += Math.min(
        0.5 * (parentFrameBound.y + parentFrameBound.h - bound.y - bound.h),
        FRAME_PADDING
      );
    } else {
      bound = bound.expand(FRAME_PADDING);
    }

    const frameModel = this._addFrameBlock(bound);

    this.addElementsToFrame(frameModel, getTopElements(elements));

    this.gfx.doc.captureSync();

    this.gfx.selection.set({
      elements: [frameModel.id],
      editing: false,
    });

    return frameModel;
  }

  createFrameOnSelected() {
    return this.createFrameOnElements(this.gfx.selection.selectedElements);
  }

  createFrameOnViewportCenter(wh: [number, number]) {
    const center = this.gfx.viewport.center;
    const bound = new Bound(
      center.x - wh[0] / 2,
      center.y - wh[1] / 2,
      wh[0],
      wh[1]
    );

    this.createFrameOnBound(bound);
  }

  generatePresentationIndex() {
    const before =
      this.frames[this.frames.length - 1]?.props.presentationIndex ?? null;

    return generateKeyBetweenV2(before, null);
  }

  /**
   * Get all elements in the frame, there are three cases:
   * 1. The frame doesn't have `childElements`, return all elements in the frame bound but not owned by another frame.
   * 2. Return all child elements of the frame if `childElements` exists.
   */
  getChildElementsInFrame(frame: FrameBlockModel): GfxModel[] {
    if (frame.props.childElementIds === undefined) {
      return this.getElementsInFrameBound(frame).filter(
        element => this.getParentFrame(element) !== null
      );
    }

    const childElements = frame.childIds
      .map(id => this.gfx.getElementById(id))
      .filter(element => element !== null);

    return childElements as GfxModel[];
  }

  /**
   * Get all elements in the frame bound,
   * whatever the element already has another parent frame or not.
   */
  getElementsInFrameBound(frame: FrameBlockModel, fullyContained = true) {
    const bound = Bound.deserialize(frame.xywh);
    const elements: GfxModel[] = this.gfx.grid
      .search(bound, { strict: fullyContained })
      .filter(element => element !== frame);

    return elements;
  }

  /**
   * Get most top frame from the point. `frames` is listed and sorted on every
   * read: a caller with many points passes it.
   */
  getFrameFromPoint(
    [x, y]: IVec,
    ignoreFrames: FrameBlockModel[] = [],
    frames = this.frames
  ) {
    for (let i = frames.length - 1; i >= 0; i--) {
      const frame = frames[i];
      if (frame.includesPoint(x, y, {}) && !ignoreFrames.includes(frame)) {
        return frame;
      }
    }
    return null;
  }

  getParentFrame(element: GfxModel) {
    const container = element.group;
    return container && isFrameBlock(container) ? container : null;
  }

  /**
   * Give a `presentationIndex` to legacy frames, keeping their order — but
   * only on a document where NO frame has one yet. The comparator sorts
   * keyless frames AFTER keyed ones, so as soon as one frame is keyed the first
   * frame is keyed and this returns at once: a mix of keyed and keyless frames
   * is left as it is. In practice a loaded frame always carries a key (the
   * schema's default is written on load), so this only acts on a hand-built
   * store. Idempotent; writes through the props proxy.
   */
  refreshLegacyFrameOrder() {
    const frames = this.frames.splice(0, this.frames.length);

    let splitIndex = frames.findIndex(frame => frame.props.presentationIndex);
    if (splitIndex === 0) return;

    if (splitIndex === -1) splitIndex = frames.length;

    let afterPreIndex =
      frames[splitIndex]?.props.presentationIndex ||
      generateKeyBetweenV2(null, null);

    for (let index = splitIndex - 1; index >= 0; index--) {
      const preIndex = generateKeyBetweenV2(null, afterPreIndex);
      frames[index].props.presentationIndex = preIndex;
      afterPreIndex = preIndex;
    }
  }

  removeAllChildrenFromFrame(frame: FrameBlockModel) {
    this.gfx.doc.transact(() => {
      frame.props.childElementIds = {};
    });
  }

  removeFromParentFrame(element: GfxModel) {
    const parentFrame = this.getParentFrame(element);
    // oxlint-disable-next-line unicorn/prefer-dom-node-remove
    parentFrame?.removeChild(element);
  }

  override unmounted(): void {
    this._disposable.dispose();
  }
}

function areSetsEqual<T>(setA: Set<T>, setB: Set<T>) {
  if (setA.size !== setB.size) return false;
  for (const a of setA) if (!setB.has(a)) return false;
  return true;
}

export function isFrameBlock(element: unknown): element is FrameBlockModel {
  return !!element && (element as BlockModel).flavour === 'affine:frame';
}
