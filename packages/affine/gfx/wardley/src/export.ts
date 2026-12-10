import { backgroundPlot } from '@labre/affine-block-surface/interchange';
import type {
  ConnectorElementModel,
  TextElementModel,
  WardleyBackgroundElementModel,
  WardleyNodeKind,
  WardleyNodeElementModel,
} from '@labre/affine-model';
import { TextAlign } from '@labre/affine-model/headless';
import { safeFilename } from '@labre/affine-shared/headless';
import type {
  ForeignInterchange,
  GfxPrimitiveElementModel,
} from '@labre/std/gfx';

import { WARDLEY_BACKGROUND } from './background.js';
import { LABEL_FONT_SIZE, LABEL_GAP } from './node/consts.js';
import { WARDLEY_ROLE } from './roles.js';

/**
 * A Wardley map as an OnlineWardleyMaps (OWM) DSL document — models in, text
 * out (`docs/adr/0012`, P3).
 *
 * This is the function ADR 0012 records as owed: the Wardley serializer that
 * exists today in **labre-mcp**, outside this repo, and is the ADR's one named
 * violation of P3. It lands here so that both consumers — the editor command
 * and the MCP tool — call one implementation, tested once, and so that the
 * reader next door (`import.ts`) has a writer it agrees with about every
 * coordinate, name and carried line.
 *
 * ## Pure, like its BPMN sibling
 *
 * Element models in, a string out. No `BlockStdScope`, no surface, no DOM, no
 * clock, no randomness. `interchange.ts` is the thin adapter that names the
 * file; `actions.ts` is the thinner one that downloads it.
 *
 * ## The plot IS the coordinate
 *
 * A Wardley node carries **no** `visibility` and **no** `evolution` prop — its
 * position on the map's plot is the whole of what the map says about it. So the
 * writer inverts the projection the reader applied: a node's centre, measured
 * against the plot of the background it sits on, is the `[visibility,
 * evolution]` pair OWM spells. Both numbers are written to exactly **two
 * decimals**, and that stability is load-bearing rather than cosmetic: the
 * fixed point `export(import(export(board)))` is byte-identical only because a
 * value that survives one rounding survives every one after it. The reader
 * tolerates any precision a foreign file happens to use.
 *
 * ## A name is a separate element, so it has to be found
 *
 * On this canvas the name of an artefact is a free text element beside it, not
 * a prop on it (`roles.ts`, `WARDLEY_ROLE.label`). The writer therefore matches
 * each label to the node it names by comparing where the label IS with where a
 * label for that node WOULD be — see {@link matchLabels}, which is the one
 * heuristic in this module and is documented as one.
 *
 * ## v1 reads one map
 *
 * An OWM document is one map. A surface holding several Wardley backgrounds is
 * serialized against the FIRST in document order, and the export warns; the
 * other maps' artefacts are written against that first plot, which is the
 * honest behaviour (nothing is dropped) and is named in the warning so nobody
 * discovers it from a file.
 */

/* ── The format's own vocabulary ──────────────────────────────────────── */

/**
 * The format id, and therefore THE KEY foreign matter rides under on an element
 * (ADR 0012, D2) — `interchange.owm`. Declared here and re-exported by
 * `import.ts`, so a reader filing a fragment and a writer looking one up cannot
 * disagree about where it went.
 */
export const WARDLEY_OWM_FORMAT_ID = 'owm';

/**
 * OWM's scope vocabulary — where a carried line came off (D2).
 *
 * The DSL is a flat list of statements with no nesting and no ids, so it needs
 * exactly two `@`-prefixed role keys and never an element id:
 *
 * - `@document` — the whole file: the lines this reader has no artefact for,
 *   and the `title` it consumed. They ride on the map's background element,
 *   which is D6's stated asymmetry (delete the map and the residue goes with
 *   it) and is where `profileId` already lives for the same reason.
 * - `@self` — the line an element WAS. Used for the verbatim tail of a mapped
 *   line, i.e. everything the writer would otherwise drop: `(build)`,
 *   `inertia`, a trailing comment — and `label [x, y]` on the lines OWM does
 *   not read one on. On a component, market or ecosystem line the offset is
 *   drawn instead, as where the name sits ({@link readOwmLabel}).
 */
export const OWM_SCOPE = {
  document: '@document',
  self: '@self',
} as const;

/** Where a mapped line's un-modelled tail is filed, under `attrs['@self']`. */
export const OWM_TAIL_ATTR = 'tail';

/** Where the file's own `title` is filed, under `attrs['@document']`. */
export const OWM_TITLE_ATTR = 'title';

/**
 * Keywords a line may open on, none of which can be a bare component name.
 *
 * Two different parsers care. `BaseStrategyRunner` claims a line for a keyword
 * when the TRIMMED line opens on `"<keyword> "`, and `LinksExtractionStrategy`
 * refuses to read a line as a link when it opens on any of these — so a
 * component genuinely called `style` would silently stop being linkable. The
 * writer quotes such a name rather than betting nobody ever picks one.
 */
export const OWM_KEYWORDS = new Set([
  'accelerator',
  'anchor',
  'annotation',
  'annotations',
  'build',
  'buy',
  'component',
  'deaccelerator',
  'ecosystem',
  'evolution',
  'evolve',
  'market',
  'note',
  'outsource',
  'pioneers',
  'pipeline',
  'presentation',
  'settlers',
  'size',
  'style',
  'submap',
  'title',
  'townplanners',
  'url',
]);

/** A name that needs no quoting: one word of the characters OWM reads bare. */
const BARE_NAME = /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/;

/**
 * A name as the DSL spells it — bare when it can be, quoted and escaped
 * otherwise.
 *
 * The escaping mirrors OWM's own `escapeComponentNameForMapText` /
 * `unescapeComponentNameFromMapText` pair character for character, which is
 * what makes `"Vente retail thés, accessoires, coffrets"` come back with its
 * commas and its accents intact.
 */
