---
'@labre/affine-components': patch
'@labre/affine': patch
---

A picture or file that is named on the page before its bytes are stored no longer says "not found" until a reload: it keeps loading while `ResourceController` asks again, six times over 90 seconds, once for all the blocks that show it. `ResourceController.blob()` and `createUrlWith()` are gone, `refreshUrlWith()` was their only caller.
