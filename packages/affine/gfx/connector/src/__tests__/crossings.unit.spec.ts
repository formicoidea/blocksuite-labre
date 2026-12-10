/**
 * The geometry of line jumps (ADR 0060): where a `bump` / `gap` connector
 * hops over the connectors painted below it, and how the hop is traced.
 *
 * Why it exists: the PO's acceptance is "one bump per crossing", and each
 * rule of `planCrossings` is a picture a user would call broken without it —
 * a hop straddling a corner, a hop on an arrow head, two half-circles
 * overlapping, a hop where two lines run along each other, a hop where a
 * connector merely ENDS on this one. Pure functions, so every rule is pinned
 * here on plain polylines; which connectors count as "below" is
 * `crossings-below.unit.spec.ts`.
 */
import type { IVec } from '@labre/global/gfx';
import { describe, expect, test } from 'vitest';

import {
  type CrossingPathSink,
  crossingRadius,
  MAX_SEGMENT_PAIRS,
  planCrossings,
  simplifyPolyline,
  traceCrossingPlan,
} from '../element-renderer/crossings.js';

const STROKE = 2;
const R = crossingRadius(STROKE);

/** Generous on a loaded machine: counting the pairs is all the work. */
const HOSTILE_PLAN_MS = 200;

/** A horizontal path from x = 0 to x = 400 at y = 100. */
const HORIZONTAL: IVec[] = [
  [0, 100],
  [400, 100],
];

/** A vertical line crossing y = 100 at `x`. */
const verticalAt = (x: number): IVec[] => [
  [x, 0],
  [x, 200],
];

const hopCount = (plan: ReturnType<typeof planCrossings>) =>
  plan?.hops.reduce((sum, segment) => sum + segment.length, 0) ?? 0;

describe('crossingRadius', () => {
  test('a floor of 6 on thin lines, two stroke widths on thick ones', () => {
    expect(crossingRadius(2)).toBe(6);
    expect(crossingRadius(4)).toBe(8);
    expect(crossingRadius(12)).toBe(24);
  });

  test('never past 7.5 stroke widths, the label clip margin', () => {
    expect(crossingRadius(0.5)).toBe(3.75);
  });
});

