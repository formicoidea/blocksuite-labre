---
'@labre/affine-block-edgeless-text': patch
'@labre/affine-gfx-text': patch
'@labre/affine-shared': patch
'@labre/affine-widget-edgeless-selected-rect': patch
'@labre/std': patch
'@labre/store': patch
---

The stored box of a canvas text is the size its text is laid out at, whatever the zoom, the rotation or the part of the canvas in view: a rotated text no longer stores the box around its rotation, and the 50px minimum width no longer grows with the zoom. Only the author of a change stores it: a viewer writes nothing, so a text moved right after typing stays where it was put, and a viewer gets no undo step for someone else's words. An undo made at another zoom can be redone, and an undo no longer sends a text two people typed in to the origin. Opening a document or looking at it writes nothing: a missing or wrong box is corrected, outside the undo history, by the first click on the text, edit, move, resize or rotation, once its font is in and the text is on screen. Until then the pointer, the marquee and the selection frame go by the text as drawn. A new text whose font is still to come keeps the width it is drawn at when it is left, not the 50px it started with. A view can implement `beforeTransform()` to correct what a gesture is about to read; `store.history.correct()` writes outside the history without hiding the step below; `FontLoaderService.isLoaded()` tells whether a font file is in (#921, upstream AFFiNE #16109).
