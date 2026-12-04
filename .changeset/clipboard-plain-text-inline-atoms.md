---
'@labre/affine-shared': patch
'@labre/affine-block-table': patch
'@labre/affine-inline-reference': patch
---

Copied text (`text/plain`) now writes inline atoms as words instead of blanks: an inline formula copies as its LaTeX, a doc reference as its title (and its link when the host sets a doc link base), and a host's own atom through its `InlineDeltaToPlainTextAdapterExtension`; a link still copies as its text alone. A whole table copies as its cells instead of nothing. Copying a range of table cells writes the same words, and its `text/html` part escapes the cells' text so it can no longer inject markup where it is pasted. The plain-text export of a doc reference with no doc link base now writes its title alone instead of "Title:". `createClipboardDeltaConverter` and `createPlainTextDeltaConverter` are exported from `@labre/affine-shared/adapters`, and a plain-text inline matcher now receives the provider as `toAST`'s third argument, as HTML matchers already do.
