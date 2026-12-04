---
'@labre/affine-gfx-uml': minor
'@labre/affine-model': patch
---

UML import layout, from the connector recette of 2026-12-04:

- A class read from a file is sized from its compartments: a class whose stencil layout cannot hold its members (the recette's 86-unit draw.io class) grows to the stack its lines need, and its compartments are laid out for those lines, so the operations are no longer written below the box. The editor's import commands measure the lines with the renderer's own `wrapText` (`umlTierWrapper`, as the compartment watcher does); a headless caller counts the file's lines.
- End labels (multiplicities, role names) are placed along the path the router draws, clipped to both boxes, and walked along the line (a bounded number of steps) until they clear both classes, instead of on the line between the two centres, inside the classes.
- `connectorEndLabelBox` anchors a label at least half its extent along the line from its endpoint, so a label wider than 24 units no longer overlaps the element on a horizontal end. Stored boxes are untouched.
- The PlantUML (and XMI) invented layout orders each row by relations, in linear time, so related classes are neighbours and a link no longer crosses a third class.
- An imported diagram frame fits its drawing plus `UML_IMPORT_MARGIN`, instead of being floored at the toolbar's 1400 × 900; an empty diagram keeps `UML_DIAGRAM_BOX`.
- New exports on `@labre/affine-gfx-uml/interchange` (bundle `framework-uml`): `UML_DIAGRAM_BOX` and `UML_IMPORT_MARGIN`. New on `@labre/affine-gfx-uml`: `umlMeasuredImports(measure)` (the three UML readers with a text measure injected), and the `UmlTierMeasure` type it takes (a face and a width in, a line breaker out; the editor's import commands pass the renderer's `wrapText`).
