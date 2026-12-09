---
'@labre/affine-shared': minor
'@labre/affine-database-block': minor
'@labre/affine-database-editor': minor
'@labre/affine-database-engine': minor
---

A host may put its own actions under a database view whose source cannot be read (issue #758): `DataSourcePickerService.unreadableViewAction?(view)` receives the view, its source, its database and the reason (`'missing'`, `'trashed'`, `'not-open'`, `'unshared'`), and answers a signal of `{ hint?, actions }`. At most two buttons are drawn, in the host's order, under the same status: `pick` lists the host's sources of the block's database (every database with `crossDatabaseViews`) and re-points the view through `placeView`, `create` names a new source and calls `createSource` in the block's database, `run` is the host's own. `null`, or no method, keeps the 4.10 notices; a non-null answer whose actions are all filtered out draws no button and still replaces "Connect a source". Never drawn on a read-only document; the status stays the one live region.

Two deviations from the issue's text: `pick` places with gesture `'connect'` and the view's `viewId`, not `'change-source'`; and the buttons are drawn alike, with no primary variant (the host's order is the emphasis).

`@labre/affine-database-engine` exports three keyboard helpers from its root entry: `activateOnEnterOrSpace`, `keyboardOpener` and `popupTargetReturningFocus`.
