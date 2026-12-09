---
'@labre/affine-model': minor
'@labre/affine-gfx-connector': minor
'@labre/affine-block-root': patch
---

An elbowed (orthogonal) connector — the master connector and every framework connector — shows a handle on each of its segments when selected: drag one to move that part of the route (a horizontal segment moves up or down, a vertical one left or right; dragging an end segment adds the elbows that keep it attached). The route is kept when a connected shape moves: only the short joins next to that end follow. "Reset route" on the connector toolbar, or switching to another connector shape, gives back the automatic route. Stored in a new optional connector key, `orthogonalRoute`, absent unless a segment was moved (ADR 0059); a paste, a duplicate and "Reverse direction" carry it along.
