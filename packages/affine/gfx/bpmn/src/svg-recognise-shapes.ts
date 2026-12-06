import type { XmlElement } from '@labre/affine-block-surface/interchange';
import {
  svgFrameOf,
  svgIsDrawn,
  svgPathPoints,
  svgTextAnchorOf,
} from '@labre/affine-block-surface/interchange';

/**
 * An SVG sketch read by shape as a BPMN process — the reading an author would
 * make before promoting the shapes by hand, done by the one convention every
 * BPMN sketch follows. Its heuristics statement is `svg-import.ts`'s.
 *
 * Everything here is in the FILE's coordinates, placed exactly as the shared
 * sketch walk would place it (`svgFrameOf`), so the importer can scale the
 * process and the remainder with one factor.
 */

export interface SketchBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type SketchNodeShape = 'event' | 'task' | 'gateway';

export interface DrawnBpmnNode {
  /** A local name this reader mints (`n1`, `n2`…), never the file's id. */
  id: string;
  shape: SketchNodeShape;
  box: SketchBox;
  /** Drawn with a stroke as heavy as BPMN draws an end event. */
  thick: boolean;
  names: string[];
}

export interface DrawnBpmnProcess {
  /** The root's own `<title>`, the pool's name. */
  title?: string;
  /** The pool's frame, when the sketch drew one around its lanes or nodes. */
  pool?: SketchBox;
  /** A pool name written in the pool's header, used when there is no title. */
  poolName?: string;
  lanes: { name: string; box: SketchBox }[];
  nodes: DrawnBpmnNode[];
  /** Consumer first: the end a line starts on, then the end it arrives at. */
  flows: { from: string; to: string }[];
  /**
   * How many circles were both reached and left by a flow, and went back to
   * the sketch with their flows: the pack has no intermediate event (#783).
   */
  throughEvents?: number;
  /** Every node turned into the above; the sketch walk skips them. */
  consumed: Set<XmlElement>;
}

/** How far from a shape's outline a line's end still touches it. */
const REACH = 14;
/** A stroke this short beside a shape is an arrowhead, part of a flow. */
const HEAD = 24;
/** How far beside or under an event or a gateway its name may stand. */
const NAME_REACH = 60;
/** A stroke this wide or wider marks an end event, as BPMN draws it. */
const THICK = 2.5;
/** How far from round an ellipse may be and still be an event. */
const ROUND = 0.2;
/** How far a vertex may sit from a side's middle, in box units. */
const VERTEX = 0.15;
/** A band at least this share of the pool's width is a lane. */
const LANE_SHARE = 0.5;
/** How far in from a lane's or a pool's left edge its name may be written. */
const HEADER_REACH = 40;
/** Slack, in units, for "inside" between two drawn frames. */
const FRAME_SLACK = 2;
/**
 * The most outlines, and the most strokes and texts, a sketch may hold and
 * still be recognised. Each stroke and each text is matched against every
 * node, and each frame against every frame: bounded here, those passes stay
 * under a million steps (`interchange-linear-time.unit.spec.ts`). A hand-drawn
 * process is tens of shapes.
 * ponytail: a cap, not an index; past it the picture is the shared sketch,
 * whole. A grid of node buckets would lift it if a real sketch ever needs it.
 */
const MAX_OUTLINES = 500;
const MAX_MARKS = 2_000;
/** The middles of a box's four sides, where a diamond's vertices are. */
const SIDE_MIDDLES = [
  [0.5, 0],
  [1, 0.5],
  [0.5, 1],
  [0, 0.5],
] as const;

/** A finite number off an attribute, or `undefined`. */
function finite(element: XmlElement, name: string): number | undefined {
  const raw = element.getAttribute(name);
  if (raw === null || raw.trim().length === 0) return undefined;
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) ? value : undefined;
}

