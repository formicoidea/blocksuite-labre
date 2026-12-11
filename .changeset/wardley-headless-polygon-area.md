---
'@labre/affine-gfx-wardley': minor
'@labre/affine-gfx-shape': minor
'@labre/affine-block-surface': minor
'@labre/affine': minor
---

- New: `wardleyAreaPolygonElement(corners, name?)` on the Wardley `./interchange` builds the polygonal area the tool draws through those corners (ADR 0045).
- New headless entries: `@labre/affine-gfx-shape/headless` (core `./gfx/shape/headless`), the polygon tool's corner and outline rules; `indexOverBackgrounds`, `StackedElement` and `ZOOM_MIN` on `@labre/affine-block-surface/interchange`.
- Fixed: the polygon tool draws nothing on a readonly document or through collinear corners.
