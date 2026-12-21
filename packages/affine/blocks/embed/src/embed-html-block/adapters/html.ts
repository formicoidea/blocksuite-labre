import { EmbedHtmlBlockSchema, miniAppTitle } from '@labre/affine-model';
import {
  BlockHtmlAdapterExtension,
  BlockMarkdownAdapterExtension,
  type BlockHtmlAdapterMatcher,
} from '@labre/affine-shared/adapters';

import { MINI_APP_NAME } from '../../translations.js';
import { createEmbedBlockMarkdownAdapterMatcher } from '../../common/adapters/markdown.js';

function cardText({ miniApp, caption }: Record<string, unknown>) {
  const title =
    miniApp === undefined
      ? undefined
      : (miniAppTitle(miniApp) ?? MINI_APP_NAME[1]);
  return [title, typeof caption === 'string' ? caption : '']
    .filter(Boolean)
    .join(' — ');
}

/**
 * Prints the title and caption and nothing of the stored `html`, which is foreign markup:
 * never an iframe, never a raw node. The block stores no URL, so there is
 * nothing to link to.
 */
export const embedHtmlBlockHtmlAdapterMatcher: BlockHtmlAdapterMatcher = {
  flavour: EmbedHtmlBlockSchema.model.flavour,
  toMatch: () => false,
  fromMatch: o => o.node.flavour === EmbedHtmlBlockSchema.model.flavour,
  toBlockSnapshot: {},
  fromBlockSnapshot: {
    enter: (o, context) => {
      const caption = cardText(o.node.props);
      context.walkerContext
        .openNode(
          {
            type: 'element',
            tagName: 'div',
            properties: { className: ['affine-embed-html'] },
            children: caption ? [{ type: 'text', value: caption }] : [],
          },
          'children'
        )
        .closeNode();
    },
  },
};

export const EmbedHtmlBlockHtmlAdapterExtension = BlockHtmlAdapterExtension(
  embedHtmlBlockHtmlAdapterMatcher
);

export const EmbedHtmlBlockMarkdownAdapterExtension =
  BlockMarkdownAdapterExtension(
    createEmbedBlockMarkdownAdapterMatcher(EmbedHtmlBlockSchema.model.flavour, {
      fromBlockSnapshot: {
        enter: (o, { walkerContext }) => {
          if (o.node.props.miniApp === undefined) return;
          walkerContext
            .openNode({ type: 'paragraph', children: [] }, 'children')
            .openNode(
              { type: 'text', value: cardText(o.node.props) },
              'children'
            )
            .closeNode()
            .closeNode();
        },
      },
    })
  );
