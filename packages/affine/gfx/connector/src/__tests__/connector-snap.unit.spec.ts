/**
 * The decision under a connector's Shift snap (#843, ported from upstream
 * toeverything/AFFiNE#16056): `resolveConnectorDragPoint` says where the
 * dragged end goes and whether it is snapped — and a snapped end is a FREE
 * end, which is why `snapped` means "Shift is held", a zero-length drag
 * included. Both the connector tool and the endpoint handle obey it, so the
 * contract is held here once, around a fixed origin.
 *
 * The diagonal tie break is the part a reader would delete as noise: on a
 * 45 degree step the two offsets are equal up to float noise, the curve and
 * orthogonal generators pick their orientation by comparing them, and an
 * unbroken tie flips that choice from one pointer move to the next.
 */
import { describe, expect, test } from 'vitest';

import { resolveConnectorDragPoint } from '../connector-snap.js';

describe('resolveConnectorDragPoint', () => {
  test('leaves the point untouched and reports not snapped without shift', () => {
    const result = resolveConnectorDragPoint({
      origin: [0, 0],
      point: [103, 47],
      shift: false,
    });

    expect(result).toEqual({ point: [103, 47], snapped: false });
  });

  test('a zero-length drag with shift yields the unchanged point as a free target', () => {
    // `snapped` means "shift is held", so the target stays free (unbound)
    // even when there is no angle to snap to.
    const result = resolveConnectorDragPoint({
      origin: [10, 10],
      point: [10, 10],
      shift: true,
    });

    expect(result).toEqual({ point: [10, 10], snapped: true });
  });
});

describe('resolveConnectorDragPoint diagonal tie break', () => {
  const offsets = (origin: number[], point: number[]) => [
    point[0] - origin[0],
    point[1] - origin[1],
  ];

  test.each([
    [45, 1, 1],
    [135, -1, 1],
    [-135, -1, -1],
    [-45, 1, -1],
  ])(
    'makes the horizontal offset strictly larger at %i degrees',
    (angle, signX, signY) => {
      const origin = [123.456789, -987.654321];
      const radian = (angle * Math.PI) / 180;
      const { point } = resolveConnectorDragPoint({
        origin: [origin[0], origin[1]],
        point: [
          origin[0] + 200 * Math.cos(radian),
          origin[1] + 200 * Math.sin(radian),
        ],
        shift: true,
      });

      const [dx, dy] = offsets(origin, point);
      // directions are preserved
      expect(Math.sign(dx)).toBe(signX);
      expect(Math.sign(dy)).toBe(signY);
      // the tie is broken by more than the router's 0.01 rounding can undo
      expect(Math.abs(dx) - Math.abs(dy)).toBeGreaterThan(0.02);
      // and stays far below a visible distance
      expect(Math.abs(dx) - Math.abs(dy)).toBeLessThan(0.1);
    }
  );
});
