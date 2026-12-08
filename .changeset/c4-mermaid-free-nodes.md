---
'@labre/affine-gfx-c4': minor
---

The C4 mermaid export (`c4:mermaid:export`) no longer drops C4 elements drawn outside every board: they export as one more, untitled document, read by the board rules (nesting in the smallest boundary, `Rel` when both ends are there, level from the deepest node). With no board on the surface it is the only document; with boards it follows them under the `%% ──` separator. The "Export as mermaid" command still exports the selected boards alone. A host that scopes the capability by leaving boards out of the element list must now leave out the C4 elements drawn on them too.

Minor rather than major: the capability's output only gains a document for elements it used to drop, and the one host-side caller hands over the whole surface.
