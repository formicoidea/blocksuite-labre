import { init, use } from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';
import { beforeAll, describe, expect, it } from 'vitest';

import type { ChartPoint, ChartResult } from '../core/chart/types.js';
import { chartPalette } from '../view-presets/chart/chart-palette.js';
import { loadChartEngine } from '../view-presets/chart/echarts-loader.js';
import {
  attachChordArrowFocus,
  chordArrowAngles,
} from '../view-presets/chart/echarts-extended.js';
import {
  chartEventPointIndex,
  chartOption,
  chartPointTarget,
} from '../view-presets/chart/echarts-option.js';

type Ready = Extract<ChartResult, { status: 'ready' | 'empty' }>;
type Type = Ready['type'];
type SeriesData = { getRawDataItem(index: number): unknown; count(): number };
type Model = {
  getSeriesByIndex(index: number): {
    getData(dataType?: string): SeriesData;
  };
};

const SERIES = ['#111111', '#222222', '#333333', '#444444'];
/** The editor's palette without grey and slate. */
const PALETTE_SIZE = 8;
const SIZE = { width: 800, height: 500 };
const LOAD_TIMEOUT = 30000;

const point = (key: string, extra: Partial<ChartPoint> = {}): ChartPoint => ({
  key,
  label: key,
  value: 1,
  rowIds: [key],
  missing: 0,
  ...extra,
});

const ready = (type: Type, points: ChartPoint[]): Ready => ({
  status: 'ready',
  type,
  rowIds: points.flatMap(each => each.rowIds),
  points,
  excluded: [],
});

const inputOf = (result: Ready, labels = true) => ({
  result,
  labels,
  colors: {
    series: SERIES,
    threshold: '#ff0000',
    text: '#000000',
    secondaryText: '#555555',
    line: '#cccccc',
    area: '#eeeeee',
  },
  reducedMotion: true,
  labelOf: (each: ChartPoint) => each.label ?? '?',
  format: (value: number) => `${value}u`,
  formatX: String,
});

/** Draws for real (SVG, server side) and checks click and keyboard agree. */
function render(result: Ready, labels = true, arrows?: boolean) {
  const option = chartOption({ ...inputOf(result, labels), arrows });
  if (!option) throw new Error('no option');
  const instance = init(null, undefined, {
    renderer: 'svg',
    ssr: true,
    ...SIZE,
  });
  try {
    instance.setOption(option, true);
    const model = (instance as unknown as { getModel(): Model }).getModel();
    const clicked = result.points.map((_, index) => {
      const target = chartPointTarget(result.points, index, result.type);
      if (!target) return undefined;
      const data = model
        .getSeriesByIndex(target.seriesIndex)
        .getData(target.dataType)
        .getRawDataItem(target.dataIndex);
      return chartEventPointIndex(
        result.points,
        { ...target, data },
        result.type
      );
    });
    return { option, svg: instance.renderToSVGString(), clicked, model };
  } finally {
    instance.dispose();
  }
}

const count = (text: string, needle: string) => text.split(needle).length - 1;

type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
  clone(): Rect;
  applyTransform(matrix: unknown): void;
};
/** The zrender element: no import, zrender is ECharts' own dependency. */
type Drawn = {
  type: string;
  parent?: Drawn;
  __hostTarget?: Drawn;
  style: { text?: string; opacity?: number };
  cursor?: string;
  hoverState?: number;
  getBoundingRect(): Rect;
  getComputedTransform(): unknown;
  getTextContent(): Drawn;
  childAt(index: number): Drawn;
  childOfName(name: string): Drawn;
  traverse(each: (child: Drawn) => void): void;
};
type Hover = { target?: Drawn };
type Zr = {
  flush(): void;
  storage: { getDisplayList(update: boolean): Drawn[] };
  handler: {
    findHover(x: number, y: number): Hover;
    dispatch(name: string, event: object): void;
  };
};
type Clicked = { dataType?: string; data?: unknown };

const GRID_STEPS = 40;

/** Where on screen an element is, in the chart's pixels. */
function screenRect(el: Drawn): Rect {
  const rect = el.getBoundingRect().clone();
  rect.applyTransform(el.getComputedTransform());
  return rect;
}

