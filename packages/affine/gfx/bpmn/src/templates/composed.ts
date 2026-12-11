import {
  makeTemplateSnapshot,
  type SurfaceElementsJSON,
  surfaceText,
  surfaceYMap,
  type Template,
  type TemplateCategory,
} from '@labre/affine-gfx-template/catalogue';
import type { BpmnNodeKind } from '@labre/affine-model';
import {
  ConnectorMode,
  PointStyle,
  StrokeStyle,
} from '@labre/affine-model/headless';
import {
  type ChromeWording,
  translateKey,
} from '@labre/affine-shared/headless';
import type { BlockStdScope } from '@labre/std';

import {
  EVENT_END,
  EVENT_START,
  MESSAGE_STROKE,
  MESSAGE_WIDTH,
  NEUTRAL_STROKE,
  NODE_SIZE,
  POOL_BAND_FILL,
  POOL_FRAME_COLOR,
  SEQUENCE_STROKE,
  SEQUENCE_WIDTH,
} from '../consts.js';
import {
  bpmnLabelBoxFor,
  bpmnLabelProps,
  bpmnNodeProps,
  bpmnPoolProps,
} from '../presets.js';
import { BPMN_ROLE } from '../roles.js';

/**
 * BPMN's two worked scenes — a simple process, a message exchange — with no
 * editor behind them (ADR 0045, amendment of 2026-12-11 on composed
 * templates).
 *
 * The panel's `bpmnTemplateCategory` (`./index.ts`) lists these very
 * objects beside the cards derived from the toolbar; a host with no editor
 * reads them through {@link bpmnComposedTemplateCategory}, on
 * `@labre/affine-gfx-bpmn/interchange`. Editor-free on purpose: no command,
 * no Lit, no `std` beyond the type `localize` receives.
 */

/**
 * The seeds the two worked scenes write — declared once so the scene builder
 * and the manifest ({@link ../translations.ts}) read the very same fallback,
 * never a restated literal. `com.labre.bpmn.example.<scene>.<slug>`, per
 * `docs/adr/0023`.
 */
export const SIMPLE_PROCESS_SEED = {
  poolName: {
    key: 'com.labre.bpmn.example.simple-process.pool-name',
    fallback: 'Process',
  },
  submitRequest: {
    key: 'com.labre.bpmn.example.simple-process.submit-request',
    fallback: 'Submit request',
  },
  fulfil: {
    key: 'com.labre.bpmn.example.simple-process.fulfil',
    fallback: 'Fulfil',
  },
  reject: {
    key: 'com.labre.bpmn.example.simple-process.reject',
    fallback: 'Reject',
  },
  // The three names the scene's events and gateway carry since they gravitate
  // (R38): a worked example names its punctual symbols the way BPMN practice
  // does — a state for an event, a question for a gateway — rather than
  // repeating the artefact's kind under it.
  requestReceived: {
    key: 'com.labre.bpmn.example.simple-process.request-received',
    fallback: 'Request received',
  },
  approved: {
    key: 'com.labre.bpmn.example.simple-process.approved',
    fallback: 'Approved?',
  },
  requestHandled: {
    key: 'com.labre.bpmn.example.simple-process.request-handled',
    fallback: 'Request handled',
  },
} as const;

/**
 * The two worked scenes' own tile names (the free-standing "Sequence flow"
 * swatch's is `./index.ts`'s) — a `nameKey` per hand-composed card, since
 * none of them derives from a command (`Template.nameKey`; `resolveTemplateName` checks it
 * BEFORE `commandId`). `com.labre.bpmn.template.<slug>`, distinct from the
 * `com.labre.bpmn.example.<scene>.*` seeds the two scenes WRITE — a tile name
 * is chrome (re-rendered every time the panel opens), a seed is content
 * (translated once, at insertion).
 */
export const BPMN_TEMPLATE_NAME_SIMPLE_PROCESS: ChromeWording = [
  'com.labre.bpmn.template.simple-process',
  'Simple process',
];
export const BPMN_TEMPLATE_NAME_MESSAGE_EXCHANGE: ChromeWording = [
  'com.labre.bpmn.template.message-exchange',
  'Message exchange',
];

export const MESSAGE_EXCHANGE_SEED = {
  customer: {
    key: 'com.labre.bpmn.example.message-exchange.customer',
    fallback: 'Customer',
  },
  supplier: {
    key: 'com.labre.bpmn.example.message-exchange.supplier',
    fallback: 'Supplier',
  },
  placeOrder: {
    key: 'com.labre.bpmn.example.message-exchange.place-order',
    fallback: 'Place order',
  },
  confirmOrder: {
    key: 'com.labre.bpmn.example.message-exchange.confirm-order',
    fallback: 'Confirm order',
  },
  // The customer's two events, named since they gravitate (R38).
  orderNeeded: {
    key: 'com.labre.bpmn.example.message-exchange.order-needed',
    fallback: 'Order needed',
  },
  orderPlaced: {
    key: 'com.labre.bpmn.example.message-exchange.order-placed',
    fallback: 'Order placed',
  },
} as const;

