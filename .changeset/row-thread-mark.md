---
'@labre/affine-database-engine': minor
'@labre/affine-database-block': minor
---

Database views: a discussion bubble on a row that has a discussion. It appears on the table's title cell, the kanban card, and the gallery and list rows, and is visible without hovering. On a phone (table, kanban) it sits beside the always-visible buttons. On hover it slides left to leave room for the open and « … » pair. A click opens the row's discussion, as « Discuss » does.

The host publishes row marks on the existing `marks$` seam (ADR 0038 amendment of 2026-12-01 (2)):

- `{ targetType: 'doc', targetId: <row id>, count, unread }` for a document row, with `docTargets: true`;
- `{ targetType: 'block', targetId: <row id>, count, unread }` for a block row.

No new seam or key.
