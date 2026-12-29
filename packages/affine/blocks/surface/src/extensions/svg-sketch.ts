import {
  ShapeStyle,
  ShapeType,
  StrokeStyle,
  TextAlign,
} from '@labre/affine-model/headless';
import type { TranslationParams } from '@labre/affine-shared/services';

import {
  type InterchangeImportContext,
  InterchangeImportError,
  type InterchangeImportResult,
  type InterchangeNote,
  type SerializedElementProps,
} from './interchange.js';
import { MAX_SVG_DEPTH, sanitizeSvgNode } from './svg-sanitize.js';
import {
  SVG_SKETCH_CURRENT_COLOR,
  SVG_SKETCH_CURVE,
  SVG_SKETCH_EMPTY,
  SVG_SKETCH_EMPTY_BOX,
  SVG_SKETCH_EMPTY_TEXT,
  SVG_SKETCH_ERROR_MALFORMED_XML,
  SVG_SKETCH_ERROR_NOT_SVG,
  SVG_SKETCH_ERROR_SANITIZED_AWAY,
  SVG_SKETCH_FLAT_POLYGON,
  SVG_SKETCH_FONT_UNIT,
  SVG_SKETCH_HIDDEN_DISPLAY,
  SVG_SKETCH_HIDDEN_VISIBILITY,
  SVG_SKETCH_LONE_POINT,
  SVG_SKETCH_OPACITY,
  SVG_SKETCH_PAINT_SERVER,
  SVG_SKETCH_PERCENT_RADIUS,
  SVG_SKETCH_REMOVED,
  SVG_SKETCH_REMOVED_ATTRIBUTE,
  SVG_SKETCH_SKIPPED,
  SVG_SKETCH_SWITCH,
  SVG_SKETCH_TOO_DEEP,
  SVG_SKETCH_TRANSFORM,
} from './svg-sketch-translations.js';
import type { XmlElement } from './xml-element.js';
import { readXml } from './xml-reader.js';

/**
 * **SVG → a canvas sketch.** The platform's VISUAL-tier importer, shared by
 * every framework that declares it (`docs/adr/0012`, P2).
 *
 * ## The heuristics statement, and its known failure modes
 *
 * _This paragraph is ADR 0012's open question 2 — "each visual capability owes
 * a one-paragraph statement of its heuristics and its known failure modes" —
 * answered ONCE, here, because every framework that declares `…:svg:import`
 * wraps this one function and therefore owes the same statement. It is
 * referenced by every `…:svg:import`; a framework that ever wants a narrower or
 * wider guess writes its own parser and its own paragraph beside it. Wardley
 * did (ADR 0032), then BPMN (its amendment of 2026-12-04): a framework may
 * CLAIM nodes before the walk below
 * ({@link sanitizeSvg}, {@link sketchSvgTree}), and then owes its own statement
 * for what it claims — this one still covers everything it leaves here._
 *
 * **What it guesses.** An SVG carries a rendering, not a model, so this reader
 * recognises GEOMETRY and nothing else: `<rect>` becomes a rectangle,
 * `<circle>` and `<ellipse>` an ellipse, `<polygon>` a polygon, `<line>`,
 * `<polyline>` and `<path>` a brush stroke sampled at its vertices, and
 * `<text>` an editable free-text element. Fill, stroke, stroke width, font size
 * and text anchor are carried across where the shape model has a direct
 * equivalent, with CSS inheritance down `<g>` honoured and colours passed
 * through verbatim. Coordinates are user units placed by the outermost
 * viewport: the `viewBox` origin is subtracted and the `viewBox`-to-`width`
 * scale is applied uniformly (`min(width / viewBox width, height / viewBox
 * height)`, which is what the default `preserveAspectRatio` means), then every
 * `translate(…)` on the way down. Everything it emits is an ADR 0007 **level 1**
 * element — a plain shape on the free surface, which the author then PROMOTES.
 * It recognises no role, no relation and no framework vocabulary, and it never
 * claims to: a Wardley component and a text box are both `<rect>` plus
 * `<text>`, and deciding which is which is the one question only the author can
 * answer.
 *
 * **Where it is known to be wrong, and the list is meant to be complete.** A
 * `scale`, `rotate`, `matrix` or `skew` transform is IGNORED rather than
 * applied, so anything under one lands at its untransformed position and size —
 * with one exception: a `<text>` whose OWN transform is translates and rotates
 * only keeps its turn, because the text model stores one (`rotate`) and a
 * label written up an axis must not arrive lying across the drawing. Curves (`C`, `S`, `Q`, `T`, `A`) are flattened to their endpoints, so a
 * rounded connector arrives as a polyline through its anchor points and an arc
 * that doubles back arrives as a straight line. A `<path>` that outlines a
 * filled region (an arrowhead, an icon glyph) arrives as an open stroke, not as
 * a filled shape. `<image>`, `<defs>`, `<marker>`, gradients, filters,
 * `<clipPath>` and `<mask>` are skipped by the reader, and `<use>` and
 * `<foreignObject>` never reach it at all — the SANITIZER removes them, because
 * they are two of the constructs an SVG can carry code in. A `<style>` sheet is
 * skipped, and that one is worth naming twice: mermaid paints almost entirely
 * through CSS classes, so a mermaid SVG arrives in the initial colours — mostly
 * black — with only the note to say why. `<title>`, `<desc>` and `<metadata>`
 * are dropped in silence, deliberately and as the only exception to the rule
 * below: they render nothing, so there is nothing to have lost.
 *
 * **What this reader alters without a note, because a note could not help.**
 * Text width and height are ESTIMATED from the font size and the character
 * count, because measuring text needs a font a pure function of a string is not
 * allowed to have, so a label box is approximately and not exactly the size it
 * was. Whitespace inside a label is collapsed to single spaces and trimmed
 * (`xml:space="preserve"` is not honoured). A `<tspan>`'s own `x`/`y`, its `dx`
 * / `dy` offsets and `dominant-baseline` are ignored, so a label laid out span
 * by span arrives as plain stacked lines in document order. `stroke-dasharray`
 * is not read, so a dashed line arrives solid. `em` font sizes are resolved
 * against the inherited size only, with no font-relative refinement.
 *
 * **Everything else is reported.** Every OTHER construct this reader ignores,
 * alters or cannot resolve produces exactly one `warning` note per KIND — never
 * one per instance — so a result that looks empty always says why.
 *
 * ## What it never does
 *
 * **It writes no `interchange` payload, on any element, ever** — P2's hard
 * rule, pinned by an anti-decay test in this package's own spec. There is
 * nothing to preserve that the elements do not already carry: an SVG round-trip
 * would be a re-render rather than a round-trip, and a payload would advertise
 * a promise this tier deliberately does not make. `carried` and `quarantined`
 * are therefore `0` in every report it returns, and the surface that offers the
 * import must say all of this BEFORE the file is read.
 *
 * ## Pure, and framework-agnostic
 *
 * Text in, serialized element props out (P3): no `std`, no surface, no DI, so
 * labre-mcp calls the very same function the editor commands call. It produces
 * only generic `shape` / `text` / `brush` props and knows the name of no
 * framework — which is exactly why several frameworks can declare it. ADR 0012
 * explicitly rejects inferring one framework from a `.svg`, so the capability
 * is declared per framework and this parser is what each of them wraps.
 */

/* ── The format, as far as it is shared ───────────────────────────────── */

/**
 * The format id. Never used as a payload key, unlike every semantic format's —
 * a visual import writes no payload at all — but it is what the report's
 * headline calls itself ("SVG imported"), and what the registry's triple is
 * built from.
 */
