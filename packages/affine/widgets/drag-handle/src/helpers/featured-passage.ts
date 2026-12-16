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
