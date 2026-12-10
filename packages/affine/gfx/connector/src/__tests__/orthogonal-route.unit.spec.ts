/**
 * The geometry of a hand-moved orthogonal route (ADR 0059).
 *
 * The PO ticket's acceptance is mostly geometry, and geometry is where a
 * route goes subtly wrong without anything throwing: a diagonal sneaking in
 * between two stored bends, a gap at an elbow, a stored segment that follows
 * the shape it should stay away from. So the invariants are asserted on the
 * pure module both the router and the segment handle call:
 *
 * - every segment of a drawn route is horizontal or vertical;
 * - the route is continuous and starts and ends on the connector's ends;
 * - moving an END recomputes only the stubs and elbows next to it — the
 *   stored bends stay on the path, where they were;
 * - a segment drag moves exactly that segment, perpendicular to itself; an END
 *   segment moves whole too, its anchor fixed and a leg running ALONG the
 *   shape's side (the PO's recette of 2026-12-09 replaced the former 20-unit
 *   stub and elbow pair, "it breaks in two": the tests that pinned the pair
 *   now pin the along-side leg), and is never slid into its own shape;
 * - the double-click shortens a detour to one corner, leaves the ports the
 *   way they allow, and writes nothing when there is no detour;
 * - degenerate input (a zero offset, a diagonal, an index out of range, an
 *   unreadable stored value) changes nothing rather than drawing garbage;
 * - a shape moved PAST the bends, its port on any side, at either end, still
 *   leaves (enters) through its port, never folds a leg back over the
 *   previous one, and keeps every stored bend on the drawn path — the three
 *   defects the first review reproduced (a source leaving backwards through
 *   itself, a target entered from below its top port, a stored bend dropped
 *   by the simplification and then lost on the next drag).
 */
import { MAX_ORTHOGONAL_ROUTE_POINTS } from '@labre/affine-model';
import type { IVec } from '@labre/global/gfx';
import { describe, expect, test } from 'vitest';

import {
  moveOrthogonalSegment,
  type OrthogonalPorts,
  orthogonalSegments,
  readOrthogonalRoute,
  ROUTE_ALIGN_EPSILON,
  routeThroughBends,
  shortenOrthogonalSegment,
  simplifyOrthogonalPath,
} from '../orthogonal-route';

function expectOrthogonal(path: IVec[]) {
  expect(path.length).toBeGreaterThanOrEqual(2);
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, ay] = path[i];
    const [bx, by] = path[i + 1];
    const aligned =
      Math.abs(ax - bx) <= ROUTE_ALIGN_EPSILON ||
      Math.abs(ay - by) <= ROUTE_ALIGN_EPSILON;
    expect(aligned, `segment ${i} ${path[i]} → ${path[i + 1]}`).toBe(true);
    // No zero-length segment either: a repeated point is a phantom handle.
    expect(Math.abs(ax - bx) + Math.abs(ay - by)).toBeGreaterThan(0);
  }
}

function expectOnPath(path: IVec[], point: IVec) {
  const onSome = path.slice(0, -1).some((a, i) => {
    const b = path[i + 1];
    const within = (v: number, p: number, q: number) =>
      v >= Math.min(p, q) - ROUTE_ALIGN_EPSILON &&
      v <= Math.max(p, q) + ROUTE_ALIGN_EPSILON;
    return within(point[0], a[0], b[0]) && within(point[1], a[1], b[1]);
  });
  expect(onSome, `${point} on ${JSON.stringify(path)}`).toBe(true);
}

/**
 * Two shapes side by side: source [0,0,100,100], target [300,200,100,100],
 * the source leaving from its right side, the target entered from its left.
 */
const START: IVec = [100, 50];
const START_STUB: IVec = [120, 50];
const END: IVec = [300, 250];
const END_STUB: IVec = [280, 250];
/** The automatic route between them: right, down at x = 200, right. */
const AUTO: IVec[] = [
  [100, 50],
  [200, 50],
  [200, 250],
  [300, 250],
];
/** The source leaves through its right side, the target through its left. */
const PORTS: OrthogonalPorts = { start: [1, 0], end: [-1, 0] };

/** The connector of the two shapes above drawn through `bends`. */
function route(bends: IVec[]) {
  return routeThroughBends({
    start: START,
    startStub: START_STUB,
    bends,
    endStub: END_STUB,
    end: END,
  });
}

