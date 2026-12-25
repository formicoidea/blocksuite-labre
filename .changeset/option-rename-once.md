---
'@labre/affine-components': minor
'@labre/affine-database-engine': patch
---

Renaming an option of a select writes its name once, when the field is left with Enter or a click elsewhere, instead of at each letter, and Escape gives the old name back: in a cell, in the title band and on the title of a board's column. A page locked meanwhile takes no name. `menu.input` takes `cancelOnEscape` for a field that works this way, and `onRemove`, called when the field leaves the page; without them, nothing changes.
