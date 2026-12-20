---
'@labre/affine-block-surface': patch
'@labre/affine-shared': patch
---

A layer id is now checked as an own key of the surface's layers: a pasted or dropped block asking for `constructor` or `toString` lands in the active layer, and the `canvas.layer.*` commands refuse such an id instead of writing it or throwing.
