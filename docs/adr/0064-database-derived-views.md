# ADR 0064 — Calculated properties, chart and feed views

- Status: **accepted** (2026-12-26). Proposed 2026-12-16.
- Decider: the product owner (comment on finding 15 of the cloud review,
  2026-12-26).
- Scope: database engine, block and editor. **Red zone** (additive stored format).
- Related: [ADR 0035](0035-core-database-bundle-and-panel-seams.md) (bundle boundary),
  [ADR 0062](0062-relation-and-rollup-columns.md) (derived values), P0 (complete readable views).

## Context

An author can reference a property after it has been renamed. A reader can
lose access to a row after a calculation. Persisting a formatted result, the
body of a feed card or a chart option tree in the document would put one
reader's data into another reader's session. Resolving names at every read
would also silently rebind a calculation to an unrelated column.

## Decision

The product owner approved the storage contract for calculated properties,
charts and feeds. Store definitions and presentation settings. Derive results
for each reader and keep time series with the host. The release checks below
still apply.

Use the existing string discriminators of columns and views. Add the column
kind `formula` and the view kinds `chart` and `feed`. Existing documents
need no rewrite. An absent configuration means unconfigured. Opening a view
must never repair it by writing defaults. Keep identifiers stable on rename.

A formula definition v1 holds the expression bound by property id and its
direct dependencies. Resolve the expression against the current schema
before accepting an edit. Detect cycles, including indirect ones. The host
provides values under the current reader's permissions. A missing dependency
is an error. Empty input and numeric zero remain distinct. Formula cells
are derived and read-only. The schema contains the definition and no computed
cell value. The expression language uses its own interpreter.

A chart stores presentation and a versioned query referencing the current
view and source. No series, contributing row ids, hidden labels, generated
HTML, callbacks or ECharts option objects are persisted. Apply the same
membership, filter and hydration checks as the table. The chart renderer is
loaded on demand. A map requires explicit latitude and longitude assignments,
uses longitude first in its geometry, and never sends coordinates off device.

A feed displays the current view's rows. The host may authorize and resolve
a page excerpt or open its existing thread. A preview is ephemeral. Reading
position and expansion are personal and do not write to the source.

Time-series calculations operate on a host-owned revision. A position is
an instant or an elapsed duration in milliseconds. Each reading references
stable rows. A personal choice of reading is independent of the shared view.
A host must check rights, scope idempotency keys to an actor and source,
and commit conditionally against the current revision. Never publish the
authoritative series state as a reader response. No new Yjs storage for
the series is introduced by this decision.

## Authoring and navigation

The formula editor uses the property menu's original anchor, which survives
the dismissal of the menu. Its height depends on available space. Filtering
suggestions or reporting a syntax error must leave the input in place.

A reading picker shares the toolbar with the view controls. A host that
draws the new-record menu may offer the optional new-reading callback for
the current view. The primary action still adds a row. Views without that
menu keep the action in the reading picker.

Feed and chart are creatable, so "+" and the Layout picker offer six
layouts; the picker keeps its rule of one row on a wide screen and tiles two
by two on a phone, six then taking three lines.

Charts use the standard filter, sort, search and view settings. The chart
configuration replaces the new-record action. The map uses two independent
numeric property identifiers and permits swapping the axes. Pan and zoom
belong to the reader. A zoom command updates the geographic layer and its
points together. The offline land outline is generalised for a world view.
Project both the Natural Earth land and the original WGS 84 point coordinates
using spherical Equal Earth. Drag and pinch are local to the map. A plain
wheel gesture continues to scroll the document. Show the source in the
method details and rejected rows in the data table.

A numeric reading chart can opt into `splitByRow`. The default remains one
aggregate line, preserving existing views. Read each period once for all
allowed, filtered records. Emit a sequence per record with explicit gaps
for absent observations. Resolve titles at display time and use stable
record and period identifiers for drill-down. Refuse more than 100 lines
or 10,000 points before allocation. Filtering reduces this cost without
silently discarding data. Threshold changes require explicit confirmation.

## Featured passages and surface links

