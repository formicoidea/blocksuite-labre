import {
  ConnectorMode,
  FontWeight,
  PointStyle,
  ShapeStyle,
} from '@labre/affine-model/headless';
import { NOTATION_NEUTRALS } from '@labre/affine-shared/headless';
import { Bound } from '@labre/global/gfx';
import type { CommandLegendEntry, CommandLegendRow } from '@labre/std';
import type { RoleDefs, RoleId } from '@labre/std/gfx';

import type { SerializedElementProps } from './interchange.js';
import { LABEL_COLOR, LABEL_FONT, LABEL_FONT_SIZE } from './legend-label.js';
import { LEGEND_ROLE } from './legend-role.js';

/**
 * The legend box with no editor behind it (ADR 0026, `docs/adr/0045`): the
 * layout, the sections and the placement the shared legend button computes,
 * as pure functions a host with no `std` calls too.
 *
 * `legend.ts` DRAWS with these — {@link legendPieces} is the one layout both
 * `addLegend` and {@link legendElements} walk, and `legendFromCommands` is
 * {@link legendSectionsFor} over the registered commands — so the box a
 * server builds and the box the button draws cannot disagree. Exported from
 * the package's `./interchange` entry, which `interchange-headless.unit.spec.ts`
 * (`packages/affine/all`) holds editor-free: nothing here imports `@labre/std`
 * or Lit, only their types.
 */

/** A row with the label the derivation resolved for it. */
export interface LegendRow extends CommandLegendRow {
  label: string;
  /**
   * `custom` swatches, for a host with no editor: the composite
   * {@link CommandLegendRow.draw} draws, as element props whose local `id`s the
   * members reference. {@link legendElements} reads it; a `custom` row without
   * it draws no swatch there (its label is still written).
   */
  elements?: (box: LegendBox) => SerializedElementProps[];
}

export interface LegendSection {
  title?: string;
  rows: LegendRow[];
}

/** How the box is laid out, for a legend whose swatches are not 16-unit chips. */
export interface LegendLayout {
  width?: number;
  /** Row pitch; the swatch is drawn centred in it. Defaults to 28. */
  rowHeight?: number;
  /** Swatch box, defaults to a 16 × 16 chip. */
  swatchWidth?: number;
  swatchHeight?: number;
}

export interface LegendBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * A block of the box under the rows, for a host with no editor: the
 * `CommandLegendExtra.draw` of the editor, returning props instead of ids.
 */
export interface LegendExtraElements {
  height: number;
  elements(x: number, y: number, width: number): SerializedElementProps[];
}

/** A wording resolver: the host's catalogue, or the English fallback. */
export type LegendWording = (key: string, fallback: string) => string;

const englishWording: LegendWording = (_key, fallback) => fallback;

const NO_STROKE = '#00000000';

/**
 * The box's geometry, in one place because two callers need it: the one that
 * DRAWS the box and the one that has to know how tall it will be before drawing
 * it (see {@link measureLegend}).
 */
const LEGEND_METRICS = {
  DEFAULT_W: 260,
  PAD: 16,
  TITLE_H: 32,
  SUB_H: 26,
  ROW_H: 28,
  /** Swatch side (a `line` swatch is this long). */
  SW: 16,
} as const;

/**
 * Distance from the board's left edge / bottom edge, in model units. Wardley's
 * numbers, kept identical so every legend lands in the same place relative to
 * its board.
 */
const INSET_X = 50;
const INSET_BOTTOM = 56;

/**
 * How big the box for these sections is — without drawing it. The engine needs
 * the height to drop the box bottom-left of a board, and measuring is the only
 * honest way to get it: the box grows with the number of sub-titles, rows and
 * extras, which is exactly what the detection pass decides.
 */
export function measureLegend(
  sections: readonly LegendSection[],
  layout: LegendLayout = {},
  extras: readonly { height: number }[] = []
): { width: number; height: number } {
  const { DEFAULT_W, PAD, TITLE_H, SUB_H, ROW_H } = LEGEND_METRICS;
  let subs = 0;
  let rows = 0;
  for (const s of sections) {
    if (s.title) subs++;
    rows += s.rows.length;
  }
  return {
    width: layout.width ?? DEFAULT_W,
    height:
      PAD * 2 +
      TITLE_H +
      subs * SUB_H +
      rows * (layout.rowHeight ?? ROW_H) +
      extras.reduce((sum, extra) => sum + extra.height, 0),
  };
}

