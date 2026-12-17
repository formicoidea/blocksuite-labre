import { FrameBlockModel } from '@labre/affine-model';
import { createIdentifier } from '@labre/global/di';
import { Bound } from '@labre/global/gfx';
import { BlockSelection, type BlockStdScope, TextSelection } from '@labre/std';
import { GfxControllerIdentifier } from '@labre/std/gfx';
import type { BlockModel, ExtensionType, Store } from '@labre/store';
import type { ReadonlySignal } from '@preact/signals-core';

import { getSelectedBlocksCommand } from '../commands/index.js';
import { isInsideEdgelessEditor } from '../utils/index.js';
import { truncateThreadExcerpt } from './thread-marks-service.js';
import type { ChromeWording } from './translation-service/index.js';

/**
 * What a "Feature in workspace" points at (labre PRD Dashboard V3, lot C,
 * plan P6): blocks of a page or of a record's page, in document order, or one
 * canvas frame. Ids only, the ones the library already gives: the host stores
 * them as they are and hands them back.
 *
 * Nothing is written to the document, ever (the ADR 0038 rule, which this
 * seam mirrors): the object, its attributions, its event in the document's
 * thread and every right belong to the host.
 */
export type FeaturedTarget =
  | { kind: 'blocks'; blockIds: readonly string[] }
  | { kind: 'frame'; frameId: string };

/** One featured passage of the mounted document, as the host knows it. */
export interface FeaturedEntry {
  /** The host's id for the object; handed back by `open`. */
  id: string;
  target: FeaturedTarget;
  /**
   * This reader may remove the entry, for everyone: a featured passage is one
   * shared object, its author a mere detail. `true`: the gesture on exactly
   * this target removes it and the menus show it on. Absent or `false`: the
   * gesture features again, which the host's idempotency key makes a no-op.
   */
  canRemove?: boolean;
}

/**
 * What the library hands the host on "Feature in workspace". `key` is the
 * same for the same selection of the same document, whoever sends it and
 * however often: the host's idempotency key, so a repeated gesture or a
 * replayed request adds an attribution, never a second entry (C1, C6).
 *
 * No excerpt rides along on purpose (C3, C5): a copy would be shown stale
 * after a correction. The host reads the live one with `featuredExcerpt`.
 */
export interface FeatureRequest {
  docId: string;
  key: string;
  target: FeaturedTarget;
}

/**
 * The "Mise en avant" seam: the host owns the objects, the library offers the
 * gesture, draws the marks of what the host says is featured and brings a
 * reader back to the exact target.
 *
 * Absent or `null`: no mark is drawn, no toolbar entry and no shortcut does
 * anything.
 */
export interface FeaturedService {
  /**
   * The featured passages of the mounted document, already filtered by the
   * host for this reader. Read reactively. A target the editor cannot find
   * is not drawn, never an error; one that lost some of its blocks is drawn
   * on the rest (C5).
   */
  featured$: ReadonlySignal<readonly FeaturedEntry[]>;
  /** Feature a target. Rights, attribution and the event are the host's. */
  feature(request: FeatureRequest): void;
  /** A mark was activated: show the entry (its event in the thread). */
  open?(entryId: string): void;
  /**
   * Remove an entry, for everyone. Called only for an entry that says
   * `canRemove`, on a writable document. Absent: the gesture only ever
   * features.
   */
  unfeature?(entryId: string): void;
}

export const FeaturedProvider =
  createIdentifier<FeaturedService>('LabreFeatured');

/**
 * Host seam: the host's featured passages, or `null` to say there are none.
 * `di.override` like `ThreadMarksExtension`, so a later registration wins.
 */
export function FeaturedExtension(
  service: FeaturedService | null
): ExtensionType {
  return {
    setup: di => {
      di.override(FeaturedProvider, () => service as FeaturedService);
    },
  };
}

/** "Feature in workspace": the toolbar entry, the command and its tooltip. */
export const FEATURED_FEATURE: ChromeWording = [
  'com.labre.featured.feature',
  'Feature in workspace',
];

/** The same entry when the exact target is featured and may be removed. */
export const FEATURED_UNFEATURE: ChromeWording = [
  'com.labre.featured.unfeature',
  'Stop featuring in workspace',
];

/** The accessible name of a mark, shown beside it on hover and focus. */
export const FEATURED_MARK: ChromeWording = [
  'com.labre.featured.mark',
  'Featured in workspace',
];

/** Containers a passage never is: the page, the canvas, a note as a whole. */
const NOT_A_BLOCK_TARGET = new Set([
  'affine:page',
  'affine:surface',
  'affine:note',
]);

/**
 * The selected ids as a passage: in document order, the containers dropped,
 * and a block whose ancestor is selected folded into it. Two gestures over
 * the same blocks therefore give the same target, whatever the order the
 * selection was made in.
 */
