import type { IVec } from '@labre/global/gfx';

import { DEFAULT_ARROW_SIZE } from './utils.js';

/**
 * Where a connector in `bump` or `gap` mode hops over the connectors painted
 * below it (ADR 0060). Pure geometry: polylines in, hops out, nothing read
 * from a model, so the renderer, the SVG export and the budget test share one
 * answer.
 *
 * The rules, each one a picture a user would call broken without it:
 *
 * - a hop is drawn only where the two strokes actually CROSS: parallel or
 *   overlapping segments meet along a length, not at a point, and get none;
 * - none within `radius` of a corner or an end of this path (a hop would
 *   straddle the corner), and none over an endpoint head: at an end that
 *   carries one, the hop starts past the head;
 * - none within `radius` of an end of the other path (a connector that ends
 *   ON this one is a junction, not a crossing);
 * - where the other path meets this segment at one of its own vertices, a hop
 *   only if its neighbours lie strictly on either side: a connector that
 *   shares a trunk with this one, joins and leaves it, or touches it and turns
 *   back does not cross it;
 * - two hops closer than `2 * radius` on one segment are one wider hop, so
 *   two crossings never draw two overlapping half-circles.
 */

/** One hop on one segment: distances from the segment's start, `end > start`. */
export interface CrossingHop {
  start: number;
  end: number;
}

/**
 * What the renderer draws instead of the plain polyline: the path with its
 * collinear vertices dropped (a "corner" that does not turn is not one), and
 * the hops of each of its segments, sorted along it. `hops[i]` belongs to the
 * segment `points[i] → points[i + 1]`.
 */
export interface CrossingPlan {
  points: IVec[];
  hops: CrossingHop[][];
  radius: number;
}

/**
 * The floor of a hop's radius, in model units: below it a hop on a thin line
 * is too small to read as a jump.
 */
const MIN_HOP_RADIUS = 6;

/** A hop is this many stroke widths wide on a thick line. */
const HOP_RADIUS_PER_STROKE = 2;

/**
 * The ceiling, in stroke widths: the connector renderer clips its stroke to
 * the element bound grown by `DEFAULT_ARROW_SIZE * strokeWidth / 2` = 7.5
 * stroke widths whenever it carries a label, and a hop must not be cut by that
 * clip.
 */
const MAX_HOP_RADIUS_PER_STROKE = 7.5;

/** Two directions whose sine is under this are parallel, for a crossing. */
const PARALLEL_SINE = 1e-6;

/** A vertex whose turn has a sine under this is collinear, not a corner. */
const COLLINEAR_SINE = 1e-6;

/**
 * A segment parameter this close to 0 or 1 is a hit on the other path's
 * vertex rather than inside its segment.
 */
const VERTEX_PARAMETER = 1e-9;

/**
 * The longest endpoint head along the line, in stroke widths: every head of
 * `renderEndpoint` fits in `DEFAULT_ARROW_SIZE * strokeWidth / 2` (the
 * diamond, the longest, reaches 7.07 of them).
 */
const HEAD_LENGTH_PER_STROKE = DEFAULT_ARROW_SIZE / 2;

/** A polyline needs two points to have a segment. */
const MIN_POLYLINE_POINTS = 2;

/**
 * The most segment pairs one plan may test. A document is shared, so its
 * paths are hostile input: past this the connector draws flat rather than
 * freeze every viewer's paint loop. A routed connector on a busy board tests
 * a few hundred pairs; the 500-connector budget scene stays far below it.
 *
 * ponytail: a per-plan ceiling, recomputed on every paint, so a board of
 * N hopping connectors still costs N × this at worst. Upgrade: cache each
 * plan keyed on the path revisions of the connector and of those below it,
 * then raise the ceiling.
 */
export const MAX_SEGMENT_PAIRS = 20_000;

