import {
  zoneBounds,
  zoneFeatures,
  zones,
} from '../../core/chart/geography/atlas.js';
import {
  type Extent,
  type Meridian,
  levelForZoom,
} from '../../core/chart/geography/scale.js';
import type { MapZone } from '../../core/chart/types.js';
import {
  intersects,
  projectedPieces,
  type MapSize,
  type MapViewport,
  visibleExtent,
} from './map-viewport.js';

type Shapes = ReturnType<typeof zoneFeatures>;
type Register = (name: string, geoJSON: Shapes) => void;
type Pair = [number, number];
type Polygon = Pair[][];
type Level = MapZone['level'];

const scopeById = new Map(zones.map(zone => [zone.id, zone]));
const countries = zones.filter(zone => zone.level === 'country');
const cells = new Map<string, Extent[]>();
const BUFFER = 0.4;
const available: string[] = [];
let lastSlot = 0;

function coverage(country: MapZone, meridian: Meridian) {
  const key = country.id + ':' + meridian;
  const cached = cells.get(key);
  if (cached) return cached;
  const boxes = zoneBounds(country.id).flatMap(bounds =>
    projectedPieces(bounds, meridian)
  );
  cells.set(key, boxes);
  return boxes;
}

/** Natural Earth is already split at 180°. For a Pacific-centred view, cut
 * rings on the new seam (Greenwich) before shifting each half. A simple
 * longitude offset alone would draw a line right across the Pacific. */
function halfRing(ring: Pair[], west: boolean) {
  const clipped: Pair[] = [];
  let previous = ring.at(-1);
  if (!previous) return clipped;
  const offset = west ? 180 : -180;
  const inside = (x: number) => (west ? x <= 0 : x >= 0);
  for (const point of ring) {
    const [x, y] = point;
    const [px, py] = previous;
    if (inside(px) !== inside(x) && px !== 0 && x !== 0)
      clipped.push([offset, py + ((y - py) * px) / (px - x)]);
    if (inside(x)) clipped.push([x + offset, y]);
    previous = point;
  }
  const first = clipped[0],
    last = clipped.at(-1);
  if (first && last && (first[0] !== last[0] || first[1] !== last[1]))
    clipped.push(first);
  return clipped;
}

function splitAtGreenwich(polygon: Polygon): Polygon[] {
  const [outside, ...holes] = polygon;
  if (!outside) return [];
  const parts: Polygon[] = [];
  for (const west of [true, false]) {
    const outer = halfRing(outside, west);
    if (outer.length >= 4)
      parts.push([
        outer,
        ...holes.map(ring => halfRing(ring, west)).filter(r => r.length >= 4),
      ]);
  }
  return parts;
}

function pacific(data: Shapes) {
  for (const feature of data.features) {
    const shape = feature.geometry;
    const polygons =
      shape.type === 'MultiPolygon' ? shape.coordinates : [shape.coordinates];
    feature.geometry = {
      type: 'MultiPolygon',
      coordinates: polygons.flatMap(splitAtGreenwich),
    };
  }
  return data;
}

type Detail = { scopeId?: string; meridian: Meridian; level?: Level };
const ranks = { continent: 0, country: 1, region: 2 };

function selection(view: MapViewport, detail: Detail) {
  const { scopeId, meridian, level } = detail;
  const scope = scopeId ? scopeById.get(scopeId) : undefined;
  const requested = levelForZoom(view.zoom);
  const borders = level && ranks[level] > ranks[requested] ? level : requested;
  const resolved =
    scope?.level === 'country'
      ? 'region'
      : scope && borders === 'continent'
        ? 'country'
        : borders;
  return {
    scope,
    level: resolved,
    id: [scopeId, meridian, resolved].join('|'),
  };
}

/** One bounded registration slot per live map. Cache a margin around the
 * visible polygons so that small pans don't decode the same geometry. */
export function createMapLayer(register: Register) {
  const name = available.pop() ?? 'labre-areas-' + ++lastSlot;
  let key = '';
  let cachedArea: Extent | undefined;
  let cachedZoom = 0;
  let released = false;
  function changes(view: MapViewport, size: MapSize, detail: Detail) {
    if (
      !cachedArea ||
      key !== selection(view, detail).id ||
      view.zoom >= cachedZoom * 2
    )
      return true;
    const [left, top, right, bottom] = visibleExtent(view, size);
    return (
      left < cachedArea[0] ||
      top < cachedArea[1] ||
      right > cachedArea[2] ||
      bottom > cachedArea[3]
    );
  }
  return {
    zoneBounds,
    changes,
    render(view: MapViewport, size: MapSize, detail: Detail) {
      if (released) throw new Error('disposed');
      if (changes(view, size, detail)) {
        const { id, level, scope } = selection(view, detail);
        const { scopeId, meridian } = detail;
        const area = visibleExtent(
          view,
          size,
          Math.max(size.width, size.height) * BUFFER
        );
        const include = (bounds: Extent) =>
          projectedPieces(bounds, meridian).some(part =>
            intersects(part, area)
          );
        const data =
          level === 'continent'
            ? zoneFeatures(level, scopeId, include)
            : {
                type: 'FeatureCollection' as const,
                features: countries.flatMap(country => {
                  if (
                    scope &&
                    country.id !== scope.id &&
                    country.parentId !== scope.id
                  )
                    return [];
                  if (
                    !coverage(country, meridian).some(box =>
                      intersects(box, area)
                    )
                  )
                    return [];
                  return zoneFeatures(level, country.id, include).features;
                }),
              };
        // ECharts derives a projected bounding rectangle from at least one
        // polygon, even with boundingCoords. Out at sea, keep the first real
        // land polygon of this scope, necessarily outside the buffered view.
        if (!data.features.length) {
          const country =
            scope?.level === 'country'
              ? scope
              : countries.find(item => !scope || item.parentId === scope.id);
          if (country) {
            let first = true;
            const offshore = zoneFeatures('country', country.id, () => {
              const include = first;
              first = false;
              return include;
            });
            data.features.push(...offshore.features);
          }
        }
        register(name, meridian ? pacific(data) : data);
        key = id;
        cachedArea = area;
        cachedZoom = view.zoom;
      }
      return { name, credit: 'Natural Earth' };
    },
    dispose() {
      if (!released) {
        if (cachedArea)
          register(name, { type: 'FeatureCollection', features: [] });
        available.push(name);
      }
      released = true;
    },
  };
}

export type MapLayer = ReturnType<typeof createMapLayer>;
