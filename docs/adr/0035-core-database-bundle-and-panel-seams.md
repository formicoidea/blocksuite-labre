# ADR 0035 — The core-database bundle: stored databases render in core, the editing chrome ships apart; database panel seams

- Status: proposed
- Date: 2026-10-13
- Deciders: Mathieu Jolly
- **Red zone.** This ADR describes two red-zone changes without making them:
  the bundle scripts (`scripts/build-bundles.mjs`, §4) and new optional fields
  in the stored view data of `affine:database` (`props.views`, §8). Each lands
  in its own PR with a maintainer's approval (issues B14 and B1/B8).
- Relates to [ADR 0008](./0008-command-registry-foundation.md) (commands,
  § Packaging), [ADR 0009](./0009-reversed-flag-contract.md) (flags gate
  tooling, never content), [ADR 0003](./0003-telemetry-bus-and-taxonomy.md)
  (the library emits, the host transports), [ADR 0006](./0006-pivot-properties-provider.md)
  (typed, render-free values read as signals), [ADR 0023](./0023-every-displayed-string-through-a-key.md)
  (every string a key) and [ADR 0034](./0034-panel-seams-and-host-panels-facade.md)
  (one seam per panel the library opens, one façade for the host's panels).
- Host side, in the Labre app (`formicoidea/labre`), never restated here:
  labre ADR-0046 « Objet Base » (the base document, its `labre:sources` map,
  sources and their rows), labre ADR-0047 « Fiche de propriétés » (values in
  SQL, `page_properties`), labre ADR-0002 (the deviations from AFFiNE this
  ADR causes).

## Context

The Labre product is getting Notion-like databases ("bases"): rows are
documents, a database can have several data sources (product owner,
2026-10-13), each view targets one source, the views are Table, Board,
Gallery and List, and a row opens in a side preview, a centred window or a
full page, per view. Property values do not live in any Y.Doc: the host keeps
them in SQL and the library reads and writes them through a seam. The product
owner chose on 2026-10-12 to keep the view engine in the core bundle and to
ship the editing chrome in a new bundle of the library (PRD « Labre v2 :
refonte UI/UX, page system, base system, fils », decision D19 option B, and
its study 2 « bundle core-database »). This ADR fixes the library side.

What the code says at 0.46.1 (`f8272bc`):

- **The engine cannot leave core.** `@labre/data-view` and
  `@labre/affine-block-database` are imported by `foundation/src/effects.ts:31`,
  `blocks/root/src/configs/toolbar.ts:4`, `widgets/toolbar/src/toolbar.ts:1`,
  `widgets/keyboard-toolbar/src/config.ts:2` and `blocks/data-view`. A bundle
  carved out of them would make core import its own dependent, which
  `resolveToVendored` in `scripts/build-bundles.mjs` already refuses.
- **The database block is one gated extension.** `all/src/extensions/view.ts:196-197`
  registers `DataViewViewExtension` under `on('data-view')` and
  `DatabaseViewExtension` under `on('database')`; the latter carries both the
  block view and the slash menu (`blocks/database/src/view.ts`). With
  `{ database: false }` a stored database renders nothing: the known gap of
  ADR 0009's consequences, closed so far for `callout` only.
- **An unknown view throws.** `viewMetaGet` in
  `blocks/database/src/external-data-source.ts:208-216` throws
  `Unknown view type`; the presets are table, kanban and calendar
  (`blocks/database/src/views/index.ts`), and calendar is creatable from the
  slash menu (`configs/slash-menu.ts:52`), so calendar views may be stored.
- **One schema per block.** `ExternalDataSourceBase(model)` reads its columns
  from the block that hosts its views. A database whose views span several
  sources has no place to say which schema a view reads.
- **Read-only on mobile.** `readonly$` includes `IS_MOBILE`
  (`external-data-source.ts:161-162`).
- **A row opens one way.** `database-block.ts:487-489` routes
  `openDetailPanel` to `PeekViewProvider`, with no mode.
- **One host data seam exists.** `DatabaseDataSourceProvider`
  (`blocks/database/src/service/index.ts`), used when the block carries an
  `externalSourceId` (`database-block.ts:179-183`), with a synchronous read
  contract. The Labre app registers its collection source there.
- **View data is an open record per mode** stored in `props.views`
  (`ViewBasicDataType { id, name, mode }` in
  `model/src/blocks/database/types.ts`, plus each preset's data, e.g.
  `data-view/src/view-presets/table/define.ts`). Table and kanban already
  store per-view property visibility as `columns[].hide`.
- **Bundles.** `build-bundles.mjs` vendors every umbrella dependency into
  `@formicoidea/labre-core` except `EXCLUDED_FROM_CORE` (the frameworks and
  `ddd-shared`), and strips each framework's import, registration lines and
  flag from core's copies of `extensions/view.ts` and `flags.ts`.
  `compile-bundles.mjs` and `publish-bundles.mjs` derive their order from the
  emitted manifests (`compile-bundles.mjs:52`, `publish-bundles.mjs:27`).

Every stored database must keep rendering in a host that installs core only
(labre-mcp, the marketing demo, any third party).

## Decision

1. **Content renders in core; the editing chrome ships in
   `@formicoidea/labre-core-database`.** The test: a core-only host shows
   every stored database, every stored view and every value its source
   provides, editable cell by cell. The bundle adds ways to create and
   arrange, never a way to see.

   | Stays in core (`@labre/data-view`, `blocks/database`, `affine-shared`)                                                                                                                                                                                                                                                                   | New package `packages/affine/database-editor` (`@labre/affine-database-editor`)                                                                                                                                                                                                                                            |
   | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | the view engine; the `affine:database` block; every preset that renders stored data (table, kanban, calendar render-only, new gallery and list); the unknown-view fallback; per-view fields; one schema per source; cell hydration; mobile editing; the row-open seam; the properties panel seam; the title band seam and the chips band | the Notion view bar (inline and full page, tabs then "N more"); the full-page database host; "+ view" with its source choice; the "Open pages in" setting; the library's own properties panel element; the data-source picker seam and the entries that call it; its `com.labre.database.*` wordings; its telemetry events |

   Hosts alias the bundle as `@labre/core-database`.

2. **The name is `core-database`.** It is not a `framework-*`: that prefix
   means an entry in `FRAMEWORK_DESCRIPTORS`, with a senior button, a
   `FrameworkId` and a notation; this has none. `core-` says lockstep: it
   pins the exact core version, extends core's own block and is released
   with it. It is not `base` or `base-editor`: "base" is the host's object (a
   document kind with members, rights and a parent), which the library does
   not know. Library identifiers say `database`, never `base`. The workspace
   directory says what it holds (`database-editor`); the published name says
   where it sits.
3. **Dependency rule between bundles.** `labre-core-database` depends on
   `@formicoidea/labre-core` at the exact version and on no other bundle;
   core never imports it (already a build error); no framework bundle and not
   `ddd-shared` imports it, and it imports none of them. A seam identifier
   lives in the lowest package that reads it, so the bundle may call a core
   seam and core never needs the bundle. What both need goes in core.
4. **The bundle script change (B14, red zone, described here, written in its
   own PR).**
   - `packages/affine/all/src/frameworks.ts` gains a third data-only list,
     `EDITOR_BUNDLES`, with one entry: `bundle: 'core-database'`,
     `pkg: '@labre/affine-database-editor'`, `dir: 'affine/database-editor'`,
     `info: 'coreDatabaseBundle'`, and two extensions, an always-on
     `DatabaseEditorViewExtension` (view bar, full-page host, panel element)
     and `DatabaseEditorToolingViewExtension` under the `database` flag
     (creation entries).
   - `build-bundles.mjs` reads it like `AUXILIARY_BUNDLES`: the package joins
     `EXCLUDED_FROM_CORE`; its import and registration lines are stripped from
     core's copy of `extensions/view.ts` and its group from `translations.ts`,
     as for a framework; **its flag is not stripped from `flags.ts`**, because
     `database` is core's own key and core's creation tooling still reads it.
     That one difference is why it is a separate list and not an
     `AUXILIARY_BUNDLES` entry, whose flags the script strips.
   - The emitted manifest: `exports` `.`, `./view` and `./descriptor` (the
     multi-extension descriptor shape), `dependencies`
     `{ '@formicoidea/labre-core': VERSION, …third-party }`, and the
     `LICENSE` through `copyLicense`. If the bundle contributes command
     descriptors it ships a data-only `./commands-manifest`, checked like a
     framework's.
   - `compile-bundles.mjs` and `publish-bundles.mjs` need no change: they
     order from the manifests, so core-database compiles and publishes after
     core.
   - The umbrella `@labre/affine` registers both extensions in
     `extensions/view.ts`, so the playground and the integration suite
     exercise them; only core's published copy loses them.
5. **No new flag key.** B4 splits the database the way `callout` was split:
   an always-on `DatabaseRenderViewExtension` (block view, presets, cells,
   row opening) and `DatabaseViewExtension` under `database` (slash entries,
   view creation); `data-view` the same. The bundle's two extensions follow
   the same line under the same key. The host's kill switch on creating a
   database is not a library flag: it is whether the host passes
   `createDatabase` to the picker seam (§9c). When the host fills that
   seam, the slash entries that create a database ("Table View" and its
   siblings, `configs/slash-menu.ts`) call `createDatabase` instead of
   inserting a native inline database, then insert a linked view of what the
   host returns: a native database is no longer offered for creation but
   every stored one still renders (labre ADR-0046). Without the seam, the
   entries behave as in 0.46.
6. **An unknown view degrades to a table; calendar is render-only.**
   `viewMetaGet` never throws: an unknown `mode` renders through the table
   preset over the source's properties, its stored data is never rewritten
   (nothing is written on load), its view settings are read-only and its tab
   says "Shown as a table" (a key). `views/index.ts` splits renderable from
   creatable presets: calendar stays renderable and leaves every path that
   creates one: the slash entry (`configs/slash-menu.ts:52`), "Create …" in
   the views bar (`data-view/.../views-bar/views-view.ts:139`, which lists
   `viewMetas`), the Layout switch (`.../view-options/view-options.ts:260`)
   and the conversions into calendar (`view-presets/convert.ts:31-40`); the
   conversions out of calendar stay, so a stored calendar can become a table
   or a board; a timeline was never a preset here, so a
   stored `timeline` takes the unknown path. Guard
   `unknown-view-fallback.unit.spec.ts` (`blocks/database`, B3): a block with
   views `calendar`, `timeline` and an invented mode mounts without throwing
   and its `props.views` is deep-equal before and after; a parity line holds
   creatable ⊂ renderable, and no menu (views bar, Layout, conversions)
   offers `calendar` as a target.
7. **One schema per source (B1).** `ExternalDataSourceBase` becomes
   `HostedDataSourceBase(hostModel, resolveSource)`: the views stay in
   `hostModel.props.views`; a view names the source it reads by an optional
   `sourceId` in its view data; absent, it reads the block's single implicit
   source, which is every database stored today. `resolveSource(sourceId)`
   returns that source's schema owner (an `affine:database` block model) and
   its rows. Where the host keeps its sources and their schema blocks is the
   host's format (labre ADR-0046): the library never reads a `labre:*` key.
   An inline linked view keeps using `externalSourceId` plus the per-view
   `sourceId`; no new block prop, no new flavour.
8. **Stored view-data fields (red zone, B1 and B8).** Appended as optional,
   `undefined` by default, never written on load: `sourceId?: string` and
   `openIn?: 'side' | 'center' | 'full'` (append-only; absent reads `side`).
   Gallery and list store per-view visibility in the shape table and kanban
   already use, `columns[].hide`. A 0.46 client ignores the new fields; an
   older client meeting a `gallery` or `list` view takes its own unknown-view
   path (a throw before B3 ships, which is why B3 ships first).
9. **The seams the host fills.** Each adds its row to
   `docs/integrate/04-host-seams.md` and a test that mounts without it, in the
   PR that ships it.
   - a. **Open a row** (B9): `DatabaseOpenRowExtension({ open(req) } | null)`,
     in core (`blocks/database`), because core's row click reads it.
     `req = { docId, mode, newTab }`; `mode` is the view's `openIn`;
     Ctrl/Cmd-click sends `full` with `newTab: true`. Read only when the
     source says its rows are documents (`rowsAreDocuments`, read-only, on the
     hosted source); a block-backed row keeps the detail
     panel.
   - b. **Properties panel** (B10): `PropertiesPanelExtension({ open(req), close } | null)`,
     in core (`affine-shared/services`), shaped as ADR 0034 §1, one panel
     with a typed request like the catalogue's `open(owner)`.
     `req = { scope: 'page', docId }` (the chips band's button) or
     `{ scope: 'source', docId, blockId, sourceId, viewId? }` (the view bar,
     the view settings). The library's own panel element ships in the bundle;
     a host mounts it in its left sidebar, or draws its own and calls the
     verbs §10 adds to `@labre/affine/host-panels`.
   - c. **Data-source picker** (B12):
     `DataSourcePickerExtension({ list(), createDatabase?(), createSource?(databaseId) } | null)`,
     in the bundle (only the bundle reads it). `list()` returns a signal of
     `{ id, title, sources: { id, title }[] }[]`. Callers: the "Linked view of
     a database" entry, the creating slash entries (§5) and "+ view" ("on an
     existing source" or "with a new source").
   - d. **Title band** (P1, before B1): `TitleBandExtension(service)` /
     `TitleBandProvider`, in core (`affine-shared/services`), the one seam
     that feeds the band under the page title and in the note header. Its
     property sheet, read:
     `sheet$(docId)` returns a signal synchronously, `loading`, `ready`,
     `missing` or `error` as in ADR 0006; `ready` holds the ordered visible
     properties `{ id, namespace: 'workspace' | 'database', name, type, data, value, readonly }`
     where `type` and `data` are a data-view property type and its config and
     `value` the JSON a data-view cell holds, so a chip and a cell render with
     the same property preset. Visibility is resolved by the host; a visible
     property with no value comes back with an empty value and draws an empty
     chip. Write: `set(docId, propertyId, value): Promise<void>`; the library
     shows the pending state and never applies the value itself, the host's
     store does and owns the rollback. Optional `add(docId)` (the "+") and
     `collapsed$(docId)` / `setCollapsed(docId, v)`. The library never learns
     where values live. Not `PivotPropertiesProvider` (ADR 0006): that seam
     is keyed by an element's `pivotDocId`, read-only, with its own value
     union; the sheet is keyed by a document, written, and speaks the
     data-view property types. A row's values thus reach the library twice,
     through its sheet (the chips) and through the database's source (the
     cells): the host backs both with one store, the library never caches
     either.
     The band takes one more host row, optional: `notShown$(docId)`, a signal
     of `{ docId, title }[]`, the child pages this document holds but does
     not display (labre ADR-0045). The library reads it **in the canvas view
     only** and draws it in the note header as a "Not shown in this
     document" row (a key) of page links that open through the
     linked-document path. In the page view the library never draws it: the
     host draws that row under the title itself, so a document never shows
     two. The host decides what belongs there; the library never computes a
     parent or a child. Absent or empty, no row.
   - e. **Cell hydration** (B2), a widening of the `DataSourceBase` contract
     rather than a seam: `cellStatus(rowId, propertyId)` is `ready`,
     `pending` or `error`; `valuesState$` is a signal of
     `{ status: 'loading' | 'ready' | 'error', since }`; optional
     `retryValues()`. The base class answers `ready` always, so the inline
     source and every 0.46 host source are unchanged. A pending cell draws a
     skeleton; filter and group counts show an ellipsis until `ready`; after
     3 s a banner says the values are loading; on `error` the cells stay
     empty and a banner offers Retry. Nothing is written in any state. Inline
     views behave the same.
   - f. **Row titles** (B15): a hosted source answers the title property as a
     plain string from its own store; no row's document is loaded to draw a
     title. No new seam.
10. **Host-panels verbs and commands (B10).** What a host's properties panel
    needs (read a source's properties and their visibility in a view, hide,
    show, reorder, rename, add) is added to `@labre/affine/host-panels`
    (core), and every write is a core command run through `runCommand`
    (ADR 0034 §5), so the library's panel and a host's write the same way.
