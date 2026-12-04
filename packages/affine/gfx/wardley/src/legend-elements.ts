import type {
  LegendBox,
  LegendCommand,
  LegendEntry,
  LegendExtraElements,
  LegendWording,
  SerializedElementProps,
} from '@labre/affine-block-surface/interchange';
import {
  boardLegendAt,
  legendElements,
  legendPresenceOf,
  legendSectionsFor,
  measureLegend,
} from '@labre/affine-block-surface/interchange';
import type { WardleyBackgroundElementModel } from '@labre/affine-model';
import {
  ConnectorMode,
  FontFamily,
  ShapeStyle,
} from '@labre/affine-model/headless';
import { NOTATION_NEUTRALS } from '@labre/affine-shared/headless';
import type { ChromeWording } from '@labre/affine-shared/services';
import { Bound } from '@labre/global/gfx';
import type { CommandLegendRow } from '@labre/std';

import { GRADIENT_GREEN, GRADIENT_RED } from './gradient.js';
import { WARDLEY_METHOD_TAG_ID, WARDLEY_TAG_DEFS } from './natures.js';
import {
  NODE_FILL,
  NODE_STROKE,
  PIPELINE_FILL,
  PORTER_DEFAULT_LETTER,
} from './node/consts.js';
import {
  type WardleyArtefactKind,
  WARDLEY_EDGE_STYLE,
  wardleyHandleProps,
  wardleyInertiaProps,
  wardleyMarketDotProps,
  wardleyMarketLinkPairs,
  wardleyMarketLinkProps,
  wardleyNodeProps,
  wardleyPorterArrowProps,
  wardleyPorterArrows,
} from './presets.js';
import { WARDLEY_ROLE, WARDLEY_ROLES } from './roles.js';

/**
 * What a Wardley legend is, as DATA: the swatch each role is pictured by, the
 * prose each row reads, the gradient and Porter panels — each a builder of
 * element props, with no editor behind it (`docs/adr/0045`).
 *
 * The scan, the box and the placement live in the platform
 * (`@labre/affine-block-surface`'s `legend-elements.ts`). `legend.ts` is the
 * editor's half: it turns every builder here into the `draw` the legend button
 * runs, so the box the editor draws and {@link wardleyLegendElements} cannot
 * disagree (held by `legend-headless.unit.spec.ts`, which runs both).
 */

/* ── The box's own numbers ────────────────────────────────────────────── */

/**
 * The legend box's width, and the inset the extras are drawn at.
 *
 * Wardley's, and the reason the box declares a `legendBox` at all: the rows
 * explain the notation in a sentence, so a 260-unit default box would wrap
 * every one of them. `BOX_PAD` mirrors the platform's own padding — the extras
 * are drawn with the full width in hand and have to line their content up with
 * the rows above them.
 */
export const LEGEND_WIDTH = 450;
const BOX_PAD = 16;
/** The swatch column, wide enough for the market and the porter composites. */
export const SWATCH_W = 46;
export const SWATCH_H = 30;
/** Gap between the swatch column and the text the extras write beside it. */
const EXTRA_GAP = 12;
/** The text column the extras' captions are laid out in. */
const EXTRA_TEXT_W = LEGEND_WIDTH - BOX_PAD * 2 - SWATCH_W - EXTRA_GAP;
const EXTRA_TEXT_FS = 15;

/** The legend box's own title. */
export const WARDLEY_LEGEND_TITLE: ChromeWording = [
  'com.labre.wardley.legend.title',
  'Legend',
];

const english: LegendWording = (_key, fallback) => fallback;

/**
 * A free text line, as the extras write them: the artefact ink, the notation
 * face, and NO role — a legend documents the map and is not part of it.
 */
function textProps(
  wording: LegendWording,
  text: ChromeWording | string,
  x: number,
  y: number,
  w: number,
  h: number,
  fontSize: number,
  textAlign: 'left' | 'center' = 'left'
): SerializedElementProps {
  return {
    type: 'text',
    text: typeof text === 'string' ? text : wording(...text),
    fontFamily: FontFamily.Inter,
    fontSize,
    color: NODE_STROKE,
    textAlign,
    xywh: new Bound(x, y, w, h).serialize(),
  };
}

/* ── The thirteen rows ────────────────────────────────────────────────── */

