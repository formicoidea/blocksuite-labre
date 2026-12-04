import {
  DefaultTool,
  runInterchangeImportFile,
  type SerializedElementProps,
} from '@labre/affine-block-surface';
import { ConnectorTool } from '@labre/affine-gfx-connector';
import {
  type UmlDiagramKind,
  UmlDiagramElementModel,
  type UmlFragmentOperator,
  type UmlNodeKind,
} from '@labre/affine-model';
import { translateKey } from '@labre/affine-shared/services';
import { downloadBlob } from '@labre/affine-shared/utils';
import type { BlockStdScope } from '@labre/std';
import {
  type GfxController,
  GfxControllerIdentifier,
  type GfxPrimitiveElementModel,
} from '@labre/std/gfx';

import { UML_NODE_BOX } from './consts.js';
import { decodeDrawio } from './drawio-decode.js';
import type { UmlEdgeRole } from './edge-styles.js';
import { umlSafeFilename } from './filename.js';
import {
  UML_PLANTUML_EXPORT,
  UML_XMI_EXPORT,
  umlMeasuredImports,
} from './interchange.js';
import {
  UML_NAME_SEED,
  UML_OPERATIONS_SEED,
  UML_OPERATIONS_SEED_KEY,
  UML_UNLABELLED_KINDS,
  umlBodySeed,
  umlSeedKey,
} from './keywords.js';
import { umlTierWrapper } from './node/tier-metrics.js';
import {
  umlConnectorProps,
  UML_FRAME_BOX,
  type UmlFrameType,
} from './presets.js';
import { UML_FRAME_SEED, umlFrameElement, umlNodeElements } from './toolbox.js';

/**
 * Standalone creation/activation actions for the UML toolbox — the same shape
 * BPMN's and C4's `actions.ts` have, and for the same reason: the menu is a pure
 * renderer over the command registry, so what a button DOES lives here and
 * telemetry is emitted once, by `runCommand` (R29). Nothing in this file emits.
 */

const gfxOf = (std: BlockStdScope) => std.get(GfxControllerIdentifier);

function finish(gfx: GfxController, id: string) {
  gfx.doc.captureSync();
  gfx.tool.setTool(DefaultTool);
  gfx.selection.set({ elements: [id], editing: false });
  // Keep the palette open (native sub-menu behaviour).
}

/**
 * Write a toolbox builder's elements (`toolbox.ts`, `docs/adr/0045`) the way
 * the toolbar does, and say what the gesture produced.
 *
 * What only an editor has stays here: the layer index, minted per element in
 * painting order — a stability statement, since two elements sharing an index
 * sort by nanoid — and the surface's own ids, which a group's `children` is
 * rewritten to name. The group is LAST in a builder's list, so every member
 * already has its id when the group is written.
 *
 * Returns the group's id when there is one, else the first element's: what a
 * gesture selects.
 */
function place(
  gfx: GfxController,
  elements: readonly SerializedElementProps[]
): string | undefined {
  const surface = gfx.surface;
  if (!surface) return undefined;
  const minted = new Map<string, string>();
  let first: string | undefined;
  let group: string | undefined;
  for (const { id: local, ...props } of elements) {
    if (props.type === 'group') {
      // A plain record is a legal `children`: the group's own `propsToY` takes
      // the KEYS and forces every value to `true`.
      props.children = Object.fromEntries(
        Object.keys(props.children as Record<string, true>).map(child => [
          minted.get(child) ?? child,
          true,
        ])
      );
    }
    const id = surface.addElement({
      ...props,
      index: gfx.layer.generateIndex(),
    });
    minted.set(local as string, id);
    first ??= id;
    if (props.type === 'group') group = id;
  }
  return group ?? first;
}

/** A frame centred on the viewport, written and selected. */
function createUmlFrame(
  std: BlockStdScope,
  type: UmlFrameType,
  name: string | undefined,
  options?: Parameters<typeof umlFrameElement>[4]
) {
  const gfx = gfxOf(std);
  const surface = gfx.surface;
  if (!surface) return;

  const { w, h } = UML_FRAME_BOX[type];
  const { centerX: cx, centerY: cy } = gfx.viewport;
  const { id: _local, ...props } = umlFrameElement(
    type,
    { x: cx - w / 2, y: cy - h / 2 },
    name,
    type,
    options
  );
  finish(gfx, surface.addElement(props));
}

