# ADR 0045 — Headless toolbox: a framework's toolbar items as pure builders

- Status: **accepted** (2026-10-27, approved by the maintainer with the first
  framework, C4)
- Deciders: Mathieu Jolly
- Related ADRs: [0012](0012-framework-interchange-and-foreign-preservation.md)
  (P3: readers are pure and editor-free; the materializer contract),
  [0008](0008-command-registry-foundation.md) (one descriptor per action),
  [0023](0023-every-displayed-string-through-a-key.md) (a creation site writes the
  resolved seed).
- **Not a red zone**: no schema, no stored field, no enum value, no publish
  script changes. The builders write the props the toolbar already writes.

## Context

A host with no editor — the Labre workspace connector, which lets an outside
model draw on a canvas over MCP, and labre-mcp — must be able to place the
very elements a user places from a framework's toolbar: a C4 container with
its three written tiers and the group that holds them, a BPMN gateway with
its outside label, an EDGY person, a context map's bounded context. Asked for
a C4 diagram, a model that cannot reach them draws rectangles and texts that
imitate them, and the app reads that drawing as nothing: no rules, no
reading, no export, no morph.

Two things stand in the way today:

1. **The composites are assembled only in the editor.** Each toolbar action
   (`createC4Node` in `gfx/c4/src/actions.ts` and its siblings) builds the
   node, its texts and its group inline, around three editor-only reads: the
   viewport centre, `translateKey(std, …)` and `gfx.layer.generateIndex()`.
   The preset tables (`c4NodeProps`, `bpmnNodeProps`, …) give the node alone.
2. **The readers cover three frameworks.** Wardley (OWM), BPMN (XML) and UML
   (PlantUML, XMI, draw.io) have editor-free readers (ADR 0012); C4, EDGY,
   Cynefin and the DDD boards have none, and some have no standard language
   to read.

## Decision

### Every toolbar item is a pure builder in the framework's editor-free entry

Each framework exports, from its `./interchange` entry (the editor-free graph
`interchange-headless.unit.spec.ts` holds), a **toolbox**: the list of its
toolbar items, each with a builder

```ts
build(at: { x: number; y: number }, texts?: Record<string, string>)
  => SerializedElementProps[]
```

that returns the elements the toolbar would create, in painting order, with
local `id`s and the group LAST — the exact contract a reader's result already
follows (ADR 0012 D3, `materializeInterchangeImport`). `at` is the top-left of
the item's box; `texts` fills its named text slots (a C4 component's `title`,
`typeLine`, `description`), and an absent slot takes the English fallback the
toolbar's seed resolves from.

Relations are toolbox items too: `link(kind)` returns the connector props of
one of the framework's relation styles (C4 relationship, BPMN sequence flow,
UML composition…), ends left to the caller.

### The editor action calls the builder

The toolbar action keeps what only an editor has — the viewport centre, the
translated seeds, the layer index, the selection — and gets the elements from
the builder. There is ONE assembly of a composite, which is what keeps a
component drawn by a host and one drawn by hand the same element (the reason
`presets.ts` exists, extended from one node to the whole artefact).

### What a toolbox does not do

- **No layout.** A builder places one item at the point it is given. Where
  things go on a board is the caller's (a human's pointer, a model's
  coordinates), never a builder's guess.
- **No translation.** A builder writes the texts it is given or the English
  fallback; resolving a seed in the host's language stays at the editor's
  creation site (ADR 0023).
- **No persistence.** A builder returns props; the caller writes them, through
  `surface.addElement` or the materializer.

### Rolled out framework by framework

C4 first (the PR that carries this ADR), then BPMN, EDGY, the DDD boards,
Cynefin/estuarine, Wardley's composites (market, pipeline, Porter) and UML.
A framework without an `./interchange` entry gains one for its toolbox. The
mind map is out of scope: its layout needs text measurement, which a server
does not have; it gets its own decision (amendment of 2026-11-10 below).

## Consequences

- A host draws any toolbar item without an editor, through the published
  `./interchange` entry, and gets the same elements as the toolbar.
