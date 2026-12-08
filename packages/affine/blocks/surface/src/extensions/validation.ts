import type { AuditFinding } from '@labre/affine-shared/services';
import { createIdentifier } from '@labre/global/di';
import { Bound, lineIntersects } from '@labre/global/gfx';
import type {
  RoleDefs,
  RoleId,
  SurfaceBlockModel,
  ValidationException,
} from '@labre/std/gfx';
import {
  GfxGroupLikeElementModel,
  GfxPrimitiveElementModel,
  InteractivityExtension,
  roleIsA,
} from '@labre/std/gfx';
import type { ExtensionType } from '@labre/store';
import { effect, signal } from '@preact/signals-core';

// Straight at the two leaf modules rather than at the barrel: `index.js` also
// re-exports the RENDERER, which would pull a canvas into the evaluation path
// and make a cycle out of what is a one-way read of pure declaration data.
import type { FrameworkBackgroundDef } from '../framework-background/def.js';
import { backgroundPlot } from '../framework-background/def.js';
import {
  backgroundAxisFact,
  type BackgroundTransitionBand,
  backgroundTransitionBands,
  backgroundTransitionVisibleProps,
  containingFrame,
} from '../framework-background/facts.js';
import type { BackgroundModelLike } from '../framework-background/labels.js';
import { backgroundInVariant } from '../framework-background/labels.js';
import type { CanvasRenderer } from '../renderer/canvas-renderer.js';
import { Overlay, OverlayIdentifier } from '../renderer/overlay.js';
import type { RoughCanvas } from '../utils/rough/canvas.js';
import {
  type EndAliases,
  endAliases,
  rolelessGroupMembers,
  resolveEnd,
} from './end-aliases.js';
import { type QualityNudge, QualityNudgeIdentifier } from './map-quality.js';
import { ViolationTimeline } from './violation-timeline.js';

/**
 * Minimal validation engine (PF5, wave 1).
 *
 * A framework declares its rules as DATA and registers them; the engine walks
 * the surface and produces VIOLATION OBJECTS. It renders no text, decides no
 * wording and knows no concrete framework — it only knows roles (PF1) and
 * geometry.
 *
 * Structural twin of `./spotlight.ts`: a generic mechanism living with the
 * surface, opted into by a framework through a DI identifier.
 *
 * ## Gating (PF4 reversed flag contract)
 *
 * The engine registers **no rule of its own**. Rules are registered by the
 * flag-gated `…ViewExtension` of their framework (validation is tooling, not
 * content — see `docs/adr/0009`), so a disabled framework contributes no rule
 * and {@link ValidationManager} short-circuits before touching a single
 * element. Flag off costs exactly one empty-map check.
 */

/**
 * How severely a violation is meant to bite. The engine only carries the value
 * through to the violation; acting on it is the host's decision.
 *
 * - `blocking-overridable` — the host may block, and must let the user override.
 * - `warning` — surfaced, never blocking. The sketch always wins.
 * - `audit` — collected for reporting, invisible to the drawing user, and
 *   therefore evaluated ON DEMAND only — unless the level of requirement a
 *   frame is on raises it ({@link ValidationMoment}).
 */
export type ViolationSeverity = 'blocking-overridable' | 'warning' | 'audit';

/**
 * What a PROFILE can say about a rule: one of the three severities, or `'off'`
 * — the rule is not evaluated at all, and costs nothing.
 */
export type ProfileSeverity = ViolationSeverity | 'off';

/**
 * Rule families. One family = one evaluation function ({@link RULE_FAMILIES}).
 * Adding one is adding an entry here and a function below, never a change to
 * the shape of a rule.
 *
 * - `element-in-background` — the subject must sit inside the framework's frame.
 * - `orientation-against-axis` — a DIRECTIONAL subject (an arrow, an edge) must
 *   not run against the declared sense of one of the frame's axes.
 * - `attachment` — the subject must STRADDLE one of the frame's zone
 *   transitions, and optionally be posed ON a carrier element.
 * - `no-overlap` — declared pairs of roles must not collide. The first family
 *   that is not element-local: it evaluates PAIRS.
 * - `tone-convention` — the subject must be drawn in one of the tones the
 *   frame's own palette declares for it. On-demand only, in practice.
 * - `majority-fact` — a remark about the MAP, raised when a declared fact holds
 *   for a majority of the subjects. Silent while nothing carries the fact.
 * - `relative-order-along-axis` — the two elements a TYPED EDGE links must sit
 *   in the order that edge states, along one axis of the frame. The first
 *   family whose subject is a RELATION rather than an element or a proximity.
 * - `relation-endpoints` — WHAT a typed edge is allowed to run between, and how
 *   many times. The grammar of a framework's relations, read off the roles at
 *   the two ends rather than off the geometry: the same relation between the
 *   same two artefacts is right or wrong wherever they happen to be drawn.
 * - `element-in-zone` — the subject must sit inside (or outside) named ZONES of
 *   the frame it is on. `element-in-background` asks whether an artefact is on
 *   the map at all; this one asks whether it is in the right REGION of it.
 * - `edge-degree` — how many typed edges of one role may arrive at, and leave,
 *   one node. The first family whose subject is a node but whose evidence is
 *   its RELATIONS: nothing about where it is drawn takes part.
 * - `role-count` — how many subjects of one role one INSTANCE of the frame must
 *   carry. Existence and uniqueness, counted per frame and reported ON it.
 * - `edge-locality` — a typed edge must stay inside one instance of the frame,
 *   or must cross between two. Where `relation-endpoints` asks what a relation
 *   runs between, this asks which FRAMES its two ends belong to.
 * - `reachability` — every subject must be reachable from a declared root by
 *   following typed edges. The first family that builds a graph rather than
 *   walking elements, and the only one that is not local to one element or one
 *   relation.
 * - `label-presence` — the subject must be NAMED. The first family that reads
 *   an element's words rather than its geometry, its role or its relations.
 * - `view-admissibility` — which roles a frame ADMITS, read off a level the
 *   frame itself declares. The first family whose question is asked of the
 *   VIEW rather than of the artefact: every other one starts from a subject and
 *   looks around it, this one starts from the sheet and asks what has been
 *   drawn on it.
 * - `label-syntax` — the subject's words must be SPELLED the way the notation
 *   spells them. `label-presence` asks whether anything is written; this one
 *   asks whether what is written parses. The first family whose verdict comes
 *   out of a function the FRAMEWORK ships rather than out of a table the engine
 *   interprets — a notation's grammar is a grammar, and no amount of declarative
 *   data is going to express `[<visibility>] [/] <name> [: <type>]`. See
 *   {@link LabelSyntaxDef} and `docs/adr/0021`.
 * - `border-proximity` — the subject must sit ON the OUTLINE of a carrier NODE,
 *   within a declared tolerance. The family of "a port is a small square on the
 *   border of the component that owns it" (UML §11.3.4), and the first one whose
 *   frame of reference is another ARTEFACT's edge rather than the sheet's:
 *   `attachment` measures a distance to a PATH and refuses a node carrier,
 *   `element-in-background` demands full containment — which a glyph straddling
 *   the edge breaks by construction — and `no-overlap` has the opposite polarity
 *   and no tolerance. See {@link BorderProximityDef} and `docs/adr/0024`.
 */
export type RuleFamily =
  | 'element-in-background'
  | 'orientation-against-axis'
  | 'attachment'
  | 'no-overlap'
  | 'relative-order-along-axis'
  | 'relation-endpoints'
  | 'element-in-zone'
  | 'tone-convention'
  | 'majority-fact'
  | 'edge-degree'
  | 'role-count'
  | 'edge-locality'
  | 'reachability'
  | 'label-presence'
  | 'label-syntax'
  | 'view-admissibility'
  | 'border-proximity';

/**
 * What a verdict on one subject depends on (PF5.3). Ordered: each level
 * includes the previous.
 *
 * - `element` — the subject's own props, plus the frame(s) it is attributed to.
 *   A dirty frame already forces a full pass, so frames are free here.
 * - `relations` — the subject, the edges touching it, and the elements at the
 *   other end of those edges.
 * - `frame` — every subject of the rule attributed to the same frame: the
 *   population facts (a majority, a count, an order within a frame, "is there
 *   another one of these on me").
 * - `surface` — anything else. Today's behaviour for every family, and the
 *   answer for anything unknown.
 *
 * Declared per FAMILY in {@link RULE_SCOPES} — the evaluator is what decides
 * what a verdict reads, so the family owns the answer. A rule may only WIDEN
 * it ({@link ValidationRule.scope}).
 *
 * Pure DATA: no evaluator reads it, and PF5.3 changes no verdict. It is the
 * precondition of PF5.4, which will compute an incremental closure from it.
 */
export type RuleScope = 'element' | 'relations' | 'frame' | 'surface';

/**
 * The four scopes from narrowest to widest — the ONLY place the order lives, so
 * "widening only" is a `Math.max` over two indexes rather than a test somebody
 * has to remember to write.
 */
const SCOPE_ORDER: readonly RuleScope[] = [
  'element',
  'relations',
  'frame',
  'surface',
];

/**
 * WHEN a rule is evaluated (PF5.14).
 *
 * - `realtime` — the default, and what every rule was before this existed:
 *   evaluated on the debounced path while the user draws, inside the 16 ms
 *   budget.
 * - `on-demand` — evaluated ONLY when the user asks for a check-up, and never
 *   during a gesture. {@link evaluateRules} skips these before touching a
 *   single element, so a framework can ship a control that would not fit the
 *   frame — or that is simply not urgent — without spending a microsecond of
 *   the drawing budget on it.
 *
 * The split is a property of the RULE, not of the caller: a rule that must not
 * interrupt says so once, in its own declaration, and no evaluation path has to
 * remember. That is what makes "zero real-time cost" provable at the bench
 * rather than promised in a comment.
 *
 * `audit` severity implies `'on-demand'` (PF7.6) — a finding the canvas never
 * shows has no business costing a frame. A rule may still declare `moment`
 * explicitly, but `'realtime'` on an `audit` rule is IGNORED.
 *
 * The severity that decides this is the EFFECTIVE one, under the
 * {@link ValidationProfile} in force: the framework's default level, and every
 * level a frame on the surface has chosen ({@link momentOf}). So a board nobody
 * raised evaluates none of its pack while the user draws, and the rules
 * `c4.strict` shows come back on the gesture after that board is switched to it
 * — per board, and not once for the pack.
 */
export type ValidationMoment = 'realtime' | 'on-demand';

/** `orientation-against-axis` configuration. */
export interface AgainstAxisDef {
  /** Id of the axis in the rule's {@link ValidationRule.background}. */
  axis: string;
  /**
   * Dead zone, in degrees, around the perpendicular. A subject at exactly 90°
   * to the axis runs neither with it nor against it, and a rule that indicted
   * it would be indicting a drawing hand rather than a mistake — so the verdict
   * only falls beyond `90 + toleranceDeg` away from the axis' forward sense.
   */
  toleranceDeg: number;
}

/**
 * What a finding SAYS: an i18n key, plus the framework's own wording for a host
 * that ships no catalogue for it, for the message and for the remediation hint.
 *
 * Split out of {@link ValidationRule} because a rule can have more than one way
 * of failing, and a family that knows WHICH one failed must be able to say so.
 * A single message covering two distinct mistakes is a message that describes
 * neither: "not on a dependency at a phase transition" — the wording Wardley's
 * W2 shipped with, before the PO reduced that rule to one condition — left the
 * user to guess which half they had got wrong, on a symbol eight units wide.
 */
export interface RuleMessage {
  /** i18n key of the message; resolved by the host. The engine holds no prose. */
  messageKey: string;
  /**
   * The FRAMEWORK's own wording, used when the host ships no catalogue for the
   * key — exactly the `labelKey` + `fallback` pair a {@link ValidationProfile}
   * and a background label already carry. The framework owns the word; the
   * library still never invents one.
   */
  messageFallback?: string;
  /** i18n key of an optional remediation hint. */
  suggestionKey?: string;
  /** The framework's own wording for {@link suggestionKey}. */
  suggestionFallback?: string;
}

/** `attachment` configuration. */
export interface AttachmentDef {
  /**
   * OPTIONAL: the role of an element the subject must also be posed ON.
   *
   * It has to be an **edge** role: "posed on" is measured as a distance to a
   * PATH, and a node has none. A rule naming a node role here matches nothing
   * and warns once rather than failing silently — a rule that never fires and
   * never says why is the worst thing declarative data can do.
   *
   * Absent means the subject is judged on {@link boundaryAxis} alone, which is
   * the shape Wardley's W2 took the day the PO spelled the rule out: a bar
   * straddling a phase divider is right whether or not a dependency happens to
   * run under it (recette of 02/08/2026).
   */
  carrierRole?: RoleId;
  /**
   * How far, in model units, the subject may sit from its carrier. Read only
   * when a {@link carrierRole} is declared, and absent means "on the path" —
   * a boundary-only rule declares neither.
   */
  tolerance?: number;
  /**
   * The subject must STRADDLE one of the frame's declared transitions, measured
   * across this axis. Absent means the position along the axis is not judged at
   * all.
   *
   * ## "Straddling", as geometry
   *
   * The subject's own EXTENT along the axis must intersect the transition BAND
   * — the frontier widened by the frame's declared
   * {@link FrameworkBackgroundDef.transitionBandWidth}. One interval overlap,
   * and it says both halves of what the practitioner means at once:
   *
   * - a subject WIDE enough to cover the frontier is superimposed on it, and is
   *   accepted whatever the band says — the line genuinely passes through it;
   * - a subject too thin to cover anything (an inertia bar is eight units wide)
   *   is accepted while it is within the band, which is the frame's own
   *   declared tolerance for "on this frontier" and, on a Wardley map, Wardley's
   *   zone of punctuated equilibrium.
   *
   * Measured on the extent and never on the centre: "superimposed on the line"
   * is a statement about the subject's ink, not about a point inside it. The
   * band is a ratio of the plot, so the verdict holds when the map is resized.
   * A rule asking for a boundary against a frame that declares no band warns
   * once and drops the requirement rather than indicting every subject on the
   * board.
   */
  boundaryAxis?: string;
  /**
   * The words for the boundary half, when a rule that ALSO declares a
   * {@link carrierRole} wants to say something other than its own message —
   * two requirements the user has two different ways of fixing are two
   * sentences. A boundary-only rule needs none: its own message is the only
   * thing it can be saying.
   */
  offBoundary?: RuleMessage;
}

/**
 * One `no-overlap` combination: two roles that must not collide. Order carries
 * no meaning — `[label, node]` and `[node, label]` are the same requirement.
 *
 * Which GEOMETRY each side is measured with is not declared here: it follows
 * the role's own `kind` in {@link ValidationRule.roles}. An `edge` role is
 * measured along its PATH, because the bounding box of a diagonal link covers
 * half the map and would indict every label anywhere near it; a `text` role by
 * the ink of its text, because a text box is created at a width that says
 * nothing about what it reads; a `node` role by its bounds.
 */
export type OverlapPair = readonly [RoleId, RoleId];

/**
 * `tone-convention` configuration (PF13.8 / Q5).
 *
 * A framework's colour code is a CONVENTION, not a decoration: on a Wardley map
 * the landscape is drawn in greys, red is reserved for what is changing and
 * green for benefits. A component someone coloured red for emphasis is saying
 * something the author did not mean.
 *
 * ## Why palette ENTRIES and not colours
 *
 * The sanctioned colours are named against the frame's own declared palette
 * ({@link BackgroundChromeDef.palette}) — the same `@name` indirection every
 * background label and wash already uses. A rule therefore never restates a hex
 * the background already owns, and a host restyling the frame restyles the
 * convention with it, in one place.
 *
 * ## Why TONES and not exact colours
 *
 * The convention is about tones, so the comparison is too: an element is judged
 * on the tone family its colour falls into ({@link toneOf}), never on matching
 * a palette entry byte for byte. Otherwise every legitimate shade of grey the
 * shape toolbar can produce would be a finding, which is a rule nobody would
 * keep switched on for five minutes.
 *
 * A colour the engine cannot classify — a CSS variable it has no theme to
 * resolve, a gradient, `transparent` — yields SILENCE. Guessing would mean
 * indicting a user over a colour nobody in this process can actually see.
 */
export interface ToneConventionDef {
  /**
   * Names of the entries, in the rule's {@link ValidationRule.background}
   * palette, whose tones the subject may be drawn in. A rule naming entries
   * that resolve to no classifiable tone at all warns once and evaluates
   * nothing, rather than indicting every element on the board.
   */
  palette: readonly string[];
}

/**
 * `majority-fact` configuration (PF13.8 / Q6).
 *
 * "Most of what you have mapped is an activity — the phase names for activities
 * would read better." A remark about the MAP, raised from a count over its
 * elements, and deliberately never imposed.
 *
 * ## The gate, and why it is silence rather than a warning
 *
 * The fact is read off a declared element prop that may not exist yet — Wardley's
 * `nature` is the type-3 classification, and nothing writes it today. A family
 * that guessed would produce a remark about a majority it computed over an empty
 * population, i.e. a sentence with no evidence behind it. So a surface where NO
 * subject carries the fact raises nothing at all, silently: the rule is shipped,
 * inert, and starts working by itself the day the fact lands. Nothing to
 * remember, nothing to switch on.
 */
export interface MajorityDef {
  /**
   * The element prop carrying the fact, read duck-typed: the engine must not
   * import a framework's model to count something declared by data.
   */
  fact: string;
  /** The value that must hold for a majority of the subjects. */
  value: string;
}

/**
 * `relative-order-along-axis` configuration — the family of `docs/adr/0010`'s
 * W4, "a provider component may not be positioned higher than its consumer".
 *
 * The rule reads a RELATION: given a typed edge, it compares the two elements
 * that edge links along one axis of the frame, in the order the edge states.
 * That order comes from the persisted `source → target` pair and from nowhere
 * else — deriving it from the geometry would make the rule compare the layout
 * against itself, so it could never fire (ADR 0010 § 4a).
 */
export interface RelativeOrderDef {
  /**
   * The EDGE role whose orientation is read. An element matching it (or
   * specialising it) with both ends bound is one subject of the rule; every
   * other edge on the board is none of its business — a Wardley change arrow is
   * oriented too, and says nothing about who depends on whom.
   */
  edgeRole: RoleId;
  /** Id of the axis in the rule's {@link ValidationRule.background}. */
  axis: string;
  /**
   * Which end the edge states should be FURTHER ALONG the axis' forward sense
   * (the direction of increasing value: up for a vertical axis, right for a
   * horizontal one).
   *
   * `'source-ahead'` for `wardley:dependency`: the source is the consumer, so
   * it sits higher on the visibility axis and the target is what it rests on.
   * Needs descend from source to target; value flows back up.
   */
  expect: 'source-ahead' | 'target-ahead';
  /**
   * Slack before the verdict falls, as a RATIO of the frame's extent along that
   * axis — never a number of model units.
   *
   * Same lesson the transition band learned on the PO recette of 01/08/2026: an
   * absolute tolerance is four times as strict on a map four times as big, and
   * nothing on screen explains why. Two components drawn level are not a
   * mistake — an architect lines up a chain before spreading it out — so the
   * rule only speaks when one is genuinely below the other.
   *
   * Absent means zero: any inversion at all, however small, is reported.
   */
  toleranceRatio?: number;
}

/**
 * One sanctioned sentence of a framework's relation grammar: `source` _edge_
 * `target`, all three named by ROLE.
 *
 * Read exactly the way `docs/adr/0010` says an edge is read — the source is the
 * subject of the verb, the target its object — so a triplet is a sentence a
 * practitioner would say out loud: an actor issues a command, a command lands on
 * an aggregate, an aggregate raises an event. Each side matches by
 * {@link roleIsA}, so a triplet written on a parent role covers every
 * specialisation of it for free.
 */
export interface EndpointTriplet {
  source: RoleId;
  edge: RoleId;
  target: RoleId;
}

/**
 * `relation-endpoints` configuration — the grammar of a framework's relations.
 *
 * Where `relative-order-along-axis` asks whether the two ends of a relation are
 * in the right PLACE, this family asks whether they are the right THINGS. It
 * reads the persisted `source → target` pair and the roles the two ends carry,
 * and nothing else: no coordinate takes part, so the verdict survives every
 * layout of the same document.
 *
 * ## Four ways of failing, four sentences
 *
 * A relation can be wrong in ways the user fixes with four different gestures —
 * re-point an end, delete a loop, delete a copy, choose between two patterns —
 * so each mode carries its own {@link RuleMessage} and falls back to the rule's
 * own words when a framework declares none. Same precedent as
 * {@link AttachmentDef.offBoundary}, for the same reason: one sentence covering
 * four mistakes describes none of them.
 */
export interface RelationEndpointsDef {
  /**
   * The EDGE role whose ends are read. An element matching it (or specialising
   * it) is one subject of the rule; every other edge on the board is none of
   * its business — a free connector somebody drew to point at something is not
   * a claim about the model.
   */
  edgeRole: RoleId;
  /**
   * The sanctioned sentences. Absent means the shape of the relation is not
   * judged at all, which is what a rule that only forbids loops or duplicates
   * declares.
   *
   * ## The alphabet, and why an unknown end is SILENCE
   *
   * The roles cited by the triplets — every `source` and every `target` — form
   * the alphabet this rule speaks. An edge with an end OUTSIDE that alphabet is
   * not evaluated at all: not the matrix, not the loop, not the duplicate.
   *
   * A hard requirement, and the one that makes the family shippable. A flow
   * drawn onto an Event Storming hotspot, or onto a plain rectangle somebody
   * dropped on the board to think with, is a DRAFT — the user is saying "there
   * is something here", and a tool that answered "that arc is forbidden" would
   * be indicting the act of sketching. The frameworks' own grammars are written
   * on a handful of artefacts each; everything else on the canvas has to stay
   * outside the conversation (PRD principle 8).
   */
  allowed?: readonly EndpointTriplet[];
  /**
   * Pairs of edge roles that may not BOTH be drawn between the same two
   * elements. The node pair is unordered — two contexts related twice are
   * related twice whichever end each relation starts from — and so is the role
   * pair: `[acl, conformist]` and `[conformist, acl]` are one requirement.
   *
   * The Context Mapping case: a downstream context protecting itself with an
   * anti-corruption layer is not simultaneously conforming to its upstream. Both
   * relations are legitimate on their own; together they are a contradiction,
   * and only the pair can say so.
   */
  exclusivePairs?: readonly (readonly [RoleId, RoleId])[];
  /**
   * Whether an edge whose two ends are the SAME element is a finding.
   *
   * Absent, a self-loop is silence — total silence, even when the matrix says
   * nothing about it. A loop is either a deliberate notation (a process that
   * feeds itself) or a hand that dropped the second end on the first, and a
   * framework that has not decided which has not asked to be told about it.
   */
  forbidSelfLoop?: boolean;
  /** Whether the SAME relation drawn twice between the same ordered pair is a finding. */
  forbidDuplicate?: boolean;
  /** Words for an edge whose sentence is not in {@link allowed}. */
  offMatrix?: RuleMessage;
  /** Words for an edge that loops back onto its own source. */
  selfLoop?: RuleMessage;
  /** Words for the second copy of a relation that already exists. */
  duplicate?: RuleMessage;
  /** Words for two relations of {@link exclusivePairs} drawn between one pair. */
  exclusive?: RuleMessage;
  /**
   * Words for a NEUTRAL connector drawn between two artefacts of this rule's
   * own vocabulary — and, by being present at all, the request to look for one.
   * Absent, a role-less link is invisible to this family, which is what every
   * rule written before this field means.
   *
   * ## The gap this closes
   *
   * A framework's edge tool stamps a role. Quick-connect and auto-complete do
   * not: releasing the canvas' own link gesture between two artefacts produces a
   * connector carrying NO role, so it says nothing to any of the four verdicts
   * above — the grammar reads it as absent, and the user reads it as drawn. A
   * process whose steps are joined by such links looks connected and validates
   * as if nobody had joined anything.
   *
   * ## Why BOTH ends must be artefacts this grammar could have related
   *
   * The same proportionality that makes {@link allowed}'s alphabet a hard
   * requirement, applied one level up. A plain connector from an artefact to a
   * sticky note, to a legend glyph, to a shape somebody dropped on the board, is
   * an annotation and none of the framework's business — pointing at things is
   * what a whiteboard is for. A plain connector between two artefacts this
   * rule's own sentences run between is the only case where the user can be
   * presumed to have meant a typed relation and reached for the wrong gesture.
   *
   * "Could have related" is read off {@link allowed}'s own ALPHABET when the
   * rule declares a matrix: the roles its triplets name as a source or a target,
   * matched with {@link roleIsA} so a specialisation counts. That is the
   * tightest honest reading, and it excludes — with nothing for an author to
   * remember — every role a framework declares for something that is not an
   * endpoint of anything: the background role, a legend glyph, a lane. Presuming
   * somebody meant to draw a typed relation onto a POOL is exactly the
   * over-firing this test exists to prevent.
   *
   * A rule declaring NO matrix has no alphabet to read, so it falls back to
   * membership in its own {@link ValidationRule.roles} — never to a prefix match
   * on the `framework:` half of the role id. The namespace is a naming
   * CONVENTION (`role.ts` says so, and types the id as a bare string); the
   * vocabulary is DATA the framework hands the engine. Reading the data cannot
   * be wrong about a framework that spells its own prefix differently, and it
   * keeps this file free of string surgery on ids it does not own.
   *
   * `roles` stays purely the dictionary the inheritance walk reads either way.
   * It is never overloaded into a filter, so an author never has to shrink the
   * vocabulary a rule's other clauses depend on in order to change what this
   * one flags.
   */
  flagNeutral?: RuleMessage;
}

/**
 * `edge-degree` configuration — the CARDINALITY of a framework's relations, read
 * at a node.
 *
 * "A start event has no incoming sequence flow"; "a task has at least one".
 * Where {@link RelationEndpointsDef} judges one relation against the roles at
 * its ends, this judges one NODE against how many relations reach it — the other
 * half of a relation grammar, and the half no per-edge rule can express, because
 * the mistake is a COUNT and nothing is wrong with any single link.
 *
 * ## Read off the persisted ends, never off the geometry
 *
 * Same reading as `docs/adr/0010`: an edge's `source` is the subject of its
 * verb and its `target` the object, so "incoming" and "outgoing" are properties
 * of the document and not of which way somebody dragged. Nothing here consults a
 * coordinate, so the verdict survives every layout of the same process.
 */
export interface EdgeDegreeDef {
  /**
   * The EDGE role being counted. An element matching it (or specialising it)
   * counts; every other link on the board is none of this rule's business — a
   * message flow arriving at a task says nothing about how many sequence flows
   * do.
   */
  edgeRole: RoleId;
  /** Fewest edges of that role that may ARRIVE at the subject. */
  minIn?: number;
  /** Most edges of that role that may ARRIVE at the subject. */
  maxIn?: number;
  /** Fewest edges of that role that may LEAVE the subject. */
  minOut?: number;
  /** Most edges of that role that may LEAVE the subject. */
  maxOut?: number;
  /**
   * A DISJUNCTIVE floor: the subject must reach this count on at least ONE
   * side. The finding falls only when BOTH the incoming and the outgoing count
   * are short of it.
   *
   * ## Why a fifth bound rather than two of the four
   *
   * The four above are conjunctive — declare `minIn` and `minOut` together and
   * the subject has to satisfy both — and there is a whole class of normative
   * shape that says the opposite: an artefact must do one thing OR the other,
   * and doing either is enough. A branching artefact that neither splits nor
   * merges is the canonical one: it takes one thing in, puts one thing out and
   * decides nothing, which is a node somebody drew and then never gave a job.
   * `minIn: 2` would indict every split, `minOut: 2` every merge; the
   * requirement is genuinely "at least one of the two", and no conjunction of
   * per-direction bounds expresses it.
   *
   * ## Composition
   *
   * Orthogonal to the four, and evaluated after them: a rule may cap one side
   * with `maxIn` and still ask for two on either side, and each bound keeps its
   * own sentence. Absent — the case for every rule written before it existed —
   * nothing is asked and nothing is counted.
   */
  eitherMin?: number;
  /**
   * A FORBIDDEN ZONE: the shape of degree a subject may not have, declared as
   * the bounds it must NOT all satisfy at once.
   *
   * The inverse polarity of every bound above. `minIn`/`maxIn`/`minOut`/`maxOut`
   * here read exactly as they do there — `minIn: 2` means "two or more arrive" —
   * but the rule fires when the node matches ALL of the ones supplied, instead of
   * when it misses one.
   *
   * ## Why the inverse cannot be written with the bounds
   *
   * Two shapes want it, and neither is expressible as a floor or a ceiling:
   *
   * - an artefact that MERGES and SPLITS at once — `{ minIn: 2, minOut: 2 }`.
   *   Both halves are individually fine and their conjunction is ambiguous, so
   *   the rule is about the pair and about nothing else;
   * - an artefact that does NEITHER — `{ maxIn: 1, maxOut: 1 }`. A ceiling on
   *   each side alone forbids the legitimate split and the legitimate merge; only
   *   their conjunction describes the artefact that decides nothing.
   *
   * The second one is the same requirement {@link eitherMin} states from the
   * other side, and a framework may write it either way — `eitherMin: 2` and
   * `forbidPattern: { maxIn: 1, maxOut: 1 }` are the same set of nodes. Both are
   * offered because a rule reads best when its data says what its sentence says,
   * and the two sentences a notation actually writes are "a gateway must branch"
   * and "a gateway that does nothing is superfluous".
   *
   * ## A pattern of ONE bound is legal, and always redundant
   *
   * `{ minIn: 2 }` fires on `in >= 2`, which is what `maxIn: 1` already says, and
   * `{ maxIn: 1 }` alone is `minIn: 2`. Coherent under the rule above and left
   * legal rather than warned about — the conjunction of one is still a
   * conjunction, and a framework mid-edit should not be shouted at. But a
   * one-bound pattern is never the reason to reach for this field: write the
   * plain inverse bound, which carries a per-direction sentence naming the side
   * the user has to act on.
   *
   * ## Words, and the empty pattern
   *
   * The pattern carries its OWN message rather than a slot beside the others: a
   * forbidden zone is not a bound that failed, and its sentence never reads like
   * one. `RuleMessage` is intersected rather than optional, so the type system
   * requires that sentence — this is the one bound with no `?? rule` fallback,
   * because it is the one that can never borrow the rule's own words honestly.
   *
   * A pattern supplying no bound at all is satisfied by every node, which would
   * indict the whole board — it warns once and is not evaluated.
   */
  forbidPattern?: RuleMessage & {
    minIn?: number;
    maxIn?: number;
    minOut?: number;
    maxOut?: number;
  };
  /**
   * Words for each bound, when a rule declaring more than one wants to say
   * something other than its own message.
   *
   * The {@link AttachmentDef.offBoundary} precedent, for the same reason: "a
   * start event begins the process" covers both "something points at it" and
   * "nothing leaves it", and the two are fixed by opposite gestures. A rule
   * declaring a single bound needs none — its own message is the only thing it
   * can be saying.
   */
  tooFewIn?: RuleMessage;
  /** Words for {@link maxIn}. */
  tooManyIn?: RuleMessage;
  /** Words for {@link minOut}. */
  tooFewOut?: RuleMessage;
  /** Words for {@link maxOut}. */
  tooManyOut?: RuleMessage;
  /**
   * Words for {@link eitherMin} — the one bound whose sentence is genuinely
   * about NEITHER side, and therefore the one a per-direction message could
   * never carry.
   */
  neither?: RuleMessage;
}

/**
 * `role-count` configuration — existence and uniqueness, counted per INSTANCE of
 * the frame.
 *
 * "A pool holds exactly one start event." The subject of the finding is not any
 * one element — no start event is wrong, there are simply none or three — so the
 * finding is raised ON THE FRAME, exactly like {@link MajorityDef}'s remark
 * about a map. That is what puts the bracket on the pool, and what makes the
 * `map` exemption scope reach it: `raise` stamps the frame as the finding's own
 * {@link Violation.backgroundId}, so an arbitration made on one pool covers that
 * pool and no other on the board.
 */
export interface RoleCountDef {
  /**
   * The role being counted, matched by {@link roleIsA} — a rule counting
   * `bpmn:start-event` counts its message and timer variants too, which is the
   * only reading under which "one start event" stays one requirement as the
   * vocabulary grows.
   */
  subject: RoleId;
  /**
   * Count only the elements whose role IS {@link subject}, without descending
   * into its specialisations.
   *
   * The default — `roleIsA`, the reading every other role test in this engine
   * uses — is right whenever the requirement is about the FAMILY: "one
   * beginning" means one beginning of any kind, and a vocabulary that grows a
   * new variant inherits the rule for free.
   *
   * It is wrong when the requirement is about the PLAIN member of a family, as
   * distinct from its qualified siblings: "at most one UNQUALIFIED beginning per
   * frame" is a statement about the artefact that carries no qualifier, and
   * several qualified ones beside it are exactly what the notation is for. Under
   * the descending reading that rule cannot be written at all — every variant
   * would count towards a bound meant for the plain one alone.
   *
   * Applies to the SUBJECT only. {@link ifPresent} keeps descending, and
   * deliberately: a guard asks "is there one of these at all", which is a
   * question about the family whatever the bound beside it counts. A framework
   * needing the exact reading on both sides has not turned up yet, and inventing
   * a second flag for it would be data nobody can read.
   */
  exact?: boolean;
  /** Fewest subjects one instance of the frame must carry. */
  min?: number;
  /** Most subjects one instance of the frame may carry. */
  max?: number;
  /**
   * A GUARD: the bounds apply to a frame only while that frame also holds at
   * least one element whose role is (or specialises) this one. A frame holding
   * none is not judged at all — not "judged and found compliant", not walked.
   *
   * ## Why a notation needs this, and why it is not `min` with a different face
   *
   * Whole families of artefact are OPTIONAL on their own and NORMATIVE in
   * pairs. A sketch may legitimately show neither a beginning nor an end; what
   * it may not show is one without the other, because a reader who sees where
   * the work finishes will look for where it starts, and finding nothing is a
   * question the drawing cannot answer.
   *
   * An unconditional `min: 1` would state the wrong thing twice over: it would
   * indict the perfectly legitimate sketch that declares neither, and it would
   * be doing so in the name of a requirement the notation does not make. The
   * PAIRING is the requirement, and a pairing is exactly a bound plus a guard.
   *
   * Two rules, mirrored, then say the whole of it — "if there is an end there
   * must be a start", "if there is a start there must be an end" — and each is
   * one line of data. That is the shape this field is for.
   *
   * ## Same attribution as the subject
   *
   * The guard element must be IN the frame, on the same containment-only
   * reading {@link evaluateRoleCount} uses for the subjects it counts: an
   * artefact floating beside a pool no more arms a requirement about that pool
   * than it satisfies one. Absent, the bounds apply to every instance, which is
   * what every rule written before this field means.
   */
  ifPresent?: RoleId;
  /** Words for {@link min} — see {@link EdgeDegreeDef.tooFewIn}. */
  tooFew?: RuleMessage;
  /** Words for {@link max}. */
  tooMany?: RuleMessage;
}

/**
 * `edge-locality` configuration — a relation constrained relative to the frame
 * instances its two ends sit on.
 *
 * The canonical pair a swimlane notation is built on, and both halves of it are
 * one declaration away from each other: a sequence flow stays inside one pool
 * (`same-background`), a message flow only exists BETWEEN pools
 * (`cross-background`). Neither is expressible by {@link RelationEndpointsDef}:
 * the two ends carry exactly the same roles in the legal case and the illegal
 * one, and the only thing that differs is which frame each of them is drawn on.
 */
export interface EdgeLocalityDef {
  /** The EDGE role being constrained, matched by {@link roleIsA}. */
  edgeRole: RoleId;
  /**
   * `'same-background'` — the two ends must belong to ONE instance, and two
   * different ones are the finding; `'cross-background'` — the two ends must
   * belong to different instances, and one instance is the finding.
   */
  mode: 'same-background' | 'cross-background';
}

/**
 * `reachability` configuration — every subject must be reachable from a declared
 * ROOT by following typed edges.
 *
 * The orphan question, and the first one in this engine that no amount of
 * looking at an element or at a relation can answer: a task with a perfectly
 * good sequence flow on either side is still unreachable if the chain it belongs
 * to never starts anywhere. Only the graph knows.
 */
export interface ReachabilityDef {
  /**
   * Where the traversal STARTS. Every element whose role is (or specialises)
   * this one is a root, and a board carrying none silences the rule whole — see
   * {@link evaluateReachability}, and {@link implicitRoots} for the second kind
   * of root a notation with an optional start marker needs.
   */
  rootRole: RoleId;
  /** The role whose elements must be reachable. */
  subjectRole: RoleId;
  /** The edge role that is FOLLOWED, source → target, and only that way. */
  edgeRole: RoleId;
  /**
   * Also treat every SUBJECT that nothing points at as a root — in-degree zero
   * along {@link edgeRole}.
   *
   * ## What this changes, and what it is for
   *
   * A notation where the explicit start marker is OPTIONAL has a second, silent
   * way of saying "the work begins here": draw the artefact and point nothing at
   * it. Two branches of a process running side by side, only one of them given a
   * start marker, are both perfectly well-formed — and a traversal that only
   * left from the marker would report the whole of the second branch as
   * unreachable, which is a wall of brackets over a drawing that is right.
   *
   * ## What is left, exactly
   *
   * A subject fires when it has an incoming counted edge — so it is not an
   * implicit root — and no root ever reaches it. Two shapes satisfy that, and
   * the second one is easy to forget:
   *
   * 1. a RING entered from nowhere: artefacts pointing round at each other, each
   *    with an incoming edge and none of them reachable from outside. The real
   *    defect, and the one this reading exists to keep visible — work that can
   *    never begin;
   * 2. a subject fed ONLY by an edge the walk can never leave from: one whose
   *    `source` is a dangling id, or an element whose role is neither
   *    {@link rootRole} nor {@link subjectRole}. The edge disqualifies the
   *    subject as an implicit root, and its source is never enqueued, so nothing
   *    reaches it.
   *
   * The second shape is a BROKEN or FOREIGN edge, which is
   * `relation-endpoints`' subject rather than this family's, and this family
   * reports the consequence rather than the cause. It behaves identically with
   * the flag off — it is inherited, not introduced here — so a framework that
   * finds the report confusing wants a `relation-endpoints` rule beside this
   * one, not a change to this flag.
   *
   * ## The zero-root gate still holds
   *
   * "No root on the board" becomes "no root of EITHER kind", and it is still
   * total silence. In practice a board with any subject at all has an implicit
   * root unless every subject is pointed at, so the gate stops being the thing
   * that saves a blank sketch and becomes the thing that saves a board where the
   * question genuinely does not arise.
   *
   * Absent or `false` is the original reading: only the declared role starts a
   * traversal, and a board carrying no such element says nothing at all.
   */
  implicitRoots?: boolean;
}

/**
 * `label-presence` configuration — the first brick of the PRD's *étiquetage*
 * family, and the first family in this engine that reads an element's WORDS.
 *
 * "This step has no name." Every other family asks about geometry, roles or
 * relations; this one asks whether the artefact says what it is. An unnamed box
 * in the middle of a diagram is the one defect a reader cannot work around —
 * they can infer a missing arrow from the layout, and they can infer nothing at
 * all from an empty rectangle.
 *
 * ## Where the words come from
 *
 * The element's own `text`, read duck-typed exactly as {@link textInkBound}
 * already reads it — the one property every artefact-bearing element model
 * carries (a `Y.Text` on a shape, a connector label, a free text) and the only
 * one the engine can read without importing a model. See {@link elementLabel}
 * for what counts as empty.
 *
 * One exception, declared and never guessed: {@link labelRole}. An artefact
 * whose name is a free text GROUPED with it (R38's external label,
 * `docs/adr/0029`) still has its name in the artefact, because the group IS the
 * artefact — one click selects it, one move carries both. The family then reads
 * the sibling carrying that role, exactly as `readName` does for the reading
 * panel (`reading.ts`). A text merely sitting NEXT to a node, the way a Wardley
 * label does, is still not this question: nearness is a different family (a
 * proximity between two roles), not a flag on this one.
 */
export interface LabelPresenceDef {
  /**
   * The subject must carry a label. Written as a literal rather than a boolean
   * because it is a DISCRIMINANT and not a switch: `present: false` would mean
   * "this artefact must stay unnamed", which no notation asks for. The field
   * exists so the questions this family grows next — a maximum length, a
   * pattern, a name that must match the zone it sits in — arrive as siblings
   * beside it rather than as a second family.
   */
  present: true;
  /**
   * The role of the GROUPED sibling that names the subject when the subject's
   * own `text` is empty — the framework's reading-profile `labelRole`, spelled
   * again here because a rule must evaluate without a reading profile.
   *
   * Own text first, then the first member of the subject's group carrying this
   * role (through `roleIsA`) with visible words. An ungrouped subject, or a
   * group with no such member, has no name: absent sibling, absent label.
   *
   * Absent is the original reading — the subject's own words and nothing else.
   *
   * The known limit (`docs/adr/0021`, amendment of 2026-11-04): the family's
   * scope stays `'element'`, so an INCREMENTAL pass does not re-judge the
   * subject when only its sibling's text changes. A rule declaring this field is
   * therefore meant to be `'on-demand'`, whose check-up is a full pass; a
   * real-time one would first need the dependency scope of `docs/adr/0015` to
   * reach the group.
   */
  labelRole?: RoleId;
}

/**
 * WHICH of an element's labels a `label-syntax` rule reads.
 *
 * `'center-label'` is the element's own `text` — the one property every
 * artefact-bearing model carries, and the same slot {@link elementLabel} reads.
 * The other two are the connector's per-END labels (`docs/adr/0020`), which is
 * the whole reason this discriminant exists: a multiplicity is written at the
 * end of an association and NOT in the middle of it, so a rule about `0..*` has
 * to be able to say which of the three labels it is about.
 *
 * `'end-labels'` is the two ends TOGETHER, one per line. §11.5.4 puts the same
 * grammar at both ends of an association, so a rule naming one end could only
 * ever check half of every line drawn — and two rules would be two ids, two
 * sentences and two entries in every profile table for one requirement. The
 * per-line walk is what makes this honest rather than a shortcut: each end is
 * judged on its own, and the finding quotes whichever one is wrong.
 *
 * Named after the notation's positions rather than after the props they live in,
 * so a rule reads as a sentence about a drawing and the mapping to model props
 * stays one table in this file ({@link LABEL_PROPS}).
 */
export type LabelTarget =
  | 'center-label'
  | 'source-label'
  | 'target-label'
  | 'end-labels';

/** What a {@link LabelSyntaxDef.parse} says about ONE line. */
export interface LabelSyntaxVerdict {
  /** The line is spelled the way the notation spells it. */
  ok: boolean;
  /**
   * WHY it is not, in the framework's own words, when it is not — a fragment,
   * not a sentence: "no parentheses", "the multiplicity is not a range". The
   * family prints it after the offending line, so the two read together.
   *
   * Absent on an `ok` verdict, and absent on a failure the framework has nothing
   * more precise to say about. English, like every other `*Fallback` in a rule
   * declaration: the framework owns the word, the engine never invents one.
   */
  reason?: string;
}

/**
 * `label-syntax` configuration — the subject's words must PARSE.
 *
 * The sibling of {@link LabelPresenceDef}, one question further on. That family
 * asks whether an artefact says anything at all; this one asks whether what it
 * says is spelled the way the notation spells it — `- balance : Money = 0`
 * against §9.5.4, `0..*` against §7.5.4, `after 5 s [ready] / open` against
 * §14.2.4.8.
 *
 * ## The parser belongs to the FRAMEWORK, and there is no way round it
 *
 * Every other family in this file is a table the engine interprets: a matrix of
 * triplets, a set of zone ids, a pair of bounds. A NOTATION'S GRAMMAR is not a
 * table. `[<visibility>] [`/`] <name> [`:` <type>] [`[` <mult> `]`] [`=` <def>]
 * [`{` <mods> `}`]` is a parser, and a declarative encoding of it would be a
 * parser generator shipped inside a validation engine — for one clause of one
 * specification, with a second dialect arriving with every notation after it.
 *
 * So the rule carries the FUNCTION, and the family owns only the WALK: which
 * label to read, how to cut it into lines, which lines are notation rather than
 * content, how to turn a `false` into a finding attributed to a frame. The
 * framework already owns its grammar — `gfx/uml/src/grammar.ts` is that grammar,
 * written for the exporters, and a rule that calls it is a rule that can never
 * disagree with the file the same diagram exports to.
 *
 * ## What that costs, stated
 *
 * A rule of this family is NOT serializable. Every other rule in this library is
 * plain data a host could ship over a wire; this one holds a closure, and a
 * round trip through JSON loses it. The family answers that the way it answers a
 * malformed declaration anywhere else: a rule whose `parse` is not a function
 * evaluates NOTHING and says so once ({@link warnOnce}), rather than quietly
 * passing every line. Nothing in this library serializes a rule today, and the
 * day something does, the families that carry only data keep working.
 *
 * ## Purity, and why the engine leans on it
 *
 * `parse` is called once per line per evaluation, inside the pass the bench
 * measures. It must be pure and total — strings in, a verdict out, no throw, no
 * clock, no allocation the caller cannot name. `grammar.ts` opens with exactly
 * that promise for exactly that reason. The family does NOT wrap the call in a
 * `try`: a parser that throws is a bug in the framework, and swallowing it would
 * turn a crash into a silently unchecked compartment.
 */
export interface LabelSyntaxDef {
  /**
   * The framework's own reading of ONE line — see the header on why this is a
   * function and not a table.
   *
   * Handed a line already trimmed, NFC-normalised and stripped of invisible code
   * points, and never an empty one: the walk drops those before it asks. So a
   * checker is free to assume it has been given something a reader can see.
   */
  parse: (line: string) => LabelSyntaxVerdict;
  /**
   * `true` (the default) — the label is a LIST and each line of it is judged on
   * its own: a compartment of attributes, a compartment of operations.
   *
   * `false` — the label is ONE expression and a newline inside it is still part
   * of it: a transition's `trigger [guard] / effect`, an association end's
   * multiplicity. The whole text, trimmed, is handed to {@link parse} as a
   * single subject.
   *
   * Either way the two notational lines below are dropped, because in both
   * readings they are notation rather than content: a BLANK line (spacing) and
   * an ELLIPSIS — `...` or `…` — which is §9.2.4's elision marker and means
   * "there are more, not shown". A rule that indicted one would be indicting the
   * author for saying they had left something out.
   */
  perLine?: boolean;
  /** Which label is read. Absent is `'center-label'`, the element's own text. */
  target?: LabelTarget;
}

/**
 * `view-admissibility` configuration — WHICH ROLES the frame admits, given the
 * level the frame itself declares.
 *
 * The engine names no framework and no level. It is handed the PROP the frame
 * writes its level in, and a table keyed by the VALUES that prop can take: the
 * same idiom `backgroundLabelText` and `backgroundInVariant` already use to read
 * a declared prop off an instance, promoted to a rule so a verdict can turn on
 * it. C4 is the first consumer — `levelProp: 'level'`, keyed by
 * `context` / `container` / `component` — and nothing here knows that.
 *
 * ## Why the table is FORBIDDEN and not ADMITTED
 *
 * Because the honest default for a view is permissive. A C4 context diagram
 * legitimately shows the people and the neighbouring systems around the one it
 * is about; a container diagram legitimately shows the persons, the systems and
 * the system boundary it zooms into. An allow-list would have to enumerate
 * every one of those, and would indict every artefact the framework's author
 * forgot — including the free rectangles, the notes and the legend glyphs a
 * whiteboard is made of. A deny-list says only what the notation actually
 * refuses, and everything it does not name is left alone (PRD principle 8).
 *
 * A level the table has no entry for — or whose entry is empty — is a level the
 * rule has nothing to say about, and it evaluates NOTHING there. That is what
 * lets a framework declare the two levels that forbid something and stay silent
 * on the one that forbids nothing, rather than shipping a rule that can never
 * fire.
 */
export interface ViewAdmissibilityDef {
  /**
   * The prop the FRAME writes its level in, on the instance itself — `'level'`
   * for a C4 board.
   *
   * A prop name and not a declared axis, a zone or a variant, because the level
   * of a view is none of those: it is a fact the author states about the sheet,
   * and the engine's job is to read it back where the framework says it is
   * written. A frame whose prop holds nothing, or holds something that is not a
   * non-empty string, has stated no level and is not judged.
   */
  levelProp: string;
  /**
   * Per level VALUE, the roles that view does not admit — matched by
   * {@link roleIsA}, so naming a parent role covers its specialisations (C4's
   * `c4:container` reaches `c4:database`, `c4:boundary` reaches both of its
   * children).
   *
   * Own keys only when it is read: the table is an object literal shipped by a
   * framework, so a frame whose level happened to say `'constructor'` must not
   * resolve to something off the prototype.
   */
  forbidden: Readonly<Record<string, readonly RoleId[]>>;
}

/**
 * `element-in-zone` configuration — the artefact is on the map, but is it in the
 * right REGION of it?
 *
 * `element-in-background` frames a subject against the whole card; this frames
 * it against the named zones the declaration already carries — the four
 * quadrants of a Core Domain Chart, the phases of a Wardley map — so a rule can
 * say "an outsourced subdomain has no business in the Core quadrant" without a
 * single coordinate being restated anywhere.
 *
 * The zone rectangles come from the DECLARATION (ratios of the plot) resolved
 * against the bounds of the instance the subject actually sits on, so the
 * verdict survives the map being moved and resized, exactly like every other
 * geometry in this engine.
 */
export interface ElementInZoneDef {
  /**
   * The zones this rule is about, by their id in
   * {@link FrameworkBackgroundDef.zones}. An id the frame does not declare is a
   * typo in the data: the rule warns once and evaluates NOTHING rather than
   * quietly measuring against the zones it happened to recognise — a smaller
   * union is a different rule, and nobody would see the difference.
   */
  zoneIds: readonly string[];
  /**
   * `'inside'` — the subject belongs in one of those zones and is indicted
   * anywhere else on the map; `'outside'` — the zones are forbidden ground.
   */
  expect: 'inside' | 'outside';
  /**
   * WHAT of the subject is measured. `'center'` (the default) reads the centre
   * of its bounds — where the eye puts the artefact, and the only honest answer
   * for something bigger than a cell. `'extent'` reads the whole box: `inside`
   * then asks for full containment in ONE cited zone and `outside` for no shared
   * area at all.
   *
   * Containment is tested zone by zone rather than against their union: a
   * subject straddling two adjacent cited zones is precisely the ambiguous case
   * a strict rule wants to hear about, and a union test would swallow it.
   */
  measure?: 'center' | 'extent';
}

/**
 * `border-proximity` configuration — "this small glyph belongs ON the edge of
 * that box" (ADR 0024).
 *
 * The family UML §11.3.4 asked for and no other one could answer. A Port is a
 * square drawn on the boundary of the component that owns it: half of it inside
 * and half outside is the clause's own preferred drawing, tangent inside is
 * just as legible, and the same square dragged into the middle of the component
 * has stopped saying anything at all. Three families sound like the answer and
 * none of them is:
 *
 * - `attachment` measures a distance to a PATH and warns once on a `node`
 *   carrier, because a box has no path;
 * - `element-in-background` demands FULL containment, which the straddling
 *   drawing breaks by construction — and it frames against the sheet, not
 *   against a neighbour;
 * - `no-overlap` is the only family evaluating PAIRS and its polarity is the
 *   opposite one: it forbids a collision and cannot require a proximity.
 *
 * So this is the first family whose frame of reference is another ARTEFACT's
 * outline. It is not a fourth membership family: nothing about the sheet takes
 * part in the verdict, and the rule's {@link ValidationRule.backgroundRole} is
 * read for attribution alone, exactly as `no-overlap` reads it.
 *
 * ## The two roles, and where each is declared
 *
 * The CARRIED role is the rule's own {@link ValidationRule.appliesTo} — the
 * subject, like every element-shaped family — and the CARRIER role is
 * {@link carrierRole} here. Same split `attachment` makes, and for the same
 * reason: one of the two is what the finding is about and the other is what it
 * is measured against.
 *
 * ## The geometry, in one sentence
 *
 * The carried element's CENTRE must be within {@link tolerance} of the OUTLINE
 * — the rectangular perimeter, not the area — of a carrier it overlaps.
 *
 * Centre and not extent, which is the opposite of what `attachment` measures
 * across a transition band and is the right answer for the opposite reason: a
 * band is wide and the subject is asked to COVER it, whereas an outline is a
 * line and the subject is asked to SIT on it. A glyph whose box happens to clip
 * the edge of a component it is drawn well inside of would pass an extent test
 * while failing the eye.
 *
 * ## A carried element touching NO carrier is silence
 *
 * Not a finding, and the requirement that makes the family shippable. A square
 * dropped on blank canvas, or beside a component while the sheet is being
 * rearranged, is somebody drawing — and a rule that answered "this belongs on a
 * border" would be indicting the act of sketching (PRD principle 8). The family
 * only speaks once the author has ALREADY put the glyph on a box: the mistake it
 * reports is a glyph that has drifted INTO one, never one that has left.
 */
export interface BorderProximityDef {
  /**
   * The role of the element the subject must be posed on.
   *
   * It has to be a **node** role: "on the border" is measured against a box's
   * outline, and an edge has none. A rule naming an `edge` or a `text` role here
   * matches nothing and warns once rather than failing silently — the same
   * contract {@link AttachmentDef.carrierRole} states in the other direction.
   */
  carrierRole: RoleId;
  /**
   * How far, in model units, the subject's CENTRE may sit from that outline.
   *
   * An absolute number and deliberately not a ratio, which is the opposite
   * choice from {@link RelativeOrderDef.toleranceRatio} and the right one here:
   * a glyph's own footprint is what makes "on the border" legible, and a
   * notation that draws it at a fixed size (UML's port is 16 units square) means
   * the same thing whether the component beside it is small or enormous. A
   * tolerance proportional to the carrier would let a port sit a hundred units
   * inside a large component and call it a border.
   *
   * Absent or `0` means the centre must be exactly on the line, which no hand
   * and no snap ever produces — a rule declaring neither is a rule that indicts
   * every subject on the board, so the family warns once and evaluates nothing.
   */
  tolerance: number;
}

/**
 * WHERE a rule's authority comes from.
 *
 * - `standard` — the rule restates a normative sentence of a published
 *   specification. The tool is reporting a conformance defect.
 * - `recommendation` — a SHOULD of the specification, or an industry linter's
 *   rule (bpmnlint, and its equivalents elsewhere). Widely agreed practice; not
 *   a conformance defect.
 * - `labre-convention` — a house style of this editor, and nothing else. No
 *   norm speaks of it, and the rule must never let a user believe one does.
 * - `organization` — a level of requirement an ORGANISATION adds on top, which
 *   the PRD names as future org profiles. Reserved: nothing declares it today.
 */
export type ProvenanceSource =
  | 'standard'
  | 'recommendation'
  | 'labre-convention'
  | 'organization';

/**
 * Where a rule's authority comes from, as DATA rather than as prose buried in
 * its message.
 *
 * A Labre convention presented as a norm violation is the one thing an
 * architecture review will not forgive, and until now the distinction lived
 * only in each rule's wording and in the comment above it — invisible to the
 * UI, unqueryable by a host, unassertable by a test. Promoting it to a field is
 * the same move the platform already made for severity and for moment: a rule
 * says once, in its own declaration, what kind of thing it is.
 *
 * ## Purely descriptive
 *
 * **No evaluator reads it.** Not one of the seventeen family functions branches
 * on it, `evaluateRules` and `evaluateCheckup` never look at it, and a rule
 * declaring it evaluates identically to the same rule with the field removed
 * ({@link ValidationRule.provenance} is pinned inert by a test). It exists for
 * the violation bubble, for a conformance report, and for a host that wants to
 * separate "your diagram breaks the standard" from "we suggest".
 *
 * ## One rule, one provenance
 *
 * The field describes THE RULE, so a rule whose clauses would answer
 * differently is a rule that should be two — BPMN's sequence-flow endpoints
 * (p.95, standard) and its no-self-loop house style split for exactly that
 * reason, rather than declaring one provenance that is wrong half the time.
 */
export interface RuleProvenance {
  /** Where this rule's authority comes from. */
  source: ProvenanceSource;
  /**
   * Human-readable citation — e.g. `'OMG BPMN 2.0.2 (ISO/IEC 19510) p.244'` or
   * `'bpmnlint no-duplicate-sequence-flows'`.
   *
   * Prose, deliberately, and displayed VERBATIM: a page number, a clause, a
   * linter rule name and a book chapter have nothing in common but being
   * readable, and a schema that tried to model all four would model none of
   * them. It is never translated — a citation is the same in every language.
   */
  reference?: string;
}

/**
 * A rule is declarative, versioned data owned by its framework (PRD principle
 * 5) — never a subclass, never a closure. It is comparable, serializable and
 * can be shipped by a host.
 */
export interface ValidationRule extends RuleMessage {
  /** Stable id, namespaced by framework: `wardley.change-arrow-against-evolution`. */
  id: string;
  /** Owning framework, `wardley`. Rules never leave their framework. */
  framework: string;
  family: RuleFamily;
  severity: ViolationSeverity;
  /**
   * When this rule runs. Absent = `'realtime'`, which is what every rule
   * written before PF5.14 means and what the vast majority of rules want.
   *
   * `'on-demand'` takes the rule OUT of {@link evaluateRules} entirely — not
   * out of the canvas affordance, out of the evaluation — and into
   * {@link evaluateCheckup}, which only a user gesture calls.
   *
   * A rule that is `audit` under every level in force on the surface is
   * on-demand whatever this field says (PF7.6): declaring `'realtime'` on one
   * is ignored, not honoured. The reverse never happens — an explicit
   * `'on-demand'` is kept whatever a level says.
   */
  moment?: ValidationMoment;
  /**
   * WIDER than the family's own dependency scope, when this rule reads more
   * than its family usually does (PF5.3).
   *
   * A rule — or a host shipping one — can only WIDEN {@link RULE_SCOPES}, never
   * narrow it: the evaluator is what actually reads the surface, and a rule
   * claiming to read less than its family does would be data that lies. Absent,
   * the family's scope applies. See {@link scopeOf}.
   */
  scope?: RuleScope;
  /**
   * The role this rule is written on. An element matches when its own role IS
   * that role or SPECIALISES it ({@link roleIsA}), so a rule on
   * `wardley:component` covers `wardley:market` for free. An element with no
   * role (a generalist square, a free text) never matches — proportionality,
   * PRD principle 8.
   *
   * Absent for `no-overlap`, whose subjects are declared per PAIR, and for
   * `view-admissibility`, whose subjects are declared per LEVEL: in both cases
   * the rule has no single subject role, and naming one would be data that
   * lies.
   */
  appliesTo?: RoleId;
  /** The framework's role vocabulary, for the inheritance walk. */
  roles: RoleDefs;
  /** Bumped when the rule's meaning changes, so a host can pin behaviour. */
  version: number;
  /**
   * Where this rule's authority comes from — see {@link RuleProvenance}.
   *
   * Optional, framework-agnostic and purely DESCRIPTIVE: the engine's
   * evaluators never read it, so declaring it changes no verdict, no severity
   * and no message. A rule that omits it simply says nothing about its
   * authority, exactly as every rule did before the field existed.
   */
  provenance?: RuleProvenance;
  /**
   * The ROLE of the framework's background (`wardley:map`), i.e. the frame the
   * subject roles are measured against.
   *
   * A role, not an element type: the engine never looks at a shape type, on
   * either side of a rule (see `role.ts`). A background authored before its
   * role existed carries none, frames nothing and raises nothing.
   *
   * Required by `element-in-background` and by any family reading the frame's
   * declared facts; optional for `no-overlap`, where it only decides whether a
   * finding can be waived map-wide.
   */
  backgroundRole?: RoleId;
  /**
   * The framework's background DECLARATION, carried as data exactly like
   * {@link roles} is.
   *
   * This is what lets a rule read the frame's SEMANTICS — which axes it has and
   * which way they run, where its zones meet — without the engine owning a
   * registry of backgrounds or importing a renderer. The facts come out of
   * `../framework-background/facts.js`, and are a pure function of this
   * declaration plus the bounds of the instance a finding is measured against.
   */
  background?: FrameworkBackgroundDef;
  /** `orientation-against-axis` only. */
  against?: AgainstAxisDef;
  /** `attachment` only. */
  attachment?: AttachmentDef;
  /** `no-overlap` only: the combinations that must not collide. */
  overlap?: readonly OverlapPair[];
  /** `relative-order-along-axis` only. */
  relativeOrder?: RelativeOrderDef;
  /** `relation-endpoints` only. */
  endpoints?: RelationEndpointsDef;
  /** `element-in-zone` only. */
  inZone?: ElementInZoneDef;
  /**
   * `border-proximity` only: the CARRIED elements are named by
   * {@link appliesTo}, the carrier by {@link BorderProximityDef.carrierRole}.
   */
  borderProximity?: BorderProximityDef;
  /**
   * `no-overlap` only: how DEEP a collision has to be, in model units, before
   * it is worth reporting. Absent or `0` means any shared area at all.
   *
   * Penetration depth, not shared area: how far the two geometries reach INTO
   * each other — `min(overlapX, overlapY)` for two boxes, and for a path the
   * greatest distance any point of it gets under the edge of the box it
   * crosses. A link clipping the corner of a name and a link drawn through the
   * middle of it share the same "they overlap"; only the second one is
   * something the eye trips over.
   *
   * Two paths crossing have no depth to measure — a line has no width — so a
   * declared crossing is reported whatever this says.
   */
  minPenetration?: number;
  /** `tone-convention` only. */
  tone?: ToneConventionDef;
  /** `majority-fact` only. */
  majority?: MajorityDef;
  /** `edge-degree` only: the subject nodes are named by {@link appliesTo}. */
  degree?: EdgeDegreeDef;
  /** `role-count` only: the frames are named by {@link backgroundRole}. */
  roleCount?: RoleCountDef;
  /** `edge-locality` only: the frames are named by {@link backgroundRole}. */
  locality?: EdgeLocalityDef;
  /** `reachability` only. */
  reachability?: ReachabilityDef;
  /** `label-presence` only: the subjects are named by {@link appliesTo}. */
  label?: LabelPresenceDef;
  /**
   * `label-syntax` only: the subjects are named by {@link appliesTo}, and WHICH
   * of their labels is read by {@link LabelSyntaxDef.target}.
   */
  labelSyntax?: LabelSyntaxDef;
  /**
   * `view-admissibility` only: the views are named by {@link backgroundRole},
   * and the subjects by the level the view declares.
   */
  admissibility?: ViewAdmissibilityDef;
}

/**
 * A level of requirement, as DATA (PF9) — the same declarative, versioned,
 * host-shippable shape as a rule, a role or a background.
 *
 * A framework exposes several: Wardley ships a permissive learning profile and
 * a strict one; BPMN would ship descriptive / analytic / executable. A profile
 * says, for each rule of its framework, how hard that rule bites — or that it
 * does not apply at all.
 *
 * ## What "absent from {@link rules}" means
 *
 * The rule keeps its OWN declared severity. A profile is an override table, not
 * an allow-list: a rule the framework ships later must not silently vanish from
 * a strict profile that was written before it existed. A profile that wants a
 * rule gone says so — `'off'` — and a profile that wants it louder says that
 * too. Nothing is ever raised implicitly (PF9.4): every severity a user gets is
 * either the one the rule declares or one this table spells out.
 *
 * ## Scope
 *
 * A profile is CHOSEN per root instance, on the framework's background element
 * (`GfxPrimitiveElementModel.validationProfile`) — see PF9.1. Two maps on one
 * canvas therefore hold two independent levels of requirement.
 *
 * A background that names none INHERITS the choice made on the frame it is
 * drawn inside ({@link inheritChosenProfiles}), and falls back to its
 * framework's {@link isDefault} profile only when it sits inside nothing that
 * chose. That is what lets a framework offer the picker on its outer frame
 * alone and still govern the rules it frames against an inner one.
 */
export interface ValidationProfile {
  /** Stable id, namespaced by framework: `wardley.sketch`. */
  id: string;
  /** Owning framework, `wardley`. A profile never applies across frameworks. */
  framework: string;
  /** i18n key of the human name; resolved by the host. No prose here either. */
  labelKey: string;
  /**
   * The framework's own wording when the host ships no catalogue for the key —
   * the same `labelKey` + `fallback` pair the background declaration uses for
   * its axis and phase labels. The framework owns the word; the library still
   * never invents one.
   */
  fallback?: string;
  /**
   * The one profile that applies when a background names none — and the one
   * that, chosen explicitly, writes NOTHING on the element. It is the most
   * permissive reasonable level, because the sketch wins (PRD principle 3).
   */
  isDefault?: boolean;
  /** Severity override per rule id. A rule absent here keeps its own. */
  rules: Readonly<Record<string, ProfileSeverity>>;
}

/**
 * Severity `profile` gives `rule` — the rule's own when the profile is silent
 * about it, or when there is no profile at all.
 */
export function profileSeverity(
  rule: ValidationRule,
  profile: ValidationProfile | undefined
): ProfileSeverity {
  // Own keys only: `rules` is an object literal shipped by a framework, so
  // `rules['constructor']` must not resolve to something off the prototype.
  return profile !== undefined && Object.hasOwn(profile.rules, rule.id)
    ? profile.rules[rule.id]
    : rule.severity;
}

/**
 * The profile a background of `framework` is checked against when it names
 * none: the one flagged {@link ValidationProfile.isDefault}, or — failing that
 * — the first one registered, so a framework that forgot the flag still has a
 * resolvable answer instead of silently losing its profiles.
 */
export function defaultProfileOf(
  profiles: readonly ValidationProfile[],
  framework: string
): ValidationProfile | undefined {
  let first: ValidationProfile | undefined;
  for (const profile of profiles) {
    if (profile.framework !== framework) continue;
    if (profile.isDefault) return profile;
    first ??= profile;
  }
  return first;
}

/** Profiles arranged for lookup: by id, and the default of each framework. */
interface ProfileIndex {
  byId: Map<string, ValidationProfile>;
  defaults: Map<string, ValidationProfile>;
}

function indexProfiles(profiles: readonly ValidationProfile[]): ProfileIndex {
  const byId = new Map<string, ValidationProfile>();
  const defaults = new Map<string, ValidationProfile>();
  for (const profile of profiles) {
    byId.set(profile.id, profile);
    if (defaults.has(profile.framework)) continue;
    const fallback = defaultProfileOf(profiles, profile.framework);
    if (fallback) defaults.set(profile.framework, fallback);
  }
  return { byId, defaults };
}

/**
 * The profile a finding of `rule` is judged by: the one its background NAMES,
 * or the framework's default.
 *
 * A profile id belonging to another framework is ignored rather than honoured:
 * a background carrying `bpmn.executable` says nothing about a Wardley rule,
 * and a stale id left behind by a paste must never silence one.
 */
function resolveProfile(
  rule: ValidationRule,
  chosenId: string | undefined,
  index: ProfileIndex
): ValidationProfile | undefined {
  const named = chosenId === undefined ? undefined : index.byId.get(chosenId);
  if (named !== undefined && named.framework === rule.framework) return named;
  return index.defaults.get(rule.framework);
}

/**
 * The profile id each role-carrying element names, in one pass — then the same
 * for the ones that name none but SIT INSIDE one that does.
 *
 * Role-carrying only: a profile is a decision about a framework's background,
 * and a neutral element cannot be one. That keeps the pass on exactly the same
 * cheap guard the rule families already use.
 */
function readChosenProfiles(
  elements: readonly GfxPrimitiveElementModel[]
): Map<string, string> {
  const chosen = new Map<string, string>();
  const roleCarrying: GfxPrimitiveElementModel[] = [];
  for (const el of elements) {
    if (el.role === undefined) continue;
    roleCarrying.push(el);
    const id = el.validationProfile;
    // Whatever a peer wrote: a client that got it wrong must not break
    // evaluation on this one.
    if (typeof id === 'string') chosen.set(el.id, id);
  }
  // Nobody chose anything => no inheritance to compute, and not one bound read
  // on the whole surface. The overwhelmingly common case: choosing the default
  // profile back WRITES NOTHING (`setProfile` clears the field), so `chosen` is
  // empty on every document whose author never left the default.
  if (chosen.size > 0) inheritChosenProfiles(roleCarrying, chosen);
  return chosen;
}

/**
 * A frame that named no profile inherits the one chosen on the frame it is
 * DRAWN INSIDE — the innermost of them.
 *
 * ## The question this answers
 *
 * A profile is chosen per root instance (PF9.1), and a finding is judged by the
 * profile of the instance it is ATTRIBUTED to ({@link applyProfiles}). Those two
 * sentences only describe the same element while every attribution target is
 * something the author can reach a picker on. They stop describing the same
 * element the moment a framework frames a question against an INNER frame — a
 * C4 boundary, a BPMN lane — and the picker is offered on the outer one alone,
 * which is the arbitration C4's recette settled (PO, 28/08/2026: the board
 * arbitrates the checklist, the boundary does not). Without this, raising a
 * board to its review level would harden the eleven rules framed against the
 * board and silently leave the two framed against a boundary at the default
 * for ever.
 *
 * Inheritance is the general form of that fix and carries no framework name: an
 * instance with no choice of its own is governed by the choice made on the
 * frame it sits in, which is what a reader looking at the two nested rectangles
 * already assumes. An instance that DOES name a profile keeps it — a nested
 * frame can still be arbitrated separately the day a framework offers a picker
 * on one.
 *
 * ## The arithmetic
 *
 * Centre-in-frame, innermost first, ties to the smaller id — the same reading
 * {@link plotContaining}, the audit and the C4 export use to answer "which frame
 * is this drawn on", so a board can never read two different answers to that
 * question. The element BOX rather than the plot: a plot needs the frame's
 * geometry declaration, which is a per-RULE datum, and this map is built once
 * for every rule at once. The margin only matters to an artefact lying on a
 * title band, and inheriting a level of requirement there is harmless where
 * counting it as a member would not be.
 *
 * Cross-framework nesting resolves itself downstream and needs no test here:
 * {@link resolveProfile} ignores a profile id belonging to another framework, so
 * a frame that inherits a foreign one falls back to its own framework's default
 * — exactly what it got before inheriting anything.
 */
function inheritChosenProfiles(
  elements: readonly GfxPrimitiveElementModel[],
  chosen: Map<string, string>
): void {
  const frames = elements
    .filter(el => chosen.has(el.id))
    .map(el => ({ id: el.id, bound: el.elementBound }));

  // Read off the map BEFORE writing to it: an inherited id must never be
  // inherited on again, or a chain of frames would depend on the walk order.
  const inherited: [string, string][] = [];
  for (const el of elements) {
    if (chosen.has(el.id)) continue;
    const centre = el.elementBound.center;
    let inner: { id: string; bound: Bound } | null = null;
    for (const frame of frames) {
      if (!frame.bound.containsPoint(centre)) continue;
      if (
        inner === null ||
        isInside(frame.bound, inner.bound, frame.id, inner.id)
      ) {
        inner = frame;
      }
    }
    if (inner !== null) inherited.push([el.id, chosen.get(inner.id)!]);
  }
  for (const [id, profileId] of inherited) chosen.set(id, profileId);
}

/** Whether `a` is the tighter frame of the two — smaller area, then smaller id. */
function isInside(a: Bound, b: Bound, aId: string, bId: string): boolean {
  const areaA = a.w * a.h;
  const areaB = b.w * b.h;
  return areaA === areaB ? aId < bId : areaA < areaB;
}

/**
 * Whether `rule` is `'off'` under EVERY profile in play on this surface — in
 * which case it is not evaluated at all, which is what `'off'` is for.
 *
 * The default counts as in play unconditionally: a background naming nothing
 * falls back to it, and the surface can gain one at any moment. So the
 * short-circuit only fires when the answer cannot change, and errs towards
 * evaluating — a missed skip costs a linear pass, a wrong skip costs a silent
 * rule.
 */
function isRuleSilent(
  rule: ValidationRule,
  chosen: Map<string, string>,
  index: ProfileIndex
): boolean {
  if (profileSeverity(rule, index.defaults.get(rule.framework)) !== 'off') {
    return false;
  }
  for (const id of chosen.values()) {
    const profile = index.byId.get(id);
    // Unknown id, or another framework's: falls back to the default, already
    // known to be off.
    if (profile === undefined || profile.framework !== rule.framework) continue;
    if (profileSeverity(rule, profile) !== 'off') return false;
  }
  return true;
}

/**
 * Whether a finding at `severity` is one the DRAWING user is shown. `'audit'`
 * is collected and never drawn, `'off'` is not raised at all — a level that
 * silences a rule is not a level that shows it.
 */
function isDrawn(severity: ProfileSeverity): boolean {
  return severity !== 'audit' && severity !== 'off';
}

/**
 * Whether `rule` is `'audit'` (or `'off'`) under EVERY profile in play on this
 * surface — in which case no gesture can ever draw one of its findings, and it
 * is evaluated on demand instead ({@link momentOf}).
 *
 * The exact walk {@link isRuleSilent} does, for the other severity that decides
 * something before an element is read: the framework's default profile counts
 * unconditionally, and then every profile a root instance on this surface has
 * CHOSEN. A frame raised to a level that shows the finding therefore puts the
 * rule back on the drawing path — for the whole pass, on the next gesture,
 * because `validationProfile` is a {@link VERDICT_PROPS} and the choice wakes
 * the evaluation that re-asks this question.
 *
 * No profile registered at all ({@link ProfileIndex} absent) means the rule's
 * own declaration is the whole answer.
 */
function isRuleAuditOnly(
  rule: ValidationRule,
  chosen: Map<string, string> | null,
  index: ProfileIndex | null
): boolean {
  if (index === null) return !isDrawn(rule.severity);
  if (isDrawn(profileSeverity(rule, index.defaults.get(rule.framework)))) {
    return false;
  }
  if (chosen === null) return true;
  for (const id of chosen.values()) {
    const profile = index.byId.get(id);
    // Unknown id, or another framework's: falls back to the default, already
    // known to draw nothing.
    if (profile === undefined || profile.framework !== rule.framework) continue;
    if (isDrawn(profileSeverity(rule, profile))) return false;
  }
  return true;
}

/**
 * Re-judge what a rule raised, background by background: rewrite each finding's
 * severity to what its own profile says, and drop the ones the profile turned
 * off.
 *
 * After the family, never before: only the family knows which background a
 * finding was measured against ({@link Violation.backgroundId}), and that is
 * precisely what names the profile. A family measuring against no background
 * has no instance to read a choice from and falls back to the default.
 */
function applyProfiles(
  rule: ValidationRule,
  raised: readonly Violation[],
  chosen: Map<string, string>,
  index: ProfileIndex
): Violation[] {
  const kept: Violation[] = [];
  for (const violation of raised) {
    const chosenId =
      violation.backgroundId === undefined
        ? undefined
        : chosen.get(violation.backgroundId);
    const severity = profileSeverity(
      rule,
      resolveProfile(rule, chosenId, index)
    );
    if (severity === 'off') continue;
    violation.severity = severity;
    kept.push(violation);
  }
  return kept;
}

/**
 * The result of a rule that did not hold (PRD principle 6): an OBJECT, not a
 * string and not a rendering. It names the rule, the elements at fault and an
 * i18n key — never a sentence.
 */
export interface Violation {
  ruleId: string;
  /**
   * The elements the rule indicts — one for an element-local family, TWO for
   * `no-overlap` (which is about a pair and not about either half of it), and
   * THREE for `relative-order-along-axis`: the two elements the relation links
   * plus the edge that states it.
   *
   * The edge is in there deliberately. The finding has two honest resolutions —
   * move a node, or reverse the relation — and the second one is only reachable
   * from the edge, which carries the inversion command (`docs/adr/0010` M3). A
   * finding that named the nodes alone would show the user two brackets and no
   * way to the gesture that fixes half the cases.
   *
   * Always sorted by id, so the same situation reports the same way whichever
   * order the surface happened to be walked in.
   */
  elementIds: string[];
  severity: ViolationSeverity;
  messageKey: string;
  /** The framework's own wording for {@link messageKey}. */
  messageFallback?: string;
  /** i18n key of a remediation hint, when the rule carries one. */
  suggestion?: string;
  /** The framework's own wording for {@link suggestion}. */
  suggestionFallback?: string;
  /**
   * The background this finding is attributed to — for `element-in-background`,
   * the NEAREST one, none of them having contained the element (that is what
   * being in violation means here).
   *
   * Recorded by the family at the moment it picks it, because nothing
   * downstream can reconstruct it: a board carries several maps, and "which one
   * did the user mean" is a question only the evaluation is in a position to
   * answer. It is what makes the `map` exemption scope mean ONE map instead of
   * every map on the document — see {@link ExemptionScope}.
   *
   * A heuristic, and an honest one: nearest by edge-to-edge gap
   * ({@link gapSquared}), ties broken by the smaller id so that it never
   * depends on the order the surface happened to be walked in.
   *
   * Absent for a family that measures against no background.
   */
  backgroundId?: string;
  /**
   * The named FRONTIER of that background the finding is about, when the family
   * measured against one: `custom-built|product` for a transition band
   * ({@link BackgroundTransitionBand}).
   *
   * "This bar is outside the equilibrium zone" is only half an answer — the
   * other half is which zone it should have been in, and the band already knows
   * its own name. Recorded at the moment the family picks the frontier, for the
   * same reason {@link backgroundId} is: nothing downstream can reconstruct
   * which of several transitions the user was aiming at.
   *
   * Absent for a family that measures against no such region.
   */
  boundaryId?: string;
  /**
   * Set when a user exception covers this finding (PF8), and names the SCOPE
   * that covers it. Absent = live.
   *
   * The engine keeps reporting the violation either way — an exception changes
   * its STATE, it never makes it vanish, so a board can never hide an
   * arbitration it made (PF8.3). Suppressing the canvas affordance is a
   * downstream filter ({@link liveViolations}); the panel and the bubble keep
   * the whole list.
   */
  exemption?: ExemptionScope;
}

/**
 * How far an exception reaches.
 *
 * - `element` — written on the element itself: the rule is disarmed for it and
 *   for nothing else on the board (PF8.2).
 * - `map` — written on ONE background element, the one named by the finding's
 *   {@link Violation.backgroundId}: the rule is disarmed for the elements
 *   measured against THAT map, and for no other map on the board (PF8.4).
 *
 * There is no third scope, and in particular no document-wide one: an exception
 * is always carried by an element that can be selected, copied and deleted, so
 * it has an owner, a lifetime and no hidden global state to garbage-collect.
 * A board with three maps therefore holds three independent arbitrations, and
 * deleting one map takes exactly its own with it.
 */
export type ExemptionScope = 'element' | 'map';

/**
 * Complain once per distinct problem. A family runs on every evaluation, so a
 * bare `console.warn` about a malformed rule would fill the console at 8 Hz
 * while somebody drags.
 */
const warned = new Set<string>();

function warnOnce(reason: string): void {
  if (warned.has(reason)) return;
  warned.add(reason);
  console.warn(`[validation] ${reason}`);
}

/** One instance of a framework background, as the families read it. */
interface BackgroundInstance {
  id: string;
  bound: Bound;
  /**
   * The instance's own props, for the declaration's visibility gates.
   *
   * The element model itself, not a copy: a background carries a dozen props
   * and a board carries units of backgrounds, so cherry-picking them per
   * evaluation would be a walk the engine cannot name the end of. Read-only by
   * discipline — nothing in this file writes through it — and typed as the bag
   * of props the primitive already sees it as.
   */
  props: BackgroundModelLike;
}

/**
 * Every background instance on the surface carrying the rule's frame role.
 *
 * Empty when the rule declares no frame role, and empty on a board whose maps
 * were all authored before that role existed — which is what makes an old
 * document stay a sketch instead of lighting up.
 */
function backgroundsOf(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[]
): BackgroundInstance[] {
  const backgroundRole = rule.backgroundRole;
  if (backgroundRole === undefined) return [];

  const backgrounds: BackgroundInstance[] = [];
  for (const el of elements) {
    if (el.role === undefined) continue;
    if (roleIsA(el.role, backgroundRole, rule.roles)) {
      backgrounds.push({
        id: el.id,
        bound: el.elementBound,
        props: el as unknown as BackgroundModelLike,
      });
    }
  }
  return backgrounds;
}

/**
 * Every element on the surface acting as a framework background for a REAL-TIME
 * rule.
 *
 * Recorded by the manager after each evaluation, and read on the next one — the
 * one fact about a deleted background that nothing else can reconstruct. See
 * {@link ValidationManager._backgrounds}.
 *
 * ## Why the moment is filtered here too
 *
 * This runs on the gesture path, once per evaluation, and it is a FULL surface
 * walk per rule. `evaluateRules` already refuses to walk an on-demand rule, so
 * leaving it in here would have handed the drawing budget back exactly what the
 * second moment took away from it — measured at +58 % on the manager's tick with
 * the two Wardley check-up rules registered, and invisible to a bench that times
 * `evaluateRules` alone.
 *
 * It is also the right answer and not merely the cheap one: `_backgrounds`
 * exists to decide whether an incremental REAL-TIME pass must fall back to a
 * full sweep. An on-demand rule never takes part in that pass, so the frames it
 * measures against have nothing to invalidate — and a framework whose only rules
 * are on-demand has no incremental pass to protect in the first place.
 *
 * The moment is read STATICALLY ({@link couldBeRealtime}) and not per instance:
 * this is a set of ids and not a verdict, so a rule some level could promote
 * costs one extra id and can never make an answer wrong, where reading the
 * chosen levels here would mean re-reading the surface for it.
 */
export function backgroundElementIds(
  rules: readonly ValidationRule[],
  elements: readonly GfxPrimitiveElementModel[],
  profiles: readonly ValidationProfile[] = []
): ReadonlySet<string> {
  const ids = new Set<string>();
  for (const rule of rules) {
    if (!couldBeRealtime(rule, profiles)) continue;
    for (const background of backgroundsOf(rule, elements))
      ids.add(background.id);
  }
  return ids;
}

/**
 * The instance a finding is attributed to: the one that CONTAINS the subject,
 * failing that the nearest by edge-to-edge gap.
 *
 * Same question `evaluateElementInBackground` answers inline, asked by the
 * families whose subjects normally ARE on the map — an inertia bar, an arrow, a
 * pair of overlapping labels. Ties go to the smaller id so a persisted
 * arbitration never depends on the order a `Y.Map` was rebuilt in — on BOTH
 * halves of the question: a small chart dropped on a big one contains the same
 * artefact twice, and returning whichever of the two the walk met first would
 * have made the promise above true only of the near miss. Same walk and same
 * tie-break as {@link containingBackground}, which asks the containment half
 * alone.
 */
function attributeBackground(
  bound: Bound,
  backgrounds: readonly BackgroundInstance[]
): BackgroundInstance | null {
  let containing: BackgroundInstance | null = null;
  let nearest: BackgroundInstance | null = null;
  let nearestDistance = Infinity;
  for (const background of backgrounds) {
    if (background.bound.contains(bound)) {
      if (containing === null || background.id < containing.id) {
        containing = background;
      }
      continue;
    }
    const distance = gapSquared(background.bound, bound);
    if (
      distance < nearestDistance ||
      (distance === nearestDistance &&
        nearest !== null &&
        background.id < nearest.id)
    ) {
      nearestDistance = distance;
      nearest = background;
    }
  }
  return containing ?? nearest;
}

/**
 * The PLOT of one instance, in model coordinates — the element box minus the
 * declared margin, i.e. the region the frame actually draws its content in.
 *
 * A rule that carries no {@link ValidationRule.background} declaration has no
 * margin to subtract and the whole element box is its plot. That is the honest
 * answer rather than a refusal: `backgroundRole` alone is a complete declaration
 * for a family that only needs to know WHICH frame something is on, and
 * demanding a geometry declaration to count elements inside a box would be
 * asking a framework to declare axes its rule never reads (the same argument
 * `relation-endpoints` makes about its own optional frame).
 *
 * ## The degenerate plot
 *
 * `backgroundPlot` subtracts the declared margins with no guard, so a frame
 * dragged narrower than `margin.left + margin.right` yields a NEGATIVE extent —
 * and a `Bound` of negative width contains no point at all, anywhere. Left
 * alone, a membership family would then tally zero for a frame the user can see
 * holding something, and a `min` rule would answer "this frame holds none" while
 * pointing at one that visibly does. A false accusation whose only remedy —
 * widen the frame — is nowhere in the sentence.
 *
 * So a plot that has collapsed falls back to the element box: the same answer
 * this function already gives a rule that declares no geometry at all, and the
 * one reading under which the artefact the user is looking at still counts.
 * Silence would be defensible too; being wrong in the accusing direction is not.
 */
function plotOf(
  def: FrameworkBackgroundDef | undefined,
  frame: BackgroundInstance
): Bound {
  const bound = frame.bound;
  if (def === undefined) return bound;
  const plot = backgroundPlot(def, bound.w, bound.h);
  if (!(plot.width > 0) || !(plot.height > 0)) return bound;
  return new Bound(
    bound.x + plot.x0,
    bound.y + plot.y0,
    plot.width,
    plot.height
  );
}

/**
 * The instance an element BELONGS TO: the one whose plot contains its centre,
 * and nothing else.
 *
 * ## The deliberate divergence from {@link attributeBackground}
 *
 * `attributeBackground` answers "which map is this finding about", and falls
 * back to the NEAREST frame when none contains the subject — which is right for
 * a finding that has already been raised and needs somewhere to be waived.
 *
 * This answers a different question: "is this artefact IN that frame". A
 * nearest-fallback here would be a bug with a plausible face — a start event
 * floating just outside a pool would satisfy "this pool has a start event", and
 * a sequence flow from inside the pool to that floating task would read as
 * staying inside it. Membership has to mean membership, or the two families
 * built on it certify drawings that show the opposite of what they claim.
 *
 * The CENTRE, and the plot rather than the element box: the centre is where the
 * eye puts an artefact (the reading {@link ElementInZoneDef.measure} already
 * defaults to) and the plot is the region the frame draws in, so an artefact
 * lying on the pool's own title band is not counted as being in the pool. Same
 * resolution the audit uses to place an element, so a board never reads two
 * different answers to "which frame is this on".
 *
 * Ties go to the smaller id, never to the order a `Y.Map` was rebuilt in — the
 * invariant every attribution in this file holds, and it matters here for the
 * same reason: the answer decides which frame a persisted arbitration is
 * written on.
 */
function plotContaining(
  centre: Point,
  frames: readonly { instance: BackgroundInstance; plot: Bound }[]
): BackgroundInstance | null {
  let found: BackgroundInstance | null = null;
  for (const frame of frames) {
    if (!frame.plot.containsPoint(centre)) continue;
    if (found === null || frame.instance.id < found.id) found = frame.instance;
  }
  return found;
}

/**
 * Every instance of the rule's frame, each with its plot resolved once.
 *
 * A board carries units of frames and hundreds of subjects, so the margin
 * arithmetic is done per FRAME and never per subject.
 */
function framePlots(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[]
): { instance: BackgroundInstance; plot: Bound }[] {
  return backgroundsOf(rule, elements).map(instance => ({
    instance,
    plot: plotOf(rule.background, instance),
  }));
}

/**
 * Whether a rule whose whole question is asked ABOUT a frame forgot to name one
 * — and, if so, says so once.
 *
 * `backgroundsOf` answers `[]` both for "this rule names no frame role" and for
 * "this board carries no such frame", and the second is a legitimate silence
 * every family in this file honours: a sketch drawn before the frame is a
 * sketch. The first is a typo in the data, and left undistinguished it produces
 * a rule that never fires and never says why — the failure the missing-bound
 * warnings a few lines below exist to prevent, under a comment saying it is the
 * worst thing declarative data can do.
 *
 * The two are distinguishable statically, so they are distinguished here, before
 * a single element is walked.
 */
function missingFrameRole(rule: ValidationRule, family: string): boolean {
  if (rule.backgroundRole !== undefined) return false;
  warnOnce(
    `${family} rule "${rule.id}" names no frame role, and its whole question ` +
      `is asked about a frame — the rule is not evaluated.`
  );
  return true;
}

/**
 * Build the finding of `rule` against `elementIds`. One place, so every family
 * carries the rule's keys, its fallbacks and its background attribution the
 * same way.
 *
 * `words` is how a family with several ways of failing says WHICH one did: the
 * finding is still the rule's — same id, same severity, same arbitration — but
 * the sentence the user reads is the one that fits their mistake.
 */
function raise(
  rule: ValidationRule,
  elementIds: string[],
  backgroundId?: string,
  words: RuleMessage = rule
): Violation {
  return {
    ruleId: rule.id,
    elementIds,
    severity: rule.severity,
    messageKey: words.messageKey,
    ...(words.messageFallback !== undefined
      ? { messageFallback: words.messageFallback }
      : {}),
    ...(words.suggestionKey ? { suggestion: words.suggestionKey } : {}),
    ...(words.suggestionFallback !== undefined
      ? { suggestionFallback: words.suggestionFallback }
      : {}),
    ...(backgroundId !== undefined ? { backgroundId } : {}),
  };
}

/**
 * "Is this element on the framework's background?"
 *
 * An element carrying `rule.appliesTo` (or a specialisation of it) whose bounds
 * are not fully contained by any element carrying `rule.backgroundRole` is in
 * violation. BOTH sides are roles — the engine never reads a shape type.
 *
 * When the surface carries NO background with that role there is no map to be
 * outside of, so the rule yields nothing: a Wardley node dropped on a blank
 * canvas is a sketch, not an error — and so is a map authored before the role
 * existed.
 *
 * Cost: two linear passes, one `elementBound` per candidate. Backgrounds are
 * counted in units, so the per-element cost is constant in practice.
 */
function evaluateElementInBackground(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[],
  incremental?: IncrementalContext
): Violation[] {
  const subjectRole = rule.appliesTo;
  if (subjectRole === undefined) return [];

  const backgrounds = backgroundsOf(rule, elements);
  if (backgrounds.length === 0) return [];

  // Subjects filter here; the `backgrounds` index above stays whole.
  const judged = incremental?.subjects;
  const violations: Violation[] = [];
  for (const el of elements) {
    if (judged !== undefined && !judged.has(el.id)) continue;
    // Cheapest possible exit for a neutral element: no role, no evaluation.
    if (el.role === undefined) continue;
    if (!roleIsA(el.role, subjectRole, rule.roles)) continue;

    const bound = el.elementBound;
    // One pass, and it answers two questions at once: is this element on ANY
    // map (in which case there is nothing to report), and if not, which map is
    // it nearest to. The second answer is the finding's `backgroundId`, and it
    // has to be taken here — a board carries several maps, and by the time the
    // violation reaches the UI there is no way left to tell which one the user
    // was working on.
    let nearest: { id: string; bound: Bound } | null = null;
    let nearestDistance = Infinity;
    let framed = false;
    for (const background of backgrounds) {
      if (background.bound.contains(bound)) {
        framed = true;
        break;
      }
      const distance = gapSquared(background.bound, bound);
      // Strictly nearer wins; an exact tie is broken by the smaller id, never
      // by which background the surface happened to be walked in first.
      // `backgroundId` decides where a PERSISTED decision gets written and read
      // back, so it cannot depend on the iteration order of a Map rebuilt from
      // a Y.Map on every load and every merge.
      if (
        distance < nearestDistance ||
        (distance === nearestDistance &&
          nearest !== null &&
          background.id < nearest.id)
      ) {
        nearestDistance = distance;
        nearest = background;
      }
    }
    if (framed) continue;

    violations.push(raise(rule, [el.id], nearest?.id));
  }
  return violations;
}

/**
 * Squared width of the GAP between two bounds — zero when they touch or
 * overlap, otherwise the distance from edge to edge. Squared because it is only
 * ever compared against another one, so the square root would buy nothing and
 * cost a call per background per violating element.
 *
 * Edges, not centres. "Nearest centre" reads plausibly and is wrong as soon as
 * the maps differ in size: a component 20 units off the right edge of a large
 * map is 900 units from its centre, so a small map 60 units further away wins —
 * and the element gets attributed to a map it is nowhere near. Comparing gaps
 * gives the answer the eye gives, whatever the two maps measure.
 *
 * A background that CONTAINS the element never reaches this: containment exits
 * the loop first, and a framed element raises nothing at all.
 */
function gapSquared(background: Bound, bound: Bound): number {
  const dx = Math.max(background.x - bound.maxX, bound.x - background.maxX, 0);
  const dy = Math.max(background.y - bound.maxY, bound.y - background.maxY, 0);
  return dx * dx + dy * dy;
}

/**
 * A point in model space. Mutable rather than `readonly` only so it satisfies
 * the house `IVec` (`number[]`) the geometry helpers take; nothing writes to it.
 */
type Point = [number, number];

/**
 * How many points a CURVED segment is sampled into. A Wardley map is ~1600
 * units wide and the tightest tolerance any rule declares is 24, so 32 chords
 * put the sampling error two orders of magnitude below the thing being
 * measured. Paid only by an element that actually carries tangents.
 */
const CURVE_SAMPLES = 32;

/** A point on the cubic Bézier `p0 → p1` with control points `c0`, `c1`. */
function cubicAt(p0: Point, c0: Point, c1: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [
    a * p0[0] + b * c0[0] + c * c1[0] + d * p1[0],
    a * p0[1] + b * c0[1] + c * c1[1] + d * p1[1],
  ];
}

/** Anything but a rounding difference away from `p`. */
function departsFrom(candidate: unknown, p: Point): candidate is Point {
  return (
    isPoint(candidate) &&
    (Math.abs(candidate[0] - p[0]) > 1e-6 ||
      Math.abs(candidate[1] - p[1]) > 1e-6)
  );
}

/**
 * The POLYLINE a directional element exposes, in absolute model coordinates —
 * `null` for anything that is not one.
 *
 * Duck-typed on purpose. The engine must not import a connector model: it knows
 * roles and geometry, and "an element that runs from here to there" is
 * geometry. Two sources, in order:
 *
 * 1. `absolutePath` — the ROUTED path, which is what the user sees and what a
 *    right-angled connector actually traces;
 * 2. the free endpoints of an unattached edge, for an element the layout has
 *    not routed yet (a freshly pasted connector, a fixture in a unit test).
 *
 * An edge attached at both ends and never laid out has neither, and gets no
 * verdict at all — silence, not a guess.
 *
 * ## Curved edges
 *
 * A routed path is not always a polyline. A curved connector stores its whole
 * shape in TWO points carrying tangents (`absOut` on the first, `absIn` on the
 * second) — so reading the bare coordinates gives the CHORD, and a bar sitting
 * exactly on the drawn curve reads as 150 units off it. Wardley draws straight
 * connectors, but the connector toolbar lets the mode be changed, and a rule
 * that is confidently wrong about what the user can plainly see is worse than
 * one that says nothing.
 *
 * Detected by geometry, not by mode: a point whose tangent departs from itself
 * is a curve, whatever the element type calls it. The segment is then sampled
 * ({@link CURVE_SAMPLES}) so every downstream test — distance, intersection —
 * measures the drawn shape.
 */
function elementPath(el: unknown): Point[] | null {
  const edge = el as {
    absolutePath?: unknown;
    source?: { position?: unknown };
    target?: { position?: unknown };
  };

  const raw = edge.absolutePath;
  if (Array.isArray(raw) && raw.length >= 2) {
    const anchors: Point[] = [];
    for (const point of raw) {
      const x = (point as Record<number, unknown>)?.[0];
      const y = (point as Record<number, unknown>)?.[1];
      if (typeof x !== 'number' || typeof y !== 'number') return null;
      anchors.push([x, y]);
    }

    const points: Point[] = [anchors[0]];
    for (let i = 1; i < anchors.length; i++) {
      const from = anchors[i - 1];
      const to = anchors[i];
      const out = (raw[i - 1] as { absOut?: unknown })?.absOut;
      const into = (raw[i] as { absIn?: unknown })?.absIn;
      // Straight unless a tangent says otherwise — the common case, and the
      // one that must not pay for the other.
      if (!departsFrom(out, from) && !departsFrom(into, to)) {
        points.push(to);
        continue;
      }
      const c0 = isPoint(out) ? out : from;
      const c1 = isPoint(into) ? into : to;
      for (let s = 1; s <= CURVE_SAMPLES; s++) {
        points.push(cubicAt(from, c0, c1, to, s / CURVE_SAMPLES));
      }
    }
    return points;
  }

  const from = edge.source?.position;
  const to = edge.target?.position;
  if (isPoint(from) && isPoint(to)) return [from, to];
  return null;
}

function isPoint(value: unknown): value is Point {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === 'number' &&
    typeof value[1] === 'number'
  );
}

/**
 * Which way a directional element RUNS: the unit vector from where it starts to
 * where it ends.
 *
 * End to end, not segment by segment: an elbowed arrow wanders, but what it
 * says is where it came from and where it points. `null` for an element with no
 * path, or one whose ends coincide — a zero-length arrow means nothing and is
 * not a mistake worth a message.
 */
function elementDirection(el: unknown): Point | null {
  const path = elementPath(el);
  if (path === null) return null;
  const [sx, sy] = path[0];
  const [ex, ey] = path[path.length - 1];
  const dx = ex - sx;
  const dy = ey - sy;
  const length = Math.hypot(dx, dy);
  if (length === 0) return null;
  return [dx / length, dy / length];
}

/** Squared distance from `p` to the segment `a…b`. */
function pointSegmentDistanceSquared(p: Point, a: Point, b: Point): number {
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const lengthSquared = vx * vx + vy * vy;
  let t = 0;
  if (lengthSquared > 0) {
    t = ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / lengthSquared;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
  }
  const dx = p[0] - (a[0] + t * vx);
  const dy = p[1] - (a[1] + t * vy);
  return dx * dx + dy * dy;
}

/** Squared distance from `p` to the nearest point of the polyline `path`. */
function pointPathDistanceSquared(p: Point, path: readonly Point[]): number {
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    const d = pointSegmentDistanceSquared(p, path[i - 1], path[i]);
    if (d < best) best = d;
  }
  return best;
}

/** The centre of a bound, as a point. */
function centreOf(bound: Bound): Point {
  return [bound.x + bound.w / 2, bound.y + bound.h / 2];
}

/**
 * "Does this arrow run against the axis?"
 *
 * The subject's direction is confronted with the declared FORWARD sense of one
 * axis of the frame it sits on (PF5.15). The verdict is an angle and nothing
 * else: no shape type, no colour, no element type — an arrow is a subject
 * because it carries the role, and it is wrong because of where it points.
 *
 * A subject with no direction ({@link elementDirection}) and a frame that
 * declares no such axis both yield silence rather than a guess.
 *
 * Cost: one `elementBound` and one path read per subject, plus the frame
 * attribution. Constant per element — the frames are counted in units.
 */
function evaluateOrientationAgainstAxis(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[],
  incremental?: IncrementalContext
): Violation[] {
  const subjectRole = rule.appliesTo;
  const against = rule.against;
  const def = rule.background;
  if (subjectRole === undefined || against === undefined || def === undefined) {
    return [];
  }

  const axis = backgroundAxisFact(def, against.axis);
  if (axis === undefined) return [];

  const backgrounds = backgroundsOf(rule, elements);
  // No frame on the board, no sense to run against: a lone arrow is a sketch.
  if (backgrounds.length === 0) return [];

  // Beyond this angle from the axis' forward sense, the subject runs against
  // it. Perpendicular (90°) plus the declared dead zone.
  const limit = Math.cos(((90 + against.toleranceDeg) * Math.PI) / 180);

  // Subjects filter here; the `backgrounds` index above stays whole.
  const judged = incremental?.subjects;
  const violations: Violation[] = [];
  for (const el of elements) {
    if (judged !== undefined && !judged.has(el.id)) continue;
    if (el.role === undefined) continue;
    if (!roleIsA(el.role, subjectRole, rule.roles)) continue;

    const direction = elementDirection(el);
    if (direction === null) continue;

    const alignment =
      direction[0] * axis.forward[0] + direction[1] * axis.forward[1];
    if (alignment >= limit) continue;

    violations.push(
      raise(
        rule,
        [el.id],
        attributeBackground(el.elementBound, backgrounds)?.id
      )
    );
  }
  return violations;
}

/**
 * "Is this straddling what it is supposed to be straddling — and, if the rule
 * asks, posed on what it is supposed to be posed on?"
 *
 * The subject must STRADDLE one of the frame's declared transitions: its own
 * extent along `boundaryAxis` has to intersect the transition band
 * ({@link backgroundTransitionBands}), which is what "superimposed on the
 * dashed line" is as geometry (see {@link AttachmentDef.boundaryAxis}).
 *
 * A rule may ALSO name a carrier (PF5.16), and then the subject must sit within
 * `tolerance` of an element carrying that role — an edge, measured along its
 * path. That half is optional, and Wardley's W2 stopped declaring it on the PO
 * recette of 02/08/2026: a bar on a divider with no dependency under it is a
 * legitimate map, not a mistake.
 *
 * One finding, and it says which half failed. Two requirements are still a
 * single badge on a single symbol — two would be pedantry on a bar eight units
 * wide — but they are two different mistakes with two different gestures to fix
 * them, so the finding carries the words of the one that actually failed. When
 * BOTH fail it reports the carrier: a symbol attached to nothing has to find
 * something to be about before where it sits can mean anything.
 *
 * A rule that names a carrier stays silent while the board carries none: a map
 * with no dependency yet is a map being drawn, not a map with a misplaced
 * symbol.
 *
 * ## The boundary half asks nothing while the boundary is hidden
 *
 * The frontiers are read off the INSTANCE, not off the declaration alone
 * ({@link backgroundTransitionBands}): a framework that lets the user switch its
 * graduations off names the prop that shows them, and a frame with them off
 * yields no band, so every subject on it passes.
 *
 * Proportionality, and the PO's own wording (25/08/2026): a user who has hidden
 * the dashed columns is looking at a plain card, and telling them a bar is not
 * astride a line they cannot see is a finding they cannot act on — the gesture
 * it asks for would aim at nothing. Judge the drawing that is on the canvas,
 * not the one the declaration could have painted. The rule is not weakened, it
 * is scoped: turn the columns back on and every verdict comes back, on the same
 * bars, in the same places.
 */
function evaluateAttachment(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[]
): Violation[] {
  const subjectRole = rule.appliesTo;
  const attachment = rule.attachment;
  if (subjectRole === undefined || attachment === undefined) return [];

  const carrierRole = attachment.carrierRole;
  // A carrier is something with a PATH. Declaring anything else here produces a
  // rule that can never fire; say so once instead of shrugging.
  const carrierKind =
    carrierRole === undefined ? undefined : rule.roles[carrierRole]?.kind;
  if (carrierKind !== undefined && carrierKind !== 'edge') {
    warnOnce(
      `attachment rule "${rule.id}" names a "${carrierKind}" role ` +
        `("${carrierRole}") as its carrier — only an "edge" role ` +
        `has a path, and "posed on" is a distance to one, so this rule can ` +
        `never fire.`
    );
    return [];
  }

  const carriers: Point[][] = [];
  const subjects: GfxPrimitiveElementModel[] = [];
  for (const el of elements) {
    if (el.role === undefined) continue;
    if (
      carrierRole !== undefined &&
      roleIsA(el.role, carrierRole, rule.roles)
    ) {
      const path = elementPath(el);
      if (path !== null) carriers.push(path);
    } else if (roleIsA(el.role, subjectRole, rule.roles)) {
      subjects.push(el);
    }
  }
  if (subjects.length === 0) return [];
  if (carrierRole !== undefined && carriers.length === 0) return [];

  const backgrounds = backgroundsOf(rule, elements);
  const tolerance = attachment.tolerance ?? 0;
  const toleranceSquared = tolerance * tolerance;
  // The transition test needs a frame to read the bands off, so a rule asking
  // for one on a board with no frame simply does not ask.
  const def = rule.background;
  let axis =
    attachment.boundaryAxis !== undefined && def !== undefined
      ? backgroundAxisFact(def, attachment.boundaryAxis)
      : undefined;
  if (axis !== undefined && def?.transitionBandWidth === undefined) {
    // A width the frame never declared is not a width the engine may invent:
    // guessing one would indict every subject on the board over a number
    // nobody wrote down.
    warnOnce(
      `attachment rule "${rule.id}" asks for the "${attachment.boundaryAxis}" ` +
        `transitions, but its background declares no "transitionBandWidth" — ` +
        `the boundary half of this rule is not evaluated.`
    );
    axis = undefined;
  }
  // Bands are a function of the frame's bounds, and a board carries units of
  // frames against hundreds of subjects: read once per frame, not per bar.
  const bandsOf = new Map<string, BackgroundTransitionBand[]>();

  const violations: Violation[] = [];
  for (const el of subjects) {
    const bound = el.elementBound;
    const centre = centreOf(bound);

    let carried = carrierRole === undefined;
    for (const path of carriers) {
      if (pointPathDistanceSquared(centre, path) <= toleranceSquared) {
        carried = true;
        break;
      }
    }

    const frame = attributeBackground(bound, backgrounds);
    let inBand = true;
    // The frontier the subject missed: the nearest one, which is the one the
    // user was aiming at and the only one a suggestion can point back to.
    let missed: BackgroundTransitionBand | undefined;
    if (carried && axis !== undefined && frame !== null && def) {
      let bands = bandsOf.get(frame.id);
      if (bands === undefined) {
        // `frame.props` is what makes the bands the ones the user can SEE: a
        // frame whose graduations are switched off yields none, and the
        // "no transition at all" branch below turns that into silence.
        const all = backgroundTransitionBands(def, frame.bound, frame.props);
        // A transition ACROSS a horizontal axis is a vertical band, i.e. an `x`.
        bands = axis.orientation === 'horizontal' ? all.x : all.y;
        bandsOf.set(frame.id, bands);
      }
      // The subject's own EXTENT across the axis, not a point inside it: the
      // question is whether the frontier passes THROUGH the subject, and a
      // centre cannot answer it for anything wider than a hair.
      const horizontal = axis.orientation === 'horizontal';
      const from = horizontal ? bound.x : bound.y;
      const to = horizontal ? bound.maxX : bound.maxY;
      const value = horizontal ? centre[0] : centre[1];
      inBand = false;
      let nearest = Infinity;
      for (const band of bands) {
        // Two intervals overlapping: the subject covers the frontier, or the
        // frame's declared band covers the subject.
        if (from <= band.max && to >= band.min) {
          inBand = true;
          break;
        }
        const away = Math.abs(value - band.at);
        if (away < nearest) {
          nearest = away;
          missed = band;
        }
      }
      // A frame with no transition at all asks nothing of the subject — and
      // since the bands are read through the instance, "none" covers both a
      // frame that declares no frontier and one whose frontiers the user has
      // hidden.
      if (bands.length === 0) inBand = true;
    }

    if (carried && inBand) continue;
    // The words of the half that failed. Carrier first when a rule declares
    // one: it is the more actionable of the two, and the only one that makes
    // the other mean anything. A boundary-only rule has `carried` true and no
    // `offBoundary`, so it says its own sentence — the only one it has.
    const violation = raise(
      rule,
      [el.id],
      frame?.id,
      carried ? attachment.offBoundary : rule
    );
    if (carried && missed !== undefined) violation.boundaryId = missed.id;
    violations.push(violation);
  }
  return violations;
}

/** One participant of a `no-overlap` pass, with its geometry read once. */
interface OverlapSubject {
  id: string;
  /** Bounds, narrowed to the ink for a `text` role — see {@link textInkBound}. */
  bound: Bound;
  /** Non-null for an `edge` role: the polyline it is measured along. */
  path: Point[] | null;
  /** Which of the rule's declared role slots this element fills. */
  slots: boolean[];
}

/**
 * How much shared extent counts as an overlap rather than a shared edge.
 *
 * Two boxes that TOUCH — a label ending exactly where a node begins — share no
 * area and are perfectly readable, which is precisely what alignment and snap
 * produce all day. The house `Bound.isOverlapWithBound` answers `true` for them
 * (it compares against `+EPSILON`, so equality passes), so this asks for real
 * shared extent instead. Small enough that a pixel of genuine overlap still
 * counts, large enough that float noise on a snapped edge does not.
 */
const OVERLAP_EPSILON = 1e-6;

/** Do these two bounds share AREA, as opposed to an edge? */
function boundsOverlap(a: Bound, b: Bound): boolean {
  return (
    b.maxX - a.minX > OVERLAP_EPSILON &&
    a.maxX - b.minX > OVERLAP_EPSILON &&
    b.maxY - a.minY > OVERLAP_EPSILON &&
    a.maxY - b.minY > OVERLAP_EPSILON
  );
}

/**
 * Do these two subjects actually collide, given each one's geometry?
 *
 * ## Known limit: a ROTATED node is measured by its bounding box
 *
 * `elementBound` is the axis-aligned box of a rotated element, so a 120×26
 * label at 45° presents as roughly 103×103 — the same inflation this family
 * refuses to accept for an edge, where the fix was to measure along the path.
 * A rotated NODE has no equivalent cheap answer: it needs an oriented box and a
 * separating-axis test on both sides of every pair, in the inner loop of the
 * only super-linear family here.
 *
 * Deliberately not built, and deliberately written down. Rotating a Wardley
 * node is not a gesture the framework has; the day a framework rotates its
 * artefacts is the day this is worth the inner loop, and {@link OverlapSubject}
 * is where the oriented box would go. Until then the failure mode is a
 * false POSITIVE on a rotated pair — a warning too many, never a miss — which
 * is the right way round for a readability rule that is only ever a warning.
 * A test pins the behaviour so a change to it cannot be silent.
 *
 * A rotated `text` role holds the same line, and has to be MADE to: narrowing
 * a rotated box to the band an unrotated renderer would draw in is how a miss
 * gets built (at 180° the words are at the other end of it). So
 * {@link textInkBound} hands a rotated element its whole box back.
 */
function subjectsCollide(
  a: OverlapSubject,
  b: OverlapSubject,
  minPenetration: number
): boolean {
  // Bounding boxes first: on a dense map almost every pair dies here, and this
  // is the test the O(n²) sweep is really made of.
  if (!boundsOverlap(a.bound, b.bound)) return false;
  if (a.path === null && b.path === null) {
    return (
      minPenetration <= 0 ||
      boundsPenetration(a.bound, b.bound) > minPenetration
    );
  }
  // Two paths: zero-width lines, so there is no depth to measure and a declared
  // crossing is reported as it always was.
  if (a.path !== null && b.path !== null) return pathsCross(a.path, b.path);

  const path = (a.path ?? b.path) as Point[];
  const bound = a.path === null ? a.bound : b.bound;
  if (!pathHitsBound(path, bound)) return false;
  return minPenetration <= 0 || pathPenetration(path, bound) > minPenetration;
}

/**
 * How far two overlapping boxes reach INTO each other: the smaller of the two
 * axis overlaps, which is the distance one of them would have to move to come
 * free. Corner-grazing gives a small number on both axes; a name written across
 * a node gives the height of the letters.
 */
function boundsPenetration(a: Bound, b: Bound): number {
  return Math.min(
    Math.min(a.maxX - b.minX, b.maxX - a.minX),
    Math.min(a.maxY - b.minY, b.maxY - a.minY)
  );
}

/**
 * The deepest any point of `path` gets under an edge of `bound` — 0 when the
 * path only touches it, negative when it misses entirely.
 *
 * "Depth" is the distance to the NEAREST edge, so a link crossing a label
 * lengthwise through the middle scores half the line height, and one clipping a
 * corner scores almost nothing. Exact, not sampled: that distance is the
 * minimum of four linear functions of the position along the segment, hence
 * concave, so its maximum is attained either at an end of the segment or where
 * two of the four swap places — at most eight candidates, all of them tested.
 *
 * Only ever reached by a pair that already collides, i.e. off the hot path of
 * the sweep.
 */
function pathPenetration(path: readonly Point[], bound: Bound): number {
  const edges = (p: Point) => [
    p[0] - bound.minX,
    bound.maxX - p[0],
    p[1] - bound.minY,
    bound.maxY - p[1],
  ];
  const depthAt = (from: number[], to: number[], t: number) => {
    let depth = Infinity;
    for (let k = 0; k < 4; k++) {
      depth = Math.min(depth, from[k] + t * (to[k] - from[k]));
    }
    return depth;
  };

  let deepest = -Infinity;
  for (let i = 1; i < path.length; i++) {
    const from = edges(path[i - 1]);
    const to = edges(path[i]);
    deepest = Math.max(deepest, depthAt(from, to, 0), depthAt(from, to, 1));
    for (let m = 0; m < 4; m++) {
      for (let n = m + 1; n < 4; n++) {
        const slope = to[m] - from[m] - (to[n] - from[n]);
        if (slope === 0) continue;
        const t = (from[n] - from[m]) / slope;
        if (t <= 0 || t >= 1) continue;
        deepest = Math.max(deepest, depthAt(from, to, t));
      }
    }
  }
  return deepest;
}

/**
 * Advance width of one character, as a fraction of the font size, by CLASS.
 *
 * The engine measures no text: a canvas in the evaluation path would cost a
 * `measureText` per label per pass, and would make the verdict depend on which
 * fonts a host happens to have loaded — the same map would validate differently
 * in a headless report and in a browser. So the width is DECLARED, and read off
 * this table.
 *
 * ## Why a table and not one mean advance
 *
 * A single ratio was the first answer and it was wrong in the direction that
 * matters. Letters differ by a factor of FOUR — `i` is 0.24 em and `W` is 0.9 —
 * so an average tuned on `Customer` reads `utility` half as wide again as it is
 * drawn, and a link 15 units past the last letter of a lowercase name lands
 * inside the ghost. That is the very false positive this geometry exists to
 * remove, and it survived the first version for every narrow-lettered name.
 *
 * Five classes, still constant per character, still no canvas, still the same
 * answer on every host:
 *
 * | class | em | characters |
 * | --- | --- | --- |
 * | thin | 0.26 | `i l I j` and the punctuation, brackets and the SPACE |
 * | narrow | 0.35 | `f t r " *` |
 * | wide | 0.85 | `m w M W @ %` |
 * | capital | 0.62 | `A`–`Z`, the rest of them |
 * | full-width | 1.00 | anything from U+2E80 up: CJK, kana, hangul |
 * | nothing | 0.00 | combining marks, zero-width joiners, variation selectors |
 * | default | 0.53 | everything else, lowercase and digits |
 *
 * ## The precision, measured rather than claimed
 *
 * Against the real renderer at Inter 18, over the 28-name bench in
 * `integration-test/.../wardley-validation.spec.ts` — which prints every line
 * and fails outside ±15 % on ANY of them:
 *
 * | name | drawn | declared |
 * | --- | --- | --- |
 * | `utility` | 46.4 | 45.7 (−1 %) |
 * | `little` | 36.6 | 36.2 (−1 %) |
 * | `ERP` | 33.7 | 33.5 (−1 %) |
 * | `Customer` | 83.2 | 77.2 (−7 %) |
 * | `Payment gateway` | 152.0 | 144.9 (−5 %) |
 * | `Cloud` | 49.7 | 44.5 (**−11 %**, the worst of the 28) |
 * | `WWWWWWWWWW` | 170.8 | 153.0 (−10 %) |
 * | `付款` | 36.0 | 36.0 (0 %) |
 *
 * **Never wide, on any of the 28** — which is the property that matters: an
 * over-estimate is a ghost past the last letter, and a link crossing it is
 * precisely the false positive this geometry exists to remove. What is left is
 * a few units of silence at the end of a name, on the scale
 * {@link ValidationRule.minPenetration} is calibrated on.
 *
 * (The drawn figure itself moves by a few percent with the web font's loading
 * state — the other half of why the engine does not try to measure exactly.)
 */
const TEXT_ADVANCE = /* @__PURE__ */ (() => {
  const table: Record<string, number> = Object.create(null);
  for (const char of " .,:;!|'`()[]{}/\\-ilIj") table[char] = 0.26;
  for (const char of 'ftr"*') table[char] = 0.35;
  for (const char of 'mwMW@%') table[char] = 0.85;
  return table;
})();

/** Width of one character, in em. See {@link TEXT_ADVANCE}. */
function charAdvance(char: string): number {
  const declared = TEXT_ADVANCE[char];
  if (declared !== undefined) return declared;
  const code = char.codePointAt(0) ?? 0;
  // Code points that draw nothing OF THEIR OWN, and so advance nothing: a
  // combining mark sits on the letter before it, a zero-width space or joiner
  // is not there at all, and a variation selector only says how to draw its
  // neighbour. Billed at full price they turn "élément" pasted from a Mac
  // (decomposed: nine code points, seven glyphs) into a fifth of a name's worth
  // of white paper — a false positive, which is the one thing this must not
  // manufacture. Before the full-width test, since U+FE0F is above it.
  if (
    (code >= 0x0300 && code <= 0x036f) ||
    (code >= 0x200b && code <= 0x200d) ||
    code === 0xfe0f
  ) {
    return 0;
  }
  // Full-width scripts, where one character IS one em.
  if (code >= 0x2e80) return 1;
  // The rest of the capitals: wider than lowercase, narrower than `M`.
  if (code >= 65 && code <= 90) return 0.62;
  return 0.53;
}

/** Width of one line of text, in model units. */
function lineWidth(line: string, fontSize: number): number {
  let em = 0;
  for (const char of line) em += charAdvance(char);
  return em * fontSize;
}

/**
 * The box the TEXT of an element actually occupies, inside the box the element
 * was created with.
 *
 * A text element is created at a width that says nothing about its content — a
 * Wardley label is 120 to 200 units wide whether it reads "ERP" or "Customer
 * relationship management" — so its box carries empty margin on the side its
 * `textAlign` runs away from. Measuring that box makes the rule report things
 * the user cannot see, which is exactly the report they stop believing.
 *
 * Narrowed on the horizontal only, and never widened: the height stored on the
 * element IS the rendered block (the editor writes `lineHeight × lines` back on
 * every edit), and the renderer lays the lines out from the TOP of the box.
 * An element exposing no text is left exactly as it was, so a fixture or a
 * host element that carries none is measured by its box as before; one whose
 * text reads EMPTY gets a width of zero, and {@link evaluateNoOverlap} drops it
 * from the pass entirely — it draws nothing, so it collides with nothing.
 *
 * ## A ROTATED text is measured by its whole box
 *
 * `elementBound` is the axis-aligned box of a rotated element, and this cuts a
 * band out of it where an UNROTATED renderer would put the ink. At 180° the
 * words are at the other end of the box, so the band would be white paper and
 * the letters outside it: a MISS, not a warning too many. A rotated text
 * therefore keeps its whole box — over-reporting, which is the failure mode the
 * family already accepts for a rotated node, and the one a readability warning
 * can afford.
 */
function textInkBound(el: unknown, bound: Bound): Bound {
  const text = el as {
    text?: unknown;
    fontSize?: unknown;
    textAlign?: unknown;
    rotate?: unknown;
  };
  if (typeof text.fontSize !== 'number' || text.text == null) return bound;
  if (typeof text.rotate === 'number' && text.rotate !== 0) return bound;

  let longest = 0;
  // NFC first: the same name typed here and pasted from a Mac can arrive as the
  // same glyphs in a different number of code points, and a width that depends
  // on which one would be a rule that answers differently on identical text.
  for (const line of String(text.text).normalize('NFC').split('\n')) {
    longest = Math.max(longest, lineWidth(line, text.fontSize));
  }

  const w = Math.min(bound.w, longest);
  const x =
    text.textAlign === 'center'
      ? bound.x + (bound.w - w) / 2
      : text.textAlign === 'right'
        ? bound.maxX - w
        : bound.x;
  return new Bound(x, bound.y, w, bound.h);
}

function pathHitsBound(path: readonly Point[], bound: Bound): boolean {
  for (let i = 1; i < path.length; i++) {
    if (bound.containsPoint(path[i - 1]) || bound.containsPoint(path[i])) {
      return true;
    }
    if (bound.intersectLine(path[i - 1], path[i]) !== null) return true;
  }
  return false;
}

function pathsCross(a: readonly Point[], b: readonly Point[]): boolean {
  for (let i = 1; i < a.length; i++) {
    for (let j = 1; j < b.length; j++) {
      if (lineIntersects(a[i - 1], a[i], b[j - 1], b[j])) return true;
    }
  }
  return false;
}

/**
 * "Do these two things sit on top of each other?" (PF5.13)
 *
 * The first family that is not element-local: it evaluates PAIRS, so a finding
 * names two elements and neither of them alone is at fault. Which pairs is
 * declared data — `[label, node]`, `[label, link]` — and the geometry each side
 * is measured with follows the role's own `kind`, so an edge is measured along
 * its path and never by the bounding box of its diagonal.
 *
 * ## Cost, and the dirty set
 *
 * The full pass is a SWEEP-AND-PRUNE over the PARTICIPANTS — the elements
 * carrying one of the declared roles, never the whole surface. Sorted by left
 * edge, each subject is tested only against the ones that begin before it ends,
 * so what used to be p²/2 rectangle tests is now p log p plus the couples that
 * actually share an x band. That is what the bench measures on the reference
 * map, and it fits with room to spare.
 *
 * With an {@link IncrementalContext} it is O(|dirty| × p): findings that name
 * only untouched elements are carried over from the previous evaluation, and
 * only the couples involving something that MOVED are re-tested. A drag on a
 * dense map is one element against the participants, not the whole grid against
 * itself.
 */
function evaluateNoOverlap(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[],
  incremental?: IncrementalContext
): Violation[] {
  const pairs = rule.overlap;
  if (pairs === undefined || pairs.length === 0) return [];

  // The distinct roles the pairs mention, and the pairs re-expressed as index
  // couples into that list — so the inner loop compares booleans, not strings.
  const slots: RoleId[] = [];
  const couples: [number, number][] = [];
  for (const [a, b] of pairs) {
    const ia = slots.indexOf(a) >= 0 ? slots.indexOf(a) : slots.push(a) - 1;
    const ib = slots.indexOf(b) >= 0 ? slots.indexOf(b) : slots.push(b) - 1;
    couples.push([ia, ib]);
  }

  const subjects: OverlapSubject[] = [];
  for (const el of elements) {
    // Neutral element: never a participant, whatever it sits on.
    if (el.role === undefined) continue;
    let matched = false;
    const filled = slots.map(slot => {
      const isA = roleIsA(el.role, slot, rule.roles);
      matched ||= isA;
      return isA;
    });
    if (!matched) continue;
    const kind = rule.roles[el.role]?.kind;
    // A `text` role is measured by the ink of its text, not by the box it was
    // created at; everything else by its bounds.
    const bound =
      kind === 'text' ? textInkBound(el, el.elementBound) : el.elementBound;
    // A text emptied of its words draws NOTHING, and a zero-width box is still
    // a vertical line that a wider box can be said to contain. Out of the pass:
    // it cannot make anything unreadable. Only a TEXT — a perfectly vertical
    // connector has a flat box too, and is measured along its path.
    if (kind === 'text' && bound.w === 0) continue;
    subjects.push({
      id: el.id,
      bound,
      // An `edge` role is measured along its path.
      path: kind === 'edge' ? elementPath(el) : null,
      slots: filled,
    });
  }
  if (subjects.length < 2) return [];

  const backgrounds = backgroundsOf(rule, elements);
  const declared = (a: OverlapSubject, b: OverlapSubject) =>
    couples.some(
      ([i, j]) => (a.slots[i] && b.slots[j]) || (a.slots[j] && b.slots[i])
    );

  const minPenetration = rule.minPenetration ?? 0;
  const found: Violation[] = [];
  const test = (a: OverlapSubject, b: OverlapSubject) => {
    if (!declared(a, b) || !subjectsCollide(a, b, minPenetration)) return;
    // Sorted, so the same collision reads the same way every time — and the
    // frame is read off the SAME half whichever end the pair was reached from,
    // or a full pass and an incremental one could attribute one collision to
    // two different maps.
    const [first, second] = a.id < b.id ? [a, b] : [b, a];
    found.push(
      raise(
        rule,
        [first.id, second.id],
        attributeBackground(first.bound, backgrounds)?.id
      )
    );
  };

  /**
   * The full pass: sweep-and-prune on x, not every couple.
   *
   * Sorted by left edge, a subject only has to be tested against the ones whose
   * left edge is still inside its own right edge — past that, every remaining
   * subject starts further right than this one ends, and the list is sorted, so
   * the walk stops rather than skips.
   *
   * The prune is exactly conservative, and not by geometric luck:
   * {@link subjectsCollide} opens with `boundsOverlap`, which needs
   * `a.maxX - b.minX > OVERLAP_EPSILON`. A pair the walk stops at has
   * `b.minX > a.maxX`, i.e. that difference NEGATIVE — a pair the naive sweep
   * also answered `false` for, whatever geometry it carried. So an `edge`
   * subject whose bound did not enclose its path would already be missed by the
   * naive sweep for the same reason, and the prune cannot lose a crossing the
   * old code found. (In production it does enclose it: a connector's `xywh` IS
   * the bounding box of its path — `updatePath` in the connector manager — so
   * nothing is lost either way.) The stop is `>` rather than `>=` so a
   * zero-width box sitting exactly on another's right edge is still handed to
   * `subjectsCollide`, which is the half that owns the touching-versus-
   * overlapping question.
   *
   * Inside the band, the y gate is the same two comparisons `boundsOverlap`
   * would make, on the same `Bound` fields, with the same epsilon and the same
   * strict `>` — written out so the ~91 % of surviving couples that miss on y
   * die before `declared` builds its closures. A pair it skips is a pair
   * `subjectsCollide` returns `false` for on its first line.
   *
   * ponytail: one SORTED axis only — y is a filter inside the band, not an
   * index. The remaining super-linear term is the DENSITY of subjects sharing
   * an x band: a board where every subject spans the full width still walks
   * p²/2 couples, and nothing here notices. It walks them at two subtractions
   * each now rather than at a `declared` closure, which is a constant and not a
   * class. The upgrade path when a real board does that is to make y an index
   * too (sort on it as well and intersect the two candidate sets) or a uniform
   * grid keyed on the bound; both cost memory per pass, which is why neither is
   * here yet.
   */
  const sweep = () => {
    const order = subjects.map((_, index) => index);
    order.sort((a, b) => subjects[a].bound.x - subjects[b].bound.x);
    for (let i = 0; i < order.length; i++) {
      const a = subjects[order[i]];
      const reach = a.bound.maxX;
      const aMinY = a.bound.y;
      const aMaxY = a.bound.y + a.bound.h;
      for (let j = i + 1; j < order.length; j++) {
        const b = subjects[order[j]];
        if (b.bound.x > reach) break;
        // the cheap axis first; `declared` allocates and runs after
        const bMinY = b.bound.y;
        if (
          bMinY + b.bound.h - aMinY <= OVERLAP_EPSILON ||
          aMaxY - bMinY <= OVERLAP_EPSILON
        )
          continue;
        test(a, b);
      }
    }
    // Findings come out in x order now rather than in document order. Nothing
    // reads them ordered — every consumer and every spec keys or sorts them —
    // but a pass whose output depends on how its input happened to be sorted is
    // a bad thing to leave lying around, so one line pins it. The ids of a pair
    // are already sorted against each other by `test`.
    found.sort((x, y) =>
      x.elementIds[0] !== y.elementIds[0]
        ? x.elementIds[0] < y.elementIds[0]
          ? -1
          : 1
        : x.elementIds[1] < y.elementIds[1]
          ? -1
          : 1
    );
    return found;
  };
  if (incremental === undefined) return sweep();

  const { dirty } = incremental;

  /**
   * Anything that IS or WAS a frame sends the whole surface back through the
   * sweep.
   *
   * A frame is not a participant, so no pair-wise re-test ever reaches the
   * findings attributed to it — and moving, resizing or DELETING one changes
   * every one of those attributions, which is what decides the map-wide
   * arbitration and the profile in force. Deletion is the case that made this
   * necessary and the one a "is a current background dirty" test cannot see:
   * once the map is gone `backgrounds` is empty, nothing looks dirty, and the
   * findings measured against it would vanish from a live board.
   */
  const frameTouched =
    backgrounds.some(background => dirty.has(background.id)) ||
    incremental.previous.some(
      violation =>
        violation.backgroundId !== undefined &&
        dirty.has(violation.backgroundId)
    );
  if (frameTouched) return sweep();

  /**
   * ...and so does a change big enough that the shortcut is no longer one.
   *
   * The dirty path costs `dirtyParticipants × p`; the sweep costs `p²/2` at
   * worst and much less than that since it prunes on x. Past the crossover the
   * "optimisation" is several times the price of the thing it replaces —
   * measured at 8× and OUT of the 16 ms budget for a lasso drag over a third of
   * a 500-element map, against 2.2 ms for the sweep it was avoiding. One
   * comparison buys back the worst case entirely, and the pruned sweep only
   * makes the comparison more conservative: the branch it falls back to is
   * cheaper than the one this half of the ratio was calibrated against, never
   * dearer. The dirty loop itself is left NAIVE on purpose — it is the
   * independent oracle the fuzz in `validation-incremental.unit.spec.ts`
   * compares the pruned sweep against.
   */
  let dirtyParticipants = 0;
  const isDirty = subjects.map(subject => {
    const changed = dirty.has(subject.id);
    if (changed) dirtyParticipants++;
    return changed;
  });
  if (dirtyParticipants * 2 >= subjects.length) return sweep();

  // Only the couples involving something that changed. Everything else keeps
  // the verdict it already had.
  for (let i = 0; i < subjects.length; i++) {
    if (!isDirty[i]) continue;
    for (let j = 0; j < subjects.length; j++) {
      if (j === i) continue;
      // A dirty–dirty couple is reachable from both ends and must be tested
      // once. The earlier index already tested it against everything, so only
      // look forward — no per-couple key, and nothing allocated in the loop
      // that is the whole cost of this path.
      if (j < i && isDirty[j]) continue;
      test(subjects[i], subjects[j]);
    }
  }

  const alive = new Set(subjects.map(subject => subject.id));
  // The `backgroundId` is deliberately NOT filtered on here: a pair-wise
  // finding depends on its frame only for ATTRIBUTION, and any change to that
  // frame already took the whole surface through the sweep above. Dropping
  // findings on it as well is how a live overlap disappeared when its map was
  // deleted.
  const carried = incremental.previous.filter(
    violation =>
      violation.ruleId === rule.id &&
      violation.elementIds.every(id => !dirty.has(id) && alive.has(id))
  );
  return [...carried, ...found];
}

/**
 * The tone families a colour can fall into — the granularity a colour CONVENTION
 * is actually written at ("the landscape is grey, red is what changes"), and
 * deliberately not finer. A framework's palette entry and a user's colour are
 * both reduced to one of these before they are compared.
 */
export type ColourTone =
  | 'grey'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'teal'
  | 'blue'
  | 'purple'
  | 'magenta';

/**
 * Hue windows, in degrees, in ascending order. The last one wraps back onto
 * red, which is why the table is read as "first upper bound above the hue".
 */
const TONE_HUES: readonly (readonly [number, ColourTone])[] = [
  [15, 'red'],
  [45, 'orange'],
  [70, 'yellow'],
  [160, 'green'],
  [200, 'teal'],
  [260, 'blue'],
  [300, 'purple'],
  [345, 'magenta'],
  [360, 'red'],
];

/**
 * Tone words, longest first so a substring can never win over the name that
 * contains it. This is how a THEME TOKEN is classified — `--affine-palette-shape-red`
 * carries its own answer in its name, and reading it is the only way to classify
 * a variable the engine has no stylesheet to resolve.
 */
const TONE_WORDS: readonly (readonly [string, ColourTone])[] = [
  ['magenta', 'magenta'],
  ['purple', 'purple'],
  ['orange', 'orange'],
  ['yellow', 'yellow'],
  ['green', 'green'],
  ['white', 'grey'],
  ['black', 'grey'],
  ['blue', 'blue'],
  ['teal', 'teal'],
  ['grey', 'grey'],
  ['gray', 'grey'],
  ['red', 'red'],
];

/** Below this saturation a colour reads as a grey whatever its hue says. */
const GREY_SATURATION = 0.15;

/** Below this alpha nothing is on screen, so there is nothing to judge. */
const INVISIBLE_ALPHA = 0.08;

/** `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa` → `[r, g, b, a]` in 0..1. */
function parseHex(value: string): [number, number, number, number] | null {
  const hex = value.slice(1);
  const short = hex.length === 3 || hex.length === 4;
  if (!short && hex.length !== 6 && hex.length !== 8) return null;

  const size = short ? 1 : 2;
  const channels: number[] = [];
  for (let i = 0; i < hex.length; i += size) {
    const chunk = hex.slice(i, i + size);
    const parsed = Number.parseInt(short ? chunk + chunk : chunk, 16);
    if (Number.isNaN(parsed)) return null;
    channels.push(parsed / 255);
  }
  return [channels[0], channels[1], channels[2], channels[3] ?? 1];
}

/**
 * Which tone family a colour belongs to, or `undefined` when the engine cannot
 * honestly say.
 *
 * Two readings, in order: the NUMBER when the colour is a hex the process can
 * actually see, and the NAME when it is a theme token it cannot. Anything else —
 * `transparent`, a gradient, an `rgb()` triple, a variable with no tone in its
 * name — is unclassifiable, and unclassifiable means silence: a convention rule
 * that guessed would indict a user over a colour nobody here can see.
 */
export function toneOf(value: string | undefined): ColourTone | undefined {
  if (!value) return undefined;
  const raw = value.trim().toLowerCase();
  if (raw === '' || raw === 'transparent') return undefined;

  if (raw.startsWith('#')) {
    const rgba = parseHex(raw);
    if (rgba === null) return undefined;
    const [r, g, b, a] = rgba;
    if (a < INVISIBLE_ALPHA) return undefined;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const lightness = (max + min) / 2;
    const span = max - min;
    // Saturation of the HSL model, and the two ends of the lightness scale
    // where hue stops meaning anything at all.
    const saturation =
      span === 0 ? 0 : span / (1 - Math.abs(2 * lightness - 1));
    if (saturation < GREY_SATURATION || lightness < 0.06 || lightness > 0.96) {
      return 'grey';
    }

    let hue: number;
    if (max === r) hue = ((g - b) / span) % 6;
    else if (max === g) hue = (b - r) / span + 2;
    else hue = (r - g) / span + 4;
    hue = (hue * 60 + 360) % 360;

    for (const [limit, tone] of TONE_HUES) if (hue < limit) return tone;
    return 'red';
  }

  for (const [word, tone] of TONE_WORDS) if (raw.includes(word)) return tone;
  return undefined;
}

/**
 * The colour-bearing props the engine reads, duck-typed.
 *
 * Duck-typed for the same reason {@link elementPath} is: the engine must not
 * import a shape model, a text model or a connector model to answer a question
 * that is about pixels. An element that carries none of these has no colour to
 * be judged on and is skipped on the cheapest possible test.
 */
const COLOUR_PROPS = ['fillColor', 'strokeColor', 'color'] as const;

/**
 * Every string a `Color` value can present. A theme PAIR (`{ light, dark }`)
 * yields both members: they are one decision seen under two themes, and the
 * caller treats them as alternatives rather than as two separate colours.
 */
function colourStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (value === null || typeof value !== 'object') return [];
  const out: string[] = [];
  for (const key of ['normal', 'light', 'dark']) {
    const member = (value as Record<string, unknown>)[key];
    if (typeof member === 'string') out.push(member);
  }
  return out;
}

/**
 * Whether this element is drawn in a tone the convention does not sanction.
 *
 * Per PROP, not per string: a `{ light, dark }` pair is ONE colour, so it
 * offends only when neither of its two members lands on a sanctioned tone. A
 * prop whose colour cannot be classified is skipped, and an element whose props
 * are all unclassifiable is never indicted.
 *
 * An unfilled shape's `fillColor` is deliberately ignored: it is stored, it is
 * not painted, and a rule about what the map LOOKS like has no business reading
 * a colour that is not on screen.
 */
function departsFromTones(
  el: GfxPrimitiveElementModel,
  allowed: ReadonlySet<ColourTone>
): boolean {
  const record = el as unknown as Record<string, unknown>;
  const filled = record['filled'];

  for (const prop of COLOUR_PROPS) {
    if (prop === 'fillColor' && filled === false) continue;

    let classified = false;
    let sanctioned = false;
    for (const raw of colourStrings(record[prop])) {
      const tone = toneOf(raw);
      if (tone === undefined) continue;
      classified = true;
      if (allowed.has(tone)) {
        sanctioned = true;
        break;
      }
    }
    if (classified && !sanctioned) return true;
  }
  return false;
}

/**
 * "Is this drawn in one of the tones the frame sanctions for it?" (PF13.8 / Q5)
 *
 * The sanctioned tones come from the FRAME's own palette, resolved through the
 * `@name` indirection every background label already uses — so the rule restates
 * no colour the background owns, and a host restyling the frame restyles the
 * convention with it. See {@link ToneConventionDef}.
 *
 * A rule whose named entries resolve to nothing classifiable warns once and
 * evaluates nothing: a convention with no reference colour is not a convention,
 * and indicting the whole board over a broken declaration is the one outcome
 * worse than silence.
 */
function evaluateToneConvention(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[],
  incremental?: IncrementalContext
): Violation[] {
  const subjectRole = rule.appliesTo;
  const tone = rule.tone;
  const def = rule.background;
  if (subjectRole === undefined || tone === undefined || def === undefined) {
    return [];
  }

  const palette = def.chrome?.palette;
  const allowed = new Set<ColourTone>();
  for (const name of tone.palette) {
    // Straight at the entry rather than through `backgroundColor('@name')`,
    // which answers a broken magenta for a name the palette does not carry —
    // and a magenta the rule never asked for would silently become a sanctioned
    // tone.
    const entry = palette?.[name];
    const classified = entry === undefined ? undefined : toneOf(entry);
    if (classified !== undefined) allowed.add(classified);
  }
  if (allowed.size === 0) {
    warnOnce(
      `tone-convention rule "${rule.id}" names no palette entry that resolves ` +
        `to a classifiable tone — it is not evaluated.`
    );
    return [];
  }

  const backgrounds = backgroundsOf(rule, elements);
  // Subjects filter here; the `backgrounds` index above stays whole.
  const judged = incremental?.subjects;
  const violations: Violation[] = [];
  for (const el of elements) {
    if (judged !== undefined && !judged.has(el.id)) continue;
    if (el.role === undefined) continue;
    if (!roleIsA(el.role, subjectRole, rule.roles)) continue;
    if (!departsFromTones(el, allowed)) continue;

    violations.push(
      raise(
        rule,
        [el.id],
        attributeBackground(el.elementBound, backgrounds)?.id
      )
    );
  }
  return violations;
}

/**
 * "Is most of what is on this map of one declared nature?" (PF13.8 / Q6)
 *
 * A remark about the MAP, so the finding names the BACKGROUND and nothing else:
 * no single element is at fault, and drawing a badge on one of two hundred
 * components would be an accusation aimed at a bystander.
 *
 * Counted PER MAP. A board carrying a map of activities beside a map of
 * practices holds two different answers, and a tally over the whole surface
 * would give both of them the wrong one.
 *
 * ## The gate
 *
 * A surface where NOT ONE subject carries the fact yields nothing, silently —
 * see {@link MajorityDef}. That is the state the Wardley `nature` is in today,
 * and the rule ships inert rather than waiting in a branch somewhere for
 * somebody to remember it.
 */
function evaluateMajorityFact(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[],
  incremental?: IncrementalContext
): Violation[] {
  const subjectRole = rule.appliesTo;
  const majority = rule.majority;
  if (subjectRole === undefined || majority === undefined) return [];

  const backgrounds = backgroundsOf(rule, elements);
  // No frame on the board: no map for the remark to be about.
  if (backgrounds.length === 0) return [];

  const tally = new Map<
    string,
    { subjects: number; known: number; matching: number }
  >();
  for (const el of elements) {
    if (el.role === undefined) continue;
    if (!roleIsA(el.role, subjectRole, rule.roles)) continue;

    const frame = attributeBackground(el.elementBound, backgrounds);
    if (frame === null) continue;
    let counts = tally.get(frame.id);
    if (counts === undefined) {
      counts = { subjects: 0, known: 0, matching: 0 };
      tally.set(frame.id, counts);
    }
    counts.subjects += 1;

    const fact = (el as unknown as Record<string, unknown>)[majority.fact];
    // Whatever a peer wrote, and whatever a framework has not written yet.
    if (typeof fact !== 'string' || fact === '') continue;
    counts.known += 1;
    if (fact === majority.value) counts.matching += 1;
  }

  // Subjects filter below; the TALLY above stays whole — a majority counted
  // over a dirty subset is not a majority. The subject here is the FRAME, which
  // is what the finding is raised on.
  const judged = incremental?.subjects;
  const violations: Violation[] = [];
  // Sorted, so a board with two qualifying maps always reports them the same
  // way whichever order the surface happened to be walked in.
  for (const id of [...tally.keys()].sort()) {
    if (judged !== undefined && !judged.has(id)) continue;
    const counts = tally.get(id)!;
    // THE GATE: nothing here carries the fact, so there is no majority to be in.
    if (counts.known === 0) continue;
    // A strict majority of the SUBJECTS, not of the ones that happen to be
    // classified: half a map left unclassified is not a mandate.
    if (counts.matching * 2 <= counts.subjects) continue;
    violations.push(raise(rule, [id], id));
  }
  return violations;
}

/**
 * The two ids a typed edge points at, or `null` — the EXTRACTION alone, with no
 * opinion on what the pair means.
 *
 * Duck-typed exactly like {@link elementPath}, and for the same reason: the
 * engine knows roles and geometry, and must not import a connector model. An
 * end holding a bare `position` and no `id` is bound to nothing.
 *
 * `null` is the ADR's own guard, and it is not marginal — releasing the link
 * tool over empty canvas produces such an edge at any time, and a palette
 * sample of a stroke style is one by construction. An edge that relates nothing
 * is never evaluated.
 *
 * Whether a SELF-LOOP is one of the answers is a policy, and each family states
 * its own on top of this: see {@link boundEnds} and {@link endpointIds}.
 *
 * `aliases` is the pass's {@link endAliases}: an end bound to the native group
 * of a composite artefact (a named BPMN event, a Wardley node) is read as the
 * artefact itself (#794). Absent, every end is read as stored.
 */
function rawEndpointIds(
  el: unknown,
  aliases?: EndAliases
): [string, string] | null {
  const edge = el as { source?: { id?: unknown }; target?: { id?: unknown } };
  const source = edge.source?.id;
  const target = edge.target?.id;
  if (typeof source !== 'string' || typeof target !== 'string') return null;
  return [resolveEnd(aliases, source), resolveEnd(aliases, target)];
}

/**
 * The two ids a typed edge BINDS, self-loops excluded.
 *
 * A self-loop states nothing about an ORDER: it is one element, compared with
 * itself, and no move can ever resolve the finding — so the families that read
 * a layout treat it exactly like an edge that relates nothing.
 */
function boundEnds(el: unknown, aliases?: EndAliases): [string, string] | null {
  const ends = rawEndpointIds(el, aliases);
  if (ends === null || ends[0] === ends[1]) return null;
  return ends;
}

/**
 * "Are these two in the order their relation states?" — W4 (`docs/adr/0010`).
 *
 * The first family whose subject is a RELATION. For every element carrying the
 * declared edge role, the two elements it binds are projected onto one axis of
 * the frame and compared in the order the edge states: for
 * `wardley:dependency`, the source is the consumer and must sit higher on the
 * visibility axis than what it needs.
 *
 * The order comes from the persisted `source → target` pair, never from the
 * geometry — that is the whole point, and the reason this rule can fire at all.
 * Every other input is declaration: which axis, which way it runs, how much
 * slack, all read off the frame the framework already declares.
 *
 * ## What it stays silent about, and why each one matters
 *
 * - **no frame on the board** — nothing declares an axis, so there is no order
 *   to be in. A chain drawn on blank canvas is a sketch;
 * - **an edge with a free end** — it relates nothing (see {@link boundEnds});
 * - **an end whose element is gone** — a dangling id says nothing about a
 *   layout;
 * - **a pair straddling TWO frames** — "higher than" is a question inside one
 *   frame of reference, and two maps have two;
 * - **an edge carrying no role, or another role** — proportionality (PRD
 *   principle 8). A change arrow is oriented too and is not a dependency.
 *
 * ## Cost
 *
 * Linear in the EDGES: one pass to index the elements by id, one pass over the
 * edges, and two constant-time frame attributions per edge. There is no graph
 * closure and no pair-wise sweep — the rule is about a relation somebody drew,
 * never about every couple of nodes that could have had one. A cycle A→B→A is
 * two edges and is judged as two edges: at least one of them is against the
 * order, and that one is reported.
 */
function evaluateRelativeOrder(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[],
  incremental?: IncrementalContext,
  aliases?: EndAliases
): Violation[] {
  const order = rule.relativeOrder;
  const def = rule.background;
  if (order === undefined || def === undefined) return [];

  const axis = backgroundAxisFact(def, order.axis);
  if (axis === undefined) {
    warnOnce(
      `relative-order rule "${rule.id}" measures along "${order.axis}", which ` +
        `its background does not declare — the rule is not evaluated.`
    );
    return [];
  }

  const backgrounds = backgroundsOf(rule, elements);
  // No frame, no frame of reference: a chain on blank canvas is a sketch.
  if (backgrounds.length === 0) return [];

  const byId = new Map<string, GfxPrimitiveElementModel>();
  const edges: GfxPrimitiveElementModel[] = [];
  for (const el of elements) {
    byId.set(el.id, el);
    // Cheapest possible exit for a neutral element: no role, no evaluation.
    if (el.role === undefined) continue;
    if (roleIsA(el.role, order.edgeRole, rule.roles)) edges.push(el);
  }
  if (edges.length === 0) return [];

  const horizontal = axis.orientation === 'horizontal';
  // How far along the axis' FORWARD sense a bound sits. One number, so the
  // comparison below reads the same whichever way the axis runs.
  const along = (bound: Bound): number => {
    const centre = centreOf(bound);
    return centre[0] * axis.forward[0] + centre[1] * axis.forward[1];
  };

  // Subjects filter here; the `byId` index above stays whole, or an end outside
  // the subset would look like a deleted element.
  const judged = incremental?.subjects;
  const violations: Violation[] = [];
  for (const edge of edges) {
    if (judged !== undefined && !judged.has(edge.id)) continue;
    const ends = boundEnds(edge, aliases);
    if (ends === null) continue;
    const [sourceId, targetId] = ends;
    const source = byId.get(sourceId);
    const target = byId.get(targetId);
    if (source === undefined || target === undefined) continue;

    const sourceBound = source.elementBound;
    const targetBound = target.elementBound;
    const frame = attributeBackground(sourceBound, backgrounds);
    // Two maps, two frames of reference: the question does not arise.
    if (frame === null) continue;
    if (attributeBackground(targetBound, backgrounds)?.id !== frame.id)
      continue;

    const ahead = along(sourceBound) - along(targetBound);
    const expected = order.expect === 'source-ahead' ? ahead : -ahead;
    const span = horizontal ? frame.bound.w : frame.bound.h;
    const tolerance = (order.toleranceRatio ?? 0) * span;
    if (expected >= -tolerance) continue;

    violations.push(
      raise(rule, [edge.id, sourceId, targetId].sort(), frame.id)
    );
  }
  return violations;
}

/**
 * The two ids a typed edge points at, SELF-LOOP INCLUDED — the one difference
 * with {@link boundEnds}, and the reason this family reads the raw pair.
 *
 * `boundEnds` answers `null` for an edge whose two ends are the same element,
 * because an order rule genuinely has nothing to say about one: it would be
 * comparing an element with itself and no move could ever resolve the finding.
 * A GRAMMAR rule is the opposite case — a loop is a sentence about the same
 * artefact twice, which is exactly what {@link RelationEndpointsDef.forbidSelfLoop}
 * exists to arbitrate. Folding the loop into the null here would make that flag
 * unreachable, silently.
 */
const endpointIds = rawEndpointIds;

/**
 * The roles the sanctioned sentences speak of — the ALPHABET of the rule. See
 * {@link RelationEndpointsDef.allowed} for why an end outside it is silence.
 */
function endpointAlphabet(allowed: readonly EndpointTriplet[]): RoleId[] {
  const roles: RoleId[] = [];
  for (const triplet of allowed) {
    for (const role of [triplet.source, triplet.target]) {
      if (!roles.includes(role)) roles.push(role);
    }
  }
  return roles;
}

/**
 * Whether `role` is one the rule's own framework DECLARES.
 *
 * The FALLBACK half of {@link RelationEndpointsDef.flagNeutral}'s vocabulary
 * test — used on its own only by a rule that declares no matrix, and composed
 * with the grammar's own alphabet when there is one (see the call site).
 *
 * A membership test on the vocabulary the rule already carries, and deliberately
 * not a prefix match on the `framework:` half of the id: the namespace is a
 * naming convention (`role.ts` types a role id as a bare string and says as
 * much), while the vocabulary is data the framework hands the engine. Reading
 * the data cannot be wrong about a framework that spells its own prefix
 * differently — `ddd-context-map` roles are `context-map:` — and it keeps this
 * file free of string surgery on ids it does not own.
 *
 * `roleIsA` against every declared role would give the same answer at a higher
 * price: a role outside the vocabulary has no parent chain to walk here, since
 * the walk reads `rule.roles`, so it can only ever match itself.
 *
 * `Object.hasOwn`, and never a bare index: `role` comes off a `Y.Map`, so it is
 * whatever a peer or an importer wrote, and an element persisted with
 * `role: 'toString'` would answer "declared" against a bag containing no such
 * entry. The same threat model {@link elementExceptions} guards with its
 * `Array.isArray`. Every other read of a role bag in this file goes through
 * `roleIsA`, which writes `defs[current]?.parent` and terminates harmlessly on
 * a prototype hit; this is the only place that tests for the PRESENCE of a key.
 */
function declaresRole(rule: ValidationRule, role: RoleId | undefined): boolean {
  return role !== undefined && Object.hasOwn(rule.roles, role);
}

/** One relation this family has read, kept for the pair-wise pass. */
interface DrawnRelation {
  id: string;
  role: RoleId;
  sourceId: string;
  targetId: string;
  /** The three elements the finding names, sorted — see {@link Violation.elementIds}. */
  ids: string[];
  frameId?: string;
}

/** The elements a finding names, deduplicated and sorted. */
function namedElements(ids: readonly string[]): string[] {
  return Array.from(new Set(ids)).sort();
}

/**
 * "Does this relation say something the framework's grammar allows?"
 *
 * The second family whose subject is a RELATION, and the first that reads
 * nothing but MEANING: no axis, no coordinate, no distance. For every element
 * carrying the declared edge role it reads the persisted `source → target` pair
 * and the roles at the two ends, and confronts the sentence with the ones the
 * framework sanctions — an actor issues a command, a command lands on an
 * aggregate. A relation drawn upside-down on a Wardley map is a layout mistake;
 * a relation drawn between the wrong two artefacts is a modelling one, and no
 * amount of dragging fixes it.
 *
 * ## What it stays silent about, and why each one matters
 *
 * - **an edge carrying no role, or another role** — proportionality (PRD
 *   principle 8): a free connector is not a claim. Unless the rule declares
 *   {@link RelationEndpointsDef.flagNeutral}, which asks for exactly one kind of
 *   role-less link back: one drawn between two artefacts of this framework's own
 *   vocabulary, i.e. a relation the user drew and the model does not contain;
 * - **an edge with a free end** — it relates nothing;
 * - **an end whose element is gone** — a dangling id says nothing about a model;
 * - **an end OUTSIDE the alphabet of {@link RelationEndpointsDef.allowed}** —
 *   the hard requirement of this family. A flow onto a hotspot, onto a neutral
 *   shape, onto an artefact of another framework: the user is sketching, and a
 *   grammar that indicted the sketch would be switched off within a day (see
 *   {@link RelationEndpointsDef.allowed});
 * - **a self-loop, unless the framework asked** — see
 *   {@link RelationEndpointsDef.forbidSelfLoop}. Silence here is TOTAL: a loop
 *   the framework tolerates is not then judged against the matrix, where it
 *   would fail for a reason nobody meant.
 *
 * ## One finding per edge, at most
 *
 * An edge already indicted for the sentence it says is not indicted again for
 * saying it twice: the duplicate and exclusivity passes only see relations that
 * got through the matrix. Two badges on one link, for one gesture to fix, is
 * pedantry the canvas cannot afford.
 *
 * ## The frame
 *
 * {@link ValidationRule.backgroundRole} is optional here and buys ATTRIBUTION
 * only — the map a finding is written against, so the map-wide arbitration has
 * somewhere to live (the `no-overlap` pattern). No background DECLARATION is
 * required: this family reads no fact off the frame, and demanding one would be
 * asking a framework to declare geometry its grammar never consults.
 *
 * ## Cost
 *
 * Linear in the elements plus linear in the EDGES: one indexing pass, one pass
 * over the edges, then one pass over the node pairs that actually carry more
 * than one relation — which on any real board is a handful. There is no
 * pair-wise sweep over the nodes: the rule is about relations somebody drew,
 * never about every couple that could have had one.
 *
 * Since PF5.4 an {@link IncrementalContext} filters the EDGES it judges, and
 * the two-hop `'relations'` closure is what makes the pair walk below still
 * right: a dirty edge puts its ends in the closure, and every SIBLING edge on
 * those ends comes in with them — which is exactly what the duplicate and
 * exclusivity verdicts read.
 */
function evaluateRelationEndpoints(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[],
  incremental?: IncrementalContext,
  aliases?: EndAliases
): Violation[] {
  const endpoints = rule.endpoints;
  if (endpoints === undefined) return [];

  const byId = new Map<string, GfxPrimitiveElementModel>();
  const edges: { el: GfxPrimitiveElementModel; role: RoleId }[] = [];
  // Role-less connectors, kept only when the rule asked to hear about them —
  // and only the ones that are connectors at all, which the persisted pair is
  // the duck-typed proof of. A board is mostly neutral elements, and a rule
  // declaring no `flagNeutral` must not allocate one entry per rectangle.
  const neutral: GfxPrimitiveElementModel[] = [];
  for (const el of elements) {
    byId.set(el.id, el);
    // Cheapest possible exit for a neutral element: no role, no evaluation…
    if (el.role === undefined) {
      // …unless the rule is precisely about the links that carry none.
      if (endpoints.flagNeutral !== undefined && rawEndpointIds(el) !== null) {
        neutral.push(el);
      }
      continue;
    }
    if (roleIsA(el.role, endpoints.edgeRole, rule.roles)) {
      edges.push({ el, role: el.role });
    }
  }
  if (edges.length === 0 && neutral.length === 0) return [];

  const backgrounds = backgroundsOf(rule, elements);
  // An EMPTY matrix is a matrix that says nothing, which is the same claim as
  // declaring none — the reading `allowed`'s own header gives it — so it is
  // normalised to `undefined` here rather than left to mean an empty alphabet.
  // Left as one it would silence the rule WHOLE, self-loops and duplicates
  // included, since every end is outside an alphabet of no roles: exactly the
  // opposite of what a framework that lists no sentence and forbids loops
  // asked for. A matrix says nothing about the other three verdicts; it never
  // switches them off.
  const allowed =
    endpoints.allowed === undefined || endpoints.allowed.length === 0
      ? undefined
      : endpoints.allowed;
  const alphabet = allowed === undefined ? null : endpointAlphabet(allowed);

  // `roleIsA` walks a parent chain, and the two questions below ask it about
  // the same handful of roles once per edge on the board — a Context Mapping
  // board draws one vocabulary a hundred times over. Memoised for the duration
  // of THIS pass and no longer: the precedent is `evaluateNoOverlap`, which
  // precomputes each subject's slot memberships once instead of re-asking per
  // couple.
  const spoken = new Map<RoleId, boolean>();
  const speaks = (role: RoleId | undefined): boolean => {
    if (alphabet === null) return true;
    if (role === undefined) return false;
    const memo = spoken.get(role);
    if (memo !== undefined) return memo;
    const answer = alphabet.some(known => roleIsA(role, known, rule.roles));
    spoken.set(role, answer);
    return answer;
  };

  // Keyed by the whole triplet of roles, joined by NUL — which no vocabulary
  // contains — so no two sentences can ever fold into one answer.
  const sanctioned = new Map<string, boolean>();
  const inMatrix = (
    edgeRole: RoleId,
    sourceRole: RoleId | undefined,
    targetRole: RoleId | undefined
  ): boolean => {
    const key = `${edgeRole}\u0000${sourceRole}\u0000${targetRole}`;
    const memo = sanctioned.get(key);
    if (memo !== undefined) return memo;
    const answer = allowed!.some(
      triplet =>
        roleIsA(edgeRole, triplet.edge, rule.roles) &&
        roleIsA(sourceRole, triplet.source, rule.roles) &&
        roleIsA(targetRole, triplet.target, rule.roles)
    );
    sanctioned.set(key, answer);
    return answer;
  };

  const exclusivePairs = endpoints.exclusivePairs ?? [];
  // Hoisted above the walk: the pair bookkeeping is a `DrawnRelation`, a sorted
  // id list and a map entry PER EDGE, and a rule that judges sentences only
  // would have allocated all three just to drop them. This runs on the gesture
  // path, inside the 16 ms the drawing has.
  const needsPairs =
    endpoints.forbidDuplicate === true || exclusivePairs.length > 0;

  // Subjects filter here and on the neutral pass below; the `byId` index and
  // the two role lists above stay whole.
  const judged = incremental?.subjects;

  const violations: Violation[] = [];
  // Every relation drawn between one UNORDERED pair of elements, which is the
  // grain both the duplicate and the exclusivity questions are asked at. Filled
  // in the same pass that judges the sentences, walked once afterwards.
  const between = new Map<string, DrawnRelation[]>();

  for (const { el: edge, role } of edges) {
    if (judged !== undefined && !judged.has(edge.id)) continue;
    const ends = endpointIds(edge, aliases);
    if (ends === null) continue;
    const [sourceId, targetId] = ends;
    const source = byId.get(sourceId);
    const target = byId.get(targetId);
    if (source === undefined || target === undefined) continue;
    // Outside the grammar entirely: the user is sketching.
    if (!speaks(source.role) || !speaks(target.role)) continue;

    // A node, not the edge's own box: the box of a diagonal link spans both
    // ends and would attribute a relation to whichever map its corner grazes.
    const frameId = attributeBackground(source.elementBound, backgrounds)?.id;

    if (sourceId === targetId) {
      if (endpoints.forbidSelfLoop) {
        violations.push(
          raise(
            rule,
            namedElements([edge.id, sourceId, targetId]),
            frameId,
            endpoints.selfLoop ?? rule
          )
        );
      }
      continue;
    }

    if (allowed !== undefined && !inMatrix(role, source.role, target.role)) {
      violations.push(
        raise(
          rule,
          namedElements([edge.id, sourceId, targetId]),
          frameId,
          endpoints.offMatrix ?? rule
        )
      );
      continue;
    }

    if (!needsPairs) continue;

    const key =
      sourceId < targetId
        ? `${sourceId} ${targetId}`
        : `${targetId} ${sourceId}`;
    const drawn = between.get(key);
    const relation: DrawnRelation = {
      id: edge.id,
      role,
      sourceId,
      targetId,
      ids: namedElements([edge.id, sourceId, targetId]),
      ...(frameId !== undefined ? { frameId } : {}),
    };
    if (drawn === undefined) between.set(key, [relation]);
    else drawn.push(relation);
  }

  // Which roles a role-less link may be flagged BETWEEN.
  //
  // The rule's own ALPHABET when it declares a matrix — the roles its grammar
  // actually has endpoints for, which is the tightest honest reading and gets
  // `roleIsA` inheritance and the memo above for free. It also excludes, by
  // construction and with nothing for an author to remember, the roles a
  // framework declares for things that are not endpoints of anything: a
  // background role, a legend glyph, a lane. Presuming somebody meant to draw a
  // typed relation onto a POOL is exactly the over-firing this test exists to
  // prevent.
  //
  // `speaks` cannot do the job alone, and the reason is worth stating: with no
  // matrix it answers `true` for everything, `undefined` included, because
  // "outside the alphabet" has no meaning when there is no alphabet. A
  // matrix-less rule therefore falls back to membership in the vocabulary
  // ({@link declaresRole}), which stays purely the dictionary `roleIsA` walks —
  // the bag is NOT overloaded into a filter, so an author never has to shrink
  // their inheritance dictionary in order to change what gets flagged.
  const inVocabulary = (role: RoleId | undefined): boolean =>
    alphabet === null ? declaresRole(rule, role) : speaks(role);

  // The NEUTRAL pass: a link carrying no role at all, drawn between two
  // artefacts this rule's grammar could have related. See
  // {@link RelationEndpointsDef.flagNeutral} — the gesture that produces one is
  // quick-connect, which stamps nothing, so the user has drawn a relation the
  // model does not contain.
  //
  // The edge is judged on WHAT it joins and never against the matrix: the matrix
  // says which sentences are legal, and this edge says no sentence at all. A
  // self-loop is skipped for the same reason `boundEnds` skips one everywhere
  // else — a link from an artefact to itself is not evidence that a typed
  // relation was meant.
  for (const el of neutral) {
    if (judged !== undefined && !judged.has(el.id)) continue;
    const ends = boundEnds(el, aliases);
    if (ends === null) continue;
    const [sourceId, targetId] = ends;
    const source = byId.get(sourceId);
    const target = byId.get(targetId);
    if (source === undefined || target === undefined) continue;
    if (!inVocabulary(source.role) || !inVocabulary(target.role)) continue;
    violations.push(
      raise(
        rule,
        namedElements([el.id, sourceId, targetId]),
        attributeBackground(source.elementBound, backgrounds)?.id,
        endpoints.flagNeutral
      )
    );
  }

  if (!needsPairs) return violations;

  // Sorted, so a board holding several offending pairs always reports them the
  // same way whichever order the surface happened to be walked in.
  for (const key of [...between.keys()].sort()) {
    const drawn = between.get(key)!;
    if (drawn.length < 2) continue;
    // By edge id, so the relation that keeps its innocence is the same one on
    // every peer and after every reload — never the one a Y.Map rebuild
    // happened to yield first.
    const relations = [...drawn].sort((a, b) => (a.id < b.id ? -1 : 1));

    if (endpoints.forbidDuplicate) {
      const seen = new Set<string>();
      for (const relation of relations) {
        // Same role AND same ordered pair: A → B and B → A are two different
        // sentences, and a framework that wants them exclusive says so in
        // `exclusivePairs`.
        const sentence = `${relation.role} ${relation.sourceId} ${relation.targetId}`;
        // The FIRST one is not a duplicate of anything; every copy after it is.
        if (seen.has(sentence)) {
          violations.push(
            raise(
              rule,
              relation.ids,
              relation.frameId,
              endpoints.duplicate ?? rule
            )
          );
        }
        seen.add(sentence);
      }
    }

    // Two declared pairs can both cover the same two relations (a pair written
    // on a parent role and one on its specialisation): one situation, one
    // finding.
    const reported = new Set<string>();
    for (const [first, second] of exclusivePairs) {
      for (let i = 0; i < relations.length; i++) {
        for (let j = i + 1; j < relations.length; j++) {
          const a = relations[i];
          const b = relations[j];
          const matched =
            (roleIsA(a.role, first, rule.roles) &&
              roleIsA(b.role, second, rule.roles)) ||
            (roleIsA(a.role, second, rule.roles) &&
              roleIsA(b.role, first, rule.roles));
          if (!matched) continue;
          const couple = `${a.id} ${b.id}`;
          if (reported.has(couple)) continue;
          reported.add(couple);
          // BOTH relations and both ends: either link is a legitimate
          // resolution, so neither may be left out of the finding, and the pair
          // of artefacts is what makes the two of them one situation.
          //
          // The frame is the SMALLER of the two the relations were attributed
          // to — the house tie-break, and it has to be one: each relation is
          // attributed by its OWN source node, so two links drawn from opposite
          // ends can name two frames, and taking the first one's would write a
          // map-wide arbitration wherever the surface happened to be walked.
          const frameId =
            b.frameId !== undefined &&
            (a.frameId === undefined || b.frameId < a.frameId)
              ? b.frameId
              : a.frameId;
          violations.push(
            raise(
              rule,
              namedElements([a.id, b.id, a.sourceId, a.targetId]),
              frameId,
              endpoints.exclusive ?? rule
            )
          );
        }
      }
    }
  }

  return violations;
}

/** One zone of one INSTANCE of a frame, in model coordinates. */
interface ZoneRegion {
  id: string;
  bound: Bound;
}

/**
 * The cited zones of one instance, as model-space rectangles.
 *
 * Ratios are of the PLOT — the element box minus the declared margin — so this
 * is the same resolution `backgroundBoundaryCoords` does for transitions, and
 * the reason a rule never restates a coordinate the declaration already owns.
 * In the rule's OWN citation order, so `boundaryId` names the first zone the
 * rule itself mentions rather than the first one the declaration happens to
 * list.
 *
 * ## Resolved against the INSTANCE, variants included
 *
 * A variant is a second reading of the same frame, and a zone that belongs to
 * the other reading is not drawn on this instance at all: it is not a region of
 * it either, and measuring against a quadrant nobody can see would indict an
 * artefact for sitting where the chart shows nothing. Same gate the renderer and
 * the label walk pass through, read off the same props.
 *
 * Silence, not {@link warnOnce}: a rule citing a zone the declaration does not
 * declare is a broken RULE and says so, but a rule citing a zone this INSTANCE
 * does not read is a perfectly good rule looking at a frame turned to its other
 * page.
 */
function zoneRegions(
  def: FrameworkBackgroundDef,
  zoneIds: readonly string[],
  frame: BackgroundInstance
): ZoneRegion[] {
  const bound = frame.bound;
  const plot = backgroundPlot(def, bound.w, bound.h);
  const regions: ZoneRegion[] = [];
  for (const id of zoneIds) {
    const zone = (def.zones ?? []).find(candidate => candidate.id === id);
    if (zone === undefined) continue;
    if (!backgroundInVariant(def, zone.variants, frame.props)) continue;
    regions.push({
      id,
      bound: new Bound(
        bound.x + plot.x0 + zone.rect.x * plot.width,
        bound.y + plot.y0 + zone.rect.y * plot.height,
        zone.rect.w * plot.width,
        zone.rect.h * plot.height
      ),
    });
  }
  return regions;
}

/**
 * The instance a subject is judged against: the one that CONTAINS it.
 *
 * Not `attributeBackground`, and the difference is the point: "which zone is
 * this in" only means something for an artefact that is ON the map. An element
 * next to the card is outside every zone of it, which under `expect: 'inside'`
 * would make it a finding of THIS rule — a second, worse-worded version of
 * `element-in-background`, raised on artefacts the framework may perfectly well
 * allow off the frame. Off every frame is silence here, and whether that is
 * itself a mistake is a different rule's question.
 *
 * Ties go to the smaller id, never to the order a `Y.Map` was rebuilt in: the
 * answer decides where a persisted arbitration is written.
 */
function containingBackground(
  bound: Bound,
  backgrounds: readonly BackgroundInstance[]
): BackgroundInstance | null {
  return containingFrame(bound, backgrounds, background => background.bound);
}

/**
 * "Is this artefact in the region it belongs in?" — the zone half of
 * `element-in-background`.
 *
 * The zones are the frame's own declared ones, named by id: a rule says
 * `zoneIds: ['core'], expect: 'outside'` and the geometry comes from the
 * declaration the renderer paints from. Nothing is restated, so a framework
 * that redraws its quadrants moves its rules with them.
 *
 * ## Not gated on the tint
 *
 * A zone is SEMANTIC; its `fillVisibleProp` only decides whether it is
 * coloured in. A user who switched the tints off to print a clean chart has not
 * told the tool that the Core quadrant stopped being the Core quadrant — the
 * labels, the axes and the whole point of the chart are still there.
 *
 * A deliberate contrast with `attachment`, which DOES read the instance's props
 * before judging a transition, and the two are not in tension: a transition is a
 * LINE, and a line the user has hidden is a line they cannot aim at, so the
 * gesture the finding asks for would point at nothing. A quadrant is a REGION of
 * a frame of reference that is still fully on screen. Judge the drawing that is
 * on the canvas — and a hidden tint does not take a quadrant off it.
 */
function evaluateElementInZone(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[],
  incremental?: IncrementalContext
): Violation[] {
  const subjectRole = rule.appliesTo;
  const inZone = rule.inZone;
  const def = rule.background;
  if (subjectRole === undefined || inZone === undefined || def === undefined) {
    return [];
  }
  if (inZone.zoneIds.length === 0) return [];

  const declared = new Set((def.zones ?? []).map(zone => zone.id));
  const unknown = inZone.zoneIds.filter(id => !declared.has(id));
  if (unknown.length > 0) {
    // Measuring against the zones it happened to recognise would be a DIFFERENT
    // rule — a narrower union, a shorter list of forbidden ground — and nothing
    // on the canvas would show the difference.
    warnOnce(
      `element-in-zone rule "${rule.id}" names zone(s) its background does ` +
        `not declare (${unknown.join(', ')}) — the rule is not evaluated.`
    );
    return [];
  }

  const backgrounds = backgroundsOf(rule, elements);
  // No frame on the board, no zones to be in: an artefact on blank canvas is a
  // sketch.
  if (backgrounds.length === 0) return [];

  // Zones are a function of the frame's bounds AND of the reading it is turned
  // to, and a board carries units of frames against hundreds of subjects:
  // resolved once per frame, per variant. Both halves are in the key, so the
  // entry can never outlive the reading it was built for — an id alone would be
  // right only for as long as nobody moved this map out of one evaluation.
  const regionsOf = new Map<string, ZoneRegion[]>();
  const extent = inZone.measure === 'extent';

  // Subjects filter here; the `backgrounds` index above stays whole.
  const judged = incremental?.subjects;
  const violations: Violation[] = [];
  for (const el of elements) {
    if (judged !== undefined && !judged.has(el.id)) continue;
    if (el.role === undefined) continue;
    if (!roleIsA(el.role, subjectRole, rule.roles)) continue;

    const bound = el.elementBound;
    const frame = containingBackground(bound, backgrounds);
    if (frame === null) continue;

    // Keyed by the frame AND the reading it is turned to, joined by NUL — which
    // no id and no variant name contains — so the two halves can never fold
    // into one entry.
    const variant =
      def.variantProp === undefined ? '' : String(frame.props[def.variantProp]);
    const key = `${frame.id}\u0000${variant}`;
    let regions = regionsOf.get(key);
    if (regions === undefined) {
      regions = zoneRegions(def, inZone.zoneIds, frame);
      regionsOf.set(key, regions);
    }
    // Every cited zone belongs to the frame's OTHER reading: this instance has
    // no such region, so there is nothing to be inside or outside of. Under
    // `expect: 'inside'` the alternative would be indicting every subject on a
    // frame that simply shows another page.
    if (regions.length === 0) continue;

    const centre = centreOf(bound);
    // `inside` asks for the subject to be WHOLLY in one zone; `outside` for it
    // to share no area with any. The border belongs to the zone in both
    // readings, so two neighbours never disagree about an artefact on their
    // frontier.
    const occupies = (region: ZoneRegion) =>
      extent
        ? region.bound.contains(bound)
        : region.bound.containsPoint(centre);
    const touches = (region: ZoneRegion) =>
      extent
        ? boundsOverlap(region.bound, bound)
        : region.bound.containsPoint(centre);

    if (inZone.expect === 'inside') {
      if (regions.some(occupies)) continue;
      // The zone the subject missed: the nearest one, which is the one the user
      // was aiming at and the only one a suggestion can point back to.
      let nearest: ZoneRegion | undefined;
      let distance = Infinity;
      for (const region of regions) {
        const gap = gapSquared(region.bound, bound);
        if (gap < distance) {
          distance = gap;
          nearest = region;
        }
      }
      const violation = raise(rule, [el.id], frame.id);
      if (nearest !== undefined) violation.boundaryId = nearest.id;
      violations.push(violation);
      continue;
    }

    const trespassed = regions.find(touches);
    if (trespassed === undefined) continue;
    const violation = raise(rule, [el.id], frame.id);
    violation.boundaryId = trespassed.id;
    violations.push(violation);
  }
  return violations;
}

/**
 * How far `p` is from the OUTLINE of `bound` — the rectangle's perimeter, and
 * not its area.
 *
 * Zero on the line, and positive on both sides of it: the distance to the
 * nearest edge for a point inside, the ordinary distance to the rectangle for a
 * point outside. That two-sided reading is the whole point of the function —
 * "on the border" is a claim about a LINE, and a family measuring containment
 * could not tell a glyph sitting on the edge from one buried in the middle.
 *
 * Euclidean rather than squared, unlike {@link gapSquared}: the result is
 * compared against a tolerance a framework declares in model units, so the root
 * has to be taken somewhere and taking it here keeps the declaration readable.
 * One `Math.hypot` per (carrier, carried) couple that actually overlaps, which
 * is a handful per board.
 */
function outlineDistance(p: Point, bound: Bound): number {
  // Negative inside, positive outside, on each axis independently.
  const dx = Math.max(bound.x - p[0], p[0] - bound.maxX);
  const dy = Math.max(bound.y - p[1], p[1] - bound.maxY);
  if (dx > 0 || dy > 0) {
    return Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  }
  // Inside: the nearest of the four edges.
  return Math.min(-dx, -dy);
}

/**
 * "Is this glyph still ON the border of the box it was drawn on?"
 *
 * The `border-proximity` family (ADR 0024). See {@link BorderProximityDef} for
 * the requirement and for the three families that cannot state it.
 *
 * ## The walk
 *
 * Two passes over the surface to index the carriers and the subjects, then per
 * subject one test against each carrier: do the two boxes share AREA (or does
 * the carrier contain the subject outright), and if so how far is the subject's
 * centre from that carrier's outline. The BEST carrier — smallest distance,
 * ties broken by the smaller id — is the one the finding is measured against and
 * the one it names, because it is the box the author was aiming at and the only
 * one a suggestion can point back to.
 *
 * Deliberately not sweep-and-pruned the way `no-overlap` is. The two populations
 * are disjoint by role and both are small — a component sheet carries units of
 * components and units of ports — so the couple walk is `carriers × subjects`
 * over two handfuls, and an index would cost more to build than the walk it
 * saves. If a framework ever writes this family on two crowded roles, the prune
 * is the same one `evaluateNoOverlap` already documents.
 *
 * ## Overlap is the GATE, and the distance is the verdict
 *
 * A subject overlapping no carrier at all raises nothing (the family's
 * proportionality requirement), so the only thing this reports is a glyph the
 * author put ON a box and then pushed too far into it. Shared AREA and not a
 * shared edge — {@link boundsOverlap}'s epsilon — because a glyph tangent
 * OUTSIDE its carrier is within any tolerance worth declaring anyway, and
 * treating a snapped edge as an overlap would make the gate depend on float
 * noise.
 *
 * ## One finding, two ids
 *
 * One per SUBJECT, however many carriers it touches: the mistake is one glyph in
 * one wrong place, and a square straddling two nested components would otherwise
 * be reported twice for one drag. Both ids are indicted — the carrier and the
 * carried — because the finding has two honest readings (the glyph has drifted,
 * or the box has grown under it) and only the pair shows the user both brackets.
 * Sorted, like every other multi-element finding in this file, so the same
 * situation reports the same way whichever order the surface was walked in.
 */
function evaluateBorderProximity(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[]
): Violation[] {
  const subjectRole = rule.appliesTo;
  const proximity = rule.borderProximity;
  if (subjectRole === undefined || proximity === undefined) return [];

  const carrierRole = proximity.carrierRole;
  // An outline is a box's, so the carrier has to be one. A rule naming an edge
  // or a text role can never fire; say so once rather than shrugging.
  const carrierKind = rule.roles[carrierRole]?.kind;
  if (carrierKind !== 'node') {
    warnOnce(
      `border-proximity rule "${rule.id}" names a ` +
        `"${carrierKind ?? 'unknown'}" role ("${carrierRole}") as its ` +
        `carrier — only a "node" role has an outline, and "on the border" is a ` +
        `distance to one, so this rule can never fire.`
    );
    return [];
  }

  const tolerance = proximity.tolerance;
  if (!(tolerance > 0)) {
    // A centre exactly on the line is a drawing no hand and no snap produces,
    // so a rule declaring no tolerance would indict every subject on the board.
    warnOnce(
      `border-proximity rule "${rule.id}" declares no positive tolerance — ` +
        `the rule is not evaluated.`
    );
    return [];
  }

  const carriers: { id: string; bound: Bound }[] = [];
  const subjects: { id: string; bound: Bound }[] = [];
  for (const el of elements) {
    // Cheapest possible exit for a neutral element: no role, no evaluation.
    if (el.role === undefined) continue;
    if (roleIsA(el.role, carrierRole, rule.roles)) {
      carriers.push({ id: el.id, bound: el.elementBound });
      // A role that is BOTH — a framework specialising one from the other —
      // would be a declaration that cannot mean anything here, so the carrier
      // reading wins and the element is not also judged as a subject.
      continue;
    }
    if (roleIsA(el.role, subjectRole, rule.roles)) {
      subjects.push({ id: el.id, bound: el.elementBound });
    }
  }
  if (carriers.length === 0 || subjects.length === 0) return [];

  const backgrounds = backgroundsOf(rule, elements);
  const violations: Violation[] = [];
  for (const subject of subjects) {
    const centre = centreOf(subject.bound);
    let host: { id: string; bound: Bound } | null = null;
    let distance = Infinity;
    for (const carrier of carriers) {
      if (
        !boundsOverlap(carrier.bound, subject.bound) &&
        !carrier.bound.contains(subject.bound)
      ) {
        continue;
      }
      const away = outlineDistance(centre, carrier.bound);
      // Strictly nearer wins; an exact tie goes to the smaller id, never to
      // whichever carrier the surface happened to be walked past first.
      if (
        away < distance ||
        (away === distance && host !== null && carrier.id < host.id)
      ) {
        distance = away;
        host = carrier;
      }
    }
    // On no carrier at all: the glyph is a sketch, and this family says nothing
    // about where a sketch sits.
    if (host === null || distance <= tolerance) continue;

    violations.push(
      raise(
        rule,
        [host.id, subject.id].sort(),
        attributeBackground(subject.bound, backgrounds)?.id
      )
    );
  }
  return violations;
}

/**
 * "Does this artefact belong on THIS view?"
 *
 * The first family whose subject is the SHEET. Every other one starts from an
 * artefact — a node, a relation, a pair — and asks something about where it is
 * or what touches it. This one starts from a frame that has DECLARED what kind
 * of view it is, and judges what has been drawn on it against that declaration.
 *
 * The level is read off the instance, from the prop the rule names
 * ({@link ViewAdmissibilityDef.levelProp}) — the very idiom the background
 * primitives already use for labels and variants — so the engine learns which
 * views exist from the document rather than from a registry of its own.
 *
 * ## What it stays silent about, and why each one matters
 *
 * - **a frame that declares NO level** — the overwhelming majority, and every
 *   frame in every document written before the prop existed. No fact, no rule
 *   (PRD principle 8): a sheet whose author never said which view it is has
 *   made no claim for anything to contradict, and a family that guessed would
 *   light up every diagram already on disk.
 * - **a level the rule's table does not name**, or names with an empty list —
 *   the rule has nothing to say about that view. That is what lets a framework
 *   ship the levels that forbid something and stay quiet on the one that
 *   forbids nothing, instead of a rule that can never fire.
 * - **an element carrying no role** — a rectangle somebody dropped on the sheet
 *   to think with belongs to no notation, so no view can refuse it.
 * - **an element off every declared view** — it is on the canvas beside the
 *   sheet, not on it, and a view judges what is drawn ON it.
 * - **the frame itself**, and any other frame of the same role: a view is not
 *   an artefact drawn on itself.
 *
 * ## Which view judges an element
 *
 * The one whose plot contains its CENTRE ({@link plotContaining}) — membership,
 * with the same tie-break every attribution in this file uses, and never the
 * nearest-frame fallback: "this artefact is on that view" has to mean it, or a
 * box floating beside a context diagram would be indicted by it.
 *
 * A subject on two nested views is judged by ONE of them, the smaller id, which
 * is the same answer `role-count` and `edge-locality` give. Two views drawn on
 * top of each other is not a case C4 has, and inventing a second verdict for it
 * would mean inventing which of the two the author meant.
 *
 * ## Cost, and why it is realtime-safe
 *
 * One pass to collect the views (units per board), one plot resolved per view,
 * then ONE pass over the elements with one containment walk and at most
 * `forbidden.length` role tests each. Linear in the surface, no graph, no pair
 * walk, nothing quadratic — the same budget `element-in-background` and
 * `role-count` are measured on.
 */
function evaluateViewAdmissibility(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[],
  incremental?: IncrementalContext
): Violation[] {
  const def = rule.admissibility;
  if (def === undefined) return [];
  if (missingFrameRole(rule, 'view-admissibility')) return [];

  // The views that have both DECLARED a level and given this rule something to
  // say about it. Resolved once, per frame — the plot arithmetic and the table
  // lookup must not be paid per subject.
  const views: { instance: BackgroundInstance; plot: Bound }[] = [];
  const forbiddenOf = new Map<string, readonly RoleId[]>();
  for (const frame of framePlots(rule, elements)) {
    const stated = frame.instance.props[def.levelProp];
    // A level is a non-empty string or it is nothing. The value comes off a
    // Y.Map, so it is whatever a peer, an importer or an older client wrote.
    if (typeof stated !== 'string' || stated === '') continue;
    // Own keys only: `forbidden` is an object literal shipped by a framework.
    if (!Object.hasOwn(def.forbidden, stated)) continue;
    const forbidden = def.forbidden[stated];
    if (forbidden === undefined || forbidden.length === 0) continue;
    views.push(frame);
    forbiddenOf.set(frame.instance.id, forbidden);
  }
  // No view on the board has stated a level this rule judges: not one element
  // is walked.
  if (views.length === 0) return [];

  // Subjects filter here; the `views` index above stays whole.
  const judged = incremental?.subjects;
  const violations: Violation[] = [];
  for (const el of elements) {
    if (judged !== undefined && !judged.has(el.id)) continue;
    // Cheapest possible exit for a neutral element: no role, no evaluation.
    const role = el.role;
    if (role === undefined) continue;
    // A view is never an artefact drawn on ITSELF — its own centre is inside
    // its own plot, so without this a rule forbidding the frame's own role
    // would indict every frame that declared a level.
    if (forbiddenOf.has(el.id)) continue;

    const view = plotContaining(centreOf(el.elementBound), views);
    if (view === null) continue;

    const forbidden = forbiddenOf.get(view.id);
    if (forbidden === undefined) continue;
    // One finding per element, whichever forbidden role matched: the author has
    // drawn one box on the wrong sheet, and telling them twice about it would
    // be describing our table rather than their diagram.
    if (forbidden.some(entry => roleIsA(role, entry, rule.roles))) {
      violations.push(raise(rule, [el.id], view.id));
    }
  }
  return violations;
}

/**
 * "How many relations reach this node?" — the cardinality half of a grammar.
 *
 * One pass to count, one pass to judge. For every element carrying the declared
 * edge role, the persisted `source → target` pair adds one OUT to its source and
 * one IN to its target; then every subject node is confronted with the bounds
 * its rule declares.
 *
 * ## What it stays silent about, and why each one matters
 *
 * - **an edge with a free end** — it relates nothing, so it is not evidence of a
 *   node being connected. A link the user has grabbed and not yet dropped must
 *   not make a start event legal for the length of the gesture;
 * - **an end that is not a subject of this rule** — nothing to say about it;
 * - **a rule declaring no bound at all** — it asks nothing. It warns once, since
 *   data that can never fire and never says why is the worst thing declarative
 *   data can do.
 *
 * ## An end whose element is GONE, and why this family keeps the other half
 *
 * A dangling id counts against nobody, but the edge is not dropped: the node at
 * the surviving end really does have one relation leaving it, and no gesture the
 * user makes on THAT node changes the fact. This family counts the ends, never
 * the survivors.
 *
 * A deliberate divergence from the three families whose subject is the RELATION
 * — `relative-order-along-axis`, `relation-endpoints`, `edge-locality` — which
 * drop such an edge whole, because a sentence with a missing half is not a
 * sentence anybody can be told about. A COUNT has no such problem, and neither
 * does the traversal in {@link evaluateReachability}, which follows the arc to
 * an element that is not there and simply never reaches anything by it. Two
 * different questions, two different readings of the same broken pair.
 *
 * A SELF-LOOP counts on both sides: the node genuinely has one edge leaving and
 * one arriving, and that is what the document says. Whether a loop is legitimate
 * at all is `relation-endpoints`' question, asked with its own flag, and a
 * count that quietly ignored loops would let one launder a node past a `maxOut`.
 *
 * ## One finding per node
 *
 * The bounds are tested in a fixed order — in, then out; fewest, then most; and
 * {@link EdgeDegreeDef.eitherMin} LAST — and the first one that fails is the
 * finding. Five badges on one symbol for one situation is pedantry the canvas
 * cannot afford; the same argument `relation-endpoints` makes about not
 * indicting an edge twice.
 *
 * The disjunction goes last on purpose. A per-direction bound names the side the
 * user has to act on, and "nothing arrives here" is a more useful sentence than
 * "neither side has enough"; the disjunction only speaks when the four
 * conjunctive bounds have nothing to say. It is orthogonal to them, not a
 * substitute: a rule may cap one side and still ask for two on either.
 *
 * ## Cost
 *
 * Linear in the elements plus linear in the EDGES, with one hash lookup per end.
 * No pair-wise sweep and no closure: the rule is about the relations somebody
 * drew, never about the ones they could have drawn.
 */
function evaluateEdgeDegree(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[],
  incremental?: IncrementalContext,
  aliases?: EndAliases
): Violation[] {
  const subjectRole = rule.appliesTo;
  const degree = rule.degree;
  if (subjectRole === undefined || degree === undefined) return [];

  const { minIn, maxIn, minOut, maxOut, eitherMin } = degree;
  // A pattern satisfied by every node — one supplying no bound at all — would
  // indict the whole board, which is the loudest possible way for a typo in the
  // data to be wrong. Dropped rather than honoured, and said once.
  const pattern = degree.forbidPattern;
  const patternBounds =
    pattern === undefined
      ? null
      : (
          [
            ['in', '>=', pattern.minIn],
            ['in', '<=', pattern.maxIn],
            ['out', '>=', pattern.minOut],
            ['out', '<=', pattern.maxOut],
          ] as const
        ).filter(([, , value]) => value !== undefined);
  if (patternBounds !== null && patternBounds.length === 0) {
    warnOnce(
      `edge-degree rule "${rule.id}" declares a forbidden pattern with no ` +
        `bound in it, which every node matches — the pattern is dropped.`
    );
  }
  const forbidden =
    patternBounds !== null && patternBounds.length > 0 ? patternBounds : null;

  if (
    minIn === undefined &&
    maxIn === undefined &&
    minOut === undefined &&
    maxOut === undefined &&
    eitherMin === undefined &&
    forbidden === null
  ) {
    warnOnce(
      `edge-degree rule "${rule.id}" declares no bound at all — the rule is ` +
        `not evaluated.`
    );
    return [];
  }

  interface Subject {
    el: GfxPrimitiveElementModel;
    in: number;
    out: number;
  }
  // In the surface's own walk order, so a board reports its offending nodes the
  // same way every other element-local family does.
  const subjects: Subject[] = [];
  const bySubjectId = new Map<string, Subject>();
  const edges: GfxPrimitiveElementModel[] = [];
  for (const el of elements) {
    // Cheapest possible exit for a neutral element: no role, no evaluation.
    if (el.role === undefined) continue;
    if (roleIsA(el.role, subjectRole, rule.roles)) {
      const subject: Subject = { el, in: 0, out: 0 };
      subjects.push(subject);
      bySubjectId.set(el.id, subject);
    }
    if (roleIsA(el.role, degree.edgeRole, rule.roles)) edges.push(el);
  }
  if (subjects.length === 0) return [];

  for (const edge of edges) {
    const ends = rawEndpointIds(edge, aliases);
    if (ends === null) continue;
    const source = bySubjectId.get(ends[0]);
    if (source !== undefined) source.out += 1;
    const target = bySubjectId.get(ends[1]);
    if (target !== undefined) target.in += 1;
  }

  // Only resolved when something is actually wrong: a conformant board is the
  // common case and must not pay for the frames it never names.
  let backgrounds: BackgroundInstance[] | null = null;

  // Subjects filter here; the DEGREE counts above are tallied over every edge
  // on the surface, or a node's degree would be the degree of its neighbourhood.
  const judged = incremental?.subjects;
  const violations: Violation[] = [];
  for (const subject of subjects) {
    if (judged !== undefined && !judged.has(subject.el.id)) continue;
    const words =
      minIn !== undefined && subject.in < minIn
        ? (degree.tooFewIn ?? rule)
        : maxIn !== undefined && subject.in > maxIn
          ? (degree.tooManyIn ?? rule)
          : minOut !== undefined && subject.out < minOut
            ? (degree.tooFewOut ?? rule)
            : maxOut !== undefined && subject.out > maxOut
              ? (degree.tooManyOut ?? rule)
              : // LAST, and deliberately: a per-direction bound names the side
                // the user has to act on, which is a more useful sentence than
                // "neither side". The disjunction only speaks when the four
                // above have nothing to say.
                eitherMin !== undefined &&
                  subject.in < eitherMin &&
                  subject.out < eitherMin
                ? (degree.neither ?? rule)
                : // LAST of all, for the same reason: a bound that failed names
                  // what is missing, and a forbidden zone names a shape. When
                  // both have something to say, the missing thing is the more
                  // actionable half.
                  forbidden !== null &&
                    forbidden.every(([side, test, value]) =>
                      test === '>='
                        ? subject[side] >= value!
                        : subject[side] <= value!
                    )
                  ? (pattern ?? rule)
                  : null;
    if (words === null) continue;

    backgrounds ??= backgroundsOf(rule, elements);
    const frameId = attributeBackground(
      subject.el.elementBound,
      backgrounds
    )?.id;
    violations.push(raise(rule, [subject.el.id], frameId, words));
  }
  return violations;
}

/**
 * "How many of these does one frame hold?" — existence and uniqueness.
 *
 * The tally is per INSTANCE and anchored ON it, exactly like
 * {@link evaluateMajorityFact}: a board carrying three pools holds three
 * independent answers, the bracket lands on the pool the answer is about, and
 * the `map` exemption scope therefore covers that pool and no other.
 *
 * ## Containment, and only containment
 *
 * A subject belongs to the frame whose plot contains its CENTRE
 * ({@link plotContaining}) — deliberately not `attributeBackground`'s
 * nearest-fallback, which would let a start event floating beside a pool satisfy
 * "this pool has a start event". A subject inside no frame at all is counted by
 * nobody, and whether that is itself a mistake is `element-in-background`'s
 * question.
 *
 * ## Silence
 *
 * - **no frame on the board** — nothing to count into. An artefact on blank
 *   canvas is a sketch, and a process sketched before its pool was drawn must
 *   not light up;
 * - **a rule declaring neither bound** — it asks nothing, and warns once;
 * - **a frame the GUARD has not armed** — see {@link RoleCountDef.ifPresent}.
 *   Not judged, rather than judged and found compliant: a conditional
 *   requirement says nothing at all about the case its condition excludes.
 *
 * An EMPTY frame is not silence: a pool holding no start event is precisely what
 * `min` is for, so every instance gets an entry before the walk, not when a
 * subject happens to land on it. The guard is what turns that back into silence
 * for a notation where the artefact is optional on its own.
 *
 * ## Cost
 *
 * One pass over the elements, one plot per frame, one containment test per
 * subject per frame — the frames are counted in units, so this is constant per
 * element in practice, like every other attribution in this file.
 */
function evaluateRoleCount(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[],
  incremental?: IncrementalContext
): Violation[] {
  const count = rule.roleCount;
  if (count === undefined) return [];
  if (missingFrameRole(rule, 'role-count')) return [];
  const { min, max } = count;
  if (min === undefined && max === undefined) {
    warnOnce(
      `role-count rule "${rule.id}" declares neither a minimum nor a maximum ` +
        `— the rule is not evaluated.`
    );
    return [];
  }

  const frames = framePlots(rule, elements);
  // No frame on the board: nothing for the count to be about.
  if (frames.length === 0) return [];

  const tally = new Map<string, number>();
  for (const frame of frames) tally.set(frame.instance.id, 0);
  // The frames the GUARD has armed. Left null by a rule that declares none, so
  // an unguarded rule allocates nothing and reads nothing extra per element.
  const guard = count.ifPresent;
  const armed = guard === undefined ? null : new Set<string>();

  for (const el of elements) {
    // Cheapest possible exit for a neutral element: no role, no evaluation.
    if (el.role === undefined) continue;
    const counts =
      count.exact === true
        ? el.role === count.subject
        : roleIsA(el.role, count.subject, rule.roles);
    // Not `else if`: nothing forbids a vocabulary where the guard role and the
    // counted role overlap, and an element that is both must arm the frame AND
    // be counted in it. Two independent questions about one element.
    const arms = guard !== undefined && roleIsA(el.role, guard, rule.roles);
    if (!counts && !arms) continue;

    // Resolved once for both questions: the containment walk is the expensive
    // half, and an element that is subject and guard at once must not pay twice.
    const frame = plotContaining(centreOf(el.elementBound), frames);
    // Off every frame: it neither counts towards a requirement nor arms one.
    // An artefact floating beside a pool is a draft, on both readings.
    if (frame === null) continue;
    if (counts) tally.set(frame.id, (tally.get(frame.id) ?? 0) + 1);
    if (arms) armed!.add(frame.id);
  }

  // Subjects filter below; the TALLY above stays whole — a count over a dirty
  // subset is not a count. The subject here is the FRAME, which is what the
  // finding is raised on.
  const judged = incremental?.subjects;
  const violations: Violation[] = [];
  // Sorted, so a board with several offending frames always reports them the
  // same way whichever order the surface happened to be walked in.
  for (const id of [...tally.keys()].sort()) {
    if (judged !== undefined && !judged.has(id)) continue;
    // A frame the guard has not armed is not judged at all — not walked, not
    // found compliant. That is the difference between "this notation requires
    // one" and "this notation requires one WHEN the other is there".
    if (armed !== null && !armed.has(id)) continue;
    const held = tally.get(id)!;
    const words =
      min !== undefined && held < min
        ? (count.tooFew ?? rule)
        : max !== undefined && held > max
          ? (count.tooMany ?? rule)
          : null;
    if (words === null) continue;
    violations.push(raise(rule, [id], id, words));
  }
  return violations;
}

/**
 * "Does this relation stay inside one frame, or cross between two?"
 *
 * The third family whose subject is a RELATION, and the only one that reads the
 * frames rather than the roles: a sequence flow belongs to one pool, a message
 * flow exists only between two. The two ends carry the same roles in the legal
 * case and the illegal one, so nothing but the attribution can tell them apart.
 *
 * Each END is attributed on its own, by the centre of ITS element and never by
 * the edge's box — the box of a link between two pools spans both of them and
 * would answer whichever question was asked of it.
 *
 * ## What it stays silent about, and why each one matters
 *
 * - **no frame on the board** — a process sketched before anybody drew a pool is
 *   a sketch, and this is the family a poolless board would otherwise light up
 *   from end to end;
 * - **an edge with a free end, or an end whose element is gone** — it relates
 *   nothing;
 * - **a self-loop** — one element compared with itself is always in its own
 *   frame, so it says nothing about locality either way; whether a loop is legal
 *   at all is `relation-endpoints`' question ({@link boundEnds});
 * - **an end inside NO frame** — the decisive one, and it is the same
 *   proportionality {@link RelationEndpointsDef.allowed}'s alphabet applies: a
 *   task dropped beside the pool is a draft, and a tool that answered "that flow
 *   leaves the pool" would be indicting the act of sketching.
 *
 * ## The finding names the edge AND its two ends
 *
 * The `relative-order-along-axis` and `relation-endpoints` precedent, for the
 * same reason: the finding has two honest resolutions — move the artefact into
 * the frame it belongs to, or re-point the link — and the second is only
 * reachable from the edge. It is attributed to the SOURCE's frame, like every
 * other relation finding in this file.
 *
 * ## Cost
 *
 * Linear in the elements plus linear in the edges, with the plots resolved once
 * per frame.
 */
function evaluateEdgeLocality(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[],
  incremental?: IncrementalContext,
  aliases?: EndAliases
): Violation[] {
  const locality = rule.locality;
  if (locality === undefined) return [];
  if (missingFrameRole(rule, 'edge-locality')) return [];

  const frames = framePlots(rule, elements);
  // No frame on the board, no locality to be in or out of.
  if (frames.length === 0) return [];

  const byId = new Map<string, GfxPrimitiveElementModel>();
  const edges: GfxPrimitiveElementModel[] = [];
  for (const el of elements) {
    byId.set(el.id, el);
    // Cheapest possible exit for a neutral element: no role, no evaluation.
    if (el.role === undefined) continue;
    if (roleIsA(el.role, locality.edgeRole, rule.roles)) edges.push(el);
  }
  if (edges.length === 0) return [];

  const same = locality.mode === 'same-background';

  // Subjects filter here; the `byId` index and the frame plots above stay whole.
  const judged = incremental?.subjects;
  const violations: Violation[] = [];
  for (const edge of edges) {
    if (judged !== undefined && !judged.has(edge.id)) continue;
    const ends = boundEnds(edge, aliases);
    if (ends === null) continue;
    const [sourceId, targetId] = ends;
    const source = byId.get(sourceId);
    const target = byId.get(targetId);
    if (source === undefined || target === undefined) continue;

    const sourceFrame = plotContaining(centreOf(source.elementBound), frames);
    if (sourceFrame === null) continue;
    const targetFrame = plotContaining(centreOf(target.elementBound), frames);
    if (targetFrame === null) continue;

    // Conformant when the two ends agree with the mode: one instance for
    // `same-background`, two for `cross-background`.
    const together = sourceFrame.id === targetFrame.id;
    if (together === same) continue;

    violations.push(
      raise(rule, namedElements([edge.id, sourceId, targetId]), sourceFrame.id)
    );
  }
  return violations;
}

/**
 * "Can you get here from the start?" — the orphan question.
 *
 * The first family that builds a GRAPH. Every element carrying the declared edge
 * role contributes one directed arc, `source → target`, read off the persisted
 * pair and never off the geometry; a breadth-first walk leaves from every root
 * at once; and every subject the walk never reached is a finding.
 *
 * ## Silence when there is no root
 *
 * TOTAL, and it is the load-bearing decision of this family. A process with no
 * start event has every one of its tasks unreachable, so the rule would answer
 * an empty board with one finding per artefact on it — a wall of brackets whose
 * single real cause is a missing start event, which is `role-count`'s question
 * and is already asked once, on the frame. One mistake, one sentence.
 *
 * A root is seeded into the visited set, which is also what makes "a root is
 * never its own orphan" fall out rather than needing a second test.
 *
 * ## Two readings of "root"
 *
 * {@link ReachabilityDef.implicitRoots} adds the subjects nothing points at to
 * the set the walk leaves from — the second, silent way a notation with an
 * optional start marker says "the work begins here". Under it the gate above
 * means "no root of EITHER kind", and what is left is every subject that has an
 * incoming counted edge and that no root reaches: a ring entered from nowhere,
 * and a subject fed only by an edge whose own source the walk never leaves from
 * (a dangling id, or an element outside both roles). See that field for why the
 * second one is reported here and fixed elsewhere.
 *
 * The two readings share every line but the seeding, deliberately: the answer to
 * "can you get here" must not depend on which one a framework picked — including
 * for that second shape, which behaves identically either way.
 *
 * ## Direction, and the arcs it does not add
 *
 * The walk follows arcs FORWARD only. "Reachable from the start" is a statement
 * about the direction the process runs in; a task that only points BACK at the
 * chain is exactly the mistake this exists to find, and an undirected walk would
 * certify it. An edge with a free end, or an end whose element is gone, adds no
 * arc — it connects nothing.
 *
 * ## Cost, and the incremental story
 *
 * O(V + E): one indexing pass, one adjacency build, one traversal that visits
 * each node and each arc at most once.
 *
 * An {@link IncrementalContext} is deliberately NOT honoured, and could not
 * usefully be: reachability is a GLOBAL property, so re-pointing a single edge
 * can orphan or rescue an arbitrary number of nodes nowhere near it, and any
 * dirty edge invalidates the whole answer. A framework that finds the traversal
 * too expensive for the drawing path declares its rule `'on-demand'` — the
 * moment is the rule's to choose ({@link ValidationMoment}), and this family
 * stays agnostic about which one it is evaluated at.
 */
function evaluateReachability(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[],
  _incremental?: IncrementalContext,
  aliases?: EndAliases
): Violation[] {
  const def = rule.reachability;
  if (def === undefined) return [];

  const subjects: GfxPrimitiveElementModel[] = [];
  const edges: GfxPrimitiveElementModel[] = [];
  // Seeded with the roots, which is what makes a root that is also a subject
  // reachable by definition rather than by a second test.
  const visited = new Set<string>();
  const queue: string[] = [];
  for (const el of elements) {
    // Cheapest possible exit for a neutral element: no role, no evaluation.
    if (el.role === undefined) continue;
    if (roleIsA(el.role, def.rootRole, rule.roles)) {
      if (!visited.has(el.id)) {
        visited.add(el.id);
        queue.push(el.id);
      }
    }
    if (roleIsA(el.role, def.subjectRole, rule.roles)) subjects.push(el);
    if (roleIsA(el.role, def.edgeRole, rule.roles)) edges.push(el);
  }
  if (subjects.length === 0) return [];

  const implicit = def.implicitRoots === true;
  // Under the declared-roots-only reading the gate is answerable before a
  // single arc is built, which is the cheapest exit this family has. The
  // implicit reading cannot take it: whether there is a root at all is a fact
  // about the ARCS, so it has to wait for them.
  if (!implicit && queue.length === 0) return [];

  const next = new Map<string, string[]>();
  // Every element some arc points AT — tracked only for the implicit reading,
  // which is the only one that needs an in-degree. A board on the declared
  // reading allocates nothing.
  const pointedAt = implicit ? new Set<string>() : null;
  for (const edge of edges) {
    const ends = rawEndpointIds(edge, aliases);
    if (ends === null) continue;
    const outgoing = next.get(ends[0]);
    if (outgoing === undefined) next.set(ends[0], [ends[1]]);
    else outgoing.push(ends[1]);
    pointedAt?.add(ends[1]);
  }

  if (pointedAt !== null) {
    // A subject nothing points at IS a beginning — see
    // {@link ReachabilityDef.implicitRoots}. In the surface's walk order, and
    // through the same `visited` guard the declared roots use, so a subject
    // that is also a declared root is seeded exactly once.
    //
    // A SELF-LOOP disqualifies its own node, and rightly: something does point
    // at it. A ring of one is the smallest instance of the only defect this
    // reading still reports.
    for (const el of subjects) {
      if (pointedAt.has(el.id) || visited.has(el.id)) continue;
      visited.add(el.id);
      queue.push(el.id);
    }
  }

  // THE GATE: no root of EITHER kind on the board, so nothing is unreachable —
  // see above. Under the implicit reading a board reaches this only when every
  // one of its subjects is pointed at, i.e. when they all sit in rings entered
  // from nowhere, and the question genuinely does not arise.
  if (queue.length === 0) return [];

  // Breadth-first from every root at once. `head` walks the queue instead of
  // `shift()`ing it: a shift is O(n) on a real array, which would turn an
  // O(V + E) traversal quadratic on the one board big enough to notice.
  for (let head = 0; head < queue.length; head++) {
    const outgoing = next.get(queue[head]);
    if (outgoing === undefined) continue;
    for (const id of outgoing) {
      if (visited.has(id)) continue;
      visited.add(id);
      queue.push(id);
    }
  }

  // Only resolved when something is actually wrong — the conformant board pays
  // nothing for the frames it never names.
  let backgrounds: BackgroundInstance[] | null = null;

  const violations: Violation[] = [];
  for (const el of subjects) {
    if (visited.has(el.id)) continue;
    backgrounds ??= backgroundsOf(rule, elements);
    const frameId = attributeBackground(el.elementBound, backgrounds)?.id;
    violations.push(raise(rule, [el.id], frameId));
  }
  return violations;
}

/**
 * Zero-width characters: present in the string, absent from the page.
 *
 * A name made of one of these is a name nobody can read, and a user who pasted
 * one has an artefact that LOOKS unnamed and validates as named — the worst of
 * both, and impossible to debug from the canvas. `trim()` does not remove them
 * (they are not `WhiteSpace` in the spec), so they are stripped first.
 *
 * ESCAPED, never written as the characters themselves. A class holding the raw
 * code points is invisible in every diff, review UI and editor — which makes it
 * the one constant in this file that can be silently changed by a linter, a
 * paste or a codemod that strips zero-width characters, with nothing on screen
 * to show it happened. The escapes are: zero-width space, zero-width
 * non-joiner, zero-width joiner, word joiner, and the byte-order mark.
 */
const INVISIBLE_CHARS = /[\u200B-\u200D\u2060\uFEFF]/g;

/**
 * Whether a non-string value knows how to render ITSELF as text, as opposed to
 * inheriting `Object.prototype.toString` and answering `'[object Object]'`.
 *
 * The duck-typed test for "this is a text-bearing model": a `Y.Text` overrides
 * `toString`, and so does every wrapper the canvas could plausibly store in that
 * slot. A plain object does not, and neither does a number.
 *
 * An ARRAY is excluded even though it overrides `toString`, and that is the case
 * worth spelling out: a raw delta list is the shape a text most plausibly
 * degrades into, and `String([{ insert: 'x' }])` is `'[object Object]'` all over
 * again. A list of runs is not a name; a model that can render one is.
 */
function rendersAsText(value: unknown): boolean {
  if (typeof value !== 'object' || Array.isArray(value)) return false;
  const own = (value as { toString?: unknown }).toString;
  return typeof own === 'function' && own !== Object.prototype.toString;
}

/**
 * The words an element carries, or `''` — the EXTRACTION alone, with no opinion
 * on whether having none is a mistake.
 *
 * Duck-typed on `text`, exactly like {@link elementPath} and
 * {@link rawEndpointIds} are on their own properties, and for the same reason:
 * the engine knows roles and geometry and must not import an element model. That
 * one property is what a shape's `Y.Text`, a connector's label and a free text
 * element all expose, and `String()` is what turns any of them into the content
 * — the same conversion {@link textInkBound} has always relied on.
 *
 * NFC first, for the reason that function gives: the same name typed here and
 * pasted from elsewhere can arrive as the same glyphs in a different number of
 * code points. Then the invisibles, then the whitespace. What is left is what a
 * reader would see.
 *
 * ## What is not a name
 *
 * A value that is neither a string nor something that knows how to render itself
 * as one. `String({})` is `'[object Object]'` — eleven visible characters, which
 * would make an artefact carrying a malformed `text` read as NAMED, and named
 * with a word the user can neither see nor delete.
 *
 * `text` comes off a `Y.Map`, so it is whatever a peer or an importer wrote —
 * the same threat model {@link elementExceptions} guards with its `Array.isArray`
 * and {@link declaresRole} with its `Object.hasOwn`. The test is for an own
 * `toString`, which a `Y.Text` has and a plain object does not: it accepts every
 * shape the canvas actually stores without this file importing one of them.
 */
function elementLabel(el: unknown): string {
  const text = (el as { text?: unknown }).text;
  if (text == null) return '';
  if (typeof text !== 'string' && !rendersAsText(text)) return '';
  return String(text).normalize('NFC').replace(INVISIBLE_CHARS, '').trim();
}

/**
 * The words of the subject's GROUPED sibling carrying `labelRole`, or `''` —
 * the second half of {@link LabelPresenceDef.labelRole}, and the engine-side
 * twin of `readName` in `reading.ts`: same reading, same order (the first
 * member with visible words wins), so the panel and the check-up never disagree
 * about whether an event is named.
 *
 * Duck-typed on `group.childElements` rather than `instanceof`, because this
 * file imports no model. `group` is a getter walking the element's surface and
 * throws on an element attached to none; a check-up must never throw, so that
 * reads as "not grouped", which is "no sibling", which is "no name".
 */
function groupedLabel(
  el: GfxPrimitiveElementModel,
  labelRole: RoleId,
  roles: RoleDefs
): string {
  let group: unknown;
  try {
    group = (el as { group?: unknown }).group;
  } catch {
    return '';
  }
  const members = (group as { childElements?: unknown } | null | undefined)
    ?.childElements;
  if (!Array.isArray(members)) return '';
  const carriesLabelRole = (member: unknown): boolean => {
    if (member == null || member === el) return false;
    const role = (member as { role?: unknown }).role;
    return typeof role === 'string' && roleIsA(role, labelRole, roles);
  };
  return (
    (members as unknown[])
      .filter(carriesLabelRole)
      .map(elementLabel)
      .find(words => words !== '') ?? ''
  );
}

/**
 * "Does this artefact say what it is?"
 *
 * The first family that reads an element's WORDS. Every other one asks about
 * geometry, roles or relations, all of which a reader can partly infer from the
 * drawing; a box with nothing written in it is the one defect nothing recovers.
 *
 * ## What counts as absent
 *
 * No `text` at all, an empty one, one that is only whitespace, and one that is
 * only invisible code points — see {@link elementLabel}. Anything a reader would
 * see is a label, however short: judging the QUALITY of a name is not this
 * family's business and probably nobody's.
 *
 * ## A grouped name
 *
 * With {@link LabelPresenceDef.labelRole} declared, an empty subject is still
 * named when a member of its group carrying that role has visible words — R38's
 * external label (`docs/adr/0029`). An ungrouped subject, or a group without
 * such a member, is unnamed. See {@link groupedLabel}; the incremental limit it
 * carries is spelled on the field.
 *
 * ## Silence
 *
 * The usual proportionality: an element with no role is not a subject, and a
 * board carrying no subject raises nothing. There is no frame requirement —
 * {@link ValidationRule.backgroundRole} buys attribution only, the `no-overlap`
 * pattern, so a rule may name a frame to give its findings somewhere to be
 * waived and need not.
 *
 * ## The moment, and why a framework should think about it
 *
 * Naming is the one property a user changes by TYPING, one character at a time.
 * `text` is verdict-bearing only for a framework that registers a real-time rule
 * of this family — {@link verdictPropsOf} adds it then and only then — so a rule
 * declared `'on-demand'` costs the drawing path nothing at all, and a real-time
 * one wakes the debounced evaluation on every keystroke in every shape on the
 * board. Both are supported; the second is a choice a framework should make
 * deliberately.
 *
 * ## Cost
 *
 * One pass, one `text` read per subject. Linear, and paid only by the elements
 * carrying the subject role.
 */
function evaluateLabelPresence(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[],
  incremental?: IncrementalContext
): Violation[] {
  const subjectRole = rule.appliesTo;
  const label = rule.label;
  if (subjectRole === undefined || label === undefined) return [];
  if (label.present !== true) return [];

  // Only resolved when something is actually wrong — a named board pays nothing
  // for the frames it never has to name.
  let backgrounds: BackgroundInstance[] | null = null;

  // Subjects filter here; nothing above it is an index this family shares.
  const judged = incremental?.subjects;
  const violations: Violation[] = [];
  for (const el of elements) {
    if (judged !== undefined && !judged.has(el.id)) continue;
    // Cheapest possible exit for a neutral element: no role, no evaluation.
    if (el.role === undefined) continue;
    if (!roleIsA(el.role, subjectRole, rule.roles)) continue;
    if (elementLabel(el) !== '') continue;
    if (
      label.labelRole !== undefined &&
      groupedLabel(el, label.labelRole, rule.roles) !== ''
    ) {
      continue;
    }

    backgrounds ??= backgroundsOf(rule, elements);
    const frameId = attributeBackground(el.elementBound, backgrounds)?.id;
    violations.push(raise(rule, [el.id], frameId));
  }
  return violations;
}

/**
 * WHERE each {@link LabelTarget} is actually written, in order of preference.
 *
 * The one place in this file that names a connector's end-label props:
 * `sourceLabel` / `targetLabel`, the flat `Y.Text` fields `docs/adr/0020`
 * chose (mirroring the centre label's `text`). {@link labelSource} also
 * tolerates a nested `{ text }` under the same key — the shape an importer's
 * serialized props or a host that modelled the end label as one object would
 * hand it — so the rule does not break the day the model is reshaped, the same
 * duck-typing discipline {@link elementLabel} and {@link rawEndpointIds}
 * already hold.
 *
 * Own-property reads only, through {@link labelSource}: these come off a Y.Map
 * and are whatever a peer or an importer wrote.
 */
const LABEL_PROPS: Readonly<
  Record<Exclude<LabelTarget, 'end-labels'>, readonly string[]>
> = {
  'center-label': ['text'],
  'source-label': ['sourceLabel'],
  'target-label': ['targetLabel'],
};

/**
 * The RAW words of one of an element's labels — newlines and all, `''` when it
 * carries none.
 *
 * {@link elementLabel} one step earlier: it trims, because "is there anything
 * here" is the only question that family asks. This family has to keep the line
 * structure, since a compartment is a LIST and the trimming happens per line.
 */
function labelSource(el: unknown, target: LabelTarget): string {
  if (target === 'end-labels') {
    // The two ends, one per line — see {@link LabelTarget}. An end carrying
    // nothing contributes no line rather than an empty one, so a connector
    // labelled at one end alone is one subject and not two.
    return [labelSource(el, 'source-label'), labelSource(el, 'target-label')]
      .filter(text => text.trim() !== '')
      .join('\n');
  }
  const props = el as Record<string, unknown>;
  for (const key of LABEL_PROPS[target]) {
    const raw = props[key];
    if (raw == null) continue;
    if (typeof raw === 'string') return raw;
    if (rendersAsText(raw)) return String(raw);
    // A nested end label — `{ text: Y.Text, xywh }` — read exactly one level
    // deep. Deeper would be guessing at a shape nobody declared.
    const nested = (raw as { text?: unknown }).text;
    if (typeof nested === 'string') return nested;
    if (nested != null && rendersAsText(nested)) return String(nested);
  }
  return '';
}

/**
 * §9.2.4's elision marker, in both spellings. A line that says "there are more
 * of these, not shown" is notation, and indicting it would indict the author for
 * having said so.
 */
const ELISION = new Set(['...', '…']);

/**
 * The lines of a label that SAY something — trimmed, normalised, in order.
 *
 * Deliberately the same three rules `gfx/uml/src/grammar.ts` `parseCompartment`
 * holds (trim, drop blanks, drop the ellipsis), plus the invisible-code-point
 * strip {@link elementLabel} does: a line of zero-width joiners is a line the
 * reader cannot see, and handing it to a parser would indict the author for
 * something invisible on both the canvas and the finding.
 *
 * `perLine === false` folds the whole label into ONE subject — the trimmed text,
 * newlines kept — which is the reading a transition label or a multiplicity
 * wants: it is one expression, not a list.
 */
function syntaxLines(text: string, perLine: boolean): string[] {
  const clean = text.normalize('NFC').replace(INVISIBLE_CHARS, '');
  const lines = perLine ? clean.split('\n') : [clean];
  return lines
    .map(line => line.trim())
    .filter(line => line.length > 0 && !ELISION.has(line));
}

/**
 * How much of an offending line the finding's own sentence repeats.
 *
 * A compartment line is normally short, and a pasted one is occasionally a
 * paragraph. The fallback sentence ends up in a bubble eight units tall, so the
 * quotation is capped and elided rather than allowed to set the width of the
 * panel.
 */
const QUOTED_LINE_MAX = 80;

function quoteLine(line: string): string {
  return line.length <= QUOTED_LINE_MAX
    ? line
    : `${line.slice(0, QUOTED_LINE_MAX - 1)}…`;
}

/**
 * "Is this written the way the notation writes it?"
 *
 * {@link evaluateLabelPresence} asks whether the artefact says anything; this
 * asks whether what it says PARSES. The walk is the same walk — subjects by
 * role, frame attribution through {@link ValidationRule.backgroundRole}, one
 * finding per offending element — and everything that makes the verdict is in
 * the function the framework shipped ({@link LabelSyntaxDef}).
 *
 * ## One finding per ELEMENT, naming the FIRST bad line
 *
 * Not one per line, and the reason is what a compartment looks like halfway
 * through being typed: six lines of a class's attributes with three of them
 * unfinished is three brackets on one text element, three entries in the panel
 * and one thing to fix. The first offending line is the one the author is going
 * to look at, so it is the one the sentence names.
 *
 * The finding keeps the RULE's `messageKey` and quotes the line in the
 * FALLBACK, which is the honest limit of this engine: a finding carries no
 * message parameters, so a host translating the key gets the rule's own
 * sentence and not the line. Recorded in `docs/adr/0021` rather than worked
 * around here — inventing a parameter channel for one family would be a change
 * to every family's contract.
 *
 * ## Silence
 *
 * The usual proportionality, and one addition. An element with no role is not a
 * subject; a label with no visible line is nothing to parse (that is
 * `label-presence`'s question, and a framework asking both asks them with two
 * rules); a blank line and an ellipsis are notation. And a rule whose `parse` is
 * not a function evaluates nothing at all and warns once — see the header of
 * {@link LabelSyntaxDef} on why that case exists.
 *
 * ## Cost
 *
 * One label read and one `parse` per line, paid only by the elements carrying
 * the subject role. Linear in the WORDS on the board rather than in its
 * elements, which is the first time this file can say that — and the reason
 * every rule of the family this library ships is `audit`, hence on-demand
 * (PF7.6), hence off the drawing path entirely.
 */
function evaluateLabelSyntax(
  rule: ValidationRule,
  elements: readonly GfxPrimitiveElementModel[],
  incremental?: IncrementalContext
): Violation[] {
  const subjectRole = rule.appliesTo;
  const syntax = rule.labelSyntax;
  if (subjectRole === undefined || syntax === undefined) return [];
  if (typeof syntax.parse !== 'function') {
    warnOnce(
      `label-syntax rule "${rule.id}" carries no parse function — a rule of ` +
        `this family holds its framework's own grammar and cannot be ` +
        `serialized; the rule is not evaluated.`
    );
    return [];
  }

  const target = syntax.target ?? 'center-label';
  const perLine = syntax.perLine ?? true;

  // Only resolved when something is actually wrong — a board spelled correctly
  // pays nothing for the frames it never has to name.
  let backgrounds: BackgroundInstance[] | null = null;

  const judged = incremental?.subjects;
  const violations: Violation[] = [];
  for (const el of elements) {
    if (judged !== undefined && !judged.has(el.id)) continue;
    // Cheapest possible exit for a neutral element: no role, no evaluation.
    if (el.role === undefined) continue;
    if (!roleIsA(el.role, subjectRole, rule.roles)) continue;

    const lines = syntaxLines(labelSource(el, target), perLine);
    let offending: { line: string; reason?: string } | null = null;
    for (const line of lines) {
      const verdict = syntax.parse(line);
      if (verdict.ok) continue;
      offending = {
        line,
        ...(verdict.reason ? { reason: verdict.reason } : {}),
      };
      break;
    }
    if (offending === null) continue;

    const quoted = quoteLine(offending.line);
    const words: RuleMessage = {
      messageKey: rule.messageKey,
      ...(rule.messageFallback !== undefined
        ? {
            messageFallback:
              offending.reason === undefined
                ? `${rule.messageFallback} “${quoted}”`
                : `${rule.messageFallback} “${quoted}” — ${offending.reason}.`,
          }
        : {}),
      ...(rule.suggestionKey !== undefined
        ? { suggestionKey: rule.suggestionKey }
        : {}),
      ...(rule.suggestionFallback !== undefined
        ? { suggestionFallback: rule.suggestionFallback }
        : {}),
    };

    backgrounds ??= backgroundsOf(rule, elements);
    const frameId = attributeBackground(el.elementBound, backgrounds)?.id;
    // The TEXT element, and nothing else. A UML compartment belongs to a group
    // and the mark is drawn on that group already ({@link anchorOf}) — the
    // group carries no role, is never evaluated, and by the same contract never
    // appears in a finding's `elementIds`.
    violations.push(raise(rule, [el.id], frameId, words));
  }
  return violations;
}

/**
 * What a caller knows about a change, when it knows anything.
 *
 * `dirty` is every element id added, removed or updated since the findings in
 * `previous` were computed. Handed in only by the manager's debounced path,
 * where exactly that is known; every other caller — the first evaluation, a
 * gesture that must land immediately, the bench, a test — evaluates in full.
 *
 * Since PF5.4 the THIRTEEN families that are not `'surface'` honour it, and not
 * one of them computes what it means: {@link runRules} derives the SUBJECTS
 * each rule must judge from {@link dirtyClosure} — which reads {@link scopeOf}
 * and nothing else — and hands them down. A family's whole part in this is one
 * early `continue` in the loop it raises from; its indexes still span the
 * surface, or an edge whose far end is outside the subset would look dangling
 * and a majority would be counted over a handful.
 *
 * The other three never see `subjects` and are not written to look for it, on
 * purpose: {@link evaluateNoOverlap} keeps the pair logic it has had since
 * PF5.13, and `attachment` and `reachability` are declared `'surface'` in
 * {@link RULE_SCOPES}, so they evaluate in full. Giving them a filter that
 * cannot fire would read as an invitation to narrow their table entry, which is
 * exactly the change that would make them wrong.
 */
export interface IncrementalContext {
  dirty: ReadonlySet<string>;
  previous: readonly Violation[];
  /**
   * The frames each element was attributed to at the PREVIOUS pass — the one
   * fact about a move that the current surface cannot reconstruct, since an
   * element that has left a frame no longer says where it was.
   *
   * The manager's memory ({@link frameMembership}). Absent — every caller but
   * the debounced path — the closure reads the current attribution alone, which
   * is safe for everything except a `'frame'`-scope verdict about the frame an
   * element has just LEFT, and that is precisely why the manager keeps it.
   */
  wasIn?: ReadonlyMap<string, readonly string[]>;
  /**
   * Filled by {@link runRules}, per rule: the subjects this evaluation must
   * JUDGE. Absent means judge everything — a full pass for this rule, which is
   * what a `'surface'` scope, a dirty frame and the crossover guard all resolve
   * to.
   *
   * Never set by a caller: it is an answer about ONE rule, and a context is
   * handed in for a whole pass.
   */
  subjects?: ReadonlySet<string>;
}

const RULE_FAMILIES: Record<
  RuleFamily,
  (
    rule: ValidationRule,
    elements: readonly GfxPrimitiveElementModel[],
    incremental?: IncrementalContext,
    aliases?: EndAliases
  ) => Violation[]
> = {
  'element-in-background': evaluateElementInBackground,
  'orientation-against-axis': evaluateOrientationAgainstAxis,
  attachment: evaluateAttachment,
  'no-overlap': evaluateNoOverlap,
  'tone-convention': evaluateToneConvention,
  'majority-fact': evaluateMajorityFact,
  'relative-order-along-axis': evaluateRelativeOrder,
  'relation-endpoints': evaluateRelationEndpoints,
  'element-in-zone': evaluateElementInZone,
  'edge-degree': evaluateEdgeDegree,
  'role-count': evaluateRoleCount,
  'edge-locality': evaluateEdgeLocality,
  reachability: evaluateReachability,
  'label-presence': evaluateLabelPresence,
  'label-syntax': evaluateLabelSyntax,
  'view-admissibility': evaluateViewAdmissibility,
  'border-proximity': evaluateBorderProximity,
};

/**
 * What a verdict of each family DEPENDS ON (PF5.3) — read off the evaluator
 * beside it, one line of justification each.
 *
 * `Record<RuleFamily, RuleScope>`, so a family added without an entry is a
 * BUILD error and never a silent `'surface'`. Nothing reads this table yet:
 * PF5.4 will compute its dirty-set closure from it, and a family that changes
 * what its evaluator reads has to change its line here on the same commit.
 *
 * Over-approximating is always SAFE — a wider scope re-evaluates more than it
 * had to. Under-approximating is a stale verdict, so a family whose evidence is
 * ambiguous is declared wider, not narrower.
 */
export const RULE_SCOPES: Record<RuleFamily, RuleScope> = {
  // Own bound against the frames; the frame it is nearest to is attribution only.
  'element-in-background': 'element',
  // Own direction against an axis the RULE declares; the frame is attribution only.
  'orientation-against-axis': 'element',
  // Widened from 'frame': the carriers it must be posed ON are collected from
  // the WHOLE surface, bounded by a tolerance and by no frame at all, so a
  // carrier moving anywhere can flip a subject's verdict.
  attachment: 'surface',
  // Pair-wise over every participant on the board; keeps its own dirty-set logic.
  'no-overlap': 'surface',
  // Element-local in fact — own colour props against the rule's declared palette
  // — but kept at the wider level: no evaluator has ever been narrowed by guess.
  'tone-convention': 'frame',
  // Tallies the fact over every subject attributed to one frame.
  'majority-fact': 'frame',
  // The edge, the bounds of the two elements it binds, and their common frame.
  'relative-order-along-axis': 'relations',
  // The ends' roles, plus the sibling edges on the same pair (duplicate,
  // exclusivity) — one hop through the two ends.
  'relation-endpoints': 'relations',
  // Own bound against the zones of the frame that contains it.
  'element-in-zone': 'element',
  // Counts every edge naming the node, wherever that edge is drawn.
  'edge-degree': 'relations',
  // Counts the subjects contained in one frame's plot, and reports ON the frame.
  'role-count': 'frame',
  // The edge and the frames containing its two ends.
  'edge-locality': 'relations',
  // Widened from 'frame': the traversal is over the WHOLE surface's arcs, and
  // its own header says any dirty edge invalidates the answer — re-pointing one
  // edge orphans or rescues nodes nowhere near it.
  reachability: 'surface',
  // Own words; the frame is attribution only.
  'label-presence': 'element',
  // Own words again, one question further on: the verdict is the framework's
  // parser applied to the subject's OWN label, line by line. Nothing about the
  // neighbourhood takes part — a compartment is right or wrong whatever is drawn
  // beside it, and an end label is read off the connector that carries it rather
  // than off what the connector joins.
  'label-syntax': 'element',
  // Own role against the level the containing view declares; kept at the wider
  // level for the same reason as `tone-convention`.
  'view-admissibility': 'frame',
  // Widened from 'element' for the reason `attachment` is: the carriers the
  // subject is measured against are collected from the WHOLE surface and bounded
  // by no frame, so a carrier moved, resized or deleted anywhere can flip a
  // subject's verdict — including from "on a border" to "on no carrier at all",
  // which is the difference between a finding and silence.
  'border-proximity': 'surface',
};

/**
 * The dependency scope in force for `rule`: the WIDER of its family's and its
 * own.
 *
 * Widening-only by construction rather than by a test — the answer is a
 * `Math.max` over two positions in {@link SCOPE_ORDER}, so a rule declaring a
 * narrower scope than its family simply does not get it.
 *
 * An unknown family — a serialized rule shipped by a host against a build that
 * does not have it — resolves to `'surface'`, the safe answer.
 */
export function scopeOf(rule: ValidationRule): RuleScope {
  const family = RULE_SCOPES[rule.family] ?? 'surface';
  if (rule.scope === undefined) return family;
  const widest = Math.max(
    SCOPE_ORDER.indexOf(family),
    SCOPE_ORDER.indexOf(rule.scope)
  );
  // A `scope` that is not one of the four gives -1 on both sides only if the
  // family is unknown too; either way the fallback is the widest answer.
  return SCOPE_ORDER[widest] ?? 'surface';
}

/**
 * The key a frame-role GROUP is memoised under: the framework and the role,
 * never the rule.
 *
 * Two rules of one framework framing against the same role look at the same
 * instances, and resolving them twice would pay a surface walk per rule for one
 * answer. `null` for a rule that frames against nothing.
 */
function frameKey(rule: ValidationRule): string | null {
  if (rule.backgroundRole === undefined) return null;
  // Joined by NUL, which no framework id and no role id contains.
  return `${rule.framework}\u0000${rule.backgroundRole}`;
}

/**
 * Every (element, frame) attribution, deliberately OVER-approximated: the frame
 * {@link attributeBackground} names, plus every frame whose box holds the
 * element's centre.
 *
 * The union of what the frame families actually ask — `attributeBackground`'s
 * contains-or-nearest, `containingBackground`'s whole containment, and
 * `plotContaining`'s centre-in-plot — read WITHOUT the plot arithmetic, so one
 * answer serves every rule framing against the role whatever geometry each one
 * declares. A plot is a sub-region of the box, so centre-in-plot implies
 * centre-in-box; whole containment implies it too. Over-approximating widens a
 * closure and can never lose a verdict.
 *
 * ponytail: the two halves are individually redundant on the SEVEN PACKS
 * SHIPPED TODAY — the fuzz still passes with either one deleted, and fails the
 * moment both go. They stop being redundant as soon as a framework declares a
 * background margin big enough to push a contained element's centre out of its
 * own plot while another frame's plot holds it, which is a geometry no pack has
 * drawn yet and none is stopped from drawing. Two `Bound` tests per element,
 * over frames counted in units; not worth trading for an argument that has to
 * be re-derived every time a pack adds a margin.
 */
function attributeAll(
  elements: readonly GfxPrimitiveElementModel[],
  frames: readonly BackgroundInstance[],
  add: (elementId: string, frameId: string) => void
): void {
  if (frames.length === 0) return;
  for (const el of elements) {
    const bound = el.elementBound;
    const attributed = attributeBackground(bound, frames);
    if (attributed !== null) add(el.id, attributed.id);
    const centre = centreOf(bound);
    for (const frame of frames) {
      if (frame.bound.containsPoint(centre)) add(el.id, frame.id);
    }
  }
}

/**
 * The frames each element is attributed to, for the FRAME-scope rules
 * registered — the manager's memory of a pass, handed to the next one as
 * {@link IncrementalContext.wasIn}.
 *
 * The one fact the current surface cannot reconstruct: an element that has left
 * a frame no longer says where it was, and the frame it left has one fewer
 * subject to count. Without it a `'frame'`-scope rule has no honest incremental
 * answer at all, which is exactly what {@link dirtyClosure} falls back to.
 *
 * ## Two depths, and why the shallow one is not optional
 *
 * The full attribution — which frame every element is on — is built for the
 * `'frame'` scope only, since no other scope reads it. A framework like Wardley,
 * whose rules are element, relations and surface, never pays for that walk.
 *
 * But every PIVOTAL element records itself under its own id — the same
 * statement about a frame ("it is on itself"), asked at no cost beyond a role
 * read and a prop read. Two kinds are pivotal:
 *
 * - a **frame** of any rule that frames against a background;
 * - an element that **declares a level of requirement** (`validationProfile`),
 *   because the levels in force decide the severity AND the moment of every
 *   rule on the board, and they are INHERITED by containment
 *   ({@link inheritChosenProfiles}) — so one of them is never a fact about one
 *   subject.
 *
 * Those entries are what let {@link runRules} and {@link dirtyClosure} tell a
 * dirty element that WAS one of the two from one that was never anything of the
 * sort. That is the case a deletion makes unknowable, and that a role or a level
 * changed AWAY makes invisible even while the element is still there. Without
 * it, an incremental pass keeps verdicts measured against a map the user has
 * just stopped calling a map, or judged at a level nobody holds any more.
 *
 * Real-time rules only, read statically ({@link couldBeRealtime}), exactly like
 * {@link backgroundElementIds} and for the same reason: an on-demand rule no
 * level can promote never takes part in an incremental pass, so it has nothing
 * to invalidate — and one that a level CAN promote has to be remembered here
 * before anybody chooses that level, because the memory is what the pass after
 * the choice reads.
 */
export function frameMembership(
  rules: readonly ValidationRule[],
  elements: readonly GfxPrimitiveElementModel[],
  profiles: readonly ValidationProfile[] = []
): ReadonlyMap<string, readonly string[]> {
  const membership = new Map<string, string[]>();
  const add = (id: string, frameId: string) => {
    const held = membership.get(id);
    if (held === undefined) membership.set(id, [frameId]);
    else if (!held.includes(frameId)) held.push(frameId);
  };

  const done = new Set<string>();
  let levelled = false;
  for (const rule of rules) {
    if (!couldBeRealtime(rule, profiles)) continue;
    levelled = true;
    const key = frameKey(rule);
    if (key === null || done.has(key)) continue;
    done.add(key);
    const frames = backgroundsOf(rule, elements);
    // The shallow half: every frame, on itself.
    for (const frame of frames) add(frame.id, frame.id);
    if (scopeOf(rule) !== 'frame') continue;
    attributeAll(elements, frames, add);
  }

  // The level-bearers, on themselves. One prop read per element, and only when
  // there is a rule for a level to govern.
  if (levelled) {
    for (const el of elements) {
      if (typeof el.validationProfile === 'string') add(el.id, el.id);
    }
  }
  return membership;
}

/**
 * Whether the LEVELS IN FORCE may have moved since `previous` was computed — in
 * which case nothing from it may be carried, because it is an answer to a
 * different question.
 *
 * A level is not a fact about one subject: it decides each rule's severity and
 * its MOMENT ({@link momentOf}), so a change to one can put a whole family on or
 * off the drawing path at once, and it is inherited by containment, so moving
 * the frame that carries one re-levels everything it holds. There is no closure
 * of that; there is only "did anything about it change".
 *
 * Answered against the memory {@link frameMembership} keeps: a dirty element
 * that declares a level NOW, or was pivotal at the last pass. A caller that
 * keeps no memory gets the first half alone — which is the PF5.13 contract this
 * slice inherited, unchanged, and never worse than it.
 */
function levelsMayHaveMoved(
  elements: readonly GfxPrimitiveElementModel[],
  incremental: IncrementalContext
): boolean {
  const { dirty, wasIn } = incremental;
  for (const el of elements) {
    if (!dirty.has(el.id)) continue;
    if (typeof el.validationProfile === 'string') return true;
  }
  if (wasIn === undefined) return false;
  for (const id of dirty) {
    if (wasIn.get(id)?.includes(id) === true) return true;
  }
  return false;
}

/**
 * What ONE pass has to re-judge, and what it may keep — derived from the dirty
 * set and {@link scopeOf}, and from nothing else.
 */
export interface DirtyClosure {
  /**
   * The subjects `rule` must judge, or `null` for "judge everything" — a full
   * pass for this rule, which is what a `'surface'` scope, a touched frame and
   * a missing memory all resolve to.
   */
  subjectsOf(rule: ValidationRule): ReadonlySet<string> | null;
  /**
   * The previous findings of `rule` this pass keeps unchanged, given the
   * subjects it judged. Call it ONLY with the set {@link subjectsOf} answered.
   */
  carried(rule: ValidationRule, subjects: ReadonlySet<string>): Violation[];
}

/**
 * The closure of a change (PF5.4): for each rule, which subjects a pass must
 * re-judge for its answer to be the one a FULL pass would give.
 *
 * Framework-agnostic by construction — it reads roles only through
 * {@link backgroundsOf}, ends only through {@link rawEndpointIds}, and geometry
 * only through `elementBound`. It never asks what anything IS.
 *
 * `aliases` is the pass's {@link endAliases} — the same map the families read
 * ends through, so the closure indexes the edges the families will judge
 * (#794). Absent, every end is read as stored.
 *
 * ## The three closures
 *
 * - `'element'` — the dirty set itself. A verdict about an element's own props
 *   changes when those props change and at no other time.
 * - `'relations'` — the dirty set, plus the ends of every dirty edge, plus every
 *   edge touching one of those ends. Two hops, on purpose: a dirty edge reaches
 *   its ends, and its ends reach their SIBLING edges — which is precisely what
 *   the duplicate and exclusivity verdicts of `relation-endpoints` read.
 * - `'frame'` — the dirty set, plus every frame a dirty element is or WAS
 *   attributed to, plus everything attributed to one of those frames. The frame
 *   ids are in the set themselves, since `role-count` and `majority-fact` raise
 *   their findings ON the frame.
 *
 * ## Where it refuses to answer
 *
 * Each of these returns `null`, i.e. a full pass for that rule, and each is a
 * case where a narrower answer would be a GUESS:
 *
 * - **a frame of the rule is dirty** — moving, resizing or deleting one
 *   re-attributes every finding measured against it. The deletion is the case a
 *   "is a current background dirty" test cannot see on its own, so the previous
 *   findings are asked too, exactly as {@link evaluateNoOverlap} asks them.
 * - **a dirty element is GONE, for a `'relations'` rule** — a removal reports an
 *   id and nothing else, so the ends of a deleted edge cannot be recovered, and
 *   the nodes it used to bind would keep a degree nobody counts any more.
 * - **no `wasIn`, for a `'frame'` rule** — see {@link frameMembership}.
 *
 * ## Cost
 *
 * Lazy throughout: a board of element-scope rules alone never walks an edge,
 * and one whose frames nothing touched never builds a membership map. The
 * relations closure is two passes over the elements, shared by every
 * relations-scope rule; the frame membership is one pass per frame ROLE, shared
 * by every rule framing against it.
 */
export function dirtyClosure(
  elements: readonly GfxPrimitiveElementModel[],
  dirty: ReadonlySet<string>,
  previous: readonly Violation[],
  wasIn?: ReadonlyMap<string, readonly string[]>,
  aliases?: EndAliases
): DirtyClosure {
  const alive = new Set<string>();
  for (const el of elements) alive.add(el.id);
  // A dirty id that is no longer on the surface: whatever it was bound to went
  // with it, and no walk of what is left can find out what that was.
  let buried = false;
  for (const id of dirty) {
    if (!alive.has(id)) {
      buried = true;
      break;
    }
  }

  const framesByKey = new Map<string, BackgroundInstance[]>();
  const framesOf = (rule: ValidationRule): BackgroundInstance[] => {
    const key = frameKey(rule);
    if (key === null) return [];
    let frames = framesByKey.get(key);
    if (frames === undefined) {
      frames = backgroundsOf(rule, elements);
      framesByKey.set(key, frames);
    }
    return frames;
  };

  /**
   * Whether anything dirty was a FRAME at the last pass — of any rule, which is
   * the safe over-approximation and costs one walk of the dirty set.
   *
   * A frame records itself in {@link frameMembership}, so "it was a frame" is
   * "its own id is among the frames it was attributed to". That is the one fact
   * about a departed or re-typed frame the current surface cannot answer.
   */
  let wasFrame: boolean | undefined;
  const dirtyWasFrame = (): boolean => {
    if (wasFrame !== undefined) return wasFrame;
    wasFrame = false;
    for (const id of dirty) {
      if (wasIn?.get(id)?.includes(id) === true) {
        wasFrame = true;
        break;
      }
    }
    return wasFrame;
  };

  const previousByRule = new Map<string, Violation[]>();
  for (const violation of previous) {
    const held = previousByRule.get(violation.ruleId);
    if (held === undefined) previousByRule.set(violation.ruleId, [violation]);
    else held.push(violation);
  }

  let relations: ReadonlySet<string> | null | undefined;
  const relationsClosure = (): ReadonlySet<string> | null => {
    if (relations !== undefined) return relations;
    if (buried) return (relations = null);

    // One pass, two indexes: what each edge binds, and which edges name each
    // element. Self-loops included — a loop IS a sentence about its node, and
    // it counts on both sides of a degree.
    //
    // An edge is indexed under its RESOLVED ends, which are the ones its
    // findings name, and under its stored ones too: an arrow on a group that
    // stops resolving (a second node joined it) is found from the group (#794).
    const endsOf = new Map<string, [string, string]>();
    const incident = new Map<string, string[]>();
    const index = (end: string, edgeId: string) => {
      const held = incident.get(end);
      if (held === undefined) incident.set(end, [edgeId]);
      else if (!held.includes(edgeId)) held.push(edgeId);
    };
    for (const el of elements) {
      const stored = rawEndpointIds(el);
      if (stored === null) continue;
      const ends = rawEndpointIds(el, aliases)!;
      endsOf.set(el.id, ends);
      for (const end of ends) index(end, el.id);
      for (const end of stored) index(end, el.id);
    }

    /**
     * The closure is exactly this: **every edge naming something in the set is
     * in the set**.
     *
     * Not a fixed number of hops, and the difference is the whole correctness
     * of the carry-over below. A finding of a relations family names its edge
     * AND the two elements the edge binds, so it is dropped as soon as any one
     * of the three is being re-judged — and it is only re-raised if the EDGE is
     * too. A set that held an element without holding the edges that name it
     * would therefore lose findings that nothing raises again, which is a
     * verdict quietly disappearing from a live board.
     *
     * Seeded with the dirty set and the ends of every dirty edge, because those
     * are the two ways a change reaches a relation: the edge itself moved, or
     * one of the things it binds did.
     *
     * On any ordinary board this settles in exactly two hops — an artefact is
     * not the endpoint of anything — and costs what "the dirty set plus the
     * edges touching it" costs. It walks further only where an element is an
     * edge AND an endpoint at once, which is the one shape the two-hop version
     * got wrong.
     */
    const closure = new Set<string>();
    const queue: string[] = [];
    const visit = (id: string) => {
      if (closure.has(id)) return;
      closure.add(id);
      queue.push(id);
    };
    for (const id of dirty) visit(id);
    for (const id of dirty) {
      const ends = endsOf.get(id);
      if (ends === undefined) continue;
      visit(ends[0]);
      visit(ends[1]);
    }
    // A change to a group, or to one of its members, can move what an end on
    // that group stands for (#794): grouping, a member joining or leaving, a
    // member's role turning it into a node. The previous alias is not on the
    // surface any more, so the whole neighbourhood is seeded — the group and
    // every direct member — and the walk below brings in every edge on any of
    // them. Roleless groups only, the ones {@link endAliases} reads.
    const membersOf = new Map<string, string[]>();
    const groupOf = new Map<string, string>();
    for (const el of elements) {
      const ids = rolelessGroupMembers(el);
      if (ids === null) continue;
      membersOf.set(el.id, ids);
      for (const id of ids) groupOf.set(id, el.id);
    }
    if (membersOf.size > 0) {
      for (const id of dirty) {
        const group = membersOf.has(id) ? id : groupOf.get(id);
        if (group === undefined) continue;
        visit(group);
        for (const member of membersOf.get(group)!) visit(member);
      }
    }
    // `head` walks the queue rather than shifting it: a shift is O(n) on a real
    // array, which would turn this linear walk quadratic.
    for (let head = 0; head < queue.length; head++) {
      for (const edge of incident.get(queue[head]) ?? []) visit(edge);
    }
    return (relations = closure);
  };

  const membershipByKey = new Map<string, Map<string, string[]>>();
  const membershipOf = (rule: ValidationRule): Map<string, string[]> => {
    const key = frameKey(rule)!;
    let map = membershipByKey.get(key);
    if (map === undefined) {
      const built = new Map<string, string[]>();
      attributeAll(elements, framesOf(rule), (id, frameId) => {
        const held = built.get(id);
        if (held === undefined) built.set(id, [frameId]);
        else if (!held.includes(frameId)) held.push(frameId);
      });
      map = built;
      membershipByKey.set(key, map);
    }
    return map;
  };

  /**
   * The frames whose CONTENT changed, per rule — the only reason a finding
   * carried over from the last pass can be invalidated by something that is not
   * one of its own elements.
   *
   * Empty for every scope but `'frame'`, and deliberately so: an `'element'` or
   * `'relations'` verdict reads its frame for ATTRIBUTION only, and any change
   * to the frame itself already took the rule through a full pass above.
   */
  const affectedByRule = new Map<string, ReadonlySet<string>>();

  const frameClosure = (rule: ValidationRule): ReadonlySet<string> | null => {
    if (wasIn === undefined) return null;
    const frames = framesOf(rule);
    // Nothing to be attributed to: the frame scope collapses to the element one.
    if (frames.length === 0) return dirty;
    const mine = new Set(frames.map(frame => frame.id));
    const membership = membershipOf(rule);

    const affected = new Set<string>();
    for (const id of dirty) {
      // Where it is now...
      for (const frameId of membership.get(id) ?? []) {
        if (mine.has(frameId)) affected.add(frameId);
      }
      // ...and where it was, which is the half the surface cannot answer.
      for (const frameId of wasIn.get(id) ?? []) {
        if (mine.has(frameId)) affected.add(frameId);
      }
    }
    affectedByRule.set(rule.id, affected);
    if (affected.size === 0) return dirty;

    const subjects = new Set(dirty);
    for (const frameId of affected) subjects.add(frameId);
    for (const [id, held] of membership) {
      if (held.some(frameId => affected.has(frameId))) subjects.add(id);
    }
    return subjects;
  };

  return {
    subjectsOf(rule) {
      if (rule.backgroundRole !== undefined) {
        // No memory of what the frames WERE: a dirty element may have stopped
        // being one — deleted, or simply re-typed — and every attribution it
        // held would silently keep the verdict it had. See
        // {@link frameMembership}; the manager always hands this down.
        if (wasIn === undefined) return null;
        // A frame that IS dirty re-attributes everything measured against it...
        if (framesOf(rule).some(frame => dirty.has(frame.id))) return null;
        // ...and so does one that WAS, which is what the memory is for.
        if (dirtyWasFrame()) return null;
        // ...and so does one whose findings are the only trace it left, for a
        // pass that was handed no memory of the frame but does hold its
        // findings ({@link evaluateNoOverlap} makes the same test).
        const mine = previousByRule.get(rule.id);
        if (
          mine?.some(
            violation =>
              violation.backgroundId !== undefined &&
              dirty.has(violation.backgroundId)
          )
        ) {
          return null;
        }
      }

      switch (scopeOf(rule)) {
        case 'element':
          return dirty;
        case 'relations':
          return relationsClosure();
        case 'frame':
          return frameClosure(rule);
        default:
          return null;
      }
    },

    carried(rule, subjects) {
      const mine = previousByRule.get(rule.id);
      if (mine === undefined) return [];
      const affected = affectedByRule.get(rule.id);
      return mine.filter(violation => {
        // Judged again: the pass that judged it owns the answer, whatever it
        // turns out to be. Keeping this one too would report the finding twice.
        if (
          violation.elementIds.some(id => !alive.has(id) || subjects.has(id))
        ) {
          return false;
        }
        const frameId = violation.backgroundId;
        if (frameId === undefined) return true;
        // The frame is tested against the AFFECTED set and never against
        // `subjects`: the relations closure reaches a frame the moment a dirty
        // edge is bound to one, and dropping every finding attributed to that
        // frame would lose the ones nothing re-raises. Its ATTRIBUTION cannot
        // have changed anyway — a dirty frame is a full pass, above.
        //
        // ponytail: for the FOUR FRAME-SCOPE FAMILIES SHIPPED TODAY this whole
        // line is redundant, and the fuzz says so — it passes with the test
        // reduced to `true`. It holds because each of them raises either ON the
        // frame or on an element attributed to it, and both are already in
        // `subjects` whenever the frame is affected. A frame-scope family whose
        // finding named something attributed ELSEWHERE — the shape
        // `edge-locality` already has, at a scope it does not yet claim — would
        // carry a stale verdict without it. One set lookup per carried finding
        // is the price of not having to re-check that argument per family.
        return alive.has(frameId) && affected?.has(frameId) !== true;
      });
    },
  };
}

/**
 * Whether a level in force on this surface PROMOTES `rule` — names it, by id,
 * at a severity the drawing user is shown.
 *
 * Named, and not merely resolved: {@link profileSeverity} falls back to the
 * rule's own severity for a rule a table is silent about, and a fallback is not
 * a decision. A promotion is a framework writing `'warning'` beside an id, which
 * is the one statement strong enough to overrule the rule's own `'on-demand'`
 * ({@link momentOf}).
 *
 * The same walk {@link isRuleAuditOnly} does — the framework's default level
 * unconditionally, then every level a root instance on this surface has CHOSEN.
 */
function isRulePromoted(
  rule: ValidationRule,
  chosen: Map<string, string> | null,
  index: ProfileIndex | null
): boolean {
  if (index === null) return false;

  const promotes = (profile: ValidationProfile | undefined): boolean =>
    profile !== undefined &&
    profile.framework === rule.framework &&
    Object.hasOwn(profile.rules, rule.id) &&
    isDrawn(profile.rules[rule.id]);

  if (promotes(index.defaults.get(rule.framework))) return true;
  if (chosen === null) return false;
  for (const id of chosen.values()) {
    if (promotes(index.byId.get(id))) return true;
  }
  return false;
}

/**
 * The moment `rule` is evaluated at, GIVEN the levels of requirement in force
 * on this surface — the one decision {@link runRules} takes before it reads a
 * single element.
 *
 * Everything turns on {@link isRuleAuditOnly}: an `audit` finding is dropped
 * before anything draws it ({@link userFacingViolations}), so computing one
 * inside the frame budget buys the user nothing.
 *
 * ## A declared `'on-demand'` yields to a level that PROMOTES the rule
 *
 * It did not, until the UML recette of 2026-09-16. An explicit `'on-demand'`
 * used to win against any table, on the argument that a framework which made
 * that declaration is not overruled by one — and the consequence was a rule a
 * level had explicitly raised to `'warning'` that still drew nothing, ever, on
 * any gesture. `uml.strict` promotes nine of them; the PO chose Specification,
 * emptied a lifeline's head, and the canvas stayed silent.
 *
 * So the arbitration is the other way round, and it is the narrow one:
 * **choosing a level that NAMES the rule at a drawn severity puts it back on
 * the drawing path** ({@link isRulePromoted}). A framework keeping a rule
 * `'audit'` at every level keeps the second moment with it — which is how
 * `uml.unreachable-*` stays a graph walk nobody pays for on a gesture — and a
 * declaration nothing promotes is untouched. The rule stays the framework's to
 * make: it makes it in its profile table now, where the rest of the level lives,
 * instead of in two places that could disagree.
 *
 * Mixed levels resolve towards EVALUATING, exactly as {@link isRuleSilent}
 * needs `'off'` everywhere before it skips: one frame held to a level that
 * shows the finding is enough to put the rule back on the drawing path for the
 * whole pass, because the pass has one answer and a missed skip costs a linear
 * walk where a wrong one costs a silent verdict.
 */
function momentOf(
  rule: ValidationRule,
  chosen: Map<string, string> | null,
  index: ProfileIndex | null
): ValidationMoment {
  if ((rule.moment ?? 'realtime') !== 'realtime') {
    return isRulePromoted(rule, chosen, index) ? 'realtime' : 'on-demand';
  }
  return isRuleAuditOnly(rule, chosen, index) ? 'on-demand' : 'realtime';
}

/**
 * A rule the drawing path evaluates on its own DECLARATION alone — `moment`
 * absent means `'realtime'`.
 *
 * The severity question is not asked here: this is the predicate for the two
 * places that have no instance to read a level from ({@link verdictPropsOf},
 * {@link backgroundElementIds}), and there the conservative answer is the right
 * one. {@link momentOf} is what an evaluation asks.
 */
function isRealtime(rule: ValidationRule): boolean {
  return (rule.moment ?? 'realtime') === 'realtime';
}

/**
 * Whether the drawing path may EVER have to evaluate `rule` on this assembly:
 * it declares the real-time moment, or some REGISTERED level promotes it past
 * `audit`, which is what puts it back on that path ({@link momentOf}).
 *
 * The three callers below are the ones with no instance to read a chosen level
 * from — they are computed once, against the registry, before any surface
 * exists. Asking "could any level in this assembly promote it" is the honest
 * static approximation of "does a level in force promote it": it can only
 * over-answer, and over-answering costs one extra id in a set or one extra
 * watched property, where under-answering costs a verdict that never appears
 * and a stale one that never clears.
 *
 * `profiles` defaults to none, so a caller that has no registry — every unit
 * fixture, and every host reading the declarations in the abstract — gets the
 * declared moment, exactly as before.
 */
function couldBeRealtime(
  rule: ValidationRule,
  profiles: readonly ValidationProfile[]
): boolean {
  if (isRealtime(rule)) return true;
  return profiles.some(
    profile =>
      profile.framework === rule.framework &&
      Object.hasOwn(profile.rules, rule.id) &&
      isDrawn(profile.rules[rule.id])
  );
}

/** The exceptions an element carries, always an array, never a copy to keep. */
export function elementExceptions(
  element: GfxPrimitiveElementModel
): readonly ValidationException[] {
  const stored = element.validationExceptions;
  // The value comes out of a Y.Map, so it is whatever a peer wrote: a client
  // that got it wrong must not break evaluation on this one.
  return Array.isArray(stored) ? stored : [];
}

/** Whether `element` is excused from `ruleId`. */
export function hasException(
  element: GfxPrimitiveElementModel,
  ruleId: string
): boolean {
  return elementExceptions(element).some(
    exception => exception?.ruleId === ruleId
  );
}

/**
 * Stamp `exemption` on the findings a user exception already covers.
 *
 * Called only when a rule actually raised something, so a conformant board — the
 * common case, and the one the 16 ms budget is measured on — pays nothing at
 * all for the feature.
 */
function applyExceptions(
  rule: ValidationRule,
  raised: readonly Violation[],
  elements: readonly GfxPrimitiveElementModel[]
): void {
  const byId = new Map<string, GfxPrimitiveElementModel>();
  for (const el of elements) byId.set(el.id, el);

  const excused = (id: string | undefined) => {
    if (id === undefined) return false;
    const el = byId.get(id);
    return el !== undefined && hasException(el, rule.id);
  };

  for (const violation of raised) {
    // EVERY indicted element must be excused: a rule indicting two elements of
    // which only one is excused is still a live finding.
    const perElement = violation.elementIds.every(excused);
    // Narrower scope first, so revoking walks from the local decision outward
    // and each click visibly changes the state instead of doing nothing.
    if (perElement) violation.exemption = 'element';
    // ...and the map scope reads THIS finding's own background, never "some
    // background on the board carries the exception". An arbitration made on
    // one map says nothing about the map next to it.
    else if (excused(violation.backgroundId)) violation.exemption = 'map';
    // Nothing covers it (any more). Stamped rather than left alone because an
    // incremental pass CARRIES OVER finding objects from the last evaluation
    // (see {@link IncrementalContext}), and one that kept a stale `exemption`
    // would read as excused on a board where the exception has been revoked.
    else delete violation.exemption;
  }
}

/**
 * Run every rule over every element. Pure and synchronous — the unit of the
 * 16 ms budget (PF5.12), and the only thing the bench measures.
 *
 * `profiles` is the level of requirement in force (PF9). Omitted, every rule is
 * judged by its own declared severity, which is exactly what a framework
 * shipping no profile gets.
 *
 * `incremental` is what the caller knows about what CHANGED. Omitted — the
 * default, and what every test and the bench's full-evaluation case pass — the
 * whole surface is re-judged from scratch. Handed in, the pair-wise family
 * re-tests only the couples a change can have affected; the answer is the same,
 * it is just reached without walking the grid against itself.
 *
 * ## Two ways to hand one in, and two contracts
 *
 * - With a `previous` that IS the last verdict — the manager's debounced path —
 *   the answer is exactly what a full pass would give, whole. That is PF5.4's
 *   contract and the fuzz asserts it finding for finding.
 * - With `previous: []` — a caller SEEDING the pass with its own dirty set, e.g.
 *   the host's selection (PF7.9) — nothing is carried, so the answer is the
 *   fresh verdicts on the closure of the seed and nothing else. For a seed `S`:
 *   `seeded ⊆ full`, and `seeded ∩ touching(S) = full ∩ touching(S)` where
 *   `touching(S)` is the findings naming an element or a frame of `S`. A partial
 *   answer, never a wrong one.
 */
export function evaluateRules(
  rules: readonly ValidationRule[],
  elements: readonly GfxPrimitiveElementModel[],
  profiles: readonly ValidationProfile[] = [],
  incremental?: IncrementalContext
): Violation[] {
  return runRules(rules, elements, profiles, 'realtime', incremental);
}

/**
 * Run every rule of one MOMENT over every element. The body both
 * {@link evaluateRules} and {@link evaluateCheckup} are made of — one pipeline,
 * so a profile, an exception and a background attribution mean exactly the same
 * thing whichever moment a rule is declared at.
 *
 * The moment is tested INSIDE the loop rather than by filtering the array: one
 * property read per rule, no allocation, and the "an on-demand rule costs the
 * drawing path nothing" claim is true of every evaluation and not just of the
 * ones that bothered to filter.
 */
function runRules(
  rules: readonly ValidationRule[],
  elements: readonly GfxPrimitiveElementModel[],
  profiles: readonly ValidationProfile[],
  moment: ValidationMoment,
  incremental?: IncrementalContext
): Violation[] {
  if (rules.length === 0) return [];

  // No profile registered => not a single extra read on the whole surface.
  const index = profiles.length > 0 ? indexProfiles(profiles) : null;
  const chosen = index ? readChosenProfiles(elements) : null;

  /**
   * What a connector end on a composite's group stands for (#794), built ONCE
   * for the pass and read by every family that follows a relation and by the
   * closure, so all of them agree on which artefact an arrow touches. Against
   * every registered vocabulary at once: role ids are namespaced, and a rule
   * reading another framework's group would otherwise disagree with its own.
   */
  const aliases = endAliases(elements, [
    ...new Set(rules.map(rule => rule.roles)),
  ]);

  /**
   * What this pass may build on, which is `incremental` unless the LEVELS in
   * force may have moved under it.
   *
   * They are a property of the whole pass and not of any subject: a level
   * decides each rule's severity and its MOMENT, so one change to one of them
   * can put a whole family on or off the drawing path, and `previous` is then
   * an answer to a different question — empty for a family that was on the
   * other moment, which no carry-over and no dirty-set walk can reconstruct. So
   * the answer is not "re-judge more", it is "there is nothing here to build
   * on", and that applies to {@link evaluateNoOverlap} exactly as it does to
   * the thirteen families that filter on subjects.
   *
   * A board with no profile registered has no regime to change and pays nothing
   * for the question.
   */
  const context =
    incremental !== undefined &&
    index !== null &&
    levelsMayHaveMoved(elements, incremental)
      ? undefined
      : incremental;

  /**
   * The closure of the change, built ONCE for the whole pass and lazily inside
   * ({@link dirtyClosure}) — `null` when this pass has nothing to build it from.
   *
   * The crossover guard is {@link evaluateNoOverlap}'s, for the same reason and
   * as one comparison: past half the surface, deriving what NOT to walk costs
   * more than walking it. `no-overlap` keeps its own guard on its own
   * participants, so it is not weakened by this one being coarser.
   */
  const closure =
    context === undefined || context.dirty.size * 2 >= elements.length
      ? null
      : dirtyClosure(
          elements,
          context.dirty,
          context.previous,
          context.wasIn,
          aliases
        );

  const violations: Violation[] = [];
  for (const rule of rules) {
    // The other moment's rules are not this pass's business — checked FIRST,
    // so an on-demand rule never reaches a family, let alone an element
    // (PF5.14). The levels in force are already read, once, above: deciding the
    // moment against them costs two map lookups and no walk (PF7.6).
    if (momentOf(rule, chosen, index) !== moment) continue;
    // `'off'` everywhere means never walked: the cheapest exit there is, taken
    // before a single element is touched.
    if (index && chosen && isRuleSilent(rule, chosen, index)) continue;

    // What this rule must JUDGE. `null` — a surface scope, a touched frame, no
    // closure at all — is the full pass every caller had before PF5.4.
    const subjects = closure?.subjectsOf(rule) ?? null;
    let raised = RULE_FAMILIES[rule.family](
      rule,
      elements,
      subjects === null ? context : { ...context!, subjects },
      aliases
    );
    if (index && chosen && raised.length > 0) {
      raised = applyProfiles(rule, raised, chosen, index);
    }
    // Exceptions are read LAST, and independently of the profile: an
    // arbitration a user made is theirs, and changing the level of requirement
    // never revokes one (PF9.3).
    if (raised.length > 0) applyExceptions(rule, raised, elements);

    // What this rule did NOT judge keeps the verdict it already had — profile
    // and exception included, since `previous` is a finished answer and both
    // passes were applied to it when it was made. A change to either marks its
    // element dirty ({@link VERDICT_PROPS}), so nothing carried can be stale.
    if (subjects !== null) {
      const carried = closure!.carried(rule, subjects);
      if (carried.length > 0) violations.push(...carried);
    }
    violations.push(...raised);
  }
  return violations;
}

/**
 * The registered rules a check-up runs on THIS surface — and nothing else ever
 * evaluates.
 *
 * The same question {@link evaluateCheckup} answers by running them, asked
 * without running anything: a host listing what a check-up would walk, and the
 * manager sizing one ({@link ValidationManager.checkupRulesFor}), get exactly
 * the set that pass will use — which means asking it the same way, against the
 * levels the surface's own frames have CHOSEN ({@link momentOf}) and not
 * against the registry in the abstract. Hand it no elements and the framework
 * defaults govern, which is what an empty board is.
 */
export function checkupRules(
  rules: readonly ValidationRule[],
  elements: readonly GfxPrimitiveElementModel[],
  profiles: readonly ValidationProfile[] = []
): readonly ValidationRule[] {
  const index = profiles.length > 0 ? indexProfiles(profiles) : null;
  const chosen = index ? readChosenProfiles(elements) : null;
  return rules.filter(rule => momentOf(rule, chosen, index) === 'on-demand');
}

/**
 * Run the ON-DEMAND rules over the surface (PF5.14). The exact mirror of
 * {@link evaluateRules}, for the moment the drawing path never touches.
 *
 * Synchronous and total: this is what a test, a host and a report call. The
 * manager drives the same pipeline one rule at a time so a long check-up can
 * yield the thread — see {@link ValidationManager.runCheckup} — and both reach
 * the same answer, because both are {@link runRules}.
 *
 * The findings are ordinary {@link Violation} objects and go through the same
 * profile and exception passes as any other. What makes them REMARKS rather
 * than verdicts is where they land: they never reach `violations$`, so they
 * never reach the timeline, the bracket or the badge. A framework declares them
 * `audit` on top of that, which is the severity for "collected, invisible to the
 * drawing user" — belt and braces, and the braces are structural.
 *
 * ## A SEED, i.e. "audit this much of the board" (PF7.9)
 *
 * `seed` is a set of element ids the caller wants judged — the host's selection,
 * typically. It reaches the same pipeline as any other incremental pass, with
 * `previous` deliberately EMPTY: a seed is not a change to build on, it is a
 * question about a part of the board, so nothing is carried over and the answer
 * is exactly the fresh verdicts on the closure of the seed ({@link dirtyClosure}).
 * `wasIn` is the CURRENT attribution, which is the honest memory here: nothing
 * moved between the two, so where an element is and where it was are the same
 * fact.
 *
 * The contract, for a seed `S` and against the same call without one:
 *
 * - `seeded ⊆ full` — a seeded run never invents a verdict; and
 * - `seeded ∩ touching(S) = full ∩ touching(S)`, where `touching(S)` is the
 *   findings naming an element or a frame of `S` — a seeded run never MISSES one
 *   that is about the seed.
 *
 * Everything between the two is what the caller chose not to ask about. A seed
 * containing a frame asks about that whole map: the frame guards in
 * {@link dirtyClosure} send every rule measured against it through a full pass.
 */
export function evaluateCheckup(
  rules: readonly ValidationRule[],
  elements: readonly GfxPrimitiveElementModel[],
  profiles: readonly ValidationProfile[] = [],
  seed?: ReadonlySet<string>
): Violation[] {
  return runRules(
    rules,
    elements,
    profiles,
    'on-demand',
    seed === undefined
      ? undefined
      : {
          dirty: seed,
          previous: [],
          wasIn: frameMembership(rules, elements, profiles),
        }
  );
}

/**
 * One check-up, as the panel reads it: what it found, when it was asked for,
 * and how far it has got.
 *
 * ONE timestamp for the whole run, taken when the user asked — a single click is
 * a single question, whatever number of rules it happens to walk. The same rule
 * `setException` follows for an arbitration.
 *
 * Session state, never persisted: a document says what it contains, not when
 * somebody last looked at it.
 */
export interface CheckupRun {
  /**
   * The INSTANCE this run is about — the map the user asked about, and the only
   * one its remarks are allowed to be measured on.
   *
   * A check-up walks the whole surface, because that is where the elements are;
   * a board carries several maps, and without this the panel on one map would
   * confidently list the components of the one next to it, and a map nobody has
   * ever checked would show somebody else's timestamp. That is precisely the
   * "tally over the whole surface" {@link evaluateMajorityFact} refuses to
   * compute, reintroduced one layer up.
   *
   * The filter is applied in {@link ValidationManager.runCheckup}, on
   * {@link Violation.backgroundId} — recorded by every family that measures
   * against a frame — so `results` is already about this instance and nothing
   * downstream has to remember to narrow it.
   */
  backgroundId: string;
  /** Epoch ms, taken at the moment of the gesture. */
  at: number;
  /**
   * The remarks so far — complete once {@link done} reaches {@link total}.
   *
   * "Complete" is about the RULES walked, not about the board: a run given a
   * seed ({@link ValidationManager.runCheckup}) is partial by construction, and
   * says nothing about the elements the caller did not ask about. The seed is
   * not recorded here because the only thing that can produce one is the caller
   * that already holds it.
   */
  results: readonly Violation[];
  /** Rules evaluated so far. */
  done: number;
  /** Rules this run has to walk. `done < total` means it is still going. */
  total: number;
  /**
   * Set when a rule threw and the run stopped early.
   *
   * The run is still reported FINISHED (`done === total`), because the one thing
   * a failure must not do is leave the panel believing a check-up is in flight:
   * that reads as "Checking…" for ever and disables the only button that could
   * try again. A visible failure the user can retry beats a silent lock.
   */
  error?: true;
}

/**
 * How long a check-up may hold the thread before yielding it back.
 *
 * One frame, so a check-up that turns out to be expensive costs a dropped frame
 * at worst instead of a locked tab. A rule is the unit of interruption — the
 * smallest slice that has a meaning — so a single rule slower than this still
 * runs to completion and the next one waits for the following task.
 *
 * The rules shipped today cost well under a millisecond between them, so the
 * yield never fires in the delivered configuration — which would leave the
 * generation counter and the supersession path as code nothing reaches. It is
 * therefore a DEFAULT rather than a constant: {@link ValidationManager.checkupSliceMs}
 * is settable, and lowering it makes every rule a slice, which is how a test
 * exercises the yield and the race with the real rules instead of a stub.
 */
export const CHECKUP_SLICE_MS = 16;

/**
 * Grant `ruleId` an exception on `element`, unless it already has one.
 *
 * The write goes through the declared `@field()` accessor, so it lands in the
 * Y.Map, syncs to every peer, joins the undo stack and survives a copy — see the
 * note on `GfxPrimitiveElementModel.validationExceptions`.
 */
export function grantException(
  element: GfxPrimitiveElementModel,
  ruleId: string,
  author?: string,
  now: number = Date.now()
): void {
  if (hasException(element, ruleId)) return;
  element.validationExceptions = [
    ...elementExceptions(element),
    // The timestamp is taken at the moment of the gesture, and an absent author
    // stays ABSENT rather than becoming an empty string.
    { ruleId, at: now, ...(author !== undefined ? { author } : {}) },
  ];
}

/** Remove `ruleId`'s exception from `element`, if it has one. */
export function revokeException(
  element: GfxPrimitiveElementModel,
  ruleId: string
): void {
  const current = elementExceptions(element);
  const next = current.filter(exception => exception?.ruleId !== ruleId);
  if (next.length === current.length) return;

  if (next.length > 0) {
    element.validationExceptions = next;
    return;
  }
  // The last one goes, so the KEY goes. Assigning `undefined` through the
  // accessor would leave the key in the Y.Map holding an undefined value —
  // invisible through the getter, but synced to every peer and shipped in every
  // snapshot. `clearField` removes it, so an element whose exceptions were all
  // revoked really is indistinguishable from one that never had any, in the
  // document and not just in this tab.
  element.clearField('validationExceptions');
}

/** One stored exception, and the element it is actually written on. */
export interface AnchoredException {
  /** The element carrying the exception — a group member, or the element. */
  element: GfxPrimitiveElementModel;
  ruleId: string;
}

/**
 * The exceptions `element` ANSWERS FOR, i.e. the ones a menu on it should be
 * able to revoke.
 *
 * Same rule the canvas mark follows ({@link anchorOf}): an exception is
 * answered for by the outermost canvas group containing the element that
 * carries it, or by that element when it is not grouped. So the entry lives on
 * the whole Wardley component rather than on the bare node inside it, moves
 * down to the element the moment the group is dissolved, and appears on a
 * framework background for the map-wide arbitration it carries.
 *
 * Reads STORED exceptions, not current violations: an exception outlives the
 * violation that prompted it (move the component back onto the map and the
 * finding goes, the arbitration stays), and it is the arbitration the user is
 * asking to take back.
 */
export function exceptionsAnchoredOn(
  element: GfxPrimitiveElementModel,
  surface: SurfaceBlockModel
): AnchoredException[] {
  const candidates: GfxPrimitiveElementModel[] = [element];
  if (element instanceof GfxGroupLikeElementModel) {
    for (const descendant of element.descendantElements) {
      if (descendant instanceof GfxPrimitiveElementModel) {
        candidates.push(descendant);
      }
    }
  }

  const anchored: AnchoredException[] = [];
  for (const candidate of candidates) {
    const exceptions = elementExceptions(candidate);
    if (exceptions.length === 0) continue;
    // Anything whose anchor is somebody else belongs to somebody else's menu —
    // that is what keeps the entry on the outermost group and off its members.
    if (anchorOf(candidate.id, surface)?.id !== element.id) continue;
    for (const exception of exceptions) {
      if (exception?.ruleId) {
        anchored.push({ element: candidate, ruleId: exception.ruleId });
      }
    }
  }
  return anchored;
}

/** One rule's arbitration taken back, as reported to telemetry. */
export interface RevokedException {
  ruleId: string;
  framework: string;
  scope: ExemptionScope;
  /** How many elements the single gesture wrote to. */
  elementCount: number;
}

/** A framework registers its rules here; nothing else registers rules. */
export const ValidationRuleIdentifier =
  createIdentifier<ValidationRule>('ValidationRule');

/**
 * Register a framework's rules. Call it from the FLAG-GATED view extension —
 * validation is tooling, so a disabled framework must contribute nothing.
 *
 * ```ts
 * context.register(ValidationRuleExtension(WARDLEY_RULES));
 * ```
 */
export function ValidationRuleExtension(
  rules: readonly ValidationRule[]
): ExtensionType {
  return {
    setup: di => {
      for (const rule of rules) {
        di.addImpl(ValidationRuleIdentifier(rule.id), () => rule);
      }
    },
  };
}

/** A framework registers its profiles here; nothing else registers profiles. */
export const ValidationProfileIdentifier =
  createIdentifier<ValidationProfile>('ValidationProfile');

/**
 * Register a framework's profiles. Call it from the FLAG-GATED view extension,
 * beside {@link ValidationRuleExtension}: a level of requirement is tooling, so
 * a disabled framework offers none — and the id already written on a background
 * simply goes unread until the flag comes back.
 *
 * ```ts
 * context.register(ValidationProfileExtension(WARDLEY_PROFILES));
 * ```
 */
export function ValidationProfileExtension(
  profiles: readonly ValidationProfile[]
): ExtensionType {
  return {
    setup: di => {
      for (const profile of profiles) {
        di.addImpl(ValidationProfileIdentifier(profile.id), () => profile);
      }
    },
  };
}

/**
 * A framework declaring that a ROLE is one of its root instances — with no rule
 * to derive it from.
 *
 * ## Why this exists
 *
 * Until now, "is this element a framework's frame" was read off the registered
 * rules: a rule names the role of the background it measures against, so the
 * answer came for free and no framework had to say the same thing twice. It is
 * still the answer for every framework that ships a rule, and this declaration
 * changes none of it.
 *
 * What it fixes is the framework that ships NONE. Estuarine has nudges and a
 * quality panel and nothing the tool can compute — a map's constraints are
 * negotiated, not measured — so under the derived-only gate its background was a
 * root instance of nothing, its checklist was offered on no element, and the
 * only way to give it one would have been to invent a rule that never fires.
 * Data claiming an effect it does not have is the one thing this engine has
 * refused everywhere else (see the Wardley `blocking-overridable` note); so the
 * gate gets a second, explicit source instead.
 *
 * Registered from the FLAG-GATED view extension, beside the rules and the
 * nudges: being a root instance is what the tooling is offered ON, so it goes
 * off with the tooling and the ids already written on the element go unread
 * until the flag comes back.
 */
export interface ValidationFrameworkDef {
  /** Owning framework, `estuarine`. */
  framework: string;
  /** The role its background carries — the same thing a rule's `backgroundRole` names. */
  backgroundRole: RoleId;
  /** The framework's role vocabulary, for the inheritance walk. */
  roles: RoleDefs;
}

/** A framework declares its root instances here, when no rule already does. */
export const ValidationFrameworkIdentifier =
  createIdentifier<ValidationFrameworkDef>('ValidationFramework');

/**
 * Register a framework's root-instance declaration.
 *
 * ```ts
 * context.register(
 *   ValidationFrameworkExtension([
 *     { framework: 'estuarine', backgroundRole: 'estuarine:map', roles: ESTUARINE_ROLES },
 *   ])
 * );
 * ```
 *
 * Keyed by framework AND role, so a framework with two kinds of board declares
 * both and neither silently replaces the other.
 */
export function ValidationFrameworkExtension(
  defs: readonly ValidationFrameworkDef[]
): ExtensionType {
  return {
    setup: di => {
      for (const def of defs) {
        di.addImpl(
          ValidationFrameworkIdentifier(
            `${def.framework}|${def.backgroundRole}`
          ),
          () => def
        );
      }
    },
  };
}

/** Shared answer for "this element is nobody's frame", allocated once. */
const EMPTY_FRAMEWORKS: ReadonlySet<string> = new Set<string>();

/**
 * The frameworks `role` is a ROOT INSTANCE of — the one test that decides
 * whether an element is somebody's frame, and the only one.
 *
 * TWO sources, and they answer the same question:
 *
 * - a registered RULE naming this role as the background it measures against.
 *   A rule that frames against a role is a framework saying "this is my map",
 *   with no second registry to keep in step;
 * - a registered {@link ValidationFrameworkDef}, for the framework whose whole
 *   contribution is nudges and which therefore has no rule to be derived from.
 *
 * Pure, and exported, because every per-instance surface downstream — the
 * profile picker, the nudge checklist, the check-up — is built on this answer,
 * and a function taking its inputs is testable without a DI container, a
 * surface or an editor.
 *
 * Empty for a neutral element, and for a background authored before its role
 * existed: no role, no framework, no tooling.
 */
export function frameworksOfRole(
  role: RoleId | undefined,
  rules: readonly ValidationRule[],
  frameworkDefs: readonly ValidationFrameworkDef[] = []
): ReadonlySet<string> {
  if (role === undefined) return EMPTY_FRAMEWORKS;

  const frameworks = new Set<string>();
  for (const rule of rules) {
    if (rule.backgroundRole === undefined) continue;
    if (roleIsA(role, rule.backgroundRole, rule.roles)) {
      frameworks.add(rule.framework);
    }
  }
  for (const def of frameworkDefs) {
    if (roleIsA(role, def.backgroundRole, def.roles)) {
      frameworks.add(def.framework);
    }
  }
  // One shared answer for "this element is nobody's frame": the common case by
  // far, on every element of every board that carries no framework.
  return frameworks.size === 0 ? EMPTY_FRAMEWORKS : frameworks;
}

/** Recompute delay, so a drag re-evaluates once instead of once per frame. */
const VALIDATION_DELAY_MS = 120;

/**
 * Element props that can change a verdict, WHATEVER the registered rules are.
 * Everything else — `opacity` and the other `@local()` fields, colours,
 * labels — is ignored, so brushing a canvas (`SpotlightManager` writes
 * `opacity` on every element it dims) neither re-evaluates the surface nor
 * pushes the pending evaluation further away.
 *
 * A framework can add to this list without the engine learning its name: see
 * {@link verdictPropsOf}.
 */
export const VERDICT_PROPS = [
  'xywh',
  'rotate',
  'role',
  // The two ends of a typed edge ARE the relation's orientation since
  // `docs/adr/0010`, so re-pointing one — or reversing the edge, which writes
  // both — changes a verdict exactly as much as moving a node does. Without
  // these, an inversion would leave the finding on screen until the next
  // unrelated drag woke the engine.
  'source',
  'target',
  // Who a group holds decides which artefact an arrow on that group touches
  // (`endAliases`, #794): a member joining or leaving re-points the relation
  // exactly as rewriting `target` would. Written by `setChildIds` only.
  'childIds',
  // A user exception changes a verdict as much as a move does: without this,
  // granting one on a peer's tab would leave the mark up until the next drag.
  'validationExceptions',
  // Changing the level of requirement re-judges everything measured against
  // this background (PF9). Written on a background, read for every finding
  // attributed to it — and, like an exception, it can be DELETED (choosing the
  // default back removes the key), which is why `touchesVerdict` reads
  // `oldValues` too.
  'validationProfile',
];

/**
 * {@link VERDICT_PROPS} plus what the REGISTERED rules make verdict-bearing.
 *
 * A framework background can carry visibility toggles, and one of them may be
 * the toggle that shows the frontiers a rule measures against — hide the
 * dashed columns of a Wardley map and the findings about them stop being
 * findings ({@link backgroundTransitionBands}). Without this the toggle would be
 * as inert as a colour: the marks would stay on screen until some unrelated
 * drag happened to wake the engine, which is a board that lies about a document
 * that has already changed.
 *
 * Derived from the DECLARATIONS the engine was handed, never from a name it
 * knows: `backgroundTransitionVisibleProps` reads the prop each framework
 * writes beside the line it gates. A framework whose background declares no
 * toggle contributes nothing and the set is the constant.
 *
 * ## `text`, and why it is not in the constant
 *
 * `label-presence` and `label-syntax` are the two families whose verdict turns
 * on an element's words, and words are what a user changes by TYPING. Watched
 * unconditionally, every keystroke in every shape on the board would wake the
 * debounced evaluation — a cost paid by every document, for a question most of
 * them never ask.
 *
 * So it is added exactly when a rule of either family COULD reach the gesture
 * path — it declares the real-time moment, or some registered level promotes it
 * ({@link couldBeRealtime}). The filter mirrors {@link backgroundElementIds}: an
 * on-demand rule no level can promote is never evaluated on the gesture path, so
 * waking that path for it would hand back precisely what declaring the second
 * moment bought.
 *
 * The level half of that test is what makes "Specification is the check-up"
 * true for the two families that read WORDS. `uml.strict` promotes six spelling
 * rules and three naming ones; without the promoted rules' `text` in this set,
 * choosing Specification would raise them once, on the switch, and then never
 * again while the user retyped the very word the finding is about.
 *
 * Read STATICALLY, like {@link backgroundElementIds} and for the same reason:
 * this set is computed ONCE per manager, before any surface exists to read a
 * chosen level from, and watching a prop nothing turns out to need costs a
 * debounced pass that finds nothing — never a wrong verdict.
 */
export function verdictPropsOf(
  rules: readonly ValidationRule[],
  profiles: readonly ValidationProfile[] = []
): ReadonlySet<string> {
  const props = new Set<string>(VERDICT_PROPS);
  for (const rule of rules) {
    // The two families whose verdict turns on an element's words. Neither is
    // named as a constant: the second reads the same `text` slot (and, for a
    // connector end label, props that only exist on a connector, which are
    // watched through their own element's change anyway).
    if (
      (rule.family === 'label-presence' || rule.family === 'label-syntax') &&
      couldBeRealtime(rule, profiles)
    ) {
      props.add('text');
    }
    // The level a VIEW declares decides which roles it admits, so changing it —
    // or clearing it back to "free sketch", which DELETES the key, which is why
    // `touchesVerdict` reads `oldValues` too — re-judges everything drawn on
    // that frame. Derived from the rule's own declaration and never from a name
    // the engine knows, exactly like the transition toggles below.
    if (rule.admissibility !== undefined) {
      props.add(rule.admissibility.levelProp);
    }
    if (rule.background === undefined) continue;
    for (const prop of backgroundTransitionVisibleProps(rule.background)) {
      props.add(prop);
    }
  }
  return props;
}

/**
 * Whether an `elementUpdated` payload can have changed a verdict.
 *
 * It has to read `oldValues` as well as `props`, because a Y.Map **delete**
 * fills only the former (`syncElementFromY` puts a key in `props` for `add` and
 * `update` only). `validationExceptions` is the first {@link VERDICT_PROPS}
 * entry whose normal life includes being removed — `xywh` and `rotate` are
 * never deleted, `role` is only ever added — so this branch had never been
 * exercised. Reading `props` alone means an UNDO of an exception, which deletes
 * the key, wakes nothing: the board keeps showing a finding as excused when the
 * document no longer says so, and its Revoke button becomes a no-op.
 *
 * A payload carrying neither is unreadable, so it counts as "might have": the
 * cost of a spurious re-evaluation is a debounce tick, the cost of a missed one
 * is a board that lies.
 */
/**
 * The ids an `elementUpdated` payload makes dirty: the element itself, and —
 * when it is a group whose members changed — every member it HAD and every
 * member it HAS (#794).
 *
 * An arrow on a group stands for the group's one node (`endAliases`). When
 * that node leaves a group that survives, the arrow stops touching it, and
 * the node's own verdicts ("never reached") change without the node being
 * touched. The current members are not enough to find it: it is no longer
 * one of them, and `dirtyClosure` only sees the surface as it is now. The
 * departed member is only in `oldValues.childIds`, which `setChildIds` fills
 * for a local and a remote change alike.
 *
 * Deduplicated through a `Set`: this runs on every editor for every remote
 * membership change, and an array `includes` made a 30,000-member group cost
 * seconds per update.
 */
export function verdictDirtyIds(payload: {
  id: string;
  props?: Record<string, unknown>;
  oldValues?: Record<string, unknown>;
}): string[] {
  const ids = new Set<string>([payload.id]);
  for (const list of [payload.props?.childIds, payload.oldValues?.childIds]) {
    if (!Array.isArray(list)) continue;
    for (const id of list) {
      if (typeof id === 'string') ids.add(id);
    }
  }
  return [...ids];
}

export function touchesVerdict(
  payload: {
    props?: Record<string, unknown>;
    oldValues?: Record<string, unknown>;
  },
  watched: ReadonlySet<string> | readonly string[] = VERDICT_PROPS
): boolean {
  const { props, oldValues } = payload;
  if (!props && !oldValues) return true;
  for (const prop of watched) {
    if (props !== undefined && prop in props) return true;
    if (oldValues !== undefined && prop in oldValues) return true;
  }
  return false;
}

/**
 * Owns the evaluation and the reactive violation list. No-op until a framework
 * registers a rule.
 */
export class ValidationManager extends InteractivityExtension {
  static override key = 'validation-manager';

  /**
   * Current violations. The reactive seam a host panel (wave 2) subscribes to;
   * wave 1 ships only the canvas affordance.
   */
  readonly violations$ = signal<readonly Violation[]>([]);

  /**
   * Level 3 — what an AI audit reported, and ONLY that (PF14.1).
   *
   * A second signal rather than a marked subset of {@link violations$}, and the
   * reason is the invariant the whole audit seam exists to protect: **the
   * deterministic engine never depends on the AI**. Nothing in `evaluate()`
   * reads this signal, writes it or is slowed by it; nothing here is ever
   * recomputed, carried over by an incremental pass, or judged by a profile.
   * The 16 ms budget is measured on a function that cannot see this field.
   *
   * Merging the two lists and discriminating by severity would have been
   * cheaper to type and much more expensive to reason about: every consumer of
   * `violations$` — the overlay, the timeline, the bubble, the exception
   * toolbar, `userFacingViolations`, the incremental carry-over — would have
   * had to learn to skip entries it must never touch, and forgetting one of
   * them in some future slice would put a model's opinion behind a canvas
   * bracket. Two signals make that a type error instead of a review.
   *
   * The findings ARE violation objects (`AuditFinding` is assignable to
   * {@link Violation}, pinned by a test), so a host panel renders them with the
   * code it already has. They are session state, never persisted: an audit is
   * an opinion at a moment, and the document says what it contains, not what a
   * model thought of it on Tuesday.
   */
  readonly auditFindings$ = signal<readonly AuditFinding[]>([]);

  /**
   * Publish an audit's results. The ONLY writer of {@link auditFindings$}, and
   * deliberately dumb: it stores, it does not evaluate, re-judge or merge.
   *
   * Replaces rather than appends — a run's findings are a whole answer about
   * the board as it was, so accumulating two runs would show a user a
   * contradiction and call it a list.
   */
  setAuditFindings(findings: readonly AuditFinding[]): void {
    this.auditFindings$.value = findings;
  }

  /**
   * Which violations are still FRESH, i.e. still owed the loud bracket.
   *
   * It lives here rather than inside the overlay because the affordance has two
   * halves on two different technologies — a canvas bracket that fades, and a
   * DOM badge that takes over — and they are mutually exclusive: the badge
   * appears only once the bracket is fully gone. Two copies of "when did I
   * first see this" would drift, and the handover would show both at once or
   * neither.
   *
   * Session state, never persisted: a document says which rules it breaks, not
   * when you happened to look at them.
   */
  readonly timeline = new ViolationTimeline();

  /**
   * The last check-up (PF5.14), or `null` while none has been asked for.
   *
   * A SEPARATE signal from {@link violations$}, and that separation is the whole
   * design: a remark never reaches the timeline, the bracket or the badge,
   * because it never reaches the list those three read. "Outside the canvas
   * affordance" is therefore a property of the wiring, not a filter somebody has
   * to remember to apply.
   *
   * Reset to `null` on unmount and never persisted: a document says what it
   * contains, not when somebody last checked it.
   */
  readonly checkup$ = signal<CheckupRun | null>(null);

  /**
   * The element whose Map quality panel is OPEN, or `null` — the seam between
   * the toolbar entry that asks for it (`validation-toolbar.ts`, PF7.11) and the
   * widget that draws it.
   *
   * A signal rather than a DOM call because the two live in different trees: the
   * entry is a lit template inside `editor-menu-button`'s shadow root, and the
   * panel is a widget on the root block. Session state, like every other "what
   * is open" in this file.
   */
  readonly mapQualityFor$ = signal<string | null>(null);

  private _pending: ReturnType<typeof setTimeout> | null = null;

  /**
   * Bumped by every {@link runCheckup}, so a run that yielded the thread can
   * tell it has been superseded and drop its partial results on the floor
   * instead of overwriting a newer answer.
   */
  private _checkupGeneration = 0;

  /**
   * How long {@link runCheckup} may hold the thread between two rules.
   *
   * Settable rather than fixed so the interruption and the supersession are
   * TESTABLE with the rules a framework actually ships: at the shipped default
   * the Wardley check-up costs half a millisecond and never yields, which would
   * leave the whole race path unreached by anything. Dropped to zero, every rule
   * becomes a slice.
   */
  checkupSliceMs = CHECKUP_SLICE_MS;

  /**
   * Element ids added, removed or updated since the last verdict — the dirty
   * set of PF5.13. Filled by the subscriptions, drained by every evaluation.
   */
  private _dirty = new Set<string>();

  /** Whether {@link violations$} holds a verdict a dirty set can build on. */
  private _evaluated = false;

  /**
   * The ids that were framework BACKGROUNDS at the last evaluation.
   *
   * `no-overlap` already sends the surface back through a full sweep when a
   * frame is touched, and it finds a DELETED one by looking for its id in the
   * previous findings — the only trace a departed element leaves. That trace
   * does not exist when the frame's profile put the rule on `'off'`: the
   * findings measured against it were dropped by `applyProfiles`, so `previous`
   * is empty, the deletion looks like an ordinary one, and the overlap that
   * comes back to life under the default profile is never reported. No family
   * can close that hole — an element that is gone from the surface AND absent
   * from the findings is invisible to everything except a memory of it.
   *
   * So the manager keeps that memory. A dirty id that used to be a background
   * forces the full pass, whatever the previous findings say or fail to say —
   * which makes `incremental === full` true by construction rather than by the
   * luck of no shipped profile using `'off'` yet.
   */
  private _backgrounds: ReadonlySet<string> = new Set();

  /**
   * Where every element WAS, frame by frame, at the last evaluation — the other
   * half of the memory {@link _backgrounds} is, and for the same kind of reason.
   *
   * A `'frame'`-scope verdict is about a frame's whole content, so an element
   * that has just LEFT one changes the answer there as much as it does where it
   * landed — and the surface, which only knows where things are now, cannot say
   * where anything was. See {@link frameMembership}: empty, and free, unless a
   * frame-scope rule is registered.
   */
  private _membership: ReadonlyMap<string, readonly string[]> = new Map();

  private _rules: readonly ValidationRule[] | null = null;

  /** Registered rules, resolved once. Empty when every framework is flagged off. */
  private get _activeRules(): readonly ValidationRule[] {
    this._rules ??= Array.from(
      this.std.provider.getAll(ValidationRuleIdentifier).values()
    );
    return this._rules;
  }

  private _verdictProps: ReadonlySet<string> | null = null;

  /**
   * The props worth re-evaluating for, given what is registered. Resolved once,
   * beside the rules it is derived from — see {@link verdictPropsOf}.
   */
  private get _watchedProps(): ReadonlySet<string> {
    this._verdictProps ??= verdictPropsOf(
      this._activeRules,
      this._activeProfiles
    );
    return this._verdictProps;
  }

  private _nudges: readonly QualityNudge[] | null = null;

  /**
   * Registered nudges, resolved once. Empty when no framework ships one, or
   * when every framework is flagged off.
   */
  private get _activeNudges(): readonly QualityNudge[] {
    this._nudges ??= Array.from(
      this.std.provider.getAll(QualityNudgeIdentifier).values()
    );
    return this._nudges;
  }

  private _frameworks: readonly ValidationFrameworkDef[] | null = null;

  /**
   * Registered root-instance declarations, resolved once. Empty when every
   * framework derives its frames from its rules, which is all of them but the
   * ones that ship no rule at all — see {@link ValidationFrameworkDef}.
   */
  private get _activeFrameworks(): readonly ValidationFrameworkDef[] {
    this._frameworks ??= Array.from(
      this.std.provider.getAll(ValidationFrameworkIdentifier).values()
    );
    return this._frameworks;
  }

  private _profiles: readonly ValidationProfile[] | null = null;

  /**
   * Registered profiles, resolved once. Empty when no framework ships one, in
   * which case every rule is judged by its own declared severity.
   */
  private get _activeProfiles(): readonly ValidationProfile[] {
    this._profiles ??= Array.from(
      this.std.provider.getAll(ValidationProfileIdentifier).values()
    );
    return this._profiles;
  }

  private _subscriptions: { unsubscribe(): void }[] = [];

  private _disposeSurfaceEffect: (() => void) | null = null;

  private get _overlay(): ValidationOverlay | null {
    return this.std.getOptional(
      OverlayIdentifier(ValidationOverlay.overlayName)
    ) as ValidationOverlay | null;
  }

  override mounted() {
    // No rule registered => never subscribe, never evaluate. The cost of
    // validation on a board where nothing can be evaluated is this single
    // length check, once.
    //
    // Deliberately about the RULES alone, and not about the root-instance
    // declarations that also feed `frameworksOf`: what the subscriptions drive
    // is the evaluation, and a framework that registers no rule has nothing to
    // evaluate however many frames it declares. Its tooling reaches the user
    // through getters nobody subscribes to — `nudgesFor` for the Map quality
    // popup, `profilesFor` for the toolbar dropdown — which are called on the
    // element in hand at the moment of the gesture, and answer the same thing
    // whether or not this method ever ran.
    if (this._activeRules.length === 0) return;

    // The surface is a SIGNAL, not a fact: it can legitimately be null at
    // mount and arrive later, and it is replaced if the surface block is. A
    // one-shot peek here would leave validation silently dead for the whole
    // session — hence tracking it rather than reading it once.
    this._disposeSurfaceEffect = effect(() => {
      this._resubscribe(this.gfx.surface$.value);
    });
  }

  override unmounted() {
    if (this._pending) clearTimeout(this._pending);
    this._pending = null;
    this._disposeSurfaceEffect?.();
    this._disposeSurfaceEffect = null;
    this._unsubscribe();
    this._dirty.clear();
    this._evaluated = false;
    this._backgrounds = new Set();
    this._membership = new Map();
    this.timeline.clear();
    // Supersede any check-up still yielding between two rules, and forget the
    // last one: both are session state, and a stale answer outliving the
    // surface it was measured on is a panel that lies.
    this._checkupGeneration += 1;
    this.checkup$.value = null;
    this.mapQualityFor$.value = null;
    // Session state, and the session is over. An audit describes a board at a
    // moment; carrying one across a remount would show it against a different
    // surface (PF14.1).
    this.auditFindings$.value = [];
    super.unmounted();
  }

  private _unsubscribe() {
    for (const subscription of this._subscriptions) subscription.unsubscribe();
    this._subscriptions = [];
  }

  private _resubscribe(surface: SurfaceBlockModel | null) {
    this._unsubscribe();
    if (!surface) return;

    this._subscriptions.push(
      surface.elementAdded.subscribe(({ id }) => this._schedule(id))
    );
    this._subscriptions.push(
      surface.elementRemoved.subscribe(({ id }) => {
        // A check-up measured on a map that no longer exists is an answer about
        // nothing. The panel is closed by then (the widget watches the same
        // signal), but the result would otherwise sit in memory waiting to be
        // shown against whatever the user opens next.
        this._forgetCheckupOf(id);
        this._schedule(id);
      })
    );
    this._subscriptions.push(
      surface.elementUpdated.subscribe(payload => {
        // A prop that cannot change a verdict must not even rearm the timer.
        if (!touchesVerdict(payload, this._watchedProps)) return;
        for (const id of verdictDirtyIds(payload)) this._schedule(id);
      })
    );
    // A new surface knows nothing about the last one: judge it in full.
    this.evaluate();
  }

  private _schedule(id: string) {
    this._dirty.add(id);
    if (this._pending) clearTimeout(this._pending);
    this._pending = setTimeout(() => {
      this._pending = null;
      this.evaluate(true);
    }, VALIDATION_DELAY_MS);
  }

  /**
   * Evaluate now. Exposed so a host (and the bench) can drive it directly.
   *
   * An incremental pass is the privilege of WHOEVER KNOWS WHAT CHANGED — the
   * debounced path by default, and since PF7.9 any caller willing to say so:
   * `true` runs the debounced path's own accumulated dirty set, an object seeds
   * the same pipeline with the caller's, `false` (the default) pays for a full
   * pass. Nothing about the guarantee is relaxed by opening it: a full pass is
   * always right, and a wrong seed is still a board that lies — so a caller that
   * is not certain hands in nothing rather than a guess.
   *
   * The seed may contain FRAME ids, and that is a request rather than a mistake:
   * a frame among the dirty ids means "re-judge this board", and it lands on the
   * {@link _backgrounds} guard below, which is exactly a full pass.
   *
   * A pending debounce is never lost: what it had accumulated is folded INTO the
   * seed and its timer cleared, so one pass answers both questions.
   */
  evaluate(seed: boolean | { dirty: ReadonlySet<string> } = false) {
    const rules = this._activeRules;
    const surface = this.gfx.surface;
    // Whatever happens below, what accumulated is now accounted for: a dirty
    // set left behind would be replayed against a later, unrelated snapshot.
    const dirty = this._dirty;
    this._dirty = new Set();
    if (typeof seed === 'object') {
      for (const id of seed.dirty) dirty.add(id);
      if (this._pending) clearTimeout(this._pending);
      this._pending = null;
    }
    if (rules.length === 0 || !surface) return;

    const previous = this.violations$.peek();
    // A frame that WAS there and is now dirty invalidates attributions no
    // pair-wise re-test would reach — including, when its profile silenced the
    // rule, findings that were never recorded for the family to find.
    const frameTouched = [...dirty].some(id => this._backgrounds.has(id));
    const violations = evaluateRules(
      rules,
      surface.elementModels,
      this._activeProfiles,
      seed !== false && this._evaluated && dirty.size > 0 && !frameTouched
        ? { dirty, previous, wasIn: this._membership }
        : undefined
    );
    this._evaluated = true;
    this._backgrounds = backgroundElementIds(
      rules,
      surface.elementModels,
      this._activeProfiles
    );
    this._membership = frameMembership(
      rules,
      surface.elementModels,
      this._activeProfiles
    );
    // Stay silent when nothing changed: `violations$` is the seam a host panel
    // subscribes to, and a clean board must not wake it on every debounce tick.
    if (violations.length === 0 && this.violations$.peek().length === 0) return;

    // Age the marks BEFORE waking anybody, so the canvas half and the DOM half
    // read the same clock within one evaluation and never disagree about which
    // of the two markers is due.
    //
    // Exempted findings are dropped HERE and only here: `violations$` keeps
    // them, so the bubble and a host panel see the full picture, while the
    // flash and the bracket see only what is still asking for something.
    const shown = liveViolations(userFacingViolations(violations));
    this.timeline.sync(shown, performance.now());

    this.violations$.value = violations;
    this._overlay?.setViolations(shown, this.timeline);
  }

  /** The registered rule with this id, if its framework is enabled. */
  ruleOf(ruleId: string): ValidationRule | undefined {
    return this._activeRules.find(rule => rule.id === ruleId);
  }

  /**
   * The profiles selectable on `element`, i.e. those of every framework it is a
   * ROOT INSTANCE of ({@link frameworksOf}).
   *
   * Gated for free: flag off, nothing registered, no framework, no profile
   * offered. A framework that ships profiles and is a root instance of nothing —
   * neither a rule framing against the role nor a declaration naming it —
   * offers nothing to choose between, correctly.
   *
   * Empty for a neutral element, and for a background authored before its role
   * existed: no role, no framework, no profile.
   */
  profilesFor(element: GfxPrimitiveElementModel): readonly ValidationProfile[] {
    const frameworks = this.frameworksOf(element);
    if (frameworks.size === 0) return [];

    return this._activeProfiles.filter(profile =>
      frameworks.has(profile.framework)
    );
  }

  /**
   * The frameworks `element` is a ROOT INSTANCE of — those with a registered
   * rule measuring against a background carrying this element's role, and those
   * that declared the role outright ({@link ValidationFrameworkDef}).
   *
   * The one test that decides whether an element is a framework's frame, and the
   * only one: every per-instance surface (the profile picker, the nudge
   * checklist, the check-up) agrees about what a root instance is without any of
   * them saying so twice. Both sources are registered from the flag-gated view
   * extension, so it stays gated for free — flag off, nothing registered, no
   * framework.
   *
   * Empty for a neutral element, and for a background authored before its role
   * existed.
   */
  frameworksOf(element: GfxPrimitiveElementModel): ReadonlySet<string> {
    return frameworksOfRole(
      element.role,
      this._activeRules,
      this._activeFrameworks
    );
  }

  /**
   * The nudges offered on `element` (PF7.10), in declared order.
   *
   * Same derivation as {@link profilesFor} and gated the same way: a framework
   * that registers no nudge — or whose flag is off — offers none, and the ids
   * already ticked on the element stay written, unread, until it comes back.
   */
  nudgesFor(element: GfxPrimitiveElementModel): readonly QualityNudge[] {
    const frameworks = this.frameworksOf(element);
    if (frameworks.size === 0) return [];

    return this._activeNudges
      .filter(nudge => frameworks.has(nudge.framework))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  /**
   * The on-demand rules a check-up on `element` would walk (PF5.14) — under the
   * levels the surface's frames are on right now (PF7.6).
   */
  checkupRulesFor(
    element: GfxPrimitiveElementModel
  ): readonly ValidationRule[] {
    const frameworks = this.frameworksOf(element);
    if (frameworks.size === 0) return [];
    return checkupRules(
      this._activeRules,
      this.gfx.surface?.elementModels ?? [],
      this._activeProfiles
    ).filter(rule => frameworks.has(rule.framework));
  }

  /**
   * Whether `element` has a Map quality panel to open at all: a framework of
   * its own declaring a NUDGE.
   *
   * The panel is the checklist and nothing else since the PO recette of
   * 02/08/2026, so this asks for the checklist and nothing else — a framework
   * that declared only on-demand rules would otherwise be offered a panel with
   * nothing in it. {@link checkupRulesFor} and {@link runCheckup} are unchanged
   * and unrelated: a host can still ask for a check-up, it simply is not what
   * this panel is.
   *
   * Generic by construction (PF7.11) — nothing here names a framework. A second
   * framework shipping nudges gets the entry and the panel with no code written
   * anywhere.
   */
  hasMapQuality(element: GfxPrimitiveElementModel): boolean {
    return this.nudgesFor(element).length > 0;
  }

  /**
   * Open the Map quality panel on `element`; the widget draws it.
   *
   * Opening on a DIFFERENT instance forgets the last check-up. The panel already
   * refuses to render a run belonging to another map ({@link CheckupRun.backgroundId}),
   * so this is not what makes the display correct — it is what stops a result
   * measured on a map the user has moved on from (or deleted) sitting in memory
   * waiting to be shown again. Reopening on the SAME map keeps its stamp, which
   * is the one case where "last check-up: 01:51" is worth reading.
   */
  openMapQuality(element: GfxPrimitiveElementModel): void {
    this._forgetCheckupOf(element.id, true);
    this.mapQualityFor$.value = element.id;
  }

  closeMapQuality(): void {
    this.mapQualityFor$.value = null;
  }

  /**
   * Drop the current check-up when it is about `backgroundId` — or, with
   * `unless`, when it is about anything else.
   *
   * The two callers are the two ways a run stops being about something the user
   * can look at: the instance it measured was deleted, and the panel moved to a
   * different instance.
   */
  private _forgetCheckupOf(backgroundId: string, unless = false): void {
    const run = this.checkup$.peek();
    if (run === null) return;
    if ((run.backgroundId === backgroundId) !== unless) {
      this.checkup$.value = null;
    }
  }

  /**
   * Run the check-up on `element` (PF5.14).
   *
   * ## It is about ONE instance
   *
   * The walk covers the whole surface — that is where the elements are — but the
   * ANSWER is narrowed to the map that was asked about, on
   * {@link Violation.backgroundId}, which every family measuring against a frame
   * already records. A board carrying two Wardley maps holds two independent
   * answers, and handing the panel a tally over both would be exactly the
   * whole-surface count {@link evaluateMajorityFact} goes out of its way not to
   * compute. Narrowed HERE and not at the rendering: a run that reaches a host,
   * a report or the agent has to already be about one map.
   *
   * ## Why this is async, for two rules that take a microsecond
   *
   * Because the moment exists precisely so that a framework may ship a control
   * that does NOT fit a frame. A check-up walks the surface with no dirty set
   * and no budget over its head, and the honest way to offer that is to be
   * interruptible: the driver evaluates ONE RULE at a time — the smallest slice
   * that has a meaning — and yields the thread whenever the slice has held it
   * for {@link checkupSliceMs}. The panel sees `done` climb towards `total`, so
   * progress is the same value the results arrive in and there is no second
   * signal to keep in step.
   *
   * A run started while another is still yielding SUPERSEDES it: the older one
   * notices its generation is stale on its next slice and drops what it had.
   * Clicking twice therefore gives the second answer, never a race between two.
   *
   * ## A rule that throws
   *
   * ...ends the run, visibly. The failure must not leave the panel believing a
   * check-up is in flight — that reads as "Checking…" for ever and disables the
   * one button that could try again, on every map, until the editor is
   * remounted. So the run is finished with {@link CheckupRun.error} and whatever
   * it had managed to collect.
   *
   * ## A SEED, i.e. "audit this much of it" (PF7.9)
   *
   * `seed` narrows the QUESTION, never the answer's honesty: the run judges the
   * closure of those ids ({@link evaluateCheckup}) and carries nothing, so what
   * comes back is `full ∩ about-the-seed` — the same verdicts a whole-board
   * check-up would have produced there, and none of the ones it would have
   * produced elsewhere. A host that has a selection can therefore ask about it;
   * one that has not passes nothing and gets the whole map, as before.
   *
   * @returns the finished run, or `null` if it was superseded or there was
   * nothing to run.
   */
  async runCheckup(
    element: GfxPrimitiveElementModel,
    seed?: ReadonlySet<string>
  ): Promise<CheckupRun | null> {
    const rules = this.checkupRulesFor(element);
    const generation = ++this._checkupGeneration;
    const backgroundId = element.id;
    if (rules.length === 0) {
      this.checkup$.value = null;
      return null;
    }

    const at = Date.now();
    const results: Violation[] = [];
    const total = rules.length;
    let sliceStart = performance.now();
    this.checkup$.value = { backgroundId, at, results: [], done: 0, total };

    for (let i = 0; i < total; i++) {
      // The surface is re-read on every slice: the user can keep drawing while
      // this runs, and a rule must be judged against the board as it is now,
      // not against a snapshot taken before the last yield.
      const surface = this.gfx.surface;
      if (!surface || generation !== this._checkupGeneration) return null;

      try {
        for (const remark of evaluateCheckup(
          [rules[i]],
          surface.elementModels,
          this._activeProfiles,
          seed
        )) {
          // This map's remarks, and only this map's. A family that measures
          // against no frame records no `backgroundId` and is dropped: it has
          // said nothing about the instance the user is looking at.
          if (remark.backgroundId === backgroundId) results.push(remark);
        }
      } catch (error) {
        console.error(
          `[validation] check-up rule "${rules[i].id}" threw`,
          error
        );
        const failed: CheckupRun = {
          backgroundId,
          at,
          results: [...results],
          // Finished, deliberately: see the note above. A locked button is a
          // worse failure than a reported one.
          done: total,
          total,
          error: true,
        };
        this.checkup$.value = failed;
        return failed;
      }

      this.checkup$.value = {
        backgroundId,
        at,
        results: [...results],
        done: i + 1,
        total,
      };

      if (
        i + 1 < total &&
        performance.now() - sliceStart > this.checkupSliceMs
      ) {
        // Back of the queue, so paint and input go first. `setTimeout(0)` and
        // not a microtask: a microtask would yield the call stack and nothing
        // else, which is exactly the freeze this exists to avoid.
        await new Promise(resolve => setTimeout(resolve, 0));
        sliceStart = performance.now();
      }
    }

    return generation === this._checkupGeneration ? this.checkup$.peek() : null;
  }

  /**
   * The profile `element` is actually checked against — the one it names, or
   * its framework's default. `undefined` when it is not a root instance of any
   * enabled framework, or when its framework ships no profile.
   */
  profileOf(element: GfxPrimitiveElementModel): ValidationProfile | undefined {
    const available = this.profilesFor(element);
    const named = available.find(
      profile => profile.id === element.validationProfile
    );
    if (named) return named;
    const framework = available[0]?.framework;
    return framework === undefined
      ? undefined
      : defaultProfileOf(available, framework);
  }

  /**
   * Put `element` on `profileId`, and re-judge the board on the spot.
   *
   * Choosing the DEFAULT clears the key rather than writing it, so a background
   * that never left the default stays byte-identical to one created before
   * profiles existed — and a user who tries strict and comes back leaves no
   * trace. Everything else is one flat string in the same `@field()` the role
   * and the exceptions live in: it syncs, it undoes, it survives a copy and an
   * export, with no block schema change.
   *
   * Exceptions are deliberately left alone. A level of requirement is not an
   * amnesty: raising it must not resurrect decisions the user made, and
   * lowering it must not quietly delete them (PF9.3).
   *
   * @returns whether the document actually changed.
   */
  setProfile(element: GfxPrimitiveElementModel, profileId: string): boolean {
    // The write below goes through a `@field()` accessor, i.e. `store.transact`,
    // which has no readonly guard of its own. A readonly board arbitrates
    // nothing — and `false` keeps the caller's telemetry silent too.
    if (this.std.store.readonly) return false;
    const available = this.profilesFor(element);
    const target = available.find(profile => profile.id === profileId);
    // Never write a profile nobody registered, nor one belonging to a framework
    // this element is not a background of.
    if (!target) return false;

    const isDefault =
      defaultProfileOf(available, target.framework)?.id === target.id;
    const next = isDefault ? undefined : target.id;
    if ((element.validationProfile ?? undefined) === next) return false;

    if (next === undefined) element.clearField('validationProfile');
    else element.validationProfile = next;

    // The 120 ms debounce would get there on its own; the gesture has to land
    // immediately, exactly like an exception does.
    this.evaluate();
    return true;
  }

  /**
   * Which elements an exception of the given scope is written on.
   *
   * `element` — the elements the rule actually indicts, which is what makes the
   * exception local (PF8.2): excusing one component says nothing about the next.
   *
   * `map` — the background element these findings were MEASURED AGAINST, and
   * only that one. It comes from {@link Violation.backgroundId}, recorded by the
   * rule family when it picked the frame, so a board carrying three maps holds
   * three independent arbitrations and a gesture made on one writes on one.
   * That choice is what lets a map-wide arbitration exist with NO block schema
   * change and no hidden per-document store: it is one more value in the same
   * `@field()`, on an element that is selected, copied, exported and deleted
   * like any other. A family that measures against no background records no
   * `backgroundId`, has no map to hang an exception on, and offers no map scope.
   */
  private _targetsOf(
    violations: readonly Violation[],
    scope: ExemptionScope,
    surface: SurfaceBlockModel
  ): GfxPrimitiveElementModel[] {
    const ids =
      scope === 'map'
        ? new Set(
            violations
              .map(violation => violation.backgroundId)
              .filter((id): id is string => id !== undefined)
          )
        : new Set(violations.flatMap(violation => violation.elementIds));

    return Array.from(ids)
      .map(id => surface.getElementById(id))
      .filter((el): el is GfxPrimitiveElementModel => el !== null);
  }

  /**
   * Grant or revoke `ruleId`'s exception at `scope`, over the elements the given
   * violations indict.
   *
   * Takes the whole set rather than one violation on purpose: a Wardley
   * component is a GROUP, so one bubble line can stand for several indicted
   * members, and one click has to settle all of them.
   *
   * Re-evaluates on the spot instead of waiting for the 120 ms debounce the
   * field write would trigger anyway — the gesture must apply immediately
   * (PF8.1).
   *
   * @returns the elements actually written to, so the caller can tell a real
   * arbitration from a no-op and only report the former.
   */
  setException(
    violations: readonly Violation[],
    scope: ExemptionScope,
    granted: boolean,
    author?: string
  ): GfxPrimitiveElementModel[] {
    // Same transact hole as `setProfile`; an empty return is what keeps the
    // bubble from emitting Granted/Revoked telemetry for a write that never
    // happened.
    if (this.std.store.readonly) return [];
    const ruleId = violations[0]?.ruleId;
    const surface = this.gfx.surface;
    if (ruleId === undefined || !surface) return [];
    // Never write an exception for a rule nobody registered: with the framework
    // flagged off there is no rule to arbitrate on.
    if (!this.ruleOf(ruleId)) return [];

    const targets = this._targetsOf(violations, scope, surface).filter(
      element => hasException(element, ruleId) !== granted
    );
    if (targets.length === 0) return [];

    // One timestamp for the whole gesture: a single click is a single decision,
    // whatever number of elements it happens to touch.
    const at = Date.now();
    for (const element of targets) {
      if (granted) grantException(element, ruleId, author, at);
      else revokeException(element, ruleId);
    }

    this.evaluate();
    return targets;
  }

  /**
   * The exceptions on `element` that can still be taken back — those it answers
   * for ({@link exceptionsAnchoredOn}) whose rule is actually REGISTERED.
   *
   * The rule filter is what makes the menu entry disappear with the framework:
   * flag off, no rule reaches the container, so there is nothing to arbitrate
   * on and nothing to offer. The exceptions themselves are untouched — they are
   * document data and outlive the tooling (PF8.6).
   */
  revocableExceptionsOn(
    element: GfxPrimitiveElementModel
  ): AnchoredException[] {
    const surface = this.gfx.surface;
    if (!surface) return [];
    return exceptionsAnchoredOn(element, surface).filter(
      ({ ruleId }) => this.ruleOf(ruleId) !== undefined
    );
  }

  /**
   * Take back every exception `element` answers for, in one gesture.
   *
   * @returns one entry per (rule, scope) actually written, so the caller can
   * report the arbitration and tell a real one from a no-op.
   */
  revokeExceptionsOn(element: GfxPrimitiveElementModel): RevokedException[] {
    // Same transact hole as `setProfile`, same telemetry contract: no entry
    // returned, nothing reported.
    if (this.std.store.readonly) return [];
    const anchored = this.revocableExceptionsOn(element);
    if (anchored.length === 0) return [];

    const reported = new Map<string, RevokedException>();
    for (const { element: target, ruleId } of anchored) {
      const rule = this.ruleOf(ruleId);
      if (!rule) continue;
      revokeException(target, ruleId);

      // An exception written on the framework's own background IS the map-wide
      // one — the same test `applyExceptions` uses to read it back.
      const scope: ExemptionScope =
        rule.backgroundRole !== undefined &&
        target.role !== undefined &&
        roleIsA(target.role, rule.backgroundRole, rule.roles)
          ? 'map'
          : 'element';

      const key = `${ruleId}|${scope}`;
      const entry = reported.get(key);
      if (entry) entry.elementCount += 1;
      else {
        reported.set(key, {
          ruleId,
          framework: rule.framework,
          scope,
          elementCount: 1,
        });
      }
    }

    this.evaluate();
    return Array.from(reported.values());
  }
}

/**
 * Where a mark is DRAWN for one violating element: the outermost canvas group
 * containing it, or the element itself when it is not grouped.
 *
 * A RENDERING decision, not a semantic one. The violation object keeps naming
 * the elements actually at fault (`elementIds`); the group never appears in it,
 * is never evaluated, and carries no role. This exists because a mark drawn on
 * a lone member — a Wardley component is a group of {node, label} — collides
 * with the group's own selection rect and becomes unreadable.
 *
 * Frames are deliberately skipped: they are group-compatible BLOCKS and appear
 * in the group chain, but framing a whole frame would be a wild over-reach.
 */
function anchorOf(elementId: string, surface: SurfaceBlockModel) {
  const element = surface.getElementById(elementId);
  if (!element) return null;

  // `getGroups` walks outward, so the last CANVAS group is the outermost one.
  const canvasGroups = surface
    .getGroups(elementId)
    .filter(group => group instanceof GfxGroupLikeElementModel);
  return canvasGroups[canvasGroups.length - 1] ?? element;
}

/**
 * What SHAPE the anchor is, and therefore where its persistent badge belongs.
 *
 * The same split {@link RoleKind} makes for MEASURING, made here for MARKING,
 * and for the same reason: the bounding box of a diagonal link covers half the
 * map, so its top-right corner is a point on the white paper with nothing under
 * it. The PO's capture of 02/08 is exactly that — an amber dot floating a
 * hundred units away from the trait it accuses.
 *
 * - `node` — marked on the top-right corner of its bounds, as before.
 * - `edge` — marked on the MIDDLE of the link: the midpoint of the drawn path
 *   when the element exposes one, and otherwise the intersection of the
 *   bounding rectangle's diagonals, which is its centre.
 */
export type ViolationAnchorKind = 'node' | 'edge';

/**
 * One anchor and everything reported against it: where to draw, and what the
 * detail bubble has to list when the badge on it is clicked.
 */
export interface ViolationAnchor {
  /** The element the mark is drawn on — the outermost group, or the element. */
  id: string;
  bound: Bound;
  /** What the mark is pinned to. See {@link ViolationAnchorKind}. */
  kind: ViolationAnchorKind;
  /**
   * Where the persistent badge is pinned, in MODEL space — the one point both
   * the badge and the bubble it opens are laid out from.
   *
   * Computed here rather than by the widget so it is one pure function of the
   * document, testable with asserted coordinates and identical for every
   * surface that ever draws a mark.
   */
  markAt: [number, number];
  violations: Violation[];
}

/**
 * The MIDDLE of a drawn path, by arc length — not the middle point of the
 * array, which on an elbowed connector is wherever the router happened to put a
 * bend.
 */
function pathMidpoint(path: readonly Point[]): Point | null {
  if (path.length === 0) return null;
  if (path.length === 1) return [path[0][0], path[0][1]];

  let total = 0;
  for (let i = 1; i < path.length; i++) {
    total += Math.hypot(
      path[i][0] - path[i - 1][0],
      path[i][1] - path[i - 1][1]
    );
  }
  // A degenerate path (every point on top of the last) has no middle to find;
  // any of its points is the answer.
  if (total === 0) return [path[0][0], path[0][1]];

  let walked = 0;
  for (let i = 1; i < path.length; i++) {
    const from = path[i - 1];
    const to = path[i];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (walked + length >= total / 2) {
      const t = length === 0 ? 0 : (total / 2 - walked) / length;
      return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
    }
    walked += length;
  }
  return [path[path.length - 1][0], path[path.length - 1][1]];
}

/**
 * Whether the mark on this element belongs on the MIDDLE of a link rather than
 * on a corner of a box.
 *
 * Two independent answers, either of which is enough, because they are the two
 * ways an edge can be one:
 *
 * 1. its ROLE says so — a declared role of `kind: 'edge'`, which is the
 *    semantic answer and the one a framework owns;
 * 2. its GEOMETRY says so — the element exposes a path ({@link elementPath}),
 *    which covers a generalist connector carrying no role at all, and an
 *    element whose framework is not loaded.
 *
 * Vocabularies are optional: a caller that has none (the canvas overlay, which
 * only ever reads `bound`) still gets the geometric answer.
 */
function anchorKindOf(
  element: unknown,
  vocabularies: readonly RoleDefs[]
): ViolationAnchorKind {
  // A GROUP is never an edge, whatever it contains: the mark frames the group's
  // box, and the middle of that box is not on any of its members.
  if (element instanceof GfxGroupLikeElementModel) return 'node';

  const role = (element as { role?: RoleId }).role;
  for (const defs of vocabularies) {
    const def = role === undefined ? undefined : defs[role];
    if (def?.kind === 'edge') return 'edge';
  }
  return elementPath(element) !== null ? 'edge' : 'node';
}

/**
 * Where the badge for `element` is pinned, in model space.
 *
 * Exported so a test can assert the coordinate rather than the rendering, and
 * so the widget converts ONE point instead of reproducing the offsets.
 */
function markPointOf(
  element: unknown,
  kind: ViolationAnchorKind,
  bound: Bound
): [number, number] {
  if (kind === 'edge') {
    const middle = pathMidpoint(elementPath(element) ?? []);
    // The intersection of the rectangle's diagonals — its centre — for an edge
    // the layout has not routed yet.
    return middle ?? [bound.x + bound.w / 2, bound.y + bound.h / 2];
  }
  // Outside the corner by the mark's gap plus half a badge, so it does not land
  // under the selected-rect north-east resize handle.
  const offset = VIOLATION_MARK_PADDING + VIOLATION_BADGE_SIZE / 2;
  return [bound.maxX + offset, bound.y - offset];
}

/**
 * Group violations by the anchor their mark is drawn on — one entry per
 * anchor, so several violating members of the same group share a single
 * bracket, a single badge and a single bubble.
 *
 * Pure and stateless, and called at paint time by both halves of the
 * affordance, so the mark follows a group that moves and falls back onto the
 * element the moment the group is dissolved, with nothing to invalidate.
 *
 * @param vocabularies the registered role vocabularies, for the SEMANTIC half
 * of "is this an edge" ({@link anchorKindOf}). Optional: a caller that only
 * reads `bound` — the canvas overlay draws the same bracket either way — needs
 * none, and still gets the geometric answer.
 */
export function resolveViolationAnchors(
  violations: readonly Violation[],
  surface: SurfaceBlockModel,
  vocabularies: readonly RoleDefs[] = []
): ViolationAnchor[] {
  const anchors = new Map<string, ViolationAnchor>();

  for (const violation of violations) {
    for (const id of violation.elementIds) {
      const anchor = anchorOf(id, surface);
      if (!anchor) continue;

      let entry = anchors.get(anchor.id);
      if (!entry) {
        const bound = anchor.elementBound;
        const kind = anchorKindOf(anchor, vocabularies);
        entry = {
          id: anchor.id,
          bound,
          kind,
          markAt: markPointOf(anchor, kind, bound),
          violations: [],
        };
        anchors.set(anchor.id, entry);
      }
      // A single violation naming two members of one group resolves to that
      // group twice and must be recorded once. Two SEPARATE violations of the
      // same rule stay separate here — collapsing what is DISPLAYED is the
      // bubble's call, not this function's.
      if (!entry.violations.includes(violation)) {
        entry.violations.push(violation);
      }
    }
  }

  return Array.from(anchors.values());
}

/**
 * Violations the drawing user is meant to SEE. `audit` is collected for
 * reporting and stays invisible on the canvas — that is what the severity
 * means (see {@link ViolationSeverity}), and the UI is the only place that can
 * honour it: the engine reports everything, unfiltered, to the host panel.
 */
export function userFacingViolations(
  violations: readonly Violation[]
): Violation[] {
  return violations.filter(violation => violation.severity !== 'audit');
}

/**
 * Violations still asking for something, i.e. not covered by an exception.
 *
 * This is the whole of PF8's canvas behaviour: an exempted finding is dropped
 * from the timeline, so it never flashes, and from the overlay, so it carries no
 * bracket. It keeps its badge and its line in the bubble, where it reads as
 * "exception" and can be revoked — the state changed, the finding did not
 * disappear.
 */
export function liveViolations(violations: readonly Violation[]): Violation[] {
  return violations.filter(violation => violation.exemption === undefined);
}

/**
 * One violation per RULE, first occurrence wins.
 *
 * What a detail bubble renders is rule-level — a label, a severity, a hint —
 * so two components of the same group both drawn off the map, which are two
 * violations, would produce the same sentence twice. The engine is right to
 * report both (it names the elements); a list that repeats itself is just
 * noise. Which member moved is on the canvas, not in a list.
 */
export function distinctByRule(violations: readonly Violation[]): Violation[] {
  const byRule = new Map<string, Violation>();
  for (const violation of violations) {
    const kept = byRule.get(violation.ruleId);
    // A LIVE finding always wins the slot: two members of one group, one
    // excused and one not, must read as "this rule still applies here" rather
    // than as an exception that quietly covers both.
    if (kept === undefined || (kept.exemption && !violation.exemption)) {
      byRule.set(violation.ruleId, violation);
    }
  }
  return Array.from(byRule.values());
}

/**
 * How loudly an ANCHOR is drawn: the loudest of the violations sharing it, so
 * a fresh finding is not muted by an older one on the same group.
 *
 * The single arbiter between the two markers. `> 0` means the bracket still has
 * the anchor; exactly `0` means it is done and the badge takes over. Both
 * halves call this, on the same timeline, so they can never both claim it.
 */
export function anchorEmphasis(
  anchor: ViolationAnchor,
  timeline: ViolationTimeline,
  now: number
): number {
  let emphasis = 0;
  for (const violation of anchor.violations) {
    emphasis = Math.max(emphasis, timeline.emphasis(violation, now));
  }
  return emphasis;
}

/**
 * Mark geometry in MODEL units, deliberately — the affordance zooms with the
 * board like any element on it.
 *
 * The house convention for annotation overlays is the opposite (divide by the
 * zoom, keep a constant size on screen), and that is right for a snap guide,
 * which is transient and never numerous. It is wrong here. The dimensioning
 * case is a hundred-component map, zoomed out: screen-constant marks grow
 * relative to the content they annotate until the brackets are all you can see
 * and the map underneath is unreadable. Zoomed out far enough these become
 * small along with everything else, and that is the point — a board you cannot
 * read is a worse answer than a mark you have to zoom in to inspect.
 *
 * The one exception is the CLICK target, which lives in DOM and keeps a screen
 * minimum so it stays reachable by thumb (see the widget). Invisible padding
 * around a model-sized visual: the pattern `edgeless-auto-complete` already
 * uses on this canvas.
 */
const MARK_CORNER = 10;
const MARK_LINE_WIDTH = 2;

/**
 * Gap between the anchor's bounds and the mark, in MODEL units. Exported
 * because the badge sits ON the bracket's top-right corner and has to use the
 * same gap to land there.
 */
export const VIOLATION_MARK_PADDING = 6;

/** Diameter of the persistent badge, in MODEL units. */
export const VIOLATION_BADGE_SIZE = 16;

/** The one amber the affordance is drawn in, canvas and DOM alike. */
export const VIOLATION_MARK_COLOR = '#f5a623';

/**
 * The EPHEMERAL half of the PF7 affordance: amber corner brackets that flash on
 * the anchor of a violation the moment it appears, hold for a few seconds, then
 * fade out (see {@link ViolationTimeline}). What stays behind afterwards is the
 * badge — `affine-violation-detail-widget`, a DOM sibling of this overlay.
 *
 * The handover is strict: an anchor whose emphasis has reached zero is skipped
 * here and picked up by the badge, so the two markers are never on screen at
 * the same time. {@link anchorEmphasis} is the single arbiter, read from the
 * one timeline the manager owns.
 *
 * An overlay rather than a renderer change: it touches no element model, writes
 * nothing to the document, creates no undo entry, and disappears with the rule
 * that produced it. The fade is session state too — nothing about "when did I
 * first see this" ever reaches the document.
 *
 * The mark is anchored on the outermost enclosing canvas group rather than on
 * the bare element — see {@link resolveMarkAnchors}. Evaluation is untouched by
 * this: it stays on the element carrying the role, because its position is what
 * the rule is about.
 */
export class ValidationOverlay extends Overlay {
  static override overlayName = 'validation';

  /**
   * The violations themselves — NOT their bounds, and not their groups either.
   * Both are resolved at paint time so the mark tracks what it accuses:
   * evaluation is debounced, the renderer is not, so a frozen snapshot would
   * leave the bracket behind at the drag's starting point until 120 ms after
   * the user let go — and a dissolved group would keep framing nothing.
   */
  private _violations: readonly Violation[] = [];

  /**
   * Handed in with the violations by {@link ValidationManager}, which owns it —
   * the DOM badge reads the same instance, and the two markers must never
   * disagree about whether the bracket is done.
   */
  private _timeline: ViolationTimeline | null = null;

  /** Armed only while something is still fading. */
  private _frame: number | null = null;

  /**
   * Whether the renderer this overlay paints into is gone.
   *
   * It matters because the two ends of the affordance are on different
   * lifecycles: the overlay dies with the surface COMPONENT (the renderer
   * disposes it), while {@link ValidationManager} lives on the gfx scope and
   * keeps its subscriptions on the surface MODEL, which outlives the component.
   * So an evaluation can perfectly well land here after teardown — switch to
   * page mode, edit the doc — and without this flag it would arm an animation
   * loop repainting a dead renderer sixty times a second for three seconds.
   *
   * Not permanent: the overlay is a DI singleton and is handed a new renderer
   * if the surface comes back.
   */
  private _detached = false;

  private readonly _onFrame = () => {
    this._frame = null;
    this._schedule();
  };

  /**
   * Repaint, and keep repainting for as long as a mark is inside its window.
   *
   * This is the only clock the affordance runs, and it stops on its own: a
   * board with no violation, or whose violations have all settled, requests no
   * animation frame at all.
   */
  private _schedule() {
    if (this._detached) return;
    this.refresh();
    if (this._frame !== null) return;
    if (!this._timeline?.isAnimating(performance.now())) return;
    this._frame = requestAnimationFrame(this._onFrame);
  }

  private _cancelFrame() {
    if (this._frame === null) return;
    cancelAnimationFrame(this._frame);
    this._frame = null;
  }

  private _forget() {
    this._cancelFrame();
    this._violations = [];
    // The timeline belongs to the manager and is shared with the badge: drop
    // the reference, never the contents.
    this._timeline = null;
  }

  /**
   * @param violations already filtered to what the user is meant to see.
   * @param timeline the manager's, already synced against these violations.
   */
  setViolations(violations: readonly Violation[], timeline: ViolationTimeline) {
    if (this._detached) return;
    this._violations = violations;
    this._timeline = timeline;
    this._schedule();
  }

  override setRenderer(renderer: CanvasRenderer | null) {
    this._detached = renderer === null;
    super.setRenderer(renderer);
  }

  override clear() {
    this._forget();
    super.clear();
  }

  override dispose() {
    this._detached = true;
    this._forget();
    super.dispose();
  }

  override render(ctx: CanvasRenderingContext2D, _rc: RoughCanvas): void {
    const timeline = this._timeline;
    if (!timeline || this._violations.length === 0) return;
    const now = performance.now();
    // Everything has settled and the badges have it: the cheapest possible
    // exit, before a single group chain is walked. The canvas repaints on
    // every pan, zoom and edit — this overlay must cost nothing between the
    // rare moments it has something to say.
    if (!timeline.isAnimating(now)) return;

    const surface = this.gfx.surface;
    if (!surface) return;

    // Model units, NOT divided by the zoom: the mark scales with the board.
    const corner = MARK_CORNER;
    const padding = VIOLATION_MARK_PADDING;

    ctx.save();
    ctx.strokeStyle = VIOLATION_MARK_COLOR;
    ctx.lineWidth = MARK_LINE_WIDTH;

    for (const anchor of resolveViolationAnchors(this._violations, surface)) {
      const emphasis = anchorEmphasis(anchor, timeline, now);
      // Done fading: the badge has this anchor now, and the two never overlap.
      if (emphasis <= 0) continue;

      const { bound } = anchor;
      const x = bound.x - padding;
      const y = bound.y - padding;
      const maxX = bound.maxX + padding;
      const maxY = bound.maxY + padding;

      ctx.globalAlpha = emphasis;
      ctx.beginPath();
      // Four corner brackets: reads as an annotation, not as a selection box.
      ctx.moveTo(x + corner, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + corner);
      ctx.moveTo(maxX - corner, y);
      ctx.lineTo(maxX, y);
      ctx.lineTo(maxX, y + corner);
      ctx.moveTo(x, maxY - corner);
      ctx.lineTo(x, maxY);
      ctx.lineTo(x + corner, maxY);
      ctx.moveTo(maxX, maxY - corner);
      ctx.lineTo(maxX, maxY);
      ctx.lineTo(maxX - corner, maxY);
      ctx.stroke();
    }

    ctx.restore();
  }
}