/**
 * One seed's resolved text — the host's catalogue when `std` is a real
 * inserting editor, the English fallback when building the module's own
 * `content` (no editor exists yet at that point).
 */
function seedText(
  std: BlockStdScope | undefined,
  def: { key: string; fallback: string }
): string {
  return std ? translateKey(std, def.key, def.fallback) : def.fallback;
}
/**
 * A scene node, from the same description the toolbox draws from.
 *
 * The scene owns the BOX and the words and nothing else — every visual prop
 * comes from {@link bpmnNodeProps}. Undefined keys are dropped because that is
 * what `surface.addElement` stores, so a scene artefact stays comparable with a
 * derived one.
 */
function node(kind: BpmnNodeKind, x: number, y: number, text?: string) {
  const { w, h } = NODE_SIZE[kind];
  return defined({
    ...bpmnNodeProps(kind, { xywh: `[${x},${y},${w},${h}]` }),
    // A snapshot carries a serialized `Y.Text`, never a bare string.
    ...(text === undefined ? {} : { text: surfaceText(text) }),
  });
}

/**
 * A scene node whose name GRAVITATES (R38, `bpmnLabelMode`): the symbol with no
 * inner text, its label centred under it, and the native group that binds the
 * two — the three elements `createBpmnNode` draws for the same kind, and the
 * pattern Wardley's shipped maps use (`pair()` in `gfx/wardley`).
 *
 * Spread into a scene: `<id>` is the symbol, so connectors keep binding to it,
 * `<id>Label` its name and `<id>Group` the pair.
 */
function named(
  id: string,
  kind: BpmnNodeKind,
  x: number,
  y: number,
  text: string
): SurfaceElementsJSON {
  const { w, h } = NODE_SIZE[kind];
  const at = bpmnLabelBoxFor(kind, x + w / 2, y + h / 2);
  const label = `${id}Label`;
  return {
    [id]: node(kind, x, y),
    // A snapshot carries a serialized `Y.Text`, where `addElement` takes a
    // plain string.
    [label]: { ...bpmnLabelProps(text, at.x, at.y), text: surfaceText(text) },
    [`${id}Group`]: {
      type: 'group',
      children: surfaceYMap({ [id]: true, [label]: true }),
    },
  };
}

/** A scene participant, from the same description the toolbox draws from. */
const pool = (x: number, y: number, w: number, h: number, name: string) =>
  defined(bpmnPoolProps({ xywh: `[${x},${y},${w},${h}]`, name }));

/** Drop the keys a preset left undefined — what `addElement` would store. */
function defined(props: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(props).filter(([, value]) => value !== undefined)
  );
}

/** A sequence-flow connector; ids are remapped on insert. */
function seq(source: string, target: string) {
  return {
    type: 'connector',
    // Both ends are BOUND, so this arrow relates two named things and its
    // direction is a claim the template makes: source first, target next
    // (`docs/adr/0010`).
    role: BPMN_ROLE.sequenceFlow,
    mode: ConnectorMode.Orthogonal,
    stroke: SEQUENCE_STROKE,
    strokeWidth: SEQUENCE_WIDTH,
    strokeStyle: StrokeStyle.Solid,
    frontEndpointStyle: PointStyle.None,
    rearEndpointStyle: PointStyle.Triangle,
    source: { id: source, position: [0.5, 0.5] },
    target: { id: target, position: [0.5, 0.5] },
  };
}

/**
 * A message-flow connector; ids are remapped on insert.
 *
 * The same shape as {@link seq} and the same claim — both ends are BOUND, so
 * the arrow relates two named things — but a different sentence: "sends a
 * message to", from the participant that sends to the one that receives
 * (`docs/adr/0010`). Its style is the one `activateBpmnMessageFlow` arms the
 * connector tool with, so a message flow dropped from this card and one drawn
 * by hand are indistinguishable in the document.
 */
function msg(source: string, target: string) {
  return {
    type: 'connector',
    role: BPMN_ROLE.messageFlow,
    mode: ConnectorMode.Orthogonal,
    stroke: MESSAGE_STROKE,
    strokeWidth: MESSAGE_WIDTH,
    strokeStyle: StrokeStyle.Dash,
    frontEndpointStyle: PointStyle.Circle,
    rearEndpointStyle: PointStyle.Arrow,
    source: { id: source, position: [0.5, 0.5] },
    target: { id: target, position: [0.5, 0.5] },
  };
}

