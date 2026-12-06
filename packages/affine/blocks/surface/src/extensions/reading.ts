import {
  type ChromeWording,
  getUniverseRegistry,
  hostLanguage,
  type PivotSnapshot,
  queryPivotProperties,
  type TagDef,
  translateKey,
} from '@labre/affine-shared/services';
import { createIdentifier } from '@labre/global/di';
import type { Bound } from '@labre/global/gfx';
import {
  LifeCycleWatcher,
  type BlockStdScope,
  type FrameworkId,
} from '@labre/std';
import type { RoleDefs, RoleId, SurfaceBlockModel } from '@labre/std/gfx';
import {
  GfxControllerIdentifier,
  GfxPrimitiveElementModel,
  readElementTags,
  resolvePivotBinding,
  roleIsA,
} from '@labre/std/gfx';
import type { ExtensionType } from '@labre/store';
import { effect, signal } from '@preact/signals-core';

// Straight at the two leaf modules rather than at the barrel, for the reason
// `validation.ts` states: `index.js` also re-exports the RENDERER, and a
// reading is a one-way read of pure declaration data that must never pull a
// canvas in.
import {
  backgroundPlot,
  type FrameworkBackgroundDef,
} from '../framework-background/def.js';
import {
  backgroundPlotRatios,
  backgroundTransitionBands,
  backgroundZoneAt,
  type BackgroundZoneFact,
  backgroundZones,
  containingFrame,
} from '../framework-background/facts.js';
import { type EndAliases, endAliases, resolveEnd } from './end-aliases.js';

/**
 * **The reversed reading** (MF3): what the tool can say about a component the
 * user has drawn, as a PROPOSAL — never as a write.
 *
 * The five readings are all functions of data that is already in the document
 * and already declared by a framework: the `role` vocabulary (PF1), the level-3
 * tags (ADR 0007), the typed edges (ADR 0010), and the framework background's
 * own zones and bands (PF5.15/16). Nothing here derives a value the user did not
 * state — the whole point of the PO's arbitration of 01/08/2026 is that a
 * reading is an OFFER:
 *
 * > the reversed reading is triggered on a click (never by automatic
 * > validation) and writes nothing without confirmation.
 *
 * So this module is pure on the way in ({@link readElement} takes elements and a
 * declaration, and returns a value object) and empty-handed on the way out: the
 * only writes in the whole feature are the two EXISTING commands a user may
 * choose to invoke from the panel — `tag.set` and `pivot.bind`.
 *
 * ## What is generic and what is declared
 *
 * Nothing in this file names Wardley, a nature, a phase or a dependency. A
 * framework declares a {@link ReadingProfile} — the same shape of contract as a
 * `ValidationRule`: data, comparable, reviewable, registered from the
 * FLAG-GATED view extension, because reading a map is tooling and a board whose
 * framework is switched off must simply stop being read (ADR 0009).
 */

/**
 * How a name is expected to read, for ONE value of the nature tag.
 *
 * A convention is a MOTIF, not a grammar: one case-insensitive regular
 * expression the name is expected to match, plus the sentence that says why.
 * Deliberately small — the library has no business shipping a linguist, and a
 * naming rule that a user cannot predict is worse than none.
 *
 * It is never blocking and never a violation: a reading says "this name does
 * not read like an activity", offers the wording, and stops there.
 */
export interface ReadingNamingConvention {
  /** The nature value id this convention describes, e.g. `wardley:nature/data`. */
  valueId: string;
  /**
   * `RegExp` SOURCE (not a literal), compiled with `i`, `u` and `s` and matched
   * against the element's name. A source string rather than a `RegExp` object so
   * a profile stays plain, serialisable data like every other declaration in
   * this repo.
   *
   * `s` (dotAll) is on because a canvas label is free text and wraps: without
   * it, `.` stops at the newline and an anchored pattern fails on every
   * two-line name whatever it says. A pattern that wants line semantics writes
   * them itself.
   */
  pattern: string;
  /**
   * The LANGUAGE this motif is a motif of, as a BCP-47 primary subtag
   * (`'en'`). A convention that declares one is applied only when the host says
   * it is serving that language ({@link hostLanguage}); it is **silent**
   * otherwise — including when the host says nothing at all.
   *
   * This is the field that stops an English gerund from judging a board named
   * in French. "Facturation" on an activity is neither followed nor broken, it
   * is out of scope, and a suggestion out of scope is worse than no suggestion:
   * it is wrong in both directions at once (a French activity gets told to use
   * a verb, a French datum called "Planning" gets told it reads as an action).
   *
   * Omitted, the convention is language-agnostic and always applies — for a
   * motif that genuinely is (a prefix, a code, a forbidden character). A
   * framework extends its coverage by shipping one more convention per language
   * for the same `valueId`; the first one in scope wins.
   */
  lang?: string;
  /** i18n key of the suggestion shown when the name does not match. */
  hintKey: string;
  /** English default, for a host that ships no catalogue. */
  hintFallback: string;
}

/**
 * How a framework names ONE end of its typed relation, in the panel.
 *
 * Key plus the framework's own wording, exactly like a role's label or a rule's
 * message: the host localises it, and a host with no catalogue still reads a
 * real phrase.
 */
export interface ReadingRelationSideLabel {
  labelKey: string;
  /** The framework's own English wording, for a host that ships no catalogue. */
  labelFallback: string;
}

/**
 * One wording a framework declares for the frame field of the panel: key plus
 * its own English, so a host with no catalogue still reads a real phrase.
 */
export interface ReadingFrameWording {
  labelKey: string;
  labelFallback: string;
}

/**
 * The typed edge a reading walks, and the two words the framework reads it
 * with.
 *
 * The wordings live HERE rather than in the panel because they are the
 * framework's own sentence and nobody else's: "Consumers (above)" is a Wardley
 * value chain, "Followed by" is a BPMN sequence, "Upstream" is a context map.
 * The panel used to hard-code the first pair, which is exactly what made the
 * reading a Wardley feature wearing a generic coat.
 */
export interface ReadingRelationDef {
  edgeRole: RoleId;
  /**
   * One wording per side, keyed by what the OTHER end is to the subject — the
   * same convention {@link ReadingRelation.side} carries. `supplier` labels the
   * edges LEAVING the subject (the subject is the `source`, i.e. the subject of
   * the role's verb), `consumer` the edges arriving at it.
   */
  sides: Record<ReadingRelationSide, ReadingRelationSideLabel>;
  /**
   * The framework claims its board has a VERTICAL reading — that the axis the
   * elements are drawn along IS the statement of order, so a link and the two
   * positions can contradict each other.
   *
   * Opt-in, and only Wardley opts in: on a value chain a consumer is drawn
   * above what it needs (ADR 0010 § 5), so an edge pointing the other way is a
   * disagreement worth reporting. On a BPMN pool, a context map or a storming
   * roll, "above" means nothing — two tasks side by side are not in conflict —
   * and a contradiction note there would be a complaint about a drawing that is
   * perfectly correct. Absent, {@link ReadingRelation.contradictsGeometry} is
   * always `false`, and the panel also drops the VALUE FLOW section: "value
   * flows up from X to Y" is the same vertical claim said the other way round.
   */
  geometry?: 'vertical';
}

