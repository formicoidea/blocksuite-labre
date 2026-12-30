# @labre/std

## 6.0.0

### Patch Changes

- @labre/global@6.0.0
- @labre/store@6.0.0

## 5.7.0

### Patch Changes

- @labre/global@5.7.0
- @labre/store@5.7.0

## 5.6.0

### Patch Changes

- 6541436: Enter in a text of the canvas goes to the line right below. In a canvas text, which every framework names its elements with, and in a connector's label, an empty line was five lines high while the text was edited, with the caret on the middle one, so the caret dropped three lines and came back up at the first letter. A text left with an empty line in it was stored that tall too; such a box is left as it is when the document opens, and takes its right height the next time the text is edited.
- ec36026: A picture or file pasted in a page is written once, naming its file: a page locked or closed during the upload, or a block taken out of view, no longer leaves a block that names no file. A file the host refuses is not inserted, and the rest of the paste is; a block that fails to convert no longer drops the ones after it. On a page locked before the host answers, the file is not inserted and the person is told. A paste that brings no file no longer leaves a listener behind. The caret follows the paste only if the person has not moved it meanwhile. A line pasted in another keeps the order of the lines under it, and brings the pictures it had under it.
- 6eb3746: The stored box of a canvas text is the size its text is laid out at, whatever the zoom, the rotation or the part of the canvas in view: a rotated text no longer stores the box around its rotation, and the 50px minimum width no longer grows with the zoom. Only the author of a change stores it: a viewer writes nothing, so a text moved right after typing stays where it was put, and a viewer gets no undo step for someone else's words. An undo made at another zoom can be redone, and an undo no longer sends a text two people typed in to the origin. Opening a document or looking at it writes nothing: a missing or wrong box is corrected, outside the undo history, by the first click on the text, edit, move, resize or rotation, once its font is in and the text is on screen. Until then the pointer, the marquee and the selection frame go by the text as drawn. A new text whose font is still to come keeps the width it is drawn at when it is left, not the 50px it started with. A view can implement `beforeTransform()` to correct what a gesture is about to read; `store.history.correct()` writes outside the history without hiding the step below; `FontLoaderService.isLoaded()` tells whether a font file is in (#921, upstream AFFiNE #16109).
- Updated dependencies [ec36026]
- Updated dependencies [f93e341]
- Updated dependencies [6eb3746]
  - @labre/store@5.6.0
  - @labre/global@5.6.0

## 5.5.1

### Patch Changes

- @labre/global@5.5.1
- @labre/store@5.5.1

## 5.5.0

### Patch Changes

- @labre/global@5.5.0
- @labre/store@5.5.0

## 5.4.0

### Patch Changes

- @labre/global@5.4.0
- @labre/store@5.4.0

## 5.3.2

### Patch Changes