export const SVG_SKETCH_FORMAT_ID = 'svg';
export const SVG_SKETCH_EXTENSION = '.svg';
export const SVG_SKETCH_MIME = 'image/svg+xml';

/* ── Small readers ────────────────────────────────────────────────────── */

/**
 * The walk reads the sanitizer's tree (`svg-sanitize.ts`), a DOM-shaped view
 * over `readXml` rather than a DOM, so a server reads an `.svg` with no DOM
 * installed (ADR 0012, P3 as amended 2026-10-14). It compares `localName`
 * folded to lower case, as it did when that tree came out of an HTML parser.
 */
const TEXT_NODE = 3;

function childElements(parent: XmlElement): XmlElement[] {
  return parent.children;
}

const nameOf = (element: XmlElement) => element.localName?.toLowerCase() ?? '';

/** One attribute as a finite number, or the caller's default. */
function num(element: XmlElement, name: string, fallback = 0): number {
  const raw = element.getAttribute(name);
  if (raw === null) return fallback;
  // `parseFloat` and not `Number`, because a length is allowed to carry a unit
  // (`12px`, `2em`). Only user units are honoured — anything else is read as
  // its number, which is right for `px` and an approximation for the rest. A
  // sketch is what this reader promises.
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) ? value : fallback;
}

/**
 * A length that must be an absolute number of user units, or `0`.
 *
 * `width="100%"` is the case this exists for: `parseFloat` reads it as `100`,
 * and a viewport 100 units wide against a 1000-unit `viewBox` would scale the
 * whole drawing to a tenth of its size. A percentage is a length this reader
 * cannot resolve — it depends on a containing block there is none of — so it
 * answers "no length declared" and the caller falls back to 1:1.
 */
