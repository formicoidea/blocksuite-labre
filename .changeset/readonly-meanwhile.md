---
'@labre/affine-block-attachment': patch
'@labre/affine-block-embed': patch
'@labre/affine-block-image': patch
'@labre/affine-block-note': patch
'@labre/affine-block-root': patch
'@labre/affine-block-surface': patch
'@labre/affine-database-block': patch
'@labre/affine-gfx-note': patch
'@labre/affine-shared': patch
'@labre/affine': patch
---

A gesture that ends after the document turned read-only no longer half-writes: images and files are not uploaded for nothing, and the person is told nothing was imported when the lock came meanwhile; "Create linked page" and "Turn into linked page" no longer leave a page nothing links, nor announce it, and say that nothing was changed. The canvas note menu's image button answers again after an insertion that failed.
