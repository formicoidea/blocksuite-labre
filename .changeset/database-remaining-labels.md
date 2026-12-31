---
'@labre/affine-database-block': patch
'@labre/affine-database-engine': patch
'@labre/affine-database-editor': patch
'@labre/affine-database-view-block': patch
'@labre/affine-widget-slash-menu': minor
'@labre/affine-widget-keyboard-toolbar': patch
'@labre/affine-fragment-outline': patch
'@labre/affine-shared': patch
---

The last English words of a database go through the host's translations: the name given to a new property, the title and block type columns, the view names given by a linked view and an import, the rule count of a filter, the database group and the pictures of the slash menu, and the phone toolbar's database group. A name already stored is never renamed. A slash menu tooltip takes an optional `figureWording`, its `figure` drawn in the reader's language; `figure` itself stays the picture it was. `resolveSlashTooltipFigure` gives the one to show.
