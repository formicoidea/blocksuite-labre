import type { ChartPoint, ChartQuery } from '../../core/chart/types.js';
import type { ChartInstance } from './echarts-loader.js';
import type {
  ChartColors,
  ChartEvent,
  ChartOptionInput,
} from './echarts-option.js';

/**
 * The eight shapes beyond bar, line, donut and map. Every drawn item that
 * stands for a point carries `pointIndex`: a click reads it back whatever
 * order ECharts keeps internally (a treemap flattens its tree, a graph its
 * edges), and `chartPointTarget` finds the same item for the keyboard.
 */

type Option = Record<string, unknown>;
type Builder = (input: ChartOptionInput) => Option;
type Range = { min: number; max: number };

const GRID_OPACITY = 0.5;
const POINT_SIZE = 8;
/** The 4px spacing base (DESIGN.md), doubled. */
const INSET = 8;
const LABEL_WIDTH = 120;
const ROUND_RADIUS = { donut: ['48%', '72%'], pie: ['0%', '72%'] };
const SLICE_GROWTH = 4;
const EMPHASIS_SCALE = 1.5;
const BOX_STROKE = 2;
/** A hovered box: a faint veil of its own hue, light and dark alike. */
const BOX_VEIL_SHARE = 12;
/** ECharts' smallest box, and the tallest one when values label it. */
const BOX_MIN = 7;
const LABELLED_BOX = 28;
/** From the box's centre line: past its half-height and its stroke. */
const LABEL_DISTANCE = 16;
const DECIMAL = 10;
/** Quarters, counter-clockwise from the top right: each takes a palette hue. */
const TOP_RIGHT = 0;
const TOP_LEFT = 1;
const BOTTOM_LEFT = 2;
const BOTTOM_RIGHT = 3;
const EDGE_MAX = 6;
const EDGE_WIDTH: Range = { min: 1, max: EDGE_MAX };
const RIBBON_OPACITY = 0.35;
const EDGE_OPACITY = 0.7;
const CURVENESS = 0.3;
const SANKEY_CURVENESS = 0.5;
/** A circular graph keeps a margin for its rotated names. */
const RING_MARGIN = '24%';
const RING_LABEL_WIDTH = 76;
/** An invisible node, wide enough for ECharts to trim an arrow to its rim. */
const RING_NODE = 2;
const CROWDED_EDGE_COUNT = 32;
const CHORD_RADIUS = ['58%', '66%'] as const;
const CHORD_GAP_DEGREES = 2;
const HALF = 2;
const PERCENT = 100;
const HALF_TURN_DEGREES = 180;
const RADIAN = Math.PI / HALF_TURN_DEGREES;
/** ECharts' 90° start, top of the circle, in canvas angles (y down). */
const CHORD_START = Math.PI + Math.PI / HALF;
/** Treemap: gaps between groups, then between a group's tiles. */
const GROUP_GAP = 2;
const TILE_GAP = 1;
const UPPER_LABEL_HEIGHT = 20;
/** Tiles of one group: lighter to darker shades of the group's hue. */
const SHADE_LIGHT = 0.35;
const SHADE_DARK = 0.55;
/** Wide enough for two long names, narrow enough for a small chart. */
const TIP_WIDTH = 320;

export const axisStyle = (colors: ChartColors) => ({
  axisLine: { lineStyle: { color: colors.line } },
  axisLabel: { color: colors.secondaryText },
  splitLine: { lineStyle: { color: colors.line, opacity: GRID_OPACITY } },
});

const colorAt = ({ colors }: ChartOptionInput, index: number) =>
  colors.series[index % colors.series.length];

const formatted = (input: ChartOptionInput, value: unknown): string => {
  if (Array.isArray(value)) {
    return value.map(each => formatted(input, each)).join(', ');
  }
  return typeof value === 'number' ? input.format(value) : '—';
};

/**
 * ECharts' default markup escapes names; only the number is ours. Its box
 * never wraps: a long name would run past the chart's edge.
 */
const tooltip = (input: ChartOptionInput) => ({
  trigger: 'item',
  confine: true,
  extraCssText: `max-width:${TIP_WIDTH}px;white-space:normal;overflow-wrap:anywhere;`,
  valueFormatter: (value: unknown) => formatted(input, value),
});

