# ADR 0059 — An elbowed connector's route can be moved by hand

- Status: **accepted** (2026-12-09)
- Deciders: the product owner, on the backlog ticket "Square connector:
  handles to move the path segments" (2026-12-09), who approved the stored
  field below and chose manual moves over a change to the automatic router.
- **Red zone touched**: `packages/affine/model` (the file format). One new
  OPTIONAL key on the `connector` element, `orthogonalRoute`, absent by
  default. No schema version, no migration, no default written.
- Related: ADR 0010 (the persisted direction of a typed edge, which an
  inversion must keep), ADR 0020 (connector end labels: the `undefined`
  contract this field follows), ADR 0056 (an unknown mode routes Straight),
  `packages/affine/gfx/connector/src/orthogonal-route.ts`.

## Context

An elbowed (orthogonal) connector is routed automatically: an A\* search
between the two shapes it binds, avoiding those two shapes only. On a network
diagram the route regularly crosses a third shape, and the user had no way to
move it — the curved connector already has a central handle
(`curveControlPoint`), the elbowed one had nothing. The ticket's acceptance:

1. the path of an orthogonal connector can be moved;
2. moving an endpoint of a connector whose path was customised does NOT move
   the customised segments, which stay until the next manual move;
3. switching a customised orthogonal connector to another mode and back
   resets the path;
4. a network diagram can be drawn with orthogonal connectors that do not
   overlap shapes, by manual moves.

It applies to the master connector and to every framework's: they are all
plain `connector` elements with a `role`.

## Decision

### The stored field

`ConnectorElementModel.orthogonalRoute?: IVec[]` — the BEND points of the
drawn polyline, absolute model coordinates, source side first, ends excluded.

- **Absent by default.** `@field() accessor orthogonalRoute: IVec[] |
undefined = undefined`: the decorator writes nothing for an `undefined`
  default, so a connector nobody re-routed stores exactly the keys it stored
  before (`connector-end-labels.unit.spec.ts` pins the list,
  `connector-orthogonal-route.unit.spec.ts` the absence). Not the
  `curveControlPoint` precedent, whose `null` default is written into every
  connector.
- **Removed, never set to `undefined`.** A reset calls `clearField`, which
  deletes the key; an `undefined` value would leave a phantom key syncing to
  every peer.
