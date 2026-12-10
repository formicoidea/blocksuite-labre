/**
 * `snapPointToAngle`, the geometry under a connector's Shift snap (#843,
 * ported from upstream toeverything/AFFiNE#16056): the free end rotates about
 * the other end onto the nearest 15 degree step and keeps its distance. The
 * connector package only decides WHERE the origin is; every angle it draws
 * comes from here, so the rounding at a step's midpoint, the quadrants and the
 * zero-length case are held here once.
 */
import { describe, expect, test } from 'vitest';

import { snapPointToAngle } from '../gfx/math.js';
import { type IVec } from '../gfx/model/vec.js';

const polar = (radius: number, degrees: number): IVec => [
  radius * Math.cos((degrees * Math.PI) / 180),
  radius * Math.sin((degrees * Math.PI) / 180),
];

const distanceBetween = (a: IVec, b: IVec) =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);

const angleOf = (origin: IVec, point: IVec) =>
  (Math.atan2(point[1] - origin[1], point[0] - origin[0]) * 180) / Math.PI;

describe('snapPointToAngle', () => {
  test('keeps a point already on a 15 degree increment', () => {
    const [x, y] = snapPointToAngle([0, 0], [10, 0]);
    expect(x).toBeCloseTo(10);
    expect(y).toBeCloseTo(0);
  });

  test('snaps a slightly off-axis point onto the x axis', () => {
    const [x, y] = snapPointToAngle([0, 0], [100, 5]);
    expect(x).toBeCloseTo(Math.hypot(100, 5));
    expect(y).toBeCloseTo(0);
  });

  test('snaps to 45 degrees', () => {
    const [x, y] = snapPointToAngle([0, 0], [100, 95]);
    const expected = Math.hypot(100, 95) / Math.SQRT2;
    expect(x).toBeCloseTo(expected);
    expect(y).toBeCloseTo(expected);
  });

  test('rounds to the nearest increment around the boundary', () => {
    // 7 degrees is closer to 0 than to 15
    const below = snapPointToAngle([0, 0], polar(100, 7));
    expect(angleOf([0, 0], below)).toBeCloseTo(0);
    // 8 degrees is closer to 15 than to 0
    const above = snapPointToAngle([0, 0], polar(100, 8));
    expect(angleOf([0, 0], above)).toBeCloseTo(15);
  });

  test('preserves the distance to the origin', () => {
    const point: IVec = [37, -91];
    const snapped = snapPointToAngle([0, 0], point);
    expect(distanceBetween([0, 0], snapped)).toBeCloseTo(
      distanceBetween([0, 0], point)
    );
  });

  test('returns the point unchanged when it coincides with the origin', () => {
    expect(snapPointToAngle([5, 5], [5, 5])).toEqual([5, 5]);
  });

  test('snaps around a non-zero origin', () => {
    const origin: IVec = [100, 200];
    const point: IVec = [300, 210];
    const snapped = snapPointToAngle(origin, point);
    const radius = distanceBetween(origin, point);
    expect(snapped[0]).toBeCloseTo(origin[0] + radius);
    expect(snapped[1]).toBeCloseTo(origin[1]);
  });

  test('does not mutate its inputs', () => {
    const origin: IVec = [1, 2];
    const point: IVec = [30, 11];
    snapPointToAngle(origin, point);
    expect(origin).toEqual([1, 2]);
    expect(point).toEqual([30, 11]);
  });
});
