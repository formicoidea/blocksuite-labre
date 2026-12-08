---
'@labre/affine-gfx-connector': patch
'@labre/affine-gfx-shape': patch
---

A connector stored with a centre `text` and no `labelXYWH` now shows its label. Several writers stored a label this way: the `.bpmn` importer (a sequence flow's `name`), the BPMN, DDD Core Domain, Event Storming, EDGY and UML toolboxes, and headless writers. The renderers paint a measured box centred at the label's offset distance, which is derived and never written, so opening a document still writes nothing. The first local gesture that routes the connector stores the box, as the label editor would. A shape in `contained` text fit (a BPMN task, a post-it) now shrinks its font until its widest word fits a line, instead of breaking the word in the middle (« Command / er au / fournisseur »).