function absoluteLength(element: XmlElement, name: string): number {
  const raw = element.getAttribute(name);
  if (raw === null || raw.includes('%')) return 0;
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** Every number in a string, in order — `points`, `viewBox`, a transform's args. */
function numbers(raw: string): number[] {
  const found = raw.match(/-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
  return found ? found.map(Number).filter(Number.isFinite) : [];
}

/* ── Notes: one per KIND, never one per instance ──────────────────────── */

/**
 * The note channel, deduplicated on a key.
 *
 * D1's discipline, carried across to a tier that has no D1: nothing is dropped
 * silently. What changes is the GRANULARITY — a file with four hundred
 * `<use>` instances is one fact about the file, not four hundred, and a report
 * nobody reads to the end is a report that was not written.
 *
 * Every note is a `warning`. The other four kinds would be lies here:
 * `carried` and `quarantined` describe a payload this tier does not write, and
 * `substituted-id` and `invented-layout` describe promises it does not make.
 *
 * Exported so a framework that claims part of a picture first (ADR 0032 §2)
 * hands the SAME notebook to {@link sanitizeSvg} and {@link sketchSvgTree}: one
 * file, one de-duplication, one list of remarks.
 */
export class SvgSketchNotebook {
  private readonly seen = new Set<string>();

  readonly notes: InterchangeNote[] = [];

  /**
   * @param dedupKey De-duplication identity — a note fires once per distinct
   *   value (`font-unit:px`, `font-unit:pt`…), independent of the i18n key
   *   below, which stays the same across all of them.
   * @param message The English sentence, already filled in with the file's
   *   own words — shown as is with no host catalogue registered.
   * @param wording The key/fallback pair for this sentence's SHAPE
   *   (`svg-sketch-translations.ts`), and the params that fill its
   *   `{{name}}` holes when it has any.
   */
  once(
    dedupKey: string,
    message: string,
    wording: readonly [key: string, fallback: string],
    params?: TranslationParams,
    element?: string
  ): void {
    if (this.seen.has(dedupKey)) return;
    this.seen.add(dedupKey);
    this.notes.push({
      kind: 'warning',
      message,
      messageKey: wording[0],
      ...(params ? { messageParams: params } : {}),
      ...(element ? { element } : {}),
    });
  }
}

/* ── Presentation, inherited the way CSS inherits it ──────────────────── */

/** The presentation properties this reader knows how to spend. */
interface Paint {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  fontSize?: number;
  /** Inherited, because `text-anchor` is an inherited CSS property. */
  textAnchor?: string;
}

/** `style="fill:#fff;stroke:none"`, as a map. Wins over the attribute. */
function styleMap(element: XmlElement): Map<string, string> {
  const map = new Map<string, string>();
  const raw = element.getAttribute('style');
  if (!raw) return map;
  for (const declaration of raw.split(';')) {
    const colon = declaration.indexOf(':');
    if (colon < 0) continue;
    const property = declaration.slice(0, colon).trim().toLowerCase();
    const value = declaration.slice(colon + 1).trim();
    if (property && value) map.set(property, value);
  }
  return map;
}

/**
 * `12`, `12px`, `12pt`, `1.5em` as a number of user units, or `undefined` for
 * "this reader cannot resolve it, and has said so".
 *
 * Three units and no more. `px` and a bare number are user units already, `pt`
 * is 4/3 of one by CSS's own definition, and `em` is the INHERITED size — which
 * this reader has, and which is the only font-relative context a pure function
 * of a string can honestly claim. Everything else (`%`, `ex`, `ch`, `rem`, the
 * viewport units) needs a containing block or a loaded font, so it is refused
 * with a note rather than silently read as its number: `font-size="200%"` read
 * as 200 would draw a label fourteen times too big.
 */
function fontSizeOf(raw: string, inherited: number, notes: SvgSketchNotebook) {
  const value = Number.parseFloat(raw);
  if (!Number.isFinite(value) || value <= 0) return undefined;
  // The tail after the number as WRITTEN, not after `String(value)` — `12.0px`
  // and `12px` are the same length and `String(12)` is two characters.
  const unit = raw
    .trim()
    .replace(/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/, '')
    .trim()
    .toLowerCase();
  if (unit === '' || unit === 'px') return value;
  if (unit === 'pt') return (value * 4) / 3;
  if (unit === 'em') return value * inherited;
  notes.once(
    `font-unit:${unit}`,
    `Font sizes in \`${unit}\` cannot be resolved without a page to measure against; those labels use the inherited size.`,
    SVG_SKETCH_FONT_UNIT,
    { unit }
  );
  return undefined;
}

/**
 * This element's paint, on top of what it inherited.
 *
 * Inheritance is not a nicety: real files — bpmn.io's, mermaid's, Illustrator's
 * — set `fill` and `stroke` once on a `<g>` and never again, so a reader that
 * only looked at the leaf would import every shape in the SVG's initial colours
 * and get the picture visibly wrong.
 */
function paintOf(
  element: XmlElement,
  inherited: Paint,
  notes: SvgSketchNotebook
): Paint {
  const style = styleMap(element);
  // `inherit` is resolved HERE, where the inherited value is in hand, rather
  // than downstream where the only honest answer would be a neutral: the
  // keyword means "whatever my parent had", and this function is the one place
  // that knows.
  const read = (property: string): string | undefined => {
    const raw = style.get(property) ?? element.getAttribute(property);
    return raw === null || raw === undefined || raw.trim() === 'inherit'
      ? undefined
      : raw;
  };

  const strokeWidth = read('stroke-width');
  const parsedWidth =
    strokeWidth === undefined ? undefined : Number.parseFloat(strokeWidth);
  const fontSize = read('font-size');

  return {
    fill: read('fill') ?? inherited.fill,
    stroke: read('stroke') ?? inherited.stroke,
    strokeWidth:
      parsedWidth !== undefined && Number.isFinite(parsedWidth)
        ? parsedWidth
        : inherited.strokeWidth,
    fontSize:
      (fontSize === undefined
        ? undefined
        : fontSizeOf(
            fontSize,
            inherited.fontSize ?? DEFAULT_FONT_SIZE,
            notes
          )) ?? inherited.fontSize,
    textAnchor: read('text-anchor') ?? inherited.textAnchor,
  };
}

/**
 * Whether this element renders at all, with a note for each reason it does not.
 *
 * `display:none` removes the element AND its subtree from the rendering;
 * `visibility:hidden` hides the element but not necessarily its children — this
 * reader treats both as "skip the subtree", which is the coarser of the two and
 * the one that keeps an invisible frame from arriving as a black rectangle over
 * the drawing. Both are common: bpmn.io hides its own measurement layers this
 * way, and an exporter's off-canvas scaffolding is the usual source of a
 * "why is there a huge black box on my board" report.
 */
function isHidden(element: XmlElement, notes: SvgSketchNotebook): boolean {
  const style = styleMap(element);
  const display = style.get('display') ?? element.getAttribute('display');
  if (display?.trim() === 'none') {
    notes.once(
      'hidden:display',
      'Parts of the file marked `display:none` were not imported — they draw nothing where the file came from either.',
      SVG_SKETCH_HIDDEN_DISPLAY
    );
    return true;
  }
  const visibility =
    style.get('visibility') ?? element.getAttribute('visibility');
  const hidden = visibility?.trim();
  if (hidden === 'hidden' || hidden === 'collapse') {
    notes.once(
      'hidden:visibility',
      'Parts of the file marked `visibility:hidden` were not imported — they draw nothing where the file came from either.',
      SVG_SKETCH_HIDDEN_VISIBILITY
    );
    return true;
  }
  return false;
}

/**
 * Opacity is not carried, and that is a note rather than a drop.
 *
 * The shape model has no opacity of its own — a colour is a colour — so a
 * half-transparent shade would have to be baked into the colour, which needs
 * the backdrop it sits on. It is imported at full strength, which is visible
 * and editable, and the note says the strength changed.
 */
function noteOpacity(element: XmlElement, notes: SvgSketchNotebook): void {
  const style = styleMap(element);
  for (const property of ['opacity', 'fill-opacity', 'stroke-opacity']) {
    const raw = style.get(property) ?? element.getAttribute(property);
    if (raw === null || raw === undefined) continue;
    const value = Number.parseFloat(raw);
    if (Number.isFinite(value) && value < 1) {
      notes.once(
        'opacity',
        'Transparency is not carried: partly transparent shapes arrive at full strength.',
        SVG_SKETCH_OPACITY
      );
      return;
    }
  }
}

/**
 * The SVG initial values, which is what an unpainted element actually is.
 *
 * `fill: black` is the SPEC's initial value, not a choice — an attribute-free
 * `<rect>` renders as a solid black box in every browser, and importing it
 * hollow would be this reader redrawing the file rather than reading it.
 */
const INITIAL_PAINT: Paint = { fill: 'black', stroke: 'none', strokeWidth: 1 };

/** The font size a `<text>` with none declared is drawn at. */
const DEFAULT_FONT_SIZE = 16;

/** What a paint served by `url(#…)` or `currentColor` falls back to. */
const NEUTRAL_STROKE = '#000000';
const NEUTRAL_FILL = '#cccccc';

/**
 * A paint value as a colour the shape model will accept, or `undefined` for
 * "nothing is painted here".
 *
 * The model takes a raw CSS colour string (`Color` is `string | {normal} |
 * {dark, light}`), so a hex or an `rgb()` from the file is passed through
 * verbatim and the picture keeps its colours. Two values cannot be: a paint
 * server (`url(#gradient)`) needs a `<defs>` this reader skips, and
 * `currentColor` needs an inherited CSS colour there is nobody to ask for.
 * Both fall back to a neutral, and both say so.
 */
function colorOf(
  raw: string | undefined,
  fallback: string,
  notes: SvgSketchNotebook
): string | undefined {
  const value = raw?.trim();
  if (!value || value === 'none' || value === 'transparent') return undefined;
  if (value.startsWith('url(')) {
    notes.once(
      'paint-server',
      'Gradients and patterns are not read; the shapes that used one are a flat neutral.',
      SVG_SKETCH_PAINT_SERVER
    );
    return fallback;
  }
  if (value === 'currentColor') {
    notes.once(
      'current-color',
      '`currentColor` has no page to inherit from here; the shapes that used it are a flat neutral.',
      SVG_SKETCH_CURRENT_COLOR
    );
    return fallback;
  }
  return value;
}

/* ── Geometry: one frame, carried down the tree ───────────────────────── */

/**
 * How a user-space coordinate at this depth becomes a canvas coordinate:
 * `canvas = user * s + o`.
 *
 * Carrying the SCALE rather than only the offset is what makes a `viewBox`
 * honest. `width="200" viewBox="0 0 1000 1000"` is a drawing authored at 1000
 * units and displayed at 200; reading its coordinates 1:1 imports it five times
 * too big, and every stroke width and font size with it. The factor is uniform
 * — `min(width / viewBox width, height / viewBox height)` — because that is
 * what the default `preserveAspectRatio` (`xMidYMid meet`) means, and a
 * non-uniform read would need a shape model with independent axes.
 *
 * Exported as {@link SvgSketchFrame}: a recogniser reads a node's coordinates
 * through {@link svgFrameOf} so it lands them exactly where this walk would
 * have, and places what it leaves to the walk with the `place` option of
 * {@link sketchSvgTree}.
 */
interface Frame {
  ox: number;
  oy: number;
  s: number;
}

export type SvgSketchFrame = Frame;

const IDENTITY: Frame = { ox: 0, oy: 0, s: 1 };

const px = (frame: Frame, x: number) => x * frame.s + frame.ox;
const py = (frame: Frame, y: number) => y * frame.s + frame.oy;
/** A LENGTH is scaled and never offset — a width, a radius, a font size. */
const len = (frame: Frame, value: number) => value * frame.s;

const xywh = (x: number, y: number, w: number, h: number) =>
  `[${x},${y},${w},${h}]`;

/**
 * The frame a `<svg>` element establishes inside its parent's.
 *
 * The same arithmetic for the outermost one (whose parent frame is the
 * identity) and for a nested one, which is why there is one function: a nested
 * `<svg>` is a new viewport, its `x`/`y` place it in the parent's user space,
 * and its own `viewBox` re-origins and re-scales what is inside it.
 */
function viewportFrame(element: XmlElement, parent: Frame): Frame {
  const placed: Frame = {
    ox: px(parent, num(element, 'x')),
    oy: py(parent, num(element, 'y')),
    s: parent.s,
  };

  const box = numbers(element.getAttribute('viewBox') ?? '');
  if (box.length < 4) return placed;
  const [minX, minY, boxW, boxH] = box;
  if (boxW <= 0 || boxH <= 0) return placed;

  const width = absoluteLength(element, 'width');
  const height = absoluteLength(element, 'height');
  // No declared size is not a broken file — it is the usual `<svg viewBox=…>`
  // that fills whatever it is put in. There is no containing block here, so the
  // viewBox IS the size and the scale stays the parent's.
  const scale =
    width > 0 && height > 0
      ? placed.s * Math.min(width / boxW, height / boxH)
      : placed.s;

  return {
    ox: placed.ox - minX * scale,
    oy: placed.oy - minY * scale,
    s: scale,
  };
}

/**
 * The `translate(…)` this element contributes, and a note for every other kind
 * of transform on it.
 *
 * v1 accumulates translations and IGNORES the rest — a scaled or rotated
 * element is imported at its untransformed position rather than dropped,
 * because a sketch missing a shape is worse than a sketch with a shape in the
 * wrong place, and the author is about to move things anyway. What is not
 * acceptable is doing it quietly, so each ignored KIND is named once.
 */
function translated(
  element: XmlElement,
  frame: Frame,
  notes: SvgSketchNotebook
): Frame {
  const raw = element.getAttribute('transform');
  if (!raw) return frame;

  let tx = 0;
  let ty = 0;
  // A text turned by its own `rotate` keeps the turn (`readText`), so that
  // rotate is not one this walk ignores.
  const turnedText =
    nameOf(element) === 'text' && svgTextTurn(element) !== undefined;
  for (const [, kind, args] of raw.matchAll(
    /([a-zA-Z]+)\s*\(([^)]*)\)/g
  ) as Iterable<RegExpMatchArray>) {
    const values = numbers(args);
    if (kind === 'translate') {
      tx += values[0] ?? 0;
      ty += values[1] ?? 0;
      continue;
    }
    if (kind === 'rotate' && turnedText) continue;
    notes.once(
      `transform:${kind}`,
      `\`${kind}\` transforms are ignored (best effort): what carried one is placed as if it did not.`,
      SVG_SKETCH_TRANSFORM,
      { kind }
    );
  }
  // A translate is expressed in the PARENT's user units, so it is scaled by the
  // frame it was written in and never by the one it creates.
  return {
    ox: frame.ox + tx * frame.s,
    oy: frame.oy + ty * frame.s,
    s: frame.s,
  };
}

/**
 * One step of a `transform` list, its name and its arguments: matches
 * `rotate(-90 30 300)` and `translate(10,20)`, never a bare `junk`.
 */
const TRANSFORM_STEP = /([a-zA-Z]+)\s*\(([^)]*)\)/g;
const HALF_TURN = 180;
const FULL_TURN = 360;

