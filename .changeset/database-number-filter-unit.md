---
'@labre/affine-database-engine': patch
---

The value of a condition on a number is typed and shown as its column writes it, in the filter bar, the advanced filter and the colour rules: "12,5 %" matches the cells that hold 0.125, "1234,56 €" those that hold 1234.56, and the condition says "= 12,5 %" where it said "= 0.125". It is never rounded: it takes the decimals the value needs, even where the cells show fewer. As in a cell, a number without the "%" sign is read as written. A rollup follows the one format of its cells. The filter still stores the bare number, so saved filters do not change. A host that builds its own `Variable`s can give a `numberText`; without it, a condition reads and shows the bare number as before.
