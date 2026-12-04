import { EmbedSyncedDocBlockSchema } from '@labre/affine-model';
import {
  BlockMarkdownAdapterExtension,
  type BlockMarkdownAdapterMatcher,
} from '@labre/affine-shared/adapters';

import { embedLinkedDocBlockMarkdownAdapterMatcher } from '../../embed-linked-doc-block/adapters/markdown.js';

export const embedSyncedDocBlockMarkdownAdapterMatcher: BlockMarkdownAdapterMatcher =
  {
    flavour: EmbedSyncedDocBlockSchema.model.flavour,
    toMatch: () => false,
    fromMatch: o => o.node.flavour === EmbedSyncedDocBlockSchema.model.flavour,
    toBlockSnapshot: {},
    fromBlockSnapshot: {
      enter: async (o, context) => {
        const { configs, walker, walkerContext, job } = context;
        const type = configs.get('embedSyncedDocExportType');

        // this context is used for nested sync block
        if (
          walkerContext.getGlobalContext('embed-synced-doc-counter') ===
          undefined
        ) {
          walkerContext.setGlobalContext('embed-synced-doc-counter', 0);
        }
        let counter = walkerContext.getGlobalContext(
          'embed-synced-doc-counter'
        ) as number;
        walkerContext.setGlobalContext('embed-synced-doc-counter', ++counter);

        // Without the 'content' export, or when the page it shows is not
        // loaded beside this one (a headless store), the block is written
        // exactly as a linked doc card: a link under `docLinkBaseUrl`. It used
        // to write nothing, and the synced page vanished from the export.
        const syncedDoc =
          type === 'content'
            ? job.docCRUD.get(o.node.props.pageId as string)
            : null;
        if (!syncedDoc) {
          await embedLinkedDocBlockMarkdownAdapterMatcher.fromBlockSnapshot.enter?.(
            o,
            context
          );
          return;
        }

        if (counter === 1) {
          const syncedSnapshot = job.docToSnapshot(syncedDoc);
          if (syncedSnapshot) {
            await walker.walkONode(syncedSnapshot.blocks);
          }
        } else {
          // TODO(@L-Sun) may be use the nested content
          walkerContext
            .openNode({
              type: 'paragraph',
              children: [{ type: 'text', value: syncedDoc.meta?.title ?? '' }],
            })
            .closeNode();
        }
      },
      leave: (_, context) => {
        const { walkerContext } = context;
        const counter = walkerContext.getGlobalContext(
          'embed-synced-doc-counter'
        ) as number;
        walkerContext.setGlobalContext('embed-synced-doc-counter', counter - 1);
      },
    },
  };

export const EmbedSyncedDocMarkdownAdapterExtension =
  BlockMarkdownAdapterExtension(embedSyncedDocBlockMarkdownAdapterMatcher);