/**
 * A `<text>`'s own turn: the angle of a `transform` made of translates and
 * rotates only, and the map it applies to a point of the text's user space
 * (into its parent's), or `undefined` when there is no rotate or anything else
 * (a scale, a skew, a matrix) is in the list.
 *
 * The text model stores a `rotate` about its box's centre, so a rigid turn is
 * kept exactly; anything that would also stretch the box is not, and stays
 * ignored with the walk's note. `translated` sums the same list's translates
 * into the frame the text is read in, which is why `shift` is handed back: the
 * caller takes it out again before applying `map`, the exact composition.
 *
 * ponytail: only the text's OWN transform; a rotate on an ancestor `<g>` is
 * still ignored with a note, for a text as for every shape. Upgrade path: an
 * angle carried in the walk's frame, which every reader would then honour.
 */
export function svgTextTurn(element: XmlElement):
  | {
      angle: number;
      shift: [number, number];
      map: (x: number, y: number) => [number, number];
    }
  | undefined {
  const raw = element.getAttribute('transform');
  if (!raw) return undefined;
  // `[a, b, c, d, e, f]` as in SVG's `matrix(…)`: x' = a·x + c·y + e.
  let m = [1, 0, 0, 1, 0, 0];
  let angle = 0;
  let turned = false;
  let tx = 0;
  let ty = 0;
  const steps = [...raw.matchAll(TRANSFORM_STEP)] as RegExpMatchArray[];
  // Anything left once the steps are out (`rotate(-90) junk`) is not a list
  // this reader understands, and it is not guessed at.
  if (raw.replace(TRANSFORM_STEP, '').replace(/[\s,]/g, '').length > 0) {
    return undefined;
  }
  for (const [, kind, args] of steps) {
    const values = numbers(args);
    let step: number[];
    if (kind === 'translate') {
      const [x = 0, y = 0] = values;
      tx += x;
      ty += y;
      step = [1, 0, 0, 1, x, y];
    } else if (kind === 'rotate' && values.length >= 1) {
      const [deg, cx = 0, cy = 0] = values;
      const rad = (deg * Math.PI) / HALF_TURN;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      // rotate(a, cx, cy) = translate(cx, cy) rotate(a) translate(-cx, -cy).
      step = [
        cos,
        sin,
        -sin,
        cos,
        cx - cos * cx + sin * cy,
        cy - sin * cx - cos * cy,
      ];
      angle += deg;
      turned = true;
    } else {
      return undefined;
    }
    // The list applies right to left, so each step composes on the right.
    m = [
      m[0] * step[0] + m[2] * step[1],
      m[1] * step[0] + m[3] * step[1],
      m[0] * step[2] + m[2] * step[3],
      m[1] * step[2] + m[3] * step[3],
      m[0] * step[4] + m[2] * step[5] + m[4],
      m[1] * step[4] + m[3] * step[5] + m[5],
    ];
  }
  if (!turned || !m.every(Number.isFinite)) return undefined;
  // One turn, in (-180, 180]: what a reader of the model expects to see.
  const normal =
    ((((angle + HALF_TURN) % FULL_TURN) + FULL_TURN) % FULL_TURN) - HALF_TURN;
  return {
    angle: normal === -HALF_TURN ? HALF_TURN : normal,
    shift: [tx, ty],
    map: (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]],
  };
}

/* ── Path data ────────────────────────────────────────────────────────── */

/** How many numbers each path command takes, and where its ENDPOINT sits. */
const PATH_ARITY: Record<string, number> = {
  m: 2,
  l: 2,
  h: 1,
  v: 1,
  c: 6,
  s: 4,
  q: 4,
  t: 2,
  a: 7,
  z: 0,
};

/** The index, inside one command's arguments, of the x of its endpoint. */
const PATH_ENDPOINT: Record<string, number> = { c: 4, s: 2, q: 2, a: 5 };

/** The commands whose shape is thrown away when only the endpoint is kept. */
const CURVE_COMMANDS = new Set(['c', 's', 'q', 't', 'a']);

/**
 * A `d` attribute as one polyline per subpath, in the element's own user space.
 *
 * `M/L/H/V/Z` are exact. Curves are flattened to their ENDPOINTS — coarse, and
 * deliberately so: this is a sketch, the author is going to redraw whatever
 * matters, and a proper flattener is a de Casteljau subdivision plus an arc
 * parameterization for a fidelity nobody is promised. The first curve in the
 * file says so in a note.
 *
 * A subpath per stroke, rather than one stroke through the whole `d`: a brush
 * element is a single connected path, so joining two subpaths would draw a line
 * across the drawing that the file never had.
 */
