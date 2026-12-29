import type {
  InterchangeImportContext,
  InterchangeImportResult,
  InterchangeNote,
  SerializedElementProps,
} from '@labre/affine-block-surface';
import {
  sanitizeSvg,
  sketchSanitizedSvg,
  sketchSvgTree,
  SvgSketchNotebook,
} from '@labre/affine-block-surface/interchange';
import type { BpmnNodeKind } from '@labre/affine-model';
import { fillPlaceholders } from '@labre/affine-shared/headless';

import { NODE_SIZE, POOL_BAND_WIDTH } from './consts.js';
import { BPMN_FORMAT_ID, BPMN_NS, escapeAttr } from './export.js';
import { importBpmnXml } from './import.js';
import { BPMN_SVG_IMPORT_REMARKS } from './svg-remarks.js';
import {
  type DrawnBpmnNode,
  type DrawnBpmnProcess,
  extent,
  recogniseBpmnShapes,
  type SketchBox,
} from './svg-recognise-shapes.js';

/**
 * **A BPMN sketch, read as the process it is a picture of** — the second
 * recogniser beside Wardley's (ADR 0032, amendment of 2026-12-04).
 *
 * ## The heuristics statement, and its known failure modes
 *
 * _ADR 0012's open question 2, answered for BPMN beside the parser that makes
 * the guesses. What reaches the shared sketch walk is covered by that walk's
 * own statement (`blocks/surface/src/extensions/svg-sketch.ts`); this one
 * covers what is CLAIMED before it._
 *
 * **What it guesses, and from what.** The one convention every BPMN sketch
 * follows, on the sanitised tree, by shape alone — no producer marker, no word:
 * a rounded rectangle is a task, named by the text inside it; a circle (or an
 * ellipse round to within a fifth) is an event — an END event when it is drawn
 * with a heavy stroke or when lines only arrive at it, a START event otherwise,
 * and NEITHER when lines both arrive at it and leave it: that is an
 * intermediate event the pack does not have, so it stays a sketch with its
 * flows and the report says so (#783); a polygon whose four vertices are the
 * middles of its box's sides is an exclusive gateway; a text under or beside an
 * event or a gateway is its name; a line, polyline or path from one of those to
 * another is a sequence flow, in the direction it was drawn, and a short stroke
 * or a small polygon touching a node is its arrowhead. The largest sharp,
 * STROKED rectangle around every node is the POOL (a filled background with no
 * outline never is: it is consumed, the pool painting its own, #783), and the
 * outermost sharp bands inside it, at least half its width, are its LANES, top
 * to bottom, each named by the text in its header (left of its nodes); with no
 * frame around everything, two or more outermost sharp bands holding nodes are
 * lanes and the pool is drawn around them. The lanes are laid end to end over
 * the pool's whole height, as the pool paints them, and a node belongs to the
 * lane its centre is in, else the nearest. The pool is named after the SVG's
 * own `<title>`, else after a text in its header; with neither it arrives
 * unnamed and the report says so.
 *
 * **At the pack's sizes.** Every node takes its kind's {@link NODE_SIZE},
 * centred where the sketch centres it; the whole sketch is scaled by the one
 * factor that grows its smallest-drawn node to that size (four at most, one at
 * least), so the process keeps its layout and nothing overlaps that did not.
 * The recognised process is handed to the `.bpmn` reader as BPMN 2.0 XML with
 * its diagram, so a sketch and a `.bpmn` file become the same elements —
 * labels, lanes and pool included.
 *
 * **Where it is known to be wrong.** No intermediate or boundary event, no
 * trigger (message, timer…), no other gateway or activity kind, no message
 * flow, no data object and no second pool: what the convention cannot tell
 * apart is not guessed. A double circle is two events. A curved flow is read
 * from its two ends. A name is what the sketch wrote, joined line by line;
 * a text near two nodes goes to the closest. A rounded rectangle that was a
 * comment is a task. A `matrix(…)` transform is ignored, as the shared walk
 * ignores it: an SVG exported by bpmn.io, which places every shape that
 * way, is not a sketch this reads well. A picture with more than 500 outlines, or 2 000 strokes
 * and texts, is not recognised at all: it is the shared sketch, whole.
 *
 * **Everything else is the sketch's.** What the recogniser did not consume is
 * read by the shared walk exactly as before, scaled by the same factor, in the
 * SAME result: one import, one undo step. The report counts it in one
 * `warning`. A picture with no node at all is the shared sketch, byte for
 * byte.
 *
 * ## Still the visual tier
 *
 * No `interchange` payload on any element, `carried` and `quarantined` always
 * `0`, no round-trip promised (ADR 0012 P2, which ADR 0032 §1 keeps). The
 * identities the `.bpmn` reader gives become provisional local ids the
 * materializer replaces with nanoids, and the payload is dropped.
 *
 * ## Ids are ids
 *
 * Every id in the generated process is minted here (`n1`, `f1`, `lane1`);
 * nothing of the file's `id`s is read. A name is the text the sanitised tree
 * holds, escaped into the XML; nothing is evaluated.
 *
 * Pure, like every reader (P3): exported from the package index and its
 * `./interchange` entry, so labre-mcp calls the same function the command
 * does.
 */

