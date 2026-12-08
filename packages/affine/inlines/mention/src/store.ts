import {
  type StoreExtensionContext,
  StoreExtensionProvider,
} from '@labre/affine-ext-loader';

import {
  mentionDeltaToHtmlAdapterMatcher,
  mentionDeltaToMarkdownAdapterMatcher,
  mentionDeltaToPlainTextAdapterMatcher,
} from './adapters/index.js';

/**
 * What a document's mentions need without an editor: the copy and export
 * writers (#795). The member's name comes from the host's `UserProvider`
 * when the adapter's provider reaches it (the clipboard's does).
 */
export class MentionStoreExtension extends StoreExtensionProvider {
  override name = 'affine-mention-inline';

  override setup(context: StoreExtensionContext) {
    super.setup(context);
    context.register(mentionDeltaToHtmlAdapterMatcher);
    context.register(mentionDeltaToMarkdownAdapterMatcher);
    context.register(mentionDeltaToPlainTextAdapterMatcher);
  }
}
