---
'@labre/affine-widget-drag-handle': patch
'@labre/affine-block-embed': patch
---

On the canvas, a block dragged out of a note (the note wrapping a text block, or a canvas block such as an image) and a block dropped from another document land in the active layer, the wrapping note on top of the stack; a link an iframe cannot embed becomes a bookmark card in the iframe's place, at the card's size, keeping its stacking, its layer and "Hide for everyone" instead of an invisible card at the origin (#883).
