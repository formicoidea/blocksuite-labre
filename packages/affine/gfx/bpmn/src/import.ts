import {
  InterchangeImportError,
  readXmlElement,
  type XmlAttribute,
  type XmlElement,
  type XmlNode,
} from '@labre/affine-block-surface/interchange';
import type {
  InterchangeImportContext,
  InterchangeImportResult,
  InterchangeNote,
  SerializedElementProps,
} from '@labre/affine-block-surface';
import type { BpmnLane, BpmnNodeKind } from '@labre/affine-model';
import { Bound } from '@labre/global/gfx';
import type { ForeignInterchange } from '@labre/std/gfx';

import {
  BPMN_LABEL_GAP,
  bpmnLabelMode,
  NODE_SIZE,
  POOL_BAND_WIDTH,
  POOL_LANE_BAND_WIDTH,
  POOL_REF_HEIGHT,
  POOL_REF_WIDTH,
} from './consts.js';
import {
  BPMN_FORMAT_ID,
  BPMN_NS,
  BPMN_OWN_DECLARATIONS,
  BPMN_SCOPE,
  BPMN_XML_OF_KIND,
  type BpmnXmlMapping,
  escapeAttr,
  escapeText,
} from './export.js';
import {
  bpmnConnectorProps,
  bpmnLabelBoxUnder,
  bpmnLabelProps,
  bpmnNodeProps,
} from './presets.js';
import { BPMN_ROLE } from './roles.js';

/**
 * The remarks whose wording is FIXED, as `[key, English]` pairs — one entry
 * per SHAPE of sentence, never one per exact string: a remark that names
 * something out of the file (`<boundaryEvent>`, an id, a count of lanes)
 * carries `{{name}}` / `{{count}}` holes in the fallback here, filled at the
 * call site by `messageParams` (`InterchangeNote.messageParams`) — never by
 * minting a new key for every value the file happens to carry.
 *
 * A reader is a pure function of text (`docs/adr/0012`, P3) and has no `std`,
 * so it cannot ask the host's catalogue for anything: it declares the key
 * (and, where the sentence has a hole, the params) on the note, and
 * `reportInterchangeImport` resolves both when it draws the report
 * (`InterchangeNote.messageKey` / `.messageParams`). The English string stays
 * here and stays the fallback, so the console table and a playground with no
 * catalogue read exactly what they read before: `translateKey` fills a
 * `{{…}}` hole from `messageParams` even with no `TranslationProvider`
 * registered (`fillPlaceholders`), so the ENGLISH sentence a call site builds
 * is unchanged by giving it a key.
 *
 * Plural wording is the host's: where a count can be 0, 1 or many, the
 * fallback stays grammatically neutral (`'{{count}} lane(s)…'`) rather than
 * picking English's own singular/plural — the same rule
 * `interchange-import.ts`'s own count labels follow.
 *
 * `BPMN_QUARANTINE_REASON` (declared further down, with its own key pairing)
 * is the one exception: its plain string is ALSO written verbatim into
 * `ForeignInterchange.quarantined[].reason` (data, never translated), so it
 * cannot become a `[key, english]` pair without breaking that contract.
 *
 * They are contributed to the manifest by `./translations.ts`, with the
 * framework, because they ship in the BPMN bundle rather than in core.
 */
export const BPMN_IMPORT_REMARKS = {
  inventedPool: [
    'com.labre.bpmn.import.remark.invented-pool',
    "This file names no participant, so its process was drawn in a pool of Labre's own. The pool is not the file's: exporting writes the process back without one.",
  ],
  laneGap: [
    'com.labre.bpmn.import.remark.lane-gap',
    'The lanes of this pool are drawn with a gap or an overlap between them. Labre lays its bands end to end, so their heights were kept in proportion and the space between them was closed.',
  ],
  mustUnderstand: [
    'com.labre.bpmn.import.remark.must-understand',
    'The file declares an extension that it says MUST be understood to read the model correctly. Labre does not understand it: the import went ahead, and this reading of the process may be wrong.',
  ],
  duplicateId: [
    'com.labre.bpmn.import.remark.duplicate-id',
    'Two elements in this file share the id "{{id}}", which BPMN requires to be unique across a document. Both were imported; the second will be written back under an id Labre mints.',
  ],
  carriedChild: [
    'com.labre.bpmn.import.remark.carried-child',
    '<{{tag}}> has no Labre artefact, so it is kept verbatim on the nearest element that has one. It is not drawn, and no validation rule sees it.',
  ],
  inventedPoolLayout: [
    'com.labre.bpmn.import.remark.invented-pool-layout',
    'The participant "{{name}}" arrived with no diagram, so Labre placed its pool beside the drawing.',
  ],
  inventedLaneLayout: [
    'com.labre.bpmn.import.remark.invented-lane-layout',
    "{{count}} lane(s) arrived with no diagram, so Labre split the pool into equal bands. The proportions are Labre's and not the file's.",
  ],
  undrawnTrigger: [
    'com.labre.bpmn.import.remark.undrawn-trigger',
    '<{{tag}}> names its trigger by reference to "{{ref}}", which Labre does not draw. The event was kept whole rather than drawn as a plain one.',
  ],
  inventedNodeLayout: [
    'com.labre.bpmn.import.remark.invented-node-layout',
    "<{{tag}}> arrived with no diagram, so Labre placed it. Its position is Labre's and not the file's.",
  ],
  singleEndedFlow: [
    'com.labre.bpmn.import.remark.single-ended-flow',
    '<{{tag}}> names only one of its two ends, so there is no arrow to draw between them. It was left out.',
  ],
  danglingFlowEnd: [
    'com.labre.bpmn.import.remark.dangling-flow-end',
    '<{{tag}}> runs to {{ends}}, not drawn on this canvas. The flow is kept whole beside them rather than drawn with a loose end.',
  ],
  undeclaredShape: [
    'com.labre.bpmn.import.remark.undeclared-shape',
    'The diagram draws "{{id}}", which the file does not declare. The shape is kept, and nothing is drawn for it.',
  ],
  noProcessResidue: [
    'com.labre.bpmn.import.remark.no-process-residue',
    'This file declares {{count}} root element(s) and no process to draw, so there was no artefact for them to be kept on. Nothing was imported.',
  ],
  laneDrift: [
    'com.labre.bpmn.import.remark.lane-drift',
    'The file lists this artefact in the lane "{{listedLane}}" and draws it in "{{drawnLane}}". Labre reads the drawing: a lane holds what is drawn inside it.',
  ],
  inventedRouting: [
    'com.labre.bpmn.import.remark.invented-routing',
    '{{count}} flow(s) carry an explicit routing in the file. Labre routes a flow between its two ends and re-routes it whenever they move, so their bend points are not kept.',
  ],
} as const satisfies Record<string, readonly [key: string, english: string]>;

/**
 * The reader's own refusals, as `[key, English]` pairs — thrown via
 * {@link InterchangeImportError}, never returned, because none of these say
 * "this is a file I can partly read" (see `parseDefinitions` and the
 * choreography refusal, below). Same shape and the same reason as
 * {@link BPMN_IMPORT_REMARKS}: one entry per shape of refusal, `{{name}}`
 * holes filled by `InterchangeImportError.messageParams`.
 */
export const BPMN_IMPORT_ERRORS = {
  malformedXml: [
    'com.labre.bpmn.import.error.malformed-xml',
    'This file is not well-formed XML, so no BPMN can be read out of it: {{detail}}',
  ],
  notDefinitions: [
    'com.labre.bpmn.import.error.not-definitions',
    'A BPMN file opens on <definitions>; this one opens on <{{tag}}>.',
  ],
  wrongNamespace: [
    'com.labre.bpmn.import.error.wrong-namespace',
    'This <definitions> is in "{{namespace}}", not in BPMN 2.0\'s ("{{bpmnNamespace}}"). A DMN decision model and a BPMN process open on the same element name and are not the same file.',
  ],
  /**
   * Its OWN entry rather than `wrongNamespace` with the words "no namespace"
   * poured into `{{namespace}}` (#390). That fragment was English prose
   * substituted into a translated sentence — the one shape a `messageParams`
   * hole cannot carry, because the reader is pure and has no `std` to resolve
   * it with. It is also a different FACT, which is what this table is a list
   * of: a `<definitions>` in the wrong namespace names one, a `<definitions>`
   * in none names nothing at all.
   */
  missingNamespace: [
    'com.labre.bpmn.import.error.missing-namespace',
    'This <definitions> declares no namespace, so it does not say it is BPMN 2.0 ("{{bpmnNamespace}}"). A DMN decision model and a BPMN process open on the same element name and are not the same file.',
  ],
  declinedRootKind: [
    'com.labre.bpmn.import.error.declined-root-kind',
    'This file is a BPMN {{kind}}, which Labre does not draw. Only a process or a collaboration can be imported.',
  ],
} as const satisfies Record<string, readonly [key: string, english: string]>;

