/**
 * An offline map uses the same borders for aggregation, display and scoping.
 * A duplicated border, dropped island or centroid in open water would assign
 * a point to a different area when moving between levels.
 */
import { describe, expect, it } from 'vitest';

import {
  type GeoLevel,
  locateZone,
  zoneBounds,
  zoneFeatures,
  zones,
} from '../core/chart/geography/atlas.js';
import { mapZones } from '../core/chart/geography/atlas-zones.js';

const levels: GeoLevel[] = ['continent', 'country', 'region'];

function ids(level: GeoLevel, parent?: string) {
  return zoneFeatures(level, parent).features.map(f => f.properties.name);
}

describe('offline administrative atlas', () => {
  it('keeps menu ids, parentage and interior label positions consistent', () => {
    expect(new Set(zones.map(z => z.id)).size).toBe(zones.length);
    expect(
      zones.filter(z => z.level !== 'region').map(({ center: _, ...z }) => z)
    ).toEqual(mapZones);
    expect(
      levels.map(level => zones.filter(z => z.level === level).length)
    ).toEqual([7, 258, 4466]);
    const inconsistent = zones.filter(zone => {
      const own = locateZone(zone.center, zone.level);
      if (own?.id !== zone.id || !zone.name.trim()) return true;
      if (zone.level === 'continent') return !!zone.parentId;
      return (
        locateZone(
          zone.center,
          zone.level === 'region' ? 'country' : 'continent'
        )?.id !== zone.parentId
      );
    });
    expect(inconsistent).toEqual([]);
  });

  it('resolves WGS 84 points on all seven continents and across the antimeridian', () => {
    const cases: [number, number, string, string, string][] = [
      [2.3522, 48.8566, 'EU', 'FRA', 'FR-IDF'],
      [5.3698, 43.2965, 'EU', 'FRA', 'FR-PAC'],
      [-52.335, 4.935, 'EU', 'FRA', 'FR-GUF'],
      [-21.9426, 64.1466, 'EU', 'ISL', 'IS-1'],
      [-18.1262, 65.6885, 'EU', 'ISL', 'IS-6'],
      [-74.006, 40.7128, 'NA', 'USA', 'US-NY'],
      [-157.8583, 21.3069, 'NA', 'USA', 'US-HI'],
      [-46.6333, -23.55, 'SA', 'BRA', 'BR-SP'],
      [139.6917, 35.6895, 'AS', 'JPN', 'JP-13'],
      [18.4241, -33.9249, 'AF', 'ZAF', 'ZA-WC'],
      [-178.0319, -14.3566, 'OC', 'WLF', 'WF-AL'],
      [-179.99, -16.94, 'OC', 'FJI', 'FJ-N'],
      [179.99, -16.94, 'OC', 'FJI', 'FJ-N'],
      [0, -80, 'AN', 'ATA', 'ATA'],
    ];
    for (const [x, y, ...expected] of cases) {
      expect(levels.map(level => locateZone([x, y], level)?.id)).toEqual(
        expected
      );
    }
  });

  it('keeps enclaves separate, includes shared edges once and leaves open water unassigned', () => {
    expect(locateZone([12.4534, 41.9029], 'country')?.id).toBe('VAT');
    expect(locateZone([27.49, -29.31], 'country')?.id).toBe('LSO');
    // A segment shared by the Capital Region and the Southern Peninsula.
    expect(locateZone([-21.86525, 64.0057], 'region')?.id).toBe('IS-1');
    for (const point of [
      [0, 0],
      [181, 0],
      [0, -91],
      [NaN, 0],
      [0, Infinity],
    ] as const) {
      for (const level of levels)
        expect(locateZone(point, level)).toBeUndefined();
    }
  });

  it('scopes detail to the requested parent and falls back to undivided countries', () => {
    const europe = ids('country', 'EU');
    expect(europe).toContain('ISL');
    expect(europe).not.toContain('USA');
    expect(ids('region', 'ISL')).toEqual([
      'IS-1',
      'IS-2',
      'IS-3',
      'IS-4',
      'IS-5',
      'IS-6',
      'IS-7',
      'IS-8',
    ]);
    expect(ids('region', 'FRA')).toHaveLength(18);
    expect(ids('region', 'FRA')).toContain('FR-IDF');
    expect(ids('region', 'MCO')).toEqual(['MCO']);
    expect(locateZone([7.4246, 43.7384], 'region')?.id).toBe('MCO');
    expect(ids('region', 'missing')).toEqual([]);
    expect(zoneBounds('missing')).toEqual([]);
  });

  it('returns independent GeoJSON and separate component bounds for distant islands', () => {
    const first = zoneFeatures('country', 'ISL');
    const pristine = zoneFeatures('country', 'ISL');
    expect(first).toEqual(pristine);
    first.features[0]!.geometry.coordinates[0]!.length = 0;
    expect(zoneFeatures('country', 'ISL')).toEqual(pristine);
    expect(
      zoneBounds('FRA').some(
        ([w, s, e, n]) =>
          w < -52.335 && e > -52.335 && s < 4.935 && n > 4.935 && e < 0
      )
    ).toBe(true);
  });

  // Independently exercise each resolution, including interior rings at
  // every level, without retaining three world maps in the same test.
  it.each(levels)(
    'reconstructs closed, right-handed %s rings and matching per-polygon boxes',
    level => {
      let holes = 0;
      for (const { properties, geometry } of zoneFeatures(level).features) {
        const boxes = zoneBounds(properties.name);
        const polygons =
          geometry.type === 'Polygon'
            ? [geometry.coordinates]
            : geometry.coordinates;
        if (!polygons.length || boxes.length !== polygons.length)
          throw Error(properties.name);
        for (const [i, polygon] of polygons.entries()) {
          const [west, south, east, north] = boxes[i]!;
          for (const [j, ring] of polygon.entries()) {
            if (j) holes++;
            if (
              ring.length < 4 ||
              ring[0]![0] !== ring.at(-1)![0] ||
              ring[0]![1] !== ring.at(-1)![1]
            )
              throw Error('Open ring in ' + properties.name);
            let area = 0;
            for (let k = 1; k < ring.length; k++) {
              const [x, y] = ring[k]!;
              const [u, v] = ring[k - 1]!;
              if (
                !(
                  west <= x &&
                  x <= east &&
                  south <= y &&
                  y <= north &&
                  Math.abs(x) <= 180 &&
                  Math.abs(y) <= 90
                ) ||
                (x === u && y === v)
              )
                throw Error('Invalid edge in ' + properties.name);
              area += u * y - x * v;
            }
            if (Math.sign(area) !== (j === 0 ? 1 : -1))
              throw Error('Ring winding in ' + properties.name);
          }
        }
      }
      expect(holes).toBeGreaterThan(0);
    }
  );
});
