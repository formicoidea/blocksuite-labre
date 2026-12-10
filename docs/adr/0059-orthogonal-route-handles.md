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
it. Two consecutive points are joined by a straight leg, one elbow, or — when
both single elbows would fold back over the leg before or after — a
two-elbow detour offset by the stub length. A shape moved past the bends is
therefore never crossed backwards from its own port. Hence:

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
horizontally only. The first drag freezes the drawn bends into the field;
dragging an END segment keeps a short piece at the end (20 units, less on a
short segment) and inserts the elbow pair that keeps the path attached to its
shape (`moveOrthogonalSegment`).

One gesture is one undo step: `captureSync` at pointerdown, the field stashed
during the drag (transient, nothing written per move), popped once at the end
inside a store transaction (the undo manager only tracks the store's origin).
A click that does not move writes nothing; the drag re-checks `readonly`.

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