- 968412a: A canvas element with a huge or non-finite box (1e8 units wide, or `Infinity`) no longer freezes every client that opens the document: the grid index keeps such an element in an overflow set instead of filing it in a billion cells, and a query that large scans the elements instead of the cells (#862).
  - @labre/global@5.3.2
  - @labre/store@5.3.2

## 5.3.1

### Patch Changes

- @labre/global@5.3.1
- @labre/store@5.3.1

## 5.3.0

### Patch Changes

- @labre/global@5.3.0
- @labre/store@5.3.0

## 5.2.0

### Patch Changes

- @labre/global@5.2.0
- @labre/store@5.2.0

## 5.1.0

### Patch Changes

- @labre/global@5.1.0
- @labre/store@5.1.0

## 5.0.0

### Patch Changes

- Updated dependencies [6094855]
  - @labre/global@5.0.0
  - @labre/store@5.0.0

## 4.12.0

### Patch Changes

- @labre/global@4.12.0
- @labre/store@4.12.0

## 4.11.0

### Patch Changes

- Updated dependencies [af6689a]
  - @labre/global@4.11.0
  - @labre/store@4.11.0

## 4.10.0

### Patch Changes

- @labre/global@4.10.0
- @labre/store@4.10.0

## 4.9.0

### Patch Changes

- bff537a: Raise the dompurify floor to ^3.5.1 (from ^3.4.16) for GHSA-hrxw-jjj6-2g2j. Same major; the library never sets `SAFE_FOR_TEMPLATES`, the option the advisory concerns. dompurify is a peer-level dependency hosts also import, so dedupe it to 3.5.1 or later on the host side.
- bb2c36b: A copied or exported @-mention now writes the words its chip shows instead of a blank: `@Name` when the host's `UserProvider` knows the member, the inactive-member wording for a removed one, the unknown-member wording otherwise, in `text/plain`, `text/html` and Markdown. The mention package gains a `./store` entry (`MentionStoreExtension`, registered by `getInternalStoreExtensions()`). The clipboard now hands its adapters a provider that resolves single services on the editor side, so a host's `UserServiceExtension` and `TranslationExtension` reach the copy; `MarkdownDeltaConverter` takes an optional `provider` and passes it to inline matchers, as the HTML and plain-text converters already did.

  The table's cell-range copy uses the same provider, exported from `@labre/std` as `ClipboardAdapterProvider`. Two visible effects of the host's services now reaching every copy: with a `ThemeProvider`, copied highlighted or coloured text writes its colour into `text/html` (`<mark style="background-color:…">`, coloured spans) instead of a bare `<span>`; with a `NotificationProvider`, a `ClipboardAdapter` error (file too large, size limit) now toasts.

  - @labre/global@4.9.0
  - @labre/store@4.9.0

## 4.8.1

### Patch Changes

- @labre/global@4.8.1
- @labre/store@4.8.1

## 4.8.0

### Minor Changes

- 2564768: Hosts can add their own inline specs to rich text.

  `HostInlineSpecExtension(name, provider => spec)` (`@labre/affine/std/inline`) registers an inline spec under `HostInlineSpecIdentifier`; the default inline manager, read by paragraphs, lists, callouts, tables and database cells, appends every host spec after its built-in list, so the host's attribute survives normalisation and its renderer is chosen. The built-in order is unchanged. `InlineManagerExtension` gains an optional `hostSpecs` flag (default `false`) for a manager of your own. `AffineTextAttributes` accepts `host-${string}` keys. Without a registered host spec, its inline degrades to the inserted plain text; keep the spec registered for as long as stored documents hold it (docs/integrate/04-host-seams.md).

### Patch Changes

- @labre/global@4.8.0
- @labre/store@4.8.0

## 4.7.0

### Patch Changes

- @labre/global@4.7.0
- @labre/store@4.7.0

## 4.6.1

### Patch Changes

- @labre/global@4.6.1
- @labre/store@4.6.1

## 4.6.0

### Patch Changes

- @labre/global@4.6.0
- @labre/store@4.6.0

## 4.5.0

### Patch Changes

- @labre/global@4.5.0
- @labre/store@4.5.0

## 4.4.0

### Minor Changes

- 098a74a: Native bold, italic and underline controls now format rich text (#743, after
  upstream toeverything/AFFiNE aaf0c9f). The iOS selection menu (B / I / U) and
  similar native controls send a `beforeinput` of type `formatBold`,
  `formatItalic` or `formatUnderline` with no key event, so nothing happened.
  Every keymap bound with `bindHotkey` now runs the binding it registered as
  `Mod-b`, `Mod-i` or `Mod-u` for these inputs, on all platforms, through the
  same binding and keyboard state as the real shortcut; the input is prevented
  only when the binding handled it. Nothing runs during
  a composition, an armed chord is left armed, and the Android Backspace
  routing is unchanged.

### Patch Changes

- 098a74a: Ctrl+A (Cmd+A on macOS) in the equation editor selects the whole formula on
  Firefox too, and typing or Backspace then replaces it (#741, port of upstream
  toeverything/AFFiNE a2dbbec). The equation editor handles the shortcut itself
  and selects through its inline editor instead of leaving it to the browser.

  In every inline editor, an input typed over a non-collapsed selection now
  replaces that selection even when the browser reports a different target
  range: Firefox reported the target range of a select-all from the editor
  root, and the input landed in the wrong place. A collapsed caret still uses
  the target range (word and character deletion depend on it), and so does a
  spellcheck or autocorrect replacement (`insertReplacementText`), which
  Firefox fires with the misspelled word as target range before selecting it.

- f7584b1: An element deleted in the same transaction that adds another no longer emits
  `elementUpdated` after it has left the surface (#681). Until now it stayed
  mounted until its `elementRemoved`, which comes after the transaction's
  `elementAdded`: a group read in that window (the board stacking rule reads
  every top-level bound on a local addition) recomputed its bound and emitted an
  update whose id `getElementById` no longer resolved, and the spatial index
  threw `Cannot read properties of null (reading 'externalXYWH')`. The element
  is now silenced as it leaves the surface; `elementAdded` and `elementRemoved`
  keep their order and their payload, and an `elementRemoved` subscriber still
  reads the removed model.
- 9416f0c: `store.dispose()` now releases a store for good (#746, ADR 0057). It detaches
  every Yjs observer the store and its blocks attached (their props' proxies,
  `Text` and `Boxed` included), its awareness listener and its `selectionV2`
  entry, and destroys its undo manager; the surface model detaches its
  elements observer too. The document's container forgets the store, so the
  next `doc.getStore()` builds a new, live store from Yjs instead of handing
  the disposed one back. A release writes nothing to Yjs: nothing stored is
  lost or changed. A reopened document starts with an empty undo history.

  **New throw:** a disposed store throws a `BlockSuiteError`
  (`ErrorCode.ModelCRUDError`) from `load()` and from every mutation entry
  point (`addBlock`, `addBlocks`, `addSiblingBlocks`, `updateBlock`,
  `deleteBlock`, `moveBlocks`, `transact`, `withoutTransact`, `undo`, `redo`);
  its reads keep answering its last state, and a second `dispose()` does
  nothing. `load()` used to revive a disposed store half-way, deaf to remote
  changes. Two stores on the same document (the editor's and a query
  preview, a readonly mirror) still share one proxy per nested prop, so they
  can never read different nested values, and each is now notified of nested
  changes (a second store was not); releasing one store leaves the other's
  reactive. `BlockMetaService` subscribes once per store however often
  `load()` runs.

  **New API:** `store.disposed` answers whether a store was released: code
  that resumes after an `await` checks it before writing. The library's own
  gestures do (an image or attachment upload or measure, « Replace », «
  Embed view », « Turn into image », link-preview refreshes, the embed and
  keyboard-toolbar dialogs, paste preparation, « create linked doc », the
  mindmap import, the drag merges, « turn into source »): a document closed
  while one waits is left alone, nothing written and nothing thrown. A
  `load(initFn)` whose `initFn` disposes of the store attaches nothing
  afterwards. `doc.defaultStore` (never builds one) and
  `doc.defaultStoreChanged` tell when a document gets or loses its default
  store; `followDefaultStore(doc, attach)` (`@labre/affine-shared/utils`)
  follows another document's default store without keeping it. The linked-doc
  card, the data-view source and the surface-ref use them: a document closed
  while another document shows it is released, nothing of the library opens
  it again, and the card refreshes when it is opened again. The card reads
  the document's title and trash from its meta, and its content from the
  open store or, when nobody has the document open, from a readonly store of
  its own released with the card (its `linkedDoc` is `undefined` while none
  is open). The data-view source lists the documents open. Readers of
  another document once (`docCRUD.get`: an export walking a synced document,
  an import checking a linked one) get its open store, else its readonly one,
  through the new `storeToRead(doc)` (`@labre/affine-shared/utils`). The
  surface-ref finds the document of its element from Yjs and builds a
  readonly store for that one alone. `DocDisplayMetaService` no longer
  builds the store of every linked document it names.

  **Deprecated:** `DocDisplayMetaService`'s public `iconMap` and `titleMap`
  keep their type and stay empty: the service builds no store, so there is
  nothing to key them by. Read `icon(pageId)` / `title(pageId)`. The `Doc`
  interface gains two required members, `defaultStore` and
  `defaultStoreChanged`: nothing to do for a host that uses the library's
  workspace classes, a compile error only for one that implements `Doc`
  itself.

  `doc.getStore({ readonly: false })` now returns one store per document, as
  `readonly: true` does, instead of building a new one on every call, and
  `doc.removeStore({ readonly: false })` forgets it. It stays a store distinct
  from the default `doc.getStore()`; with an `id` it is still keyed by the id.

  The library's own previews release their query stores: the drag image when
  the drag ends, the linked-doc card when it needs other blocks or
  disconnects, the frame card and the surface-ref note when they disconnect.
  Previews asking for the same store share it through the new
  `holdPreviewStore(doc, options)` (`@labre/affine-shared/utils`): the last
  release disposes of it. The frame card used to remove its store under the
  wrong key and kept every one.

- Updated dependencies [9416f0c]
  - @labre/store@4.4.0
  - @labre/global@4.4.0

## 4.3.0

### Patch Changes

- @labre/global@4.3.0
- @labre/store@4.3.0

## 4.2.0

### Patch Changes

- 82c5534: Canvas toolbar keyboard, the gaps found in the 4.1.0 acceptance (ADR 0054,
  amendment of 2026-11-22). Enter on the Templates button now puts the keyboard
  in the panel's search field; Tab goes on to the categories and the cards, the
  arrows walk them, and Enter on a card places the template at the centre of the
  view. Enter on a mind map style places the mind map at the centre of the view
  instead of picking it up with no key to set it down
  (`EdgelessDraggableElementController.dropAt`, new). At a narrow bar (one senior
  tool a page), → from Text now moves the focus to Add file's own button: each
  senior tool draws its own cell. The Shape tool taken from the keyboard no
  longer draws its ghost in the canvas's top-left corner: with no pointer over
  the editor it is hidden until the pointer moves over the canvas, read from the
  new `ToolController.pointerOnHost# @labre/std
  signal; a pointer resting on the canvas
  keeps it where it rests. The mouse is unchanged.
- 53b75d4: An editor unmounted while active (removed after a click, a focus or with the
  pointer over it) is no longer kept in memory by `UIEventDispatcher`, whose
  active dispatcher is a static: it stayed there, with its std, DI container
  and detached DOM tree, until another editor was activated. `unmounted()` now
  deactivates the dispatcher, so `std.event.active` reads `false` after the
  editor is removed.
- 53b75d4: An unmounted editor no longer stays in memory through its document's canvas
  surface. `SurfaceMiddlewareExtension` installed the editor's surface
  middlewares on the store's surface model and never took them out, so a host
  that keeps its workspace open kept one detached editor (its std, DI
  container and DOM tree) per document opened on the canvas, and a write to the
  surface with no editor mounted still ran the unmounted editor's `beforeAdd`
  (last-used props, layer index). The editor now takes its own middlewares back on
  unmount and the last editor still mounted on that store gets its back (a
  mode switch, two editors on one store in a split view), and a
  store with no surface no longer keeps the effect waiting for one after the
  editor is gone.

  `SurfaceBlockModel.applyMiddlewares(middlewares)` now returns a function that
  removes them and reinstates those of the editor mounted before; callers that
  ignore the result keep the previous behaviour.

  Hosts: call `workspace.dispose()` when a workspace goes; its awareness
  interval otherwise keeps the workspace, its stores and their blocks
  reachable (docs/integrate/02-mount.md).

- f7cba5d: `surface.addElement` no longer saves a half-written canvas element (#669, write side, ADR 0056). Up to 4.1.0, a value Yjs cannot store — a store `Text` (`@labre/store`) given as a text or a label, a class instance, a Yjs type already in a document — made the write fail half-way inside `store.transact`, which only logged it: `addElement` returned an id, and the document kept an element with some of its keys (for a `text` element, no `type`, `id` nor `xywh`, so every reader skipped it), or a shape or connector silently lost its label and the props after it.

  - A store `Text` is now accepted and stored as a `Y.Text`, by the store's own rule: its `Y.Text` while it is in no document, a copy once it is (`updateElement` converts it too). The props object you pass is no longer modified, so it can be passed again.
  - Any other value a declared field cannot store makes `addElement` (and `createDetachedElement`) **throw**, naming the keys, before anything is written: no stored element, no model, no event. A host, an importer or an agent that passed such a value now hears about it instead of getting a broken element. Well-formed calls are unchanged.
  - `type` and `id` are now the first keys of a new element's stored map.

  Three limits ADR 0053 left open are closed. A peer that replaces the map stored under an existing element key is now read as the removal of the old element then the addition of the new one (`elementRemoved` first, then `elementAdded`, same id), so the canvas no longer keeps a model bound to a map that left the document, and a skipped element replaced by a readable one appears without a reload. `serialize()` now returns the element's key as its `id`, so copy, paste and duplicate work in documents whose elements were stored without `id` (#681): copying several elements pasted only one, a group was not pasted, a copied connector stayed attached to the original. A connector stored without `mode`, or with a mode this version does not know, is routed as a straight line instead of throwing, and one connector whose routing throws is reported once and no longer stops the other connectors of the canvas from being routed, when the canvas opens or for the rest of the session. Nothing persisted changes.

  - @labre/global@4.2.0
  - @labre/store@4.2.0

## 4.1.0

### Minor Changes

- f92920b: Framework chord prefixes beside Wardley's `w` (ADR 0055). Forty-seven
  framework commands that shipped keyless gain a default chord on the canvas:
  BPMN `b` (`b p` pool, `b s` start event, `b e` end event, `b t` task, `b u`
  user task, `b v` service task, `b o` sub-process, `b c` call activity, `b x`
  exclusive gateway, `b a` parallel gateway, `b d` data object, `b n` text
  annotation); UML `u` (`u d` diagram, `u c` class, `u i` interface, `u e`
  enumeration, `u p` package, `u a` actor, `u o` use case, `u s` subject);
  Cynefin / Estuarine `y` (`y c` Cynefin framework, `y e` Estuarine map, `y h`
  hexagon); EDGY `g` (`g b` board, `g p` People, `g o` Outcome, `g j` Object,
  `g a` Activity); DDD `d`, shared by two boards (Core Domain Chart: `d c`
  chart, `d g` big-bet, `d p` platform, `d o` outsourced, `d n` bounded context,
  `d f` future position; Context Map: `d m` board, `d b` bounded context, `d s`
  cloud / system); Event Storming `o` (`o b` board, `o e` domain event, `o c`
  command, `o a` aggregate, `o u` actor, `o i` constraint, `o p` policy, `o r`
  read model, `o s` external system, `o h` hotspot). C4 has none. Every Wardley
  chord is unchanged.

  `l` on the canvas opens the Templates panel, as a click on its toolbar button
  does, with the caret in its search field (new command `canvas.templates.toggle`,
  edgeless scope, overridable, listed by `getShortcutManifest()`; label: the
  existing `com.labre.template.senior-tool.name` key, no new wording). `l` again,
  the focus outside the field, closes it; Escape in the panel closes it and gives
  the focus back to the canvas. It does nothing while a canvas element is edited,
  on a read-only board and in a presentation. `EdgelessTemplateButton` gains
  `togglePanel({ focusSearch })` and `EdgelessTemplatePanel` `focusSearch()`.
  The template cards are still not reachable from the keyboard.

  What your users will notice on the canvas. The letters `b`, `u`, `g`, `y`, `d`
  and `o`, which did nothing alone, now arm a chord for 1.2 s, as `w` always
  has: the next letter places an artefact when it is a second key of that
  prefix, and is swallowed otherwise. So a prefix then a tool letter no longer
  switches the tool: `b` then `t` places a BPMN task instead of picking the Text
  tool, `b` then `h` does nothing instead of picking the hand, `w` then `l` arms
  the Wardley link tool rather than opening the Templates panel (ADR 0055 § 5
  has the table for every prefix). Every printable character after a prefix
  stays in its namespace, so the canvas's own printable shortcuts are swallowed
  there too: `Shift+P` (highlighter), `Shift+S` (shape cycle), `-` (note
  slicer), `@` (link), digits and punctuation. Named keys, Space and modified
  keys are handed on, now for `w` too: after a prefix, Delete, Backspace,
  Escape, Enter, Tab, the arrows, Space and any Ctrl / Meta / Alt combination
  (Ctrl+Z, Ctrl+D) do exactly what they do without it, where they used to be
  swallowed for 1.2 s after `w`. The shared `d` follows the two DDD flags: with
  one board off, its letters after `d` are swallowed and the other board's
  still place; with both off, `d` arms nothing. A key held after completing a
  chord no longer auto-repeats into its own tool (`b` then `p` held used to
  place the pool and then pick the Pen tool), for `w` too. With Caps Lock on, no
  prefix arms (as for `w` before).

  In a read-only document, during a presentation, and while a canvas element is
  in edit mode (a text, a polygon's vertices), no prefix arms and no chord runs:
  a chord used to throw "Cannot add element in readonly mode" (`w c` included),
  and during a presentation `w c` and the new chords wrote into the document
  and left the presentation; now each letter does what it does alone there.
  `availability: 'editable'` now also means "not presenting": a tool declaring
  the new `BaseTool.presents` (`PresentTool` does) makes every `'editable'`
  command unavailable, imports included. Every framework
  artefact and tool command now declares `availability: 'editable'` instead of
  `'always'`, in `getCommandManifest()` too: a host surface that honours
  `availability` withdraws them from a read-only document.

  Nothing persisted changes: no command id and no `labelKey` moved, only
  `defaultKeys` went from empty to a chord, in `getShortcutManifest()`, in
  `getCommandManifest()` and in each framework bundle's `./commands-manifest`. A
  user's override on any of these ids keeps winning. An override that already
  put another command on one of the new chords conflicts with the default:
  `resolveKeymap` binds the first registered and reports the conflict to
  `ShortcutConflictReporter`, or only to the console when the host registers
  none. `FrameworkDescriptor.chordPrefix` is now set for every framework but
  `c4`. `@labre/affine-shared/utils` exports `frameworkChord`, the helper the
  frameworks build their chords with; `@labre/std` exports `ChordBinding`, a
  keymap handler that may say whether it can run (`canRun`), which
  `toShortcutDescriptor` now provides. No new displayed string: the French
  catalogue needs nothing.

- 810c0ed: One canvas element the editor cannot read no longer empties the canvas (#669, ADR 0053). Up to 4.0.0, an element whose `type` is missing or not registered (one a newer client wrote), or whose model throws while being built or mounted (a `mindmap` whose `children` hold a `null` node, written by an outside writer), stopped the surface from loading: the canvas opened empty, or a remote update threw. Such an element is now skipped, at load and on a remote update: every other element opens and stays editable, the skipped element's data is left untouched in the document, so a client that can read it still sees it, and nothing is written on load. It is reported once through `damagedElements` / `elementDamaged` with two new `SurfaceDamageReason` values beside `missing-xywh`: `unknown-type` (most likely a newer client's element) and `unreadable` (no type, not a map, or a model that threw); `getElementById` returns `null` for those keys. One console line per batch names the count and at most five keys, with what threw. The reasons are append-only: a host that switches on `reason` exhaustively gets a compile error and must add a default branch; treat it as an open string.

  An element's identity is now its key in the surface's elements map (#681): an element stored without `id`, or with an `id` other than its key, mounts under its key, so `getElementById(key).id === key` and its events carry the key. Up to 4.0.0 its model id was `undefined`, and its first update could throw in the spatial index. The stored `id` is not rewritten.

  Telemetry: `DocumentDamaged` widens its `reason` to `missing-xywh | unknown-type | unreadable` and is sent once per reason present in a batch; a document carrying only elements without geometry sends exactly what it sent before. A canvas holding only skipped elements no longer reads as empty, including when they arrive by sync.

### Patch Changes

- 1d9baf6: `BlockStdScope.getView(flavour)` now answers `null` for a flavour with no registered view, as its `BlockViewType | null` type always said; it answered `undefined` (#682). The same holds for the other public reads typed `| null` that passed the optional service lookup through: `CodeBlockComponent.notificationService`, `EmbedIframeBlockComponent.notificationService`, `DefaultTool.interactivity`, `DataSourceBase.serviceGet` and `SingleViewBase.serviceGet` (which delegates to it), `ViewportLayoutPainter.getPainter`, `CitationService.docModeService` and `.telemetryService`, `ToolbarContext.telemetryProvider`. Code written against the declared types (a truthiness test, `?.`, `??`, `!= null`, `=== null`, `!== null`) is unaffected or now correct; a comparison with `=== undefined`, which the types never allowed for, no longer matches. `std.getOptional(...)` itself is unchanged.
  - @labre/global@4.1.0
  - @labre/store@4.1.0

## 4.0.0

### Patch Changes

- Updated dependencies [4575d50]
- Updated dependencies [1ede10d]
  - @labre/store@4.0.0
  - @labre/global@4.0.0

## 3.5.0

### Minor Changes

- 3fd7f03: New entry `@labre/affine/canvas-viewer` (ADR 0050, ADR 0051): `mountCanvasViewer(host, state, options)` shows a stored canvas, read-only, on a host's public page. It is the edgeless editor itself on a read-only store, built from the view registry plus the host's own providers (`viewExtensions`: each framework bundle's view extensions, which the published core leaves to the bundles) minus the tooling listed in `READ_ONLY_EXCLUDED_VIEW_EXTENSIONS` and `READ_ONLY_EXCLUDED_EXTENSIONS` (exported from `@labre/affine/extensions/view` with `getReadOnlyViewProviders`); a guard spec proves no excluded entry paints content. The editor pans and zooms as it does for a read-only document. A page link goes to `onOpenDoc(docId)`, an external one to `onLinkClick(url)` after `isSafeLinkUrl`, with the main or the middle button (without `onLinkClick`, a click navigates the page and a middle click opens a new tab, `noopener`; a frozen view follows no link with either); `getBlob` feeds images; `docTitles` names the other pages. `focus: { kind: 'frame' | 'group', id }` shows one element the way a surface reference shows it in a page, frozen by default (`interactive`) with `onExpand` on a click or Enter. It returns `{ zoomIn, zoomOut, fit, dispose }` and imports the whole view graph (3.65 MB gzipped): load it with a dynamic `import()`.

  It holds under a strict Content-Security-Policy (no `'unsafe-inline'` style, no `'wasm-unsafe-eval'`): new `adoptShadowlessStyles()` (`@labre/std`) moves light-DOM styles to adopted style sheets, new `adoptEmotionStyles()` (`@labre/affine-shared/styles`) does the same for the library's own emotion instance (key `labre`, so its classes read `labre-…`; the table and database blocks now use it, and a host's `@emotion/css` is never touched, its rules still inserted as before), new `CodeBlockConfig.engine: 'oniguruma' | 'javascript'` (default `oniguruma`) highlights code without WebAssembly, and the paragraph block's in-template `<style>` moved to its static styles. The editor keeps `<style>` elements unless a host calls the two functions, which importing `@labre/affine/canvas-viewer` does for the whole page: load the viewer on a page without the editor.

  A frozen frame shows its title badge above it, as the editor draws it: its `aspect-ratio` includes the badge's strip. `CommunityCanvasTextFonts` is also exported from `@labre/affine/canvas-viewer`; the viewer loads no face itself and paints the canvas again whenever the page's own faces finish loading (`document.fonts` `loadingdone`). A frozen view's button is named `com.labre.canvas-viewer.open-titled` ("Open canvas: {{title}}"), or `com.labre.canvas-viewer.open` ("Open canvas") for an element with no title. A page `docTitles` leaves out (unshared, private or deleted: the viewer cannot tell) is named "Access denied" (`com.labre.canvas-viewer.access-denied`, `com.labre.canvas-viewer.access-denied.description`) in references and linked or synced doc cards, shows no synced content, and opens nothing: `onOpenDoc` only receives pages of `docTitles`, still as untrusted input. Links and embeds render as their author placed them; a host gives the viewer its link preview service and image proxy in a provider of `viewExtensions`, or the public defaults apply as in the editor. A key stopped inside the viewer no longer leaves its pointer and wheel paused. The two-finger pinch of the edgeless editor, which the viewer runs, ignores a step whose fingers started on the same point instead of zooming to infinity. Under `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'` the viewer still raises one `style-src-attr` report per icon (the `style` string `@blocksuite/icons` binds, whose declarations the viewer's sheet carries) and one `img-src` report (a `data:` drag image preloaded at import), neither visible (`docs/integrate/09-static-html.md`).

### Patch Changes

- @labre/global@3.5.0
- @labre/store@3.5.0

## 3.4.0

### Patch Changes

- @labre/global@3.4.0
- @labre/store@3.4.0

## 3.3.0

### Minor Changes

- 09a0c0b: A Markdown table pasted from VS Code, Slack, Teams or another chat app is a table again. These apps put the same text on the clipboard twice, as Markdown in `text/plain` and as one `<div>` per line in `text/html`; the paste read the HTML first and made paragraphs of pipes. The HTML copy now steps aside when the plain text parses into a GFM table and the HTML is flat (only `div`, `p`, `br`, `span`). Nothing else changes path: rich HTML (tables, lists, `<pre>`, Google Docs), source code and prose copied from VS Code, a lone URL and the internal snapshot paste as before. A paste with no GFM delimiter row, or over 200 000 characters, is never parsed. New API: `ClipboardAdapterConfig` gains an optional `defer(read)` that lets an adapter yield one paste to the next by priority, typed by the new `ClipboardItemReader` (`@labre/std`); `htmlDefersToMarkdown`, `isFlatHtml` and `isMarkdownTable` are exported from `@labre/affine-shared/adapters`.

### Patch Changes

- @labre/global@3.3.0
- @labre/store@3.3.0

## 3.2.0

### Patch Changes

- @labre/global@3.2.0
- @labre/store@3.2.0

## 3.1.0

### Patch Changes

- @labre/global@3.1.0
- @labre/store@3.1.0

## 3.0.0

### Patch Changes

- Updated dependencies [0610ec1]
  - @labre/global@3.0.0
  - @labre/store@3.0.0

## 2.5.0

### Patch Changes

- @labre/global@2.5.0
- @labre/store@2.5.0

## 2.4.1

### Patch Changes

- @labre/global@2.4.1
- @labre/store@2.4.1

## 2.4.0

### Patch Changes

- @labre/global@2.4.0
- @labre/store@2.4.0

## 2.3.3

### Patch Changes

- @labre/global@2.3.3
- @labre/store@2.3.3

## 2.3.2

### Patch Changes

- @labre/global@2.3.2
- @labre/store@2.3.2

## 2.3.1

### Patch Changes

- @labre/global@2.3.1
- @labre/store@2.3.1

## 2.3.0

### Patch Changes

- @labre/global@2.3.0
- @labre/store@2.3.0

## 2.2.1

### Patch Changes

- @labre/global@2.2.1
- @labre/store@2.2.1

## 2.2.0

### Patch Changes

- @labre/global@2.2.0
- @labre/store@2.2.0

## 2.1.3

### Patch Changes

- @labre/global@2.1.3
- @labre/store@2.1.3

## 2.1.2

### Patch Changes

- @labre/global@2.1.2
- @labre/store@2.1.2

## 2.1.1

### Patch Changes

- @labre/global@2.1.1
- @labre/store@2.1.1

## 2.1.0

### Patch Changes

- @labre/global@2.1.0
- @labre/store@2.1.0

## 2.0.1

### Patch Changes

- @labre/global@2.0.1
- @labre/store@2.0.1

## 2.0.0

### Patch Changes

- @labre/global@2.0.0
- @labre/store@2.0.0

## 1.1.0

### Patch Changes

- @labre/global@1.1.0
- @labre/store@1.1.0

## 1.0.0

### Patch Changes

- @labre/global@1.0.0
- @labre/store@1.0.0

## 0.61.0

### Patch Changes

- @labre/global@0.61.0
- @labre/store@0.61.0

## 0.60.0

### Patch Changes

- @labre/global@0.60.0
- @labre/store@0.60.0

## 0.59.0

### Patch Changes

- @labre/global@0.59.0
- @labre/store@0.59.0

## 0.58.0

### Patch Changes

- @labre/global@0.57.0
- @labre/store@0.57.0

## 0.56.0

### Patch Changes

- Updated dependencies [4b760e7]
  - @labre/store@0.56.0
  - @labre/global@0.56.0

## 0.55.0

### Patch Changes

- @labre/global@0.55.0
- @labre/store@0.55.0

## 0.54.0

### Patch Changes

- @labre/global@0.54.0
- @labre/store@0.54.0

## 0.53.0

### Patch Changes

- @labre/global@0.53.0
- @labre/store@0.53.0

## 0.52.0

### Patch Changes

- @labre/global@0.52.0
- @labre/store@0.52.0

## 0.51.0

### Patch Changes

- @labre/global@0.51.0
- @labre/store@0.51.0

## 0.50.0

### Patch Changes

- @labre/global@0.50.0
- @labre/store@0.50.0

## 0.49.0

### Patch Changes

- @labre/global@0.49.0
- @labre/store@0.49.0

## 0.48.0

### Patch Changes

- @labre/global@0.48.0
- @labre/store@0.48.0

## 0.47.1

### Patch Changes

- @labre/global@0.47.1
- @labre/store@0.47.1

## 0.47.0

### Minor Changes

- 9318a00: View actions for a host menu (ADR 0034, amendment of 2026-10-13). `@labre/affine/host-panels` gains `getViewActions(std, mode?)`, the actions proper to the view the editor shows as data (`ViewAction`: id, section, label, label key, icon key, `checked` on a toggle, `disabled`), and `runViewAction(std, id)`, which runs one through `runCommand`'s bottleneck, resolves when it is done, rejects when it fails, and hands back the file an export produced (`{ file?: { blob, filename } }`) instead of downloading it. On the canvas: the grid toggle (with its state), "Save the grid for everyone" (listed once the viewer toggled the grid), the new `canvas.export.png` and `canvas.export.pdf` commands, and the new `canvas.present` (removed with `frame: false`). The page view lists none yet. New in `@labre/std`: the `'view-menu'` command surface, `CommandDescriptor.checked`, `runCommandAsync`, and the `CommandFile` / `CommandFileParams` types. `ExportManager` gains `pngFile()` and `pdfFile()`, which render without downloading; `exportPng()` and `exportPdf()` now name the PDF like the PNG (the document title, or the translated "Untitled"). `canvas.grid.saveForEveryone` is now offered only once the viewer has a grid of their own. New keys for the host catalogue: `com.labre.command.canvas.export.png`, `com.labre.command.canvas.export.png.description`, `com.labre.command.canvas.export.pdf`, `com.labre.command.canvas.export.pdf.description`, `com.labre.command.canvas.present`, `com.labre.command.canvas.present.description`, and the catalogue categories `com.labre.catalogue.category.display`, `.export` and `.present`.

### Patch Changes

- @labre/global@0.47.0
- @labre/store@0.47.0

## 0.46.2

### Patch Changes

- @labre/global@0.46.2
- @labre/store@0.46.2

## 0.46.1

### Patch Changes

- @labre/global@0.46.1
- @labre/store@0.46.1

## 0.46.0

### Patch Changes

- @labre/global@0.46.0
- @labre/store@0.46.0

## 0.45.1

### Patch Changes

- @labre/global@0.45.1
- @labre/store@0.45.1

## 0.45.0

### Patch Changes

- 77998d4: Duplicated helpers now have a single copy, with no host-visible change in
  behaviour. `wardleySafeFilename`, `c4SafeFilename`, `bpmnSafeFilename` and
  `umlSafeFilename` keep their names and signatures and call the shared
  `safeFilename`, and a parity table holds every exported file name to it. The
  Wardley SVG recognisers start their answer from one builder. The rule that a
  group's outermost group carries its layer (ADR 0031 §5) is exported once from
  `@labre/std/gfx` as `layerCarrierOf`. The selection pane draws its "hide for
  everyone" entry, row name and eye toggle from one helper each. A parity test
  now holds the paste's z-order to the canvas comparator.
  - @labre/global@0.45.0
  - @labre/store@0.45.0

## 0.44.0

### Minor Changes

- e13b46e: The canvas grid becomes a setting (ADR 0031, stage 4). New commands
  `canvas.grid.toggle` (this viewer only, remembered per document in
  `localStorage`, nothing written to the document) and
  `canvas.grid.saveForEveryone` (stores the grid as the viewer sees it in the
  surface's new optional `showGrid` prop, clears the saver's own override, refused
  on a read-only document), on the palette and the agent. The nearest decision
  wins: the viewer's toggle, then the document, then the host default — the new
  optional `edgelessShowGrid` in `GeneralSettingSchema` — then the library
  default, on. Off removes the grid from the canvas background and from the PNG
  export; the edgeless preview and surface references follow the document's
  setting only. New service `CanvasGrid`, helpers `resolveCanvasGrid` /
  `documentShowsGrid`, telemetry event `CanvasGridToggled` (`scope`, `visible`).
- 68242dc: Hide canvas elements for everyone (ADR 0031, stage 5). A new optional stored
  field `hiddenForEveryone` (`true` or absent, never `false`) on every canvas
  element and on the fifteen gfx block schemas: the element stays in the document,
  in the selection pane (marked) and in what rules, legends and semantic exports
  count, but no viewer paints or picks it, and the SVG / PNG exports leave it out.
  It is not `hidden`, which mindmap collapse keeps owning: expanding a branch never
  unhides a node hidden for everyone. Unhiding removes the key. New command
  `canvas.visibility.hideForEveryone` (`hidden: false` shows again; refused on a
  read-only document; one undo step), reached from the selection pane's new row
  menu (right click, or the row's "more" button), whose entry is painted with the
  theme warning tokens through a new `warning-item` menu-button class.
  `CanvasVisibilityChanged` gains `scope: 'everyone'`. New in `@labre/std`:
  `GfxController.hiddenForEveryone` (`GfxHiddenForEveryone`, the synced set the
  paint and pick predicate reads) and `isStoredHiddenForEveryone(model)`.
- 11a7710: Hide and delete a whole user layer (ADR 0031, stage 7). A layer row in the
  selection pane gets an eye (hide the layer for yourself: nothing written,
  remembered per document in `localStorage` under `localHiddenLayers`) and a menu
  with "Hide for everyone" — one `hidden: true` on the layer's record, never a
  write per member, painted with the theme warning tokens — and "Delete layer",
  which removes the layer with everything in it in one undo step (not offered for
  the default layer; a connector of another layer whose ends were there stays,
  loose). `canvas.visibility.hideLocal` and `canvas.visibility.hideForEveryone`
  accept `layerIds`; `canvas.visibility.showAll` also shows the layers you hid;
  new command `canvas.layer.delete`. `gfx.localVisibility` gains
  `registerLayers` / `hiddenLayerIds# @labre/std, and `GfxController.hiddenForEveryone`gains`layerIds# @labre/std: a model whose effective layer is hidden is not painted,
  picked or exported, and rules still count it. The selection pane seam's row now
  states what `null` leaves behind.
- 11a7710: User layers on the canvas (ADR 0031, stage 6). The surface gains an optional
  `layers` record (`SurfaceLayerRecord`: `name`, fractional `index`), and every
  canvas element and gfx block an optional `layer` id (`undefined` = the default
  layer, `'@default'`); stacking is layer rank first, then the existing
  comparator, with a fast path that leaves a document without layers sorted
  exactly as before. A group lives in one layer, stored on its outermost group;
  frames hold elements from any layer; a dangling id reads as the default layer
  and is never dropped. New elements, pasted blocks and imports land in the
  viewer's active layer (session only, `CanvasActiveLayer`) unless they name a
  layer of this surface. Bring forward / send backward stay inside the layer.
  The selection pane lists layers as sections: create ("New layer"), rename in
  place, reorder by drag, drop a row on a layer to move it there, collapse.
  Commands `canvas.layer.create`, `.rename`, `.reorder`, `.moveElements`;
  telemetry `CanvasLayerChanged`; the default layer name is seeded through the
  new key `com.labre.layer.seed.name` ("Layer {{n}}"). The pane no longer lets a
  pointer move over it reach the canvas.
- 4d12815: Hide canvas elements for yourself only (ADR 0031, stage 3). Each row of the
  selection pane gets an eye: a hidden element is no longer painted, picked by the
  pointer or caught by the marquee on YOUR screen, and left out of your SVG and PNG
  exports — nothing is written to the document, and nobody else's view, rules or
  legends change. The row stays listed and selectable. The hide is remembered per
  document in `localStorage` (`EditPropsStore`'s new `localHiddenElements`) and
  pruned of deleted elements on load. New commands `canvas.visibility.hideLocal`
  (with `hidden: false` to show again) and `canvas.visibility.showAll`, new
  telemetry event `CanvasVisibilityChanged` (`target`, `scope: 'local'`, `hidden`,
  `count`), new service `CanvasLocalVisibility`, and a per-editor hook
  `gfx.localVisibility` in `@labre/std` that a host can read or register into.
- 900dade: Dragging elements on the canvas towards the edge of the viewport now pans the
  board, as the selection rectangle already did: within 20 px of the edge the
  viewport keeps scrolling while the pointer is held there, the dragged elements
  stay under the pointer, and the pan stops on release. The gesture is still one
  undo step; nothing pans on a readonly board or for a locked element. An element
  move also no longer snaps back to where it started when the board is panned
  under it (wheel or auto-pan).

### Patch Changes

- 8ce6769: Duplicating or pasting a large selection no longer freezes the page:
  duplicating a frame holding 400 shapes and 5 groups now takes about 0.6 s
  instead of 4.7 s (8.7 s in 0.43.1), and one undo removes it whole. Pasted
  canvas elements are created with their final stacking index instead of being
  re-indexed one by one, the layer manager finds an element's place by bisection
  instead of comparing it with every element of the board, and the last-used
  style merge no longer validates every plain value against the colour schema.
- 2908a50: In the selection pane (unreleased), "Layer 1" is shown from the start: a canvas
  with no layer record lists one layer row, the default layer, named with the
  first-layer seed (`com.labre.layer.seed.name`, n = 1) and holding every row,
  and the headless `selectionPaneTree(std)` returns that same single
  `'@default'` layer node, so a host-drawn pane shows the same thing. Nothing is
  written to show it, on load or on opening the pane: the default layer's record
  is written only by a gesture that needs it — renaming it, hiding it for
  everyone, or creating a second layer (which keeps the name it shows). Its eye
  hides it for you with nothing written, it is the active layer, and a row dropped
  on it leaves any other layer. The default layer is the one that cannot be
  deleted, so a canvas keeps one layer at least: its row menu has no delete, and
  `canvas.layer.delete` is withdrawn (`when`) while it is the only layer. New
  helper `userLayerName(std, id)`.
  - @labre/global@0.44.0
  - @labre/store@0.44.0

## 0.43.1

### Patch Changes

- @labre/global@0.43.1
- @labre/store@0.43.1

## 0.43.0

### Patch Changes

- @labre/global@0.43.0
- @labre/store@0.43.0

## 0.42.0

### Minor Changes

- f6ece47: The automatic legend becomes a platform: a command can subscribe the legend row its artefact deserves (`CommandDescriptor.legend`) and a board command the box that holds them (`legendBox`), and the surface block derives the whole legend from them — rows in command order, sub-titles from each row's own section or from the command's catalogue category, one row per role. One shared toolbar button and one telemetry emitter replace the seven copies, with the wire values unchanged. Nothing visible moves yet: every framework still draws its legend from its own table, re-exported from `@labre/affine-gfx-ddd-shared` while they migrate.

### Patch Changes

- 87ef822: An armed framework artefact shows itself under the cursor, drawn exactly as it will be placed; connectors show only the crosshair.
- 911d143: fix(blocks): a framework board joins a box (marquee) selection only when the rectangle holds the whole board — the native frame block's rule. A rectangle dragged on the sheet lassoes what is drawn there and never the sheet itself, so a board is picked by its border and bands only (rule R9). The model carries the answer (`boxSelectable`) and the default element view defers to it, for every framework's boards at once.
- 48213e7: Raise the floor of the shipped `dompurify` to `^3.4.13`, the smallest version
  clear of its five open advisories (up to GHSA-55q2-fjhq-7xh7, an XSS through a
  detached subtree). No behaviour change in a browser.
- 512ab39: The editor reports `DocumentDamaged` on the telemetry bus when a document opens with elements that have no geometry, so the host can count damaged documents.
- 2e179bb: Colour pickers on the canvas page through the palettes of the active frameworks: the editor palette is always the first page, and the picker opens on the palette of the framework the selected element belongs to — its own role, else the ends of a connector, else the smallest framework board it sits on. A connector between two Wardley components, a label beside them or a frame drawn round the map can now be tinted with the framework's own hues instead of a hex typed from memory. Offering a palette is tooling: a framework switched off simply loses its page, and every colour already stored stays exactly as it was drawn.
- 4f5faa3: A readonly peer never deletes an emptied group locally; the duplicate group-relation watcher is removed.
- f3f412a: An element whose `xywh` is missing from the document reads `[0,0,0,0]`, is reported once in the console and no longer floods it on every frame.
- d1851b1: Double-clicking a label of a Wardley, EDGY or C4 boundary background opens the label editor again instead of dropping a text block on the canvas.
- 2bb7318: A readonly peer never drops a deleted block from its group locally; the block-delete cascade obeys the same rule as the group-relation cascade.
- 55d9f13: Morphing a Wardley component into a pipeline, or back, moves the label to where that kind carries it; a label the author had moved stays put.
- Updated dependencies [4899136]
- Updated dependencies [f3f412a]
  - @labre/store@0.42.0
  - @labre/global@0.42.0

## 0.41.0

### Minor Changes

- 5776733: feat(blocks): route bypassed i18n keys through the seam instead of raw literals. The DDD/EDGY/C4 auto-legends (`createAutoLegend`) now resolve every row's label and a section's own title through the role/preset key it always carried, wherever a host registers a catalogue — the Context Map "Relationships" row, the Core Domain "Sub-domains" row, the Event Storming "Stickies" row and EDGY's facet section titles (three new keys, `com.labre.edgy.legend.facet.*`) all reached this by accident before. The templates panel resolves a command-derived template's tile tooltip through the command's own `labelKey` (`resolveTemplateName`), a category's tab label through its own key (`com.labre.framework.<id>`, new `TemplateCategory.nameKey`), the "Add" hover caption through a new `com.labre.template.panel.add` key, and search now matches a translated name as well as the English one. The connector's "Reverse direction" tooltip and the edgeless embed toolbar's "Card view" / "Embed view" switcher now resolve through the same keys their page-mode counterparts already used, instead of restating the words. `UniverseTagDefs` (`TagDef` / `TagValueDef`) gains an optional `labelKey` beside `label` — backward compatible, a host pack needs no change — and the library's own Wardley-natures / Porter-competition pack uses it; every renderer of a tag label (the "Qualify" toolbar, the reading panel) resolves it. New manifest source `'tag'`. None of this changes what a catalogue-less playground shows: every fallback is the exact English text already on screen.
- 6271b11: feat(blocks): the DDD frameworks' automatic legends, the surface/root editor chrome, the generic gfx tools (brush, connector, pointer, group, link, template) and a handful of shared services now resolve their strings through the translation seam instead of a baked-in English literal.

  Every DDD auto-legend's box title ("Legend") joins the shared `com.labre.board.legend.title` wording, and each framework's section titles (Context Map's "Boundaries"/"Relationships", Core Domain's "Sub-domains"/"Team interaction modes"/"Movement", Event Storming's "Stickies"/"Flow") get their own seed key via `AutoLegendSectionSpec.titleKey`. The Context Map relationship rows drop their pre-built `"PS — Partnership"` string in favor of `labelPrefix` + the role's own translated `labelKey`, resolved at legend-build time. The Aggregate Design Canvas template tab now carries a `TemplateCategory.nameKey` instead of a literal name.

  The edgeless block toolbar (turn-into menu, alignment menu, misc actions, the "More" submenu, zoom-to-selection and mindmap Tab/Enter shortcuts), the SVG importer's eighteen best-effort remarks (one key per sentence shape, `{{name}}`/`{{unit}}`/`{{kind}}` interpolated), the brush/eraser/pen tooltips, the connector toolbar (modes, styles, add-text) and quick-tool, the pointer hand/select tooltips, the group toolbar and its "Group {{n}}" seed, the link undo button, and the templates panel's search placeholder are all translated the same way — `translateKey(std, ...WORDING)` for chrome rendered with `std` in hand, a sibling `…Wording` field for static toolbar-action configs.

  Three importers (markdown, mix-text, plain-text `toDocSnapshot`) resolve their "Untitled" seed through a new shared `resolveWording(provider, wording)` helper (`@labre/affine-shared/adapters`, also now backing `ClipboardAdapter`'s size-limit toasts), since these transformers carry a `ServiceProvider` but no `std`. The doc-display-meta service's "Untitled"/"Deleted doc" fallbacks, the PNG export's untitled-doc filename, the comment toolbar button and the generic notification's "Undo" action follow the same pattern.

  `@labre/std`'s "Block Version Mismatched" card resolves its four wordings through a `TranslationProvider` looked up by NAME (`createIdentifier('AffineTranslationService')`) rather than by importing `@labre/affine-shared` — the dependency between the two packages runs the other way — proven by a new unit test that registers a fake provider under the same name from an independently-constructed identifier.

  With no host catalogue registered, every one of these surfaces renders exactly the English text it always has.

  Left as-is, and why: `MindmapElementModel.addNode`'s "New node" default is a model default (red zone) — the Tab/Enter call sites in `blocks/root` now pass the text explicitly instead, using a seed key declared in `blocks/root`'s own table since the mindmap framework's table does not carry it yet. `bracket-pairs.ts`'s pair names and the code-block language ids are internal matching keys, never displayed. The native `showOpenFilePicker` filter descriptions (`filesys.ts`) have no reasonable seam to a host catalogue from a plain module constant. `open-doc-config.ts`'s item labels are dead code today (only `.isAllowed` is read). The `senior-tool.ts` "Pen"/"Template" names are core tools with no framework descriptor, by the same design already documented for every other core tool.

  Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>

### Patch Changes

- @labre/global@0.41.0
- @labre/store@0.41.0

## 0.40.0

### Patch Changes

- @labre/global@0.40.0
- @labre/store@0.40.0

## 0.39.3

### Patch Changes

- @labre/global@0.39.3
- @labre/store@0.39.3

## 0.39.2

### Patch Changes

- @labre/global@0.39.2
- @labre/store@0.39.2

## 0.39.1

### Patch Changes

- @labre/global@0.39.1
- @labre/store@0.39.1

## 0.39.0

### Patch Changes

- @labre/global@0.39.0
- @labre/store@0.39.0

## 0.38.2

### Patch Changes

- 0ffa45b: fix(std): a readonly viewer no longer throws `Cannot remove element in readonly mode` when a remote peer empties a group — surface cascades (delete the emptied group, drop a deleted block from its group) now react to local transactions only
  - @labre/global@0.38.2
  - @labre/store@0.38.2

## 0.38.1

### Patch Changes

- @labre/global@0.38.1
- @labre/store@0.38.1

## 0.38.0

### Patch Changes

- @labre/global@0.38.0
- @labre/store@0.38.0

## 0.37.0

### Patch Changes

- @labre/global@0.37.0
- @labre/store@0.37.0

## 0.36.0

### Minor Changes

- 60fb357: feat(telemetry): the block lifecycle reports canvas flavours only, and a framework's board command says so

  Two decisions the product owner took on 2026-09-03, ahead of launch, on what
  the telemetry bus should carry.

  **Canvas only.** `BlockEdited` / `BlockDeleted` / `BlockAbandoned` /
  `BlockUsageDuration` used to fire for every flavour. Per-paragraph editing
  sessions were the volume driver of the whole bus — at near-zero usage they
  already outnumbered every framework event combined — and they answer no
  question the document cannot answer later: which documents carry prose next to
  a map is a corpus query. What evaporates if not captured is behaviour on the
  canvas — hesitation, abandonment, time spent on a map — so the watcher now
  reports the surface, the cards placed on it and the media dropped there
  (`CANVAS_FLAVOURS`), and nothing else. The trade-off is explicit: the "compare
  every block with one query" promise of the lifecycle contract is given up for
  prose. Reversible in one line.

  **`role: 'board'`.** "How many boards are created per framework used" is the
  ratio that says whether the board gesture is understood at all — and it could
  not be read: Wardley names its board `background:classic`, BPMN `pool`, C4 and
  EDGY `board`, Cynefin `cynefin` / `estuarine`, core-domain `background`. A
  prefix convention would drift silently with the next framework. The board
  command now declares `telemetry.board: true`, the central reporter forwards
  it as a new `role` dimension on `FrameworkElementAdded` (absent on every other
  event — no existing value changes), and a unit test pins the board elements of
  all eight frameworks: a framework shipped without a board command fails the
  build.

### Patch Changes

- @labre/global@0.36.0
- @labre/store@0.36.0

## 0.35.0

### Minor Changes

- 7f09608: feat(edgeless): the wardley value-chain link says "needs", in the house blue

  The dependency role's English verb was "depends on"; it is now `needs` — one
  word, in the user's own vocabulary, on a chip that is laid ALONG the link and
  must not outgrow it. The i18n KEY (`com.labre.wardley.role.dependency.verb`) is
  untouched, so a host catalogue keeps binding it; the French wording comes from
  there.

  The chip that shows it is painted `#2563eb`. The colour is declared by the
  ROLE (`EdgeDirectionDef.chipColor`, optional) rather than by the reveal
  mechanism, so exactly one relation changes: every other framework's typed edge
  — BPMN's sequence flow, C4's "uses", the DDD context map's "is upstream of",
  and Wardley's own evolution arrow — keeps the affordance blue it had.

  Documents are untouched: a chip colour is runtime configuration, and no element
  gained or lost a field.

### Patch Changes

- ea5d249: fix(edgeless): option rows read like the native menus

  Every one-of-N dropdown on the edgeless toolbars now draws its rows the way the
  editor's own menus do — the Regular/Semibold panel, the size dropdowns: **label
  on the left, tick on the right and only on the option in force, the active row
  in the primary colour.**

  Three home-made dropdowns had restated the opposite shape, each keeping a 20 px
  gutter on the left of every row for a tick that was only ever drawn on one of
  them: the tag qualification menu (`element-tag-option`), the validation profile
  menu (`validation-profile-option`, and the "Map quality…" row that held a
  spacer to line up with it) and the C4 level menu (`c4-level-option`). The empty
  gutter did not read as an empty tick slot — it read as a MISSING ICON.

  The shape is not reimplemented three times: `editor-menu-action` gains an
  opt-in `data-option` affordance carrying the geometry and the primary colour,
  next to the `data-selected` it already had. Nothing else changes appearance —
  the more-menu, the conversion menu and the other rows that use `data-selected`
  are untouched, as are every click handler, `data-testid` and ARIA attribute of
  the three menus.

  **The tag-value icon mechanism, added the same day, is removed.** It existed to
  fill that gutter, and the gutter is gone: `TagValueDef.iconKey`,
  `IconTableExtension` and `resolveIconKey` are withdrawn, `getCommandIcon` is
  back to the single function it was, and the four Wardley nature glyphs are gone
  with the icon key table that named them. All of it shipped hours earlier, was
  never consumed by a host, and is removed before any host could bind it — so the
  API surface a host sees is the one it had before that release.

- de3560d: feat(edgeless): the c4 board wears a selectable title band

  The C4 board now has a **painted title band** across the top of the sheet: a
  click anywhere in it selects the board, and a double-click anywhere in it opens
  the title editor.

  Since framework backgrounds stopped being picked by their area and started being
  picked by their borders alone (#194 / #197), the board's title had quietly
  become unreachable. A single click on it selected nothing, and the only thing
  still answering a double-click was the tight box of the drawn glyphs — a target
  a few characters wide, on a sheet 1400 units across.

  The BPMN pool had already solved this and its solution is transposed whole:

  - **The band is the top margin.** `C4_BOARD_TITLE_BAND_HEIGHT` (56 model units)
    is declared in `@labre/affine-model`, beside the board model that hit-tests
    against it, and re-exported by `@labre/affine-gfx-c4` — exactly as
    `POOL_BAND_WIDTH` is. It is the same number the title has always been written
    in; it now has a name, so what is painted, what is picked and what is renamed
    are one number rather than three.
  - **It is painted**, from the declaration and not from ad-hoc drawing code: a
    quiet tint (`#f7f8fa`) under a divider in the card's own line. A strip a user
    cannot see is a strip they cannot aim at. `BackgroundSideBandDef.side` gains
    `'top'` beside `'left'` for it — the union grows when a framework asks, and one
    has.
  - **It is selectable**: `C4BoardElementModel.includesPoint` carves the band out
    of the border-only test, in element-local coordinates, de-rotated about the
    centre, clamped on a board shorter than its own header.
  - **It is renameable end to end**: `C4BoardView` widens its rename zone from the
    drawn words to the whole band. The C4 boundary is deliberately untouched — its
    name sits inside the plot, over the diagram, where a wide zone would swallow
    clicks meant for the elements around it.

  The board's title moved from a full-plot zone's label to the band's label. That
  zone existed only to carry a name because a board had no band to write one in;
  it has one now, so the zone went with the label and the board declares none. The
  title lands on the same pixels — the anchor is in plot ratios either way.

  **No document changes.** No new field, no schema bump, no migration: the band is
  rendering and hit testing. A board saved before this release opens with a header
  band and a title you can rename, and nothing else about it moves.

  ### …and a canvas click reaches the element it landed on

  The recette of the above found a defect one layer down, in `@labre/std`, and it
  was not about C4 at all. `GfxViewEventManager` delivered a click, a
  double-click and a pointer press to the top of its HOVERED stack, and that stack
  is rebuilt on `pointermove` alone. A pointer that arrives somewhere without a
  move reaching the manager therefore left it EMPTY or STALE, and the gesture was
  delivered to nobody — or to whatever the pointer was last over.

  It happens for real: the first gesture in a freshly mounted editor loses its
  `pointermove` (the dispatcher drops events until it is active), an element
  created under a stationary pointer is never moved onto, and a viewport change
  slides the canvas under a pointer that never moves.

  The symptom was precise, and it is exactly what the recette saw on the board's
  new band: a click SELECTED the sheet — `handleElementSelection` re-picks by
  point on every click — while a double-click renamed nothing. One pointer, two
  answers to "what is under it", one of them stale.

  `GfxViewEventManager` now falls back to the event's own coordinates when the top
  of the hovered stack is not under them, using the same walk the hover
  bookkeeping uses. Strictly additive: every gesture that was being routed
  somewhere is still routed there, and the ones that were being dropped now land.
  Hover `pointerenter` / `pointerleave` are untouched — announcing an arrival from
  a click would be a departure that never happened.

  Every framework gesture that rides this seam is covered by the existing suites:
  the BPMN pool's participant and lane renames and its separator drag, Wardley's
  and EDGY's label renames, the mindmap's interactions.

- cf0d8a1: The reading panel finds a record bound to the composite, not just to the circle.

  "Read this component" reported "Not linked to a record" on a Wardley component
  whose record link was plainly there in the document. A component is a COMPOSITE
  — a group holding the circle that carries the role and the free text that names
  it — and the two halves answer different questions: the panel resolves its
  reading on the circle, because that is where the role is, while a plain click
  selects the GROUP, so a host's own linking gesture stamps the group. Neither
  side was wrong; they were looking at different elements.

  `resolvePivotBinding(element)` in `@labre/std/gfx` is the one place that
  reconciles them: the element itself when it is bound, otherwise the first bound
  element in its chain of ancestor groups, with the child always winning over the
  group it sits in. The whole record side of the reading now starts from that
  resolved binding — the "Linked" line, the record's nature and phase, and the
  drift comparison — so the panel and the drift line can never name different
  records.

  Reading only. Writing is unchanged: `pivot.bind` and the panel's "Link to a
  record" still stamp the element that carries the role, and
  `collectPivotOccurrences` and the materiality seam stay strictly
  element-by-element, because that is the contract a host builds its derived state
  on (ADR 0006).

  - @labre/global@0.35.0
  - @labre/store@0.35.0

## 0.34.2

### Patch Changes

- @labre/global@0.34.2
- @labre/store@0.34.2

## 0.34.1

### Patch Changes

- 6120f7a: fix(edgeless): a framework background is picked by its border, not its whole area

  Framework backgrounds and boards hit-tested their entire rectangle, so they
  competed with their own content for every click. A board created after the
  shapes it covers sits above them in the paint order and swallowed 100% of the
  clicks on those shapes; one sitting below filled every gap the content left —
  the interior of an unfilled shape, the space beside a small node — which is
  where the "one time in two" came from. Eleven element types were affected: the
  BPMN pool, both C4 frames, the event-storming board, the core domain chart, the
  Wardley background and the context-map board (subclasses of the
  framework-background primitive), plus the EDGY board, the EDGY facets diagram,
  Cynefin and Estuarine (standalone implementations of the same geometry).

  A background is now selected by a band along its border, ten screen pixels wide
  and adjusted for the zoom like every shape's stroke, with two carve-outs:

  - a **BPMN pool** keeps its title bands clickable — the participant strip on the
    left and the lane strip beside it — which is the bpmn.io convention and the
    only part of a pool that is the pool rather than the process drawn on it;
  - **editable label zones** (Wardley axis titles, EDGY facet names, C4 board and
    boundary names) still receive the double-click that renames them, and a BPMN
    pool's lane separators still receive the drag that moves them. Pointer events
    now reach a view through the VIEW's `includesPoint` rather than the model's —
    it delegates to the model by default, so nothing else changes — which is what
    lets a framework declare its own gesture zones beside the code that draws
    them.

  The lasso (`containsBound` / `intersectsBound`) is untouched, and a selected
  background is still dragged from anywhere inside it: the drag path asks about
  the element's visible extent (`ignoreTransparent: false`), which the interior
  still answers, exactly as an unfilled shape does.

  - @labre/global@0.34.1
  - @labre/store@0.34.1

## 0.34.0

### Minor Changes

- 881d3f5: feat(blocks): every framework bundle publishes a data-only ./commands-manifest subpath, and bundle .d.ts stop leaking \_pkgs internals

  ## `./commands-manifest` (#181)

  A host settings pane that lists the framework commands — id, label, chord,
  scope, owner — had one published route to them: the bundle's MAIN entry. A
  `CommandDescriptor` carries its `run`, so that entry pulls the framework's whole
  action graph behind it: the import/export machinery (Wardley's `import.js` alone
  is 47 KB), the surface, gfx, model and shared deep paths of core. Nothing can be
  tree-shaken away, because every descriptor genuinely references its handler. The
  pane's chunk was carrying eight action graphs to draw about a hundred static
  rows.

  Each framework bundle now also publishes `./commands-manifest`, modelled on the
  existing `./descriptor`: the same commands projected to the six fields a
  shortcuts panel needs — `id`, `owner`, `labelKey`, `labelFallback`, `scope`,
  `defaultKeys` — with no `run`, no `params`, and type-only imports, so the module
  references nothing at all. It is a few hundred bytes per framework instead of
  megabytes.

  The projection is `toShortcutManifestEntry`, new in `@labre/std` beside the two
  projections that were already there. `scripts/build-bundles.mjs` refuses to
  build a framework whose manifest module reaches for a runtime import, and a unit
  test pins every manifest row-for-row against the commands it projects, so the
  second copy cannot drift from the first.

  ## `labelFallback` survives the projection (#181)

  `getShortcutManifest`'s row type kept `labelKey` but dropped `labelFallback`,
  which left a host with no translation catalogue rendering raw i18n keys — and
  forced every host to re-project from the main entry to recover a wording the
  library already knew. `ShortcutManifestEntry` now carries it, and it is declared
  once, in `@labre/std`, so core's rows and a framework bundle's rows are the same
  type: a host concatenates them. `owner` also narrows from `string` to
  `CommandOwner`, and the never-populated `when?: string` is gone.

  ## `_pkgs/*` in the emitted declarations (#60)

  The published `.d.ts` named internal core subpaths — `_pkgs/global/utils`,
  `_pkgs/global/di`, `_pkgs/affine-widget-edgeless-toolbar` — that core's
  `exports` map did not carry. tsc synthesises them when emitting a dependent
  bundle's declarations, by reverse-mapping the tsconfig `paths` entry onto the
  file a type physically lives in. Only `skipLibCheck: true` hid it; a consumer
  that type-checks the bundle declarations got unresolved-module errors.

  `scripts/compile-bundles.mjs` now scans the finished emit for those references
  and publishes exactly the subpaths it finds, then re-checks every reference
  against the map it wrote. Rewriting the specifiers to a public shim was the
  alternative and was not taken: a rewrite only has a target when a public shim
  happens to re-export that exact module, and nothing guarantees one exists for
  every internal declaration tsc may name. Publishing the subpath always has a
  target, and deriving the list from the emit keeps the exposure to what the
  declarations genuinely need.

- 5f76ab3: feat(std): a transient per-element highlight api for embedded read-only windows

  Host apps embedding a map preview (an AI conversation thread, a report, a
  sidebar) could only point at elements by reframing the viewport on the union of
  their bounds. That reads as "somewhere around here" and cannot distinguish two
  operations whose elements already share the same view.

  The gfx controller now carries a first-class emphasis API:

  ```ts
  gfx.highlightElements(ids: string[], opts?: {
    reframe?: boolean;   // unite the target bounds and reframe first (default false)
    duration?: number;   // ms before auto-clear, default 2000, 0 = until cleared
    padding?: [number, number, number, number]; // reframe padding
    smooth?: boolean;    // animate the reframe, default true
  }): void

  gfx.highlight.clear();          // drop the emphasis early
  gfx.highlight.highlighted$;     // signal of the currently emphasized ids
  ```

  Guarantees:

  - **Non-destructive** — no store write, no persisted selection, no edit mode.
    It is safe on a read-only or non-interactive editor.
  - **Per element** — an accent ring is stroked around each target, following the
    element rotation; connectors and frames use their bound box. Unknown ids and
    non-graphic blocks are ignored, and elements deleted while highlighted simply
    drop out.
  - **Composable** — `reframe: true` unites the target bounds and calls the
    existing viewport reframe before emphasizing.
  - **Transient** — the highlight auto-clears after `duration`; calling it again
    replaces the previous set and restarts the timer.

  State lives in `ElementHighlightManager` (`@labre/std`, registered by default on
  every std scope); the ring is drawn by `ElementHighlightOverlay`
  (`@labre/affine-block-surface`), registered for the `edgeless`,
  `preview-edgeless` and `mobile-edgeless` view scopes.

### Patch Changes

- 8b00f7d: fix(blocks): core toasts, board tooltips, catalogue headers and seed texts cross the translation seam

  A host that wires `TranslationExtension` now gets a catalogue that covers the
  editor, instead of one that covers everything except the parts a user actually
  reads first. Six families of hard-coded English are gone (refs #182, #183);
  every one of them is a `com.labre.*` key with the previous literal as its
  English fallback, so an editor with no `TranslationProvider` registered reads
  exactly what it read before.

  - **Toasts** — "Copied to clipboard", "Linked doc created", "Note removed from
    Page Mode", "Frame inserted into Page.", "No link found".
  - **Board toolbars** — the resize toggle every framework board carries, and the
    two legend wordings, declared once in `@labre/affine-shared` rather than
    eight times.
  - **Editor chrome** — the toolbar verbs (Copy, Duplicate, Delete, Lock, Link,
    More, Bring to Front, Send to Back, Create linked doc, Draw connector), the
    view switcher (Switch / Inline / Card / Embed view) and the linked-doc card's
    four "nothing to show" sentences. `ToolbarAction` gained `labelWording` /
    `tooltipWording`: a declared `[key, English]` pair the toolbar resolves when
    it builds the row, which keeps a call site one line and keeps the row's width
    planning honest about what it is about to say.
  - **Catalogue headers** — every framework now contributes its own
    `com.labre.catalogue.category.*` keys. Core's registry names no framework
    category once `build:bundles` has stripped it, so a bundled host was drawing
    translated entries under English headers.
  - **BPMN import remarks** — the three whose wording is a fixed sentence carry a
    key (`InterchangeNote.messageKey`). The ones that name an element, an id or a
    count of lanes do not: the seam has no interpolation.
  - **Seed texts** — the caption a placed BPMN or EDGY artefact is given, and a
    C4 board's name, are resolved AT PLACEMENT. What lands in the document is
    content the author owns from that moment on and is never re-translated.

  `getTranslationKeyManifest()` gains all of it, including a new `'seed'` source
  for the words a framework writes onto the canvas.

  Three surfaces are deliberately left English, and each one is a refusal rather
  than an oversight. The **C4 component tier seeds** (`NODE_LABEL`,
  `C4_TYPE_PLACEHOLDER`, `DESCRIPTION_PLACEHOLDER`) are read back as SENTINELS by
  the morph and by the mermaid exporter, which is a pure function of the board
  and has no `std` to re-resolve them with — translating them would change what
  an export writes. The **code block's "⋮"** is a `MenuItemGroup` rendered over a
  generic context that carries no `std`. The **slash menu** and the **mobile
  keyboard toolbar** item names are their own vocabularies, untouched apart from
  the toasts they raise.

  - @labre/global@0.34.0
  - @labre/store@0.34.0

## 0.33.0

### Minor Changes

- 5737a56: feat(std): elements can carry a sealed foreign-interchange payload per format — the ADR 0012 field

  Every surface element gains one optional field, `interchange`: verbatim foreign
  matter from an import, keyed by the FORMAT it came from (`bpmn`, `owm`, …) and
  never by the framework, because a `.bpmn` file and an OWM file make different
  promises about the same element.

  Nothing writes it yet — this is the carrier ADR 0012 decided, landing ahead of
  the importers that will fill it. It is dumb storage on purpose: the model holds
  fragments, foreign attributes, the source file's own id and whatever an importer
  chose to quarantine, and it never learns what any of that means. What it carries
  is keyed by **scope** — the source element a fragment came off, named by its own
  id or by an `@`-prefixed role key like `@self` or `@shape` — because one Labre
  element routinely stands for several source elements at once, and a map keyed by
  attribute name alone lets what came off one of them overwrite what came off
  another. The scope is also the only record of where an exporter has to put a
  fragment back. The
  three-state contract an import obeys — **mapped** (there is a Labre artefact,
  re-emitted from the drawing), **carried** (kept verbatim, re-emitted in place),
  **quarantined** (kept, but re-emitting it would contradict the document) —
  lives in the importers and exporters, and stays there.

  Per element rather than in a table beside the document, because that is the only
  shape that survives the day-to-day. Copy an imported task, duplicate it,
  alt-drag it, turn it into a linked doc: the payload travels, because a copy
  replays the element's own serialized props. Delete the task and the payload goes
  with it, instead of leaving a row nothing will ever collect. Declared on the
  base class rather than per subclass for the same reason and one more — a BPMN
  sequence flow is a plain connector, and shared plumbing should not carry a
  framework's name.

  Costs nothing to a board that never met an import: the default is `undefined`
  and no key is written, so an element stays byte-identical to one created before
  the field existed. No schema version bump, no migration, every document on disk
  opens unchanged.

### Patch Changes

- b03132c: feat(std): runCommand feeds an injectable usage store

  The editor now measures how recently and how often each command was invoked,
  and exposes the seam a host needs to persist those measures itself.

  `runCommand` — already the one place a command runs and the one place its
  telemetry is emitted — records every invocation into `CommandUsageIdentifier`.
  Every invocation, not every instrumented one: the call sits outside the
  telemetry condition, so core actions, toggles and the self-emitting commands
  are counted like the rest. Telemetry leaves for a dashboard; usage is local
  state the editor reads back, and the sub-menu that will show a framework's
  seven most relevant commands has to rank artefacts nobody thought to
  instrument.

  The default store keeps the pair of numbers in this browser's `localStorage`,
  capped and best-effort: a browser refusing storage costs a measure, never a
  command. A host that owns per-user state replaces it wholesale with
  `CommandUsageExtension(store)`, so the ranking follows the user from laptop to
  tablet instead of restarting at zero.

  Measurement only — nothing ranks anything yet, and no menu changes.

- e42e0c0: feat(std): the senior menu caps at fourteen and ranks seven past it

  A framework's senior button opens one row of buttons, and that row holds
  **fourteen**. Until now that number was a design review: the registry test
  refused a framework that _declared_ more than fourteen sub-menu commands, and
  nothing said what a framework should do once its toolbox honestly outgrew them.
  It now has an answer.

  Below the cap nothing changes at all — the sub-menu is the framework's authored
  list, whole and in the order its author wrote it. Past it, the row becomes a
  **shortcut to the seven artefacts this user actually reaches for**: the four
  most-used plus the three most-recent, deduplicated, with a command that tops
  both axes taking one slot and handing the freed one back to frequency. Two axes
  rather than one, because frequency alone never surfaces the tool picked up
  yesterday and recency alone would reshuffle the row at every click.

  The seven are then laid out **in authored order, never in rank order**. What the
  ranking decides is membership; position stays where the framework put it,
  because a menu whose buttons swap places under the cursor is precisely the
  pattern this feature exists to avoid. On a fresh install, with nothing measured
  yet, both axes collapse to authored order and the row shows the first seven — a
  cold start that is deterministic rather than empty.

  The ranking reads the framework's **whole catalogue**, not the fourteen its
  author picked. An artefact left out of the row that a user invokes constantly
  has earned a slot, and a selection that could only ever demote would never learn
  that.

  Beside the seven sits a permanent **More artefacts…** button, opening the
  catalogue sidepanel on the framework's full toolbox — and it appears only when
  something answers the new `ArtefactCatalogueProvider` seam, since a button that
  opens nothing is a dead control. The seam ships here as an interface; the panel
  behind it arrives in its own release.

  **Nothing visible changes today.** The largest framework in the library declares
  thirteen artefacts, so no senior menu is past the cap and every one of them
  still shows its whole toolbox. This is the rule the BPMN full pack will be the
  first to meet.

  > **Superseded later in this same release** — "The senior sub-menu seats
  > thirteen". The PO re-arbitrated on 28/08/2026: the row seats **thirteen**
  > (seven most-recent + six most-used), and the ranking reads the framework's
  > **nominated `senior-menu` list** rather than its whole catalogue. The cap of
  > fourteen, the author-order position law and the deterministic cold start below
  > are unchanged.

- 48c3b52: The catalogue leads with what you reach for

  The sidepanel now opens on a "Recent & frequent" head section (PO recette,
  27/08/2026): the same seven-slot arbitration the senior sub-menu runs,
  re-consumed through the new pure `rankCommandsByUsage` — one ranking, two
  consumers, never two opinions. (Later in this same release the two axes swap
  priority to recency-first, and the sub-menu grows to thirteen slots while this
  section stays at seven — see "The senior sub-menu seats thirteen".)
  Only commands that actually carry a measure appear, so a fresh install shows
  no section rather than a "recent" label padded with the never-used; the rows
  repeat below in their categories, the way every launcher does it.

- f09f9a3: The senior sub-menu seats thirteen — seven recent, six most-used — and only
  commands that belong there

  Two PO rulings of 28/08/2026 on a framework's senior sub-menu past the cap.
  Both **supersede the arbitration recorded on 26/08/2026** ("the senior menu caps
  at fourteen and ranks seven past it", earlier in this release): that entry's cap
  of fourteen, author-order position law and deterministic cold start all stand —
  its slot count, its 4 + 3 split and its "rank the whole catalogue" rule do not.

  **Only its declarers are eligible.** The ranking used to read the whole
  catalogue, so a command that deliberately declines the sub-menu could be dragged
  into it by its own usage: the PO met "Export BPMN" in a row of things you DRAW
  and rightly asked what it was supposed to export. Membership is now drawn from
  the `senior-menu` surface alone — a declined surface is a statement about where
  a command belongs, not a default usage may out-vote. The overflow trigger still
  reads the catalogue, and the sidepanel's "Recent & frequent" head section still
  ranks it too: that panel is where every command of a framework is reachable, so
  a board action really does belong at its head.

  **Thirteen slots instead of seven, recency first.** Seven buttons in a
  fourteen-wide row left it half-empty; thirteen plus the permanent "More
  artefacts…" button is exactly the cap. The split is inverted to seven
  most-recent plus six most-used, because what you reached for this morning is
  what you are still working on. A command that tops both axes takes a recent
  slot, freeing its most-used slot for the next workhorse down. Display order
  remains author order — the ranking decides membership, never position — and a
  cold start still opens on the authored head, now thirteen deep.

  **The sidepanel's head section stays at seven.** Both PO rulings are about the
  sub-menu, and thirteen is argued from its geometry: a horizontal row of icon
  buttons where thirteen plus "More artefacts…" makes the fourteen cap. None of
  that transfers to a vertical list of 44px rows in a 320px panel, where thirteen
  would fill a laptop's first screen with duplicated shortcuts and push every
  category below the fold. The two surfaces share the arbitration and not its
  magnitude: the head keeps its own split (four recent + three used), so both
  halves of a section labelled "Recent & frequent" survive.

  - @labre/global@0.33.0
  - @labre/store@0.33.0

## 0.32.0

### Minor Changes

- 3c5c97e: feat(edgeless): map quality — a checklist you tick and a check-up you ask for (PF5.14, PF7.10, PF7.11, PF13.8, PF13.9)
  A rule only belongs in the real-time engine if an algorithm can decide it, on
  persisted data, inside the 16 ms budget. Everything else was homeless. This
  slice gives it a home: a **Map quality** panel on the framework's own instance,
  with the things the tool cannot judge on one side and the things it can — but
  that are not urgent — on the other.
  - **A check-up is about ONE map.** It walks the whole surface — that is where
    the elements are — but the answer is narrowed to the instance the user asked
    about, on the `backgroundId` every family measuring against a frame already
    records. A board carrying two Wardley maps holds two independent answers, and
    a panel showing the neighbour's would be the whole-surface tally the majority
    family goes out of its way not to compute. Narrowed in the engine, not at the
    rendering, so a run reaching a host or the agent is already about one map; the
    run names its instance, and the panel refuses one that is not its own.
  - **A second evaluation moment.** A rule now carries `moment: 'realtime'`
    (the default, and what every rule written so far means) or `'on-demand'`. An
    on-demand rule is not filtered out of the drawing path, it never enters it:
    the moment is tested before the rule reaches a profile lookup, let alone an
    element — and in the frame bookkeeping the manager does around the evaluation,
    which is a full surface walk per rule once per tick and would otherwise have
    handed the drawing budget back exactly what the second moment took away
    (+58 %, and invisible to a bench that times the evaluation alone). Its results
    land on `ValidationManager.checkup# @labre/std
, a signal of its
    own — so they never reach the timeline, the bracket or the badge, and "outside
    the canvas affordance" is a property of the wiring rather than a filter
    somebody has to remember. A run carries one timestamp, taken when the user
    asked, and yields the thread between rules once it has held it for a frame,
    reporting `done / total`as it goes. A run started while another is still
    yielding supersedes it. A rule that throws ends the run _visibly_ — reported
    finished, carrying`error` — because the one thing a failure must not do is
    leave the panel believing a check-up is in flight, which reads as "Checking…"
    for ever and disables the only button that could try again.
  - **Nudges: expectations the tool cannot check, and does not pretend to.** A
    framework declares them as data — `{ id, framework, labelKey, fallback }` —
    and nothing ever evaluates them. They are offered as a checklist, and ticking
    one is the same gesture as granting an exception: the user says "I have taken
    care of this", and the tool records that rather than claiming to have looked.
  - **One entry, in the dropdown that was built for it.** PF9's Validation
    dropdown was written to render SECTIONS and shipped with one; Map quality is
    the second. It opens a panel — four boxes to tick, a **Run check-up** button
    and the remarks that come back — because a menu that closes on the first click
    is the wrong shape for a surface you work in. The same panel is reachable from
    the command registry (`validation.mapQuality`, palette and agent), so it is
    one command with several surfaces rather than two implementations.
  - **Generic, not Wardley.** Nothing in the panel, the entry or the command names
    a framework, a role or a rule. Whether an instance has a checklist or a
    check-up is derived from what the frameworks registered, exactly as the
    profile picker already derives which profiles it may offer. A second framework
    declaring either gets all of it with no code written anywhere.
  - **Wardley Q1–Q4** ship as data: the title that frames the study, the context,
    the legend, the evolution axis being used and legended. Four things a map needs
    in order to be discussed, and not one of them decidable by a machine.
  - **Wardley Q5 — the tone convention.** A new `tone-convention` rule family: the
    landscape is drawn in greys, red is reserved for what is moving and green for
    benefits. The sanctioned tones are named against the frame's OWN declared
    palette (three new entries: `landscape`, `change`, `benefit`), so a rule
    restates no colour the background owns and a host restyling the frame restyles
    the convention with it. The comparison is by tone family, never byte for byte,
    or every legitimate shade of grey the shape toolbar can produce would be a
    finding. A colour the engine cannot honestly read — a theme variable with no
    tone in its name, a gradient, `transparent`, the stored fill of an unfilled
    shape — yields silence rather than a guess.
  - **Wardley Q6 — shipped inert.** "Most of what you have mapped is an activity;
    the phase names for activities would read better" needs the type-3 **nature**.
    The new `majority-fact` family is built for a fact that may not be there yet:
    a surface where not one subject carries it raises nothing, silently, per map.
    MF3 has since landed the nature — as a tag def pack, with the qualification in
    the element's `tags` (a nested `Y.Map<string[]>`), not as the flat prop this
    family reads. So Q6 still says nothing, now because the fact sits somewhere
    `majority-fact` does not look. Teaching a generic engine family to read a tag
    is its own slice; until then the gap is pinned by two assertions that state
    both ends — the tag id that exists and the flat prop that does not — so it
    cannot rot into "later means never".
    Two new telemetry events, `MapQualityNudgeToggled` and `MapQualityCheckupRun`,
    carry the framework, the nudge id and the counts — never board content. A nudge
    everybody ticks immediately is a reminder nobody needed; a nudge nobody ever
    ticks is an expectation the tool failed to make actionable. Nothing else can say
    either, because nothing here is ever computed.
    **Persistence.** One new optional `@field()` on the base element model,
    `qualityChecklist: string[]` — the ids ticked on the instance. Declared on the
    BASE class for the same reason `role`, `validationExceptions` and
    `validationProfile` are: an element re-created from props only reaches the Y.Map
    through declared accessors, so a per-subclass declaration would be silently
    dropped on copy. Its default is `undefined` and is never written, so an instance
    with nothing ticked stays byte-identical to one created before the field
    existed: no block schema change, no version bump, no migration, and documents
    written before and after remain mutually loadable. Unticking the last one removes
    the KEY through `clearField` rather than leaving an empty array behind, so an
    emptied checklist is byte-identical again too — in the document, and not merely
    through the getter. Ids of nudges no framework declares any more are kept rather
    than pruned: the tooling comes and goes with a flag, the decisions recorded on it
    do not. `setNudgeChecked` enforces read-only itself, at the seam, like
    `setProfile` and `setException` do: a disabled checkbox covers exactly one
    caller, and `clearField` goes through `Store.transact`, which — unlike
    `addBlock` / `updateBlock` / `deleteBlock` — carries no read-only guard of its
    own, so unticking would genuinely delete the key from a document nobody may edit.
    **Cost.** Measured, not asserted: registering the two Wardley check-up rules
    beside the three real-time ones leaves both the verdict and the timing of the
    drawing path unchanged on the 500-element reference map. The two timings are
    measured on INTERLEAVED samples, because taken one after the other they compare
    two moments in the runner's life as much as two rule sets — the same evaluation
    drifts by half again between back-to-back medians, which is several times the
    effect being looked for. That is the whole point of the second moment.
- 02797b5: Surface elements can now be an **occurrence of a pivot record**: a new optional
  `pivotDocId` field on `GfxPrimitiveElementModel`, a `pivot.bind` command that
  writes it, and an injectable `PivotPropertiesProvider` the host implements to
  turn that id into displayable properties. Implements ADRs 0005 and 0006.

  A pivot record is a document owned by the host application holding the durable,
  cross-board identity of a business object ("the Payments component"). A Wardley
  `component` drawn on three maps is the _same_ component; until now the library
  had no way to say so.

  **The field.** `pivotDocId?: string`, declared on the BASE element class next to
  `role` and `validationExceptions`, for the same reason: an element re-created
  from props (paste, duplicate, alt-drag clone, template insertion) only reaches
  the Y.Map through keys with a declared accessor, so a per-subclass declaration
  would be dropped on copy — invisibly, until the next reload. It is **distinct
  from `linkedDocId`**, which is a hyperlink (one target per element, exclusive
  with `externalLink`, opened by the hover arrow) rather than an identity
  (many elements to one record). An element may carry both; code reading one as a
  stand-in for the other is a bug.

  **No version bump, no migration, and none is needed.** Surface elements carry no
  schema version and have no upgrade hook, unlike block schemas — where the
  analogous `externalSourceId` forced `affine:database` from version 3 to 4. The
  field is additive and an absent key reads as `undefined`. An element that never
  binds writes no key at all, so it stays byte-identical to one created before
  this release. Old documents open unbound; documents carrying the field open on
  older builds, which preserve the key without reading it.

  **Release-ordering constraint, and why this release satisfies it.** The
  declaration of a field must ship no later than anything that writes it: on a
  client that does not declare `pivotDocId`, the five element-creation-from-props
  paths drop the key silently — no exception, no warning, no telemetry, the copy
  looks correct in the session and is unbound on reload. Declaration and its one
  writer therefore ship **together**, and the writer is a command with no default
  keyboard binding and no menu entry in the library, so nothing writes the field
  until a host wires its own record picker to it. Fleets that must interoperate
  with clients older than this release should roll the library out before enabling
  that host UI.

  **The command.** `pivot.bind` (owner `core`, availability `selection`, surfaces
  `palette` + `agent`, keyless by intent and still bindable from
  Settings › Shortcuts). Its parameter is `{ pivotDocId: string | null }`, where
  `null` unbinds — the key is required, so a forgotten argument cannot silently
  destroy a binding. The library never chooses a document: which record to bind to
  is the host's decision, passed in. `store.captureSync()` runs **before** the
  write, so a bind issued within 500 ms of a drag is its own undo step rather than
  being reverted together with the drag. Unbinding removes the Y.Map key rather
  than leaving a tombstone.

  The command emits one new telemetry event, `FrameworkElementPromoted`
  (`rung`, `direction`, optional `framework`/`role`, `elementCount`). It is
  deliberately not `FrameworkElementAdded`: a promotion inserts nothing, so
  reusing the creation event would count a drawn-then-bound shape twice and
  inflate "elements added per framework" permanently. Its `labelKey` is the first
  under `com.labre.command.*` rather than `com.labre.keyboardShortcuts.*` — hosts
  shipping a translation catalogue must add `com.labre.command.pivot.bind` and
  `com.labre.command.pivot.bind.description`, or the English `labelFallback` is
  used.

  **The provider.** `PivotPropertiesProvider` + `PivotPropertiesExtension(service,
{ hoverFields })` in `@labre/affine-shared/services`. `properties$(pivotDocId,
{ fields })` returns a `ReadonlySignal` **synchronously** — there is no
  `Promise`-returning method on the read path, so no call site can `await` one and
  the host's latency budget cannot leak into a gesture. Values are typed and
  render-free: no `TemplateResult`, no HTML, ever. The provider is told which
  fields to load and must load only those; `hoverFields: []` means the library
  does not call it at all. **No noop default is registered**: absence is a
  meaningful state (standalone playground, tests, a host build that failed to
  register), so it stays the tested default path. Every provider call is guarded,
  and a throwing host degrades rather than crashing a hover.

  **Backlinks are computed, never persisted.** `collectPivotOccurrences(surface,
pivotDocId?)` walks the surface and returns the occurrences; there is no index,
  no reverse map, no cache and nothing written back. Cross-document aggregation is
  the host's, built from per-document calls.

  The command is gated on `store.readonly` in both its `when` predicate and its
  body. The predicate is what a surface consults; the body guard is what actually
  protects the document, because `runCommand` consults neither `when` nor
  `availability` and the palette and the agent reach `run` directly. Binding in a
  read-only document used to throw out of `runCommand`, and unbinding used to
  **succeed** — `clearField` goes through `Store.transact`, which carries no
  read-only guard of its own.

  Also in `@labre/std`, two additions to the command registry:

  - `AnyCommandDescriptor`, the registry's element type with its parameter
    contract erased. The registry is heterogeneous now that a command takes
    parameters, and `CommandDescriptor<void>` could not express that.
    Registry-facing signatures (`CommandExtension`, `runCommand`,
    `getRegisteredCommands`, the two projections…) use the alias; existing
    `CommandDescriptor[]` declarations are unaffected.
  - `CommandManifestEntry.params?: CommandParam[]` — a minimal serializable
    description (`key`, `kind`, `required`, `nullable`) derived from the
    descriptor's zod schema, so the `'agent'` surface is usable end to end. The
    schema itself never crosses the seam. Derivation is all-or-nothing: a
    parameter the reader cannot describe withdraws the whole contract rather than
    advertising a partial one. Nullary commands are unaffected — they project no
    `params` key at all.

- b889326: feat(blocks): every key the library will ever ask for, on one list

  A host wiring `TranslationProvider` had no way to build its catalogue except
  chasing `translateKey` call sites and `labelKey` declarations across the repo
  — and no way to know a library upgrade had added one. This slice closes the
  seam from the other side: the library now says, out loud and exhaustively,
  which keys it can ask for.

  - **`getTranslationKeyManifest()`** (`@labre/affine/translations`) — the i18n
    sibling of `getShortcutManifest` / `getCommandManifest`: every
    `com.labre.*` key with its English fallback and its source
    (`command`, `role`, `rule`, `profile`, `nudge`, `audit-criterion`,
    `reading`, `background`, `framework`, `chrome`), enumerable without an
    editor instance and flag-independent, so one catalogue serves whatever a
    host later toggles on. Data-declared keys are WALKED from the same runtime
    declarations the editor registers — a key added to a rule or a command
    appears by construction. The widget chrome literals, which live in lit
    templates, are restated once; a unit test scans the library source and
    fails when a used key is missing from the manifest, when a manifest entry
    is used by nobody, or when a restated fallback drifts from what the widget
    renders.
  - **The manifest is COMPOSED, not centralised.** Each framework package
    exports its own contribution (`wardleyTranslationEntries`,
    `edgyTranslationEntries`, …) and the core manifest assembles the chrome's
    entries with the frameworks' — the same shape the command registry already
    has, and for the same reason: `@formicoidea/labre-core` is the editor minus
    the frameworks, so a manifest that named them from the core side would be
    complete in the monorepo and 107 keys of 175 short in the distribution hosts
    actually consume. `scripts/build-bundles.mjs` strips the groups from core's
    copy exactly as it strips the command groups, and a bundled host composes
    with `mergeTranslationEntries` (`@labre/std`, new).
  - The chrome wordings that sit behind template-literal keys (violation
    severities, exemption scopes, relation sides) are now EXPORTED tables the
    manifest walks rather than wordings restated a second time — which is what
    lets the drift check reach them.
  - The translation service grew the README the seam deserved
    (`packages/affine/shared/src/services/translation-service/README.md`):
    host wiring, fallback contract, how to bootstrap a catalogue from the
    manifest, how to compose it in the bundled distribution, and why the 22
    entries with no fallback must not be seeded into `en`. The service moved
    from `translation-service.ts` to `translation-service/index.ts` to house it
    — the barrel export is unchanged, no import moves.

- 1efc6d5: feat(edgeless): an element can say what KIND of thing it is (MF3)

  Implements ADR 0007: the level-3 contextual qualification of a surface element,
  the format its definitions take, and the one-way reflection of a bound
  occurrence's qualification onto its pivot record (ADR 0006 § 4).

  Level 2 said what an element IS on a map (`role`, PR #71). Level 3 says what
  kind of thing it is — a Wardley component is an activity, or data, or a
  practice, or knowledge — and that is a different question, authored on the
  element, reflected onto the record, and read by the rules engine.

  - **`tags?: Y.Map<string[]>` on `GfxPrimitiveElementModel`**, keyed by
    namespaced tag def id. A NESTED Y.Map and not a plain object, because
    `@field()` writes straight into the element's Y.Map with no `native2Y` in the
    path: a plain object there is ONE opaque value, so two people qualifying the
    same element on two DIFFERENT tags would silently lose one of the two. The
    nested map merges per tag; the `string[]` of a single tag stays
    last-write-wins, which is correct — one tag's value set is one atomic choice.
    There is no migration runner for surface elements, so the shape is chosen
    once, and an under-powered merge is the harm class the red zone exists to
    prevent.
  - **Default `undefined`, never stamped.** Declared on the BASE class so paste,
    duplicate and alt-drag clone preserve it for every primitive type at once,
    and absent by default so an element that is never qualified stays
    byte-identical to one created before the field existed: no schema version
    bump, no migration. Removing the last tag removes the key rather than leaving
    an empty map behind.
  - **`UniverseTagDefs` + `UniverseTagDefsExtension`**, the tags-only DI registry.
    Variant-parameterized on `packId` with `di.override`, so distinct packs
    accumulate and identical packs REPLACE: a host that re-registers on every
    render never throws and never grows the registry. The merge is total and
    silent — an invalid id, a cross-framework id, an unknown `formatVersion` each
    drop the offending def and record an issue. Nothing throws, ever: a
    misconfigured pack must never cost a user their board.
  - **The Wardley natures** (activity / data / practice / knowledge) ship as the
    library's one real pack, on the same mechanism a host uses for its own
    taxonomy. A client's private extension is a second pack with another
    `packId`, with no library release.
  - **`tag.set`**, a keyless `core` command taking the tag id and its values
    (`[]` clears). Read-only gated in `when` AND in `run`, `captureSync()` BEFORE
    the write, one `FrameworkElementPromoted` per gesture on the `tag` rung. Like
    `pivot.bind` it is self-emitting, and enumerated as such in the registry
    invariants test.
  - **A "Nature" section on the element toolbar**, generic in shape (it names no
    framework and builds from the seeded packs) and parameterized by the
    registrar's `RoleDefs`. It resolves through a canvas group to its single
    role-bearing member, so one click on a Wardley component reaches it.
  - **`PivotMaterialityPublisher`**, the local-gated watcher that reflects a bound
    element's qualification onto its record. Driven by Yjs transactions rather
    than by the setter or the command layer, because undo goes through neither: a
    setter-driven design desyncs the record on the very first Ctrl+Z. Coalesces
    per element per microtask, publishes full state, de-duplicates, and RETRACTS
    (`present: false`) on deletion, unbind and re-bind, so a record never keeps
    materialities attributed to an occurrence that no longer exists.

  **Release ordering, adopted from #67 recommendation #4 and unchanged from
  #89.** This release DECLARES the field; nothing in the product writes it until
  the host wires a qualification surface. Ship the declaration release before any
  release that writes `tags`, so the fleet floor tolerates the key.

  An older client keeps the value through load / edit / save (`syncElementFromY`
  mirrors every entry into `_preserved`), and — unlike `pivotDocId` — it keeps it
  on the five element-creation-from-props paths too, **as a plain object**: an
  undeclared key goes down the unknown-key branch, whose encodability guard
  accepts the serialized nested map because it is flat JSON. Nothing is lost; the
  shape is simply not the specified one. This release therefore also READS that
  degraded shape and CONVERTS it, preserving its content, on the first write —
  without which the declaring release would answer `{}` for a qualified element
  and then overwrite a colleague's tag, which would empty the release-ordering
  rule of its meaning.

  Two supporting changes in `@labre/std`, both consequences of the field being a
  nested Y type on the base class:

  - `syncElementFromY` re-attaches an `@observe`d nested type when the key itself
    is rewritten. Remote peers and undo/redo never reach the accessor's setter,
    the only other caller of `startObserve`, so the observer was left on a dead
    type and every later in-place mutation went unseen.
  - `startObserve` no longer warns for an ABSENT optional Y-type field. An
    unqualified element is the normal case, not a misuse.

- fad4c08: feat(edgeless): no rule is a wall — validation exceptions (PF8)

  A rule that cannot be waived is a wall, and a whiteboard with walls stops being
  a thinking tool. Every violation now carries its own way out, on the message
  that reports it.

  - **One click, on the bubble.** Each rule named in the violation bubble carries
    an "Ignore this validation rule" action. No detour through a settings panel,
    and no waiting: the gesture applies immediately.
  - **The exception is written on the element.** It lands in the document as
    `{ ruleId, author?, at }`, on the elements the rule actually indicts — so it
    says nothing about the next component, and nothing about the next rule. It
    rides along on a copy, a duplicate, a "turn into linked doc" and an export,
    and it dies with the element it belongs to.
  - **The finding changes state, it does not vanish.** An excused violation is
    still reported: it drops out of the flash and the bracket and its badge goes
    grey, but it keeps its line in the bubble, now reading "exception" and
    carrying a **Revoke** that puts it straight back. A board can never hide an
    arbitration it was told to make.
  - **One map, once you have said it twice.** After the same rule has been waived
    somewhere else on the board, the bubble offers "Ignore this rule on the whole
    map". Accepting writes the exception on the framework's own background
    element — and on THAT one only. A violation of `element-in-background` now
    records the background it is attributed to: since no background contained the
    element (that is what the violation says), it is the NEAREST one, by
    edge-to-edge gap, with exact ties broken by the smaller id so the answer never
    depends on the order the surface was walked in. A board carrying three maps
    therefore holds three independent arbitrations: waiving a rule on one says
    nothing about the map beside it, and deleting a map takes exactly its own
    arbitration with it. Map scope is just as visible and just as revocable as a
    local one.
  - **Arbitrations survive the framework cycle.** Switching a framework off stops
    evaluation and cleans nothing; switching it back on brings the violations
    back, minus the ones an exception covers. Nothing is ever garbage-collected
    behind the user's back.
  - **And it can always be undone.** `validationExceptions` is the first prop
    whose normal life includes being REMOVED — undoing a waiver deletes the key —
    and a Y.Map delete reports only `oldValues`. Both re-evaluation guards now
    read it, so an undo brings the live violation straight back instead of
    freezing the board on a stale verdict behind a dead Revoke button.

  Two new telemetry events, `ValidationExceptionGranted` and
  `ValidationExceptionRevoked`, carry the rule id, the framework, the scope and
  how many elements one gesture touched — never board content. A rule waived on
  every board is a rule that is wrong, and this is the only place that says so.

  **Persistence.** One new optional `@field()` on the base element model,
  `validationExceptions`. Declared on the BASE class, exactly like `role` before
  it, because an element re-created from props only reaches the Y.Map through
  declared accessors and a per-subclass declaration would be silently dropped on
  copy. Its default is `undefined` and is never written, so an element that never
  got an exception stays byte-identical to one created before the field existed:
  no block schema change, no version bump, no migration, and documents written
  before and after remain mutually loadable. Revoking the last exception removes
  the KEY rather than assigning `undefined`, which the `@field()` setter would
  have written into the Y.Map — so an element whose exceptions were all revoked
  is byte-identical again too, in the document and not merely through the getter.
  `GfxPrimitiveElementModel.clearField` is the counterpart `@field()` was missing.
  It removes DECLARED, non-structural fields only: an undeclared key (an
  annotation preserved verbatim for a newer client) and the fields nothing can
  cope without (`index`, `seed`, `xywh`) are refused with a warning, so a new
  delete path into the document cannot undo what the unknown-props deny-list
  protects.

  A conformant board pays nothing: exceptions are only looked up for a rule that
  actually raised something. On the 500-element reference map, where half the
  population is in violation, the 16 ms budget still has roughly seventy times the
  headroom it needs.

- 7b66d8d: feat(edgeless): one framework, several levels of requirement (PF9)
  A rule used to bite at exactly one strength, decided once by whoever wrote it,
  for everybody. That is the wrong shape for a tool where a rough sketch and a
  deliverable diagram live on the same canvas: the level of requirement is not a
  property of the rule, it is a property of the WORK.
  A framework now ships **profiles** — declarative, versioned data, like its
  rules, its roles and its background. A profile says, for each rule of its
  framework, how hard that rule bites, or that it does not apply at all.
  Wardley ships two:
  - **Sketch** (the default): the pilot rule drops to `audit`. The finding is
    still reported to `violations# @labre/std
    , so a host panel and a conformance report see
    it — the canvas simply says nothing. Nobody thinking out loud gets
    interrupted.
  - **Strict**: the pilot rule bites at `warning`, and the canvas affordance
    (PF7) appears as before. Still never blocking — strict is a level of
    attention, not a wall.
    **The choice is per ROOT INSTANCE, not per document** (PF9.1). Two maps on one
    board hold two independent levels: a sketch can sit next to a deliverable
    without either dictating the other's requirements. The engine reads the profile
    off the background a finding was measured against — an id it already recorded.
  ### What is persisted
  One optional flat string, `validationProfile`, declared as a `@field()` on the
  element base class — the same place and the same reasoning as `role` (PF1) and
  `validationExceptions` (PF8): an element re-created from props only reaches the
  Y.Map through declared accessors, so anything declared per subclass is silently
  dropped on copy. Duplicating a strict map gives a strict map; an export carries
  it; a peer sees it; undo undoes it.
  The default writes NOTHING. `undefined` resolves to the framework's default
  profile, and choosing the default back again removes the key rather than
  writing it — so a map that never left the default is byte-identical to one
  created before profiles existed, and one that tried strict and came back leaves
  no trace. Optional field, no schema version bump, no migration, no backfill.
  ### Cost
  A rule that is `'off'` under every profile in play is not evaluated at all: the
  engine skips it before touching a single element. It is a skipped rule, not a
  filter over findings. The default counts as in play unconditionally, so the
  short-circuit only fires when the answer cannot change — a missed skip costs a
  linear pass, a wrong skip costs a rule that silently stops firing.
  Bench, 500-element reference map: 0.141 ms unchanged, 0.275 ms with profiles in
  force, 0.032 ms with every rule off, against a 16 ms frame budget. Flag off
  still costs one empty-map check.
  ### Where the choice lives
  Select a map and a small chip above its top-left corner names the level in
  force and offers the others. It is **not** on the violation bubble, on purpose:
  on the permissive default nothing is ever drawn, so a bubble-only selector
  would make the strict profile reachable only through a violation the permissive
  profile has already silenced — a one-way door. Selection is the one gesture
  that is always available. Profile names are i18n keys resolved through the host
  catalogue, with the framework's own wording as the fallback.
  The chip is derived from the REGISTERED rules (`backgroundRole`), so it is
  gated by the framework flag for free: flag off, no rule, no profile offered,
  and the id already written on a map simply goes unread until the flag comes
  back.
  ### What it does not touch
  Exceptions (PF8). Raising the level does not resurrect a decision the user made,
  and lowering it does not quietly delete one — the two are orthogonal, and the
  engine reads exceptions last, independently of the profile.
  A new typed telemetry event, `ValidationProfileChanged`, carries the framework
  and the profile ids and nothing else. A choice that changes nothing is not a
  decision and is not reported.
  ### Behaviour change
  A Wardley map now opens on the permissive default, so an off-map component no
  longer draws a bracket or a badge until its map is put on **Strict**. That is
  the point — the sketch wins — but it does mean the PF7/PF8 canvas affordance is
  opt-in per map from here on.
- 8d33c60: W3 measures the words, not the box they were written in

  The overlap rule was reporting things nobody can see. Two captures from the
  acceptance, same cause: a Wardley label is created 120 to 200 units wide
  whatever it says, so a name of three letters leaves most of its box blank —
  and the rule was measuring the box. A dependency crossing that empty margin
  raised label/link; two labels whose words were thirty units apart raised
  label/label.

  **A role can now say it is TEXT** (`RoleKind` gains a third value next to
  `node` and `edge`, hence the `minor` on `@labre/std`). `no-overlap` measures a
  `text` role by the ink its words occupy inside its box, placed where the
  alignment puts it — and hands a ROTATED text its whole box back, because
  narrowing one is how a miss gets built rather than a warning too many.

  The engine still measures nothing on a canvas: a `measureText` per label per
  pass would cost, and would make the same map validate differently depending on
  which fonts a host happens to have loaded. The width is declared, per character
  and by CLASS — thin `i l I j` and punctuation, narrow `f t r`, wide `m w M W`,
  capitals, full-width scripts, and the rest. One mean advance was the first
  answer and it read `utility` half as wide again as it is drawn, which put a
  ghost 20 units past the last letter and a false positive on every link crossing
  it. Against the real renderer at Inter 18, over a 28-name bench, the table now
  lands between 11 % narrow and dead on — **never wide, on any of them**. The
  test prints every line and fails outside ±15 %.

  **A rule can now say how deep a collision has to be.** `minPenetration`, in
  model units: how far the two geometries reach INTO each other, which for a
  link crossing a name is how far under the edge of it the line actually goes.
  Wardley's W3 declares 4 — a link grazing the top of a name and two names
  sharing a hair of ink are silent, a link through the middle of a name (13
  units deep) and a name written across a node are not.

  Nothing else moved: the same overlaps are reported, on the same pairs, with
  the same severity and the same exceptions. Documents are untouched — no
  schema, no stored value, no migration.

- 7a3458a: feat(edgeless): semantic roles on surface elements, opened by Wardley (PF1)

  Surface elements gain an optional semantic role — the identity validation
  rules will be written against, never the shape type. A role id is namespaced
  by its framework (`<framework>:<role>`, e.g. `wardley:component`).

  - `@labre/std`: new optional `role` field on the base element model
    (`GfxPrimitiveElementModel`), plus the declarative role vocabulary
    (`RoleDef` / `RoleDefs` / `roleIsA`). Declared on the BASE class so the key
    survives paste, duplicate and template insertion — an element re-created
    from props only reaches the Y.Map through declared field accessors.
  - `@labre/affine-gfx-wardley`: declares the 8 Wardley roles — the 7 node kinds
    plus the `wardley:dependency` edge — and stamps them at the creation sites.
    The hierarchy is declarative data: `wardley:market` and `wardley:ecosystem`
    specialise `wardley:component`, so a rule written on the parent applies to
    them. The anchor (user / need) is a role of its own.
  - `@labre/affine-gfx-connector`: the connector tool accepts an optional `role`
    so a framework toolbox can activate it for a typed edge. The plain connector
    tool is unaffected.

  Backward compatible, no schema version bump and no migration: the `affine:surface`
  version stays at 5, existing documents load unchanged and read as neutral
  (no role). Generalist artefacts (square, triangle, free text, inertia bar,
  background) stay neutral — no `role` key is written for them. An `undefined`
  field default is no longer written into the Y.Map at creation, so a newly
  created element that does not use an optional field is byte-identical to one
  authored before that field existed.

  The built-in Wardley templates (map presets and toolbox presets alike) are
  typed too, so a map started from a preset validates exactly like a hand-drawn
  one. Legend glyphs stay deliberately neutral: a legend documents the map, it is
  not part of it, and typing its glyphs would add phantom artefacts to any rule.

  Known gaps, left for the milestone that consumes roles — both need a
  framework-level "default edge role" that does not exist yet:

  - **Quick-connect** (the draw-connector arrow on the element toolbar) produces
    a neutral edge: it activates the connector tool without a role.
  - **Auto-complete** is asymmetric, which is the more misleading of the two: the
    auto-completed NODE is a serialize/re-create copy of its source, so it does
    inherit `wardley:component`, while the connector that joins them is created
    directly and stays neutral. The result is two correctly typed components with
    an untyped edge between them — a shape a dependency rule would read as "no
    dependency declared" rather than as a missing annotation.

  RELEASE ORDER CONSTRAINT — read before shipping anything that depends on roles.

  A client that does NOT declare the `role` field silently DROPS it when it
  re-creates an element (paste, duplicate, template insertion): only declared
  field accessors reach the Y.Map. The declaration must therefore always be
  deployed before roles start circulating.

  1. This release is the DECLARATION, and it is inert: nothing in the library
     reads `role`. All `@labre/*` packages are versioned in lockstep, so no
     client can get the Wardley writer without the base field — but a client
     still running an EARLIER version would strip roles from anything it pastes.
     Roll this version out everywhere first.
  2. Only then may role-writing features be enabled beyond Wardley, and only
     after that may role-READING features ship (validation rules, role-aware
     toolbars, host-side reporting — tranche 3).

### Patch Changes

- 832c793: A canvas block sits where a scaled host draws it

  Inside an embedded edgeless doc the host scales the whole editor, and the
  blocks that are not painted on the canvas — notes, images, every component
  built on `GfxBlockComponent` — were placed with a transform stated in the
  unscaled space. The container then scaled it again, so at any host scale other
  than 1 those blocks drifted away from their own element and from the canvas
  elements they belong next to: selection, toolbars and handles followed the
  element, the visible block did not.

  The placement now divides by the host's own scale, so block and canvas agree
  again at every scale. An unscaled editor is unaffected.

- 0bfc872: Copying between documents keeps the blocks instead of falling back to plain text

  The clipboard carries its structured payload — the block snapshot, the surface
  slice, the database slice — inside the `text/html` flavour, hidden in a
  `data-blocksuite-snapshot` attribute. That wrapper was only written when an
  adapter had produced HTML, or when the clipboard was otherwise completely
  empty. A copy that produced plain text and no HTML therefore shipped the plain
  text alone and dropped its own payload on the floor: pasting it into another
  document rebuilt whatever the plain-text fallback could guess, losing the
  blocks, the canvas elements and every property they carried — including the
  Labre ones, the semantic role of a surface element and its element docId.
  Copying cells out of a database table was the reachable case.

  The wrapper is now written whenever there is a payload to preserve, whatever
  the adapters produced. When no adapter produced HTML the copied plain text is
  escaped into the wrapper, so pasting into an outside application still shows
  the text rather than an empty box; a copy that carries no payload at all — the
  "copy code" button of an embedded HTML block — still puts plain text on the
  clipboard and nothing else. The snapshot attribute is also quoted the way the
  HTML serializer would quote it.

- 9e23b5b: A group measures its children once per change, not once per look

  The bound of a group is the union of the bounds of everything it contains, and
  it was recomputed from scratch on every single read of `xywh` — while the
  renderer, the hit test, the selection rect and the toolbar anchor read it many
  times per frame. A board with large groups spent most of a pan or a drag
  re-adding the same rectangles together.

  The union is now computed once per change instead: the surface refreshes the
  group when a child moves, is rotated, hidden, added or removed, and merely
  marks it stale for the props only some elements fold into their own bound (the
  vertices of a polygon, the label of a connector), so the next read still sees
  the right rectangle. On a group of 200 elements, 500 reads between two moves
  went from ~230 ms to ~5 ms.

  The toolbar likewise measures the selection once when it changes, instead of on
  every frame of a pan.

- d797f9a: Pen and highlighter strokes paint in the DOM, and every canvas element stacks where its layer says

  The DOM renderer knew how to paint shapes and connectors but not brush or
  highlighter strokes, so a board rendered through it lost every pen mark. Both
  strokes now have a DOM renderer of their own, drawing the same path the canvas
  renderer draws.

  Stacking was decided twice and disagreed. Each element renderer set its own
  `z-index` while a canvas layer only ever reserved a single CSS index, however
  many elements it held — so a shape and the note stacked just above it could
  claim the same value and overlap the wrong way round. A canvas layer now
  reserves one index per element, exactly like a block layer, and the `z-index`
  is written once, by the DOM renderer, for every element it paints.

- 1fa46c1: A connector label editor no longer freezes the canvas after a click and a move

  `click`, `doubleClick` and `tripleClick` are not real DOM events: the dispatcher
  synthesizes all three from a single native `pointerup`. When a handler consumed
  one of them, the dispatcher called `stopPropagation()` on that shared native
  event, and the `pointerup` never reached the listeners bound higher up on
  `document` — the drag controller, the pan tool, the connector handles, the
  auto-complete teardown. Those listeners are what end a gesture, so the gesture
  stayed open.

  The visible symptom: open an empty connector label editor, click and move.
  The label editors (connector, group title, frame title, edgeless text, shape
  text) all swallow clicks while open by returning `true`, so the pointer gesture
  was never closed and the label broke.

  Consuming a synthetic click still stops the dispatcher's own handler chain, so
  the "swallow the click" behaviour those editors rely on is unchanged; only the
  side effect on the underlying native event is gone. Native events (`pointerDown`,
  `keyDown`, drag events, …) still stop propagation as before.

- 5b6e9bb: feat(edgeless): EDGY dynamic template, blank EDGY board and dependency spotlight

  - New "EDGY dynamic" template (template panel + EDGY senior menu): the facets
    background (without writings) with the 12 EDGY elements as prefab nodes,
    linked by the 24 canonical relations of the metamodel, each carrying its
    verb as a native connector label.
  - New blank "EDGY board" background element for free-form EDGY modelling.
  - New modular spotlight-on-hover: backgrounds registered as spotlight hosts
    (`SpotlightHostExtension`) grant the elements laid inside their bounds a
    dependency highlight — hovering a node fades everything but the node, its
    connectors and their endpoints. Enabled for the EDGY facets diagram and the
    EDGY board; other frameworks (e.g. Wardley) can opt in with one line.
  - The facets element gains optional backward-compatible `showPictos`,
    `cropToCircles` and `spotlightEnabled` flags; the board gains
    `spotlightEnabled`. Both background toolbars expose a spotlight toggle.
  - The classic "Enterprise Design facets" diagram (senior menu + template
    panel) is now cropped to the circles plus a facet-label allowance — no
    more dead margins around the Venn. Existing documents keep the previous
    letterboxed rendering (`cropToCircles` defaults to false).
  - Fix: canvas view events (click/dblclick) now route to the TOPMOST view
    under the pointer (paint order), so elements laid on a background stay
    editable — previously the background could swallow the double-click.
  - EDGY template gallery: Customer journey, Service blueprint and
    Organisation chart connectors are now ATTACHED to their elements (they
    follow moves, endpoints clip to edges); the blueprint's diagonal arrows
    no longer render as orthogonal zigzags.

- 492bac6: The editor stops listening once the selection leaves it

  The event dispatcher only stood down when focus visibly moved away — a
  `focusout` naming another focusable element, or a `blur` on the host. Selecting
  text in an ordinary element outside the editor does neither: nothing takes
  focus, so no `relatedTarget` is reported and no blur fires. The editor stayed
  active over a selection that was no longer its own, and kept claiming
  keystrokes meant for whatever the reader had just highlighted — Backspace and
  undo included.

  The dispatcher now also watches `selectionchange`: when either end of the
  document selection sits outside the host, it deactivates. Clicking, hovering or
  focusing back into the editor reactivates it exactly as before.

- 30580db: Typing in Firefox no longer breaks the text it lands in

  Firefox reports selection boundaries inside `contenteditable` differently from
  Chrome — sometimes on a non-text node, sometimes on one of the comment markers
  Lit leaves between rendered fragments. The inline editor used `Range.comparePoint`
  against those boundaries to decide whether an input belonged to it, so in Firefox
  a keystroke could be judged "outside" and let through to the browser. The native
  edit then removed a Lit marker node, and the next render of that paragraph threw
  `ChildPart has no parentNode` — the block stopped updating for the rest of the
  session.

  The editor now decides ownership with plain DOM containment, always takes over
  the edit rather than letting the browser mutate its DOM, and falls back to the
  event's own target range (or a clamped selection, or a re-render) when the
  selection cannot be resolved. A selection that genuinely reaches into a
  neighbouring paragraph is still left to the range binding, and an unresolvable
  target range no longer swallows the keystroke.

- 413fe7b: Drag and drop runs on Pragmatic drag-and-drop v2

  `@atlaskit/pragmatic-drag-and-drop` moves to v2, its hitbox companion to v2 and
  its auto-scroll companion to v3. The three majors only drop the legacy
  TypeScript 4 type declarations, which we never consumed — the runtime API is
  unchanged, so dragging blocks, table rows and columns, and the edge detection
  that decides where a drop lands, all behave exactly as before.

  The bump also brings in the fixes released since 1.x: custom native drag
  previews now render in the browser's top layer instead of relying on a maximal
  `z-index`, and previews inside Safari's top layer no longer pick up stray user
  agent styles.

- 724ed1c: Surface elements no longer lose props the running element class does not
  declare. `SurfaceBlockModel._createElementFromProps` (paste, duplicate,
  alt-drag clone, "turn into linked doc") and `SurfaceBlockModel.updateElement`
  used to copy incoming props by assigning them onto the model instance, so only
  a key backed by an `@field()` accessor ever reached the Y.Map — any other key
  became a plain JavaScript property, readable in the running tab, invisible to
  every peer, and gone on reload. Both sites now forward unrecognised keys
  verbatim into the element's Y.Map.

  **This changes the semantics of every paste, duplicate, clone, "turn into
  linked doc" and programmatic bulk update: the behaviour becomes "preserve what
  we do not understand", which is already the Yjs contract everywhere else in
  the element plumbing** — every single-key field write, stash/pop, undo/redo
  and the surface snapshot transformer preserved unknown keys already; these two
  bulk-assign sites were the exception.

  Why it matters: in a mixed-version fleet, a client running an older version of
  the library could copy an element annotated by a newer one and silently strip
  the annotation. Boards drifted into a half-annotated state with no user action
  that looked like it deleted anything, and "turn into linked doc" — which
  deletes the source right after the copy — destroyed the data outright.

  **The protection is not retroactive.** A fleet is only safe once every client
  runs a version from this release on; a client pinned before it keeps stripping
  on every copy. The rollout ordering constraint still applies — ship a field's
  declaration before the features that write it. What changes is that the floor
  no longer has to include the field itself: any release from here on preserves
  fields it has never heard of.

  Keys are routed explicitly. A key the element class declared (`@field()`,
  `@local()`, or a plain accessor with a setter) goes through its accessor as
  before; anything else is unknown data and goes to the Y.Map. The routing
  deliberately does not use `key in element`, which also matches methods
  (`serialize`, `isLocked`), getter-only derived props (`x`, `y`, `w`, `h`,
  `group`, `elementBound`…) and internal fields — assigning to those corrupted
  the model or threw inside `store.transact`, which swallowed the error and
  dropped every remaining prop of the same bulk update.

  Values are validated before being written. `Y.Map.set` accepts values it cannot
  later encode — a cyclic object is stored happily and only `encodeStateAsUpdate`
  fails, breaking persistence and sync for good with nothing in the app noticing.
  An unknown prop is therefore admitted only if it is a Yjs type, a binary blob,
  a primitive, or plain acyclic JSON; anything else (function, class instance,
  cycle) is dropped with a warning, exactly as before this change. `undefined`
  never creates a key on the unknown branch, so spreading an absent option cannot
  mint a phantom key; declared fields still accept `undefined` to clear them.

  Practical consequences for callers: a junk key passed to `addElement` /
  `updateElement` is now persisted instead of being swallowed — a dead
  `controllers: []` prop was removed from the connector tool's `addElement` call
  for that reason. And because copies are now faithful, a stale key already
  present in an old document (that same `controllers`) is propagated to copies
  instead of being cleaned by them: removing a prop from the code no longer
  removes it from documents that already carry it.

  No schema change, no version bump, no migration: documents written before and
  after this release remain mutually loadable.

- 0ddfd47: fix(edgeless): a readonly board refuses element moves, resizes and tool arming

  Surface-element writes go through `store.transact`. `SurfaceBlockModel` does
  throw on readonly, but that is an exception raised at the bottom of a gesture:
  several paths never reach it, and the ones that do surface an uncaught error on
  `window` instead of a clean refusal.

  What actually changes on a readonly board:

  - **The mouse no longer moves anything.** `DefaultTool.dragStart` went straight
    to `handleElementMove`, which writes `xywh` through a `@field()` accessor —
    raw `store.transact`, no crud, no exception. A drag on a readonly board wrote
    into the Yjs document exactly as on an editable one. The refusal sits in
    `InteractivityManager.handleElementMove` / `handleElementResize` /
    `handleElementRotate` / `requestElementClone` — the layer that actually
    writes, so no gesture entry point can go round it. Panning, rubber-band
    selection and plain selection stay available; moving content, alt-drag
    cloning and resizing do not.
  - **`edgeless-selected-rect` drops its 8 resize handles.** The gate existed but
    only ran on selection change, so a board switched to readonly while something
    was selected kept its handles — and dragging one wrote.
  - **Creation tools refuse to arm** (`p`, `Shift-p`, `c`, `t`, `n`, `f`, `e`,
    `s`). They call `surface.addElement` / `store.addBlock` directly and raised
    uncaught `BlockSuiteError`s on ordinary keystrokes. The whitelist lives on
    `ToolController.setTool`, the single bottleneck every entry point goes
    through — keyboard managers, the toolbar and its mixins, senior buttons —
    because `s` is bound by `shape-draggable.ts` straight onto the mixin and
    never reaches the edgeless keyboard manager. Selection, pan and the
    presentation navigator still switch.
  - **`createGroupFromSelectedCommand` / `ungroupCommand`** refuse **before**
    their `removeChild` calls, which used to run even though the follow-up
    `addElement` would refuse — orphaning the selection out of its parent group,
    or dissolving the group outright on `Shift+Mod+G`. This is the one
    destructive bug of the set.
  - **Mindmap keyboard writes**: node text overwrite on letter-typing (both the
    wrapped hotkeys and the generic keyDown listener), `addNode` on Enter/Tab,
    arrow-key element moves (arrow **navigation** stays), Backspace/Delete.
  - **`ValidationManager.setException` / `setProfile` / `revokeExceptionsOn`**
    return empty/`false`; every caller gates its `track` on those returns, so a
    write that never happened is never reported.
  - **`applyLastStyle`**: no targets, so the command's `when` fails and the
    keystroke falls through to the `redo-windows` alias that shares Mod+Y on
    Windows.

  `EdgelessCRUDExtension` (`addElement` / `updateElement` / `deleteElements` /
  `removeElement`) and `EdgelessRootService.removeElement` / `reorderElement` now
  refuse with a `console.error` instead of letting the model throw — the same
  contract as `store.updateBlock` / `deleteBlock` / `moveBlocks`. That is a change
  of failure MODE, not a new refusal: the surface model already said no.

  `framework/store` and `sync` are untouched.

- 3639562: feat(edgeless): the direction of a typed edge is a statement, and W4 reads it

  `docs/adr/0010` in one slice. For a connector carrying an edge role, the
  persisted `source → target` pair IS the relation's orientation and part of the
  document's meaning. That was already true of the data since #71 — and it was
  invisible: the Wardley link tool draws no arrowhead, nothing said which way to
  drag, nothing showed which way it came out, and nothing could change it. A rule
  on top of that would have been a rule on top of an accident, so the three
  mechanisms that turn the by-product into a statement ship WITH the rule, never
  before it.

  - **M1 — say it.** An edge role now declares its own `direction`: the verb the
    relation is read with (`depends on`), and the sentence that tells the user
    which way to draw it. The Wardley link tool shows it under its label in the
    senior sub-menu ("Drag from the component that has the need to what it
    needs"), and the evolution arrow shows its own. Keys and framework fallbacks,
    resolved through the host's catalogue: the library still puts no words in a
    framework's mouth. `CommandDescriptor.descriptionFallback` is new, beside the
    `descriptionKey` that already crossed the manifest seam and was never
    rendered.
  - **M2 — show it.** Hovering or selecting a typed edge reveals a chevron at its
    TARGET end plus the role's verb — an `Overlay` and a widget
    (`affine-edge-direction-widget`), never the element renderer, which knows
    neither hover nor selection. At rest the map keeps its canonical arrowless
    look: on a Wardley map a permanent head already means evolution movement, and
    two meanings on one glyph make both unreadable. Nothing is revealed for an
    edge bound to nothing — a stroke that relates nothing says nothing.
  - **M3 — let them fix it.** `edge.invert-direction` swaps `source` ↔ `target`
    AND the two endpoint styles, in one undo step, from the contextual toolbar,
    the palette, Settings › Shortcuts or the agent. `curveControlPoint` is
    deliberately untouched (an absolute pass-through point at t = 0.5, symmetric
    under a `P0` ↔ `P3` exchange, so the drawn curve does not move — an
    integration spec pins it). It writes through the surface and not through
    `EdgelessCRUDIdentifier`, so an inversion never becomes the default style of
    the next connector drawn.
  - **`b.flip-direction` is hidden for a typed edge.** It swaps the arrowhead
    STYLES without touching the ends: honest on a generalist connector, a lie on
    an edge whose direction is the relation. Reverse direction takes its place.
    Gated on the ROLE vocabulary, not on a framework flag — a stored typed edge
    stays protected on a board whose framework tooling is switched off.
  - **W4, a new rule family — `relative-order-along-axis`.** Given a typed edge,
    the two elements it links are compared along one declared axis of the frame,
    in the order the edge states. Wardley ships
    `wardley.provider-above-consumer`: "a provider may not sit above its
    consumer", `warning` under strict, `audit` under sketch, with 2% of the map's
    height of slack (a ratio, never model units — two components drawn level are
    not a mistake). Its finding names THREE elements for the first time: the two
    nodes and the edge, because reversing the edge is one of the two honest ways
    out and that gesture lives on the edge. It stays silent on an edge with a
    free end, a dangling end, a pair straddling two maps, a self-loop, and any
    edge whose role is not the one it names. Cost is linear in the RELATIONS
    somebody drew — a 200-node chain is 199 findings, not 19 900 comparisons —
    and measures ~0.3 ms on the 500-element reference map.
  - **The role VOCABULARY is now registered** (`RoleVocabularyExtension`, from a
    framework's always-on render extension) and readable
    (`findRoleDef`, `isTypedEdgeRole`). The library had the "is this a typed
    edge?" predicate since PF1 and used it nowhere.
  - **Templates.** The palette's "Link" and "Evolution arrow" swatches are
    de-typed: a horizontal stroke bound to nothing is a sample of a style, and it
    must claim nothing. Both template kits now decide what a stroke MEANS with
    one flag (`evolution`) instead of two different colour tests — a style
    inconsistency until W4 read these edges, a semantic one afterwards. Kodak's
    red _solid_ links stay typed dependencies, which is what they are.
  - **Telemetry.** `EdgeDirectionInverted` (ids only, never board content): how
    often a direction has to be corrected is the measurement of whether the
    drawing gesture announces itself well enough.
  - The inversion acts on the typed edges of the selection, so a lasso holding a
    Wardley link and a plain connector reverses the first and leaves the second
    alone — rather than showing no direction entry at all. A typed edge with a
    free end offers none: there is no relation there to reverse.
  - `VERDICT_PROPS` gains `source` and `target`, so re-pointing or reversing an
    edge re-judges the board instead of waiting for an unrelated drag.

- 48e90f4: Shortcuts read the physical key only when a modifier is held

  When a keystroke did not match any binding, the keymap fell back to the
  physical key position (`keyCode`) — the way a French or Russian layout still
  reaches `Ctrl-Z` on a key that does not print `z`. That fallback was reached
  under the wrong conditions.

  It fired on any non-ASCII character even with no modifier at all, so typing
  Cyrillic `х` in a paragraph triggered whatever was bound to `[`, the physical
  key underneath. And it never fired for a plain `Ctrl` combination, so on a
  Russian layout `Ctrl` shortcuts on letter keys simply did nothing.

  The fallback now requires a modifier and ignores characters that the modifier
  itself produced (Alt on a Polish or Mac layout prints `ś`, `œ`, … — those are
  input, not shortcuts). Alt+digit keeps its fallback, so the edgeless zoom
  shortcuts `Alt-0`/`Alt-1`/`Alt-2` are unaffected. Chord shortcuts (`w` then a
  letter) never used this path and are unchanged.

- 5edd916: A big board stays responsive: the canvas redraws only what changed

  Every element event repainted the whole surface, and every stacking canvas was
  allocated at full viewport size however little of it a layer occupied — on a
  1440x900 screen at device pixel ratio 2 that is about 20 MB of pixel buffer per
  layer, whether the layer held one shape or a hundred. Editing a large map spent
  most of its frame budget in redraws nothing on screen could tell apart.

  A stacking canvas is now sized to the bound of the elements it actually holds,
  clipped to the viewport, and canvases freed by a layer change are pooled for
  reuse instead of being thrown away. A change to one element marks only the
  layer it lives in, so a pan, a zoom or a single edit no longer forces a full
  repaint. During a drag a layer's canvas is allowed to grow but never to shrink,
  so the dragged element does not flicker at the edge of its own canvas; the full
  redraw comes once, when the drag ends.

  The DOM renderers for brush, highlighter, shape and connector now keep the
  nodes they already built and overwrite their attributes, instead of rebuilding
  the whole SVG subtree on every frame — a hundred redraws of one stroke now
  allocate two nodes in total instead of two hundred.

  Alongside: a block host re-reads its stacking order when the layers change, so
  a reorder shows immediately; sending a mindmap node backwards moves the whole
  mindmap once rather than each selected node in turn; and a connector whose path
  is momentarily empty answers its geometry questions instead of throwing.

- 4162e4a: Ungrouping leaves the elements where they were in the pile

  Ungrouping re-numbered every child with a fresh top-of-the-stack index, so a
  group taken apart in the middle of a board jumped in front of everything drawn
  above it. The children now inherit the slot the group itself occupied, and keep
  their order within it; a board written by an older version, where that slot
  cannot be expressed, falls back to the previous behaviour rather than refusing
  the gesture.

  Grouping and ungrouping also run as a single transaction each, so one undo
  takes the whole gesture back, and the selection helper that answers "which of
  these elements are the outermost ones" now walks each element up to the root
  instead of comparing every pair.

- 4bb44ef: fix(std): a fractional display scale is not an outer transform

  On displays with a fractional `devicePixelRatio` (Windows 175% → dpr 1.75),
  the editor shell's CSS width is fractional (e.g. 1009.1428833). The viewport's
  `viewScale` heuristic — meant to detect a CSS scale applied by an outer
  container in nested-editor scenarios — compared that fractional
  `getBoundingClientRect().width` against the integer-rounded `offsetWidth` and
  concluded the editor was scaled by 1.0001416. Every client→model coordinate
  conversion was then divided by that phantom factor: a 100px drag landed at
  99.98584112288302 model units, off by 0.014px per 100px everywhere pointer
  input is converted.

  `viewScale` now treats a sub-pixel difference (≤ 0.5px, the exact bound of
  `offsetWidth`'s integer rounding when no transform is applied) as scale 1.
  Genuine container transforms still register: they shift the rect width by far
  more than the rounding noise.

  Surfaced by the `element drag moving` / `block drag moving` integration tests
  failing reproducibly on a 175% Windows display — the assertions are unchanged
  and now pass exactly, because the geometry is exact again.

- Updated dependencies [a2b7c44]
- Updated dependencies [54488cd]
- Updated dependencies [5ac0c68]
- Updated dependencies [5edd916]
- Updated dependencies [025d6f5]
  - @labre/store@0.32.0
  - @labre/global@0.32.0

## 0.31.0

### Patch Changes

- Updated dependencies [6a663b6]
  - @labre/store@0.31.0
  - @labre/global@0.31.0

## 0.30.2

### Patch Changes

- @labre/global@0.30.2
- @labre/store@0.30.2

## 0.30.1

### Patch Changes

- @labre/global@0.30.1
- @labre/store@0.30.1

## 0.30.0

### Minor Changes

- 8de86f4: Shortcut manifest: chord sequences and per-mode scoping. A shortcut's keys are
  now a sequence of keystrokes (`['Mod-z']`, or `['w', 'c']` for "press w, then
  c"); the dispatcher keymap resolves multi-keystroke chords with a short arming
  timeout, never while typing in an editable. The `'page'`/`'edgeless'` shortcut
  scopes are now installed by the matching root view-extension branch, so scoped
  shortcuts only exist in that editor mode.

### Patch Changes

- 9d0fe0c: A chord prefix now fully scopes the next keystroke to its namespace: an
  unknown continuation (e.g. `w` then `e` when no wardley shortcut binds `e`)
  is swallowed instead of falling through to the generic single-key tool
  bindings. The prefix timeout and typing-in-editable behaviors are unchanged.
  - @labre/global@0.30.0
  - @labre/store@0.30.0

## 0.29.1

### Patch Changes

- @labre/global@0.29.1
- @labre/store@0.29.1

## 0.29.0

### Minor Changes

- 9330750: Add an enumerable, host-overridable keyboard shortcut system (#30, phase 1).

  - `ShortcutDescriptor` + `ShortcutExtension` register shortcuts that are both
    manifest entries and binding sources; `ShortcutKeymapExtension` installs the
    effective keymap via the normal dispatcher mechanism.
  - `KeymapOverrideExtension(overrides)` lets the host rebind by id
    (`{ undo: ['Ctrl','Shift','Z'] }`) or disable (`'disabled'`); the effective
    combo is `override ?? default`.
  - Combo conflicts within a scope are reported (via an optional
    `ShortcutConflictReporterExtension`, else the console) and the duplicate is
    never bound silently.
  - Core `undo` / `redo` are migrated from the imperative page keymap to core
    descriptors, so they are now enumerable and rebindable.

  The framework-aware manifest (`getShortcutManifest(flags)`) and per-framework
  contributions are phase 2.

### Patch Changes

- @labre/global@0.29.0
- @labre/store@0.29.0

## 0.28.0

### Patch Changes

- 65cc055: Fix a `TypeError: Cannot read properties of null (reading 'firstElementChild')`
  in the inline editor. `VElement.getUpdateComplete` assumed the inner
  `[data-v-element]` span (and its child) were always present; when awaited while
  the element is mounting/unmounting, `querySelector` returns `null` and it threw.
  Now guarded — it resolves instead of crashing when the inner DOM isn't ready yet.
  - @labre/global@0.28.0
  - @labre/store@0.28.0

## 0.27.0

### Minor Changes

- 91f6397: Link a canvas drawing element to an existing doc or an external URL.

  A new **Link** item in the edgeless element context menu opens the same
  quick-search modal as the existing link feature (doc of the workspace _or_ an
  internet URL) and attaches the chosen target to the selected drawing element
  (shape, text, connector, group — anything but blocks/frames). The link is
  stored as two optional fields on the surface element base model
  (`externalLink` / `linkedDocId`), which are backward-compatible (old documents
  read `undefined`, no migration).

  When the linked element is hovered on the canvas, a small arrow button appears
  (via the `edgeless-element-link` widget): clicking it opens the doc in the host
  side-view (through `docLinkClicked`) or the URL in a new tab. Minimal by
  design — no embed card, unlike "Create linked doc".

  Out of scope for v1: links on block-type canvas elements (image / note /
  bookmark), selecting-time affordance, and editing/removing the link from the
  menu.

### Patch Changes

- @labre/global@0.27.0
- @labre/store@0.27.0

## 0.26.0

### Patch Changes

- @labre/global@0.26.0
- @labre/store@0.26.0

## 0.24.0

### Patch Changes

- @labre/global@0.24.0
- @labre/store@0.24.0

## 0.23.3

### Patch Changes

- @labre/global@0.23.3
- @labre/store@0.23.3

## 0.23.2

### Patch Changes

- @labre/global@0.23.2
- @labre/store@0.23.2

## 0.23.1

### Patch Changes

- @labre/global@0.23.1
- @labre/store@0.23.1

## 0.23.0

### Patch Changes

- @labre/global@0.23.0
- @labre/store@0.23.0