/**
 * One framework's reading contract. Every section is optional: a framework that
 * declares only `appliesTo` gets the node-type line and nothing else, which is
 * exactly what a framework with no tags, no typed edges and no background
 * should get.
 */
export interface ReadingProfile {
  /** Stable id; one profile per framework today. */
  id: string;
  framework: FrameworkId;
  /** The framework's role vocabulary — hierarchy is resolved against it. */
  roles: RoleDefs;
  /**
   * The subject role. An element carrying it, or a specialisation of it, can be
   * read; anything else has no reading and the panel does not stand up.
   */
  appliesTo: RoleId;
  /**
   * The role of the element that NAMES the subject, when the name is a separate
   * element grouped with it — which is what a Wardley component is (a circle
   * and a free text). Absent, only the subject's own text is read.
   */
  labelRole?: RoleId;
  /** The type-3 tag carrying the subject's nature, and its naming conventions. */
  nature?: {
    tagId: string;
    conventions: readonly ReadingNamingConvention[];
  };
  /**
   * The typed edge whose two ends the relation reading walks — the one the
   * artefact is read THROUGH, and the one the panel lists first.
   */
  relation?: ReadingRelationDef;
  /**
   * The OTHER typed edges the same artefact is read through, read after
   * {@link relation} and listed under their own wordings.
   *
   * Absent for every framework whose artefacts carry one kind of line: a
   * Wardley component has a dependency, a BPMN task a sequence flow, and a
   * second table there would be a heading with nothing under it.
   *
   * It exists because UML's artefacts carry a DOZEN kinds of line, and the
   * panel answering with one of them reads as an answer rather than as a
   * selection: the PO's recette of 2026-09-14 (O8) opened the reading on a use
   * case whose only link was an `«include»` and was told "No typed link touches
   * this component", which the drawing plainly contradicted. One relation per
   * profile was a deliberate narrowing (`gfx/uml/src/reading.ts` argued it and
   * named what it left unread); what the recette established is that a reader
   * cannot tell a narrowing from a failure, because the panel says the same
   * thing in both cases.
   *
   * Every table is INDEPENDENT: its own `edgeRole`, its own two wordings, its
   * own `geometry` claim. `roleIsA` still applies to each, so a table declared
   * on a parent role reaches its children and two tables must not overlap — an
   * edge matching both would be listed twice. Order is the order the panel
   * reads them in, so the first is the question the artefact answers first.
   */
  alsoRelations?: readonly ReadingRelationDef[];
  /**
   * The frame the subject's ZONE is read from — Wardley's evolution phase, a
   * Core Domain Chart's quadrant, a BPMN pool's lane.
   */
  frame?: {
    backgroundRole: RoleId;
    /** The declaration itself, carried as data exactly like `roles` is. */
    background: FrameworkBackgroundDef;
    /**
     * The plot axis the zones are laid ALONG, for a frame read in one
     * dimension: Wardley's phases are columns of the evolution axis, so only
     * the `x` position matters and a component in the top or bottom margin of
     * the plot still has a phase.
     *
     * Absent, the frame is read in TWO dimensions: the subject is in the zone
     * whose rectangle holds its centre — a quadrant, a lane — and nowhere when
     * none does. A 2D frame has no transition band.
     */
    axis?: 'x' | 'y';
    /**
     * The panel's heading for the field — "Evolution phase", "Zone", "Lane".
     * The framework's own word, like a relation's sides: the panel used to
     * hard-code Wardley's, which a chart or a pool would have worn too.
     *
     * Optional because a 0.43 profile has no such field and a minor release
     * never breaks a host: absent, the panel reads
     * {@link READING_FRAME_DEFAULT_WORDING}, which is what 0.43 showed for
     * every frame (`readingFrameWording`).
     */
    label?: ReadingFrameWording;
    /**
     * What the field says when the subject sits in no zone of any frame.
     * Optional for the reason {@link label} is, with the same default.
     */
    none?: ReadingFrameWording;
  };
  /**
   * Which properties of the PIVOT RECORD the reading may compare itself
   * against — the host's own keys, because the library does not name a
   * property of somebody else's document.
   *
   * Absent, or absent from the host's `hoverFields`, means no comparison is
   * possible: the panel shows the local reading and the drift trigger stays
   * silent. Silence, never a guess.
   */
  recordKeys?: {
    nature?: string;
    phase?: string;
  };
}

/**
 * The frame wording of a profile that declares none — the heading and the
 * empty state 0.43 showed for every frame, before a framework could name its
 * own.
 *
 * Owned by the ENGINE rather than by Wardley, whose words they also are,
 * because a host profile written against 0.43 reads with them too: declared in
 * a framework bundle, they would vanish from a host that does not install it.
 * Wardley's profile declares no wording and inherits these.
 *
 * Spelled as `[key, English]` rows, the form the key manifest walks and its
 * drift check pairs with this declaration, then read as a profile's wording.
 */
const READING_FRAME_DEFAULT_LABEL: ChromeWording = [
  'com.labre.reading.field.phase',
  'Evolution phase',
];

const READING_FRAME_DEFAULT_NONE: ChromeWording = [
  'com.labre.reading.phase.none',
  'Not on a framework background — no phase to read.',
];

/** The default frame wording, as the rows the key manifest walks. */
export const READING_FRAME_WORDINGS: readonly ChromeWording[] = [
  READING_FRAME_DEFAULT_LABEL,
  READING_FRAME_DEFAULT_NONE,
];

const asFrameWording = ([
  labelKey,
  labelFallback,
]: ChromeWording): ReadingFrameWording => ({ labelKey, labelFallback });

/** The default frame wording, as a profile's `frame.label` / `frame.none`. */
export const READING_FRAME_DEFAULT_WORDING: Readonly<{
  label: ReadingFrameWording;
  none: ReadingFrameWording;
}> = {
  label: asFrameWording(READING_FRAME_DEFAULT_LABEL),
  none: asFrameWording(READING_FRAME_DEFAULT_NONE),
};

/**
 * The two wordings the panel reads a frame with: the framework's own where it
 * declares them, {@link READING_FRAME_DEFAULT_WORDING} where it does not.
 */
export function readingFrameWording(
  frame: NonNullable<ReadingProfile['frame']>
): { label: ReadingFrameWording; none: ReadingFrameWording } {
  return {
    label: frame.label ?? READING_FRAME_DEFAULT_WORDING.label,
    none: frame.none ?? READING_FRAME_DEFAULT_WORDING.none,
  };
}

/** Where the other end of a typed edge sits, relative to the subject. */
export type ReadingRelationSide = 'consumer' | 'supplier';

/**
 * Every relation table a profile declares, in reading order.
 *
 * One function so the engine and the panel cannot disagree about what a profile
 * declares — the bug that shape of duplication always produces is a table read
 * into {@link ElementReading.relations} and never drawn, or a heading drawn
 * over nothing.
 */
export function readingRelationDefs(
  profile: ReadingProfile
): readonly ReadingRelationDef[] {
  const first = profile.relation;
  const rest = profile.alsoRelations ?? [];
  if (!first) return rest;
  return rest.length === 0 ? [first] : [first, ...rest];
}