/**
 * Where the shared legend button drops a box of this size on a board: INSET_X
 * from its left edge, INSET_BOTTOM above its bottom edge — beside what the map
 * draws, never centred over it.
 */
export function boardLegendAt(
  board: { xywh: string },
  size: { height: number }
): { x: number; y: number } {
  const bound = Bound.deserialize(board.xywh);
  return {
    x: bound.x + INSET_X,
    y: bound.y + bound.h - INSET_BOTTOM - size.height,
  };
}

/* ── The layout, walked by both drawers ───────────────────────────────── */

/**
 * The minimal shape write this module needs — deliberately without a `role`
 * parameter. That absence is the invariant: a legend is drawn ON the board it
 * describes and the scan detects by role, so a glyph carrying one would list
 * itself the next time a legend was generated and would be counted by every
 * validation rule.
 */
function shapeProps(
  x: number,
  y: number,
  w: number,
  h: number,
  opts: {
    shapeType?: 'rect' | 'ellipse' | 'diamond';
    fill: string;
    stroke?: string;
    strokeWidth?: number;
    radius?: number;
  }
): SerializedElementProps {
  const {
    shapeType = 'rect',
    fill,
    stroke = NO_STROKE,
    strokeWidth = 0,
    radius = 0,
  } = opts;
  return {
    type: 'shape',
    shapeType,
    filled: true,
    fillColor: fill,
    strokeColor: stroke,
    strokeWidth,
    shapeStyle: ShapeStyle.General,
    roughness: 0,
    radius,
    xywh: new Bound(x, y, w, h).serialize(),
  };
}

/** A left-aligned (or centred) line of text. No `role`, same reason as above. */
function textProps(
  x: number,
  y: number,
  w: number,
  text: string,
  fontSize: number,
  textAlign: 'left' | 'center' = 'center',
  bold = false
): SerializedElementProps {
  return {
    type: 'text',
    text,
    color: LABEL_COLOR,
    fontFamily: LABEL_FONT,
    fontSize,
    textAlign,
    fontWeight: bold ? FontWeight.SemiBold : FontWeight.Regular,
    xywh: new Bound(x, y, w, fontSize + 10).serialize(),
  };
}

/**
 * A swatch the FRAMEWORK described, MINUS any `role`, stripped here so the
 * invariant holds structurally whatever a table says.
 */
function swatchProps(props: Record<string, unknown>): SerializedElementProps {
  const { role: _role, ...neutral } = props;
  return neutral as SerializedElementProps;
}

/**
 * One step of the box, in drawing order: an element both drawers write as is,
 * a `custom` swatch the row draws itself in `box`, or the extra at `index`
 * drawn at (`x`, `y`) across `width`.
 */
export type LegendPiece =
  | { kind: 'element'; props: SerializedElementProps }
  | { kind: 'custom'; row: LegendRow; box: LegendBox }
  | { kind: 'extra'; index: number; x: number; y: number; width: number };

/**
 * The box at (`x`, `y`): a bordered container with a bold title and bold
 * section sub-titles, each row a swatch + label, then the extras below.
 * `addLegend` and {@link legendElements} are two writers of this one list.
 */