function samplePath(d: string, notes: SvgSketchNotebook): number[][][] {
  const subpaths: number[][][] = [];
  let current: number[][] = [];
  let start: [number, number] | null = null;
  let x = 0;
  let y = 0;

  const push = () => {
    if (current.length >= 2) subpaths.push(current);
    else if (current.length === 1) {
      notes.once(
        'lone-point',
        'A path that never moved anywhere draws nothing and was skipped.',
        SVG_SKETCH_LONE_POINT
      );
    }
    current = [];
  };

  for (const [, letter, rawArgs] of d.matchAll(
    /([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)/g
  ) as Iterable<RegExpMatchArray>) {
    const kind = letter.toLowerCase();
    const relative = letter !== letter.toUpperCase();
    const arity = PATH_ARITY[kind];
    const args = numbers(rawArgs);

    if (kind === 'z') {
      if (start && current.length > 0) current.push([start[0], start[1]]);
      [x, y] = start ?? [x, y];
      push();
      continue;
    }
    if (CURVE_COMMANDS.has(kind)) {
      notes.once(
        'curve',
        'Curves are approximated by their endpoints (best effort), so a curved path arrives as straight segments.',
        SVG_SKETCH_CURVE
      );
    }

    // One command letter may carry SEVERAL argument groups (`L 1 2 3 4`), and
    // a repeated `M` group is an implicit lineto — the spec's own rule, and the
    // one every hand-written path generator relies on.
    let group = 0;
    for (let i = 0; i + arity <= args.length; i += arity, group += 1) {
      const chunk = args.slice(i, i + arity);
      if (kind === 'h') {
        x = relative ? x + chunk[0] : chunk[0];
      } else if (kind === 'v') {
        y = relative ? y + chunk[0] : chunk[0];
      } else {
        const at = PATH_ENDPOINT[kind] ?? 0;
        const [ex, ey] = [chunk[at], chunk[at + 1]];
        x = relative ? x + ex : ex;
        y = relative ? y + ey : ey;
      }

      if (kind === 'm' && group === 0) {
        push();
        start = [x, y];
      }
      current.push([x, y]);
    }
  }
  push();
  return subpaths;
}

/* ── The walk ─────────────────────────────────────────────────────────── */

/** Everything one walk accumulates. Never a surface, never an id. */
interface Sketch {
  elements: SerializedElementProps[];
  notes: SvgSketchNotebook;
  /** The nodes a caller already claimed — see {@link sketchSvgTree}. */
  skip: ReadonlySet<XmlElement>;
}

/** The generic shape props every recognised outline lands with. */
function shapeProps(
  paint: Paint,
  frame: Frame,
  sketch: Sketch
): SerializedElementProps {
  const fill = colorOf(paint.fill, NEUTRAL_FILL, sketch.notes);
  const stroke = colorOf(paint.stroke, NEUTRAL_STROKE, sketch.notes);
  return {
    type: 'shape',
    // `General`, never `Scribbled`: the file is a rendering somebody produced
    // deliberately, and re-drawing it hand-sketched would be this reader
    // inventing a style the source never had.
    shapeStyle: ShapeStyle.General,
    filled: fill !== undefined,
    fillColor: fill ?? 'transparent',
    strokeColor: stroke ?? 'transparent',
    strokeStyle: stroke === undefined ? StrokeStyle.None : StrokeStyle.Solid,
    strokeWidth: len(frame, paint.strokeWidth ?? 1),
  };
}

const EMPTY_BOX_NOTE = 'Shapes with no width or height were skipped.';

function readRect(
  element: XmlElement,
  frame: Frame,
  paint: Paint,
  sketch: Sketch
): void {
  const w = num(element, 'width');
  const h = num(element, 'height');
  if (w <= 0 || h <= 0) {
    sketch.notes.once('empty-box', EMPTY_BOX_NOTE, SVG_SKETCH_EMPTY_BOX);
    return;
  }

  // `rx` is an absolute corner radius in user units, and the shape model reads
  // a `radius` of 1 or more as absolute pixels (below 1 it is a RATIO of the
  // shorter side). Sub-pixel radii are visually zero, so they are dropped
  // rather than reinterpreted as a 40 % round-over — and a PERCENTAGE radius is
  // refused outright for the same reason it would otherwise be read as its
  // number: `rx="50%"` would round a box over by fifty pixels rather than into
  // a pill.
  const rawRadius = element.getAttribute('rx') ?? element.getAttribute('ry');
  let radius = 0;
  if (rawRadius?.includes('%')) {
    sketch.notes.once(
      'percent-radius',
      'Corner radii given as a percentage were not read; those corners arrive square.',
      SVG_SKETCH_PERCENT_RADIUS
    );
  } else {
    const scaled = len(frame, num(element, 'rx', num(element, 'ry')));
    radius = scaled >= 1 ? scaled : 0;
  }

  sketch.elements.push({
    ...shapeProps(paint, frame, sketch),
    shapeType: ShapeType.Rect,
    radius,
    xywh: xywh(
      px(frame, num(element, 'x')),
      py(frame, num(element, 'y')),
      len(frame, w),
      len(frame, h)
    ),
  });
}

function readEllipse(
  element: XmlElement,
  frame: Frame,
  paint: Paint,
  sketch: Sketch
): void {
  const circle = nameOf(element) === 'circle';
  const r = num(element, 'r');
  const rx = circle ? r : num(element, 'rx');
  const ry = circle ? r : num(element, 'ry');
  if (rx <= 0 || ry <= 0) {
    sketch.notes.once('empty-box', EMPTY_BOX_NOTE, SVG_SKETCH_EMPTY_BOX);
    return;
  }
  const cx = num(element, 'cx');
  const cy = num(element, 'cy');
  sketch.elements.push({
    ...shapeProps(paint, frame, sketch),
    shapeType: ShapeType.Ellipse,
    radius: 0,
    xywh: xywh(
      px(frame, cx - rx),
      py(frame, cy - ry),
      len(frame, rx * 2),
      len(frame, ry * 2)
    ),
  });
}

/**
 * A `<polygon>` as a polygon shape, with its outline kept.
 *
 * The shape model stores polygon `vertices` NORMALIZED into its bounding box
 * (`[0, 1]` on each axis), which is what lets the shape be resized afterwards
 * and is how EDGY's activity chevron is already declared. Two cases cannot be
 * normalized and fall back to the bounding box as a plain rectangle, each with
 * a note: fewer than three points is not an outline, and a polygon flat on one
 * axis has a zero-width box to divide by.
 */
function readPolygon(
  element: XmlElement,
  frame: Frame,
  paint: Paint,
  sketch: Sketch
): void {
  const flat = numbers(element.getAttribute('points') ?? '');
  const points: number[][] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) {
    points.push([px(frame, flat[i]), py(frame, flat[i + 1])]);
  }
  const xs = points.map(p => p[0]);
  const ys = points.map(p => p[1]);
  const minX = xs.reduce((a, b) => Math.min(a, b), Infinity);
  const minY = ys.reduce((a, b) => Math.min(a, b), Infinity);
  const w = xs.reduce((a, b) => Math.max(a, b), -Infinity) - minX;
  const h = ys.reduce((a, b) => Math.max(a, b), -Infinity) - minY;

  if (points.length < 3 || w <= 0 || h <= 0) {
    if (points.length === 0 || w < 0 || h < 0) {
      sketch.notes.once('empty-box', EMPTY_BOX_NOTE, SVG_SKETCH_EMPTY_BOX);
      return;
    }
    sketch.notes.once(
      'flat-polygon',
      'A polygon with fewer than three corners, or flat on one axis, arrives as its bounding rectangle.',
      SVG_SKETCH_FLAT_POLYGON
    );
    sketch.elements.push({
      ...shapeProps(paint, frame, sketch),
      shapeType: ShapeType.Rect,
      radius: 0,
      xywh: xywh(minX, minY, Math.max(w, 1), Math.max(h, 1)),
    });
    return;
  }

  sketch.elements.push({
    ...shapeProps(paint, frame, sketch),
    shapeType: ShapeType.Polygon,
    radius: 0,
    vertices: points.map(([x, y]) => [(x - minX) / w, (y - minY) / h]),
    isClosed: true,
    xywh: xywh(minX, minY, w, h),
  });
}

