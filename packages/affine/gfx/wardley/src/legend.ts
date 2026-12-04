import type {
  LegendExtraElements,
  SerializedElementProps,
} from '@labre/affine-block-surface/interchange';
import type { WardleyBackgroundElementModel } from '@labre/affine-model';
import { translateKey } from '@labre/affine-shared/services';
import {
  GfxControllerIdentifier,
  GfxPrimitiveElementModel,
  setElementTag,
} from '@labre/std/gfx';
import type {
  BlockStdScope,
  CommandLegendBox,
  CommandLegendEntry,
  CommandLegendExtra,
  CommandLegendRow,
  CommandLegendSurface,
} from '@labre/std';

import {
  methodSwatchProps,
  WARDLEY_LEGEND_LAYOUT,
  WARDLEY_LEGEND_SWATCHES,
  WARDLEY_LEGEND_TITLE,
  type WardleyLegendRole,
  wardleyLegendExtras,
  wardleyLegendSwatchEntries,
  type WardleyLegendSwatch,
} from './legend-elements.js';
import { WARDLEY_METHOD_TAG_ID } from './natures.js';

export {
  PORTER_PANEL,
  porterPanelLayout,
  WARDLEY_LEGEND_DESC_WORDINGS,
  WARDLEY_LEGEND_GRADIENT_WORDINGS,
  WARDLEY_LEGEND_PORTER_TITLE,
  WARDLEY_LEGEND_PORTER_WORDINGS,
  WARDLEY_LEGEND_TITLE,
  WARDLEY_LEGEND_WORDINGS,
  type WardleyLegendRole,
} from './legend-elements.js';

/**
 * The editor's half of the Wardley legend: every swatch, row and extra of
 * `legend-elements.ts` turned into the `draw` the platform's legend button runs
 * (`@labre/affine-block-surface`'s `legend.ts`).
 *
 * The scan, the box and the placement live in the platform; a row is
 * SUBSCRIBED by the command that draws the artefact (`CommandDescriptor.legend`,
 * see `commands.ts`). What a row LOOKS like and SAYS is data in
 * `legend-elements.ts`, which a host with no editor builds the same box from
 * (`wardleyLegendElements`); this file only adds the elements to a surface.
 */

/**
 * Add a composite's elements in order, minting real ids and re-pointing the
 * connectors that name a member by its local id (the market's triangle).
 */
function addAll(
  surface: CommandLegendSurface,
  elements: readonly SerializedElementProps[]
): string[] {
  const minted = new Map<string, string>();
  const end = (value: unknown) => {
    if (!value || typeof value !== 'object' || !('id' in value)) return value;
    const id = minted.get(String(value.id));
    return id === undefined ? value : { ...value, id };
  };
  return elements.map(({ id: local, ...props }) => {
    const id = surface.addElement({
      ...props,
      ...('source' in props ? { source: end(props['source']) } : {}),
      ...('target' in props ? { target: end(props['target']) } : {}),
    });
    if (typeof local === 'string') minted.set(local, id);
    return id;
  });
}

/** A swatch with the `draw` its headless `elements` describe. */
function drawn(swatch: WardleyLegendSwatch): CommandLegendRow {
  const { elements } = swatch;
  if (!elements) return swatch;
  return { ...swatch, draw: (surface, box) => addAll(surface, elements(box)) };
}

/**
 * A method's swatch, drawn and then TAGGED on the created model (ADR 0046), so
 * it is painted by the ring painter the map's nodes go through and the tag
 * write follows the document's own rules (`setElementTag` refuses a read-only
 * store).
 */
function drawMethodSwatch(
  valueId: string
): NonNullable<CommandLegendRow['draw']> {
  return (surface, box, std) => {
    const { id: _local, ...props } = methodSwatchProps(box);
    const id = surface.addElement(props);
    const swatch = std.get(GfxControllerIdentifier).surface?.getElementById(id);
    if (swatch instanceof GfxPrimitiveElementModel) {
      setElementTag(swatch, WARDLEY_METHOD_TAG_ID, [valueId]);
    }
    return [id];
  };
}

/**
 * The swatch each of the thirteen rows is pictured by, keyed by the ROLE it
 * stands for, as the editor draws it.
 */
export const WARDLEY_LEGEND_ROWS = Object.fromEntries(
  Object.entries(WARDLEY_LEGEND_SWATCHES).map(([role, swatch]) => [
    role,
    drawn(swatch),
  ])
) as Record<WardleyLegendRole, CommandLegendRow>;

/**
 * The legend line one command subscribes — the swatch of the role it stamps,
 * and the sentence that explains it; for the method command, also one row per
 * method value the map uses. Its sub-title comes from the command's own
 * catalogue category (Nodes, Connectors, Areas).
 */
export function wardleyLegendEntries(
  role: WardleyLegendRole
): CommandLegendEntry | CommandLegendEntry[] {
  const entries = wardleyLegendSwatchEntries(role).map(
    (entry): CommandLegendEntry => ({
      ...entry,
      row: entry.tag
        ? { ...entry.row, draw: drawMethodSwatch(entry.tag[1]) }
        : drawn(entry.row),
    })
  );
  return entries.length === 1 && entries[0] ? entries[0] : entries;
}

export function wardleyLegendEntry(
  role: WardleyLegendRole
): CommandLegendEntry {
  const [entry] = wardleyLegendSwatchEntries(role);
  if (!entry) throw new Error(`No legend entry for ${role}`);
  return { ...entry, row: drawn(entry.row) };
}

/** An extra's headless `elements`, drawn with the host's catalogue. */
function drawnExtra(extra: LegendExtraElements): CommandLegendExtra {
  return {
    height: extra.height,
    draw: (surface, _std, x, y, width) =>
      addAll(surface, extra.elements(x, y, width)),
  };
}

const wordingOf =
  (std: BlockStdScope) =>
  (key: string, fallback: string): string =>
    translateKey(std, key, fallback);

/**
 * How a Wardley map's legend box is laid out, and the two blocks it adds under
 * the rows. Declared on the FIRST background command (`commands.ts`), which is
 * the sheet the legend is drawn on.
 */
export const WARDLEY_LEGEND_BOX: CommandLegendBox = {
  titleWording: WARDLEY_LEGEND_TITLE,
  ...WARDLEY_LEGEND_LAYOUT,
  extras: ({ std, board, present }) =>
    // The variant is a fact about the BOARD, which the platform hands over
    // untyped — it knows a board has a box and nothing else about one.
    wardleyLegendExtras(
      (board as WardleyBackgroundElementModel).variant,
      present,
      wordingOf(std)
    ).map(drawnExtra),
};