export function legendPieces(
  sections: readonly LegendSection[],
  opts: LegendLayout & { title: string },
  at: { x: number; y: number },
  extras: readonly { height: number }[] = []
): LegendPiece[] {
  const { x, y } = at;
  const { PAD, TITLE_H, SUB_H, SW } = LEGEND_METRICS;
  const ROW_H = opts.rowHeight ?? LEGEND_METRICS.ROW_H;
  /** The swatch COLUMN: as wide as the widest sample any row may draw. */
  const SWW = opts.swatchWidth ?? SW;
  const SWH = opts.swatchHeight ?? SW;
  const { width: W, height: H } = measureLegend(sections, opts, extras);
  const out: LegendPiece[] = [];
  const element = (props: SerializedElementProps) =>
    out.push({ kind: 'element', props });

  element(
    shapeProps(x, y, W, H, {
      fill: NOTATION_NEUTRALS.cardFill,
      stroke: NOTATION_NEUTRALS.legendBorder,
      strokeWidth: 1.5,
      radius: 8,
    })
  );
  let cy = y + PAD;
  element(textProps(x + PAD, cy, W - PAD * 2, opts.title, 18, 'left', true));
  cy += TITLE_H;
  for (const sec of sections) {
    if (sec.title) {
      element(textProps(x + PAD, cy, W - PAD * 2, sec.title, 14, 'left', true));
      cy += SUB_H;
    }
    for (const row of sec.rows) {
      const sx = x + PAD;
      const midY = cy + ROW_H / 2;
      if (row.swatch === 'dot') {
        element(
          shapeProps(sx, midY - SW / 2, SW, SW, {
            shapeType: 'ellipse',
            fill: row.color,
            stroke: NOTATION_NEUTRALS.ink,
            strokeWidth: 1,
          })
        );
      } else if (row.swatch === 'square') {
        element(
          shapeProps(sx, midY - SW / 2, SW, SW, {
            fill: row.color,
            stroke: NOTATION_NEUTRALS.ink,
            strokeWidth: 1,
            radius: 3,
          })
        );
        if (row.letter) element(textProps(sx, midY - 8, SW, row.letter, 11));
      } else if (row.swatch === 'glyph') {
        // The artefact itself, at swatch size. `size` wins when the framework
        // declares one — a gradation of sizes IS notation for Wardley, and
        // fitting every pastille to the same box would erase it; otherwise the
        // artefact's own aspect is fitted inside the box and centred, so a
        // portrait picture stays portrait.
        const aspect = row.aspect && row.aspect > 0 ? row.aspect : 1;
        const [gw, gh] = row.size ?? [
          Math.min(SWW, SWH * aspect),
          Math.min(SWW, SWH * aspect) / aspect,
        ];
        element(
          swatchProps({
            ...row.props,
            xywh: new Bound(
              sx + (SWW - gw) / 2,
              midY - gh / 2,
              gw,
              gh
            ).serialize(),
          })
        );
      } else if (row.swatch === 'edge') {
        // A real connector across the swatch column, so the endpoint the
        // notation puts on the line — a hollow diamond, a hollow triangle, a
        // stick head — is drawn by the connector renderer rather than guessed at.
        element(
          swatchProps({
            mode: ConnectorMode.Straight,
            stroke: row.color,
            strokeWidth: 1.5,
            frontEndpointStyle: PointStyle.None,
            rearEndpointStyle: PointStyle.None,
            ...row.props,
            type: 'connector',
            source: { position: [sx, midY] },
            target: { position: [sx + SWW, midY] },
          })
        );
      } else if (row.swatch === 'custom') {
        // A composite the framework draws itself, in the box we hand it.
        out.push({
          kind: 'custom',
          row,
          box: { x: sx, y: midY - SWH / 2, w: SWW, h: SWH },
        });
      } else if (row.dashed) {
        // Two 6-unit segments with a 4-unit gap: the same 16 units as a solid
        // bar, read as a dash.
        const seg = 6;
        element(
          shapeProps(sx, midY - 2, seg, 4, { fill: row.color, radius: 1 })
        );
        element(
          shapeProps(sx + SW - seg, midY - 2, seg, 4, {
            fill: row.color,
            radius: 1,
          })
        );
      } else {
        element(
          shapeProps(sx, midY - 2, SW, 4, { fill: row.color, radius: 1 })
        );
      }
      element(
        textProps(
          sx + SWW + 10,
          midY - LABEL_FONT_SIZE / 2,
          W - PAD * 2 - SWW - 10,
          row.label,
          13,
          'left'
        )
      );
      cy += ROW_H;
    }
  }
  extras.forEach((extra, index) => {
    out.push({ kind: 'extra', index, x, y: cy, width: W });
    cy += extra.height;
  });
  return out;
}

/**
 * Prefix every local id of a composite, and every reference to one, so two
 * composites built from the same builder do not share ids once in one list.
 */
function namespaced(
  elements: readonly SerializedElementProps[],
  prefix: string
): SerializedElementProps[] {
  const local = new Set(
    elements.map(el => el.id).filter((id): id is string => !!id)
  );
  const rename = (id: unknown) =>
    typeof id === 'string' && local.has(id) ? `${prefix}${id}` : id;
  const end = (value: unknown) =>
    value && typeof value === 'object' && 'id' in value
      ? { ...value, id: rename((value as { id: unknown }).id) }
      : value;
  return elements.map(el => {
    const next: SerializedElementProps = { ...el };
    if (el.id !== undefined) next.id = rename(el.id) as string;
    if ('source' in el) next['source'] = end(el['source']);
    if ('target' in el) next['target'] = end(el['target']);
    const children = el['children'];
    if (children && typeof children === 'object') {
      next['children'] = Object.fromEntries(
        Object.entries(children).map(([id, v]) => [rename(id) as string, v])
      );
    }
    return next;
  });
}

