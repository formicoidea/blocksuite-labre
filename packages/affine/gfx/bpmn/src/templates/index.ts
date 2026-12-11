import {
  type TemplateCategory,
  templateFromCommand,
} from '@labre/affine-gfx-template';
import { ConnectorMode, PointStyle, StrokeStyle } from '@labre/affine-model';
import type { ChromeWording } from '@labre/affine-shared/services';
import type { CommandDescriptor } from '@labre/std';

import { bpmnCommands } from '../commands.js';
import {
  EVENT_END,
  EVENT_START,
  GROUP_STROKE,
  NEUTRAL_STROKE,
  POOL_BAND_FILL,
  POOL_FRAME_COLOR,
  SEQUENCE_STROKE,
  SEQUENCE_WIDTH,
} from '../consts.js';
import {
  A,
  bpmnComposedTemplateCategory,
  bpmnMessageExchangeTemplate,
  bpmnSimpleProcessTemplate,
  scene,
} from './composed.js';

/**
 * The free-standing "Sequence flow" swatch's own tile name (`Template.nameKey`):
 * it derives from no command, since `bpmn.sequenceFlowTool` arms a tool
 * rather than drawing anything (see {@link freeSeq}).
 */
export const BPMN_TEMPLATE_NAME_SEQUENCE_FLOW: ChromeWording = [
  'com.labre.bpmn.template.sequence-flow',
  'Sequence flow',
];

/**
 * The BPMN palette — DERIVED from the toolbox, one template per artefact
 * command.
 *
 * Every single-artefact entry below is what its command actually draws, run once
 * against a recording surface. It used to be a hand-written restatement of the
 * same artefacts through a private `node()` builder, and it had drifted exactly
 * as far as a copy drifts: none of the eleven nodes carried the
 * `textFitMode: Overflow` the pack has written since #160, the events and
 * gateways had lost their typography on an early return, the labels were English
 * literals outside the translation seam (#192), and six kinds out of seventeen
 * had a template at all. Derived, none of that can happen again — and
 * `templates-parity.unit.spec.ts` re-runs each command and compares, so the day
 * a creation site changes the palette changes with it.
 *
 * The two worked SCENES stay hand-composed: a process end to end and a
 * two-party message exchange are arrangements of a dozen artefacts, which no
 * single command draws. They are built on the same presets
 * ({@link bpmnNodeProps}, {@link bpmnPoolProps}), and the same test checks their
 * composition AND runs the rule pack over them — which is what caught the
 * "Message exchange" card violating `bpmn.pool-start-without-end` at insertion.
 * They live in `./composed.ts`, editor-free, so a host with no editor reads the
 * same objects (ADR 0045, amendment of 2026-12-11).
 */

/** The command a derived template is the picture of. Throws rather than skips. */
function byId(id: string): CommandDescriptor {
  const command = bpmnCommands.find(entry => entry.id === id);
  if (!command) throw new Error(`[bpmn] templates: no command "${id}"`);
  return command;
}

/**
 * A standalone (free) sequence-flow arrow for the prefab card.
 *
 * NEUTRAL on purpose (`docs/adr/0010` § Compatibility, and the same call the
 * Wardley "Link" swatch makes): this is a horizontal stroke bound to nothing —
 * a sample of a STYLE, in a palette. A typed edge claims "this is followed by
 * that", and a stroke attached to neither end has no this and no that to say it
 * about. Drawing it with the sequence-flow tool, or dropping this one and then
 * attaching both of its ends, is what makes it a statement.
 *
 * Hand-written, and the one artefact card that cannot derive:
 * `bpmn.sequenceFlowTool` ACTIVATES a tool rather than drawing anything, so
 * there is nothing to record — the user draws it.
 */
function freeSeq(): Record<string, unknown> {
  return {
    type: 'connector',
    mode: ConnectorMode.Orthogonal,
    stroke: SEQUENCE_STROKE,
    strokeWidth: SEQUENCE_WIDTH,
    strokeStyle: StrokeStyle.Solid,
    frontEndpointStyle: PointStyle.None,
    rearEndpointStyle: PointStyle.Triangle,
    source: { position: [0, 0] },
    target: { position: [140, 0] },
  };
}