describe('routeThroughBends', () => {
  test('the bends of the automatic route draw the automatic route again', () => {
    // What "freezing" a route on the first drag relies on: storing the drawn
    // bends changes nothing on screen.
    const path = routeThroughBends({
      start: START,
      startStub: START_STUB,
      bends: AUTO.slice(1, -1),
      endStub: END_STUB,
      end: END,
    });
    expect(path).toEqual(AUTO);
  });

  test('moving an end recomputes the joins only; the stored bends stay', () => {
    const bends: IVec[] = [
      [200, 50],
      [200, 250],
    ];
    // The source shape went 60 down: its end and stub follow, the bends do not.
    const path = routeThroughBends({
      start: [100, 110],
      startStub: [120, 110],
      bends,
      endStub: END_STUB,
      end: END,
    });
    expectOrthogonal(path);
    expect(path[0]).toEqual([100, 110]);
    expect(path[path.length - 1]).toEqual(END);
    // The vertical segment the user owns is still at x = 200.
    expect(path.some(([x]) => x === 200)).toBe(true);
    expectOnPath(path, bends[1]);
    expect(bends).toEqual([
      [200, 50],
      [200, 250],
    ]);
  });

  test('an end that moved off every stored axis gets an elbow, never a diagonal', () => {
    const path = routeThroughBends({
      start: [100, 0],
      startStub: [100, -20],
      bends: [
        [200, 120],
        [260, 120],
        [260, 250],
      ],
      endStub: END_STUB,
      end: END,
    });
    expectOrthogonal(path);
    expectOnPath(path, [200, 120]);
    expectOnPath(path, [260, 120]);
  });

  test('stored bends that are not aligned with each other are joined by an elbow', () => {
    // A rotation, or a peer's damaged write: the bends lost their alignment.
    const path = routeThroughBends({
      start: START,
      startStub: START_STUB,
      bends: [
        [180, 50],
        [220, 260],
      ],
      endStub: END_STUB,
      end: END,
    });
    expectOrthogonal(path);
  });

  test('the elbow never doubles back over the stub', () => {
    // The first bend is behind the source: the route leaves through the stub,
    // then turns, rather than running back over the stub.
    const path = routeThroughBends({
      start: START,
      startStub: START_STUB,
      bends: [[60, 150]],
      endStub: END_STUB,
      end: END,
    });
    expectOrthogonal(path);
    expect(path[1]).toEqual(START_STUB);
    expect(path[2][0]).toBe(START_STUB[0]);
  });

  test('free ends (no stub) still give an orthogonal, continuous path', () => {
    const path = routeThroughBends({
      start: [0, 0],
      startStub: [0, 0],
      bends: [[50, 80]],
      endStub: [120, 30],
      end: [120, 30],
    });
    expectOrthogonal(path);
    expect(path[0]).toEqual([0, 0]);
    expect(path[path.length - 1]).toEqual([120, 30]);
    expectOnPath(path, [50, 80]);
  });

  test('repeated and coincident points collapse instead of making zero-length segments', () => {
    const path = routeThroughBends({
      start: START,
      startStub: START_STUB,
      bends: [
        [200, 50],
        [200, 50],
        [200, 250],
        [300, 250],
      ],
      endStub: END_STUB,
      end: END,
    });
    expectOrthogonal(path);
    expect(path).toEqual(AUTO);
  });
});

