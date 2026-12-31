---
'@labre/store': minor
'@labre/affine-block-frame': patch
'@labre/affine-gfx-connector': patch
'@labre/affine-widget-edgeless-toolbar': patch
---

One Ctrl+Z removes an element placed in a frame, and one redo brings it back in the frame. The frame adopts a new element a moment after it is created, and that adoption used to be an undo step of its own when the tool had already closed the gesture (a framework artefact, a canvas text), or to fall into the step of the next gesture. A connector drawn slowly is one step too. New on `Store`: `beforeCapture(work)` runs what a change entails before its undo step closes, `captureOnce(write)` makes one step of a body that calls `captureSync`, `captureApart(write)` a step of its own even inside such a body.
