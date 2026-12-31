---
'@labre/affine-database-engine': minor
'@labre/affine-database-block': minor
---

A row's menu offers the modes the host lists with `OpenDocExtension` (side panel, full page, new tab) in place of "Open", for a row the host opens as a page (`DatabaseOpenRowExtension`). It is a choice for this once: the view's own "Open pages in" does not change. The page of an internal link in a Link column, and a page in a Relation, Rollup or Formula cell, has the same menu on a right click, and opens in a new tab with Ctrl/Cmd+click or the middle button; `RelationHost.openRow` receives the mode as an optional second argument. A reader of a read-only database gets those entries alone (right click in a table or a board, long press on a phone's table, « ⋯ » in a gallery, a list, a feed or a phone's board), and the middle button opens a row in a new tab where a click opens it. With no mode listed, nothing changes there. A page reference, an internal link or a linked page in a card or a row opens its page alone, no longer the row behind it too.