/**
 * A frame's default name, resolved through the translation seam at placement
 * and never again: content from the moment it lands (#183).
 */
function frameName(
  std: BlockStdScope,
  type: keyof typeof UML_FRAME_SEED
): string {
  const [key, english] = UML_FRAME_SEED[type];
  return translateKey(std, key, english);
}

/* ── The sheet and the frame on it ─────────────────────────────────────── */

/**
 * Create a UML diagram frame centred on the viewport — the sheet one diagram is
 * drawn on (Annex A).
 *
 * The KIND is written here and it is not optional: Annex A's heading is
 * `<kind> <name>`, so a frame with no kind has nothing to write in its tag. It
 * defaults to `class`, which is the diagram an architect reaches for first and
 * the only one Annex A gives no abbreviation for — and the kind picker on the
 * frame's own toolbar changes it afterwards.
 *
 * The NAME is seeded through the translation seam rather than left to the
 * model's default, so a diagram drawn in a French host does not start out called
 * "Diagram" (#183). The key is the diagram ROLE's: the two are the same noun,
 * and a second key would ask a host to word it twice. It is content from that
 * moment on — the heading is editable on a double-click — so it is asked for
 * once and never re-resolved.
 */
export function createUmlDiagram(
  std: BlockStdScope,
  kind: UmlDiagramKind = 'class'
) {
  // The FRAME the elements are drawn on, with a role of its own
  // (`umlFrameProps`): a rule written on the artefacts must never fall on the
  // sheet holding them.
  createUmlFrame(std, 'umlDiagram', frameName(std, 'umlDiagram'), { kind });
}

/**
 * Create a use case SUBJECT centred on the viewport (§18.1.4) — the rectangle
 * drawn around the use cases a system offers, with the actors left outside it.
 *
 * No variant and no kind, unlike a C4 boundary: §18.1.4 draws ONE rectangle with
 * ONE name, so there is nothing for a discriminant to discriminate.
 */
export function createUmlSubject(std: BlockStdScope) {
  createUmlFrame(std, 'umlSubject', frameName(std, 'umlSubject'));
}

/**
 * Create an activity PARTITION — a swimlane (§15.6.4), the band an activity
 * diagram draws round the steps one participant is responsible for.
 *
 * ## Why a background and not a field on the frame
 *
 * Because membership is GEOMETRIC and partitions nest and overlap: §15.6.4 lets
 * a diagram be cut vertically by role and horizontally by phase at the same
 * time, and an action belongs to whichever bands its centre falls in. A list of
 * lane names on `umlDiagram` could express neither, and adding a field to a
 * shipped model is the red zone `docs/adr/0009` guards. So a partition is an
 * element like the subject beside it, read at audit and export time by centre
 * containment (R11).
 *
 * ## VERTICAL, and it is a default rather than a preference
 *
 * §15.6.4's own figures are drawn as vertical columns, which is also the way a
 * left-to-right flow reads: the steps travel across the lanes rather than down
 * them. The model's own default says so, and this site deliberately writes no
 * `orientation` at all — a creation that restated the default would be a second
 * place for it to be changed, and the band's own toolbar is where an author
 * turns a column into a row.
 */
export function createUmlPartition(std: BlockStdScope) {
  createUmlFrame(std, 'umlPartition', frameName(std, 'umlPartition'));
}

/**
 * Create a REGION — the rounded, named rectangle a composite state is drawn as
 * (§14.2.4), and the container its sub-states sit inside.
 *
 * A composite state IS a region here rather than a `state` node holding
 * regions, and the simplification is deliberate and has a ceiling worth
 * stating: §14.2.4 draws a composite state as a rounded rectangle with its name
 * in a band at the top and its sub-machine below, which is exactly this
 * element. What it does NOT give is a state with two or more ORTHOGONAL regions
 * separated by dashed lines — that is one state drawn as several boxes, and it
 * is a phase-3 refinement rather than something this element can be stretched
 * into.
 */
export function createUmlRegion(std: BlockStdScope) {
  createUmlFrame(std, 'umlRegion', frameName(std, 'umlRegion'));
}

