---
'@labre/affine-database-engine': patch
'@labre/affine-database-block': patch
'@labre/affine': patch
---

A text, number, date, link or progress cell writes what its reader changed, once, and nothing else: an untouched cell no longer writes over a colleague's value, an edit is no longer lost when the document closes, the view changes or the row leaves the screen, and nothing is written to a deleted row. An empty progress cell opened then left stays empty. A data source that extends `DatabaseBlockDataSource` and overrides `getRows()` must override the new `rowDeleted()` as well.