/* ── Previews ─────────────────────────────────────────────────────────────
 *
 * One 135×80 sketch per card, in the toolbar glyphs' own shapes
 * (`../toolbar/icons.ts`). A preview has one job, which is to look like what
 * lands on the board.
 */

/** An event: the ring weight says start or end, the glyph says what triggers it. */
const eventPreview = (stroke: string, width: number, glyph = '') =>
  `<svg ${A} fill="none"><circle cx="67" cy="40" r="20" stroke="${stroke}" stroke-width="${width}"/>${glyph}</svg>`;

/** An activity: one rounded rectangle, and a marker tells the kinds apart. */
const taskPreview = (glyph = '', width = 2.4) =>
  `<svg ${A} fill="none"><rect x="34" y="24" width="66" height="32" rx="6" stroke="${NEUTRAL_STROKE}" stroke-width="${width}"/>${glyph}</svg>`;

/** A gateway: one diamond, one marker each. */
const gatewayPreview = (marker: string) =>
  `<svg ${A} fill="none"><path d="M67 16 L92 40 L67 64 L42 40 Z" stroke="${NEUTRAL_STROKE}" stroke-width="2.4" stroke-linejoin="round"/><path d="${marker}" stroke="${NEUTRAL_STROKE}" stroke-width="2.2" stroke-linecap="round"/></svg>`;

const ENVELOPE = `<rect x="59" y="35" width="16" height="11" stroke="${NEUTRAL_STROKE}" stroke-width="1.4"/><path d="M59 35 L67 42 L75 35" stroke="${NEUTRAL_STROKE}" stroke-width="1.4" stroke-linejoin="round"/>`;
const CLOCK = `<circle cx="67" cy="40" r="9" stroke="${NEUTRAL_STROKE}" stroke-width="1.4"/><path d="M67 40 V33 M67 40 L72 43" stroke="${NEUTRAL_STROKE}" stroke-width="1.4" stroke-linecap="round"/>`;

const previews = {
  startEvent: eventPreview(EVENT_START, 3),
  startEventMessage: eventPreview(EVENT_START, 3, ENVELOPE),
  startEventTimer: eventPreview(EVENT_START, 3, CLOCK),
  endEvent: eventPreview(EVENT_END, 5),
  endEventMessage: eventPreview(EVENT_END, 5, ENVELOPE),
  endEventTerminate: eventPreview(
    EVENT_END,
    5,
    `<circle cx="67" cy="40" r="8" fill="${NEUTRAL_STROKE}"/>`
  ),
  task: taskPreview(),
  taskUser: taskPreview(
    `<circle cx="41" cy="31" r="2.6" stroke="${NEUTRAL_STROKE}" stroke-width="1.2"/><path d="M37.4 38 a3.6 3.6 0 0 1 7.2 0" stroke="${NEUTRAL_STROKE}" stroke-width="1.2"/>`
  ),
  taskService: taskPreview(
    `<circle cx="41" cy="32" r="3.4" stroke="${NEUTRAL_STROKE}" stroke-width="1.2"/><circle cx="41" cy="32" r="1" fill="${NEUTRAL_STROKE}"/><path d="M41 27.4 V29 M41 35 V36.6 M36.4 32 H38 M44 32 H45.6" stroke="${NEUTRAL_STROKE}" stroke-width="1.2" stroke-linecap="round"/>`
  ),
  // Neither carries the notation's collapsed `[+]`: it opens nothing in Labre
  // and the board does not paint it, so a card that did would be advertising a
  // drawing the command never makes.
  subProcess: taskPreview(),
  // The thick border IS the distinction: this box stands for a process defined
  // elsewhere (`presets.ts`, `CALL_ACTIVITY_WIDTH`).
  callActivity: taskPreview('', 4.5),
  gateway: gatewayPreview('M58 31 L76 49 M76 31 L58 49'),
  gatewayParallel: gatewayPreview('M67 30 V50 M57 40 H77'),
  dataObject: `<svg ${A} fill="none"><path d="M52 14 H76 L88 26 V66 H52 Z" stroke="${NEUTRAL_STROKE}" stroke-width="2.2" stroke-linejoin="round"/><path d="M76 14 V26 H88" stroke="${NEUTRAL_STROKE}" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
  dataStore: `<svg ${A} fill="none"><path d="M48 22 V58 C48 62 56 65 67 65 C78 65 86 62 86 58 V22" stroke="${NEUTRAL_STROKE}" stroke-width="2.2" stroke-linejoin="round"/><ellipse cx="67" cy="22" rx="19" ry="6" stroke="${NEUTRAL_STROKE}" stroke-width="2.2"/></svg>`,
  textAnnotation: `<svg ${A} fill="none"><path d="M46 16 H36 V64 H46" stroke="${NEUTRAL_STROKE}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M54 28 H100 M54 40 H100 M54 52 H86" stroke="${NEUTRAL_STROKE}" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  group: `<svg ${A} fill="none"><rect x="18" y="12" width="99" height="56" rx="10" stroke="${GROUP_STROKE}" stroke-width="2.2" stroke-dasharray="7 5"/></svg>`,
  sequence: `<svg ${A} fill="none"><path d="M24 40 H96" stroke="${SEQUENCE_STROKE}" stroke-width="2.4" stroke-linecap="round"/><path d="M94 33 L108 40 L94 47 Z" fill="${SEQUENCE_STROKE}"/></svg>`,
  pool: `<svg ${A} fill="none"><rect x="14" y="20" width="107" height="40" rx="3" stroke="${POOL_FRAME_COLOR}" stroke-width="2"/><path d="M30 20 V60" stroke="${POOL_FRAME_COLOR}" stroke-width="1.8"/><rect x="14" y="20" width="16" height="40" fill="${POOL_BAND_FILL}"/><path d="M30 20 V60" stroke="${POOL_FRAME_COLOR}" stroke-width="1.8"/></svg>`,
};