/* ── Phase 3: the combined fragment (§17.6.4) and the interaction use ───── */

/**
 * Create a COMBINED FRAGMENT — the box §17.6.4 draws round the part of an
 * interaction that only happens sometimes, or happens repeatedly, or happens in
 * parallel with something else.
 *
 * ## Why the operator is a parameter and the name is not a title
 *
 * §17.6.4 draws the fragment as a rectangle with a pentagon tag in its
 * top-left corner holding the INTERACTION OPERATOR — `alt`, `opt`, `loop`,
 * `par` — and that word is what the frame IS. It is written here rather than
 * left to the model's default for the same reason `createUmlDiagram` writes a
 * kind: the tag has to have something in it from the first frame the author
 * draws, and the picker on the fragment's own row is what changes it
 * afterwards.
 *
 * ## Nothing is NAMED, which is the one place this frame differs from the other
 * three
 *
 * A diagram, a subject, a partition and a region are all seeded with a default
 * name through the translation seam. This one is not, and the model says why in
 * as many words: its `name` is the GUARD of the first operand — §17.6.4's
 * `[condition]` — or, under `ref`, the name of the interaction being referred
 * to (§17.7.4), and the notation draws a guard only where there is one. An
 * `alt` born carrying `[condition]` would be a condition the author never
 * wrote, sitting on the picture until somebody noticed and deleted it. So the
 * field is left at the model's empty default and the author writes the guard
 * into the band on a double-click, exactly as a state's behaviour compartment
 * is seeded empty for the same reason (§14.2.4).
 *
 * ## One frame, no operands
 *
 * A fresh fragment has ONE zone and therefore no `operands` at all — the same
 * promise a BPMN pool makes about its lanes, and the same bytes: nothing is
 * written until the author asks for a second operand from the row, and the
 * dashed separator §17.6.4 draws appears with it. An `alt` with one branch is
 * the honest first draft of an `alt`, and a stencil that seeded two would be
 * putting a branch on the sheet nobody asked for.
 */
export function createUmlFragment(
  std: BlockStdScope,
  operator: UmlFragmentOperator = 'alt'
) {
  createUmlFrame(std, 'umlFragment', undefined, { operator });
}

/**
 * Create an INTERACTION USE — §17.7.4's `ref` frame, the box that says "and
 * here the sequence described on another sheet happens".
 *
 * The same element as {@link createUmlFragment} with a different operator, and
 * that is §17.7.4's own doing rather than an economy: an InteractionUse is
 * drawn as the very rectangle a combined fragment is, with `ref` in the
 * pentagon instead of `alt`, and the name of the referenced interaction in the
 * fragment's own `name` — which this pack anchors where every other guard is
 * written, at the top-left of the plot, rather than centred as §17.7.4's figure
 * draws it. Giving it an element of its own would mean two things to
 * select, two rows, two sets of rules and two exporters for one picture.
 *
 * It has a COMMAND of its own all the same, because it is a different modelling
 * act: an author reaching for `ref` is pointing at another diagram, not
 * branching this one, and making them draw an `alt` and then change the
 * operator would be hiding a gesture behind a dropdown.
 */
export function createUmlInteractionUse(std: BlockStdScope) {
  createUmlFragment(std, 'ref');
}

/* ── The artefacts ─────────────────────────────────────────────────────── */

/**
 * The kinds drawn as a divided rectangle (§9.2.4, §9.8.4, §11.6.4, §19.3.4).
 *
 * Phase 2 adds two, and both are boxes rather than pictures for the reason the
 * first four are: a **component** is a Class (§11.6) drawn as a classifier
 * rectangle with the two-tab mark in its corner, and an **artifact** is a
 * classifier drawn as a rectangle with a document mark in the same corner and
 * `«artifact»` over the name (§19.3.4). Neither mark replaces the box — they
 * are stamped ON it — so both walk the compartment path and arrive with the
 * tiers their kind is worth.
 */
