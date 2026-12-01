---
'@labre/affine-database-engine': minor
'@labre/affine-database-block': minor
'@labre/affine-shared': minor
'@labre/affine-widget-thread-marks': minor
---

Database views: "Discuss" in every row and card menu (table, kanban, gallery, list), right after "Open", through the existing `ThreadMarksExtension` seam; not drawn when the host registers none. A row that is a block is sent as a `block` target, a row that is a document as the new `doc` target (`targetType: 'doc'`, `docId` and `targetId` the row), offered only when the host registers the seam with `docTargets: true`. Gallery and list rows now show the table's open and "⋯" pair, "⋯" opening the row menu (open, discuss, insert before/after, delete). `THREAD_DISCUSS` and `truncateThreadExcerpt` are now also exported from `@labre/affine-shared/services`.
