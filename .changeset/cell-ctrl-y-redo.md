---
'@labre/affine-rich-text': patch
'@labre/affine-database-engine': patch
---

Ctrl+Y redoes in a table cell and in the title, text and number cells of a database, on Windows and Linux. It did nothing there: those cells keep their own undo history, which only knew Ctrl+Shift+Z.
