---
'@labre/std': patch
---

A canvas element with a huge or non-finite box (1e8 units wide, or `Infinity`) no longer freezes every client that opens the document: the grid index keeps such an element in an overflow set instead of filing it in a billion cells, and a query that large scans the elements instead of the cells (#862).