describe('moveOrthogonalSegment', () => {
  test('an interior segment moves perpendicular to itself, its neighbours stretch', () => {
    // The vertical segment at x = 200 dragged 40 to the right.
    const bends = moveOrthogonalSegment(AUTO, 1, 40)!;
    expect(bends).toEqual([
      [240, 50],
      [240, 250],
    ]);
    const path = [AUTO[0], ...bends, AUTO[3]];
    expectOrthogonal(path);
  });

  test('a horizontal segment moves vertically only', () => {
    const path: IVec[] = [
      [0, 0],
      [0, 100],
      [200, 100],
      [200, 200],
    ];
    expect(moveOrthogonalSegment(path, 1, -30)).toEqual([
      [0, 70],
      [200, 70],
    ]);
  });

  test('an end segment slides whole: the anchor stays, a leg runs along the side', () => {
    // The PO's example: the first segment, horizontal out of the right side,
    // dragged 30 up. Anchor, then straight up the side, then the segment.
    const bends = moveOrthogonalSegment(AUTO, 0, -30, PORTS)!;
    expect(bends).toEqual([
      [100, 20],
      [200, 20],
      [200, 250],
    ]);
    // Drawn as stored: no stub out of the port, no elbow pair.
    expect(route(bends)).toEqual([START, ...bends, END]);
  });

  test('the last segment slides whole the same way, into its target', () => {
    const bends = moveOrthogonalSegment(AUTO, 2, -30, PORTS)!;
    expect(bends).toEqual([
      [200, 50],
      [200, 220],
      [300, 220],
    ]);
    expect(route(bends)).toEqual([START, ...bends, END]);
  });

  test('a single straight segment gets a leg along each side', () => {
    const straight: IVec[] = [
      [0, 0],
      [300, 0],
    ];
    const bends = moveOrthogonalSegment(straight, 0, 50, {
      start: [1, 0],
      end: [-1, 0],
    })!;
    expect(bends).toEqual([
      [0, 50],
      [300, 50],
    ]);
  });

  test('a short end segment moves whole too, however short', () => {
    const path: IVec[] = [
      [0, 0],
      [10, 0],
      [10, 100],
    ];
    const bends = moveOrthogonalSegment(path, 0, 20)!;
    expect(bends).toEqual([
      [0, 20],
      [10, 20],
    ]);
    expectOrthogonal([path[0], ...bends, path[2]]);
  });

  test('a drag back onto a neighbour merges the collinear points away', () => {
    // Moving the vertical segment onto x = 300 makes it collinear with nothing
    // but leaves the last horizontal segment zero-length: it disappears.
    const bends = moveOrthogonalSegment(AUTO, 1, 100)!;
    const path = [AUTO[0], ...bends, AUTO[3]];
    expectOrthogonal(path);
    expect(path).toEqual([
      [100, 50],
      [300, 50],
      [300, 250],
    ]);
  });

  test.each([
    { name: 'a zero offset', index: 1, offset: 0 },
    { name: 'an offset below the epsilon', index: 1, offset: 0.1 },
    { name: 'a non-finite offset', index: 1, offset: Number.NaN },
    { name: 'an index out of range', index: 3, offset: 20 },
    { name: 'a negative index', index: -1, offset: 20 },
  ])('$name changes nothing', ({ index, offset }) => {
    expect(moveOrthogonalSegment(AUTO, index, offset)).toBeNull();
  });

  test('a diagonal segment is not draggable', () => {
    const diagonal: IVec[] = [
      [0, 0],
      [100, 100],
    ];
    expect(moveOrthogonalSegment(diagonal, 0, 20)).toBeNull();
  });

  test('a route moved twice stays orthogonal and continuous', () => {
    const first = moveOrthogonalSegment(AUTO, 1, 40)!;
    const drawn = routeThroughBends({
      start: START,
      startStub: START_STUB,
      bends: first,
      endStub: END_STUB,
      end: END,
    });
    const second = moveOrthogonalSegment(drawn, 0, 25)!;
    const path = routeThroughBends({
      start: START,
      startStub: START_STUB,
      bends: second,
      endStub: END_STUB,
      end: END,
    });
    expectOrthogonal(path);
    expect(path[0]).toEqual(START);
    expect(path[path.length - 1]).toEqual(END);
    for (const bend of second) expectOnPath(path, bend);
  });
});

describe('orthogonalSegments', () => {
  test('lists each segment with its axis and midpoint', () => {
    expect(orthogonalSegments(AUTO)).toEqual([
      { index: 0, axis: 'horizontal', midpoint: [150, 50], length: 100 },
      { index: 1, axis: 'vertical', midpoint: [200, 150], length: 200 },
      { index: 2, axis: 'horizontal', midpoint: [250, 250], length: 100 },
    ]);
  });

  test('skips a diagonal and a zero-length segment', () => {
    expect(
      orthogonalSegments([
        [0, 0],
        [0, 0],
        [50, 50],
      ])
    ).toEqual([]);
  });
});

