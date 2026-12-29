---
'@labre/affine-block-surface': minor
'@labre/affine-block-attachment': patch
'@labre/affine-block-bookmark': patch
'@labre/affine-block-embed': patch
'@labre/affine-block-embed-doc': patch
'@labre/affine-block-image': patch
'@labre/affine-block-root': patch
---

A canvas block turned into another one (card, embed, iframe, linked or synced page, image, file, imported page, "Replace") keeps its depth, layer, "Hide for everyone", comments, connectors, and its group or frame, and one undo brings everything back. Its discussions are no longer resolved at the next opening, and a block converted in a group inside a frame no longer ends up in both. An image turned into a file card on the canvas keeps its position instead of falling to the origin with no size.

Added to `@labre/affine-block-surface`: `replaceCanvasBlock`, which does all of it, and `handOver`, its connectors and container part.

Removed from `@labre/affine-block-surface`: `reassociateConnectorsCommand` and `reassociateConnectors` (replaced by `replaceCanvasBlock`).