export function owmName(raw: string): string {
  return BARE_NAME.test(raw) && !opensOnKeyword(raw) ? raw : owmQuote(raw);
}

/**
 * Whether a bare name would be mistaken for a statement of another kind.
 *
 * A PREFIX test, not an equality one, because that is what the reference reader
 * does: `LinksExtractionStrategy.canProcessLine` refuses a line whose trimmed
 * text merely BEGINS with one of these (`element.trim().indexOf(keyword) === 0`),
 * and `BaseStrategyRunner` claims one the same way. So `urlShortener->Cache` is
 * not a link there, and a component genuinely called `urlShortener` silently
 * stops being linkable unless the writer quotes it.
 */
function opensOnKeyword(raw: string): boolean {
  for (const keyword of OWM_KEYWORDS) {
    if (raw.startsWith(keyword)) return true;
  }
  return false;
}

/** A name in quotes, escaped as OWM's `escapeComponentNameForMapText` does. */
export function owmQuote(raw: string): string {
  const escaped = raw
    .replaceAll('\\', '\\\\')
    .replaceAll('"', '\\"')
    .replaceAll('\n', '\\n')
    .replaceAll('\r', '\\r')
    .replaceAll('\t', '\\t')
    .replaceAll('[', '\\[')
    .replaceAll(']', '\\]');
  return `"${escaped}"`;
}

/**
 * The `X -> Y` half of an `evolve` line, with BOTH names quoted whenever
 * either needs it.
 *
 * Not cosmetic, and not symmetry for its own sake — it is the only spelling the
 * reference reader understands. `setNameWithMaturity` has two branches, and
 * only the QUOTED one (`nameSection.startsWith('"')`) ever unquotes an override:
 * the legacy branch splits on `->` and takes `parts[1].trim()` verbatim, so
 * `evolve Kettle -> "Electric kettle" 0.75` gives an evolved component whose
 * name still has the quote characters in it, and onlinewardleymaps draws them.
 * Quoting the source name is what puts the reader in the branch that strips
 * them off the target.
 */
function evolvePair(was: string, becomes: string): string {
  const quoted = `${owmName(was)} -> ${owmName(becomes)}`;
  if (!quoted.includes('"')) return quoted;
  return `${owmQuote(was)} -> ${owmQuote(becomes)}`;
}

/**
 * A coordinate, to exactly two decimals — the whole of the fixed point's
 * arithmetic.
 *
 * `-0` is written as `0.00`, because `(-0).toFixed(2)` is `"-0.00"` and a
 * node dropped one pixel above the plot's top edge would otherwise produce a
 * file whose bytes depend on which side of zero a float landed on. A
 * non-finite value (an element with no geometry) is written as `0.00` rather
 * than as `NaN`, which no parser reads.
 */
export function owmNumber(value: number): string {
  if (!Number.isFinite(value)) return '0.00';
  const fixed = value.toFixed(2);
  return fixed === '-0.00' ? '0.00' : fixed;
}

/* ── The plot, and the projection both directions share ───────────────── */

/** The plot of a map, in ABSOLUTE surface units. */
export interface OwmPlot {
  /** Surface x of evolution `0`, and y of visibility `1`. */
  x0: number;
  y0: number;
  width: number;
  height: number;
}

/** The reference map an import lays out on, and an export falls back to. */
export const OWM_DEFAULT_MAP_WIDTH = WARDLEY_BACKGROUND.geometry.width;
export const OWM_DEFAULT_MAP_HEIGHT = WARDLEY_BACKGROUND.geometry.height;

/**
 * The plot of a background element, in absolute units — the declaration's
 * margins, never a hand-written inset.
 *
 * `templates/maps.ts` learned this the hard way: a plot copied as four numbers
 * drifted from the drawn one, and a rule measuring against the declaration then
 * judged nodes laid out against the copy. Both directions of this format read
 * the same function for the same reason.
 */
export function owmPlotOf(bound: {
  x: number;
  y: number;
  w: number;
  h: number;
}): OwmPlot {
  const plot = backgroundPlot(WARDLEY_BACKGROUND, bound.w, bound.h);
  return {
    x0: bound.x + plot.x0,
    y0: bound.y + plot.y0,
    width: plot.width,
    height: plot.height,
  };
}

/** The default plot: a reference map at the origin. */
export function owmDefaultPlot(): OwmPlot {
  return owmPlotOf({
    x: 0,
    y: 0,
    w: OWM_DEFAULT_MAP_WIDTH,
    h: OWM_DEFAULT_MAP_HEIGHT,
  });
}

/**
 * `[visibility, evolution]` → a surface point.
 *
 * Mind the inversion, which is the one thing about these axes that is easy to
 * get backwards and impossible to see in a test that only round-trips: OWM's
 * visibility `1.0` is the TOP of the value chain, and a canvas' y grows
 * downwards.
 */
export function owmPointOf(
  plot: OwmPlot,
  visibility: number,
  evolution: number
): [number, number] {
  return [
    plot.x0 + evolution * plot.width,
    plot.y0 + (1 - visibility) * plot.height,
  ];
}

/** A surface point → `[visibility, evolution]`. The exact inverse. */
export function owmCoordsOf(
  plot: OwmPlot,
  x: number,
  y: number
): { visibility: number; evolution: number } {
  return {
    visibility: 1 - (y - plot.y0) / plot.height,
    evolution: (x - plot.x0) / plot.width,
  };
}

/* ── The board the writer speaks about ────────────────────────────────── */

/**
 * The artefacts the writer speaks about, picked out of a surface's elements and
 * kept in the order they were given.
 *
 * Document order matters for the same reason it does in BPMN: it decides which
 * map is THE map when a board holds several, and it is the order every section
 * of the produced file is written in — so a file exported twice from an
 * untouched board is the same file, byte for byte.
 *
 * `notes` is every text element with NO role. That is a deliberate reading and
 * not a leak: an OWM `note` IS a free text at a position, so a text somebody
 * dropped on the map is written as one. Only a text carrying the `label` role
 * is a name, and only a name is resolved onto a node.
 */