/**
 * A preset's props with its ROLE taken off, and nothing else changed.
 *
 * Every element of this box goes through here. A legend is drawn ON the map it
 * describes and the scan detects by role, so a swatch carrying one would list
 * itself the next time a legend was generated and would be counted by every
 * validation rule.
 */
function neutral(props: Record<string, unknown>): SerializedElementProps {
  const { role: _role, ...rest } = props;
  return rest as SerializedElementProps;
}

const NO_BOX = { xywh: '[0,0,0,0]' };
const boxAt = (x: number, y: number, w: number, h: number) =>
  new Bound(x, y, w, h).serialize();

/**
 * The props of a real artefact, at swatch size — geometry and role removed.
 * Derived from {@link wardleyNodeProps} rather than restated: restyling a kind
 * restyles its legend row. `xywh` is the layout's to fill in.
 */
export function glyphProps(kind: WardleyArtefactKind): SerializedElementProps {
  const { xywh: _xywh, ...props } = neutral(wardleyNodeProps(kind, NO_BOX));
  return props;
}

/** One real artefact, at an explicit box — the composites' building block. */
const glyphAt = (
  kind: WardleyArtefactKind,
  x: number,
  y: number,
  w: number,
  h: number
): SerializedElementProps => ({ ...glyphProps(kind), xywh: boxAt(x, y, w, h) });

/** A box centred on a point, as every composite below places its pieces. */
export const centred = (cx: number, cy: number, w: number, h: number) =>
  boxAt(cx - w / 2, cy - h / 2, w, h);

/** A swatch row, and the composite it draws as element props when `custom`. */
export type WardleyLegendSwatch = CommandLegendRow & {
  elements?: (box: LegendBox) => SerializedElementProps[];
};

/**
 * A node row at an EXPLICIT size, which short-circuits the platform's
 * fit-to-box. The gradation is notation here rather than decoration — a
 * component is 16 across, a method 18, an ecosystem 20 and a market 22.
 */
function glyphRow(
  kind: WardleyArtefactKind,
  size: readonly [number, number]
): WardleyLegendSwatch {
  return {
    swatch: 'glyph',
    color: String(glyphProps(kind)['fillColor'] ?? NODE_FILL),
    props: glyphProps(kind),
    size,
  };
}

/**
 * The connector a Wardley tool arms, as a swatch — `custom` rather than the
 * platform's `edge`, because a dependency has been drawn RISING across its row
 * since the legend shipped: the slope is what tells it apart from the evolution
 * arrow beside it at a glance. The style is still {@link WARDLEY_EDGE_STYLE}.
 */
function edgeRow(
  kind: 'link' | 'arrow',
  from: readonly [number, number],
  to: readonly [number, number]
): WardleyLegendSwatch {
  return {
    swatch: 'custom',
    color: WARDLEY_EDGE_STYLE[kind].stroke,
    elements: box => {
      const cx = box.x + box.w / 2;
      const cy = box.y + box.h / 2;
      return [
        {
          type: 'connector',
          mode: ConnectorMode.Straight,
          source: { position: [cx + from[0], cy + from[1]] },
          target: { position: [cx + to[0], cy + to[1]] },
          ...WARDLEY_EDGE_STYLE[kind],
        },
      ];
    },
  };
}

/** The inertia bar: the preset's own props at the bar's own proportions. */
function inertiaRow(): WardleyLegendSwatch {
  const { xywh: _xywh, ...props } = neutral(wardleyInertiaProps(NO_BOX));
  return {
    swatch: 'glyph',
    color: String(props['fillColor']),
    props,
    size: [5, 22],
  };
}

/**
 * The market: a circle, three neutral dots and the triangle wiring them. The
 * three connectors name their dots by local id, so the triangle follows them.
 */
function marketElements(box: LegendBox): SerializedElementProps[] {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  // The row's own scale: a 22-unit circle carrying three 6-unit dots on a
  // 12-unit ring, a ratio of the map's 30 so the dots stay readable.
  const R = 11;
  const dr = 3;
  const rho = 6;
  const sin60 = Math.sqrt(3) / 2;
  const circle = glyphAt('market', cx - R, cy - R, R * 2, R * 2);
  const dots = [
    [0, -rho],
    [rho * sin60, rho / 2],
    [-rho * sin60, rho / 2],
  ].map(([vx, vy], i) => ({
    ...neutral(
      wardleyMarketDotProps({ xywh: centred(cx + vx, cy + vy, dr * 2, dr * 2) })
    ),
    id: `dot${i}`,
  }));
  const links = wardleyMarketLinkPairs(dots.map(dot => dot.id)).map(([a, b]) =>
    neutral(wardleyMarketLinkProps(a, b))
  );
  return [circle, ...dots, ...links];
}

