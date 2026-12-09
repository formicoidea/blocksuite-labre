import type { IVec } from '@labre/global/gfx';

/**
 * The pure geometry of a hand-moved orthogonal route (ADR 0059).
 *
 * A route is stored as its BEND points only (`ConnectorElementModel.
 * orthogonalRoute`), absolute, ends excluded. Two functions own it:
 *
 * - {@link routeThroughBends} draws a connector through its stored bends: the
 *   end, a stub out of the bound side, an elbow wherever two consecutive
 *   points are not aligned, the bends, and the same on the other side. A bound
 *   shape that moves therefore recomputes only the short joins next to its end;
 *   the segments between two stored bends never move.
 * - {@link moveOrthogonalSegment} is the gesture: one segment of the drawn
 *   path slid perpendicular to itself, and the bends that result.
 *
 * Nothing here reads a model or writes one: the router and the handle call it,
 * and `orthogonal-route.unit.spec.ts` holds the invariants (every segment
 * axis-aligned, the path continuous, the stored bends untouched by an end).
 */

/**
 * Two coordinates closer than this are the same line. Wider than the router's
 * own `0.02` on purpose: a stored bend went through a pointer, a zoom and a
 * float matrix, and half a model pixel of skew is invisible where a needless
 * elbow is not.
 */
export const ROUTE_ALIGN_EPSILON = 0.5;

/**
 * How far from a bound end a dragged END segment bends away. The router's own
 * stub is at most this long (`computeOffset` caps it at 20), so the elbow the
 * gesture inserts never lands beyond the stub the router would draw.
 */
export const ROUTE_ELBOW_LENGTH = 20;

export type SegmentAxis = 'horizontal' | 'vertical';

const near = (a: number, b: number) => Math.abs(a - b) <= ROUTE_ALIGN_EPSILON;

const samePoint = (a: IVec, b: IVec) => near(a[0], b[0]) && near(a[1], b[1]);

const copy = (p: IVec): IVec => [p[0], p[1]];

/**
 * Whether a stored value is a route this client can draw: a non-empty list of
 * finite points. Anything else — a newer client's shape, a damaged document —
 * reads as "no custom route" and the connector takes the automatic one.
 */
export function isOrthogonalRoute(value: unknown): value is IVec[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      point =>
        Array.isArray(point) &&
        point.length >= 2 &&
        Number.isFinite(point[0]) &&
        Number.isFinite(point[1])
    )
  );
}

/** The custom route of a connector, or `null` when it takes the automatic one. */
export function readOrthogonalRoute(connector: unknown): IVec[] | null {
  const route = (connector as { orthogonalRoute?: unknown } | null)
    ?.orthogonalRoute;
  return isOrthogonalRoute(route) ? route.map(copy) : null;
}

/** The axis a segment runs along, or `null` for a point or a diagonal. */
export function segmentAxis(a: IVec, b: IVec): SegmentAxis | null {
  if (samePoint(a, b)) return null;
  if (near(a[1], b[1])) return 'horizontal';
  if (near(a[0], b[0])) return 'vertical';
  return null;
}

/** The unit axis direction from `a` to `b`, or `null` if not one segment. */
function direction(a: IVec, b: IVec): IVec | null {
  const axis = segmentAxis(a, b);
  if (axis === 'horizontal') return [Math.sign(b[0] - a[0]), 0];
  if (axis === 'vertical') return [0, Math.sign(b[1] - a[1])];
  return null;
}

/** 0 straight on, 1 a turn, 10 a U-turn back over the previous leg. */
function turnCost(from: IVec | null, to: IVec | null) {
  if (!from || !to) return 0;
  const dot = from[0] * to[0] + from[1] * to[1];
  if (dot > 0) return 0;
  if (dot < 0) return 10;
  return 1;
}

/**
 * The elbow joining `p` to `q` when they are not aligned, chosen so the path
 * neither doubles back on the leg arriving at `p` nor on the one leaving `q`,
 * then with the fewest turns. Ties go to horizontal-first, so the choice is
 * deterministic.
 */
function elbow(
  p: IVec,
  arriving: IVec | null,
  q: IVec,
  leaving: IVec | null
): IVec | null {
  if (samePoint(p, q) || segmentAxis(p, q)) return null;
  const candidates: IVec[] = [
    [q[0], p[1]],
    [p[0], q[1]],
  ];
  let best = candidates[0];
  let bestCost = Infinity;
  for (const candidate of candidates) {
    const cost =
      turnCost(arriving, direction(p, candidate)) +
      turnCost(direction(candidate, q), leaving);
    if (cost < bestCost) {
      best = candidate;
      bestCost = cost;
    }
  }
  return best;
}

/**
 * Drops repeated points and the middle point of every three that sit on one
 * line — the cleaning the router's `mergePath` does, without its warnings, so
 * a gesture and a route agree on what a bend is.
 */
export function simplifyOrthogonalPath(points: IVec[]): IVec[] {
  const deduped: IVec[] = [];
  for (const point of points) {
    const last = deduped[deduped.length - 1];
    if (last && samePoint(last, point)) continue;
    deduped.push(copy(point));
  }
  if (deduped.length < 3) return deduped;

  const result: IVec[] = [deduped[0]];
  for (let i = 1; i < deduped.length - 1; i++) {
    const last = result[result.length - 1];
    const cur = deduped[i];
    const next = deduped[i + 1];
    const collinear =
      (near(last[0], cur[0]) && near(cur[0], next[0])) ||
      (near(last[1], cur[1]) && near(cur[1], next[1]));
    if (collinear) continue;
    result.push(cur);
  }
  result.push(deduped[deduped.length - 1]);
  return result;
}

/**
 * Whether `point` lies straight ahead of `from` along `dir` — then the leg
 * `from → point` already leaves the shape the way the stub would, and the stub
 * is not drawn (it would only fold back over that leg).
 */