/**
 * A BPMN 2.0 interchange document, read as a board — the inverse of `export.ts`
 * on the vocabulary Labre draws, and an honest accounting of everything else
 * (`docs/adr/0012`, D1–D6).
 *
 * ## Pure by construction, like its mirror
 *
 * A string in, element PROPS out. No `BlockStdScope`, no surface, no store, no
 * clock, no randomness — this function has no surface to add anything to, and
 * giving it one would cost exactly the property that lets one implementation
 * serve an editor command and a labre-mcp tool (ADR 0012, P3). The caller does
 * the writing.
 *
 * ## What the caller owes, and it is one thing
 *
 * `surface.addElement` mints its own nanoid and ignores any id it is handed —
 * surface identity is Labre's and never the file's (D3) — so a connector's
 * `source` / `target` below name the **source file's** ids rather than surface
 * ones. The caller creates the elements, folds the array into a map from each
 * element's `interchange.bpmn.id` to the id the surface minted for it, and
 * rewrites the two endpoints. Every element a flow can name carries that id, so
 * the map is a fold over the very array this returned.
 *
 * ## The gravitating label, and the second name it needs
 *
 * An event, a gateway or a data shape wears its `name` UNDER the symbol, as a
 * free `bpmn:label` text grouped with it (R38, `bpmnLabelMode`) — the element
 * the palette draws. Imported, that is three elements where the file wrote
 * one: the node (no `text`), the label, and a native `group` holding the two.
 * The label and the group are Labre's and no file ever named them, so they
 * carry no `interchange` payload, and the group cannot point at its children
 * by a source id. The three therefore carry a PROVISIONAL `id`
 * (`bpmn-import-<n>`, UML's arrangement): `surface.addElement` overwrites it,
 * and `materializeInterchangeImport` rewrites the group's `children` through
 * it. The group is written LAST, after what it holds. An export reads the name
 * back through the group (`bpmnBoardFrom`), which is what closes the round
 * trip. An unnamed event stays a bare node: no label is invented.
 *
 * ## Three states, and no fourth
 *
 * Every node of the file is **mapped** (there is a Labre artefact: drawn,
 * editable, re-emitted from the drawing), **carried** (no artefact: kept
 * verbatim in `interchange.bpmn` on the nearest mapped element, invisible on
 * the canvas) or **quarantined** (kept, and deliberately never written back,
 * because re-emitting it would produce a file that contradicts the drawing).
 * Nothing is dropped in silence, and the report says which happened to what.
 *
 * What Labre judges is what Labre can DRAW: a carried element is on no canvas,
 * so no validation rule sees it and no audit counts it. That is correct, and it
 * is the sentence the report has to be read with.
 *
 * ## Reading XML by hand, and why
 *
 * The file is read by the platform's `readXml` and walked through its
 * DOM-shaped view (`xml-element.ts` in the surface package), child by child,
 * namespaces resolved. Not `DOMParser`: the P0 import spike measured this
 * reader on a server, where it needed a DOM installed (jsdom) and grew
 * quadratically with the file — 5.1 s of CPU at 2 000 tasks. Without a DOM it
 * runs in a server function, in labre-mcp and in a unit test alike (ADR 0012,
 * P3 as amended 2026-10-14), in time linear in the file.
 *
 * ## Failure is an exception, not a report
 *
 * A source that is not a readable BPMN document — malformed XML, a root that is
 * not `definitions`, or a `definitions` whose only root is a choreography or a
 * conversation (D1's one refusal) — makes this function THROW. The report's
 * five note kinds are a closed list and not one of them can say "this is not a
 * file I can read"; a result of three zeroes and no elements would claim an
 * empty process where there was none. The command layer catches it and tells
 * the user which of the three it was.
 *
 * ## The loss table
 *
 * Every semantic capability owes one (ADR 0012), and this is `.bpmn`'s. What is
 * INVISIBLE is not what is LOST, and the distinction is the deliverable: a
 * carried fragment is in the document and out of the picture, and only the
 * bottom rows are gone for good.
 *
 * | what                                                        | state       | after a round trip                                  |
 * | ----------------------------------------------------------- | ----------- | --------------------------------------------------- |
 * | the 17 kinds, pools, flat lanes, the 3 edge roles, the DI   | mapped      | drawn, and written back from the drawing            |
 * | element ids (participants, flow nodes, flows, lanes)        | mapped      | given back verbatim — the fixed point (D3)          |
 * | `documentation`, `ioSpecification`, `conditionExpression`, … | carried     | invisible on the canvas, written back in its XSD slot |
 * | `process/@isExecutable="true"`                              | carried     | written back; the `false` this writer mints is overridden |
 * | a flow onto a carried node (a boundary event's error path)  | carried     | never drawn loose, and re-emitted beside the node it runs to |
 * | a `BPMNShape` drawing an element the file does not declare  | carried     | kept under the id it names, and put back on the plane |
 * | loop / multi-instance / compensation markers                | carried     | a plain task on the canvas, still marked in the file |
 * | Analytic elements (boundary, inclusive, event-based, …)     | carried     | not drawn; re-emitted in the flow-element slot it came out of |
 * | `camunda:` / `zeebe:` / `signavio:` extensions              | carried     | re-emitted verbatim, declarations included          |
 * | the file's own prefix for a namespace (`bpmn2:`, `semantic:`) | carried    | re-declared on `definitions`, so the fragments under it parse |
 * | a colour set in bpmn.io (`bioc:`, `color:`)                 | quarantined | imports grey; the colour is kept and not written back |
 * | the body of an expanded sub-process                         | quarantined | drawn collapsed; the body and its DI survive in the document |
 * | lane nesting (`childLaneSet`)                               | quarantined | flat lanes with joined names; the nesting survives  |
 * | `definitions`-level `<import>`                              | quarantined | single-file import only                             |
 * | an edge's explicit `di:waypoint` routing                    | **lost**    | re-routed from the two ends, and it says so; the SIDE each end leaves and enters by is kept, from the first and last waypoint (#777) |
 * | a CARRIED shape's position, once the drawing has moved      | **lost**   | the fragment is verbatim, so it keeps the file's own coordinates while the rest is translated to the plane origin. The export warns; nothing is lost, something is displaced |
 * | an `xmlns:` binding one of Labre's own four prefixes elsewhere | **lost on export** | kept in the document; not written back, because it would rebind the prefix every `dc:Bounds` in the file is under. The fragments carried under it ARE written, and are then read under Labre's binding — reinterpreted rather than lost, which is the worse of the two, so the export warns about both halves |
 * | an `xmlns:` declared on anything but `definitions`               | **lost**   | the reader carries declarations off `definitions` only, so a fragment relying on one scoped to its own ancestor comes back unparseable. bpmn.io and Camunda both hoist to `definitions`, so this is theoretical on a real file |
 * | two pools disagreeing about one `definitions` attribute          | **lost on export** | one value can be written and the last wins; matter carried from the other file is read under it. Both are in the document and the export warns |
 * | a carried element whose id another carried element already claimed | **lost on export** | the first is written and the rest are not — a BPMN id is unique across a document. They stay in the document; the export names them where the two disagree, and writes an exact duplicate once in silence |
 * | the file's `definitions/@id`, `@targetNamespace`, `@exporter` | **lost**  | Labre writes its own                                |
 * | the file's `process/@id`, where a participant names one      | **lost**   | re-minted from the participant's id, which IS kept  |
 * | `laneSet/@id`, `collaboration/@id` and `@name`, `BPMNDiagram/@id`, `BPMNPlane/@id`, every `BPMNShape/@id` and `BPMNEdge/@id`, the folded `dataObject/@id` | **lost** | re-derived from the id its element settled on, which is what makes the fixed point a fixed point (D3) |
 * | a carried fragment's SLOT inside its parent                  | **lost, and re-derived** | the scope records the parent, not the slot; the writer places it from the XSD sequence, which is legal but need not be where the file had it |
 * | a gap or an overlap between two lane bands                   | **lost**   | lanes are weights: Labre lays its bands end to end  |
 * | the plane offset (§12.3)                                    | **lost**   | shape exact, origin at (0, 0) — the export's doing  |
 * | surface identity across a re-import                         | **lost**   | a new board beside the old one, never a merge       |
 *
 * The row that used to be owed is owed no longer: **the carried payload IS
 * re-emitted on export**, into the element its scope names and the slot the
 * XSD puts it in, with the namespace declarations it needs. The property that
 * makes the claim checkable is the mirror of D3's: read a foreign file, write
 * it, read it again, and the carried payloads are identical — a fixed point on
 * matter this library does not understand. `import.unit.spec.ts` pins it.
 *
 * Quarantined material is the deliberate exception and always was: it is kept
 * in the document and never written back, so a second read of an exported file
 * holds none of it. That is not a gap in the round trip, it is D5.
 */

/* ── The inverse of the export's tables ───────────────────────────────── */

/** The key {@link BPMN_KIND_OF_XML} is read by: an element and its trigger. */
function xmlKindKey(element: string, eventDefinition?: string): string {
  return `${element}#${eventDefinition ?? ''}`;
}

/**
 * `startEvent` + `messageEventDefinition` → `startEventMessage`, and the
 * sixteen other answers.
 *
 * DERIVED from {@link BPMN_XML_OF_KIND} rather than typed out a second time,
 * which is the only arrangement in which the two directions cannot drift: a
 * kind added to the pack gains its reading the moment it gains its writing, and
 * an element name corrected in the table is corrected in both. The inverse of
 * that table is not a function in general — `startEvent` alone is four kinds —
 * so the key is the PAIR (element name, event definition), which is exactly
 * what the table tells them apart by.
 *
 * That the pair is injective — seventeen kinds, seventeen distinct keys — is a
 * property of the table rather than of this code, so the spec asserts it
 * instead of this line assuming it.
 */
export const BPMN_KIND_OF_XML: ReadonlyMap<string, BpmnNodeKind> = new Map(
  (Object.entries(BPMN_XML_OF_KIND) as [BpmnNodeKind, BpmnXmlMapping][]).map(
    ([kind, mapping]) => [
      xmlKindKey(mapping.element, mapping.eventDefinition),
      kind,
    ]
  )
);

/**
 * The three edge elements, and the role each one IS.
 *
 * A role is a statement (`docs/adr/0010`), and an imported edge makes the same
 * statement a drawn one does: the file said `messageFlow`, so the arrow says
 * "sends a message to". Nothing here invents a role for an untyped edge —
 * there is no such thing in BPMN, where every connecting object is one of
 * these three.
 */
// No prototype: it is read by a name the file chose, and `<constructor>` is
// one (security review, 2026-10-14).
const EDGE_ROLE_OF_ELEMENT: Readonly<Record<string, string>> = Object.assign(
  Object.create(null) as Record<string, string>,
  {
    sequenceFlow: BPMN_ROLE.sequenceFlow,
    messageFlow: BPMN_ROLE.messageFlow,
    association: BPMN_ROLE.association,
  }
);

/**
 * The colour extensions D5 quarantines (case 1), by namespace and by prefix.
 *
 * bpmn.io's own `bioc:` and the OMG's non-normative colour extension. They
 * collide with `strokeColor` / `fillColor`, which Labre owns and the user can
 * change from the shape toolbar — so writing a stale `bioc:fill` back beside a
 * recoloured shape would produce a file that disagrees with itself. Adopting
 * them as real colours would lift the case out of quarantine in both directions
 * at once, and is a chantier of its own (ADR 0012, non-goals).
 */
const COLOUR_NS = new Set([
  'http://bpmn.io/schema/bpmn/biocolor/1.0',
  'http://www.omg.org/spec/BPMN/non-normative/color/1.0',
]);
const COLOUR_PREFIX = new Set(['bioc', 'color']);

/** The four reasons a fragment is kept and not written back (D5). Closed. */
export const BPMN_QUARANTINE_REASON = {
  colour:
    'A vendor colour extension. Labre owns the stroke and the fill of the shape ' +
    'it was on, so writing it back beside a recoloured artefact would produce a ' +
    'file that disagrees with itself.',
  expanded:
    'The body of an expanded sub-process. Labre draws the collapsed form, and a ' +
    'body written under a shape flagged collapsed is a model and a diagram that ' +
    'contradict each other. It stays in the page.',
  nestedLanes:
    'A nested lane set. A Labre pool is one flat list of bands, so the leaves ' +
    'were imported carrying their whole path as a name; writing the nesting back ' +
    'alongside them would describe the pool twice.',
  imported:
    'A `definitions`-level <import>. Labre reads one file (§15.3.1 asks for a ' +
    'self-contained set), so writing this back would claim a resolution of ' +
    'another document that never happened.',
} as const;

/**
 * {@link BPMN_QUARANTINE_REASON}'s own i18n keys, one per reason.
 *
 * A SEPARATE table rather than folding the key into each reason string
 * (`BPMN_IMPORT_REMARKS`'s `[key, english]` shape): `BPMN_QUARANTINE_REASON`'s
 * plain strings are ALSO written verbatim into
 * `ForeignInterchange.quarantined[].reason` — a DATA field the reader hands
 * the writer, never re-emitted, never shown, and pinned in
 * `import.unit.spec.ts` as the literal English text — so it cannot become a
 * tuple without breaking that contract. Only the REPORT note (`messageKey`
 * below) is resolved through the host's catalogue; the carried `reason` data
 * stays English, exactly as it always has.
 */
export const BPMN_QUARANTINE_REASON_KEY: Record<
  keyof typeof BPMN_QUARANTINE_REASON,
  string
> = {
  colour: 'com.labre.bpmn.import.quarantine.colour',
  expanded: 'com.labre.bpmn.import.quarantine.expanded',
  nestedLanes: 'com.labre.bpmn.import.quarantine.nested-lanes',
  imported: 'com.labre.bpmn.import.quarantine.imported',
};

/**
 * The children of an activity that are NOT its body.
 *
 * They describe the activity itself — its documentation, its extensions, its
 * loop marker, its data plumbing — so they are carried and written back like
 * any other unmodelled child. Everything else inside an activity the diagram
 * flags `isExpanded="true"` is the flow drawn INSIDE it, which is the thing
 * D5 case 2 is about.
 */
const NOT_A_BODY = new Set([
  'documentation',
  'extensionElements',
  'incoming',
  'outgoing',
  'ioSpecification',
  'property',
  'dataInputAssociation',
  'dataOutputAssociation',
  'multiInstanceLoopCharacteristics',
  'standardLoopCharacteristics',
]);

/* ── Reading the tree by hand ─────────────────────────────────────────── */

/** The element children of `node`, in document order. */
function childrenOf(node: XmlElement): XmlElement[] {
  return node.children;
}

/** Every element under `node`, at any depth, in document order. */
function descendantsOf(node: XmlElement): XmlElement[] {
  return node.descendants();
}

/** Is this element in the BPMN MODEL namespace, whatever prefix it wears? */
function isModel(element: XmlElement): boolean {
  return element.namespaceURI === BPMN_NS.model;
}

/** MODEL-namespaced children with this local name, in document order. */
function modelChildren(parent: XmlElement, local: string): XmlElement[] {
  return childrenOf(parent).filter(
    child => isModel(child) && child.localName === local
  );
}

/** The first MODEL child with this local name, if any. */
function modelChild(parent: XmlElement, local: string): XmlElement | undefined {
  return modelChildren(parent, local)[0];
}

/** An attribute, or `undefined` — never `null`, which reads as a value. */
function attrOf(element: XmlElement, name: string): string | undefined {
  const value = element.getAttribute(name);
  return value === null ? undefined : value;
}

/** The prefix of a qualified name, `''` when it has none. */
function prefixOf(qualified: string): string {
  const colon = qualified.indexOf(':');
  return colon < 0 ? '' : qualified.slice(0, colon);
}