export interface WardleyExportBoard {
  maps: WardleyBackgroundElementModel[];
  nodes: WardleyNodeElementModel[];
  labels: TextElementModel[];
  notes: TextElementModel[];
  connectors: ConnectorElementModel[];
}

/**
 * A name a file system will accept, minus the extension: the shared
 * `safeFilename` with Wardley's fallback — `map`, because that is what an OWM
 * document is. Held to it by `safe-filename-parity.unit.spec.ts`.
 */
export function wardleySafeFilename(raw: string | undefined): string {
  return safeFilename(raw, 'map');
}

/* ── Matching a name to the artefact it names ─────────────────────────── */

/** How far a label may sit from where this node's label belongs, in units. */
const LABEL_MATCH_TOLERANCE = 24;

/** The label box an import writes, and the width a prediction assumes. */
export const OWM_LABEL_WIDTH = 200;
export const OWM_LABEL_HEIGHT = LABEL_FONT_SIZE + 8;

/* ── A name's offset, `label [x, y]` ──────────────────────────────────── */

/**
 * The kinds whose line OWM reads a `label [x, y]` on, each with the
 * `increaseLabelSpacing` its strategy declares (0 reads as 1).
 *
 * Read against onlinewardleymaps' `setLabel` (`constants/extractionFunctions.ts`):
 * only the component family runs it — `component`, `market` (×1) and
 * `ecosystem` (×3, so its default is `[15, -30]`) — and a Labre `method` is
 * written as a component. `anchor`, the climate arrows and a plain `pipeline`
 * line never read one, so on those lines `label [...]` stays in the carried
 * tail, verbatim, as any modifier this pack does not draw.
 */
const OWM_LABEL_SPACING: Partial<Record<WardleyNodeKind, number>> = {
  component: 1,
  method: 1,
  market: 1,
  ecosystem: 3,
};

/** OWM's `defaultLabelOffset` (`constants/defaults.ts`), in its pixels. */
const OWM_DEFAULT_LABEL = { x: 5, y: -10 };

/**
 * The size OWM writes a name at (`ComponentTextSymbol`, `14px`).
 *
 * It is the unit an offset is measured in. OWM sizes its map to the browser
 * window unless a `size` line pins it, and adds `label [x, y]` to the node's
 * centre in fixed pixels whatever that size is: the offset is relative to the
 * WORDS, never to the plot. So it is scaled by the ratio of the two name
 * sizes, and not by the plot as the renderer JSON's is (`renderer-json.ts`,
 * whose renderer declares its canvas).
 */
const OWM_NAME_FONT_SIZE = 14;
const OWM_LABEL_SCALE = LABEL_FONT_SIZE / OWM_NAME_FONT_SIZE;

/** An offset as OWM writes one: the name's start, from the node's centre. */
export interface OwmLabelOffset {
  x: number;
  y: number;
}

/** Whether OWM reads `label [x, y]` on this kind's line. */
export function owmReadsLabel(kind: string): boolean {
  return OWM_LABEL_SPACING[kind as WardleyNodeKind] !== undefined;
}

function owmDefaultLabel(kind: string): OwmLabelOffset {
  const spacing = OWM_LABEL_SPACING[kind as WardleyNodeKind] ?? 1;
  return { x: OWM_DEFAULT_LABEL.x * spacing, y: OWM_DEFAULT_LABEL.y * spacing };
}

/**
 * How far an OWM offset moves a name from the toolbox's slot (right of the
 * node, centred on it), in surface units.
 *
 * OWM's DEFAULT offset IS that slot, the way the renderer JSON's is
 * (`jsonLabelShift`): a file that says nothing and a file that spells the
 * default draw the same name, and a name nobody moved writes nothing back.
 * Only the difference from the default moves it, so the slot keeps its own
 * alignment and the inverse needs no measurement of the words.
 */
export function owmLabelShift(
  kind: string,
  offset: OwmLabelOffset
): { x: number; y: number } {
  const base = owmDefaultLabel(kind);
  return {
    x: (offset.x - base.x) * OWM_LABEL_SCALE,
    y: (offset.y - base.y) * OWM_LABEL_SCALE,
  };
}

/** The inverse of {@link owmLabelShift}, to two decimals as OWM writes one. */
function owmLabelOffset(
  kind: string,
  shift: { x: number; y: number }
): OwmLabelOffset {
  const base = owmDefaultLabel(kind);
  return {
    x: roundLabel(shift.x / OWM_LABEL_SCALE + base.x),
    y: roundLabel(shift.y / OWM_LABEL_SCALE + base.y),
  };
}

/** Half an OWM pixel: closer to the default than that is the default. */
const OWM_LABEL_TOLERANCE = 0.5;

/** Whether an offset is OWM's default for the kind, so nothing need be written. */
function isDefaultOwmLabel(kind: string, offset: OwmLabelOffset): boolean {
  const base = owmDefaultLabel(kind);
  return (
    Math.abs(offset.x - base.x) < OWM_LABEL_TOLERANCE &&
    Math.abs(offset.y - base.y) < OWM_LABEL_TOLERANCE
  );
}

/** `label [x, y]`, numbers as short as they are exact (`12`, `-8.5`). */
function owmLabelText(offset: OwmLabelOffset): string {
  return `label [${offset.x}, ${offset.y}]`;
}

/** Two decimals, as OWM's `toFixed(2)` writes a name somebody dragged. */
const LABEL_DECIMALS = 100;
const roundLabel = (value: number) => {
  const rounded = Math.round(value * LABEL_DECIMALS) / LABEL_DECIMALS;
  return Object.is(rounded, -0) ? 0 : rounded;
};

/** What opens the modifier, as OWM's `split('label [')` spells it. */
const OWM_LABEL_OPENER = 'label [';

