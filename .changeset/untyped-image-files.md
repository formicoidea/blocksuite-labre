---
'@labre/affine-block-image': patch
---

A picked image whose file has no MIME type is now inserted instead of silently dropped (#842, port of toeverything/AFFiNE#16069). Some file pickers hand out files with an empty `type` (`showOpenFilePicker()` in the Android WebView, some HEIC/AVIF or extension-less files); `addImageBlocks`, `addSiblingImageBlocks` and `addImages` now recognise such a file from its first bytes and keep it as an image. Typed files behave as before.