/** One typed edge touching the subject, read with the ADR 0010 convention. */
export interface ReadingRelation {
  /** The edge element. */
  edgeId: string;
  /**
   * The `edgeRole` of the TABLE that matched — the role the profile DECLARED,
   * never the edge's own, which may be a specialisation of it (a UML
   * composition read through `uml:association`, §11.5.4).
   *
   * It is what lets the panel put each relation under the wording it was read
   * with once a profile declares several tables. One reading, one table, and
   * the tables never overlap: {@link readingRelationDefs} documents that as the
   * declaring framework's obligation.
   */
  relationRole: RoleId;
  /** The element at the other end. */
  otherId: string;
  /** Its name, when it has one — for the panel, which must not print ids. */
  otherName: string;
  /**
   * What the connector writes at the SUBJECT's end, and at the other end —
   * `undefined` when the author wrote nothing there, which is the ordinary
   * case (ADR 0020).
   *
   * Two spellings of the same fact rather than `sourceLabel`/`targetLabel`,
   * because the reading is written from the subject outwards and a panel
   * saying "Associated with: OrderLine (1..*)" must not have to work out which
   * end of the arrow it is standing on.
   */
  ownEndLabel?: string;
  otherEndLabel?: string;
  /**
   * What the OTHER element is to the subject. ADR 0010 § 2 tier 2: on a
   * `wardley:dependency`, `source` is the consumer and `target` is what it
   * needs. So an edge leaving the subject names a SUPPLIER, and an edge
   * arriving at it names a CONSUMER.
   */
  side: ReadingRelationSide;
  /**
   * The declaration and the drawing disagree.
   *
   * A consumer is drawn ABOVE what it needs — the visibility axis IS the
   * statement of dependency order (ADR 0010 § 5). When the persisted direction
   * says one thing and the two positions say the other, the reading says so
   * rather than picking a winner: that is W4 seen from the record's side, and
   * the user is the one who decides which of the two was the mistake.
   *
   * Always `false` unless the framework declared
   * {@link ReadingRelationDef.geometry} — a board whose axis carries no order
   * has nothing to contradict.
   */
  contradictsGeometry: boolean;
}

/**
 * The zone of the frame the subject sits in: a phase along an axis, or a
 * region of the plane (see `ReadingProfile.frame.axis`).
 */
export interface ReadingPhase {
  /** The zone id, e.g. `product`, or `lane:<id>` for an instance zone. */
  zoneId: string;
  /** The declared zone's vocabulary, absent on a zone the board never names. */
  labelKey?: string;
  labelFallback?: string;
  /**
   * The words the USER wrote for this zone, which is what the board paints in
   * place of the vocabulary: a renamed zone label stored on the frame (the
   * declaration's `label.prop`), or a lane's name. Wins over
   * {@link labelKey} exactly as it does on the canvas (`backgroundLabelText`),
   * so the panel and the board never name one zone two ways.
   */
  name?: string;
  /**
   * The subject sits in the band around a zone transition — Wardley's zone of
   * punctuated equilibrium, declared by the background as
   * `transitionBandWidth`.
   */
  inTransitionBand: boolean;
  /** Which frontier, `custom-built|product`. Present only inside a band. */
  bandId?: string;
}

/** Whether the subject's name reads the way its nature says it should. */
export interface ReadingNaming {
  name: string;
  conforms: boolean;
  hintKey: string;
  hintFallback: string;
}

/** The subject's semantic identity: its role, and the roles it specialises. */
export interface ReadingNodeType {
  roleId: RoleId;
  labelKey?: string;
  /** The `parent` chain, nearest first. Empty for a root role. */
  specialises: RoleId[];
}

/**
 * One element, as the tool reads it. A value object: no element references, no
 * signals, nothing to dispose — and nothing that has been written anywhere.
 */
export interface ElementReading {
  elementId: string;
  /**
   * What the subject is CALLED — its own text, or the text of the sibling
   * carrying the label role. `''` when nothing on the board names it.
   *
   * The panel must never print an id at a human, and the value-flow sentences
   * need both ends by name, so the subject's own name belongs in the reading
   * rather than being re-derived by every renderer.
   */
  name: string;
  nodeType: ReadingNodeType;
  /**
   * The type-3 values the element CARRIES. `undefined` when it carries none —
   * and that is the whole of the reading: no nature is derived from the shape,
   * from the name or from the position. An empty proposal is the honest one.
   */
  nature: { tagId: string; valueIds: string[] } | undefined;
  relations: readonly ReadingRelation[];
  /** `undefined` off any frame: a component on a blank canvas has no phase. */
  phase: ReadingPhase | undefined;
  /** `undefined` with no nature, no convention for it, or no name to judge. */
  naming: ReadingNaming | undefined;
}

/** Deepest role chain reported by {@link ReadingNodeType.specialises}. */
const MAX_ROLE_DEPTH = 32;

/** Numeric slack on the two geometry comparisons. Model units. */
const GEOMETRY_EPSILON = 1e-6;

/** Complain once per malformed declaration: a reading can be asked for often. */
const warned = new Set<string>();

function warnOnce(reason: string): void {
  if (warned.has(reason)) return;
  warned.add(reason);
  console.warn(`[reading] ${reason}`);
}

/**
 * Compiled convention patterns, keyed by source. A profile is a module-level
 * constant, so this cache holds one entry per declared convention for the life
 * of the process — and a broken pattern is compiled (and complained about)
 * once rather than on every render of the panel.
 */
const patterns = new Map<string, RegExp | null>();

function compile(pattern: string): RegExp | null {
  const cached = patterns.get(pattern);
  if (cached !== undefined) return cached;

  let compiled: RegExp | null = null;
  try {
    // `s` so `.` crosses the newline of a wrapped canvas label: without it an
    // anchored pattern (`^…$`) fails on every two-line name whatever it says,
    // which reads to the user as "the convention dislikes long names".
    compiled = new RegExp(pattern, 'ius');
  } catch (error) {
    warnOnce(
      `naming convention /${pattern}/ does not compile (${String(error)}) — ` +
        `the naming line is dropped rather than reported as a mismatch.`
    );
  }
  patterns.set(pattern, compiled);
  return compiled;
}

/** The text an element carries itself, `''` when it carries none. */
function ownText(element: GfxPrimitiveElementModel): string {
  const text: unknown = (element as { text?: unknown }).text;
  if (typeof text === 'string') return text.trim();
  if (text && typeof (text as { toString?: unknown }).toString === 'function') {
    return String(text).trim();
  }
  return '';
}

/**
 * The members of the group holding this element, or `null` when it is not
 * grouped — or when asking cannot be done safely.
 *
 * `group` is a getter that walks the element's SURFACE, so on an element that
 * is not attached to one it throws. A reading must never throw: a panel that
 * crashes on an odd element is worse than one that has nothing to say about its
 * name, and the caller's fallback (no name, therefore no naming line) is the
 * same silence every other unreadable field produces.
 */
function groupMembers(
  element: GfxPrimitiveElementModel
): GfxPrimitiveElementModel[] | null {
  let group: unknown;
  try {
    group = (element as { group?: unknown }).group;
  } catch {
    return null;
  }
  const children = (group as { childElements?: unknown } | null)?.childElements;
  return Array.isArray(children)
    ? (children as GfxPrimitiveElementModel[])
    : null;
}