export type UmlClassifierKind =
  | 'class'
  | 'interface'
  | 'enumeration'
  | 'object'
  // Phase 2 — the two classifiers of a component and a deployment diagram.
  | 'component'
  | 'artifact'
  // …and the one BEHAVIOUR kind that is a divided box rather than a picture.
  //
  // §14.2.4 draws a state as a round-cornered rectangle with a NAME
  // COMPARTMENT ruled off over its internal activities — `entry / …`,
  // `do / …`, `exit / …` — which is the instance specification's layout with
  // the corners rounded. It is here and not among the pictures because
  // `component.ts` files it under `COMPARTMENTED`/`ONE_SPLIT`: the renderer
  // draws that separator unconditionally, and `model.ts` reads the behaviour
  // lines off the `uml:attributes` tier. A state created with one tier would
  // therefore show an empty ruled compartment for ever and could never export
  // a behaviour, however carefully an author wrote one.
  | 'state';

/**
 * The kinds the notation draws as a picture rather than as a box.
 *
 * Phase 2 adds six, and each earns its place here by having no compartment to
 * divide: a **port** is a filled square on a border (§11.3.4), a **provided**
 * and a **required interface** are the ball and the socket on a stub (§10.4.4),
 * and a **node**, a **device** and an **execution environment** are the 3D box
 * of §19.4.4 — a drawing with a front face, a top and a side, not a rectangle
 * with lines across it.
 */
export type UmlGlyphKind =
  | 'package'
  | 'note'
  | 'actor'
  | 'use-case'
  // Phase 2 — components…
  | 'port'
  | 'provided-interface'
  | 'required-interface'
  // …and deployment.
  | 'node'
  | 'device'
  | 'execution-environment'
  // Phase 2 — the ACTIVITY vocabulary (§15.2.4, §15.3.4, §15.4.4, §16.3.4,
  // §16.10.4). Every one of them is a picture: a rounded rectangle, a disc, a
  // bullseye, a diamond, a bar, a pentagon, an hourglass. None has a
  // compartment to divide, which is the only question this union asks.
  | 'action'
  | 'initial'
  | 'activity-final'
  | 'flow-final'
  | 'decision'
  | 'fork'
  | 'object-node'
  | 'send-signal'
  | 'accept-event'
  | 'time-event'
  // …and the STATE MACHINE's marks (§14.2.4). The state itself is NOT here: it
  // is the divided box of {@link UmlClassifierKind}, because that is what the
  // notation draws and what the renderer and the exporter both read. What is
  // left is a bullseye and the pseudostates, none of which holds a word at all.
  | 'final-state'
  | 'choice'
  | 'junction'
  | 'shallow-history'
  | 'deep-history'
  | 'entry-point'
  | 'exit-point'
  | 'terminate'
  // Phase 3 — the SEQUENCE vocabulary (§17.2.4). Three more pictures, and not
  // one of them is a rectangle with lines across it:
  //
  //  - a **lifeline** is a named head with a dashed spine falling out of it,
  //    and the element is the SPINE — the head is painted across the top of a
  //    16-unit column so that a message can attach at the height it happens at.
  //    Its `uml:lifeline-ident` goes in the head, which is the only part a word
  //    fits in (`component.ts`, {@link UML_HEAD_LABEL_KINDS});
  //  - an **execution** is a thin bar sat on that spine, and a **destruction**
  //    is the cross that ends it. Both are marks: {@link UML_UNLABELLED_KINDS}
  //    carries them, so both arrive as the shape and nothing else.
  | 'lifeline'
  | 'execution'
  | 'destruction';

/**
 * Place an artefact centred on the viewport and select what the gesture
 * produced: the GROUP when the kind has words, the SHAPE when it is a mark.
 *
 * The elements come from the ONE assembly a host with no editor and every
 * importer also call (`umlNodeElements`, `toolbox.ts`, over
 * `umlArtefactElements`, `presets.ts`, `docs/adr/0045`). What only an editor
 * has stays here: the viewport centre, and every seed resolved through the
 * translation SEAM — the words a gesture writes are persisted, so a host that
 * has a catalogue must be asked before they land: a package dropped in a
 * French editor is never called "Package" afterwards (R30). Resolved once,
 * here; content from that moment on.
 */