/** The 135×80 frame every card preview of the BPMN tab is drawn in. */
export const A =
  'width="100%" height="100%" viewBox="0 0 135 80" xmlns="http://www.w3.org/2000/svg"';

/**
 * A hand-composed card — what is left once the artefacts are derived.
 *
 * `build` takes the OPTIONAL inserting editor: called with none, at module
 * load, for the English `content`; called again with the real `std` as
 * {@link Template.localize}, so the two builds read the very same layout and
 * differ only in the words a seed resolves to (`docs/adr/0023`).
 */
export const scene = (
  name: string,
  preview: string,
  build: (std?: BlockStdScope) => SurfaceElementsJSON,
  nameKey?: string
): Template => ({
  name,
  type: 'template',
  preview,
  nameKey,
  content: makeTemplateSnapshot(build(), name),
  localize: std => makeTemplateSnapshot(build(std), name),
});

/**
 * Start, a task, an exclusive split into two tasks, and the end they both reach.
 *
 * Laid out for the 180×108 activity (R38) on one horizontal axis at y = 160:
 * the two branches sit 40 units apart with 32 units of margin to the pool's
 * edges, and every symbol's gravitating label lands inside the pool as well —
 * `bpmnPoolOf` judges whole containment, and a name hanging out of its
 * participant would read as belonging to no one.
 */
function process(std?: BlockStdScope): SurfaceElementsJSON {
  return {
    pool: pool(0, 0, 840, 320, seedText(std, SIMPLE_PROCESS_SEED.poolName)),
    ...named(
      'start',
      'startEvent',
      72,
      132,
      seedText(std, SIMPLE_PROCESS_SEED.requestReceived)
    ),
    task1: node(
      'task',
      168,
      106,
      seedText(std, SIMPLE_PROCESS_SEED.submitRequest)
    ),
    ...named(
      'gw',
      'gatewayExclusive',
      388,
      124,
      seedText(std, SIMPLE_PROCESS_SEED.approved)
    ),
    task2: node('task', 500, 32, seedText(std, SIMPLE_PROCESS_SEED.fulfil)),
    task3: node('task', 500, 180, seedText(std, SIMPLE_PROCESS_SEED.reject)),
    ...named(
      'end',
      'endEvent',
      720,
      132,
      seedText(std, SIMPLE_PROCESS_SEED.requestHandled)
    ),
    c1: seq('start', 'task1'),
    c2: seq('task1', 'gw'),
    c3: seq('gw', 'task2'),
    c4: seq('gw', 'task3'),
    c5: seq('task2', 'end'),
    c6: seq('task3', 'end'),
  };
}

/**
 * Two participants, and the one arrow that is allowed to cross between them.
 *
 * The card exists because the message flow is the piece of BPMN people get
 * wrong first: a sequence flow may never leave its pool, and the thing that
 * does leave is a different statement with a different line. Laying the two
 * pools out one above the other and drawing both flows once is the shortest
 * way to show that — the solid arrow stays home, the dashed one crosses.
 *
 * Stacked vertically with a 40-unit gutter, so the message flow is a straight
 * orthogonal drop between two tasks that already line up. Each 200-high pool
 * centres its 108-high activity (R38), and the customer's two events keep
 * their gravitating names inside the pool.
 *
 * ## The end event, which is not decoration
 *
 * The customer pool shipped with a start event and no end, which is a verbatim
 * violation of BPMN 2.0.2 p.246 and of `bpmn.pool-start-without-end` — a
 * `warning` the moment anybody switched the card to the descriptive profile.
 * Factory content teaching the mistake the rule pack reports is the worst
 * possible first BPMN diagram, and nothing in the repository compared the two
 * until this slice ran the rules over the shipped cards. The customer's process
 * now closes where it should: order placed, then done.
 */