/**
 * The subject's NAME.
 *
 * Its own text first, then — because a framework artefact on this canvas is a
 * composite — the text of the sibling carrying the profile's label role. That
 * is the same fact `tags-toolbar.ts` works around from the other direction: one
 * click selects the group, the role lives on the circle, and the name lives on
 * a free text beside it.
 *
 * Exported for the selection pane, which names its rows the same way (ADR 0031
 * §12): one rule for "what is this element called", not two.
 */
export function readName(
  element: GfxPrimitiveElementModel,
  profile: Pick<ReadingProfile, 'labelRole' | 'roles'>
): string {
  const own = ownText(element);
  if (own) return own;

  const labelRole = profile.labelRole;
  if (!labelRole) return '';

  const children = groupMembers(element);
  if (children === null) return '';

  for (const child of children) {
    if (!(child instanceof GfxPrimitiveElementModel)) continue;
    if (child.id === element.id) continue;
    if (!roleIsA(child.role, labelRole, profile.roles)) continue;
    const text = ownText(child);
    if (text) return text;
  }
  return '';
}

/** The role chain above `roleId`, nearest first, bounded like `roleIsA` is. */
function specialisationChain(roleId: RoleId, roles: RoleDefs): RoleId[] {
  const chain: RoleId[] = [];
  let current = roles[roleId]?.parent;
  for (let hops = 0; current !== undefined && hops < MAX_ROLE_DEPTH; hops++) {
    chain.push(current);
    current = roles[current]?.parent;
  }
  return chain;
}

/** Centre of a bound. Reading a position is reading where the thing IS. */
const centreOf = (bound: Bound): [number, number] => [
  bound.x + bound.w / 2,
  bound.y + bound.h / 2,
];

/**
 * The frame the subject sits ON — the one that WHOLLY CONTAINS it (PF2.4).
 *
 * Deliberately not the "nearest map" attribution the validation engine uses: a
 * finding has to be filed against some map even when the subject is off in the
 * margin, whereas a phase read off a map the component is not on would be an
 * invented fact. A component beside the map has no phase, and the panel says
 * nothing rather than something plausible.
 *
 * The whole bound and not the centre: a node overhanging the edge of the map is
 * not on it yet, which is what the engine already says about it.
 *
 * ## Two frames under one component
 *
 * Ties go to the SMALLER id, which is the tie-break `containingFrame` and the
 * engine share — one function for one question, and an answer that cannot
 * depend on the order a `Y.Map` was rebuilt in.
 */
function frameOf(
  element: GfxPrimitiveElementModel,
  elements: readonly GfxPrimitiveElementModel[],
  profile: ReadingProfile
): GfxPrimitiveElementModel | null {
  const frame = profile.frame;
  if (!frame) return null;

  return containingFrame(
    element.elementBound,
    elements.filter(
      candidate =>
        candidate.id !== element.id &&
        candidate.role !== undefined &&
        roleIsA(candidate.role, frame.backgroundRole, profile.roles)
    ),
    candidate => candidate.elementBound
  );
}

/**
 * How a zone is named, as the BOARD names it: the user's own words first — a
 * renamed label stored on the frame, a lane's name — then the vocabulary.
 *
 * The same precedence `backgroundLabelText` paints with, minus the translation:
 * the reading carries the key and the panel resolves it, so the record and the
 * drift comparison keep working on the vocabulary.
 */
function zoneWording(
  zone: BackgroundZoneFact,
  model: Readonly<Record<string, unknown>>
): Pick<ReadingPhase, 'labelKey' | 'labelFallback' | 'name'> {
  const label = zone.label;
  const stored = label?.prop !== undefined ? model[label.prop] : undefined;
  const name =
    stored !== undefined && stored !== null ? String(stored) : zone.name;
  return {
    ...(label?.labelKey !== undefined ? { labelKey: label.labelKey } : {}),
    ...(label?.fallback !== undefined ? { labelFallback: label.fallback } : {}),
    ...(name !== undefined ? { name } : {}),
  };
}

/**
 * The zone, read from the position and the zones the frame INSTANCE has
 * ({@link backgroundZones}: the framework's in the instance's variant, then the
 * instance's own).
 *
 * Along an axis (Wardley), two facts, both taken from the declaration and never
 * from a number in this file: which zone the subject's centre falls in, and
 * whether it is inside the band around a transition. The second is the "zone of
 * punctuated equilibrium" — the frontier is a region, not a coordinate — and a
 * component sitting in one is a different statement from a component sitting in
 * a phase.
 *
 * In the plane (no `axis`: a Core Domain Chart, a BPMN pool), the zone whose
 * rectangle holds the centre, through the helper the audit uses, and no band.
 */
function readPhase(
  element: GfxPrimitiveElementModel,
  elements: readonly GfxPrimitiveElementModel[],
  profile: ReadingProfile
): ReadingPhase | undefined {
  const frame = profile.frame;
  if (!frame) return undefined;

  const background = frameOf(element, elements, profile);
  if (!background) return undefined;

  const def = frame.background;
  const bound = background.elementBound;
  const model = background as unknown as Readonly<Record<string, unknown>>;
  const zones = backgroundZones(def, model);

  const axis = frame.axis;
  if (axis === undefined) {
    const at = backgroundPlotRatios(def, bound, element.elementBound);
    const zone = at === null ? undefined : backgroundZoneAt(zones, at);
    if (!zone) return undefined;
    return {
      zoneId: zone.id,
      ...zoneWording(zone, model),
      inTransitionBand: false,
    };
  }

  const plot = backgroundPlot(def, bound.w, bound.h);
  const [cx, cy] = centreOf(element.elementBound);

  const along = axis === 'x' ? cx : cy;
  const origin = axis === 'x' ? bound.x + plot.x0 : bound.y + plot.y0;
  const span = axis === 'x' ? plot.width : plot.height;
  if (!(span > 0)) return undefined;

  const ratio = (along - origin) / span;
  // Inside the card but outside the PLOT — on the margin the axes are drawn in.
  // No zone covers it, and inventing the nearest one would put a component in a
  // phase it is visibly not in.
  if (ratio < 0 || ratio > 1) return undefined;

  const zone = zones.find(({ rect }) => {
    const start = axis === 'x' ? rect.x : rect.y;
    const size = axis === 'x' ? rect.w : rect.h;
    // Half-open, so a component exactly on a divider reads as the phase it is
    // entering — the same side the band below reports as the frontier.
    return ratio >= start && (ratio < start + size || start + size >= 1);
  });
  if (!zone) return undefined;

  const bands = backgroundTransitionBands(def, bound)[axis];
  const band = bands.find(({ min, max }) => along >= min && along <= max);

  return {
    zoneId: zone.id,
    ...zoneWording(zone, model),
    inTransitionBand: band !== undefined,
    ...(band !== undefined ? { bandId: band.id } : {}),
  };
}

/**
 * The two ends of a connector, when both are bound to an element — each read
 * through `aliases`, so an arrow on a composite's group (a named BPMN event, a
 * Wardley node) relates the artefact and not the group (#794), exactly as the
 * rules engine reads it.
 */
