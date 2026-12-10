import type { IVec, PointLocation } from '@labre/global/gfx';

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
 *
 * A curved connector takes part both ways (ADR 0060): below, its bezier is
 * sampled into a polyline (`curvePolyline`); above, the same rules hold on
 * each cubic as on a segment, measured along the sampled curve, and the
 * sampling vertices are not corners (`planCurveCrossings`).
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
 * cost twice the frame. Indexed reads rather than array destructuring in the
 * segment loop too: with sampled curves below, destructuring each point cost
 * two and a half times the mixed budget scene.
 */

/** The box of `points[from..to]`, both included; the whole array by default. */
function boxOf(points: readonly IVec[], from = 0, to = points.length - 1): Box {
  const box: Box = {
    minX: Infinity,
    minY: Infinity,
    maxX: -Infinity,
    maxY: -Infinity,
  };
  for (let i = from; i <= to; i++) {
    const x = points[i][0];
    const y = points[i][1];
    if (x < box.minX) box.minX = x;
    if (y < box.minY) box.minY = y;
    if (x > box.maxX) box.maxX = x;
    if (y > box.maxY) box.maxY = y;
  }
  return box;
}

const boxesMeet = (a: Box, b: Box) =>
  a.minX <= b.maxX && b.minX <= a.maxX && a.minY <= b.maxY && b.minY <= a.maxY;

/**
 * How many segments share one box in the broad phase: a run of a polyline
 * below whose box misses a segment is skipped whole, and a curve above
 * searches for nearby paths once per run of its samples.
 */
const SAMPLE_RUN = 8;

/** The boxes of `points`' runs of `SAMPLE_RUN` segments, in order. */
function runBoxesOf(points: readonly IVec[], from = 0, to = points.length - 1) {
  const boxes: Box[] = [];
  for (let k = from; k < to; k += SAMPLE_RUN) {
    boxes.push(boxOf(points, k, Math.min(k + SAMPLE_RUN, to)));
  }
  return boxes;
}

interface Other {
  points: readonly IVec[];
  box: Box;
  /** `runs[r]` holds segments `r * SAMPLE_RUN` to `(r + 1) * SAMPLE_RUN - 1`. */
  runs: Box[];
  /** The segments worth scanning, `[from, to)`; the whole path when absent. */
  from?: number;
  to?: number;
}

/**
 * A polyline below, with its boxes, remembered per array: a connector's
 * `absolutePath` (and a curve's samples) is replaced, never mutated, when it
 * moves, and every connector above it asks for it on every paint.
 */
const othersByPath = new WeakMap<readonly IVec[], Other>();

function cachedOtherOf(points: readonly IVec[]): Other {
  let other = othersByPath.get(points);
  if (!other) {
    other = { points, box: boxOf(points), runs: runBoxesOf(points) };
    othersByPath.set(points, other);
  }
  return other;
}

/**
 * A connector's own path, simplified, remembered per array for the same
 * reason: it is replanned on every paint and moves far less often.
 */
const simplifiedPaths = new WeakMap<readonly IVec[], IVec[]>();

function cachedSimplified(path: readonly IVec[]): IVec[] {
  let points = simplifiedPaths.get(path);
  if (!points) {
    points = simplifyPolyline(path);
    simplifiedPaths.set(path, points);
  }
  return points;
}

/**
 * `other` narrowed to the run of its segments whose boxes meet `box`, or
 * `null` when none does. A curve above scans the others once per run of
 * samples instead of once per sample segment: the mixed budget scene spent
 * most of its frame scanning far segments of long sampled curves.
 */
