# @labre/global

## 6.0.0

## 5.7.0

## 5.6.0

## 5.5.1

## 5.5.0

## 5.4.0

## 5.3.2

## 5.3.1

## 5.3.0

## 5.2.0

## 5.1.0

## 5.0.0

### Minor Changes

- 6094855: Hold Shift while drawing a connector, or while dragging the end handle of a selected one, to snap its angle to 15-degree steps (horizontal, vertical, 45 degrees and every step between). The snapped end stays free: it does not attach to a shape under the pointer, and the other end keeps its role, so a typed connector keeps its direction. Quick connect (the arrows around a selected shape) is unchanged. Ported from upstream AFFiNE. New exports: `snapPointToAngle` and `ANGLE_SNAP_STEP_DEGREES` in `@labre/global/gfx` and `getConnectorSnapOrigin` in the connector package.

## 4.12.0

## 4.11.0

### Patch Changes

- af6689a: `styleMap` clears what it applied when its binding switches to `nothing`, `undefined` or a string, every time and not only the first. Since values went through the CSSOM, an `isEmpty ? styleMap(…) : nothing` binding kept its style: a connector label (centre and end labels, C4 relationships, DDD context-map relations) wrapped one letter per line once typed and stored that narrow box, the canvas text editor kept its text out of flow, a database `uni-component` kept a style it no longer had, and the table's focus and area boxes could stay visible after a second unfocus (#827). A label already stored narrow is measured again when it is re-opened: double-click it, or select it and press Enter.

## 4.10.0

## 4.9.0

## 4.8.1

## 4.8.0

## 4.7.0

## 4.6.1

## 4.6.0

## 4.5.0

## 4.4.0

## 4.3.0

## 4.2.0

## 4.1.0

## 4.0.0

## 3.5.0

## 3.4.0

## 3.3.0

## 3.2.0

## 3.1.0

## 3.0.0

### Patch Changes

- 0610ec1: `styleMap` now comes from `@labre/global/lit`: every value goes to the CSSOM on the
  first render too, as Lit does on later ones, so one value sets one property and a
  value the browser refuses leaves the property unset. No package imports Lit's
  directive any more (`style-map-boundary.unit.spec.ts`). The HTML adapter writes a
  highlight colour only from a `--` token. Nothing persisted changes, and tokens,
  `var()`, `rgb()` and `oklch()` render as before.

## 2.5.0

## 2.4.1

## 2.4.0

## 2.3.3

## 2.3.2

## 2.3.1

## 2.3.0

## 2.2.1

## 2.2.0

## 2.1.3

## 2.1.2

## 2.1.1

## 2.1.0

## 2.0.1

## 2.0.0

## 1.1.0

## 1.0.0

## 0.61.0

## 0.60.0

## 0.59.0

## 0.58.0

## 0.56.0

## 0.55.0

## 0.54.0

## 0.53.0

## 0.52.0

## 0.51.0

## 0.50.0

## 0.49.0

## 0.48.0

## 0.47.1

## 0.47.0

## 0.46.2

## 0.46.1

## 0.46.0

## 0.45.1

## 0.45.0

## 0.44.0

## 0.43.1

## 0.43.0

## 0.42.0

### Patch Changes

- f3f412a: An element whose `xywh` is missing from the document reads `[0,0,0,0]`, is reported once in the console and no longer floods it on every frame.

## 0.41.0

## 0.40.0

## 0.39.3

## 0.39.2

## 0.39.1

## 0.39.0

## 0.38.2

## 0.38.1

## 0.38.0

## 0.37.0

## 0.36.0

## 0.35.0

## 0.34.2

## 0.34.1

## 0.34.0

## 0.33.0

## 0.32.0

### Patch Changes

- 5ac0c68: fix(edgeless): hit-testing a degraded connector (empty path) no longer throws

  Follow-up to the absent-endpoint render fix: a connector whose endpoint
  references a vanished element keeps its last bound, so it stays indexed and
  hoverable — and `getElementByPoint` calls `includesPoint` on every mouse
  move. `includesPoint` (Curve mode), `getNearestPoint`,
  `getPointByOffsetDistance` and `getOffsetDistanceByPoint` now degrade on an
  empty path (miss / element origin / bound center / midpoint) instead of
  throwing. At the source, `getBezierParameters` handles a zero-length path
  the same way it already handled a single point.

  Also: `_getConnectorEndElement` no longer casts away null, and
  `updatePath` skips the redundant `path = []` rewrite (no signal
  notification when the path is already empty).

- 5edd916: A big board stays responsive: the canvas redraws only what changed

  Every element event repainted the whole surface, and every stacking canvas was
  allocated at full viewport size however little of it a layer occupied — on a
  1440x900 screen at device pixel ratio 2 that is about 20 MB of pixel buffer per
  layer, whether the layer held one shape or a hundred. Editing a large map spent
  most of its frame budget in redraws nothing on screen could tell apart.

  A stacking canvas is now sized to the bound of the elements it actually holds,
  clipped to the viewport, and canvases freed by a layer change are pooled for
  reuse instead of being thrown away. A change to one element marks only the
  layer it lives in, so a pan, a zoom or a single edit no longer forces a full
  repaint. During a drag a layer's canvas is allowed to grow but never to shrink,
  so the dragged element does not flicker at the edge of its own canvas; the full
  redraw comes once, when the drag ends.

  The DOM renderers for brush, highlighter, shape and connector now keep the
  nodes they already built and overwrite their attributes, instead of rebuilding
  the whole SVG subtree on every frame — a hundred redraws of one stroke now
  allocate two nodes in total instead of two hundred.

  Alongside: a block host re-reads its stacking order when the layers change, so
  a reorder shows immediately; sending a mindmap node backwards moves the whole
  mindmap once rather than each selected node in turn; and a connector whose path
  is momentarily empty answers its geometry questions instead of throwing.

## 0.31.0

## 0.30.2

## 0.30.1

## 0.30.0

## 0.29.1

## 0.29.0

## 0.28.0

## 0.27.0

## 0.26.0

## 0.24.0

## 0.23.3

## 0.23.2

## 0.23.1

## 0.23.0