export function orderFeaturedBlocks(
  store: Pick<Store, 'root'>,
  ids: Iterable<string>
): string[] {
  const wanted = new Set(ids);
  const ordered: string[] = [];
  const visit = (model: BlockModel) => {
    if (wanted.has(model.id) && !NOT_A_BLOCK_TARGET.has(model.flavour)) {
      ordered.push(model.id);
      return;
    }
    model.children.forEach(visit);
  };
  if (store.root) visit(store.root);
  return ordered;
}

/** The host's idempotency key for a target of a document. */
export function featuredKey(docId: string, target: FeaturedTarget): string {
  return target.kind === 'frame'
    ? `${docId}:frame:${target.frameId}`
    : `${docId}:blocks:${target.blockIds.join(',')}`;
}

/**
 * What is left of a target in this document: the blocks still there, the
 * frame if it still is one. `null` when nothing is left, which is the host's
 * cue that the last target disappeared (C5).
 */
export function resolveFeaturedTarget(
  store: Pick<Store, 'getModelById'>,
  target: FeaturedTarget
): FeaturedTarget | null {
  if (target.kind === 'frame') {
    const model = store.getModelById(target.frameId);
    return model instanceof FrameBlockModel ? target : null;
  }
  const blockIds = target.blockIds.filter(id => store.getModelById(id));
  if (blockIds.length === 0) return null;
  return blockIds.length === target.blockIds.length
    ? target
    : { kind: 'blocks', blockIds };
}

/**
 * The view a target lives in: the host opens the document in it first. A
 * passage's blocks may also be revealed on the canvas, in their note: a host
 * already there tries `revealFeaturedTarget` before switching.
 */
export function featuredTargetMode(
  target: FeaturedTarget
): 'page' | 'edgeless' {
  return target.kind === 'frame' ? 'edgeless' : 'page';
}

function blockText(model: BlockModel, parts: string[]) {
  const own = model.text?.toString() ?? '';
  if (own.trim()) parts.push(own);
  model.children.forEach(child => blockText(child, parts));
}

/**
 * The live text of a target, cut like a thread excerpt (280 code points):
 * the blocks' text and their descendants', or the frame's title. Read from
 * the store, so a host can compute it on a document it has not mounted.
 * Empty when the target says nothing in words (an image, an untitled frame)
 * or no longer resolves.
 */
export function featuredExcerpt(
  store: Pick<Store, 'getModelById'>,
  target: FeaturedTarget
): string {
  const live = resolveFeaturedTarget(store, target);
  if (!live) return '';
  if (live.kind === 'frame') {
    const frame = store.getModelById(live.frameId) as FrameBlockModel;
    return truncateThreadExcerpt(frame.props.title.toString());
  }
  const parts: string[] = [];
  live.blockIds.forEach(id => {
    const model = store.getModelById(id);
    if (model) blockText(model, parts);
  });
  return truncateThreadExcerpt(parts.join(' '));
}

/**
 * The passage the current selection speaks for, or `null`:
 *
 * - on the canvas, exactly one selected frame (a selection of anything else
 *   features nothing: C1 offers frames on the canvas);
 * - selected blocks, in either view (blocks of a note being edited on the
 *   canvas included);
 * - a text selection: the blocks it covers, whole. A caret is no selection.
 */
export function featuredTargetOf(std: BlockStdScope): FeaturedTarget | null {
  const gfx = std.getOptional(GfxControllerIdentifier);
  if (gfx && isInsideEdgelessEditor(std.host) && !gfx.selection.editing) {
    const selected = gfx.selection.selectedElements;
    if (selected.length > 0) {
      const [model] = selected;
      return selected.length === 1 && model instanceof FrameBlockModel
        ? { kind: 'frame', frameId: model.id }
        : null;
    }
  }

  let ids = std.selection.filter(BlockSelection).map(s => s.blockId);
  if (ids.length === 0) {
    const text = std.selection.find(TextSelection);
    if (!text || text.isCollapsed()) return null;
    const [, { selectedBlocks }] = std.command.exec(getSelectedBlocksCommand, {
      textSelection: text,
      types: ['text'],
    });
    ids = selectedBlocks?.map(block => block.model.id) ?? [];
  }
  const blockIds = orderFeaturedBlocks(std.store, ids);
  return blockIds.length > 0 ? { kind: 'blocks', blockIds } : null;
}

/**
 * The same target: the same frame, or the same SET of blocks, order ignored.
 * Not `featuredKey`: the host matches a selection as a sorted id set, so an
 * entry stored in another order, or an id holding a comma, must still match.
 */
export function sameFeaturedTarget(
  a: FeaturedTarget,
  b: FeaturedTarget
): boolean {
  if (a.kind === 'frame') {
    return b.kind === 'frame' && a.frameId === b.frameId;
  }
  if (b.kind === 'frame') return false;
  const ids = new Set(a.blockIds);
  const other = new Set(b.blockIds);
  return ids.size === other.size && [...ids].every(id => other.has(id));
}

