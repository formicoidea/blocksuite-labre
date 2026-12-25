import type {
  ChartPoint,
  ChartQuery,
  ChartResult,
  MapDisplay,
} from '../../core/chart/types.js';

import {
  axisStyle,
  EXTENDED,
  linkItems,
  round,
  treemapOrder,
} from './echarts-extended.js';
import {
  relativePosition,
  type Meridian,
} from '../../core/chart/geography/scale.js';
import type { MapArea } from './map-viewport.js';
import { mapPointTarget, mapZoneMarks } from './echarts-map.js';
import { equalEarth } from './equal-earth.js';
import { MAP_ID, ZOOM_LIMITS } from './map-navigation.js';
export { navigateMap } from './map-navigation.js';

type ReadyResult = Extract<ChartResult, { status: 'ready' | 'empty' }>;

/** Resolved colours: a canvas reads no CSS variable. */
export type ChartColors = {
  /** The series colours, the stored accent first (Labre icon palette). */
  series: readonly string[];
  threshold: string;
  text: string;
  secondaryText: string;
  line: string;
  border?: string;
  /** The land of the world outline, a neutral surface. */
  area: string;
};

export type ChartOptionInput = {
  /** Resolved by the host. A canvas cannot inherit a CSS font family. */
  fontFamily?: string;
  measureLabel?: (text: string) => { width: number; height: number };
  mapArea?: MapArea;
  mapRadius?: number;
  mapMeridian?: Meridian;
  result: ReadyResult;
  orientation?: 'horizontal' | 'vertical';
  labels?: boolean;
  arrows?: boolean;
  legend?: boolean;
  colors: ChartColors;
  reducedMotion: boolean;
  seriesLabelOf?: (rowId: string) => string;
  labelOf: (point: ChartPoint) => string;
  format: (value: number) => string;
  formatX: (x: number) => string;
  /** The registered world outline; absent, points sit on a bare graticule. */
  worldMap?: string;
  /** Absent or `points`: one dot per row. */
  mapDisplay?: MapDisplay;
  /** The geo view to open on; the centre is in projected units. */
  mapViewport?: { center: [number, number]; zoom: number };
  /** A zone's display name; absent, the zone's own name. */
  zoneLabelOf?: (point: ChartPoint) => string;
};

type Option = Record<string, unknown>;
/** Positions read only the points, whatever the result around them. */
type Plotted = { points: readonly ChartPoint[] };

/** Geodetic bounds of the input before projection. */
const LONGITUDE = 180;
const LATITUDE = 90;
const POINT_SIZE = 8;
/** The whole WGS 84 extent, north-west then south-east corner. */
const WORLD: [[number, number], [number, number]] = [
  [-LONGITUDE, LATITUDE],
  [LONGITUDE, -LATITUDE],
];
const GRATICULE = { longitude: 60, latitude: 30 };
const THRESHOLD_WIDTH = 2;
export const CHART_FONT_SIZE = 12;
/** Minimum insets. Outside bar values need their own room at the axis limit. */
const GRID = { left: 8, right: 16, top: 24, bottom: 8 };
const LABEL_DISTANCE = 5;
const LABEL_INSET = 8;

function barGrid(input: ChartOptionInput, horizontal: boolean) {
  if (!input.labels || !input.measureLabel) return GRID;
  let extent = 0;
  for (const { value } of input.result.points) {
    if (value == null) continue;
    const size = input.measureLabel(input.format(value));
    extent = Math.max(extent, horizontal ? size.width : size.height);
  }
  const space = Math.ceil(extent) + LABEL_DISTANCE + LABEL_INSET;
  return horizontal
    ? { ...GRID, right: Math.max(GRID.right, space) }
    : { ...GRID, top: Math.max(GRID.top, space) };
}

const markThreshold = (
  input: ChartOptionInput,
  axis: 'xAxis' | 'yAxis'
): Option | undefined => {
  const threshold = input.result.threshold;
  if (!threshold) return;
  return {
    silent: true,
    symbol: 'none',
    lineStyle: {
      color: input.colors.threshold,
      type: 'dashed',
      width: THRESHOLD_WIDTH,
    },
    label: {
      color: input.colors.text,
      // Outside-end labels are clipped by the chart's canvas.
      position: axis === 'yAxis' ? 'insideEndTop' : 'insideStartTop',
      formatter: () =>
        [threshold.label, input.format(threshold.value)]
          .filter(Boolean)
          .join(' '),
    },
    data: [{ [axis]: threshold.value }],
  };
};

