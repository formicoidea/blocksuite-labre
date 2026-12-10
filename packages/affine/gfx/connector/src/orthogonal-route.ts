import {
  isOrthogonalRoute,
  MAX_ORTHOGONAL_ROUTE_POINTS,
} from '@labre/affine-model';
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
 *   path slid perpendicular to itself, and the bends that result. An end
 *   segment slides whole too: its anchor stays, and a leg ALONG the shape's
 *   side joins it to the moved segment.
 * - {@link shortenOrthogonalSegment} is the double-click: the detour a segment
 *   makes between its two neighbours replaced by one corner.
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
 * How far a two-elbow detour stands off the point it goes round, where a
 * single elbow would fold back over a leg. The router's own stub is at most
 * this long (`computeOffset` caps it at 20).
 */
export const ROUTE_ELBOW_LENGTH = 20;

export type SegmentAxis = 'horizontal' | 'vertical';

const near = (a: number, b: number) => Math.abs(a - b) <= ROUTE_ALIGN_EPSILON;

const samePoint = (a: IVec, b: IVec) => near(a[0], b[0]) && near(a[1], b[1]);

const copy = (p: IVec): IVec => [p[0], p[1]];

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

/**
 * The direction a port leaves its shape, from the port to its stub: out of the
 * side the port is on. `null` for a free end, whose stub is the end itself.
 */
export const outwardDirection = (port: IVec, stub: IVec): IVec | null =>
  direction(port, stub);

/**
 * The outward direction of each end of a connector ({@link
 * outwardDirection}), `null` for a free end. `end` points OUT of the target
 * shape, as `start` points out of the source.
 */
export type OrthogonalPorts = { start: IVec | null; end: IVec | null };

const NO_PORTS: OrthogonalPorts = { start: null, end: null };

const sameDirection = (a: IVec | null, b: IVec | null) =>
  !!a && !!b && a[0] === b[0] && a[1] === b[1];

const opposite = (a: IVec | null, b: IVec | null) =>
  !!a && !!b && a[0] === -b[0] && a[1] === -b[1];

/** Drops repeated points only: a zero-length segment is never a segment. */
function dedupe(points: IVec[]): IVec[] {
  const out: IVec[] = [];
  for (const point of points) {
    const last = out[out.length - 1];
    if (last && samePoint(last, point)) continue;
    out.push(copy(point));
  }
  return out;
}

/**
 * The cost of a candidate leg sequence: a U-turn (a leg running back over the
 * previous one, the arriving and leaving legs included) is all but forbidden,
 * then fewer turns, then shorter.
 */
function legsCost(
  points: IVec[],
  arriving: IVec | null,
  leaving: IVec | null
): number {
  const dirs: (IVec | null)[] = [arriving];
  let length = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const d = direction(points[i], points[i + 1]);
    if (!d) return Infinity;
    dirs.push(d);
    length +=
      Math.abs(points[i + 1][0] - points[i][0]) +
      Math.abs(points[i + 1][1] - points[i][1]);
  }
  dirs.push(leaving);
  let cost = length * 1e-6;
  for (let i = 0; i < dirs.length - 1; i++) {
    const [a, b] = [dirs[i], dirs[i + 1]];
    if (!a || !b || sameDirection(a, b)) continue;
    cost += opposite(a, b) ? 1000 : 1;
  }
  return cost;
}

/**
 * The points strictly between `p` and `q` that join them with axis-aligned
 * legs, chosen so the path never doubles back on the leg arriving at `p` nor
 * on the one leaving `q`. A straight leg, one elbow, or — when both single
 * elbows would turn back — a two-elbow detour offset by
 * {@link ROUTE_ELBOW_LENGTH}. Candidates are listed in a fixed order, so the
 * choice is deterministic.
 */