/**
 * A stroke — `<line>`, `<polyline>`, `<path>` — as one brush element per
 * connected run of points, in CANVAS coordinates.
 *
 * ## Key order is load-bearing here, and it is not a style choice
 *
 * `BrushElementModel` declares `points` with a `@convert` that re-bases them
 * onto the bound it derives, INFLATED BY `lineWidth`, and a `@derive` that
 * writes `xywh` from the same arithmetic. `surface.addElement` copies props
 * onto the model in `Object.keys` order, so `lineWidth` must be assigned BEFORE
 * `points` or the conversion runs against the model's default width of 4 and
 * the stroke lands with a box that is up to three pixels off on every side.
 * **Do not reorder the literal below**; the integration spec
 * (`integration-test/…/svg-sketch.spec.ts`) pins the resulting `xywh` on a live
 * surface precisely because a unit test over plain props cannot see this.
 *
 * The points handed over are ABSOLUTE, which is what the brush tool itself
 * passes: the model derives the box, so an importer that pre-computed `xywh`
 * would be doing that arithmetic twice and disagreeing with the model about the
 * line-width inflation.
 */
function pushStroke(
  points: number[][],
  paint: Paint,
  frame: Frame,
  sketch: Sketch
): void {
  if (points.length < 2) return;
  const color =
    colorOf(paint.stroke, NEUTRAL_STROKE, sketch.notes) ??
    // A path with no stroke and a fill is an outlined REGION — an arrowhead, a
    // glyph. It is drawn as a stroke anyway (a brush is the only thing this
    // reader has for an open path), so it takes the fill's colour rather than
    // arriving invisible. And a shape with neither is still drawn, in the
    // initial black, because that is what the file renders as.
    colorOf(paint.fill, NEUTRAL_STROKE, sketch.notes) ??
    NEUTRAL_STROKE;
  sketch.elements.push({
    type: 'brush',
    color,
    // BEFORE `points` — see this function's own documentation.
    lineWidth: Math.max(len(frame, paint.strokeWidth ?? 1), 1),
    points,
  });
}

/**
 * `<text>` and its children as an EDITABLE free-text element.
 *
 * The PO-critical path, and the one thing this tier promises without
 * qualification: a label that arrives as a picture of a word is a label nobody
 * can correct. `text` is handed over as a plain string and
 * `TextElementModel.propsToY` turns it into the `Y.Text` the editor binds to,
 * so the first double-click puts a caret in it.
 *
 * ## Children in DOCUMENT ORDER, text nodes included
 *
 * `<text>Hello <tspan>World</tspan></text>` is one label reading "Hello World",
 * and a reader that collected only the `<tspan>`s would import "World" and
 * lose the rest without noticing — the worst kind of loss, because the result
 * still looks like a label. So the children are walked in order and every
 * non-empty run, span or bare text node alike, becomes a line.
 *
 * Two approximations are unavoidable and are stated in this module's own
 * failure-modes paragraph rather than in a note, because no note could help:
 * SVG's `y` is a BASELINE and the model's box is a top edge, so the box is
 * lifted by one font size; and the box's width is estimated from the character
 * count, because measuring text needs a loaded font — which is exactly the
 * thing a pure function of a string is not allowed to have. Whitespace inside
 * a run is collapsed to single spaces and trimmed, so `xml:space="preserve"`
 * is not honoured.
 */
const CHARACTER_WIDTH_RATIO = 0.55;
const LINE_HEIGHT_RATIO = 1.2;

function readText(
  element: XmlElement,
  frame: Frame,
  paint: Paint,
  sketch: Sketch
): void {
  const lines: string[] = [];
  const collapse = (raw: string) => raw.replace(/\s+/g, ' ').trim();

  for (const node of element.childNodes) {
    if (!('localName' in node)) {
      // Text and CDATA alike; a comment is not a line.
      const line = node.nodeType === TEXT_NODE ? collapse(node.nodeValue) : '';
      if (line) lines.push(line);
    } else {
      const child = node;
      if (nameOf(child) !== 'tspan') continue;
      if (isHidden(child, sketch.notes)) continue;
      const line = collapse(child.textContent ?? '');
      if (line) lines.push(line);
    }
  }

  if (lines.length === 0) {
    sketch.notes.once(
      'empty-text',
      'Empty text elements were skipped.',
      SVG_SKETCH_EMPTY_TEXT
    );
    return;
  }

  const fontSize = len(frame, paint.fontSize ?? DEFAULT_FONT_SIZE);
  const widest = lines
    .map(line => line.length)
    .reduce((a, b) => Math.max(a, b), -Infinity);
  const w = Math.max(widest * fontSize * CHARACTER_WIDTH_RATIO, fontSize);
  const h = lines.length * fontSize * LINE_HEIGHT_RATIO;

  // `text-anchor` says which end of the box `x` names, and it INHERITS — a
  // `<g text-anchor="middle">` around a whole diagram is how bpmn.io centres
  // every label it writes, so reading it off the leaf alone would offset every
  // one of them by half its width.
  const anchor = (paint.textAnchor ?? 'start').trim();
  const align =
    anchor === 'middle'
      ? TextAlign.Center
      : anchor === 'end'
        ? TextAlign.Right
        : TextAlign.Left;
  const shift = anchor === 'middle' ? w / 2 : anchor === 'end' ? w : 0;

  let x = px(frame, num(element, 'x')) - shift;
  let y = py(frame, num(element, 'y')) - fontSize;
  // A text turned by its own transform keeps its turn: the box is the
  // unturned one, moved so that its centre lands where the file's turn puts
  // it, and the model turns it about that centre — the same picture.
  const turn = svgTextTurn(element);
  if (turn) {
    const parent: Frame = {
      ox: frame.ox - turn.shift[0] * frame.s,
      oy: frame.oy - turn.shift[1] * frame.s,
      s: frame.s,
    };
    const [cx, cy] = turn.map(
      (x - frame.ox + w / 2) / frame.s,
      (y - frame.oy + h / 2) / frame.s
    );
    x = px(parent, cx) - w / 2;
    y = py(parent, cy) - h / 2;
  }

  sketch.elements.push({
    type: 'text',
    text: lines.join('\n'),
    fontSize,
    textAlign: align,
    color: colorOf(paint.fill, NEUTRAL_STROKE, sketch.notes) ?? NEUTRAL_STROKE,
    xywh: xywh(x, y, w, h),
    ...(turn && turn.angle !== 0 ? { rotate: turn.angle } : {}),
  });
}

/** The names that are containers rather than drawings. */
const CONTAINERS = new Set(['g', 'a']);

/**
 * What renders nothing and is therefore dropped in SILENCE — the one exception
 * to "every ignored kind gets a note".
 *
 * A `<title>` is an accessible name, a `<desc>` a long description, a
 * `<metadata>` block a machine-readable annotation. None of them paints a
 * pixel, so there is no loss to report and a note about each would be three
 * lines of noise on the first import of every file a real tool ever wrote.
 * `<style>` is deliberately NOT here: it paints, and losing it is the single
 * most visible thing this reader does to a mermaid diagram.
 */
const NON_RENDERING = new Set(['title', 'desc', 'metadata']);

function walk(
  parent: XmlElement,
  frame: Frame,
  inherited: Paint,
  sketch: Sketch
): void {
  for (const element of childElements(parent)) {
    visit(element, frame, inherited, sketch);
  }
}

