# ADR 0034 — One seam per panel the library opens; one façade for the host's own panels

- Status: accepted (2026-10-09)
- Deciders: Mathieu Jolly
- Relates to [ADR 0008](./0008-command-registry-foundation.md) (one
  command registry, `runCommand` as the single bottleneck),
  [ADR 0011](./0011-editor-anchored-info-panels.md) (the library's own panels
  anchor to the editor), [ADR 0013](./0013-cynefin-framworks-carries-no-validation-rules.md)
  (the "closed against this ADR" device) and
  [ADR 0031 §12](./0031-canvas-layers-hide-and-grid.md) (the selection pane's
  seam, the model this one generalises)

## Context

The product owner asked whether the frame panel — the side panel that lists
and reorders the frames a presentation walks through — could be redrawn by a
host the way the artefact catalogue and the selection pane already can. The
audit that answered found four things.

**Three seams say "host, show a panel", and nothing else.** The library asks
the host to show a panel through `ArtefactCatalogueExtension`
(`open(owner)`, `close`), `SelectionPaneExtension` (`open()`, `close`) and
the `SidebarExtension` inherited from AFFiNE (`open(tabId?: string)`, `close`,
`getTabIds`). The first two accept `null`, and every consumer reads that
absence the honest way: no button is drawn for a panel that would not open.
The third has one caller in the whole library, the "View in TOC" action of
the note toolbar's toast (`packages/affine/blocks/note/src/configs/toolbar.ts`),
which opens the tab named `'outline'`; a string nobody types elsewhere, on a
seam shaped for a sidebar the library never had. `SidebarExtension` is not the
seam that opens a document beside the canvas: that is
`RefNodeSlotsProvider.docLinkClicked` with its `openMode`, or
`PeekViewProvider`.

**The frame panel has no seam because nothing in the library opens it.** No
toolbar button, no command, no shortcut: `affine-frame-panel` is a component
a host mounts (the playground's debug menu does). A seam with `open` and
`close` would have no caller on the library side, and a row in the seams table
promising a degraded behaviour that never happens.

**What a host panel needs is scattered, and one write path is missing.** A
host that draws its own catalogue imports `armArtefact` from the edgeless
toolbar widget; its own selection pane imports `selectionPaneTree` from the
surface block and the `canvas.*` commands from the registry; its own frame
panel would read `EdgelessFrameManager.frames` from the frame block — four
packages, three levels of abstraction, no page naming them together. And the
frame order has no command at all: the library's panel writes
`presentationIndex` by hand (`frame-panel-body.ts`, `_reorderFrames`) with no
read-only check and `captureSync` after the write, and the presentation
toolbar's order menu (`present/frame-order-menu.ts`) writes it a second time,
differently. A host could only have copied one of the two.

**Two drag-to-reorder gestures drifted.** The frame panel's
(`fragments/frame-panel/src/utils/drag.ts`) runs on mouse events, never checks
`readonly`, ignores Escape and draws its drop line at the top of the list for
a drop after the last card; the selection pane's (`selection-pane-widget.ts`,
"Drag to reorder") runs on pointer events, refuses on read-only, shows a
`not-allowed` cursor and swallows Escape. The pane's docblock says it copied
"the frame panel's model"; a comment held the two together, and a comment
holds nothing. Only the 5px threshold, `panelDragStarted`, was shared.

A universal panel connector — one seam, `open(request)` routed by panel kind —
was studied against the two shipped seams and rejected: it would fold three
contracts into one object without removing what actually varies (a default
per panel, a typed argument for one of them, a `null` per panel), it would
turn the host's single implementation into a router, it would break or
double-path two published host contracts, and its fourth consumer does not
exist. The `open/close` direction is not where the duplication is. The
host→editor direction is.

## Decision

1. **Editor→host: one dedicated DI seam per panel the library itself opens,
   and no universal router.** `ArtefactCatalogueExtension` and
   `SelectionPaneExtension` stay as they are. The note toast's "View in TOC"
   gets its own seam, `OutlinePanelExtension({ open, close } | null)` /
   `OutlinePanelProvider`, shaped exactly like the selection pane's; absent or
   `null`, the toast offers no link.
