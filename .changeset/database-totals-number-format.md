---
'@labre/affine-database-engine': minor
'@labre/affine-database-block': minor
---

Totals under a number or rollup column keep its currency, percent and decimals, in the host's language, and a grouped table no longer breaks on the total of a rollup column. Number cells are shown, typed and pasted in the host's language instead of the browser's. This applies where `enable_database_number_formatting` is on. Whatever the flag, "1,5" pasted in a number column under a language that writes a point is read as 1.5, no longer as 15. Hosts can set the new optional `numberFormat` on a rollup's number, pass `numberFormat` and `locale` to `columnTotal`, and write a number of their own with `formatTotal` and `readNumberFormat` (`@labre/affine/data-view/calculations`).