Following [ADR 0038](0038-thread-marks-seam.md), the optional `FeaturedExtension` registers a selection
gesture and markers. The host resolves current access, contributors and the
event distributed to existing conversations. A feature references stable
block or frame ids, never an excerpt snapshot. Re-read the live document
before rendering. Missing targets have no fallback text. An activated link
in a surface preview delegates navigation to its own host and must leave the
canvas in reading mode.

One exact set of blocks or one frame is a shared highlight. The author is
creation metadata. A host supplying `unfeature(id)` and `canRemove` on an
entry allows a second gesture to remove that highlight for all readers.
A single block and its containing group remain independent targets.

A page marks a passage with a left bar and a flag after the discussion count
in the right gutter. A canvas places the flag outside the frame at the top
left, away from the discussion count. A passage shown in a canvas note keeps
its left bar, its flag on the left as a frame's, since the note's discussion
holds the block's top-right corner; both follow zoom and pan, and the way
back fits the passage in its note, at 100% at most, and selects it, so a host
already on the canvas stays there. Hosts can set `--labre-featured-color`
on the editor host to tint the flag, the bar, the outline and their soft halo.
The default follows the focus ring or primary colour. The document stores
no presentation settings for these marks.

## Compatibility and release

Older hosts must preserve unrecognized descriptors and decline edits they
cannot represent. A missing renderer, unavailable source or unsupported
version must never replace a saved configuration or display a stale result.
Read and write compatibility, import and duplication, permission changes and
rollback are release checks before enabling these writers in production.
The library exposes pure evaluation separately from browser rendering so
non-DOM consumers can share the language without mounting an editor.

## Follow-up from the December 16 acceptance session

An authorized editor can change a measurement in any displayed period.
The host lists readable candidates in availableRows for an older period
and handles add-row against that period and the current revision. A newly
included row has no measurements until someone enters them. Source rights,
row rights and locks still apply at write time.

The chart query also supports pie and treemap shares, scatter and quadrant
coordinates, Tukey distributions, circular graphs, chords and Sankey flows.
The graph and chord builders intersect links with readable targets before
counting. Temporal flows join adjacent readings by row identity. Missing
rows interrupt the flow. A weighted transition uses the destination reading.
The renderer resolves the editor icon palette in the active theme and
reserves the plot footprint while waiting for data or the drawing engine.

## Number chart presentation

A chart may carry an optional `numberDisplay` object alongside its other
presentation settings. Its optional plain text `description` (up to 240
characters), `unit` (up to 24 characters) and positive finite numeric
`target` are written by the editor. The optional boolean `hideDescription`,
`hideUnit` and `hideTarget` fields preserve the values while hidden. The
number itself stays derived and cannot be overwritten by the label editor.
No presentation value changes the operation, source, result or permissions.
Readers ignore these settings on other chart types. Missing fields preserve
the default rendering. No migration is needed. The API accepts the same
declarative settings and never accepts HTML or renderer callbacks.

## Maps by geographic area

An optional mapDisplay field on a map stores the mode (points, clusters
or pies), level (auto, continent, country or region), scope (zoneId), a
categoryId for slices and an optional numeric weightId. The defaults show
individual points worldwide. Categories are exclusive so each row contributes
to one slice. With no weight each row counts once. With a weight, zero
contributes zero. The accessible table and drill-down use exactly the same
groups as the map. A row outside the requested area or without a matching
polygon is reported separately. An area with no subdivisions keeps the
country level. No administrative boundary is inferred from proximity.

A versioned, public-domain Natural Earth atlas is loaded on demand, locally.
Point-in-polygon uses WGS 84 before Equal Earth projection. Never send
coordinates, category values or view bounds to a tile or geocoding service.
Coordinates near a simplified coastline or disputed boundary can be
unclassified or fall on either side. Use this map for visual summaries.

The initial viewport fits the admitted points (or the selected parent area
for an area breakdown). Zooming can reveal country and subdivision borders
and change automatic grouping. A fixed level keeps its totals stable. Pan,
zoom and selection of the active level in auto mode belong to the viewer.
Recentring restores that initial viewport. For unattended calculations
an explicit level reproduces a zoom level. Neither a viewport nor a
calculated total is persisted in the document.
