---
'@labre/global': patch
'@labre/store': patch
'@labre/std': patch
'@labre/affine-rich-text': patch
'@labre/affine-block-code': patch
'@labre/affine-block-frame': patch
'@labre/affine-block-root': patch
'@labre/affine-block-table': patch
'@labre/affine-gfx-brush': patch
'@labre/affine-gfx-connector': patch
'@labre/affine-gfx-mindmap': patch
'@labre/affine-gfx-note': patch
'@labre/affine-gfx-shape': patch
'@labre/affine-widget-drag-handle': patch
'@labre/affine-widget-edgeless-toolbar': patch
---

A page locked before or during a gesture is no longer written by it, and nothing is logged as an error. A drawing tool armed when the lock falls is put away, its drawing under way stops there; a shape enters the document when it is released, no longer empty when its drag starts, and the frame under its centre takes it. A drag, a resize or a rotation released after the lock goes back to the stored value, and so does the end of a connector tied to it; the drag of a connector handle ends with the handle; a text open over the canvas, in a table or a database cell stops taking keys and pastes; pasting on the canvas, over table cells or in a code block, a drop by the drag handle and a mind map import are refused. Moving the pointer near a pen stroke of a single point no longer throws.
