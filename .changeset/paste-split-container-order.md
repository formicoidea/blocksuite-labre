---
'@labre/affine-block-root': patch
---

On the canvas, a copy then paste (and a duplicate or an alt-drag) of a selection that takes a frame's or a group's member without its container keeps the stacking order the user saw, instead of possibly inverting that member and the shapes around it (#882).
