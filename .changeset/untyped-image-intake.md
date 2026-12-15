---
'@labre/affine-shared': patch
'@labre/affine-components': patch
'@labre/affine-block-root': patch
'@labre/affine-block-image': patch
'@labre/affine-gfx-mindmap': patch
---

A photo with no MIME type is now inserted as an image, not as an attachment card, when it is dropped (page or canvas), pasted on the canvas, picked from the basket or chosen in « Replace » (#853). Pasting such a file in a page still makes an attachment.