/** The pipeline: the body, and the handle astride its top edge. */
function pipelineElements(box: LegendBox): SerializedElementProps[] {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const bw = 34;
  const bh = 12;
  const hd = 10;
  const top = cy - bh / 2;
  return [
    glyphAt('pipeline', cx - bw / 2, top, bw, bh),
    neutral(wardleyHandleProps({ xywh: centred(cx, top, hd, hd) })),
  ];
}

/**
 * The Porter rose at the row's scale: the circle, the four DERIVED arrows and
 * the notation letter. Radius 6, because this glyph is the only one wider than
 * its own circle. The letter is a SEPARATE text (recette v2): a shape's text
 * padding is larger than this 12-unit box.
 */
function porterRowElements(box: LegendBox): SerializedElementProps[] {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const R = 6;
  const FS = 8;
  return [
    glyphAt('porter', cx - R, cy - R, R * 2, R * 2),
    ...wardleyPorterArrows(cx, cy, R).map(arrow =>
      neutral(wardleyPorterArrowProps(arrow))
    ),
    textProps(
      english,
      PORTER_DEFAULT_LETTER,
      cx - R,
      cy - FS / 2 - 1,
      R * 2,
      FS + 2,
      FS,
      'center'
    ),
  ];
}

/**
 * The swatch each of the thirteen rows is pictured by, keyed by the ROLE it
 * stands for — eight real artefacts at their notation size, and five samples
 * the framework builds itself: the two typed connectors and the three
 * composites that are several elements.
 */
export const WARDLEY_LEGEND_SWATCHES = {
  [WARDLEY_ROLE.component]: glyphRow('component', [16, 16]),
  [WARDLEY_ROLE.anchor]: glyphRow('anchor', [16, 16]),
  [WARDLEY_ROLE.market]: {
    swatch: 'custom',
    color: NODE_FILL,
    elements: marketElements,
  },
  [WARDLEY_ROLE.ecosystem]: glyphRow('ecosystem', [20, 20]),
  [WARDLEY_ROLE.method]: glyphRow('method', [18, 18]),
  [WARDLEY_ROLE.pipeline]: {
    swatch: 'custom',
    color: PIPELINE_FILL,
    elements: pipelineElements,
  },
  // The dependency RISES across its row, the evolution arrow runs flat.
  [WARDLEY_ROLE.dependency]: edgeRow('link', [-18, 6], [18, -6]),
  [WARDLEY_ROLE.changeArrow]: edgeRow('arrow', [-18, 0], [16, 0]),
  [WARDLEY_ROLE.inertia]: inertiaRow(),
  [WARDLEY_ROLE.porter]: {
    swatch: 'custom',
    color: NODE_FILL,
    elements: porterRowElements,
  },
  [WARDLEY_ROLE.accelerator]: glyphRow('accelerator', [30, 18]),
  [WARDLEY_ROLE.decelerator]: glyphRow('decelerator', [30, 18]),
  // The rect even for a map full of polygons: the row says what a ZONE is.
  [WARDLEY_ROLE.area]: glyphRow('area', [34, 20]),
} satisfies Record<string, WardleyLegendSwatch>;

/** A role Wardley pictures in its legend. */
export type WardleyLegendRole = keyof typeof WARDLEY_LEGEND_SWATCHES;

/**
 * What each row SAYS — prose rather than the role's bare name: the legend has
 * to say what a component IS to somebody reading their first map. The platform
 * reads a row's own wording ahead of its role's.
 */