function endpointsOf(
  element: GfxPrimitiveElementModel,
  aliases: EndAliases
): { source: string; target: string } | null {
  const source = (element as { source?: { id?: unknown } }).source;
  const target = (element as { target?: { id?: unknown } }).target;
  if (typeof source?.id !== 'string' || typeof target?.id !== 'string') {
    return null;
  }
  if (!source.id || !target.id) return null;
  return {
    source: resolveEnd(aliases, source.id),
    target: resolveEnd(aliases, target.id),
  };
}

/**
 * What a connector writes at one of its two ends, when it writes anything.
 *
 * A UML multiplicity is the case this exists for (`0..*` on the far end of an
 * association), and the shape is ADR 0020's: two optional `Y.Text` props on the
 * connector, empty when the author never opened the editor. Read defensively —
 * the reading is handed plain element models by unit tests as readily as live
 * ones — and blank-trimmed, because a text the user emptied is not a label.
 */
function endLabelOf(
  edge: GfxPrimitiveElementModel,
  end: 'source' | 'target'
): string | undefined {
  const raw = (edge as unknown as Record<string, unknown>)[
    end === 'source' ? 'sourceLabel' : 'targetLabel'
  ];
  if (raw === undefined || raw === null) return undefined;
  const text = String(raw).trim();
  return text.length > 0 ? text : undefined;
}

/**
 * Every typed edge touching the subject, read as a relation — one pass per
 * table the profile declares ({@link readingRelationDefs}).
 *
 * The tables are walked in DECLARATION order rather than the elements being
 * walked once and each edge matched against every table, so the panel's
 * sections come out in the order their framework wrote them and an artefact
 * read through four kinds of line reads its first kind first. The cost is one
 * pass over the surface per table, which is what it already was when a profile
 * could only declare one.
 *
 * An edge with an unbound end is skipped, exactly as ADR 0010 requires of W4:
 * releasing the link tool over empty canvas produces one, and a stroke that
 * links nothing states nothing.
 */
function readRelations(
  element: GfxPrimitiveElementModel,
  elements: readonly GfxPrimitiveElementModel[],
  profile: ReadingProfile
): ReadingRelation[] {
  const defs = readingRelationDefs(profile);
  if (defs.length === 0) return [];

  const byId = new Map(elements.map(el => [el.id, el]));
  // This profile's vocabulary only, where the rules engine reads every
  // registered one: a roleless group mixing two frameworks' nodes can resolve
  // here and not there. Rare, and accepted (#794).
  const aliases = endAliases(elements, profile.roles);
  const [, subjectY] = centreOf(element.elementBound);
  const relations: ReadingRelation[] = [];

  for (const relation of defs) {
    for (const edge of elements) {
      if (edge.role === undefined) continue;
      if (!roleIsA(edge.role, relation.edgeRole, profile.roles)) continue;

      const ends = endpointsOf(edge, aliases);
      if (!ends) continue;

      const isSource = ends.source === element.id;
      const isTarget = ends.target === element.id;
      // A self-loop states nothing about an order and would report the subject
      // as its own supplier.
      if (isSource === isTarget) continue;

      const otherId = isSource ? ends.target : ends.source;
      const other = byId.get(otherId);
      if (!other) continue;

      const side: ReadingRelationSide = isSource ? 'supplier' : 'consumer';
      const [, otherY] = centreOf(other.elementBound);
      // `y` grows downwards, so "higher on the map" is a SMALLER y. A supplier
      // is expected below the subject, a consumer above it — but only on a
      // board whose framework CLAIMED that axis says something (`geometry`).
      // Two BPMN tasks side by side contradict nothing.
      const contradictsGeometry =
        relation.geometry !== 'vertical'
          ? false
          : side === 'supplier'
            ? otherY < subjectY - GEOMETRY_EPSILON
            : otherY > subjectY + GEOMETRY_EPSILON;

      const ownEndLabel = endLabelOf(edge, isSource ? 'source' : 'target');
      const otherEndLabel = endLabelOf(edge, isSource ? 'target' : 'source');

      relations.push({
        edgeId: edge.id,
        relationRole: relation.edgeRole,
        otherId,
        otherName: readName(other, profile),
        side,
        contradictsGeometry,
        ...(ownEndLabel !== undefined ? { ownEndLabel } : {}),
        ...(otherEndLabel !== undefined ? { otherEndLabel } : {}),
      });
    }
  }
  return relations;
}

/**
 * The naming line, when there is a single nature, a convention for it, and that
 * convention is IN SCOPE for the language the host is serving.
 *
 * The scope check is the difference between a suggestion and a nuisance: a
 * motif is a motif of one language, and the first one whose `lang` matches
 * wins. A convention that declares no language is agnostic and always applies.
 */
function readNaming(
  element: GfxPrimitiveElementModel,
  profile: ReadingProfile,
  valueIds: readonly string[],
  lang: string | undefined
): ReadingNaming | undefined {
  const nature = profile.nature;
  if (!nature || valueIds.length !== 1) return undefined;

  const convention = nature.conventions.find(
    c => c.valueId === valueIds[0] && (c.lang === undefined || c.lang === lang)
  );
  if (!convention) return undefined;

  const name = readName(element, profile);
  // Nothing to judge. An unnamed component is an unfinished drawing, not a
  // naming mistake, and the panel has a better thing to say about it: nothing.
  if (!name) return undefined;

  const pattern = compile(convention.pattern);
  if (!pattern) return undefined;

  return {
    name,
    conforms: pattern.test(name),
    hintKey: convention.hintKey,
    hintFallback: convention.hintFallback,
  };
}

/** What the reading needs to know that is not in the document. */
export interface ReadingOptions {
  /**
   * The language the host is serving, as a primary subtag — from
   * {@link hostLanguage}. It gates the naming conventions that declare a
   * `lang`, and nothing else: no reading of the document depends on it.
   *
   * A parameter rather than a lookup, so {@link readElement} stays pure and one
   * caller (the manager) owns the single `std` read.
   */
  lang?: string;
}

/**
 * Read one element. Pure: same elements, same profile, same options, same
 * answer, and no write anywhere on any path through this function.
 *
 * `null` when the element does not carry the profile's subject role — the
 * caller has nothing to show, which is what keeps the panel off every neutral
 * rectangle on the board.
 */
export function readElement(
  element: GfxPrimitiveElementModel,
  elements: readonly GfxPrimitiveElementModel[],
  profile: ReadingProfile,
  options: ReadingOptions = {}
): ElementReading | null {
  const roleId = element.role;
  if (roleId === undefined) return null;
  if (!roleIsA(roleId, profile.appliesTo, profile.roles)) return null;

  const tagId = profile.nature?.tagId;
  const carried = tagId ? (readElementTags(element)[tagId] ?? []) : [];
  const labelKey = profile.roles[roleId]?.labelKey;

  return {
    elementId: element.id,
    name: readName(element, profile),
    nodeType: {
      roleId,
      ...(labelKey !== undefined ? { labelKey } : {}),
      specialises: specialisationChain(roleId, profile.roles),
    },
    nature:
      tagId !== undefined && carried.length > 0
        ? { tagId, valueIds: carried }
        : undefined,
    relations: readRelations(element, elements, profile),
    phase: readPhase(element, elements, profile),
    naming: readNaming(element, profile, carried, options.lang),
  };
}

