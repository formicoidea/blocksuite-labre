---
'@labre/affine-block-embed-doc': patch
---

A page embedded with the canvas link tool no longer loads for ever. The embedded view asks the host for the page's content (`LinkedDocContentResolver`), as a card does, and says that it failed when nothing comes.