/**
 * The FIRST `label [x, y]` in a line's tail, and the tail without it.
 *
 * OWM's own reading (`setLabel`): the text after `label [` up to the next `]`,
 * split on the comma. A pair this cannot make two numbers of is not taken:
 * `offset` is `undefined` and the tail is returned whole, so the modifier
 * stays carried verbatim rather than being half-read.
 */
export function readOwmLabel(tail: string): {
  offset?: OwmLabelOffset;
  rest: string;
} {
  // Two `indexOf`s and no regex: a pattern with a leading `\s*` rescans every
  // run of spaces from each of its positions, which is quadratic on a line
  // that ends in thousands of them — and a file is untrusted input.
  const start = tail.indexOf(OWM_LABEL_OPENER);
  if (start === -1) return { rest: tail };
  const close = tail.indexOf(']', start + OWM_LABEL_OPENER.length);
  if (close === -1) return { rest: tail };
  // `parseFloat`, as OWM's: `[, 5]` is no pair there, where `Number('')` is 0.
  const [x, y] = tail
    .slice(start + OWM_LABEL_OPENER.length, close)
    .split(',')
    .map(part => Number.parseFloat(part));
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return { rest: tail };
  }
  // The modifier leaves with the spaces in front of it: ` label [12, -8]`
  // out of ` label [12, -8] (build)` leaves ` (build)`.
  return {
    offset: { x, y },
    rest: tail.slice(0, start).trimEnd() + tail.slice(close + 1),
  };
}

type Box = { x: number; y: number; w: number; h: number };

const boxOf = (element: {
  elementBound: { x: number; y: number; w: number; h: number };
}): Box => {
  const { x, y, w, h } = element.elementBound;
  return { x, y, w, h };
};

/**
 * Where a label for this node would be written, under each of the three
 * conventions this library actually uses.
 *
 * `actions.ts` writes a name to the RIGHT of the circle it names;
 * `templates/maps.ts` writes some to the left and some centred above; this
 * reader writes to the right, and above for a pipeline. All four are the same
 * two numbers — the node's own half-size plus {@link LABEL_GAP} — so the
 * prediction is computed from the node rather than tabulated, and a node of any
 * size (a market is 30 units across, an ecosystem 40) is predicted correctly
 * without a table to keep in step.
 */
function labelAnchors(node: Box, label: Box): [number, number][] {
  const cx = node.x + node.w / 2;
  const cy = node.y + node.h / 2;
  const rx = node.w / 2;
  const ry = node.h / 2;
  return [
    // To the right, vertically centred — the toolbox's own gesture.
    [cx + rx + LABEL_GAP, cy - label.h / 2],
    // To the left, vertically centred.
    [cx - rx - LABEL_GAP - label.w, cy - label.h / 2],
    // Centred above.
    [cx - label.w / 2, cy - ry - LABEL_GAP - label.h],
  ];
}

/** What {@link matchLabels} reads of a node: a model, or a file's marker. */
export interface LabelledNode {
  id: string;
  kind: string;
  role?: string;
  elementBound: { x: number; y: number; w: number; h: number };
  /** The groups holding it, innermost first (a model's `groups`). */
  groups?: readonly { id: string }[];
}

/** What {@link matchLabels} reads of a label. */
export interface LabelBox {
  text?: unknown;
  elementBound: { x: number; y: number; w: number; h: number };
  /** The groups holding it, innermost first (a model's `groups`). */
  groups?: readonly { id: string }[];
}

/**
 * Which label names which node — the one heuristic in this module.
 *
 * A name is a separate element on this canvas, so "which node is this the name
 * of" is a question the document does not answer directly and the writer has to
 * ask of the geometry. The naive answer — nearest node to the label box — is
 * WRONG on a real map and provably so: two components 60 units apart
 * horizontally and 17 apart vertically (which is nothing on a 1530-wide plot,
 * and is exactly what the tea-shop corpus holds) put the lower one's centre
 * INSIDE the upper one's label box, so it wins by a distance of half a unit and
 * steals the name.
 *
 * What is asked instead is: how far is this label from where a label for this
 * node WOULD have been written? A wrong node's answer is a whole node spacing;
 * the right node's is the few units between one convention and another. Pairs
 * within {@link LABEL_MATCH_TOLERANCE} are then assigned greedily, closest
 * first, ties broken by document order — so the assignment is a function of the
 * document and not of the iteration order.
 *
 * A pipeline HANDLE never claims a label: it sits on the body's top edge, right
 * under the name the body owns, and would win every pipeline's name from it.
 * A Porter's-forces glyph never claims one either, and for a sharper reason: it
 * HAS no name — its one letter is the shape's own inner text — so any label it
 * matched would be some neighbouring artefact's, taken out of that artefact's
 * mouth and then thrown away, since a force is not written to the file at all.
 *
 * Typed on the four facts it reads rather than on the models, so the SVG
 * reader (`svg-recognise-labre.ts`) names the nodes of Labre's own export with
 * this very function, from the bounds the file's markers carry: an export and
 * the import of that export cannot disagree about whose name is whose.
 */
export function matchLabels(
  nodes: readonly LabelledNode[],
  labels: readonly LabelBox[]
): Map<string, string> {
  const byNode = new Map<string, string>();
  for (const [id, label] of matchNodeLabels(nodes, labels)) {
    byNode.set(id, textOf(label));
  }
  return byNode;
}

/**
 * Whether a node may own a label at all.
 *
 * A handle sits on the pipeline body's top edge, directly under the name the
 * BODY owns, and would win it from the body every time. A roleless node is a
 * glyph's own wiring (a market's three inner dots) and names nothing. An AREA
 * claims none either, and it is the one that would do real damage: a zone is
 * drawn around the components it groups, so its box sits next to every label
 * on the map and would win one from the artefact it belongs to.
 */
function takesAName(node: LabelledNode): boolean {
  return (
    node.kind !== 'handle' &&
    node.kind !== 'porter' &&
    node.kind !== 'area' &&
    node.role !== undefined
  );
}

