---
'@labre/affine-components': patch
---

The date picker draws a new value in one render: the month is computed before the render instead of after it, which drew the previous one first.