const SOURCE_VERSION = 'SVG (recognised by shape)';
/** The most a sketch is scaled up to give its nodes the pack's sizes. */
const MAX_SCALE = 4;
/** Room between the drawn nodes and a pool this reader draws around them. */
const POOL_PADDING = 40;

const KIND_OF_SHAPE: Record<
  DrawnBpmnNode['shape'],
  (node: DrawnBpmnNode, flows: DrawnBpmnProcess['flows']) => BpmnNodeKind
> = {
  task: () => 'task',
  gateway: () => 'gatewayExclusive',
  event: (node, flows) => {
    const arrives = flows.some(flow => flow.to === node.id);
    const leaves = flows.some(flow => flow.from === node.id);
    return node.thick || (arrives && !leaves) ? 'endEvent' : 'startEvent';
  },
};

const XML_OF_KIND: Partial<Record<BpmnNodeKind, string>> = {
  task: 'task',
  gatewayExclusive: 'exclusiveGateway',
  startEvent: 'startEvent',
  endEvent: 'endEvent',
};

/** A coordinate to a tenth of a unit, as the `.bpmn` writer rounds one. */
const tenth = (value: number) => Math.round(value * 10) / 10;

const bounds = (box: SketchBox) =>
  `<dc:Bounds x="${tenth(box.x)}" y="${tenth(box.y)}" width="${tenth(box.w)}" height="${tenth(box.h)}"/>`;

const scaled = (box: SketchBox, s: number): SketchBox => ({
  x: box.x * s,
  y: box.y * s,
  w: box.w * s,
  h: box.h * s,
});

