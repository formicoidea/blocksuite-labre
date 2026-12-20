/**
 * The drag handle of a featured line is its passage's (labre P6, recette):
 * the hover handle, grey and beside the passage's blue bar, hid it.
 *
 * ## What it would have caught
 *
 * - A line of a featured group handled alone: the handle a short stroke on
 *   that line, the drag moving one line of the group.
 * - Of a group and one of its lines featured on its own, the line's handle
 *   chosen: the stroke would stop short of the group.
 * - A block no longer in the document counted, or a frame taken for a
 *   passage of blocks.
 * - A handle turned blue with no seam registered.
 * - #914: a caret or a range kept inside the passage splitting it, the
 *   handle and its drag covering the selected line alone; or, the other
 *   way, a selection reaching beyond the passage no longer winning.
 */
import {
  type FeaturedEntry,
  FeaturedProvider,
} from '@labre/affine-shared/services';
import { signal } from '@preact/signals-core';
import { describe, expect, it } from 'vitest';

import {
  featuredPassageOf,
  handleTargetBlocks,
} from '../helpers/featured-passage.js';

function scope(entries: FeaturedEntry[] | null, present: string[]) {
  const featured$ = signal<readonly FeaturedEntry[]>(entries ?? []);
  return {
    getOptional: (id: unknown) =>
      id === FeaturedProvider && entries
        ? { featured$, feature: () => {} }
        : null,
    store: { getModelById: (id: string) => (present.includes(id) ? {} : null) },
  } as unknown as Parameters<typeof featuredPassageOf>[0];
}

const blocks = (id: string, ...blockIds: string[]): FeaturedEntry => ({
  id,
  target: { kind: 'blocks', blockIds },
});

describe('featuredPassageOf', () => {
  it('gives the whole group for any of its lines', () => {
    const std = scope([blocks('g', 'a', 'b', 'c')], ['a', 'b', 'c']);
    expect(featuredPassageOf(std, 'b')).toEqual(['a', 'b', 'c']);
  });

  it('prefers the group over a line featured on its own inside it', () => {
    const std = scope([blocks('line', 'b'), blocks('g', 'a', 'b')], ['a', 'b']);
    expect(featuredPassageOf(std, 'b')).toEqual(['a', 'b']);
  });

  it('drops what is gone and ignores frames and other blocks', () => {
    const std = scope(
      [
        blocks('g', 'a', 'gone'),
        { id: 'f', target: { kind: 'frame', frameId: 'a' } },
      ],
      ['a', 'z']
    );
    expect(featuredPassageOf(std, 'a')).toEqual(['a']);
    expect(featuredPassageOf(std, 'z')).toBeNull();
  });

  it('is null without the seam', () => {
    expect(featuredPassageOf(scope(null, ['a']), 'a')).toBeNull();
  });
});

describe('handleTargetBlocks', () => {
  // Real elements: a passage holds its lines' children too (Node.contains).
  const block = (blockId: string) =>
    Object.assign(document.createElement('div'), { blockId });
  const [a, b, c, detail] = ['a', 'b', 'c', 'detail'].map(block);
  a!.append(detail!);
  const passage = [a!, b!];

  it('takes the whole passage for a selection kept inside it', () => {
    expect(handleTargetBlocks(b!, passage, [b!])).toBe(passage);
    expect(handleTargetBlocks(b!, passage, [a!, b!])).toBe(passage);
    expect(handleTargetBlocks(b!, passage)).toBe(passage);
  });

  it('counts a child of a passage line as inside the passage', () => {
    expect(handleTargetBlocks(b!, passage, [detail!, b!])).toBe(passage);
  });

  it('keeps a selection reaching beyond the passage', () => {
    const selected = [b!, c!];
    expect(handleTargetBlocks(b!, passage, selected)).toBe(selected);
  });

  it('takes the passage when the selection is elsewhere', () => {
    expect(handleTargetBlocks(b!, passage, [c!])).toBe(passage);
  });

  it('leaves an ordinary block as it was', () => {
    const selected = [b!, c!];
    expect(handleTargetBlocks(c!, null, selected)).toBe(selected);
    expect(handleTargetBlocks(c!, null, [a!])).toEqual([c]);
    expect(handleTargetBlocks(c!, null)).toEqual([c]);
  });
});