11. **The chips band is core.** One component under the page title and in the
    note header, inside the note's transform so it follows the zoom, drawn
    with the data-view property presets, fed by §9d alone (the note header
    also draws the "Not shown in this document" row, §9d). A page has
    properties whether or not it is a row, and the band ships in P1, before
    the bundle exists.
12. **Telemetry (B17)** follows the taxonomy README: PascalCase events
    (`DatabaseRowOpened { mode, newTab }`, `DatabaseViewAdded { viewType, source: 'existing' | 'new' }`,
    `DatabaseValuesLoadFailed`, …), ids only, never a value, a title or a
    property name. A `base.*` namespace is the host's own.

## Seams table rows (to add with the code)

| Seam                                        | Register with                                                                     | When absent                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open a database row                         | `DatabaseOpenRowExtension({ open })` or `(null)`                                  | rows open through the peek view as in 0.46 and the view's "Open pages in" setting has no effect; with no peek view either, the open button is hidden. `null` says the same as absent                                                                                                                                                   |
| Properties panel                            | `PropertiesPanelExtension({ open, close })` or `(null)`                           | no panel button beside the chips band's "+"; a view's properties stay reachable through the data-view's own properties popover, the only way back to a hidden property. `null` says the same as absent                                                                                                                                 |
| Data-source picker (`@labre/core-database`) | `DataSourcePickerExtension({ list, createDatabase?, createSource? })` or `(null)` | no "Linked view of a database" entry and "+ view" offers only the sources the block already shows; without `createDatabase` nothing creates a database (the host's kill switch); without `createSource`, no "with a new source"                                                                                                        |
| Title band                                  | `TitleBandExtension(service)`                                                     | no band under the title or in the note header: no chips, no "Not shown in this document" row; nothing else changes, since no value lives in the document. Without `add`, no "+"; without `collapsed$`, the band opens expanded every time; without `notShown$`, no such row in the note header (the page view's row is the host's own) |
| Cell hydration (DataSource contract)        | implement `cellStatus` / `valuesState$` / `retryValues` on the host's data source | every cell is ready at once, no skeleton and no banner: the 0.46 behaviour                                                                                                                                                                                                                                                             |

## Consequences

- **What stays loadable.** Every database stored by 0.46 renders, in core
  alone, with every flag off: B4 removes the last way a flag blanked one, B3
  the last way a view mode crashed one. The new view-data fields are optional
  and never written on load; `externalSourceId` keeps its meaning.
- **For a host.** It installs `@labre/core-database` beside
  `@labre/affine`, registers the bundle's always-on extension
  unconditionally and the tooling one under its `database` flag, and fills
  the seams above. A host that installs nothing new loses no content and no
  feature it has today. Every new `@formicoidea/*` range is bumped together.
- **For a contributor.** A database change asks first: does a stored
  database need it to be seen? Then it is core. Only creation and
  arrangement chrome go to `database-editor`. The bundle never gets a model,
  a store extension or a schema.
- **Docs to update with the code:** `CLAUDE.md` § Library contract (the
  bundle list), `docs/integrate/01-install.md`, `03-flags.md` (the
  `database` split), `04-host-seams.md` (the rows above), `08-host-panels.md`
  (the verbs), the `flags.ts` docblock's "known gap", and an amendment to
  ADR 0009 when B4 lands.
- **Blast radius (wicked features).** It touches the nearly thirty host
  seams (four rows and one contract widening, each with a `null` or default
  story), the persisted format (two optional view fields, B8 reviewed as red
  zone), the bundle list (one bundle, one list in `frameworks.ts`, no
  dependency between bundles), the key catalogue (`com.labre.database.*`, FR
  in the host) and the two views of a document (the chips band in page title
  and note header). It creates no new flag key, no new block flavour, no new
  element type and no framework. The one new wicked surface is "a database
  has several sources", kept behind one contract, `resolveSource`.
- **Guards** (all in this repo, created by the issue named):
  `unknown-view-fallback.unit.spec.ts` (B3);
  `database-render-gating.unit.spec.ts`, `{ database: false, 'data-view': false }`
  still renders a stored database, modelled on `callout-turn-into-gating`
  (B4); a "mounts without the provider" spec per seam (B9, B10, B12, P1
  title band); `hydration-status.unit.spec.ts`, a source with no `cellStatus`
  draws no skeleton (B2); `core-database-boundary.unit.spec.ts`
  (`affine/all`), no package vendored into core imports
  `@labre/affine-database-editor` and the bundle imports no framework (B14).
  `unknown-view-fallback` names this library spec only; the host side is
  held by labre's `lib-boundary.test.ts`.

## Issues B1 to B17

| #   | Issue                                                                                        | Package              | Decision |
| --- | -------------------------------------------------------------------------------------------- | -------------------- | -------- |
| B1  | data-view: one schema per source, `HostedDataSourceBase(hostModel, resolveSource)`           | core (data-view)     | §7, §8   |
| B2  | data-view: cell hydration status, skeletons and banners                                      | core (data-view)     | §9e      |
| B3  | database: an unknown view falls back to a table; calendar render-only, no conversion into it | core (database)      | §6       |
| B4  | database: split the render view extension from creation tooling                              | core (database, all) | §5       |
| B5  | database: mobile editing (`readonly$` no longer forced by `IS_MOBILE`)                       | core (database)      | §1       |
| B6  | data-view: gallery preset                                                                    | core (data-view)     | §1, §8   |
| B7  | data-view: list preset                                                                       | core (data-view)     | §1, §8   |
| B8  | data-view: per-view visibility on every preset and the `openIn` view field (red zone)        | core (data-view)     | §8       |
| B9  | `DatabaseOpenRowExtension`                                                                   | core (database)      | §9a      |
| B10 | `PropertiesPanelExtension` (source scope), panel element, host-panels verbs                  | core + bundle        | §9b, §10 |
| B11 | Notion view bar widget, inline and full page                                                 | bundle               | §1       |
| B12 | `DataSourcePickerExtension`                                                                  | bundle               | §9c      |
| B13 | full-page database host                                                                      | bundle               | §1       |
| B14 | `database-editor` package and the `core-database` bundle in the scripts (red zone)           | scripts, all         | §3, §4   |
| B15 | title column read from the source, no row document loaded                                    | core (data-view)     | §9f      |
| B16 | data-view: dark-mode token audit                                                             | core (data-view)     | §1       |
| B17 | telemetry: database events in the taxonomy                                                   | core + bundle        | §12      |

The title band seam, the page scope of the properties panel seam and
the chips band (§9b, §9d, §11) are P1 work in core and carry no B number.
B3 and B4 ship before B6 and B7, so no host meets a stored gallery view it
cannot draw.

## Amendments

### 2026-10-13: the "Not shown on this page" row, both views, with "Show here"

Amends §9d and §11 (and the title band row of the seams table above). Asked by
the Labre v2 page system (labre ADR-0045 §7, amended there the same day).

- **The library draws the row in both views.** §9d had the library read
  `notShown$` on the canvas only and left the page view's row to the host,
  under the title. The band already sits under the title in the page view, so
  a second component there drew the same list twice over two code bases. The
  band now reads `notShown$` in both views and draws the row under its chips;
  a host that drew its own row under the title drops it. The seam is
  unchanged: same optional `notShown$(docId)`, same `{ docId, title }[]`.
- **"Show here" (`com.labre.title-band.show-here`).** Each listed page gains a
  button that inserts an `affine:embed-linked-doc` card of it into the open
  document: at the end of the last note the page view shows (a new note when
  there is none) in the page view; centred in the visible canvas, as a
  `vertical` card, through the CRUD `addBlock` that stamps the viewer's active
  layer (ADR 0031 §6), then selected, on the canvas. One gesture is one undo
  step (`captureSync`); it emits `BlockCreated`. A read-only document keeps the
  page links and gets no button. The title still opens the page through the
  linked-document path, and without `RefNodeSlotsProvider` there is still no
  row at all.
- **The row says "page".** Its English fallback becomes "Not shown on this
  page" (was "Not shown in this document"), same key
  `com.labre.title-band.not-shown`: in Labre v2 everything is a page (product
  owner decision, 2026-10-13).
- **The library still computes nothing.** It writes the card and nothing else:
  no parent, no child, no tree. Dropping the page from `notShown$` once the
  card exists is the host's reading of the document (labre ADR-0045 §7,
  `displayedChildren`). The card is the ordinary linked-doc block, with no new
  prop: no stored format changes.
- Held by `fragments/doc-title/src/__tests__/title-band.unit.spec.ts` (both
  views, the insert in each view, read-only, no provider) and
  `integration-test/src/__tests__/edgeless/title-band.spec.ts` (a rendered card
  at the end of the note and at the canvas centre, one undo step, and the
  canvas's linked and synced cards of a page).

### 2026-10-13: the chips are the inline table's cells

Amends §11 ("drawn with the data-view property presets", which P1 deferred:
the band drew its own chips and editors). Asked by the product owner: the
library reuses the components it already designed, never a second drawing.

- **One drawing per type.** Each chip mounts the cell renderer a table cell
  mounts (`checkbox`, `select`, `multi-select`, `date`, `number`,
  `progress`, `text`, and the database block's `link`) for display and
  edit, with the table's own styles and popups (the tag menu, the date
  picker): in the page view and in the note header, where it follows the zoom.
  The band keeps only its layout (name, value, "+", panel button, collapse)
  and the "Not shown on this page" row, unchanged.
- **The smallest seam in data-view: a cell outside any view.**
  `createStandaloneCell(meta, source)` builds a `Cell` over signals with no
  view, row or data source, providing only what the presets read (the
  property's name, config, type and read-only state, the view's flags and
  `serviceGet`); `<dv-standalone-cell>` mounts its renderer and owns the
  table's edit lifecycle. `standalone-cell.unit.spec.ts` mounts every preset
  through it, so a renderer that starts reading more fails there.
- **A registry for a cell owned above the band.** The link cell lives in
  `blocks/database`, which depends on `doc-title` (through the note and the
  drag handle): it registers itself with `StandaloneCellMetaExtension` from
  the database view extension, and the band looks it up by type. Without that
  extension a URL is drawn by the text cell.
- **Fixed options.** The seam writes values, not a property's config, so the
  tag menu takes no `onOptionsChange` here and offers no "Create", no option
  menu and no reordering (`Property.dataCanSet`, optional, absent means
  writable: the table is unchanged). Creating an option from the band would
  widen `TitleBandService` with an optional config write; not done.
- **What moves for a host.** `TitleBandService` is unchanged. A number now
  reads as in a table cell, unformatted unless the store's
  `enable_database_number_formatting` flag is on; dates read `yyyy/MM/dd`.
  The key `com.labre.title-band.clear` is gone (the date picker's own Clear
  replaces it); `chipEditorKind` and `ChipEditorKind` leave the
  `doc-title` entry, unused since the cells decide what a click opens.
- **A fix the band surfaced.** The text cell committed on Enter and again on
  leaving, after resetting its input to the old value: the second write put
  the old value back as soon as a host applied the first. Enter now only
  leaves, which commits once.
- Held by `data-view/src/__tests__/standalone-cell.unit.spec.ts`,
  `fragments/doc-title/src/__tests__/title-band.unit.spec.ts` (each type drawn
  and edited by its cell) and `integration-test/…/edgeless/title-band.spec.ts`.

### 2026-10-14: B14 as built

Records what §4 left open when the package and the script change landed.

- **Entry shape.** An `EDITOR_BUNDLES` entry carries a `label` beside the
  fields §4 lists: it is the `owner` of the bundle's translation group in
  `translations.ts` (`EDITOR_TRANSLATION_GROUPS`, one line,
  `{ owner: 'core-database', … }`), the way `AUXILIARY_BUNDLES` uses it.
- **`.` is data-only.** The package root exports
  `databaseEditorTranslationEntries` and nothing that pulls Lit; the two
  providers live behind `./view`, as for a framework. Both are empty
  (`ponytail:` lines name B10 to B13) and the list of wordings is empty.
- **Imports are checked against core alone.** The script rewrites the
  bundle's `@labre/*` imports with core's shim map only, without the shared
  bundles a framework may reach, so an import of a framework or of
  `ddd-shared` fails `build:bundles`; `core-database-boundary.unit.spec.ts`
  asks the same of the source and also checks that no library package but the
  umbrella's two stripped assembly files imports the package.
- **Descriptor.** The emitted `./descriptor` has the multi-extension shape
  (`coreDatabaseBundle = { flag: 'database', telemetryKey: 'core-database', extensions }`);
  `telemetryKey` only echoes the label, there is no historical PostHog value.
- **Emitted bundles.** Every other bundle is byte-identical to 0.48.0's;
  core differs only by the leftover comments and the empty group list in its
  `translations.ts` and the `EDITOR_BUNDLES` data in `frameworks.ts`.

### 2026-10-14: B1, B2 and B15 as built

Amends §7, §9e and §9f with what the code had to decide. No stored format
changes beyond §8 (shipped on its own, `view-basic-data.unit.spec.ts` in
`affine/model`).

- **The data layer follows the current view.** `HostedDataSourceBase` is still
  one data source per block. `source$`, `schema$` and `rows$` answer for the
  current view's `sourceId`: one view is drawn at a time, and property ids
  never collide across sources (labre ADR-0046 §3: uuids). A per-view data
  layer would have reshaped every `SingleView` reader in data-view; not done.
- **No `resolveSource`, no sources.** A source built without it (the inline
  source, every 0.48 host source, `ExternalDataSourceBase(model)`, kept as an
  alias) reads the block itself whatever a view's `sourceId` says: the 0.48
  reading. "Source not found" only exists for a host that resolves sources.
- **"Source not found" replaces the tools too.** Through an optional
  `viewPlaceholder(logic)` of `DataViewRendererConfig`, the database block
  draws its title, its view bar (to pick another view) and the notice
  (`com.labre.database.source-missing`, `.hint`) instead of the view: no
  filter, no "+ row", no cell, so nothing can write to a source that is not
  there, and `readonly$` is left alone.
- **Hydration never writes.** A cell that is not `ready` mounts no renderer
  (skeleton or empty, `renderCellStatus`) and `CellBase.valueSet` /
  `jsonValueSet` refuse it, which covers paste, drag-to-fill, kanban drops and
  every editor. "Filter and group counts" are, in this code, the group header
  counts and the column statistics: the filter bar counts rules, not rows.
  The banner lives in the database block's header (it needs the translation
  seam), driven by the pure `valuesBannerOf(state, now)`.
- **The hosted title is a property meta, not a seam.** `hostedTitleColumnConfig`
  keeps the `title` type (stored columns, `header.titleColumn` and the
  fixed-property rules unchanged) with a string value drawn by the plain-text
  cell. A source with `rowsAreDocuments` returns it from `propertyMetaGet`;
  the base reads `titleOf(rowId)` for that column. The base cannot swap the
  meta itself: `propertyMetaGet` is a 0.48 host's own method, and taking it
  over would ask every host for an `override`.
- Held by `data-view/src/__tests__/hydration-status.unit.spec.ts`,
  `blocks/database/src/__tests__/hosted-data-source.unit.spec.ts` and
  `values-banner.unit.spec.ts`.

### 2026-10-14: the gallery and list presets (B6, B7)

Records what B6 and B7 decided where §1 and §8 left it open. Not a red zone:
the two modes are new values of the open `mode` field, with the per-view
data shape table and kanban already store (`columns[].hide`, `filter`,
`sort`); no model field changes.

- **One manager, two drawings.** `FlatSingleView` (`data-view/src/view-presets/flat/`)
  is the table's manager without widths, statistics and groups: per-view order
  and visibility, the filter and sort traits, row creation from the filter's
  default values. `GallerySingleView` and `ListSingleView` only name their
  mode. Grouping arrives with B8 on the same manager.