describe('planCrossings', () => {
  test('nothing below, no plan: the renderer draws the plain polyline', () => {
    expect(planCrossings(HORIZONTAL, [], STROKE)).toBeNull();
  });

  test('one crossing, one hop, centred on it', () => {
    const plan = planCrossings(HORIZONTAL, [verticalAt(200)], STROKE);

    expect(hopCount(plan)).toBe(1);
    expect(plan!.hops[0]).toEqual([{ start: 200 - R, end: 200 + R }]);
    expect(plan!.radius).toBe(R);
  });

  test('N crossings, N hops, in order along the segment', () => {
    const plan = planCrossings(
      HORIZONTAL,
      [verticalAt(300), verticalAt(100), verticalAt(200)],
      STROKE
    );

    expect(hopCount(plan)).toBe(3);
    expect(plan!.hops[0].map(hop => hop.start + R)).toEqual([100, 200, 300]);
  });

  test('a line that does not reach this one is not crossed', () => {
    const short: IVec[] = [
      [200, 0],
      [200, 90],
    ];
    expect(planCrossings(HORIZONTAL, [short], STROKE)).toBeNull();
  });

  test('no hop within the radius of an end of this path (the arrow head)', () => {
    expect(planCrossings(HORIZONTAL, [verticalAt(R / 2)], STROKE)).toBeNull();
    expect(
      planCrossings(HORIZONTAL, [verticalAt(400 - R / 2)], STROKE)
    ).toBeNull();
  });

  test('at an end with a head, the hop starts past the head', () => {
    // DEFAULT_ARROW_SIZE * strokeWidth / 2: every head fits in it.
    const head = 7.5 * STROKE;
    const nearRear = verticalAt(400 - R - head / 2);
    const clear = verticalAt(400 - R - head - 1);

    expect(hopCount(planCrossings(HORIZONTAL, [nearRear], STROKE))).toBe(1);
    expect(
      planCrossings(HORIZONTAL, [nearRear], STROKE, {
        front: false,
        rear: true,
      })
    ).toBeNull();
    expect(
      hopCount(
        planCrossings(HORIZONTAL, [clear], STROKE, { front: false, rear: true })
      )
    ).toBe(1);
    // The front head guards the first point the same way.
    expect(
      planCrossings(HORIZONTAL, [verticalAt(R + head / 2)], STROKE, {
        front: true,
        rear: false,
      })
    ).toBeNull();
  });

  test('no hop where the other connector ends on this one: a junction', () => {
    const endingHere: IVec[] = [
      [200, 0],
      [200, 100 + R / 2],
    ];
    expect(planCrossings(HORIZONTAL, [endingHere], STROKE)).toBeNull();
  });

  test('no hop within the radius of a corner of this path', () => {
    const elbow: IVec[] = [
      [0, 100],
      [200, 100],
      [200, 300],
    ];
    expect(planCrossings(elbow, [verticalAt(200 - R / 2)], STROKE)).toBeNull();
    expect(hopCount(planCrossings(elbow, [verticalAt(100)], STROKE))).toBe(1);
  });

  test('two crossings closer than two radii are ONE wider hop', () => {
    const plan = planCrossings(
      HORIZONTAL,
      [verticalAt(200), verticalAt(200 + R)],
      STROKE
    );

    expect(hopCount(plan)).toBe(1);
    expect(plan!.hops[0]).toEqual([{ start: 200 - R, end: 200 + 2 * R }]);
  });

  test('two crossings two radii apart or more stay two hops', () => {
    const plan = planCrossings(
      HORIZONTAL,
      [verticalAt(200), verticalAt(200 + 2 * R)],
      STROKE
    );
    expect(hopCount(plan)).toBe(2);
  });

  test('parallel and overlapping segments meet along a length: no hop', () => {
    const parallel: IVec[] = [
      [0, 120],
      [400, 120],
    ];
    const overlapping: IVec[] = [
      [100, 100],
      [300, 100],
    ];
    expect(planCrossings(HORIZONTAL, [parallel], STROKE)).toBeNull();
    expect(planCrossings(HORIZONTAL, [overlapping], STROKE)).toBeNull();
  });

  test('a line crossing at one of its own corners is crossed once', () => {
    // Both of its segments touch this path at the same point.
    const cornerOnPath: IVec[] = [
      [150, 0],
      [200, 100],
      [250, 200],
    ];
    expect(hopCount(planCrossings(HORIZONTAL, [cornerOnPath], STROKE))).toBe(1);
  });

  test('trunk: a connector running along this one, then turning away, is not crossed', () => {
    // Leaves the same port, shares the line up to x = 200, then turns down.
    const trunk: IVec[] = [
      [0, 100],
      [200, 100],
      [200, 300],
    ];
    expect(planCrossings(HORIZONTAL, [trunk], STROKE)).toBeNull();
  });

  test('diverge: a connector joining this one and leaving it on the far side is not crossed', () => {
    // Joins at x = 100 from above, runs along, leaves at x = 300 downward.
    const joinsAndLeaves: IVec[] = [
      [100, 0],
      [100, 100],
      [300, 100],
      [300, 200],
    ];
    expect(planCrossings(HORIZONTAL, [joinsAndLeaves], STROKE)).toBeNull();
  });

  test('touch-and-return: a V that touches this line and goes back is not crossed', () => {
    const touches: IVec[] = [
      [100, 0],
      [200, 100],
      [300, 0],
    ];
    expect(planCrossings(HORIZONTAL, [touches], STROKE)).toBeNull();
  });

  test('a negative or NaN stroke width plans nothing rather than a negative arc', () => {
    expect(planCrossings(HORIZONTAL, [verticalAt(200)], -2)).toBeNull();
    expect(planCrossings(HORIZONTAL, [verticalAt(200)], NaN)).toBeNull();
  });

  test('a hostile document: past the pair budget the connector draws flat, at once', () => {
    // Crossers spread along the line, each one a real crossing.
    const crossers = (count: number) =>
      Array.from({ length: count }, (_, i) =>
        verticalAt(R + 1 + (i * (400 - 2 * R - 2)) / count)
      );
    expect(planCrossings(HORIZONTAL, crossers(100), STROKE)).not.toBeNull();

    const hostile = crossers(MAX_SEGMENT_PAIRS + 1);
    const start = performance.now();
    expect(planCrossings(HORIZONTAL, hostile, STROKE)).toBeNull();
    // The pairs were counted, never tested.
    expect(performance.now() - start).toBeLessThan(HOSTILE_PLAN_MS);
  });

  test('an orthogonal route crossing a grid: one hop per crossing', () => {
    // A Z route (three segments) over two verticals and one horizontal.
    const route: IVec[] = [
      [0, 50],
      [200, 50],
      [200, 250],
      [400, 250],
    ];
    const below: IVec[][] = [
      verticalAt(100),
      [
        [150, 150],
        [250, 150],
      ],
      [
        [300, 200],
        [300, 300],
      ],
    ];
    const plan = planCrossings(route, below, STROKE);

    expect(hopCount(plan)).toBe(3);
    expect(plan!.hops.map(segment => segment.length)).toEqual([1, 1, 1]);
  });

  test('collinear vertices are not corners', () => {
    expect(
      simplifyPolyline([
        [0, 0],
        [100, 0],
        [100, 0],
        [200, 0],
        [200, 100],
      ])
    ).toEqual([
      [0, 0],
      [200, 0],
      [200, 100],
    ]);
  });

  test('a vertex where the path turns back on itself stays a corner', () => {
    expect(
      simplifyPolyline([
        [0, 0],
        [200, 0],
        [100, 0],
      ])
    ).toEqual([
      [0, 0],
      [200, 0],
      [100, 0],
    ]);
  });
});

