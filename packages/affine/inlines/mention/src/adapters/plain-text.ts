import { InlineDeltaToPlainTextAdapterExtension } from '@labre/affine-shared/adapters';

import { mentionText } from './mention-text.js';

export const mentionDeltaToPlainTextAdapterMatcher =
  InlineDeltaToPlainTextAdapterExtension({
    name: 'mention',
    match: delta => !!delta.attributes?.mention,
    toAST: (delta, _context, provider) => ({
      content: mentionText(delta.attributes?.mention?.member, provider),
    }),
  });