/**
 * One sentence of value flow: who it comes FROM, who it goes TO.
 *
 * Names, never ids — the two ends are meant to be read out loud.
 */
export interface ReadingValueFlow {
  /** The typed edge the flow was read from. */
  edgeId: string;
  /** The supplier end — what is depended ON, drawn lower on the map. */
  from: string;
  /** The consumer end — what depends on it, drawn higher on the map. */
  to: string;
}

/**
 * **The value flow** — the same typed edges as {@link ElementReading.relations},
 * said the way a value chain is read: from the bottom up.
 *
 * A Wardley map is an anchor at the top and everything the anchor needs
 * underneath it, so the VALUE travels the other way round from the dependency
 * arrow: a supplier hands its value up to the consumer that needs it. ADR 0010
 * § 2 fixes which end is which — on a `wardley:dependency` the `source` is the
 * consumer and the `target` is the supplier — so the flow is entirely a
 * restatement of what {@link readRelations} already resolved:
 *
 * - the other end is a SUPPLIER (an edge leaving the subject) → value comes up
 *   from it to the subject;
 * - the other end is a CONSUMER (an edge arriving at the subject) → value goes
 *   up from the subject to it.
 *
 * Derived, not stored: no second traversal of the board, no second convention
 * to keep in step with ADR 0010, and an element with no typed edge yields an
 * empty list — which the panel renders as no section at all.
 */
export function readValueFlows(reading: ElementReading): ReadingValueFlow[] {
  const subject = reading.name || reading.elementId;
  return reading.relations.map(relation => {
    const other = relation.otherName || relation.otherId;
    return relation.side === 'supplier'
      ? { edgeId: relation.edgeId, from: other, to: subject }
      : { edgeId: relation.edgeId, from: subject, to: other };
  });
}

/** The profile governing an element, or `null` — the first match wins. */
export function readingProfileFor(
  element: GfxPrimitiveElementModel,
  profiles: readonly ReadingProfile[]
): ReadingProfile | null {
  const roleId = element.role;
  if (roleId === undefined) return null;
  return (
    profiles.find(profile =>
      roleIsA(roleId, profile.appliesTo, profile.roles)
    ) ?? null
  );
}

/**
 * How the engine asks the HOST for a wording — `translateKey`, curried with the
 * `std` its caller owns.
 *
 * A function rather than a scope, so every comparison below stays a pure
 * function of its arguments and one caller ({@link ReadingManager}) owns the
 * single `std` read.
 */
export type ReadingTranslate = (key: string, fallback: string) => string;

/**
 * What the LINKED RECORD says about the two fields a reading can compare
 * itself against. Bounded by construction: the profile names at most two host
 * property keys, and the provider is asked for nothing else.
 */
export interface RecordReading {
  pivotDocId: string;
  /**
   * The record's nature, as VALUE IDS the framework's tag def describes —
   * resolved here, at the moment of reading, never at the moment of writing.
   * See {@link resolveRecordNature}.
   */
  nature?: string[];
  /**
   * What the record carries under the same property that no def describes.
   * Shown to the user as a sentence, offered for confirmation never, and
   * compared never.
   */
  unknownNature?: string[];
  /** The record's phase, as the host spells it. */
  phase?: string;
}

/**
 * The record's nature, split into what the FRAMEWORK describes and what it does
 * not.
 *
 * The whole point of the split, and it is the one thing this module must not get
 * wrong: a pivot record is the host's document, and its "nature" property holds
 * whatever words the host's own vocabulary uses — `"Activity"`, `"activité"`,
 * an internal code. A value id, on the element, is a namespaced id a tag def
 * describes (`wardley:nature/activity`). They are not the same alphabet.
 *
 * `tag.set` deliberately does not police its values (a document must load
 * whatever it carries), so the guard has to stand at the point of PROPOSAL: an
 * unresolvable word is never offered for confirmation and never compared,
 * because both outcomes corrupt something — writing it puts a value no def
 * describes into the document (the naming line vanishes, the qualification
 * dropdown shows a raw id, rules stop matching), and comparing it reports a
 * permanent, false disagreement on an element that is correctly qualified.
 */
export interface ResolvedRecordNature {
  /** Value ids a def describes. The only ones ever proposed or compared. */
  resolved: string[];
  /** Words no def describes. Reported to the user, written nowhere. */
  unknown: string[];
}

/**
 * Resolve the record's words against the tag def's own values.
 *
 * Three ways a word is accepted, in order: the value id itself, the id
 * case-insensitively, then the value's LABEL case-insensitively — because a
 * host storing the words a human picked from a multi-select is the ordinary
 * case, not the exotic one. Anything else is `unknown`: this is a resolver, not
 * a guesser, and there is no fuzzy match anywhere in it.
 *
 * Two deliberate edge cases:
 *
 * - **no def** (the framework's pack is not seeded in this deployment) — every
 *   word is unknown. We cannot know the vocabulary, so proposing to write one of
 *   its words would be inventing it;
 * - **`values: 'open'`** — the def says any string is a value of this tag, so
 *   everything resolves. That is the def's own claim, not ours.
 *
 * ## Why there is no `translate` here, unlike {@link compareReading}
 *
 * There is nothing to translate. `TagValueDef.label` is documented as "already
 * localized by the host" (ADR 0007): a pack is SEEDED with the wording of the
 * deployment that seeded it, so the label this resolver already matches against
 * IS the localized one. Adding a resolver would be a parameter that could never
 * change an answer. The zone labels are the opposite case — they are declared
 * in the library, in English, with an i18n key beside them — which is why the
 * phase comparison takes one.
 */
export function resolveRecordNature(
  def: TagDef | undefined,
  values: readonly string[]
): ResolvedRecordNature {
  const resolved: string[] = [];
  const unknown: string[] = [];
  const seen = new Set<string>();

  if (!def) return { resolved, unknown: [...values] };
  if (def.values === 'open') return { resolved: [...values], unknown };

  const byId = new Map<string, string>();
  const byLabel = new Map<string, string>();
  for (const value of def.values) {
    byId.set(value.id.toLowerCase(), value.id);
    const label = (value.label || '').toLowerCase();
    // First declaration wins: a label repeated across two values is an
    // authoring bug in the pack, and picking the later one silently would make
    // the resolution depend on declaration order.
    if (label && !byLabel.has(label)) byLabel.set(label, value.id);
  }

  for (const raw of values) {
    const key = raw.toLowerCase();
    const id = byId.get(key) ?? byLabel.get(key);
    if (id === undefined) {
      if (!unknown.includes(raw)) unknown.push(raw);
      continue;
    }
    if (seen.has(id)) continue;
    seen.add(id);
    resolved.push(id);
  }

  return { resolved, unknown };
}

/** One field on which the drawing and the record disagree. */
export interface ReadingDriftField {
  field: 'nature' | 'phase';
  /** What the board says. */
  read: string;
  /** What the record says. */
  record: string;
}

/** A bound element whose drawing has moved away from its confirmed record. */
export interface ReadingDrift {
  elementId: string;
  pivotDocId: string;
  fields: readonly ReadingDriftField[];
}

