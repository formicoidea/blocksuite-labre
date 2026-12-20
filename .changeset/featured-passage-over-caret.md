---
'@labre/affine-widget-drag-handle': patch
---

A caret or a selection kept inside a featured passage no longer splits it: the drag handle, its click and its drag take the whole passage, in the page and in a canvas note. A selection reaching beyond the passage still wins.

Removed: `containBlock`, an unused export of `@labre/affine-widget-drag-handle` (no replacement; `Array.prototype.some` does it).