function messageExchange(std?: BlockStdScope): SurfaceElementsJSON {
  return {
    customer: pool(
      0,
      0,
      640,
      200,
      seedText(std, MESSAGE_EXCHANGE_SEED.customer)
    ),
    supplier: pool(
      0,
      240,
      640,
      200,
      seedText(std, MESSAGE_EXCHANGE_SEED.supplier)
    ),
    ...named(
      'start',
      'startEvent',
      72,
      72,
      seedText(std, MESSAGE_EXCHANGE_SEED.orderNeeded)
    ),
    ask: node(
      'taskUser',
      168,
      46,
      seedText(std, MESSAGE_EXCHANGE_SEED.placeOrder)
    ),
    ...named(
      'done',
      'endEvent',
      388,
      72,
      seedText(std, MESSAGE_EXCHANGE_SEED.orderPlaced)
    ),
    answer: node(
      'taskService',
      168,
      286,
      seedText(std, MESSAGE_EXCHANGE_SEED.confirmOrder)
    ),
    // Inside the first participant: what happens, and in what order.
    inside: seq('start', 'ask'),
    closes: seq('ask', 'done'),
    // Across the two: who told whom.
    across: msg('ask', 'answer'),
  };
}
export const bpmnSimpleProcessTemplate: Template = scene(
  'Simple process',
  `<svg ${A} fill="none"><circle cx="16" cy="40" r="8" stroke="${EVENT_START}" stroke-width="2"/><rect x="34" y="31" width="26" height="18" rx="3" stroke="${NEUTRAL_STROKE}" stroke-width="1.6"/><path d="M78 31 L88 40 L78 49 L68 40 Z" stroke="${NEUTRAL_STROKE}" stroke-width="1.4"/><path d="M73 37 L83 43 M83 37 L73 43" stroke="${NEUTRAL_STROKE}" stroke-width="1.2"/><circle cx="118" cy="40" r="8" stroke="${EVENT_END}" stroke-width="3"/><path d="M24 40 H34 M60 40 H68 M88 40 H110" stroke="${SEQUENCE_STROKE}" stroke-width="1.2"/></svg>`,
  process,
  BPMN_TEMPLATE_NAME_SIMPLE_PROCESS[0]
);

// Two participants stacked, and the dashed line between them is the whole
// point of the card: a message flow is the one arrow that crosses a pool.
// Its source terminator is a FILLED disc, matching what `renderCircle`
// actually paints rather than the hollow ring the norm asks for — a preview
// has one job, which is to look like what lands on the board.
export const bpmnMessageExchangeTemplate: Template = scene(
  'Message exchange',
  `<svg ${A} fill="none"><rect x="14" y="8" width="107" height="27" rx="3" stroke="${POOL_FRAME_COLOR}" stroke-width="1.6"/><rect x="14" y="8" width="11" height="27" fill="${POOL_BAND_FILL}"/><path d="M25 8 V35" stroke="${POOL_FRAME_COLOR}" stroke-width="1.4"/><rect x="14" y="45" width="107" height="27" rx="3" stroke="${POOL_FRAME_COLOR}" stroke-width="1.6"/><rect x="14" y="45" width="11" height="27" fill="${POOL_BAND_FILL}"/><path d="M25 45 V72" stroke="${POOL_FRAME_COLOR}" stroke-width="1.4"/><circle cx="33" cy="21.5" r="4.5" stroke="${EVENT_START}" stroke-width="1.6"/><rect x="46" y="14" width="26" height="15" rx="3" stroke="${NEUTRAL_STROKE}" stroke-width="1.6"/><circle cx="88" cy="21.5" r="4.5" stroke="${EVENT_END}" stroke-width="2.6"/><rect x="46" y="51" width="26" height="15" rx="3" stroke="${NEUTRAL_STROKE}" stroke-width="1.6"/><path d="M41 21.5 H46 M72 21.5 H83" stroke="${SEQUENCE_STROKE}" stroke-width="1.4"/><circle cx="59" cy="31.5" r="2.2" fill="${MESSAGE_STROKE}"/><path d="M59 34 V48" stroke="${MESSAGE_STROKE}" stroke-width="1.4" stroke-dasharray="3 2.4"/><path d="M56 46 L59 50 L62 46" stroke="${MESSAGE_STROKE}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  messageExchange,
  BPMN_TEMPLATE_NAME_MESSAGE_EXCHANGE[0]
);

/**
 * The BPMN tab of the Templates panel as a host with no editor reads it: the
 * two worked scenes, under the panel's own `name` and `nameKey`, so
 * `templateId` is the same id here and in the editor.
 *
 * Only the worked scenes. Every other card of the panel's tab stands for a
 * toolbar command — derived from it (`commandId`), or the swatch of a tool
 * (Sequence flow) — and a host with no editor places those through
 * `BPMN_TOOLBOX`, on the same entry. Held by
 * `template-composed-headless.unit.spec.ts` in `packages/affine/all`.
 */
export const bpmnComposedTemplateCategory: TemplateCategory = {
  name: 'BPMN',
  // Reuses the senior button's own key — see `TemplateCategory.nameKey`.
  nameKey: 'com.labre.framework.bpmn',
  templates: [bpmnSimpleProcessTemplate, bpmnMessageExchangeTemplate],
};