/** The hop radius of a connector of this stroke width. */
export function crossingRadius(strokeWidth: number): number {
  return Math.min(
    Math.max(MIN_HOP_RADIUS, HOP_RADIUS_PER_STROKE * strokeWidth),
    MAX_HOP_RADIUS_PER_STROKE * strokeWidth
  );
}

const sub = (a: IVec, b: IVec): IVec => [a[0] - b[0], a[1] - b[1]];
const cross = (a: IVec, b: IVec) => a[0] * b[1] - a[1] * b[0];
const dot = (a: IVec, b: IVec) => a[0] * b[0] + a[1] * b[1];
const length = (a: IVec) => Math.hypot(a[0], a[1]);

/**
 * The path without repeated points nor vertices that do not turn. A vertex
 * where the path turns BACK on itself (a zero cross product, a negative dot
 * product) is a corner, not a straight run.
 */
export function simplifyPolyline(points: readonly IVec[]): IVec[] {
  const distinct = points.filter(
    (point, index) =>
      index === 0 ||
      point[0] !== points[index - 1][0] ||
      point[1] !== points[index - 1][1]
  );
  return distinct.filter((point, index) => {
    if (index === 0 || index === distinct.length - 1) return true;
    const into = sub(point, distinct[index - 1]);
    const out = sub(distinct[index + 1], point);
    return (
      dot(into, out) <= 0 ||
      Math.abs(cross(into, out)) > COLLINEAR_SINE * length(into) * length(out)
    );
  });
}

