---
'@labre/affine-gfx-connector': patch
---

A relation attached to the centre of a framework node drawn as a polygon stops at its outline again, instead of running through the shape and its label to the middle of its box (#828): the EDGY Activity chevron, and on Wardley maps the accelerator, the decelerator, the polygon area and the porter arrows. Those nodes hand out the centre `[0.5, 0.5]` as their only anchor, while the clipping only recognised the polygon's centroid; it now accepts both. Relations already stored are repaired on read, with no write to the document.

Quick-connect from one of those polygons now starts from the centre alone, like every other framework node, instead of offering the polygon's vertices and edge midpoints.
