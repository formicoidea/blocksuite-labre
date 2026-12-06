---
'@labre/affine-database-engine': patch
---

Typing on a selected table cell respects readonly: a readonly view or column no longer enters the edit mode, and keys typed just before the store turned readonly are not written. A Backspace typed in a fast burst, before the cell's editor opens, now removes the last key instead of being lost, and a date typed at once on a date cell is kept after Escape.
