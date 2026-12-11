---
'@labre/affine-gfx-wardley': minor
'@labre/affine-gfx-shape': minor
'@labre/affine-block-surface': minor
'@labre/affine': minor
---

A host with no editor can now draw a polygonal Wardley area: `wardleyAreaPolygonElement(corners, name?)` on `@labre/affine-gfx-wardley/interchange` returns the element the polygon tool writes when an author clicks the same corners. The corners go through the tool's own rules, now editor-free on `@labre/affine-gfx-shape/headless` (core `./gfx/shape/headless`): a ring repeating its first corner closes on it, a corner within 5 units of the previous one is dropped, and the outline is stored as the tool stores it (`polygonVerticesFromClicks`, `storedPolygonOutline`). Fewer than three corners kept, or a flat outline, throws a `RangeError`. To place the zone under the components it covers, as the editor does, a host writes the `index` returned by `indexOverBackgrounds`, now exported (with `StackedElement`) on `@labre/affine-block-surface/interchange`.

The polygon tool itself no longer draws an outline that encloses no area (collinear corners on a diagonal) and no longer starts or writes a polygon on a readonly document.