/** A label's host is its node: zrender walks the same chain on a click. */
const owns = (el: Drawn, target: Drawn | undefined): boolean =>
  !!target && (target === el || owns(el, target.__hostTarget ?? target.parent));

const STEPS = Array.from(
  { length: GRID_STEPS + 1 },
  (_, step) => step / GRID_STEPS
);

/**
 * Drives a chart the way a pointer does, through zrender's own hit test:
 * what a click or a hover reaches is what a user reaches, labels included.
 */
function live(result: Ready, labels = true) {
  const option = chartOption(inputOf(result, labels));
  if (!option) throw new Error('no option');
  const instance = init(null, undefined, {
    renderer: 'svg',
    ssr: true,
    ...SIZE,
  });
  instance.setOption({ ...option, animation: false }, true);
  const zr = instance.getZr() as unknown as Zr;
  zr.flush();
  const clicks: Clicked[] = [];
  instance.on('click', params => {
    clicks.push(params as Clicked);
  });
  const pointer = (x: number, y: number, names: string[]) =>
    names.forEach(name =>
      zr.handler.dispatch(name, {
        zrX: x,
        zrY: y,
        stop: () => {},
        preventDefault: () => {},
      })
    );
  /** The first point of the element's box the pointer reaches it at. */
  const spot = (el: Drawn) => {
    const rect = screenRect(el);
    return STEPS.flatMap(across =>
      STEPS.map(down => {
        const x = rect.x + rect.width * across;
        const y = rect.y + rect.height * down;
        return { x, y, target: zr.handler.findHover(x, y).target };
      })
    ).find(({ target }) => owns(el, target));
  };
  const model = (instance as unknown as { getModel(): Model }).getModel();
  return {
    model,
    spot,
    /** The drawn names, one text element per label. */
    labels: (text: string) =>
      zr.storage
        .getDisplayList(true)
        .filter(el => el.type === 'tspan' && el.style.text === text),
    click(el: Drawn): Clicked | undefined {
      const at = spot(el);
      if (!at) return undefined;
      const before = clicks.length;
      pointer(at.x, at.y, ['mousemove', 'mousedown', 'mouseup', 'click']);
      return clicks.length > before ? clicks.at(-1) : undefined;
    },
    hover(el: Drawn) {
      const at = spot(el);
      if (at) pointer(at.x, at.y, ['mousemove']);
      return at;
    },
    /** Paints once more: an edge places its arrow only when painted. */
    paint: () => instance.renderToSVGString(),
    dispose: () => instance.dispose(),
  };
}

type ItemData = SeriesData & { getItemGraphicEl(index: number): Drawn };
const itemData = (model: Model, dataType?: string) =>
  model.getSeriesByIndex(0).getData(dataType) as ItemData;
const area = (rect: Rect) => rect.width * rect.height;
/** zrender's 2D matrix, identity when the element has no transform. */
type Matrix = [number, number, number, number, number, number];
const matrixOf = (el: Drawn): Matrix =>
  (el.getComputedTransform() as Matrix | null) ?? [1, 0, 0, 1, 0, 0];
const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;
/** ECharts' hover marks: 1 faded by another's focus, 2 emphasised. */
const HOVER = { blur: 1, emphasis: 2 } as const;
const hoverOf = (el: Drawn) => {
  const marks = new Set([el.hoverState ?? 0]);
  el.traverse(child => marks.add(child.hoverState ?? 0));
  return marks;
};

beforeAll(async () => {
  await loadChartEngine();
  use(SVGRenderer);
}, LOAD_TIMEOUT);

describe('chartPalette', () => {
  it('rotates the icon palette from the accent and leaves grey and slate out', () => {
    const palette = chartPalette(value => value, 'teal');
    expect(palette[0]).toContain('callout-icon-teal');
    expect(palette).toHaveLength(PALETTE_SIZE);
    expect(palette.join()).not.toContain('grey');
    expect(palette.join()).not.toContain('text-secondary');
    expect(chartPalette(value => value)[0]).toContain('callout-icon-blue');
    expect(chartPalette(value => value, 'grey')[0]).toContain(
      'callout-icon-grey'
    );
    expect(chartPalette(value => value, 'slate')[0]).toContain(
      'text-secondary'
    );
    expect(chartPalette(() => '#53b2ef', 'unknown')[0]).toBe('#53b2ef');
  });
});