const LEGEND_DESC = {
  [WARDLEY_ROLE.component]: [
    'com.labre.wardley.legend.desc.component',
    'Need / capability (activity, practice, data…)',
  ],
  [WARDLEY_ROLE.anchor]: [
    'com.labre.wardley.legend.desc.anchor',
    'Stakeholder (customer, user…)',
  ],
  [WARDLEY_ROLE.market]: [
    'com.labre.wardley.legend.desc.market',
    'Market (set of actors)',
  ],
  [WARDLEY_ROLE.ecosystem]: [
    'com.labre.wardley.legend.desc.ecosystem',
    'Ecosystem',
  ],
  [WARDLEY_ROLE.method]: [
    'com.labre.wardley.legend.desc.method',
    'Component + method (the ring names the method)',
  ],
  [WARDLEY_ROLE.pipeline]: [
    'com.labre.wardley.legend.desc.pipeline',
    'Pipeline (possible choices for a capability)',
  ],
  [WARDLEY_ROLE.dependency]: [
    'com.labre.wardley.legend.desc.link',
    'Need relation (parent → child)',
  ],
  [WARDLEY_ROLE.changeArrow]: [
    'com.labre.wardley.legend.desc.arrow',
    'Evolution / movement (red = future)',
  ],
  [WARDLEY_ROLE.inertia]: [
    'com.labre.wardley.legend.desc.inertia',
    'Inertia to change',
  ],
  [WARDLEY_ROLE.porter]: [
    'com.labre.wardley.legend.desc.porter',
    "Porter's forces (external competition: R relative, L survival, E establish)",
  ],
  [WARDLEY_ROLE.accelerator]: [
    'com.labre.wardley.legend.desc.accelerator',
    'Accelerator (speeds evolution up)',
  ],
  [WARDLEY_ROLE.decelerator]: [
    'com.labre.wardley.legend.desc.decelerator',
    'Decelerator (slows evolution down)',
  ],
  [WARDLEY_ROLE.area]: [
    'com.labre.wardley.legend.desc.area',
    'Area (zone of the map)',
  ],
} satisfies Record<WardleyLegendRole, ChromeWording>;

/** Every {@link LEGEND_DESC} wording, for `translations.ts`'s manifest. */
export const WARDLEY_LEGEND_DESC_WORDINGS: readonly ChromeWording[] =
  Object.values(LEGEND_DESC);

/** The legend line one role subscribes: its swatch and its sentence. */
export function wardleyLegendSwatchEntry(role: WardleyLegendRole): LegendEntry {
  return {
    role,
    row: WARDLEY_LEGEND_SWATCHES[role],
    labelWording: LEGEND_DESC[role],
  };
}

/* ── One row per method used (ADR 0046) ──────────────────────────────── */

/** The method row's own swatch size ({@link WARDLEY_LEGEND_SWATCHES}). */
const METHOD_SWATCH_SIZE = [18, 18] as const;

/**
 * A method's swatch: a method node at the method row's size, so it is painted
 * by the very ring painter the map's nodes go through. No role, so its tag is
 * nobody's: no rule reads it and the next legend's scan does not list it.
 */
export function methodSwatchProps(box: LegendBox): SerializedElementProps {
  const [w, h] = METHOD_SWATCH_SIZE;
  return {
    ...glyphProps('method'),
    xywh: centred(box.x + box.w / 2, box.y + box.h / 2, w, h),
  };
}

/**
 * The method value each method row lights on, with its wording and section:
 * the very wordings of the picker, so the legend and the dropdown say the same
 * word.
 */
export const WARDLEY_METHOD_LEGEND_VALUES: readonly {
  valueId: string;
  labelWording: readonly [string, string];
  section?: readonly [string, string];
}[] = (() => {
  const tag = WARDLEY_TAG_DEFS.tags.find(
    def => def.id === WARDLEY_METHOD_TAG_ID
  );
  if (!tag || tag.values === 'open') return [];
  return tag.values.map(value => ({
    valueId: value.id,
    labelWording: [value.labelKey ?? value.id, value.label] as const,
    ...(value.group
      ? {
          section: [
            value.group.labelKey ?? value.group.label,
            value.group.label,
          ] as const,
        }
      : {}),
  }));
})();

/** The nine method rows, lit one by one by the values the board USES. */
function methodEntries(): LegendEntry[] {
  return WARDLEY_METHOD_LEGEND_VALUES.map(({ valueId, ...wordings }) => ({
    role: WARDLEY_ROLE.method,
    tag: [WARDLEY_METHOD_TAG_ID, valueId] as const,
    row: {
      swatch: 'custom' as const,
      color: NODE_FILL,
      // Headless, the swatch carries the tag as `addElement` takes it; the
      // editor tags the created model instead (`legend.ts`).
      elements: (box: LegendBox) => [
        {
          ...methodSwatchProps(box),
          tags: { [WARDLEY_METHOD_TAG_ID]: [valueId] },
        },
      ],
    },
    ...wordings,
  }));
}

