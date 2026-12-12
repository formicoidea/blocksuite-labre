---
'@labre/affine-database-block': minor
'@labre/affine-database-engine': minor
'@labre/affine': minor
---

- New: Relation and Rollup columns for a hosted source whose rows are documents (ADR 0062). `hostedRelationColumnConfig` (type `relation`: chips of linked pages that open their row, a searchable picker, "Related to", "Limit", "Show on <target>") and `hostedRollupColumnConfig` (type `rollup`: a read-only value the host computes, "Relation", "Property", "Calculate"), from `@labre/affine/blocks/database`. The inline database does not offer them.
- New seam: `HostedDataSourceBase.relationHost?: RelationHost` (sources, rows, titles, columns, open a row, create a two-way mirror). Absent: chips show their ids, no picker, the settings say "Not available here".
- New: `ROLLUP_CALCULATIONS`, `rollupCalculationsFor(type)`, `RollupValue` and their readers, in an editor-free module.
- New: `PropertyConfig.menu`, a type's own settings in every property menu, right after "Type".
- New: `PropertyConfig.freeText: false` marks a type whose cell holds no free text (select, multi-select, relation): a key typed on the selected table cell opens its picker searching for it, and is never written as text. `fromString` and `fromJson` receive the cell's `oldValue`; `Property.valueSetFromString` writes nothing when the parse hands it back unchanged.
- Fix: a readonly column (a rollup, a locked view) refuses every cell write, paste, fill, Delete and group moves included; the group-by writes a card's value as json, so a relation keeps its links' keys and its "1 page" limit.
