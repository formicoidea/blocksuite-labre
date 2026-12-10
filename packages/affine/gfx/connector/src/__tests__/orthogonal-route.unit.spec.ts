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
 * - a segment drag moves exactly that segment, perpendicular to itself, and an
 *   end segment gets the elbow pair that keeps it attached to its shape;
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
  orthogonalSegments,
  readOrthogonalRoute,
  ROUTE_ALIGN_EPSILON,
  routeThroughBends,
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

  test('an end segment keeps its end and gets an elbow pair', () => {
    // The first segment, horizontal from the source, dragged 30 down.
    const bends = moveOrthogonalSegment(AUTO, 0, 30)!;
    const path = [AUTO[0], ...bends, AUTO[3]];
    expectOrthogonal(path);
    expect(path[0]).toEqual(START);
    expect(bends[0]).toEqual([120, 50]);
    expect(bends[1]).toEqual([120, 80]);
    expect(bends[2]).toEqual([200, 80]);
  });

  test('the last segment keeps the target end', () => {
    const bends = moveOrthogonalSegment(AUTO, 2, -30)!;
    const path = [AUTO[0], ...bends, AUTO[3]];
    expectOrthogonal(path);
    expect(path[path.length - 1]).toEqual(END);
    expect(bends[bends.length - 1]).toEqual([280, 250]);
  });

  test('a single straight segment gets an elbow pair at each end', () => {
    const straight: IVec[] = [
      [0, 0],
      [300, 0],
    ];
    const bends = moveOrthogonalSegment(straight, 0, 50)!;
    const path = [straight[0], ...bends, straight[1]];
    expectOrthogonal(path);
    expect(bends).toEqual([
      [20, 0],
      [20, 50],
      [280, 50],
      [280, 0],
    ]);
  });

  test('a short end segment bends halfway, not beyond its far end', () => {
    const path: IVec[] = [
      [0, 0],
      [10, 0],
      [10, 100],
    ];
    const bends = moveOrthogonalSegment(path, 0, 20)!;
    expect(bends[0]).toEqual([5, 0]);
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
    // Moving the first (end) segment adds the elbow pair: two points too many.
    expect(moveOrthogonalSegment(path, 0, 5)).toBeNull();
    expect(moveOrthogonalSegment(staircase(10), 0, 5)).not.toBeNull();
  });
});
