# @labre/affine-shared

## 6.0.0

### Patch Changes

- @labre/affine-model@6.0.0
- @labre/global@6.0.0
- @labre/std@6.0.0
- @labre/store@6.0.0

## 5.7.0

### Minor Changes

- 3e64245: Single-select options can carry an optional `group` (`todo`, `doing`, `done`). Pickers and board titles let users edit categories, and conversion to a hosted source forwards option colours and categories.

### Patch Changes

- @labre/affine-model@5.7.0
- @labre/global@5.7.0
- @labre/std@5.7.0
- @labre/store@5.7.0

## 5.6.0

### Minor Changes

- e08ed04: A Node host can group the rows of a view and total its columns as the editor does: `@labre/affine/data-view/calculations` exports `groupRows` and `columnTotal`. The hiding and the order of a date group set in one time zone now apply for readers in another.
- 52eb6e3: Hosts can register `MiniAppConfigExtension` to pick and display independent mini app imports in pages and on the canvas. The optional `requestFullscreen` callback adds a Full screen button for interactive mini apps, which a host names through the `com.labre.embed.mini-app.fullscreen` translation key. Without the extension the title stays readable. Legacy HTML blocks remain inert.
- d397e1b: Add a Mini app database view. Hosts opt in with `MiniAppConfigExtension({ views: true, pick, renderBody })` and connect each import to its view's source. Stored views stay readable without a host.

  Mini app blocks, views and insertion menus share a monochrome window icon. A view takes the imported title and follows replacements until renamed.

  The view keeps interaction and full screen on one row. Its optional menu offers replacement and a host-provided withdrawal action.

### Patch Changes

- 7460efd: A date without time is the same calendar day for every reader: a line chart no longer moves it to the day before for a reader east of the chart's time zone, and a "before" or "after" condition means the day its author picked. `calculateChartRows` also takes such a date as `YYYY-MM-DD`. Dates with a time are unchanged.
- ec36026: A picture or file pasted in a page is written once, naming its file: a page locked or closed during the upload, or a block taken out of view, no longer leaves a block that names no file. A file the host refuses is not inserted, and the rest of the paste is; a block that fails to convert no longer drops the ones after it. On a page locked before the host answers, the file is not inserted and the person is told. A paste that brings no file no longer leaves a listener behind. The caret follows the paste only if the person has not moved it meanwhile. A line pasted in another keeps the order of the lines under it, and brings the pictures it had under it.
- 14e0596: A gesture that ends after the document turned read-only no longer half-writes: images and files are not uploaded for nothing, and the person is told nothing was imported when the lock came meanwhile; "Create linked page" and "Turn into linked page" no longer leave a page nothing links, nor announce it, and say that nothing was changed. The canvas note menu's image button answers again after an insertion that failed.
- 6eb3746: The stored box of a canvas text is the size its text is laid out at, whatever the zoom, the rotation or the part of the canvas in view: a rotated text no longer stores the box around its rotation, and the 50px minimum width no longer grows with the zoom. Only the author of a change stores it: a viewer writes nothing, so a text moved right after typing stays where it was put, and a viewer gets no undo step for someone else's words. An undo made at another zoom can be redone, and an undo no longer sends a text two people typed in to the origin. Opening a document or looking at it writes nothing: a missing or wrong box is corrected, outside the undo history, by the first click on the text, edit, move, resize or rotation, once its font is in and the text is on screen. Until then the pointer, the marquee and the selection frame go by the text as drawn. A new text whose font is still to come keeps the width it is drawn at when it is left, not the 50px it started with. A view can implement `beforeTransform()` to correct what a gesture is about to read; `store.history.correct()` writes outside the history without hiding the step below; `FontLoaderService.isLoaded()` tells whether a font file is in (#921, upstream AFFiNE #16109).
- Updated dependencies [6541436]
- Updated dependencies [52eb6e3]
- Updated dependencies [d397e1b]
- Updated dependencies [ec36026]
- Updated dependencies [f93e341]
- Updated dependencies [6eb3746]
  - @labre/std@5.6.0
  - @labre/affine-model@5.6.0
  - @labre/store@5.6.0
  - @labre/global@5.6.0

## 5.5.1

### Patch Changes

- 4aa60d2: A layer id is now checked as an own key of the surface's layers: a pasted or dropped block asking for `constructor` or `toString` lands in the active layer, and the `canvas.layer.*` commands refuse such an id instead of writing it or throwing.
  - @labre/affine-model@5.5.1
  - @labre/global@5.5.1
  - @labre/std@5.5.1
  - @labre/store@5.5.1

## 5.5.0

### Minor Changes

- 633bd04: Add calculated properties and chart and feed views for databases. Expose
  formula and time-series calculations to hosts without loading an editor.
  Support authorized features on blocks and frames, reading controls for time
  series, and linked page activation from a read-only surface preview.
  Hosts can expose a reading action in the new-record menu and set the
  featured marker colour. Charts share the view toolbar and maps support
  local pinch zoom, panning, Equal Earth and explicit coordinate selection.
  Reading charts can draw one line per record, with editable thresholds.
  The formula and time-series pickers use the editor menus.
  An editor can toggle the exact shared highlight, with a single handle
  for a highlighted group and discussion controls above frame outlines.
  Readings accept direct edits and explicit inclusion of an existing row in
  an earlier period. Charts add pie, treemap, scatter, quadrant, box plot,
  circular network, chord and Sankey views using the editor palette.

### Patch Changes

- @labre/affine-model@5.5.0
- @labre/global@5.5.0
- @labre/std@5.5.0
- @labre/store@5.5.0

## 5.4.0

### Patch Changes

- @labre/affine-model@5.4.0
- @labre/global@5.4.0
- @labre/std@5.4.0
- @labre/store@5.4.0

## 5.3.2

### Patch Changes

- 68eb194: Behaviour change for hosts that set an image proxy: a remote image whose proxied fetch fails (image import, canvas export, copy-as-image) is now left out instead of being fetched direct from the user's browser, and a URL counts as already proxied, or as the page's own, only when its parsed origin matches exactly and its path lies under the proxy's path, so a look-alike host such as `https://proxy.example.com.evil.net` is proxied like any third party (#854). Hosts that set no proxy (`''`) still fetch direct.
- b8b2315: A photo with no MIME type is now inserted as an image, not as an attachment card, when it is dropped (page or canvas), pasted on the canvas, picked from the basket or chosen in « Replace » (#853). Pasting such a file in a page still makes an attachment.
- Updated dependencies [968412a]
  - @labre/std@5.3.2
  - @labre/affine-model@5.3.2
  - @labre/global@5.3.2
  - @labre/store@5.3.2

## 5.3.1

### Patch Changes

- @labre/affine-model@5.3.1
- @labre/global@5.3.1
- @labre/std@5.3.1
- @labre/store@5.3.1

## 5.3.0

### Patch Changes

- @labre/affine-model@5.3.0
- @labre/global@5.3.0
- @labre/std@5.3.0
- @labre/store@5.3.0

## 5.2.0

### Patch Changes

- @labre/affine-model@5.2.0
- @labre/global@5.2.0
- @labre/std@5.2.0
- @labre/store@5.2.0

## 5.1.0

### Minor Changes

- ed62500: A host with no editor (a server, the Labre workspace connector) can now read, search, localize and place the Templates panel's catalogue: `@formicoidea/labre-core/gfx/template/catalogue` exports the built-in categories in the panel's order (`builtInTemplateCategories`: Other, then Slides), the panel's own search predicate (`templateMatches`), `loadTemplates`, a template's stable id (`templateId(category, template)`, `<category name>/<template name>` in English), `localizeTemplate(template, translation?)`, which takes the object you pass to `TranslationExtension` and returns the snapshot the panel would insert in that language (the English build without one), always a fresh copy you may mutate, and `slideNumberOf`, the rank a slide mask's last element (its number) is given after insertion. The Mind Map category is `mindmapTemplateCategory` on `@formicoidea/labre-core/gfx/mindmap/interchange`, the Aggregate Design Canvas's `aggregateTemplateCategory` on the new `@formicoidea/labre-framework-ddd-aggregate/interchange`; these entries load no DOM, no Lit and no editor. The nine frameworks' full template categories still need the editor (their hand-composed templates do not: each framework's `...ComposedTemplateCategory` on its `/interchange`). `@formicoidea/labre-core/shared/headless` gains `translateKey`, `TranslationProvider`, `HEADING_SCALE` and three chrome wordings, `@formicoidea/labre-core/model/headless` `DefaultTheme`, `Color`, `ColorScheme` and `resolveColor`. Every template inserts exactly what it inserted before; nothing new is stored.

### Patch Changes

- Updated dependencies [ed62500]
  - @labre/affine-model@5.1.0
  - @labre/global@5.1.0
  - @labre/std@5.1.0
  - @labre/store@5.1.0

## 5.0.0

### Major Changes