describe('reading a stored route', () => {
  test.each([
    { value: undefined },
    { value: null },
    { value: [] },
    { value: 'nope' },
    { value: [[1, Number.NaN]] },
    { value: [[1]] },
    { value: [{ x: 1, y: 2 }] },
  ])('$value is no route', ({ value }) => {
    expect(readOrthogonalRoute({ orthogonalRoute: value })).toBeNull();
  });

  test('a list of points is read as a copy', () => {
    const stored: IVec[] = [[1, 2]];
    const read = readOrthogonalRoute({ orthogonalRoute: stored })!;
    expect(read).toEqual([[1, 2]]);
    read[0][0] = 99;
    expect(stored[0][0]).toBe(1);
  });

  test('simplify keeps the ends and drops collinear points', () => {
    expect(
      simplifyOrthogonalPath([
        [0, 0],
        [50, 0],
        [100, 0],
        [100, 0],
        [100, 50],
      ])
    ).toEqual([
      [0, 0],
      [100, 0],
      [100, 50],
    ]);
  });
});

type Side = 'left' | 'right' | 'top' | 'bottom';
const SIDES: Side[] = ['left', 'right', 'top', 'bottom'];
const OUTWARD: Record<Side, IVec> = {
  left: [-1, 0],
  right: [1, 0],
  top: [0, -1],
  bottom: [0, 1],
};

/** The port on `side` of a 100×100 shape centred on `center`, and its stub. */
function port(center: IVec, side: Side) {
  const d = OUTWARD[side];
  const at: IVec = [center[0] + d[0] * 50, center[1] + d[1] * 50];
  return { at, stub: [at[0] + d[0] * 20, at[1] + d[1] * 20] as IVec, d };
}

/** `|| 0` folds `-0` into `0`, so directions compare with `toEqual`. */
function legDirection(a: IVec, b: IVec): IVec {
  return [Math.sign(b[0] - a[0]) || 0, Math.sign(b[1] - a[1]) || 0];
}

function expectWellFormed(
  path: IVec[],
  bends: IVec[],
  leaving: IVec,
  entering: IVec
) {
  expectOrthogonal(path);
  expect(legDirection(path[0], path[1]), 'first leg out of the port').toEqual(
    leaving
  );
  expect(
    legDirection(path[path.length - 2], path[path.length - 1]),
    'last leg into the port'
  ).toEqual(entering);
  for (let i = 1; i < path.length - 1; i++) {
    const before = legDirection(path[i - 1], path[i]);
    const after = legDirection(path[i], path[i + 1]);
    expect(
      before[0] === -after[0] && before[1] === -after[1],
      `no U-turn at ${path[i]} in ${JSON.stringify(path)}`
    ).toBe(false);
  }
  for (const bend of bends) {
    expect(
      path.some(([x, y]) => x === bend[0] && y === bend[1]),
      `stored bend ${bend} in ${JSON.stringify(path)}`
    ).toBe(true);
  }
}

/** A vertical segment the user placed at x = 240. */
const PLACED: IVec[] = [
  [240, 60],
  [240, 260],
];

/** Where a moved shape ends up: before, between and past the bends. */
const CENTERS: IVec[] = [0, 240, 480].flatMap(x =>
  [-100, 160, 420].map(y => [x, y] as IVec)
);

describe('a shape moved past the stored bends', () => {
  const FIXED_SOURCE = port([50, 50], 'right');
  const FIXED_TARGET = port([450, 350], 'left');

  test.each(SIDES)('the source, port on its %s side', side => {
    for (const center of CENTERS) {
      const source = port(center, side);
      const path = routeThroughBends({
        start: source.at,
        startStub: source.stub,
        bends: PLACED,
        endStub: FIXED_TARGET.stub,
        end: FIXED_TARGET.at,
      });
      expectWellFormed(path, PLACED, source.d, [1, 0]);
      expect(path[0]).toEqual(source.at);
      expect(path[path.length - 1]).toEqual(FIXED_TARGET.at);
    }
  });

  test.each(SIDES)('the target, port on its %s side', side => {
    for (const center of CENTERS) {
      const target = port(center, side);
      const path = routeThroughBends({
        start: FIXED_SOURCE.at,
        startStub: FIXED_SOURCE.stub,
        bends: PLACED,
        endStub: target.stub,
        end: target.at,
      });
      expectWellFormed(
        path,
        PLACED,
        [1, 0],
        [-target.d[0] || 0, -target.d[1] || 0]
      );
      expect(path[path.length - 1]).toEqual(target.at);
    }
  });

  test('review case: the source moved 200 to the right of a bend at x = 240', () => {
    const bends: IVec[] = [
      [240, 50],
      [240, 250],
    ];
    const path = routeThroughBends({
      start: [300, 50],
      startStub: [320, 50],
      bends,
      endStub: END_STUB,
      end: END,
    });
    expectWellFormed(path, bends, [1, 0], [1, 0]);
    // It does not run back from the port through its own shape.
    expect(path[1]).toEqual([320, 50]);
  });

  test('review case: a top port with the last bend below it is entered from above', () => {
    const bends: IVec[] = [
      [240, 50],
      [240, 250],
    ];
    const path = routeThroughBends({
      start: START,
      startStub: START_STUB,
      bends,
      endStub: [350, 180],
      end: [350, 200],
    });
    expectWellFormed(path, bends, [1, 0], [0, 1]);
  });

  test('review case: a top port straight above the last bend keeps that bend', () => {
    const bends: IVec[] = [
      [240, 50],
      [240, 250],
    ];
    const path = routeThroughBends({
      start: START,
      startStub: START_STUB,
      bends,
      endStub: [240, 80],
      end: [240, 100],
    });
    expectWellFormed(path, bends, [1, 0], [0, 1]);
  });

  test('a stored bend that is not a corner stays on the path', () => {
    // [200, 150] sits in the middle of the vertical segment: drawn, kept.
    const bends: IVec[] = [
      [200, 50],
      [200, 150],
      [200, 250],
    ];
    const path = routeThroughBends({
      start: START,
      startStub: START_STUB,
      bends,
      endStub: END_STUB,
      end: END,
    });
    expect(path).toEqual([START, [200, 50], [200, 150], [200, 250], END]);
  });
});