/**
 * The legend box for these sections at `at`, as elements: the container, the
 * texts and swatches, the extras, and LAST the group holding all of them,
 * carrying {@link LEGEND_ROLE} like the box the button draws. Nothing is
 * drawn: the result is the toolbox contract (`./toolbox.ts`), local `id`s the
 * group's `children` and a connector's ends name, for `surface.addElement` and
 * the interchange materializer.
 *
 * The group carries no title unless `groupTitle` is given: the numbered
 * "Group N" the editor writes counts the document's groups and asks the host's
 * catalogue, which only the caller can do.
 */
export function legendElements(
  sections: readonly LegendSection[],
  layout: LegendLayout & { title: string; groupTitle?: string },
  at: { x: number; y: number },
  extras: readonly LegendExtraElements[] = []
): SerializedElementProps[] {
  const out: SerializedElementProps[] = [];
  let n = 0;
  for (const piece of legendPieces(sections, layout, at, extras)) {
    const prefix = `legend:${n++}`;
    if (piece.kind === 'element') {
      out.push({ ...piece.props, id: prefix });
      continue;
    }
    const built =
      piece.kind === 'custom'
        ? (piece.row.elements?.(piece.box) ?? [])
        : (extras[piece.index]?.elements(piece.x, piece.y, piece.width) ?? []);
    // One composite is renamed as a whole, so its members' references to each
    // other (a market's links to its dots) follow them.
    const members = built.map((el, i) =>
      el.id === undefined ? { ...el, id: `${i}` } : el
    );
    out.push(...namespaced(members, `${prefix}:`));
  }
  const group: SerializedElementProps = {
    type: 'group',
    id: 'legend',
    children: Object.fromEntries(out.map(el => [el.id as string, true])),
    role: LEGEND_ROLE,
  };
  if (layout.groupTitle !== undefined) group['title'] = layout.groupTitle;
  out.push(group);
  return out;
}

/* ── The derivation: a framework's commands ARE its legend ─────────────── */

/** A legend entry whose `custom` row may carry its headless twin. */
export type LegendEntry = Omit<CommandLegendEntry, 'row'> & {
  row: CommandLegendRow & Pick<LegendRow, 'elements'>;
};

/** The part of a command descriptor the legend derivation reads. */
export interface LegendCommand {
  id: string;
  order?: number;
  labelKey?: string;
  labelFallback?: string;
  /**
   * The sub-title a row with no `section` of its own files under: the
   * command's catalogue category header (`com.labre.catalogue.category.<id>`
   * and its humanised id). Absent: an untitled bucket.
   */
  categorySection?: readonly [key: string, fallback: string];
  legend?: LegendEntry | readonly LegendEntry[];
}

export interface LegendSectionsOptions {
  /** Every vocabulary a row's role may come from, merged. */
  roles?: RoleDefs;
  /**
   * Whether `role` specialises `ancestor`. Defaults to walking `parent` in
   * {@link roles}, which is `roleIsA` without its warning; the editor passes
   * `roleIsA` itself.
   */
  isA?: (role: RoleId, ancestor: RoleId) => boolean;
  /** The host's catalogue; the English fallbacks when absent. */
  wording?: LegendWording;
}

/** The tag values each role carries, as {@link legendTagValueKey}s (ADR 0046). */
export type TagValuesByRole = ReadonlyMap<RoleId, ReadonlySet<string>>;

/** One tag value as a set key. A newline appears in no id. */
export const legendTagValueKey = (tagId: string, valueId: string) =>
  `${tagId}\n${valueId}`;

const MAX_ROLE_DEPTH = 32;

function parentWalk(roles: RoleDefs) {
  return (role: RoleId, ancestor: RoleId) => {
    let current: RoleId | undefined = role;
    for (
      let hops = 0;
      current !== undefined && hops <= MAX_ROLE_DEPTH;
      hops++
    ) {
      if (current === ancestor) return true;
      current = roles[current]?.parent;
    }
    return false;
  };
}

function entriesOf(command: LegendCommand): readonly LegendEntry[] {
  const { legend } = command;
  if (!legend) return [];
  return Array.isArray(legend) ? legend : [legend as LegendEntry];
}