function createUmlArtefact(std: BlockStdScope, kind: UmlNodeKind) {
  const gfx = gfxOf(std);
  if (!gfx.surface) return;

  const { w, h } = UML_NODE_BOX[kind];
  const { centerX: cx, centerY: cy } = gfx.viewport;
  const [bodyKey, bodyText] = umlBodySeed(kind);
  const elements = umlNodeElements(
    kind,
    { x: cx - w / 2, y: cy - h / 2 },
    // A mark asks for no key: there is no word to translate.
    UML_UNLABELLED_KINDS.has(kind)
      ? {}
      : {
          name: translateKey(std, umlSeedKey(kind), UML_NAME_SEED[kind]),
          attributes: bodyKey ? translateKey(std, bodyKey, bodyText) : bodyText,
          operations: translateKey(
            std,
            UML_OPERATIONS_SEED_KEY,
            UML_OPERATIONS_SEED
          ),
        }
  );
  const id = place(gfx, elements);
  if (id) finish(gfx, id);
}

/**
 * Create one of the SINGLE-LABEL artefacts — a package, a note, an actor, a use
 * case, and since phase 2 a port, the two interface marks and the three
 * deployment cubes — as the shape, its one word-bearing child, and the group
 * that makes the two one thing.
 *
 * ## Why three elements and not one shape carrying text
 *
 * R16: a label is a free text element grouped with the shape, never text ON the
 * shape. The pack has to obey it here even though these have only one tier,
 * because a classifier next door has three — and two mechanisms for "the words
 * on a UML artefact" would mean two editors, two toolbars and two sets of rules
 * for the same gesture. One click selects the artefact, a second descends into
 * its label.
 *
 * ## `uml:name` for five of them, `uml:label` for the rest
 *
 * See `NAMED_GLYPH_KINDS` (`presets.ts`): a package, a note and the three
 * cubes carry a NAME the grammar parses a keyword off; a port, a ball and a
 * socket carry a LABEL. Keeping them apart is what lets the exporter read a
 * tier without first asking what shape it is under.
 *
 * ## The label is where the notation puts it, and that is not this file's call
 *
 * The box comes out of `umlCompartmentBoxes`, which is where every
 * "beside the glyph" and "inside the front face" decision is written down: a
 * port's label sits next to the square rather than on it (the square is 16
 * units, and words do not fit in it), an interface mark's sits beside the ball
 * or the socket, and a cube's sits in its FRONT FACE, which is the only part of
 * a 3D box §19.4.4 writes in. Creation reads the answer; it does not have one.
 *
 * ## The alignments
 *
 * Centred, except the NOTE. A note holds a sentence rather than a title (Annex
 * A), and a centred paragraph of three lines is the one thing on a UML diagram
 * that reads as a poem.
 *
 * ## The kinds that get no words at all, and no group either
 *
 * Phase 2's behaviour vocabulary is the first in this pack with artefacts that
 * carry NOTHING: a filled disc, a bullseye, a bar, a cross. §15.3.4 and §14.2.4
 * name none of them — an initial node has no name, a fork has no name, a
 * history mark is an `H` and a final state is a target — and a stencil that
 * seeded one would be putting a word on the picture that the notation says is
 * not there, which the `label-presence` audits would then be right to complain
 * about forever.
 *
 * {@link UML_UNLABELLED_KINDS} is that list, and creation READS it rather than
 * restating it: those kinds arrive as the shape and nothing else — no text, and
 * therefore no group, because a group of one element is a wrapper round nothing
 * that a user would have to descend through to reach the mark it holds. The
 * SHAPE is what the gesture produced, so the shape is what is selected.
 *
 * Every kind that IS labelled here takes exactly one tier, and the one that
 * would have been the exception does not travel this path at all: a **state**
 * is a divided box (§14.2.4) and is built by {@link createUmlClassifier}, whose
 * walk gives it the name compartment and the behaviour compartment the renderer
 * rules off and the exporter reads.
 */
export function createUmlNode(std: BlockStdScope, kind: UmlGlyphKind) {
  createUmlArtefact(std, kind);
}

