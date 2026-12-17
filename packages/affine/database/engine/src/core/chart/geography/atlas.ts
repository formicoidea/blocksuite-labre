/**
 * The map's optional local atlas. The menu only needs atlas-zones, so keep
 * this module behind a dynamic import. See README.md for data provenance,
 * resolutions, hierarchy and the packed topology.
 */
import type { MapZone } from '../types.js';
import { arcs, boundaries, centers, regions } from './atlas-data.js';
import { mapZones } from './atlas-zones.js';

type GeoZone = MapZone;
export type GeoLevel = GeoZone['level'];

export const zones: readonly GeoZone[] = [
  ...mapZones.map((zone, i) => ({ ...zone, center: centers[i]! })),
  ...regions.map(([id, parentId, name, nameFr, center]): GeoZone => ({
    id,
    parentId,
    name,
    nameFr,
    center,
    level: 'region',
  })),
];

type Polygon = [
  west: number,
  south: number,
  east: number,
  north: number,
  rings: number[][],
];
type Shape = {
  zone: GeoZone;
  index: number;
  polygons?: Polygon[];
  children: Shape[];
};
const shapes = zones.map((zone, index): Shape => ({
  zone,
  index,
  children: [],
}));
const byId = new Map(shapes.map(shape => [shape.zone.id, shape]));
const continents: Shape[] = [];
const countries: Shape[] = [];
for (const shape of shapes) {
  const { parentId, level } = shape.zone;
  if (parentId) byId.get(parentId)!.children.push(shape);
  if (level === 'continent') continents.push(shape);
  if (level === 'country') countries.push(shape);
}

// Only parse a shape's ring references on first use. A world country map
// never expands the several thousand regional polygons.
const rows = boundaries.split('\n');
function polygons(shape: Shape): Polygon[] {
  return (shape.polygons ??= JSON.parse(rows[shape.index]!) as Polygon[]);
}

/** Separate WGS 84 boxes keep remote islands from inflating the viewport. */
export function zoneBounds(
  id: string
): readonly (readonly [number, number, number, number])[] {
  const shape = byId.get(id);
  if (!shape) return [];
  return polygons(shape).map(
    ([west, south, east, north]) => [west, south, east, north] as const
  );
}

const paths = arcs.split('\n');
const alphabet =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const digits = new Uint8Array(128);
for (let i = 0; i < alphabet.length; i++) digits[alphabet.charCodeAt(i)] = i;
type Arc = { points: number[]; south: number; north: number; east: number };
const decoded: Arc[] = [];

function arc(ref: number) {
  const id = ref < 0 ? ~ref : ref;
  const cached = decoded[id];
  if (cached) return cached;
  const path = paths[id]!;
  const points: number[] = [];
  let x = 0,
    y = 0,
    shift = 0,
    value = 0,
    south = 90,
    north = -90,
    east = -180;
  for (let i = 0; i < path.length; i++) {
    const digit = digits[path.charCodeAt(i)]!;
    value |= (digit & 31) << shift;
    if (digit & 32) {
      shift += 5;
      continue;
    }
    const delta = (value >>> 1) ^ -(value & 1);
    value = shift = 0;
    if (points.length % 2 === 0) {
      x += delta;
      points.push(x / 10000);
      east = Math.max(east, x / 10000);
    } else {
      y += delta;
      points.push(y / 10000);
      south = Math.min(south, y / 10000);
      north = Math.max(north, y / 10000);
    }
  }
  return (decoded[id] = { points, south, north, east });
}

// Separate component boxes avoid scanning distant islands for every point.
// The country index and each country's subdivision index are independent.
type Candidate = { zone: GeoZone; polygon: Polygon };
type Grid = Map<number, Candidate[]>;
const indexes = new Map<Shape[], Grid>();
function cell(value: number) {
  return Math.floor(value / 4);
}
// Four-degree cells span at most 91 longitude columns, including both
// representations of the antimeridian.
function cellKey(column: number, row: number) {
  return row * 100 + column;
}
function grid(group: Shape[]) {
  const cached = indexes.get(group);
  if (cached) return cached;
  const index: Grid = new Map();
  for (const shape of group) {
    for (const polygon of polygons(shape)) {
      const [west, south, east, north] = polygon;
      const item = { zone: shape.zone, polygon };
      for (let y = cell(south); y <= cell(north); y++) {
        for (let x = cell(west); x <= cell(east); x++) {
          const key = cellKey(x, y);
          const values = index.get(key);
          if (values) values.push(item);
          else index.set(key, [item]);
        }
      }
    }
  }
  indexes.set(group, index);
  return index;
}

