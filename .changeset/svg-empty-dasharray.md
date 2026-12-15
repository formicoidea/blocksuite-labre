---
'@labre/affine-block-surface': patch
---

The board SVG export no longer writes an empty `stroke-dasharray` on solid strokes, and the canvas renderer no longer leaks a saved state for an element type with no renderer (#881).
