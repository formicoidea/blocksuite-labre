import {
  BOARD_LEGEND_TITLE,
  GROUP_SEED_NAME,
  translateKey,
} from '@labre/affine-shared/services';
import { Bound } from '@labre/global/gfx';
import {
  CATALOGUE_CATEGORY_KEY_PREFIX,
  getRegisteredCommands,
  humanizeCategory,
  type BlockStdScope,
  type CommandLegendBox,
  type CommandLegendEntry,
  type CommandLegendExtra,
  type CommandOwner,
} from '@labre/std';
import {
  GfxControllerIdentifier,
  readElementTags,
  roleIsA,
  RoleVocabularyIdentifier,
  type GfxController,
  type GfxPrimitiveElementModel,
  type RoleDefs,
  type RoleId,
} from '@labre/std/gfx';

import { EdgelessCRUDIdentifier } from './crud-extension.js';
import {
  boardLegendAt,
  type LegendCommand,
  type LegendLayout,
  legendPieces,
  type LegendSection,
  legendSectionsFor,
  legendTagValueKey,
  measureLegend,
  type TagValuesByRole,
} from './legend-elements.js';
import { LEGEND_ROLE } from './legend-role.js';

/**
 * The legend PLATFORM: one engine, one box, for every framework that documents
 * itself.
 *
 * Two things it deliberately does not do, and they are the whole design:
 *
 * - **detection is by ROLE, never by `instanceof` or by fill colour.** A role is
 *   the semantic identity of an artefact (`framework/std`'s `role.ts`); a shape
 *   type is not, and a colour is a restyle away from lying. Reading roles also
 *   means a legend and a validation rule agree on what is on the board, because
 *   they read the same field;
 * - **a framework writes no legend code.** {@link legendFromCommands} derives
 *   the whole thing from the commands it already declares — their order, their
 *   category, the role each stamps and the swatch each subscribes
 *   (`CommandDescriptor.legend`). Scanning the perimeter, resolving
 *   specialisations, dropping empty sections, placing and grouping the box all
 *   happen here, once.
 *
 * It lives in the surface block rather than with any framework bundle for the
 * reason `validation.ts` next door does: BPMN and Wardley must not take a
 * dependency on a DDD bundle to draw their own legend.
 *
 * See `docs/adr/0026`.
 */

type Surface = NonNullable<GfxController['surface']>;

/* ── The box, drawn ────────────────────────────────────────────────────── */

export {
  boardLegendAt,
  type LegendBox,
  type LegendCommand,
  type LegendEntry,
  legendElements,
  type LegendExtraElements,
  type LegendLayout,
  type LegendRow,
  type LegendSection,
  legendSectionsFor,
  type LegendWording,
  measureLegend,
  type TagValuesByRole,
} from './legend-elements.js';
export { LABEL_COLOR, LABEL_FONT, LABEL_FONT_SIZE } from './legend-label.js';

/** A block of the box that is not a row. See {@link CommandLegendBox.extras}. */
export type LegendExtra = CommandLegendExtra;

export { LEGEND_ROLE };

/**
 * Group the box's elements under one titled group, without
 * `@labre/affine-gfx-group`'s `createGroupCommand`: that package depends on
 * THIS one, so importing it would close a cycle. The twelve lines below are
 * that command's whole body, run against the same `EdgelessCRUDIdentifier` it
 * uses, so a legend group is what the gesture says a group is — plus the one
 * thing a plain group is not, {@link LEGEND_ROLE}.
 */
function groupLegendElements(std: BlockStdScope, ids: string[]): string {
  const gfx = std.get(GfxControllerIdentifier);
  const crud = std.get(EdgelessCRUDIdentifier);
  const groups = gfx.layer.canvasElements.filter(el => el.type === 'group');
  const groupId = crud.addElement('group', {
    children: Object.fromEntries(ids.map(id => [id, true])),
    // Translated HERE and once: the title is document content the moment it
    // lands (ADR 0023), so the host's catalogue is asked at placement and never
    // again — a renamed group keeps its name.
    title: translateKey(std, ...GROUP_SEED_NAME, { n: groups.length + 1 }),
    role: LEGEND_ROLE,
  });
  return groupId || ids[0];
}

/**
 * A boxed legend: a bordered container with a bold title and bold section
 * sub-titles, each row a swatch + label, then whatever `extras` add below.
 * Returns the grouped id.
 */