/** Include targets outside the observed range in the numeric axis. */
function thresholdExtent({ result }: ChartOptionInput) {
  const target = result.threshold?.value;
  if (target === undefined) return {};
  const measured = result.points.map(point => point.value ?? 0);
  return {
    ...(measured.every(value => value < target) && target > 0
      ? { max: target }
      : {}),
    ...(measured.every(value => value > target) && target < 0
      ? { min: target }
      : {}),
  };
}

const valueLabel = (input: ChartOptionInput, position: string) => ({
  show: !!input.labels,
  position,
  distance: LABEL_DISTANCE,
  color: input.colors.text,
  formatter: (params: { value: unknown }) => {
    const value = Array.isArray(params.value) ? params.value[1] : params.value;
    return typeof value === 'number' ? input.format(value) : '';
  },
});

/** The engine emits a rectangular series-major matrix with explicit gaps. */
function seriesLength(result: Plotted): number {
  const id = result.points[0]?.seriesId;
  if (id === undefined) return result.points.length;
  const boundary = result.points.findIndex(point => point.seriesId !== id);
  return boundary < 0 ? result.points.length : boundary;
}

export function chartPointIndex(
  result: Plotted,
  seriesIndex: number,
  dataIndex: number
): number {
  const size = seriesLength(result);
  const index = seriesIndex * size + dataIndex;
  return Number.isInteger(seriesIndex) &&
    Number.isInteger(dataIndex) &&
    seriesIndex >= 0 &&
    dataIndex >= 0 &&
    dataIndex < size &&
    index < result.points.length
    ? index
    : -1;
}

export function chartPointPosition(result: Plotted, index: number) {
  const size = seriesLength(result) || 1;
  return { seriesIndex: Math.floor(index / size), dataIndex: index % size };
}

const LEGEND_SPACE = 40;
// Absolute positions already encode the source calendar and its time zone.
// ECharts' time scale invents intermediate dates, even for one bucket.
// Keep elapsed distances on a numeric scale and tick only actual periods.
function lineAxis(input: ChartOptionInput) {
  const { result, colors } = input;
  const style = axisStyle(colors);
  const axisLabel = { ...style.axisLabel, hideOverlap: true };
  if (result.axisKind === 'relative') {
    return {
      type: 'value',
      ...style,
      axisLabel: { ...axisLabel, formatter: input.formatX },
    };
  }
  const ticks: number[] = [];
  const labels = new Map<number, string>();
  const seen = new Set<string>();
  // Split curves share the positions of their first series, gaps included.
  for (const point of result.points.slice(0, seriesLength(result))) {
    if (point.x === undefined) continue;
    ticks.push(point.x);
    const text = input.labelOf(point);
    if (seen.has(text)) continue;
    seen.add(text);
    labels.set(point.x, text);
  }
  const first = ticks[0];
  const last = ticks.at(-1);
  // Give a lone point a symmetric extent without creating extra ticks.
  const padding = ticks.length === 1 ? 1 : 0;
  return {
    type: 'value',
    ...style,
    scale: true,
    min: first === undefined ? undefined : first - padding,
    max: last === undefined ? undefined : last + padding,
    axisLine: { ...style.axisLine, show: true, onZero: false },
    axisTick: { show: true, customValues: ticks },
    axisLabel: {
      ...axisLabel,
      customValues: [...labels.keys()],
      formatter: (x: number) => labels.get(x) ?? '',
    },
  };
}

const LINE_SYMBOLS = ['circle', 'rect', 'triangle', 'diamond', 'roundRect'];
function lineSeries(input: ChartOptionInput) {
  const { result, colors } = input;
  const split = result.points[0]?.seriesId !== undefined;
  const size = seriesLength(result) || 1;
  const series: Option[] = [];
  const names = new Set<string>();
  for (let start = 0; start < result.points.length; start += size) {
    const rowId = result.points[start]?.seriesId;
    const index = series.length;
    const color = colors.series[index % colors.series.length];
    const label =
      rowId === undefined
        ? undefined
        : input.seriesLabelOf?.(rowId)?.trim() || String(index + 1);
    // ECharts toggles series by name. Two records can have the same title.
    let name = label;
    let suffix = 2;
    while (name && names.has(name)) name = `${label} (${suffix++})`;
    if (name) names.add(name);
    series.push({
      type: 'line',
      ...(split
        ? { name, symbol: LINE_SYMBOLS[index % LINE_SYMBOLS.length] }
        : {}),
      smooth: false,
      connectNulls: false,
      showSymbol: true,
      symbolSize: POINT_SIZE,
      data: result.points
        .slice(start, start + size)
        .map(point => [point.x, point.value ?? '-']),
      itemStyle: { color },
      lineStyle: { color },
      label: valueLabel(input, 'top'),
      markLine: index === 0 ? markThreshold(input, 'yAxis') : undefined,
    });
  }
  if (!split || input.legend === false) return { series };
  return {
    series,
    grid: { ...GRID, bottom: LEGEND_SPACE },
    legend: {
      type: 'scroll',
      bottom: 0,
      selectedMode: false,
      textStyle: { color: colors.text, width: 160, overflow: 'truncate' },
      pageTextStyle: { color: colors.secondaryText },
      pageIconColor: colors.text,
      pageIconInactiveColor: colors.line,
    },
  };
}