/** Is this attribute one of the colour extensions D5 quarantines? */
function isColourAttr(attr: XmlAttribute): boolean {
  return (
    (attr.namespaceURI !== null && COLOUR_NS.has(attr.namespaceURI)) ||
    COLOUR_PREFIX.has(prefixOf(attr.name))
  );
}

/**
 * One element, back as XML text — the verbatim form D1 promises for anything
 * carried or quarantined.
 *
 * Serialized here rather than through `outerHTML`, for two halves of one
 * reason: `outerHTML` is an HTML serializer in several DOM implementations
 * (void elements, lower-cased names, attribute newlines left raw), and what is
 * stored here is a document VALUE that a later export has to be able to write
 * back character for character. Prefixes are kept exactly as the file spelled
 * them, because a `camunda:properties` fragment only means anything under the
 * declaration its `definitions` carried — which is why those declarations are
 * carried too (see the residue, below).
 *
 * Escaping is `export.ts`'s own, so a fragment stored by this reader and a name
 * written by that writer treat a newline in an attribute value the same way
 * (XML 1.0 §3.3.3 — only a character reference survives normalization).
 */
function fragmentOf(element: XmlElement): string {
  const head = (node: XmlNode) =>
    `<${node.name}${Object.entries(node.attrs)
      .map(([name, value]) => ` ${name}="${escapeAttr(value)}"`)
      .join('')}`;

  // An explicit stack: a quarantined fragment is as deep as the file made it.
  const stack: { node: XmlNode; parts: string[]; next: number }[] = [
    { node: element.node, parts: [], next: 0 },
  ];
  let written = '';
  while (stack.length > 0) {
    const frame = stack[stack.length - 1];
    const content = frame.node.content ?? frame.node.children;
    if (frame.next < content.length) {
      const entry = content[frame.next];
      frame.next += 1;
      if (!('kind' in entry)) {
        stack.push({ node: entry, parts: [], next: 0 });
      } else if (entry.kind === 'text') {
        frame.parts.push(escapeText(entry.value));
      } else if (entry.kind === 'comment') {
        // A comment inside a vendor extension is documentation somebody wrote
        // by hand, and dropping it while promising the fragment back
        // "character for character" would make that promise false in the one
        // place a human would notice.
        frame.parts.push(`<!--${entry.value}-->`);
      } else {
        frame.parts.push(`<?${entry.target} ${entry.data}?>`);
      }
      continue;
    }
    stack.pop();
    const { node, parts } = frame;
    const text =
      parts.length === 0
        ? `${head(node)} />`
        : `${head(node)}>${parts.join('')}</${node.name}>`;
    const parent = stack[stack.length - 1];
    if (parent) parent.parts.push(text);
    else written = text;
  }
  return written;
}

/**
 * The document, or an exception naming what is wrong with it.
 *
 * `readXml` never throws: it reads what it can and says what it had to
 * recover from. Anything it recovered from is refused here, with its first
 * remark as the detail, as `DOMParser` refused it before. A `DOCTYPE` is not
 * an error: it is skipped, and no entity it declares is ever expanded, so a
 * `&name;` it declares stays those characters (the spike's billion-laughs and
 * XXE files, `__tests__/import-hostile.unit.spec.ts`).
 */
function parseDefinitions(source: string): XmlElement {
  const { document, root } = readXmlElement(source, { conformant: true });
  const [complaint] = document.notes;
  if (complaint !== undefined) {
    const detail = complaint.slice(0, 200);
    throw new InterchangeImportError(
      `This file is not well-formed XML, so no BPMN can be read out of it: ${detail}`,
      {
        messageKey: BPMN_IMPORT_ERRORS.malformedXml[0],
        messageParams: { detail },
      }
    );
  }
  if (!root || root.localName !== 'definitions') {
    const tag = root?.localName ?? 'nothing';
    throw new InterchangeImportError(
      `A BPMN file opens on <definitions>; this one opens on <${tag}>.`,
      {
        messageKey: BPMN_IMPORT_ERRORS.notDefinitions[0],
        messageParams: { tag },
      }
    );
  }
  // The NAMESPACE, not the element name — `<definitions>` is also the root of a
  // DMN decision model, and of anything else built on the same OMG scaffolding.
  // Without this a `.dmn` imports as an empty board, which is exactly the
  // "three zeroes claiming an empty process" this reader refuses to return.
  if (root.namespaceURI !== BPMN_NS.model) {
    // Two facts, two refusals: a namespace this reader can quote back, and no
    // namespace at all. The second used to borrow the first's sentence with
    // the English words "no namespace" poured into its `{{namespace}}` hole,
    // which put a fragment of English inside a translated sentence (#390).
    const namespace = root.namespaceURI;
    if (namespace === null) {
      throw new InterchangeImportError(
        `This <definitions> declares no namespace, so it does not say it is ` +
          `BPMN 2.0 ("${BPMN_NS.model}"). A DMN decision model and a BPMN ` +
          `process open on the same element name and are not the same file.`,
        {
          messageKey: BPMN_IMPORT_ERRORS.missingNamespace[0],
          messageParams: { bpmnNamespace: BPMN_NS.model },
        }
      );
    }
    throw new InterchangeImportError(
      `This <definitions> is in "${namespace}", not ` +
        `in BPMN 2.0's ("${BPMN_NS.model}"). A DMN decision model and a BPMN ` +
        `process open on the same element name and are not the same file.`,
      {
        messageKey: BPMN_IMPORT_ERRORS.wrongNamespace[0],
        messageParams: { namespace, bpmnNamespace: BPMN_NS.model },
      }
    );
  }
  return root;
}

/* ── The diagram ──────────────────────────────────────────────────────── */

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface DiShape {
  bounds: Rect | null;
  /** Position in the plane, which is the order the drawing is stacked in. */
  index: number;
  element: XmlElement;
}

interface DiEdge {
  waypoints: number;
  /** The waypoints that parse, in order: the ends say the sides (#777). */
  points: Point[];
  index: number;
  element: XmlElement;
}

type Point = readonly [number, number];

/** A `dc:Bounds` child, as four numbers — `null` when it has none, or junk. */
function boundsOf(shape: XmlElement): Rect | null {
  const box = childrenOf(shape).find(
    child => child.namespaceURI === BPMN_NS.dc && child.localName === 'Bounds'
  );
  if (!box) return null;
  const numbers = ['x', 'y', 'width', 'height'].map(name =>
    Number(attrOf(box, name) ?? Number.NaN)
  );
  if (numbers.some(value => !Number.isFinite(value))) return null;
  return { x: numbers[0], y: numbers[1], w: numbers[2], h: numbers[3] };
}

/** A `di:waypoint` as two numbers — `null` when either is missing or junk. */
function pointOf(waypoint: XmlElement): Point | null {
  const x = Number(attrOf(waypoint, 'x') ?? Number.NaN);
  const y = Number(attrOf(waypoint, 'y') ?? Number.NaN);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return [x, y];
}

/** A connector end's anchor, a fraction of its element's box. */
type Anchor = [number, number];

/**
 * Inside this fraction of a box's half-extent, on both axes, a waypoint names
 * no side: Signavio writes a flow's ends at the two centres, and a point that
 * deep in the shape is an aim, not an exit.
 */
const INSIDE_HALF = 0.5;

/** Below this, two normalised distances are a tie: the point is on a corner. */
const CORNER_TIE = 1e-6;

/** Halfway along a box's side, and across it: a side midpoint, the centre. */
const MID = 0.5;

/**
 * The kinds a connector attaches to at the centre only, so a flow end on them
 * names no side. A copy of the `true` rows of `BPMN_CENTRE_ANCHORED`
 * (`affine-model`), because importing that value would pull the model — Yjs,
 * nanoid — into the headless `./interchange` entry
 * (`interchange-headless.unit.spec.ts`); `import-flow-sides.unit.spec.ts`
 * holds the two equal.
 */
export const BPMN_CENTRE_ONLY_KINDS: ReadonlySet<BpmnNodeKind> = new Set([
  'group',
]);

/** A fresh centre anchor, what every flow end was before #777. */
const centreAnchor = (): Anchor => [MID, MID];

/**
 * The anchor a flow end is pinned to, read off the waypoint where it touches
 * its element (#777).
 *
 * Losing an edge's BENDS is a documented loss (the loss table), but the SIDE a
 * flow leaves and enters by is most of a BPMN layout and survives re-routing.
 * The side is the axis on which the waypoint lies furthest out, measured in
 * half-extents so a diamond and a circle read like their box; on an exact
 * corner the segment the flow runs along breaks the tie, and a 45° segment
 * goes horizontal, the way a process reads.
 *
 * A FLOW OBJECT snaps to the side's midpoint, exactly: on a gateway that is
 * the vertex, on an event the cardinal point, and only those four literals
 * get the connector's own exit tangent (`getConnectableRelativePosition`,
 * `gfx/connector`). A POOL keeps the file's offset along the side: it is
 * wide, and two message flows meet one side at two places.
 *
 * `[0.5, 0.5]` — the centre, which is what every end was before — for a
 * degenerate box or a waypoint in the inner half of the shape.
 */
function flowEndAnchor(
  box: Rect,
  point: Point,
  toward: Point,
  pool: boolean
): Anchor {
  if (box.w <= 0 || box.h <= 0) return centreAnchor();
  const [cx, cy] = [box.x + box.w * MID, box.y + box.h * MID];
  const nx = (point[0] - cx) / (box.w * MID);
  const ny = (point[1] - cy) / (box.h * MID);
  if (Math.abs(nx) < INSIDE_HALF && Math.abs(ny) < INSIDE_HALF) {
    return centreAnchor();
  }
  const horizontal =
    Math.abs(Math.abs(nx) - Math.abs(ny)) > CORNER_TIE
      ? Math.abs(nx) > Math.abs(ny)
      : Math.abs(toward[0] - point[0]) >= Math.abs(toward[1] - point[1]);
  const along = (offset: number, extent: number) =>
    pool ? Math.min(1, Math.max(0, offset / extent)) : MID;
  return horizontal
    ? [nx < 0 ? 0 : 1, along(point[1] - box.y, box.h)]
    : [along(point[0] - box.x, box.w), ny < 0 ? 0 : 1];
}

/** Whether a DI child is the shape's `bpmndi:BPMNLabel`. */
function isBpmnLabel(child: XmlElement): boolean {
  return (
    child.namespaceURI === BPMN_NS.bpmndi && child.localName === 'BPMNLabel'
  );
}

/**
 * Beyond this, a coordinate or a size is not a drawing but a file trying to
 * push a name somewhere nobody will ever scroll to (or overflow a renderer
 * on the way): a million units is two orders of magnitude past the widest
 * process bpmn.io's own examples draw.
 */
const MAX_LABEL_EXTENT = 1_000_000;

/**
 * The box a shape's `BPMNLabel` places its name in — `null` when it has none,
 * or one this reader refuses: not finite, empty or negative, or absurdly far
 * (ADR 0029, amendment of 2026-11-04). A refused box is no box, and the label
 * falls back to the pack's own place under the symbol; it is never clamped,
 * because a clamped box would be a position nobody drew.
 */
function labelBoundsOf(shape: XmlElement): Rect | null {
  const label = childrenOf(shape).find(isBpmnLabel);
  if (!label) return null;
  const box = boundsOf(label);
  if (!box) return null;
  if (box.w <= 0 || box.h <= 0) return null;
  if (
    [box.x, box.y, box.w, box.h].some(
      value => Math.abs(value) > MAX_LABEL_EXTENT
    )
  ) {
    return null;
  }
  return box;
}

/**
 * Every `BPMNShape` and `BPMNEdge` of the document, keyed by what it draws.
 *
 * All planes of all diagrams, flattened, first occurrence winning:
 * `bpmnElement` is an id and an id is document-unique, so two shapes for one
 * element is a contradiction in the source rather than a case to model. A file
 * carrying a second diagram for an expanded sub-process therefore contributes
 * its shapes here, and the sub-process body is quarantined all the same — the
 * DI follows whatever it describes.
 *
 * The INDEX is what makes the round trip a fixed point: the exporter writes
 * shapes in document order, so reading them back in plane order is what lets
 * the export after an import land on the bytes of the export before it.
 */
