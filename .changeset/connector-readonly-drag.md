---
'@labre/affine-gfx-connector': patch
'@labre/affine-widget-edgeless-selected-rect': patch
---

On a readonly document a selected connector no longer shows its end and curve handles, and a drag on either no longer moves the connector's ends or its curve: before, the drag wrote them despite readonly (#855).
