import { DefaultTool } from '@labre/affine-block-surface';
import { toggleEmbedCardCreateModal } from '@labre/affine-components/embed-card-modal';
import type { SlashMenuConfig } from '@labre/affine-widget-slash-menu';
import { LoomLogoDuotoneIcon } from '@blocksuite/icons/lit';
import { GfxControllerIdentifier } from '@labre/std/gfx';

import {
  EMBED_LOOM_SLASH_CAPTION,
  EMBED_LOOM_SLASH_DESCRIPTION,
  EMBED_LOOM_SLASH_NAME,
} from '../../translations';
import { LoomTooltip } from './tooltips';

export const embedLoomSlashMenuConfig: SlashMenuConfig = {
  items: [
    {
      name: 'Loom',
      nameWording: EMBED_LOOM_SLASH_NAME,
      icon: LoomLogoDuotoneIcon(),
      description: 'Embed a Loom video.',
      descriptionWording: EMBED_LOOM_SLASH_DESCRIPTION,
      tooltip: {
        figure: LoomTooltip,
        caption: 'Loom',
        captionWording: EMBED_LOOM_SLASH_CAPTION,
      },
      group: '4_Content & Media@9',
      when: ({ model }) =>
        model.store.schema.flavourSchemaMap.has('affine:embed-loom'),
      action: ({ std, model }) => {
        (async () => {
          const { host } = std;
          const parentModel = host.store.getParent(model);
          if (!parentModel) {
            return;
          }
          const index = parentModel.children.indexOf(model) + 1;
          await toggleEmbedCardCreateModal(
            host,
            'Loom',
            'The added Loom video link will be displayed as an embed view.',
            { mode: 'page', parentModel, index },
            ({ mode }) => {
              if (mode === 'edgeless') {
                const gfx = std.get(GfxControllerIdentifier);
                gfx.tool.setTool(DefaultTool);
              }
            }
          );
          // The modal is async: the document may be closed by now.
          if (!std.store.disposed && model.text?.length === 0) {
            std.store.deleteBlock(model);
          }
        })().catch(console.error);
      },
    },
  ],
};