- **The table's cells, not a drawing of their own.** Every value is the cell
  renderer a table cell mounts, hosted by `<dv-standalone-cell>` with the
  view's real `Cell` (§11 amended 2026-10-13), so the tag menu, the date picker
  and the inputs are the table's. The host gains an optional
  `onEditingChange(editing)`, through which the presets lock the view's rows
  while a value edits, as a table does.
- **A row opens; a value edits.** The title is drawn read-only, so a click on
  it, or anywhere on a card or a row outside its values, or on its open
  button, opens the row through `root.openDetailPanel`, the path the table's
  and the kanban's open buttons take (the row-open seam of §9a plugs in
  there). A click on a value opens its editor. A read-only view lets every
  click through to the row.
- **Defaults.** A new gallery or list stores its title shown and every other
  property hidden (Notion's default for both layouts); a property added from
  the view is shown. A list draws no chip for an empty value. A layout switch
  into a gallery or a list, or out of one into a table or a board, keeps the
  filter and the sort (`flat-converts.ts`); calendar is a source only (§6).
- **One UI for desktop and mobile.** `mobileLogic` is the `pcLogic` class, named so a touch screen draws this UI on purpose (`mobile-editing.unit.spec.ts`): the cards reflow, the
  list wraps its chips under the title below 640px, touch screens get 44px
  rows. Editing on mobile follows the block's `readonly$` (B5).
- **Hydration and document rows (§9e, §9f).** A value whose `status$` is not
  `ready` mounts no cell: the presets draw `renderCellStatus`, as a table
  cell does, so a pending value is a skeleton nobody can edit over, and a list
  keeps the chip of an empty value still loading. A source whose rows are
  documents titles them through `titleOf` with nothing in the presets: the
  title cell reads `cellValueGet` and `propertyMetaGet('title')`, the
  hosted title column.
- **Not done.** No card cover (a `ponytail:` line names the upgrade, a stored
  `header.coverColumn` as the kanban's); no slash-menu entry creating a
  gallery or a list (the views bar and the Layout switch create them); the
  views' `defaultName` ("Gallery View", "List View") is a literal, as the
  table's and the kanban's, until view creation resolves its name through the
  seam.
- Held by `data-view/src/__tests__/gallery-list-views.unit.spec.ts`,
  `all/src/__tests__/database/gallery-list-views.unit.spec.ts` (the real
  block source, no write on load; a hosted source with document rows) and
  `integration-test/src/__tests__/page/database-gallery-list.spec.ts`.

### 2026-10-14: B8 as built (per-view settings, `openIn`, grouping on every layout)

Records what B8 decided where §8 left it open. Not a red zone: no stored
field is added. Grouping reuses the `groupBy` and `groupProperties` table and
kanban have always stored (`groupProperties[].hide` was stored, always
`false`, and read by nobody), `openIn` is the optional field §8 shipped on
its own.

- **Per view, already.** Hidden properties, their order and the sort were
  per view in every preset (`columns[].hide` and its order, `sort`; B6 and
  B7 for gallery and list); calculations are the table's column statistics,
  per view in `columns[].statCalcType`. Gallery and list draw no
  calculation: there is no column to put one under, and Notion offers none
  in these layouts; their group headers count rows, as the table's and the
  board's do.
- **"Open pages in".** A view setting (side peek, center peek, full page)
  in the view settings menu, offered only when the source says its rows are
  documents (`rowsAreDocuments`): a block-backed row keeps the detail panel
  whatever the view stores. `viewOpenInSet` writes on the pick alone, never
  when it changes nothing (picking "Side peek" on a view with no `openIn`
  leaves it absent), never on a read-only or fallback view. `viewOpenIn`
  reads `side` for an absent or unknown value. Both live in
  `data-view/src/core/view/open-in.ts`, exported. The row-open seam (B9)
  reads the same field with its own `openInOf`; `database-seams.spec.ts`
  holds the two together (a pick changes the `mode` the host's opener
  receives). A layout switch keeps `openIn` and `sourceId`: the block's
  `updateView` merges the converted data into the stored view.
- **Grouping on every layout.** Gallery and list take the table's
  `GroupTrait` with the table's ops, now one copy for the four presets
  (`core/group-by/group-properties.ts`); a layout switch into a gallery or a
  list keeps `groupBy`, as table and kanban kept it between them. A grouped
  gallery or list draws each group under the table's group header (title,
  count, "+" adding a row into the group, a menu); a row changes group by
  its value, not by a drag.
- **Hidden groups.** "Hide group" is in every group's menu and an eye per
  group in the view's Group settings; it writes `groupProperties[].hide` for
  everyone. `GroupTrait.groupsDataList$` keeps every group (a reorder or a
  card move writes an entry for every key and must keep a hidden one's);
  layouts draw `visibleGroups$` and end with `<dv-hidden-groups>`, which
  lists `hiddenGroups$` with a "Show group" button (none on a read-only
  view). The table's select-all skips hidden groups.
- **Folded groups are personal.** `localStorage`, key
  `labre:data-view:group-collapsed:<viewId>:<groupKey>`, only a folded group
  has an entry; never the document, as the local hide of ADR 0031. Not a
  host seam: it would be a row in the seams table forever for a device
  ergonomic. The table used to keep its fold in `sessionStorage`
  (`affine:table-group:*`), per tab; those entries are not read back. A
  kanban column folds to its header.
- **Not done.** The virtual table (`enable_table_virtual_scroll`, off by
  default) hides hidden groups but neither lists them nor folds (a
  `ponytail:` line); "Ungroup" and "Delete cards" stay table and board
  entries of the group menu; the table's own literals ("Expand group",
  "Collapse group") are left to the data-view wording pass, which can reuse
  `com.labre.data-view.group.expand` and `.collapse`.
- Held by `data-view/src/__tests__/grouping-views.unit.spec.ts`,
  `table-group-collapse.unit.spec.ts`,
  `all/src/__tests__/database/grouping-open-in.unit.spec.ts` and
  `integration-test/src/__tests__/page/database-grouping.spec.ts`.

### 2026-10-14: the row-open, properties panel and data-source picker seams as built (B9, B10, B12), and the band's option writes

Records what B9, B10 and B12 decided where §9a to §9c left it open. Not a red
zone: no stored field changes; every seam is optional and its absence keeps
0.48.

- **B9, one path.** `DatabaseOpenRowExtension({ open })` lives in
  `@labre/affine-block-database` and plugs into the block's
  `openDetailPanel`, which `DataViewRootUILogic.openDetailPanel` calls for
  every view (table, kanban, gallery, list). The request is
  `{ docId, mode, newTab, viewId, blockId }`; it goes to the host only for a
  source with `rowsAreDocuments`, a row that is a block keeps the library's
  detail. `mode` is the view's stored `openIn`, `side` when absent or
  unknown; a Ctrl/Cmd click is `newTab: true` with `mode: 'full'`
  (`isNewTabClick`, data-view core).
- **B10, the library draws the source panel.** The view options' "Properties"
  asks `PropertiesPanelProvider` with
  `{ scope: 'source', docId, blockId, sourceId, viewId }` through a data-view
  service key (`PropertiesPanelOpenerKey`) the block sets, so data-view
  imports no seam; `sourceId` is the block id for a view with no `sourceId`.
  The panel is `affine-database-properties-panel` in the bundle: the table
  view's own `data-view-properties-setting`, `panelHeaderStyles`, "Show all /
  Hide all", Close calling the host's `close()`. It writes through the view
  as the popover does. `ponytail:` the §10 host-panels verbs and commands are
  not written; the panel is the native list, add when a host panel must
  write without mounting it.
- **B12, the identifier in core.** §9c put the picker in the bundle; the
  identifier `DataSourcePickerProvider` moved to `@labre/affine-shared`
  because core's own "Table View" / "Kanban View" read `createDatabase` (§3:
  a seam lives in the lowest package that reads it). The menu
  (`popDataSourcePicker`, `databaseId` for one database's sources) and the
  "Linked view of a database" slash entry stay in the bundle. A linked view is
  one `affine:database` block with the host's `externalSourceId`, the
  database title, one view with the picked `sourceId`, inserted as one undo
  step; a board on a source with nothing to group by lands as a table
  (amended 2026-12-25: it makes its property first, see the end).
- **The band's option writes.** `TitleBandService.setData?` and
  `TitleBandProperty.dataWritable?` (both optional, `title-band-signature`
  guard): a select chip creates and renames options only when both are
  there and the chip is writable. It is a definition write distinct from the
  value write: `setData(docId, propertyId, { ...data, options })` first, then
  the `set` that selects a created option. The tag menu takes
  `optionEdits: 'create-rename'` (no delete, colour or reorder).
- **Not done.** The "Open pages in" setting UI (the views bar's), telemetry for
  a row opened (B17), and the views bar's "+ view" calling the picker.
- Held by `blocks/database/src/__tests__/open-row.unit.spec.ts`,
  `creating-entries.unit.spec.ts`, `shared/src/__tests__/services/data-source-picker-null.unit.spec.ts`,
  `title-band-signature.unit.spec.ts`, `doc-title/src/__tests__/title-band.unit.spec.ts`,
  `database-editor/src/__tests__/data-source-picker.unit.spec.ts` and
  `integration-test/src/__tests__/page/database-seams.spec.ts`.

### 2026-10-14: B11 and B13 as built

Amends §1 (the split table) and §9c with what the view bar and the full-page
host had to decide. No stored format changes; no new host seam.

- **The tabs stay in core.** §1 put "the Notion view bar" in the bundle, but
  its own test is that a core-only host shows every stored view: the tabs,
  "N more" and switching are how a view is reached, so they are core's
  `data-view-header-views`, measured by `component-overflow` through the pure
  `fitOverflow` (`data-view/src/core/component/overflow/fit.ts`). Tabs keep
  the order of the views and stop at the first that does not fit; the
  current view always keeps a tab, in place of the last one that would have
  fitted. "N more" lists only the views without a tab; "+" is always drawn
  after them and is the bar's only creation entry (0.48 drew it only when
  every tab fitted and offered "Create …" inside "N More"). A phone gets 44px
  targets and nothing else.
- **What the bundle adds to the bar is "+".** Core reads an
  `AddViewMenuIdentifier` (`data-view`, the lowest package that reads it,
  §3) through `std.getOptional`; `DatabaseEditorToolingViewExtension`
  registers one, so `{ database: false }` drops it with the rest of the
  creation tooling. It is a registry between library packages, never filled
  by a host, so it has no row in the seams table. On a source that resolves
  sources (`HostedDataSourceBase.resolvesSources`, new, with `sourceOf`) it
  offers "On an existing source" (the sources the views read, one per
  schema block, a sub-menu each when there are several) and "With a new
  source" when the picker gives `createSource`; with one source and nothing
  to create, the presets are the menu, as on an inline database. A view
  added on a source writes that `sourceId` and re-derives its default data
  from it, in the gesture's one undo step.
- **The third entry is not drawn.** labre ADR-0046 §5 and the PRD give "+
  view" three entries, the third importing a view from another database
  (REQ-DB-2). This ADR has no seam for it; it waits for an amendment that
  gives the picker an import verb, with the "This view" work of the host's
  third wave.
- **"+ view" reads the picker (closes the B12 "Not done" above).** With a
  `DataSourcePickerProvider`, the tooling extension adapts it
  (`addViewSourcePicker`) on the database the block shows, its
  `externalSourceId` being the id the picker lists it under: the sources
  of that database no view reads yet join "On an existing source", and
  "With a new source" calls `createSource(databaseId)` then adds a table on
  the new source. It lists them inline rather than popping
  `popDataSourcePicker` over its own menu, so each source keeps its presets.
  Without a picker, the sources the views read, as the seams table says.
- **The full page draws the host block alone.** `<affine-database-page
.store .extensions .hostBlockId>` (`DatabasePageHost`, defined by the
  always-on extension) builds a page editor on the database document with
  the host's page extensions plus `databasePageRootExtension`, which
  replaces the page root with `<affine-database-page-root>`: it renders the
  host database block and its own widgets, nothing else. No note, no schema
  block, none of the page root's widgets (drag handle, block menu, slash
  menu, toolbar with "Turn into", box selection) and none of its handlers
  (Backspace on a block selection, ⌘A, the click below that appends a
  paragraph). A first version drew the whole page editor and hid the schema
  blocks in CSS; ⌘A then Backspace, ⌘X, a drag or a file drop still reached
  them, and they carry the sources (labre ADR-0046): losing one loses the
  database. Two guards hold what is not drawn out of reach, because a
  flavour keymap fires for a selection on any MODEL descendant, drawn or
  not: the store's selection is held to the host (a block or text selection
  strictly inside it, any other selection on it or inside it,
  `selectionStaysInHost`), and a drag carrying files never reaches the
  editor. Same block, presets, cells and row opening as inline; nothing
  written. Which block hosts the views is passed in, never read from a
  `labre:*` key. Without that block it says so
  (`com.labre.database.page.host-missing`).
- Held by `data-view/src/__tests__/views-bar-overflow.unit.spec.ts`,
  `database-editor/src/__tests__/add-view-menu.unit.spec.ts`,
  `database-editor/src/__tests__/database-page.unit.spec.ts`,
  `blocks/database/src/__tests__/hosted-data-source.unit.spec.ts` (`sourceOf`)
  `integration-test/…/page/database-views-bar.spec.ts` (1024px and a
  narrow bar) and `integration-test/…/page/database-page-guards.spec.ts`
  (each destructive gesture replayed, a click below, a file drop).

### 2026-10-14: the menu beside "New" and a text column for hosted sources

Two host needs of labre's base templates (labre PRD REQ-DB-6, 14 and 15) and
of its base columns. Not a red zone: no stored field, no new flag, no new
bundle; one new seam, optional, whose absence keeps 0.48.

- **The menu beside "New" is a seam in core.** `DatabaseNewRowMenuExtension(service | null)`
  / `DatabaseNewRowMenuProvider` in `@labre/affine-block-database`, mirroring
  `DatabaseOpenRowExtension` (§9a): the block reads it with
  `std.getOptional` when it builds its source and hands data-view an opener
  (`NewRowMenuOpenerKey`, `data-view/src/core/view-manager/`) with a
  `serviceSet`, as `PropertiesPanelOpenerKey` (B10), so data-view imports no
  seam. Core and not the bundle, because "New" is core's: the header tool
  `data-view-header-tools-add-row` that every view draws (table, kanban,
  gallery, list, calendar), the full page included, since it draws the same
  block (B13). The request is `{ anchor, blockId, viewId }`; the host draws
  the menu and does what it offers. The library knows no template.