describe('moving a segment next to a stored straight-through bend', () => {
  test('the neighbour on the same line does not turn diagonal', () => {
    // [200, 150] is a stored bend in the middle of the vertical run: dragging
    // its lower half sideways bends away from it with an elbow.
    const path: IVec[] = [START, [200, 50], [200, 150], [200, 250], END];
    const bends = moveOrthogonalSegment(path, 2, 40)!;
    const drawn = [START, ...bends, END];
    expectOrthogonal(drawn);
    expect(bends).toEqual([
      [200, 50],
      [200, 150],
      [240, 150],
      [240, 250],
    ]);
  });

  test('a point that is merely not a corner survives a drag elsewhere', () => {
    const path: IVec[] = [START, [200, 50], [200, 150], [200, 250], END];
    const bends = moveOrthogonalSegment(path, 0, 20)!;
    expect(bends).toContainEqual([200, 150]);
  });
});

describe('the stored route bound', () => {
  /** A staircase whose interior points number exactly `interior`. */
  const staircase = (interior: number): IVec[] =>
    Array.from({ length: interior + 2 }, (_, k) => [
      Math.ceil(k / 2) * 10,
      Math.floor(k / 2) * 10,
    ]);

  test('a route longer than the bound is no route', () => {
    const long = staircase(MAX_ORTHOGONAL_ROUTE_POINTS + 1).slice(1, -1);
    expect(readOrthogonalRoute({ orthogonalRoute: long })).toBeNull();
  });

  test('a drag that would store past the bound is refused, not truncated', () => {
    const path = staircase(MAX_ORTHOGONAL_ROUTE_POINTS);
    // Moving the first (end) segment adds the along-side corner: one point
    // too many.
    expect(moveOrthogonalSegment(path, 0, 5)).toBeNull();
    expect(moveOrthogonalSegment(staircase(10), 0, 5)).not.toBeNull();
  });
});

/** The unit vector perpendicular to an axis direction, pointing down / right. */
const across = (d: IVec): IVec => [Math.abs(d[1]), Math.abs(d[0])];

const plus = (...vs: IVec[]): IVec => [
  vs.reduce((sum, v) => sum + v[0], 0),
  vs.reduce((sum, v) => sum + v[1], 0),
];

const times = (k: number, v: IVec): IVec => [k * v[0], k * v[1]];

const negate = (v: IVec): IVec => [-v[0] || 0, -v[1] || 0];

