import { InlineDeltaToMarkdownAdapterExtension } from '@labre/affine-shared/adapters';

import { mentionText } from './mention-text.js';

// Plain `@Name`: markdown has no mention syntax, and reading one back is not
// attempted.
export const mentionDeltaToMarkdownAdapterMatcher =
  InlineDeltaToMarkdownAdapterExtension({
    name: 'mention',
    match: delta => !!delta.attributes?.mention,
    toAST: (delta, _context, provider) => ({
      type: 'text',
      value: mentionText(delta.attributes?.mention?.member, provider),
    }),
  });