function join(
  p: IVec,
  arriving: IVec | null,
  q: IVec,
  leaving: IVec | null
): IVec[] {
  const s = ROUTE_ELBOW_LENGTH;
  const candidates: IVec[][] = [];
  if (segmentAxis(p, q)) candidates.push([]);
  candidates.push([[q[0], p[1]]], [[p[0], q[1]]]);
  const xs = [p[0] + s, p[0] - s, q[0] + s, q[0] - s, (p[0] + q[0]) / 2];
  const ys = [p[1] + s, p[1] - s, q[1] + s, q[1] - s, (p[1] + q[1]) / 2];
  for (const x of xs) {
    candidates.push([
      [x, p[1]],
      [x, q[1]],
    ]);
  }
  for (const y of ys) {
    candidates.push([
      [p[0], y],
      [q[0], y],
    ]);
  }

  let best: IVec[] = [];
  let bestCost = Infinity;
  for (const middle of candidates) {
    const points = dedupe([p, ...middle, q]);
    const cost = legsCost(points, arriving, leaving);
    if (cost < bestCost) {
      best = points.slice(1, -1);
      bestCost = cost;
    }
  }
  return best;
}

/**
 * Drops repeated points and the middle point of every three that sit on one
 * line — the cleaning the router's `mergePath` does, without its warnings —
 * except the points `keep` names: a stored bend stays in the drawn path even
 * while it is not a corner, or the next drag would freeze the route without
 * it.
 */
export function simplifyOrthogonalPath(
  points: IVec[],
  keep: (point: IVec) => boolean = () => false
): IVec[] {
  const deduped = dedupe(points);
  if (deduped.length < 3) return deduped;

  const result: IVec[] = [deduped[0]];
  for (let i = 1; i < deduped.length - 1; i++) {
    const last = result[result.length - 1];
    const cur = deduped[i];
    const next = deduped[i + 1];
    const collinear =
      (near(last[0], cur[0]) && near(cur[0], next[0])) ||
      (near(last[1], cur[1]) && near(cur[1], next[1]));
    if (collinear && !keep(cur)) continue;
    result.push(cur);
  }
  result.push(deduped[deduped.length - 1]);
  return result;
}

/**
 * Whether `point` lies straight ahead of `from` along `dir` — then the leg
 * `from → point` already leaves the port the way the stub would.
 */
function ahead(from: IVec, dir: IVec | null, point: IVec) {
  return sameDirection(dir, direction(from, point));
}

/**
 * Whether `point` lies on the line through `port` parallel to the side the
 * port is on (perpendicular to `dir`, its outward or inward direction): the
 * leg `port → point` then runs ALONG the shape's side — the leg an end segment
 * slid as a whole leaves behind (ADR 0059).
 */
function alongSide(port: IVec, dir: IVec | null, point: IVec) {
  if (!dir || samePoint(port, point)) return false;
  return dir[0] !== 0 ? near(point[0], port[0]) : near(point[1], port[1]);
}

/** The box of a bound end's shape (a `Bound` fits). */
export type RouteBox = { x: number; y: number; w: number; h: number };

/**
 * An end bend left BEHIND its port's side, inside the slab of its own shape —
 * the shape moved toward the leg that ran along that side — drawn back on
 * the side's line, so the route keeps running along the side instead of
 * going back through its shape (recette B4, 2026-12-10). Only when the leg to
 * the neighbouring bend runs along the port's axis and that neighbour lies
 * ahead of the side: the projection then keeps every leg orthogonal. A bend
 * beyond the shape's far side is a shape moved past its bends, which the stub
 * and join handle. Draw-time only, nothing is written.
 */
function ontoSide(
  port: IVec,
  dir: IVec | null,
  box: RouteBox | null | undefined,
  bend: IVec,
  neighbour: IVec
): IVec {
  if (!dir || !box) return bend;
  const axis = dir[0] !== 0 ? 0 : 1;
  const min = axis === 0 ? box.x : box.y;
  const max = min + (axis === 0 ? box.w : box.h);
  const depth = (p: IVec) => (p[axis] - port[axis]) * dir[axis];
  if (depth(bend) >= -ROUTE_ALIGN_EPSILON) return bend;
  if (bend[axis] < min - ROUTE_ALIGN_EPSILON) return bend;
  if (bend[axis] > max + ROUTE_ALIGN_EPSILON) return bend;
  if (depth(neighbour) <= ROUTE_ALIGN_EPSILON) return bend;
  if (!near(bend[1 - axis], neighbour[1 - axis])) return bend;
  const projected = copy(bend);
  projected[axis] = port[axis];
  return projected;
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
  /** The source's shape when bound; absent, no bend is drawn on its side. */
  startBound?: RouteBox | null;
  /** The target's shape when bound, the same. */
  endBound?: RouteBox | null;
};