/** A record property flattened to the strings a comparison can work on. */
function propertyStrings(snapshot: PivotSnapshot, key: string): string[] {
  const property = snapshot.properties.find(p => p.key === key);
  if (!property) return [];
  const { value } = property;
  switch (value.kind) {
    case 'text':
      return value.value ? [value.value] : [];
    case 'tags':
      return value.value.filter(entry => entry.length > 0);
    default:
      // Every other kind is a value this comparison has no business
      // interpreting. Unknown means silent, never "different".
      return [];
  }
}

/**
 * The record's side of the comparison, read through the guarded seam.
 *
 * `undefined` on every degraded path — no binding, no provider, no configured
 * fields, a dangling record, a still-loading one — and the caller shows the
 * local reading alone. That is the `queryPivotProperties` contract: "this
 * editor has no host data layer" is not an error to put in front of a user.
 *
 * The binding is resolved through {@link resolvePivotBinding} rather than read
 * off `element` directly: a business framework draws its artefacts as
 * composites, and a host that stamped the GROUP a click selects — rather than
 * the circle that carries the role — is still describing this component. The
 * whole record side of the reading therefore starts from the RESOLVED binding,
 * drift included, so a panel and a drift line can never disagree about which
 * record they are talking about.
 */
export function readRecord(
  std: BlockStdScope,
  element: GfxPrimitiveElementModel,
  profile: ReadingProfile
): RecordReading | undefined {
  const bound = resolvePivotBinding(element);
  if (!bound) return undefined;
  const keys = profile.recordKeys;
  if (!keys?.nature && !keys?.phase) return undefined;

  const state = queryPivotProperties(std, bound.pivotDocId);
  if (!state) return undefined;

  const current = state.value;
  if (current.status !== 'ready') return undefined;

  const raw = keys.nature ? propertyStrings(current.snapshot, keys.nature) : [];
  const phase = keys.phase ? propertyStrings(current.snapshot, keys.phase) : [];

  // The record speaks the HOST's alphabet; the element speaks the framework's.
  // Translating happens here, once, so that every consumer downstream — the
  // proposal, the confirmation and the drift comparison — works on value ids a
  // def describes and on nothing else.
  const tagId = profile.nature?.tagId;
  const { resolved, unknown } =
    tagId !== undefined && raw.length
      ? resolveRecordNature(getUniverseRegistry(std).tag(tagId), raw)
      : { resolved: [], unknown: [] };

  return {
    pivotDocId: bound.pivotDocId,
    ...(resolved.length ? { nature: resolved } : {}),
    ...(unknown.length ? { unknownNature: unknown } : {}),
    ...(phase.length ? { phase: phase[0] } : {}),
  };
}

/**
 * Where the drawing and the record disagree.
 *
 * A field the record does not carry is never a disagreement: the record simply
 * has not been filled in, and calling that "drift" would turn an empty property
 * into a permanent complaint. A field the BOARD cannot read is not one either —
 * a component dragged off the map has no phase to be in conflict with.
 *
 * Neither is a word the framework does not describe ({@link RecordReading.unknownNature}):
 * comparing `wardley:nature/activity` against the host's `"Activity"` would
 * report a permanent, false disagreement on an element that is correctly
 * qualified — and would offer the user two ways out, both of which corrupt one
 * side. `readRecord` has already resolved what CAN be compared; what could not
 * is not a difference of opinion, it is a difference of alphabet.
 *
 * The phase comparison accepts the zone id, the zone's own English wording, and
 * — when a `translate` is handed in — the wording the HOST's catalogue gives
 * that zone. A French deployment stores "Produit" in its record and reads
 * `product` off the board; without the third spelling the panel would report a
 * permanent, false disagreement on a component nobody had moved. Same shape as
 * the value-id resolution above: a difference of alphabet is not a difference
 * of opinion.
 *
 * `translate` is a PARAMETER rather than a `std` read, so this stays a pure
 * function of its arguments; {@link ReadingManager} owns the single `std` the
 * closure is built from.
 */
export function compareReading(
  reading: ElementReading,
  record: RecordReading,
  translate?: ReadingTranslate
): ReadingDriftField[] {
  const fields: ReadingDriftField[] = [];

  const recorded = record.nature ?? [];
  if (recorded.length) {
    const read = reading.nature?.valueIds ?? [];
    const same =
      read.length === recorded.length &&
      read.every(value => recorded.includes(value));
    if (!same) {
      fields.push({
        field: 'nature',
        read: read.join(', '),
        record: recorded.join(', '),
      });
    }
  }

  if (record.phase && reading.phase) {
    const { zoneId, labelKey, labelFallback } = reading.phase;
    const localized =
      translate && labelKey !== undefined
        ? translate(labelKey, labelFallback ?? zoneId)
        : '';
    const spellings = [zoneId, labelFallback ?? '', localized].map(value =>
      value.toLowerCase()
    );
    if (!spellings.includes(record.phase.toLowerCase())) {
      fields.push({
        field: 'phase',
        read: reading.phase.labelFallback ?? reading.phase.zoneId,
        record: record.phase,
      });
    }
  }

  return fields;
}

/** A framework registers its reading profile here; nothing else registers one. */
export const ReadingProfileIdentifier =
  createIdentifier<ReadingProfile>('ReadingProfile');

/**
 * Register a framework's reading profile. Call it from the FLAG-GATED view
 * extension, beside the rules and the profiles: reading a map is tooling, and a
 * board whose framework is switched off keeps every one of its elements and
 * simply stops being read (ADR 0009).
 *
 * ```ts
 * context.register(ReadingProfileExtension(WARDLEY_READING));
 * ```
 */
export function ReadingProfileExtension(
  profile: ReadingProfile
): ExtensionType {
  return {
    setup: di => {
      di.addImpl(ReadingProfileIdentifier(profile.id), () => profile);
    },
  };
}

/**
 * How the host picks a pivot record, for the ONE affordance that needs one: the
 * panel's "link to a record" action.
 *
 * The library cannot choose a document — it does not know what a pivot record
 * is (ADR 0005 § 3), which is why `pivot.bind` takes the id as a parameter. A
 * host that runs a picker registers it here and the action appears; a host that
 * does not gets no action at all, rather than a button that opens nothing.
 * Same rule as `PivotPropertiesProvider`: **no noop default is registered**,
 * because absence is a meaningful state and the degraded path has to stay
 * honest.
 *
 * It lives beside the reading rather than in `affine-shared/services` because
 * it exists for exactly one affordance in exactly one panel. The day a second
 * consumer wants it, it moves next to the rest of the pivot seam.
 */
export interface PivotRecordPicker {
  /**
   * Resolve to a record id, or to `null` when the user cancels. MUST NOT
   * throw; a rejection is swallowed by the caller and treated as a cancel.
   */
  pick(std: BlockStdScope, elementId: string): Promise<string | null>;
}

export const PivotRecordPickerProvider = createIdentifier<PivotRecordPicker>(
  'LabrePivotRecordPicker'
);

export function PivotRecordPickerExtension(
  picker: PivotRecordPicker
): ExtensionType {
  return {
    setup: di => {
      di.override(PivotRecordPickerProvider, () => picker);
    },
  };
}

/**
 * Debounce of the drift trigger, in ms.
 *
 * Comfortably above a frame: the trigger is the one part of this feature that
 * runs without being asked, so it stays off the critical path by construction —
 * a drag of a bound component emits dozens of updates and must cost one check,
 * after the hand has stopped. Longer than the validation engine's 120 ms
 * because nothing here is a verdict: a record that is out of date can wait a
 * fifth of a second longer than a rule can.
 */