const BUILD: Record<
  Exclude<ReadyResult['type'], 'number'>,
  (input: ChartOptionInput) => Option
> = {
  bar: input => {
    const horizontal = input.orientation === 'horizontal';
    const category = {
      type: 'category',
      data: input.result.points.map(input.labelOf),
      ...axisStyle(input.colors),
    };
    const value = {
      ...thresholdExtent(input),
      type: 'value',
      ...axisStyle(input.colors),
      axisLabel: {
        color: input.colors.secondaryText,
        formatter: input.format,
      },
    };
    return {
      grid: barGrid(input, horizontal),
      xAxis: horizontal ? value : category,
      yAxis: horizontal ? { ...category, inverse: true } : value,
      series: [
        {
          type: 'bar',
          // A null measure (an average over no values) is a hole, not a zero.
          data: input.result.points.map(point => point.value ?? '-'),
          itemStyle: { color: input.colors.series[0] },
          label: valueLabel(input, horizontal ? 'right' : 'top'),
          markLine: markThreshold(input, horizontal ? 'xAxis' : 'yAxis'),
        },
      ],
    };
  },
  donut: round('donut'),
  line: input => ({
    xAxis: lineAxis(input),
    yAxis: {
      ...thresholdExtent(input),
      type: 'value',
      ...axisStyle(input.colors),
      axisLabel: { color: input.colors.secondaryText, formatter: input.format },
    },
    ...lineSeries(input),
  }),
  map: input =>
    input.worldMap ? onWorldMap(input, input.worldMap) : onGraticule(input),
  ...EXTENDED,
};

/** Points on the offline outline (P4): drag to pan, click points only. */
const onWorldMap = (input: ChartOptionInput, map: string): Option => {
  const { mapBottom, ...zones } = mapZoneMarks(input, 'geo') ?? {};
  return {
    animation: false,
    geo: {
      id: MAP_ID,
      map,
      boundingCoords: WORLD,
      center: input.mapViewport?.center ?? [0, 0],
      ...(input.mapViewport ? { zoom: input.mapViewport.zoom } : {}),
      left: 0,
      top: 0,
      right: 0,
      bottom: mapBottom ?? 0,
      preserveAspect: 'contain',
      projection: equalEarth,
      silent: true,
      roam: 'move',
      scaleLimit: ZOOM_LIMITS,
      selectedMode: false,
      emphasis: { disabled: true },
      itemStyle: {
        areaColor: input.colors.area,
        borderColor: input.colors.border ?? input.colors.line,
      },
    },
    series: [
      {
        type: 'scatter',
        coordinateSystem: 'geo',
        symbolSize: POINT_SIZE,
        itemStyle: { color: input.colors.series[0] },
        data: input.result.points.map(point =>
          point.coordinates
            ? relativePosition(point.coordinates, input.mapMeridian)
            : '-'
        ),
      },
    ],
    ...zones,
  };
};

/** When the outline cannot load: the same marks on a bare graticule. */
const onGraticule = (input: ChartOptionInput): Option => {
  const { mapBottom, ...zones } = mapZoneMarks(input, 'cartesian2d') ?? {};
  return {
    ...(mapBottom ? { grid: { ...GRID, bottom: mapBottom } } : {}),
    xAxis: {
      type: 'value',
      min: -LONGITUDE,
      max: LONGITUDE,
      interval: GRATICULE.longitude,
      ...axisStyle(input.colors),
    },
    yAxis: {
      type: 'value',
      min: -LATITUDE,
      max: LATITUDE,
      interval: GRATICULE.latitude,
      ...axisStyle(input.colors),
    },
    series: [
      {
        type: 'scatter',
        symbolSize: POINT_SIZE,
        itemStyle: { color: input.colors.series[0] },
        data: input.result.points.map(point => point.coordinates ?? '-'),
      },
    ],
    ...zones,
  };
};