- **"New" is unchanged; the chevron is added.** Absent or `null`, the single
  button of 0.48. Registered, the same button, then a chevron reusing
  `data-view-component-button` as a split button, labelled by
  `com.labre.database.new-record.more` ("Templates and options"), resolved
  by the block so the wording lives with the seam's other words; 44px on a
  coarse pointer. The main part still calls `addRow`, hence the source's
  `rowAdd`: a host applies its default template there, so every way of
  adding a row (the header, a group's "+", the gallery's "New page" card,
  the table's last row) gets it without asking the menu. Only the header's
  "New" draws a chevron; the in-view entries keep their one gesture.
- **A text column for hosted sources, not for the inline database.**
  data-view's plain-text preset (`text`, a string value) is `hide: true` and
  was reachable from no public entry: a host whose values are plain JSON
  (labre ADR-0046 §3, no `rich-text`) could offer no text column.
  `hostedTextColumnConfig` (`blocks/database/src/properties/text/hosted.ts`,
  exported beside `hostedTitleColumnConfig`) is that preset, shown, named as
  the inline Text column. It is not added to `databaseBlockProperties`: the
  inline database's Text is `rich-text`, two "Text" types would sit in its
  menus, and a `text` column stored inline would be a type a 0.48 client
  does not draw. A host lists it in `getPropertyMetas` and answers it from
  `propertyMetaGet('text')`; the preset itself is left as it was.
- Held by `blocks/database/src/__tests__/new-row-menu.unit.spec.ts`,
  `hosted-data-source.unit.spec.ts` (a hosted text column),
  `data-view/src/__tests__/new-row-menu.unit.spec.ts` and
  `integration-test/…/page/database-seams.spec.ts` (without and with the
  seam).

### 2026-10-14: B17 as built, and new views named at the gesture

Amends §12, the "Not done" line of the gallery and list amendment and the
B17 item of the B9 amendment above.

- **The taxonomy is the telemetry README's "Databases" section**, the
  contract: `DatabaseViewAdded { viewType, source }`,
  `DatabaseViewTypeChanged`, `DatabaseGroupChanged`,
  `DatabaseRowOpened { mode, newTab, rowKind }` and
  `DatabaseValuesLoadFailed { retryable }`; filters and sorts keep their
  historical `CreateDatabaseFilter` and `DatabaseSort*` series rather than
  starting a second one. Each has one emission point (the creating gesture,
  the block's `openDetailPanel` once B9's request is built, `GroupTrait`,
  the values banner), so
  gallery and list report through the same paths as table and kanban. Code
  that holds a view but no UI logic reports through the source's
  `DataViewEventTraceKey`, which the block sets beside `EditorHostKey`.
- **The boundary with `base.*`** is written in the README: the library
  reports what happens inside a mounted database view; the host reports
  what only it observes (a base created, a row page created or moved,
  membership, sharing) and never re-reports a gesture the library already
  reported through a seam.
- **New views are named at the gesture.** Each preset keeps its English
  `defaultName` and declares `defaultNameKey`; the views bar, the database
  slash entries and "Turn into a database" write the name resolved through
  the catalogue (`viewDefaultName`), so no stored name changes and none is
  re-translated. The bar's `addView`, which B11's `AddViewMenuContext` hands
  the bundle, resolves the name and reports `DatabaseViewAdded` once, so
  "on an existing source" and "with a new source" (`source: 'new'`) name and
  report a view the way the bar's own presets do; the bundle's preset
  entries show the resolved name too. A host that creates a view itself
  (the full-page base) passes the resolved name to `viewAdd(type, name)`.
- **A layout change keeps the view's `sourceId` and `openIn`.**
  `viewChangeType` rebuilds the view's data, but every block source writes
  it merged over the stored view, so both survive; a guard holds it
  (`all/src/__tests__/database/database-telemetry.unit.spec.ts`).

### 2026-10-14: a title without a body, and "New" asking whether it has a menu

Two gaps the host found on a base's full page (labre A4). No stored field,
no new seam, no new flag; two optional members whose absence keeps what
shipped.

- **`<doc-title .bodyBlockId>`.** On the full page (B13) the title sits
  above `<affine-database-page>`, but its Enter split the title into a first
  paragraph of the document's first note and its ArrowDown focused or
  created one: a note the page never draws, holding the schema blocks that
  carry the sources. The host swallowed both keys in capture. `DocTitle`
  gains `bodyBlockId?: string` (default `undefined`, the 0.48 behaviour).
  Set, the title has no body of its own: Enter and ArrowDown drop the
  title's caret and call the block's `focusFirstCell` when it has one
  (`DatabaseBlockComponent.focusFirstCell`, new, the current view's first
  cell for a table or kanban; the other presets ignore it). Nothing is
  written, and nothing is focused when the block has no cell to take it.
  Enter does what ArrowDown does: the title text is stored as typed, so
  leaving the title is all "validating" it means. The page host does not
  set it on the title, because the host composes the two elements; it is
  the host's one line (`title.bodyBlockId = hostBlockId`).
- **`DatabaseNewRowMenuService.canOpen?({ blockId, viewId })`.** The
  service is registered once per editor, so the chevron also showed on an
  inline table of a base, where the host has nothing to open. The block
  passes it to data-view's `NewRowMenuOpener.canOpen?(viewId)`, which the
  header's "New" asks at each render: `false` draws the single button of
  0.48, absent means every view (as the seam first shipped). The request
  type is `DatabaseNewRowMenuTarget`, the open request without its anchor.
  It is called on every render of "New": the host answers from what it
  already holds.
- Held by `integration-test/…/page/doc-title-body-block.spec.ts` (with and
  without `bodyBlockId`), `integration-test/…/page/database-seams.spec.ts`
  (with `canOpen`), `data-view/src/__tests__/new-row-menu.unit.spec.ts`
  (asked at each render) and
  `blocks/database/src/__tests__/new-row-menu.unit.spec.ts` (the type only
  widens).

### 2026-10-14: "This view" on the full page, and importing a view

Labre PRD REQ-DB-2, DB-4 and DB-10. Amends §9c (the picker) and the "+ view"
of B11, whose third entry waited for this amendment.

- **The full page's settings are view-menu commands.** The host already
  lists the current view's own actions in its menu with `getViewActions`
  and runs them with `runViewAction` (ADR 0034, amendment of 2026-10-13).
  The full page registers six commands on that surface, from
  `databasePageRootExtension`, so they exist on the full page and nowhere
  else: `database.view.layout`, `.group`, `.open-in`, `.properties`,
  `.save-template` and `.import` (`database-page/view-menu-commands.ts`,
  `scope: 'page'`, no chord). They are a projection of the view settings,
  not a second implementation: a setting opens the very menu the view
  settings' entry opens, through `openSetting(key)` of the view's options
  button, anchored on it, its "back" leading to the view settings. The
  entries' openers moved out of `popViewOptions` into
  `widget-presets/tools/presets/view-options/view-settings.ts`
  (`popViewSetting`, `viewSettingAvailable`), which both call. A setting is
  listed where the view settings offer it (grouping needs the group trait,
  "Open pages in" rows that are pages) and not on a read-only page. They are
  not in `@labre/affine`'s `getCommands()`: core never imports the bundle.
- **No new seam: the picker carries the two transfers.** `DataSourcePickerService`
  gains two optional verbs. `importView(request)` hands the host the
  database the copy lands in, the current view's `sourceId`, that source's
  properties and the layouts this database adds; the host lets the reader
  choose a view and map its properties, then calls `request.add({ view,
properties, mapping })`. `saveViewTemplate(template)` hands the current
  view as a template: everything but its filters, sorts and manual orders
  (REQ-DB-4), with its source's properties. Absent, "+ view" has no import
  entry and the page lists neither command. "+ view" draws its third entry,
  "Import a view from another database", when the verb is there.
- **A copy, never a link.** `add` re-checks read-only, refuses a layout
  this database does not add (no calendar is created any more), and writes
  a new view with a new id on the current view's source, as one undo step
  (`viewDataAdd`), then shows it and reports `DatabaseViewAdded { source:
'import' }` (the union is append-only, so `import` is appended).
  `remapView` (pure, exported for the host's dialog to preview the same
  result) rewrites every property id through the mapping: an ignored
  property's column leaves, a filter condition or a sort key on it is
  removed, a grouping by it is undone, a select condition keeps the options
  of the same name, the rows' manual orders are emptied; it counts what it
  removed so the dialog can say so.
- **Conditional colours are not built.** No view stores colour rules; they
  need a stored field on the views (`packages/affine/model`, a red zone),
  left to its own change. A template simply carries whatever the view
  stores, so it will carry them once they exist.

### 2026-10-14: conditional colours are ADR 0036

The "Conditional colours are not built" line of the amendment above is
superseded by [ADR 0036](./0036-database-view-conditional-colors.md): the
optional `colorRules` field on a view, painted in core, edited from the view
settings and from "This view" (`database.view.color-rules`), carried by a
template and remapped by an import.

### 2026-10-26: the full page holds its heading, one scroller

The host composed the full page (B13) as its own `.affine-page-viewport`
holding `<doc-title>` then `<affine-database-page>`, which renders a second
viewport around its editor. Both viewports scroll: on a long table the page
showed two vertical scrollbars, the table's inside the page's (labre recette
of 2026-10-26). The page's spacing was also a text page's: the title's 38px
bottom padding and the inline block's 8px top margin and padding stood
between the name and the view bar.

- `DatabasePageHost` gains `heading?: HTMLElement | null` (default `null`,
  the previous rendering). The page renders it first inside its own
  viewport, before the editor exists too; that viewport is the page's only
  scroller (`overflow-y: auto`, the element fills its host's height). The
  host passes its `<doc-title>` (with `bodyBlockId`) instead of wrapping both
  in a viewport of its own. `doc-title` still finds the editor through its
  nearest `.affine-page-viewport`.
- On this page only, the heading sits on the view bar: the title's and its
  band's bottom padding are zero, and the root removes the block's top
  margin and padding. Text pages and the inline block keep theirs.
- No stored field, no seam, no flag. A host that keeps its own viewport
  still mounts and still shows two scrollers, as before.
- Held by `database-editor/src/__tests__/database-page-root-styles.unit.spec.ts`
  and `integration-test/…/page/doc-title-body-block.spec.ts`, which mounts
  the title through `heading`.
- Later the same day, the page scrolls both ways (labre recette): the table
  kept its own sideways scroller, so data-view's column header could not
  stick natively and its script put it back on each scroll, a frame late,
  and it jumped. On this page only, a table view makes the root as wide as
  its columns (`width: max-content`, at least the page), the table's wrapper
  and scroller (`dv-table-wrapper`, `dv-table-scroll-container`, stable
  classes added for this) stop being scrollers, the column header is
  `position: sticky; top: 0`, and the heading and the view bar stay in view
  sideways (`position: sticky`, a viewport wide). Data-view's script leaves
  a header that is already sticky alone. The inline table and the other
  views keep their behaviour. Held by
  `integration-test/…/page/database-page-scroll.spec.ts`.

### 2026-10-27: a value on its way draws a spinner, not a skeleton

Amends §9e and the B2 line. A `pending` cell (`renderCellStatus`) and the
title band's loading row now draw the library's spinner (`LoadingIcon`,
`@labre/affine-components/icons`) centred in what loads, instead of a grey
skeleton: the Labre app allows a spinner as its only loading indicator
(its ADR-0057, recette 3). Nothing else changes: a pending cell mounts no
editor and takes no write. The test id is now `dv-cell-loading` (was
`dv-cell-skeleton`); the band keeps `title-band-loading`. `LoadingIcon`
rotates by SMIL instead of a `<style>` inside its SVG, which was a global
sheet in light DOM and would not render under happy-dom. Held by
`hydration-status.unit.spec.ts` and `title-band.unit.spec.ts`.

### 2026-10-27: a child's own card drops the link arrow; page cards in a note are lines

Amends §9d (and the title band row of `docs/integrate/04-host-seams.md`).
Asked by the product owner in the Labre recette 3 (P2-7, labre ADR-0045
amended the same day): the host stops supplying `notShown$` (a page moved
under another now gets its card at the end of it, written by the host), so
the row disappears from Labre; the seam stays for any other host.

- **`TitleBandService.children$(docId)`, optional.** The ids of the
  document's child pages in the host's tree. A linked-doc card or a
  synced-doc embed of one of them, in that document, draws the plain page (or
  canvas) icon; any other card, and every inline `@` reference, keeps the
  linked-page icon with its arrow. The card reads it inside its icon
  computation (`embed-doc/src/common/child-card.ts`), so a move redraws it.
  An existing seam carries it rather than a new one: the band is already the
  host's voice on the page's children, and a host built against 0.59 can
  implement the optional method before it upgrades. Without it, every card
  keeps the arrow (0.59). No stored prop: the distinction is the host's tree,
  never the card's.
- **A page card placed in a note is a line.** `LINKED_DOC_NOTE_STYLE`
  (`'list'`, "Small horizontal style") is written by every site that places
  a page card in a note when no one chose a style: the slash menu's "New
  Page", a page drop, "Show here" in the page view, "Linked doc", an inline
  reference turned into a card, "Create linked doc" from a selection. The
  model's default (`horizontal`) does not change: every stored card already
  carries it. Canvas cards keep their style (`vertical`).
- Held by `embed-doc/src/__tests__/child-card-icon.unit.spec.ts` (no
  provider, a band without `children$`, a child, a move) and
  `card-line-style.unit.spec.ts`.

### 2026-10-28: database v2 — a derived layout, the source chosen after the gesture, and changed from the view's settings

Asked by the product owner on 2026-10-28, after reading that the full page
and the inline block share one engine but that the full page re-dresses the
inline rendering through CSS keyed on its own root's tag name (the amendment
of 2026-10-26 above), and that a view's source is chosen once, when the view
is added. Three decisions, no stored field, no flag, no new seam: the picker
seam (§9c) carries everything. CSV import and database templates stay out
(product owner, same day). Each view keeps its own configuration (filters,
sorts, grouping, columns, `sourceId`, §8); the schema stays the source's.

- **A. The layout is derived, never declared.** The database block measures
  two facts of the DOM it is drawn in and sets `data-standalone` on itself
  when both hold: its parent block component is the root component (inline,
  the parent is always a note; the full page's root renders the host block
  directly), and a `<doc-title>` whose `body-block-id` is its id sits in its
  scroll container (`getScrollContainer`, the one `.affine-page-viewport`).
  `DocTitle.bodyBlockId` reflects as `body-block-id` so the fact is
  observable and a `MutationObserver` follows it. The block hands data-view
  the same fact as a signal under `PageLayoutKey` (`data-view`, the lowest
  reader, through `serviceSet` like `PropertiesPanelOpenerKey`), and the
  table view sets `data-page-layout` on itself. The rules of 2026-10-26 move
  to their owners: the title row hidden, the block's top margin and padding
  zero and the header container sticky in `blocks/database`'s own styles,
  keyed on `data-standalone`; the wrapper and scroller `overflow: visible`,
  the sticky column header and the `max-content` width in the table preset,
  keyed on `data-page-layout`; the column header reads the key instead of
  probing `position: sticky`. `database-page-root.ts` keeps only what is the
  page root's (width, side padding, the missing notice) and one width rule
  keyed on the explicit `dv-table-view-ui[data-page-layout]`, since a kanban
  keeps its own sideways scroller. No selector names the root any more.
  Degraded rendering: a page mounted without a heading draws the block as
  inline (title row shown, its own scroller), accepted. Nothing is stored
  and nothing is written: the attribute is a measurement.
- **B. The gesture is the write; the source is chosen just after.** With a
  picker and the bundle's creation menu, "Table View" and "Kanban View"
  insert a native `affine:database` at once (zero rows, since its rows would
  be orphaned by the connection) and open a popover anchored on it offering
  "New empty source" (`createDatabase()`) and "Link an existing source" (the
  picker's list, without its "New…" entries). Core reaches the popover
  through `DatabaseCreationMenuIdentifier` (`blocks/database`), a registry
  between library packages on the `AddViewMenuIdentifier` model, never a
  host seam. Connecting (`connectDatabaseToSource`) writes `externalSourceId`,
  the title when empty, `columns: []` and the view's `sourceId` with its
  default data re-derived over the host source, and removes the native rows,
  as one undo step distinct from the insertion: the undo manager merges by
  time window only, and folding two gestures would need a store verb (red
  zone). Undo once is therefore the "popover closed" state, a native inline
  database, which closing the popover also leaves. Without a picker, the
  native three-row database of 0.48; with a picker but without the bundle's
  menu, the 0.49 path (`createHostedDatabaseView`) is kept. "Turn into a
  database" and the mobile keyboard toolbar keep inserting a native database
  (follow-ups).
- **C. A view changes its source from its settings.** data-view's view
  options menu gains `ViewSettingsMenuIdentifier` (core, the lowest reader,
  read with `std.getOptional`; `popViewOptions` takes an optional trailing
  `std`, a widening); the bundle contributes "Source", after Layout, on a
  `HostedDataSourceBase` that resolves sources, writable, with a picker. It
  pops the picker on this database's sources, "New source" included through
  `createSource`. A pick rewrites the current view through
  `remapView(view, from, to, defaultMapping(from, to))` plus the new
  `sourceId`, silently (id first, then same name and type; an orphaned
  filter, sort, column or grouping is dropped, as the product owner chose
  over a dialog; the `dropped` counts stay available for a later toast),
  `captureSync()` then one write; picking the current source writes nothing.
  `database.view.source` joins the full page's "This view" commands and pops
  the same picker on the options button; `ViewSettingKey` is not widened.
  One event, `DatabaseViewSourceChanged { source: 'existing' | 'new' }`, ids
  only.
- **D. The database is a package family of its own.** Asked the same day:
  the layout and the connection are not enough, the source tree must say
  what the database now is, a first-class element of the library beside the
  gfx frameworks. After A, B and C land, a migration PR of its own, with no
  behaviour change, moves the four packages into a new family
  `packages/affine/database/` and renames them: `data-view` becomes
  `database/engine` (`@labre/affine-database-engine`, the view engine),
  `blocks/database` becomes `database/block` (`@labre/affine-database-block`,
  the `affine:database` block), `blocks/data-view` becomes
  `database/view-block` (`@labre/affine-database-view-block`) and
  `database-editor` becomes `database/editor` (its name,
  `@labre/affine-database-editor`, already fits). The schema stays in
  `affine/model` (the file format). The published bundles keep their names
  (`labre-core`, `labre-core-database`): `EDITOR_BUNDLES.dir` and the bundle
  script's exclusion list follow the move, the architecture map reads the
  new family by predicate (`model.c4` gains the `database` kind beside
  `gfx`), `vitest.workspace.ts` and the composite `tsconfig` references
  follow. Renaming a workspace package is host-visible when a host imports
  it directly (the Labre app imports `@labre/data-view`): the changeset is a
  **major** and the report names the old and new specifiers; no
  compatibility alias is kept (an unusable entry point is deleted, not kept
  as noise). `git mv` keeps the history.
- Held by `blocks/database/src/__tests__/standalone-layout.unit.spec.ts`,
  `data-view/src/__tests__/page-layout.unit.spec.ts`,
  `database-editor/src/__tests__/database-page-root-styles.unit.spec.ts`
  (the root's styles name neither `affine-database-title` nor `dv-table-`),
  `integration-test/…/page/database-standalone-layout.spec.ts` (A);
  `blocks/database/src/__tests__/creating-entries.unit.spec.ts`,
  `connect-database-to-source.unit.spec.ts`,
  `database-editor/src/__tests__/creation-popover.unit.spec.ts`,
  `integration-test/…/page/database-creation-popover.spec.ts` (B);
  `database-editor/src/__tests__/change-source.unit.spec.ts`,
  `view-settings-source.unit.spec.ts`, `view-menu-commands.unit.spec.ts`,
  `all/src/__tests__/database/view-source-telemetry.unit.spec.ts`,
  `integration-test/…/page/database-change-source.spec.ts` (C).

### 2026-10-29: B, a host may require a source

Asked by the Labre product owner on 2026-10-29: in Labre a table or a
kanban on a page is always backed by a base. Two readings were withdrawn the
same day: closing the popover runs "New empty source" ("if no source is
selected, the view must be empty, that's all"), then a rule on "no source
AND no row" ("no rows does NOT mean no source"). What stands, decided by the
product owner on review of #566:

- **The option.** `DataSourcePickerService.requireSource?: boolean`, an
  optional field of the existing picker seam (§9c): no new seam, a widening.
  Absent or `false`, B is unchanged.
- **The source decides, never the row count** (`sourceRequirement`,
  `database/block`). Nothing is stored: a native database and a creation
  gesture left unfinished are the same bytes (no `externalSourceId`, views
  without `sourceId`), so the rule cannot tell them apart and does not try.

| Block                                                                | Shows                                                                                                                                       |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| a source the host resolves, rows or none                             | the ordinary editable table (`'none'`)                                                                                                      |
| no source, no row (the popover dismissed)                            | an empty view: title, "No source connected", "Connect a source" (`'connect'`)                                                               |
| no source, native rows (before 1.0, a host without picker, pasted)   | the rows READ-ONLY with a notice (`'read-only'`); documents render forever                                                                  |
| a hosted source the host no longer resolves (source or base deleted) | the same empty view as `'connect'`, view bar kept (another view may still read a source), replacing "Source not found" (§7) under this host |

- **Read-only is the data source's.** `HostedDataSourceBase.locked$` joins
  `readonly$`, which every write path of the view layer already reads
  (cells, paste, drag, "New", view and property menus); the block sets it
  on the native source of a block with no source. So a native database is
  never edited, whatever its row count, and no row is ever added beside the
  host's databases.
- **"Connect a source"** reopens the creation popover
  (`DatabaseCreationMenuIdentifier`) over the block, for its current view
  (`DatabaseCreationRequest.viewId`, a widening of a registry between
  library packages). A block with no source is connected as in B
  (`connectDatabaseToSource`); a hosted view whose source is gone is
  re-pointed (`reconnectDatabaseView`): the block takes the picked
  database's `externalSourceId` when it differs, the view its `sourceId`
  and data re-derived over it, the other views untouched, one undo step.
  The button is absent on a read-only document and without the bundle's
  menu. Closing the popover writes nothing.
- **One creation gesture.** The mobile keyboard toolbar's "Table view" and
  "Kanban view" run the slash entries' gesture (`createDatabaseByGesture`):
  with a picker they no longer insert three native rows the host would not
  see. This closes B's follow-up for every host with a picker, not only one
  that sets the option.
- **"Create Table" (`convertToDatabase`) is hidden** when the host requires
  a source (`canConvertToDatabase`): it would build a native database shown
  read-only at once. The "turn into a base" flow (`createDatabaseFrom`, the
  "Move into a base" button of the read-only notice) is a PR of its own.
- **Deleting a source** (the last view reading it, and the original source
  taking its base along) is the host's, through a hook of its own PR; nothing
  here deletes or creates a source.
- **Test ids** for a host's end-to-end suite: `database-creation-new-source`,
  `database-creation-link-existing-entry` (a sub-menu entry now takes a
  `testId` of its own, beside the one of the menu it opens,
  `database-creation-link-existing`), `database-source-required`,
  `database-source-required-connect`, `database-source-required-read-only`.
- **Undo, copy, paste.** The rule writes nothing, so undo is B's: undoing
  a connection gives the database with no source back, which shows the
  empty view again. A copy carries the block's props and children, so it
  pastes in the same state.
- Held by `database/block/src/__tests__/source-requirement.unit.spec.ts`,
  `database/editor/src/__tests__/creation-popover.unit.spec.ts` and
  `integration-test/…/page/database-creation-popover.spec.ts`.

### 2026-10-29: turning a table into a source

Asked by the Labre product owner on review of #566: under `requireSource`,
"Create Table" (turn into) and the native rows shown read-only become a
**database view with a new source holding their data**, never a native
database. Defaults set by the coordinator the same day: the row title keeps
its inline formatting as far as the host property allows; nested blocks
become the row's page body if the host keeps one, else the conversion is
refused with a fixed message; after an undo the host's database stays (the
host cleans up); the new database is named after the table's title, else
the host names it.

- **The seam.** `DataSourcePickerService.createDatabaseFrom?(content)`, one
  atomic call (the rows land together or not at all) resolving to the new
  database or `null`, and `rowBodies?: boolean` (the host keeps nested
  blocks as page bodies). `content` is `{ title, properties, rows }`:
  properties in order, the title first, typed with the library's types
  (`title`, `rich-text`, `number`, `select` with its options…), which
  the host maps to its own or drops; each row is `{ title, values, body }`,
  the title a rich-text delta (bold, links, mentions as `reference`), the
  values as stored (a rich text as a delta), the body the nested blocks as
  snapshots. Absent, both entries are hidden where a source is required.
- **"Create Table"** (`convertToDatabase`, `turnBlocksIntoSource`): one row
  per selected block, a selected block nested in another riding in its
  body. Once the host answers, a view of its first source takes the
  paragraphs' place (`insertLinkedDatabaseView`, then the deletions) in
  one undo step; an undo gives the paragraphs back.
- **"Move into a database"** (`moveDatabaseRowsIntoSource`,
  `moveDatabaseIntoSource`), on the read-only notice: the native columns
  and rows go to the host; the block takes the database's
  `externalSourceId`, its title when it has none and an empty schema;
  EVERY view is kept by id, name and layout and reads the new source, its
  data re-derived (its filters, sorts and columns named native property
  ids, which the host's are not); the native rows are deleted. One undo
  step, which gives the native database back. A spinner while the host
  answers, one call at a time.
- **Nothing is written** until the host answers, nor when it answers
  `null` or rejects, when the document turned read-only, or when the
  content changed while it answered: a fixed notice says so
  (`com.labre.database.turn-into.failed`, `.nested`).
- Held by `database/block/src/__tests__/turn-into-source.unit.spec.ts` and
  `integration-test/…/page/database-creation-popover.spec.ts`.

### 2026-10-29: a host decides what a deleted view takes with it

Asked by the Labre product owner on 2026-10-29 (labre lot C): in Labre a
source goes to its trash when the last view reading it is deleted, with a
confirmation that announces what goes, and an undo of the deletion brings
the source back. Until now deleting a view only removed it from its block
(one undo step) and the host learnt nothing.

- **Two optional members of the picker seam (§9c)**, a widening only:
  `deleteView?(request)` and `viewHistory?(view, step)`. Absent, the view is
  removed at once, as in 1.0.
- **A request, not a notification.** The host must announce what goes
  BEFORE the view goes, so the gesture hands it a request (the style of
  `importView`'s `request.add`): `{ databaseId, sourceId?, viewId,
viewName, docId, blockId, remove() }`. `remove()` is the 1.0 removal, one
  undo step, then the next view is shown; it returns `false` on a page
  turned read-only, a view already gone, or a second call. Not calling it
  keeps the view.
- **When.** Only the delete gesture of a view (its tab menu, its settings),
  through `HostedDataSourceBase.viewDataDelete`, on a block with an
  `externalSourceId` on a writable document. Never for a deleted block
  (removing a block hides what it shows, it does not delete it), an undo, a
  redo, a remote change or a native database. The data source reads the
  picker from its own scope: the database block puts it there when it
  builds its data source.
- **Undo and redo.** `remove()` tags its undo step (`meta`); a local undo
  of it calls `viewHistory(view, 'undo')`, a redo `'redo'`. Yjs builds a
  new step for each replay, so the tag is carried to it and an undo, redo,
  undo… chain keeps reporting. One listener pair per undo manager, so a
  block that is not mounted when its removal is undone still reports it. A
  remote update never pops a step and reports nothing; a host failure in
  `viewHistory` is logged and never breaks the undo.
- No stored field, no schema, no displayed string. Held by
  `database/block/src/__tests__/view-deletion.unit.spec.ts`.

### 2026-10-29: a host may lock a source's properties and its new rows

Asked by the Labre product owner on 2026-10-29: a workspace setting
« Sources de données » lists every source of every base with three
switches. Two of them must hold in the editor, for every view of a host
database that reads the source: "properties locked" (no property added,
renamed, deleted, duplicated or retyped) and "adding pages blocked" (no new
row). The third, "source cannot be deleted", is the host's alone, through
`deleteView`.

- **The seam.** `DataSourcePickerService.sourcePolicy?(databaseId,
sourceId)`, an optional member of the picker (§9c), a widening only. It
  answers a `ReadonlySignal<DataSourcePickerSourcePolicy>`
  (`{ propertiesLocked, rowsLocked }`) so a switch flipped by another user
  reaches the open views without a reload. Absent, nothing is locked, as in
  1.1. On the picker rather than on the host's data source: the host
  already registers it, the data source already reads it from its scope
  (`deleteView`), and a host whose data source is the library's native one
  can still lock.
- **Where it is read.** `HostedDataSourceBase` asks it for the block's
  `externalSourceId` and the CURRENT view's `sourceId` (one view is drawn
  at a time, as for `schema$` and `rows$`), again only when either changes,
  and exposes `propertiesLocked$` / `rowsLocked$`; `DataSourceBase` answers
  `false` for every other source. A native database (no `externalSourceId`)
  never asks. A host that throws reads as unlocked and is logged.
- **Refused, not only hidden.** `SingleViewBase.propertyAdd` answers
  `undefined` and `rowAdd` answers `''` (the signature hosts call stays
  `string`; callers test the id), `PropertyBase.nameSet`, `typeSet`,
  `duplicate` and `delete` write nothing, and `canDelete`, `canDuplicate`,
  `typeCanSet` and the new optional `Property.nameCanSet` say `false`.
  Every menu, header, panel and shortcut of every preset edits through
  these, so a control missed by the chrome still writes nothing. The host's
  own data-source methods are not wrapped: a host calling them directly is
  its own judge (it can read `propertiesLocked$` / `rowsLocked$` there).
- **The chrome.** Properties: the table header's "+" keeps its place but
  draws nothing; a property's menu shows its name read-only with "The
  properties of this source are locked"
  (`com.labre.data-view.source.properties-locked`) and loses type, insert,
  duplicate and delete; the type icon opens nothing; « New property » of
  the properties list and "Add property" of the record detail are gone.
  Rows: "New" is drawn disabled with "New pages cannot be added to this
  source" (`com.labre.data-view.source.rows-locked`, its `title` and
  `aria-label`) and without its menu (the host's templates add a row);
  the "+" of group headers, table footers, boards, galleries and lists, a
  card's "Insert before / after" and the keyboard's new row are gone.
- **What stays.** Per-view settings (hide, order, width, filters, sorts,
  grouping, colour rules), cell values, deleting rows. Select options stay
  editable under a properties lock: creating a tag while typing a value is
  a value gesture, and the request names the property, not its options. A
  read-only document is read-only whatever the policy.
- **Not covered.** The calendar preset (being removed) relies on the
  view-layer refusal alone. No telemetry: the lock is the host's setting,
  which the host already knows, and a refused gesture is a control that is
  not drawn.
- No stored field, no schema. Held by
  `database/block/src/__tests__/source-policy.unit.spec.ts`,
  `database/engine/src/__tests__/new-row-menu.unit.spec.ts` and
  `integration-test/…/page/database-source-policy.spec.ts`.

### 2026-10-29: the calendar view is removed (§6 amended, 2.0)

Decided by the product owner on 2026-10-29, after the Labre recette of 1.1:
no Labre base holds a calendar view, and keeping a render-only preset paid
for a whole view family (its layout, its drag and drop, its wordings, its
external-source seam) that no host draws. §6 said "calendar is
render-only"; it now says **calendar is gone**.

- **Removed.** `view-presets/calendar` of `@labre/affine-database-engine`
  and everything it exported (`calendarViewMeta`, `calendarViewModel`,
  `CalendarSingleView`, `CalendarExternalSourceProvider`, the layout
  helpers, the `affine-data-view-calendar` element), the
  `viewPresets.calendarViewMeta` entry, the conversions out of calendar, the
  calendar tools of the database block and the key
  `com.labre.data-view.view.default-name.calendar`. A public export is not a
  persisted identifier: deleted, not deprecated (CLAUDE.md, product owner
  decision of 2026-10-06). **Major** (2.0): a host that imported any of them
  gets a compile error.
- **Stored calendars keep rendering.** `mode: 'calendar'` is never removed
  from a document and nothing is written on load. A stored calendar takes
  §6's unknown-view path: drawn by the table preset over the source's
  properties, its tab saying "Shown as a table", its settings read-only, its
  stored data untouched, "Duplicate as table" as the way out. It never
  throws (the invariant of this ADR and of the host's
  `unknown-view-fallback`).
- **Stored format.** Unchanged: the view data is an open record per mode
  (§8); `mode` stays any string. A 1.x client reading a document written by
  2.0 sees the same calendar view it wrote.
- Held by `database/block/src/__tests__/unknown-view-fallback.unit.spec.ts`
  (a calendar as 1.x stored it mounts as a table, deep-equal before and
  after; no preset, menu or conversion names calendar) and
  `integration-test/…/page/database-stored-views.spec.ts` (it paints as a
  table, flags on and off).

### 2026-10-30: a new source is named in the menu that creates it

Asked by the Labre product owner on 2026-10-30, after the recette of 2.0:
Labre names every source at its creation, unique in its workspace, and drew
a modal dialog of its own over the picker's popover to ask for it. The PO
wants the name asked in the same cascade as the rest of the gesture.

- **The seam.** `DataSourcePickerService.sourceName?`, an optional
  `{ suggest(): string | Promise<string>; check(name): 'ok' | 'empty' |
'taken' }`, a widening only. The rule stays the host's (which names
  count, how they compare); the library draws the step. `createSource`
  and `createDatabase` gain an optional `sourceName` argument (the new
  database's first source), passed only when the step ran, so a host
  without naming is called exactly as in 2.0.
- **The step.** Every entry that creates a source ("New source", "New
  database", "With a new source", "New empty source") becomes a sub-menu
  (`newSourceEntry`, `@labre/affine-database-editor`): the context menu's
  input on `suggest()`, the host's verdict under it as a status line
  (secondary text when available, the error colour otherwise), and
  "Create source". Only `'ok'` creates, by "Create source" or Enter; a
  refused Enter keeps the step open (`MenuInputData.onEnter` answering
  `false`). Escape leaves the field and creates nothing, as the context
  menu does. Each opening asks for a new suggestion.
- **Not named.** The 0.61 slash entries (`createHostedDatabaseView`, no
  menu to hold a step) pass no name: the host names that source itself.
- Wordings `com.labre.database.source-name.{placeholder,ok,taken,empty,create}`.
  Held by `database/editor/src/__tests__/new-source-entry.unit.spec.ts`.

### 2026-10-30: a list of sources is searched, and the search names a new one

Asked by the Labre product owner on 2026-10-30, at the recette of 2.1: the
lists of sources read as unsearchable (the context menu's type-to-search
field only shows once something is typed), and a name typed there could not
be created from the list.

- **The field.** Every menu that lists sources shows the context menu's own
  search field from the start (`MenuOptions.search.placeholder`, "Search
  sources"): the picker on one database (the flat list), each database's
  sub-menu in the picker and in "Link an existing source", and "+ view" ›
  "On an existing source" when it lists more than one source. The list of
  databases keeps the hidden field. Typing filters by title, as before.
- **Create from the search.** Where that menu already creates a source
  ("New source", "With a new source"), it ends with "Create source
  “typed”" (`typedSourceEntry`) while the search holds a name no listed
  source bears and the host's `sourceName.check` answers `'ok'`, its names
  read by one `suggest()` when the menu opens. It creates that name,
  trimmed, at once: the search was the naming step. No seam change.
- **A refused name** (amended at the recette of 2.2): when `check` answers
  `'taken'` or `'empty'`, the entry stays, disabled, worded with the
  verdict (`com.labre.database.source-name.*`), so a name another
  database's source bears is explained rather than left as "No results".
  The menus' search folds accents as well as case (`foldForSearch`), for
  the filter and for the exact match against the listed sources.
- **Not offered** in "Link an existing source", which only links. (Without
  `sourceName` it was not offered either, until the amendment below.)
- Wordings `com.labre.database.source-search.{placeholder,create}`, the
  second with `{{name}}`. Held by
  `database/editor/src/__tests__/source-search.unit.spec.ts`.

### 2026-10-30: one source list for the view settings and "+ view"

Asked by the Labre product owner on 2026-10-30, at the recette of 2.2.1:
the two gestures that pick a source of this database (a view's settings ›
"Source", and "+ view") drew two different lists, the first without its
search field, the second behind "On an existing source" and "With a new
source". They become one list. This supersedes the three entries of "+
view" (labre PRD REQ-DB-7, §B11 above).

- **The list.** The search field shown from the start, even over one
  source ("Search or create a source", focused on open); the sources of
  this database, filtered by the folded query; last, "Create source
  “typed”" while the query is not empty and no listed source bears it,
  disabled with the host's verdict when `sourceName.check` refuses it.
  The search is the naming step: no "New source" sub-step in this list.
  Without `sourceName`, the typed name is created as is (the same rule in
  every list that carries `typedSourceEntry`).
- **View settings › "Source"** (`popChangeSourcePicker`): under "Choose a
  source" and its back, each source an action, the view's current one
  checked (the menu's `isSelected`, picking it again only closes);
  "Create source" calls `createSource(databaseId, name)` then points the
  view at the new source (`changeViewSource`, `'new'`).
- **"+ view"** (`databaseAddViewMenu`), when there is something to choose
  (several sources, or a way to create or import one): the search field
  (`AddViewMenu.searchPlaceholder`, a widening of data-view's registry);
  each source a sub-menu of the presets; "Create source", which creates
  the source then adds a table on it; under a divider, "Import a view from
  another database". One source and nothing to create or import: the
  presets are still the menu itself.
- **Unchanged.** The picker across databases (the "Linked view of a
  database" slash entry, "Link an existing source") and "New database" /
  "New empty source", which keep `newSourceEntry`.
- Wordings: `com.labre.database.source-search.placeholder` now reads
  "Search or create a source"; `com.labre.database.add-view.existing-source`
  and `com.labre.database.add-view.new-source` are removed. Held by
  `view-settings-source.unit.spec.ts`, `source-search.unit.spec.ts` and
  `add-view-menu.unit.spec.ts` (`database/editor/src/__tests__/`).

### 2026-10-30: a view may read a source of another database

**Red zone** (stored format, §8): one optional field appended to the stored
view data. Decided by the Labre product owner on 2026-10-30 (labre ticket
« Base de données v3 »): a view of a database block may read a source that
belongs to ANOTHER database. It is a live reference: the rows stay in that
database, and what may be edited (cells, new rows, properties) is that
database's rights, which the host decides per source.

- **Stored format.** `ViewBasicDataType.databaseId?: string`: the database
  of the view's source, written only when it is not the block's own
  (`externalSourceId`). Absent means the block's database, so every view
  stored before 2.4 reads exactly as it did; nothing writes it on load; a
  2.3 client ignores it and keeps it through its own writes (`updateView`
  merges), and looks for `sourceId` in the block's database (with unique
  host source ids, "Source not found"). `remapView` and `viewTemplateData`
  drop it with `sourceId` (a copy names the source it reads where it
  lands); a duplicated view keeps it.
- **The resolver.** `ResolveHostedSource` becomes `(sourceId, databaseId?)
=> HostedSource | HostedSourceUnavailable | null`: `HostedDataSourceBase`
  always passes the view's `databaseId`, else the block's
  `externalSourceId` (`currentDatabaseId$`), so a one-argument resolver
  keeps compiling and reading its own database. `sourceOf(sourceId,
databaseId?)` takes the database too. A throwing resolver is logged and
  reads as no source.
- **The opt-in.** `DataSourcePickerService.crossDatabaseViews?: boolean`, a
  widening of the picker seam (§9c). Without it nothing changes: the lists
  stay on the block's database, and a view naming another database reads as
  "Source not found" without the resolver being asked (a host unaware of
  `databaseId` would look for its `sourceId` in the block's database).
- **"Database not shared", "Source in the trash".** A resolver may answer
  `HostedSourceUnavailable`, `{ unavailable: 'unshared' | 'trashed' }`:
  `'unshared'` for a database the reader may not read, `'trashed'` for a
  source in the trash, of this database or another (labre recette of 2.4,
  PO decision: such a view shows the notice until the source is restored).
  The view keeps its title and view bar and draws "Database not shared"
  (`com.labre.database.source-unshared`, `.hint`) or "Source in the trash"
  (`com.labre.database.source-trashed`, `.hint`) with its hint
  (`sourceUnavailable$`): never an error, never "Source not found" and never
  "Connect a source", even under `requireSource`, since re-pointing the view
  would lose a source the reader may get back; nothing is written. A reason
  this build does not know reads as no source. `null` keeps the 2.3
  behaviour.
- **Keyed by the view's database.** `sourcePolicy`, `deleteView`'s
  request, the properties panel's request (`databaseId`, only when it is
  another database), `importView`'s request (and the copy, which keeps the
  view's database) and `saveViewTemplate` name the VIEW's database.
- **One workspace list.** With the opt-in, the view settings' "Source" and
  "+ view" list the sources of every database `list()` returns, as one flat
  list (`workspaceSources`, `@labre/affine-database-editor`): this block's
  database first, in the host's order, then the others by name (accents and
  case folded, numbers numeric; ties by database title), each labelled on
  the right with its database's title (grey). The search filters on the
  source name. The check on the view's source matches database AND source.
  "Create source “typed”" still creates in the block's database. A pick
  writes `databaseId` (`changeViewSource`, `addViewOnSource`); going back
  to the block's database removes it, and the same `sourceId` in another
  database is another source. Source names are unique workspace-wide on the
  host's side (`sourceName.check`).
- **"Connect a source" no longer moves the block's other views.**
  `reconnectDatabaseView` rewrote the block's `externalSourceId`, so the
  block's OTHER views then resolved their `sourceId` in the picked database
  (amends the amendment of 2026-10-29, "B, a host may require a source").
  Now: a block whose only view is reconnected moves to the picked database
  as before (no `databaseId` written); a block with other views, under the
  opt-in, keeps its `externalSourceId` and only the reconnected view names
  the picked database; without the opt-in a view cannot name another
  database, so the block still moves, as in 2.3.
- **Refused names.** The disabled "Create source" line of a refused name
  (amendment above) loses its "+": it read as a button.
- Held by `model/src/__tests__/view-basic-data.unit.spec.ts`,
  `database/block/src/__tests__/cross-database-views.unit.spec.ts`,
  `hosted-data-source.unit.spec.ts`, `database/editor/src/__tests__/`
  `workspace-sources.unit.spec.ts`, `change-source.unit.spec.ts`,
  `view-settings-source.unit.spec.ts`, `add-view-menu.unit.spec.ts`,
  `import-view.unit.spec.ts`, `remap-view.unit.spec.ts`,
  `source-search.unit.spec.ts` and
  `integration-test/…/page/database-cross-database-view.spec.ts`.

### 2026-11-04: a source is renamed from the view's "Source" list

Asked by the Labre product owner after the recette of 1.1 (issue #576): a
person renames the source a view reads from that view's settings, not only
from the host's Settings. The name lives in the host (labre: its base doc,
unique among the workspace's live sources), so the library draws the field
and the host decides; nothing is stored by the library.

- **The seam.** `DataSourcePickerService.renameSource?(databaseId, sourceId,
name): Promise<{ ok: true } | { ok: false; message: string }>`, a
  widening of the picker seam (§9c) beside `createSource` and
  `sourceName`. `sourceId` is the view's stored one, `undefined` for the
  implicit source, as `sourcePolicy` reads it. Absent, the name stays
  read-only, as in 2.5.
- **The step.** "Rename source" heads the list `popChangeSourcePicker`
  opens (the view settings' "Source" and the full page's
  `database.view.source`): a sub-menu in the same cascade, as
  `newSourceEntry` names a new source, its field on the current name. It
  is offered only for the source the view reads, in the block's own
  database (a view reading another database's source under
  `crossDatabaseViews` is not offered it; renaming across databases stays
  in the host's own settings), and never on a read-only document.
- **Enter alone saves.** The context menu's input completes and blurs on
  Escape, and the property rename saves on blur, so Escape saves there;
  here neither `onComplete` nor `onBlur` saves. Enter trims; an unchanged
  name closes the step without a call, an empty one is refused before the
  host is asked; while the host answers the field is dimmed and Enter is
  ignored; `ok` closes the step (the host updates `list()` and the schema
  block title, and the menus follow), a refusal shows its `message` under
  the field, a rejection a generic one; an answer arriving after the step
  closed changes nothing. `sourceName.check`, when given, only warns while
  typing (never about the source's own name, case and accents aside): the
  verb decides.
- Wordings `com.labre.database.source-rename.{entry,failed}`; the field
  reuses `com.labre.database.source-name.placeholder`. Held by
  `database/editor/src/__tests__/view-settings-source.unit.spec.ts` and
  `shared/src/__tests__/services/data-source-picker-null.unit.spec.ts`.

### 2026-11-20: a source not open to the reader's page (`'not-open'`)

Issue #693, from the Labre host's ADR-0073 (a source's rights by
openings): a guest may read a base and a view while the view's source is
not open to the page the guest reads. The host had no reason for that state
and sent `'unshared'`, which drew "Database not shared" over a base that IS
shared. Not a red zone: nothing stored, no schema, no flag, no new seam.

- **The reason.** `HostedSourceUnavailableReason` gains `'not-open'`
  (append-only; a widening of what a resolver may answer). The view keeps
  its title and view bar and draws "Source not open"
  (`com.labre.database.source-not-open`, `.hint`: "This view reads a source
  that is not open to this page. Open the source to this page to see its
  rows.") in place of its body, `data-testid="database-source-not-open"`,
  `role="status"`, exactly as `'unshared'`: no row (even one the answer
  still carries), no "New", no cell to edit, never "Connect a source", even
  under `requireSource`, and nothing written. No button: the gesture that
  opens a source is the host's. The fallback names no role (the library has
  no rights model, no privileged consumer): who may open it (in Labre, an
  owner or a member of the workspace) is a line of the host's catalogue.
- **A live flip.** A mounted view whose answer turns `'not-open'` drops its
  rows and draws the notice; a cell selected before the flip writes nothing
  (a letter, Delete, Backspace, Enter, a paste) and throws nothing; turning
  readable draws the rows again.
- **A falsy answer.** A resolver answering a non-object (`false`, `0`, `''`,
  a JS host's `ok && source`) reads as a missing source, never a TypeError.
- **An unknown reason** (amends "A reason this build does not know reads as
  no source", 2026-10-30, above). It read as a missing source, which
  `requireSource` answers with "Connect a source": a guest of a host newer
  than the library was offered to re-point the view away. Now any
  `{ unavailable }` answer whose reason this build does not know is still
  unreadable: `sourceUnavailable$` answers `'unknown'` (never a reason a
  host sends; `HostedSourceUnavailableState` types the signal) and the view
  draws the neutral "Source not found" wording
  (`com.labre.database.source-missing`, `.hint`) in the same layout,
  `data-testid="database-source-unknown"`, never "Connect a source". An
  answer naming a reason is never read as a schema.
- **The table.** The notice's wordings are one table keyed by every state
  but `'loading'` (`sourceUnavailableNotice`, `source-unavailable.ts`): a
  reason appended without its wording does not compile.
- **The host's, never the library's:** deciding the state (the library
  holds no rights logic, it draws the reason it is given) and the gesture
  that opens a source. A host sends `'not-open'` only once it runs the
  library version that ships this amendment: an older library reads a
  reason it does not know as a missing source, which under `requireSource`
  draws "No source connected" with "Connect a source"
  (`docs/integrate/07-upgrade.md`). A host handling `sourceUnavailable$`
  exhaustively sees `'not-open'` and `'unknown'`.
- Held by `database/block/src/__tests__/source-unavailable.unit.spec.ts`,
  `hosted-source-unavailable-type.unit.spec.ts`,
  `cross-database-views.unit.spec.ts` and
  `integration-test/…/page/database-cross-database-view.spec.ts`.

### 2026-11-20: a database with no view draws an empty state

Reported by the product owner at the acceptance of 4.0, in the playground,
on a base's full page: with one view, "⋯" (view settings) › Delete, or the
same entry of the tab's menu, and the whole views area went (no tab bar, no
"+", no table, only the page title and its properties); nothing but Ctrl+Z
brought a view back. Both entries call `view.delete()`, which removes the
view from `props.views` and nothing else; with no view left, the root
renderer (`DataViewRootUI`) drew nothing, header included, since the header
is drawn by the view (inherited from upstream with the fork, in every
release up to 4.0). `views: []`
is also the schema default of both blocks, so the state also arrives from a
store, an undo, a peer or a paste. No stored field, no schema, no default
changed.

- **The empty state is the engine's.** The root renderer draws it whenever
  the source holds no view (`<data-view-no-view>`, in `widget-presets`),
  under what the block still draws of its header
  (`DataViewRendererConfig.noViewHeader`, a widening): the database block
  its title row with its "⋯" (rename, copy, delete the block) and, for
  native rows under a host that requires a source, the read-only notice.
  One implementation for the inline database, the canvas, a base's full
  page (where the title row is the page heading's, `data-standalone`), table
  and kanban, desktop and mobile: the root renderer is the one place every
  one of them passes, and it is the one that knows there is no view. No
  views bar: it is a row of a view's tabs (its widget reads a view).
- **Its gesture is "+".** A status, "No view" (the only live region,
  `role="status"` on its text), then, where a view may be added
  (`canAddView`: a writable source whose host did not switch creation off,
  `ViewCreationOffKey`), a hint and a "New view" button that pops what the
  views bar's "+" pops (`popAddViewMenu`, the bar's own gesture moved to an
  engine-internal file, `view-manager/add-view.ts`, that no entry point
  exports, so both are one): with the bundle, its `AddViewMenu` (this
  database's sources, "Create source “typed”" once a name is typed in its
  search, "Import a view"); without it, the creatable presets. The view
  added is current, `DatabaseViewAdded` is traced once and the block
  remembers it (`DataViewRendererConfig.onChangeView`, a widening, as the
  bar's `onChangeView`). A read-only document, or `{ database: false }` on
  the database block (which sets `ViewCreationOffKey`), gets the status
  alone: core offers what "+" already offered, never more (§1, §5). The
  hint says only what is always true ("Add a view to show this database's
  rows."): a host may have trashed the rows with the last view.
- **Native rows with no view under `requireSource`.** Their block is locked
  (`locked$`): no "⋯", no "New view". Stored documents leave this state (a
  database whose last view went before the host required a source, a
  peer's deletion, a paste); no creation gesture does. The read-only notice
  is drawn above the empty state, as in a view's header, and its "Move into
  a database" (`moveDatabaseRowsIntoSource`, which accepts a block with no
  view) makes the block read the host source the host answers, with its
  `views: []`: it then offers "New view".
- **The `affine:data-view` block.** It passes its title row as
  `noViewHeader`, and would follow its own "+": it sets no
  `ViewCreationOffKey` under any flag, so "New view" would stay under
  `{ database: false }` and `{ 'data-view': false }` alike, as its "+" does.
  None of this is verified or reachable: the block throws at construction
  (its field initializer reads `this.host` before it has a `std`), and its
  data source (`BlockQueryDataSource`, under a `@ts-expect-error`) implements
  neither `viewManager` nor `readonly$`, which the root renderer and "+"
  read. Both predate this amendment; a follow-up of their own.
- **Not the creation popover.** The lead's first design reused "Connect a
  source" (`DatabaseCreationMenuIdentifier`). It cannot run with no view:
  `connectDatabaseToSource` keeps the block's first view and refuses a block
  without one, and `reconnectDatabaseView` re-points an existing view, so
  both write nothing; and it would connect a native database to a host
  source when the reader only asked for a view back. "+" is the gesture that
  adds a view on every kind of block.
- **Nothing is written.** The state is derived at each render, on mount, on
  an undo or a peer's deletion alike. Undo of the deletion draws the view
  again; redo, the empty state.
- **A stale current view.** `ViewManagerBase.currentViewId$` now answers the
  picked view only while it exists, else the first view: a view a peer, an
  undo or a host's later `remove()` took away stayed current by id, and a
  database with views left drew nothing too.
- **The focus.** The button is a named `role="button"` in the tab order,
  activated by Enter and Space, ringed like the toolbar (#678). Where it is
  absent the status may receive the focus, ringed under `:focus-visible`;
  it holds no `tabindex` at rest, so a click in the frame takes nothing.
  `DataViewRootUI.restoreFocus` puts the focus on the first element marked
  `data-view-focus-fallback` once the renderer has drawn (the button, else
  the status, lent a `tabindex="-1"` until it loses the focus; with a view,
  its "⋯"), only when nobody holds it, and never scrolling the page to it
  (`preventScroll`: the block may be off-screen). Two callers:
  - a menu opened from the keyboard (`popupTargetReturningFocus`) whose
    opener left with what it did: the "⋯" of the last view deleted, or the
    button once a view is added from it (the focus lands on the new view's
    "⋯");
  - a LOCAL write of `views` that leaves none (`focusAfterLastViewRemoved`,
    the database block): the direct removal, the host's `remove()`, an undo
    or a redo; and the way back, a local write that brings a view back after
    none (an undo typed on the empty state's button gives the focus to the
    view's "⋯"). A peer's write moves nothing.
    A mouse gesture leaves the focus on the editor host, so nothing moves.
    **The host's side** (`deleteView`, amendment of 2026-10-29): close your
    dialog, its own focus return included, before you call `remove()`. A
    dialog still holding the focus when the view goes keeps it, and returns
    it to the "⋯" the removal takes away, which drops it on the body.
- **Not done.** "Delete" on the last view is neither hidden nor disabled:
  the product owner chose the empty state, and the Labre host relies on the
  gesture to offer trashing the base (`deleteView`, amendment of
  2026-10-29), which stays the host's; the library carries no trash, rights
  or page deletion. `afterRemove` stays in `HostedDataSourceBase`: with
  `ViewManagerBase` it never acts now (`currentViewId$` reads past a gone
  id), but `viewManager` is a field a host's subclass may replace with a
  manager of its own, whose current id may still go stale. The views bar's
  tabs stay out of the tab order (#678's own follow-up).
- **Consequences.** A host that builds its own `DataViewRootUILogic` gets
  the empty state where it had nothing, with no header unless it passes
  `noViewHeader`; the 4.0 config shape still types (guard
  `engine/src/__tests__/renderer-config-signature.unit.spec.ts`), so the
  engine's change is a minor. No seam's degraded path changes (the seams
  table is unchanged): without the picker, the bundle's "+" lists no
  source and offers the presets.
  - The Labre shell calls `request.remove()` before closing its
    confirmation (`sourceTrashStore.done()`, `source-trash-wiring.ts`), so
    the focus still ends on the body there: it should call `done()` first.
  - The focus rule rests on the transaction being remote for a peer: a sync
    provider applying updates without an origin reads as local and would
    move the focus on an idle peer (the library's peers and Labre's sync set
    one).
  - A redo typed on the view toolbar's "⋯" (Ctrl+Shift+Z, Ctrl+Y) does not
    reach the editor's shortcuts, where Ctrl+Z typed on the empty state's
    button does; the toolbar's key handling is not this amendment's, a
    follow-up of its own.
- Wordings `com.labre.data-view.no-view` ("No view") and
  `com.labre.data-view.no-view.hint` ("Add a view to show this database's
  rows."); the button reuses `com.labre.data-view.views-bar.add-view`. Held
  by `database/block/src/__tests__/no-view-state.unit.spec.ts`,
  `engine/src/__tests__/renderer-config-signature.unit.spec.ts` and
  `integration-test/…/page/database-no-view.spec.ts`.

### 2026-11-22: the « source not open » hint states the fact

Amends "a source not open to the reader's page" (2026-11-20). Its hint
(`com.labre.database.source-not-open.hint`) told the reader to open the
source to the page. In the Labre host only a guest reaches this state (an
owner or a member reads every source), and a guest cannot open a source: the
one reader who saw the sentence was told to do what they cannot (issue
#704). The English fallback now states the fact alone: "This view reads a
source that is not open to this page." Who may open it stays a line of the
host's catalogue, which overrides the key as before: no new key, no new
seam, nothing stored. Held by
`database/block/src/__tests__/source-unavailable.unit.spec.ts`.

### 2026-11-22: the host confirms where a view of its source is placed (`placeView`)

Issue #701. Labre's new database format (its ADR-0073) keeps a source in its
own documents and lets a guest reach a source only once an owner or a member
has opened it to the host page. Placing a view of a source in a document
gives that document's audience a path to the source, so the host must be
able to announce it and let the person cancel, **before** the write.
Watching the Y.Doc afterwards would not do: a view arriving by sync is no
placement, and a cancel could no longer prevent it. Not a red zone: nothing
stored changes, no flag; one optional member on an existing seam.

- **The seam.** `DataSourcePickerService.placeView?(request)`, the symmetric
  of `deleteView` (amendment of 2026-10-29). `request` names the gesture
  (`'add-view'`, `'linked-view'`, `'connect'`, `'change-source'`), the
  database and source the view will read, the document, the block (absent
  for `'linked-view'`, whose block `place()` creates) and, when a view is
  re-pointed, its id. `place()` runs the 4.1 write, one undo step, and
  answers `false` when nothing was written (read-only by then, the anchor or
  view gone, an unknown source, or already called). Not calling it writes
  nothing.
- **The gestures.** "+ view" picking a source (of this database or another
  one), "Linked view of a database", the creation popover's "Link an
  existing source" (connecting a native block or re-pointing a hosted
  view), and "Source" in a view's settings (also `database.view.source`).
  The creation popover was not in the issue's list; it places a view of an
  existing source the same way, so it asks too.
- **Never asked.** A source the gesture created (`createSource`,
  `createDatabase`, "turn into a source"): the host made it for this view.
  An undo, a redo, a paste, a template, a remote change: only the gestures
  call the seam. A read-only document: nothing is placed, nothing asked.
- **Absent.** Each gesture places at once, exactly as in 4.1.
- **Shape.** One helper, `placeViewThroughHost` (`database/block`), beside
  `deleteViewThroughHost`; each gesture hands it the write it already had.
- Held by `database/block/src/__tests__/view-placement.unit.spec.ts`, and
  in `database/editor/src/__tests__/` by `source-search` ("+ view"),
  `view-settings-source` ("Source") and `creation-popover`. The slash
  entry's wiring has no spec of its own (its block insertion is covered by
  the integration suite, the seam by the helper's spec).

### 2026-11-22: the views bar and the quick-setting bar from the keyboard

The follow-ups the 2026-11-20 amendment and #678 left: the views bar's tabs
and "+" stayed out of the tab order, and so did the quick-setting bar's
chips, so a filter or a sort created from the keyboard could be neither
edited nor removed from it. No stored field, schema or default changed.

- **One model, the toolbar's.** No new keyboard model: every tab, "N more",
  "+", the sort chip, each filter or group chip and "Add filter" is a named
  `role="button"` in the tab order (native Tab, visual order), activated by
  Enter and Space, ringed under `:focus-visible`, as the view toolbar's
  controls (`widget-presets/tools/keyboard.ts`). Its two bar-level handlers
  moved there from the toolbar so the three bars share them
  (`keepKeysInBar`: the bar takes the keys of its own model, only in
  keyboard mode, shortcuts with a modifier always through;
  `focusAsBeforeOnPress`: a pressed control has no `tabindex`, so a mouse
  gesture focuses what 4.0.0 focused).
- **Buttons, not a `tablist`.** "N more" and "+" share the row's container
  (`component-overflow`), which a tablist may not own, and a tab here is a
  button that either picks its view or, current, opens its menu. The
  current tab says so with `aria-current="true"` and, writable, with
  `aria-haspopup="menu"`. A roving tabindex with the arrows was not taken:
  the toolbar beside it walks with Tab, and the bar holds only the tabs its
  width draws (a hidden tab is `visibility: hidden`, out of the tab order
  and the accessibility tree, reached through "N more").
- **The focus.** A menu opened from the keyboard gives the focus back to its
  control (`popupTargetReturningFocus`); a control that left with what its
  menu did (the last filter or sort removed, the view deleted from its tab)
  hands it to `restoreFocus`, which lands on "⋯". A view picked from the
  keyboard keeps the focus on its tab: `DataViewRootUI.restoreFocus` takes
  an optional selector (a widening), and the bar passes the picked tab's,
  since the view drawn next may draw the bar again.
- **The redo on "⋯".** The consequences of the 2026-11-20 amendment noted
  that a redo typed on the view toolbar's "⋯" (Ctrl+Shift+Z, Ctrl+Y) did
  not reach the editor's shortcuts. The toolbar was not the cause: it lets
  every key with Ctrl, Meta or Alt through. The undo that brings a view
  back leaves a caret in its first row's title while the focus goes to
  "⋯", and the inline editor of a title or text cell hears every key of
  the page root while it holds a range (`InlineEventService` listens on its
  event source, the page root); the cell's handler stopped every key but
  Escape there, so the redo never reached the dispatcher. On a database
  with no row, or no caret left behind, it did reach (measured inline and
  on a base's full page). The title cell and the rich-text cell now ignore
  a key whose target is outside them (`properties/title/text.ts`,
  `properties/rich-text/cell-renderer.ts`); typing in a cell is unchanged,
  its key's target being the cell's own editable root.
  `integration-test/…/page/database-no-view.spec.ts` types the redo instead
  of calling the store. Not changed: `InlineEventService` itself, which
  every inline editor shares (a follow-up if another consumer of
  `slots.keydown` shows the same).
- **Not done.** The rows of the sort panel (a rule's property, its order,
  its ✕) live inside the menu the sort chip opens, whose keyboard is the
  menu's (arrows over its entries); its "Add sort" and "Delete" are reached,
  a rule's own controls are not. A follow-up of the shared menu.
- Held by `database/block/src/__tests__/views-bar-keyboard.unit.spec.ts`,
  `engine/src/__tests__/toolbar-keyboard.unit.spec.ts`,
  `integration-test/…/page/database-bars-keyboard.spec.ts` and
  `integration-test/…/page/database-no-view.spec.ts` (the redo).

### 2026-11-22: a host panel answers the scopes it lists (`scopes`)

Issue #708. One `PropertiesPanelProvider` decided for the title band
(`scope: 'page'`) and for every database view of the editor (`'source'`):
the database block set its "Properties" opener as soon as a provider
existed. The Labre host needs its panel for a page's property band, and the
data-view's own properties menu for its inline and full-page databases (its
product owner's recette of 2026-11-22). A full-page database could drop the
provider; an inline one lives in a page editor that needs it.

- **The field.** `PropertiesPanelService.scopes?`, typed off the request
  union (`PropertiesPanelRequest['scope'][]`), so a scope added later is
  listable. Absent: every scope, as before.
- **One reading.** `panelFor(panel, scope)` (`@labre/affine-shared/services`)
  answers the panel or `null`. The database block sets
  `PropertiesPanelOpenerKey` only for a panel answering `'source'`;
  `openDatabasePropertiesPanel` answers `false` otherwise, so its callers
  keep the data-view's menu; the title band draws its panel button and
  opens the panel only for one answering `'page'`.
- Not a red zone: nothing stored, no flag; an optional field on an existing
  seam, a widening of a host-implemented type. Held by
  `database/block/src/__tests__/properties-panel-scopes.unit.spec.ts` and
  `fragments/doc-title/src/__tests__/title-band.unit.spec.ts`.

### 2026-11-24: the host's action under "No view" (`noViewAction`)

Issue #707. Amends "a database with no view draws an empty state"
(2026-11-20). The Labre host has bases where the library's "New view" is
the wrong first gesture (a base born with no readable source needs a source
first) and drew its own banner beside the library's status: two status
regions in a row, on screen and for a screen reader, and an embedded block
with no action at all. The host asked for its action to replace "New view",
not only to fill the gap where the library offers none.

- **The seam.** `DataSourcePickerService.noViewAction?(block)`, `block` =
  `{ databaseId, docId, blockId }`, answers a
  `ReadonlySignal<{ label, hint?, menu?, run(anchor) } | null>`. Asked when
  the block's data source is built, for a block with an `externalSourceId`;
  synchronous, and a throw reads as `null`. The database block hands the
  signal to the engine as a data-source service (`NoViewActionKey`).
- **Host wins.** An action replaces "New view" (and its hint), whatever
  `canAddView` says, view creation off included. `null` keeps the 4.1
  state. The status ("No view") stays the library's and the one live
  region; the button takes "New view"'s place in the focus contract
  (`data-view-focus-fallback`, Enter and Space, the ring), and says
  `aria-haspopup="menu"` only when the host says `menu`. `run` receives
  the button.
- **Live.** The empty state reads the signal while drawing: a host that
  learns what to offer after a server read flips it, no remount, no
  invalidation call.
- **Never** on a read-only document. Nothing is written by the state, the
  action's gesture is the host's. Label and hint arrive translated: no key.
- Scope: the `affine:database` block of a host database, embedded in a
  page or on its full page. The `affine:data-view` block has no host
  database and keeps 4.1's state.
- Not a red zone: nothing stored, no flag; one optional member on an
  existing seam. Held by `database/block/src/__tests__/no-view-state.unit.spec.ts`.

### 2026-11-24: a stored `affine:data-view` block draws a placeholder

Issue #745, decision of the product owner of 2026-11-24: draw a placeholder, do not
port `BlockQueryDataSource` for now. Not a red zone: no schema, no stored field, no
flag changes.

- **The placeholder.** `DataViewBlockComponent.renderBlock()` draws the block's title
  row with its "⋯" (rename, copy, delete; absent on a read-only document), then a
  status (`role="status"`, `data-testid="data-view-block-unavailable"`) modelled on
  the database's `sourceUnavailableNotice`: « This view cannot be displayed. » and
  « It was created in another editor; its content is kept. »
  (`com.labre.data-view-block.unavailable` and its `.hint`, in the package's new
  `translations.ts`, ADR 0023). No button in the status: Labre offers no way to
  create such a block, and nothing here may repair one. Its styles sit in the
  block's light-DOM sheet, scoped under `affine-data-view`.
- **The "⋯" is a real button.** It is the block's only control under the
  placeholder, so it moves from a `<div>` with a click handler to a
  `<button type="button">` (tab order, Enter and Space, `aria-haspopup="menu"`),
  named « Block options » (`com.labre.data-view-block.options`), with the house
  focus ring (`--affine-focus-ring-color`). Its menu is unchanged. Not done: the
  focus is not given back to it when the menu closes (the engine's
  `popupTargetReturningFocus` is not exported).
- **The engine is never built.** The render neither constructs
  `DataViewRootUILogic` nor reads `dataSource`; the block's lazy root logic and its
  builder are removed. `BlockQueryDataSource` and its specs stay; the block's public
  members (`dataSource`, `headerWidget`, `toolsWidget`, `selection$`,
  `setSelection`, …) stay, marked `@deprecated` so nobody deletes them as dead code
  before a major. The upgrade path, porting the source
  the way `DatabaseBlockDataSource` is written, needs an ADR of its own.
- **Nothing is written.** Mounting and rendering emit no Yjs update; props are left
  as stored; a snapshot round-trip keeps the block whole. The schema admits no child
  in practice (`affine:paragraph` and `affine:list` do not name `affine:data-view` as
  a parent), so there is none to keep.
- **Flags.** The placeholder lives in the always-on `DataViewRenderViewExtension`, so
  it shows whatever the `data-view` flag says (ADR 0009).
- **Correction to the amendment of 2026-11-20.** Its bullet on the `affine:data-view`
  block says the block « throws at construction ». Since #718 the block constructs
  (its root logic was built lazily, on first render); it was the first render that
  threw, on the unported data source. That bullet's « would follow its own "+" » no
  longer applies: the block never reaches the engine's empty state.
- Held by `database/view-block/src/__tests__/block-mount.unit.spec.ts`,
  `block-styles-scope.unit.spec.ts` and
  `integration-test/src/__tests__/page/data-view-placeholder.spec.ts` (the "⋯" from
  the keyboard).

### 2026-11-24: in a text field of a bar, every key but Escape is the field's

Issue #730. The amendment of 2026-11-22 above says `keepKeysInBar` lets « shortcuts
with a modifier always through ». That let Ctrl/Cmd+A typed in the view search reach
the table's `Mod-a` (every row selected, the field's own select-all lost) and
Ctrl/Cmd+Z reach the editor's undo.

- **Rule.** When the key's target is a text field of the bar (an `<input>`, a
  `<textarea>`, a contenteditable: the search, a rename), every key except Escape
  stops at the bar, shortcuts with a modifier included. Escape keeps the rule of
  2026-11-22. On a control that is not a text field, a shortcut with a modifier
  still goes through.
- **Host-visible.** A host's own document-level shortcut (Ctrl/Cmd+K, Ctrl+S) does
  not fire while the caret is in one of these fields; a host that needs it there
  listens in the capture phase.
- Held by `database/engine/src/__tests__/search-field-keys.unit.spec.ts` and
  `toolbar-keyboard.unit.spec.ts`.

### 2026-12-01: a table column wraps or ends in an ellipsis (`wrap`)

Labre recette of 2026-11-25 (PO): « Activer le retour à la ligne », per column, in the
table's column menu; « par défaut c'est l'ellipse ». **Touches the stored format** (a
view's column entry in the database block's `views` prop): an optional key, no
migration, no new store.

- **Stored.** `TableViewColumn.wrap?: boolean`, next to `width` and `hide`, in each
  table view's own `columns`: per column and per view, shared by every reader of the
  database, carried by every source (the views live in the block for the inline and
  the hosted sources alike, so a host writes nothing). Written only as `true`; switching
  it off removes the key. Nothing is written on load.
- **Read.** Only `wrap === true` wraps; absent, `false` or any other value is the
  default, one line ending in an ellipsis. A client that predates the key ignores it
  and draws the cells as it did.
- **Kept.** The table now spreads a column's stored entry before rewriting it
  (`computedProperties$`), so a resize, a hide or a stat change keeps `wrap` and any key
  a newer client wrote. Before this, a rewrite kept `id`, `hide`, `width`,
  `statCalcType` only. A client that predates this change still drops `wrap` when it rewrites a column:
  the column falls back to the ellipsis, nothing breaks.
- **Visible change.** Before, title, rich text, link and chip cells wrapped and the row
  grew, while a plain text cell already ended in an ellipsis. Every existing table now
  shows one line per cell until a column is switched to wrap. A cell being edited
  wraps, so the caret stays in sight. On hover, a one-line title stops its ellipsis
  before the open and « … » buttons instead of running under them.
- **Menu.** « Wrap text » (`com.labre.data-view.property.wrap`) is a switch in the same
  group as « Hide In View », in the column menu of the desktop, virtual and phone
  tables (`viewScoped` slot of `propertyMenuItems`). The properties list of the view
  settings does not offer it.
- Held by `database/engine/src/__tests__/table-column-wrap.unit.spec.ts`.

### 2026-12-09: a data source may keep its rows (`rowsDeleteLocked$`)

Asked by the Labre shell (issue #763): the PO decided on 2026-11-26 that a guest of a
workspace edits a base's rows and adds some, but never puts one in the trash. The
server enforces it and the shell's `rowDelete` refuses in words, yet the library still
drew « Delete » wherever the view was writable. This amends the 2026-10-29 amendment,
whose « What stays » listed deleting rows: a source may now keep them.

- **The capability.** `DataSource.rowsDeleteLocked$?: ReadonlySignal<boolean>`, an
  optional member (a widening only: a host that implements `DataSource` itself keeps
  compiling). Absent or `false`, rows delete as before. `DataSourceBase` answers
  `signal(false)`; a host overrides it on its own source (the shell's `BaseDataSource`
  extends `HostedDataSourceBase`). The issue asked for `rowsDeletable$` defaulting to
  the writable state; the name and sign follow the siblings `rowsLocked$` and
  `propertiesLocked$` instead (absent means allowed), with the same effect, since
  every row-deleting control is already hidden on a read-only view.
- **On the data source, not on the picker's `sourcePolicy`.** The shell already holds
  the answer per source on its own data source; a `sourcePolicy` field can be added
  later as a widening if a host on the native source needs it.
- **Refused, not only hidden.** `SingleView.rowsDeleteLocked$` reads it;
  `SingleViewBase.rowsDelete` and `Row.delete` delete nothing under it, so a control
  the chrome missed reaches no `rowDelete`. `rowDelete`'s signature is unchanged and
  the host's own methods are not wrapped.
- **The chrome.** Hidden: « Delete Row » / « Delete Rows » of the desktop and virtual
  tables, « Delete » of the phone table, « Delete Card » of the desktop and phone
  boards, the gallery and list row menu's delete, and « Delete Cards » of every group
  menu. Delete and Backspace on a row selection (tables) or on selected cards (board)
  do nothing. A cut of selected rows copies them and removes nothing. No toast, no new
  displayed string: the host's `rowDelete` stays the backstop.
- **What stays.** Adding a row (governed by `readonly$` and `rowsLocked$`), editing
  cells, moving rows, opening a row. The library knows nothing of roles: it reads one
  boolean.
- No stored field, no schema, no new seam. Held by
  `database/engine/src/__tests__/rows-delete-locked.unit.spec.ts` and
  `database/block/src/__tests__/rows-delete-locked.unit.spec.ts`.

### 2026-12-09: the host's actions under an unreadable view (`unreadableViewAction`)

Issue #758, from the Labre host. The Labre product owner decided on 2026-11-25 that a
view whose source was deleted invites to pick another source or to create one, and on
2026-12-09 how. Amends "a source not open to the reader's page" (2026-11-20, "no
button: the gesture is the host's") and "B, a host may require a source" (2026-10-29):
the host could act only on a missing source under `requireSource`, through the creation
popover whose "New empty source" creates a new DATABASE, and `'trashed'` offered
nothing. Not a red zone: nothing stored, no flag, one optional member on an existing
seam.

- **The seam.** `DataSourcePickerService.unreadableViewAction?(view)`, `view` =
  `DataSourcePickerViewRef` + `reason` (`'missing'`: the resolver's `null`;
  `'trashed'`, `'not-open'`, `'unshared'`), answers a
  `ReadonlySignal<{ hint?, actions } | null>`. Never asked while `'loading'` (a
  spinner) nor for a reason this build does not know (`'unknown'`). The reason union
  only widens, and a compile check in `database/block` (`unreadable-view-action.ts`)
  fails when a resolver reason is appended without a place in it. Asked once per view,
  source and reason (cached by the block, dropped with its data source),
  synchronously; a throw reads as `null`.
- **Actions.** `{ kind: 'pick', label }`: the library lists the host's existing sources
  on the button (the creation popover's "Link an existing source" list, no creation)
  and re-points THIS view through `placeView` with gesture `'connect'` and `viewId`,
  the gesture the popover already sends when it re-points a view; the write is
  `reconnectDatabaseView`. `{ kind: 'create', label }`: the naming step
  (`sourceName`), or at once without it, then `createSource` in the BLOCK's database,
  never `createDatabase`, and `reconnectDatabaseView` on the new source, with no
  `placeView`. `{ kind: 'run', label, menu?, run(anchor) }`: the host's, as
  `noViewAction`. Each `pick` or `create` is one undo step; the notice writes nothing.
- **Product owner's decisions of 2026-12-09.** At most two buttons, in the host's
  order, drawn alike: no primary variant, the order is the emphasis; a third is
  ignored (one `console.warn`). No actions for `'unknown'` nor `'loading'`.
- **Degraded.** `pick` and `create` need the `core-database` bundle (core reaches it
  through `DatabaseCreationMenuIdentifier`, whose request gains `offer` and `opener`: a
  registry between library packages, no seams row); `create` needs `createSource`;
  `pick` needs a source of the block's database in `list()` (of any database with
  `crossDatabaseViews`, as a view's "Source": a foreign pick would move the block and
  its other views). An action the library cannot honour is not drawn; `run` always
  is. `null` keeps the library's state: "Connect a source" for a missing source under
  `requireSource`, the bare notice otherwise. A non-null answer replaces "Connect a
  source" even when every action is filtered out (`pick` over an empty list, `create`
  without `createSource`): no button is drawn then; answer `null` to keep the
  library's state.
- **Robustness.** The host is asked once per view, state, source and database, inside
  `untracked` (a signal read in its body subscribes no render); a signal whose value
  throws is logged once per key, a throwing `run` once per click. `create` runs once
  per view while the host answers, and re-reads `store.readonly` before calling it.
  When a `pick` or `create` opened from the keyboard lands, the focus that fell with
  the notice goes to the view's "⋯" (`restoreFocus`), only if nobody holds it.
- **Accessibility.** The status (title and hint) stays the one live region: with
  buttons it moves to an inner element of the notice's frame and the buttons follow it,
  outside, as in `data-view-no-view`; the test id stays on the frame. Each button is in
  the tab order (`role="button"`, `tabindex="0"`, Enter and Space), says
  `aria-haspopup="menu"` for `pick`, for `create` with a naming step and for a `run`
  with `menu`, and a menu opened from the keyboard gives the focus back to it. The
  engine's root entry exports that keyboard contract (`activateOnEnterOrSpace`,
  `keyboardOpener`, `popupTargetReturningFocus`) for it: the root is what core's
  umbrella re-exports, so the `core-database` bundle reaches it too.
- **Never** on a read-only document. Labels and hint arrive translated: no key.
- Held by `database/block/src/__tests__/unreadable-view-action.unit.spec.ts`,
  `source-unavailable.unit.spec.ts`,
  `database/editor/src/__tests__/creation-popover.unit.spec.ts` and
  `integration-test/…/page/database-unreadable-view-actions.spec.ts`.

### 2026-12-09: "Source" on an unreadable view rebuilds it

Issue #831. Amends C of "database v2" (2026-10-28): a pick in a view's "Source"
remapped the view from the CURRENT source's properties (`changeViewSource`). A view
whose source cannot be read (`sourceMissing$`: the resolver answers `null` or
`{ unavailable }`, the test the block draws its notice by) has none, so the remap
dropped every column, filter, sort and grouping and kept keys naming the unreadable
source's properties (the title column). Not a red zone: no stored shape changes, no
seam, no flag.

- The entry stays offered on such a view: it re-points it, as "Connect a source" and
  #758's `pick` do.
- Its pick, and "Create source" from its search, rebuild the view over the new source
  with `reconnectDatabaseView` (id, name and layout kept, its data re-derived): one
  undo step, never on a read-only document, `DatabaseViewSourceChanged` reported as for
  any change of source. The gesture sent to `placeView` stays `'change-source'`.
  Readability is read at the pick, not when the list opens.
- A readable view is still remapped by `changeViewSource`, unchanged (a host calling
  it directly on an unreadable view still remaps from nothing).
- Held by `database/editor/src/__tests__/source-pick-unreadable.unit.spec.ts`.
- 2026-12-25, for a change of source and an imported view alike: a board that loses its
  grouping takes the one a new board would have over the source (a tag first). Where
  there is only text, see the next amendment.

### 2026-12-25: a board makes the property it groups by

Product owner's decision of 2026-12-25: whoever asks for a board wants a board, not a
table. Not a red zone: no stored shape changes, no seam; `DataSource` gains one optional
member, `sourceMissing$`.

- **Rule.** When a gesture gives a board over a source that offers only text to group by
  (the title included), the library adds a `select` property "Status" with the options
  "To do", "In progress" and "Done" to that source and groups by it. The four words are
  translated (`com.labre.data-view.board-property.*`) and written in the editor's language
  at the time of the gesture. No row is filled in: they all show in the group without a
  value.
- **Gestures.** A new view, a layout changed to a board, a connection, a reconnection, a
  change of source, an import. `createBoardProperty` (`database/engine`) holds the rule and
  only gestures call it: `defaultData` is read inside a tracked computation and writes
  nothing. Opening a stored board writes nothing either.
- **Nothing is made** when a property groups by something else than text (select, tags,
  person, checkbox, date, number), or when the board keeps a grouping of its own. So a
  second gesture finds the first one's property.
- **Refusals.** On a read-only document, `propertiesLocked$`, a source that is not loaded
  (`sourceMissing$`, or no property at all: a loaded source has its title) or a host whose
  `propertyAdd` answers `undefined`, the board groups by title, and is a table where there
  is not even that. A host that loads a source only once a view reads it has it unloaded at
  the time of a connection: that board is a table.
- **Undo.** In a native database the property and the view are one undo step. A hosted
  source's property is written by the host in its own document: undoing the gesture takes
  the view back and leaves the property. A host that keeps its sources in the page's own
  document and closes the undo step in `propertyAdd` or `propertyDataSet` gets one step
  for a new view on the current source and for a change of layout; a view added on
  another source, a change of source, an import and a connection may then take several.
- Held by `database/editor/src/__tests__/board-property.unit.spec.ts` and
  `integration-test/…/page/database-board-property.spec.ts`.
