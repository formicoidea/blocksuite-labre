---
"@labre/affine-database-engine": patch
"@labre/affine-shared": patch
"@labre/affine-components": patch
"@labre/affine": patch
---

A date without time is the same calendar day for every reader: a line chart no longer moves it to the day before for a reader east of the chart's time zone, and a "before" or "after" condition means the day its author picked. `calculateChartRows` also takes such a date as `YYYY-MM-DD`. Dates with a time are unchanged.