describe('an end segment slid as a whole (the along-side leg)', () => {
  test.each(SIDES)('the source, port on its %s side', side => {
    const { at: p, d } = port([0, 0], side);
    const n = across(d);
    // Out of the port, across, then on into a target entered the same way.
    const end = plus(p, times(200, d), times(100, n));
    const path: IVec[] = [
      p,
      plus(p, times(100, d)),
      plus(p, times(100, d), times(100, n)),
      end,
    ];
    const bends = moveOrthogonalSegment(path, 0, 30, {
      start: d,
      end: negate(d),
    })!;
    expect(bends[0]).toEqual(plus(p, times(30, n)));

    const drawn = routeThroughBends({
      start: p,
      startStub: plus(p, times(20, d)),
      bends,
      endStub: plus(end, times(-20, d)),
      end,
    });
    expectOrthogonal(drawn);
    expect(drawn).toEqual([p, ...bends, end]);
    // The first leg runs along the side: perpendicular to the way out.
    expect(legDirection(drawn[0], drawn[1])).toEqual(n);
  });

  test.each(SIDES)('the target, port on its %s side', side => {
    const { at: e, d } = port([0, 0], side);
    const n = across(d);
    const start = plus(e, times(200, d), times(100, n));
    const path: IVec[] = [
      start,
      plus(e, times(100, d), times(100, n)),
      plus(e, times(100, d)),
      e,
    ];
    const bends = moveOrthogonalSegment(path, 2, 30, {
      start: null,
      end: d,
    })!;
    expect(bends[bends.length - 1]).toEqual(plus(e, times(30, n)));

    const drawn = routeThroughBends({
      start,
      startStub: start,
      bends,
      endStub: plus(e, times(20, d)),
      end: e,
    });
    expectOrthogonal(drawn);
    expect(drawn).toEqual([start, ...bends, e]);
    expect(
      legDirection(drawn[drawn.length - 2], drawn[drawn.length - 1])
    ).toEqual(negate(n));
  });

  test('the along-side leg is never slid into its own shape', () => {
    // After the first drag the first segment IS the leg along the right side.
    const path: IVec[] = [START, [100, 20], [200, 20], [200, 250], END];
    expect(moveOrthogonalSegment(path, 0, -15, PORTS)).toBeNull();
    // Away from the shape it is an ordinary drag: the route leaves straight
    // out of the port, no stub needed.
    const bends = moveOrthogonalSegment(path, 0, 15, PORTS)!;
    expect(bends.slice(0, 2)).toEqual([
      [115, 50],
      [115, 20],
    ]);
    expect(route(bends)).toEqual([START, ...bends, END]);

    // The target's leg the same: the target spans x 300..400.
    const last: IVec[] = [START, [200, 50], [200, 280], [300, 280], END];
    expect(moveOrthogonalSegment(last, 3, 15, PORTS)).toBeNull();
    expect(moveOrthogonalSegment(last, 3, -15, PORTS)).not.toBeNull();
  });

  test('a shape moved along its side keeps the leg; moved away from it, the stub comes back', () => {
    const bends: IVec[] = [
      [100, 20],
      [200, 20],
      [200, 250],
    ];
    // Down 10, still on the line x = 100: the leg along the side stays.
    const along = routeThroughBends({
      start: [100, 60],
      startStub: [120, 60],
      bends,
      endStub: END_STUB,
      end: END,
    });
    expect(along).toEqual([[100, 60], ...bends, END]);

    // Left 10, away from the bend: the stub and a join take over, as for any
    // shape moved past its bends.
    const off = routeThroughBends({
      start: [90, 50],
      startStub: [110, 50],
      bends,
      endStub: END_STUB,
      end: END,
    });
    expectWellFormed(off, bends, [1, 0], [1, 0]);
    expect(off[1]).toEqual([110, 50]);
  });

  /**
   * Recette B4 (2026-12-10): the shape moved TOWARD its along-side leg left
   * the first bend behind the side, and the stub + join drew the route back
   * through the shape. The bend is now drawn on the side's line (draw-time
   * only); nothing in the drawn path enters the shape.
   */
  test.each([10, 15, 64])(
    'a shape moved %i toward its along-side leg keeps the leg on its side',
    dx => {
      // The shape was [0, 0, 100, 80]; moved right by dx, its side is at 100 + dx.
      const side = 100 + dx;
      const bends: IVec[] = [
        [100, -40],
        [250, -40],
        [250, 280],
      ];
      const path = routeThroughBends({
        start: [side, 40],
        startStub: [side + 20, 40],
        bends,
        endStub: END_STUB,
        end: END,
        startBound: { x: dx, y: 0, w: 100, h: 80 },
      });
      expect(path.slice(0, 3)).toEqual([
        [side, 40],
        [side, -40],
        [250, -40],
      ]);
      expectOrthogonal(path);
      // Shape bound [dx, 0, 100, 80]: no point strictly inside.
      for (const [x, y] of path) {
        expect(x > dx && x < side && y > 0 && y < 80, `${[x, y]} inside`).toBe(
          false
        );
      }
    }
  );

  test('the target end mirrors it: a last bend left behind the side is drawn on it', () => {
    // The target's left side was at x = 300, the leg ran up it from
    // (300, 420); the shape moved left by 20, the bend is now behind x = 280.
    const path = routeThroughBends({
      start: START,
      startStub: [120, 50],
      bends: [
        [200, 50],
        [200, 420],
        [300, 420],
      ],
      endStub: [260, 350],
      end: [280, 350],
      endBound: { x: 280, y: 300, w: 100, h: 100 },
    });
    expect(path.slice(-3)).toEqual([
      [200, 420],
      [280, 420],
      [280, 350],
    ]);
    expectOrthogonal(path);
  });

  test('a neighbouring bend behind the side too: no projection, the old fallback', () => {
    const bends: IVec[] = [
      [100, -40],
      [105, -40],
      [105, 280],
    ];
    const path = routeThroughBends({
      start: [115, 40],
      startStub: [135, 40],
      bends,
      endStub: END_STUB,
      end: END,
      startBound: { x: 15, y: 0, w: 100, h: 80 },
    });
    expect(path[1]).toEqual([135, 40]);
    expectOrthogonal(path);
  });

  /**
   * Round-2 review: the projection can land a bend exactly on its port (the
   * segment after the stub's leg dragged back onto the port's line, then the
   * shape moved more than a stub toward it). Dropped as a bend on an end, it
   * must not leave a square loop through the anchor.
   */
  test('a bend projected onto its own port is dropped, not looped through', () => {
    const path = routeThroughBends({
      start: [130, 50],
      startStub: [150, 50],
      bends: [
        [120, 50],
        [250, 50],
        [250, 350],
      ],
      endStub: END_STUB,
      end: END,
      startBound: { x: 30, y: 0, w: 100, h: 100 },
    });
    expect(path.slice(0, 3)).toEqual([
      [130, 50],
      [250, 50],
      [250, 350],
    ]);
    expectOrthogonal(path);
  });

  test('the same at the target: a last bend projected onto its port is dropped', () => {
    const path = routeThroughBends({
      start: START,
      startStub: START_STUB,
      bends: [
        [200, 50],
        [200, 350],
        [280, 350],
      ],
      endStub: [250, 350],
      end: [270, 350],
      endBound: { x: 270, y: 300, w: 100, h: 100 },
    });
    expect(path).toEqual([START, [200, 50], [200, 350], [270, 350]]);
  });

  /**
   * Round-3 review: a double-click leaves ONE stored bend; the projection
   * skipped it and a shape moved toward its leg was crossed again. A lone
   * bend has the other end's stub for neighbour.
   */
  test.each([15, 40])(
    'a lone bend (after a double-click) follows a source moved %i toward it',
    dx => {
      const side = 100 + dx;
      const path = routeThroughBends({
        start: [side, 20],
        startStub: [side + 20, 20],
        bends: [[100, 80]],
        endStub: [380, 80],
        end: [400, 80],
        startBound: { x: dx, y: 0, w: 100, h: 100 },
        endBound: { x: 400, y: 30, w: 100, h: 100 },
      });
      expect(path).toEqual([
        [side, 20],
        [side, 80],
        [400, 80],
      ]);
    }
  );

  test('the same at the target: a lone bend follows a target moved toward it', () => {
    const path = routeThroughBends({
      start: [0, 80],
      startStub: [20, 80],
      bends: [[300, 80]],
      endStub: [265, 20],
      end: [285, 20],
      endBound: { x: 285, y: 0, w: 100, h: 100 },
    });
    expect(path).toEqual([
      [0, 80],
      [285, 80],
      [285, 20],
    ]);
  });

  test('a shape moved past the bend (beyond its far side): the stub, not the side', () => {
    const bends: IVec[] = [
      [100, -40],
      [400, -40],
      [400, 280],
    ];
    const path = routeThroughBends({
      start: [250, 40],
      startStub: [270, 40],
      bends,
      endStub: END_STUB,
      end: END,
      startBound: { x: 150, y: 0, w: 100, h: 80 },
    });
    expectWellFormed(path, bends, [1, 0], [1, 0]);
    expect(path[1]).toEqual([270, 40]);
  });

  test('a free end has no side: the segment slides like an interior one', () => {
    const path: IVec[] = [
      [0, 0],
      [100, 0],
      [100, 100],
    ];
    const bends = moveOrthogonalSegment(path, 0, -30)!;
    expect(bends).toEqual([
      [0, -30],
      [100, -30],
    ]);
    expect(
      routeThroughBends({
        start: [0, 0],
        startStub: [0, 0],
        bends,
        endStub: [100, 100],
        end: [100, 100],
      })
    ).toEqual([[0, 0], ...bends, [100, 100]]);
  });
});