2. **`SidebarExtension`, `SidebarService` and `SidebarExtensionIdentifier`
   are removed**, not deprecated: a public export is not a persisted
   identifier, the seam had one caller, and a host that implemented it sees
   a compile error at upgrade whose fix is one rename.
3. **The frame panel gets no seam.** Nothing in the library opens it; a host
   that wants its own mounts its own component beside the editor, and the
   "start the presentation" button is the host's (`PresentTool` is exported).
   An audit reporting a missing `FramePanelExtension`, or a missing universal
   panel seam, is closed against this ADR.
4. **Host→editor: one façade module, `@labre/affine/host-panels`.** Named
   functions only — re-exports of what already exists (`runCommand`,
   `getCommandsForSurface`, `getCommandIcon`, `armArtefact`,
   `selectionPaneTree`, …) plus one-line helpers (`frameList`, `selectModels`,
   `fitToModel`) — no class, no object with state, no Lit type named in its
   signatures. The library's own panels and a host's panels call the same
   functions, which is what makes their behaviour the same.
5. **Every write a host panel performs is a core command run through
   `runCommand`.** `canvas.frame.reorder` (`{ ids, before }`, `before: null`
   = the end) is added so the frame order has one; the library's frame panel
   and the presentation order menu write through it too. The read-only
   refusal, the no-op detection and the single undo step live in the action,
   once.
6. **One drag-to-reorder controller for both panels**,
   `createPanelReorderDrag` in `@labre/affine-shared/utils`: pointer events,
   the shared threshold, read-only refused at the press, the gap computed from
   live row rects, a mask whose cursor says `grabbing` or `not-allowed`,
   `pointercancel` and **Escape cancel the gesture** (nothing written), the
   click after a release swallowed once. Ghost rendering and the drop
   predicate stay the panel's. **Both panels move the whole selection**, so
   `canvas.element.reorder` widens to accept `ids`.

## Consequences

- The seams table gains the outline row and loses the sidebar row; a host
  reading it sees three panel seams, each with a `null` story, and a pointer
  to `docs/integrate/08-host-panels.md` for the other direction.
- `@labre/affine/host-panels` only widens from here (a type-level guard holds
  its 0.46 call shapes, `docs/lessons.md` 33). A verb a host panel needs and
  cannot find there is a gap in the façade, not a reason to import a widget
  package.
- The frame panel's drag refuses on a read-only document, draws its line
  under the last card, writes through the command and undoes in one step. The
  selection pane's Escape now cancels instead of waiting for the release; its
  drag moves every selected row of one stack, and refuses a selection that
  spans several.
- The presentation order menu keeps its own gesture (a popover, not a panel);
  only its write goes through the command. A `ponytail:` line names the
  ceiling and the upgrade path.
- Nothing stored changes: `presentationIndex` keeps its meaning and its
  fractional-key format; a document reordered by a 0.45 client reads the same.
- Revisit this decision at a **fourth panel the library itself opens**, or
  when a host registers panels dynamically. Then a router is reconsidered
  with the three seams as its first adapters — not before.

## Amendments

### 2026-10-13 — View actions for a host menu

Context: Labre v2 gives its header one ⋯ menu split by reach ("This view",
"This page", "Space", PRD REQ-HD-1/HD-2), and the header carries only what
serves both views: what is proper to a view belongs to the editor. Labre's
document page built that section by hand — the grid commands looked up by id,
`CanvasGrid.visible$` read directly, `ExportManager.exportPng()` called
outside the registry (no usage measured, a download the host could not
intercept), `PresentTool` armed with its own timer.

Decision, in the façade's direction (the host calls the editor), no new seam:

