# ADR 0060 — Connector line jumps at crossings

- Status: **accepted** (2026-12-09)
- Deciders: the product owner, on the backlog ticket "Connector bump mode (line
  jumps at crossings, network diagrams)", 2026-12-09: three modes Flat / Bump /
  Gap; the red-zone field approved with this ADR.
- **Red zones**: `packages/affine/model` (one optional stored field on the
  connector element, `crossing`). Every existing document stays loadable and
  byte-identical; see _What stays loadable_.
- Related: ADR 0020 (the precedent for an optional connector field absent by
  default), ADR 0031 (user layers and the three visibilities: what "below" and
  "painted" mean), ADR 0025 / 0032 (the SVG export replays the canvas
  renderer), ADR 0023 (every displayed string through a key).

## Context

Network and architecture diagrams draw many connectors that cross without
meeting. Two lines crossing flat read as a junction; the convention of
draw.io, Visio and every circuit editor is the **line jump**: the connector on
top hops over the one below it (a half circle, "bump"), or its stroke is
interrupted across it ("gap"). The PO's acceptance:

1. a bump-mode connector ABOVE another (z-order) draws a bump where it crosses
   a connector BELOW it;
2. a bump-mode connector BELOW another does not bump where it crosses the one
   above;
3. changing the mode instantly changes the behaviour at every crossing;
4. one bump per crossing.

The mode is a property of one connector (a user marks the trunk lines, not
the board), so it is stored on the connector, and every viewer must draw the
same hops: a stored field, red zone.

## Decision

### 1. One optional stored field, absent = flat

`ConnectorElementModel.crossing?: ConnectorCrossing`, with
`ConnectorCrossing = 'bump' | 'gap'` (`model/src/consts/connector.ts`,
`CONNECTOR_CROSSINGS` in menu order).

- **Flat is the absent key**, not a third value. A new connector writes
  nothing (`@field()` `init` skips `undefined`), and choosing Flat again
  CLEARS the key (`clearField('crossing')`), so a connector that never hops,
  or hopped and was set back, stores exactly what a connector stored before
  this ADR.
- The values are **append-only**. A renderer that meets a value it does not
  know (a newer client's) draws flat.
- Pure paint: nothing is derived from the field and nothing is written when a
  crossing appears or disappears. The hops are recomputed from the geometry on
  every paint.

### 2. Who is "below"

A connector hops over the connectors that:

- meet its bound (`grid.search(elementBound)`);
- this viewer sees painted (`isPainted` with `gfx.localVisibility`: the stored
  `hidden`, the local hide and "Hide for everyone" are all honoured, ADR 0031
  §8 — a hidden connector is not jumped);
- the canvas paints **strictly below** it. Paint order is
  `layerManager.layers` flattened, which already applies user layers (ADR 0031) and groups; it is read through a rank table built once per change of
  the stacking (`layerUpdated`) rather than `compare` per pair, which walks
  user layers and group chains on both sides.

The mode of the connector below does not matter: a flat connector below a
bump connector is jumped; a bump connector below a flat one draws nothing.

### 3. The geometry (`element-renderer/crossings.ts`, pure)

Polylines in, hops out:

- a hop only where two segments CROSS at a point; parallel or overlapping
  segments get none;
- none within `r` of either end of this path or of one of its corners (a
  hop would straddle the corner); at an end that carries a head (endpoint
  style other than `None`) the hop starts past the head, whose length is at
  most `DEFAULT_ARROW_SIZE × strokeWidth / 2`; none within `r` of an end of
  the other connector (a connector that ENDS on this one is a junction);
- where the other connector meets this segment at one of its own vertices, a
  hop only if its neighbouring vertices lie strictly on either side: a shared
  trunk, a connector that joins and leaves along this one, or one that touches
  it and turns back does not cross it, and a real crossing at a vertex counts
  once;
- crossings closer than `2r` on one segment merge into one wider hop, so two
  half circles never overlap;
- `r = max(6, 2 × strokeWidth)`, capped at `7.5 × strokeWidth`, the margin of
  the label clip the renderer draws the stroke inside; a stroke width that
  gives no positive radius plans no hop;
- a work budget: a plan that would test more than `MAX_SEGMENT_PAIRS`
  (20 000) segment pairs draws flat, so a hostile shared document cannot
  freeze the paint loop; a per-connector plan cache keyed on path revisions
  is the way to raise it.

A bump is a quarter circle up, a straight top when merged, a quarter circle
down; it always rises toward the top of the screen (toward the left on a
vertical segment), whatever direction the connector runs, so a bundle of
parallel lines hops the same way. A gap is a `moveTo` across the hop.

### 4. Painting and exports

The canvas renderer (`element-renderer/index.ts`) traces the plan instead of
the plain polyline. The PNG export and the SVG export replay that renderer
(svgcanvas records `arc` as an SVG arc), so both draw the same hops.

A connector is repainted per stacking canvas; when a connector's `xywh`,
`path` or `mode` changes, `ConnectorCrossingRepaintWatcher` refreshes the
hopping connectors that meet its old or new bound, which may sit on another
canvas layer. A change of stacking or visibility already repaints everything.

### 5. The toolbar

A "Crossings" menu in the connector contextual toolbar, after "Connector
shape": Flat / Bump / Gap, keys `com.labre.connector.toolbar.crossing.*`. It
applies to the whole selection, framework typed edges included (same toolbar),
in one undo step, and writes nothing when the choice is already the current
one. Read-only stores write nothing. A value this client does not know (one
appended by a newer client) shows as Flat and is preserved: picking Flat on it
is a no-op, never a `clearField`.

## Scope of v1, and what it deliberately leaves out

- **Curved connectors** never hop and are ignored as "below": a bezier is not
  a polyline (ponytail: sample it).
- **Hand-drawn (`rough`) connectors** do not hop: rough.js draws its own
  jittered polyline (ponytail: split the run at the hops).
- **The DOM renderer** (behind `enable_dom_renderer`, off by default) draws
  flat (ponytail in `connector-dom/index.ts`).
- **Not a remembered style**: the last-used connector style
  (`EditPropsStore`, `ConnectorSchema`) has no `crossing`, and drops it, so
  the next connector drawn is flat. Line jumps mark particular lines, not a
  house style; adding the key to the schema later is a non-breaking change.
- **Exports of a selection** hop over a connector below even when the export
  leaves that connector out: "below" is read from the canvas, not from what
  is exported.
- **Interchange formats** (draw.io, BPMN, PlantUML, Mermaid) neither read nor
  write the field.

## Consequences

- One more stored key a future reader must accept; it is optional and its
  absence keeps the previous drawing, so no migration and no schema version.
- An older client (4.11 and before) ignores the key and paints the connector
  flat; it leaves the key in place when it edits the connector, and its
  copy and duplicate carry it (`serialize` is the Y.Map, and unknown props
  are preserved on write, PR #73), so the hop comes back on a newer client.
- Painting cost: one plan per hopping connector per paint of its layer, held
  by a budget test (500 crossing orthogonal connectors, all in bump mode,
  under `FRAME_BUDGET_MS = 16`, `crossings-below.unit.spec.ts`). Flat
  connectors, the default, pay nothing.
- `GridManager.search`'s caller audit gains a "paint, line jumps" row.

## What stays loadable

Every document. A document without the key is unchanged; a document with it
opens everywhere — older clients draw flat, this one draws the hops.