/**
 * The polyline of a connector drawn through its stored bends.
 *
 * - Every segment is axis-aligned (within {@link ROUTE_ALIGN_EPSILON}) and the
 *   path is continuous from `start` to `end`.
 * - The first leg leaves the source port in the stub's direction, or runs
 *   along the port's side when the first stored bend lies on that side's line
 *   (an end segment the user slid as a whole); the last one mirrors it at the
 *   target. A shape moved along that line keeps the along-side leg; moved
 *   toward it, the bend left inside its slab is drawn back on the line
 *   ({@link ontoSide}); moved away, or past the bend, it is never crossed
 *   backwards from its own port: the stub comes back (ADR 0059).
 * - No leg runs back over the previous one; where a single elbow would, a
 *   two-elbow detour goes round.
 * - Every stored bend is a point of the path, corner or not.
 * - Only the stubs and the joins depend on where the ends are.
 */
export function routeThroughBends(input: OrthogonalRouteInput): IVec[] {
  const { start, startStub, end, endStub } = input;
  // A bend on an end is that end: it adds nothing but a zero-length leg.
  // Dropped again after the projection, which can land a bend on its port
  // (round-2 review: a square loop through the anchor otherwise).
  const offEnds = (points: IVec[]) =>
    points.filter(bend => !samePoint(bend, start) && !samePoint(bend, end));
  let bends = offEnds(dedupe(input.bends));
  // A single bend (what a double-click leaves) has the other end's stub for
  // neighbour, and its second projection reads the first (round-3 review).
  if (bends.length > 0) {
    const n = bends.length;
    bends[0] = ontoSide(
      start,
      direction(start, startStub),
      input.startBound,
      bends[0],
      bends[1] ?? endStub
    );
    bends[n - 1] = ontoSide(
      end,
      direction(end, endStub),
      input.endBound,
      bends[n - 1],
      bends[n - 2] ?? startStub
    );
    bends = offEnds(bends);
  }
  const stored = (point: IVec) => bends.some(bend => samePoint(bend, point));

  const out: IVec[] = [copy(start)];
  let arriving: IVec | null = null;
  const push = (point: IVec) => {
    const last = out[out.length - 1];
    if (samePoint(last, point)) return;
    arriving = direction(last, point) ?? arriving;
    out.push(copy(point));
  };

  // The stub is the first leg unless the first bend already lies further
  // along that same leg AND the stored route does not turn straight back from
  // it — then the stub is needed to go round. Nor when the first bend sits on
  // the line of the port's side: the route leaves ALONG the side, straight
  // from the anchor (an end segment slid as a whole). A shape moved toward
  // that leg had its bend drawn back on the line above; moved away, or past
  // the bend, it takes the stub back.
  const outward = direction(start, startStub);
  const first = bends[0] ?? endStub;
  const afterFirst = bends.length > 1 ? direction(bends[0], bends[1]) : null;
  const leavesAlongSide =
    bends.length > 0 &&
    alongSide(start, outward, bends[0]) &&
    !opposite(direction(start, bends[0]), afterFirst);
  if (leavesAlongSide) {
    arriving = null;
  } else if (
    outward &&
    !(ahead(start, outward, first) && !opposite(outward, afterFirst))
  ) {
    push(startStub);
  } else {
    arriving = outward;
  }

  // The direction the path travels INTO the target shape from its stub; the
  // same rule, mirrored.
  const inward = direction(endStub, end);
  const last = bends[bends.length - 1] ?? out[out.length - 1];
  const beforeLast =
    bends.length > 1
      ? direction(bends[bends.length - 2], bends[bends.length - 1])
      : null;
  const entersAlongSide =
    bends.length > 0 &&
    alongSide(end, inward, last) &&
    !opposite(beforeLast, direction(last, end));
  const useEndStub =
    !!inward &&
    !entersAlongSide &&
    !(ahead(last, inward, end) && !opposite(beforeLast, inward));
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
    for (const corner of join(from, arriving, point, leaving)) push(corner);
    push(point);
  }

  return simplifyOrthogonalPath(out, stored);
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

