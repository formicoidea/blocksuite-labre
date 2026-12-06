import { InlineDeltaToHtmlAdapterExtension } from '@labre/affine-shared/adapters';

import { mentionText } from './mention-text.js';

export const mentionDeltaToHtmlAdapterMatcher =
  InlineDeltaToHtmlAdapterExtension({
    name: 'mention',
    match: delta => !!delta.attributes?.mention,
    toAST: (delta, _context, provider) => ({
      type: 'element',
      tagName: 'span',
      properties: {},
      children: [
        {
          type: 'text',
          value: mentionText(delta.attributes?.mention?.member, provider),
        },
      ],
    }),
  });