// A horizontal ray crosses an odd number of edges inside the exterior and
// an even number in a hole. Arc direction does not affect parity. Include
// boundaries, resolving ties deterministically in the generated id order.
function contains(
  [west, south, east, north, rings]: Polygon,
  x: number,
  y: number
) {
  if (x < west || x > east || y < south || y > north) return false;
  let inside = false;
  for (const ring of rings) {
    for (const ref of ring) {
      const edge = arc(ref);
      if (y < edge.south || y > edge.north || x > edge.east) continue;
      const p = edge.points;
      for (let i = 2; i < p.length; i += 2) {
        const y0 = p[i - 1]!,
          y1 = p[i + 1]!;
        if (y < Math.min(y0, y1) || y > Math.max(y0, y1)) continue;
        const x0 = p[i - 2]!,
          x1 = p[i]!;
        const cross = (x - x0) * (y1 - y0) - (y - y0) * (x1 - x0);
        if (
          Math.abs(cross) < 1e-12 &&
          x >= Math.min(x0, x1) &&
          x <= Math.max(x0, x1)
        )
          return true;
        const startsAbove = y0 > y;
        const endsAbove = y1 > y;
        if (startsAbove !== endsAbove && (endsAbove ? cross < 0 : cross > 0))
          inside = !inside;
      }
    }
  }
  return inside;
}

function find(group: Shape[], x: number, y: number) {
  const candidates = grid(group).get(cellKey(cell(x), cell(y)));
  return candidates?.find(({ polygon }) => contains(polygon, x, y))?.zone;
}

/** WGS 84 [longitude, latitude]. Open water stays unassigned. */
export function locateZone(
  [x, y]: readonly [number, number],
  level: GeoLevel
): GeoZone | undefined {
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    Math.abs(x) > 180 ||
    Math.abs(y) > 90
  )
    return;
  const country = find(countries, x, y);
  if (!country || level === 'country') return country;
  if (level === 'continent') return byId.get(country.parentId!)?.zone;
  return find(byId.get(country.id)!.children, x, y) ?? country;
}

function coordinates(ring: number[]) {
  const result: [number, number][] = [];
  for (const ref of ring) {
    const { points } = arc(ref);
    const step = ref < 0 ? -2 : 2;
    let i = ref < 0 ? points.length - 2 : 0;
    // The common endpoint belongs to both arcs.
    if (result.length) i += step;
    for (; i >= 0 && i < points.length; i += step)
      result.push([points[i]!, points[i + 1]!]);
  }
  return result;
}

type IncludePolygon = (
  bounds: readonly [number, number, number, number]
) => boolean;

function feature(shape: Shape, include?: IncludePolygon) {
  // Reject distant islands before unpacking their arcs. Country and region
  // geometries routinely have components on opposite sides of the world.
  const parts = polygons(shape)
    .filter(([w, s, e, n]) => !include || include([w, s, e, n]))
    .map(([, , , , rings]) => rings.map(coordinates));
  if (!parts.length) return;
  const geometry =
    parts.length === 1
      ? { type: 'Polygon' as const, coordinates: parts[0]! }
      : { type: 'MultiPolygon' as const, coordinates: parts };
  return {
    type: 'Feature' as const,
    properties: { name: shape.zone.id },
    geometry,
  };
}

/**
 * Return fresh GeoJSON, scoped to a zone or its descendants. When a country
 * lacks subdivisions its own shape and id also represent the region level.
 */
export function zoneFeatures(
  level: GeoLevel,
  zoneId?: string,
  include?: IncludePolygon
) {
  const features: NonNullable<ReturnType<typeof feature>>[] = [];
  function append(shape: Shape) {
    const { level: current } = shape.zone;
    if (
      current === level ||
      (level === 'region' && current === 'country' && !shape.children.length)
    ) {
      const part = feature(shape, include);
      if (part) features.push(part);
    } else {
      shape.children.forEach(append);
    }
  }
  if (zoneId === undefined) continents.forEach(append);
  else {
    const scope = byId.get(zoneId);
    if (scope) append(scope);
  }
  return { type: 'FeatureCollection' as const, features };
}