/** {@link matchLabels}, answering with the label itself rather than its text. */
function matchLabelElements<N extends LabelledNode, L extends LabelBox>(
  nodes: readonly N[],
  labels: readonly L[]
): Map<string, L> {
  type Pair = { distance: number; node: number; label: number };
  const candidates: Pair[] = [];

  nodes.forEach((node, nodeIndex) => {
    if (!takesAName(node)) return;
    const nodeBox = boxOf(node);
    labels.forEach((label, labelIndex) => {
      const labelBox = boxOf(label);
      const distance = Math.min(
        ...labelAnchors(nodeBox, labelBox).map(([x, y]) =>
          Math.hypot(labelBox.x - x, labelBox.y - y)
        )
      );
      if (distance <= LABEL_MATCH_TOLERANCE) {
        candidates.push({ distance, node: nodeIndex, label: labelIndex });
      }
    });
  });

  candidates.sort(
    (a, b) => a.distance - b.distance || a.node - b.node || a.label - b.label
  );

  const byNode = new Map<string, L>();
  const takenLabels = new Set<number>();
  const takenNodes = new Set<number>();
  for (const pair of candidates) {
    if (takenNodes.has(pair.node) || takenLabels.has(pair.label)) continue;
    takenNodes.add(pair.node);
    takenLabels.add(pair.label);
    byNode.set(nodes[pair.node].id, labels[pair.label]);
  }
  return byNode;
}

/**
 * The label grouped with each node: the stored link between an artefact and
 * its name, which the toolbox, the shipped maps and the OWM import all write
 * (`toolbox.ts`, `templates/maps.ts`, `import.ts`).
 *
 * A label belongs to the innermost group on its chain that directly holds a
 * node able to take a name — its own group for a component, a market (whose
 * dots name nothing) or a climate arrow, the outer group for a pipeline,
 * whose name sits in a group with the handle and that group in one with the
 * body. A group is trusted only when it is unambiguous: exactly one such node
 * and exactly one label. A group somebody drew around several artefacts names
 * nothing, and its members fall through to the geometry.
 */
function matchLabelsByGroup<N extends LabelledNode, L extends LabelBox>(
  nodes: readonly N[],
  labels: readonly L[]
): Map<string, L> {
  const nodesIn = new Map<string, N[]>();
  for (const node of nodes) {
    const group = node.groups?.[0]?.id;
    if (group === undefined || !takesAName(node)) continue;
    nodesIn.set(group, [...(nodesIn.get(group) ?? []), node]);
  }
  const labelsIn = new Map<string, L[]>();
  for (const label of labels) {
    const group = label.groups?.find(g => nodesIn.has(g.id))?.id;
    if (group === undefined) continue;
    labelsIn.set(group, [...(labelsIn.get(group) ?? []), label]);
  }
  const matched = new Map<string, L>();
  for (const [group, owners] of nodesIn) {
    const named = labelsIn.get(group);
    if (owners.length === 1 && named?.length === 1) {
      matched.set(owners[0].id, named[0]);
    }
  }
  return matched;
}

/**
 * Which label names which node: by GROUP first ({@link matchLabelsByGroup}),
 * then by place ({@link matchLabelElements}) for what no group settles.
 *
 * The group is the answer whenever the document has one, and no amount of
 * moving or renaming changes it: two names swapped by hand stay swapped, a
 * chain of renames is kept, a name dragged across the map still names its
 * node. The toolbox, the shipped maps and the imports all write it.
 *
 * What is left — a node a user ungrouped from its name, a hand-made text, a
 * map imported before the import grouped it — is matched by place, exactly as
 * before groups were read. Nothing else is read: a name's text or a node's
 * OWM id once stood in for the group here, and every such guess lost a
 * user's rename on some board (two copies of one map, a name swapped by
 * hand), where place alone loses nothing it did not already.
 *
 * Shared by the OWM writer and, through {@link matchLabels}, by the renderer
 * JSON writer and Labre's own SVG reader, so a map is named the same way
 * whichever file it leaves as or comes back from.
 */
export function matchNodeLabels<N extends LabelledNode, L extends LabelBox>(
  nodes: readonly N[],
  labels: readonly L[]
): Map<string, L> {
  const matched = matchLabelsByGroup(nodes, labels);
  const claimed = new Set(matched.values());
  // ponytail: place only past the group, so an UNGROUPED name moved further
  // than LABEL_MATCH_TOLERANCE from its slot is not found: the OWM writer then
  // falls back to the name the node's file gave it (offset and rename lost),
  // and a node drawn here leaves unnamed. Ceiling: a name a user ungrouped and
  // dragged away. Upgrade: none needed while the imports and the toolbox
  // group every node with its name.
  const byPlace = matchLabelElements(
    nodes.filter(node => !matched.has(node.id)),
    labels.filter(label => !claimed.has(label))
  );
  return new Map([...matched, ...byPlace]);
}

/** A text element's string, whether it is a `Y.Text` or a test's plain one. */
function textOf(element: { text?: unknown }): string {
  const text = element.text;
  return text === undefined || text === null ? '' : String(text);
}

/* ── What a node is, in OWM's vocabulary ──────────────────────────────── */

/**
 * The keyword each drawn kind is written under.
 *
 * `method` is the one that is not a mapping: OWM has no `method` ELEMENT — a
 * method is the `(build)` / `(buy)` / `(outsource)` decorator on a component
 * line — so a Labre method node is written as a component and the export warns
 * that the method itself could not be said. `pipeline` and `handle` are absent
 * because a pipeline is written from its BODY, in its own section — and
 * `porter` because OWM has no word for an external competition force at all —
 * and `area` for the same silence, since the format has no word for a zone of
 * the map either. The node loop skips both before this table is consulted, so a
 * kind's absence here is never the reason it is left out.
 *
 * The climate annotations DO have a word, and OWM's own spelling of the second
 * one is `deaccelerator` — not a typo on this side but the keyword the
 * reference parser claims, so writing `decelerator` would produce a line no
 * other Wardley tool reads. Both are written like a component line, `keyword
 * name [visibility, evolution]`, which is exactly what they are in that format.
 */