function diagramIndex(definitions: XmlElement): {
  shapes: Map<string, DiShape>;
  edges: Map<string, DiEdge>;
} {
  const shapes = new Map<string, DiShape>();
  const edges = new Map<string, DiEdge>();
  let index = 0;

  for (const diagram of childrenOf(definitions)) {
    if (
      diagram.namespaceURI !== BPMN_NS.bpmndi ||
      diagram.localName !== 'BPMNDiagram'
    ) {
      continue;
    }
    for (const plane of childrenOf(diagram)) {
      if (
        plane.namespaceURI !== BPMN_NS.bpmndi ||
        plane.localName !== 'BPMNPlane'
      ) {
        continue;
      }
      for (const child of childrenOf(plane)) {
        if (child.namespaceURI !== BPMN_NS.bpmndi) continue;
        const target = attrOf(child, 'bpmnElement');
        if (target === undefined) continue;
        if (child.localName === 'BPMNShape' && !shapes.has(target)) {
          shapes.set(target, {
            bounds: boundsOf(child),
            index: index++,
            element: child,
          });
        } else if (child.localName === 'BPMNEdge' && !edges.has(target)) {
          const waypoints = childrenOf(child).filter(
            point =>
              point.namespaceURI === BPMN_NS.di &&
              point.localName === 'waypoint'
          );
          edges.set(target, {
            waypoints: waypoints.length,
            points: waypoints
              .map(pointOf)
              .filter((point): point is Point => point !== null),
            index: index++,
            element: child,
          });
        }
      }
    }
  }

  return { shapes, edges };
}

/* ── What the reader is building ──────────────────────────────────────── */

/** One element on its way to the surface, with what it is carrying. */
interface Draft {
  props: SerializedElementProps;
  payload: ForeignInterchange;
  /** Where it sits in the DRAWING; `Infinity` for anything undrawn. */
  order: number;
  /**
   * `label` and `group` are the gravitating label's two elements (see the
   * module comment): Labre's own, never an artefact of the file, and
   * therefore never counted as mapped.
   */
  kind: 'pool' | 'node' | 'edge' | 'label' | 'group';
  /** Set when the file gave this shape no bounds: D4's swept position. */
  needsLayout?: { w: number; h: number };
  /** A label's node: the label is placed under it once the node has a box. */
  follows?: Draft;
}

/** One resolved lane band, and what the file claimed was in it. */
interface Band {
  lane: BpmnLane;
  rect: Rect | null;
  refs: string[];
}

/**
 * The attributes the reader UNDERSTANDS, per element — and therefore the ones
 * it does not carry, because they are already in the drawing.
 *
 * The default row is the honest one: an `id` and a `name` are the model
 * everywhere in this format, and everything else on an element Labre draws is
 * something Labre does not model and must not lose.
 */
// No prototype, like `EDGE_ROLE_OF_ELEMENT`: `READ_ATTRS.constructor` was a
// function, and `.includes` on it the untyped TypeError the review found.
const READ_ATTRS: Readonly<Record<string, readonly string[]>> = Object.assign(
  Object.create(null) as Record<string, readonly string[]>,
  {
    definitions: [
      'id',
      'name',
      'targetNamespace',
      'exporter',
      'exporterVersion',
    ],
    participant: ['id', 'name', 'processRef'],
    process: ['id', 'name', 'isExecutable'],
    lane: ['id', 'name'],
    laneSet: ['id', 'name'],
    textAnnotation: ['id', 'textFormat'],
    group: ['id', 'categoryValueRef'],
    dataObjectReference: ['id', 'name', 'dataObjectRef'],
    sequenceFlow: ['id', 'name', 'sourceRef', 'targetRef'],
    messageFlow: ['id', 'name', 'sourceRef', 'targetRef'],
    // `associationDirection` is read only when it says what the exporter would
    // write anyway; see the edge reader for the other values.
    association: [
      'id',
      'name',
      'sourceRef',
      'targetRef',
      'associationDirection',
    ],
    '': ['id', 'name'],
  }
);

/** What a `BPMNShape` says that the drawing already carries. */
const READ_SHAPE_ATTRS = [
  'id',
  'bpmnElement',
  'isExpanded',
  'isMarkerVisible',
  'isHorizontal',
];

/** How far off to the side an undrawn artefact is swept, and on what grid. */
const SWEEP_GAP = 160;
const SWEEP_STEP = 200;
const SWEEP_COLUMNS = 4;
/** The margin between a minted pool's plot and the work inside it. */
const MINTED_POOL_PADDING = 40;
/** Between two nodes seated side by side in one lane. */
const LANE_NODE_GAP = 60;

/**
 * The connector a role is drawn as — the styles the tools arm, one table
 * (`bpmnConnectorProps`). A role this reader does not know keeps its own name
 * and takes the sequence flow's line.
 */
function connectorProps(role: string): SerializedElementProps {
  const edge =
    role === BPMN_ROLE.messageFlow
      ? 'messageFlow'
      : role === BPMN_ROLE.association
        ? 'association'
        : 'sequenceFlow';
  return { ...bpmnConnectorProps(edge), role };
}

/**
 * The version of the format this file declares (ADR 0012, P2 as amended).
 *
 * Always `2.0` and never the namespace URI itself: `parseDefinitions` has
 * already refused anything that is not in BPMN 2.0's MODEL namespace, so there
 * is no case in which a foreign URI could leak out of here into a UI that would
 * render it as a version.
 */
function sourceVersionOf(definitions: XmlElement): string | undefined {
  const version = '2.0';
  const exporter = attrOf(definitions, 'exporter');
  if (exporter === undefined) return version;
  const exporterVersion = attrOf(definitions, 'exporterVersion');
  return `${version} (${[exporter, exporterVersion].filter(Boolean).join(' ')})`;
}

/** `[x,y,w,h]` back off a draft that already has one. */
function boundOf(draft: Draft): Bound {
  return Bound.deserialize(String(draft.props.xywh));
}

/**
 * Where the file placed nothing (D4).
 *
 * A shape with no `dc:Bounds` is still imported — it is in the model, and a
 * model element the reader can draw is not a thing to drop — but its position
 * is Labre's and the report says so.
 *
 * A node a lane names (`flowNodeRef`) is SEATED in that lane's band
 * ({@link seatInLanes}): a pool's plot is what decides which lane an artefact is
 * in, so a node swept beside the drawing would come back out of a file in no
 * lane and outside its process (recette 2026-12-04). Every other undrawn shape
 * is swept onto a grid to the RIGHT of everything the file did place, in
 * document order, so the same file always lands the same board and nothing an
 * author drew is covered by something they did not.
 */
function layOutTheUndrawn(
  drafts: readonly Draft[],
  minted: Draft | undefined,
  laneBands: ReadonlyMap<Draft, readonly Band[]>
) {
  const seats = lanesToSeat(drafts, laneBands);
  const seated = new Set([...seats.values()].flat(2));
  const awaitsSeat = (draft: Draft) =>
    seated.has(draft) ||
    (draft.follows !== undefined && seated.has(draft.follows));

  // A label counts as placed when its node was: it hangs under a box the file
  // drew, and the sweep must not land something on top of it. A group has no
  // box of its own, and an edge is routed between its ends.
  const placed = drafts.filter(
    draft =>
      draft.needsLayout === undefined &&
      draft.follows?.needsLayout === undefined &&
      draft !== minted &&
      draft.kind !== 'edge' &&
      draft.kind !== 'group'
  );
  const boxes = placed.map(boundOf);
  const maxX =
    boxes.length > 0
      ? boxes
          .map(box => box.x + box.w)
          .reduce((a, b) => Math.max(a, b), -Infinity)
      : 0;
  const minY =
    boxes.length > 0
      ? boxes.map(box => box.y).reduce((a, b) => Math.min(a, b), Infinity)
      : 0;

  let seat = 0;
  for (const draft of drafts) {
    if (!draft.needsLayout || seated.has(draft)) continue;
    const column = seat % SWEEP_COLUMNS;
    const row = Math.floor(seat / SWEEP_COLUMNS);
    seat++;
    draft.props.xywh = new Bound(
      maxX + SWEEP_GAP + column * SWEEP_STEP,
      minY + row * SWEEP_STEP,
      draft.needsLayout.w,
      draft.needsLayout.h
    ).serialize();
  }
  followLabels(drafts);

  // The pool minted for a file that had no participant (D6) is sized to hold
  // everything placed so far: a pool's plot is what decides which artefacts
  // are in it, and an artefact drawn outside every plot would be exported back
  // into a process of its own. The labels are inside too, or a name would hang
  // below the frame of the process it names. What its lanes seat comes after,
  // inside the frame this decides, which the seating then only grows.
  const inside = minted
    ? drafts
        .filter(
          draft =>
            draft !== minted &&
            !awaitsSeat(draft) &&
            (draft.kind === 'node' || draft.kind === 'label')
        )
        .map(boundOf)
    : [];
  if (minted && inside.length > 0) {
    const left =
      inside.map(box => box.x).reduce((a, b) => Math.min(a, b), Infinity) -
      MINTED_POOL_PADDING;
    const top =
      inside.map(box => box.y).reduce((a, b) => Math.min(a, b), Infinity) -
      MINTED_POOL_PADDING;
    const right =
      inside
        .map(box => box.x + box.w)
        .reduce((a, b) => Math.max(a, b), -Infinity) + MINTED_POOL_PADDING;
    const bottom =
      inside
        .map(box => box.y + box.h)
        .reduce((a, b) => Math.max(a, b), -Infinity) + MINTED_POOL_PADDING;
    minted.props.xywh = new Bound(
      // The name band is drawn INSIDE the frame and is not part of the plot, so
      // the frame starts a band's width further left than the work does.
      left - POOL_BAND_WIDTH,
      top,
      right - left + POOL_BAND_WIDTH,
      bottom - top
    ).serialize();
  }

  for (const [pool, rows] of seats) {
    seatInLanes(drafts, pool, laneBands.get(pool) ?? [], rows, minted, seated);
  }
  followLabels(drafts);
}

/** A label follows its node, so a laid-out event keeps its name under it. */
function followLabels(drafts: readonly Draft[]) {
  for (const draft of drafts) {
    if (!draft.follows?.needsLayout) continue;
    const node = boundOf(draft.follows);
    const { x, y } = bpmnLabelBoxUnder(node.x + node.w / 2, node.y + node.h);
    const label = boundOf(draft);
    draft.props.xywh = new Bound(x, y, label.w, label.h).serialize();
  }
}

/**
 * For each pool with lanes, the undrawn nodes each of its bands names, top to
 * bottom. A node two lanes name is seated by the first, as the walk met them.
 */
function lanesToSeat(
  drafts: readonly Draft[],
  laneBands: ReadonlyMap<Draft, readonly Band[]>
): Map<Draft, Draft[][]> {
  const nodeOf = new Map(
    drafts
      .filter(draft => draft.kind === 'node' && draft.payload.id !== undefined)
      .map(draft => [draft.payload.id as string, draft] as const)
  );
  const claimed = new Set<Draft>();
  const seats = new Map<Draft, Draft[][]>();
  for (const [pool, bands] of laneBands) {
    const rows = bands.map(band =>
      band.refs
        .map(ref => nodeOf.get(ref))
        .filter((draft): draft is Draft => {
          if (!draft?.needsLayout || claimed.has(draft)) return false;
          claimed.add(draft);
          return true;
        })
    );
    if (rows.some(row => row.length > 0)) seats.set(pool, rows);
  }
  return seats;
}

/**
 * Seat the undrawn nodes of `pool`'s lanes in their bands, the way an author
 * lays out a lane: each node centred on its band's centre line, so a row of
 * events, tasks and gateways shares one axis and the flows between them run
 * straight; after the last node already drawn in that band; and in the column
 * of its rank along the sequence flows (its longest path from a node nothing
 * flows into), so a task in one lane sits after the step in the lane above it
 * that it follows. A node pushed right by its neighbour keeps its row.
 *
 * A pool whose frame Labre chose (minted, or a participant the file did not
 * draw) grows to hold what it seats: a band as tall as its tallest node and
 * that node's name, the frame as wide as its longest row. A frame the FILE
 * drew is the file's and is not rewritten (D4): its bands seat what they can.
 *
 * ponytail: two nodes of one rank in one lane go side by side, not stacked,
 * and there is no crossing reduction; the upgrade is a layered layout here,
 * the one place an undrawn lane is laid out.
 */