/** Every legend entry a role's command subscribes, method rows included. */
export function wardleyLegendSwatchEntries(
  role: WardleyLegendRole
): LegendEntry[] {
  const entry = wardleyLegendSwatchEntry(role);
  return role === WARDLEY_ROLE.method ? [entry, ...methodEntries()] : [entry];
}

/* ── Extra 1: what the gradient means ─────────────────────────────────── */

type GradientVariant = Exclude<
  WardleyBackgroundElementModel['variant'],
  'classic'
>;

/** Gradient-meaning block, keyed by variant (caption + 2-colour swatch). */
const LEGEND_GRADIENT: Record<
  GradientVariant,
  { caption: ChromeWording; swatch: [string, string] }
> = {
  opportunity: {
    caption: [
      'com.labre.wardley.legend.gradient.opportunity',
      'Opportunity gradient: differential value (green) vs operational value (red).',
    ],
    swatch: [GRADIENT_GREEN, GRADIENT_RED],
  },
  benefit: {
    caption: [
      'com.labre.wardley.legend.gradient.benefit',
      'Gradient: investment (red) then benefit (green).',
    ],
    swatch: [GRADIENT_RED, GRADIENT_GREEN],
  },
  'evolution-gradient': {
    caption: [
      'com.labre.wardley.legend.gradient.evolution',
      "Gradient representing the growth of Wardley's evolution function.",
    ],
    swatch: [NOTATION_NEUTRALS.divider, NOTATION_NEUTRALS.legendBorder],
  },
};

/** Every {@link LEGEND_GRADIENT} caption, for `translations.ts`'s manifest. */
export const WARDLEY_LEGEND_GRADIENT_WORDINGS: readonly ChromeWording[] =
  Object.values(LEGEND_GRADIENT).map(g => g.caption);

/** The gradient row's own height — taller than a row, as its caption may wrap. */
const GRAD_ROW_H = 40;

/** Whether a background variant has a gradient block to explain. */
export const isGradientVariant = (
  variant: unknown
): variant is GradientVariant =>
  typeof variant === 'string' &&
  Object.prototype.hasOwnProperty.call(LEGEND_GRADIENT, variant);

/**
 * The gradient block: a separator, then [2-colour swatch | caption]. An EXTRA
 * and not a row: it is a property of the SHEET, read off the background's
 * variant, so no command could subscribe it.
 */
export function gradientExtraElements(
  variant: GradientVariant,
  wording: LegendWording = english
): LegendExtraElements {
  const grad = LEGEND_GRADIENT[variant];
  return {
    height: 12 + GRAD_ROW_H,
    elements(x, y, width) {
      const out: SerializedElementProps[] = [];
      const sepY = y + 4;
      out.push({
        type: 'shape',
        shapeType: 'rect',
        filled: true,
        fillColor: NOTATION_NEUTRALS.legendBorder,
        strokeColor: NOTATION_NEUTRALS.legendBorder,
        strokeWidth: 0,
        shapeStyle: ShapeStyle.General,
        roughness: 0,
        radius: 0,
        xywh: new Bound(x + BOX_PAD, sepY, width - BOX_PAD * 2, 1).serialize(),
      });
      const cy = sepY + 8 + GRAD_ROW_H / 2;
      const sw = 14;
      const sgap = 2;
      const sx = x + BOX_PAD + SWATCH_W / 2 - (sw * 2 + sgap) / 2;
      grad.swatch.forEach((col, i) => {
        out.push({
          type: 'shape',
          shapeType: 'rect',
          filled: true,
          fillColor: col,
          strokeColor: NOTATION_NEUTRALS.legendBorder,
          strokeWidth: 0.5,
          shapeStyle: ShapeStyle.General,
          roughness: 0,
          radius: 1,
          xywh: new Bound(
            sx + i * (sw + sgap),
            cy - sw / 2,
            sw,
            sw
          ).serialize(),
        });
      });
      out.push(
        textProps(
          wording,
          grad.caption,
          x + BOX_PAD + SWATCH_W + EXTRA_GAP,
          cy - GRAD_ROW_H / 2,
          EXTRA_TEXT_W,
          GRAD_ROW_H,
          EXTRA_TEXT_FS
        )
      );
      return out;
    },
  };
}

/* ── Extra 2: Porter's five forces ────────────────────────────────────── */

