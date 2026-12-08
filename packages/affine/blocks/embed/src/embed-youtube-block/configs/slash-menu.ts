import { DefaultTool } from '@labre/affine-block-surface';
import { toggleEmbedCardCreateModal } from '@labre/affine-components/embed-card-modal';
import type { SlashMenuConfig } from '@labre/affine-widget-slash-menu';
import { YoutubeDuotoneIcon } from '@blocksuite/icons/lit';
import { GfxControllerIdentifier } from '@labre/std/gfx';

import {
  EMBED_YOUTUBE_SLASH_CAPTION,
  EMBED_YOUTUBE_SLASH_DESCRIPTION,
  EMBED_YOUTUBE_SLASH_NAME,
} from '../../translations';
import { YoutubeVideoTooltip } from './tooltips';

export const embedYoutubeSlashMenuConfig: SlashMenuConfig = {
  items: [
    {
      name: 'YouTube',
      nameWording: EMBED_YOUTUBE_SLASH_NAME,
      description: 'Embed a YouTube video.',
      descriptionWording: EMBED_YOUTUBE_SLASH_DESCRIPTION,
      icon: YoutubeDuotoneIcon(),
      tooltip: {
        figure: YoutubeVideoTooltip,
        caption: 'YouTube Video',
        captionWording: EMBED_YOUTUBE_SLASH_CAPTION,
      },
      group: '4_Content & Media@6',
      when: ({ model }) =>
        model.store.schema.flavourSchemaMap.has('affine:embed-youtube'),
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
            'YouTube',
            'The added YouTube video link will be displayed as an embed view.',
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