/**
 * The entry of EXACTLY this target that the reader may remove, if the host
 * can remove one. A line inside a featured group, or a group around a
 * featured line, is another target, so toggling one never touches the other.
 * Reads `featured$`, so a caller in an effect follows it.
 */
export function removableFeaturedEntry(
  service: FeaturedService,
  target: FeaturedTarget
): FeaturedEntry | null {
  if (!service.unfeature) return null;
  return (
    service.featured$.value.find(
      entry =>
        entry.canRemove === true && sameFeaturedTarget(entry.target, target)
    ) ?? null
  );
}

/**
 * The entry the next gesture on the current selection would remove, or
 * `null` when it would feature: the menus' checked state. Never one on a
 * read-only document.
 */
export function removableFeaturedEntryOfSelection(
  std: BlockStdScope
): FeaturedEntry | null {
  const service = std.getOptional(FeaturedProvider);
  if (!service || std.store.readonly) return null;
  const target = featuredTargetOf(std);
  return target ? removableFeaturedEntry(service, target) : null;
}

/**
 * Toggle the current selection, if the seam is there, the document writable
 * and the selection a passage: remove its entry, for everyone, when the
 * reader may; feature it otherwise. Returns whether the host was called.
 */
export function featureSelection(std: BlockStdScope): boolean {
  const service = std.getOptional(FeaturedProvider);
  if (!service || std.store.readonly) return false;
  const target = featuredTargetOf(std);
  if (!target) return false;
  const removable = removableFeaturedEntry(service, target);
  if (removable) {
    service.unfeature?.(removable.id);
    return true;
  }
  const docId = std.store.id;
  service.feature({ docId, key: featuredKey(docId, target), target });
  return true;
}

/** Room left around a revealed frame, in screen pixels. */
const FRAME_REVEAL_PADDING: [number, number, number, number] = [40, 40, 40, 40];
/** A revealed passage is read at 100% at most: one line never fills a screen. */
const PASSAGE_REVEAL_MAX_ZOOM = 1;

/**
 * Bring the reader back to the exact target, the host having opened the
 * document in `featuredTargetMode(target)`: the same blocks selected and
 * scrolled to, or the frame fitted and selected. On the canvas, a passage's
 * blocks are fitted in their note (at 100% at most) and selected. What
 * disappeared is left out; returns `false` when nothing is left or the view
 * does not show it (a frame in the page, blocks of a note the canvas hides).
 */
export function revealFeaturedTarget(
  std: BlockStdScope,
  target: FeaturedTarget
): boolean {
  const live = resolveFeaturedTarget(std.store, target);
  if (!live) return false;
  const edgeless = isInsideEdgelessEditor(std.host);

  if (live.kind === 'frame') {
    const gfx = std.getOptional(GfxControllerIdentifier);
    const frame = gfx?.getElementById(live.frameId);
    if (!gfx || !(frame instanceof FrameBlockModel) || !edgeless) return false;
    gfx.viewport.setViewportByBound(frame.elementBound, FRAME_REVEAL_PADDING);
    gfx.selection.set({ elements: [frame.id] });
    return true;
  }

  if (edgeless && !fitBlocksOnCanvas(std, live.blockIds)) return false;
  std.selection.setGroup(
    'note',
    live.blockIds.map(blockId =>
      std.selection.create(BlockSelection, { blockId })
    )
  );
  if (edgeless) return true;
  const [first] = live.blockIds;
  const block = first ? std.view.getBlock(first) : null;
  block?.scrollIntoView({ block: 'center' });
  return true;
}

/**
 * Centre the canvas on the blocks as their note draws them; `false` when
 * none is drawn. Their client box gives their model bound, the note's own
 * scale included (the scroll anchoring widget does the same).
 */
function fitBlocksOnCanvas(
  std: BlockStdScope,
  blockIds: readonly string[]
): boolean {
  const gfx = std.getOptional(GfxControllerIdentifier);
  const rects = blockIds.flatMap(id => {
    const rect = std.view.getBlock(id)?.getBoundingClientRect();
    return rect && (rect.width > 0 || rect.height > 0) ? [rect] : [];
  });
  if (!gfx || rects.length === 0) return false;
  const { viewport } = gfx;
  const left = Math.min(...rects.map(rect => rect.left));
  const top = Math.min(...rects.map(rect => rect.top));
  const right = Math.max(...rects.map(rect => rect.right));
  const bottom = Math.max(...rects.map(rect => rect.bottom));
  const [x, y] = viewport.toModelCoordFromClientCoord([left, top]);
  const { zoom, centerX, centerY } = viewport.getFitToScreenData(
    new Bound(
      x,
      y,
      (right - left) / viewport.zoom,
      (bottom - top) / viewport.zoom
    ),
    FRAME_REVEAL_PADDING,
    PASSAGE_REVEAL_MAX_ZOOM
  );
  viewport.setViewport(zoom, [centerX, centerY]);
  return true;
}