export function addLegend(
  surface: Surface,
  std: BlockStdScope,
  x: number,
  y: number,
  opts: {
    title: string;
    sections: LegendSection[];
    extras?: readonly LegendExtra[];
  } & LegendLayout
): string {
  const extras = opts.extras ?? [];
  const ids: string[] = [];
  // The layout is the headless one (`legend-elements.ts`): this is one of its
  // two writers, the surface; `legendElements` is the other.
  for (const piece of legendPieces(opts.sections, opts, { x, y }, extras)) {
    if (piece.kind === 'element') {
      ids.push(
        surface.addElement(
          piece.props as Parameters<Surface['addElement']>[0] & {
            type: string;
          }
        )
      );
    } else if (piece.kind === 'custom') {
      // A composite the framework draws itself, in the box we hand it. The
      // ids come back so the whole thing joins the group like any other row.
      if (piece.row.draw) ids.push(...piece.row.draw(surface, piece.box, std));
    } else {
      const extra = extras[piece.index];
      if (extra) {
        ids.push(...extra.draw(surface, std, piece.x, piece.y, piece.width));
      }
    }
  }
  return groupLegendElements(std, ids);
}

/* ── The scan ──────────────────────────────────────────────────────────── */

/**
 * Every role carried by an element inside `bound`.
 *
 * Neutral elements (no role) contribute nothing, which is the whole
 * compatibility promise: a board drawn before the vocabularies existed produces
 * an empty set and therefore a legend with no rows, exactly like an empty board.
 * It is also why a legend never lists itself: nothing it draws carries a role.
 */
export function rolesInBound(gfx: GfxController, bound: Bound): Set<RoleId> {
  return rolesOf(gfx.getElementsByBound(bound, { type: 'canvas' }));
}

/** {@link rolesInBound} over a perimeter already scanned. */
function rolesOf(elements: readonly GfxPrimitiveElementModel[]): Set<RoleId> {
  const present = new Set<RoleId>();
  for (const el of elements) {
    if (el.role !== undefined) present.add(el.role);
  }
  return present;
}

/**
 * The tag values each role carries inside a scanned perimeter (see
 * {@link TagValuesByRole}): what lights a row declared with
 * {@link CommandLegendEntry.tag} (ADR 0046). Role-less elements contribute
 * nothing, for the reason {@link rolesInBound} gives, which is also what keeps
 * a legend's own swatches out of the next legend.
 */
export function tagValuesOf(
  elements: readonly GfxPrimitiveElementModel[]
): Map<RoleId, Set<string>> {
  const out = new Map<RoleId, Set<string>>();
  for (const el of elements) {
    if (el.role === undefined) continue;
    for (const [tagId, values] of Object.entries(readElementTags(el))) {
      let keys = out.get(el.role);
      if (!keys) out.set(el.role, (keys = new Set()));
      for (const valueId of values) keys.add(legendTagValueKey(tagId, valueId));
    }
  }
  return out;
}

/**
 * The legends ALREADY drawn on this board — what turns the button's second
 * press into "regenerate" rather than a second stacked box (issue #391).
 *
 * The scan already sees them: a generated legend's wrapper carries
 * {@link LEGEND_ROLE}, so recognising one costs a filter over the elements the
 * perimeter pass returned, and nothing in the document format changes.
 *
 * CONTAINMENT rather than intersection, which is what `getElementsByBound`
 * answers with: two boards drawn edge to edge each overlap the other's corner,
 * and the press on one would eat the other's box. A legend is inset well inside
 * the board it documents, so asking for the whole box costs nothing here and
 * keeps the neighbour's.
 *
 * Two boxes it deliberately does not find: one the author dragged off the board
 * (it is no longer this board's legend, and a fresh one is drawn), and one
 * generated before {@link LEGEND_ROLE} shipped in 0.42 — that box carries no
 * role, so the old stacking survives on those documents. Nothing is backfilled,
 * as ever (ADR 0026).
 */
function legendsOn(
  elements: readonly GfxPrimitiveElementModel[],
  bound: Bound
): GfxPrimitiveElementModel[] {
  return elements.filter(
    el =>
      el.type === 'group' &&
      el.role === LEGEND_ROLE &&
      bound.contains(el.elementBound)
  );
}

/** Every registered vocabulary, merged — a role id is namespaced, so it is flat. */
function vocabularyOf(std: BlockStdScope): RoleDefs {
  const merged: RoleDefs = {};
  for (const defs of std.provider.getAll(RoleVocabularyIdentifier).values()) {
    Object.assign(merged, defs);
  }
  return merged;
}

/* ── The derivation: a framework's commands ARE its legend ─────────────── */

/**
 * The legend of a board, derived from the commands of the framework that owns
 * it — {@link legendSectionsFor} over the registered commands of `owner`, with
 * the host's catalogue, the merged role vocabularies and `roleIsA`. The rules
 * (order, sections, de-duplication, labels) are documented there, once, for
 * this editor and for a host with no editor.
 */
