import { equalEarth } from '../../core/chart/geography/equal-earth.js';
import {
  type Extent,
  type Meridian,
  geographicBounds,
  meridianFor,
  recentered,
  relativePosition,
  projectBounds,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../../core/chart/geography/scale.js';
import type { ChartPoint } from '../../core/chart/types.js';

export type MapViewport = { center: [number, number]; zoom: number };
export type MapSize = { width: number; height: number };
export type Positions = Pick<ChartPoint, 'coordinates' | 'zone'> & {
  value?: number | null;
};
export type MapArea = { bounds: Extent; meridian: Meridian };

const HOME_MAX_ZOOM = 64;
const SINGLE_DOT_ZOOM = 24;
const EDGE_GAP = 48;
const OCCUPANCY = 0.8;

export function mapScale({ width, height }: MapSize) {
  return Math.min(width / WORLD_WIDTH, height / WORLD_HEIGHT);
}

export function visibleExtent(
  view: MapViewport,
  size: MapSize,
  margin = 0
): Extent {
  const scale = mapScale(size) * view.zoom;
  const dx = (size.width / 2 + margin) / scale;
  const dy = (size.height / 2 + margin) / scale;
  const [x, y] = view.center;
  return [x - dx, y - dy, x + dx, y + dy];
}

export function intersects(a: Extent, b: Extent) {
  return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
}

const hasMark = (p: Positions) => !p.zone || (p.value ?? 0) > 0;

export function footprint(points: readonly Positions[]) {
  const box = geographicBounds();
  for (const point of points)
    if (point.coordinates && hasMark(point)) box.add(point.coordinates);
  return box.value();
}

export function around(
  points: readonly Positions[],
  meridian: Meridian
): Extent | undefined {
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (const point of points) {
    if (!point.coordinates || !hasMark(point)) continue;
    const [x, y] = equalEarth.project(
      relativePosition(point.coordinates, meridian)
    );
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  return left <= right ? [left, top, right, bottom] : undefined;
}

function union(a: Extent, b: Extent): Extent {
  return [
    Math.min(a[0], b[0]),
    Math.min(a[1], b[1]),
    Math.max(a[2], b[2]),
    Math.max(a[3], b[3]),
  ];
}

/** A geographic component straddling the cut becomes two pieces on the map. */
export function projectedPieces(
  [west, south, east, north]: Extent,
  meridian: Meridian
): Extent[] {
  if (!meridian) return [projectBounds([west, south, east, north])];
  const parts: Extent[] = [];
  if (west < 0)
    parts.push(
      projectBounds([west + 180, south, Math.min(east, 0) + 180, north])
    );
  if (east >= 0)
    parts.push(
      projectBounds([Math.max(west, 0) - 180, south, east - 180, north])
    );
  return parts;
}

/** Include the land under the symbols. A distant dependency of the same
 * country should only widen the initial view if there is actually data there. */
function scopeBounds(
  components: readonly Extent[],
  data: Extent,
  meridian: Meridian
): Extent {
  const pieces = components.flatMap(bounds =>
    projectedPieces(bounds, meridian)
  );
  let largest: Extent | undefined;
  let best = -1;
  let combined = data;
  for (const area of pieces) {
    if (!intersects(area, data)) continue;
    const weight = (area[2] - area[0]) * (area[3] - area[1]);
    if (weight > best) {
      largest = area;
      best = weight;
    }
  }
  if (largest) {
    // Include neighbouring islands and peninsulas even if they have no marks.
    const [left, top, right, bottom] = largest;
    const dx = (right - left) / 2,
      dy = (bottom - top) / 2;
    const nearby: Extent = [left - dx, top - dy, right + dx, bottom + dy];
    for (const area of pieces) {
      if (intersects(area, nearby)) combined = union(combined, area);
    }
  }
  return combined;
}

/** Fit all valid coordinates in projected units, leaving room even for a pie
 * at the edge. The saved coordinates and the user's later zoom stay untouched. */
export function fitMap(size: MapSize, extent?: Extent): MapViewport {
  const world: MapViewport = { center: [0, 0], zoom: 1 };
  const scale = mapScale(size);
  if (!extent || !(scale > 0) || !extent.every(Number.isFinite)) return world;
  const [left, top, right, bottom] = extent;
  const width = right - left;
  const height = bottom - top;
  const room = (pixels: number) =>
    Math.min(pixels * OCCUPANCY, Math.max(pixels / 2, pixels - EDGE_GAP * 2));
  const zoom =
    width === 0 && height === 0
      ? SINGLE_DOT_ZOOM
      : Math.min(
          HOME_MAX_ZOOM,
          room(size.width) / width / scale,
          room(size.height) / height / scale
        );
  if (zoom <= 1) return world;
  return { center: [(left + right) / 2, (top + bottom) / 2], zoom };
}

export function homeExtent(
  points: readonly Positions[],
  raw?: Extent,
  components?: readonly Extent[],
  rotate = true
) {
  const meridian = rotate ? meridianFor(raw ?? footprint(points)) : 0;
  let bounds = around(points, meridian);
  if (raw && bounds && meridianFor(raw) === meridian)
    bounds = union(bounds, projectBounds(recentered(raw)));
  if (components && bounds) bounds = scopeBounds(components, bounds, meridian);
  return { bounds, meridian };
}