const OWM_KEYWORD_OF_KIND: Partial<Record<WardleyNodeKind, string>> = {
  component: 'component',
  anchor: 'anchor',
  market: 'market',
  ecosystem: 'ecosystem',
  method: 'component',
  accelerator: 'accelerator',
  decelerator: 'deaccelerator',
};

/** What one element carried from the file it came out of, if anything. */
function carriedOf(
  element: GfxPrimitiveElementModel
): ForeignInterchange | undefined {
  return element.interchange?.[WARDLEY_OWM_FORMAT_ID];
}

/** The verbatim tail of the line this element was, or the empty string. */
function tailOf(element: GfxPrimitiveElementModel): string {
  return carriedOf(element)?.attrs?.[OWM_SCOPE.self]?.[OWM_TAIL_ATTR] ?? '';
}

/* ── The writer ───────────────────────────────────────────────────────── */

export interface WardleyOwmExportOptions {
  /** The board's own title, already sanitized by the caller. */
  name?: string;
}

/**
 * The board as an OWM document, plus what the format could not say.
 *
 * Sections in a fixed order — title, nodes, pipelines, notes, evolutions,
 * links, carried lines — and DOCUMENT order inside each. That pairing is what
 * makes the fixed point hold: the reader creates elements in the order it meets
 * them, so a file's sections come back as a document whose order re-sections
 * identically.
 */
