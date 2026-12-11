/**
 * The polygon tool's geometry, editor-free: which clicks become corners, and
 * how the closed outline is stored. `PolygonTool` calls these on every click;
 * a host with no editor calls them on the corners it was given, so an outline
 * it writes is the one the tool would have drawn (the Wardley polygon area,
 * ADR 0045). Exported on `@labre/affine-gfx-shape/headless`.
 */

export type PolygonPoint = readonly [number, number];

/**
 * Minimum distance (in model coords at zoom 1) between vertices to prevent
 * accidental double-placement.
 */
const MIN_VERTEX_DISTANCE = 5;

/**
 * Distance threshold (in model coords at zoom 1) to snap to the first vertex
 * and close the polygon.
 */
export const CLOSE_SNAP_DISTANCE = 10;

/** The tool closes no outline on fewer corners. */
const MIN_POLYGON_VERTICES = 3;

/**
 * Below this many square model units, every corner lies on one line: the
 * outline has a box but encloses nothing.
 */
const MIN_FAN_AREA = 1;

const distance = ([ax, ay]: PolygonPoint, [bx, by]: PolygonPoint) =>
  Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2);

/**
 * Whether a click at `point` closes the outline: three corners are placed and
 * it lands near the first. Thresholds are screen distances, hence `/ zoom`.
 */
export function closesPolygon(
  vertices: readonly PolygonPoint[],
  point: PolygonPoint,
  zoom: number
): boolean {
  return (
    vertices.length >= MIN_POLYGON_VERTICES &&
    distance(point, vertices[0]) < CLOSE_SNAP_DISTANCE / zoom
  );
}

/** Whether `point` is too close to the last placed corner to be a new one. */
export function tooCloseToLastVertex(
  vertices: readonly PolygonPoint[],
  point: PolygonPoint,
  zoom: number
): boolean {
  const last = vertices[vertices.length - 1];
  return !!last && distance(point, last) < MIN_VERTEX_DISTANCE / zoom;
}

/**
 * The corners the tool keeps from clicks at `points`, in order: a click that
 * closes the outline ends it (later points are never drawn), a click too
 * close to the last corner is dropped.
 */
export function polygonVerticesFromClicks(
  points: readonly PolygonPoint[],
  zoom = 1
): PolygonPoint[] {
  const kept: PolygonPoint[] = [];
  for (const point of points) {
    if (closesPolygon(kept, point, zoom)) break;
    if (tooCloseToLastVertex(kept, point, zoom)) continue;
    kept.push(point);
  }
  return kept;
}

/** A closed outline as a polygon shape stores it. */
interface StoredPolygonOutline {
  /** The corners' bounds, in model coords. */
  bound: { x: number; y: number; w: number; h: number };
  /** The corners normalised to `bound`, wound clockwise. */
  vertices: [number, number][];
}

/**
 * The outline the tool stores for `vertices`, or `null` when it draws none:
 * fewer than three corners, bounds under one unit on either axis, or corners
 * all on one line (collinear on a diagonal: a box, but nothing enclosed).
 * A self-crossing outline is still drawn: a symmetric bowtie nets zero signed
 * area, yet the author drew it.
 *
 * Clockwise once at creation (shoelace: positive is counter-clockwise in a
 * Y-down plane), so downstream tangent computation always produces
 * outward-pointing normals.
 */
export function storedPolygonOutline(
  vertices: readonly PolygonPoint[]
): StoredPolygonOutline | null {
  if (vertices.length < MIN_POLYGON_VERTICES) return null;
  const xs = vertices.map(([x]) => x);
  const ys = vertices.map(([, y]) => y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  const w = Math.max(...xs) - x;
  const h = Math.max(...ys) - y;
  if (w < 1 || h < 1) return null;
  if (fanArea(vertices) < MIN_FAN_AREA) return null;

  const normalized = vertices.map(([vx, vy]): [number, number] => [
    (vx - x) / w,
    (vy - y) / h,
  ]);
  const signedArea2 = normalized.reduce((sum, [x1, y1], i) => {
    const [x2, y2] = normalized[(i + 1) % normalized.length];
    return sum + (x2 - x1) * (y2 + y1);
  }, 0);
  if (signedArea2 > 0) normalized.reverse();
  return { bound: { x, y, w, h }, vertices: normalized };
}

/**
 * The sum of the triangles' absolute areas fanned from the first corner, in
 * square model units: zero exactly when every corner lies on one line through
 * it. Not the polygon's area (a bowtie's signed parts cancel there).
 */
function fanArea(vertices: readonly PolygonPoint[]): number {
  const [[x0, y0]] = vertices;
  return vertices.slice(1, -1).reduce((sum, [x1, y1], i) => {
    const [x2, y2] = vertices[i + 2];
    return sum + Math.abs((x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)) / 2;
  }, 0);
}
