/**
 * The world backdrop is an optional local data chunk. Its coordinates use
 * the same WGS 84 order as the points, including holes and polar regions.
 */
import { describe, expect, it } from 'vitest';

import {
  CHART_MAP_CREDIT,
  CHART_MAP_NAME,
  chartWorldMap,
} from '../core/chart/geography/index.js';

describe('offline land polygons', () => {
  it('ships a credited FeatureCollection with distinct region keys', () => {
    const world = chartWorldMap();
    expect(CHART_MAP_CREDIT).toBe('Natural Earth');
    expect(CHART_MAP_NAME).toContain('110m');
    expect(world.type).toBe('FeatureCollection');
    expect(world.features).toHaveLength(127);
    expect(new Set(world.features.map(f => f.properties.name)).size).toBe(
      world.features.length
    );
    // A renderer registering the map can change its input in place.
    world.features.splice(0, world.features.length);
    expect(chartWorldMap().features).toHaveLength(127);
  });

  it('uses closed, non-degenerate rings with GeoJSON winding and no duplicate neighbours', () => {
    let holes = 0,
      positions = 0;
    const world = chartWorldMap();
    for (const { geometry } of world.features) {
      expect(geometry.type).toBe('Polygon');
      expect(geometry.coordinates.length).toBeGreaterThan(0);
      for (const [index, ring] of geometry.coordinates.entries()) {
        if (index > 0) holes++;
        expect(ring.length).toBeGreaterThanOrEqual(4);
        expect(ring.at(-1)).toEqual(ring[0]);
        let area = 0;
        for (const [i, pair] of ring.entries()) {
          const [x, y] = pair;
          if (
            pair.length !== 2 ||
            x === undefined ||
            y === undefined ||
            !Number.isFinite(x) ||
            !Number.isFinite(y) ||
            Math.abs(x) > 180 ||
            Math.abs(y) > 90
          )
            throw Error('Invalid longitude or latitude');
          positions++;
          const prev = ring[i - 1];
          if (!prev) continue;
          const [x0, y0] = prev;
          if (x0 === undefined || y0 === undefined || (x === x0 && y === y0))
            throw Error('Invalid edge');
          area += x0 * y - x * y0;
        }
        expect(Math.sign(area)).toEqual(index === 0 ? 1 : -1);
      }
    }
    expect(holes).toBe(1);
    expect(positions).toBe(5140);
  });
});