/** The panel's own numbers. Model units, like every other measure here. */
export const PORTER_PANEL = {
  pad: 12,
  titleFs: 16,
  titleH: 22,
  /** Between the title and the diagram, and between the diagram and caption. */
  gapAfterTitle: 8,
  gapBeforeCaption: 10,
  /** The glyph's radius — half the map's, so the panel reads as a diagram. */
  radius: 15,
  /** Clearance between the arrow tips and the boxes they point at. */
  clearance: 4,
  /** The three letters, drawn on the glyph's centre as a free text. */
  letterFs: 9,
  boxFs: 12,
  sideW: 150,
  sideH: 34,
  endW: 170,
  endH: 24,
  captionFs: 13,
  captionH: 21,
  backing: '#e5e7eb',
  backingStroke: NOTATION_NEUTRALS.divider,
} as const;

/** The four forces the boxes name, north first and then clockwise. */
const PORTER_FORCES: readonly ChromeWording[] = [
  [
    'com.labre.wardley.legend.porter.force.new-entrants',
    'Threat of new entrants',
  ],
  [
    'com.labre.wardley.legend.porter.force.customers',
    'Bargaining power of customers',
  ],
  [
    'com.labre.wardley.legend.porter.force.substitutes',
    'Threat of substitutes',
  ],
  [
    'com.labre.wardley.legend.porter.force.suppliers',
    'Bargaining power of suppliers',
  ],
];

/** What the panel's own glyph reads: the notation, not one force. */
const PORTER_PANEL_LETTERS = 'R/L/E';

/** What the letters mean, spelled out under the diagram. */
const PORTER_CAPTION: ChromeWording = [
  'com.labre.wardley.legend.porter.caption',
  'R/L/E = Relative competition, or struggLe for survival, or struggle to Establish',
];

/** The five-forces panel's own title. */
export const WARDLEY_LEGEND_PORTER_TITLE: ChromeWording = [
  'com.labre.wardley.legend.porter.title',
  "Porter's five forces",
];

/** Every {@link PORTER_FORCES} wording, plus the caption, for the manifest. */
export const WARDLEY_LEGEND_PORTER_WORDINGS: readonly ChromeWording[] = [
  WARDLEY_LEGEND_PORTER_TITLE,
  ...PORTER_FORCES,
  PORTER_CAPTION,
];

/** A box in the panel, relative to the panel's top-left, plus its wording. */
interface PorterPanelBox {
  xywh: [number, number, number, number];
  label: ChromeWording;
}

interface PorterPanelLayout {
  w: number;
  h: number;
  title: [number, number, number, number];
  /** The glyph's centre. */
  center: [number, number];
  radius: number;
  boxes: PorterPanelBox[];
  caption: [number, number, number, number];
}

/**
 * How far a porter glyph of the given radius reaches, arrow tips included —
 * DERIVED from the shared geometry, so lengthening `PORTER_ARROW` cannot let a
 * tip enter a box.
 */
function porterReach(radius: number): number {
  return Math.max(
    ...wardleyPorterArrows(0, 0, radius).flatMap(arrow => {
      const [x, y, w, h] = Bound.deserialize(arrow.xywh).toXYWH();
      return [Math.abs(x), Math.abs(y), Math.abs(x + w), Math.abs(y + h)];
    })
  );
}

/**
 * The panel's geometry for a given width — the PO's reference drawing, as
 * numbers. A pure function so the one thing that must hold — that none of the
 * four boxes overlaps the glyph they surround — is checkable.
 */
export function porterPanelLayout(w: number): PorterPanelLayout {
  const p = PORTER_PANEL;
  const inner = w - p.pad * 2;
  // Where a box's near edge sits: past the arrow tips, never on them.
  const clear = porterReach(p.radius) + p.clearance;

  const diagramH = (clear + p.endH) * 2;
  const cx = w / 2;
  const cy = p.pad + p.titleH + p.gapAfterTitle + diagramH / 2;
  const captionY = cy + diagramH / 2 + p.gapBeforeCaption;

  return {
    w,
    h: captionY + p.captionH + p.pad,
    title: [p.pad, p.pad, inner, p.titleH],
    center: [cx, cy],
    radius: p.radius,
    boxes: [
      {
        xywh: [cx - p.endW / 2, cy - clear - p.endH, p.endW, p.endH],
        label: PORTER_FORCES[0],
      },
      {
        xywh: [cx + clear, cy - p.sideH / 2, p.sideW, p.sideH],
        label: PORTER_FORCES[1],
      },
      {
        xywh: [cx - p.endW / 2, cy + clear, p.endW, p.endH],
        label: PORTER_FORCES[2],
      },
      {
        xywh: [cx - clear - p.sideW, cy - p.sideH / 2, p.sideW, p.sideH],
        label: PORTER_FORCES[3],
      },
    ],
    caption: [p.pad, captionY, inner, p.captionH],
  };
}

