---
'@labre/affine-model': minor
'@labre/affine-gfx-connector': minor
---

Connectors can jump over the connectors they cross (ADR 0060). A new "Crossings" menu in the connector toolbar offers Flat (as before), Bump (a half-circle hop over the connector below) and Gap (the line stops across it), for one connector or a whole selection, framework edges included. A connector only hops over connectors drawn below it, so the one on top jumps and the one underneath stays straight; the hops follow the connectors as they move and appear in the PNG and SVG exports. Straight, elbowed and curved connectors all jump and are jumped over, in every combination; a hand-drawn connector stays flat itself but is still jumped over. Stored as one optional connector field, `crossing` (`'bump'` or `'gap'`, absent for Flat): existing documents are unchanged and older versions draw such a connector flat. New translation keys: `com.labre.connector.toolbar.crossing.label`, `.menu`, `.flat`, `.bump`, `.gap`.
