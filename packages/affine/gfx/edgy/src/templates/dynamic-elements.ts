import type {
  SerializedElementProps,
  ToolboxPoint,
} from '@labre/affine-block-surface/interchange';
import {
  ConnectorMode,
  PointStyle,
  StrokeStyle,
} from '@labre/affine-model/headless';
import { Bound } from '@labre/global/gfx';

import { CROP } from '../facets-crop.js';
import {
  EDGY_DYNAMIC_NODES,
  EDGY_DYNAMIC_RELATIONS,
  EDGY_ZONE_FILL,
  edgyElementLabel,
  edgyElementLabelKey,
  type EdgyElementName,
  edgyVerbSeedKey,
} from '../metamodel.js';
import { NODE_SIZE, NODE_STROKE } from '../node/consts.js';
import {
  EDGY_RELATION_LABEL_DISTANCE,
  edgyNodeProps,
  edgyNodeTextProps,
  edgyVerbLabelXYWH,
} from '../presets.js';
import { EDGY_ROLE, EDGY_VERB_ROLE } from '../roles.js';

/**
 * The "EDGY dynamic" board as data, with no editor behind it (`docs/adr/0045`):
 * the relational metamodel drawn on the facets background. The template
 * (`./dynamic.ts`) wraps it into the snapshot `edgy.insertDynamic` inserts; a
 * host with no editor places {@link edgyDynamicElements} instead. One builder,
 * two wrappers, so the two cannot drift (`edgy-dynamic-headless.unit.spec.ts`).
 */

/**
 * Background scale (from REF coords to model coords): large enough that the
 * default-size nodes breathe inside each zone. The background is cropped to
 * the circles (`cropToCircles`), so its xywh covers CROP × DYN_SCALE.
 */
export const DYN_SCALE = 4.8;

/**
 * Reference coords → template model coords: the background element sits at
 * (0,0) and renders the cropped circles box, so a reference point maps to
 * `(p - CROP.origin) × DYN_SCALE`.
 */
export function dynToModel(refX: number, refY: number): [number, number] {
  return [(refX - CROP.x) * DYN_SCALE, (refY - CROP.y) * DYN_SCALE];
}

/** A wording resolver: the host's catalogue, or the English fallback. */
export type EdgyDynamicWording = (key: string, fallback: string) => string;

const english: EdgyDynamicWording = (_key, fallback) => fallback;

/**
 * The board's elements keyed by their local id, the background at (0,0) and
 * every word a PLAIN string: the facets background, one node per
 * `EDGY_DYNAMIC_NODES` entry, one connector per `EDGY_DYNAMIC_RELATIONS` one.
 */
export function edgyDynamicProps(
  wording: EdgyDynamicWording = english
): Record<string, SerializedElementProps> {
  const out: Record<string, SerializedElementProps> = {
    bg: {
      type: 'edgy',
      showLabels: false,
      showPictos: false,
      cropToCircles: true,
      // The frame a finding is attributed to. Stamped here and nowhere else in
      // this board: the background is what makes the board an EDGY board.
      role: EDGY_ROLE.facets,
      xywh: `[0,0,${CROP.w * DYN_SCALE},${CROP.h * DYN_SCALE}]`,
    },
  };
  for (const [key, { kind, cx, cy, w, zone }] of Object.entries(
    EDGY_DYNAMIC_NODES
  ) as [EdgyElementName, (typeof EDGY_DYNAMIC_NODES)[EdgyElementName]][]) {
    const nw = w ?? NODE_SIZE[kind].w;
    const nh = NODE_SIZE[kind].h;
    const [mx, my] = dynToModel(cx, cy);
    const name = wording(edgyElementLabelKey(key), edgyElementLabel(key));
    out[key] = {
      // What an EDGY node IS — the same description the toolbox draws from.
      ...edgyNodeProps(kind, {
        xywh: `[${mx - nw / 2},${my - nh / 2},${nw},${nh}]`,
      }),
      ...edgyNodeTextProps(name),
      fillColor: EDGY_ZONE_FILL[zone],
      // The OFFICIAL element, not just its kind: this board IS the metamodel,
      // so its Purpose is a Purpose and not merely an outcome.
      role: EDGY_ROLE[key],
    };
  }
  EDGY_DYNAMIC_RELATIONS.forEach(([src, dst, verb, t], i) => {
    out[`rel${i}`] = {
      type: 'connector',
      mode: ConnectorMode.Straight,
      stroke: NODE_STROKE,
      strokeWidth: 2,
      strokeStyle: StrokeStyle.Solid,
      frontEndpointStyle: PointStyle.None,
      rearEndpointStyle: PointStyle.None,
      source: { id: src },
      target: { id: dst },
      // The verb, as a ROLE — one per canonical verb. Source is the subject
      // and target the object (`docs/adr/0010` tier 1), so
      // `edgy.non-canonical-link` finds all 24 of these sentences legal.
      role: EDGY_VERB_ROLE[verb],
      // Native connector label: the verb travels with the link. The BOX is
      // measured off the ENGLISH verb: it is layout, and a translated word
      // longer than its English original wraps inside it like any native text.
      text: wording(edgyVerbSeedKey(verb), verb),
      labelXYWH: edgyVerbLabelXYWH(verb),
      labelOffset: { distance: t ?? EDGY_RELATION_LABEL_DISTANCE },
    };
  });
  return out;
}

/**
 * The EDGY dynamic board as `edgy.insertDynamic` inserts it: the facets
 * background with its top-left at `at`, the metamodel's nodes and its 24
 * canonical relations, as elements with local ids that the connectors
 * reference — the toolbox contract (`docs/adr/0045`), so one `elements` write
 * places it. Text as plain strings, as `addElement` takes them; English unless
 * `wording` resolves the `com.labre.*` keys.
 */
export function edgyDynamicElements(
  at: ToolboxPoint = { x: 0, y: 0 },
  wording: EdgyDynamicWording = english
): SerializedElementProps[] {
  return Object.entries(edgyDynamicProps(wording)).map(([id, props]) => {
    const xywh = props['xywh'];
    if (typeof xywh !== 'string') return { ...props, id };
    const bound = Bound.deserialize(xywh);
    bound.x += at.x;
    bound.y += at.y;
    return { ...props, id, xywh: bound.serialize() };
  });
}
