import { FlagPanelIcon } from '@blocksuite/icons/lit';
import {
  ActionPlacement,
  FEATURED_FEATURE,
  FeaturedProvider,
  featuredTargetOf,
  featureSelection,
  ToolbarModuleExtension,
  type ToolbarModuleConfig,
  toolbarModuleKey,
} from '@labre/affine-shared/services';
import {
  type AnyCommandDescriptor,
  BlockFlavourIdentifier,
  type BlockStdScope,
  type CommandDescriptor,
} from '@labre/std';
import type { ExtensionType } from '@labre/store';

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
  run: std => {
    // `runCommand` consults neither `availability` nor `when`: the palette
    // reaches `run` directly, and `featureSelection` re-checks everything.
    featureSelection(std);
  },
};

export const featuredCommands: AnyCommandDescriptor[] = [featureCommand];

export const FEATURE_ACTION_ID = 'g.featured-feature';

/**
 * "Feature in workspace" in the "more" menu of a selection's toolbar: selected
 * blocks, a text selection, one canvas frame (lot C1). Shown only with the
 * seam, on a writable document, when the row speaks for a passage.
 */
export const featureToolbarConfig = {
  when: ctx => canFeature(ctx.std),
  actions: [
    {
      id: FEATURE_ACTION_ID,
      placement: ActionPlacement.More,
      icon: FlagPanelIcon(),
      labelWording: FEATURED_FEATURE,
      tooltipWording: FEATURED_FEATURE,
      run: ctx => {
        featureSelection(ctx.std);
      },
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