export function legendFromCommands(
  std: BlockStdScope,
  owner: CommandOwner,
  present: ReadonlySet<RoleId>,
  tagged: TagValuesByRole = new Map()
): LegendSection[] {
  const roles = vocabularyOf(std);
  const commands: LegendCommand[] = getRegisteredCommands(std)
    .filter(command => command.owner === owner && command.legend)
    .map(command => ({
      id: command.id,
      order: command.order,
      labelKey: command.labelKey,
      labelFallback: command.labelFallback,
      // The same word the artefact panel puts above the same group of
      // commands, and therefore no new i18n key.
      categorySection: command.category
        ? ([
            `${CATALOGUE_CATEGORY_KEY_PREFIX}${command.category}`,
            humanizeCategory(command.category),
          ] as const)
        : undefined,
      legend: command.legend,
    }));
  return legendSectionsFor(commands, present, tagged, {
    roles,
    isA: (role, ancestor) => roleIsA(role, ancestor, roles),
    wording: (key, fallback) => translateKey(std, key, fallback),
  });
}

/** The `legendBox` of the framework's BOARD command, if it declares one. */
function boardLegendBox(
  std: BlockStdScope,
  owner: CommandOwner
): CommandLegendBox | undefined {
  return getRegisteredCommands(std).find(
    command => command.owner === owner && command.legendBox
  )?.legendBox;
}

/**
 * Build the legend of what is drawn inside `board` and drop it bottom-left of
 * it, grouped and selected. THE gesture the shared toolbar button runs.
 *
 * REPLACES the board's own legend if it already has one, rather than stacking a
 * second box on the first (issue #391): the placement is derived from the board
 * alone, so every press landed at the same pixel and the copies were invisible
 * — one box to the eye, N groups and N × ~15 elements in the document. The
 * second press is therefore a REFRESH, which is what a user who has just added
 * three artefacts is asking for; the cost is that hand retouching of the box is
 * lost, and one undo brings it back (see {@link legendsOn} and ADR 0026).
 *
 * Returns the group id, or `undefined` when there is no surface to draw on.
 */
export function createBoardLegend(
  std: BlockStdScope,
  board: { xywh: string },
  owner: CommandOwner
): string | undefined {
  const gfx = std.get(GfxControllerIdentifier);
  const surface = gfx.surface;
  // The button already refuses on a readonly document; said again here because
  // this gesture now DELETES before it draws, and a refused delete followed by
  // a throwing draw is the one order that could lose a box.
  if (!surface || std.store.readonly) return undefined;

  const bound = Bound.deserialize(board.xywh);
  const inside = gfx.getElementsByBound(bound, { type: 'canvas' });
  const previous = legendsOn(inside, bound);
  // The box about to be drawn describes the DRAWING, never the box it replaces:
  // the outgoing wrapper is dropped from the scan so `core:legend` is not among
  // the roles the rows are derived from. Its glyphs carry no role at all.
  const outgoing = new Set<GfxPrimitiveElementModel>(previous);
  const scanned = inside.filter(el => !outgoing.has(el));
  const present = rolesOf(scanned);
  const sections = legendFromCommands(
    std,
    owner,
    present,
    tagValuesOf(scanned)
  );
  const box = boardLegendBox(std, owner);
  const layout: LegendLayout = {
    width: box?.width,
    rowHeight: box?.rowHeight,
    swatchWidth: box?.swatchWidth,
    swatchHeight: box?.swatchHeight,
  };
  // Resolved ONCE, in front of the drawing: an extra states its height as a
  // value, so the box can be measured before it is placed.
  const extras = box?.extras?.({ std, board, present }) ?? [];
  const title = translateKey(std, ...(box?.titleWording ?? BOARD_LEGEND_TITLE));
  const { height } = measureLegend(sections, layout, extras);

  // ONE checkpoint, in front of BOTH halves of the replacement: a single
  // Ctrl+Z after a regenerate puts the previous box back whole, rather than
  // leaving the board with no legend at all.
  std.store.captureSync();
  if (previous.length > 0) {
    const crud = std.get(EdgelessCRUDIdentifier);
    // Cascades into the group's children (`crud-extension.ts`), so one call
    // per legend takes the whole box away.
    for (const legend of previous) crud.removeElement(legend.id);
  }
  const at = boardLegendAt(board, { height });
  const id = addLegend(surface, std, at.x, at.y, {
    title,
    sections,
    extras,
    ...layout,
  });
  gfx.selection.set({ elements: [id], editing: false });
  return id;
}