const valueAxis = (input: ChartOptionInput) => ({
  type: 'value',
  scale: true,
  ...axisStyle(input.colors),
  axisLabel: { color: input.colors.secondaryText, formatter: input.format },
});

const nameLabel = (input: ChartOptionInput, show: boolean) => ({
  show,
  color: input.colors.text,
  width: LABEL_WIDTH,
  overflow: 'truncate',
  formatter: (params: { name: string }) => params.name,
});

/** Donut and pie: one slice per point, names and leader lines on demand. */
export const round =
  (shape: keyof typeof ROUND_RADIUS): Builder =>
  input => ({
    legend: {
      show: input.legend ?? true,
      type: 'scroll',
      bottom: 0,
      textStyle: { color: input.colors.text },
      pageTextStyle: { color: input.colors.secondaryText },
      pageIconColor: input.colors.text,
      pageIconInactiveColor: input.colors.line,
    },
    series: [
      {
        type: 'pie',
        radius: ROUND_RADIUS[shape],
        avoidLabelOverlap: true,
        data: input.result.points.map((point, pointIndex) => ({
          name: input.labelOf(point),
          value: point.value ?? 0,
          pointIndex,
          itemStyle: { color: colorAt(input, pointIndex) },
        })),
        label: {
          show: !!input.labels,
          position: 'outside',
          color: input.colors.text,
          formatter: (params: { name: string; value: number }) =>
            `${params.name}: ${input.format(params.value)}`,
        },
        labelLine: {
          show: !!input.labels,
          lineStyle: { color: input.colors.secondaryText },
        },
        labelLayout: { hideOverlap: true },
        emphasis: { scaleSize: SLICE_GROWTH },
      },
    ],
  });

/** Which quarter a point falls in, counter-clockwise from the top right. */
function quarter([x, y]: [number, number]): number {
  if (y >= 0) return x >= 0 ? TOP_RIGHT : TOP_LEFT;
  return x < 0 ? BOTTOM_LEFT : BOTTOM_RIGHT;
}

/** A round bound at least as wide as the farthest value, so ticks stay legible. */
function niceBound(extent: Range): number {
  const farthest = Math.max(Math.abs(extent.min), Math.abs(extent.max));
  if (!Number.isFinite(farthest) || farthest === 0) return 1;
  const step = DECIMAL ** Math.floor(Math.log10(farthest));
  return Math.ceil(farthest / step) * step;
}

/** Symmetric around zero, so the two axes cross at the origin, mid-chart. */
const crossingAxis = (input: ChartOptionInput) => ({
  ...valueAxis(input),
  scale: false,
  min: (extent: Range) => -niceBound(extent),
  max: niceBound,
  axisLine: { onZero: true, lineStyle: { color: input.colors.secondaryText } },
});

const scatter =
  (quadrant: boolean): Builder =>
  input => ({
    tooltip: tooltip(input),
    xAxis: quadrant ? crossingAxis(input) : valueAxis(input),
    yAxis: quadrant ? crossingAxis(input) : valueAxis(input),
    series: [
      {
        type: 'scatter',
        symbolSize: POINT_SIZE,
        // A point with no pair is a hole, kept so indices match the points.
        data: input.result.points.map((point, pointIndex) => ({
          name: input.labelOf(point),
          value: point.xy ?? ['-', '-'],
          pointIndex,
          itemStyle: {
            color: colorAt(input, quadrant && point.xy ? quarter(point.xy) : 0),
          },
        })),
        label: { ...nameLabel(input, !!input.labels), position: 'top' },
        emphasis: { scale: EMPHASIS_SCALE },
      },
    ],
  });

/**
 * A tooltip formatter's string is HTML: a row title must stay text. Matches
 * each of '&', '<', '>', '"' and "'" in 'a <b>', leaves 'plain' untouched.
 * https://regex101.com/?regex=%5B%26%3C%3E%22'%5D&testString=a%20%3Cb%3E%20plain
 */
