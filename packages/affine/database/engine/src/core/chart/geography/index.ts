/**
 * Intentionally absent from the chart entry point. The map renderer imports
 * this module dynamically. No projection data or network access is needed.
 */
import { land } from './land.js';

export const CHART_MAP_NAME = 'labre-natural-earth-land-110m';
export const CHART_MAP_CREDIT = 'Natural Earth';

/** Return fresh features because mapping libraries may mutate their input. */
export function chartWorldMap() {
  const polygons = JSON.parse(land) as number[][][][];
  return {
    type: 'FeatureCollection' as const,
    features: polygons.map((coordinates, index) => ({
      type: 'Feature' as const,
      properties: { name: 'land-' + index },
      geometry: { type: 'Polygon' as const, coordinates },
    })),
  };
}
