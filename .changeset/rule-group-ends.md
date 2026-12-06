---
'@labre/affine-block-surface': minor
'@labre/affine-gfx-bpmn': patch
---

An arrow attached to the group of a composite artefact (a named BPMN event, gateway or data shape, a Wardley node and its label, a C4 component and its texts) is now read as an arrow on the artefact by the validation rules and the reading panel, as the `.bpmn` export already did: an end event reached that way is no longer reported unreached, and the reading lists the artefact instead of the group. A group resolves when exactly one of its direct members carries a role declared `kind: 'node'`; a group of two nodes still names neither. The new `endAliases(elements, roles)` and `resolveEnd` helpers (and the `EndAliases` type) are exported for hosts that follow connector ends themselves, with `verdictDirtyIds` beside `touchesVerdict`. The `.bpmn` export now uses `endAliases` too, so a group holding one node and no label also exports its flows. Changing a group's members re-runs the validation on the members it had and the ones it has.
