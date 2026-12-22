---
'@labre/affine-database-engine': patch
'@labre/affine': patch
---

A progress cell writes only what its reader changed: opening it again no longer puts back an earlier value over a colleague's, and leaving it untouched writes nothing.
