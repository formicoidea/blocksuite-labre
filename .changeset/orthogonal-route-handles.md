---
'@labre/affine-model': minor
'@labre/affine-gfx-connector': minor
'@labre/affine-block-root': patch
'@labre/affine-gfx-template': patch
---

An elbowed (orthogonal) connector — the master connector and every framework connector — shows a handle on each of its segments when selected: drag one to move that part of the route (a horizontal segment moves up or down, a vertical one left or right; an end segment moves whole too, its end staying on the shape and a leg running along the shape's side to it). Double-click a handle to shorten the detour of that segment to a single corner. The route is kept when a connected shape moves: only the short joins next to that end follow. "Reset route" on the connector toolbar, or switching to another connector shape, gives back the automatic route. Stored in a new optional connector key, `orthogonalRoute`, absent unless a segment was moved (ADR 0059); a paste, a duplicate and "Reverse direction" carry it along. A template insertion moves it with the template.

Fixed: resizing or rotating a curved connector (with its shapes) compounded the move on its curve handle at every pointer move, so the curve ended far from where it should; it now follows the gesture exactly. A template inserted elsewhere on the board now brings its curved connectors' handles along.