function seatInLanes(
  drafts: readonly Draft[],
  pool: Draft,
  bands: readonly Band[],
  rows: readonly Draft[][],
  minted: Draft | undefined,
  seated: ReadonlySet<Draft>
) {
  const frame = boundOf(pool);
  const grows = pool === minted || pool.needsLayout !== undefined;
  const total = bands.reduce((sum, band) => sum + band.lane.size, 0);
  if (!(total > 0) || !(frame.h > 0)) return;

  const labelOf = new Map(
    drafts
      .filter(draft => draft.follows !== undefined)
      .map(draft => [draft.follows as Draft, draft] as const)
  );
  // What a seated node needs above and below its centre line: half its height,
  // and under it the name a gravitating label hangs there.
  const below = (node: Draft) => {
    const label = labelOf.get(node);
    const room = label ? BPMN_LABEL_GAP + boundOf(label).h : 0;
    return boundOf(node).h / 2 + room;
  };
  const heights = bands.map((band, i) => {
    const share = (frame.h * band.lane.size) / total;
    if (!grows) return share;
    const need = rows[i].reduce(
      (most, node) => Math.max(most, 2 * (below(node) + MINTED_POOL_PADDING)),
      0
    );
    return Math.max(share, need);
  });
  const tops = heights.map((_, i) =>
    heights.slice(0, i).reduce((sum, h) => sum + h, frame.y)
  );

  const pending = rows.flat();
  const rank = flowRanks(drafts, pending);
  const column =
    pending.reduce((most, node) => Math.max(most, boundOf(node).w), 0) +
    LANE_NODE_GAP;
  const left =
    frame.x + POOL_BAND_WIDTH + POOL_LANE_BAND_WIDTH + MINTED_POOL_PADDING;
  // Whatever already has its place — drawn by the file, or swept — and not
  // what a lane is still to seat, which waits at the origin.
  const placedNodes = drafts.filter(
    draft => draft.kind === 'node' && !seated.has(draft)
  );

  let right = frame.x + frame.w - MINTED_POOL_PADDING;
  rows.forEach((row, i) => {
    const top = tops[i];
    const height = heights[i];
    const centre = top + height / 2;
    // After the last node already in the band: the row continues.
    let cursor = placedNodes
      .map(boundOf)
      .filter(box => {
        const cy = box.y + box.h / 2;
        const cx = box.x + box.w / 2;
        return (
          cy >= top &&
          cy <= top + height &&
          cx >= frame.x &&
          cx <= frame.x + frame.w
        );
      })
      .reduce(
        (most, box) => Math.max(most, box.x + box.w + LANE_NODE_GAP),
        left
      );
    const ordered = row
      .map((node, index) => ({ node, index }))
      .sort(
        (a, b) =>
          (rank.get(a.node) ?? 0) - (rank.get(b.node) ?? 0) || a.index - b.index
      )
      .map(entry => entry.node);
    for (const node of ordered) {
      const box = boundOf(node);
      const x = Math.max(
        left +
          (rank.get(node) ?? 0) * column +
          (column - LANE_NODE_GAP - box.w) / 2,
        cursor
      );
      node.props.xywh = new Bound(
        x,
        centre - box.h / 2,
        box.w,
        box.h
      ).serialize();
      cursor = x + box.w + LANE_NODE_GAP;
      right = Math.max(right, x + box.w);
    }
  });

  if (!grows) return;
  bands.forEach((band, i) => {
    band.lane.size = heights[i];
  });
  pool.props.xywh = new Bound(
    frame.x,
    frame.y,
    right + MINTED_POOL_PADDING - frame.x,
    heights.reduce((sum, h) => sum + h, 0)
  ).serialize();
}

/**
 * Each of `nodes`' rank along the sequence flows between them: its longest
 * path from one nothing flows into. Bounded by the node count, so a loop
 * ends.
 */
function flowRanks(
  drafts: readonly Draft[],
  nodes: readonly Draft[]
): Map<Draft, number> {
  const bySource = new Map(
    nodes.map(node => [node.payload.id as string, node] as const)
  );
  const flows = drafts
    .filter(
      draft =>
        draft.kind === 'edge' && draft.props.role === BPMN_ROLE.sequenceFlow
    )
    .map(draft => {
      const ends = draft.props as {
        source?: { id?: string };
        target?: { id?: string };
      };
      return [
        bySource.get(ends.source?.id ?? ''),
        bySource.get(ends.target?.id ?? ''),
      ] as const;
    })
    .filter((ends): ends is readonly [Draft, Draft] =>
      ends.every(end => end !== undefined)
    );
  const rank = new Map(nodes.map(node => [node, 0]));
  for (let pass = 0; pass < nodes.length; pass++) {
    const raised = flows.filter(([from, to]) => {
      const next = (rank.get(from) ?? 0) + 1;
      if ((rank.get(to) ?? 0) >= next) return false;
      rank.set(to, next);
      return true;
    });
    if (raised.length === 0) break;
  }
  return rank;
}

/* ── The reader ───────────────────────────────────────────────────────── */

/**
 * Read a BPMN 2.0 interchange document as element props plus a report.
 *
 * See the module comment for the contract, and `docs/adr/0012` D1–D6 for why it
 * is this contract and not a shorter one.
 */