/** Every number in a string, in order (`points`). */
function numbers(raw: string): number[] {
  const found = raw.match(/-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
  return found ? found.map(Number).filter(Number.isFinite) : [];
}

/**
 * The stroke width an element is drawn with — its own, or the nearest
 * ancestor's — from the attribute or the `style`, in its own units.
 */
function strokeWidthOf(element: XmlElement): number {
  for (let at: XmlElement | null = element; at; at = at.parentElement) {
    const style = /(?:^|;)\s*stroke-width\s*:\s*([^;]+)/.exec(
      at.getAttribute('style') ?? ''
    );
    const raw = style?.[1] ?? at.getAttribute('stroke-width');
    if (raw === null || raw === undefined) continue;
    const value = Number.parseFloat(raw);
    if (Number.isFinite(value)) return value;
  }
  return 1;
}

/**
 * Whether an element is outlined: its own `stroke`, or the nearest
 * ancestor's, from the `style` or the attribute, is a paint and not `none`.
 * SVG's initial stroke is `none`, so a rect that names none has no outline.
 * ponytail: a stroke set through a `class` and a `<style>` sheet (which the
 * sanitizer keeps and the shared walk skips) is not seen, so a pool outlined
 * that way is read as a background and the pool is drawn around the nodes
 * instead. Upgrade: resolve the computed stroke from the sanitized sheet,
 * once the walk itself reads sheets.
 */
function strokedOf(element: XmlElement): boolean {
  for (let at: XmlElement | null = element; at; at = at.parentElement) {
    // `fill:#fff; stroke: #000` gives `#000`; `stroke-width:2` gives nothing.
    const style = /(?:^|;)\s*stroke\s*:\s*([^;]+)/.exec(
      at.getAttribute('style') ?? ''
    );
    const raw = (style?.[1] ?? at.getAttribute('stroke'))?.trim();
    if (raw === undefined || raw === null || raw === 'inherit') continue;
    return raw !== 'none' && raw !== 'transparent' && strokeWidthOf(at) > 0;
  }
  return false;
}

const centreOf = (box: SketchBox) => ({
  x: box.x + box.w / 2,
  y: box.y + box.h / 2,
});

const holds = (box: SketchBox, x: number, y: number, pad = 0) =>
  x >= box.x - pad &&
  x <= box.x + box.w + pad &&
  y >= box.y - pad &&
  y <= box.y + box.h + pad;

const encloses = (outer: SketchBox, inner: SketchBox) =>
  holds(outer, inner.x, inner.y, FRAME_SLACK) &&
  holds(outer, inner.x + inner.w, inner.y + inner.h, FRAME_SLACK);

/** A `<rect>`'s box, and whether its corners are rounded. */
function rectOf(
  element: XmlElement
): { box: SketchBox; rounded: boolean } | undefined {
  const [x = 0, y = 0] = [finite(element, 'x'), finite(element, 'y')];
  const w = finite(element, 'width');
  const h = finite(element, 'height');
  if (w === undefined || h === undefined || w <= 0 || h <= 0) return undefined;
  const frame = svgFrameOf(element);
  const rounded =
    (finite(element, 'rx') ?? 0) > 0 || (finite(element, 'ry') ?? 0) > 0;
  return {
    box: {
      x: frame.ox + x * frame.s,
      y: frame.oy + y * frame.s,
      w: w * frame.s,
      h: h * frame.s,
    },
    rounded,
  };
}

/** A circle, or an ellipse round enough to be one, as its box. */
function roundOf(element: XmlElement): SketchBox | undefined {
  const cx = finite(element, 'cx') ?? 0;
  const cy = finite(element, 'cy') ?? 0;
  const rx = finite(element, element.localName === 'circle' ? 'r' : 'rx');
  const ry = finite(element, element.localName === 'circle' ? 'r' : 'ry');
  if (rx === undefined || ry === undefined || rx <= 0 || ry <= 0) {
    return undefined;
  }
  if (Math.abs(rx - ry) > ROUND * Math.max(rx, ry)) return undefined;
  const frame = svgFrameOf(element);
  return {
    x: frame.ox + (cx - rx) * frame.s,
    y: frame.oy + (cy - ry) * frame.s,
    w: 2 * rx * frame.s,
    h: 2 * ry * frame.s,
  };
}

/**
 * The smallest and largest of a list, in a loop: a spread into `Math.min` is
 * a RangeError past ~100 000 values, and a path is as long as the file makes
 * it (`interchange-linear-time.unit.spec.ts`, U5).
 */
export function extent(values: readonly number[]): [number, number] {
  let low = Infinity;
  let high = -Infinity;
  for (const value of values) {
    if (value < low) low = value;
    if (value > high) high = value;
  }
  return [low, high];
}

/** A polygon whose four vertices are the middles of its box's sides. */
function diamondOf(element: XmlElement): SketchBox | undefined {
  const flat = numbers(element.getAttribute('points') ?? '');
  if (flat.length !== 8) return undefined;
  const points = [0, 2, 4, 6].map(at => [flat[at], flat[at + 1]]);
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [x0, x1] = extent(xs);
  const [y0, y1] = extent(ys);
  const w = x1 - x0;
  const h = y1 - y0;
  if (w <= 0 || h <= 0) return undefined;
  const near = (a: number, b: number) => Math.abs(a - b) < VERTEX;
  const diamond = SIDE_MIDDLES.every(([mx, my]) =>
    points.some(([x, y]) => near((x - x0) / w, mx) && near((y - y0) / h, my))
  );
  if (!diamond) return undefined;
  const frame = svgFrameOf(element);
  return {
    x: frame.ox + x0 * frame.s,
    y: frame.oy + y0 * frame.s,
    w: w * frame.s,
    h: h * frame.s,
  };
}

/**
 * A stroke's points, in the file's coordinates, one list per subpath — a
 * polygon's too, read as the arrowhead it usually is beside a node.
 */
function strokesOf(element: XmlElement): { x: number; y: number }[][] {
  let raw: number[][][];
  if (element.localName === 'line') {
    const ends = ['x1', 'y1', 'x2', 'y2'].map(name => finite(element, name));
    if (ends.some(value => value === undefined)) return [];
    const [x1, y1, x2, y2] = ends as number[];
    raw = [
      [
        [x1, y1],
        [x2, y2],
      ],
    ];
  } else if (
    element.localName === 'polyline' ||
    element.localName === 'polygon'
  ) {
    const flat = numbers(element.getAttribute('points') ?? '');
    const points: number[][] = [];
    for (let at = 0; at + 1 < flat.length; at += 2) {
      points.push([flat[at], flat[at + 1]]);
    }
    raw = [points];
  } else {
    raw = svgPathPoints(element.getAttribute('d') ?? '');
  }
  const frame = svgFrameOf(element);
  return raw
    .filter(points => points.length > 0)
    .map(points =>
      points.map(([x, y]) => ({
        x: frame.ox + x * frame.s,
        y: frame.oy + y * frame.s,
      }))
    );
}

/** A text's words, one span per line joined by a space. */
function wordsOf(element: XmlElement): string {
  const spans = element.children.filter(child => child.localName === 'tspan');
  const raw =
    spans.length > 0
      ? spans.map(span => span.textContent ?? '').join(' ')
      : (element.textContent ?? '');
  return raw.replace(/\s+/g, ' ').trim();
}

export function recogniseBpmnShapes(
  root: XmlElement
): DrawnBpmnProcess | undefined {
  const consumed = new Set<XmlElement>();
  const consume = (element: XmlElement) => {
    consumed.add(element);
  };
  let nodes: (DrawnBpmnNode & { element: XmlElement })[] = [];
  const mint = () => `n${nodes.length + 1}`;
  const sharp: { element: XmlElement; box: SketchBox }[] = [];

  const allOutlines = root.querySelectorAll('rect, circle, ellipse, polygon');
  const allStrokes = root.querySelectorAll('line, polyline, path, polygon');
  const allTexts = root.querySelectorAll('text');
  if (
    allOutlines.length > MAX_OUTLINES ||
    allStrokes.length + allTexts.length > MAX_MARKS
  ) {
    return undefined;
  }
  // Only what the walk would draw: a marker's circle is not an event.
  const outlines = Array.from(allOutlines).filter(svgIsDrawn);
  const strokes = Array.from(allStrokes).filter(svgIsDrawn);
  const texts = Array.from(allTexts).filter(svgIsDrawn);

  for (const element of outlines) {
    const name = element.localName;
    let shape: SketchNodeShape | undefined;
    let box: SketchBox | undefined;
    if (name === 'rect') {
      const rect = rectOf(element);
      if (!rect) continue;
      if (!rect.rounded) {
        sharp.push({ element, box: rect.box });
        continue;
      }
      [shape, box] = ['task', rect.box];
    } else if (name === 'polygon') {
      box = diamondOf(element);
      shape = 'gateway';
    } else {
      box = roundOf(element);
      shape = 'event';
    }
    if (!box || !shape) continue;
    nodes.push({
      id: mint(),
      shape,
      box,
      thick: strokeWidthOf(element) * svgFrameOf(element).s >= THICK,
      names: [],
      element,
    });
    consumed.add(element);
  }
  if (nodes.length === 0) return undefined;

  /* Flows: a stroke from one node to another, its arrowheads with it. */
  const touched = (x: number, y: number) =>
    nodes
      .filter(node => holds(node.box, x, y, REACH))
      .sort((a, b) => {
        const d = (node: DrawnBpmnNode) => {
          const c = centreOf(node.box);
          return Math.hypot(c.x - x, c.y - y);
        };
        return d(a) - d(b);
      })[0];
  interface Point {
    x: number;
    y: number;
  }
  let flows: {
    from: string;
    to: string;
    /** The strokes drawing it, its arrowheads included once attached. */
    elements: XmlElement[];
    /** Where its strokes start and end, to attach an arrowhead to. */
    ends: Point[];
  }[] = [];
  const flowOf = new Map<string, (typeof flows)[number]>();
  // Each arrowhead, where it is and the nodes it touches: attached below to
  // the flow it points along, so it goes wherever that flow goes.
  const heads: { element: XmlElement; at: Point; touches: DrawnBpmnNode[] }[] =
    [];
  for (const element of strokes) {
    if (consumed.has(element)) continue;
    const points = strokesOf(element).flat();
    const first = points[0];
    const last = points.at(-1);
    if (!first || !last) continue;
    const from = touched(first.x, first.y);
    const to = touched(last.x, last.y);
    if (element.localName !== 'polygon' && from && to && from !== to) {
      const pair = `${from.id}>${to.id}`;
      const flow = flowOf.get(pair);
      if (flow) {
        flow.elements.push(element);
        flow.ends.push(first, last);
      } else {
        const fresh = {
          from: from.id,
          to: to.id,
          elements: [element],
          ends: [first, last],
        };
        flowOf.set(pair, fresh);
        flows.push(fresh);
      }
      consumed.add(element);
      continue;
    }
    const xs = points.map(p => p.x);
    const ys = points.map(p => p.y);
    const [left, right] = extent(xs);
    const [top, bottom] = extent(ys);
    const short = right - left <= HEAD && bottom - top <= HEAD;
    if (short && (from || to)) {
      consumed.add(element);
      heads.push({
        element,
        at: { x: (left + right) / 2, y: (top + bottom) / 2 },
        touches: [from, to].filter(node => node !== undefined),
      });
    }
  }
  // An arrowhead belongs to the flow, among those joining a node it
  // touches, whose stroke ends closest to it: a flow given back to the
  // sketch takes its head with it, whichever node the head is drawn at.
  // One pass per head, no array built: heads × flow ends, both under the
  // stroke cap (`interchange-linear-time.unit.spec.ts`).
  for (const head of heads) {
    let owner: (typeof flows)[number] | undefined;
    let best = Infinity;
    for (const flow of flows) {
      const joins = head.touches.some(
        node => node.id === flow.from || node.id === flow.to
      );
      if (!joins) continue;
      for (const end of flow.ends) {
        const distance = Math.hypot(end.x - head.at.x, end.y - head.at.y);
        if (distance < best) [best, owner] = [distance, flow];
      }
    }
    owner?.elements.push(head.element);
  }

  /*
   * An event both reached and left by a flow is an intermediate event, which
   * the pack does not have (#783): typed a start event, the BPMN rules then
   * flag it. So it goes back to the sketch, with the flows and the arrowheads
   * that touch it, and the importer says so. Adding the kind is a change to
   * the stored format, an ADR first.
   */
  const through = new Set(
    nodes
      .filter(
        node =>
          node.shape === 'event' &&
          flows.some(flow => flow.to === node.id) &&
          flows.some(flow => flow.from === node.id)
      )
      .map(node => node.id)
  );
  if (through.size > 0) {
    for (const node of nodes) {
      if (through.has(node.id)) consumed.delete(node.element);
    }
    for (const flow of flows) {
      if (!through.has(flow.from) && !through.has(flow.to)) continue;
      for (const element of flow.elements) consumed.delete(element);
    }
    flows = flows.filter(
      flow => !through.has(flow.from) && !through.has(flow.to)
    );
    nodes = nodes.filter(node => !through.has(node.id));
    if (nodes.length === 0) return undefined;
  }

  /* Pool and lanes: the sharp frames the process is drawn in. */
  const centres = nodes.map(node => centreOf(node.box));
  // A frame around every node with no outline is the picture's background,
  // filled and never stroked (#783): never the pool, nor a lane. It goes
  // with the process, which paints its own pool: left to the sketch, it
  // would be a filled rectangle stacked over the pool.
  const around = sharp.filter(frame =>
    centres.every(c => holds(frame.box, c.x, c.y))
  );
  const backgrounds = around.filter(frame => !strokedOf(frame.element));
  for (const frame of backgrounds) consume(frame.element);
  const containers = around
    .filter(frame => !backgrounds.includes(frame))
    .sort((a, b) => b.box.w * b.box.h - a.box.w * a.box.h);
  const poolFrame = containers[0];
  let lanes: { element: XmlElement; box: SketchBox }[];
  if (poolFrame) {
    consume(poolFrame.element);
    const inner = sharp.filter(
      frame => frame !== poolFrame && encloses(poolFrame.box, frame.box)
    );
    lanes = inner.filter(
      frame =>
        frame.box.w >= LANE_SHARE * poolFrame.box.w &&
        !inner.some(
          other =>
            other !== frame &&
            other.box.w >= LANE_SHARE * poolFrame.box.w &&
            encloses(frame.box, other.box)
        )
    );
    // The pool's header strip: a frame along its left edge, the pool's
    // height, narrower than a lane.
    for (const frame of inner) {
      if (lanes.includes(frame)) continue;
      const header =
        Math.abs(frame.box.x - poolFrame.box.x) <= FRAME_SLACK &&
        Math.abs(frame.box.h - poolFrame.box.h) <= FRAME_SLACK;
      if (header) consume(frame.element);
    }
  } else {
    // No frame around everything: frames holding nodes, side by side, are
    // lanes when there are two or more of them — the outermost only, as the
    // pool's lanes are, so a group box drawn inside a lane is not a third
    // lane overlapping it (#783). Of two frames drawn on top of each other,
    // the first is kept.
    const holding = sharp.filter(
      frame =>
        !backgrounds.includes(frame) &&
        centres.some(c => holds(frame.box, c.x, c.y))
    );
    const outermost = holding.filter(
      (frame, index) =>
        !holding.some(
          (other, at) =>
            other !== frame &&
            encloses(other.box, frame.box) &&
            (!encloses(frame.box, other.box) || at < index)
        )
    );
    lanes = outermost.length >= 2 ? outermost : [];
  }
  if (lanes.length === 1 && !poolFrame) lanes = [];
  lanes.sort((a, b) => a.box.y - b.box.y);
  for (const lane of lanes) consume(lane.element);

  /* Names: what is written inside a task, under or beside an event or a
     gateway, in a lane's header, in the pool's header. */
  const laneNames = new Map<SketchBox, string>();
  let poolName: string | undefined;
  // Each frame's leftmost node, once: per text, a header test is then O(1)
  // per frame instead of a pass over every node.
  const firstNodeX = new Map<SketchBox, number>(
    [...lanes.map(lane => lane.box), ...(poolFrame ? [poolFrame.box] : [])].map(
      box => [
        box,
        extent(
          nodes.filter(node => encloses(box, node.box)).map(node => node.box.x)
        )[0],
      ]
    )
  );
  for (const element of texts) {
    const span = element.children.find(child => child.localName === 'tspan');
    const ax = finite(element, 'x') ?? (span ? finite(span, 'x') : undefined);
    const ay = finite(element, 'y') ?? (span ? finite(span, 'y') : undefined);
    if (ax === undefined || ay === undefined) continue;
    const words = wordsOf(element);
    if (!words) continue;
    const [x, y] = svgTextAnchorOf(element, ax, ay);

    // A header first: a text near a frame's left edge, left of every node in
    // it, names that frame — before an event beside it could claim it.
    const inHeader = (box: SketchBox) =>
      holds(box, x, y) &&
      x <= box.x + HEADER_REACH &&
      x < (firstNodeX.get(box) ?? Infinity);
    const lane = lanes.find(frame => inHeader(frame.box));
    if (lane && !laneNames.has(lane.box)) {
      laneNames.set(lane.box, words);
      consume(element);
      continue;
    }
    const outsideLanes = !lanes.some(frame => holds(frame.box, x, y));
    if (
      poolFrame &&
      poolName === undefined &&
      outsideLanes &&
      inHeader(poolFrame.box)
    ) {
      poolName = words;
      consume(element);
      continue;
    }

    const task = nodes.find(
      node => node.shape === 'task' && holds(node.box, x, y)
    );
    const named =
      task ??
      nodes
        .filter(node => node.shape !== 'task')
        .filter(
          node =>
            x >= node.box.x - NAME_REACH &&
            x <= node.box.x + node.box.w + NAME_REACH &&
            y >= node.box.y &&
            y <= node.box.y + node.box.h + NAME_REACH
        )
        .sort((a, b) => {
          const d = (node: DrawnBpmnNode) => {
            const c = centreOf(node.box);
            return Math.hypot(c.x - x, c.y - y);
          };
          return d(a) - d(b);
        })[0];
    if (named) {
      named.names.push(words);
      consume(element);
    }
  }

  const title = root.children
    .find(child => child.localName === 'title')
    ?.textContent?.replace(/\s+/g, ' ')
    .trim();

  return {
    ...(title ? { title } : {}),
    ...(poolFrame ? { pool: poolFrame.box } : {}),
    ...(poolName ? { poolName } : {}),
    lanes: lanes.map(lane => ({
      name: laneNames.get(lane.box) ?? '',
      box: lane.box,
    })),
    nodes: nodes.map(({ element: _, ...node }) => node),
    flows: flows.map(({ from, to }) => ({ from, to })),
    ...(through.size > 0 ? { throughEvents: through.size } : {}),
    consumed,
  };
}
