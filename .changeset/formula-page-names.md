---
'@labre/affine': minor
'@labre/affine-database-block': minor
'@labre/affine-database-engine': minor
---

A formula that writes linked pages in a text (`join(prop("Projects"), ", ")`) gives their names instead of their ids, with the words of a relation's chips: "Untitled", and "No access" for a page the reader may not open. A host that evaluates formulas itself passes `pageName` in the formula context or in `FormulaReaderKey`; without it the id is written, as before. Names can change or repeat: a formula that compares pages compares `id()`, not the text of `join`.