/**
 * Create one of the COMPARTMENTED artefacts — a class, an interface, an
 * enumeration, an object, and since phase 2 a component, an artifact or a
 * state — as the shape, its compartments, and the group.
 *
 * ## How many tiers is the LAYOUT's answer, not this file's
 *
 * The assembly (`umlArtefactElements`) writes a tier for each box
 * `umlCompartmentBoxes` returns and for no other, which is what lets two kinds
 * be added to the notation without a line changing here: a component and an
 * artifact arrive with the name tier and the one body tier §11.6.4 and §19.3.4
 * draw them with, because that is what the layout hands over. The alternative
 * — a table of tier counts in this file — would be a second statement of the
 * geometry, and the first one to drift.
 *
 * ## Four or five elements, and the object is the four
 *
 * A class, an interface and an enumeration arrive as shape + name + attributes +
 * operations + group. An OBJECT arrives with no operations compartment at all,
 * and that is §9.8.4 rather than an economy: an instance specification has
 * SLOTS — values its attributes hold — and no behaviour of its own. Its second
 * tier is stamped `uml:attributes` all the same, because a slot is what an
 * attribute is worth on an instance, and giving it a fifth role would make every
 * reader of the vocabulary handle two spellings of one idea.
 *
 * ## Seeded, not empty
 *
 * Every tier carries the stencil's own prompt from the moment the artefact is
 * drawn: the kind's name line (`«interface»\nInterface` for an interface —
 * §9.5.4's keyword, which is what tells the reader it is not a class),
 * `+ attribute : Type`, `+ operation() : Type`. The author meets a worked
 * example of the notation rather than an empty box, and the grammar can be read
 * back off it immediately.
 *
 * ## The name is the one bold tier, and the features are read LEFT
 *
 * A compartment of attributes is a LIST of signatures, and a list is read down
 * its left edge: centring `+ attribute : Type` over `+ operation() : Type` would
 * put the `+` of every line in a different column and cost the reader the one
 * visual cue UML gives for visibility (§9.5.4).
 */
export function createUmlClassifier(
  std: BlockStdScope,
  kind: UmlClassifierKind
) {
  createUmlArtefact(std, kind);
}

/* ── The relationships ─────────────────────────────────────────────────── */

/**
 * The edges the toolbox arms, and the style each wears, are ONE table — and it
 * lives in `./edge-styles.js` so the morph that retypes a connector somebody
 * already drew reads the very rows this tool writes. Re-exported here because
 * the union is what {@link activateUmlEdge} takes, and a caller holding this
 * module should not have to know which file it was written in.
 */
export type { UmlEdgeRole };

/**
 * Arm the native connector tool, pre-styled for one UML relationship.
 *
 * ## One function for every edge, where C4 and BPMN wrote one each
 *
 * Because UML has twelve of them and they differ on three props out of a table
 * that is otherwise identical — the same mode, the same ink, the same weight. A
 * dozen near-identical functions would be a dozen places for a stroke width to
 * drift, and `UML_EDGE_STYLE` is the notation itself, which is the thing
 * worth reading. It is also what made phase 2 free: `deploy`, `manifest` and
 * `communication-path` arm through this function without a line changing in it.
 *
 * ## STRAIGHT, always
 *
 * A class diagram is a graph, not a process laid out in lanes: the elbows an
 * orthogonal router adds would read as a route through the diagram that nobody
 * drew. BPMN routes orthogonally because a sequence flow really does travel
 * through a layout; UML's lines state a relationship between two classifiers and
 * the shortest one says it best.
 *
 * The role is carried by the TOOL, so the connector is born with it rather than
 * acquiring one afterwards (`docs/adr/0010`) — and the look rides on the
 * activation, never through the last-props store: the plain connector tool must
 * keep the user's own style (#144 M1).
 */
export function activateUmlEdge(std: BlockStdScope, role: UmlEdgeRole) {
  // The line a host's connector and an imported one are drawn in too
  // (`umlConnectorProps`, `docs/adr/0045`): one table, read three ways.
  const { type: _type, role: roleId, mode, ...style } = umlConnectorProps(role);
  gfxOf(std).tool.setTool(ConnectorTool, { mode, role: roleId, style });
  // Keep the palette open (native sub-menu behaviour).
}

/* ── The legend ────────────────────────────────────────────────────────── */

