---
'@labre/affine-block-edgeless-text': patch
---

The stored box of a canvas text is the size its text is laid out at, whatever the zoom, the rotation or the part of the canvas in view: a rotated text no longer stores the box around its rotation, and the 50px minimum width no longer grows with the zoom. Only the author of a change stores it: a viewer writes nothing, so a text moved right after typing stays where it was put, and a viewer gets no undo step for someone else's words. An undo made at another zoom can be redone. A text opened for writing with a missing or wrong box is repaired once, outside the undo history (#921, upstream AFFiNE #16109).