/** One element and whatever it contains, placed in its parent's frame. */
function visit(
  element: XmlElement,
  frame: Frame,
  inherited: Paint,
  sketch: Sketch
): void {
  if (sketch.skip.has(element)) return;
  const name = nameOf(element);
  if (NON_RENDERING.has(name)) return;
  if (isHidden(element, sketch.notes)) return;

  const here = translated(element, frame, sketch.notes);
  const paint = paintOf(element, inherited, sketch.notes);
  noteOpacity(element, sketch.notes);

  if (CONTAINERS.has(name)) {
    walk(element, here, paint, sketch);
    return;
  }
  if (name === 'switch') {
    // §5.10: a `<switch>` renders the FIRST child whose requirement attributes
    // pass, and this reader evaluates none of them — so it takes the first,
    // which is what a viewer that supports everything does, and says the
    // alternatives went. Rendering all of them would stack every localisation
    // of a label on top of itself.
    const [first, ...rest] = childElements(element).filter(
      child => !NON_RENDERING.has(nameOf(child))
    );
    if (rest.length > 0) {
      sketch.notes.once(
        'switch',
        'A `<switch>` offers alternative renderings; the first was imported and the others were not.',
        SVG_SKETCH_SWITCH
      );
    }
    if (first) visit(first, here, paint, sketch);
    return;
  }
  if (name === 'svg') {
    walk(element, viewportFrame(element, here), paint, sketch);
    return;
  }

  emit(element, name, here, paint, sketch);
}

/** One recognised element, as props. Split out so `<switch>` can reuse it. */
function emit(
  element: XmlElement,
  name: string,
  frame: Frame,
  paint: Paint,
  sketch: Sketch
): void {
  switch (name) {
    case 'rect':
      readRect(element, frame, paint, sketch);
      break;
    case 'circle':
    case 'ellipse':
      readEllipse(element, frame, paint, sketch);
      break;
    case 'polygon':
      readPolygon(element, frame, paint, sketch);
      break;
    case 'line':
      pushStroke(
        [
          [px(frame, num(element, 'x1')), py(frame, num(element, 'y1'))],
          [px(frame, num(element, 'x2')), py(frame, num(element, 'y2'))],
        ],
        paint,
        frame,
        sketch
      );
      break;
    case 'polyline': {
      const flat = numbers(element.getAttribute('points') ?? '');
      const points: number[][] = [];
      for (let i = 0; i + 1 < flat.length; i += 2) {
        points.push([px(frame, flat[i]), py(frame, flat[i + 1])]);
      }
      pushStroke(points, paint, frame, sketch);
      break;
    }
    case 'path':
      for (const subpath of samplePath(
        element.getAttribute('d') ?? '',
        sketch.notes
      )) {
        pushStroke(
          subpath.map(([x, y]) => [px(frame, x), py(frame, y)]),
          paint,
          frame,
          sketch
        );
      }
      break;
    case 'text':
      readText(element, frame, paint, sketch);
      break;
    default:
      // Everything this reader has no artefact for, named ONCE per kind:
      // `<image>`, `<defs>`, `<marker>`, the gradients, the filters, `<style>`,
      // and whatever SVG grows next. A drawing built out of symbol instances
      // arrives nearly empty, and this is the line that tells its author why
      // instead of leaving them to guess.
      sketch.notes.once(
        `skipped:${name}`,
        `\`<${name}>\` is not recognised and was skipped.`,
        SVG_SKETCH_SKIPPED,
        { name },
        name
      );
  }
}

/* ── The two passes, opened to a recogniser (ADR 0032 §2) ────────────── */

/**
 * The second pass: a sanitised tree as sketch props, minus what a caller
 * claimed.
 *
 * `skip` is the set of nodes a framework's recogniser already turned into its
 * own artefacts; each one is left alone WITH its subtree, and everything else
 * is read exactly as {@link parseSvgSketch} reads it. `place` composes a frame
 * OUTSIDE the file's own viewport — `canvas = place.s · file + place.o` — so
 * the remainder can land beside a board the recogniser laid out at another
 * scale. Both default to nothing, which is {@link parseSvgSketch} itself.
 *
 * A framework that claims nodes owes its own heuristics statement for what it
 * claims; this module's statement covers only what reaches this walk.
 */
export function sketchSvgTree(
  root: XmlElement,
  notes: SvgSketchNotebook,
  options: { skip?: ReadonlySet<XmlElement>; place?: SvgSketchFrame } = {}
): SerializedElementProps[] {
  const sketch: Sketch = {
    elements: [],
    notes,
    skip: options.skip ?? new Set(),
  };
  const place = options.place ?? IDENTITY;
  const own = viewportFrame(root, IDENTITY);
  // The root `<svg>` paints like any other element — a `fill` on it is what
  // every shape under it inherits — and it establishes the outermost viewport.
  walk(
    root,
    {
      ox: own.ox * place.s + place.ox,
      oy: own.oy * place.s + place.oy,
      s: own.s * place.s,
    },
    paintOf(root, INITIAL_PAINT, notes),
    sketch
  );
  return sketch.elements;
}

/**
 * The frame a node's OWN attributes are read in — its `cx`, its `x1`, its
 * `points` — composed exactly the way the walk composes it: the root's
 * viewport, then every ancestor's translate and nested viewport, then the
 * node's own `transform`. So a recogniser that reads a circle's centre through
 * this lands it on the very point the sketch would have drawn it.
 *
 * The transforms the walk ignores are ignored here too, silently: the walk
 * already says so once per kind when it meets them.
 */
export function svgFrameOf(element: XmlElement): SvgSketchFrame {
  const path: XmlElement[] = [];
  for (let at: XmlElement | null = element; at; at = at.parentElement) {
    path.unshift(at);
  }
  // The outermost `<svg>` on the path is the root the walk starts from: its
  // viewport is the identity's, and its own `transform` is never read.
  const rootIndex = path.findIndex(node => nameOf(node) === 'svg');
  if (rootIndex < 0) return IDENTITY;
  const quiet = new SvgSketchNotebook();
  let frame = viewportFrame(path[rootIndex], IDENTITY);
  for (const node of path.slice(rootIndex + 1)) {
    frame = translated(node, frame, quiet);
    if (node !== element && nameOf(node) === 'svg') {
      frame = viewportFrame(node, frame);
    }
  }
  return frame;
}

/**
 * Where a text's anchor `(x, y)` lands, its own turn applied
 * ({@link svgTextTurn}): a label written `rotate(-90)` about the origin is
 * drawn far from its unturned `x`/`y`, and it is the drawn point a recogniser
 * must read to know which axis, band or shape it sits by.
 */
export function svgTextAnchorOf(
  element: XmlElement,
  x: number,
  y: number
): [number, number] {
  const frame = svgFrameOf(element);
  const turn = svgTextTurn(element);
  if (!turn) return [px(frame, x), py(frame, y)];
  const [tx, ty] = turn.map(x, y);
  // `svgFrameOf` already summed the text's own translates; the turn's map
  // applies them again, in their place in the list.
  return [px(frame, tx - turn.shift[0]), py(frame, ty - turn.shift[1])];
}

/**
 * A `d` attribute as one polyline per subpath, in the element's own user
 * space, read exactly as the walk reads it (curves to their endpoints) and
 * in silence: the walk says once what it flattened.
 */
export function svgPathPoints(d: string): number[][][] {
  return samplePath(d, new SvgSketchNotebook());
}

/** Containers whose children are templates or clips, never drawn in place. */
const NOT_DRAWN_IN_PLACE = new Set([
  'defs',
  'marker',
  'clippath',
  'mask',
  'symbol',
  'pattern',
]);

