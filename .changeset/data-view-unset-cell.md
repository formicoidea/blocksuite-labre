---
'@labre/affine-database-engine': patch
---

A data-view cell that was never set no longer breaks the view: an empty multi-select or progress cell used to throw in the view's search, the table copy, the detail panel and the "Count empty" statistics. Nothing is written to the document.
