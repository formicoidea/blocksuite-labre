---
'@labre/affine-block-embed-doc': patch
'@labre/affine-inline-reference': patch
---

With no doc link base set by the host, a linked doc card now exports its title alone (HTML, Markdown, plain text) instead of an empty `<a href="">`, `[Title]()` or `Title: `, and an inline doc reference exports its title alone in Markdown instead of `[Title]()`. With a base set, the links are unchanged.