export const READING_DRIFT_DELAY_MS = 200;

/** Props whose change can move a reading away from a confirmed record. */
const DRIFT_PROPS = new Set(['xywh', 'rotate', 'tags', 'role', 'pivotDocId']);

const touchesReading = (payload: {
  props?: Record<string, unknown>;
  oldValues?: Record<string, unknown>;
}) => {
  const { props, oldValues } = payload;
  if (!props && !oldValues) return true;
  return (
    Object.keys(props ?? {}).some(key => DRIFT_PROPS.has(key)) ||
    Object.keys(oldValues ?? {}).some(key => DRIFT_PROPS.has(key))
  );
};

/**
 * Owns the OPEN panel and the drift signal. It owns no reading: a reading is
 * recomputed on demand from the document, so it can never be stale and can
 * never be a second source of truth.
 *
 * Inert until a framework registers a {@link ReadingProfile} — a board with no
 * framework enabled pays one empty-map check at mount and subscribes to
 * nothing.
 */
export class ReadingManager extends LifeCycleWatcher {
  static override readonly key = 'reading-manager';

  /**
   * The element whose proposal is open, or `null`. Session state, set by the
   * `element.read` command and by nothing else: the panel NEVER opens itself,
   * which is the whole of the PO's arbitration.
   */
  readonly open$ = signal<string | null>(null);

  /**
   * The last drift observed, or `null`. Informative and non-blocking: nothing
   * anywhere refuses a gesture because of it.
   */
  readonly drift$ = signal<ReadingDrift | null>(null);

  private _profiles: readonly ReadingProfile[] | null = null;

  private _subscriptions: { unsubscribe(): void }[] = [];

  private _disposeSurfaceEffect: (() => void) | null = null;

  private _pending: ReturnType<typeof setTimeout> | null = null;

  private readonly _dirty = new Set<string>();

  /** Registered profiles, resolved once. Empty when every flag is off. */
  get profiles(): readonly ReadingProfile[] {
    this._profiles ??= Array.from(
      this.std.provider.getAll(ReadingProfileIdentifier).values()
    );
    return this._profiles;
  }

  override mounted() {
    if (this.profiles.length === 0) return;

    // The surface is a SIGNAL, not a fact: it can be null at mount and arrive
    // later, and it is replaced if the surface block is.
    this._disposeSurfaceEffect = effect(() => {
      this._resubscribe(this.std.get(GfxControllerIdentifier).surface$.value);
    });
  }

  override unmounted() {
    this._disposeSurfaceEffect?.();
    this._disposeSurfaceEffect = null;
    this._unsubscribe();
    this.open$.value = null;
    this.drift$.value = null;
    super.unmounted();
  }

  /** Open the proposal for one element. Reads nothing yet, writes nothing ever. */
  open(elementId: string) {
    this.open$.value = elementId;
  }

  close() {
    this.open$.value = null;
  }

  /** The current surface, or `null` before one arrives. */
  private get _surface(): SurfaceBlockModel | null {
    return this.std.get(GfxControllerIdentifier).surface$.value;
  }

  /**
   * The reading of one element, recomputed from the document every time it is
   * asked for. Cheap enough to be called from a render: one pass over the
   * surface for the relations, one containment test per frame.
   */
  reading(elementId: string): ElementReading | null {
    const surface = this._surface;
    const element = surface?.getElementById(elementId);
    if (!surface || !element) return null;

    const profile = readingProfileFor(element, this.profiles);
    if (!profile) return null;

    return readElement(element, surface.elementModels, profile, {
      lang: hostLanguage(this.std),
    });
  }

  /** The profile governing an element, for the panel's confirmation actions. */
  profileOf(elementId: string): ReadingProfile | null {
    const element = this._surface?.getElementById(elementId);
    return element ? readingProfileFor(element, this.profiles) : null;
  }

  private _unsubscribe() {
    for (const subscription of this._subscriptions) subscription.unsubscribe();
    this._subscriptions = [];
    if (this._pending) {
      clearTimeout(this._pending);
      this._pending = null;
    }
    this._dirty.clear();
  }

  private _resubscribe(surface: SurfaceBlockModel | null) {
    this._unsubscribe();
    // A new surface is a new document: a drift observed on the last one says
    // nothing about this one.
    this.drift$.value = null;
    this.open$.value = null;
    if (!surface) return;

    this._subscriptions.push(
      surface.elementUpdated.subscribe(payload => {
        // Local only, for the reason the materiality publisher documents:
        // `local` partitions the fleet into one watcher and N−1 silent
        // observers, with no leader election — and a colleague's drag is their
        // drift to notice, not ours.
        if (!payload.local) return;
        if (!touchesReading(payload)) return;
        this._schedule(payload.id);
      })
    );
    this._subscriptions.push(
      surface.elementRemoved.subscribe(({ id }) => {
        this._dirty.delete(id);
        if (this.drift$.value?.elementId === id) this.drift$.value = null;
        if (this.open$.value === id) this.open$.value = null;
      })
    );
  }

  /**
   * Never in the same tick, and never in the same frame.
   *
   * The whole trigger is one timer: a drag emits an update per pointer move,
   * and each one pushes the single pending check further away, so the work
   * happens once, after the hand has stopped, and the 16 ms budget of the drag
   * itself is untouched by construction rather than by measurement.
   */
  private _schedule(id: string) {
    this._dirty.add(id);
    if (this._pending) clearTimeout(this._pending);
    this._pending = setTimeout(() => {
      this._pending = null;
      const ids = [...this._dirty];
      this._dirty.clear();
      for (const dirty of ids) this._check(dirty);
    }, READING_DRIFT_DELAY_MS);
  }

  private _check(elementId: string) {
    const surface = this._surface;
    const element = surface?.getElementById(elementId);
    if (!surface || !element) return;
    // Only a LINKED element can drift: without a record there is nothing to
    // disagree with, and the reading is just a reading. "Linked" is the same
    // tolerant question the panel asks — a binding carried by the composite is
    // this component's binding (`resolvePivotBinding`).
    if (!resolvePivotBinding(element)) {
      if (this.drift$.value?.elementId === elementId) this.drift$.value = null;
      return;
    }

    const profile = readingProfileFor(element, this.profiles);
    if (!profile) return;

    const reading = readElement(element, surface.elementModels, profile, {
      lang: hostLanguage(this.std),
    });
    if (!reading) return;

    const record = readRecord(this.std, element, profile);
    if (!record) {
      if (this.drift$.value?.elementId === elementId) this.drift$.value = null;
      return;
    }

    // The one `std` read the comparison needs, curried into a resolver so
    // `compareReading` stays pure: a host serving French stores "Produit" in
    // its record and would otherwise be told, for ever, that its board says
    // `product` instead.
    const fields = compareReading(reading, record, (key, fallback) =>
      translateKey(this.std, key, fallback)
    );
    if (fields.length === 0) {
      if (this.drift$.value?.elementId === elementId) this.drift$.value = null;
      return;
    }

    this.drift$.value = {
      elementId,
      pivotDocId: record.pivotDocId,
      fields,
    };
  }
}