/** The panel, at the only width this box is ever drawn at. */
const PORTER_PANEL_LAYOUT = porterPanelLayout(LEGEND_WIDTH - BOX_PAD * 2);

/**
 * The five-forces panel, under everything else: what the notation MEANS — four
 * named pressures around one circle, and the three letters spelled out. Only
 * present when a force is on the map.
 */
export function porterExtraElements(
  wording: LegendWording = english
): LegendExtraElements {
  return {
    height: 12 + PORTER_PANEL_LAYOUT.h,
    elements(x, y) {
      const panel = PORTER_PANEL_LAYOUT;
      const p = PORTER_PANEL;
      const px = x + BOX_PAD;
      const py = y + 12;
      const out: SerializedElementProps[] = [];

      // The backing: square-cornered and grey, so the panel reads as a figure
      // set into the legend rather than as one more entry in it.
      out.push({
        type: 'shape',
        shapeType: 'rect',
        filled: true,
        fillColor: p.backing,
        strokeColor: p.backingStroke,
        strokeWidth: 1,
        shapeStyle: ShapeStyle.General,
        roughness: 0,
        radius: 0,
        xywh: new Bound(px, py, panel.w, panel.h).serialize(),
      });

      const [tx, ty, tw, th] = panel.title;
      out.push(
        textProps(
          wording,
          WARDLEY_LEGEND_PORTER_TITLE,
          px + tx,
          py + ty,
          tw,
          th,
          p.titleFs
        )
      );

      const [cx, cy] = panel.center;
      out.push(
        glyphAt(
          'porter',
          px + cx - panel.radius,
          py + cy - panel.radius,
          panel.radius * 2,
          panel.radius * 2
        )
      );
      for (const arrow of wardleyPorterArrows(px + cx, py + cy, panel.radius)) {
        out.push(neutral(wardleyPorterArrowProps(arrow)));
      }
      // All three letters at once: this circle stands for the NOTATION rather
      // than for one force. A SEPARATE text element (recette v2): a shape's
      // text padding is wider than this 30-unit circle.
      out.push(
        textProps(
          wording,
          PORTER_PANEL_LETTERS,
          px + cx - panel.radius,
          py + cy - p.letterFs / 2 - 1,
          panel.radius * 2,
          p.letterFs + 2,
          p.letterFs,
          'center'
        )
      );

      for (const box of panel.boxes) {
        const [bx, by, bw, bh] = box.xywh;
        out.push({
          type: 'shape',
          shapeType: 'rect',
          filled: true,
          fillColor: NODE_FILL,
          strokeColor: NODE_STROKE,
          strokeWidth: 1,
          shapeStyle: ShapeStyle.General,
          roughness: 0,
          radius: 0,
          xywh: new Bound(px + bx, py + by, bw, bh).serialize(),
        });
        out.push(
          textProps(
            wording,
            box.label,
            px + bx + 4,
            py + by + 3,
            bw - 8,
            bh - 6,
            p.boxFs,
            'center'
          )
        );
      }

      const [capX, capY, capW, capH] = panel.caption;
      out.push(
        textProps(
          wording,
          PORTER_CAPTION,
          px + capX,
          py + capY,
          capW,
          capH,
          p.captionFs,
          'center'
        )
      );
      return out;
    },
  };
}

/* ── The box ──────────────────────────────────────────────────────────── */

/** The box's layout, declared on the board command's `legendBox`. */
export const WARDLEY_LEGEND_LAYOUT = {
  width: LEGEND_WIDTH,
  rowHeight: SWATCH_H,
  swatchWidth: SWATCH_W,
  swatchHeight: SWATCH_H,
} as const;

/** The extras under the rows: the gradient of a non-classic sheet, Porter's panel. */
export function wardleyLegendExtras(
  variant: unknown,
  present: ReadonlySet<string>,
  wording: LegendWording = english
): LegendExtraElements[] {
  const extras: LegendExtraElements[] = [];
  if (isGradientVariant(variant)) {
    extras.push(gradientExtraElements(variant, wording));
  }
  if (present.has(WARDLEY_ROLE.porter)) {
    extras.push(porterExtraElements(wording));
  }
  return extras;
}

