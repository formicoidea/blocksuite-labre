---
'@labre/affine-database-engine': patch
---

The virtual table stops measuring its place in the page once it is closed. The timer went on for ever, one more for each table opened, and kept the table in memory.