- e925796: Link-card images served by the image proxy now load with `crossorigin="anonymous"`, and the proxy URL is reactive (#844, port of toeverything/AFFiNE#16009). The bookmark card's favicon and banner, the GitHub, Loom and YouTube embed banners and the YouTube creator picture, the citation card's favicon and the footnote popup's favicon carry the attribute whenever their source goes through `ImageProxyService`, so a canvas export or a copy-as-image can read them. **Host action**: your image proxy must answer with `Access-Control-Allow-Origin` for the app's origin, or those images no longer display. With no proxy (`setImageProxyURL('')`) the remote URL is shown as before, without the attribute. `setImageProxyURL` called after the editor mounted now re-renders the cards already drawn. New method `ImageProxyService.crossOriginOf(src)`: `'anonymous'` for a source served by the proxy, `undefined` otherwise.

### Patch Changes

- Updated dependencies [6094855]
  - @labre/global@5.0.0
  - @labre/affine-model@5.0.0
  - @labre/std@5.0.0
  - @labre/store@5.0.0

## 4.12.0

### Minor Changes

- 3824afb: A member mention can carry a date (ADR 0061). Clicking the chip opens a popover with a date picker, a mode (None, Due date, Expiry date, Start date) and "Remove date"; the chip then reads `@Name · <day>` and turns red once the day is past, except for a start date. The date is stored on the mention as two optional keys, `date` (the calendar day as its UTC midnight, so every collaborator reads the same day) and `dateMode` (`'due' | 'expire' | 'start'`, absent for none); a mention without a date stores exactly what it stored before. A copied or exported dated mention writes `@Name (YYYY-MM-DD)`.

  A host learns about a date set, changed or removed from the popover through the new optional `UserService.onMentionDateChange?(change)`, called once per local gesture with `{ docId, blockId, member, notification?, date?, day?, dateMode?, previous }` (`day` is the ISO `YYYY-MM-DD` to name in the notification); never on load, a remote edit, a paste or an undo. Without it nothing is notified.

  The database date property gains a "Date mode" setting in its property menu (None, Due date, Expiry date, Start date), stored as an optional `mode` in the property's data; a cell turns red once its day is past only for a due or an expiry date, so a date column with no mode looks as it did. `Property.dataUpdate` now removes a key the updater sets to `undefined` instead of storing it.

  `@labre/affine-shared` exports `DATE_MODES`, `DateMode`, `readDateMode`, `isDatePast`, `calendarDay`, `localDateOfDay`, `isoDay`, `DateZone` and the `MentionDate` / `MentionDateChange` types; `@labre/affine-inline-mention` exports `locateMention`, `readMentionDate`, `mentionWithDate`, `writeMentionDate` (returns `{ mention }`, or `null` when it cannot write), `popMentionDateMenu` and `mentionAttributeSchema`. New keys: `com.labre.date-mode.{none,due,expire,start,menu,date,past}`, `com.labre.mention.date-remove`.

### Patch Changes

- Updated dependencies [681d162]
- Updated dependencies [83f4bb2]
  - @labre/affine-model@4.12.0
  - @labre/global@4.12.0
  - @labre/std@4.12.0
  - @labre/store@4.12.0

## 4.11.0

### Minor Changes

- ce29ba4: A host may put its own actions under a database view whose source cannot be read (issue #758): `DataSourcePickerService.unreadableViewAction?(view)` receives the view, its source, its database and the reason (`'missing'`, `'trashed'`, `'not-open'`, `'unshared'`), and answers a signal of `{ hint?, actions }`. At most two buttons are drawn, in the host's order, under the same status: `pick` lists the host's sources of the block's database (every database with `crossDatabaseViews`) and re-points the view through `placeView`, `create` names a new source and calls `createSource` in the block's database, `run` is the host's own. `null`, or no method, keeps the 4.10 notices; a non-null answer whose actions are all filtered out draws no button and still replaces "Connect a source". Never drawn on a read-only document; the status stays the one live region.

  Two deviations from the issue's text: `pick` places with gesture `'connect'` and the view's `viewId`, not `'change-source'`; and the buttons are drawn alike, with no primary variant (the host's order is the emphasis).

  `@labre/affine-database-engine` exports three keyboard helpers from its root entry: `activateOnEnterOrSpace`, `keyboardOpener` and `popupTargetReturningFocus`.

### Patch Changes

- Updated dependencies [af6689a]
  - @labre/global@4.11.0
  - @labre/affine-model@4.11.0
  - @labre/std@4.11.0
  - @labre/store@4.11.0

## 4.10.0

### Patch Changes

- @labre/affine-model@4.10.0
- @labre/global@4.10.0
- @labre/std@4.10.0
- @labre/store@4.10.0

## 4.9.0

### Patch Changes

- b28f9e0: A Markdown callout marker now accepts a whole emoji sequence, so `> [!⚠️]`, `> [!👩‍💻]`, `> [!👍🏽]` or `> [!🇫🇷]` imports as a callout instead of a quote, and a callout with such an emoji survives a Markdown export then import.
- bff537a: Raise the dompurify floor to ^3.5.1 (from ^3.4.16) for GHSA-hrxw-jjj6-2g2j. Same major; the library never sets `SAFE_FOR_TEMPLATES`, the option the advisory concerns. dompurify is a peer-level dependency hosts also import, so dedupe it to 3.5.1 or later on the host side.
- bb2c36b: A copied or exported @-mention now writes the words its chip shows instead of a blank: `@Name` when the host's `UserProvider` knows the member, the inactive-member wording for a removed one, the unknown-member wording otherwise, in `text/plain`, `text/html` and Markdown. The mention package gains a `./store` entry (`MentionStoreExtension`, registered by `getInternalStoreExtensions()`). The clipboard now hands its adapters a provider that resolves single services on the editor side, so a host's `UserServiceExtension` and `TranslationExtension` reach the copy; `MarkdownDeltaConverter` takes an optional `provider` and passes it to inline matchers, as the HTML and plain-text converters already did.

  The table's cell-range copy uses the same provider, exported from `@labre/std` as `ClipboardAdapterProvider`. Two visible effects of the host's services now reaching every copy: with a `ThemeProvider`, copied highlighted or coloured text writes its colour into `text/html` (`<mark style="background-color:…">`, coloured spans) instead of a bare `<span>`; with a `NotificationProvider`, a `ClipboardAdapter` error (file too large, size limit) now toasts.

- Updated dependencies [bff537a]
- Updated dependencies [bb2c36b]
  - @labre/std@4.9.0
  - @labre/affine-model@4.9.0
  - @labre/global@4.9.0
  - @labre/store@4.9.0

## 4.8.1

### Patch Changes

- @labre/affine-model@4.8.1
- @labre/global@4.8.1
- @labre/std@4.8.1
- @labre/store@4.8.1

## 4.8.0

### Minor Changes

- 2564768: Hosts can add their own inline specs to rich text.

  `HostInlineSpecExtension(name, provider => spec)` (`@labre/affine/std/inline`) registers an inline spec under `HostInlineSpecIdentifier`; the default inline manager, read by paragraphs, lists, callouts, tables and database cells, appends every host spec after its built-in list, so the host's attribute survives normalisation and its renderer is chosen. The built-in order is unchanged. `InlineManagerExtension` gains an optional `hostSpecs` flag (default `false`) for a manager of your own. `AffineTextAttributes` accepts `host-${string}` keys. Without a registered host spec, its inline degrades to the inserted plain text; keep the spec registered for as long as stored documents hold it (docs/integrate/04-host-seams.md).

### Patch Changes

- b687138: Copied text (`text/plain`) now writes inline atoms as words instead of blanks: an inline formula copies as its LaTeX, a doc reference as its title (and its link when the host sets a doc link base), and a host's own atom through its `InlineDeltaToPlainTextAdapterExtension`; a link still copies as its text alone. A whole table copies as its cells instead of nothing. Copying a range of table cells writes the same words, and its `text/html` part escapes the cells' text so it can no longer inject markup where it is pasted. The plain-text export of a doc reference with no doc link base now writes its title alone instead of "Title:". `createClipboardDeltaConverter` and `createPlainTextDeltaConverter` are exported from `@labre/affine-shared/adapters`, and a plain-text inline matcher now receives the provider as `toAST`'s third argument, as HTML matchers already do.
- Updated dependencies [2564768]
  - @labre/std@4.8.0
  - @labre/affine-model@4.8.0
  - @labre/global@4.8.0
  - @labre/store@4.8.0

## 4.7.0

### Patch Changes

- Updated dependencies [3c11be6]
  - @labre/affine-model@4.7.0
  - @labre/global@4.7.0
  - @labre/std@4.7.0
  - @labre/store@4.7.0

## 4.6.1

### Patch Changes

- @labre/affine-model@4.6.1
- @labre/global@4.6.1
- @labre/std@4.6.1
- @labre/store@4.6.1

## 4.6.0

### Patch Changes

- @labre/affine-model@4.6.0
- @labre/global@4.6.0
- @labre/std@4.6.0
- @labre/store@4.6.0

## 4.5.0

### Minor Changes

- 0473985: Database views: "Discuss" in every row and card menu (table, kanban, gallery, list), right after "Open", through the existing `ThreadMarksExtension` seam; not drawn when the host registers none. A row that is a block is sent as a `block` target, a row that is a document as the new `doc` target (`targetType: 'doc'`, `docId` and `targetId` the row), offered only when the host registers the seam with `docTargets: true`. Gallery and list rows now show the table's open and "⋯" pair, "⋯" opening the row menu (open, discuss, insert before/after, delete). `THREAD_DISCUSS` and `truncateThreadExcerpt` are now also exported from `@labre/affine-shared/services`.

### Patch Changes

- @labre/affine-model@4.5.0
- @labre/global@4.5.0
- @labre/std@4.5.0
- @labre/store@4.5.0

## 4.4.0

### Minor Changes

- 53d49a9: A host can supply the action of a database's "No view" state (issue #707):
  `DataSourcePickerService` gains an optional `noViewAction(block)` that
  answers a signal of `{ label, hint?, menu?, run(anchor) } | null`. An action
  replaces the library's "New view" under the same "No view" status, which
  stays the one live region; `null` keeps the previous state; flipping the
  signal redraws it. Never drawn on a read-only document. New exports:
  `NoViewAction` and `NoViewActionKey` (`@labre/affine-database-engine`),
  `DataSourcePickerNoViewAction` and `DataSourcePickerBlockRef`
  (`@labre/affine-shared/services`).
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

- 1bd38b0: A video shown as an embed keeps its own proportions (#738, port of upstream
  toeverything/AFFiNE a28cad2). The video is no longer cropped: it is fitted
  inside its box (`object-fit: contain`). « Turn into embed view » on a video
  first reads the clip's own size (a few milliseconds usually, at most 3
  seconds), then switches to an embed whose box has the clip's ratio at the
  card's width (752), a portrait clip getting a portrait box; when the size
  cannot be read, the box keeps the card height (544), as before. It is one
  undo step, and nothing is written when something changed during the read
  (another file, a resize by anyone, the view switched, an undo, a deletion, a
  read-only document); a second click during the read does nothing more.
  « Replace » by a video keeps the frame it replaces, in one undo step, and
  never reads the clip. On a canvas, a video embed is painted at its bound's
  ratio instead of as a card contained in it (ADR 0044, amendment of
  2026-11-24); every other card is unchanged.

  Video embeds saved before keep their 752 × 544 box and are not rewritten on
  load: a clip of another ratio now shows bars on two sides (letterboxed) where
  it was cropped before.

  New in `@labre/affine-shared/utils`: `readVideoSize(blob, timeoutMs = 3000)`,
  beside `readImageSize`, the video's natural size or `null` when it cannot be
  read in time. New optional third parameter of an embed config's `action` and
  of `AttachmentEmbedService.convertTo`: `{ keepBound?: boolean }`
  (`AttachmentEmbedConvertOptions`, exported by the package), for a caller that
  writes the frame itself in its own transaction. A config written for the
  two-parameter `action` keeps compiling.

### Patch Changes

- Updated dependencies [098a74a]
- Updated dependencies [098a74a]
- Updated dependencies [f7584b1]
- Updated dependencies [9416f0c]
  - @labre/std@4.4.0
  - @labre/store@4.4.0
  - @labre/affine-model@4.4.0
  - @labre/global@4.4.0

## 4.3.0

### Patch Changes

- @labre/affine-model@4.3.0
- @labre/global@4.3.0
- @labre/std@4.3.0
- @labre/store@4.3.0

## 4.2.0

### Minor Changes

- 62dd689: A host can confirm (or refuse) the placement of a view of one of its
  existing sources before the library writes it (issue #701, ADR 0035
  amendment of 2026-11-22). `DataSourcePickerService` gains an optional
  `placeView(request)`, the symmetric of `deleteView`: "+ view" picking a
  source, "Linked view of a database", the creation popover's "Link an existing
  source" and "Source" in a view's settings hand the host a request naming the
  gesture, the database, the source, the document and the block, and write the
  view (one undo step) only when the host calls `request.place()`. Never called
  for a source the gesture created, an undo, a redo, a paste or a remote
  change. Without `placeView`, every gesture places at once, as before. New
  exports: `placeViewThroughHost` and `ViewPlacementRef`
  (`@labre/affine-database-block`), `DataSourcePickerViewPlacement` and
  `DataSourcePickerPlacementGesture` (`@labre/affine-shared/services`).
- 1cb683c: A host properties panel can say which requests it answers (issue #708):
  `PropertiesPanelService` gains an optional `scopes`, absent meaning every
  scope as before. With `scopes: ['page']` the host keeps its panel for the
  page sheet beside the title band, while a database view's "Properties"
  (inline or full page) opens the data-view's own properties menu, as without a
  panel; with `['source']` the title band draws no panel button. New export:
  `panelFor(panel, scope)` (`@labre/affine-shared/services`).
- 5a66cd7: A title band chip can create options without offering "Rename" (issue #710):
  `TitleBandProperty` gains an optional `optionEdits` (`'create'` or
  `'create-rename'`, absent reading `'create-rename'` as before), read when the
  property is `dataWritable`. With `'create'`, the tag menu keeps "Create" and
  draws no option menu, for options whose id is their label. `TagOptionEdits`
  gains `'create'` (append-only).

### Patch Changes

- 99eeeb9: The fallback file picker (browsers without `showOpenFilePicker`) now removes its hidden `<input type="file">` when the dialog is cancelled, not only when a file is chosen; a dismissed dialog no longer leaves one input behind in the page body.
- Updated dependencies [82c5534]
- Updated dependencies [53b75d4]
- Updated dependencies [53b75d4]
- Updated dependencies [f7cba5d]
  - @labre/std@4.2.0
  - @labre/affine-model@4.2.0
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
- Updated dependencies [f92920b]
- Updated dependencies [1d9baf6]
- Updated dependencies [810c0ed]
  - @labre/std@4.1.0
  - @labre/affine-model@4.1.0
  - @labre/global@4.1.0
  - @labre/store@4.1.0

## 4.0.0

### Patch Changes

- a5a067f: The table, the divider, the embed iframe and the database's `uni-lit` no longer
  write a `style` text: a host page whose policy has no `style-src-attr` (the
  read-only canvas viewer on Labre Sites, #668) raised a report for the table's
  `display: contents` and dropped the divider's 24px child indent and the embed's
  rounded corners. They now go through `styleMap`, one CSSOM property at a time.
  `IframeOptions.style` (`@labre/affine-shared/services`) widens to
  `string | StyleInfo`: the built-in providers give an object, a host config that
  still gives a string is split into its declarations and keeps working.
- Updated dependencies [4575d50]
- Updated dependencies [1ede10d]
  - @labre/store@4.0.0
  - @labre/affine-model@4.0.0
  - @labre/std@4.0.0
  - @labre/global@4.0.0

## 3.5.0

### Minor Changes

- 3fd7f03: New entry `@labre/affine/canvas-viewer` (ADR 0050, ADR 0051): `mountCanvasViewer(host, state, options)` shows a stored canvas, read-only, on a host's public page. It is the edgeless editor itself on a read-only store, built from the view registry plus the host's own providers (`viewExtensions`: each framework bundle's view extensions, which the published core leaves to the bundles) minus the tooling listed in `READ_ONLY_EXCLUDED_VIEW_EXTENSIONS` and `READ_ONLY_EXCLUDED_EXTENSIONS` (exported from `@labre/affine/extensions/view` with `getReadOnlyViewProviders`); a guard spec proves no excluded entry paints content. The editor pans and zooms as it does for a read-only document. A page link goes to `onOpenDoc(docId)`, an external one to `onLinkClick(url)` after `isSafeLinkUrl`, with the main or the middle button (without `onLinkClick`, a click navigates the page and a middle click opens a new tab, `noopener`; a frozen view follows no link with either); `getBlob` feeds images; `docTitles` names the other pages. `focus: { kind: 'frame' | 'group', id }` shows one element the way a surface reference shows it in a page, frozen by default (`interactive`) with `onExpand` on a click or Enter. It returns `{ zoomIn, zoomOut, fit, dispose }` and imports the whole view graph (3.65 MB gzipped): load it with a dynamic `import()`.

  It holds under a strict Content-Security-Policy (no `'unsafe-inline'` style, no `'wasm-unsafe-eval'`): new `adoptShadowlessStyles()` (`@labre/std`) moves light-DOM styles to adopted style sheets, new `adoptEmotionStyles()` (`@labre/affine-shared/styles`) does the same for the library's own emotion instance (key `labre`, so its classes read `labre-…`; the table and database blocks now use it, and a host's `@emotion/css` is never touched, its rules still inserted as before), new `CodeBlockConfig.engine: 'oniguruma' | 'javascript'` (default `oniguruma`) highlights code without WebAssembly, and the paragraph block's in-template `<style>` moved to its static styles. The editor keeps `<style>` elements unless a host calls the two functions, which importing `@labre/affine/canvas-viewer` does for the whole page: load the viewer on a page without the editor.

  A frozen frame shows its title badge above it, as the editor draws it: its `aspect-ratio` includes the badge's strip. `CommunityCanvasTextFonts` is also exported from `@labre/affine/canvas-viewer`; the viewer loads no face itself and paints the canvas again whenever the page's own faces finish loading (`document.fonts` `loadingdone`). A frozen view's button is named `com.labre.canvas-viewer.open-titled` ("Open canvas: {{title}}"), or `com.labre.canvas-viewer.open` ("Open canvas") for an element with no title. A page `docTitles` leaves out (unshared, private or deleted: the viewer cannot tell) is named "Access denied" (`com.labre.canvas-viewer.access-denied`, `com.labre.canvas-viewer.access-denied.description`) in references and linked or synced doc cards, shows no synced content, and opens nothing: `onOpenDoc` only receives pages of `docTitles`, still as untrusted input. Links and embeds render as their author placed them; a host gives the viewer its link preview service and image proxy in a provider of `viewExtensions`, or the public defaults apply as in the editor. A key stopped inside the viewer no longer leaves its pointer and wheel paused. The two-finger pinch of the edgeless editor, which the viewer runs, ignores a step whose fingers started on the same point instead of zooming to infinity. Under `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'` the viewer still raises one `style-src-attr` report per icon (the `style` string `@blocksuite/icons` binds, whose declarations the viewer's sheet carries) and one `img-src` report (a `data:` drag image preloaded at import), neither visible (`docs/integrate/09-static-html.md`).

### Patch Changes

- d19e52a: `generateFractionalIndexingKeyBetween(a, b)` no longer returns a key that sorts after `b` when `b` continues the shared prefix with a `0` (repeatedly inserting a table row or column right after the first one could reorder it). Only newly generated keys change; keys already stored in documents are read and compared as before, and a forged key in a document can no longer stall the insert. A neighbour key the fractional-indexing package cannot handle (a forged run of thousands of `z` overflowed its recursion with a `RangeError`) now fails with a `BlockSuiteError` (code `DefaultRuntimeError`, the key is not quoted): the table insert fails before writing anything and the editor keeps working. No key is refused for its length, and every other error of the package is thrown as before.
- d19e52a: The Markdown and HTML exports keep the start number of a numbered list that does not start at 1 (`3.` / `<ol start="3">`), read from the stored `order` of its first item, so an export then import round trip keeps the numbering and a copied list pastes into another app with its numbers. A list starting at 1, without an order, or whose last number would pass nine digits (the CommonMark limit) exports exactly as before. The rule is `listStartNumber`, exported from `@labre/affine-shared/adapters`.
- d19e52a: Copying several blocks writes them on separate lines in `text/plain`: `MixTextAdapter.fromSliceSnapshot` joined the copied top-level blocks with nothing, so "aaa" and "bbb" pasted as `aaabbb` in another application. A single copied block is written as before.
- d19e52a: Plain text (the plain-text export and the `text/plain` copy) now writes list markers as the Markdown export does: `- ` for a bullet or a toggle, `N. ` for a numbered item from its list's start number, `[ ] ` / `[x] ` for a to-do, and sub-lists indented by their parent's marker width. A selection inside a single list item still copies its text alone, without a marker. Other blocks are written as before. `listPlainTextPrefix` and `listStartNumber` (the start number rule) are exported from `@labre/affine-shared/adapters`.
- Updated dependencies [3fd7f03]
  - @labre/std@3.5.0
  - @labre/affine-model@3.5.0
  - @labre/global@3.5.0
  - @labre/store@3.5.0

## 3.4.0

### Patch Changes

- @labre/affine-model@3.4.0
- @labre/global@3.4.0
- @labre/std@3.4.0
- @labre/store@3.4.0

## 3.3.0

### Minor Changes

- 09a0c0b: A Markdown table pasted from VS Code, Slack, Teams or another chat app is a table again. These apps put the same text on the clipboard twice, as Markdown in `text/plain` and as one `<div>` per line in `text/html`; the paste read the HTML first and made paragraphs of pipes. The HTML copy now steps aside when the plain text parses into a GFM table and the HTML is flat (only `div`, `p`, `br`, `span`). Nothing else changes path: rich HTML (tables, lists, `<pre>`, Google Docs), source code and prose copied from VS Code, a lone URL and the internal snapshot paste as before. A paste with no GFM delimiter row, or over 200 000 characters, is never parsed. New API: `ClipboardAdapterConfig` gains an optional `defer(read)` that lets an adapter yield one paste to the next by priority, typed by the new `ClipboardItemReader` (`@labre/std`); `htmlDefersToMarkdown`, `isFlatHtml` and `isMarkdownTable` are exported from `@labre/affine-shared/adapters`.

### Patch Changes

- Updated dependencies [09a0c0b]
  - @labre/std@3.3.0
  - @labre/affine-model@3.3.0
  - @labre/global@3.3.0
  - @labre/store@3.3.0

## 3.2.0

### Patch Changes

- @labre/affine-model@3.2.0
- @labre/global@3.2.0
- @labre/std@3.2.0
- @labre/store@3.2.0

## 3.1.0

### Minor Changes

- 6181857: The selection pane and the frame panel scroll their list while a row is held near its top
  or bottom edge, so a row can be dropped below the fold; the drop line follows the rows that
  scroll under a still pointer, a wheel during the drag included. `PanelReorderDragOptions`
  (`@labre/affine/host-panels`) gains an optional `scroller`: absent, a host's list behaves as
  before; present, the controller scrolls it, faster the deeper in a 20 px band, at most 30 px
  a frame, and stops at the end of the list or of the drag. New export `panelEdgeScrollDelta`
  from `@labre/affine-shared/utils` (ADR 0034, amendment of 2026-11-04). Nothing persisted
  changes.

### Patch Changes

- @labre/affine-model@3.1.0
- @labre/global@3.1.0
- @labre/std@3.1.0
- @labre/store@3.1.0

## 3.0.0

### Major Changes

- 56c1183: The `affine:embed-html` block is retired: a stored one renders a readable card, in a
  page and on the canvas, its html stays in the document and runs nothing, and a paste or
  a duplicate on the canvas no longer writes a new one. Its schema stays, so every document
  opens. Removed: `EdgelessClipboardEmbedHtmlConfig`, `EmbedHtmlFullscreenToolbar`,
  `HtmlIcon`, `CLOSED_SANDBOX`, and `srcdocFallback` and `noScroll` of `labre-html-frame`,
  which without `frameUrl` now renders nothing.

  `EmbedHtmlConfigExtension` becomes `HtmlFileConfigExtension`, and takes `importPage`: a
  link card then offers an import button, and the host's answer turns the card into an html
  attachment at its place, as one undo step (ADR 0048, amendment of 2026-11-04). New keys:
  `com.labre.bookmark.import-page.{label,failed}`,
  `com.labre.embed.html.{retired-title,retired-description}`. Removed key:
  `com.labre.embed.html.empty`.

### Minor Changes

- 260fcd6: An html file can be imported, previewed and shown as a thumbnail, in a page and on
  the canvas, once a host names its page through `EmbedHtmlConfigExtension({ frameUrl })`.
  It is an ordinary attachment; without the page it stays a card. The frame is one
  component, `labre-html-frame` (`@labre/affine/components/html-frame`), that the html
  block now mounts too and a host can mount outside the editor.

  `AttachmentEmbedConfig` widens: `check` and `render` receive an optional `std`, and
  `renderThumbnail` is optional. `EmbedHtmlConfigExtension` also comes from
  `@labre/affine-shared/services`. Removed: `EmbedHtmlBlockComponent.iframe`, which
  nothing read, the frame being in the component's shadow root. New keys:
  `com.labre.attachment.html.{interact,stop-interacting,fullscreen,exit-fullscreen}`
  (ADR 0048).

- 3dd3c9f: Anything replaces anything, in the frame of what it replaces: on a canvas image, file, html
  and shape, in a page image, file and html. A picture is cut to the frame by the crop of ADR
  0037 and never distorted, so an image replaced by an image no longer follows the new ratio.
  A `replace` answer of `AssetPickerProvider` may be of any type. New commands
  `canvas.attachment.replace` and `canvas.attachment.replaceWithShape`; `ElementReplaced` gains
  `attachment`. Removed: `pickImageSource`, `pickAttachmentSource`. A card on a canvas is
  contained in its box instead of stretched. New keys:
  `com.labre.image.replace.with-asset`, `com.labre.attachment.replace.description`,
  `com.labre.attachment.replace.with-shape.description`. Removed key:
  `com.labre.image.replace.with-image` (ADR 0044, amendment of 2026-11-04).

### Patch Changes

- 0d3dac4: "Replace" on an attachment card answered with an image makes it an image block in the
  same place, with its caption, and on a canvas its corner and depth, in one undo step
  when the host's ref carries its size. A host may now offer images for `kind: 'file'`,
  `mode: 'replace'`.

  An html attachment in a note on a canvas no longer needs the note entered first:
  "Interact", full screen, the height handle and the frame while interacting take the
  pointer above the note's mask, and the height follows the pointer at any zoom or note
  scale (ADR 0048).

- Updated dependencies [0610ec1]
  - @labre/global@3.0.0
  - @labre/affine-model@3.0.0
  - @labre/std@3.0.0
  - @labre/store@3.0.0

## 2.5.0

### Patch Changes

- @labre/affine-model@2.5.0
- @labre/global@2.5.0
- @labre/std@2.5.0
- @labre/store@2.5.0

## 2.4.1

### Patch Changes

- @labre/affine-model@2.4.1
- @labre/global@2.4.1
- @labre/std@2.4.1
- @labre/store@2.4.1

## 2.4.0

### Patch Changes

- @labre/affine-model@2.4.0
- @labre/global@2.4.0
- @labre/std@2.4.0
- @labre/store@2.4.0

## 2.3.3

### Patch Changes

- @labre/affine-model@2.3.3
- @labre/global@2.3.3
- @labre/std@2.3.3
- @labre/store@2.3.3

## 2.3.2

### Patch Changes

- @labre/affine-model@2.3.2
- @labre/global@2.3.2
- @labre/std@2.3.2
- @labre/store@2.3.2

## 2.3.1

### Patch Changes

- @labre/affine-model@2.3.1
- @labre/global@2.3.1
- @labre/std@2.3.1
- @labre/store@2.3.1

## 2.3.0

### Patch Changes

- @labre/affine-model@2.3.0
- @labre/global@2.3.0
- @labre/std@2.3.0
- @labre/store@2.3.0

## 2.2.1

### Patch Changes

- @labre/affine-model@2.2.1
- @labre/global@2.2.1
- @labre/std@2.2.1
- @labre/store@2.2.1

## 2.2.0

### Patch Changes

- @labre/affine-model@2.2.0
- @labre/global@2.2.0
- @labre/std@2.2.0
- @labre/store@2.2.0

## 2.1.3

### Patch Changes

- @labre/affine-model@2.1.3
- @labre/global@2.1.3
- @labre/std@2.1.3
- @labre/store@2.1.3

## 2.1.2

### Patch Changes

- @labre/affine-model@2.1.2
- @labre/global@2.1.2
- @labre/std@2.1.2
- @labre/store@2.1.2

## 2.1.1

### Patch Changes

- @labre/affine-model@2.1.1
- @labre/global@2.1.1
- @labre/std@2.1.1
- @labre/store@2.1.1

## 2.1.0

### Patch Changes

- @labre/affine-model@2.1.0
- @labre/global@2.1.0
- @labre/std@2.1.0
- @labre/store@2.1.0

## 2.0.1

### Patch Changes

- @labre/affine-model@2.0.1
- @labre/global@2.0.1
- @labre/std@2.0.1
- @labre/store@2.0.1

## 2.0.0

### Patch Changes

- @labre/affine-model@2.0.0
- @labre/global@2.0.0
- @labre/std@2.0.0
- @labre/store@2.0.0

## 1.1.0

### Patch Changes

- @labre/affine-model@1.1.0
- @labre/global@1.1.0
- @labre/std@1.1.0
- @labre/store@1.1.0

## 1.0.0

### Patch Changes

- @labre/affine-model@1.0.0
- @labre/global@1.0.0
- @labre/std@1.0.0
- @labre/store@1.0.0

## 0.61.0

### Patch Changes

- @labre/affine-model@0.61.0
- @labre/global@0.61.0
- @labre/std@0.61.0
- @labre/store@0.61.0

## 0.60.0

### Patch Changes

- @labre/affine-model@0.60.0
- @labre/global@0.60.0
- @labre/std@0.60.0
- @labre/store@0.60.0

## 0.59.0

### Patch Changes

- @labre/affine-model@0.59.0
- @labre/global@0.59.0
- @labre/std@0.59.0
- @labre/store@0.59.0

## 0.58.0

### Patch Changes

- @labre/affine-model@0.57.0
- @labre/global@0.57.0
- @labre/std@0.57.0
- @labre/store@0.57.0

## 0.56.0

### Patch Changes

- Updated dependencies [4b760e7]
  - @labre/store@0.56.0
  - @labre/affine-model@0.56.0
  - @labre/std@0.56.0
  - @labre/global@0.56.0

## 0.55.0

### Patch Changes

- @labre/affine-model@0.55.0
- @labre/global@0.55.0
- @labre/std@0.55.0
- @labre/store@0.55.0

## 0.54.0

### Minor Changes

- 5d40ad2: Dark canvas for the notations (ADR 0039). With `data-theme="dark"` the framework boards are no longer white cards: the paper and the inks drawn on it resolve at paint time through `NOTATION_NEUTRALS_DARK` and each framework's `NotationDarkPaletteExtension`, while the hues of every standard (EDGY's facets, the C4 ladder) stay as drawn. Nothing stored changes, a colour typed by hand is painted as stored, and the SVG export always paints light. New exports: `NOTATION_NEUTRALS_DARK` (`@labre/affine-shared/consts`), `NotationTint`, `notationColor`, `NotationDarkPaletteExtension` and `CanvasRenderer.withColorScheme` / `getInkColorValue` (`@labre/affine-block-surface`). The chrome's last hard-coded light colours (data-view drag bars, colour picker caption, menu input focus ring, scrollbar thumb, `@` menu mask, auto-connect navigator, auto-complete arrows, keyboard toolbar pressed state) now go through theme tokens.
- 5d40ad2: `FrameTemplateService` gains an optional `showTemplates()`: with it, the notification that says a frame was saved as a template carries a « View » action (`com.labre.frame.toast.template-view`) that calls it, so the host can open the place where its templates are listed. A host without it gets the same notification as before, with no action.
- 5d40ad2: New host seam `PageDropExtension({ verdict, drop })`: a page dragged from the host's own chrome (a sidebar tree) into the editor. On every dragover the editor asks `verdict({ types, docId })`: a refused page draws no drop line and the browser shows its no-drop cursor (a read-only document always refuses); an accepted one draws the drop line. On the drop the host's `drop({ dataTransfer, docId })` decides what it means (Labre moves the page under the open one) and returns `{ pageId, undo?, redo? }`; the editor places an ordinary `affine:embed-linked-doc` card on the drop line, or centred on the drop point on the canvas, in one undo step that also calls the host's `undo` / `redo`. No stored format changes. Without the seam nothing changes.

### Patch Changes

- @labre/affine-model@0.54.0
- @labre/global@0.54.0
- @labre/std@0.54.0
- @labre/store@0.54.0

## 0.53.0

### Minor Changes

- 3d9e204: The thread-marks seam gains a run of text (ADR 0038, amendment of
  2026-10-15). `ThreadOpenRequest` and `ThreadMark` take an optional
  `range?: ThreadTextRange` (`{ start, end }`, two Yjs relative positions on the
  block's text, base64, opaque to the host; the type is also exported by
  `@labre/affine/host-panels`). "Discuss" on a text selection now hands the
  block the selection starts in (the first one when it covers several) with the
  selected `range`, and `excerpt` is the selected text. A mark that carries a
  `range` is highlighted over its words in the page view, follows every edit,
  and opens its discussion on click; a run whose text was deleted is not drawn
  and the block's mark stays. Nothing is written to the document. A host that
  ignores `range` compiles and behaves as before.

### Patch Changes

- @labre/affine-model@0.53.0
- @labre/global@0.53.0
- @labre/std@0.53.0
- @labre/store@0.53.0

## 0.52.0

### Minor Changes

- 2124f31: A "has a thread" seam, `ThreadMarksProvider`
  (`ThreadMarksExtension({ marks$, openThread } | null)`,
  `@labre/affine/shared/services`, also exported by `@labre/affine/host-panels`
  with its types and `threadExcerpt`). The host hands the editor a signal of
  `{ targetType: 'block' | 'element', targetId, count, unread }` for the mounted
  document; the editor draws a small mark (the comment icon and the count, in
  the accent colour when unread) beside each marked block in the page view and
  on the corner of each marked block or element on the canvas, and ignores an
  id it cannot find. Every block and canvas element toolbar, frameworks
  included, offers "Discuss" (`com.labre.thread.discuss`) when the row speaks for
  one target. A click on either calls
  `openThread({ docId, targetType, targetId, excerpt })`, the excerpt being the
  block's text or the element's label, at most 280 characters. Nothing is
  written to the document. Without the seam, no mark and no "Discuss". See
  `docs/integrate/04-host-seams.md` and ADR 0038.

  `isPainted`, the renderers' "is this element painted for this viewer"
  predicate, is now exported by `@labre/affine/blocks/surface`.

### Patch Changes

- @labre/affine-model@0.52.0
- @labre/global@0.52.0
- @labre/std@0.52.0
- @labre/store@0.52.0

## 0.51.0

### Minor Changes

- e043634: Images and files can come from the host's own asset library, through a new
  optional host seam, `AssetPickerProvider`
  (`AssetPickerExtension({ pick })`, `@labre/affine/shared/services`).
  `pick({ kind: 'image' | 'file', mode: 'insert' | 'replace', multiple?, docId })`
  resolves with `AssetRef[]` (`{ sourceId, name, type, size, width?, height? }`,
  blobs the host already stores) or `null` when the viewer cancels. With a host,
  the slash menu's Image, Attachment and PDF, the mobile keyboard toolbar's
  Image and Attachment, and the canvas's image and file buttons open it instead
  of the system file chooser, and the image toolbar gains "Replace" (page and
  canvas), which swaps the picture in place, keeping the displayed width and
  following the new ratio, in one undo step. Blocks reference the picked blob by
  its `sourceId`: the bytes are never sent again. Without a host nothing
  changes; pasting and dropping files never go through the seam.

  New exports: `addSiblingImageBlocksFromAssets`, `addImagesFromAssets`,
  `replaceImage`, `pickAndAddSiblingImageBlocks`, `pickAndAddImages`
  (`@labre/affine/blocks/image`); `addSiblingAttachmentBlocksFromAssets`,
  `addAttachmentsFromAssets`, `pickAndAddSiblingAttachmentBlocks`,
  `pickAndAddAttachments` (`@labre/affine/blocks/attachment`). New key:
  `com.labre.image.toolbar.replace`. No stored format changes.

- e043634: A frame can be saved as a template, through a new host seam,
  `FrameTemplateProvider` (`FrameTemplateExtension({ save, list, frameDeleted?, frameRestored? })`,
  `@labre/affine/shared/services`). With it, the toolbar of one selected frame
  offers "Save as template" (`com.labre.frame.toolbar.save-as-template`), which
  hands the host `{ docId, frameId, title, snapshot }`, a snapshot of the frame
  and everything it holds, and tells the viewer the outcome
  (`com.labre.frame.toast.template-saved`,
  `com.labre.frame.toast.template-save-failed`). The canvas Templates panel lists
  what `list()` returns under a last "Saved frames" tab
  (`com.labre.template.panel.category.saved-frames`, asked only when shown) and
  inserts it as a copy with fresh ids, in the active layer. `frameDeleted` is
  called when this viewer deletes a frame on a writable document, never for
  another peer's deletion, and `frameRestored` when an undo brings it back.
  An optional `frameInserted({ docId, templateId })` is called once a saved frame from that tab is on the canvas, so the host can link the images it references to that page. Without the seam, nothing of this appears. See `docs/integrate/04-host-seams.md`.

  Removed: `EdgelessTemplatePanel.templates.extend(...)` and
  `TemplateManager.extend`, a module-level registry shared by every editor of the
  page and never emptied. A host category goes through
  `TemplateCategoryExtension(category)` (`@labre/affine/gfx/template`), per
  editor; saved frames go through `FrameTemplateProvider`. The panel now keys its
  tiles by template rather than by name, so two templates with one name show as
  two tiles.

- e043634: Readers run on a server, with no DOM and no editor (ADR 0012, P3 as amended).

  - New editor-free subpaths: `@formicoidea/labre-core/interchange` (the interchange registry types, `InterchangeImportError`, `parseSvgSketch`, `sanitizeSvg`, `readXml` and its DOM-shaped view `XmlElement`) and `./interchange` in the bpmn, c4, uml and wardley framework bundles (their import capabilities and the exporters that need no editor). Together about 350 KiB minified; they load under plain Node ESM and Deno. Also `./model/headless` and `./shared/headless` in core, which they import.
  - The BPMN reader and the SVG sketch no longer use `DOMParser` or DOMPurify. BPMN reads in linear time (2 000 tasks: 235 ms under Node). A `DOCTYPE` is skipped and no entity it declares is expanded or fetched; a declared `&name;` stays those characters where a DOM used to refuse the file or expand it.
  - `sanitizeSvg` is an allow-list on the read tree and returns an `XmlElement` instead of a DOM `Element` (same members the readers used: `localName`, `namespaceURI`, `attributes`, `getAttribute`, `children`, `childNodes`, `textContent`, `parentElement`, `querySelector(All)` for compound selectors). It removes every `on*` attribute, every `javascript:`, `vbscript:` or `data:` value (an inline PNG, JPEG, GIF or WebP on `<image>` excepted), every `url()` that is not a `#ref`, `<use>`, `<foreignObject>`, `<script>` and the animation elements, and cuts what is nested past 256 levels. An id such as `links` is kept (no DOM, nothing to clobber).
  - `decodeDrawio` refuses a `<diagram>` that inflates past 20 MiB (`DRAWIO_MAX_INFLATED_BYTES`), reading the stream with a count instead of buffering it, and an import over the host's `FileSizeLimitProvider` limit is refused before the file is read.
  - Constants that lived beside element classes in `@labre/affine-model` moved to `consts.ts` files (UML frame, fragment, partition and region bands, the UML diagram kind, BPMN pool bands, shape text padding); every existing export path still exports them.
  - `xml-reader` moved from the UML package to the surface package; UML still exports the same names.
  - `scripts/build-bundles.mjs` (red zone, one conditional line): a framework bundle's `exports` gains `./interchange` when the package declares it.
  - New translation keys: `com.labre.interchange.import.too-large`, `com.labre.interchange.svg.too-deep`, `com.labre.uml.import.drawio.error.no-decompression`, `com.labre.uml.import.drawio.error.empty-diagram`, `com.labre.uml.import.drawio.error.bad-payload`, `com.labre.uml.import.drawio.error.too-large`.

### Patch Changes

- Updated dependencies [e043634]
- Updated dependencies [e043634]
  - @labre/affine-model@0.51.0
  - @labre/global@0.51.0
  - @labre/std@0.51.0
  - @labre/store@0.51.0

## 0.50.0

### Minor Changes

- f3582d9: A database view can colour its rows and cards by a condition on their properties (conditional colours, ADR 0036).

  - `ViewBasicDataType` gains `colorRules?: DatabaseViewColorRule[]` (`{ id, color, filter }`, new exported types `DatabaseViewColorRule` and `DatabaseViewColorRuleFilter`). Optional and never written until a gesture adds a rule: no migration, a 0.49 client ignores and keeps it. The first rule that matches a row wins; `filter` is a view filter's own group shape, `color` a colour of the select options' palette.
  - Every table row, board card, gallery card and list row paints its rule's colour as a light background, in core, whatever the flags or bundles. Only a palette colour is painted; an unknown one paints nothing.
  - The view settings gain "Conditional colors", the rule editor made of the view filter's editor and the options' colour picker; the full page's "This view" lists it as the `'view-menu'` command `database.view.color-rules`.
  - A view template keeps the rules. `remapView` rewrites them through the property mapping, removes a rule that reads an ignored property, and counts it in the new `RemapDropped.colorRules`, for an import dialog to say so.
  - `evalFilter(filter, row, undecided?)` gains an optional third argument (default `true`, the previous behaviour). `selectOptionColorActions` is the select options' colour picker as menu entries. Seven new keys under `com.labre.data-view.color-rules`.

### Patch Changes

- Updated dependencies [f3582d9]
  - @labre/affine-model@0.50.0
  - @labre/global@0.50.0
  - @labre/std@0.50.0
  - @labre/store@0.50.0

## 0.49.0

### Minor Changes

- 651ffab: Three database seams and option edits from the title band (ADR 0035 §9a to §9c, issues B9, B10, B12). `DatabaseOpenRowExtension({ open })` (`@labre/affine/blocks/database`) receives every row a view opens when the source's rows are documents, with the view's stored `openIn` as `mode` (`side` when absent) and `newTab` for a Ctrl/Cmd click; without it, rows open in the detail panel as before. The view options' "Properties" asks `PropertiesPanelExtension` with `scope: 'source'`, and the bundle's `affine-database-properties-panel` element draws the view's properties list for the host to mount where it wants; without the seam, the popover stays. `DataSourcePickerExtension({ list, createDatabase?, createSource? })` (`@labre/affine/shared/services`) adds a "Linked view of a database" slash entry that inserts a view of an existing source (`popDataSourcePicker` in `@labre/core-database/view`); registered without `createDatabase`, "Table View" and "Kanban View" leave the slash menu, with it they ask the host for a new database. `TitleBandService.setData?` and `TitleBandProperty.dataWritable?` let a select chip create and rename options. New keys: `com.labre.database.properties-panel.{title,show-all,hide-all,unavailable}`, `com.labre.database.picker.{title,new-source,new-database,empty}`, `com.labre.database.slash.linked-view` and `.linked-view.description`. Nothing is written on load.
- 651ffab: Database telemetry (ADR 0035 §12, B17), documented in the telemetry README's new "Databases" section with the boundary between the library's `Database*` events and the host's own `base.*`. New events, ids and closed vocabularies only, never a row id, a value, a title or a name: `DatabaseViewAdded { viewType, source: 'existing' | 'new' }` (the views bar's "+", once per gesture; "with a new source" reports `new` through `AddViewMenuContext.addView(type, source?)`, whose new parameter is optional), `DatabaseViewTypeChanged { fromViewType, toViewType }` (the Layout switch), `DatabaseGroupChanged { groupBy, propertyType? }` (every grouping menu, through `GroupTrait`), `DatabaseRowOpened { mode, newTab, rowKind }` (every preset's row open, gallery and list included, from the database block's `openDetailPanel` once B9's row-open request is built: the host's mode, `side` for the library's own peek or detail) and `DatabaseValuesLoadFailed { retryable }` (once per failure of a hosted source). Filters and sorts keep their historical `CreateDatabaseFilter` and `DatabaseSort*` series. `AddDatabaseView` is no longer emitted (replaced by `DatabaseViewAdded`); it and the never-emitted `CreateDatabaseView`, `ChangeDatabaseLayout` and `CreateDatabaseGroup` stay in `TelemetryEventMap`, deprecated. A host that forwards `track(event, props)` needs nothing; one that types an exhaustive `Record<keyof TelemetryEventMap, …>` adds the five keys. New in `@labre/data-view`: `DataViewEventTraceKey` (the tracer a database block gives its source), `traceViewEvent`. New in `@labre/affine-block-database`: `rowOpenedParams`.
- 651ffab: The full page of a database lists its view settings for a host's menu, and a view can be imported from another database (ADR 0035, amendment of 2026-10-14; labre PRD REQ-DB-2, DB-4, DB-10). **"This view":** `<affine-database-page>` registers six `'view-menu'` commands (`database.view.layout`, `.group`, `.open-in`, `.properties`, `.save-template`, `.import`), so `getViewActions(std, 'page')` lists them and `runViewAction` runs them, on the full page only; a setting opens the very menu of the view settings entry (`openSetting(key)` of the view's options button, `popViewSetting` in `@labre/data-view`), listed where the view offers it and never on a read-only page. New keys `com.labre.database.view-menu.{layout,group,save-template,import}` ("Layout", "Group", "Save as template", "Import a view…"); "Open pages in" and "Properties" reuse `com.labre.data-view.open-in` and `com.labre.database.properties-panel.title`. **Import and templates, through the picker:** `DataSourcePickerService` gains two optional verbs, `importView(request)` (the host picks a view and maps its properties, then calls `request.add({ view, properties, mapping })`, which copies it as a new view on the current view's source, one undo step) and `saveViewTemplate(template)` (the current view without its filters, sorts and manual orders). "+ view" adds "Import a view from another database" (`com.labre.database.add-view.import`) when the picker imports. `remapView`, `defaultMapping` and `viewTemplateData` (pure, `@labre/core-database`) preview the copy for the host's dialog. `DatabaseViewAdded.source` gains `import`. No stored field changes.

### Patch Changes

- Updated dependencies [651ffab]
  - @labre/affine-model@0.49.0
  - @labre/global@0.49.0
  - @labre/std@0.49.0
  - @labre/store@0.49.0

## 0.48.0

### Minor Changes

- 846e42c: The slash menu's "New Page" now creates its page through the host and leaves a card where it was typed. The page comes from `LinkedDocCreationProvider.createLinkedDoc(host, '')` when the host registers `LinkedDocCreationExtension` (the same seam as the edgeless "Create linked page"; the library writes a blank page into the unloaded store it returns), else from the workspace as before. The entry then inserts an `affine:embed-linked-doc` card right after the block it was typed in, replacing that line when the gesture left it empty: one undo step, nothing written on a read-only store, `BlockCreated` emitted for the card. Where the parent refuses a card (a callout, an edgeless text), it falls back on the inline mention it used to leave. The provider gains an optional `canCreateLinkedDoc(host)`: on `false` the slash entry is hidden (a host refusing creation on a page shared with a guest, for instance); absent means allowed, so existing providers keep their behaviour. A host that overrode `LinkedDocSlashMenuConfigIdentifier` only to get this can drop the override. New shared helper `writeDefaultDocBlocks(store, title?)` (`@labre/affine-shared/utils`) writes the blank page `createDefaultDoc` makes.
- 846e42c: The title band's "Not shown" row (English fallback now "Not shown on this page", was "Not shown in this document"; same key) is now drawn in both views, under the page title as well as in the note header on the canvas (ADR 0035 §9d, amended 2026-10-13; labre ADR-0045 §7). A host that drew its own row under the title in the page view drops it: the library draws it from the same `notShown# @labre/affine-shared. Each listed page gains a "Show here" button (`com.labre.title-band.show-here`) on a writable document: it inserts an `affine:embed-linked-doc`card of the page, at the end of the last note in the page view and at the centre of the visible canvas on the canvas (through the layer-stamping CRUD path, then selected), as one undo step, and emits`BlockCreated`. The library writes only that card; dropping the page from `notShown# @labre/affine-shared once it shows stays the host's reading of the document. A read-only document keeps the page links and gets no button.

### Patch Changes

- @labre/affine-model@0.48.0
- @labre/global@0.48.0
- @labre/std@0.48.0
- @labre/store@0.48.0

## 0.47.1

### Patch Changes

- d796aed: The English fallbacks call the Labre page a page: every `com.labre.*` wording that said "doc" or "document" for the page being edited now says "page" ("Copy page link", "Linked page created", "Insert into Page", "Switch to page mode…", the note display modes, the linked-page embeds and slash items, the import descriptions…). No key, command id or stored value changed; a host that ships its own English catalogue should take the new values (75 keys; `getTranslationKeyManifest()` returns the new values). "Document" stays where it names an imported file (a BPMN, XMI or PlantUML source, a file being imported) and in "Google Docs". The slash items "New Doc" and "Linked Doc" are now named "New Page" and "Linked Page", which is also the `control` their `SelectSlashMenuItem` telemetry reports.
  - @labre/affine-model@0.47.1
  - @labre/global@0.47.1
  - @labre/std@0.47.1
  - @labre/store@0.47.1

## 0.47.0

### Minor Changes

- 9318a00: A band of property chips under the page title and at the head of the page note on the canvas, fed by the host (ADR 0035 §9d and §11). New seam `TitleBandExtension(service)` / `TitleBandProvider` in `@labre/affine/shared/services`: `sheet$(docId)` returns the page's visible properties as data-view types and cell values (`loading`, `ready`, `missing`, `error`), `set(docId, propertyId, value)` hands every edit back (the chip shows pending until it settles, the band never applies a value), and the optional `add`, `collapsed# @labre/affine-shared / `setCollapsed`and`notShown# @labre/affine-shared draw the "+", remember the collapse and, on the canvas only, a "Not shown in this document" row of page links. An empty visible property draws an empty chip that can still be clicked. On the canvas the band lives inside the note, so it follows the zoom. Without the seam nothing is drawn and nothing changes: no value lives in the document.

  New seam `PropertiesPanelExtension({ open, close } | null)` / `PropertiesPanelProvider`: the band's panel button sends `open({ scope: 'page', docId })`; absent or `null`, there is no button. The request type also declares `scope: 'source'` for the database chrome to come.

  `@labre/affine/host-panels` gains `formatPropertyValue(property, locale?)` and `isPropertyValueEmpty(property)`, so a host's panel reads values as the chips do, and re-exports the sheet and request types.

  The page title reads its family from `--labre-doc-title-font-family`, falling back to the body family: a host sets the title's face (Cabinet Grotesk in the Labre app) without touching the headings.

  `@labre/data-view/property-pure-presets` exports the number preset's `formatNumber`, `NumberFormat` and `NumberFormatSchema`. New keys `com.labre.title-band.*` (add, clear, collapse, empty, expand with `{{count}}`, label, loading, not-shown, open-panel).

### Patch Changes

- Updated dependencies [9318a00]
  - @labre/std@0.47.0
  - @labre/affine-model@0.47.0
  - @labre/global@0.47.0
  - @labre/store@0.47.0

## 0.46.2

### Patch Changes

- cc86d33: Links only open `http:`, `https:` and `mailto:` addresses (and scheme-less ones such as `example.com`, read as https). A link stored with any other scheme (`javascript:`, `data:`, `vbscript:`, `file:`, also when spelled with mixed case, spaces or control characters) still shows its text but renders no href and opens nothing: the inline link, its hover preview, the bookmark and the GitHub, YouTube, Loom and Figma embed cards, footnote URL references, the database link cell and the canvas element link button. The Markdown import drops the link mark of such a link and keeps its text. Nothing stored is rewritten. New export `isSafeLinkUrl(url)` in `@labre/affine-shared/utils`, the predicate every one of these sites calls.
  - @labre/affine-model@0.46.2
  - @labre/global@0.46.2
  - @labre/std@0.46.2
  - @labre/store@0.46.2

## 0.46.1

### Patch Changes

- @labre/affine-model@0.46.1
- @labre/global@0.46.1
- @labre/std@0.46.1
- @labre/store@0.46.1

## 0.46.0

### Minor Changes

- f076627: One drag-to-reorder for the side panels (ADR 0034). New `createPanelReorderDrag` and `panelReorderGap` in `@labre/affine-shared/utils`: the gesture the frame panel and the selection pane now both run on.

  - The frame panel's drag runs on the controller the selection pane uses: pointer events, the 5px threshold, the drop line now drawn under the last card for a drop at the end (it was drawn at the top of the list), a read-only document offers no drag, and `pointercancel` or Escape cancel the drag without writing anything.
  - The selection pane moves the whole selection when the pressed row is selected, provided the rows share one stack (otherwise every drop is refused with a `not-allowed` cursor); its ghost counts the moved rows. Escape now CANCELS a drag (ghost and line disappear, the release writes nothing) instead of waiting for the release.
  - `canvas.element.reorder` accepts `ids` beside `id` (`{ ids, above }` moves several models of one stack as a block, in their relative order); new `reorderPaneElements` action in `@labre/affine-block-surface`. `{ id, above }` is unchanged.
  - `FramePanelBody.domHost` is removed: nothing read it since the drag moved to the controller.

### Patch Changes

- @labre/affine-model@0.46.0
- @labre/global@0.46.0
- @labre/std@0.46.0
- @labre/store@0.46.0

## 0.45.1

### Patch Changes

- ffe75a2: A callout selected with its drag handle now opens a block toolbar (#468),
  centred above it like the paragraph and code block rows. As on those rows,
  "Turn into" appears only once the callout holds some text.
  Its "Turn into" offers the text kinds — text, headings, lists, code block,
  quote — and unwraps the callout: its children take its place, converted to
  the chosen kind (merged into one code block for "Code block"), their own
  children kept; the emoji goes with the callout. One undo step restores it,
  and an entry whose conversion could not complete is not offered. The "⋮"
  menu adds copy, duplicate and delete, each taking the callout with its
  content, and the comment button appears when the
  host provides comments.

  No new translation key: the row reuses `com.labre.root.toolbar.turn-into`
  ("Turn into") and `com.labre.root.toolbar.conversions` ("Conversions"), now
  shared chrome wordings (`TOOLBAR_TURN_INTO`, `TOOLBAR_CONVERSIONS_ARIA` in
  `@labre/affine-shared/services`); the root block's `ROOT_TOOLBAR_*` names for
  them remain as aliases.

  - @labre/affine-model@0.45.1
  - @labre/global@0.45.1
  - @labre/std@0.45.1
  - @labre/store@0.45.1

## 0.45.0

### Minor Changes

- aab35cf: Callout now appears by default in the slash menu and in "Turn into": both entries follow the `callout` key of `OPTIONAL_BLOCKS` alone, so `{ callout: false }` removes them. `FeatureFlagService`'s `enable_callout` is deprecated and ignored; a host that set it to `true` to show Callout can drop it, and setting it to `false` no longer hides Callout — use `{ callout: false }`.

### Patch Changes

- bfce95b: The core bundle no longer installs a test runner: `vitest` leaves its
  dependencies, and the `vitest` helpers it used to carry as unreachable files
  are gone. It also no longer ships `getAttachmentFileIconRC` in
  `components/icons`, a React helper that loaded `react/jsx-runtime` although
  the bundle never declared `react`; `getAttachmentFileIcon` (Lit) is the icon
  lookup to use. No other API change.
- 77998d4: Duplicated helpers now have a single copy, with no host-visible change in
  behaviour. `wardleySafeFilename`, `c4SafeFilename`, `bpmnSafeFilename` and
  `umlSafeFilename` keep their names and signatures and call the shared
  `safeFilename`, and a parity table holds every exported file name to it. The
  Wardley SVG recognisers start their answer from one builder. The rule that a
  group's outermost group carries its layer (ADR 0031 §5) is exported once from
  `@labre/std/gfx` as `layerCarrierOf`. The selection pane draws its "hide for
  everyone" entry, row name and eye toggle from one helper each. A parity test
  now holds the paste's z-order to the canvas comparator.
- Updated dependencies [77998d4]
  - @labre/std@0.45.0
  - @labre/affine-model@0.45.0
  - @labre/global@0.45.0
  - @labre/store@0.45.0

## 0.44.0

### Minor Changes

- a7c4643: BPMN symbols now carry their name where it can be read. Events, gateways, data
  objects and data stores are drawn with their name as a separate text centred
  under the symbol, grouped with it — as BPMN draws them — instead of squeezed
  inside a 56-unit ring or a 72-unit diamond; a new one is seeded with the name of
  its type ("Start event", "Exclusive gateway"…), under the new keys
  `com.labre.bpmn.seed.<kind>` for hosts to translate. Double-click the text to
  rename it; morphing the group changes the symbol and keeps a name you typed.
  Activities (task, user task, service task, sub-process, call activity) are
  drawn 1.5× larger, 180×108, so their inscribed name fits at 18 units. BPMN
  nodes also get the shape toolbar. `.bpmn` import and export read and write the
  grouped name; documents drawn before this change are not migrated and keep
  painting, editing and exporting their inner text.

  New framework rule R38 (ADR 0029): a label is inscribed only when "Hello World"
  at 18 units fits the symbol at its creation size, otherwise it gravitates.
  `fitsInscribedLabel` in `@labre/affine-shared/utils` is the fit test.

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
  `registerLayers` / `hiddenLayerIds# @labre/affine-shared, and `GfxController.hiddenForEveryone`gains`layerIds# @labre/affine-shared: a model whose effective layer is hidden is not painted,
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
- 2f4df91: Canvas text can be underlined and overlined (ADR 0030). A canvas text, a
  shape's text and a connector's labels gain one optional stored field,
  `textDecoration` (`TextDecoration`: `none`, `underline`, `overline`,
  `underline overline` — an append-only CSS token list, read token by token so a
  future token is skipped rather than the whole value), absent until the author
  sets it: documents drawn before this change store and paint exactly as they
  did, and nothing is migrated. The text toolbar of a canvas text, a shape and a
  connector gains two toggles, Underline and Overline, each one undo step; the
  line is painted under the measured words by the three canvas renderers (so the
  SVG export carries it) and shown as CSS by the overlay editors and the
  connector DOM renderer. A decoration is not remembered as the last-used text
  style. New key for hosts to translate: `com.labre.text-format.overline`
  ("Overline"); the underline toggle reuses `com.labre.text-format.underline`.
- e677a3b: Rich text gains overline (ADR 0030 §5), declared and painted the way
  underline is: a new `overline` inline attribute (`OverlineInlineSpecExtension`,
  `toggleOverline`), an Overline button in the format bar beside Underline (and
  the slash menu's style items, which list the same formats), composed into the
  run's `text-decoration`. No default keyboard chord: a host binds one through
  the shortcuts pane. HTML export writes `text-decoration: overline` and HTML
  import reads it back; Markdown cannot say it and drops it, keeping the words.
  The attribute is affine-level only — the store's base text attributes are
  unchanged — so an older client keeps the attribute in the document and paints
  the run without the line. It reuses the key `com.labre.text-format.overline`
  ("Overline").
- 4d12815: A selection pane for the canvas (ADR 0031, stage 2). A new button in the edgeless
  toolbar, and the `canvas.selectionPane.toggle` command in the palette, open a side
  panel listing every element by stacking order, top first: groups and mind maps are
  collapsible rows, a click selects on the canvas (shift / ctrl / cmd adds), a hover
  highlights, the padlock locks that row alone (never grouping a multi-selection),
  a double-click renames a group, a drag moves a row in the stack (one undo step),
  and the list can be filtered by frame. A read-only document is
  listed and refuses every write.

  New seam `SelectionPaneExtension({ open, close })` / `SelectionPaneProvider`,
  shaped like the artefact catalogue's: `null` removes the pane and its button. The
  headless tree is `selectionPaneTree(std)` (ids only, z-order, top first) and the
  actions are core commands a host pane runs through `runCommand`:
  `canvas.element.reorder`, `canvas.element.lock`, `canvas.element.unlock`,
  `canvas.group.rename`. New telemetry event `SelectionPaneOpened` (`source`). New
  i18n keys under `com.labre.selection-pane.*` and `com.labre.command.canvas.*`.
  Nothing new is written to documents.

### Patch Changes

- 871e571: PNG/PDF export and "copy as image" no longer fail under a theme written in
  `oklch()` (or any colour html2canvas cannot parse, including the library's own
  `color-mix()`): the rasterised clone's computed colours, the page background and
  the `backgroundColor` option are converted to `rgb()` / `rgba()` first. New
  `normalizeCanvasExportColors` and `toLegacyColors` in `@labre/affine-shared/utils`.
- 5918f84: A block conversion the schema rejects no longer deletes the source block:
  `transformModel` returns `null` and leaves the block in place when the new
  block was not created, and `mergeToCodeModel` adds the code block before it
  deletes the paragraphs, keeping them all when the parent refuses a code block.
  "Turn into → Code block" on a paragraph inside a callout used to wipe the text
  and create nothing; it now does nothing.
- dc738fa: Building the library from source in a CRLF checkout no longer fails with
  thousands of TS1005 errors in the generated `editor-setting-service.d.ts`: the
  comment on the `edgelessShowGrid` editor setting is now a line comment, which
  TypeScript's declaration emit cannot splice into an unrelated type. The
  setting and its behaviour are unchanged.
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
- dfc4baa: The selection pane (unreleased) now looks and drags like the frame panel. Its
  header is the frame panel's header — a 36px row, a secondary-text title and
  20px icon buttons for new layer, filter and close — read from the new shared
  `panelHeaderStyles` in `@labre/affine-shared/styles`, which the frame panel
  uses too (its title colour now follows the theme's secondary-text token in
  dark mode as well). A drag starts at 5px on either axis (the frame panel's
  threshold, now `PANEL_DRAG_THRESHOLD_PX`), selects the row it picks up, shows
  the row at its own width under the pointer, shows its cursor over the whole
  editor and keeps Escape from closing the pane until the row is released.
- Updated dependencies [e13b46e]
- Updated dependencies [68242dc]
- Updated dependencies [11a7710]
- Updated dependencies [11a7710]
- Updated dependencies [4d12815]
- Updated dependencies [2f4df91]
- Updated dependencies [900dade]
- Updated dependencies [8ce6769]
- Updated dependencies [2908a50]
  - @labre/std@0.44.0
  - @labre/affine-model@0.44.0
  - @labre/global@0.44.0
  - @labre/store@0.44.0

## 0.43.1

### Patch Changes

- 2602909: The canvas font-family picker now offers the families the host configured
  through `FontConfigExtension`, not every family the library knows: a host that
  drops a family from its font list drops it from the picker too. A text stored
  in a family the host no longer ships keeps it — it paints with the fallback and
  the picker shows its name greyed and marked unavailable
  (`com.labre.edgeless-toolbar.font-family-unavailable`, "{{name}} (unavailable)")
  — and nothing in the document is rewritten. With no font list registered, the
  picker lists every family, as before.

  Plus Jakarta Sans (SIL OFL 1.1) replaces Satoshi in the default font lists:
  light, regular, semibold and bold, upright and italic, from the public
  `fonts.cdnfonts.com` mirror in `CommunityCanvasTextFonts`. Satoshi leaves both
  `CommunityCanvasTextFonts` and `AffineCanvasTextFonts`, whose licence forbids
  offering it as a selectable font in a SaaS or design tool; the
  `FontFamily.Satoshi` value stays valid, so documents that use it still load and
  render.

- Updated dependencies [2602909]
  - @labre/affine-model@0.43.1
  - @labre/global@0.43.1
  - @labre/std@0.43.1
  - @labre/store@0.43.1

## 0.43.0

### Patch Changes

- da68dbb: Copy a link to the current document with Ctrl/Cmd+Alt+L, anchored on the selected blocks or canvas elements, ready to be pasted into a text as a reference — available wherever the host registers `GenerateDocUrlExtension`.
- f1a4af7: Twenty-six strings a French host still read in English now go through the
  translation seam: the colour picker's Heavy row, the slash menu's List and
  Style headers, the five "Other" template tiles, the embed error card's
  sentence, the SVG import's three refusals, the two "Untitled" linked-doc
  titles, and the accessible name of every toolbar menu (which used to read
  "changer le type de forme-menu"). New keys, English fallbacks letter for
  letter what shipped — a host with no catalogue sees no change.

  New keys: `com.labre.palette-name.heavy-{red,orange,yellow,green,blue,purple,magenta}`,
  `com.labre.slash-menu.group.list`,
  `com.labre.template.name.{swot,kanban-board,business-model-canvas,fishbone,gantt-chart}`,
  `com.labre.embed.iframe.error.{no-embed-data,invalid-url,message}`,
  `com.labre.interchange.svg.error.{malformed-xml,not-svg,sanitized-away}`,
  `com.labre.interchange.import.default-name`, `com.labre.menu-aria.style`,
  `com.labre.text-toolbar.alignment-menu`,
  `com.labre.shape.toolbar.switch-type-menu`,
  `com.labre.mindmap.toolbar.layout-menu`,
  `com.labre.connector.toolbar.{start-point-style,end-point-style,shape}-menu`,
  `com.labre.bpmn.import.error.missing-namespace`.

  - @labre/affine-model@0.43.0
  - @labre/global@0.43.0
  - @labre/std@0.43.0
  - @labre/store@0.43.0

## 0.42.0

### Minor Changes

- 0dcd69b: Every framework board offers Export SVG in its contextual toolbar (⋮): the selected board and everything drawn on it, rendered as vector SVG through svgcanvas.
- 2f5c621: Canvas text offers Bold (700) and Bold Italic for every font family that ships them.
- 911d143: feat(edgeless): a connector carries two END labels beside its centre one — a multiplicity, a role name, a qualifier — each anchored beside the endpoint it belongs to and following that endpoint alone when a node moves. Four optional fields (`sourceLabel`, `sourceLabelXYWH`, `targetLabel`, `targetLabelXYWH`) are absent by default, so a connector that has none serialises exactly as before and an older build opens the document unchanged. Double-click near an endpoint to open that end's label; the connector toolbar gains "Source label" and "Target label". Canvas and DOM renderers paint the three boxes and clip the stroke around each. See `docs/adr/0020-connector-end-labels.md`.
- 911d143: UML 2.5.1 phase 3, sequence diagrams: the `sd` frame and the interaction it holds — lifelines with a named head and a dashed spine, execution bars, destruction marks, combined fragments whose operands are bands you add like a lane (alt, opt, loop, par, break, critical and the rest), and the `ref` interaction use. Five kinds of message (synchronous, asynchronous, reply, create, delete) draw §17.4.4's arrowheads and carry a parsed `name(args) : return` label; a sheet reads top to bottom, so the vertical order of the messages is the order of the conversation. Four rules, their readings, morphs, templates, toolbar and legend rows. PlantUML and XMI now **read** sequence diagrams as well as writing them — a `.puml` or a Papyrus `.xmi` opens as a drawn diagram, and a file this pack wrote comes back byte for byte — and draw.io recognises lifelines, destructions, fragments and messages best effort. Scope and exclusions in ADR 0022.

### Patch Changes

- 48213e7: Raise the floor of the shipped `dompurify` to `^3.4.13`, the smallest version
  clear of its five open advisories (up to GHSA-55q2-fjhq-7xh7, an XSS through a
  detached subtree). No behaviour change in a browser.
- 512ab39: The editor reports `DocumentDamaged` on the telemetry bus when a document opens with elements that have no geometry, so the host can count damaged documents.
- 7437481: An embedded iframe is sandboxed: a known provider gets `allow-same-origin allow-scripts allow-forms allow-presentation` and may widen it through its `sandbox` option, while an arbitrary url only gets `allow-scripts`. A stored url that is not http(s) shows the error card instead of reaching the iframe `src`, and opening the original link no longer hands the opener to the target page.
- 2e179bb: Colour pickers on the canvas page through the palettes of the active frameworks: the editor palette is always the first page, and the picker opens on the palette of the framework the selected element belongs to — its own role, else the ends of a connector, else the smallest framework board it sits on. A connector between two Wardley components, a label beside them or a frame drawn round the map can now be tinted with the framework's own hues instead of a hex typed from memory. Offering a palette is tooling: a framework switched off simply loses its page, and every colour already stored stays exactly as it was drawn.
- f6ece47: The automatic legend becomes a platform: a command can subscribe the legend row its artefact deserves (`CommandDescriptor.legend`) and a board command the box that holds them (`legendBox`), and the surface block derives the whole legend from them — rows in command order, sub-titles from each row's own section or from the command's catalogue category, one row per role. One shared toolbar button and one telemetry emitter replace the seven copies, with the wire values unchanged. Nothing visible moves yet: every framework still draws its legend from its own table, re-exported from `@labre/affine-gfx-ddd-shared` while they migrate.
- e2f6ca5: A colour picker's palette name now reads as the panel's title, on the same left edge as its labels and its swatches, and clicking it swaps the swatches for a list of every palette — each row showing its own colours, one click to any of them. Paging (by the list or by a wheel anywhere over the picker) slides the swatches in from the side the palette came from, with a spring settle that stops under `prefers-reduced-motion`, and the panel keeps its width throughout.
- 5a8ec30: Tab, Shift-Tab and Enter pressed on a native control such as the collapse button act on that control, in every block keymap and not only in the root fallback.
- 549056e: A readonly peer no longer refetches and rewrites a bookmark or embed card when another peer changes its URL.
- Updated dependencies [87ef822]
- Updated dependencies [f294deb]
- Updated dependencies [911d143]
- Updated dependencies [4899136]
- Updated dependencies [911d143]
- Updated dependencies [48213e7]
- Updated dependencies [512ab39]
- Updated dependencies [2e179bb]
- Updated dependencies [911d143]
- Updated dependencies [4f5faa3]
- Updated dependencies [f3f412a]
- Updated dependencies [f6ece47]
- Updated dependencies [d1851b1]
- Updated dependencies [2bb7318]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [55d9f13]
  - @labre/std@0.42.0
  - @labre/affine-model@0.42.0
  - @labre/store@0.42.0
  - @labre/global@0.42.0

## 0.41.0

### Minor Changes

- 6cfe313: feat(blocks): the translation seam takes interpolation parameters and the host's locale. `TranslationService.t(key, params?)` and `translateKey(std, key, fallback, params?)` carry the values of a sentence with holes in it; fallbacks use i18next placeholders (`{{name}}`), and the library fills them itself when the host has no entry. `hostLocale(std)` gives the host's full language tag for `Intl` formatting. Each package now declares its own wordings, which the key manifest collects. The slash menu resolves `nameWording`, `descriptionWording`, `captionWording` and its group headers against the host's catalogue, and search matches both the translated and the English name. Templates rebuild the text they write into the document in the inserting editor's language (`Template.localize`). With no `TranslationProvider` registered, nothing changes on screen. A host adapter should forward `params`: `t: (key, params) => i18n.exists(key, params) ? i18n.t(key, params) : undefined`.
- 5776733: feat(blocks): route bypassed i18n keys through the seam instead of raw literals. The DDD/EDGY/C4 auto-legends (`createAutoLegend`) now resolve every row's label and a section's own title through the role/preset key it always carried, wherever a host registers a catalogue — the Context Map "Relationships" row, the Core Domain "Sub-domains" row, the Event Storming "Stickies" row and EDGY's facet section titles (three new keys, `com.labre.edgy.legend.facet.*`) all reached this by accident before. The templates panel resolves a command-derived template's tile tooltip through the command's own `labelKey` (`resolveTemplateName`), a category's tab label through its own key (`com.labre.framework.<id>`, new `TemplateCategory.nameKey`), the "Add" hover caption through a new `com.labre.template.panel.add` key, and search now matches a translated name as well as the English one. The connector's "Reverse direction" tooltip and the edgeless embed toolbar's "Card view" / "Embed view" switcher now resolve through the same keys their page-mode counterparts already used, instead of restating the words. `UniverseTagDefs` (`TagDef` / `TagValueDef`) gains an optional `labelKey` beside `label` — backward compatible, a host pack needs no change — and the library's own Wardley-natures / Porter-competition pack uses it; every renderer of a tag label (the "Qualify" toolbar, the reading panel) resolves it. New manifest source `'tag'`. None of this changes what a catalogue-less playground shows: every fallback is the exact English text already on screen.
- 4ed9484: feat(blocks): dates and numbers cross the i18n seam through `Intl`, not a hard-coded English table. `formatLocale(std)` (`hostLocale(std) ?? 'en-US'`) joins `hostLocale` as the one locale every `Intl.*Format` call resolves against. The "@" link-to-doc menu's overflow count ("1,234 more docs") now formats through `Intl.NumberFormat(formatLocale(std))` instead of string concatenation, so a host's locale gets its own thousands separator. The outline (plan) panel's five block-preview placeholders (Bookmark / Code Block / Database / Image / Attachment — shown when a block has nothing else to preview) were misfiled into the same audit lot as date/number formatting although they are plain words; they now carry their own keys (`com.labre.outline.placeholder.*`) and cross the translation seam like the rest of the editor's chrome. With no catalogue registered every surface reads exactly as it did before.
- 6271b11: feat(blocks): the DDD frameworks' automatic legends, the surface/root editor chrome, the generic gfx tools (brush, connector, pointer, group, link, template) and a handful of shared services now resolve their strings through the translation seam instead of a baked-in English literal.

  Every DDD auto-legend's box title ("Legend") joins the shared `com.labre.board.legend.title` wording, and each framework's section titles (Context Map's "Boundaries"/"Relationships", Core Domain's "Sub-domains"/"Team interaction modes"/"Movement", Event Storming's "Stickies"/"Flow") get their own seed key via `AutoLegendSectionSpec.titleKey`. The Context Map relationship rows drop their pre-built `"PS — Partnership"` string in favor of `labelPrefix` + the role's own translated `labelKey`, resolved at legend-build time. The Aggregate Design Canvas template tab now carries a `TemplateCategory.nameKey` instead of a literal name.

  The edgeless block toolbar (turn-into menu, alignment menu, misc actions, the "More" submenu, zoom-to-selection and mindmap Tab/Enter shortcuts), the SVG importer's eighteen best-effort remarks (one key per sentence shape, `{{name}}`/`{{unit}}`/`{{kind}}` interpolated), the brush/eraser/pen tooltips, the connector toolbar (modes, styles, add-text) and quick-tool, the pointer hand/select tooltips, the group toolbar and its "Group {{n}}" seed, the link undo button, and the templates panel's search placeholder are all translated the same way — `translateKey(std, ...WORDING)` for chrome rendered with `std` in hand, a sibling `…Wording` field for static toolbar-action configs.

  Three importers (markdown, mix-text, plain-text `toDocSnapshot`) resolve their "Untitled" seed through a new shared `resolveWording(provider, wording)` helper (`@labre/affine-shared/adapters`, also now backing `ClipboardAdapter`'s size-limit toasts), since these transformers carry a `ServiceProvider` but no `std`. The doc-display-meta service's "Untitled"/"Deleted doc" fallbacks, the PNG export's untitled-doc filename, the comment toolbar button and the generic notification's "Undo" action follow the same pattern.

  `@labre/std`'s "Block Version Mismatched" card resolves its four wordings through a `TranslationProvider` looked up by NAME (`createIdentifier('AffineTranslationService')`) rather than by importing `@labre/affine-shared` — the dependency between the two packages runs the other way — proven by a new unit test that registers a fake provider under the same name from an independently-constructed identifier.

  With no host catalogue registered, every one of these surfaces renders exactly the English text it always has.

  Left as-is, and why: `MindmapElementModel.addNode`'s "New node" default is a model default (red zone) — the Tab/Enter call sites in `blocks/root` now pass the text explicitly instead, using a seed key declared in `blocks/root`'s own table since the mindmap framework's table does not carry it yet. `bracket-pairs.ts`'s pair names and the code-block language ids are internal matching keys, never displayed. The native `showOpenFilePicker` filter descriptions (`filesys.ts`) have no reasonable seam to a host catalogue from a plain module constant. `open-doc-config.ts`'s item labels are dead code today (only `.isAllowed` is read). The `senior-tool.ts` "Pen"/"Template" names are core tools with no framework descriptor, by the same design already documented for every other core tool.

  Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>

- 924f7d6: feat(blocks): the text blocks' and the slash menu's AFFiNE chrome resolves through the translation seam instead of raw English literals. The note block's edgeless surface — the style panel (fill color / shadow / border / corner-radius section titles, the custom-color tab, the "Note Style" button), the shadow/border/display-mode dropdowns, the surface toolbar's slicer/size/display-in-page buttons and their four notifications ("Note displayed in Page Mode", "Content removed/added…", "View in Toc") — now carries `translateKey`/`labelWording`/`tooltipWording` pairs everywhere `std` reaches or the toolbar's own static-config seam applies. The note's slash-menu tooltip captions, its conversion/format item names (`nameWording`, reusing the shared block-type words below), and the "Other Headings" submenu follow the same pattern; the move-up/move-down hotkey config's internal label now reads the shared wording's own fallback instead of restating it, so it can never drift from what the slash menu's own "Actions" group says. The paragraph block's placeholders (the empty-paragraph "Type '/' for commands" and the six heading-level placeholders) resolve through a lookup table a host's custom `getPlaceholder` is free to ignore. `gfx/note`'s "add note" senior tool, its quick-tool row (Image/File/Link, and every block kind offered), and its own shadow/display-mode panels are keyed too — distinct from `blocks/note`'s wording where the two surfaces say different words (e.g. "In Both" vs "Both"), including the pre-existing "Floation shadow" typo, kept letter-for-letter apart from `blocks/note`'s "Floating shadow". The code block's toolbar (copy/caption/comment/duplicate/delete/more, wrap/line-number toggles, the language search placeholder, the "Plain Text" fallback and the copy-failure toast) and the latex block's two slash-menu items (name/description/tooltip intro) and its empty/error placeholders are keyed; language names themselves stay English (proper names). The callout block's single slash-menu item is keyed. Block-type words used in more than one of these packages (Text, Heading 1-6, Code Block, Quote, Divider, Bulleted/Numbered/To-do List) and the note shadow options shared between `blocks/note` and `gfx/note` now live once in `@labre/affine-shared`'s `chrome.ts`. With no catalogue registered every surface reads exactly as it did before this change, letter for letter.
- 5744cfd: feat(blocks): the AFFiNE chrome of media, documents, embeds and frames now resolves through the translation seam instead of raw English literals. Attachment's and image's slash-menu items, toolbars (Replace, Turn into card view, Download/Upload toasts with the file name or a formatted size) and error messages; bookmark's, embed-doc's and embed's slash-menu items, card-style switchers, "Open doc"/"Open this doc" toolbars, iframe error/idle/invalid-URL/link-popup cards and the HTML embed's empty state; surface-ref's slash-menu items (mind map, frame, group, including the live "Frame: {{title}}"/"Group: {{title}}" list entries, previously built by string concatenation) and its per-kind placeholder cards (deleted / cannot-display, one full sentence per reference kind); frame's dense-menu, surface toolbar, presentation mode (previous/next, fullscreen, frame order, reached-first/last) and the frame panel's header and settings menu — all now carry keys, resolved via `translateKey`/`labelWording`/`tooltipWording`/`nameWording`/`descriptionWording`/`captionWording`. Words shared across two or more of these packages (Caption, Download, Reload, Rename, Frame, Settings, Loading…, Untitled, the four card-style labels…) moved to `@labre/affine-shared/services`'s `chrome.ts` as single shared keys rather than being restated per package. Every non-framework package touched gained its own `./translations` export subpath, imported by `packages/affine/all/src/translations.ts`. With no catalogue registered every surface reads exactly as it did before — no visible change for a host that has not wired a `TranslationService`.

  Left untouched, and why: the surface-ref preview-tooltip illustrations (`configs/tooltips.ts`) keep their English figures per an earlier PO decision; displayed domains/URLs are unchanged per PO decision; the three linked-doc export adapters' (`embed-doc/src/embed-linked-doc-block/adapters/{html,markdown,plain-text}.ts`) own "untitled" fallback stays a plain literal — per the L2b lot's precedent, the paste/import pipeline's `Transformer` carries an optional `provider` never wired to the editor's `TranslationProvider` by any existing caller, so resolving a key there would be dead code rather than a real translation path; the `embed-youtube-block`, `embed-loom-block`, `embed-figma-block` and `embed-github-block` directories are out of scope (postponed embeds).

  Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>

- feca957: feat(blocks): the shared component library, rich text and the inline nodes (link, reference, mention, latex, the text-format bar, the footnote popup) resolve their chrome, placeholders, aria-labels, toasts, tooltips, dropdown labels, empty states, through the translation seam (translateKey, ADR 0016) instead of hard-coded English. Most of these components have no std of their own; where one now renders inside the editor's DOM it consumes stdContext (the same seam block-caption.ts already used), so with no provider registered every surface reads exactly as it did before.

  ResourceController.blob()'s "Image not found" / "Failed to retrieve Image" pair becomes one key per kind times message (Blob, File, Image, six keys total): the kind set is closed and the seam has no grammar to recompose a sentence from a noun, so each whole sentence gets its own key rather than a parameterised hole. The highlight menu's and icon picker's shared colour names, the icon picker's eight emoji-mart group names, and the Confirm/Cancel/Save/Reset verbs shared by the two embed-card modals and the reference popup, are each declared once and reused rather than re-minted per caller.

  rich-text/src/conversion.ts's text-block primitive names and descriptions (Text, Heading 1 through Heading 6, Bulleted List, Numbered List, To-do List, Code Block, Quote, Divider, the one list the slash menu and the format bar's Turn into menu both read) move to a new Block types section of chrome.ts's shared CHROME_WORDINGS, so the text-block packages (blocks/note, blocks/paragraph, blocks/list, widgets/slash-menu) can point at the same keys instead of minting their own. The LaTeX equation's empty/error placeholders and the untitled-document fallback are declared there too, for the same reason.

  Left untouched, with the reason: the date-picker (components/src/date-picker) is rendered only by the postponed data-view/database/table surfaces; the "A / C" and "e / t" notation letters, SeniorTool.name, and the resize-handle aria-labels are PO decisions out of scope for every lot.

  Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>

- 1dac32d: feat(blocks): translate the edgeless toolbar, canvas tools and generic widgets at the seam. The edgeless toolbar (font weight/style, style toggles, tool tooltips, zoom bar), the mindmap and shape frameworks (senior/quick tools, style and layout menus, shape names, templates category tab), the text toolbar, the outline panel and its floating mini-viewer, the adapter/debug panel, the document title placeholder, the drag-and-drop preview, the auto-connect index badges, the "+" auto-complete panel and floating link button, the "⋮" overflow menu, and the "@" linked-doc menu (including its import dialog and the remote-cursor fallback name) now resolve through `translateKey`/`ChromeWording` instead of hardcoded English. A new `com.labre.mindmap.seed.new-node` seed replaces the mindmap model's own "New node" default at every call site in these packages. With no `TranslationProvider` registered every surface reads exactly as before, letter for letter.
- 223b280: feat(blocks): close three shared translation seams the earlier i18n lots flagged as missing, then translate every string that was waiting on them. `Template.nameKey` gives a hand-composed template (a worked scene, an example map) a tile name of its own -- `resolveTemplateName` checks it before the `commandId`-derived path -- and every BPMN, Wardley, EDGY, Cynefin, Estuarine and mind-map hand-authored card now carries one. `AutoLegendSpec.titleKey` (already resolved by `createAutoLegend`) is now set for EDGY and C4's own "Legend" boxes, so both translate through the shared `BOARD_LEGEND_TITLE` key exactly like the three DDD boards already did. `MorphSpec.afterMorph` takes an optional 4th `std` parameter, which the morph toolbar now passes through: morphing an untouched TRANSLATED placeholder rewrites it to the target kind's own translated placeholder (`c4MorphedTypeLine`, `wardleyMorphedLabel`), where it used to fall back to English. Beyond the three seams: the note tool's overlay caption and a document's "Untitled" fallback (`inlines/reference`, the linked-doc HTML/Markdown exporters) now resolve through the shared `BLOCK_NAME_TEXT` / `DOC_UNTITLED` wordings instead of a raw literal; the "Template" senior-tool button gained a `labelKey`. Per a PO decision (2026-09-12), the linked-doc import dialog's English fallback now says "Labre" instead of the inherited "AFFiNE" in the two sentences that named it. Every addition is optional and retro-compatible: with no `TranslationProvider` registered, nothing on screen changes.
- 47d4ac6: feat(blocks): close four i18n seams the earlier lots reported missing. A colour panel's swatch (`edgeless-color-panel`, shape/note/connector/brush pickers) now resolves its visible name and aria-label through `resolvePaletteLabel` (`@labre/affine-components/color-picker`) instead of showing `Palette.key` raw — the default theme's colours (`Red`, `LightBlue`…) translate through a shared `PALETTE_NAME_WORDINGS` table, and a framework's own swatches (Wardley's evolution-cycle colours, EDGY's facet palette) translate through their own `NamedPalette.labelWording`, with no cross-framework import. `UniverseTagDefs` (tag packs) gained an optional pack-level `labelKey` and `descriptionKey` on `TagDef` / `TagValueDef`, resolved by `translateTagLabel` / the new `translateTagDescription`; Wardley's own nature and Porter-competition tags are keyed end to end. `InterchangeNote`'s `messageKey` can now carry a whole sentence with `{{name}}` / `{{count}}` holes (`messageParams`, already wired into `reportInterchangeImport`) — the remaining 16 BPMN import remarks and refusals (the last four now throw a translatable `InterchangeImportError` instead of a plain `Error`) and the 2 remaining Wardley OWM import remarks are keyed. With no `TranslationProvider` registered every one of these reads exactly as it did before.

### Patch Changes

- a513f05: Displayed English now says "Canvas" where it said "Edgeless" and "Document" where "Page" named the document mode (display-mode options, note and frame toolbars, toasts, slash-menu group headers, surface-ref placeholders, the frame and mind-map slash-menu previews). Translation keys, identifiers and stored values are unchanged. Three keys that already shipped change their English fallback: `com.labre.embed.synced-doc.empty-preview`, `com.labre.toast.frame-inserted-into-page` and `com.labre.toast.note-removed-from-page-mode`. The mobile keyboard toolbar is left as is.
- b2781b5: refactor(blocks): one chrome word, one key. Where several packages declared the same English interface word under different keys (Copy-style verbs, text formats, display modes, Reload, Rename, Settings…), they now share one wording from `@labre/affine-shared/services`, and the key manifest carries 52 fewer entries. Nothing changes on screen, and no key that existed in a previous release is removed: the merged keys were all introduced by this release's translation work. The manifest spec now fails when a new interface word is declared under a second key (real homonyms such as « Light » or « Left » are allow-listed with a reason).
- Updated dependencies [5776733]
- Updated dependencies [6271b11]
  - @labre/std@0.41.0
  - @labre/affine-model@0.41.0
  - @labre/global@0.41.0
  - @labre/store@0.41.0

## 0.40.0

### Minor Changes

- 95ff0a5: feat(blocks): Labre owns its document heading scale (`HEADING_SCALE` in `@labre/affine-shared/consts`). H1 32 / H2 26 / H3 20 / H4 18 / H5 16 / H6 15px step down about 1.25× from the 40px doc title, so the first three levels read clearly apart and H1 never competes with the title. The callout emoji, the slash-menu previews and inline code in headings derive from the same table; the hover affordances (drag-handle grabber, heading-level icon) keep their upstream tuning. Document headings no longer follow the upstream `--affine-font-h-*` theme variables.
- 95ff0a5: feat(edgeless): every framework notation now shares one neutral scale, `NOTATION_NEUTRALS` (`@labre/affine-shared/consts`), taken from the Wardley map: ink, frame ink, label grey, divider, card, card border and legend border. Board strips (BPMN participant band, C4 title band) are plain white. Framework hues and stencil-prescribed neutrals (C4 `#444444`, the EDGY base-shape ink `#262626`, Cynefin/Estuarine official inks) are unchanged. Board backgrounds repaint with the scale. Colours already stored on user elements are left untouched, and only newly created elements take the new defaults.

### Patch Changes

- @labre/affine-model@0.40.0
- @labre/global@0.40.0
- @labre/std@0.40.0
- @labre/store@0.40.0

## 0.39.3

### Patch Changes

- @labre/affine-model@0.39.3
- @labre/global@0.39.3
- @labre/std@0.39.3
- @labre/store@0.39.3

## 0.39.2

### Patch Changes

- 07b47b8: fix(blocks): `ImageProxyService` now governs every remote-image fetch — the canvas PNG/PDF export and copy-as-image resolve the proxy through it instead of a hard-coded AFFiNE worker endpoint, an empty proxy means « fetch direct » (`buildUrl` hands the URL back untouched), and the default transformer middleware reads the URL set by `setImageProxyURL` at run time instead of the value captured at module load
  - @labre/affine-model@0.39.2
  - @labre/global@0.39.2
  - @labre/std@0.39.2
  - @labre/store@0.39.2

## 0.39.1

### Patch Changes

- Updated dependencies [00eab3d]
  - @labre/affine-model@0.39.1
  - @labre/global@0.39.1
  - @labre/std@0.39.1
  - @labre/store@0.39.1

## 0.39.0

### Patch Changes

- @labre/affine-model@0.39.0
- @labre/global@0.39.0
- @labre/std@0.39.0
- @labre/store@0.39.0

## 0.38.2

### Patch Changes

- Updated dependencies [0ffa45b]
  - @labre/std@0.38.2
  - @labre/affine-model@0.38.2
  - @labre/global@0.38.2
  - @labre/store@0.38.2

## 0.38.1

### Patch Changes

- @labre/affine-model@0.38.1
- @labre/global@0.38.1
- @labre/std@0.38.1
- @labre/store@0.38.1

## 0.38.0

### Patch Changes

- 6aa0081: feat(blocks): link previews accept host headers and a configurable X endpoint

  `LinkPreviewService` now exposes `setHeaders(fn)` — a hook whose headers are
  merged over `Content-Type` on the standard preview request, so a host can send
  its own `Authorization` header without re-implementing `query`. It also exposes
  `setTwitterEndpoint(prefix | null)`: a string replaces the `fxtwitter` prefix
  (the tweet id is appended) and receives the host headers too, while `null`
  routes tweet URLs through the standard endpoint. Both are optional on
  `LinkPreviewProvider`, and the default behaviour is unchanged — the third-party
  fxtwitter endpoint never receives the host headers.

- Updated dependencies [6a7c31a]
  - @labre/affine-model@0.38.0
  - @labre/global@0.38.0
  - @labre/std@0.38.0
  - @labre/store@0.38.0

## 0.37.0

### Patch Changes

- @labre/affine-model@0.37.0
- @labre/global@0.37.0
- @labre/std@0.37.0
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

- Updated dependencies [60fb357]
- Updated dependencies [3db21ea]
- Updated dependencies [7381b0b]
- Updated dependencies [f7c5b9b]
  - @labre/std@0.36.0
  - @labre/affine-model@0.36.0
  - @labre/global@0.36.0
  - @labre/store@0.36.0

## 0.35.0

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

- Updated dependencies [ea5d249]
- Updated dependencies [de3560d]
- Updated dependencies [7f09608]
- Updated dependencies [cf0d8a1]
  - @labre/std@0.35.0
  - @labre/affine-model@0.35.0
  - @labre/global@0.35.0
  - @labre/store@0.35.0

## 0.34.2

### Patch Changes

- @labre/affine-model@0.34.2
- @labre/global@0.34.2
- @labre/std@0.34.2
- @labre/store@0.34.2

## 0.34.1

### Patch Changes

- Updated dependencies [6120f7a]
- Updated dependencies [cb49bb1]
  - @labre/affine-model@0.34.1
  - @labre/std@0.34.1
  - @labre/global@0.34.1
  - @labre/store@0.34.1

## 0.34.0

### Patch Changes

- 6c1bdfb: fix(edgeless): a read-only mount no longer overwrites the saved session viewport

  `edgeless-root-block._initViewport` saves the current viewport on unmount, under
  a key shared by every mount of the same doc (`blocksuite:<docId>:edgelessViewport`).
  A host embedding the same doc read-only — a mini map, a frame preview in a
  conversation bubble — therefore taught the full editor to reopen framed like the
  preview, and, now that such previews can pan, framed arbitrarily.

  The save goes through a new `EditPropsStore.saveViewport`, which skips the write
  when `store.readonly` is true: a read-only mount is a preview, not an editing
  session, and has no business writing the shared session state. Readonly is read
  at save time, so a session that turns read-only before unmounting stops writing
  too. Deliberate hand-offs that still go through `setStorage('viewport', …)`
  (surface-ref, frame panel) are unchanged.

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

- f09d68c: fix(blocks): contextual toolbar buttons repaint in place under @preact/signals-core 1.14

  Clicking a stateful button in the element toolbar (resize, sketch/strict
  validation modes, profile picker) wrote the new state to the document but left
  the button showing the old one — the toolbar only caught up after
  deselecting and reselecting the element.

  `Flags.refresh()` forced a repaint by toggling a flag off and back on inside a
  `batch()`. Since `@preact/signals-core` 1.14 a batch that ends on its initial
  value no longer notifies subscribers, so every `refresh()` call became a silent
  no-op. `Flags` now carries a revision counter that `refresh()` increments, and
  the toolbar widget subscribes to it alongside the flag value, so a forced
  refresh repaints without ever exposing a transient "no selection" frame.

- Updated dependencies [881d3f5]
- Updated dependencies [8b00f7d]
- Updated dependencies [5f76ab3]
  - @labre/std@0.34.0
  - @labre/affine-model@0.34.0
  - @labre/global@0.34.0
  - @labre/store@0.34.0

## 0.33.0

### Patch Changes

- 3fbf69c: feat(edgeless): a BPMN node changes into a nearby kind from its own toolbar

  Realising mid-draft that the rectangle should have been a **user task** used to
  cost a delete, a re-draw, a re-connect and a re-typed label — and every sequence
  flow attached to the node with it. Select a BPMN node now and its contextual
  toolbar carries a **Change type** dropdown: pick the user task, the timer start,
  the parallel gateway, the call activity, and the element stays the same element.
  Same box, same words, same wires, same id. What DOES change is the artefact's
  kind, its role and its appearance: a morph resets styling to what the target
  kind is born as, so a morphed node and one drawn fresh from the palette are the
  same element. One ctrl+z puts it back.

  What a node may become is **declared data**, not a derivation: six families —
  the three tasks, the three starts, the three ends, the two gateways, the two
  data artefacts, and the sub-process with the call activity. Nothing crosses
  between them, because a task and an end event are not the same claim about a
  process; and the text annotation and the group belong to no family at all, so
  the dropdown never appears on them. The role tree was the tempting source and
  the wrong one — it makes a task and a sub-process both activities, and only a
  human knows which pairs a reader accepts as "the same artefact, said more
  precisely".

  The capability itself is generic (`morphToolbarConfig`, in the surface package)
  and names no framework: a second framework gets the same dropdown by declaring
  its own families, its own patch per kind and its own icons, exactly as it
  already registers its validation rules. BPMN is the first taker, and registers
  it from its flag-gated half — a morph is tooling, so switching the framework off
  takes the menu away and leaves every node drawn, painted and checked as before.

  Kind and role are rewritten together in one atomic write per element, so the
  validation engine re-judges the board on its own and no rule ever sees an
  element that is half one artefact and half another. The patch is the shipped
  creation preset in full, which matters concretely for one pair on today's
  table: a sub-process and a call activity are the same rounded rectangle and
  differ only in border thickness, so a call activity really does come out with
  the thick border that IS the distinction between them. Everywhere else the
  members of a family already share a preset, and the full patch is kept anyway —
  insurance for the day a family gains a member that styles itself differently,
  and the guarantee that morph and palette can never disagree.

  One new telemetry event, `FrameworkElementMorphed`, carrying the two roles, the
  framework and how many elements one gesture rewrote — never board content. It is
  its own event rather than a creation one for the reason `FrameworkElementPromoted`
  is: a morph inserts nothing, and counting it as a creation would inflate
  "elements added per framework" forever.

- f929e12: a c4 board declares its level, and the view polices it

  C4's levels are not only zooms of an element — they are DIAGRAM TYPES, and each
  one is defined by what appears on it. Until now the canvas had no way to say
  which of them a sheet was: the board's title is free text, so a board called
  "Payments" said nothing about whether it showed the system's context, its
  containers or its components. Every level rule had to guess the level from what
  happened to be drawn, and the level skip that is easiest to draw — a system
  boundary full of components with no container boundary anywhere — was invisible
  to the whole pack, as `c4.component-level-skip` documented at length.

  A C4 board now carries an optional **level**, set from a small dropdown on the
  selected board: Free sketch (the default), then the four C's the notation is
  named after — Context, Containers, Components, Code. It is a declared fact
  sitting beside the title, not a rename — the author keeps whatever words they
  wrote — and choosing Free sketch clears it again, so a board that never states
  one is byte-identical to every C4 board drawn before today.

  Two rules read it, citing C4's diagram types:

  - **a context diagram** draws systems as boxes, with the people and neighbouring
    systems around them. Containers, components and boundaries have no place on
    one;
  - **a container diagram** draws one system's containers inside its system
    boundary. Components and container boundaries belong on the next sheet down.

  Persons, systems, the containers themselves and the system boundary stay legal
  throughout: C4 draws its neighbours at every level, and the rules refuse only
  what the notation actually refuses. Two of the four levels declare no rule at
  all — a component diagram legitimately shows everything C4 names, and a code
  diagram is a level this pack cannot yet speak about, since the editor draws no
  code-level artefact. Both are still an author's to declare: what a sheet may say
  about itself is the notation's business, not this editor's. Both rules are
  remarks on Sketch and warnings once the board is set to Review checklist, which
  now promotes eleven of the sixteen rules — and a board that declares no level is
  silent under both, so no diagram already drawn gains a finding.

  Under it, the engine gains a generic **`view-admissibility`** family: a rule
  names the prop a frame writes its level in, plus the roles each level value does
  not admit. Nothing in it knows C4 — the prop name and the levels are the rule's
  own data — so any framework whose views come in kinds can ask the same question.
  It is the first family whose subject is the sheet rather than an artefact, it
  walks the surface once, and a frame that declares no level costs it nothing.

- 13360cd: feat(edgeless): a C4 element changes into a nearby kind from its own toolbar

  Discovering, halfway through a container diagram, that the box should have been
  the **cylinder** used to cost a delete, a re-draw, a re-connect and three tiers
  of retyped words. Select a C4 element now and its contextual toolbar carries a
  **Change type** dropdown: turn a container into a database, a mobile app or a
  web app; turn a person or a software system into its external, grey twin. The
  component stays the same component — same box, same name, same description,
  same relationships, same ids — and one ctrl+z puts it back.

  What an element may become is **declared data**: three families — the two
  people, the two software systems, and the four containers (the plain box, the
  cylinder, the phone and the browser window). Every member of a family lays its
  words out identically, which is what makes the swap free of any re-layout: the
  three tiers stay exactly where they were. Nothing crosses between the families,
  and the **component** is deliberately in none of them — a component is a part of
  a container, not another drawing of one, and offering that swap would invite a
  diagram that mixes two levels of the model. Boundaries and boards are frames and
  are never offered it either.

  What changes is the shape's kind, its role and its full appearance, taken from
  the very table the palette draws from — so a morphed database and one drawn
  fresh from the sub-menu are the same element. That matters visibly here: a
  container paints its body natively and a cylinder, a phone and a browser window
  hand it to the renderer, so a two-field patch would have left a rectangle
  painted behind the cylinder. The grey of an external element moves with it for
  the same reason.

  The component's own words follow the shape too, under one timid rule: **only
  what the notation itself wrote is rewritten, never what you typed.** An
  untouched container morphed to a database is renamed "Database" and captioned
  `[Container: technology]`, because a cylinder captioned "Container" is a picture
  contradicting itself. A container you called "Customer database", built with
  React, keeps both — the name verbatim, and the technology carried across into
  the new caption.

  Under the hood, the generic morph module now supports **composite** artefacts: a
  C4 element is a native group holding the shape and its three lines of words, so
  a spec may say which element inside the selection the kind is actually written
  on, and what else the artefact owes the change — both inside one undo step.
  BPMN's own declaration is untouched. Registering it also lifted an invisible
  ceiling: a toolbar flavour used to hold at most two modules, and both of the
  group's slots were already taken (native group operations, and Wardley's
  qualification dropdown, which is on the group for the very same reason). A
  module may now name its owner, so several frameworks can contribute to one
  element's row, and a morph's toolbar entry is scoped by the framework that
  declared it so two of them on one row can never be merged into one dropdown.
  The whole view layer is mounted in a test that fails on the collision that used
  to be silent until the editor refused to open.

- 32e4d45: feat(edgeless): a `.bpmn` file imports from the catalogue — with an honest report — and export warnings reach the user

  The reader shipped in #160 and nobody could reach it. **Import BPMN XML** is the
  door: open the BPMN catalogue, pick the entry, choose a `.bpmn` file, and the
  process is on the canvas — pools, lanes, all seventeen artefacts, the sequence
  flows, the message flows and the associations, laid out where the file's diagram
  drew them, and brought into view.

  It needs nothing selected, which is the point: the moment you want it most is on
  an empty board. So it declines the pool's contextual toolbar (a contextual
  toolbar is a statement about a selection) and the senior sub-menu (which is what
  you reach for to draw something), and lives in the catalogue, the command
  palette and the agent surface. It does declare one precondition — it writes, so
  it withdraws from every surface on a read-only document rather than sitting
  there lit and doing nothing. It is keyless by default and bindable from
  Settings › Shortcuts like every other framework command.

  The whole imported file arrives in view: the fit is computed from the shapes,
  which is what makes a process a bpmn.io user dragged far across their canvas
  land at a readable size rather than as a speck beside the origin.

  **It is filed in a new `interchange` section, and the export moved in beside
  it.** The two directions of one format are one subject — this board as a `.bpmn`
  file, out and in — and the export was under `swimlanes` only because the pool's
  "⋮" is where it is reached from and a section of one is not a section. Nothing
  moved inside any section: a category is where a command is filed, not where it
  sits.

  **The import says what it cost.** A notification names what was drawn, what was
  carried (kept verbatim in the document, invisible on the canvas, because Labre
  has no artefact for it) and what was quarantined (kept, and deliberately never
  written back, because re-emitting it would produce a file that contradicts the
  drawing) — plus the BPMN version and the tool that wrote the file, so
  "bpmn.io drew it differently" is answerable in one line. When there are remarks,
  a second notification spells them out; past a handful it defers to a
  `console.table` that always holds all of them. That is v1 of the report (ADR
  0012's open question 4): the
  destination is the conformity panel, where an import remark belongs beside a
  validation finding, and the console is named as a stopgap rather than dressed up
  as a home.

  A file that is not a readable BPMN document — malformed XML, a DMN decision
  model, a choreography — is refused with the reader's own sentence, which knows
  which of those it was. Nothing is drawn, and nothing is half-drawn.

  What arrives is a new board beside whatever was already on the surface, never a
  merge, and the whole file is one undo step.

  **And the export's warnings finally reach somebody.** The writer has been
  recording what a board says that BPMN has no way to write down — a message flow
  on a board with no pool, an arrow with a loose end, an artefact drawn outside
  every pool that most tools will not render, an imported id that could not be
  given back — and the command threw the list away. It now raises one
  notification. The file still downloads, and it is still valid: a warning names
  what the format could not carry, not a failure.

  Both notifications go through the host's notification service. A standalone
  playground registers none and degrades to silence — the elements are on the
  surface either way.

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

- 9022c92: feat(blocks): a framework background can declare zones its instances shape

  Until now a background's zones were the framework's: the same four quadrants on
  every Cynefin grid, the same four phases on every Wardley map. A framework can
  now declare that its elements carry a partition of their OWN plot —
  `instanceZones` names the model prop that holds it, which way the pieces stack,
  the line drawn between two of them and the style their names are written in.
  The named consumer is the **BPMN pool's lanes (couloirs)**, arriving in the next
  tranche; this one is the platform capability alone, and no framework in the
  library declares the field yet.

  Sizes are relative **weights**, never lengths. A pool with lanes of `1, 2, 1`
  gives the middle one half its height at any size, and dragging the pool taller
  redistributes the extra space proportionally instead of leaving a gap under the
  last band. It is the same reasoning every position in the primitive is a ratio
  of the plot for: a background survives being stretched, and so must the
  partition the user drew on it. A row with no finite, positive size is dropped
  with a warning and its neighbours share the space — one band fewer, never an
  invented one, and never a broken frame.

  The dividers are painted with the zone tints they separate, under the
  graduations and the axis lines; the names are written horizontally at the
  top-left of each band, with the other texts. Zone names are drawn by the
  renderer and are **not** double-clickable on the canvas: the label walk that
  feeds the hit tester is a function of the declaration alone, and a zone is
  created, deleted and renamed through its framework's own tooling.

  The audit reports an instance's zones after the framework's, namespaced
  (`lane:sales`) so a user-named zone cannot shadow a declared one, and carrying
  the user's own wording in a new optional `name`. An element's `zone` fact
  therefore now reads `lane:<id>` on a frame that partitions itself, with no
  change to how it is resolved.

  **No document changes**, and nothing on screen moves: a declaration that says
  nothing about instance zones paints exactly the picture it painted before, down
  to the canvas operation.

- edfaba2: feat(edgeless): interchange imports share one materializer, reporter and picker — and **Import BPMN XML** joins the senior sub-menu

  **Importing a `.bpmn` file no longer starts with finding the catalogue.** The
  entry is in the BPMN sub-menu, beside the artefacts, which is the first thing a
  user opens on an empty canvas — and an empty canvas is exactly where somebody
  who was just sent a process is standing. The PO decision of 2026-08-28 reverses
  the earlier reading ("the sub-menu is a row of things you draw") for the import
  alone: a board comes _from_ a file. The export keeps the old reading — it is
  what you do to a board you already have, and it is reached from the pool it is
  about. The row itself is unchanged in size: BPMN's toolbox has been past the cap
  for a while, so the sub-menu still shows thirteen ranked buttons plus **More
  artefacts…**, and the import takes a slot only for the user who actually reaches
  for it.

  The picker now filters on what the format itself declares, which is why a
  process saved as `.xml` — half the tools in the wild write one — can be picked
  again where the old hard-coded filter had it greyed out. What the file _is_ is
  still decided by the reader, which refuses anything that is not a BPMN
  `<definitions>`.

  **Under it, the import glue became the platform's rather than BPMN's.** Writing
  an imported board onto the surface, repairing the connector ends that named the
  source file's ids, fitting the drawing into view, and saying what the import
  cost were written once for BPMN and were never about BPMN. They are now five
  functions in `@labre/affine-block-surface` — `materializeInterchangeImport`,
  `reportInterchangeImport`, `importInterchangeFile`, `runInterchangeImportFile`
  and `interchangeImportersByExtension` — and they are the **public import API**:
  a host builds its own canvas import UI on them, and a framework's import command
  is one call. BPMN's own entry points are unchanged and behave identically.

  The two file-shaped entries are a pair, and a host wants the first of them:
  `importInterchangeFile(std, capability, file)` imports a `File` the caller
  ALREADY HAS — a drop, a paste, an "open with", a fetch from a document store —
  while `runInterchangeImportFile(std, capability)` is that same import with the
  picker in front of it, which is what a command wants. A drop zone must not be
  answered with a dialog, and neither should have to re-implement the id
  remapping or the viewport fit to avoid one.

  `interchangeImportersByExtension` answers "what could read a file called this",
  and answers with a **list**: `.svg` will be claimed by several frameworks at
  once, because which framework's vocabulary a picture is a picture _of_ is not a
  fact about a filename, and guessing on the user's behalf is the one thing
  `docs/adr/0012` refuses.

  **One report wording for every format, instead of one per format.** The
  notification composes the format's own name into a shared set of translation
  keys (`com.labre.interchange.import.*`), so a host translates "file imported"
  once rather than once per reader we ship, and a new format is never silently
  untranslated. What a BPMN user reads is unchanged, down to the version line.

  ### Breaking for hosts: seven translation keys are renamed

  `@labre/affine` is a **minor** for this reason alone. A host with its own
  catalogue keeps translating the old keys into nothing, and the notification
  silently falls back to English. The migration is one-for-one — the wordings are
  identical apart from `done`, whose format name is now composed in by the library
  rather than baked into the string:

  | removed                                         | replacement                                | wording                                                                         |
  | ----------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------- |
  | `com.labre.commands.bpmn.importXml.done`        | `com.labre.interchange.import.done`        | `BPMN file imported` → `file imported` (the library prefixes the format's name) |
  | `com.labre.commands.bpmn.importXml.failed`      | `com.labre.interchange.import.failed`      | unchanged                                                                       |
  | `com.labre.commands.bpmn.importXml.remarks`     | `com.labre.interchange.import.remarks`     | unchanged                                                                       |
  | `com.labre.commands.bpmn.importXml.console`     | `com.labre.interchange.import.console`     | unchanged                                                                       |
  | `com.labre.commands.bpmn.importXml.drawn`       | `com.labre.interchange.import.drawn`       | unchanged                                                                       |
  | `com.labre.commands.bpmn.importXml.carried`     | `com.labre.interchange.import.carried`     | unchanged                                                                       |
  | `com.labre.commands.bpmn.importXml.quarantined` | `com.labre.interchange.import.quarantined` | unchanged                                                                       |

  `com.labre.commands.bpmn.importXml` and `…importXml.description` — the command's
  own label and description — are **not** affected; nor is
  `com.labre.commands.bpmn.exportXml.warnings`, which stays BPMN's because no
  other format's writer speaks through it.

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

- 256ee0b: feat(edgeless): the artefact catalogue sidepanel

  A framework's senior sub-menu is a row of icons, and a row of icons stops
  working somewhere around fourteen. The catalogue is where the rest go: a
  full-height column down the left edge of the editor, listing everything the
  framework declares on the `'catalogue'` surface — grouped by the categories the
  framework itself declared, each artefact spelled out with its icon, its
  translated label and its keyboard chord instead of guessed from a glyph.

  It is drawn from the command registry and nothing else, so a framework that
  adds an artefact gets a row for it with no code written here. Rows are at least
  44px tall because these boards are worked on a tablet as often as on a laptop;
  the list scrolls, the canvas behind it does not. One tap runs the command and
  puts the panel away — and X, Escape and a click on the canvas all close it on
  the first gesture, none of them touching the tool the user had armed.

  `ArtefactCatalogueProvider` is the seam. The library registers its own panel as
  the default implementation, unconditionally; a host that already owns a sidebar
  registers `ArtefactCatalogueExtension(service)` and takes the catalogue over,
  after which the library's widget is never asked to open.

  Dormant until something opens it: no framework overflows its sub-menu yet, so
  today nothing calls `open` — the panel is there for the BPMN pack and for the
  hosts that want the catalogue on their own terms.

- 6a20738: The catalogue scrolls under the wheel, stays open while furnishing, and can be switched off

  Three PO-recette corrections (27/08/2026). A wheel over the sidepanel now
  scrolls the artefact list instead of panning the board behind it — the same
  capture-phase fix the violation bubble earned in PR #103, scoped to the
  panel's own box so the canvas beside it keeps panning. Inserting an artefact
  no longer closes the panel: furnishing a diagram is several artefacts in a
  row, and the exits (close button, Escape, click-away) are all still one
  gesture. And `ArtefactCatalogueExtension(null)` is now the documented
  cold-assembly switch-off: the provider answers nothing, the "More artefacts"
  button is not rendered, the library panel never opens.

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

- Updated dependencies [f929e12]
- Updated dependencies [c03090c]
- Updated dependencies [139d77b]
- Updated dependencies [6bba40c]
- Updated dependencies [a8325bb]
- Updated dependencies [ff19911]
- Updated dependencies [b03132c]
- Updated dependencies [48049d6]
- Updated dependencies [7136db0]
- Updated dependencies [5737a56]
- Updated dependencies [168617d]
- Updated dependencies [e42e0c0]
- Updated dependencies [4a3b26e]
- Updated dependencies [48c3b52]
- Updated dependencies [f09f9a3]
  - @labre/affine-model@0.33.0
  - @labre/std@0.33.0
  - @labre/global@0.33.0
  - @labre/store@0.33.0

## 0.32.0

### Minor Changes

- 0473dcb: feat(edgeless): add keyboard shortcuts for duplicate and apply last style

  Duplicate (previously toolbar-only) is now bound to Mod+D on the canvas, and
  Mod+Y applies the last used style to the selection — across element types.
  Both are edgeless-scoped, enumerable and host-rebindable via the shortcut
  manifest (`getShortcutManifest`).

  - Mod+D duplicates the current selection. On mac this is Cmd+D and coexists
    with the existing Ctrl+D = delete binding; on Windows/Linux it is Ctrl+D.
  - Mod+Y repaints the selected elements with every style prop the user last
    set, wherever the target type supports it: a fill picked on a rect applies
    to an ellipse, a font style set on a text applies to a shape. Props foreign
    to the target type are dropped per prop (schema-filtered), geometry and
    content are never touched, and one undo restores the previous styles.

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
    land on `ValidationManager.checkup# @labre/affine-shared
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

- 5d16745: Clicking a component now asks the tool **what it reads of it**, and offers the
  answer as a proposal: type of node, nature, parent-child relations, evolution
  phase and naming convention — with nothing written anywhere until the user
  confirms. Implements MF3 (reversed reading), on the PO arbitration of
  01/08/2026: _triggered on a click, never by automatic validation, and no write
  without confirmation._

  **The trigger is a gesture, and only a gesture.** A new `element.read` command
  (owner `core`, availability `selection`, surfaces `palette` + `agent`, keyless
  by intent) opens the proposal; the selected component's contextual toolbar gains
  a **Read this component** entry that invokes the same command with the element
  id, so the toolbar, the palette and the agent share one implementation. Nothing
  opens it by itself, and nothing about validation reaches it. `element.read` is
  deliberately **not** read-only gated: reading a board one cannot edit is exactly
  as legitimate as reading one you can.

  **The five readings, each a function of data the document already carries.**

  - **Type of node** — the element's `role`, plus the chain it specialises,
    resolved through the framework's own role vocabulary (`wardley:market` reads
    as "a kind of Component" because the framework said so, not because the panel
    knows what a market is).
  - **Nature** — the type-3 tags the element CARRIES. When it carries none the
    field is empty and stays empty: no nature is inferred from the shape, from the
    name or from the position. That is the whole of the arbitration, and it is the
    one thing the reading refuses to do.
  - **Parent-child relations** — the typed edges touching the element, read with
    the ADR 0010 convention (`source` is the subject of the role's verb; for
    `wardley:dependency` that makes the source the consumer). Consumers read as
    "above", suppliers as "below", and **a link whose declaration contradicts the
    drawing is named as such** — W4 seen from the record's side, reported without
    picking a winner. An edge with an unbound end, a neutral connector and a
    self-loop are all skipped.
  - **Evolution phase** — the declared zone the element's centre falls in, taken
    from the framework background's own `zones`, plus "in the zone of punctuated
    equilibrium" when it sits inside a declared transition band. A component that
    is on no map has no phase, and the panel says so rather than guessing the
    nearest one.
  - **Naming convention** — declarative data per nature, shipped by the framework.
    Wardley's is deliberately **one motif**: does the name read as an action? The
    gerund is expected positively for `activity` and negatively for `data`,
    `practice` and `knowledge` — four entries, no word list, no dictionary the
    library would then own. It is a suggestion with the framework's own wording,
    never a violation, and it is silent on an unnamed element or on a nature no
    convention describes.

    **The motif is English, and the data says so.** A convention declares its
    `lang`, and the engine applies it only when the host says it is serving that
    language — so a board named in French gets silence rather than a confident
    wrong answer in both directions ("Facturation" told to use a verb, "Planning"
    told it reads as an action). A host that declares no language gets silence
    too. Extending the coverage is adding one convention per language for the same
    value, not changing code. This is what `TranslationService.language` (new,
    optional) exists for, and it is the only thing the library reads it for: the
    library still holds no catalogue and still negotiates no locale.

  **Confirming is the only write, and it reuses the existing rungs.** The panel
  proposes a nature only when the LINKED RECORD carries one the element does not,
  **and only after resolving the record's word against the framework's own tag
  def** — by value id, by id case-insensitively, then by label, with no fuzzy
  match anywhere. A pivot record is the host's document and its "nature" property
  holds the host's words (`"Activity"`), while an element carries namespaced value
  ids (`wardley:nature/activity`): they are not the same alphabet. What cannot be
  resolved is named in a sentence and offered no button — writing it would put a
  value no def describes into the document (the naming line vanishes, the
  qualification dropdown shows a raw id, rules stop matching), and comparing it
  would report a permanent false drift on an element that is correctly qualified.
  `tag.set` deliberately does not police its values, so the guard stands at the
  point of proposal. Confirming runs the existing `tag.set`; linking to a record runs the existing
  `pivot.bind` with an id the HOST supplies through a new
  `PivotRecordPickerProvider` — with no picker registered the action does not
  exist (hidden, not disabled), like every other seam whose absence is meaningful.
  In a read-only document the readings are all there and the confirmations are
  not. A unit test and an integration test both assert the invariant that matters:
  opening and closing a proposal a hundred times leaves the document byte-identical.

  **The drift trigger.** A bound element whose position or qualification changes
  gets one informative, non-blocking line: the board and the record disagree, with
  "Update the record" wired to the existing fire-and-forget materiality publisher.
  It is debounced (200 ms), asynchronous and **local-gated** — a colleague's drag
  is their drift to notice — so it is never on the 16 ms path of the gesture that
  caused it, by construction rather than by measurement. The comparison is bounded
  to the two record properties a framework names (`recordKeys`), read through the
  guarded `queryPivotProperties`, and — on the nature — to values the framework's
  own def describes: no provider, no configured fields, a property the record does
  not carry, or a word in the host's alphabet, and the trigger says nothing at
  all. A host whose record spells things differently gets no comparison and no
  drift, and that is now true of the VALUES as well as of the keys.

  **Everything a framework contributes is data.** `ReadingProfile` — roles,
  subject role, nature tag and its conventions, edge role, background declaration
  and phase axis — registered with `ReadingProfileExtension` from the framework's
  **flag-gated** view extension, exactly like its rules and its profiles. Reading a
  map is tooling: switch the Wardley flag off and the entry, the panel and the
  trigger vanish while every element still loads, paints and stays selectable
  (ADR 0009). The engine (`readElement`) is pure and names no framework; the panel
  resolves every word through the host's catalogue with the framework's own
  English fallback.

  `element.read` declares `surfaces: ['palette', 'contextual-toolbar', 'agent']`,
  and the toolbar entry and the panel's confirmations report
  `contextual-toolbar` as their invocation surface — a reading triggered by
  clicking a component is not a palette invocation, and the telemetry says so.

  Hosts shipping a translation catalogue gain the `com.labre.reading.*` keys (the
  panel's chrome and the toolbar entry), `com.labre.command.element.read[.description]`,
  and Wardley's `com.labre.wardley.reading.naming.*`. All of them carry English
  fallbacks, so a host with no catalogue reads correctly. A host that also
  implements the new optional `TranslationService.language` gets the naming
  suggestions; one that does not keeps every other reading and simply never sees
  that line.

- 985a92f: fix(edgeless): the contextual toolbar is one line, and gives way instead of wrapping

  PO arbitration of 02/08/2026. The contextual toolbar of a selected element used
  to WRAP when it ran out of width — which, on the map the PO was looking at, put
  the "⋮" alone on a second line. A toolbar whose height depends on the selection
  is a toolbar that moves under the cursor. It now stays one line at every width,
  and spends its least important entries instead.

  **The row measures itself.** Every render is measured once, whole; when it
  overflows the cap the editor gives it, the widget re-renders it with the entries
  that have to give way. Widen the editor and they come back — the collapse is a
  view state and nothing about it is written to the document.

  **Two ways to give way, in that order.** An entry that declares an `icon` AND a
  `label` drops its label first and keeps it as its tooltip: a row of icons is
  still a row of things you can click. Only then does an entry leave the row for
  the "⋮" menu that is already there, where it keeps its FULL label and its
  behaviour. Every entry that can shrink shrinks before any entry moves.

  **Nothing in the widget names a framework.** Which entry gives way is decided
  entirely by the entries' own config: a new `priority?: number` on every toolbar
  action (higher stays on the row longer, `0` by default), plus whether the entry
  has an icon and a label to trade. Say nothing and you keep exactly the order the
  toolbar has today, minus the wrap — an entry rendered later gives way first. An
  entry that brings its own template (`content`) or its own sub-actions is opaque
  to the widget and keeps its place: the two qualification dropdowns keep their
  text, because a dropdown nested inside a dropdown is worse than a dropdown that
  stayed.

  For our own tranches: **Read this component** gains an eye icon, so a tight row
  turns it into an icon with a tooltip rather than pushing it into the menu; and
  **Revoke exception** — rare, wordy, with no icon to fall back to — declares
  `priority: -1` so it is the first entry to move, despite sorting early.

  The measuring and re-rendering live in the widget; the arithmetic that decides
  which entries are spent is a pure function in `@labre/affine-shared`, pinned by
  its own unit suite.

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
    still reported to `violations# @labre/affine-shared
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
- 30061cb: feat(edgeless): tell me what is wrong, and keep telling me (PF7)
  The validation affordance stopped at "something here is off": a mute amber
  bracket, drawn for as long as the violation held. It answered neither of the
  two questions a user actually has — _what_ is wrong, and _is it still wrong an
  hour later_. This slice answers both, on two clocks.
  - **The moment it happens.** A violation that APPEARS flashes its bracket at
    full strength for three seconds, then fades out over half a second. That is
    when the user still remembers the gesture that caused it and can undo it in
    one move.
  - **For as long as it holds.** Once — and only once — the bracket has finished
    fading, a small amber badge takes its place, just outside the anchor's
    top-right corner. The two are never on screen together. A board left
    overnight still shows what it breaks, without a canvas full of brackets.
  - **On demand.** Clicking either marker opens a bubble naming the rules broken
    on that anchor: label, severity, and remediation hint when the rule carries
    one. It closes on a click elsewhere, on Escape, or on pan/zoom, and flips
    above or to the left of its marker rather than run off the viewport. Clicking
    a marker does not select the shape underneath — the pointer pair is stopped
    there, so neither selection nor a drag starts.
    Both markers are sized in MODEL units and scale with the board, like the
    elements they annotate. Screen-constant annotations are right for a transient
    snap guide and wrong here: on a hundred-component map, zoomed out, they grow
    relative to the content until the marks are all you can see. Zoomed out far
    enough these shrink with everything else — deliberately. The exception is the
    click target, which keeps a 44 px screen floor as invisible padding around the
    model-sized visual, so a badge three pixels wide is still reachable by thumb
    (the pattern `edgeless-auto-complete` already uses on this canvas). The bubble
    stays in screen pixels: prose rendered at quarter size is not smaller prose,
    it is unreadable prose.
    The bubble consumes normalised violation OBJECTS and nothing else: no rule
    logic reached the UI, and no rule wording is hard-coded in the library. Rule
    labels are i18n keys resolved through a new, optional host seam
    (`TranslationExtension` / `TranslationProvider` in `@labre/affine-shared`,
    mirroring `TelemetryExtension`). With no catalogue registered the raw key is
    shown rather than a sentence the library invented for somebody else's rule;
    only the bubble's own chrome — the severity chip — carries an English default.
    Anchoring is unchanged and shared with the bracket: one badge per outermost
    enclosing group. The bubble lists one line per RULE broken on that anchor, not
    one per element — two components of a group both drawn off the map are two
    violations on the signal, but repeating the same sentence twice would say
    nothing extra.
    `audit` violations are now excluded from the canvas affordance, as their
    severity has always said they should be: collected for reporting, invisible to
    the drawing user. They still reach `violations# @labre/affine-shared
untouched, for a host panel.
Escape is taken only within the editor host, never on `document`: with a bubble
    open it dismisses the bubble instead of clearing the canvas selection, and a
    library has no business making that call for the whole page.
    Nothing here touches evaluation, the violation object or the 16 ms budget, and
    nothing is written to the document — the "first seen" timestamps that drive the
    flash are session state, rebuilt on every reload, so a document records which
    rules it breaks and never when you happened to look. No clock runs without a
    violation: the fade's animation frames stop by themselves once every mark has
    settled, the single timer that wakes the badge for the handover is armed only
    while a bracket is still up, and the element-tracking subscription only exists
    while something is flagged.

### Patch Changes

- c5c07b9: A board opens and pans with less work

  Opening an editor downloaded every canvas font before anything else, even the
  faces no document on screen asks for. The fonts a board paints with on its
  first frame are now fetched straight away and the rest arrive a few seconds
  later, four at a time, while the browser is idle. The same face registered
  twice is now registered once. Nothing observable changes: the canvas is still
  repainted once every font is in.

  Panning or zooming an edgeless board recomputed the drag handle's position
  twice per frame and rewrote six inline styles each time, whether or not the
  handle had moved. The position is now measured once, applied at most once per
  frame, and written only where it actually differs.

  Hovering in page mode ran a note lookup on every straight pointer move and
  skipped it on every diagonal one — a guard that had the test inverted. The
  lookup now runs when the pointer actually reaches a different block, so the
  handle also follows a diagonal move.

- ff5f060: A caret placed past the end of a line no longer blinks once and vanishes

  Clicking in the empty space to the right of a line asks the browser where the
  caret should go, and the browser answers with a position anchored on the
  paragraph _element_ rather than on the text inside it. The editor only tracks
  carets that live in text, so the caret appeared for a frame and was then thrown
  away — the click looked like it had done nothing.

  Such an answer is now walked back to the nearest meaningful text node before the
  selection is set, so the caret lands at the end of the line the user clicked
  next to. Clicks that already land on text are untouched.

- 41ab595: A code block and a quote keep their shape on paper

  Forcing every background to white for printing also flattened the three
  surfaces that give code blocks, quotations and bordered elements their shape:
  the code block lost its tinted panel, the quote lost its left rule and every
  border disappeared into the page.

  The print stylesheet now gives `--affine-background-code-block`,
  `--affine-quote-color` and `--affine-border-color` their own light greys
  instead of white, so those blocks are still recognisable in the printed
  document while the rest of the page stays black on white.

- 9fde974: A printed page is read on white paper, whatever theme it was written in

  Printing to PDF cloned the document into an iframe that inherited whatever
  theme the editor was wearing. In the dark theme that meant light text on a
  background the printer simply leaves white: headings, body text and note
  shadows came out invisible, and a reader got a page of blank paper.

  The print iframe is now pinned to the light theme — the document element, the
  body and the cloned root are all marked `data-theme="light"`, and the injected
  print stylesheet forces a light colour scheme along with black text, white
  backgrounds and light values for the `--affine-text-*` and
  `--affine-background-*` variables. What is on screen is what comes out of the
  printer.

- 50ab9ae: Making a selection costs less

  Selecting blocks did four kinds of avoidable work. De-duplicating the selected
  blocks rescanned the whole list once per block, which is quadratic and shows up
  as soon as a large document is selected at once. A captioned block read its own
  selected flag straight out of its render, so every selection change re-rendered
  the whole block instead of just its selection outline. The toolbar measured
  every selected block twice per positioning pass, and it ran that pass on every
  animation frame even for anchors that only move when the page scrolls.

  The de-duplication now uses a set, the selection outline subscribes on its own,
  the block rectangles are measured once per frame, and the per-frame loop is now
  kept only for canvas anchors, which can move without a scroll or a resize to
  announce it. Selection order and toolbar placement are unchanged.

- 751ac44: An image is on the page before the printer takes it

  Printing to PDF cloned the document into a `display: none` iframe and then
  waited a flat second before opening the print dialog. An iframe hidden that way
  never loads its images at all, and even when they did start loading the one
  second was a guess: a document with more than a handful of pictures printed
  empty frames where the images should be.

  The print iframe is now hidden without being taken out of rendering, lazy
  loading is stripped from the cloned images, and the print dialog waits for
  every image — those inside shadow roots included — to finish loading or fail,
  then for the fonts to be ready, instead of for a fixed delay. A broken image
  resolves rather than hanging the print. The clone also flattens shadow DOM into
  light DOM, so canvases and pictures rendered inside a shadow root reach the
  paper too.

- 9453013: Selection, handles and remote cursors follow their element inside a scaled editor

  An editor embedded in a host that scales it — a synced edgeless doc opened
  inside another document — paints its blocks in the container's already scaled
  space. The overlays drawn over those blocks were instead placed in real screen
  pixels, so the container scaled them a second time: the selection rectangle, the
  resize and element handles, the link chip, the remote cursors and the shape text
  editor all drifted away from the shapes they belong to, and further away with
  every scroll and zoom.

  Every one of them now states its placement the way a block states its own, so
  they sit on their element again. A standalone editor, where the host applies no
  scale, is unaffected.

- b746d6b: Coloured text survives a paste from the web

  Markdown import treated every scrap of inline HTML as literal characters, so
  copying a paragraph out of a web page — or re-importing a document this editor
  had exported — produced `<span style="color: #c83030;">` sitting in the text,
  with the colour lost and the tag on show. A balanced run of inline tags is now
  handed to the HTML converter instead: the text comes back formatted, and a
  `color` declaration is matched against the eight supported text highlights,
  taking whichever of the light or dark reference is nearer. A colour that
  resembles none of them leaves the text uncoloured, which is what keeps a pasted
  document readable in both themes. Unbalanced or block-level HTML is untouched
  and still arrives verbatim, as before.

- 08e9b24: Folding a code block is reported, and menu labels stop being selectable

  The code toolbar reported the language picker and the HTML preview toggle but
  said nothing about the collapse toggle, so how often long snippets are folded
  away was invisible. It now emits `codeBlockToggleCollapse`, carrying which way
  the fold went. As everywhere else on this bus, a host with no telemetry adapter
  is unaffected.

  Dragging across a menu entry in a toolbar used to select its label as text; the
  entries are buttons, so they no longer take a text selection.

- 7c10406: Pasted colours stay readable in both themes

  The colour of pasted HTML was matched against the supported highlights by plain
  RGB distance, which is not how the eye measures sameness: every colour found a
  "nearest" highlight, so ordinary body text at `#333` or `rgb(26, 26, 26)` came
  in painted grey, a translucent `rgba(...)` picked for someone else's background
  came in opaque, and a hue could land on the grey highlight or the other way
  round. Matching now happens in Oklab, where distance is perceptual, and is
  fenced by chroma and hue: a grey only ever becomes the grey highlight, a hue
  only ever a hue, near-black and near-white are left as they are, and anything
  translucent is left alone. Text that matches nothing keeps no colour at all and
  so follows the theme, light or dark. The parser also grew to cover the syntax
  that actually turns up in pasted markup — `hsl()`, percentage channels, the
  `rgb(0 0 0 / 50%)` form, the basic colour keywords — and a `style` value
  containing further colons is no longer truncated.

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

- 5a16359: Auto-complete puts the caret in the note it just created, and its panel where it was clicked

  Completing a shape into a note asked the browser to place the caret at a point
  measured from the editor's own top left corner, while the browser reads such a
  point from the window's. Wherever the editor is not flush against the window —
  a sidebar, a header, a panel — the caret was dropped that far away from the new
  note, and typing went nowhere. The panel of shape and note choices was opened
  from the pointer with the same mismatch, in the opposite direction.

  Both now speak the coordinates the browser does. The panel also states its own
  position, and the edges it keeps away from, in the space of the container an
  embedding host may have scaled, so it stays on screen there too.

- b1ed4ef: fix(edgeless): the contextual toolbar holds still while the map moves

  PO review of 02/08/2026, second pass, point 1. Zooming in or out with an element
  selected made its toolbar hesitate: the row seemed to try several widths, and
  several places, before settling. It now decides ONCE, when the viewport lands.

  **What was oscillating.** Not the anchoring — the position the toolbar is given
  moves once per frame, steadily, in the direction of the zoom, before this change
  as after it. It was the row's own COMPOSITION. A zoom moves the room the row has
  on every frame, and the fitter replanned on every one of them: over a two-dozen
  frame zoom the same entry went from its word, to its icon, into the "⋮" menu,
  and back to its word again. Since the row is anchored by its left edge, each of
  those widths moved its other three, which is what read as the toolbar changing
  its mind about where to sit.

  **Replan at the accalmie.** While the room is still moving, the plan on screen
  is frozen: the row keeps its composition for the whole gesture, however long it
  lasts, and is replanned once — for the width the gesture ENDED on. A viewport
  that has stopped changing for 150ms has landed, and a wheel zoom that breathes
  between two notches is covered by the viewport saying, itself, that it is still
  zooming.

  **Hysteresis.** A change of a few pixels is not a change. Two measurements that
  alternate by a pixel — a rounded rect, a fractional zoom, a scrollbar coming and
  going — used to be two different rooms and could compose the row two different
  ways, forever; below the threshold they are now one room and the row is left
  alone. The threshold is smaller than the narrowest thing the row could give up,
  so no real degradation is ever delayed by it.

  Nominal collapse is untouched: the row is still measured whole on selection and
  still gives way immediately when the editor hands it less width.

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

- 77b0100: fix(edgeless): an inertia bar is judged on the divider it straddles, and Map quality is the checklist

  Second pass of the PO recette of 02/08/2026, on two points of substance.

  ## W2 changes meaning — read this before updating a catalogue

  The rule was built on a misreading, and the PO settled it with two captures and
  one sentence:

  > "The horizontal position of an inertia bar is only valid if it is astride two
  > evolution phases, that is, superimposed on a dashed vertical axis."

  - **Old rule** — the bar had to sit ON A DEPENDENCY _and_ at a phase transition,
    and the finding named the carrier half first ("This inertia bar is not drawn on
    a dependency."). A bar alone on a divider was flagged.
  - **New rule** — the bar has to STRADDLE a phase transition, and nothing else. A
    bar alone on a divider is valid (the PO's second capture); a bar between two
    dividers is not (the third), with or without a dependency under it.

  What that means in practice:

  - The carrier condition is gone, with the second message that existed only to
    tell the two halves apart. Both
    `com.labre.wardley.validation.inertia-off-carrier` and
    `com.labre.wardley.validation.inertia-off-equilibrium-zone` (and their
    suggestion keys) are retired; the rule now speaks one sentence, under
    `com.labre.wardley.validation.inertia-off-transition` — "This inertia bar sits
    inside a phase, not astride a phase transition." A host shipping a catalogue
    replaces the two keys with this one. `Violation.boundaryId` still names the
    frontier the bar missed.
  - **"Astride", as geometry:** the bar's own EXTENT along the evolution axis must
    intersect the transition BAND — the divider widened by the frame's declared
    `transitionBandWidth`. One interval overlap, saying both halves of
    "superimposed on the axis": a bar wide enough to cover the divider is accepted
    whatever the band says, and a bar too thin to cover anything (the toolbox draws
    it eight units wide) is accepted inside the band the map itself declares. It is
    measured on the ink, never on the centre, and the band stays a ratio of the
    plot so a resized map gets the same verdict.
  - `AttachmentDef.carrierRole` and `tolerance` are now OPTIONAL: the family still
    supports "posed on a carrier" for a rule that wants it, W2 simply no longer
    declares one. `AttachmentDef.offBoundary` is only read by a rule that declares
    both.
  - The Kodak template is unaffected: its bar is computed at the crossing of the
    `capture → storage` dependency with the Commodity divider, so it is centred on
    that divider and stays green.

  ## Map quality is the checklist, and only the checklist

  The panel carried three different kinds of statement — the nudges, a "Run
  check-up" button with its remarks and the families it walked, and a count of the
  real-time warnings on the map. All three were true, and reading them together
  was work. The PO's decision is to keep the one the panel is for:

  - the **check-up section** and the **real-time warning count** are gone from the
    panel and from the contextual toolbar's entry;
  - Wardley no longer declares **Q5** (`wardley.tone-off-convention`) or **Q6**
    (`wardley.phase-nomenclature`); `WARDLEY_CHECKUP_RULES` is gone and
    `gfx/wardley`'s `quality.ts` is now `nudges.ts`, exporting `WARDLEY_NUDGES`;
  - `ValidationManager.hasMapQuality()` now answers on the checklist alone, so a
    framework declaring only on-demand rules is not offered an empty panel;
  - the `MapQualityCheckupRun` telemetry event is removed, having lost its only
    emitter.

  **Nothing was removed from the engine.** The on-demand moment (PF5.14) —
  `moment: 'on-demand'`, `runCheckup`, `checkupRulesFor`, `evaluateCheckup` — and
  the `tone-convention` and `majority-fact` families are still there and still
  tested, including the zero-cost guarantee at the bench. The next framework that
  wants a check-up declares one; Wardley stopped exposing one.

- Updated dependencies [832c793]
- Updated dependencies [a2b7c44]
- Updated dependencies [0bfc872]
- Updated dependencies [9e23b5b]
- Updated dependencies [a3aa598]
- Updated dependencies [6417a2f]
- Updated dependencies [d797f9a]
- Updated dependencies [54488cd]
- Updated dependencies [5ac0c68]
- Updated dependencies [1fa46c1]
- Updated dependencies [5b6e9bb]
- Updated dependencies [492bac6]
- Updated dependencies [30580db]
- Updated dependencies [5076cb8]
- Updated dependencies [3c5c97e]
- Updated dependencies [02797b5]
- Updated dependencies [413fe7b]
- Updated dependencies [724ed1c]
- Updated dependencies [0ddfd47]
- Updated dependencies [3639562]
- Updated dependencies [48e90f4]
- Updated dependencies [5edd916]
- Updated dependencies [025d6f5]
- Updated dependencies [b889326]
- Updated dependencies [1efc6d5]
- Updated dependencies [4162e4a]
- Updated dependencies [fad4c08]
- Updated dependencies [7b66d8d]
- Updated dependencies [4bb44ef]
- Updated dependencies [8d33c60]
- Updated dependencies [7a3458a]
  - @labre/std@0.32.0
  - @labre/store@0.32.0
  - @labre/affine-model@0.32.0
  - @labre/global@0.32.0

## 0.31.0

### Patch Changes

- Updated dependencies [6a663b6]
  - @labre/store@0.31.0
  - @labre/affine-model@0.31.0
  - @labre/std@0.31.0
  - @labre/global@0.31.0

## 0.30.2

### Patch Changes

- @labre/affine-model@0.30.2
- @labre/global@0.30.2
- @labre/std@0.30.2
- @labre/store@0.30.2

## 0.30.1

### Patch Changes

- @labre/affine-model@0.30.1
- @labre/global@0.30.1
- @labre/std@0.30.1
- @labre/store@0.30.1

## 0.30.0

### Patch Changes

- Updated dependencies [9d0fe0c]
- Updated dependencies [ecba791]
- Updated dependencies [8de86f4]
  - @labre/std@0.30.0
  - @labre/affine-model@0.30.0
  - @labre/global@0.30.0
  - @labre/store@0.30.0

## 0.29.1

### Patch Changes

- @labre/affine-model@0.29.1
- @labre/global@0.29.1
- @labre/std@0.29.1
- @labre/store@0.29.1

## 0.29.0

### Minor Changes

- 7375b9a: Stop the linked-doc preview from spinning forever when the referenced doc isn't
  loaded (#37). The embed-linked-doc and embed-synced-doc cards now wait for the
  doc's content for a bounded time and then degrade to a title-only card instead
  of an indefinite loader.

  Adds a host content-resolution seam: `LinkedDocContentResolverExtension` lets an
  app that doesn't preload its whole corpus hydrate a referenced doc on demand
  (`resolve(docId)`) and tune the fallback timeout (`timeoutMs`, default 8000ms).
  When the resolver supplies the content, the preview renders it; otherwise it
  degrades cleanly.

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

- Updated dependencies [9330750]
  - @labre/std@0.29.0
  - @labre/affine-model@0.29.0
  - @labre/global@0.29.0
  - @labre/store@0.29.0

## 0.28.0

### Patch Changes

- Updated dependencies [65cc055]
  - @labre/std@0.28.0
  - @labre/affine-model@0.28.0
  - @labre/global@0.28.0
  - @labre/store@0.28.0

## 0.27.0

### Patch Changes

- Updated dependencies [91f6397]
  - @labre/std@0.27.0
  - @labre/affine-model@0.27.0
  - @labre/global@0.27.0
  - @labre/store@0.27.0

## 0.26.0

### Patch Changes

- Updated dependencies [8960a6c]
  - @labre/affine-model@0.26.0
  - @labre/global@0.26.0
  - @labre/std@0.26.0
  - @labre/store@0.26.0

## 0.25.0

### Patch Changes

- Updated dependencies [8960a6c]
  - @labre/affine-model@0.25.0
  - @labre/global@0.25.0
  - @labre/std@0.25.0
  - @labre/store@0.25.0

## 0.24.0

### Patch Changes

- @labre/affine-model@0.24.0
- @labre/global@0.24.0
- @labre/std@0.24.0
- @labre/store@0.24.0

## 0.23.3

### Patch Changes

- Release 0.23.3: ships the `LinkedDocCreationProvider` seam and the
  `@formicoidea` bundle-scope fix in a compiled build (0.23.2 was a source-only
  generator publish that breaks downstream `tsc`/build).
  - @labre/affine-model@0.23.3
  - @labre/global@0.23.3
  - @labre/std@0.23.3
  - @labre/store@0.23.3

## 0.23.2

### Patch Changes

- ee682da: Publish the `LinkedDocCreationProvider` seam (the edgeless "Create linked doc"
  injection point) and the `@formicoidea` bundle-scope fix. Forces a fresh,
  publishable version — npm 0.23.1 was a prior manual publish that predates these
  changes.
  - @labre/affine-model@0.23.2
  - @labre/global@0.23.2
  - @labre/std@0.23.2
  - @labre/store@0.23.2

## 0.23.1

### Patch Changes

- 1beb60e: feat(edgeless): injectable `LinkedDocCreationProvider`

  Adds a DI seam (mirrors `DocModeProvider`) so a host app can control how the
  edgeless "Create linked doc" action creates its new doc — e.g. to route creation
  through a persistence layer instead of an ephemeral in-workspace doc.
  `createLinkedDocFromEdgelessElements` resolves it via `std.getOptional` and falls
  back to the previous behaviour when no provider is registered.

  - @labre/affine-model@0.23.1
  - @labre/global@0.23.1
  - @labre/std@0.23.1
  - @labre/store@0.23.1

## 0.23.0

### Patch Changes

- 9014c87: Add a BPMN process framework (v1, lean) to the edgeless editor. A new
  `@labre/affine-gfx-bpmn` package adds a senior-toolbar BPMN button whose menu
  drops the core BPMN basics onto the canvas:

  - start event (thin green ring), end event (thick red ring), task (rounded
    rectangle with editable label) and exclusive gateway (diamond with an X) -
    all native shapes (editable stroke / fill / text, native resize);
  - a sequence-flow item that arms the native connector tool pre-styled solid
    with a filled triangle head;
  - a pool background container (rounded-rect frame + editable vertical name
    band), with a resize-lock toggle in its element toolbar.

  Visual style is "hybrid": spec-accurate shapes and line weights with accent
  colour only on the event rings. Wired behind a `bpmn` block flag (ships dark
  until the host enables it). Out of scope for v1: intermediate / parallel /
  inclusive gateways, message & association flows, pool lanes, sub-process, data
  objects and task-type icons.

- Updated dependencies [9014c87]
- Updated dependencies [c775151]
  - @labre/affine-model@0.23.0
  - @labre/global@0.23.0
  - @labre/std@0.23.0
  - @labre/store@0.23.0
