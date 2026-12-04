---
'@labre/affine-block-surface': minor
'@labre/affine-gfx-wardley': minor
'@labre/affine-gfx-bpmn': minor
---

The SVG sketch reader recognises more (ADR 0032, amendment of 2026-12-04).

- **Wardley, axis labels.** When a sketch's two axes are recognised as the map's plot, the words written along them on the outside — the stages (Genesis, Custom, Product, Commodity), "Evolution", "Value chain", in any language — go with the axes instead of arriving as free texts at the picture's scale on top of the board's own.
- **Turned texts.** A text turned by its own `transform` (`rotate(-90 …)`, the usual "Value chain") keeps its turn, through the text's `rotate`, instead of lying horizontally across the drawing. A turn on an ancestor group, or mixed with a scale, is still ignored with the existing note. Recognisers read a text where its turn draws it: `svgTextAnchorOf`, with `svgTextTurn` and `svgPathPoints`, are new exports of `@labre/affine-block-surface/interchange`.
- **BPMN, a sketch recogniser.** `bpmn:svg:import` (and `bpmn.importSvg`) now reads a sketch drawn with rounded rectangles, circles, diamonds and bands as tasks, start and end events, exclusive gateways and lanes, at the pack's sizes, joined by sequence flows, in a pool named after the SVG `<title>`; the rest arrives as a sketch, as before, and a picture with no such shape is read exactly as before. New export: `importBpmnSvg` (package index), the function the capability runs. The command's description moved to a new key, `com.labre.commands.bpmn.importSvg.recognised.description`; the old `com.labre.commands.bpmn.importSvg.description` is retired. New remark keys: `com.labre.bpmn.import.svg.remark.sketched-remainder` and `com.labre.bpmn.import.svg.remark.untitled`.

Host: a workaround that drops axis-label texts after a Wardley SVG import, or promotes a BPMN sketch's shapes itself, can go once this version is installed.
