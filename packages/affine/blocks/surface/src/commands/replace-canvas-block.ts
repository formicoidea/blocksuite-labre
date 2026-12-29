import type { BlockStdScope } from '@labre/std';
import {
  type GfxBlockElementModel,
  GfxControllerIdentifier,
  type GfxModel,
  isStoredHiddenForEveryone,
} from '@labre/std/gfx';

import {
  applyCreationLayer,
  sourceLayerOf,
} from '../extensions/user-layers/creation.js';
import type { SurfaceBlockModel } from '../surface-model.js';
import { reassociateConnectors } from './reassociate-connectors.js';

/**
 * Give `newModel` the connectors and the container of `oldModel`, then delete
 * `oldModel`. Runs inside the caller's transaction.
 */
export function handOver(
  std: BlockStdScope,
  surface: SurfaceBlockModel,
  oldModel: GfxModel,
  newModel: GfxModel
) {
  if (std.store.readonly || oldModel.id === newModel.id) return;
  reassociateConnectors(surface, oldModel.id, newModel.id);

  const container = oldModel.group;
  // A frame adopts any block added over it, which `oldModel` may not be in:
  // kept, that would make two containers claim the new model.
  const adopter = newModel.group;
  if (adopter && adopter !== container) {
    // oxlint-disable-next-line unicorn/prefer-dom-node-remove
    adopter.removeChild(newModel);
  }
  if (container) {
    // In before out: a group seen empty is deleted.
    container.addChild(newModel);
    // oxlint-disable-next-line unicorn/prefer-dom-node-remove
    container.removeChild(oldModel);
  }

  if (surface.hasElementById(oldModel.id)) {
    surface.deleteElement(oldModel.id);
  } else {
    std.store.deleteBlock(oldModel as GfxBlockElementModel);
  }
}

/**
 * THE way to put a block of another flavour in place of a canvas model (a view
 * change, a « Turn into », a « Replace »): one undo step, and nothing written
 * when it answers `null` (read-only, `old` gone, a flavour the schema refuses).
 *
 * `props` are the caller's (`xywh`, style, caption, url…). Inherited over them:
 * depth, rotation, layer (ADR 0031 §6), comments, "Hide for everyone",
 * connectors, and the group or frame. Not inherited, on purpose: the lock (a
 * locked model offers no conversion), `meta:*`, the viewer's local hide, and the
 * selection, which is the caller's.
 *
 * Never call it inside a transaction: a block added there has no model yet.
 */
export function replaceCanvasBlock(
  std: BlockStdScope,
  old: GfxModel,
  flavour: string,
  props: Record<string, unknown>,
  options?: { childrenCopiedToLinkedDoc: true }
): string | null {
  const { store } = std;
  const surface = std.get(GfxControllerIdentifier)
    .surface as SurfaceBlockModel | null;
  if (store.readonly || !surface || 'id' in props) return null;
  const block = store.getModelById(old.id);
  if (!surface.hasElementById(old.id) && !block) return null;
  // Deleting the source recursively deletes its children. Only the note
  // conversion already saved their contents in a new document.
  if (
    block?.children.length &&
    !(block.flavour === 'affine:note' && options?.childrenCopiedToLinkedDoc)
  )
    return null;

  const { index, rotate } = old;
  const { comments } =
    (old as { props?: { comments?: Record<string, boolean> } }).props ?? {};
  const placed: Record<string, unknown> = {
    ...props,
    index,
    layer: sourceLayerOf(old),
  };
  applyCreationLayer(std, placed);
  // An absent key stays absent: it would be stored otherwise.
  if (comments && Object.keys(comments).length > 0) {
    placed.comments = { ...comments };
  }
  if (isStoredHiddenForEveryone(old)) placed.hiddenForEveryone = true;

  store.captureSync();
  const id = store.addBlock(flavour, placed, surface);
  // `addBlock` answers an id even when the schema refused the block (#418).
  const created = store.getModelById(id) as GfxBlockElementModel | null;
  if (!created || id === old.id) return null;

  store.transact(() => {
    handOver(std, surface, old, created);
    // The frame that adopted it raised it above its siblings.
    if (created.index !== index) created.index = index;
    // Written by the model, which knows whether its flavour stores one.
    if (rotate) created.rotate = rotate;
  });
  return id;
}