export function exportWardleyOwmWithWarnings(
  board: WardleyExportBoard,
  options: WardleyOwmExportOptions = {}
): { text: string; warnings: string[] } {
  const warnings: string[] = [];

  const map = board.maps[0];
  if (board.maps.length > 1) {
    warnings.push(
      `This board holds ${board.maps.length} Wardley maps and an OWM file holds one. Everything was measured against the first map in the document; the others' coordinates are read against it too.`
    );
  }
  if (!map) {
    warnings.push(
      'No Wardley map background was found, so there is no plot to measure against. Coordinates were read against a default 1600 × 900 map at the origin.'
    );
  }
  const plot = map ? owmPlotOf(boxOf(map)) : owmDefaultPlot();

  const carried = map ? carriedOf(map) : undefined;
  const titleAttr = carried?.attrs?.[OWM_SCOPE.document]?.[OWM_TITLE_ATTR];
  // A name of nothing but spaces is a name the caller does not have, and this
  // is a PUBLIC entry point (P3: labre-mcp calls it directly, with whatever it
  // has). `title ` with a trailing space and no title after it is not a
  // statement any reader can do anything with — and the reference one would
  // give the map the empty string as its name.
  const named =
    options.name !== undefined && options.name.trim().length > 0
      ? options.name
      : undefined;
  // The FILE's title wins, and the caller's name is the fallback — D3's rule
  // applied to the one thing this format has an identity for besides a
  // component's name: record what we were given, never reconstruct what we
  // think we sent. It is the same precedence `interchange.<fmt>.id` already has
  // on every element, and it was the other way round until a browser recette
  // caught it: a tea-shop map imported under its own title
  // ("Tea Shop moderne 2026 …") left again as "BlockSuite Playground", because
  // the host's document name is what the command passes as `context.name` and
  // it was overriding the title the file actually carried.
  //
  // The unit suite could not see it, and that is worth saying: a fixed-point
  // test passes the SAME `name` through both halves, so the two candidates
  // agree in every round trip and the precedence between them is unobservable.
  // The assertion shape that catches it is an import whose file has a title
  // followed by an export under a DIFFERENT name.
  const title = titleAttr ?? named;
  if (titleAttr !== undefined && named !== undefined && titleAttr !== named) {
    warnings.push(
      `This map came from a file titled "${titleAttr}", and that is the title written out — not "${named}", which is what the board is called here. Rename the map inside the file if you want the exported title to change.`
    );
  }

  /* Names, resolved once and read by every section. */
  const labelByNode = matchNodeLabels(board.nodes, board.labels);
  const nameByNode = new Map(
    [...labelByNode].map(([id, label]) => [id, textOf(label)])
  );
  const unnamed: WardleyNodeElementModel[] = [];
  // MEMOIZED, and it is not an optimization: a node is asked for its name once
  // per section it appears in — its own line, and every link that ends on it —
  // and an unnamed one would otherwise be counted twice and christened twice,
  // so one artefact would leave under two names and the links would disagree
  // with the components.
  const resolved = new Map<string, string>();
  const nameOf = (node: WardleyNodeElementModel): string => {
    const already = resolved.get(node.id);
    if (already !== undefined) return already;

    const matched = nameByNode.get(node.id);
    const carriedHere = carriedOf(node);
    let name: string;
    if (matched !== undefined && matched.trim().length > 0) {
      name = matched;
    } else if (
      // A carried id is what the FILE called this thing (D3) — but only when it
      // is one. A handle this reader minted so a composite's own wiring could
      // resolve says `element`, and is not a name anybody wrote.
      carriedHere?.element === undefined &&
      carriedHere?.id !== undefined &&
      carriedHere.id.length > 0
    ) {
      name = carriedHere.id;
    } else {
      unnamed.push(node);
      name = `Component ${unnamed.length}`;
    }
    resolved.set(node.id, name);
    return name;
  };

  /* Which nodes are not components: pipeline parts, and evolved twins. */
  const twins = new Set<string>();
  for (const connector of board.connectors) {
    if (connector.role !== WARDLEY_ROLE.changeArrow) continue;
    const target = connector.target?.id;
    if (target !== undefined) twins.add(target);
  }

  const nodeById = new Map(board.nodes.map(node => [node.id, node]));
  const centreOf = (node: WardleyNodeElementModel) => {
    const box = boxOf(node);
    return owmCoordsOf(plot, box.x + box.w / 2, box.y + box.h / 2);
  };

  const offPlot: string[] = [];
  const pair = (node: WardleyNodeElementModel, name: string) => {
    const { visibility, evolution } = centreOf(node);
    if (visibility < 0 || visibility > 1 || evolution < 0 || evolution > 1) {
      offPlot.push(name);
    }
    return `[${owmNumber(visibility)}, ${owmNumber(evolution)}]`;
  };

  /**
   * What follows a node line's pair: `label [x, y]` read off where its name
   * IS, then the tail the line carried — so a name moved on the canvas moves
   * in the file too.
   *
   * A map imported before the name was drawn at its offset still carries
   * `label [x, y]` in its stored tail, with the name at the default slot. The
   * tail wins there: the drawing at the default says nothing, the tail is what
   * the file said, and dropping it would lose a modifier the import promised
   * to give back. Once the name is moved, the drawing is the newer statement
   * and replaces the tail's, so the line never says `label` twice.
   *
   * Only a left-aligned name: OWM places a name by where its words START, and
   * a centred or right-aligned box has no start this writer can measure.
   */
  const modifiersOf = (node: WardleyNodeElementModel): string => {
    const tail = tailOf(node);
    const label = labelByNode.get(node.id);
    if (
      label === undefined ||
      !owmReadsLabel(node.kind) ||
      (label.textAlign ?? TextAlign.Left) !== TextAlign.Left
    ) {
      return tail;
    }
    const at = boxOf(node);
    const box = boxOf(label);
    // Measured from the box's top-left corner, never its centre: editing a
    // left-aligned name resizes the box to its words and keeps that corner
    // (`EdgelessTextEditor`), so a renamed name nobody moved stays a default.
    const offset = owmLabelOffset(node.kind, {
      x: box.x - (at.x + at.w + LABEL_GAP),
      y: box.y - (at.y + at.h / 2 - OWM_LABEL_HEIGHT / 2),
    });
    if (isDefaultOwmLabel(node.kind, offset)) return tail;
    return ` ${owmLabelText(offset)}${readOwmLabel(tail).rest}`;
  };

  /* ── Sections ─────────────────────────────────────────────────────── */

  const nodeLines: string[] = [];
  const pipelineLines: string[] = [];
  const methodNodes: string[] = [];
  const porterNodes: string[] = [];
  const areaNodes: string[] = [];

  for (const node of board.nodes) {
    if (node.role === undefined) continue; // a glyph's own wiring, not an artefact
    if (node.kind === 'handle') continue;
    // Skipped BEFORE `nameOf`, and that is the whole reason it is a branch of
    // its own rather than a missing entry in `OWM_KEYWORD_OF_KIND`: a force
    // carries no name, so asking for one would christen it "Component 3" and
    // count it among the artefacts that lost theirs — a warning about a loss
    // that never happened, on a line the file does not contain.
    if (node.kind === 'porter') {
      porterNodes.push(node.id);
      continue;
    }
    // Same branch, same reason: an area's name is its own inner text rather
    // than a label beside it, so `nameOf` would find none and christen the zone
    // "Component 4" — counting a nameless artefact among the ones that lost
    // their name, on a line the file does not contain either way.
    if (node.kind === 'area') {
      areaNodes.push(node.id);
      continue;
    }
    if (twins.has(node.id)) continue; // written by its `evolve` line

    const name = nameOf(node);

    if (node.kind === 'pipeline') {
      const box = boxOf(node);
      const left = owmCoordsOf(plot, box.x, box.y).evolution;
      const right = owmCoordsOf(plot, box.x + box.w, box.y).evolution;
      pipelineLines.push(
        `pipeline ${owmName(name)} [${owmNumber(left)}, ${owmNumber(right)}]${tailOf(node)}`
      );
      continue;
    }

    const keyword = OWM_KEYWORD_OF_KIND[node.kind];
    if (keyword === undefined) continue;
    if (node.kind === 'method') methodNodes.push(name);
    nodeLines.push(
      `${keyword} ${owmName(name)} ${pair(node, name)}${modifiersOf(node)}`
    );
  }

  const noteLines = board.notes.map(note => {
    const box = boxOf(note);
    const { visibility, evolution } = owmCoordsOf(
      plot,
      box.x + box.w / 2,
      box.y + box.h / 2
    );
    return `note ${owmName(textOf(note))} [${owmNumber(visibility)}, ${owmNumber(evolution)}]${tailOf(note)}`;
  });

  const evolveLines: string[] = [];
  const linkLines: string[] = [];
  const looseArrows: string[] = [];
  const looseLinks: string[] = [];
  const movedTwins: string[] = [];

  for (const connector of board.connectors) {
    const role = connector.role;
    if (role !== WARDLEY_ROLE.dependency && role !== WARDLEY_ROLE.changeArrow) {
      continue;
    }
    const from = connector.source?.id;
    const to = connector.target?.id;
    const source = from === undefined ? undefined : nodeById.get(from);
    const target = to === undefined ? undefined : nodeById.get(to);

    if (role === WARDLEY_ROLE.changeArrow) {
      if (!source || !target) {
        looseArrows.push(connector.id);
        continue;
      }
      const was = nameOf(source);
      const becomes = nameOf(target);
      const here = centreOf(source);
      const there = centreOf(target);
      // OWM's `evolve` moves a component along the evolution axis and says
      // nothing about the value chain, so a twin drawn at a different height is
      // a sentence the format has no way to write down.
      if (
        Math.abs(
          owmNumberValue(here.visibility) - owmNumberValue(there.visibility)
        ) > 0
      ) {
        movedTwins.push(was);
      }
      evolveLines.push(
        becomes === was
          ? `evolve ${owmName(was)} ${owmNumber(there.evolution)}${tailOf(target)}`
          : `evolve ${evolvePair(was, becomes)} ${owmNumber(there.evolution)}${tailOf(target)}`
      );
      continue;
    }

    if (!source || !target) {
      looseLinks.push(connector.id);
      continue;
    }
    // `source` is the CONSUMER and `target` is what it needs — the verb of
    // `wardley:dependency` (ADR 0010, and `reading.ts`). Never inverted here:
    // the arrow the user drew is the statement, and a writer that flipped it
    // would publish the opposite of what the board says.
    linkLines.push(`${owmName(nameOf(source))}->${owmName(nameOf(target))}`);
  }

  // NOT deduplicated. Two identical lines in a file — `// same` twice, two
  // `pioneers` blocks — are two lines the reader carried and counted as two,
  // and collapsing them here would lose one of them against a report that said
  // it was kept. D1's whole promise is that a carried line comes back; "unless
  // it looked like another one" is not a clause it has.
  const carriedLines = carried?.children?.[OWM_SCOPE.document] ?? [];

  /* ── Warnings the writer owes the person who clicked Export ───────── */

  if (unnamed.length > 0) {
    warnings.push(
      `${unnamed.length} artefact${unnamed.length === 1 ? ' has' : 's have'} no name on the map and ${unnamed.length === 1 ? 'was' : 'were'} written as "Component 1", "Component 2"… — an OWM component is identified by its name.`
    );
  }
  const duplicates = duplicateNames([...nodeLines, ...pipelineLines]);
  if (duplicates.length > 0) {
    warnings.push(
      `${duplicates.join(', ')} ${duplicates.length === 1 ? 'is the name of' : 'are the names of'} more than one artefact. OWM identifies a component by its name, so every link naming one of these means the first.`
    );
  }
  if (offPlot.length > 0) {
    warnings.push(
      `${offPlot.length} artefact${offPlot.length === 1 ? '' : 's'} sit outside the map's plot, so their coordinates fall outside 0…1 and other tools will draw them off the map: ${offPlot.slice(0, 5).join(', ')}${offPlot.length > 5 ? '…' : ''}.`
    );
  }
  if (methodNodes.length > 0) {
    warnings.push(
      `${methodNodes.length} component${methodNodes.length === 1 ? ' carries' : 's carry'} a method (build / buy / outsource). OWM writes a method as a decorator this export cannot tell apart, so ${methodNodes.length === 1 ? 'it was' : 'they were'} written as plain components.`
    );
  }
  if (porterNodes.length > 0) {
    warnings.push(
      `${porterNodes.length} Porter's forces glyph${porterNodes.length === 1 ? '' : 's'} could not be written: OWM has no word for an external competition force, so ${porterNodes.length === 1 ? 'it was' : 'they were'} left out.`
    );
  }
  if (areaNodes.length > 0) {
    warnings.push(
      `${areaNodes.length} area${areaNodes.length === 1 ? '' : 's'} could not be written: OWM has no word for a zone of the map, so ${areaNodes.length === 1 ? 'it was' : 'they were'} left out.`
    );
  }
  if (looseLinks.length > 0) {
    warnings.push(
      `${looseLinks.length} link${looseLinks.length === 1 ? ' has an end' : 's have ends'} that is loose or attached to something that is not a Wardley artefact. A link names two components, so ${looseLinks.length === 1 ? 'it was' : 'they were'} left out.`
    );
  }
  if (looseArrows.length > 0) {
    // Two losses, not one, and the second is the one nobody would guess: the
    // node an evolution arrow points AT is written by the `evolve` line rather
    // than as a component of its own, so when the arrow cannot be written the
    // twin has no line either and leaves the file altogether.
    warnings.push(
      `${looseArrows.length} evolution arrow${looseArrows.length === 1 ? ' has an end' : 's have ends'} that is loose or attached to something that is not a Wardley artefact, so ${looseArrows.length === 1 ? 'it was' : 'they were'} left out — and so ${looseArrows.length === 1 ? 'was the evolved component it points at, which is written by its `evolve` line and has no line of its own' : 'were the evolved components they point at, which are written by their `evolve` lines and have no lines of their own'}.`
    );
  }
  if (movedTwins.length > 0) {
    warnings.push(
      `${movedTwins.length} evolution arrow${movedTwins.length === 1 ? '' : 's'} ends at a different height on the value chain (${movedTwins.slice(0, 5).join(', ')}). OWM's \`evolve\` moves a component along the evolution axis only, so the change of visibility was not written.`
    );
  }

  /* ── The document ─────────────────────────────────────────────────── */

  const sections = [
    title === undefined ? [] : [`title ${title}`],
    nodeLines,
    pipelineLines,
    noteLines,
    evolveLines,
    linkLines,
    carriedLines,
  ].filter(section => section.length > 0);

  const text = sections.map(section => section.join('\n')).join('\n\n') + '\n';
  return { text, warnings };
}

/** The value a coordinate is WRITTEN as, so a comparison agrees with the file. */
function owmNumberValue(value: number): number {
  return Number(owmNumber(value));
}

/** The names two artefacts share, in first-seen order. */
function duplicateNames(lines: readonly string[]): string[] {
  const seen = new Set<string>();
  const twice = new Set<string>();
  for (const line of lines) {
    // `<keyword> <name> [` — the name is everything between the two.
    const match = /^\S+\s+(.*?)\s+\[/.exec(line);
    if (!match) continue;
    const name = match[1];
    if (seen.has(name)) twice.add(name);
    seen.add(name);
  }
  return [...twice];
}

/**
 * The board as an OWM document — models in, text out, and nothing else.
 *
 * The signature P3 names: exported from this package's index so that labre-mcp
 * calls THIS function rather than keeping the copy ADR 0012 records as the one
 * violation of it.
 */
export function exportWardleyOwm(
  board: WardleyExportBoard,
  options: WardleyOwmExportOptions = {}
): string {
  return exportWardleyOwmWithWarnings(board, options).text;
}