/**
 * The legend of a board, derived from the commands of the framework that owns
 * it: every subscribed row whose role is present (directly or through a
 * specialisation, unless the entry asks for `exact`), in command order,
 * grouped under the section each declares — or under its command's category —
 * with empty sections dropped.
 *
 * The SUB-TITLES come out in the order the framework first declares them,
 * walking every command whether its row lights or not: a legend is a key to a
 * notation, so the same framework reads in the same order on every board, and
 * only the rows change. Rows are de-duplicated BY ROLE (and tag value), first
 * declaration winning.
 *
 * A row's label is, in the order of who owns the word: the entry's own
 * `labelWording`, the ROLE's wording, the COMMAND's wording; `labelPrefix` is
 * stitched back on after translation.
 *
 * When nothing is recognised the result is an EMPTY array, and the caller still
 * draws the box.
 */
export function legendSectionsFor(
  commands: readonly LegendCommand[],
  present: ReadonlySet<RoleId>,
  tagged: TagValuesByRole = new Map(),
  options: LegendSectionsOptions = {}
): LegendSection[] {
  const roles = options.roles ?? {};
  const isA = options.isA ?? parentWalk(roles);
  const wording = options.wording ?? englishWording;
  const ordered = commands
    .filter(command => command.legend)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const drafts: { key: string; title?: string; rows: LegendRow[] }[] = [];
  const seen = new Set<string>();
  const presentRoles = [...present];

  for (const command of ordered) {
    for (const entry of entriesOf(command)) {
      // The bucket is opened for EVERY declared row, lit or not, and emptied
      // ones are dropped at the end: the order of the sub-titles is a property
      // of the framework's declarations, not of what is on this board.
      const section = entry.section ?? command.categorySection;
      const key = section?.[0] ?? '';
      let draft = drafts.find(d => d.key === key);
      if (!draft) {
        draft = {
          key,
          title: section ? wording(section[0], section[1]) : undefined,
          rows: [],
        };
        drafts.push(draft);
      }

      const matches = (role: RoleId) =>
        entry.exact ? role === entry.role : isA(role, entry.role);
      const value = entry.tag ? legendTagValueKey(...entry.tag) : undefined;
      const lit = presentRoles.some(
        role =>
          matches(role) &&
          (value === undefined || tagged.get(role)?.has(value) === true)
      );
      const rowKey =
        value === undefined ? entry.role : `${entry.role}\n${value}`;
      if (!lit || seen.has(rowKey)) continue;
      seen.add(rowKey);

      const def = roles[entry.role];
      const text = entry.labelWording
        ? wording(...entry.labelWording)
        : def?.labelKey
          ? wording(def.labelKey, def.labelFallback ?? entry.role)
          : (def?.labelFallback ??
            (command.labelKey
              ? wording(command.labelKey, command.labelFallback ?? command.id)
              : (command.labelFallback ?? command.id)));
      draft.rows.push({
        ...entry.row,
        label: entry.labelPrefix ? `${entry.labelPrefix} — ${text}` : text,
      });
    }
  }

  return drafts
    .filter(draft => draft.rows.length > 0)
    .map(({ title, rows }) => ({ title, rows }));
}

/**
 * The roles and tag values of a board's elements as plain props — what a host
 * reading a stored document hands {@link legendSectionsFor}. Role-less
 * elements contribute nothing, and so does a legend group (it carries
 * {@link LEGEND_ROLE}, and the box describes the DRAWING, never itself).
 * `tags` is read as `surface.addElement` takes it, `{ [tagId]: valueIds }`.
 */
export function legendPresenceOf(
  elements: readonly { role?: unknown; tags?: unknown }[]
): { present: Set<RoleId>; tagged: Map<RoleId, Set<string>> } {
  const present = new Set<RoleId>();
  const tagged = new Map<RoleId, Set<string>>();
  for (const el of elements) {
    const role = el.role;
    if (typeof role !== 'string' || role === LEGEND_ROLE) continue;
    present.add(role);
    if (!el.tags || typeof el.tags !== 'object') continue;
    for (const [tagId, values] of Object.entries(el.tags)) {
      if (!Array.isArray(values)) continue;
      let keys = tagged.get(role);
      if (!keys) tagged.set(role, (keys = new Set()));
      for (const valueId of values) {
        if (typeof valueId === 'string') {
          keys.add(legendTagValueKey(tagId, valueId));
        }
      }
    }
  }
  return { present, tagged };
}
