---
'@labre/affine-gfx-bpmn': patch
---

The `.bpmn` export now keeps a sequence or message flow attached to a named event's, gateway's or data shape's group: the flow is written between the nodes the groups hold, instead of being left out as an arrow the file cannot name. `BpmnExportBoard` gains an optional `endAliases` map that `bpmnBoardFrom` fills.