/**
 * The ECharts option for a computed result: drawing only, every number
 * already decided by the engine. Patterns (decals) back colour, so series
 * never rely on hue alone (D3); animation follows `prefers-reduced-motion`.
 */
export function chartOption(input: ChartOptionInput): Option | undefined {
  if (input.result.type === 'number') return;
  const fontFamily = input.fontFamily || 'sans-serif';
  const plot = BUILD[input.result.type](input);
  return {
    animation: !input.reducedMotion,
    // Our own label and table describe the chart: ECharts' generated
    // description would be English and say less.
    aria: { enabled: true, label: { enabled: false }, decal: { show: true } },
    // Axes, series labels and legends inherit the ECharts text style.
    textStyle: { fontFamily, fontSize: CHART_FONT_SIZE },
    // What no series colours itself (a treemap, a chord) takes the editor palette.
    color: input.colors.series,
    grid: GRID,
    ...plot,
    ...(typeof plot.tooltip === 'object' &&
      plot.tooltip !== null && {
        tooltip: {
          ...plot.tooltip,
          textStyle: { fontFamily, fontSize: 14 },
        },
      }),
  };
}

/** What a click reports: a network says whether a node or an edge. */
export type ChartEvent = {
  seriesIndex?: number;
  dataIndex?: number;
  dataType?: string;
  data?: unknown;
};

/** Read back by (series, index): their items carry no `pointIndex`. */
const POSITIONAL = new Set<ChartQuery['type']>(['bar', 'line', 'map']);

/**
 * The point a click landed on, -1 for none (a network node, a treemap
 * group, an axis). Items that stand for a point carry its index; the older
 * shapes are read by position.
 */
export function chartEventPointIndex(
  points: readonly ChartPoint[],
  event: ChartEvent,
  type: ChartQuery['type']
): number {
  const { data } = event;
  if (typeof data === 'object' && data !== null && 'pointIndex' in data) {
    const index = data.pointIndex;
    return typeof index === 'number' &&
      Number.isInteger(index) &&
      index >= 0 &&
      index < points.length
      ? index
      : -1;
  }
  if (!POSITIONAL.has(type)) return -1;
  return chartPointIndex(
    { points },
    event.seriesIndex ?? 0,
    event.dataIndex ?? -1
  );
}

/**
 * An edge opens its contributors. Its end labels instead name individual
 * documents, which can even belong to a different source. Keep a drawn link
 * key so activation can check the current membership and permissions again.
 */
export function chartClickTarget(
  points: readonly ChartPoint[],
  event: ChartEvent,
  type: ChartQuery['type']
): { key: string; nodeId?: string } | undefined {
  if (event.dataType === 'node') {
    // A Sankey node is a category, never a document.
    if (type !== 'graph' && type !== 'chord') return;
    const { data } = event;
    if (!data || typeof data !== 'object' || !('id' in data)) return;
    const nodeId = data.id;
    if (typeof nodeId !== 'string' || !nodeId) return;
    const link = points.find(
      point => point.link?.source === nodeId || point.link?.target === nodeId
    );
    return link && { key: link.key, nodeId };
  }
  const point = points[chartEventPointIndex(points, event, type)];
  return point && { key: point.key };
}

export type ChartPointTarget = {
  seriesIndex: number;
  dataIndex: number;
  dataType?: 'edge';
};

/**
 * The item `highlight`, `downplay` and `showTip` take for a point, the one a
 * click on it reports; undefined when nothing draws it (a sankey self-loop).
 */
export function chartPointTarget(
  points: readonly ChartPoint[],
  index: number,
  type: ChartQuery['type'],
  /** A map's display: pies lay their slices out by zone. */
  mapDisplay?: MapDisplay,
  area?: ChartOptionInput['mapArea']
): ChartPointTarget | undefined {
  if (!Number.isInteger(index) || !points[index]) return;
  switch (type) {
    case 'graph':
    case 'chord':
    case 'sankey': {
      const edge = linkItems(points, type).findIndex(
        item => item.pointIndex === index
      );
      return edge < 0
        ? undefined
        : { seriesIndex: 0, dataIndex: edge, dataType: 'edge' };
    }
    case 'treemap': {
      const item = treemapOrder(points).indexOf(index);
      // The virtual root is item 0.
      return item < 0 ? undefined : { seriesIndex: 0, dataIndex: item + 1 };
    }
    case 'map':
      return mapDisplay?.mode === 'pies'
        ? mapPointTarget(points, index, mapDisplay, area)
        : chartPointPosition({ points }, index);
    case 'line':
    case 'bar':
      return chartPointPosition({ points }, index);
    default:
      return { seriesIndex: 0, dataIndex: index };
  }
}
