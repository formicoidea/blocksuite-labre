import type { MapZone } from '../types.js';
import { equalEarth } from './equal-earth.js';

/** West, south, east and north in WGS 84, or left, top, right and bottom after projection. */
export type Extent = readonly [number, number, number, number];
export const WORLD_WIDTH = 2 * equalEarth.project([180, 0])[0];
export const WORLD_HEIGHT = 2 * equalEarth.project([0, -90])[1];
const COUNTRY_ZOOM = 1.8;
const REGION_ZOOM = 8;
const INITIAL_COVERAGE = 0.78;

/** A compact Pacific footprint crosses ±180 (west > east, as in GeoJSON).
 * Track both cuts in constant space. Do not rotate a world-wide dataset. */
export function geographicBounds() {
  let west = Infinity,
    east = -Infinity,
    south = Infinity,
    north = -Infinity;
  let pacificWest = Infinity,
    pacificEast = -Infinity;
  return {
    add([lon, lat]: readonly [number, number]) {
      west = Math.min(west, lon);
      east = Math.max(east, lon);
      south = Math.min(south, lat);
      north = Math.max(north, lat);
      const x = lon < 0 ? lon + 360 : lon;
      pacificWest = Math.min(pacificWest, x);
      pacificEast = Math.max(pacificEast, x);
    },
    value(): [number, number, number, number] | undefined {
      if (west > east) return;
      if (east - west > 180 && pacificEast - pacificWest < 180)
        return [pacificWest, south, pacificEast - 360, north];
      return [west, south, east, north];
    },
  };
}

export type Meridian = 0 | 180;

export function meridianFor(bounds?: Extent): Meridian {
  return bounds && bounds[0] > bounds[2] ? 180 : 0;
}

/** Rotate only the display coordinates. Preserve all original WGS 84 values. */
export function relativePosition(
  [x, y]: readonly [number, number],
  meridian: Meridian = 0
): [number, number] {
  return [meridian ? (x < 0 ? x + 180 : x - 180) : x, y];
}

export function recentered(bounds: Extent): Extent {
  const [west, south, east, north] = bounds;
  return west > east ? [west - 180, south, east + 180, north] : bounds;
}

/** Equal Earth parallels are widest on the equator. Include it if crossed. */
export function projectBounds([west, south, east, north]: Extent): Extent {
  const nearest = Math.min(north, Math.max(south, 0));
  const farthest = Math.abs(north) > Math.abs(south) ? north : south;
  return [
    equalEarth.project([west, west < 0 ? nearest : farthest])[0],
    equalEarth.project([0, north])[1],
    equalEarth.project([east, east > 0 ? nearest : farthest])[0],
    equalEarth.project([0, south])[1],
  ];
}

export function levelForZoom(zoom: number): MapZone['level'] {
  if (zoom >= REGION_ZOOM) return 'region';
  return zoom >= COUNTRY_ZOOM ? 'country' : 'continent';
}

/** The first breakdown depends on the data, never on a stored viewport or
 * the reader's screen. Node, the editor and an export start at the same level. */
export function initialMapLevel(bounds?: Extent): MapZone['level'] {
  if (!bounds) return 'continent';
  const [left, top, right, bottom] = projectBounds(recentered(bounds));
  return levelForZoom(
    INITIAL_COVERAGE *
      Math.min(WORLD_WIDTH / (right - left), WORLD_HEIGHT / (bottom - top))
  );
}