export function importBpmnSvg(
  source: string,
  context: InterchangeImportContext = {}
): InterchangeImportResult {
  const notebook = new SvgSketchNotebook();
  const root = sanitizeSvg(source, notebook);
  const drawn = recogniseBpmnShapes(root);
  // Not one node: the shared sketch, byte for byte.
  if (!drawn) return sketchSanitizedSvg(root, notebook);

  const kinds = new Map(
    drawn.nodes.map(node => [
      node.id,
      KIND_OF_SHAPE[node.shape](node, drawn.flows),
    ])
  );
  const [, grow] = extent(
    drawn.nodes.map(node => {
      const size = NODE_SIZE[kinds.get(node.id) ?? 'task'];
      return Math.max(size.w / node.box.w, size.h / node.box.h);
    })
  );
  const scale = Math.min(MAX_SCALE, Math.max(1, grow));

  const nodeBoxes = new Map(
    drawn.nodes.map(node => {
      const size = NODE_SIZE[kinds.get(node.id) ?? 'task'];
      const cx = (node.box.x + node.box.w / 2) * scale;
      const cy = (node.box.y + node.box.h / 2) * scale;
      return [
        node.id,
        { x: cx - size.w / 2, y: cy - size.h / 2, w: size.w, h: size.h },
      ];
    })
  );
  const drawnLanes = drawn.lanes.map(lane => ({
    ...lane,
    box: scaled(lane.box, scale),
  }));
  const pool = drawn.pool
    ? scaled(drawn.pool, scale)
    : poolAround([...nodeBoxes.values(), ...drawnLanes.map(lane => lane.box)]);
  const lanes = tiled(drawnLanes, pool);

  // The caller's name (the file's) only when the drawing names nothing.
  const poolName = drawn.title ?? drawn.poolName ?? context.name;
  const xml = processXml(drawn, kinds, nodeBoxes, lanes, pool, poolName);
  const read = importBpmnXml(xml);
  const native = asPicture(read.elements);

  const notes: InterchangeNote[] = [...read.report.notes];
  if (drawn.throughEvents) {
    notes.push({
      kind: 'warning',
      message: fillPlaceholders(BPMN_SVG_IMPORT_REMARKS.throughEvents[1], {
        count: drawn.throughEvents,
      }),
      messageKey: BPMN_SVG_IMPORT_REMARKS.throughEvents[0],
      messageParams: { count: drawn.throughEvents },
    });
  }
  if (!poolName) {
    notes.push({
      kind: 'warning',
      element: 'participant',
      message: BPMN_SVG_IMPORT_REMARKS.untitled[1],
      messageKey: BPMN_SVG_IMPORT_REMARKS.untitled[0],
    });
  }

  const sketch = sketchSvgTree(root, notebook, {
    skip: drawn.consumed,
    place: { s: scale, ox: 0, oy: 0 },
  });
  if (sketch.length > 0) {
    notes.push({
      kind: 'warning',
      message: fillPlaceholders(BPMN_SVG_IMPORT_REMARKS.sketchedRemainder[1], {
        count: sketch.length,
      }),
      messageKey: BPMN_SVG_IMPORT_REMARKS.sketchedRemainder[0],
      messageParams: { count: sketch.length },
    });
  }

  const elements = [...native, ...sketch];
  return {
    elements,
    report: {
      mapped: read.report.mapped + sketch.length,
      carried: 0,
      quarantined: 0,
      notes: [...notes, ...notebook.notes],
      sourceVersion: SOURCE_VERSION,
    },
  };
}

/** A frame around what was drawn, its name band on the left (D6's shape). */
function poolAround(boxes: SketchBox[]): SketchBox {
  const left = extent(boxes.map(box => box.x))[0] - POOL_PADDING;
  const top = extent(boxes.map(box => box.y))[0] - POOL_PADDING;
  const right = extent(boxes.map(box => box.x + box.w))[1] + POOL_PADDING;
  const bottom = extent(boxes.map(box => box.y + box.h))[1] + POOL_PADDING;
  return {
    x: left - POOL_BAND_WIDTH,
    y: top,
    w: right - left + POOL_BAND_WIDTH,
    h: bottom - top,
  };
}

/**
 * The lanes as the pool will paint them: end to end, the first from the
 * pool's top, the last to its bottom, two neighbours meeting halfway across
 * whatever gap or overlap the sketch drew between them. A Labre pool reads
 * its lanes as WEIGHTS over its whole height (the `.bpmn` reader's
 * `laneGap`), so lanes that left part of the pool uncovered would come back
 * with every boundary shifted, and a node drawn near one in the neighbouring
 * lane (#783).
 */
function tiled(
  lanes: { name: string; box: SketchBox }[],
  pool: SketchBox
): { name: string; box: SketchBox }[] {
  return lanes.map((lane, index) => {
    const above = lanes[index - 1];
    const below = lanes[index + 1];
    const top = above ? (above.box.y + above.box.h + lane.box.y) / 2 : pool.y;
    const bottom = below
      ? (lane.box.y + lane.box.h + below.box.y) / 2
      : pool.y + pool.h;
    return { ...lane, box: { ...lane.box, y: top, h: bottom - top } };
  });
}