describe('extended charts', () => {
  it('draws a full pie with named slices and leader lines', () => {
    const result = ready('pie', [
      point('a', { label: 'Same', value: 3 }),
      point('b', { label: 'Same', value: 1 }),
    ]);
    const { option, svg, clicked } = render(result);
    expect(option.series).toMatchObject([
      { type: 'pie', radius: ['0%', '72%'], labelLine: { show: true } },
    ]);
    expect(count(svg, 'Same: 3u')).toBe(1);
    expect(svg).toContain('Same: 1u');
    expect(svg.toLowerCase()).toContain(SERIES[1]);
    expect(clicked).toEqual([0, 1]);
  });

  it('keeps holes in a scatter and colours quadrants around a centred origin', () => {
    const result = ready('quadrant', [
      point('ne', { xy: [3, 4] }),
      point('nw', { xy: [-7, 2] }),
      point('none'),
      point('sw', { xy: [-1, -1] }),
    ]);
    const { option, svg, clicked } = render(result);
    const xAxis = option.xAxis as { min: Function; max: Function };
    expect(xAxis.min({ min: -7, max: 3 })).toBe(-7);
    expect(xAxis.max({ min: -0.42, max: 0.3 })).toBe(0.5);
    expect(option.series).toMatchObject([
      {
        data: [
          { itemStyle: { color: SERIES[0] } },
          { itemStyle: { color: SERIES[1] } },
          { value: ['-', '-'] },
          { itemStyle: { color: SERIES[2] } },
        ],
      },
    ]);
    expect(svg).toContain('nw');
    expect(clicked).toEqual([0, 1, 2, 3]);
    expect(render(ready('scatter', result.points)).clicked).toEqual([
      0, 1, 2, 3,
    ]);
  });

  it('lays boxes horizontally and ties each outlier to its box', () => {
    const result = ready('boxplot', [
      point('a', { label: 'Alpha', box: [1, 2, 3, 4, 5], outliers: [] }),
      point('b', {
        label: 'Beta <b>',
        box: [2, 3, 4, 5, 6],
        outliers: [
          { value: 20, rowId: 'x' },
          { value: -9, rowId: 'y' },
        ],
      }),
    ]);
    const { option, svg, clicked, model } = render(result);
    expect(option.yAxis).toMatchObject({ type: 'category', inverse: true });
    expect(svg).toContain('Alpha');
    const outliers = model.getSeriesByIndex(1).getData();
    expect(outliers.count()).toBe(2);
    expect(
      chartEventPointIndex(
        result.points,
        { seriesIndex: 1, dataIndex: 1, data: outliers.getRawDataItem(1) },
        'boxplot'
      )
    ).toBe(1);
    expect(clicked).toEqual([0, 1]);
    const [box, dots] = option.series as {
      tooltip: { formatter: (params: unknown) => string };
      data: {
        itemStyle: Record<string, unknown>;
        emphasis?: { itemStyle: Record<string, unknown> };
      }[];
    }[];
    // The PO's notation (recette 2026-12-17): ASCII hyphens, median in bold.
    expect(
      box?.tooltip.formatter({ name: 'Beta <b>', value: [2, 3, 4, 5, 6] })
    ).toBe('Beta &lt;b&gt;<br>2u - [3u | <b>4u</b> | 5u] - 6u');
    // Hover (recette 2026-12-17): ECharts' default dark shadow thickened
    // every stroke; a faint veil of the box's hue, same stroke, no shadow.
    box?.data.forEach(({ itemStyle, emphasis }, index) => {
      expect(emphasis?.itemStyle).toEqual({
        color: `color-mix(in srgb, ${SERIES[index]} 12%, transparent)`,
        borderColor: itemStyle.borderColor,
        borderWidth: itemStyle.borderWidth,
        shadowBlur: 0,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
        shadowColor: 'transparent',
      });
    });
    expect(dots?.data.every(dot => dot.emphasis === undefined)).toBe(true);
  });

  /**
   * The PO's capture (recette 2026-12-17): value labels switched on, nothing
   * printed, ECharts' boxplot draws no label. Each value is printed once,
   * clear of the boxes and of each other; a crowded box drops a label rather
   * than stack two.
   */
  it('labels a box with its five values, none over another or a box', () => {
    const result = ready('boxplot', [
      point('a', { label: 'Wide', box: [3, 12, 37, 53, 77], outliers: [] }),
      point('b', { label: 'Narrow', box: [41, 42, 43, 44, 46], outliers: [] }),
    ]);
    expect(render(result, false).option.series).toHaveLength(2);
    const chart = live(result);
    try {
      const printed = (text: string) => chart.labels(text).map(screenRect);
      const wide = ['3u', '12u', '37u', '53u', '77u'].map(text => {
        const rects = printed(text);
        expect(rects).toHaveLength(1);
        return rects[0] as Rect;
      });
      const narrow = ['41u', '42u', '43u', '44u', '46u'].flatMap(printed);
      expect(narrow.length).toBeGreaterThan(0);
      const boxes = [0, 1].map(index =>
        screenRect(itemData(chart.model).getItemGraphicEl(index))
      );
      const shown = [...wide, ...narrow];
      shown.forEach((rect, index) => {
        shown
          .slice(index + 1)
          .forEach(other => expect(overlaps(rect, other)).toBe(false));
        boxes.forEach(box => expect(overlaps(rect, box)).toBe(false));
      });
    } finally {
      chart.dispose();
    }
  });

  it('prints a box tooltip with the locale format', () => {
    const french = new Intl.NumberFormat('fr-FR');
    const option = chartOption({
      ...inputOf(ready('boxplot', [point('a', { box: [3, 10, 38, 50, 80] })])),
      format: (value: number) => french.format(value),
    });
    const [box] = (option?.series ?? []) as {
      tooltip: { formatter: (params: unknown) => string };
    }[];
    expect(
      box?.tooltip.formatter({ name: 'a', value: [3, 10, 38, 50, 80] })
    ).toBe('a<br>3 - [10 | <b>38</b> | 50] - 80');
    expect(
      box?.tooltip.formatter({
        name: 'a',
        value: [0.5, 1234.5, 2000, 3e3, 4e3],
      })
    ).toBe(
      `a<br>0,5 - [${french.format(1234.5)} | <b>${french.format(2000)}</b> | ${french.format(3000)}] - ${french.format(4000)}`
    );
  });

  const links = [
    point('e1', {
      value: 2,
      link: {
        source: 'n1',
        target: 'n2',
        sourceLabel: 'Alpha',
        targetLabel: 'Alpha',
      },
    }),
    point('e2', {
      value: 5,
      link: {
        source: 'n2',
        target: 'n3',
        sourceLabel: 'Alpha',
        targetLabel: 'Gamma',
      },
    }),
    point('loop', {
      value: 1,
      link: {
        source: 'n3',
        target: 'n3',
        sourceLabel: 'Gamma',
        targetLabel: 'Gamma',
      },
    }),
    point('none'),
  ];

  it.each(['graph', 'chord'] as const)(
    'draws a %s whose twin labels stay two nodes',
    type => {
      const result = ready(type, links);
      const { svg, clicked, model, option } = render(result);
      expect(option.series).toMatchObject([
        { labelLayout: { hideOverlap: true } },
      ]);
      expect(model.getSeriesByIndex(0).getData().count()).toBe(3);
      expect(count(svg, '>Alpha<')).toBe(2);
      expect(svg.toLowerCase()).toContain(SERIES[2]);
      expect(clicked).toEqual([0, 1, 2, undefined]);
      const node = model.getSeriesByIndex(0).getData().getRawDataItem(0);
      expect(
        chartEventPointIndex(
          result.points,
          { seriesIndex: 0, dataIndex: 0, dataType: 'node', data: node },
          type
        )
      ).toBe(-1);
    }
  );

  /**
   * The PO's capture (2026-12-17): large discs at every end of a circular
   * graph. The names stay, and a click on one must reach its node, twins
   * apart, though nothing else is drawn there.
   */
  it('draws a graph without discs, at rest or hovered', () => {
    const chart = live(ready('graph', links));
    try {
      const nodes = itemData(chart.model);
      expect(nodes.count()).toBe(3);
      const discs = [0, 1, 2].map(index =>
        nodes.getItemGraphicEl(index).childAt(0)
      );
      // Sized so the arrows reach the names (next test), never painted.
      discs.forEach(disc => expect(disc.style.opacity).toBe(0));
      const [gamma] = chart.labels('Gamma');
      if (!gamma) throw new Error('no Gamma label');
      expect(chart.hover(gamma)?.target?.cursor).toBe('pointer');
      expect(hoverOf(nodes.getItemGraphicEl(2))).toContain(HOVER.emphasis);
      discs.forEach(disc => expect(disc.style.opacity).toBe(0));
      expect(gamma.parent?.style.opacity ?? 1).toBe(1);
      // Adjacency: Gamma's edges stay, the Alpha → Alpha edge fades.
      const edges = itemData(chart.model, 'edge');
      expect(hoverOf(edges.getItemGraphicEl(1))).not.toContain(HOVER.blur);
      expect(hoverOf(edges.getItemGraphicEl(0))).toContain(HOVER.blur);
      expect(hoverOf(nodes.getItemGraphicEl(0))).toContain(HOVER.blur);
    } finally {
      chart.dispose();
    }
  });

  /**
   * The PO's capture (recette 2026-12-17): arrows stopped well short of the
   * names. With discs of size 0, ECharts' trim of an arrowed curve searched
   * for a radius of 0 and cut a fifth of the curve. The tip must land where
   * the name starts, short or long name, left or right of the ring.
   */
  it('brings a circular graph arrow to the edge of its target name', () => {
    const names = ['A', 'Nord-Est · Randonnée', 'Sud', 'Capitale · Musée'];
    const ring = names.flatMap((sourceLabel, from) =>
      names.flatMap((targetLabel, to) =>
        from === to
          ? []
          : [
              point(`${from}-${to}`, {
                link: {
                  source: `n${from}`,
                  target: `n${to}`,
                  sourceLabel,
                  targetLabel,
                },
              }),
            ]
      )
    );
    const chart = live(ready('graph', ring));
    const near = 1.5;
    try {
      chart.paint();
      const nodes = itemData(chart.model);
      const edges = itemData(chart.model, 'edge');
      const centreOf = (index: number) => {
        const rect = screenRect(nodes.getItemGraphicEl(index).childAt(0));
        return [rect.x + rect.width / 2, rect.y + rect.height / 2];
      };
      const gapTo = (el: Drawn, [x = 0, y = 0]: number[]) => {
        const [a, b, c, d, e, f] = matrixOf(el);
        const det = a * d - b * c;
        const lx = (d * (x - e) - c * (y - f)) / det;
        const ly = (a * (y - f) - b * (x - e)) / det;
        const rect = el.getBoundingRect();
        return Math.hypot(
          Math.max(rect.x - lx, 0, lx - rect.x - rect.width),
          Math.max(rect.y - ly, 0, ly - rect.y - rect.height)
        );
      };
      ring.forEach((each, index) => {
        const target = Number(each.link?.target.slice(1));
        const centre = centreOf(target);
        const label = nodes
          .getItemGraphicEl(target)
          .childAt(0)
          .getTextContent();
        const arrow = edges.getItemGraphicEl(index).childOfName('toSymbol');
        const box = arrow.getBoundingRect();
        const [a, b, c, d, e, f] = matrixOf(arrow);
        const [x, y] = [box.x + box.width / 2, box.y];
        const [tipX, tipY] = [a * x + c * y + e, b * x + d * y + f];
        expect(
          Math.hypot(tipX - (centre[0] ?? 0), tipY - (centre[1] ?? 0))
        ).toBeLessThan(near);
        expect(gapTo(label, [tipX, tipY])).toBeLessThan(near);
      });
    } finally {
      chart.dispose();
    }
  });

  /**
   * The PO (recette 2026-12-17): a chord says which way each relation goes,
   * on demand. ECharts' chord has no arrow, so ours replays its layout: the
   * guard fails the day an ECharts upgrade moves the ribbons from under them,
   * minimum angles and weightless links included.
   */
  it.each([
    ['weighted, a self-loop among them', links],
    [
      'with arcs under the minimum angle',
      [
        point('big', {
          value: 1000,
          link: {
            source: 'h',
            target: 'k',
            sourceLabel: 'H',
            targetLabel: 'K',
          },
        }),
        ...['a', 'b', 'c', 'd', 'e', 'f'].map((id, index, all) =>
          point(id, {
            value: 1,
            link: {
              source: id,
              target: all[(index + 1) % all.length] ?? 'a',
              sourceLabel: id,
              targetLabel: id,
            },
          })
        ),
      ],
    ],
    ['weightless', links.map(each => ({ ...each, value: 0 }))],
  ])('points a chord arrow at its target, %s', (_, points) => {
    const result = ready('chord', points);
    expect(render(result).option.series).toHaveLength(1);
    const { option, model } = render(result, true, true);
    const [, arrows] = option.series as {
      type: string;
      data: number[][];
      renderItem: (
        params: { dataIndex: number },
        api: object
      ) => { shape: { points: number[][] } };
    }[];
    expect(arrows?.type).toBe('custom');
    type Layout = {
      tStartAngle: number;
      tEndAngle: number;
      cx: number;
      cy: number;
      r0: number;
    };
    const series = model.getSeriesByIndex(0);
    const edges = series.getData('edge') as SeriesData & {
      getItemLayout(index: number): Layout;
    };
    const nodes = series.getData() as SeriesData & {
      getItemLayout(index: number): Layout;
    };
    expect(arrows?.data).toHaveLength(edges.count());
    const centre = nodes.getItemLayout(0);
    arrows?.data.forEach(([angle = 0], index) => {
      const ribbon = edges.getItemLayout(index);
      expect(angle).toBeCloseTo((ribbon.tStartAngle + ribbon.tEndAngle) / 2);
      const [tip = []] = arrows.renderItem(
        { dataIndex: index },
        {
          value: () => angle,
          getWidth: () => SIZE.width,
          getHeight: () => SIZE.height,
        }
      ).shape.points;
      expect(tip[0]).toBeCloseTo(centre.cx + centre.r0 * Math.cos(angle));
      expect(tip[1]).toBeCloseTo(centre.cy + centre.r0 * Math.sin(angle));
    });
  });

  it('lays no arrow out for a chord with nothing to draw', () => {
    expect(chordArrowAngles(0, [])).toEqual([]);
  });

  /**
   * The PO's capture (recette 2026-12-18): hovering a node faded its
   * neighbours' ribbons but left every arrow lit. The arrows are a series of
   * their own; they follow the chord's focus or this fails.
   */
  it('lights only the hovered ribbon or node arrows', async () => {
    const option = chartOption({
      ...inputOf(ready('chord', links)),
      arrows: true,
    });
    if (!option) throw new Error('no option');
    const instance = init(null, undefined, {
      renderer: 'svg',
      ssr: true,
      ...SIZE,
    });
    try {
      instance.setOption({ ...option, animation: false }, true);
      attachChordArrowFocus(
        instance as unknown as Parameters<typeof attachChordArrowFocus>[0],
        () => option
      );
      const zr = instance.getZr() as unknown as Zr;
      zr.flush();
      const model = (instance as unknown as { getModel(): Model }).getModel();
      const chord = model.getSeriesByIndex(0);
      const arrows = model.getSeriesByIndex(1).getData() as SeriesData & {
        getItemGraphicEl(index: number): Drawn;
      };
      const move = (x: number, y: number) =>
        zr.handler.dispatch('mousemove', {
          zrX: x,
          zrY: y,
          stop: () => {},
          preventDefault: () => {},
        });
      /** Points the pointer at the element, then lets the focus land. */
      const hover = async (dataType: 'node' | 'edge', index: number) => {
        const el = (
          chord.getData(dataType) as SeriesData & {
            getItemGraphicEl(index: number): Drawn;
          }
        ).getItemGraphicEl(index);
        const rect = screenRect(el);
        const spot = STEPS.flatMap(across =>
          STEPS.map(down => [
            rect.x + rect.width * across,
            rect.y + rect.height * down,
          ])
        ).find(([x = 0, y = 0]) => owns(el, zr.handler.findHover(x, y).target));
        if (!spot) throw new Error('unreachable ' + dataType);
        move(0, 0);
        move(spot[0] ?? 0, spot[1] ?? 0);
        await Promise.resolve();
        return Array.from(
          { length: arrows.count() },
          (_, at) => arrows.getItemGraphicEl(at).hoverState
        );
      };
      const [NORMAL, BLUR, EMPHASIS] = [0, 1, 2];
      // Edges: n1 to n2, n2 to n3, n3 to itself.
      expect(await hover('edge', 0)).toEqual([EMPHASIS, BLUR, BLUR]);
      expect(await hover('node', 0)).toEqual([EMPHASIS, BLUR, BLUR]);
      expect(await hover('node', 2)).toEqual([BLUR, EMPHASIS, EMPHASIS]);
      move(0, 0);
      await Promise.resolve();
      expect(
        Array.from(
          { length: arrows.count() },
          (_, at) => arrows.getItemGraphicEl(at).hoverState ?? NORMAL
        )
      ).toEqual([NORMAL, NORMAL, NORMAL]);
    } finally {
      instance.dispose();
    }
  });

  it.each(['graph', 'chord'] as const)(
    'opens a %s node from its name, twins apart',
    type => {
      const result = ready(type, links);
      const chart = live(result);
      try {
        const alphas = chart.labels('Alpha');
        expect(alphas).toHaveLength(2);
        const reached = [...alphas, ...chart.labels('Gamma')].map(label => {
          expect(chart.spot(label)?.target?.cursor).toBe('pointer');
          const clicked = chart.click(label);
          expect(clicked?.dataType).toBe('node');
          expect(
            chartEventPointIndex(
              result.points,
              { ...clicked, seriesIndex: 0 },
              type
            )
          ).toBe(-1);
          return clicked?.data;
        });
        expect(reached).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ id: 'n1', name: 'Alpha' }),
            expect.objectContaining({ id: 'n2', name: 'Alpha' }),
            expect.objectContaining({ id: 'n3', name: 'Gamma' }),
          ])
        );
        expect(reached).toHaveLength(3);
      } finally {
        chart.dispose();
      }
    }
  );

  it.each(['graph', 'chord', 'sankey'] as const)(
    'keeps a %s edge clickable to its point',
    type => {
      const result = ready(
        type,
        links.filter(each => each.key !== 'loop')
      );
      const chart = live(result);
      try {
        const edges = itemData(chart.model, 'edge');
        expect(edges.count()).toBe(2);
        [0, 1].forEach(index => {
          const clicked = chart.click(edges.getItemGraphicEl(index));
          expect(clicked?.dataType).toBe('edge');
          expect(
            chartEventPointIndex(result.points, { ...clicked }, type)
          ).toBe(index);
        });
        if (type === 'chord') {
          // The real chord: arcs and ribbons, both drawn.
          const nodes = itemData(chart.model);
          [0, 1, 2].forEach(index =>
            expect(
              area(screenRect(nodes.getItemGraphicEl(index)))
            ).toBeGreaterThan(0)
          );
          expect(area(screenRect(edges.getItemGraphicEl(0)))).toBeGreaterThan(
            0
          );
        }
        if (type === 'sankey') {
          expect(chart.labels('Gamma')).toHaveLength(1);
        }
      } finally {
        chart.dispose();
      }
    }
  );

  it('draws a temporal sankey and leaves its self-loop out', () => {
    const steps = [
      point('s1', {
        value: 4,
        link: {
          arrivalIndex: 2,
          source: 'p1:a',
          target: 'p2:a',
          sourceLabel: 'A · Jan',
          targetLabel: 'A · Feb',
        },
      }),
      point('s2', {
        value: 2,
        link: {
          arrivalIndex: 2,
          source: 'p1:a',
          target: 'p2:b',
          sourceLabel: 'A · Jan',
          targetLabel: 'A · Feb',
        },
      }),
      point('self', {
        value: 1,
        link: {
          source: 'p2:b',
          target: 'p2:b',
          sourceLabel: 'A · Feb',
          targetLabel: 'A · Feb',
        },
      }),
    ];
    const { svg, clicked, model } = render(ready('sankey', steps));
    expect(model.getSeriesByIndex(0).getData('edge').count()).toBe(2);
    expect(count(svg, 'A · Feb')).toBe(2);
    const nodes = model.getSeriesByIndex(0).getData();
    expect(nodes.getRawDataItem(0)).toMatchObject({ depth: 1 });
    expect(nodes.getRawDataItem(1)).toMatchObject({ depth: 2 });
    expect(svg).toContain('4u');
    expect(clicked).toEqual([0, 1, undefined]);
  });

  /** A sankey edge's tooltip printed its nodes' JSON ids (PO report, 2026-12-17). */
  it.each(['sankey', 'graph', 'chord'] as const)(
    'names a %s tooltip, never its ids, and escapes the names',
    type => {
      const from = JSON.stringify(['property', null, 'dfc2d51c']);
      const to = JSON.stringify(['property', null, 'c7399af5']);
      const long = 'Patrimoine '.repeat(20).trim();
      const result = ready(type, [
        point('flow', {
          value: 1234.5,
          link: {
            source: from,
            target: to,
            sourceLabel: '01/12 · <img src=x onerror=alert(1)>',
            targetLabel: long,
          },
        }),
        point('back', {
          value: 2,
          link: {
            source: to,
            target: 'end',
            sourceLabel: long,
            targetLabel: '',
          },
        }),
      ]);
      const { option, model } = render(result);
      const tip = option.tooltip as {
        extraCssText: string;
        formatter: (params: unknown) => string;
      };
      const series = model.getSeriesByIndex(0);
      const edge = tip.formatter({
        dataType: 'edge',
        data: series.getData('edge').getRawDataItem(0),
      });
      expect(edge).toBe(
        `01/12 · &lt;img src=x onerror=alert(1)&gt;<br>→ ${long}<br><b>1234.5u</b>`
      );
      expect(edge).not.toContain('dfc2d51c');
      const node = tip.formatter({
        dataType: 'node',
        data: series.getData().getRawDataItem(1),
      });
      expect(node).toBe(`${long}<br><b>1234.5u</b>`);
      expect(
        tip.formatter({
          dataType: 'edge',
          data: series.getData('edge').getRawDataItem(1),
        })
      ).toContain('→ —<br>');
      expect(tip.extraCssText).toContain('white-space:normal');
      expect(tip.formatter({ dataType: 'edge', data: { pointIndex: 9 } })).toBe(
        ''
      );
    }
  );

  it('nests a treemap on two levels and reads groups as no point', () => {
    const result = ready('treemap', [
      point('a', { label: 'Same', parentLabel: 'North', value: 4 }),
      point('b', { label: 'Lone', value: 2 }),
      point('c', { label: 'Same', parentLabel: 'North', value: 3 }),
      point('d', { label: 'Other', parentLabel: 'South', value: 1 }),
    ]);
    const { option, svg, clicked, model } = render(result);
    expect(option.series).toMatchObject([
      {
        data: [
          { name: 'North', children: [{ pointIndex: 0 }, { pointIndex: 2 }] },
          { name: 'Lone', pointIndex: 1 },
          { name: 'South', children: [{ pointIndex: 3 }] },
        ],
      },
    ]);
    expect(svg).toContain('North');
    expect(count(svg, 'Same')).toBe(2);
    expect(clicked).toEqual([0, 1, 2, 3]);
    const group = model.getSeriesByIndex(0).getData().getRawDataItem(1);
    expect(
      chartEventPointIndex(
        result.points,
        { dataIndex: 1, data: group },
        'treemap'
      )
    ).toBe(-1);
    expect(render(ready('treemap', [point('x'), point('y')])).clicked).toEqual([
      0, 1,
    ]);
  });

  it('reads the older shapes by position and rejects a forged index', () => {
    const points = [point('a'), point('b')];
    expect(
      chartEventPointIndex(
        points,
        { seriesIndex: 0, dataIndex: 1, data: 7 },
        'bar'
      )
    ).toBe(1);
    expect(chartEventPointIndex(points, { dataIndex: 1 }, 'graph')).toBe(-1);
    expect(
      chartEventPointIndex(points, { data: { pointIndex: 9 } }, 'pie')
    ).toBe(-1);
    expect(chartPointTarget(points, 1, 'bar')).toEqual({
      seriesIndex: 0,
      dataIndex: 1,
    });
    expect(render(ready('donut', points)).clicked).toEqual([0, 1]);
  });
});
