---
"@labre/affine": minor
"@labre/affine-widget-edgeless-toolbar": minor
"@labre/affine-database-engine": minor
"@labre/affine-database-block": minor
---

Support an editor in a narrow side panel beside another one.

- `placeArtefact(std, command, point)` in `@labre/affine/host-panels` drops an artefact of a host's catalogue where the pointer is.
- A shape, a mind map or a template dragged from the canvas toolbar and released outside its editor, or over another editor laid on it, is no longer created: the drag is cancelled and the cursor says so.
- Placing an artefact on the canvas is one undo step: the first undo moved it to the centre of the view, a second one removed it.
- The list view and the time series follow the width of their container, not of the window.