const HTML_SPECIAL = /[&<>"']/g;
const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
export const escapeHtml = (text: string) =>
  text.replace(HTML_SPECIAL, char => HTML_ESCAPES[char] ?? char);

/**
 * A box's five values as labels: the median and the whisker ends above the
 * box, the quartiles below, so neighbours on one row are far apart and a
 * collision left over is hidden. ECharts' boxplot draws no label: these sit
 * on invisible points, the box's height capped so they hug it.
 */
const BOX_ROWS = ['top', 'bottom', 'top', 'bottom', 'top'] as const;

const boxLabels = (input: ChartOptionInput) => ({
  type: 'scatter',
  silent: true,
  symbolSize: 0,
  encode: { x: 0, y: 1 },
  tooltip: { show: false },
  data: input.result.points.flatMap((point, pointIndex) =>
    (point.box ?? []).map((value, rank) => ({
      value: [value, pointIndex],
      label: { position: BOX_ROWS[rank] },
    }))
  ),
  label: {
    show: true,
    distance: LABEL_DISTANCE,
    color: input.colors.text,
    formatter: (params: { value: number[] }) =>
      input.format(params.value[0] ?? 0),
  },
  labelLayout: { hideOverlap: true },
});

const boxplot: Builder = input => {
  const names = input.result.points.map(input.labelOf);
  return {
    tooltip: tooltip(input),
    xAxis: valueAxis(input),
    yAxis: {
      type: 'category',
      data: names,
      inverse: true,
      ...axisStyle(input.colors),
    },
    series: [
      {
        type: 'boxplot',
        ...(input.labels ? { boxWidth: [BOX_MIN, LABELLED_BOX] } : {}),
        // A transparent body reads on both themes; the stroke carries the hue.
        data: input.result.points.map((point, pointIndex) => ({
          name: names[pointIndex],
          value: point.box ?? [],
          pointIndex,
          itemStyle: {
            color: 'transparent',
            borderColor: colorAt(input, pointIndex),
            borderWidth: BOX_STROKE,
          },
          // ECharts' default hover adds a dark shadow that thickens every
          // stroke; a veil marks the box without moving or widening it.
          emphasis: {
            itemStyle: {
              color: `color-mix(in srgb, ${colorAt(input, pointIndex)} ${BOX_VEIL_SHARE}%, transparent)`,
              borderColor: colorAt(input, pointIndex),
              borderWidth: BOX_STROKE,
              shadowBlur: 0,
              shadowOffsetX: 0,
              shadowOffsetY: 0,
              shadowColor: 'transparent',
            },
          },
        })),
        // ECharts' own tooltip names the five values in English. The PO's
        // notation: low - [q1 | median | q3] - high, the median in bold.
        tooltip: {
          formatter: (params: { name: string; value: number[] }) => {
            const [low, q1, median, q3, high] = params.value.map(input.format);
            return `${escapeHtml(params.name)}<br>${low} - [${q1} | <b>${median}</b> | ${q3}] - ${high}`;
          },
        },
      },
      {
        type: 'scatter',
        symbolSize: POINT_SIZE,
        // Only the outlier's value is worth a tooltip, not its row position.
        encode: { x: 0, y: 1, tooltip: 0 },
        data: input.result.points.flatMap((point, pointIndex) =>
          (point.outliers ?? []).map(outlier => ({
            name: names[pointIndex],
            value: [outlier.value, pointIndex],
            pointIndex,
            itemStyle: { color: colorAt(input, pointIndex) },
          }))
        ),
      },
      ...(input.labels ? [boxLabels(input)] : []),
    ],
  };
};

type LinkItem = { link: NonNullable<ChartPoint['link']>; pointIndex: number };

/**
 * The points a network draws as edges, in order. A sankey is acyclic, so a
 * self-loop is left out there; the graph and the chord draw it.
 */
export function linkItems(
  points: readonly ChartPoint[],
  type: ChartQuery['type']
): LinkItem[] {
  return points.flatMap((point, pointIndex) =>
    point.link && (type !== 'sankey' || point.link.source !== point.link.target)
      ? [{ link: point.link, pointIndex }]
      : []
  );
}

/** Nodes keyed by their opaque id: two nodes may share a label. */
function network(input: ChartOptionInput) {
  const items = linkItems(input.result.points, input.result.type);
  const nodes = new Map<string, { name: string; depth?: number }>();
  const meet = (id: string, name: string, depth?: number) => {
    if (!nodes.has(id)) nodes.set(id, { name, depth });
  };
  const values = items.map(({ pointIndex }) =>
    Math.max(0, input.result.points[pointIndex]?.value ?? 1)
  );
  /** A node's total is the larger of what flows in and out, as a sankey sizes it. */
  const flows = new Map<string, { in: number; out: number }>();
  const flow = (id: string) => {
    const each = flows.get(id) ?? { in: 0, out: 0 };
    flows.set(id, each);
    return each;
  };
  items.forEach(({ link }, index) => {
    const arrival = link.arrivalIndex;
    meet(
      link.source,
      link.sourceLabel,
      arrival === undefined ? undefined : arrival - 1
    );
    meet(link.target, link.targetLabel, arrival);
    flow(link.source).out += values[index] ?? 0;
    flow(link.target).in += values[index] ?? 0;
  });
  const heaviest = Math.max(1, ...values);
  return {
    totals: new Map(
      [...flows].map(([id, each]) => [id, Math.max(each.in, each.out)])
    ),
    nodes: [...nodes].map(([id, node], index) => ({
      id,
      name: node.name,
      ...(node.depth !== undefined ? { depth: node.depth } : {}),
      itemStyle: { color: colorAt(input, index) },
    })),
    edges: items.map(({ link, pointIndex }, index) => ({
      source: link.source,
      target: link.target,
      value: values[index] ?? 0,
      weight: (values[index] ?? 0) / heaviest,
      pointIndex,
    })),
  };
}

type TipParams = { dataType?: string; data?: unknown };

/**
 * A network's tooltip: names, never the opaque ids ECharts prints for a
 * sankey edge. The string is HTML, so every name is escaped; a temporal
 * flow's names already carry their period.
 */
export const networkTooltip =
  (input: ChartOptionInput, totals: ReadonlyMap<string, number>) =>
  ({ dataType, data }: TipParams): string => {
    if (typeof data !== 'object' || data === null) return '';
    const name = (text: unknown) =>
      escapeHtml(typeof text === 'string' && text.trim() ? text : '—');
    if (dataType === 'edge') {
      const index = 'pointIndex' in data ? data.pointIndex : undefined;
      const point =
        typeof index === 'number' ? input.result.points[index] : undefined;
      if (!point?.link) return '';
      return `${name(point.link.sourceLabel)}<br>→ ${name(point.link.targetLabel)}<br><b>${formatted(input, point.value)}</b>`;
    }
    const id = 'id' in data ? data.id : undefined;
    const total = typeof id === 'string' ? totals.get(id) : undefined;
    return `${name('name' in data ? data.name : undefined)}<br><b>${formatted(input, total)}</b>`;
  };

const networkTooltipOption = (
  input: ChartOptionInput,
  totals: ReadonlyMap<string, number>
) => ({ ...tooltip(input), formatter: networkTooltip(input, totals) });

const between = (range: Range, ratio: number) =>
  range.min + (range.max - range.min) * ratio;

const edgeLabel = (input: ChartOptionInput) => ({
  show: !!input.labels,
  color: input.colors.secondaryText,
  formatter: (params: { value: unknown }) => formatted(input, params.value),
});

const adjacency = {
  focus: 'adjacency',
  lineStyle: { opacity: EDGE_OPACITY },
};

const graph: Builder = input => {
  const { nodes, edges, totals } = network(input);
  const strokes = new Map(nodes.map(node => [node.id, node.itemStyle.color]));
  const density = Math.min(1, CROWDED_EDGE_COUNT / edges.length);
  return {
    tooltip: networkTooltipOption(input, totals),
    series: [
      {
        type: 'graph',
        layout: 'circular',
        circular: { rotateLabel: true },
        top: RING_MARGIN,
        bottom: RING_MARGIN,
        left: RING_MARGIN,
        right: RING_MARGIN,
        roam: false,
        // No disc at rest nor on hover (PO, 2026-12-17): the name is the
        // node. A transparent disc, not symbol 'none', which drops the
        // element and its label with it; the label stays the node's click
        // target, {id, name}. Not size 0 either: ECharts trims an arrowed
        // curve where it meets the disc, and its search for a radius of 0
        // stops a fifth of the curve short, far from the name. A tiny disc
        // puts the tip on its rim.
        symbolSize: RING_NODE,
        itemStyle: { opacity: 0 },
        edgeSymbol: ['none', 'arrow'],
        edgeSymbolSize: POINT_SIZE,
        data: nodes,
        edges: edges.map(({ weight, ...edge }) => ({
          ...edge,
          lineStyle: {
            color: strokes.get(edge.source),
            width: between(EDGE_WIDTH, weight * density),
          },
        })),
        label: {
          ...nameLabel(input, true),
          width: RING_LABEL_WIDTH,
          position: 'right',
          // The tip stops on the disc's inner rim, the name starts after
          // its outer one: pulled back by a diameter, they meet.
          distance: -RING_NODE,
          // A label takes its node's opacity unless it has its own.
          opacity: 1,
        },
        labelLayout: { hideOverlap: true },
        edgeLabel: edgeLabel(input),
        lineStyle: {
          color: 'source',
          curveness: CURVENESS,
          opacity: EDGE_OPACITY,
        },
        emphasis: { focus: 'adjacency', lineStyle: { opacity: 1 } },
      },
    ],
  };
};

type ChordLink = { source: number; target: number; value: number };

/**
 * The angle at which each ribbon reaches its target's arc: the middle of its
 * end. ECharts' chord draws no arrow and exposes no layout to an option, so
 * this replays its layout (6.0, chart/chord/chordLayout.js: start at the top,
 * clockwise, our gap as pad and minimum angle) step for step, minimum-angle
 * borrowing included. A guard test holds it against ECharts' own.
 */
export function chordArrowAngles(
  nodeCount: number,
  links: readonly ChordLink[]
): number[] {
  const turn = HALF * Math.PI;
  let pad = CHORD_GAP_DEGREES * RADIAN;
  let least = CHORD_GAP_DEGREES * RADIAN;
  const allZero = links.every(link => link.value === 0);
  const values = links.map(link => (allZero ? 1 : link.value));
  const sums = Array.from({ length: nodeCount }, () => 0);
  links.forEach((link, index) => {
    sums[link.source] = (sums[link.source] ?? 0) + (values[index] ?? 0);
    sums[link.target] = (sums[link.target] ?? 0) + (values[index] ?? 0);
  });
  const total = sums.reduce((sum, each) => sum + each, 0);
  // With a minimum angle every node is drawn; with no weight at all, ECharts
  // counts two per link.
  const drawn = allZero ? links.length * HALF : nodeCount;
  if (!drawn || !total) return [];
  if (pad * drawn >= turn) pad = Math.max(0, (turn - least * drawn) / drawn);
  if ((pad + least) * drawn >= turn) least = (turn - pad * drawn) / drawn;
  const unit = (turn - pad * drawn) / total;
  const spans = sums.map(sum => unit * sum);
  const ratios: (number | undefined)[] = [];
  let deficit = 0;
  let surplus = 0;
  let surplusSpan = 0;
  spans.forEach(span => {
    if (span < least) {
      deficit += least - span;
      return;
    }
    surplus += span - least;
    surplusSpan += span;
  });
  let borrowAll = false;
  if (deficit > surplus) {
    const scale = deficit / surplus;
    spans.forEach((span, index) => {
      if (span >= least) {
        spans[index] = span * scale;
        ratios[index] = scale;
        return;
      }
      spans[index] = least;
      ratios[index] = least === 0 ? 1 : span / least;
    });
  } else {
    borrowAll = spans.some(
      span => span - Math.min(span / surplusSpan, 1) * deficit < least
    );
  }
  let rest = deficit;
  spans.forEach((span, index) => {
    if (rest <= 0) return;
    if (span > least && least > 0) {
      const share = borrowAll ? 1 : Math.min(span / surplusSpan, 1);
      const borrow = Math.min(span - least, rest, deficit * share);
      rest -= borrow;
      spans[index] = span - borrow;
      ratios[index] = (span - borrow) / span;
    } else if (least > 0) {
      spans[index] = least;
      ratios[index] = span === 0 ? 1 : least / span;
    }
  });
  const reached: number[] = [];
  let angle = CHORD_START;
  spans.forEach((span, index) => {
    reached[index] = angle;
    angle += Math.max(span, least) + pad;
  });
  return links.map((link, index) => {
    const span = unit * (values[index] ?? 0);
    const from = reached[link.source] ?? 0;
    const to = reached[link.target] ?? 0;
    const end = to + Math.abs((ratios[link.target] || 1) * span);
    reached[link.source] = from + Math.abs((ratios[link.source] || 1) * span);
    reached[link.target] = end;
    return (to + end) / HALF;
  });
}

/**
 * One arrow per ribbon, its tip on the target's arc: drawn over the chord,
 * silent so a click still reaches the ribbon under it.
 */
const chordArrows = (
  angles: readonly number[],
  links: readonly ChordLink[],
  colors: readonly (string | undefined)[]
) => ({
  type: 'custom',
  coordinateSystem: 'none',
  silent: true,
  tooltip: { show: false },
  // The ribbon's ends ride along for the hover (attachChordArrowFocus).
  data: angles.map((angle, index) => [
    angle,
    links[index]?.source ?? -1,
    links[index]?.target ?? -1,
  ]),
  renderItem: (
    params: { dataIndex: number },
    api: {
      value(dimension: number): number;
      getWidth(): number;
      getHeight(): number;
    }
  ) => {
    const angle = api.value(0);
    const [width, height] = [api.getWidth(), api.getHeight()];
    const inner =
      (Math.min(width, height) / HALF) *
      (parseFloat(CHORD_RADIUS[0]) / PERCENT);
    const at = (radius: number, side: number) => {
      const [x, y] = [Math.cos(angle), Math.sin(angle)];
      return [
        width / HALF + x * radius - y * side,
        height / HALF + y * radius + x * side,
      ];
    };
    const base = inner - POINT_SIZE;
    return {
      type: 'polygon',
      shape: {
        points: [
          at(inner, 0),
          at(base, POINT_SIZE / HALF),
          at(base, -POINT_SIZE / HALF),
        ],
      },
      style: { fill: colors[params.dataIndex] },
      // A highlight fades the other arrows, only them.
      focus: 'self',
      blurScope: 'series',
    };
  },
});

const chord: Builder = input => {
  const { nodes, edges, totals } = network(input);
  const indexOf = new Map(nodes.map((node, index) => [node.id, index]));
  const links = edges.map(edge => ({
    source: indexOf.get(edge.source) ?? 0,
    target: indexOf.get(edge.target) ?? 0,
    value: edge.value,
  }));
  return {
    tooltip: networkTooltipOption(input, totals),
    series: [
      {
        type: 'chord',
        radius: CHORD_RADIUS,
        padAngle: CHORD_GAP_DEGREES,
        minAngle: CHORD_GAP_DEGREES,
        data: nodes,
        links: edges.map(({ weight: _, ...edge }) => edge),
        label: nameLabel(input, true),
        labelLayout: { hideOverlap: true },
        lineStyle: { color: 'source', opacity: RIBBON_OPACITY },
        emphasis: adjacency,
      },
      ...(input.arrows
        ? [
            chordArrows(
              chordArrowAngles(nodes.length, links),
              links,
              links.map(link => nodes[link.source]?.itemStyle.color)
            ),
          ]
        : []),
    ],
  };
};

/**
 * The chord's adjacency focus stops at its own series: the arrows are
 * another. Once ECharts has drawn the hover (hence the microtask: its handler
 * runs after ours), this highlights the hovered item's arrows, a ribbon's own
 * or each ribbon a node starts or ends, which fades the others. A highlight
 * action first clears every blur, so one batch replays the chord's focus
 * before the arrows'. Not a global blur scope on the chord: ECharts would
 * then light the arrows whose index matches a neighbour node's.
 */
export function attachChordArrowFocus(
  instance: Pick<ChartInstance, 'on' | 'dispatchAction'>,
  current: () => Record<string, unknown> | undefined
) {
  const arrowsOf = (event: ChartEvent) => {
    const index = event.seriesIndex ?? -1;
    const series = current()?.series;
    if (!Array.isArray(series) || series[index]?.type !== 'chord') return;
    const arrows = series[index + 1] as { type?: string; data?: number[][] };
    if (arrows?.type !== 'custom' || !arrows.data) return;
    const edge = event.dataType === 'edge';
    const lifted = arrows.data.flatMap((item, at) =>
      (
        edge
          ? at === event.dataIndex
          : item.slice(1).includes(event.dataIndex ?? -1)
      )
        ? [at]
        : []
    );
    return { seriesIndex: index + 1, dataIndex: lifted };
  };
  instance.on('mouseover', event => {
    const arrows = arrowsOf(event);
    if (!arrows) return;
    const { seriesIndex, dataType, dataIndex } = event;
    queueMicrotask(() =>
      instance.dispatchAction({
        type: 'highlight',
        batch: [{ seriesIndex, dataType, dataIndex }, arrows],
      })
    );
  });
  instance.on('mouseout', event => {
    const arrows = arrowsOf(event);
    if (!arrows) return;
    queueMicrotask(() =>
      instance.dispatchAction({
        type: 'downplay',
        seriesIndex: arrows.seriesIndex,
      })
    );
  });
}

const sankey: Builder = input => {
  const { nodes, edges, totals } = network(input);
  return {
    tooltip: networkTooltipOption(input, totals),
    series: [
      {
        type: 'sankey',
        top: INSET,
        bottom: INSET,
        left: INSET,
        right: LABEL_WIDTH,
        nodeAlign: 'justify',
        nodeGap: INSET,
        draggable: false,
        data: nodes,
        links: edges.map(({ weight: _, ...edge }) => edge),
        label: nameLabel(input, true),
        edgeLabel: edgeLabel(input),
        lineStyle: {
          color: 'gradient',
          curveness: SANKEY_CURVENESS,
          opacity: RIBBON_OPACITY,
        },
        emphasis: adjacency,
      },
    ],
  };
};

type TreemapLeaf = { pointIndex: number };
type TreemapNode =
  | TreemapLeaf
  | { parentLabel: string; children: TreemapLeaf[] };

/**
 * One level, or two when the engine names parents; a point without a parent
 * stays at the top. Two parents of the same label are one tile: the label is
 * all the engine gives.
 */
export function treemapTree(points: readonly ChartPoint[]): TreemapNode[] {
  const nodes: TreemapNode[] = [];
  const groups = new Map<string, TreemapLeaf[]>();
  points.forEach((point, pointIndex) => {
    if (point.parentLabel === undefined) {
      nodes.push({ pointIndex });
      return;
    }
    const children = groups.get(point.parentLabel);
    if (children) {
      children.push({ pointIndex });
      return;
    }
    const created = [{ pointIndex }];
    groups.set(point.parentLabel, created);
    nodes.push({ parentLabel: point.parentLabel, children: created });
  });
  return nodes;
}

/**
 * The point behind each tree item in ECharts' depth-first numbering, -1 for
 * a group. The virtual root is item 0 and is not listed: add one.
 */
export function treemapOrder(points: readonly ChartPoint[]): number[] {
  return treemapTree(points).flatMap(node =>
    'children' in node
      ? [-1, ...node.children.map(child => child.pointIndex)]
      : [node.pointIndex]
  );
}

const treemap: Builder = input => {
  const leaf = ({ pointIndex }: TreemapLeaf) => {
    const point = input.result.points[pointIndex];
    return {
      name: point ? input.labelOf(point) : '',
      value: Math.max(0, point?.value ?? 0),
      pointIndex,
    };
  };
  const gap = (width: number, gapWidth: number) => ({
    borderColor: input.colors.area,
    borderWidth: width,
    gapWidth,
  });
  return {
    tooltip: tooltip(input),
    series: [
      {
        type: 'treemap',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        roam: false,
        // A click opens the point's rows; zooming would steal it.
        nodeClick: false,
        breadcrumb: { show: false },
        data: treemapTree(input.result.points).map(node =>
          'children' in node
            ? { name: node.parentLabel, children: node.children.map(leaf) }
            : leaf(node)
        ),
        label: {
          show: true,
          overflow: 'truncate',
          formatter: (params: { name: string; value: unknown }) =>
            input.labels
              ? `${params.name}\n${formatted(input, params.value)}`
              : params.name,
        },
        upperLabel: { show: true, height: UPPER_LABEL_HEIGHT },
        levels: [
          { itemStyle: gap(0, GROUP_GAP), upperLabel: { show: false } },
          { itemStyle: gap(GROUP_GAP, TILE_GAP) },
          {
            colorSaturation: [SHADE_LIGHT, SHADE_DARK],
            upperLabel: { show: false },
          },
        ],
      },
    ],
  };
};

export const EXTENDED: Record<
  | 'pie'
  | 'treemap'
  | 'scatter'
  | 'quadrant'
  | 'boxplot'
  | 'graph'
  | 'chord'
  | 'sankey',
  Builder
> = {
  pie: round('pie'),
  treemap,
  scatter: scatter(false),
  quadrant: scatter(true),
  boxplot,
  graph,
  chord,
  sankey,
};
