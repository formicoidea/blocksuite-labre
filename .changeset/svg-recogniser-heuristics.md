---
'@labre/affine-gfx-bpmn': patch
'@labre/affine-gfx-wardley': patch
---

Sketch SVG imports guess better. BPMN: an exported picture's filled background is no longer taken for the pool (it goes with the process), every node belongs to the lane it is drawn in (one drawn past every lane joins the nearest), a circle both reached and left by flows stays a sketch with its flows and the import report says why (new key `com.labre.bpmn.import.svg.remark.through-events`), and a group box drawn inside a lane is no longer read as a third lane. Wardley: the vertical stage separators of a sketched map go with the axes instead of arriving as sketch strokes.