/**
 * Repeated points removed, and every point where the path folds straight back
 * over the leg it arrived on — a spike that draws nothing but a handle.
 */
function dropFoldBacks(points: IVec[]): IVec[] {
  const out: IVec[] = [];
  for (const point of dedupe(points)) {
    out.push(point);
    while (out.length >= 3) {
      const [p, q, r] = out.slice(-3);
      if (!opposite(direction(p, q), direction(q, r))) break;
      out.splice(out.length - 2, 1);
      if (out.length >= 2 && samePoint(out[out.length - 2], r)) out.pop();
    }
  }
  return out;
}

/**
 * The bends of a path after one of its segments slid `offset` model units
 * perpendicular to itself (down / right positive): a horizontal segment moves
 * vertically, a vertical one horizontally, and its two neighbours stretch to
 * stay attached.
 *
 * An END segment slides whole as well (PO, recette of 2026-12-09): its anchor
 * stays where it is, and the leg from the anchor to the moved segment runs
 * PARALLEL to the shape's side — no stub out of the port, no elbow pair. The
 * drawn path is still fully orthogonal, so the stored format is unchanged;
 * {@link routeThroughBends} recognises the leg by its first (last) bend lying
 * on the side's line. A free end has no side: the same leg is drawn, as for an
 * interior segment whose neighbour stretches.
 *
 * `ports` names the side each bound end leaves through. An end segment that
 * already runs along its side cannot be slid INTO its own shape: that drag is
 * refused (the route stays as it was) rather than drawn through the shape.
 *
 * A neighbour that runs along the same line as the moved segment (a stored
 * bend that is not a corner at the moment) cannot stretch: the segment bends
 * away from it with a zero-length elbow instead, so no leg turns diagonal.
 *
 * Returns `null` when nothing changes (no such segment, a diagonal one, a zero
 * offset, a refused drag), so a caller writes nothing; otherwise the interior
 * points of the new path, ready to store. Only repeated points and a leg
 * folding straight back over the previous one are removed: a point that is
 * merely not a corner is kept, since it may be a stored bend the user placed.
 */
export function moveOrthogonalSegment(
  path: IVec[],
  index: number,
  offset: number,
  ports: OrthogonalPorts = NO_PORTS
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
  const firstIsEnd = index === 0;
  const lastIsEnd = index + 1 === path.length - 1;

  // Into its own shape: the end segment runs along the side and the drag
  // pushes it back past the port.
  const towards = direction([0, 0], shift);
  if (firstIsEnd && opposite(towards, ports.start)) return null;
  if (lastIsEnd && opposite(towards, ports.end)) return null;

  const pinnedBefore = firstIsEnd || segmentAxis(path[index - 1], a) === axis;
  const pinnedAfter = lastIsEnd || segmentAxis(b, path[index + 2]) === axis;
  const lead: IVec[] = pinnedBefore ? [copy(a), moved(a)] : [moved(a)];
  const trail: IVec[] = pinnedAfter ? [moved(b), copy(b)] : [moved(b)];

  const next = dropFoldBacks([
    ...path.slice(0, index),
    ...lead,
    ...trail,
    ...path.slice(index + 2),
  ]);
  const bends = next.slice(1, -1);
  // Past the bound the stored route would read as malformed and draw the
  // automatic one: refuse the drag rather than lose the user's route.
  if (bends.length > MAX_ORTHOGONAL_ROUTE_POINTS) return null;
  return bends.length > 0 ? bends : null;
}