1. **A sixth command surface, `'view-menu'`**: the actions proper to the view
   the editor shows. `canvas.grid.toggle` and `canvas.grid.saveForEveryone`
   join it; three core commands are added on it and on the palette:
   `canvas.export.png`, `canvas.export.pdf` (surface block, edgeless) and
   `canvas.present` (frame block, edgeless, so `frame: false` removes it).
   The page view has none yet.
2. **`CommandDescriptor.checked?(std)`**: a toggle's state, readable by a
   host, reactive when read inside an effect. In neither manifest.
   `canvas.grid.saveForEveryone`'s `when` narrows to "this viewer has a grid
   of their own" (`CanvasGrid.source$ === 'local'`), the follow-up the hosts'
   menus already showed after a toggle.
3. **A file goes to the host, not to the browser behind its back**: a command
   that produces one takes `CommandFileParams` (`deliver?(file)`); given it,
   it hands `{ blob, filename }` over, else it downloads (the palette, a
   standalone editor). `ExportManager` gains `pngFile()` / `pdfFile()`, which
   render and never download; `exportPng()` / `exportPdf()` call them and
   download (and the internal `FileExporter` they used is gone).
4. **`runCommandAsync`** in `@labre/std`: `runCommand`'s bottleneck, awaited,
   rejecting on failure, so a menu can spin and report. A separate function: a
   promise returned by `runCommand` would float at every existing call site.
5. **The façade projects and runs**: `getViewActions(std, mode?)` →
   `ViewAction[]` (id, section from `category`, label resolved through the
   catalogue seam, label key, icon key, `checked`, `disabled`), and
   `runViewAction(std, id)` → `Promise<{ file? }>`, invoked as
   `{ surface: 'view-menu', source: 'context-menu' }`.

Consequences: no seam row, no flag, nothing stored; the library still draws
no page menu. Present from the page view stays the host's composition: its
own mode toggle first (it owns the toggle's state and the persisted mode),
then `canvas.present` on the new scope once the canvas has mounted. The
exports and Present declare no `telemetry` (they name no framework, like
`export.svg`); usage is measured. Guard: `view-actions.unit.spec.ts`; the
call shapes join `host-panels-signature.unit.spec.ts`.

### 2026-10-13 — a fourth panel seam, the properties panel

ADR 0035 §9b adds `PropertiesPanelExtension({ open(request), close } | null)`,
which the title band's panel button calls (ADR 0035 §11). It is the fourth
panel the library itself opens, the trigger this ADR set to reconsider a
router. Reconsidered and still rejected: the new seam has the same shape as
the other three (two verbs, `null` = no button, no library default), its
typed request is the catalogue's `open(owner)` pattern and not a panel kind,
and a router would still fold four contracts into one without removing the
`null` story each one keeps. Nothing a host registers dynamically yet. The
trigger moves to a **fifth** panel the library opens, or the first host that
registers panels at run time. The properties panel's host side lives in
[08-host-panels.md](../integrate/08-host-panels.md) beside the other three;
`@labre/affine/host-panels` gains the band's vocabulary
(`formatPropertyValue`, `isPropertyValueEmpty` and the sheet and request
types), held by `host-panels-signature.unit.spec.ts`.

### 2026-10-14 — The exports of a view, one list

Context: Labre v2 gathers every export behind ONE "Export…" entry of its
header ⋯ ("This page"), listing the formats of the view shown (P4 default 6,
contract C). The view actions held PNG, PDF and draw.io; the page view held
none; Markdown and HTML lived in `MarkdownTransformer.exportDoc` /
`HtmlTransformer.exportDoc`, which download; the whole-canvas SVG did not
exist (`export.svg` takes one selected board); each framework's format was a
selection command on its own toolbar.

Decision, still in the façade's direction, no seam, nothing stored:

1. **The `'export'` category is the mark.** `getViewExports(std, mode?)` is
   the `'export'` section of `getViewActions`, in its order. Every entry
   resolves `runViewAction` with `{ file }` and downloads nothing.
2. **Three core commands** on `'view-menu'` and the palette:
   `page.export.markdown` and `page.export.html` (root block, `scope:
'global'`: the page's text is the same in both views; a zip with
   `assets/` when it holds files), through the new
   `MarkdownTransformer.docFile` / `HtmlTransformer.docFile`, which
   `exportDoc` now calls; `canvas.export.svg` (surface, edgeless), the board
   export's renderer replay over every element and painted block this viewer
   sees (`renderCanvasSvg`). The canvas's DOM blocks (notes, frames, images,
   embeds) have no SVG painter and are not drawn; the description says so.
