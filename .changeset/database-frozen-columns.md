---
'@labre/affine-database-engine': minor
'@labre/affine-database-editor': patch
---

A table can freeze its columns up to the one you choose: the menu of a column offers "Freeze up to this column", and "Unfreeze columns" as long as some are frozen. The frozen columns hold while the others scroll under them, with their header and their totals, in the plain, the virtual and the phone table. The choice belongs to the view (`frozenThrough`, absent until someone chooses) and follows it to another source. The first column is always frozen, however wide; the following ones only while they hold in half of the table. A first column too wide for a narrow panel is drawn narrower there, so the others stay within reach, and keeps its stored width. A long column name of the phone table now stays on one line, and the resize handle of the virtual table no longer hangs under its header; the arrow keys now scroll the cell they reach into sight there, as in the plain table.