- A parity test per framework holds the editor action and the builder to the
  same props (the action calls the builder; the spec asserts the builder's
  output against the preset tables and the role table).
- `interchange-headless.unit.spec.ts` keeps every toolbox out of the editor
  graph; a builder that needs the editor fails it.
- The toolbox list is data a host can show: item id, label key and fallback,
  text slots.

## Amended 2026-10-27 — the DDD boards build from `ddd-shared/headless`

**Red zone: publish script, awaiting the maintainer's approval.** This
amendment changes `scripts/build-bundles.mjs` and widens the allow-list of
`interchange-headless.unit.spec.ts`; neither is merged without the
maintainer's explicit approval.

The three DDD boards (Context Map, Core Domain Chart, Event Storming) draw
their artefacts from one shared package, `@labre/affine-gfx-ddd-shared`
(published as `labre-ddd-shared`): the palette tables (`CM_BUBBLE`,
`CM_RELATIONSHIPS`, `CLOUD`, `ES_STICKIES`, `CD_SUBDOMAINS`,
`TEAM_TOPOLOGIES`…) and the prefabs that place a sticky, a bubble, a dot, a
marker or a cloud. A board may import `ddd-shared` and never another board,
so the one assembly of each artefact this ADR asks for can only live there.
Its package index loads the editor (the prefabs need `std`, the senior button
is Lit), so a board's `./interchange` could not reach it.

Decided:

