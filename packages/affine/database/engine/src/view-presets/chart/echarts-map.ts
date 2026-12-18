import { equalEarth } from '../../core/chart/geography/equal-earth.js';
import { relativePosition } from '../../core/chart/geography/scale.js';
import type { MapArea } from './map-viewport.js';
import type { ChartPoint, MapDisplay } from '../../core/chart/types.js';
import { escapeHtml } from './echarts-extended.js';
import type { ChartOptionInput, ChartPointTarget } from './echarts-option.js';

/**
 * Zones drawn on the map: one proportional bubble per zone (clusters) or
 * one proportional pie per zone whose slices are the zone's categories.
 * Both sit on the map's coordinate system, so they follow pan and zoom at
 * a common scale. Every drawn item carries `pointIndex`; a bubble's
 * item index is its point's, a pie's layout is `mapPies`, shared with the
 * keyboard target.
 */

type Option = Record<string, unknown>;
type Zone = NonNullable<ChartPoint['zone']>;
type MapCoordinateSystem = 'geo' | 'cartesian2d';

/** Pixel radii: the area, not the radius, is proportional to the value. */
const MIN_RADIUS = 6;
const MAX_RADIUS = 32;
const DIAMETER = 2;
/** Below this radius a bubble's value would not fit inside it. */
const LABEL_MIN_RADIUS = 12;
/** A bubble's value is its third dimension, after longitude and latitude. */
const VALUE_DIMENSION = 2;
const BUBBLE_OPACITY = 0.8;
const OUTLINE = 1;
const SLICE_GROWTH = 3;
export const MAP_LEGEND_SPACE = 40;
const LEGEND_LABEL_WIDTH = 160;
/** Each pie is a series: past this many zones the smallest are left out. */
export const MAX_PIES = 150;

export type MapPie = {
  zone: Zone;
  center: [number, number];
  total: number;
  /** Indices of the drawn parts, in the points' order. */
  parts: number[];
};

/** A zero or a negative weight is no area: never a slice, never a bubble. */
const positive = (point: ChartPoint): number | undefined =>
  point.value !== null && point.value > 0 ? point.value : undefined;

export function bubbleRadius(
  value: number,
  max: number,
  limit = MAX_RADIUS
): number {
  return Math.max(MIN_RADIUS, limit * Math.sqrt(value / max));
}

/** Share one scale across the view, including off-screen marks so a pan
 * cannot resize a zone. Keep small targets usable in very dense maps. */
const CROWDED_RADIUS = 14;
const MARK_GAP = SLICE_GROWTH + 1;
export function zoneRadius(
  marks: readonly Pick<MapPie, 'center' | 'total'>[],
  meridian: 0 | 180,
  pixelsPerUnit: number
) {
  const max = marks.reduce((value, mark) => Math.max(value, mark.total), 0);
  if (!max || marks.length < 2 || !pixelsPerUnit) return MAX_RADIUS;
  const centers = marks
    .map(mark => {
      const [x, y] = equalEarth.project(
        relativePosition(mark.center, meridian)
      );
      return {
        x: x * pixelsPerUnit,
        y: y * pixelsPerUnit,
        weight: Math.sqrt(mark.total / max),
      };
    })
    .sort((a, b) => a.x - b.x);
  let radius = MAX_RADIUS;
  for (const [index, a] of centers.entries()) {
    // Sweep only neighbours within a possible diameter.
    for (let i = index + 1; i < centers.length; i++) {
      const b = centers[i];
      if (!b || b.x - a.x >= 2 * radius + MARK_GAP) break;
      const space = Math.hypot(b.x - a.x, b.y - a.y) - MARK_GAP;
      if (space >= 2 * radius) continue;
      if (space <= 2 * MIN_RADIUS) return CROWDED_RADIUS;
      // Either both radii are proportional, or the smaller hit its floor.
      radius = Math.min(
        radius,
        space / (a.weight + b.weight),
        (space - MIN_RADIUS) / Math.max(a.weight, b.weight)
      );
      if (radius <= CROWDED_RADIUS) return CROWDED_RADIUS;
    }
  }
  return Math.floor(radius);
}

