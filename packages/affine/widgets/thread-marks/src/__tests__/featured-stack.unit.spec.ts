/**
 * Two featured passages, one inside the other (labre P6, recette): a group
 * and one of its lines featured on its own. Both flags must show and open
 * their own entry.
 *
 * ## What it would have caught
 *
 * - The line's flag drawn on the group's, the first line of a group being
 *   both: one flag visible, the other unreachable.
 * - Flags a row apart moved for nothing, or a frame's flag moved.
 * - The inner passage taking the top spot from the group.
 */
import type { FeaturedEntry } from '@labre/affine-shared/services';
import { describe, expect, it } from 'vitest';

import {
  type FeaturedMarkPlace,
  type PlacedFeaturedMark,
  stackFeaturedBadges,
} from '../featured-widget.js';

const entry = (id: string): FeaturedEntry => ({
  id,
  target: { kind: 'blocks', blockIds: [id] },
});

const bar = (id: string, top: number, height: number): PlacedFeaturedMark => ({
  entry: entry(id),
  place: { shape: 'bar', x: 0, top, height, badgeX: 500 },
});

const badgeTop = ({ place }: PlacedFeaturedMark) =>
  (place as FeaturedMarkPlace & { shape: 'bar' }).badgeTop ??
  (place as FeaturedMarkPlace & { shape: 'bar' }).top;

describe('stackFeaturedBadges', () => {
  it('moves the line under the group it starts, whatever the order', () => {
    const [line, group] = stackFeaturedBadges([
      bar('line', 100, 24),
      bar('group', 100, 72),
    ]);
    expect(badgeTop(group!)).toBe(100);
    expect(badgeTop(line!)).toBe(128);
  });

  it('pushes a whole column down, one row each', () => {
    const tops = stackFeaturedBadges([
      bar('a', 100, 96),
      bar('b', 100, 48),
      bar('c', 110, 24),
    ]).map(badgeTop);
    expect(tops).toEqual([100, 128, 156]);
  });

  it('leaves apart flags and frames where they are', () => {
    const frame: PlacedFeaturedMark = {
      entry: entry('f'),
      place: { shape: 'frame', x: 480, y: 100, width: 10, height: 10 },
    };
    const placed = [bar('a', 100, 24), bar('b', 140, 24), frame];
    expect(stackFeaturedBadges(placed)).toEqual(placed);
  });
});
