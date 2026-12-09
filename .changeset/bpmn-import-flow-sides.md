---
'@labre/affine-gfx-bpmn': minor
---

A `.bpmn` import keeps the side each flow leaves and enters by. The first and last waypoint of a `BPMNEdge` pin the connector's ends: a flow object to the midpoint of that side (a gateway's vertex, an event's cardinal point), a pool to the file's own offset along it. The centre stays for a flow with no routing, a waypoint inside the shape, or a group. The bends are still re-routed. An export of a board never rendered writes its first and last waypoint from those anchors, so the sides survive a round trip.
