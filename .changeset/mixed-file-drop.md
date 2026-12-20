---
'@labre/affine-components': patch
'@labre/affine-block-image': patch
'@labre/affine-block-attachment': patch
---

A drop holding images and other files now inserts all of them, the images as images and the rest as attachments, next to each other in the page and side by side on the canvas; before, the images were silently lost. A host's drop option can declare the files it takes with the new optional `FileDropOptions.accept`; an option without it behaves as before.
