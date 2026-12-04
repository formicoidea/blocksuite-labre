---
'@labre/affine-gfx-bpmn': minor
---

BPMN lanes, from the connector recette of 2026-12-04:

- The `.bpmn` reader seats a node the file did not draw in the lane whose `flowNodeRef` names it: centred on the band's axis, after what the band already holds, in the column of its rank along the sequence flows. A pool Labre framed (no participant, or a participant with no diagram) grows to hold its lanes' nodes and their names; a frame the file drew is kept. Nodes no lane names are still swept beside the drawing. The `invented-node-layout` remark no longer says "beside the drawing".
- « Add lane » grows the pool by one lane: the lanes already there keep their height. « Remove lane » on an empty lane shrinks the pool by its band and lifts what is drawn in the lanes below; on a lane that still holds something, it merges that lane into its neighbour (the one above, or below for the first), so nothing moves and no boundary crosses a task.
- New export `NODE_SIZE` (the size each BPMN kind is born at) on `@labre/affine-gfx-bpmn` and on its headless `./interchange` entry.