/**
 * One pie per zone, largest first so smaller pies paint over larger ones;
 * the cap drops the smallest. A part without a positive value is not drawn.
 */
export function allMapPies(points: readonly ChartPoint[]): MapPie[] {
  const zones = new Map<string, MapPie>();
  points.forEach((point, index) => {
    const value = positive(point);
    if (!point.zone || !point.coordinates || value === undefined) return;
    const pie = zones.get(point.zone.id) ?? {
      zone: point.zone,
      center: point.coordinates,
      total: 0,
      parts: [],
    };
    pie.parts.push(index);
    pie.total += value;
    zones.set(point.zone.id, pie);
  });
  return [...zones.values()].sort((a, b) => b.total - a.total);
}

/** Prioritise marks in view when more than MAX_PIES zones exist.
 * Panning changes the subset, never the overall size or colour scales. */
export function visiblePies(all: MapPie[], area?: MapArea) {
  if (!area || all.length <= MAX_PIES) return all;
  return all.filter(({ center }) => {
    const [x, y] = equalEarth.project(relativePosition(center, area.meridian));
    const [left, top, right, bottom] = area.bounds;
    return x >= left && y >= top && x <= right && y <= bottom;
  });
}

function mapPies(points: readonly ChartPoint[], area?: MapArea) {
  return visiblePies(allMapPies(points), area).slice(0, MAX_PIES);
}

/**
 * The item a click on a pie's slice reports, for `highlight` and
 * `showTip`; undefined when the point draws nothing or is not a slice.
 */
export function mapPointTarget(
  points: readonly ChartPoint[],
  index: number,
  display: MapDisplay | undefined,
  area?: MapArea
): ChartPointTarget | undefined {
  if (display?.mode !== 'pies') return;
  const pies = mapPies(points, area);
  const seriesIndex = pies.findIndex(pie => pie.parts.includes(index));
  const pie = pies[seriesIndex];
  return pie ? { seriesIndex, dataIndex: pie.parts.indexOf(index) } : undefined;
}

const zoneName = (input: ChartOptionInput, point: ChartPoint) =>
  input.zoneLabelOf?.(point)?.trim() || point.zone?.name || '';

/** Raw categories may be strings, booleans or null: keep them apart. */
const categoryKey = (point: ChartPoint) =>
  `${typeof point.category}:${String(point.category)}`;

/** ECharts uses display names as legend ids. Keep homonyms distinct even
 * when a user entered the suffix literally, and reuse the names in the table. */
export function mapCategoryLabels(
  points: readonly ChartPoint[],
  labelOf: ChartOptionInput['labelOf']
) {
  const names = new Map<string, string>();
  const used = new Set<string>();
  const counts = new Map<string, number>();
  for (const point of points) {
    const key = categoryKey(point);
    if (names.has(key)) continue;
    const label = labelOf(point);
    let count = counts.get(label) ?? 0;
    let name = label;
    while (used.has(name)) name = label + ' (' + (++count + 1) + ')';
    counts.set(label, count);
    used.add(name);
    names.set(key, name);
  }
  return (point: ChartPoint) => names.get(categoryKey(point)) ?? labelOf(point);
}

const tooltip = { trigger: 'item', confine: true };

const bubbleValue = (value: unknown) =>
  Array.isArray(value) && typeof value[VALUE_DIMENSION] === 'number'
    ? value[VALUE_DIMENSION]
    : undefined;