/**
 * The Wardley commands that subscribe a legend row, in command order, with the
 * catalogue category each files under — the projection of `commands.ts`'s
 * SPECS the derivation reads. Spelled again because `commands.ts` carries the
 * actions (an editor graph); `legend-headless.unit.spec.ts` holds the two equal.
 */
export const WARDLEY_LEGEND_SUBSCRIPTIONS: readonly (readonly [
  role: WardleyLegendRole,
  category: 'nodes' | 'connectors' | 'areas',
])[] = [
  [WARDLEY_ROLE.component, 'nodes'],
  [WARDLEY_ROLE.method, 'nodes'],
  [WARDLEY_ROLE.market, 'nodes'],
  [WARDLEY_ROLE.ecosystem, 'nodes'],
  [WARDLEY_ROLE.anchor, 'nodes'],
  [WARDLEY_ROLE.pipeline, 'nodes'],
  [WARDLEY_ROLE.dependency, 'connectors'],
  [WARDLEY_ROLE.changeArrow, 'connectors'],
  [WARDLEY_ROLE.inertia, 'nodes'],
  [WARDLEY_ROLE.porter, 'nodes'],
  [WARDLEY_ROLE.accelerator, 'nodes'],
  [WARDLEY_ROLE.decelerator, 'nodes'],
  [WARDLEY_ROLE.area, 'areas'],
  [WARDLEY_ROLE.area, 'areas'],
];

/** A category's header, as the catalogue words it (`humanizeCategory`). */
const CATEGORY_SECTION = {
  nodes: ['com.labre.catalogue.category.nodes', 'Nodes'],
  connectors: ['com.labre.catalogue.category.connectors', 'Connectors'],
  areas: ['com.labre.catalogue.category.areas', 'Areas'],
} as const;

const LEGEND_COMMANDS: readonly LegendCommand[] =
  WARDLEY_LEGEND_SUBSCRIPTIONS.map(([role, category], order) => ({
    id: `wardley.legend.${order}`,
    order,
    categorySection: CATEGORY_SECTION[category],
    legend: wardleyLegendSwatchEntries(role),
  }));

/**
 * The legend the app's Legend button draws on this map, as elements: rows for
 * the roles present, the gradient block for a non-classic variant, the Porter
 * panel when a Porter is drawn, placed bottom-left inside the map where the
 * button puts it (beside the components, never centred over them), and last
 * the group holding the box, carrying `LEGEND_ROLE`. Local ids, connectors
 * naming theirs, text as plain strings: the toolbox contract (`docs/adr/0045`).
 *
 * `onMap` is what lies inside the map (its `role` and `tags`, as stored);
 * elements of a previous legend are ignored. Refreshing — removing that
 * previous group (`type: 'group'`, `role: LEGEND_ROLE`, contained in the map)
 * and its children — is the caller's, as the button's own delete is. English
 * wordings unless `wording` resolves the `com.labre.*` keys.
 */
export function wardleyLegendElements(
  map: { xywh: string; variant?: string },
  onMap: readonly { role?: unknown; tags?: unknown }[],
  wording: LegendWording = english
): SerializedElementProps[] {
  const { present, tagged } = legendPresenceOf(onMap);
  const sections = legendSectionsFor(LEGEND_COMMANDS, present, tagged, {
    roles: WARDLEY_ROLES,
    wording,
  });
  const extras = wardleyLegendExtras(map.variant, present, wording);
  const at = boardLegendAt(
    map,
    measureLegend(sections, WARDLEY_LEGEND_LAYOUT, extras)
  );
  return legendElements(
    sections,
    { ...WARDLEY_LEGEND_LAYOUT, title: wording(...WARDLEY_LEGEND_TITLE) },
    at,
    extras
  );
}

/**
 * Every wording this legend writes onto the canvas, for `translations.ts`'s
 * manifest — the title, the rows' captions, the gradient blocks and the Porter
 * panel, all as `seed` (written into the document once, when generated).
 */
export const WARDLEY_LEGEND_WORDINGS: readonly ChromeWording[] = [
  WARDLEY_LEGEND_TITLE,
  ...WARDLEY_LEGEND_DESC_WORDINGS,
  ...WARDLEY_LEGEND_GRADIENT_WORDINGS,
  ...WARDLEY_LEGEND_PORTER_WORDINGS,
];
