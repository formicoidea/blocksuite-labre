---
'@labre/affine-database-engine': minor
---

Table views: « Wrap text » per column, in the column menu next to « Hide In View ». Off by default: a cell holds one line ending in an ellipsis (title, rich text, link and chip cells used to wrap and grow the row; every existing table now shows one line per cell until a column is switched on). Stored as `wrap: true` in the view's column entry (ADR 0035 amendment of 2026-12-01); a table no longer drops keys it does not know when it rewrites a column. New key: `com.labre.data-view.property.wrap` ("Wrap text").
