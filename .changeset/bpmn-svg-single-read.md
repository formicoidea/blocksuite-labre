---
'@labre/affine-block-surface': patch
'@labre/affine-gfx-bpmn': patch
---

A BPMN sketch SVG too large to recognise (more than 500 outlines, or 2 000 strokes and texts) imports in about 60 % of the time: the file is read once instead of twice, with the same elements and notes. `sketchSanitizedSvg` is exported next to `sanitizeSvg` for a reader that already holds the sanitised root.