function narrowedTo(other: Other, box: Box): Other | null {
  const { points } = other;
  // Segment `j` misses `box` when both its ends lie past one of its sides.
  const misses = (j: number) =>
    (points[j][0] < box.minX && points[j + 1][0] < box.minX) ||
    (points[j][0] > box.maxX && points[j + 1][0] > box.maxX) ||
    (points[j][1] < box.minY && points[j + 1][1] < box.minY) ||
    (points[j][1] > box.maxY && points[j + 1][1] > box.maxY);
  const segments = points.length - 1;
  let from = 0;
  while (from < segments && misses(from)) from++;
  if (from === segments) return null;
  let to = segments;
  while (misses(to - 1)) to--;
  return { points, box: other.box, runs: other.runs, from, to };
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
  const ax = a0[0];
  const ay = a0[1];
  const dax = a1[0] - ax;
  const day = a1[1] - ay;
  const la = Math.hypot(dax, day);
  const minX = Math.min(ax, a1[0]);
  const minY = Math.min(ay, a1[1]);
  const maxX = Math.max(ax, a1[0]);
  const maxY = Math.max(ay, a1[1]);
  const alongs: number[] = [];
  // A NaN or infinite end (hostile document data) crosses nothing. Checked
  // here because the box rejects below are written `a > b || …`, which every
  // comparison with NaN fails, so they would let it through to the maths.
  if (!Number.isFinite(minX + minY + maxX + maxY)) return alongs;

  for (const other of others) {
    const box = other.box;
    if (
      minX > box.maxX ||
      box.minX > maxX ||
      minY > box.maxY ||
      box.minY > maxY
    ) {
      continue;
    }
    const points = other.points;
    const fx = points[0][0];
    const fy = points[0][1];
    const lx = points[points.length - 1][0];
    const ly = points[points.length - 1][1];
    const to = other.to ?? points.length - 1;
    const runs = other.runs;
    for (let j = other.from ?? 0; j < to; j++) {
      // A run whose box misses this segment's holds no segment the test
      // below would keep: skip it whole.
      if (j % SAMPLE_RUN === 0) {
        const run = runs[j / SAMPLE_RUN];
        if (
          minX > run.maxX ||
          run.minX > maxX ||
          minY > run.maxY ||
          run.minY > maxY
        ) {
          j += SAMPLE_RUN - 1;
          continue;
        }
      }
      // Indexed reads, not destructuring: this is the innermost loop.
      const bx = points[j][0];
      const by = points[j][1];
      const ex = points[j + 1][0];
      const ey = points[j + 1][1];
      // Both ends past one side of this segment's box: no crossing. A sampled
      // curve below has many short segments, most of them far away.
      if (
        (bx < minX && ex < minX) ||
        (bx > maxX && ex > maxX) ||
        (by < minY && ey < minY) ||
        (by > maxY && ey > maxY)
      ) {
        continue;
      }
      const dbx = ex - bx;
      const dby = ey - by;
      const denominator = dax * dby - day * dbx;
      if (Math.abs(denominator) <= PARALLEL_SINE * la * Math.hypot(dbx, dby)) {
        continue;
      }
      const ox = bx - ax;
      const oy = by - ay;
      // Written to fail on NaN: a NaN point of the other path reaches here.
      const t = (ox * dby - oy * dbx) / denominator;
      if (!(t >= 0 && t <= 1)) continue;
      const u = (ox * day - oy * dax) / denominator;
      if (!(u >= 0 && u <= 1)) continue;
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
 * The polylines of `below` whose box meets the one of `points`, or `null`
 * when none does or when testing them would cost more than
 * `MAX_SEGMENT_PAIRS`.
 */
function othersWithinBudget(
  points: readonly IVec[],
  below: readonly (readonly IVec[])[]
): Other[] | null {
  const ownBox = cachedOtherOf(points).box;
  const others: Other[] = [];
  let otherSegments = 0;
  for (const polyline of below) {
    if (polyline.length < MIN_POLYLINE_POINTS) continue;
    const other = cachedOtherOf(polyline);
    if (!boxesMeet(ownBox, other.box)) continue;
    others.push(other);
    otherSegments += polyline.length - 1;
  }
  if (others.length === 0) return null;

  const pairs = (points.length - 1) * otherSegments;
  return pairs > MAX_SEGMENT_PAIRS ? null : others;
}

/**
 * How far from an end that carries a head a crossing must sit: a hop is
 * centred on its crossing, so it clears the head when its centre sits one
 * radius past it.
 */
const headSkipOf = (radius: number, strokeWidth: number) =>
  radius + HEAD_LENGTH_PER_STROKE * strokeWidth;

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
  if (below.length === 0) return null;
  const points = cachedSimplified(path);
  if (points.length < MIN_POLYLINE_POINTS) return null;

  const radius = crossingRadius(strokeWidth);
  // A stored stroke width is document data: a negative or NaN one gives no
  // radius, and `ctx.arc` throws on a negative one, aborting the frame.
  if (!(radius > 0)) return null;
  const others = othersWithinBudget(points, below);
  if (!others) return null;

  const headSkip = headSkipOf(radius, strokeWidth);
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

/** A cubic bezier: its start, the two control points, its end. */
export type Cubic = [IVec, IVec, IVec, IVec];

/**
 * A hop on one cubic of a curve: the curve parameters where it starts and
 * ends, `0 <= from < to <= 1`.
 */
export interface CurveCrossingHop {
  from: number;
  to: number;
}

/**
 * What the renderer draws instead of the plain curve: the cubics of the path,
 * one per pair of points as the renderer draws them, and the hops of each,
 * sorted along it. `hops[i]` belongs to `curves[i]`.
 */
export interface CurveCrossingPlan {
  curves: Cubic[];
  hops: CurveCrossingHop[][];
  radius: number;
}

/** Either plan: the renderer traces it with `traceConnectorCrossingPlan`. */
export type ConnectorCrossingPlan = CrossingPlan | CurveCrossingPlan;

/**
 * How far, in model units, a sampled curve may stray from its bezier. It only
 * places the crossings: the curve is still drawn from its own control points,
 * and a hop at least twelve units wide hides one unit of offset. Half a unit
 * cost the mixed budget scene a third more samples, and its frame under a
 * parallel run.
 */
const CURVE_TOLERANCE = 1;

/**
 * The most segments one cubic is sampled into, whatever its control points
 * say: they are document data, and a hostile one must not buy a huge
 * polyline.
 */
const MAX_CUBIC_SEGMENTS = 64;

/**
 * The flatness bound of a cubic (Wang's formula): `n` segments keep the
 * polyline within the tolerance of the curve when
 * `n >= sqrt(3 * (3 - 1) / 8 * dd / tolerance)`, `dd` the largest second
 * difference of the control points.
 */
const CUBIC_FLATNESS = 0.75;

/** The cubics a curved path is drawn as, one per pair of points. */
function cubicsOf(path: readonly PointLocation[]): Cubic[] {
  return path.slice(0, -1).map((start, index) => {
    const end = path[index + 1];
    return [[start[0], start[1]], start.absOut, end.absIn, [end[0], end[1]]];
  });
}

/** How many segments keep `cubic`'s polyline within `CURVE_TOLERANCE`. */
function cubicSegmentCount([p0, p1, p2, p3]: Cubic): number {
  const dd = Math.max(
    Math.hypot(p0[0] - 2 * p1[0] + p2[0], p0[1] - 2 * p1[1] + p2[1]),
    Math.hypot(p1[0] - 2 * p2[0] + p3[0], p1[1] - 2 * p2[1] + p3[1])
  );
  const count = Math.ceil(Math.sqrt((CUBIC_FLATNESS * dd) / CURVE_TOLERANCE));
  // A NaN control point (hostile data) gives a NaN count: one segment.
  return count >= 1 ? Math.min(count, MAX_CUBIC_SEGMENTS) : 1;
}

/** The point of `cubic` at parameter `t`; exact at `t = 0` and `t = 1`. */
function cubicPoint([p0, p1, p2, p3]: Cubic, t: number): IVec {
  const mt = 1 - t;
  const a = mt * mt * mt;
  const b = 3 * mt * mt * t;
  const c = 3 * mt * t * t;
  const d = t * t * t;
  return [
    a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
    a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1],
  ];
}

/**
 * A curve sampled into a polyline: `points[first[i]]` to
 * `points[first[i + 1]]` is cubic `i`, at evenly spaced parameters; the last
 * point of a cubic is the first of the next.
 */
interface CurveSamples {
  cubics: Cubic[];
  points: IVec[];
  first: number[];
  /** Per cubic, `lengths[i][k]`: the sampled length up to its sample `k`. */
  lengths: number[][];
  /**
   * Per cubic, the box of each run of `SAMPLE_RUN` sample segments: what a
   * curve above searches the others with. Like the rest, it depends on the
   * path alone, so it is built once per shape and not once per paint.
   */
  runBoxes: Box[][];
}

function sampleCurve(path: readonly PointLocation[]): CurveSamples {
  const cubics = cubicsOf(path);
  const points: IVec[] = cubics.length > 0 ? [cubics[0][0]] : [];
  const first: number[] = [0];
  cubics.forEach(cubic => {
    const count = cubicSegmentCount(cubic);
    points.push(
      ...Array.from({ length: count }, (_, k) =>
        cubicPoint(cubic, (k + 1) / count)
      )
    );
    first.push(points.length - 1);
  });
  const lengths = cubics.map((_, index) => {
    const sums = [0];
    for (let k = first[index]; k < first[index + 1]; k++) {
      sums.push(sums[sums.length - 1] + length(sub(points[k + 1], points[k])));
    }
    return sums;
  });
  const runBoxes = cubics.map((_, index) =>
    runBoxesOf(points, first[index], first[index + 1])
  );
  return { cubics, points, first, lengths, runBoxes };
}

/**
 * The samples of a curved path, remembered per array: a connector's
 * `absolutePath` is replaced, never mutated, so a curve is sampled once per
 * shape, not once per paint of every connector above it.
 */
const curveSamples = new WeakMap<readonly PointLocation[], CurveSamples>();

function cachedCurveSamples(path: readonly PointLocation[]): CurveSamples {
  let samples = curveSamples.get(path);
  if (!samples) {
    samples = sampleCurve(path);
    curveSamples.set(path, samples);
  }
  return samples;
}

/**
 * A curved connector's path as the polyline a connector above it hops over,
 * within `CURVE_TOLERANCE` of the drawn bezier. The same array for the same
 * path, so its box is cached too.
 */
export function curvePolyline(path: readonly PointLocation[]): readonly IVec[] {
  return cachedCurveSamples(path).points;
}

/**
 * The parameter, on a cubic sampled evenly, of the point `distance` along
 * its polyline; `lengths[k]` is the length up to sample `k`.
 */
function parameterAt(lengths: readonly number[], distance: number): number {
  const segments = lengths.length - 1;
  // The segment that holds `distance`: the last one when it is past the end.
  const reached = lengths.findIndex(
    (sum, index) => index > 0 && sum >= distance
  );
  const k = reached > 0 ? reached - 1 : segments - 1;
  const span = lengths[k + 1] - lengths[k];
  const fraction = span > 0 ? (distance - lengths[k]) / span : 0;
  return Math.min(1, Math.max(0, (k + fraction) / segments));
}

/**
 * The hops of a curved `path` over every polyline of `below`, or `null` when
 * there is none — the renderer then draws the plain curve.
 *
 * The rules of `planCrossings`, with a cubic in the place of a segment: no
 * hop within `radius` of either end of a cubic (past the head at an end that
 * carries one), none at an end of the other path, crossings closer than
 * `2 * radius` merged. Distances are measured along the sampled curve, and a
 * sampling vertex is NOT a corner: a crossing on or next to one hops like any
 * other. A hop is returned as the curve parameters of its two ends.
 */
export function planCurveCrossings(
  path: readonly PointLocation[],
  below: readonly (readonly IVec[])[],
  strokeWidth: number,
  heads: CrossingHeads = NO_HEADS
): CurveCrossingPlan | null {
  if (path.length < MIN_POLYLINE_POINTS || below.length === 0) return null;
  const radius = crossingRadius(strokeWidth);
  if (!(radius > 0)) return null;

  const {
    cubics,
    points,
    first,
    lengths: cubicLengths,
    runBoxes,
  } = cachedCurveSamples(path);
  const others = othersWithinBudget(points, below);
  if (!others) return null;

  const headSkip = headSkipOf(radius, strokeWidth);
  const last = cubics.length - 1;

  const hops = cubics.map((_, index) => {
    const startSkip = index === 0 && heads.front ? headSkip : radius;
    const endSkip = index === last && heads.rear ? headSkip : radius;
    const lengths = cubicLengths[index];
    const base = first[index];
    const alongs: number[] = [];
    let nearby: Other[] = [];
    for (let k = 0; base + k < first[index + 1]; k++) {
      // The others near a run of samples, narrowed to their segments near it,
      // found once per run rather than once per short sample segment.
      if (k % SAMPLE_RUN === 0) {
        const runBox = runBoxes[index][k / SAMPLE_RUN];
        nearby = [];
        for (const other of others) {
          if (!boxesMeet(runBox, other.box)) continue;
          const narrowed = narrowedTo(other, runBox);
          if (narrowed) nearby.push(narrowed);
        }
      }
      if (nearby.length === 0) continue;
      const offset = lengths[k];
      // No skip inside the cubic: its sampling vertices are not corners.
      for (const along of crossingsAlong(
        points[base + k],
        points[base + k + 1],
        nearby,
        radius,
        0,
        0
      )) {
        alongs.push(offset + along);
      }
    }
    const total = lengths[lengths.length - 1];
    // A crossing exactly on a sampling vertex is found on both of its
    // segments, and merges into one hop.
    return mergeIntoHops(
      alongs.filter(along => along >= startSkip && along <= total - endSkip),
      radius
    ).map(hop => ({
      from: parameterAt(lengths, hop.start),
      to: parameterAt(lengths, hop.end),
    }));
  });

  return hops.some(cubic => cubic.length > 0)
    ? { curves: cubics, hops, radius }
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
  'moveTo' | 'lineTo' | 'arc' | 'bezierCurveTo'
>;

/** The directions a hop on one straight line is drawn with. */
interface HopFrame {
  unit: IVec;
  normal: IVec;
  /** Whether the arcs run counter-clockwise, so the bump rises. */
  flip: boolean;
  backward: number;
  up: number;
  forward: number;
}

/**
 * The frame of a hop on `start → end`: its normal points toward the top of
 * the screen (toward the left on a vertical line), whatever direction the
 * line runs in, so a column of parallel connectors hops the same way.
 */
function hopFrame(start: IVec, end: IVec): HopFrame {
  const delta = sub(end, start);
  const lineLength = length(delta);
  const unit: IVec = [delta[0] / lineLength, delta[1] / lineLength];
  // The clockwise normal in screen space (y down); flipped when it points
  // down, or right on a vertical segment.
  const clockwise: IVec = [unit[1], -unit[0]];
  const flip =
    clockwise[1] > 0 ||
    (Math.abs(clockwise[1]) < COLLINEAR_SINE && clockwise[0] > 0);
  const normal: IVec = flip ? [-clockwise[0], -clockwise[1]] : clockwise;
  return {
    unit,
    normal,
    flip,
    backward: Math.atan2(-unit[1], -unit[0]),
    up: Math.atan2(normal[1], normal[0]),
    forward: Math.atan2(unit[1], unit[0]),
  };
}

/**
 * One hop, the pen already at its start (`hopStart` along the line from
 * `origin`): a bump — a quarter circle up, a straight top when merged hops
 * made it wider than `2 * radius`, a quarter circle down — or a gap, a
 * `moveTo` across it.
 */
function traceHop(
  sink: CrossingPathSink,
  origin: IVec,
  frame: HopFrame,
  hop: CrossingHop,
  radius: number,
  mode: 'bump' | 'gap'
): void {
  const { unit, normal, flip, backward, up, forward } = frame;
  if (mode === 'gap') {
    const after = pointAlong(origin, unit, hop.end);
    sink.moveTo(after[0], after[1]);
    return;
  }
  const rise = pointAlong(origin, unit, hop.start + radius);
  sink.arc(rise[0], rise[1], radius, backward, up, flip);
  const fall = pointAlong(origin, unit, hop.end - radius);
  const top = pointAlong(origin, unit, hop.end - radius, normal, radius);
  sink.lineTo(top[0], top[1]);
  sink.arc(fall[0], fall[1], radius, up, forward, flip);
}

/**
 * Traces `plan` into `sink`: straight between hops, a bump or a gap over each
 * one (`traceHop`).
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
    const frame = hopFrame(start, end);

    hops[index].forEach(hop => {
      const before = pointAlong(start, frame.unit, hop.start);
      sink.lineTo(before[0], before[1]);
      traceHop(sink, start, frame, hop, radius, mode);
    });

    sink.lineTo(end[0], end[1]);
  });
}

const lerp = (a: IVec, b: IVec, t: number): IVec => [
  a[0] * (1 - t) + b[0] * t,
  a[1] * (1 - t) + b[1] * t,
];

/** De Casteljau: `cubic` cut at `t` into the curve before and after. */
function splitCubic(cubic: Cubic, t: number): [Cubic, Cubic] {
  const [p0, p1, p2, p3] = cubic;
  const a = lerp(p0, p1, t);
  const b = lerp(p1, p2, t);
  const c = lerp(p2, p3, t);
  const d = lerp(a, b, t);
  const e = lerp(b, c, t);
  const f = lerp(d, e, t);
  return [
    [p0, a, d, f],
    [f, e, c, p3],
  ];
}

/** The part of `cubic` between parameters `from` and `to`; `[0, 1]` is itself. */
function sliceCubic(cubic: Cubic, from: number, to: number): Cubic {
  const tail = from > 0 ? splitCubic(cubic, from)[1] : cubic;
  if (to >= 1) return tail;
  const rest = 1 - from;
  return splitCubic(tail, rest > 0 ? (to - from) / rest : 0)[0];
}

/**
 * Traces a curve `plan` into `sink`: the bezier between hops, cut at the hop
 * parameters so the curve keeps its exact shape, and over each hop the bump
 * or gap of a straight line, on the chord between the hop's two ends. A chord
 * is a little shorter than its arc, so the bump's radius shrinks to fit it.
 * A cubic with no hop is drawn with its own control points, as the plain
 * curve is.
 */
export function traceCurveCrossingPlan(
  sink: CrossingPathSink,
  plan: CurveCrossingPlan,
  mode: 'bump' | 'gap'
): void {
  const { curves, hops, radius } = plan;
  sink.moveTo(curves[0][0][0], curves[0][0][1]);

  const curveTo = ([, c1, c2, end]: Cubic) =>
    sink.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], end[0], end[1]);

  curves.forEach((cubic, index) => {
    let from = 0;
    hops[index].forEach(hop => {
      const before = sliceCubic(cubic, from, hop.from);
      curveTo(before);
      const start = before[3];
      const end = cubicPoint(cubic, hop.to);
      const chord = length(sub(end, start));
      // Two hop ends on one point (a degenerate cubic): nothing to hop.
      if (chord > 0) {
        traceHop(
          sink,
          start,
          hopFrame(start, end),
          { start: 0, end: chord },
          Math.min(radius, chord / 2),
          mode
        );
      }
      from = hop.to;
    });
    curveTo(sliceCubic(cubic, from, 1));
  });
}

/** Traces either plan into `sink`, as the canvas renderer draws it. */
export function traceConnectorCrossingPlan(
  sink: CrossingPathSink,
  plan: ConnectorCrossingPlan,
  mode: 'bump' | 'gap'
): void {
  if ('curves' in plan) {
    traceCurveCrossingPlan(sink, plan, mode);
  } else {
    traceCrossingPlan(sink, plan, mode);
  }
}