- **Read defensively.** Anything that is not a non-empty list of finite points
  (a newer client's shape, a damaged document) reads as "no custom route" and
  the connector takes the automatic one.
- **Read by the orthogonal mode only.** Straight and Curve ignore it.

Named `orthogonalRoute`, not `controllers`: that key is a stale upstream one
and must never be reused with a different meaning.

### Drawing it

When the field is readable, the orthogonal router does not run its search. It
draws `start → stub out of the bound side → elbows → stored bends → elbows →
stub → end` (`routeThroughBends`), then cleans collinear and repeated points
— never a stored bend, even one that is not a corner at the moment, or the next
drag would freeze the route without it. The first leg always leaves the source
port in its stub's direction and the last one enters the target port in its
stub's: the stub is skipped only when the first (last) bend already lies
straight ahead along that leg and the route does not turn straight back from
it. The stub is skipped too when the first (last) bend lies on the line
through the port PARALLEL to its side, perpendicular to the way out: the
route then leaves (enters) ALONG the side, straight from the anchor — what an
end segment slid as a whole stores (below). That reading needs no new field:
it is a position of the first bend relative to the port. A shape moved along
the line keeps the along-side leg. A shape moved TOWARD the leg leaves the
bend behind its side, inside its own slab (between the side and the opposite
side): that bend is drawn back on the side's line, so the leg follows the
side instead of the route running back through the shape — only when the leg
from that bend to the next runs along the way out and the next bend lies
ahead of the side, which keeps every leg orthogonal; the stored value is not
touched (recette B4, 2026-12-10). A shape moved AWAY from the leg, past the
bend beyond its far side, or with the anchor switching side, falls back to
the stub and a join, exactly as for a shape moved past its bends. The router
receives the end shapes' bounds for that test alone. Two consecutive points are
joined by a straight leg, one elbow, or — when both single elbows would fold
back over the leg before or after — a two-elbow detour offset by the stub
length. A shape moved past the bends is therefore never crossed backwards
from its own port. Hence:

- the segments between two stored bends never move when a bound shape does —
  only the stubs and joins next to the moved end are recomputed (acceptance
  2);
- every segment stays horizontal or vertical, whatever the stored points.

The router's obstacle set is unchanged (PO decision): avoiding a third shape
is the user's manual move (acceptance 4).

### The gesture

A selected elbowed connector shows one handle at the midpoint of each segment
long enough to grab (`<edgeless-connector-handle>`, hidden on a read-only
store). A horizontal segment drags vertically only, a vertical one
horizontally only. The first drag freezes the drawn bends into the field
(`moveOrthogonalSegment`).

An END segment moves as a whole like the others (PO, recette of 2026-12-09,
replacing a first version that kept a 20-unit stub at the port and inserted
an elbow pair — "it breaks in two"). The anchor stays fixed; the link from it
does not leave orthogonally to the box but runs PARALLEL to the box's side,
directly from the anchor, to the end of the moved segment. A horizontal first
segment leaving a right side, dragged up by `dy`: anchor → up the side →
`(anchor.x, anchor.y + dy)` → the moved segment. Still fully orthogonal, so the
stored format is unchanged. The same holds for the last segment and for ports
on every side. Decided on the open cases:

- **A free end** has no side: its end segment slides the same way, the leg
  from the end being the neighbour that stretches, as for an interior segment.
- **The along-side leg itself**, now a segment parallel to the side, drags
  perpendicular to it like any other: away from the box it becomes an
  ordinary leg out of the port; INTO the box the drag is refused (the route
  stays as it was for those pointer positions) rather than drawn through the
  shape. The handle reads the side each end leaves through from the router's
  own stubs (`ConnectorPathGenerator.orthogonalPorts`), so the rule is the
  router's, not a second guess.

One gesture is one undo step: `captureSync` at pointerdown, the field stashed
during the drag (transient, nothing written per move), popped once at the end
inside a store transaction (the undo manager only tracks the store's origin).
A click that does not move writes nothing; the drag re-checks `readonly`.

### Shortening a detour

A double-click on a segment handle replaces the detour that segment makes
between its two neighbours by the shortest orthogonal link, ONE corner
(`shortenOrthogonalSegment`): for segment `i`, `path[i-1]` and `path[i+2]`
stay and what lies between them becomes an L. Of its two corners the one
kept leaves the source and enters the target as a port allows (outward or
along the side, never back through its own shape), then gives the shorter
path once collinear legs merge and a leg folding back over the previous one
is dropped (such a corner only shortens further), then, on a tie, moves the
clicked segment least. A first or last segment has the port as its fixed end.
When the link is no shorter than what is drawn — a Z or a staircase, no
detour — nothing is written; when it leaves no bend at all (the two ends
aligned), the key is removed and the connector takes the automatic route.

One gesture, one undo step (`captureSync` before the single write), a
read-only store writes nothing, an unchanged route is not written. The
handle's pointerdowns never reach the canvas (the drag stops them), so the
canvas never counts a double-click there, and the native `dblclick` is
stopped on the handle: the connector's label editor does not open.

### Resetting it

- **Leaving the orthogonal mode** by a local, writeable gesture removes the
  key (`connector-watcher.ts`), so switching back draws the automatic route
  (acceptance 3). Cleared on the way OUT only: an undo of "Elbowed → Curve"
  restores the mode and the route in one transaction that also reads as a
  local mode change, and must keep the route. A remote peer never clears it
  (the author's clear arrives with the sync).
- **"Reset route"** on the connector toolbar (`e.reset-route`, key
  `com.labre.connector.toolbar.reset-route`), shown only when the selection
  holds an elbowed connector with a custom route, removes the key in one undo
  step.

### Following the connector

The points are absolute, so everything that moves the whole connector moves
them: a drag of the connector with its shapes (`moveTo`), a resize or rotation
(`resize`, through the same matrix — applied to the points the connector held
when the gesture STARTED, since the matrix is the gesture's total, the curve's
control point included; a rotation that breaks the alignment is re-joined by
elbows), a paste or duplicate (`clipboard/canvas.ts`, by the paste offset), a
template insertion (`template-middlewares.ts`, by the insertion offset, the
curve's control point included). A stored value that is not a list of finite
points (`isOrthogonalRoute`, in the model so every transform reads one rule)
is not drawn and is left exactly as it is by every one of these. So is a route of more than `MAX_ORTHOGONAL_ROUTE_POINTS` (256) points: the router is quadratic on it, and a hostile peer's 50 000-point route froze every viewer; a segment drag that would store past the bound is refused. `edge.invert-direction` reverses the list, so the line on
screen is unchanged when the ends swap.

## Consequences

- Every existing document is byte-identical and loads unchanged. A connector
  re-routed by this client carries one extra key; an older client ignores it
  and draws the automatic route; it preserves the key on its own writes.
- An older client that switches such a connector to another mode leaves the
  key behind; switching back to Elbowed on this client shows the old route
  again. "Reset route" removes it. Accepted rather than clearing on the way
  in, which would break undo.
- Exports read the drawn path (`absolutePath`: the BPMN export, draw.io
  elbows), so they carry the route the user placed with no change of their
  own (`remote-cascade-connector.unit.spec.ts`).
- A hand-moved route does not avoid shapes moved onto it later: it is the
  user's route.
- Known gap, not fixed here: a pasted CURVED connector keeps the original's
  absolute `curveControlPoint` (the paste translates only the free ends and,
  now, `orthogonalRoute`); a template insertion now moves it.