/** The recognised process as BPMN 2.0 XML with its diagram, ids all minted. */
function processXml(
  drawn: DrawnBpmnProcess,
  kinds: Map<string, BpmnNodeKind>,
  nodeBoxes: Map<string, SketchBox>,
  lanes: { name: string; box: SketchBox }[],
  pool: SketchBox,
  poolName: string | undefined
): string {
  const named = (name: string) => (name ? ` name="${escapeAttr(name)}"` : '');
  // The lane a node's centre is in, else the nearest one: the lanes tile the
  // pool, so only a node drawn past its top or bottom is in none (#783).
  const laneOf = (id: string) => {
    const box = nodeBoxes.get(id);
    if (!box || lanes.length === 0) return -1;
    const cy = box.y + box.h / 2;
    const away = (lane: SketchBox) =>
      Math.max(0, lane.y - cy, cy - (lane.y + lane.h));
    return lanes.reduce(
      (best, lane, index) =>
        away(lane.box) < away(lanes[best].box) ? index : best,
      0
    );
  };
  const refs = lanes.map(() => '');
  for (const node of drawn.nodes) {
    const index = laneOf(node.id);
    if (index >= 0) refs[index] += `<flowNodeRef>${node.id}</flowNodeRef>`;
  }
  const laneSet =
    lanes.length > 0
      ? `<laneSet id="lanes">${lanes
          .map(
            (lane, index) =>
              `<lane id="lane${index + 1}"${named(lane.name)}>${refs[index]}</lane>`
          )
          .join('')}</laneSet>`
      : '';
  const flowNodes = drawn.nodes
    .map(node => {
      const tag = XML_OF_KIND[kinds.get(node.id) ?? 'task'] ?? 'task';
      return `<${tag} id="${node.id}"${named(node.names.join(' '))}/>`;
    })
    .join('');
  const flows = drawn.flows
    .map(
      (flow, index) =>
        `<sequenceFlow id="f${index + 1}" sourceRef="${flow.from}" targetRef="${flow.to}"/>`
    )
    .join('');
  const shapes = [
    `<bpmndi:BPMNShape id="pool_di" bpmnElement="pool" isHorizontal="true">${bounds(pool)}</bpmndi:BPMNShape>`,
    ...lanes.map(
      (lane, index) =>
        `<bpmndi:BPMNShape id="lane${index + 1}_di" bpmnElement="lane${index + 1}" isHorizontal="true">${bounds(lane.box)}</bpmndi:BPMNShape>`
    ),
    ...drawn.nodes.map(node => {
      const box = nodeBoxes.get(node.id);
      return box
        ? `<bpmndi:BPMNShape id="${node.id}_di" bpmnElement="${node.id}">${bounds(box)}</bpmndi:BPMNShape>`
        : '';
    }),
  ].join('');
  return (
    `<definitions xmlns="${BPMN_NS.model}" xmlns:bpmndi="${BPMN_NS.bpmndi}" xmlns:dc="${BPMN_NS.dc}" id="sketch">` +
    `<collaboration id="collaboration"><participant id="pool"${named(poolName ?? '')} processRef="process"/></collaboration>` +
    `<process id="process">${laneSet}${flowNodes}${flows}</process>` +
    `<bpmndi:BPMNDiagram id="diagram"><bpmndi:BPMNPlane id="plane" bpmnElement="collaboration">${shapes}</bpmndi:BPMNPlane></bpmndi:BPMNDiagram>` +
    `</definitions>`
  );
}

/**
 * The `.bpmn` reader's elements as a picture's: the payload dropped (the
 * visual tier writes none), and the identity it carried turned into a
 * provisional local id the materializer wires connectors with and then
 * replaces. An element the reader already named locally (a node wearing a
 * gravitating label, which its group points at) keeps that name, and the
 * connectors that named it by its source id are pointed at it instead.
 */
function asPicture(
  elements: readonly SerializedElementProps[]
): SerializedElementProps[] {
  const sourceIdOf = (props: SerializedElementProps) => {
    const carried = props.interchange as
      | Record<string, { id?: unknown }>
      | undefined;
    const id = carried?.[BPMN_FORMAT_ID]?.id;
    return typeof id === 'string' ? id : undefined;
  };
  const localOf = new Map<string, string>();
  for (const props of elements) {
    const sourceId = sourceIdOf(props);
    if (sourceId === undefined) continue;
    localOf.set(sourceId, typeof props.id === 'string' ? props.id : sourceId);
  }
  const end = (value: unknown) => {
    const at = value as { id?: unknown } | undefined;
    if (!at || typeof at.id !== 'string') return value;
    const local = localOf.get(at.id);
    return local ? { ...at, id: local } : value;
  };
  return elements.map(props => {
    const sourceId = sourceIdOf(props);
    const rest: SerializedElementProps = { ...props };
    delete rest.interchange;
    if (sourceId !== undefined && typeof rest.id !== 'string') {
      rest.id = sourceId;
    }
    if (rest.type === 'connector') {
      rest.source = end(rest.source);
      rest.target = end(rest.target);
    }
    return rest;
  });
}
