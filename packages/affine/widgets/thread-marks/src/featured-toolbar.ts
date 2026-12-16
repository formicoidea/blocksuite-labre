import { DoneIcon, FlagPanelIcon } from '@blocksuite/icons/lit';
import {
  ActionPlacement,
  FEATURED_FEATURE,
  FEATURED_UNFEATURE,
  FeaturedProvider,
  featuredTargetOf,
  featureSelection,
  removableFeaturedEntryOfSelection,
  type ToolbarContext,
  ToolbarModuleExtension,
  type ToolbarModuleConfig,
  toolbarModuleKey,
  translateKey,
} from '@labre/affine-shared/services';
import {
  type AnyCommandDescriptor,
  BlockFlavourIdentifier,
  type BlockStdScope,
  type CommandDescriptor,
} from '@labre/std';
import type { ExtensionType } from '@labre/store';
import { html, nothing } from 'lit';

/** The seam is there, the document writable, the selection a passage. */
export function canFeature(std: BlockStdScope): boolean {
  return (
    Boolean(std.getOptional(FeaturedProvider)) &&
    !std.store.readonly &&
    featuredTargetOf(std) !== null
  );
}

export const FEATURE_COMMAND_ID = 'featured.feature';

/**
 * "Feature in workspace" from the keyboard and the palette (lot C1), the same
 * gesture as the toolbar entry. `Mod-Alt-f` beside `doc.copyLink`'s
 * `Mod-Alt-l`: free in the keymap, and neither the browser's nor an
 * AZERTY AltGr character. Rebindable like every command.
 */
export const featureCommand: CommandDescriptor = {
  id: FEATURE_COMMAND_ID,
  owner: 'core',
  kind: 'action',
  labelKey: FEATURED_FEATURE[0],
  labelFallback: FEATURED_FEATURE[1],
  keywords: ['feature', 'highlight', 'spotlight', 'workspace', 'flag'],
  surfaces: ['palette'],
  scope: 'global',
  defaultKeys: { mac: ['Mod-Alt-f'], other: ['Mod-Alt-f'] },
  availability: 'editable',
  when: canFeature,
  // On when exactly this target is featured and the reader may remove it:
  // the same gesture then removes it, for everyone (`featureSelection`).
  checked: std => removableFeaturedEntryOfSelection(std) !== null,
  run: std => {
    // `runCommand` consults neither `availability` nor `when`: the palette
    // reaches `run` directly, and `featureSelection` re-checks everything.
    featureSelection(std);
  },
};

export const featuredCommands: AnyCommandDescriptor[] = [featureCommand];

export const FEATURE_ACTION_ID = 'g.featured-feature';

/**
 * The menu row, drawn here rather than by the toolbar widget: its generic
 * menu row passes `active` to `editor-menu-action`, which draws nothing for
 * it. A row in force is a toggle option as the tag rows are (`data-option`,
 * tick, primary colour), `data-toggle` so the click that removes is not
 * swallowed, and its name says what the click does: no `aria-pressed`, whose
 * name must not change with the state.
 */
function renderFeatureMenuRow(ctx: ToolbarContext) {
  const on = removableFeaturedEntryOfSelection(ctx.std) !== null;
  const label = translateKey(
    ctx.std,
    ...(on ? FEATURED_UNFEATURE : FEATURED_FEATURE)
  );
  return html`<editor-menu-action
    data-testid="featured-feature"
    data-toolbar-action-id=${FEATURE_ACTION_ID}
    data-option
    data-toggle
    data-selected=${on ? 'true' : nothing}
    aria-label=${label}
    @click=${() => featureSelection(ctx.std)}
  >
    ${FlagPanelIcon()}
    <span class="label" style="flex: 1">${label}</span>
    ${on ? DoneIcon() : nothing}
  </editor-menu-action>`;
}

/**
 * "Feature in workspace" in the "more" menu of a selection's toolbar: selected
 * blocks, a text selection, one canvas frame (lot C1); "Stop featuring" and
 * checked when that exact target is featured and the reader may remove it.
 * Shown only with the seam, on a writable document, when the row speaks for a
 * passage.
 */
export const featureToolbarConfig = {
  when: ctx => canFeature(ctx.std),
  actions: [
    {
      id: FEATURE_ACTION_ID,
      placement: ActionPlacement.More,
      content: renderFeatureMenuRow,
    },
  ],
} as const satisfies ToolbarModuleConfig;

/** The two wildcard rows, as "Discuss" registers them (see `toolbar.ts`). */
export const featureToolbarExtensions: ExtensionType[] = [
  ToolbarModuleExtension({
    id: BlockFlavourIdentifier(toolbarModuleKey('affine:*', 'featured')),
    config: featureToolbarConfig,
  }),
  ToolbarModuleExtension({
    id: BlockFlavourIdentifier(
      toolbarModuleKey('affine:surface:*', 'featured')
    ),
    config: featureToolbarConfig,
  }),
];