1. `ddd-shared` gains a `./headless` entry: its tables (`shared/consts.ts`)
   and the pure element builders (`shared/elements.ts`: `stickyElements`,
   `bubbleElement`, `dotElements`, `markerElements`, `cloudElements`,
   `dddConnectorElement`, `dddShapeElement`). The prefabs write what these
   return, adding only what an editor has (the viewport centre, the group
   command's "Group N" title and user layer). The package index re-exports
   all of it unchanged.
2. `interchange-headless.unit.spec.ts` allows `packages/affine/gfx/ddd-shared/`
   in a framework's `./interchange` graph, and bundles `ddd-shared ./headless`
   as an entry of its own, held to the same rules (no Lit, no store, no DOM).
3. `scripts/build-bundles.mjs` maps a shared bundle's SUBPATHS for the
   framework bundles, not only its root: `@labre/affine-gfx-ddd-shared/headless`
   becomes `@formicoidea/labre-ddd-shared/headless`. `buildShared` already
   published every `exports` key of the package; the rewrite table was the
   only thing missing, and without it the release would refuse the board's
   import.
4. `LABEL_COLOR`, `LABEL_FONT` and `LABEL_FONT_SIZE` move to an editor-free
   module of the surface (`extensions/legend-label.ts`) exported on
   `./interchange`, re-exported unchanged by `legend.ts`.

Rejected: a copy of each board's tables in the board, held by a parity test.
Three copies of the palettes, plus the cloud's outline generator, to avoid a
rewrite table line; and the copies would not be the one assembly this ADR
asks for.

The Context Map ships its toolbox with this amendment; the Core Domain Chart
and Event Storming follow on the same entry.

## Amended 2026-11-10 — the mind map: a builder with the measure injected

**Not a red zone for the stored format** (no schema, no stored field, no enum
value: the builder writes the props the toolbar's mind map already writes). The
allow-list of `interchange-headless.unit.spec.ts` stays `zod` (amendment of
2026-11-12 below). Issue #662.

The mind map was left out above because its layout needs text measurement. It
is the last canvas tool a host with no editor cannot place (the Labre
connector's frameworks bench refused it every time), and the measurement is the
only part a server lacks: `layout` (`gfx/mindmap/src/view/layout.ts`) is pure
geometry over the nodes' sizes, and only `fitContent` reads a canvas and the
DOM.

Decided:

1. `@labre/affine-gfx-mindmap/interchange` (core:
   `@labre/affine/gfx/mindmap/interchange`) exports `buildMindmap(tree,
options)`. It returns one `shape` per node, in tree order, with the style
   getter's node props (the root style for the root, `getNodeStyle` by path
   below it), sized as `fitContent` sizes it, placed by the view's own
   `layout`, then the `mindmap` element whose `children` name the nodes by
   local id. Same contract as a toolbox item and a reader: members before the
   composite, local ids, nothing persisted.
2. **The text measure is the caller's, and required** (`MindmapTextMeasure`:
   the width of a line, and what one line adds to a node's height, the line
   height plus its gap as `measureTextInDOM` gives them to `fitContent`, in
   the style's font). A measure that answers no size (`NaN`, negative,
   infinite) throws `MindmapMeasureError` rather than store a wrong box. The
   library ships no font metrics; an estimate here would store sizes that are
   wrong without saying so. A server passes an advance-width table of the
   style's font; the integration spec passes the browser's own measure and
   holds the result to the editor's layout node by node
   (`mindmap-headless.spec.ts`).
3. `layout.ts` is typed against a structural node (`LayoutNode`), which the
   editor's `MindmapNode` satisfies; its algorithm is unchanged.
4. `style.ts` loads no lodash (`applyNodeStyle` moves to `apply-style.ts`,
   still on the model index), and joins `@labre/affine-model/headless`. Its
   colours come from the model's theme, so a builder stores the colours the
   toolbar stores; that theme carries its own palette values (amendment of
   2026-11-12 below).
5. `materializeInterchangeImport` rewrites a `mindmap`'s `children` keys and
   their `parent` onto the minted ids, as it rewrites a group's `children`.
6. Two copies, each held to its original: `wrapMindmapText` is `wrapText`
   (`affine-gfx-text`) with the injected width in place of the canvas, quirks
   included (the trailing space a broken line keeps, the hyphen that ends a
   token, the long word cut one character at a time), held line for line to
   the real function by `mindmap-headless.spec.ts`; `mindmapChildIndex` is the
   key sequence `fractional-indexing` hands out from `a0`, held to
   `generateKeyBetween` by the builder's unit spec. Both exist because a
   server's graph may not load the canvas nor that package.
7. Bounds: 500 nodes a map, 2 000 characters a node (`MindmapTooLargeError`,
   whose message names the limits and never the tree's text).

Not done: the branches are local connectors the view draws from the tree, so a
host that previews a built map draws them itself; collapsed nodes; reading
`.mm` or `.opml` with no editor (a reader could sit on this builder).

## Amended 2026-11-12 — the library's theme carries its palette values

**Touches `packages/affine/model` (red zone) without changing the stored
format**: `DefaultTheme` is deep-equal before and after, so every colour the
editor writes into a document is the colour it wrote before.

With the mind map styles in `@labre/affine-model/headless`, the editor-free
graph reached `themes/utils.ts`, which read `@toeverything/theme/v2` at run
time for `getColorByKey` and `pureBlack` / `pureWhite`: the only third-party
package besides `zod` in that graph. The product owner chose not to widen the
allow-list for it.

Decided:

1. `model/src/themes/palette-values.ts` holds the palette entries the theme
   reads (the keys `default.ts` passes to `getColorByKey`, plus the black and
   white `pureBlack` and `pureWhite` read), valued as `getColorByKey` valued
   them: one colour when the dark and light themes agree, `{ dark, light }`
   when they do not. It imports types only. `getColorByKey`, `pureBlack` and
   `pureWhite` read it, and nothing in `model/src` imports the package at run
   time any more.
2. A deliberate copy, held by a parity: `palette-values.unit.spec.ts` checks
   every entry against `@toeverything/theme/v2` (a test may import it), and
   the key list against `default.ts`. A bump of the package that would change
   a stored colour fails there; moving the colour becomes an edit of the copy,
   that is a decision.
3. The editor-free entries load `zod` and the workspace sources only;
   `interchange-headless.unit.spec.ts` refuses `@toeverything/theme` by name.

Consequences: `@toeverything/theme` stays a dependency of the model (its
parity spec) and of the editor packages that read its CSS variables; nothing
changes for a host.

## Amended 2026-12-11 — the Templates catalogue joins the headless surface

**Not a red zone for the stored format**: no schema, no stored field, no seam,
no flag, no publish script change. Every template inserts what it inserted
before; `makeTemplateSnapshot` writes the same markers and the same index keys.

The Labre workspace connector reads each framework's toolbox with no editor,
but not the Templates panel: the categories lived behind the template
package's index (the panel is Lit) and each framework's flag-gated view
extension, and `localize`, the slide masks and `afterInsert` were typed
against a `std`.

Decided:

1. `@labre/affine-gfx-template/catalogue` (core:
   `@formicoidea/labre-core/gfx/template/catalogue`) is the panel's catalogue
   with no editor: `builtInTemplateCategories` (`Other`, then `Slides`, the
   array the panel reads), `loadTemplates`, `templateMatches` (the panel's one
   search predicate), `templateId(category, template)`, which is
   `<category name>/<template name>` in English (the stable identity),
   `localizeTemplate(template, translation?)`, `slideNumberOf`, and the
   snapshot helpers (`makeTemplateSnapshot`, `surfaceText`) a headless category
   is built with.
2. `localizeTemplate` runs the template's own `localize` against a host that
   answers `TranslationProvider` and nothing else, so a seed goes through the
   panel's one path, `translateKey`. Its argument is the `TranslationService` a
   host passes to `TranslationExtension`; without it, every seed is its English
   fallback. The result is always a fresh snapshot, the caller's to mutate
   (placing one rewrites its ids in place), never the shared `content`.
   `translateKey`, `TranslationProvider`, `HEADING_SCALE` and the three chrome
   wordings the templates use join `@labre/affine-shared/headless`;
   `DefaultTheme`, `Color`, `ColorScheme` and `resolveColor` join
   `@labre/affine-model/headless`, where the mind map styles had already
   brought their module.
3. The categories that are hand-composed snapshots ship from their package's
   editor-free entry, the very object the view extension registers: the mind
   map's on `@labre/affine-gfx-mindmap/interchange`, the DDD aggregate's on a
   new `@labre/affine-gfx-ddd-aggregate/interchange`, which the bundle script
   already carries over (`@formicoidea/labre-framework-ddd-aggregate/interchange`).
4. The panel's order is data, held against a mounted editor by
   `template-catalogue-panel.unit.spec.ts`: the built-ins, the category no
   flag gates (Mind Map), each framework's in `FRAMEWORK_DESCRIPTORS` order,
   the auxiliary bundles' in `AUXILIARY_BUNDLES` order, then the host's saved
   frames.
5. Two copies, each held to its original: `makeTemplateSnapshot` writes std's
   two snapshot markers and the `fractional-indexing` key sequence itself (as
   the mind map's `mindmapChildIndex` does), and the slide palette writes the
   note grey as `@toeverything/theme` values it. `numberSlide` writes through
   the surface model with the number as a string (its `propsToY` builds the
   `Y.Text`), so the Slides category loads neither std's identifiers nor yjs.
6. `interchange-headless.unit.spec.ts` bundles `template ./catalogue` and
   `ddd-aggregate ./interchange`, and allows `packages/affine/gfx/template/`
   in an editor-free graph, as it allows `ddd-shared`.

What stays in the editor: `afterInsert` (Slides' slide number, which a
headless placer computes with `slideNumberOf` and writes into the last element
of the snapshot), and the `Saved frames` category, the host's own
`FrameTemplateProvider`. No shipped template carries `assets` or is a sticker.

Not done: the nine frameworks' categories (BPMN, C4, Cynefin/estuarine, the
three DDD boards, EDGY, UML, Wardley). Their templates are derived from the
editor's commands (`templateFromCommand`, `snapshotFromAction`): the snapshot
is recorded by running the command against the surface package's
`recordAction`, which loads the whole editor (about 2 400 modules for
Wardley's, Lit and std among them). Making them editor-free means building
each one from its toolbox's builders, held to its command by
`templates-parity`, one framework at a time.

## Amended 2026-12-11 (second) — the frameworks' composed templates, not their toolbar cards

**Not a red zone for the stored format**: no schema, no stored field, no seam,
no flag, no new displayed string, no publish script change. Every template
inserts what it inserted before: the composed templates moved module, not
content, and the panel lists the very same objects.

The first amendment of today left the nine frameworks' categories out, and
proposed rebuilding each derived card from its toolbox. The product owner
decided otherwise: a card derived from a toolbar command
(`templateFromCommand`, `commandId` set) duplicates the toolbar, and a host
with no editor already places the toolbar through the framework's toolbox on
`./interchange` (this ADR). It reads from the catalogue only what the toolbar
does not draw: the hand-composed templates, worked scenes and example maps.

Decided:

1. Each framework whose panel tab holds a composed template exports, from its
   `./interchange` entry, one headless category per such tab: the composed
   templates only, the very objects the panel lists, under the tab's own
   `name` and `nameKey` (so `templateId` is the panel's id). The view
   extension keeps registering the full category, derived cards included; the
   panel does not change. The composed builders moved to an editor-free module
   the full category imports (`templates/composed.ts`; Wardley's were already
   alone in `templates/maps.ts`), reading the headless subpaths only.
2. What is exposed:
   - Wardley: `wardleyComposedTemplateCategory` — `Wardley/Tea Shop`,
     `Wardley/Kodak inertia`.
   - EDGY: `edgyComposedTemplateCategory` — `EDGY/Facets overview`,
     `EDGY/Customer journey`, `EDGY/Service blueprint`,
     `EDGY/Organisation chart`.
   - Cynefin/Estuarine: `cynefinComposedTemplateCategory` —
     `Cynefin/Decision sorting`; `estuarineComposedTemplateCategory` —
     `Estuarine/Constraint map`.
   - BPMN: `bpmnComposedTemplateCategory` — `BPMN/Simple process`,
     `BPMN/Message exchange`.
   - C4, UML and the three DDD boards (Event Storming, Core Domain Chart,
     Context Map): nothing. Every card of their tabs is derived from a
     command.
3. Left out on purpose, besides every derived card: the four hand-written
   swatches of a command that arms a tool rather than drawing (`kind: 'tool'`,
   so no snapshot can be recorded and they carry no `commandId`):
   `Wardley/Link` (`wardley.linkTool`), `Wardley/Evolution arrow`
   (`wardley.evolutionArrow`), `Wardley/Area (polygon)`
   (`wardley.addAreaPolygon`) and `BPMN/Sequence flow`
   (`bpmn.sequenceFlowTool`). They are toolbar items: a host draws the links
   with the toolbox's builders (`wardleyDependencyElement`,
   `wardleyChangeArrowElement`, `bpmnFlowElement`). The polygon zone has no
   headless counterpart on purpose: `WARDLEY_TOOLBOX` places no prefabricated
   outline (the author clicks the corners), and the card's `afterInsert`
   lowers the zone under the map it lands on, which needs the editor; a host
   places the rectangular zone (`wardleyAreaElement`) and sets its depth
   itself.
4. The rule is held by data, not by a list a host keeps:
   `template-composed-headless.unit.spec.ts` (in `packages/affine/all`) mounts
   the real view extensions and asserts that every card of every framework tab
   is in that framework's headless category (by identity), or has a
   `commandId`, or is one of the four swatches above, whose command must exist
   and be a tool. A composed template added to a tab and forgotten in the
   headless category fails the build; its map of headless categories is typed
   by `FrameworkId`, so a new framework must say what it ships.
   `interchange-headless.unit.spec.ts` holds each graph editor-free.
5. `surfaceYMap` joins `@labre/affine-gfx-template/catalogue` beside
   `surfaceText`: a composed scene groups a node with its name.

The bundles are unchanged in shape: each framework's `./interchange` already
ships (`@formicoidea/labre-framework-<name>/interchange`) and imports only core
subpaths (`/gfx/template/catalogue`, `/model/headless`, `/shared/headless`,
`/interchange`).

## Amended 2026-12-11 (third) — the Wardley polygon area, with the tool's own rules

Product owner decision: a host with no editor draws the polygonal Wardley
area too. It is a tool (`wardley.addAreaPolygon`), not a toolbox item: an item
is placed at a point, a polygon is its corners. So it is a builder beside the
toolbox, `wardleyAreaPolygonElement(corners, name?)` on the Wardley
`./interchange`, and the rules it needs move out of the editor rather than
being restated (PO: a correction, never a workaround).

This supersedes, in the second amendment of 2026-12-11 (point 3), the
statement that the polygon zone has no headless counterpart and that a host
places the rectangular zone instead: a host draws the polygonal zone with
`wardleyAreaPolygonElement`, and sets its depth with `indexOverBackgrounds`
(point 2 below) rather than by itself. The `Wardley/Area (polygon)` card stays
out of the composed headless category: it is still the swatch of a tool, with
no `commandId`, and a host builds the zone from its corners, not from the card.

1. `@labre/affine-gfx-shape/headless` (`polygon-outline.ts`): the polygon
   tool's corner rules (`closesPolygon`, `tooCloseToLastVertex`,
   `polygonVerticesFromClicks`) and its stored outline (`storedPolygonOutline`:
   bounds, normalised vertices, clockwise winding). `PolygonTool` and its
   overlay call them; the builder calls them at zoom 1, so a ring repeating
   its first corner closes there and a jittered corner is dropped, as under
   the author's clicks. Core gains the subpath `./gfx/shape/headless`.
   Fixed in the tool on the way, so both refuse the same outlines: corners
   all on one line (collinear on a diagonal had a box and passed) draw
   nothing. The test is collinearity (the triangles fanned from the first
   corner enclose at most `1e-9` of the box, so exact collinearity and float
   noise; relative, so a small outline drawn at zoom 6 still draws), never
   the net signed area, which a
   self-crossing bowtie nets to zero though the author drew it; the signed
   area only sets the winding. The tool neither starts
   a session nor writes on a readonly store. Its dead smooth-flag and
   control-point reversal is gone; the stored form of a valid outline is
   unchanged (`smoothFlags: null`, no `controlPoints`). So is its discarded
   read of the last-used style: a plain polygon already takes `shape:polygon`
   from the surface's `editProps` middleware, as every shape tool does, and a
   framework activation (a `wardleyNode`) has no last-props key and keeps its
   preset (`polygon-last-style.spec.ts`, integration).
2. `indexOverBackgrounds` and `StackedElement` move to
   `blocks/surface/src/framework-background/stacking-index.ts`, exported on
   `@labre/affine-block-surface/interchange`; `stacking.ts` re-exports them
   for the editor's callers (`lowerWardleyArea`, the frame manager). A host
   gives the zone the depth the editor gives it by calling the same function.
3. `interchange-headless.unit.spec.ts` bundles `shape ./headless`, and allows
   `packages/affine/gfx/shape/` and the `fractional-indexing` package (pure
   string keys, no DOM) in an editor-free graph.
4. `areas.unit.spec.ts` (Wardley) arms the real tool with the real command
   and holds the builder's output equal to the tool's over the same corners,
   a closed ring, near-duplicate corners and a bowtie included.
5. The builder is a trust boundary (its corners come from a connector or an
   agent): more than `MAX_POLYGON_AREA_CORNERS` (1 000, far past a hand-clicked
   outline; 100 000 zigzag corners inside the ceiling synced megabytes of
   `vertices` to every client) checked before any allocation, a non-finite
   coordinate, or a box wider or taller than
   `MAX_POLYGON_AREA_SIDE`, throws a `RangeError`. The ceiling is the widest
   box an author frames on one screen, an 8K screen (7680 CSS pixels) at
   `ZOOM_MIN` (0.1): 76 800 units, a few hundred grid cells, where a 1e8
   box made `GridManager` walk about 1.1e9 cells on every client. The grid
   itself is issue #862. `ZOOM_MIN` is exported on the surface's
   `./interchange` for that.