/**
 * The diagram frames of the current selection, on an EDITABLE document.
 *
 * The read-only filter is here rather than delegated to the caller because it
 * belongs to what this list is FOR: generating a legend writes elements onto the
 * canvas, so it is offered only where writing is possible. The export's own
 * {@link umlDiagramsForExport} deliberately has no such filter — reading a
 * diagram and handing the reader a file is exactly what a published, read-only
 * document is for.
 */
export function umlDiagramsSelected(
  std: BlockStdScope
): UmlDiagramElementModel[] {
  if (std.store.readonly) return [];
  return gfxOf(std).selection.selectedElements.filter(
    (model): model is UmlDiagramElementModel =>
      model instanceof UmlDiagramElementModel
  );
}

/* ── Export (PlantUML, XMI 2.5.1) ──────────────────────────────────────── */

/**
 * The diagrams the export speaks about: the SELECTED ones, or every diagram on
 * the surface when nothing is selected.
 *
 * ## Why the fallback, where C4 has none
 *
 * `c4BoardsForExport` returns the selection and stops there, because a C4 board
 * is one LEVEL of one model and merging three of them produces the picture C4
 * exists to stop people drawing. UML is the opposite object: ADR 0017 ships the
 * four diagram kinds as ONE framework precisely because they are views of one
 * model — the classes in a class diagram are the classifiers the objects in the
 * object diagram instantiate — and both target formats are built to hold all of
 * them. An XMI `uml:Model` is a single model element holding every packaged
 * element; a `.puml` file is one document. So a document with four frames on it
 * and nothing selected exports as the model it is.
 *
 * Selecting a frame narrows it, which is the gesture an author makes when they
 * want one diagram out of a page of them.
 *
 * No read-only filter: an export WRITES nothing. A diagram published read-only
 * is precisely the one somebody wants to take away.
 */
export function umlDiagramsForExport(
  std: BlockStdScope
): UmlDiagramElementModel[] {
  const gfx = gfxOf(std);
  const selected = gfx.selection.selectedElements.filter(
    (model): model is UmlDiagramElementModel =>
      model instanceof UmlDiagramElementModel
  );
  if (selected.length > 0) return selected;

  return (gfx.surface?.elementModels ?? []).filter(
    (model): model is UmlDiagramElementModel =>
      model instanceof UmlDiagramElementModel
  );
}

/**
 * The elements the export speaks about, as ONE list the declared capability
 * takes: the diagrams in scope, then everything else on the surface in document
 * order.
 *
 * The scope is expressed by which DIAGRAMS are in the list — that is the
 * capability's contract for this framework (`interchange.ts`) — so an unselected
 * frame is the one thing left out, and the exporter's own geometric attribution
 * reads back exactly what {@link umlDiagramsForExport} says.
 *
 * Document order matters and is preserved for the same reason it does in BPMN
 * and C4: it is the tie-break attribution breaks on — a centre inside two
 * overlapping subjects goes to the first — and sorting here would make the file
 * disagree with the badge the user can see.
 *
 * The compartment texts and the groups that say whose words they are ride along
 * untouched: a tier belongs to its node through the GROUP rather than through
 * the geometry, so both lists cross the seam whole and unfiltered.
 */
export function umlExportElementsOf(
  std: BlockStdScope
): readonly GfxPrimitiveElementModel[] {
  const elements = gfxOf(std).surface?.elementModels ?? [];
  return [
    ...umlDiagramsForExport(std),
    ...elements.filter(element => !(element instanceof UmlDiagramElementModel)),
  ];
}

/**
 * What the downloaded file is called, minus the extension.
 *
 * The document's own title first — a diagram is what the file is OF — then the
 * name of the frame whose toolbar launched the export, then a last resort.
 * Making the answer safe to write to disk is {@link umlSafeFilename}'s job, so
 * the command and the interchange capability cannot name the same diagram
 * differently.
 */
export function umlExportFilename(std: BlockStdScope): string {
  const title = std.store.workspace.meta.getDocMeta(std.store.id)?.title;
  const diagram = umlDiagramsForExport(std)[0]?.name;
  return umlSafeFilename(title || diagram);
}