function pathLength(path: IVec[]): number {
  return path
    .slice(1)
    .reduce(
      (sum, point, i) =>
        sum + Math.abs(point[0] - path[i][0]) + Math.abs(point[1] - path[i][1]),
      0
    );
}

/**
 * Whether a path leaves its source and enters its target the way a port
 * allows: outward or along the side, never back through its own shape.
 */
function respectsPorts(path: IVec[], ports: OrthogonalPorts): boolean {
  const first = direction(path[0], path[1]);
  const last = direction(path[path.length - 2], path[path.length - 1]);
  return !opposite(first, ports.start) && !sameDirection(last, ports.end);
}

/**
 * The bends of a path after the double-click on one of its segments: the
 * detour the segment makes between its two neighbours replaced by the
 * shortest orthogonal link, ONE corner (PO, recette of 2026-12-09).
 *
 * For segment `index` (`path[index] → path[index + 1]`) the points
 * `path[index - 1]` and `path[index + 2]` stay; what lies between them becomes
 * an L. Of its two corners, the one kept:
 *
 * - leaves the source and enters the target as a port allows (`ports`):
 *   outward or along the side, never through its own shape;
 * - gives the shorter path once collinear legs merge and a leg running back
 *   over the one before is folded away — a corner that turns the next leg
 *   back only shortens the path further;
 * - on a tie, moves the clicked segment least.
 *
 * A first (last) segment has the port as its fixed end: the anchor stays and
 * the link from it obeys the same port rule.
 *
 * Returns `null` when there is nothing to shorten (the segment is not a
 * detour, an index out of range, a diagonal), so a caller writes nothing; an
 * EMPTY list when the shortest link is the straight line between the two ends
 * — no bend, which a caller stores by removing the route; otherwise the
 * interior points of the new path. Points outside the replaced stretch are
 * kept, corner or not, as {@link moveOrthogonalSegment} keeps them.
 */
export function shortenOrthogonalSegment(
  path: IVec[],
  index: number,
  ports: OrthogonalPorts = NO_PORTS
): IVec[] | null {
  if (!Number.isInteger(index) || index < 0 || index >= path.length - 1) {
    return null;
  }
  const a = path[index];
  const axis = segmentAxis(a, path[index + 1]);
  if (!axis) return null;

  const from = Math.max(index - 1, 0);
  const to = Math.min(index + 2, path.length - 1);
  const p = path[from];
  const q = path[to];
  const before = path.slice(0, from);
  const after = path.slice(to + 1);
  const outside = [...before, ...after];
  const keep = (point: IVec) => outside.some(o => samePoint(o, point));
  const current = pathLength(path);

  type Candidate = { next: IVec[]; length: number; moved: number };
  const candidates: Candidate[] = [
    [p[0], q[1]],
    [q[0], p[1]],
  ].flatMap(corner => {
    const next = simplifyOrthogonalPath(
      dropFoldBacks([...before, p, corner as IVec, q, ...after]),
      keep
    );
    if (next.length < 2 || !respectsPorts(next, ports)) return [];
    const length = pathLength(next);
    if (length > current - ROUTE_ALIGN_EPSILON) return [];
    const moved =
      axis === 'horizontal'
        ? Math.abs(corner[1] - a[1])
        : Math.abs(corner[0] - a[0]);
    return [{ next, length, moved }];
  });
  const best = candidates.reduce<Candidate | null>((kept, candidate) => {
    if (!kept) return candidate;
    if (candidate.length < kept.length - ROUTE_ALIGN_EPSILON) return candidate;
    if (near(candidate.length, kept.length) && candidate.moved < kept.moved) {
      return candidate;
    }
    return kept;
  }, null);
  if (!best) return null;

  const bends = best.next.slice(1, -1);
  if (bends.length > MAX_ORTHOGONAL_ROUTE_POINTS) return null;
  return bends;
}