export function importBpmnXml(
  source: string,
  context: InterchangeImportContext = {}
): InterchangeImportResult {
  // The caller's name has no landing place in an array of elements: what a
  // board is CALLED is the document's, not any element's. A caller that wants
  // to name the doc after the file reads `collaboration/@name` itself.
  void context;

  const definitions = parseDefinitions(source);
  const { shapes, edges: diEdges } = diagramIndex(definitions);

  const notes: InterchangeNote[] = [];
  const note = (entry: InterchangeNote) => notes.push(entry);
  let carried = 0;
  let quarantined = 0;
  let explicitRoutes = 0;

  const drafts: Draft[] = [];
  /** The provisional names a gravitating label's group is wired by. */
  let provisional = 0;
  const mint = () => `bpmn-import-${++provisional}`;
  const seenSourceIds = new Set<string>();
  /** Source ids that became an artefact a flow may attach to: pools and nodes. */
  const mappedSourceIds = new Set<string>();
  /** Source ids kept verbatim on some element instead: never a connector end. */
  const carriedSourceIds = new Set<string>();
  /** Every source id whose diagram element this reader consumed or kept. */
  const drawnSourceIds = new Set<string>();
  /**
   * Source ids whose diagram element is QUARANTINED, and must therefore not be
   * picked up by the orphan sweep at the end.
   *
   * Quarantine means kept and deliberately not written back (D5), so a shape
   * that escaped into the carried column would be re-emitted by the writer and
   * the quarantine would mean nothing. It is a third answer to "was this
   * diagram element accounted for", beside drawn and carried, and it is exactly
   * as good an answer as either.
   */
  const quarantinedSourceIds = new Set<string>();

  /* ── Roots ─────────────────────────────────────────────────────────── */

  const roots = childrenOf(definitions).filter(isModel);
  const collaborations = roots.filter(
    root => root.localName === 'collaboration'
  );
  const processes = roots.filter(root => root.localName === 'process');

  // D1's one refusal, and it is at the document level: half a choreography is
  // not a smaller choreography, and a conversation is a different picture of a
  // different thing. Declined by name, with no partial import.
  if (processes.length === 0 && collaborations.length === 0) {
    const declined = roots.find(root =>
      ['choreography', 'globalChoreographyTask', 'conversation'].includes(
        root.localName
      )
    );
    if (declined) {
      const kind = declined.localName;
      throw new InterchangeImportError(
        `This file is a BPMN ${kind}, which Labre does not draw. ` +
          `Only a process or a collaboration can be imported.`,
        {
          messageKey: BPMN_IMPORT_ERRORS.declinedRootKind[0],
          messageParams: { kind },
        }
      );
    }
  }

  /** `categoryValue` id → the label a `group` pointing at it wears. */
  const categoryValues = new Map<string, string>();
  for (const root of roots) {
    if (root.localName !== 'category') continue;
    for (const value of modelChildren(root, 'categoryValue')) {
      const id = attrOf(value, 'id');
      if (id !== undefined)
        categoryValues.set(id, attrOf(value, 'value') ?? '');
    }
  }

  /* ── The four ways something is kept ───────────────────────────────── */

  /** Records a source id, and names the SECOND element to claim it (D3). */
  const claim = (sourceId: string | undefined, element: string) => {
    if (sourceId === undefined) return;
    if (seenSourceIds.has(sourceId)) {
      note({
        kind: 'substituted-id',
        sourceId,
        element,
        messageKey: BPMN_IMPORT_REMARKS.duplicateId[0],
        message: `Two elements in this file share the id "${sourceId}", which BPMN requires to be unique across a document. Both were imported; the second will be written back under an id Labre mints.`,
        messageParams: { id: sourceId },
      });
    }
    seenSourceIds.add(sourceId);
  };

  /*
   * The four keep-helpers fill their bags IN PLACE: a copy of the bag per entry
   * made 20 000 carried children 7.4 s and 20 000 unknown attributes over a
   * minute (security review, 2026-10-14). The bags have no prototype, because
   * their keys are names and ids the file chose (`__proto__` among them).
   */

  /** One attribute, kept under the scope of the element that carried it. */
  const carryAttr = (
    payload: ForeignInterchange,
    scope: string,
    name: string,
    value: string
  ) => {
    const attrs = (payload.attrs ??= Object.create(null) as Record<
      string,
      Record<string, string>
    >);
    (attrs[scope] ??= Object.create(null) as Record<string, string>)[name] =
      value;
    carried++;
  };

  /**
   * One fragment, kept under the scope of the element it was a CHILD of.
   *
   * `announce: false` for a fragment whose own note is written at the call site
   * — a flow onto a carried node is carried for a REASON, and two notes about
   * one flow, one of them generic, is a worse report than one that is precise.
   */
  const carryChild = (
    payload: ForeignInterchange,
    scope: string,
    child: XmlElement,
    sourceId: string | undefined,
    announce = true
  ) => {
    const children = (payload.children ??= Object.create(null) as Record<
      string,
      string[]
    >);
    (children[scope] ??= []).push(fragmentOf(child));
    carried++;
    if (!announce) return;
    note({
      kind: 'carried',
      element: child.nodeName,
      sourceId,
      messageKey: BPMN_IMPORT_REMARKS.carriedChild[0],
      message: `<${child.nodeName}> has no Labre artefact, so it is kept verbatim on the nearest element that has one. It is not drawn, and no validation rule sees it.`,
      messageParams: { tag: child.nodeName },
    });
  };

  /** One diagram fragment, kept under the scope of what it DRAWS. */
  const carryDi = (
    payload: ForeignInterchange,
    scope: string,
    fragment: string
  ) => {
    const di = (payload.di ??= Object.create(null) as Record<string, string[]>);
    (di[scope] ??= []).push(fragment);
    carried++;
  };

  const quarantine = (
    payload: ForeignInterchange,
    fragment: string,
    reason: string,
    entry: Omit<InterchangeNote, 'kind' | 'message'>,
    // The reason's OWN key ({@link BPMN_QUARANTINE_REASON_KEY}) — separate
    // from `reason` because that string is also written into
    // `payload.quarantined[].reason` (data, never translated); only the
    // REPORT note below carries the key.
    reasonKey?: string
  ) => {
    (payload.quarantined ??= []).push({ fragment, reason });
    quarantined++;
    note({
      kind: 'quarantined',
      ...entry,
      message: reason,
      ...(reasonKey ? { messageKey: reasonKey } : {}),
    });
  };

  /** Every attribute the reader does not model — colours quarantined (D5). */
  const sortAttributes = (
    element: XmlElement,
    payload: ForeignInterchange,
    scope: string,
    sourceId: string | undefined,
    understood: readonly string[] = READ_ATTRS[element.localName] ??
      READ_ATTRS['']
  ) => {
    for (const attr of Array.from(element.attributes)) {
      if (attr.name === 'xmlns' || attr.name.startsWith('xmlns:')) continue;
      if (understood.includes(attr.name)) continue;
      if (isColourAttr(attr)) {
        quarantine(
          payload,
          `${attr.name}="${escapeAttr(attr.value)}"`,
          BPMN_QUARANTINE_REASON.colour,
          { sourceId, element: attr.name },
          BPMN_QUARANTINE_REASON_KEY.colour
        );
        continue;
      }
      carryAttr(payload, scope, attr.name, attr.value);
    }
  };

  /** The DI element's own extras: colours quarantined, the rest kept as `di`. */
  const sortShapeExtras = (
    shape: XmlElement | undefined,
    payload: ForeignInterchange,
    sourceId: string | undefined,
    labelRead = false
  ) => {
    if (!shape) return;
    sortAttributes(
      shape,
      payload,
      BPMN_SCOPE.shape,
      sourceId,
      READ_SHAPE_ATTRS
    );
    for (const child of childrenOf(shape)) {
      // The bounds and the waypoints ARE the drawing, and the drawing is what
      // was mapped. A `BPMNLabel` is too once its bounds placed a gravitating
      // label (`labelRead`): the exporter writes it back from that label, so
      // carrying it as well would hand the shape two. Anything else — and a
      // label the reader did not use — is kept as diagram matter.
      if (child.namespaceURI === BPMN_NS.dc && child.localName === 'Bounds') {
        continue;
      }
      if (child.namespaceURI === BPMN_NS.di && child.localName === 'waypoint') {
        continue;
      }
      if (labelRead && isBpmnLabel(child)) continue;
      carryDi(payload, BPMN_SCOPE.shape, fragmentOf(child));
    }
  };

  /* ── Pools, from participants ──────────────────────────────────────── */

  /**
   * Source id → the box a flow end is read against (#777): every pool and node
   * the file drew, but a centre-only kind (a group), which has no side.
   */
  const endBoxes = new Map<string, { box: Rect; pool: boolean }>();

  const processById = new Map<string, XmlElement>();
  for (const process of processes) {
    const id = attrOf(process, 'id');
    if (id !== undefined) processById.set(id, process);
  }

  /** The process a participant named → the pool that draws the pair. */
  const poolOfProcess = new Map<XmlElement, Draft>();

  const participants = collaborations.flatMap(collaboration =>
    modelChildren(collaboration, 'participant')
  );

  for (const participant of participants) {
    const sourceId = attrOf(participant, 'id');
    claim(sourceId, 'participant');
    if (sourceId !== undefined) {
      // A pool is an end a message flow may legally attach to (§10.6).
      mappedSourceIds.add(sourceId);
      drawnSourceIds.add(sourceId);
    }
    const shape = sourceId === undefined ? undefined : shapes.get(sourceId);
    const payload: ForeignInterchange = {};
    // The PARTICIPANT's id, because the participant is what the pool draws and
    // what a `BPMNShape` points at (D3). The process behind it is re-minted
    // from this one on export — that is the one id of the pair the round trip
    // does not keep, and it is in the loss table.
    if (sourceId !== undefined) payload.id = sourceId;

    const ref = attrOf(participant, 'processRef');
    const process = ref === undefined ? undefined : processById.get(ref);

    sortAttributes(participant, payload, BPMN_SCOPE.self, sourceId);
    sortShapeExtras(shape?.element, payload, sourceId);
    // Labre draws ONE thing where the format writes two, so the process's own
    // foreign matter rides on the pool that stands for it — under its own
    // scope, because it is a different source element with its own attributes.
    if (process) {
      sortAttributes(
        process,
        payload,
        BPMN_SCOPE.process,
        attrOf(process, 'id')
      );
      // A model downgrade if it were dropped: the writer emits
      // `isExecutable="false"` for every process it writes, so a file that says
      // `true` is saying something Labre does not model and must not lose.
      const executable = attrOf(process, 'isExecutable');
      if (executable !== undefined && executable !== 'false') {
        carryAttr(payload, BPMN_SCOPE.process, 'isExecutable', executable);
      }
    }

    const bounds = shape?.bounds ?? null;
    const draft: Draft = {
      props: {
        type: 'bpmnPool',
        // The FRAME the flow objects are drawn in, and a role of its own: a
        // rule written on the artefacts must never fall on the pool.
        role: BPMN_ROLE.pool,
        // `''` and not `undefined`: the model's own default is "Pool", and a
        // participant the file left unnamed must not acquire a name here.
        name: attrOf(participant, 'name') ?? '',
        xywh: (bounds
          ? new Bound(bounds.x, bounds.y, bounds.w, bounds.h)
          : new Bound(0, 0, POOL_REF_WIDTH, POOL_REF_HEIGHT)
        ).serialize(),
      },
      payload,
      order: shape?.index ?? Number.POSITIVE_INFINITY,
      kind: 'pool',
      ...(bounds
        ? {}
        : { needsLayout: { w: POOL_REF_WIDTH, h: POOL_REF_HEIGHT } }),
    };
    drafts.push(draft);
    if (process) poolOfProcess.set(process, draft);
    if (sourceId !== undefined && bounds) {
      endBoxes.set(sourceId, { box: bounds, pool: true });
    }
    if (!bounds) {
      const name = (draft.props.name as string | undefined) || 'unnamed';
      note({
        kind: 'invented-layout',
        sourceId,
        element: 'participant',
        messageKey: BPMN_IMPORT_REMARKS.inventedPoolLayout[0],
        message: `The participant "${name}" arrived with no diagram, so Labre placed its pool beside the drawing.`,
        messageParams: { name },
      });
    }
  }

  /**
   * A pool for a file that named no participant (D6).
   *
   * A bare `process` is exactly what a poolless Labre board exports as, and it
   * is what a good half of the single-participant files in the wild are. It
   * gets a pool minted for it — the framework's background element, and the
   * only thing there is for the document's residue to ride on — and that pool
   * SAYS it stands for a process, which is what tells the exporter to give the
   * poolless form back rather than invent a collaboration nobody drew.
   */
  const bareProcess = participants.length === 0 ? processes[0] : undefined;
  let mintedPool: Draft | undefined;
  if (bareProcess) {
    const sourceId = attrOf(bareProcess, 'id');
    claim(sourceId, 'process');
    if (sourceId !== undefined) {
      mappedSourceIds.add(sourceId);
      drawnSourceIds.add(sourceId);
    }
    const payload: ForeignInterchange = { element: 'process' };
    if (sourceId !== undefined) payload.id = sourceId;
    // `@self` and not `@process`: this pool IS the process, which is exactly
    // what `element: 'process'` says.
    sortAttributes(bareProcess, payload, BPMN_SCOPE.self, sourceId);
    const bareExecutable = attrOf(bareProcess, 'isExecutable');
    if (bareExecutable !== undefined && bareExecutable !== 'false') {
      carryAttr(payload, BPMN_SCOPE.self, 'isExecutable', bareExecutable);
    }
    mintedPool = {
      props: {
        type: 'bpmnPool',
        role: BPMN_ROLE.pool,
        name: attrOf(bareProcess, 'name') ?? '',
        xywh: new Bound(0, 0, POOL_REF_WIDTH, POOL_REF_HEIGHT).serialize(),
      },
      payload,
      // Behind everything: it is a frame the file never drew.
      order: -1,
      kind: 'pool',
    };
    drafts.push(mintedPool);
    poolOfProcess.set(bareProcess, mintedPool);
    note({
      kind: 'invented-layout',
      sourceId,
      element: 'process',
      messageKey: BPMN_IMPORT_REMARKS.inventedPool[0],
      message: BPMN_IMPORT_REMARKS.inventedPool[1],
    });
  }

  /**
   * Where the document's own residue rides (D6): the first pool there is.
   *
   * A stated asymmetry rather than an oversight — delete that pool and the
   * file's document-scope residue goes with it. Accepted: it is one value that
   * copy-pastes, undoes and syncs with something the user can see, and an
   * architect who has deleted the only pool of an imported process has deleted
   * the process.
   */
  const residence = () => drafts.find(draft => draft.kind === 'pool');

  /* ── Lanes ─────────────────────────────────────────────────────────── */

  const laneBands = new Map<Draft, Band[]>();

  for (const [process, pool] of poolOfProcess) {
    const laneSet = modelChild(process, 'laneSet');
    if (!laneSet) continue;
    sortAttributes(
      laneSet,
      pool.payload,
      BPMN_SCOPE.laneSet,
      attrOf(laneSet, 'id')
    );

    const bands: Band[] = [];

    /**
     * Walks a lane set, flattening a nested one onto its leaves (D5 case 3).
     *
     * `pool.lanes` is ONE flat list of bands over one plot: there is no gesture
     * that puts a lane inside a lane, and inventing a containment model is a
     * bigger decision than an importer gets to take. So the leaves are what
     * land, named by their whole path ("Sales / Back office") so nothing about
     * the original is unreadable, and the `childLaneSet` is quarantined —
     * written back beside the flat set, it would describe the pool twice.
     */
    const walkLanes = (set: XmlElement, path: readonly string[]) => {
      for (const lane of modelChildren(set, 'lane')) {
        const sourceId = attrOf(lane, 'id');
        claim(sourceId, 'lane');
        const name = attrOf(lane, 'name') ?? '';
        const nested = modelChild(lane, 'childLaneSet');
        if (nested) {
          quarantine(
            pool.payload,
            fragmentOf(nested),
            BPMN_QUARANTINE_REASON.nestedLanes,
            { sourceId, element: 'childLaneSet' },
            BPMN_QUARANTINE_REASON_KEY.nestedLanes
          );
          // A lane holding a child set is not a band Labre paints — its LEAVES
          // are — so the shape drawing it describes a subdivision the flat pool
          // does not have. Accounted for by the quarantine, and kept out of the
          // orphan sweep, or the writer would put a stray band back.
          if (sourceId !== undefined) quarantinedSourceIds.add(sourceId);
          walkLanes(nested, [...path, name]);
          continue;
        }
        const rect =
          sourceId === undefined
            ? null
            : (shapes.get(sourceId)?.bounds ?? null);
        // The file's id, verbatim: a lane has no interchange payload of its
        // own, and this prop IS where its identity is kept (D3). The exporter
        // writes it back unprefixed for exactly that reason. It is also this
        // lane's SCOPE, so two lanes carrying one foreign attribute keep two
        // values.
        const laneId = sourceId ?? `lane-${bands.length + 1}`;
        // A lane is drawn — its band is the pool's own subdivision — so its
        // shape is consumed rather than orphaned, but it is not something a
        // flow may attach to.
        if (sourceId !== undefined) drawnSourceIds.add(sourceId);
        bands.push({
          lane: {
            id: laneId,
            name: [...path, name].filter(Boolean).join(' / '),
            // A relative WEIGHT, and the band's drawn height is the truest one
            // there is: the plot is shared in proportion, so two bands that
            // were 120 and 240 units tall come back as a third and two thirds,
            // whatever the pool is resized to afterwards. Filled in below,
            // because a set in which only SOME bands were drawn cannot mix the
            // two kinds of number.
            size: rect && rect.h > 0 ? rect.h : 1,
          },
          rect,
          refs: modelChildren(lane, 'flowNodeRef')
            .map(ref => (ref.textContent ?? '').trim())
            .filter(Boolean),
        });
        // Everything else about the lane rides on the pool, which is the
        // nearest thing that HAS a payload — under the lane's own scope.
        sortAttributes(lane, pool.payload, laneId, sourceId);
        for (const child of childrenOf(lane)) {
          if (isModel(child) && child.localName === 'flowNodeRef') continue;
          carryChild(pool.payload, laneId, child, sourceId);
        }
      }
    };
    walkLanes(laneSet, []);

    if (bands.length === 0) continue;

    // Top to bottom, which is the order a pool paints its bands in. Sorted by
    // the DRAWING when the drawing says (D4: the file's diagram wins at
    // import), and left in document order when it does not.
    const allDrawn = bands.every(band => band.rect !== null);
    if (allDrawn) {
      bands.sort((a, b) => (a.rect as Rect).y - (b.rect as Rect).y);
    } else {
      // A drawn height and the fallback `1` are not the same KIND of number: a
      // band of 200 beside a band of 1 paints a hairline nobody drew. So a set
      // that is not wholly drawn is split equally, and — like every other
      // position this reader invents (D4) — it says so.
      for (const band of bands) band.lane.size = 1;
      note({
        kind: 'invented-layout',
        sourceId: attrOf(laneSet, 'id'),
        element: 'laneSet',
        messageKey: BPMN_IMPORT_REMARKS.inventedLaneLayout[0],
        message: `${bands.length} lane(s) arrived with no diagram, so Labre split the pool into equal bands. The proportions are Labre's and not the file's.`,
        messageParams: { count: bands.length },
      });
    }

    // Bands that do not tile the pool are still only WEIGHTS here — Labre lays
    // them end to end — so a file that drew a gap or an overlap between two
    // lanes comes back with the gap closed. That changes the picture, so it is
    // said once rather than discovered.
    if (allDrawn && bands.length > 1) {
      const gap = bands.slice(1).some((band, index) => {
        const above = bands[index].rect as Rect;
        return Math.abs((band.rect as Rect).y - (above.y + above.h)) > 0.5;
      });
      if (gap) {
        note({
          kind: 'invented-layout',
          sourceId: attrOf(laneSet, 'id'),
          element: 'laneSet',
          messageKey: BPMN_IMPORT_REMARKS.laneGap[0],
          message: BPMN_IMPORT_REMARKS.laneGap[1],
        });
      }
    }

    pool.props.lanes = bands.map(band => band.lane);
    laneBands.set(pool, bands);
  }

  /* ── Flow nodes, data references, artifacts ────────────────────────── */

  /** Source id → the box it was drawn in, for the lane membership check. */
  const nodeBounds = new Map<string, Rect>();

  /** The `dataObject`s a `dataObjectReference` folds in (§10.4.1). */
  const foldedDataObjects = new Set<string>();
  for (const process of processes) {
    for (const reference of modelChildren(process, 'dataObjectReference')) {
      const ref = attrOf(reference, 'dataObjectRef');
      if (ref !== undefined) foldedDataObjects.add(ref);
    }
  }

  /**
   * One semantic element of a scope: mapped, or carried on `host` under
   * `hostScope` — which is the element it was a child of, because that is where
   * an exporter has to put it back.
   */
  const readNode = (
    element: XmlElement,
    host: Draft | undefined,
    hostScope: string
  ) => {
    const sourceId = attrOf(element, 'id');
    const local = element.localName;

    // The `dataObject` behind a reference is folded INTO the reference — DI
    // attaches to the reference, and the exporter writes the object back out
    // of the drawing — so it is neither mapped nor carried.
    if (
      local === 'dataObject' &&
      sourceId !== undefined &&
      foldedDataObjects.has(sourceId)
    ) {
      return;
    }

    // What TRIGGERS an event, in either of the two forms §10.5.2 allows: the
    // definition written inside the event, or a reference to one declared at
    // root scope (Table 10.82). Both are read, because both say the same thing
    // — and an event whose trigger is named by reference must never come back
    // as the None event the spec says an event with no definition is.
    const trigger = childrenOf(element).find(
      child => isModel(child) && child.localName.endsWith('EventDefinition')
    );
    const triggerRef = modelChild(element, 'eventDefinitionRef');
    const referenced = (() => {
      const ref = triggerRef?.textContent?.trim();
      if (!ref) return undefined;
      // A QName, resolved by id within this one file — which is what every tool
      // does with the unprefixed form this format writes everywhere else.
      return roots.find(
        root =>
          attrOf(root, 'id') === ref.split(':').pop() &&
          root.localName.endsWith('EventDefinition')
      );
    })();
    const kind = BPMN_KIND_OF_XML.get(
      xmlKindKey(local, (trigger ?? referenced)?.localName)
    );

    // A trigger we could not read is not a trigger we may drop: the event goes
    // whole into the carried branch below rather than onto the canvas claiming
    // something the file did not say.
    if (kind === undefined && triggerRef !== undefined) {
      const ref = triggerRef.textContent?.trim() ?? '';
      note({
        kind: 'warning',
        sourceId,
        element: local,
        messageKey: BPMN_IMPORT_REMARKS.undrawnTrigger[0],
        message: `<${local}> names its trigger by reference to "${ref}", which Labre does not draw. The event was kept whole rather than drawn as a plain one.`,
        messageParams: { tag: local, ref },
      });
    }

    if (kind === undefined) {
      // CARRIED, and standing on its own: an Analytic or executable flow node —
      // a boundary event, an inclusive gateway, a transaction — that Labre has
      // no artefact for. It rides on the pool of the process it was written
      // in, which is the nearest mapped element there is, and its DI rides with
      // it so that whatever writes it back can draw it where it was.
      if (!host) return;
      carryChild(host.payload, hostScope, element, sourceId);
      if (sourceId !== undefined) carriedSourceIds.add(sourceId);
      const shape = sourceId === undefined ? undefined : shapes.get(sourceId);
      if (shape) {
        // Keyed by what it DRAWS, which is the carried element itself — the
        // only way a writer can pair the two back up.
        carryDi(host.payload, sourceId ?? hostScope, fragmentOf(shape.element));
      }
      return;
    }

    claim(sourceId, local);
    if (sourceId !== undefined) {
      mappedSourceIds.add(sourceId);
      drawnSourceIds.add(sourceId);
    }
    const payload: ForeignInterchange = {};
    if (sourceId !== undefined) payload.id = sourceId;
    const shape = sourceId === undefined ? undefined : shapes.get(sourceId);
    const bounds = shape?.bounds ?? null;

    sortAttributes(element, payload, BPMN_SCOPE.self, sourceId);

    // The label, from wherever this kind keeps it: an annotation's is a child
    // element, a group's is the value of the category it points at, everything
    // else's is its own `name`.
    let text = attrOf(element, 'name') ?? '';
    if (local === 'textAnnotation') {
      text = modelChild(element, 'text')?.textContent?.trim() ?? '';
    } else if (local === 'group') {
      const ref = attrOf(element, 'categoryValueRef');
      text = (ref !== undefined ? categoryValues.get(ref) : undefined) ?? '';
    }

    // An external kind's name is not the shape's to hold (R38): it goes to a
    // grouped label, and the node is drawn bare. Where the label goes is the
    // file's `BPMNLabel` when it drew one this reader accepts — bpmn.io puts a
    // gateway's name above it and an event's beside it — and the pack's own
    // place under the symbol otherwise. Only for a shape the file placed: a
    // swept shape's label follows it under, wherever the file thought it was.
    const gravitating = text !== '' && bpmnLabelMode(kind) === 'external';
    const labelBox =
      gravitating && bounds && shape ? labelBoundsOf(shape.element) : null;
    sortShapeExtras(shape?.element, payload, sourceId, labelBox !== null);

    // D5 case 2: an activity the DIAGRAM says is expanded holds a flow drawn
    // inside it, and the pack draws the collapsed form only.
    const expanded =
      shape !== undefined && attrOf(shape.element, 'isExpanded') === 'true';

    for (const child of childrenOf(element)) {
      // The trigger IS the kind — in either of its two forms — and the
      // annotation's text IS the label: children that were read, not carried.
      if (child === trigger || child === triggerRef) continue;
      if (
        isModel(child) &&
        local === 'textAnnotation' &&
        child.localName === 'text'
      ) {
        continue;
      }
      if (expanded && isModel(child) && !NOT_A_BODY.has(child.localName)) {
        quarantine(
          payload,
          fragmentOf(child),
          BPMN_QUARANTINE_REASON.expanded,
          { sourceId, element: child.nodeName },
          BPMN_QUARANTINE_REASON_KEY.expanded
        );
        // The body's diagram goes with the body, all the way down. A shape left
        // behind here is an ORPHAN — nothing declares what it draws any more —
        // so the residue sweep at the end of this reader would pick it up and
        // carry it, and the writer would then draw it: the quarantine defeated
        // by its own leftovers, which is the "absent from the re-export" half
        // of D5 that nothing could fail on until re-emission landed.
        for (const held of [child, ...descendantsOf(child)]) {
          const inner = attrOf(held, 'id');
          if (inner === undefined) continue;
          quarantinedSourceIds.add(inner);
          const drawn =
            shapes.get(inner)?.element ?? diEdges.get(inner)?.element;
          if (!drawn) continue;
          (payload.quarantined ??= []).push({
            fragment: fragmentOf(drawn),
            reason: BPMN_QUARANTINE_REASON.expanded,
          });
        }
        continue;
      }
      carryChild(payload, BPMN_SCOPE.self, child, sourceId);
    }

    const size = NODE_SIZE[kind];
    const box = bounds
      ? new Bound(bounds.x, bounds.y, bounds.w, bounds.h)
      : new Bound(0, 0, size.w, size.h);
    const order = shape?.index ?? Number.POSITIVE_INFINITY;
    const nodeDraft: Draft = {
      props: bpmnNodeProps(kind, {
        xywh: box.serialize(),
        ...(gravitating
          ? {}
          : {
              text: text || undefined,
              // The file's own box, which this reader may not rewrite — so the
              // label is fitted to it rather than painted past it (#184). A
              // shape the file did not draw is laid out at the pack's own size
              // below, and wants the pack's own type: no fit, and an element
              // identical to a drawn one.
              ...(bounds ? { fitLabel: true } : {}),
            }),
      }),
      payload,
      order,
      kind: 'node',
      ...(bounds ? {} : { needsLayout: size }),
    };
    drafts.push(nodeDraft);

    if (gravitating) {
      const nodeId = mint();
      const labelId = mint();
      nodeDraft.props.id = nodeId;
      // The file's box whole — position, width AND height — rather than a
      // height re-measured from the text: this reader is pure and has no font
      // metrics, and the box it was handed is the one the exporter must hand
      // back for the round trip to be a fixed point.
      const under = bpmnLabelBoxUnder(box.x + box.w / 2, box.y + box.h);
      const labelProps = labelBox
        ? bpmnLabelProps(text, labelBox.x, labelBox.y, labelBox)
        : bpmnLabelProps(text, under.x, under.y);
      // Same order as the node, pushed after it: the stable sort keeps the
      // node, then its label, then the group that holds both.
      drafts.push({
        props: { ...labelProps, id: labelId },
        payload: {},
        order,
        kind: 'label',
        follows: nodeDraft,
      });
      drafts.push({
        props: {
          type: 'group',
          id: mint(),
          children: { [nodeId]: true, [labelId]: true },
        },
        payload: {},
        order,
        kind: 'group',
      });
    }

    if (sourceId !== undefined && bounds) {
      nodeBounds.set(sourceId, bounds);
      if (!BPMN_CENTRE_ONLY_KINDS.has(kind)) {
        endBoxes.set(sourceId, { box: bounds, pool: false });
      }
    }
    if (!bounds) {
      note({
        kind: 'invented-layout',
        sourceId,
        element: local,
        messageKey: BPMN_IMPORT_REMARKS.inventedNodeLayout[0],
        message: `<${local}> arrived with no diagram, so Labre placed it. Its position is Labre's and not the file's.`,
        messageParams: { tag: local },
      });
    }
  };

  /**
   * The edges, held back until every node of the document has been read.
   *
   * A flow may name an end declared further down the file, so whether both of
   * its ends were MAPPED is not knowable while the walk is still going. It has
   * to be knowable: a flow onto a carried node — a boundary event's error path,
   * which is the commonest Analytic construct there is — must not become a
   * connector with a dead end, drawn on the canvas, attached to nothing and
   * dropped by the next export. See {@link readEdges}.
   */
  const pendingEdges: {
    element: XmlElement;
    host: Draft | undefined;
    hostScope: string;
  }[] = [];

  /** `true` when this element WAS an edge, whatever became of it. */
  const collectEdge = (
    element: XmlElement,
    host: Draft | undefined,
    hostScope: string
  ): boolean => {
    if (EDGE_ROLE_OF_ELEMENT[element.localName] === undefined) return false;
    pendingEdges.push({ element, host, hostScope });
    return true;
  };

  /** Every flow, once the whole document is known. */
  const readEdges = () => {
    for (const { element, host, hostScope } of pendingEdges) {
      const local = element.localName;
      const role = EDGE_ROLE_OF_ELEMENT[local];
      const sourceId = attrOf(element, 'id');
      const from = attrOf(element, 'sourceRef');
      const to = attrOf(element, 'targetRef');

      if (!from || !to) {
        note({
          kind: 'warning',
          sourceId,
          element: local,
          messageKey: BPMN_IMPORT_REMARKS.singleEndedFlow[0],
          message: `<${local}> names only one of its two ends, so there is no arrow to draw between them. It was left out.`,
          messageParams: { tag: local },
        });
        continue;
      }

      // An end on something Labre did not draw. Carried whole, beside the node
      // it points at and under the same scope, so the pair travels together and
      // re-emits together — never a live connector with a dead end, which would
      // be the fourth state D1 says does not exist.
      const dangling = [from, to].filter(end => !mappedSourceIds.has(end));
      if (dangling.length > 0) {
        if (!host) continue;
        carryChild(host.payload, hostScope, element, sourceId, false);
        if (sourceId !== undefined) carriedSourceIds.add(sourceId);
        const edgeDi =
          sourceId === undefined ? undefined : diEdges.get(sourceId);
        if (edgeDi) {
          carryDi(
            host.payload,
            sourceId ?? hostScope,
            fragmentOf(edgeDi.element)
          );
        }
        {
          const ends = dangling.map(end => `"${end}"`).join(' and ');
          note({
            kind: 'warning',
            sourceId,
            element: local,
            messageKey: BPMN_IMPORT_REMARKS.danglingFlowEnd[0],
            message: `<${local}> runs to ${ends}, not drawn on this canvas. The flow is kept whole beside them rather than drawn with a loose end.`,
            messageParams: { tag: local, ends },
          });
        }
        continue;
      }

      claim(sourceId, local);
      if (sourceId !== undefined) drawnSourceIds.add(sourceId);
      const payload: ForeignInterchange = {};
      if (sourceId !== undefined) payload.id = sourceId;
      sortAttributes(element, payload, BPMN_SCOPE.self, sourceId);
      // The exporter writes `associationDirection="None"` on every association
      // — the role is declared without a direction — so only another value is
      // something the model does not hold.
      const direction = attrOf(element, 'associationDirection');
      if (
        local === 'association' &&
        direction !== undefined &&
        direction !== 'None'
      ) {
        carryAttr(payload, BPMN_SCOPE.self, 'associationDirection', direction);
      }
      for (const child of childrenOf(element)) {
        carryChild(payload, BPMN_SCOPE.self, child, sourceId);
      }
      const di = sourceId === undefined ? undefined : diEdges.get(sourceId);
      sortShapeExtras(di?.element, payload, sourceId);
      if (di && di.waypoints > 2) explicitRoutes++;

      // The bends are lost, the sides are not: the first and the last waypoint
      // pin each end to the side the file drew it on (#777). No routing, one
      // point, an undrawn end or a centre-only one: the centre, as before.
      const points = di?.points ?? [];
      const last = points.length - 1;
      const anchorOf = (end: string, at: number, toward: number): Anchor => {
        const drawn = last >= 1 ? endBoxes.get(end) : undefined;
        return drawn
          ? flowEndAnchor(drawn.box, points[at], points[toward], drawn.pool)
          : centreAnchor();
      };

      const name = attrOf(element, 'name');
      drafts.push({
        props: {
          ...connectorProps(role),
          // The SOURCE FILE's ids — the caller remaps them onto the ones the
          // surface minted. See the module comment.
          source: { id: from, position: anchorOf(from, 0, 1) },
          target: { id: to, position: anchorOf(to, last, last - 1) },
          ...(name ? { text: name } : {}),
        },
        payload,
        order: di?.index ?? Number.POSITIVE_INFINITY,
        kind: 'edge',
      });
    }
  };

  /* ── Walking the document ──────────────────────────────────────────── */

  for (const collaboration of collaborations) {
    const host = residence();
    const scope = BPMN_SCOPE.collaboration;
    if (host) {
      sortAttributes(
        collaboration,
        host.payload,
        scope,
        attrOf(collaboration, 'id')
      );
    }
    for (const child of childrenOf(collaboration)) {
      if (child.localName === 'participant' && isModel(child)) continue;
      if (isModel(child) && collectEdge(child, host, scope)) continue;
      if (isModel(child)) {
        readNode(child, host, scope);
        continue;
      }
      if (host) {
        carryChild(host.payload, scope, child, attrOf(collaboration, 'id'));
      }
    }
  }

  for (const process of processes) {
    const pool = poolOfProcess.get(process);
    const host = pool ?? residence();
    // `@self` when the pool IS this process (a file with no participant),
    // `@process` when the pool is a participant standing in front of it.
    const scope =
      pool && pool === mintedPool ? BPMN_SCOPE.self : BPMN_SCOPE.process;
    for (const child of childrenOf(process)) {
      if (child.localName === 'laneSet' && isModel(child)) continue;
      if (isModel(child) && collectEdge(child, host, scope)) continue;
      if (isModel(child)) {
        readNode(child, host, scope);
        continue;
      }
      if (host) carryChild(host.payload, scope, child, attrOf(process, 'id'));
    }
  }

  readEdges();

  /* ── The document's own residue (D6) ───────────────────────────────── */

  const host = residence();
  const residue: XmlElement[] = [];
  for (const root of childrenOf(definitions)) {
    if (root.namespaceURI === BPMN_NS.bpmndi) continue;
    if (
      isModel(root) &&
      ['collaboration', 'process', 'category'].includes(root.localName)
    ) {
      continue;
    }
    residue.push(root);
  }

  if (host) {
    // `definitions`' own foreign attributes, and every namespace declaration
    // this library is not going to write for itself: a carried `camunda:`
    // fragment means nothing without the declaration it was written under, and
    // neither does a `bpmn2:boundaryEvent`.
    //
    // The test is the PAIR and not the URI. `xmlns:bpmn2` and `xmlns:bpmn` name
    // the same namespace and are not interchangeable to a fragment stored
    // verbatim: dropping the file's prefix would leave every carried fragment
    // in this document unreadable, which is what the writer half found. What is
    // dropped is only an exact match of a declaration `export.ts` makes anyway
    // — which is what keeps a Labre file's payload empty.
    for (const attr of Array.from(definitions.attributes)) {
      if (attr.name === 'xmlns' || attr.name.startsWith('xmlns:')) {
        if (BPMN_OWN_DECLARATIONS[attr.name] !== attr.value) {
          carryAttr(
            host.payload,
            BPMN_SCOPE.definitions,
            attr.name,
            attr.value
          );
        }
        continue;
      }
      if (READ_ATTRS.definitions.includes(attr.name)) continue;
      carryAttr(host.payload, BPMN_SCOPE.definitions, attr.name, attr.value);
    }

    for (const root of residue) {
      // D5 case 4: §15.3.1 wants the file set self-contained and v1 reads one
      // file, so writing an `<import>` back would claim a resolution we never
      // made.
      if (isModel(root) && root.localName === 'import') {
        quarantine(
          host.payload,
          fragmentOf(root),
          BPMN_QUARANTINE_REASON.imported,
          { element: 'import' },
          BPMN_QUARANTINE_REASON_KEY.imported
        );
        continue;
      }
      // Not quarantine: the file telling us our reading of it may be wrong,
      // which is a thing to say out loud and not a thing to withhold.
      if (
        isModel(root) &&
        root.localName === 'extension' &&
        attrOf(root, 'mustUnderstand') === 'true'
      ) {
        note({
          kind: 'warning',
          element: 'extension',
          messageKey: BPMN_IMPORT_REMARKS.mustUnderstand[0],
          message: BPMN_IMPORT_REMARKS.mustUnderstand[1],
        });
      }
      carryChild(
        host.payload,
        BPMN_SCOPE.definitions,
        root,
        attrOf(definitions, 'id')
      );
    }

    // A `BPMNShape` or `BPMNEdge` that draws an element the file never
    // declares. It is broken in the source — nothing can resolve it — but it is
    // still a node of the file, and D1 has no state for "quietly forgotten":
    // kept under the id it names, and named in the report so a reader can go
    // and look.
    for (const [target, shape] of [
      ...[...shapes].map(([id, entry]) => [id, entry.element] as const),
      ...[...diEdges].map(([id, entry]) => [id, entry.element] as const),
    ]) {
      if (
        drawnSourceIds.has(target) ||
        carriedSourceIds.has(target) ||
        quarantinedSourceIds.has(target)
      ) {
        continue;
      }
      carryDi(host.payload, target, fragmentOf(shape));
      note({
        kind: 'warning',
        sourceId: target,
        element: shape.localName,
        messageKey: BPMN_IMPORT_REMARKS.undeclaredShape[0],
        message: `The diagram draws "${target}", which the file does not declare. The shape is kept, and nothing is drawn for it.`,
        messageParams: { id: target },
      });
    }
  } else if (residue.length > 0) {
    // Nothing was drawn, so there is nothing for the residue to ride on. Said
    // rather than swallowed: D2's carrier is an element, and a file with no
    // process and no participant has none.
    note({
      kind: 'warning',
      messageKey: BPMN_IMPORT_REMARKS.noProcessResidue[0],
      message: `This file declares ${residue.length} root element(s) and no process to draw, so there was no artefact for them to be kept on. Nothing was imported.`,
      messageParams: { count: residue.length },
    });
  }

  /* ── Lane membership: checked against the drawing, never stored (D3) ─ */

  for (const bands of laneBands.values()) {
    if (!bands.every(band => band.rect !== null)) continue;
    for (const band of bands) {
      for (const ref of band.refs) {
        const box = nodeBounds.get(ref);
        if (!box) continue;
        const centre = box.y + box.h / 2;
        const drawnIn = bands.find(
          candidate =>
            candidate.rect !== null &&
            centre >= candidate.rect.y &&
            centre <= candidate.rect.y + candidate.rect.h
        );
        if (!drawnIn || drawnIn === band) continue;
        note({
          kind: 'warning',
          sourceId: ref,
          element: 'flowNodeRef',
          messageKey: BPMN_IMPORT_REMARKS.laneDrift[0],
          message: `The file lists this artefact in the lane "${band.lane.name ?? ''}" and draws it in "${drawnIn.lane.name ?? ''}". Labre reads the drawing: a lane holds what is drawn inside it.`,
          messageParams: {
            listedLane: band.lane.name ?? '',
            drawnLane: drawnIn.lane.name ?? '',
          },
        });
      }
    }
  }

  /* ── What the file did not place (D4) ──────────────────────────────── */

  layOutTheUndrawn(drafts, mintedPool, laneBands);

  if (explicitRoutes > 0) {
    note({
      kind: 'invented-layout',
      messageKey: BPMN_IMPORT_REMARKS.inventedRouting[0],
      message: `${explicitRoutes} flow(s) carry an explicit routing in the file. Labre routes a flow between its two ends and re-routes it whenever they move, so their bend points are not kept.`,
      messageParams: { count: explicitRoutes },
    });
  }

  /* ── Out ───────────────────────────────────────────────────────────── */

  // The DRAWING's order is the board's order: the exporter writes its shapes in
  // document order, so reading them back in plane order is what lets an export
  // after an import land on the bytes of the export before it. Anything undrawn
  // keeps its document order, after everything drawn.
  const ordered = drafts
    .map((draft, index) => ({ draft, index }))
    .sort((a, b) =>
      a.draft.order === b.draft.order
        ? a.index - b.index
        : a.draft.order - b.draft.order
    )
    .map(entry => entry.draft);

  const elements = ordered.map(draft => {
    const payload = draft.payload;
    const empty =
      payload.id === undefined &&
      payload.element === undefined &&
      payload.attrs === undefined &&
      payload.children === undefined &&
      payload.di === undefined &&
      payload.quarantined === undefined;
    // Written as ONE whole blob, or not written at all: the Y.Map entry is the
    // entire record, so a partial update is a last-write-wins overwrite of
    // everything, and an element that carried nothing must keep no key (D2).
    return empty
      ? draft.props
      : { ...draft.props, interchange: { [BPMN_FORMAT_ID]: payload } };
  });

  const lanes = ordered.reduce(
    (total, draft) =>
      total + (Array.isArray(draft.props.lanes) ? draft.props.lanes.length : 0),
    0
  );
  // A gravitating label and its group are how a node wears its name, not
  // artefacts of the file: counting them would report one event as three.
  const artefacts = ordered.filter(
    draft => draft.kind !== 'label' && draft.kind !== 'group'
  ).length;

  const sourceVersion = sourceVersionOf(definitions);
  return {
    elements,
    report: {
      // Everything that became a drawn, editable artefact: the pools, the flow
      // objects, the arrows — and the LANES, which are drawn and editable and
      // are not elements of their own.
      mapped: artefacts + lanes,
      carried,
      quarantined,
      notes,
      ...(sourceVersion !== undefined ? { sourceVersion } : {}),
    },
  };
}