3. **The framework formats are DERIVED, not registered.** One view action
   per `*:export` capability a framework registered,
   `canvas.export.<framework>.<format>`, built at read time from the
   interchange registry (`interchangeExportActions`), owner and `telemetry`
   the framework's (element `canvas:export-<format>`), listed while the board
   holds an element of that framework, writing the whole board (a semantic
   export is a statement about the board; logic keeps what a viewer hid, ADR
   0031). The flag decides through the registry: a gated framework registers
   no capability. Owner `'canvas'` is skipped (`canvas.export.drawio` exists).
   Registering them as commands was rejected: each would enter `getCommands`,
   hence the catalogue every framework command must sit in, the
   per-framework counts and the senior row's cap (C4 sits at 14 of 14), and
   Settings › Shortcuts, for an entry only a host menu draws. One label key,
   `com.labre.command.canvas.export.interchange` ("Export {{framework}} as
   {{extension}}"), so `ViewAction` gains an optional `labelParams`.

Consequences: a framework that declares an exporter is listed with no
change in the façade or the host. The derived entries are absent from the
palette and Settings › Shortcuts (each framework keeps its selection export
there). The full page of a database lists the page exports too, in their own
section. Guards: `view-actions.unit.spec.ts` (listing, flags, labels,
telemetry, files), `canvas-svg-export.spec.ts` (integration).

### 2026-11-04 — The reorder drag scrolls its list

The controller's contract (§6) gains an optional `scroller`: a row held in a
20 px band along the list's top or bottom edge scrolls it once per animation
frame, proportionally to the depth in the band and at most 30 px a frame
(`panelEdgeScrollDelta`, the canvas edge pan's rule), and the gap is resolved
again after each step and on each `scroll` of the box, so the line follows the
rows under a still pointer. Absent, nothing changes; the selection pane, the
frame panel and the playground's host slide list pass it. Guards:
`panel-reorder-drag.unit.spec.ts`, `selection-pane-drag.spec.ts`.

### 2026-12-29 — A catalogue drop, and two editors at once

The Labre app shows a canvas, a base or the open page itself in a side panel
beside a page. Its catalogue is dragged natively, and the façade only armed an
artefact for a click.

1. **`placeArtefact(std, command, point)`** places at a client point what a
   click places: `placeArtefactAt`, extracted from the placement tool, which
   calls it too. One undo step, selected, ids returned; `[]` and nothing
   written without a canvas, on a read-only document or outside the canvas.
   The invocation is `catalogue` / `toolbar:dnd`, and `runCommand` still
   reports it once.
2. **One undo step was not true of the click either**: the frameworks' actions
   end with `captureSync`, so the move to the pointer was a step of its own
   and the first undo took the artefact back to the centre of the view. The
   move now joins the creation's step.
3. **The other editor refuses through a seam that exists**, the `'refuse'`
   verdict of `PageDropExtension`. No new seam.
4. **A drag from the canvas toolbar ends in its own editor.** Released outside
   the editor, or over another one laid on it, it is cancelled as Escape does.
   A release over the toolbar still cancels as before.
5. **The same document in both editors: a store each**
   (`doc.getStore({ id })`), because the selection lives on the store. One
   shared store works too, with a shared selection. The table is in
   `docs/integrate/08-host-panels.md`.

Guards: `place-artefact.spec.ts`, `toolbar-drag-outside.spec.ts`,
`same-document-twice.spec.ts` (integration),
`host-panels-signature.unit.spec.ts`.
