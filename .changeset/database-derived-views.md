---
'@labre/affine-database-engine': minor
'@labre/affine-database-editor': minor
'@labre/affine-database-block': minor
'@labre/affine-shared': minor
'@labre/affine-widget-thread-marks': minor
'@labre/affine-widget-drag-handle': patch
'@labre/affine-block-surface-ref': minor
'@labre/affine': minor
---

Add calculated properties and chart and feed views for databases. Expose
formula and time-series calculations to hosts without loading an editor.
Support authorized features on blocks and frames, reading controls for time
series, and linked page activation from a read-only surface preview.
Hosts can expose a reading action in the new-record menu and set the
featured marker colour. Charts share the view toolbar and maps support
local pinch zoom, panning, Equal Earth and explicit coordinate selection.
Reading charts can draw one line per record, with editable thresholds.
The formula and time-series pickers use the editor menus.
An editor can toggle the exact shared highlight, with a single handle
for a highlighted group and discussion controls above frame outlines.
Readings accept direct edits and explicit inclusion of an existing row in
an earlier period. Charts add pie, treemap, scatter, quadrant, box plot,
circular network, chord and Sankey views using the editor palette.
