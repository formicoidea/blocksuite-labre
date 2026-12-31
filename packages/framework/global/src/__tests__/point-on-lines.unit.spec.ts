/**
 * A freehand stroke of a single point answers a hit test like any other.
 *
 * A click of the pen stores one point, and so does a stroke stopped by a page
 * locked under it. The hit test read a second one: moving the pointer over the
 * canvas threw on every move.
 */
import { describe, expect, test } from 'vitest';

import { Bound } from '../gfx/index.js';
import { isPointOnlines } from '../gfx/math.js';

describe('isPointOnlines', () => {
  const hit = (points: [number, number][], point: [number, number]) =>
    isPointOnlines(new Bound(100, 100, 4, 4), points, 0, point, 10);

  test('a dot', () => {
    expect(hit([[2, 2]], [105, 105])).toBe(true);
    expect(hit([[2, 2]], [150, 105])).toBe(false);
  });

  test('a line', () => {
    const line: [number, number][] = [
      [0, 0],
      [100, 0],
    ];
    expect(hit(line, [150, 105])).toBe(true);
    expect(hit(line, [150, 150])).toBe(false);
  });
});
