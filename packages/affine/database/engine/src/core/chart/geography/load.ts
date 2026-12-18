import type { MapDisplay, MapGeography } from '../types.js';

/** Unscoped dots don't require point-in-polygon assignment. */
export function requiresMapGeography(display?: MapDisplay) {
  return !!display && (display.mode !== 'points' || !!display.zoneId);
}

/** Load only local shapes. Never send coordinates or row labels to a geocoder. */
export async function loadMapGeography(
  level: MapGeography['level'] = 'auto'
): Promise<MapGeography> {
  const { zones, locateZone } = await import('./atlas.js');
  return { level, zones, locateZone };
}