/**
 * Serialize the diagrams in scope as PlantUML and hand the file to the browser.
 *
 * Three steps, and only the first and the last know what an editor is: read the
 * surface, run the DECLARED capability (`docs/adr/0012`), download what it
 * produced. The middle step is not re-implemented here — the document, the
 * filename and the content type all come out of `UML_PLANTUML_EXPORT.run`, so
 * the command and the registry cannot describe the same diagram differently.
 * There is one door; the registry is the label on it.
 */
export function exportUmlPlantumlFile(std: BlockStdScope): void {
  const { text, filename, mime } = UML_PLANTUML_EXPORT.run(
    umlExportElementsOf(std),
    { name: umlExportFilename(std) }
  );
  downloadBlob(new Blob([text], { type: mime }), filename);
}

/**
 * Serialize the diagrams in scope as XMI 2.5.1 and hand the file to the browser.
 *
 * The same three steps as {@link exportUmlPlantumlFile}, against the other
 * capability. Two formats because they answer different questions: PlantUML is
 * what a reader diffs and commits next to the code, XMI is what another UML tool
 * reads back — the OMG's own interchange format, and the reason this pack
 * implements 2.5.1 rather than a dialect.
 */
export function exportUmlXmiFile(std: BlockStdScope): void {
  const { text, filename, mime } = UML_XMI_EXPORT.run(
    umlExportElementsOf(std),
    {
      name: umlExportFilename(std),
    }
  );
  downloadBlob(new Blob([text], { type: mime }), filename);
}

/* ── Import (ADR 0019 — three formats in) ─────────────────────────────── */

/**
 * Read a PlantUML source the user picks, draw it, and say what it cost.
 *
 * The whole gesture is {@link runInterchangeImportFile}, over the capability
 * UML declares: pick the file, run the DECLARED reader, write what it returned,
 * fit the drawing, report. `UML_PLANTUML_IMPORT.run` is the same parser and
 * materializer labre-mcp calls, so the command and the registry cannot read the
 * same file differently — one door, and the registry is the label on it; the
 * command only adds the canvas's measurement of the words. The picker's
 * filter comes off `UML_PLANTUML_FORMAT` rather than a table of file types, so
 * `.plantuml` is offered beside `.puml` because the declaration says both.
 *
 * Three commands and three one-line bodies, which is the point of the seam: a
 * second format costs a declaration and a command, never a pipeline. What
 * differs between them is the PROMISE, and the promise is made by each
 * command's own label and description before the picker ever opens (ADR 0012
 * P2) — two semantic readers that carry the model, and one visual reader that
 * recognises a drawing.
 *
 * Each runs the MEASURED reader ({@link umlMeasuredImports}): an editor has a
 * canvas, so a class is sized by the renderer's own `wrapText`
 * (`umlTierWrapper`), the measurement the compartment watcher makes after an
 * edit, rather than by the file's line count.
 */
export async function importUmlPlantumlFile(std: BlockStdScope): Promise<void> {
  await runInterchangeImportFile(
    std,
    umlMeasuredImports(umlTierWrapper).plantuml
  );
}

/** Read an XMI 2.5.1 document the user picks. The same four steps. */
export async function importUmlXmiFile(std: BlockStdScope): Promise<void> {
  await runInterchangeImportFile(std, umlMeasuredImports(umlTierWrapper).xmi);
}

/**
 * Read a draw.io drawing the user picks — the one import with a step before the
 * reader (`docs/adr/0019`).
 *
 * A `.drawio` file holds its `<mxGraphModel>` as base64 of a raw deflate, and
 * inflating it needs `DecompressionStream`: a platform API, asynchronous, and
 * therefore forbidden inside a reader that ADR 0012 P3 makes pure. So the
 * unwrapping rides on the pipeline's `decode` hook, which runs here — where
 * there is already an editor and an `await` — and `UML_DRAWIO_IMPORT.run` still
 * takes decoded XML and still answers a compressed payload with a remark rather
 * than a guess.
 *
 * {@link decodeDrawio} is identity for a file that is already plain XML, so the
 * `.drawio.xml` case and the "Compressed: off" case cost nothing and take the
 * same path.
 */
export async function importUmlDrawioFile(std: BlockStdScope): Promise<void> {
  await runInterchangeImportFile(
    std,
    umlMeasuredImports(umlTierWrapper).drawio,
    {
      decode: decodeDrawio,
    }
  );
}