/**
 * Whether the walk would draw this element: it is not inside a template or a
 * clip (`<defs>`, `<marker>`, `<clipPath>`…), and neither it nor an ancestor
 * is `display:none` or `visibility:hidden`. A recogniser that picks shapes
 * with `querySelectorAll` asks this first, so a marker's circle is not an
 * event and a hidden measuring text is not a name. In silence: the walk says
 * once what it skipped.
 */
export function svgIsDrawn(element: XmlElement): boolean {
  const quiet = new SvgSketchNotebook();
  for (let at: XmlElement | null = element; at; at = at.parentElement) {
    if (NOT_DRAWN_IN_PLACE.has(at.localName.toLowerCase())) return false;
    if (isHidden(at, quiet)) return false;
  }
  return true;
}

/* ── The capability's function ────────────────────────────────────────── */

declare const sanitized: unique symbol;

/**
 * A root {@link sanitizeSvg} returned, and nothing else: the brand exists only
 * for the compiler, so a tree read straight from a file does not type-check
 * where a sanitised one is asked for (ADR 0032 §7).
 */
export type SanitizedSvgRoot = XmlElement & { readonly [sanitized]: true };

/**
 * The document, sanitized, or an exception naming what is wrong with it.
 *
 * Read with `readXml` in its conformant mode, then filtered by the allow-list
 * in `svg-sanitize.ts`; the walk and every recogniser see only what came back.
 * No DOM is involved at any step, so the same function runs in the editor, in
 * a test and on a server (ADR 0012, P3 as amended 2026-10-14). It replaced
 * `DOMParser` + DOMPurify, which needed a DOM installed before the library was
 * even imported (the P0 import spike measured that trap).
 *
 * Well-formedness first: anything the reader had to recover from is refused,
 * with the reader's first remark as the detail, as `DOMParser` used to refuse
 * it. A `DOCTYPE` is not an error: it is skipped and no entity it declares is
 * ever expanded, so a `&name;` it declares stays those characters.
 *
 * The sanitizer is not optional and it is not defensive programming. An `.svg`
 * is an executable document — `<script>`, `<foreignObject>` with markup, event
 * handler attributes — handed over by whoever sent the file.
 *
 * The first of the two passes {@link parseSvgSketch} is made of, exported so a
 * framework that recognises part of a picture reads the SAME sanitised tree
 * the sketch walks (ADR 0032 §2, §7) — never the source.
 */
export function sanitizeSvg(
  source: string,
  notes: SvgSketchNotebook
): SanitizedSvgRoot {
  const document = readXml(source, { conformant: true });
  const [complaint] = document.notes;
  if (complaint !== undefined) {
    const detail = complaint.slice(0, 200);
    throw new InterchangeImportError(
      `This file is not well-formed XML, so no drawing can be read out of it: ${detail}`,
      {
        messageKey: SVG_SKETCH_ERROR_MALFORMED_XML[0],
        messageParams: { detail },
      }
    );
  }
  if (document.root?.local.toLowerCase() !== 'svg') {
    const tag = document.root?.local ?? 'nothing';
    throw new InterchangeImportError(
      `An SVG opens on <svg>; this one opens on <${tag}>.`,
      { messageKey: SVG_SKETCH_ERROR_NOT_SVG[0], messageParams: { tag } }
    );
  }

  const { root, report } = sanitizeSvgNode(document.root);

  // …and then say what the sanitizer took, which is NOT the same list as what
  // the walk below skips. `<use>` and `<foreignObject>` never reach the walk at
  // all — they are two of the SVG format's genuine attack surfaces — so a
  // drawing built out of symbol instances arrives empty. Without this the only
  // remark would be "nothing was recognised", which is true and useless.
  for (const removal of report.removed) {
    if ('element' in removal) {
      // The node's OWN spelling, because `foreignObject` is camel-cased in the
      // format and a remark that called it `foreignobject` would send its
      // reader looking for something the spec does not have. The dedup key is
      // folded; the sentence is not.
      const name = removal.element;
      notes.once(
        `removed:${name.toLowerCase()}`,
        `\`<${name}>\` was removed while sanitizing the file — it is one of the constructs an SVG can carry code in — so nothing it drew was imported.`,
        SVG_SKETCH_REMOVED,
        { name },
        name
      );
    } else {
      // Worded for what this actually is, which is broader than "unsafe": the
      // allow-list drops an event handler AND a `requiredFeatures`, and
      // calling the second one dangerous would be this reader accusing a
      // perfectly ordinary file of something.
      notes.once(
        'removed-attribute',
        'Attributes outside the safe SVG drawing vocabulary — event handlers, script URLs, and anything else the sanitizer does not know — were removed before the file was read.',
        SVG_SKETCH_REMOVED_ATTRIBUTE
      );
    }
  }
  if (report.tooDeep) {
    notes.once(
      'too-deep',
      `Elements nested more than ${MAX_SVG_DEPTH} levels deep were not read.`,
      SVG_SKETCH_TOO_DEEP,
      { depth: MAX_SVG_DEPTH }
    );
  }

  if (!root) {
    throw new InterchangeImportError(SVG_SKETCH_ERROR_SANITIZED_AWAY[1], {
      messageKey: SVG_SKETCH_ERROR_SANITIZED_AWAY[0],
    });
  }
  return root as SanitizedSvgRoot;
}

/**
 * An SVG file as a canvas sketch — the shared VISUAL-tier importer.
 *
 * See this module's own documentation for the heuristics statement and the
 * known failure modes (ADR 0012, open question 2). The contract in one
 * sentence: the picture arrives as editable elements, and nothing else is
 * promised.
 *
 * A blank or unrecognisable drawing is `0` elements and a note, NOT an
 * exception: the file was read, it simply held nothing this reader draws, and a
 * throw would show the user an error toast where the truth is a remark.
 * Malformed XML is the exception, because then the file was not read at all.
 */
export function parseSvgSketch(
  source: string,
  context: InterchangeImportContext = {}
): InterchangeImportResult {
  // A sketch has no document-level name to take: what a board is CALLED is the
  // document's business, not any element's. Same answer the BPMN reader gives.
  void context;

  const notes = new SvgSketchNotebook();
  return sketchSanitizedSvg(sanitizeSvg(source, notes), notes);
}

/**
 * {@link parseSvgSketch} for a caller that already read the file: a recogniser
 * that finds nothing of its own hands over the root it was looking at, instead
 * of the source to be parsed and sanitised a second time (#933).
 *
 * @param root What {@link sanitizeSvg} returned, never a tree from elsewhere.
 * @param notes The notebook that same call wrote in: its remarks open the
 *   report.
 */
export function sketchSanitizedSvg(
  root: SanitizedSvgRoot,
  notes: SvgSketchNotebook
): InterchangeImportResult {
  const elements = sketchSvgTree(root, notes);

  if (elements.length === 0) {
    notes.once(
      'empty',
      'No shape or text was recognised in this SVG, so nothing was drawn.',
      SVG_SKETCH_EMPTY
    );
  }

  return {
    elements,
    report: {
      mapped: elements.length,
      // Always zero, and it is the tier's whole contract rather than an
      // accident of this file: a visual import carries nothing and quarantines
      // nothing, because it writes no `interchange` payload to carry anything
      // IN (ADR 0012, P2). Pinned by an anti-decay test.
      carried: 0,
      quarantined: 0,
      notes: notes.notes,
      // …and no `sourceVersion`. An SVG declares a version of the SVG spec, not
      // a version of a vocabulary this reader translates, so claiming one would
      // be a fact about the file dressed up as a fact about the import.
    },
  };
}
