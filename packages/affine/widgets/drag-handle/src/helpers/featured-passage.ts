import {
  FeaturedProvider,
  resolveFeaturedTarget,
} from '@labre/affine-shared/services';
import type { BlockStdScope } from '@labre/std';

/**
 * The widest featured passage (labre P6) holding `blockId`, its live block
 * ids in document order; `null` when the block is in none. The handle of a
 * featured line is the passage's: one blue stroke over the whole group, like
 * the handle of a multi-block selection, and a drag moves the group. Of two
 * nested passages, the group wins; the line keeps its own flag.
 */
export function featuredPassageOf(
  std: Pick<BlockStdScope, 'getOptional' | 'store'>,
  blockId: string
): readonly string[] | null {
  const entries = std.getOptional(FeaturedProvider)?.featured$.value ?? [];
  return entries
    .map(({ target }) => resolveFeaturedTarget(std.store, target))
    .filter(live => live?.kind === 'blocks')
    .map(live => live.blockIds)
    .filter(ids => ids.includes(blockId))
    .reduce<readonly string[] | null>(
      (widest, ids) => (!widest || ids.length > widest.length ? ids : widest),
      null
    );
}

/**
 * The blocks the handle acts on (its rect, its click, its drag), given the
 * selected blocks: the selection when it holds the anchor, else the anchor.
 * A featured passage is one unit (#914): a selection kept inside it (a caret,
 * a range or blocks within its lines) does not split it, the handle takes the
 * whole passage; a selection reaching beyond it still wins, the reader chose
 * it. One rule for the three paths, so they never disagree.
 */
export function handleTargetBlocks<T extends Node & { blockId: string }>(
  anchor: T,
  passage: T[] | null,
  selected: T[] = []
): T[] {
  const holdsAnchor = selected.some(block => block.blockId === anchor.blockId);
  if (!passage) return holdsAnchor ? selected : [anchor];
  // A line's children are the passage's too: a range starting in a list
  // line's child resolves to that child, never to the line.
  const inPassage = selected.every(block =>
    passage.some(line => line.contains(block))
  );
  return holdsAnchor && !inPassage ? selected : passage;
}
