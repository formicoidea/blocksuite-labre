---
'@labre/affine-block-root': patch
'@labre/affine-shared': patch
'@labre/std': patch
'@labre/store': patch
'@labre/affine': patch
---

A picture or file pasted in a page is written once, naming its file: a page locked or closed during the upload, or a block taken out of view, no longer leaves a block that names no file. A file the host refuses is not inserted, and the rest of the paste is; a block that fails to convert no longer drops the ones after it. On a page locked before the host answers, nothing is inserted and the person is told. A paste that brings no file no longer leaves a listener behind.