describe('shortenOrthogonalSegment (the double-click)', () => {
  test('a U in the middle becomes one corner, the one moving the segment least', () => {
    const path: IVec[] = [
      [0, 0],
      [100, 0],
      [100, -80],
      [300, -80],
      [300, 40],
      [400, 40],
    ];
    // Both corners give 440; (300, 0) moves the segment 80, (100, 40) 120.
    expect(shortenOrthogonalSegment(path, 2, PORTS)).toEqual([
      [300, 0],
      [300, 40],
    ]);
  });

  test('a detour between two aligned points leaves no bend at all', () => {
    const path: IVec[] = [
      [0, 0],
      [100, 0],
      [100, -80],
      [300, -80],
      [300, 0],
      [400, 0],
    ];
    expect(shortenOrthogonalSegment(path, 2)).toEqual([]);
  });

  test('a slid first segment, double-clicked, gives the automatic route back', () => {
    const path: IVec[] = [START, [100, 20], [200, 20], [200, 250], END];
    const auto = AUTO.slice(1, -1);
    // The moved segment, and the leg along the side: either shortens it.
    expect(shortenOrthogonalSegment(path, 1, PORTS)).toEqual(auto);
    expect(shortenOrthogonalSegment(path, 0, PORTS)).toEqual(auto);
    expect(route(auto)).toEqual(AUTO);
  });

  test('a slid last segment, double-clicked on its leg, the same', () => {
    const path: IVec[] = [START, [200, 50], [200, 280], [300, 280], END];
    expect(shortenOrthogonalSegment(path, 3, PORTS)).toEqual(AUTO.slice(1, -1));
  });

  test.each([
    { name: 'the first segment of a Z', index: 0 },
    { name: 'the middle of a Z', index: 1 },
    { name: 'the last segment of a Z', index: 2 },
    { name: 'an index out of range', index: 3 },
    { name: 'a negative index', index: -1 },
  ])('no detour, nothing to write: $name', ({ index }) => {
    expect(shortenOrthogonalSegment(AUTO, index, PORTS)).toBeNull();
  });

  test('a staircase is already the shortest: nothing to write', () => {
    const path: IVec[] = [START, [200, 50], [200, 220], [300, 220], END];
    for (let index = 0; index < path.length - 1; index++) {
      expect(shortenOrthogonalSegment(path, index, PORTS)).toBeNull();
    }
  });

  test('a diagonal is not a segment', () => {
    expect(
      shortenOrthogonalSegment(
        [
          [0, 0],
          [50, 50],
          [100, 50],
        ],
        0
      )
    ).toBeNull();
  });

  test('the shorter corner is refused when it leaves through the source', () => {
    const path: IVec[] = [
      [100, 50],
      [120, 50],
      [120, 20],
      [60, 20],
      [60, 40],
      [0, 40],
    ];
    // Unbound, the corner (60, 50) wins: 110 against 150.
    expect(shortenOrthogonalSegment(path, 1)).toEqual([
      [60, 50],
      [60, 40],
    ]);
    // Out of a right side, (60, 50) runs back through the shape: the other.
    expect(
      shortenOrthogonalSegment(path, 1, { start: [1, 0], end: null })
    ).toEqual([
      [100, 20],
      [60, 20],
      [60, 40],
    ]);
  });

  test('the shorter corner is refused when it enters the target from behind', () => {
    const path: IVec[] = [
      [0, 40],
      [60, 40],
      [60, 20],
      [120, 20],
      [120, 50],
      [100, 50],
    ];
    expect(shortenOrthogonalSegment(path, 3)).toEqual([
      [60, 40],
      [60, 50],
    ]);
    expect(
      shortenOrthogonalSegment(path, 3, { start: null, end: [1, 0] })
    ).toEqual([
      [60, 40],
      [60, 20],
      [100, 20],
    ]);
  });
});
