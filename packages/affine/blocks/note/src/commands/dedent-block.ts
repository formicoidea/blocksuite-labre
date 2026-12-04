import { ParagraphBlockModel } from '@labre/affine-model';
import {
  calculateCollapsedSiblings,
  correctNumberedListsOrderToPrev,
  matchModels,
} from '@labre/affine-shared/utils';
import type { Command } from '@labre/std';

/**
 * @example
 * before unindent:
 * - aaa
 *   - bbb
 *   - ccc|
 *     - ddd
 *   - eee
 *
 * after unindent:
 * - aaa
 *   - bbb
 * - ccc|
 *   - ddd
 *   - eee
 */
export const dedentBlock: Command<{
  blockId?: string;
  stopCapture?: boolean;
}> = (ctx, next) => {
  let { blockId } = ctx;
  const { std, stopCapture = true } = ctx;
  const { store } = std;
  if (!blockId) {
    const sel = std.selection.getGroup('note').at(0);
    blockId = sel?.blockId;
  }
  if (!blockId) return;
  const model = std.store.getBlock(blockId)?.model;
  if (!model) return;

  const parent = store.getParent(model);
  const grandParent = parent && store.getParent(parent);
  if (store.readonly || !parent || parent.role !== 'content' || !grandParent) {
    // Top most, can not unindent, do nothing
    return;
  }

  if (stopCapture) store.captureSync();

  if (
    matchModels(model, [ParagraphBlockModel]) &&
    model.props.type.startsWith('h') &&
    model.props.collapsed
  ) {
    const collapsedSiblings = calculateCollapsedSiblings(model);
    const last = collapsedSiblings.at(-1) ?? model;
    const nextSibling = store.getNext(last);
    store.moveBlocks([model, ...collapsedSiblings], grandParent, parent, false);
    // What followed the section, where it left and where it landed, follows
    // a different block now (#765, upstream AFFiNE#15968).
    if (nextSibling) correctNumberedListsOrderToPrev(store, nextSibling);
    const landedBefore = store.getNext(last);
    if (landedBefore) correctNumberedListsOrderToPrev(store, landedBefore);
    return next();
  }

  const nextSiblings = store.getNexts(model);
  try {
    store.moveBlocks(nextSiblings, model);
    store.moveBlocks([model], grandParent, parent, false);
  } catch {
    return;
  }
  // The siblings that became children restart from what precedes them there,
  // the dedented block continues the series it joins (#765, upstream
  // AFFiNE#15968).
  const firstNextSibling = nextSiblings.at(0);
  if (firstNextSibling)
    correctNumberedListsOrderToPrev(store, firstNextSibling);
  correctNumberedListsOrderToPrev(store, model);

  return next();
};