export const bpmnTemplateCategory: TemplateCategory = {
  // The headless tab's identity, so `templateId` agrees in both.
  name: bpmnComposedTemplateCategory.name,
  nameKey: bpmnComposedTemplateCategory.nameKey,
  templates: [
    bpmnSimpleProcessTemplate,
    bpmnMessageExchangeTemplate,
    /* ── The core: a drawable process, from the first click ─────────────── */
    templateFromCommand(byId('bpmn.addStartEvent'), previews.startEvent),
    templateFromCommand(byId('bpmn.addEndEvent'), previews.endEvent),
    templateFromCommand(byId('bpmn.addTask'), previews.task),
    templateFromCommand(byId('bpmn.addExclusiveGateway'), previews.gateway),
    scene(
      'Sequence flow',
      previews.sequence,
      () => ({ a: freeSeq() }),
      BPMN_TEMPLATE_NAME_SEQUENCE_FLOW[0]
    ),
    templateFromCommand(byId('bpmn.addPool'), previews.pool),
    /* ── Activities ─────────────────────────────────────────────────────── */
    templateFromCommand(byId('bpmn.addUserTask'), previews.taskUser),
    templateFromCommand(byId('bpmn.addServiceTask'), previews.taskService),
    templateFromCommand(byId('bpmn.addSubProcess'), previews.subProcess),
    templateFromCommand(byId('bpmn.addCallActivity'), previews.callActivity),
    /* ── The other gateway ──────────────────────────────────────────────── */
    templateFromCommand(
      byId('bpmn.addParallelGateway'),
      previews.gatewayParallel
    ),
    /* ── Event variants ─────────────────────────────────────────────────── */
    templateFromCommand(
      byId('bpmn.addMessageStartEvent'),
      previews.startEventMessage
    ),
    templateFromCommand(
      byId('bpmn.addTimerStartEvent'),
      previews.startEventTimer
    ),
    templateFromCommand(
      byId('bpmn.addMessageEndEvent'),
      previews.endEventMessage
    ),
    templateFromCommand(
      byId('bpmn.addTerminateEndEvent'),
      previews.endEventTerminate
    ),
    /* ── Data, and what an author writes ON the picture ──────────────────── */
    templateFromCommand(byId('bpmn.addDataObject'), previews.dataObject),
    templateFromCommand(byId('bpmn.addDataStore'), previews.dataStore),
    templateFromCommand(
      byId('bpmn.addTextAnnotation'),
      previews.textAnnotation
    ),
    templateFromCommand(byId('bpmn.addGroup'), previews.group),
  ],
};