/** Records what is traced, the way the canvas and svgcanvas would receive it. */
function recordingSink() {
  const calls: Array<[string, ...number[]]> = [];
  const sink: CrossingPathSink = {
    moveTo: (x, y) => calls.push(['moveTo', x, y]),
    lineTo: (x, y) => calls.push(['lineTo', x, y]),
    arc: (x, y, radius, start, end, ccw) =>
      calls.push(['arc', x, y, radius, start, end, ccw ? 1 : 0]),
  };
  const named = (name: string) => calls.filter(call => call[0] === name);
  return { calls, sink, named };
}

describe('traceCrossingPlan', () => {
  const plan = planCrossings(
    HORIZONTAL,
    [verticalAt(100), verticalAt(300)],
    STROKE
  )!;

  test('bump: two quarter circles per hop, and the stroke reaches the end', () => {
    const { sink, named, calls } = recordingSink();
    traceCrossingPlan(sink, plan, 'bump');

    expect(named('arc')).toHaveLength(4);
    expect(named('moveTo')).toHaveLength(1);
    expect(calls.at(-1)).toEqual(['lineTo', 400, 100]);
  });

  test('bump: the hop rises toward the top of the screen', () => {
    const { sink, named } = recordingSink();
    traceCrossingPlan(sink, plan, 'bump');

    // The tops of the first hop sit one radius ABOVE the line (y down).
    const tops = named('lineTo').filter(call => call[2] === 100 - R);
    expect(tops.length).toBeGreaterThan(0);
  });

  test('bump on a segment run right to left still rises', () => {
    const reversed = planCrossings(
      [...HORIZONTAL].reverse(),
      [verticalAt(200)],
      STROKE
    )!;
    const { sink, named } = recordingSink();
    traceCrossingPlan(sink, reversed, 'bump');

    expect(named('lineTo').some(call => call[2] === 100 - R)).toBe(true);
    expect(named('lineTo').some(call => call[2] === 100 + R)).toBe(false);
  });

  test('gap: the stroke stops across each hop and never draws an arc', () => {
    const { sink, named } = recordingSink();
    traceCrossingPlan(sink, plan, 'gap');

    expect(named('arc')).toHaveLength(0);
    // The start, then one jump past each hop.
    expect(named('moveTo')).toEqual([
      ['moveTo', 0, 100],
      ['moveTo', 100 + R, 100],
      ['moveTo', 300 + R, 100],
    ]);
  });
});