function ahead(from: IVec, dir: IVec | null, point: IVec) {
  if (!dir) return false;
  const d = direction(from, point);
  return !!d && d[0] === dir[0] && d[1] === dir[1];
}

export type OrthogonalRouteInput = {
  /** The source end, on its shape (or free). */
  start: IVec;
  /** The start pushed out of its bound side; the start itself when free. */
  startStub: IVec;
  /** The stored bends, source side first. */
  bends: IVec[];
  /** The end pushed out of its bound side; the end itself when free. */
  endStub: IVec;
  /** The target end, on its shape (or free). */
  end: IVec;
};

/**
 * The polyline of a connector drawn through its stored bends. Every segment is
 * axis-aligned (within {@link ROUTE_ALIGN_EPSILON}), every stored bend is on
 * the path unless it is collinear with its neighbours, and nothing but the
 * stubs and the joining elbows depends on where the ends are.
 */
export function routeThroughBends(input: OrthogonalRouteInput): IVec[] {
  const { start, startStub, end, endStub } = input;
  const bends = input.bends.filter(
    (point, i, all) => i === 0 || !samePoint(all[i - 1], point)
  );

  const out: IVec[] = [copy(start)];
  let arriving: IVec | null = null;
  const push = (point: IVec) => {
    const last = out[out.length - 1];
    if (samePoint(last, point)) return;
    arriving = direction(last, point) ?? arriving;
    out.push(copy(point));
  };

  const outward = direction(start, startStub);
  const first = bends[0] ?? endStub;
  if (outward && !ahead(start, outward, first)) push(startStub);
  else arriving = outward;

  // The direction the path travels INTO the target shape from its stub.
  const inward = direction(endStub, end);
  const last = bends[bends.length - 1] ?? out[out.length - 1];
  const useEndStub = !!inward && !ahead(last, inward, end);
  const waypoints: { point: IVec; leaving: IVec | null }[] = bends.map(
    (point, i) => ({
      point,
      leaving: i + 1 < bends.length ? direction(point, bends[i + 1]) : null,
    })
  );
  if (useEndStub) waypoints.push({ point: endStub, leaving: inward });
  waypoints.push({ point: end, leaving: null });

  for (const { point, leaving } of waypoints) {
    const from = out[out.length - 1];
    const corner = elbow(from, arriving, point, leaving);
    if (corner) push(corner);
    push(point);
  }

  return simplifyOrthogonalPath(out);
}

/** A grabbable segment of a drawn orthogonal path. */
export type OrthogonalSegment = {
  /** The segment runs from `path[index]` to `path[index + 1]`. */
  index: number;
  axis: SegmentAxis;
  midpoint: IVec;
  length: number;
};

/** Every axis-aligned segment of a path, with what a handle needs to draw it. */
export function orthogonalSegments(path: IVec[]): OrthogonalSegment[] {
  const segments: OrthogonalSegment[] = [];
  for (let index = 0; index < path.length - 1; index++) {
    const a = path[index];
    const b = path[index + 1];
    const axis = segmentAxis(a, b);
    if (!axis) continue;
    segments.push({
      index,
      axis,
      midpoint: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      length: Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]),
    });
  }
  return segments;
}

/** `from` moved `distance` towards `to`. */
function toward(from: IVec, to: IVec, distance: number): IVec {
  const dir = direction(from, to);
  if (!dir) return copy(from);
  return [from[0] + dir[0] * distance, from[1] + dir[1] * distance];
}

/**
 * The bends of a path after one of its segments slid `offset` model units
 * perpendicular to itself (down / right positive): a horizontal segment moves
 * vertically, a vertical one horizontally, and its two neighbours stretch to
 * stay attached.
 *
 * The two ends of the path are pinned to their shapes, so an END segment
 * cannot move as a whole: it keeps a short piece at the end
 * ({@link ROUTE_ELBOW_LENGTH}, less on a short segment) and bends away from
 * it — the elbow pair that keeps the path continuous.
 *
 * Returns `null` when nothing changes (no such segment, a diagonal one, a zero
 * offset), so a caller writes nothing; otherwise the interior points of the new
 * path, cleaned, ready to store.
 */
export function moveOrthogonalSegment(
  path: IVec[],
  index: number,
  offset: number
): IVec[] | null {
  if (!Number.isFinite(offset) || Math.abs(offset) < ROUTE_ALIGN_EPSILON) {
    return null;
  }
  if (!Number.isInteger(index) || index < 0 || index >= path.length - 1) {
    return null;
  }
  const a = path[index];
  const b = path[index + 1];
  const axis = segmentAxis(a, b);
  if (!axis) return null;

  const shift: IVec = axis === 'horizontal' ? [0, offset] : [offset, 0];
  const moved = (p: IVec): IVec => [p[0] + shift[0], p[1] + shift[1]];
  const length = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
  const firstIsEnd = index === 0;
  const lastIsEnd = index + 1 === path.length - 1;
  const elbowLength = Math.min(
    ROUTE_ELBOW_LENGTH,
    length / (firstIsEnd && lastIsEnd ? 3 : 2)
  );

  const lead: IVec[] = firstIsEnd
    ? [copy(a), toward(a, b, elbowLength), moved(toward(a, b, elbowLength))]
    : [moved(a)];
  const trail: IVec[] = lastIsEnd
    ? [moved(toward(b, a, elbowLength)), toward(b, a, elbowLength), copy(b)]
    : [moved(b)];

  const next = simplifyOrthogonalPath([
    ...path.slice(0, index),
    ...lead,
    ...trail,
    ...path.slice(index + 2),
  ]);
  const bends = next.slice(1, -1);
  return bends.length > 0 ? bends : null;
}