function clusters(
  input: ChartOptionInput,
  coordinateSystem: MapCoordinateSystem
): Option {
  const { points } = input.result;
  const max = points.reduce(
    (top, point) => Math.max(top, positive(point) ?? 0),
    0
  );
  const shown = (value: unknown) => {
    const number = bubbleValue(value);
    return number === undefined ? '' : input.format(number);
  };
  return {
    tooltip,
    series: [
      {
        type: 'scatter',
        coordinateSystem,
        // Holes keep each item at its point's index.
        data: points.map((point, pointIndex) => {
          const value = positive(point);
          if (value === undefined || !point.coordinates)
            return { value: '-', pointIndex };
          const radius = bubbleRadius(value, max, input.mapRadius);
          return {
            name: zoneName(input, point),
            value: [
              ...relativePosition(point.coordinates, input.mapMeridian),
              value,
            ],
            pointIndex,
            symbolSize: radius * DIAMETER,
            label: { show: radius >= LABEL_MIN_RADIUS },
          };
        }),
        itemStyle: {
          color: input.colors.series[0],
          opacity: BUBBLE_OPACITY,
          borderColor: input.colors.area,
          borderWidth: OUTLINE,
        },
        // No colour: ECharts picks one that contrasts inside the bubble.
        label: {
          position: 'inside',
          formatter: (params: { value: unknown }) => shown(params.value),
        },
        labelLayout: { hideOverlap: true },
        emphasis: { scale: false, itemStyle: { opacity: 1 } },
        tooltip: {
          formatter: (params: {
            name: string;
            marker: string;
            value: unknown;
          }) =>
            `${escapeHtml(params.name)}<br>${params.marker}${escapeHtml(shown(params.value))}`,
        },
      },
    ],
  };
}

function pies(
  input: ChartOptionInput,
  coordinateSystem: MapCoordinateSystem
): Option {
  const { points } = input.result;
  const all = allMapPies(points);
  const drawn = visiblePies(all, input.mapArea).slice(0, MAX_PIES);
  // One colour and one legend name per raw category, in the engine's
  // order across the whole view; two categories with one label stay apart.
  const nameOf = mapCategoryLabels(points, input.labelOf);
  const palette = input.colors.series;
  const categories = new Map<string, { name: string; color?: string }>();
  for (const point of points) {
    const key = categoryKey(point);
    if (
      categories.has(key) ||
      !point.zone ||
      !point.coordinates ||
      positive(point) === undefined
    )
      continue;
    categories.set(key, {
      name: nameOf(point),
      color: palette[categories.size % palette.length],
    });
  }
  const max = all[0]?.total ?? 1;
  const series = drawn.map(pie => {
    const first = points[pie.parts[0] ?? -1];
    const heading = `${escapeHtml(first ? zoneName(input, first) : '')} · ${escapeHtml(input.format(pie.total))}`;
    return {
      type: 'pie',
      coordinateSystem,
      center: relativePosition(pie.center, input.mapMeridian),
      radius: bubbleRadius(pie.total, max, input.mapRadius),
      animation: false,
      label: { show: false },
      labelLine: { show: false },
      itemStyle: { borderColor: input.colors.area, borderWidth: OUTLINE },
      emphasis: { scaleSize: SLICE_GROWTH },
      data: pie.parts.map(pointIndex => {
        const point = points[pointIndex];
        const category = point && categories.get(categoryKey(point));
        return {
          name: category ? category.name : '',
          value: point?.value ?? 0,
          pointIndex,
          itemStyle: { color: category ? category.color : undefined },
        };
      }),
      tooltip: {
        formatter: (params: { name: string; marker: string; value: number }) =>
          `${heading}<br>${params.marker}${escapeHtml(params.name)}: ${escapeHtml(input.format(params.value))}`,
      },
    };
  });
  if (input.legend === false || !categories.size) return { tooltip, series };
  return {
    tooltip,
    series,
    mapBottom: MAP_LEGEND_SPACE,
    legend: {
      type: 'scroll',
      bottom: 0,
      // Hiding a category would rescale slices against an unchanged radius.
      selectedMode: false,
      data: [...categories.values()].map(category => category.name),
      textStyle: {
        color: input.colors.text,
        width: LEGEND_LABEL_WIDTH,
        overflow: 'truncate',
      },
      pageTextStyle: { color: input.colors.secondaryText },
      pageIconColor: input.colors.text,
      pageIconInactiveColor: input.colors.line,
    },
  };
}

const ZONE_MARKS = { clusters, pies };

/**
 * The marks for a zone display, undefined for plain points. `mapBottom` is
 * the room the legend takes under the map.
 */
export function mapZoneMarks(
  input: ChartOptionInput,
  coordinateSystem: MapCoordinateSystem
): (Option & { mapBottom?: number }) | undefined {
  const mode = input.mapDisplay?.mode;
  return mode && mode !== 'points'
    ? ZONE_MARKS[mode](input, coordinateSystem)
    : undefined;
}
