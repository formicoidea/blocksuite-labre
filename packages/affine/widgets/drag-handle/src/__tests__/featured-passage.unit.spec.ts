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
 */
import {
  type FeaturedEntry,
  FeaturedProvider,
} from '@labre/affine-shared/services';
import { signal } from '@preact/signals-core';
import { describe, expect, it } from 'vitest';

import { featuredPassageOf } from '../helpers/featured-passage.js';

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
