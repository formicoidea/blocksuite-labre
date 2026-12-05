import { InlineDeltaToHtmlAdapterExtension } from '@labre/affine-shared/adapters';

// An inline latex stores a single space; without this matcher the HTML export
// and the clipboard's `text/html` wrote that space and lost the formula (#805).
// The formula is written as text, the same words as the plain-text matcher.
export const latexDeltaToHtmlAdapterMatcher = InlineDeltaToHtmlAdapterExtension(
  {
    name: 'inlineLatex',
    match: delta => !!delta.attributes?.latex,
    toAST: delta => ({
      type: 'text',
      value: delta.attributes?.latex ?? delta.insert,
    }),
  }
);
