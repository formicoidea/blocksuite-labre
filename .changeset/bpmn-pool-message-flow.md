---
'@labre/affine-gfx-bpmn': patch
---

The `.bpmn` export no longer drops a message flow that ends on a pool (#829). A message flow from a task to a black-box pool, or from a pool to a task, is written with the participant's id as its `sourceRef` / `targetRef`, with its `BPMNEdge`, and is no longer counted in the "could not be written" warning. A sequence flow or an association attached to a pool is still left out, as before.