/** A polyline's box, for the cheap reject before any segment test. */
interface Box {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/*
 * The functions below run inside the paint loop, once per hopping connector
 * per frame, over every connector below it (the 500-connector budget of
 * `crossings-below.unit.spec.ts`). Plain loops and scalar arithmetic on
 * purpose: the array-method version allocated a vector per segment test and
 * cost twice the frame.
 */

function boxOf(points: readonly IVec[]): Box {
  const box: Box = {
    minX: Infinity,
    minY: Infinity,
    maxX: -Infinity,
    maxY: -Infinity,
  };
  for (const [x, y] of points) {
    if (x < box.minX) box.minX = x;
    if (y < box.minY) box.minY = y;
    if (x > box.maxX) box.maxX = x;
    if (y > box.maxY) box.maxY = y;
  }
  return box;
}

/**
 * The box of a polyline, remembered per array: a connector's `absolutePath`
 * is replaced, never mutated, when it moves, and every connector above it
 * asks for its box on every paint.
 */
const boxes = new WeakMap<readonly IVec[], Box>();

function cachedBoxOf(points: readonly IVec[]): Box {
  let box = boxes.get(points);
  if (!box) {
    box = boxOf(points);
    boxes.set(points, box);
  }
  return box;
}

const boxesMeet = (a: Box, b: Box) =>
  a.minX <= b.maxX && b.minX <= a.maxX && a.minY <= b.maxY && b.minY <= a.maxY;

interface Other {
  points: readonly IVec[];
  box: Box;
}

/**
 * Whether the other path, meeting the line `a0 → a1` at its interior vertex
 * `index`, passes from one side of it to the other there. A neighbour ON the
 * line (a shared trunk) or both neighbours on one side (a touch) is no
 * crossing.
 */
function crossesAtVertex(
  points: readonly IVec[],
  index: number,
  ax: number,
  ay: number,
  dax: number,
  day: number
): boolean {
  const side = ([x, y]: IVec) => dax * (y - ay) - day * (x - ax);
  return side(points[index - 1]) * side(points[index + 1]) < 0;
}

/**
 * The distances along `a0 → a1` where it CROSSES a segment of `others`,
 * the skip rules applied: no crossing within `startSkip` / `endSkip` of
 * either end of this segment (a corner, an end of the path, its head), nor
 * within `radius` of an end of the other polyline (a junction). Parallel
 * segments — overlapping included — meet along a length, not at a point, and
 * are skipped; a hit on a vertex of the other polyline counts once, and only
 * when it passes through (`crossesAtVertex`).
 */
function crossingsAlong(
  a0: IVec,
  a1: IVec,
  others: readonly Other[],
  radius: number,
  startSkip: number,
  endSkip: number
): number[] {
  const [ax, ay] = a0;
  const dax = a1[0] - ax;
  const day = a1[1] - ay;
  const la = Math.hypot(dax, day);
  const segmentBox = boxOf([a0, a1]);
  const alongs: number[] = [];

  for (const other of others) {
    if (!boxesMeet(segmentBox, other.box)) continue;
    const points = other.points;
    const [fx, fy] = points[0];
    const [lx, ly] = points[points.length - 1];
    for (let j = 0; j < points.length - 1; j++) {
      const [bx, by] = points[j];
      const dbx = points[j + 1][0] - bx;
      const dby = points[j + 1][1] - by;
      const denominator = dax * dby - day * dbx;
      if (Math.abs(denominator) <= PARALLEL_SINE * la * Math.hypot(dbx, dby)) {
        continue;
      }
      const ox = bx - ax;
      const oy = by - ay;
      const t = (ox * dby - oy * dbx) / denominator;
      if (t < 0 || t > 1) continue;
      const u = (ox * day - oy * dax) / denominator;
      if (u < 0 || u > 1) continue;
      // A vertex is the end of one segment and the start of the next: judged
      // once, from the segment it starts (an end vertex is a junction).
      if (u >= 1 - VERTEX_PARAMETER) continue;
      if (
        u <= VERTEX_PARAMETER &&
        (j === 0 || !crossesAtVertex(points, j, ax, ay, dax, day))
      ) {
        continue;
      }
      const along = t * la;
      if (along < startSkip || along > la - endSkip) continue;
      const px = ax + t * dax;
      const py = ay + t * day;
      if (Math.hypot(px - fx, py - fy) < radius) continue;
      if (Math.hypot(px - lx, py - ly) < radius) continue;
      alongs.push(along);
    }
  }
  return alongs;
}

/** Crossings sorted along one segment, merged into hops of `2 * radius` or more. */
function mergeIntoHops(alongs: number[], radius: number): CrossingHop[] {
  const hops: CrossingHop[] = [];
  for (const along of alongs.sort((a, b) => a - b)) {
    const last = hops.at(-1);
    if (last && along - radius < last.end) {
      last.end = along + radius;
    } else {
      hops.push({ start: along - radius, end: along + radius });
    }
  }
  return hops;
}

/** Which ends of the path carry an endpoint head (`PointStyle` not `None`). */
export interface CrossingHeads {
  front: boolean;
  rear: boolean;
}

const NO_HEADS: CrossingHeads = { front: false, rear: false };

/**
 * The hops of `path` over every polyline of `below`, or `null` when there is
 * none — the renderer then draws the plain polyline, exactly as a flat
 * connector does.
 *
 * `path` and `below` must be in the same coordinate frame; nothing else is
 * assumed about them. A hop is a distance along a segment, so the plan holds
 * in any frame the points are later moved to. `heads` says which ends of
 * `path` (front = its first point) carry an endpoint head a hop must clear.
 */
export function planCrossings(
  path: readonly IVec[],
  below: readonly (readonly IVec[])[],
  strokeWidth: number,
  heads: CrossingHeads = NO_HEADS
): CrossingPlan | null {
  const points = simplifyPolyline(path);
  if (points.length < MIN_POLYLINE_POINTS || below.length === 0) return null;

  const radius = crossingRadius(strokeWidth);
  // A stored stroke width is document data: a negative or NaN one gives no
  // radius, and `ctx.arc` throws on a negative one, aborting the frame.
  if (!(radius > 0)) return null;
  const ownBox = boxOf(points);
  const others = below
    .filter(other => other.length >= MIN_POLYLINE_POINTS)
    .map(other => ({ points: other, box: cachedBoxOf(other) }))
    .filter(other => boxesMeet(ownBox, other.box));
  if (others.length === 0) return null;

  const pairs =
    (points.length - 1) *
    others.reduce((sum, other) => sum + other.points.length - 1, 0);
  if (pairs > MAX_SEGMENT_PAIRS) return null;

  // A hop is centred on its crossing, so it clears a head when its centre
  // sits one radius past it.
  const headSkip = radius + HEAD_LENGTH_PER_STROKE * strokeWidth;
  const last = points.length - 2;

  // A merged hop can grow past a corner only if two crossings sit within
  // `radius` of it, and those were dropped: every hop stays in its segment.
  const hops = points
    .slice(0, -1)
    .map((start, index) =>
      mergeIntoHops(
        crossingsAlong(
          start,
          points[index + 1],
          others,
          radius,
          index === 0 && heads.front ? headSkip : radius,
          index === last && heads.rear ? headSkip : radius
        ),
        radius
      )
    );

  return hops.some(segment => segment.length > 0)
    ? { points, hops, radius }
    : null;
}

/** The point `distance` along `from → to`, pushed `lift` along `normal`. */
function pointAlong(
  from: IVec,
  unit: IVec,
  distance: number,
  normal: IVec = [0, 0],
  lift = 0
): IVec {
  return [
    from[0] + unit[0] * distance + normal[0] * lift,
    from[1] + unit[1] * distance + normal[1] * lift,
  ];
}

/** The subset of a 2D context the planned path is traced into. */
export type CrossingPathSink = Pick<
  CanvasRenderingContext2D,
  'moveTo' | 'lineTo' | 'arc'
>;

/**
 * Traces `plan` into `sink`: straight between hops, and over each hop either
 * a bump — a quarter circle up, a straight top when merged hops made it wider
 * than `2 * radius`, a quarter circle down — or a gap, a `moveTo` across it.
 *
 * The bump always rises toward the top of the screen (toward the left on a
 * vertical segment), whatever direction the connector runs in, so a column of
 * parallel connectors hops the same way.
 */
export function traceCrossingPlan(
  sink: CrossingPathSink,
  plan: CrossingPlan,
  mode: 'bump' | 'gap'
): void {
  const { points, hops, radius } = plan;
  sink.moveTo(points[0][0], points[0][1]);

  points.slice(0, -1).forEach((start, index) => {
    const end = points[index + 1];
    const delta = sub(end, start);
    const segmentLength = length(delta);
    const unit: IVec = [delta[0] / segmentLength, delta[1] / segmentLength];
    // The clockwise normal in screen space (y down); flipped when it points
    // down, or right on a vertical segment.
    const clockwise: IVec = [unit[1], -unit[0]];
    const flip =
      clockwise[1] > 0 ||
      (Math.abs(clockwise[1]) < COLLINEAR_SINE && clockwise[0] > 0);
    const normal: IVec = flip ? [-clockwise[0], -clockwise[1]] : clockwise;
    const backward = Math.atan2(-unit[1], -unit[0]);
    const up = Math.atan2(normal[1], normal[0]);
    const forward = Math.atan2(unit[1], unit[0]);

    hops[index].forEach(hop => {
      const before = pointAlong(start, unit, hop.start);
      sink.lineTo(before[0], before[1]);
      if (mode === 'gap') {
        const after = pointAlong(start, unit, hop.end);
        sink.moveTo(after[0], after[1]);
        return;
      }
      const rise = pointAlong(start, unit, hop.start + radius);
      sink.arc(rise[0], rise[1], radius, backward, up, flip);
      const fall = pointAlong(start, unit, hop.end - radius);
      const top = pointAlong(start, unit, hop.end - radius, normal, radius);
      sink.lineTo(top[0], top[1]);
      sink.arc(fall[0], fall[1], radius, up, forward, flip);
    });

    sink.lineTo(end[0], end[1]);
  });
}
