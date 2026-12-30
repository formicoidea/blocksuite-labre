# @labre/affine-block-image

## 6.0.0

### Patch Changes

- f23b469: A canvas block turned into another one (card, embed, iframe, linked or synced page, image, file, imported page, "Replace") keeps its depth, layer, "Hide for everyone", comments, connectors, and its group or frame, and one undo brings everything back. Its discussions are no longer resolved at the next opening, and a block converted in a group inside a frame no longer ends up in both. An image turned into a file card on the canvas keeps its position instead of falling to the origin with no size.

  Added to `@labre/affine-block-surface`: `replaceCanvasBlock`, which does all of it, and `handOver`, its connectors and container part.

  **Breaking change.** `@formicoidea/labre-core/blocks/surface` no longer exports `reassociateConnectorsCommand` or `reassociateConnectors`. For canvas conversions, call `replaceCanvasBlock(std, oldModel, flavour, props)` outside a transaction. It creates the replacement, transfers connector bindings and removes the old model. It returns the new block id or `null` if it declines the conversion. There is no direct replacement for rebinding connectors alone.

- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
  - @labre/affine-block-surface@6.0.0
  - @labre/affine-gfx-shape@6.0.0
  - @labre/affine-components@6.0.0
  - @labre/affine-widget-slash-menu@6.0.0
  - @labre/affine-ext-loader@6.0.0
  - @labre/affine-gfx-turbo-renderer@6.0.0
  - @labre/affine-model@6.0.0
  - @labre/affine-shared@6.0.0
  - @labre/global@6.0.0
  - @labre/std@6.0.0
  - @labre/store@6.0.0

## 5.7.0

### Patch Changes

- Updated dependencies [3e64245]
- Updated dependencies [42f50cc]
  - @labre/affine-shared@5.7.0
  - @labre/affine-components@5.7.0
  - @labre/affine-block-surface@5.7.0
  - @labre/affine-gfx-shape@5.7.0
  - @labre/affine-widget-slash-menu@5.7.0
  - @labre/affine-ext-loader@5.7.0
  - @labre/affine-gfx-turbo-renderer@5.7.0
  - @labre/affine-model@5.7.0
  - @labre/global@5.7.0
  - @labre/std@5.7.0
  - @labre/store@5.7.0

## 5.6.0

### Patch Changes

- 84064b6: An image resized inside a scaled note or text of the canvas is stored at the size drawn: in a note at 200 % it was stored twice as large (#921).
- d397e1b: Add a Mini app database view. Hosts opt in with `MiniAppConfigExtension({ views: true, pick, renderBody })` and connect each import to its view's source. Stored views stay readable without a host.

  Mini app blocks, views and insertion menus share a monochrome window icon. A view takes the imported title and follows replacements until renamed.

  The view keeps interaction and full screen on one row. Its optional menu offers replacement and a host-provided withdrawal action.

- 14e0596: A gesture that ends after the document turned read-only no longer half-writes: images and files are not uploaded for nothing, and the person is told nothing was imported when the lock came meanwhile; "Create linked page" and "Turn into linked page" no longer leave a page nothing links, nor announce it, and say that nothing was changed. The canvas note menu's image button answers again after an insertion that failed.
- Updated dependencies [7460efd]
- Updated dependencies [6541436]
- Updated dependencies [62b106b]
- Updated dependencies [8bddd1a]
- Updated dependencies [e08ed04]
- Updated dependencies [3a755ac]
- Updated dependencies [803555b]
- Updated dependencies [52eb6e3]
- Updated dependencies [d397e1b]
- Updated dependencies [df94deb]
- Updated dependencies [76012e7]
- Updated dependencies [ec36026]
- Updated dependencies [f93e341]
- Updated dependencies [c987b13]
- Updated dependencies [14e0596]
- Updated dependencies [63b654c]
- Updated dependencies [6eb3746]
  - @labre/affine-shared@5.6.0
  - @labre/affine-components@5.6.0
  - @labre/std@5.6.0
  - @labre/affine-model@5.6.0
  - @labre/store@5.6.0
  - @labre/affine-block-surface@5.6.0
  - @labre/affine-gfx-shape@5.6.0
  - @labre/affine-widget-slash-menu@5.6.0
  - @labre/affine-gfx-turbo-renderer@5.6.0
  - @labre/affine-ext-loader@5.6.0
  - @labre/global@5.6.0

## 5.5.1

### Patch Changes

- b0d7aa6: A drop holding images and other files now inserts all of them, the images as images and the rest as attachments, next to each other in the page and side by side on the canvas; before, the images were silently lost. A host's drop option can declare the files it takes with the new optional `FileDropOptions.accept`; an option without it behaves as before.
- Updated dependencies [4aa60d2]
- Updated dependencies [b0d7aa6]
- Updated dependencies [910f591]
  - @labre/affine-block-surface@5.5.1
  - @labre/affine-shared@5.5.1
  - @labre/affine-components@5.5.1
  - @labre/affine-gfx-shape@5.5.1
  - @labre/affine-widget-slash-menu@5.5.1
  - @labre/affine-ext-loader@5.5.1
  - @labre/affine-gfx-turbo-renderer@5.5.1
  - @labre/affine-model@5.5.1
  - @labre/global@5.5.1
  - @labre/std@5.5.1
  - @labre/store@5.5.1

## 5.5.0

### Patch Changes

- Updated dependencies [633bd04]
- Updated dependencies [633bd04]
  - @labre/affine-shared@5.5.0
  - @labre/affine-components@5.5.0
  - @labre/affine-block-surface@5.5.0
  - @labre/affine-gfx-shape@5.5.0
  - @labre/affine-widget-slash-menu@5.5.0
  - @labre/affine-ext-loader@5.5.0
  - @labre/affine-gfx-turbo-renderer@5.5.0
  - @labre/affine-model@5.5.0
  - @labre/global@5.5.0
  - @labre/std@5.5.0
  - @labre/store@5.5.0

## 5.4.0

### Patch Changes

- Updated dependencies [f29dd5c]
  - @labre/affine-components@5.4.0
  - @labre/affine-block-surface@5.4.0
  - @labre/affine-gfx-shape@5.4.0
  - @labre/affine-widget-slash-menu@5.4.0
  - @labre/affine-ext-loader@5.4.0
  - @labre/affine-gfx-turbo-renderer@5.4.0
  - @labre/affine-model@5.4.0
  - @labre/affine-shared@5.4.0
  - @labre/global@5.4.0
  - @labre/std@5.4.0
  - @labre/store@5.4.0

## 5.3.2

### Patch Changes

- b8b2315: A photo with no MIME type is now inserted as an image, not as an attachment card, when it is dropped (page or canvas), pasted on the canvas, picked from the basket or chosen in « Replace » (#853). Pasting such a file in a page still makes an attachment.
- Updated dependencies [968412a]
- Updated dependencies [68eb194]
- Updated dependencies [7ff308a]
- Updated dependencies [b8b2315]
  - @labre/std@5.3.2
  - @labre/affine-shared@5.3.2
  - @labre/affine-block-surface@5.3.2
  - @labre/affine-components@5.3.2
  - @labre/affine-gfx-shape@5.3.2
  - @labre/affine-gfx-turbo-renderer@5.3.2
  - @labre/affine-model@5.3.2
  - @labre/affine-widget-slash-menu@5.3.2
  - @labre/affine-ext-loader@5.3.2
  - @labre/global@5.3.2
  - @labre/store@5.3.2

## 5.3.1

### Patch Changes

- @labre/affine-block-surface@5.3.1
- @labre/affine-components@5.3.1
- @labre/affine-ext-loader@5.3.1
- @labre/affine-gfx-shape@5.3.1
- @labre/affine-gfx-turbo-renderer@5.3.1
- @labre/affine-model@5.3.1
- @labre/affine-shared@5.3.1
- @labre/affine-widget-slash-menu@5.3.1
- @labre/global@5.3.1
- @labre/std@5.3.1
- @labre/store@5.3.1

## 5.3.0

### Patch Changes

- Updated dependencies [dcde63d]
  - @labre/affine-components@5.3.0
  - @labre/affine-block-surface@5.3.0
  - @labre/affine-gfx-shape@5.3.0
  - @labre/affine-widget-slash-menu@5.3.0
  - @labre/affine-ext-loader@5.3.0
  - @labre/affine-gfx-turbo-renderer@5.3.0
  - @labre/affine-model@5.3.0
  - @labre/affine-shared@5.3.0
  - @labre/global@5.3.0
  - @labre/std@5.3.0
  - @labre/store@5.3.0

## 5.2.0

### Patch Changes

- @labre/affine-block-surface@5.2.0
- @labre/affine-components@5.2.0
- @labre/affine-ext-loader@5.2.0
- @labre/affine-gfx-shape@5.2.0
- @labre/affine-gfx-turbo-renderer@5.2.0
- @labre/affine-model@5.2.0
- @labre/affine-shared@5.2.0
- @labre/affine-widget-slash-menu@5.2.0
- @labre/global@5.2.0
- @labre/std@5.2.0
- @labre/store@5.2.0

## 5.1.0

### Patch Changes

- Updated dependencies [ed62500]
- Updated dependencies [5894256]
  - @labre/affine-shared@5.1.0
  - @labre/affine-model@5.1.0
  - @labre/affine-gfx-shape@5.1.0
  - @labre/affine-block-surface@5.1.0
  - @labre/affine-components@5.1.0
  - @labre/affine-widget-slash-menu@5.1.0
  - @labre/affine-ext-loader@5.1.0
  - @labre/affine-gfx-turbo-renderer@5.1.0
  - @labre/global@5.1.0
  - @labre/std@5.1.0
  - @labre/store@5.1.0

## 5.0.0

### Patch Changes

- a1349f2: A picked image whose file has no MIME type is now inserted instead of silently dropped (#842, port of toeverything/AFFiNE#16069). Some file pickers hand out files with an empty `type` (`showOpenFilePicker()` in the Android WebView, some HEIC/AVIF or extension-less files); `addImageBlocks`, `addSiblingImageBlocks` and `addImages` now recognise such a file from its first bytes and keep it as an image. Typed files behave as before.
- Updated dependencies [6094855]
- Updated dependencies [e925796]
  - @labre/global@5.0.0
  - @labre/affine-shared@5.0.0
  - @labre/affine-components@5.0.0
  - @labre/affine-gfx-shape@5.0.0
  - @labre/affine-block-surface@5.0.0
  - @labre/affine-ext-loader@5.0.0
  - @labre/affine-gfx-turbo-renderer@5.0.0
  - @labre/affine-model@5.0.0
  - @labre/affine-widget-slash-menu@5.0.0
  - @labre/std@5.0.0
  - @labre/store@5.0.0

## 4.12.0

### Patch Changes

- Updated dependencies [681d162]
- Updated dependencies [3824afb]
- Updated dependencies [83f4bb2]
  - @labre/affine-model@4.12.0
  - @labre/affine-shared@4.12.0
  - @labre/affine-block-surface@4.12.0
  - @labre/affine-components@4.12.0
  - @labre/affine-gfx-shape@4.12.0
  - @labre/affine-widget-slash-menu@4.12.0
  - @labre/affine-ext-loader@4.12.0
  - @labre/affine-gfx-turbo-renderer@4.12.0
  - @labre/global@4.12.0
  - @labre/std@4.12.0
  - @labre/store@4.12.0

## 4.11.0

### Patch Changes

- Updated dependencies [af6689a]
- Updated dependencies [ce29ba4]
  - @labre/global@4.11.0
  - @labre/affine-shared@4.11.0
  - @labre/affine-gfx-shape@4.11.0
  - @labre/affine-block-surface@4.11.0
  - @labre/affine-components@4.11.0
  - @labre/affine-ext-loader@4.11.0
  - @labre/affine-gfx-turbo-renderer@4.11.0
  - @labre/affine-model@4.11.0
  - @labre/affine-widget-slash-menu@4.11.0
  - @labre/std@4.11.0
  - @labre/store@4.11.0

## 4.10.0

### Patch Changes

- Updated dependencies [0c97886]
  - @labre/affine-gfx-shape@4.10.0
  - @labre/affine-block-surface@4.10.0
  - @labre/affine-components@4.10.0
  - @labre/affine-ext-loader@4.10.0
  - @labre/affine-gfx-turbo-renderer@4.10.0
  - @labre/affine-model@4.10.0
  - @labre/affine-shared@4.10.0
  - @labre/affine-widget-slash-menu@4.10.0
  - @labre/global@4.10.0
  - @labre/std@4.10.0
  - @labre/store@4.10.0

## 4.9.0

### Patch Changes

- Updated dependencies [b28f9e0]
- Updated dependencies [bff537a]
- Updated dependencies [bb2c36b]
- Updated dependencies [37b0fca]
- Updated dependencies [ece6a19]
- Updated dependencies [e032f67]
  - @labre/affine-shared@4.9.0
  - @labre/std@4.9.0
  - @labre/affine-components@4.9.0
  - @labre/affine-block-surface@4.9.0
  - @labre/affine-widget-slash-menu@4.9.0
  - @labre/affine-gfx-shape@4.9.0
  - @labre/affine-gfx-turbo-renderer@4.9.0
  - @labre/affine-model@4.9.0
  - @labre/affine-ext-loader@4.9.0
  - @labre/global@4.9.0
  - @labre/store@4.9.0

## 4.8.1

### Patch Changes

- @labre/affine-block-surface@4.8.1
- @labre/affine-components@4.8.1
- @labre/affine-ext-loader@4.8.1
- @labre/affine-gfx-shape@4.8.1
- @labre/affine-gfx-turbo-renderer@4.8.1
- @labre/affine-model@4.8.1
- @labre/affine-shared@4.8.1
- @labre/affine-widget-slash-menu@4.8.1
- @labre/global@4.8.1
- @labre/std@4.8.1
- @labre/store@4.8.1

## 4.8.0

### Patch Changes

- Updated dependencies [b687138]
- Updated dependencies [2564768]
  - @labre/affine-shared@4.8.0
  - @labre/std@4.8.0
  - @labre/affine-block-surface@4.8.0
  - @labre/affine-components@4.8.0
  - @labre/affine-gfx-shape@4.8.0
  - @labre/affine-widget-slash-menu@4.8.0
  - @labre/affine-gfx-turbo-renderer@4.8.0
  - @labre/affine-model@4.8.0
  - @labre/affine-ext-loader@4.8.0
  - @labre/global@4.8.0
  - @labre/store@4.8.0

## 4.7.0

### Minor Changes

- 14247c0: Headless, data-only exports for a host with no editor (a workspace connector writing a stored page):

  - `@labre/affine-block-surface/interchange` gains the legend layout and derivation, with no editor behind them: `legendElements`, `legendSectionsFor`, `legendPresenceOf`, `boardLegendAt`, `measureLegend`, `legendTagValueKey` and their types. `addLegend` and `legendFromCommands` now run on them, so a headless legend is the one the toolbar places.
  - `@labre/affine-gfx-wardley/interchange` exports `wardleyLegendElements(map, onMap, wording?)`: the Wardley legend `createBoardLegend` would place beside that map, as toolbox-contract elements (local ids, group last).
  - `@labre/affine-gfx-edgy/interchange` exports `edgyDynamicElements(at?, wording?)`: the board `edgy.insertDynamic` inserts, as toolbox-contract elements. One builder feeds both.
  - `@labre/affine-gfx-uml/interchange` exports `drawioDecoder({ maxBytes })`: `decodeDrawio` with the inflated-size ceiling lowered to the caller's budget. It fits the same `decode` hook, and `decodeDrawio` keeps its one-parameter shape. `XML_MAX_CHARACTERS` was already public on the surface `./interchange` entry.
  - `@labre/affine-block-image/store` exports `imageReplacementProps`, `ratioCrop`, `cropToBox`, `storedImageBox`, `pageImageProps` and the `CropRect` and `Box` types: the props « Replace » writes, as plain data. `replacementProps` delegates to it.
  - The database image cell resolves a value with no scheme (a blob id, the form an image block keeps in `sourceId`) through `store.blobSync` instead of handing it to `<img src>` raw. A URL renders as before. Any other scheme renders nothing.

### Patch Changes

- Updated dependencies [14247c0]
- Updated dependencies [5da6a9c]
- Updated dependencies [3c11be6]
  - @labre/affine-block-surface@4.7.0
  - @labre/affine-model@4.7.0
  - @labre/affine-gfx-shape@4.7.0
  - @labre/affine-components@4.7.0
  - @labre/affine-shared@4.7.0
  - @labre/affine-widget-slash-menu@4.7.0
  - @labre/affine-ext-loader@4.7.0
  - @labre/affine-gfx-turbo-renderer@4.7.0
  - @labre/global@4.7.0
  - @labre/std@4.7.0
  - @labre/store@4.7.0

## 4.6.1

### Patch Changes

- @labre/affine-block-surface@4.6.1
- @labre/affine-components@4.6.1
- @labre/affine-ext-loader@4.6.1
- @labre/affine-gfx-shape@4.6.1
- @labre/affine-gfx-turbo-renderer@4.6.1
- @labre/affine-model@4.6.1
- @labre/affine-shared@4.6.1
- @labre/affine-widget-slash-menu@4.6.1
- @labre/global@4.6.1
- @labre/std@4.6.1
- @labre/store@4.6.1

## 4.6.0

### Patch Changes

- @labre/affine-block-surface@4.6.0
- @labre/affine-components@4.6.0
- @labre/affine-ext-loader@4.6.0
- @labre/affine-gfx-shape@4.6.0
- @labre/affine-gfx-turbo-renderer@4.6.0
- @labre/affine-model@4.6.0
- @labre/affine-shared@4.6.0
- @labre/affine-widget-slash-menu@4.6.0
- @labre/global@4.6.0
- @labre/std@4.6.0
- @labre/store@4.6.0

## 4.5.0

### Patch Changes

- Updated dependencies [0473985]
  - @labre/affine-shared@4.5.0
  - @labre/affine-block-surface@4.5.0
  - @labre/affine-components@4.5.0
  - @labre/affine-gfx-shape@4.5.0
  - @labre/affine-widget-slash-menu@4.5.0
  - @labre/affine-ext-loader@4.5.0
  - @labre/affine-gfx-turbo-renderer@4.5.0
  - @labre/affine-model@4.5.0
  - @labre/global@4.5.0
  - @labre/std@4.5.0
  - @labre/store@4.5.0

## 4.4.0

### Patch Changes

- 67c493b: Importing a Notion HTML export no longer turns user avatars into image
  blocks. Notion exports a person (a database person cell, a "created by"
  property, a mention) as a small `img.user-icon` beside the name; the importer
  now skips that image and keeps the name. Other images import as before.
  Fixes #734 (upstream toeverything/AFFiNE#15899).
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

- Updated dependencies [67c493b]
- Updated dependencies [098a74a]
- Updated dependencies [098a74a]
- Updated dependencies [53d49a9]
- Updated dependencies [f7584b1]
- Updated dependencies [9416f0c]
- Updated dependencies [1bd38b0]
  - @labre/affine-components@4.4.0
  - @labre/std@4.4.0
  - @labre/affine-shared@4.4.0
  - @labre/store@4.4.0
  - @labre/affine-block-surface@4.4.0
  - @labre/affine-gfx-shape@4.4.0
  - @labre/affine-widget-slash-menu@4.4.0
  - @labre/affine-gfx-turbo-renderer@4.4.0
  - @labre/affine-model@4.4.0
  - @labre/affine-ext-loader@4.4.0
  - @labre/global@4.4.0

## 4.3.0

### Patch Changes

- Updated dependencies [bba6fbd]
  - @labre/affine-components@4.3.0
  - @labre/affine-block-surface@4.3.0
  - @labre/affine-gfx-shape@4.3.0
  - @labre/affine-widget-slash-menu@4.3.0
  - @labre/affine-ext-loader@4.3.0
  - @labre/affine-gfx-turbo-renderer@4.3.0
  - @labre/affine-model@4.3.0
  - @labre/affine-shared@4.3.0
  - @labre/global@4.3.0
  - @labre/std@4.3.0
  - @labre/store@4.3.0

## 4.2.0

### Patch Changes

- Updated dependencies [82c5534]
- Updated dependencies [53b75d4]
- Updated dependencies [53b75d4]
- Updated dependencies [99eeeb9]
- Updated dependencies [ab0b3ec]
- Updated dependencies [62dd689]
- Updated dependencies [1cb683c]
- Updated dependencies [f7cba5d]
- Updated dependencies [5a66cd7]
  - @labre/affine-gfx-shape@4.2.0
  - @labre/std@4.2.0
  - @labre/affine-shared@4.2.0
  - @labre/affine-components@4.2.0
  - @labre/affine-block-surface@4.2.0
  - @labre/affine-gfx-turbo-renderer@4.2.0
  - @labre/affine-model@4.2.0
  - @labre/affine-widget-slash-menu@4.2.0
  - @labre/affine-ext-loader@4.2.0
  - @labre/global@4.2.0
  - @labre/store@4.2.0

## 4.1.0

### Patch Changes

- 55d12e4: Edgeless toolbar keyboard model (#679, ADR 0054). The canvas toolbar is one
  `role="toolbar"` named by the new key `com.labre.edgeless-toolbar.name`
  ("Canvas tools"), with one Tab stop: the active tool's button, through a roving
  `tabindex`. One Tab from the canvas reaches it, notes or not; Shift+Tab from
  the toolbar goes back to the canvas. The canvas keeps Tab while a text is
  edited or a single mind map node is selected. While a toolbar button holds the
  keyboard focus, the toolbar takes its own keys only: ←/→ walk every button and
  page the senior row, Home/End go to the ends, Enter and Space press the button
  exactly as a click does (once, even when held), Escape closes what the button
  opened and gives it the focus back, or gives the canvas the keyboard. Every
  other key (Delete, letters, shortcuts) still reaches the canvas. A mouse click
  never puts the focus on a button, so after a click every key is the canvas's,
  as before. A press that only picks a tool (the eraser) gives the canvas the
  keyboard back.

  A menu opened from the keyboard (a framework's commands, the frame, connector,
  pen, note, shape and mind map options) takes the keyboard on its first
  control: the arrows walk a group of controls, Tab and Shift+Tab move between
  groups (types, widths, colours) and, past the last, close the menu and return
  to its button, as Escape does. Enter or Space press a control as a click does,
  and the menu then does what it does after that click: gone, the canvas has the
  keys; still open (an option such as a shape type or Pen / Highlighter), the
  focus stays on the control — unless a key or a click came first, which keeps
  its own move. Escape after picking a mind map style drops it and gives the
  select tool back, as it does with the mouse. A menu opened with the mouse
  moves no focus, and a click in a menu the keyboard visited is the click it
  was before. The
  menus' buttons are named from their tooltip (each mind map style by its own
  name) and the chosen option is announced as pressed (`aria-pressed`, through
  the new `pressed` property of `edgeless-tool-icon-button`).

  The discrete `affine-slider` (line widths, the note's corner radius) is now an
  ARIA slider and a Tab stop everywhere it is drawn — the brush and highlighter
  element toolbars, the connector's and the shape's line width, the note's
  corner radius: the arrows step it point to point, Home and End go to its ends.
  It is named by its new `label` property, which every use in the library
  passes; a host that renders `affine-slider` itself should pass one too.

  The pager arrows keep their names ("Next tools", "Previous tools") and their
  tooltip still previews the tool they bring in; a click closes that preview
  until the pointer leaves the arrow, where it used to stay shown, stale, over a
  resting pointer. Keyboard focus draws the same 2px ring as the Alt+←/→
  highlight, which stays as a shortcut from the canvas.

- Updated dependencies [6d7a084]
- Updated dependencies [84c6752]
- Updated dependencies [55d12e4]
- Updated dependencies [f92920b]
- Updated dependencies [1d9baf6]
- Updated dependencies [f54c196]
- Updated dependencies [bd9ba02]
- Updated dependencies [810c0ed]
  - @labre/affine-components@4.1.0
  - @labre/affine-gfx-shape@4.1.0
  - @labre/affine-shared@4.1.0
  - @labre/std@4.1.0
  - @labre/affine-block-surface@4.1.0
  - @labre/affine-gfx-turbo-renderer@4.1.0
  - @labre/affine-widget-slash-menu@4.1.0
  - @labre/affine-model@4.1.0
  - @labre/affine-ext-loader@4.1.0
  - @labre/global@4.1.0
  - @labre/store@4.1.0

## 4.0.0

### Patch Changes

- Updated dependencies [4575d50]
- Updated dependencies [a5a067f]
- Updated dependencies [1ede10d]
  - @labre/store@4.0.0
  - @labre/affine-shared@4.0.0
  - @labre/affine-block-surface@4.0.0
  - @labre/affine-components@4.0.0
  - @labre/affine-ext-loader@4.0.0
  - @labre/affine-gfx-shape@4.0.0
  - @labre/affine-gfx-turbo-renderer@4.0.0
  - @labre/affine-model@4.0.0
  - @labre/affine-widget-slash-menu@4.0.0
  - @labre/std@4.0.0
  - @labre/global@4.0.0

## 3.5.0

### Patch Changes

- Updated dependencies [3fd7f03]
- Updated dependencies [d19e52a]
- Updated dependencies [d19e52a]
- Updated dependencies [d19e52a]
- Updated dependencies [d19e52a]
- Updated dependencies [d19e52a]
- Updated dependencies [d19e52a]
- Updated dependencies [d19e52a]
- Updated dependencies [d19e52a]
- Updated dependencies [d19e52a]
  - @labre/std@3.5.0
  - @labre/affine-shared@3.5.0
  - @labre/affine-components@3.5.0
  - @labre/affine-block-surface@3.5.0
  - @labre/affine-gfx-shape@3.5.0
  - @labre/affine-gfx-turbo-renderer@3.5.0
  - @labre/affine-model@3.5.0
  - @labre/affine-widget-slash-menu@3.5.0
  - @labre/affine-ext-loader@3.5.0
  - @labre/global@3.5.0
  - @labre/store@3.5.0

## 3.4.0

### Patch Changes

- Updated dependencies [f0ccba0]
  - @labre/affine-components@3.4.0
  - @labre/affine-block-surface@3.4.0
  - @labre/affine-gfx-shape@3.4.0
  - @labre/affine-widget-slash-menu@3.4.0
  - @labre/affine-ext-loader@3.4.0
  - @labre/affine-gfx-turbo-renderer@3.4.0
  - @labre/affine-model@3.4.0
  - @labre/affine-shared@3.4.0
  - @labre/global@3.4.0
  - @labre/std@3.4.0
  - @labre/store@3.4.0

## 3.3.0

### Patch Changes

- Updated dependencies [09a0c0b]
  - @labre/std@3.3.0
  - @labre/affine-shared@3.3.0
  - @labre/affine-block-surface@3.3.0
  - @labre/affine-components@3.3.0
  - @labre/affine-gfx-shape@3.3.0
  - @labre/affine-gfx-turbo-renderer@3.3.0
  - @labre/affine-model@3.3.0
  - @labre/affine-widget-slash-menu@3.3.0
  - @labre/affine-ext-loader@3.3.0
  - @labre/global@3.3.0
  - @labre/store@3.3.0

## 3.2.0

### Patch Changes

- @labre/affine-block-surface@3.2.0
- @labre/affine-components@3.2.0
- @labre/affine-ext-loader@3.2.0
- @labre/affine-gfx-shape@3.2.0
- @labre/affine-gfx-turbo-renderer@3.2.0
- @labre/affine-model@3.2.0
- @labre/affine-shared@3.2.0
- @labre/affine-widget-slash-menu@3.2.0
- @labre/global@3.2.0
- @labre/std@3.2.0
- @labre/store@3.2.0

## 3.1.0

### Patch Changes

- Updated dependencies [6181857]
  - @labre/affine-shared@3.1.0
  - @labre/affine-block-surface@3.1.0
  - @labre/affine-components@3.1.0
  - @labre/affine-gfx-shape@3.1.0
  - @labre/affine-widget-slash-menu@3.1.0
  - @labre/affine-ext-loader@3.1.0
  - @labre/affine-gfx-turbo-renderer@3.1.0
  - @labre/affine-model@3.1.0
  - @labre/global@3.1.0
  - @labre/std@3.1.0
  - @labre/store@3.1.0

## 3.0.0

### Minor Changes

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

- Updated dependencies [0d3dac4]
- Updated dependencies [0610ec1]
- Updated dependencies [260fcd6]
- Updated dependencies [ee98d7e]
- Updated dependencies [56c1183]
- Updated dependencies [3dd3c9f]
  - @labre/affine-shared@3.0.0
  - @labre/global@3.0.0
  - @labre/affine-components@3.0.0
  - @labre/affine-block-surface@3.0.0
  - @labre/affine-gfx-shape@3.0.0
  - @labre/affine-widget-slash-menu@3.0.0
  - @labre/affine-ext-loader@3.0.0
  - @labre/affine-gfx-turbo-renderer@3.0.0
  - @labre/affine-model@3.0.0
  - @labre/std@3.0.0
  - @labre/store@3.0.0

## 2.5.0

### Patch Changes

- @labre/affine-block-surface@2.5.0
- @labre/affine-components@2.5.0
- @labre/affine-ext-loader@2.5.0
- @labre/affine-gfx-shape@2.5.0
- @labre/affine-gfx-turbo-renderer@2.5.0
- @labre/affine-model@2.5.0
- @labre/affine-shared@2.5.0
- @labre/affine-widget-slash-menu@2.5.0
- @labre/global@2.5.0
- @labre/std@2.5.0
- @labre/store@2.5.0

## 2.4.1

### Patch Changes

- @labre/affine-block-surface@2.4.1
- @labre/affine-components@2.4.1
- @labre/affine-ext-loader@2.4.1
- @labre/affine-gfx-shape@2.4.1
- @labre/affine-gfx-turbo-renderer@2.4.1
- @labre/affine-model@2.4.1
- @labre/affine-shared@2.4.1
- @labre/affine-widget-slash-menu@2.4.1
- @labre/global@2.4.1
- @labre/std@2.4.1
- @labre/store@2.4.1

## 2.4.0

### Patch Changes

- @labre/affine-block-surface@2.4.0
- @labre/affine-components@2.4.0
- @labre/affine-ext-loader@2.4.0
- @labre/affine-gfx-shape@2.4.0
- @labre/affine-gfx-turbo-renderer@2.4.0
- @labre/affine-model@2.4.0
- @labre/affine-shared@2.4.0
- @labre/affine-widget-slash-menu@2.4.0
- @labre/global@2.4.0
- @labre/std@2.4.0
- @labre/store@2.4.0

## 2.3.3

### Patch Changes

- @labre/affine-block-surface@2.3.3
- @labre/affine-components@2.3.3
- @labre/affine-ext-loader@2.3.3
- @labre/affine-gfx-shape@2.3.3
- @labre/affine-gfx-turbo-renderer@2.3.3
- @labre/affine-model@2.3.3
- @labre/affine-shared@2.3.3
- @labre/affine-widget-slash-menu@2.3.3
- @labre/global@2.3.3
- @labre/std@2.3.3
- @labre/store@2.3.3

## 2.3.2

### Patch Changes

- @labre/affine-block-surface@2.3.2
- @labre/affine-components@2.3.2
- @labre/affine-ext-loader@2.3.2
- @labre/affine-gfx-shape@2.3.2
- @labre/affine-gfx-turbo-renderer@2.3.2
- @labre/affine-model@2.3.2
- @labre/affine-shared@2.3.2
- @labre/affine-widget-slash-menu@2.3.2
- @labre/global@2.3.2
- @labre/std@2.3.2
- @labre/store@2.3.2

## 2.3.1

### Patch Changes

- @labre/affine-block-surface@2.3.1
- @labre/affine-components@2.3.1
- @labre/affine-ext-loader@2.3.1
- @labre/affine-gfx-shape@2.3.1
- @labre/affine-gfx-turbo-renderer@2.3.1
- @labre/affine-model@2.3.1
- @labre/affine-shared@2.3.1
- @labre/affine-widget-slash-menu@2.3.1
- @labre/global@2.3.1
- @labre/std@2.3.1
- @labre/store@2.3.1

## 2.3.0

### Patch Changes

- @labre/affine-block-surface@2.3.0
- @labre/affine-components@2.3.0
- @labre/affine-ext-loader@2.3.0
- @labre/affine-gfx-shape@2.3.0
- @labre/affine-gfx-turbo-renderer@2.3.0
- @labre/affine-model@2.3.0
- @labre/affine-shared@2.3.0
- @labre/affine-widget-slash-menu@2.3.0
- @labre/global@2.3.0
- @labre/std@2.3.0
- @labre/store@2.3.0

## 2.2.1

### Patch Changes

- @labre/affine-block-surface@2.2.1
- @labre/affine-components@2.2.1
- @labre/affine-ext-loader@2.2.1
- @labre/affine-gfx-shape@2.2.1
- @labre/affine-gfx-turbo-renderer@2.2.1
- @labre/affine-model@2.2.1
- @labre/affine-shared@2.2.1
- @labre/affine-widget-slash-menu@2.2.1
- @labre/global@2.2.1
- @labre/std@2.2.1
- @labre/store@2.2.1

## 2.2.0

### Patch Changes

- @labre/affine-block-surface@2.2.0
- @labre/affine-components@2.2.0
- @labre/affine-ext-loader@2.2.0
- @labre/affine-gfx-shape@2.2.0
- @labre/affine-gfx-turbo-renderer@2.2.0
- @labre/affine-model@2.2.0
- @labre/affine-shared@2.2.0
- @labre/affine-widget-slash-menu@2.2.0
- @labre/global@2.2.0
- @labre/std@2.2.0
- @labre/store@2.2.0

## 2.1.3

### Patch Changes

- @labre/affine-block-surface@2.1.3
- @labre/affine-components@2.1.3
- @labre/affine-ext-loader@2.1.3
- @labre/affine-gfx-shape@2.1.3
- @labre/affine-gfx-turbo-renderer@2.1.3
- @labre/affine-model@2.1.3
- @labre/affine-shared@2.1.3
- @labre/affine-widget-slash-menu@2.1.3
- @labre/global@2.1.3
- @labre/std@2.1.3
- @labre/store@2.1.3

## 2.1.2

### Patch Changes

- @labre/affine-block-surface@2.1.2
- @labre/affine-components@2.1.2
- @labre/affine-ext-loader@2.1.2
- @labre/affine-gfx-shape@2.1.2
- @labre/affine-gfx-turbo-renderer@2.1.2
- @labre/affine-model@2.1.2
- @labre/affine-shared@2.1.2
- @labre/affine-widget-slash-menu@2.1.2
- @labre/global@2.1.2
- @labre/std@2.1.2
- @labre/store@2.1.2

## 2.1.1

### Patch Changes

- @labre/affine-block-surface@2.1.1
- @labre/affine-components@2.1.1
- @labre/affine-ext-loader@2.1.1
- @labre/affine-gfx-shape@2.1.1
- @labre/affine-gfx-turbo-renderer@2.1.1
- @labre/affine-model@2.1.1
- @labre/affine-shared@2.1.1
- @labre/affine-widget-slash-menu@2.1.1
- @labre/global@2.1.1
- @labre/std@2.1.1
- @labre/store@2.1.1

## 2.1.0

### Patch Changes

- @labre/affine-block-surface@2.1.0
- @labre/affine-components@2.1.0
- @labre/affine-ext-loader@2.1.0
- @labre/affine-gfx-shape@2.1.0
- @labre/affine-gfx-turbo-renderer@2.1.0
- @labre/affine-model@2.1.0
- @labre/affine-shared@2.1.0
- @labre/affine-widget-slash-menu@2.1.0
- @labre/global@2.1.0
- @labre/std@2.1.0
- @labre/store@2.1.0

## 2.0.1

### Patch Changes

- @labre/affine-block-surface@2.0.1
- @labre/affine-components@2.0.1
- @labre/affine-ext-loader@2.0.1
- @labre/affine-gfx-shape@2.0.1
- @labre/affine-gfx-turbo-renderer@2.0.1
- @labre/affine-model@2.0.1
- @labre/affine-shared@2.0.1
- @labre/affine-widget-slash-menu@2.0.1
- @labre/global@2.0.1
- @labre/std@2.0.1
- @labre/store@2.0.1

## 2.0.0

### Patch Changes

- @labre/affine-block-surface@2.0.0
- @labre/affine-components@2.0.0
- @labre/affine-ext-loader@2.0.0
- @labre/affine-gfx-shape@2.0.0
- @labre/affine-gfx-turbo-renderer@2.0.0
- @labre/affine-model@2.0.0
- @labre/affine-shared@2.0.0
- @labre/affine-widget-slash-menu@2.0.0
- @labre/global@2.0.0
- @labre/std@2.0.0
- @labre/store@2.0.0

## 1.1.0

### Patch Changes

- @labre/affine-block-surface@1.1.0
- @labre/affine-components@1.1.0
- @labre/affine-ext-loader@1.1.0
- @labre/affine-gfx-shape@1.1.0
- @labre/affine-gfx-turbo-renderer@1.1.0
- @labre/affine-model@1.1.0
- @labre/affine-shared@1.1.0
- @labre/affine-widget-slash-menu@1.1.0
- @labre/global@1.1.0
- @labre/std@1.1.0
- @labre/store@1.1.0

## 1.0.0

### Patch Changes

- @labre/affine-block-surface@1.0.0
- @labre/affine-components@1.0.0
- @labre/affine-ext-loader@1.0.0
- @labre/affine-gfx-shape@1.0.0
- @labre/affine-gfx-turbo-renderer@1.0.0
- @labre/affine-model@1.0.0
- @labre/affine-shared@1.0.0
- @labre/affine-widget-slash-menu@1.0.0
- @labre/global@1.0.0
- @labre/std@1.0.0
- @labre/store@1.0.0

## 0.61.0

### Patch Changes

- @labre/affine-block-surface@0.61.0
- @labre/affine-components@0.61.0
- @labre/affine-ext-loader@0.61.0
- @labre/affine-gfx-shape@0.61.0
- @labre/affine-gfx-turbo-renderer@0.61.0
- @labre/affine-model@0.61.0
- @labre/affine-shared@0.61.0
- @labre/affine-widget-slash-menu@0.61.0
- @labre/global@0.61.0
- @labre/std@0.61.0
- @labre/store@0.61.0

## 0.60.0

### Patch Changes

- @labre/affine-block-surface@0.60.0
- @labre/affine-components@0.60.0
- @labre/affine-ext-loader@0.60.0
- @labre/affine-gfx-shape@0.60.0
- @labre/affine-gfx-turbo-renderer@0.60.0
- @labre/affine-model@0.60.0
- @labre/affine-shared@0.60.0
- @labre/affine-widget-slash-menu@0.60.0
- @labre/global@0.60.0
- @labre/std@0.60.0
- @labre/store@0.60.0

## 0.59.0

### Patch Changes

- @labre/affine-block-surface@0.59.0
- @labre/affine-components@0.59.0
- @labre/affine-ext-loader@0.59.0
- @labre/affine-gfx-shape@0.59.0
- @labre/affine-gfx-turbo-renderer@0.59.0
- @labre/affine-model@0.59.0
- @labre/affine-shared@0.59.0
- @labre/affine-widget-slash-menu@0.59.0
- @labre/global@0.59.0
- @labre/std@0.59.0
- @labre/store@0.59.0

## 0.58.0

### Patch Changes

- @labre/affine-block-surface@0.57.0
- @labre/affine-components@0.57.0
- @labre/affine-ext-loader@0.57.0
- @labre/affine-gfx-turbo-renderer@0.57.0
- @labre/affine-model@0.57.0
- @labre/affine-shared@0.57.0
- @labre/affine-widget-slash-menu@0.57.0
- @labre/global@0.57.0
- @labre/std@0.57.0
- @labre/store@0.57.0

## 0.56.0

### Patch Changes

- Updated dependencies [4b760e7]
  - @labre/store@0.56.0
  - @labre/affine-block-surface@0.56.0
  - @labre/affine-components@0.56.0
  - @labre/affine-ext-loader@0.56.0
  - @labre/affine-gfx-turbo-renderer@0.56.0
  - @labre/affine-model@0.56.0
  - @labre/affine-shared@0.56.0
  - @labre/affine-widget-slash-menu@0.56.0
  - @labre/std@0.56.0
  - @labre/global@0.56.0

## 0.55.0

### Patch Changes

- @labre/affine-block-surface@0.55.0
- @labre/affine-components@0.55.0
- @labre/affine-ext-loader@0.55.0
- @labre/affine-gfx-turbo-renderer@0.55.0
- @labre/affine-model@0.55.0
- @labre/affine-shared@0.55.0
- @labre/affine-widget-slash-menu@0.55.0
- @labre/global@0.55.0
- @labre/std@0.55.0
- @labre/store@0.55.0

## 0.54.0

### Patch Changes

- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
  - @labre/affine-block-surface@0.54.0
  - @labre/affine-shared@0.54.0
  - @labre/affine-components@0.54.0
  - @labre/affine-widget-slash-menu@0.54.0
  - @labre/affine-ext-loader@0.54.0
  - @labre/affine-gfx-turbo-renderer@0.54.0
  - @labre/affine-model@0.54.0
  - @labre/global@0.54.0
  - @labre/std@0.54.0
  - @labre/store@0.54.0

## 0.53.0

### Patch Changes

- Updated dependencies [3d9e204]
  - @labre/affine-shared@0.53.0
  - @labre/affine-block-surface@0.53.0
  - @labre/affine-components@0.53.0
  - @labre/affine-widget-slash-menu@0.53.0
  - @labre/affine-ext-loader@0.53.0
  - @labre/affine-gfx-turbo-renderer@0.53.0
  - @labre/affine-model@0.53.0
  - @labre/global@0.53.0
  - @labre/std@0.53.0
  - @labre/store@0.53.0

## 0.52.0

### Patch Changes

- Updated dependencies [2124f31]
  - @labre/affine-shared@0.52.0
  - @labre/affine-block-surface@0.52.0
  - @labre/affine-components@0.52.0
  - @labre/affine-widget-slash-menu@0.52.0
  - @labre/affine-ext-loader@0.52.0
  - @labre/affine-gfx-turbo-renderer@0.52.0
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

- e043634: Crop an image, on a page and on the canvas (ADR 0037). The image toolbar gains « Crop » with four presets — Free, 16:9, 4:3, 1:1 — and « Original image » once a crop exists. A preset writes the largest centred window of its ratio and opens the crop frame; in the frame, drag the window to move it and a corner to resize it (the ratio is held unless free); Escape, Enter or a press elsewhere closes it. Each drag is one undo step, nothing is written when nothing changed, and nothing at all on a readonly page. The crop is a view: the image's bytes and `sourceId` never change, and « Original image » removes it.

  Stored format: `affine:image` gains one optional `crop` prop (`{ x, y, w, h, mask? }`, normalised to the source, `mask` an append-only token), default `undefined`, never written on load. Read it with the new `readImageCrop` (a damaged value reads as the whole image); `imageCropSourceRect` gives the source rectangle a raster export draws. On the canvas the box (`xywh`) is the visible part and moves with the crop in the same transaction; on a page `width`/`height` keep describing the whole picture. A client before this change shows the whole image (stretched into the cropped box on the canvas) and keeps the key. The canvas PNG/PDF export, the canvas clipboard and a page image dropped on the canvas honour the crop. New keys: `com.labre.image.toolbar.crop`, `com.labre.image.toolbar.crop.free`, `com.labre.image.toolbar.crop.ratio-16-9`, `com.labre.image.toolbar.crop.ratio-4-3`, `com.labre.image.toolbar.crop.ratio-1-1`, `com.labre.image.toolbar.crop.original`.

### Patch Changes

- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
  - @labre/affine-shared@0.51.0
  - @labre/affine-block-surface@0.51.0
  - @labre/affine-model@0.51.0
  - @labre/affine-components@0.51.0
  - @labre/affine-widget-slash-menu@0.51.0
  - @labre/affine-ext-loader@0.51.0
  - @labre/affine-gfx-turbo-renderer@0.51.0
  - @labre/global@0.51.0
  - @labre/std@0.51.0
  - @labre/store@0.51.0

## 0.50.0

### Patch Changes

- Updated dependencies [f3582d9]
- Updated dependencies [f3582d9]
- Updated dependencies [f3582d9]
  - @labre/affine-components@0.50.0
  - @labre/affine-model@0.50.0
  - @labre/affine-shared@0.50.0
  - @labre/affine-block-surface@0.50.0
  - @labre/affine-widget-slash-menu@0.50.0
  - @labre/affine-ext-loader@0.50.0
  - @labre/affine-gfx-turbo-renderer@0.50.0
  - @labre/global@0.50.0
  - @labre/std@0.50.0
  - @labre/store@0.50.0

## 0.49.0

### Patch Changes

- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
  - @labre/affine-components@0.49.0
  - @labre/affine-shared@0.49.0
  - @labre/affine-model@0.49.0
  - @labre/affine-block-surface@0.49.0
  - @labre/affine-widget-slash-menu@0.49.0
  - @labre/affine-ext-loader@0.49.0
  - @labre/affine-gfx-turbo-renderer@0.49.0
  - @labre/global@0.49.0
  - @labre/std@0.49.0
  - @labre/store@0.49.0

## 0.48.0

### Patch Changes

- Updated dependencies [846e42c]
- Updated dependencies [846e42c]
  - @labre/affine-shared@0.48.0
  - @labre/affine-block-surface@0.48.0
  - @labre/affine-components@0.48.0
  - @labre/affine-widget-slash-menu@0.48.0
  - @labre/affine-ext-loader@0.48.0
  - @labre/affine-gfx-turbo-renderer@0.48.0
  - @labre/affine-model@0.48.0
  - @labre/global@0.48.0
  - @labre/std@0.48.0
  - @labre/store@0.48.0

## 0.47.1

### Patch Changes

- Updated dependencies [c22a43d]
- Updated dependencies [d796aed]
  - @labre/affine-block-surface@0.47.1
  - @labre/affine-components@0.47.1
  - @labre/affine-shared@0.47.1
  - @labre/affine-widget-slash-menu@0.47.1
  - @labre/affine-ext-loader@0.47.1
  - @labre/affine-gfx-turbo-renderer@0.47.1
  - @labre/affine-model@0.47.1
  - @labre/global@0.47.1
  - @labre/std@0.47.1
  - @labre/store@0.47.1

## 0.47.0

### Patch Changes

- Updated dependencies [9318a00]
- Updated dependencies [9318a00]
  - @labre/affine-shared@0.47.0
  - @labre/std@0.47.0
  - @labre/affine-block-surface@0.47.0
  - @labre/affine-components@0.47.0
  - @labre/affine-widget-slash-menu@0.47.0
  - @labre/affine-gfx-turbo-renderer@0.47.0
  - @labre/affine-model@0.47.0
  - @labre/affine-ext-loader@0.47.0
  - @labre/global@0.47.0
  - @labre/store@0.47.0

## 0.46.2

### Patch Changes

- Updated dependencies [cc86d33]
  - @labre/affine-shared@0.46.2
  - @labre/affine-components@0.46.2
  - @labre/affine-block-surface@0.46.2
  - @labre/affine-widget-slash-menu@0.46.2
  - @labre/affine-ext-loader@0.46.2
  - @labre/affine-gfx-turbo-renderer@0.46.2
  - @labre/affine-model@0.46.2
  - @labre/global@0.46.2
  - @labre/std@0.46.2
  - @labre/store@0.46.2

## 0.46.1

### Patch Changes

- @labre/affine-block-surface@0.46.1
- @labre/affine-components@0.46.1
- @labre/affine-ext-loader@0.46.1
- @labre/affine-gfx-turbo-renderer@0.46.1
- @labre/affine-model@0.46.1
- @labre/affine-shared@0.46.1
- @labre/affine-widget-slash-menu@0.46.1
- @labre/global@0.46.1
- @labre/std@0.46.1
- @labre/store@0.46.1

## 0.46.0

### Patch Changes

- Updated dependencies [f076627]
  - @labre/affine-shared@0.46.0
  - @labre/affine-block-surface@0.46.0
  - @labre/affine-components@0.46.0
  - @labre/affine-widget-slash-menu@0.46.0
  - @labre/affine-ext-loader@0.46.0
  - @labre/affine-gfx-turbo-renderer@0.46.0
  - @labre/affine-model@0.46.0
  - @labre/global@0.46.0
  - @labre/std@0.46.0
  - @labre/store@0.46.0

## 0.45.1

### Patch Changes

- Updated dependencies [ffe75a2]
  - @labre/affine-shared@0.45.1
  - @labre/affine-block-surface@0.45.1
  - @labre/affine-components@0.45.1
  - @labre/affine-widget-slash-menu@0.45.1
  - @labre/affine-ext-loader@0.45.1
  - @labre/affine-gfx-turbo-renderer@0.45.1
  - @labre/affine-model@0.45.1
  - @labre/global@0.45.1
  - @labre/std@0.45.1
  - @labre/store@0.45.1

## 0.45.0

### Patch Changes

- Updated dependencies [aab35cf]
- Updated dependencies [bfce95b]
- Updated dependencies [77998d4]
- Updated dependencies [1e1a703]
- Updated dependencies [6fd3606]
- Updated dependencies [aa245ce]
  - @labre/affine-shared@0.45.0
  - @labre/affine-components@0.45.0
  - @labre/std@0.45.0
  - @labre/affine-block-surface@0.45.0
  - @labre/affine-widget-slash-menu@0.45.0
  - @labre/affine-gfx-turbo-renderer@0.45.0
  - @labre/affine-model@0.45.0
  - @labre/affine-ext-loader@0.45.0
  - @labre/global@0.45.0
  - @labre/store@0.45.0

## 0.44.0

### Patch Changes

- 2908a50: With user layers (unreleased), a frame drawn with the frame tool, made from the
  selection (`f`), placed from the frame menu presets or the surface-ref slash
  menu now lands in the viewer's active layer instead of always in the default
  layer, keeping the index the frame stacking rules give it. A template insertion
  and images or attachments put on the canvas land in the active layer too, as
  ADR 0031 §6 says. With only the default layer, nothing new is written.
- Updated dependencies [38c4a78]
- Updated dependencies [1ab40a5]
- Updated dependencies [c982522]
- Updated dependencies [a7c4643]
- Updated dependencies [871e571]
- Updated dependencies [e13b46e]
- Updated dependencies [68242dc]
- Updated dependencies [11a7710]
- Updated dependencies [11a7710]
- Updated dependencies [4d12815]
- Updated dependencies [2f4df91]
- Updated dependencies [2447500]
- Updated dependencies [5918f84]
- Updated dependencies [900dade]
- Updated dependencies [dc738fa]
- Updated dependencies [e677a3b]
- Updated dependencies [8ce6769]
- Updated dependencies [c4cfd0e]
- Updated dependencies [2908a50]
- Updated dependencies [dfc4baa]
- Updated dependencies [c6ab710]
- Updated dependencies [dfc4baa]
- Updated dependencies [4d12815]
- Updated dependencies [e13b46e]
- Updated dependencies [83fc2d3]
- Updated dependencies [066b754]
- Updated dependencies [33e4341]
  - @labre/affine-block-surface@0.44.0
  - @labre/affine-shared@0.44.0
  - @labre/std@0.44.0
  - @labre/affine-model@0.44.0
  - @labre/affine-components@0.44.0
  - @labre/affine-block-note@0.44.0
  - @labre/affine-widget-slash-menu@0.44.0
  - @labre/affine-gfx-turbo-renderer@0.44.0
  - @labre/affine-ext-loader@0.44.0
  - @labre/global@0.44.0
  - @labre/store@0.44.0

## 0.43.1

### Patch Changes

- Updated dependencies [2602909]
  - @labre/affine-shared@0.43.1
  - @labre/affine-model@0.43.1
  - @labre/affine-block-note@0.43.1
  - @labre/affine-block-surface@0.43.1
  - @labre/affine-components@0.43.1
  - @labre/affine-widget-slash-menu@0.43.1
  - @labre/affine-ext-loader@0.43.1
  - @labre/affine-gfx-turbo-renderer@0.43.1
  - @labre/global@0.43.1
  - @labre/std@0.43.1
  - @labre/store@0.43.1

## 0.43.0

### Patch Changes

- Updated dependencies [da68dbb]
- Updated dependencies [72f7282]
- Updated dependencies [8f54236]
- Updated dependencies [f1a4af7]
- Updated dependencies [8a927dd]
  - @labre/affine-shared@0.43.0
  - @labre/affine-block-surface@0.43.0
  - @labre/affine-components@0.43.0
  - @labre/affine-widget-slash-menu@0.43.0
  - @labre/affine-block-note@0.43.0
  - @labre/affine-ext-loader@0.43.0
  - @labre/affine-gfx-turbo-renderer@0.43.0
  - @labre/affine-model@0.43.0
  - @labre/global@0.43.0
  - @labre/std@0.43.0
  - @labre/store@0.43.0

## 0.42.0

### Patch Changes

- Updated dependencies [87ef822]
- Updated dependencies [90ddf64]
- Updated dependencies [f294deb]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [0dcd69b]
- Updated dependencies [911d143]
- Updated dependencies [a441d96]
- Updated dependencies [4899136]
- Updated dependencies [2f5c621]
- Updated dependencies [911d143]
- Updated dependencies [9ecfc77]
- Updated dependencies [48213e7]
- Updated dependencies [512ab39]
- Updated dependencies [7437481]
- Updated dependencies [2e179bb]
- Updated dependencies [911d143]
- Updated dependencies [4f5faa3]
- Updated dependencies [e5d0e6e]
- Updated dependencies [911d143]
- Updated dependencies [f3f412a]
- Updated dependencies [d756a4a]
- Updated dependencies [6bc897b]
- Updated dependencies [f6ece47]
- Updated dependencies [ef0e3da]
- Updated dependencies [e2f6ca5]
- Updated dependencies [d1851b1]
- Updated dependencies [5a8ec30]
- Updated dependencies [549056e]
- Updated dependencies [2bb7318]
- Updated dependencies [c73b25f]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [55d9f13]
  - @labre/std@0.42.0
  - @labre/affine-block-surface@0.42.0
  - @labre/affine-model@0.42.0
  - @labre/affine-shared@0.42.0
  - @labre/store@0.42.0
  - @labre/affine-components@0.42.0
  - @labre/global@0.42.0
  - @labre/affine-block-note@0.42.0
  - @labre/affine-gfx-turbo-renderer@0.42.0
  - @labre/affine-widget-slash-menu@0.42.0
  - @labre/affine-ext-loader@0.42.0

## 0.41.0

### Minor Changes

- c4661f2: feat(blocks): slash-menu and toolbar preview illustrations carry no more baked-in English text. Every `<text>`/`<tspan>` run in a preview SVG (tweet, Linear, attachment, PDF, link, callout, new/linked doc, photo, and the note block's text/heading/code-block/quote/divider/list/bold/italic/strikethrough/underline/todo previews, plus the slash-menu's copy/delete/move/now/today/tomorrow/yesterday previews) is redrawn as a neutral skeleton bar instead, so no illustration will ever need a translation catalogue entry. Nothing else in these SVGs changed (masks, icons, shapes, embedded images are untouched), and no host-visible behavior changes outside the previews themselves. The surface-ref (Frame/Mind Map/Group) previews are unchanged: those labels name canvas elements that will not necessarily be renamed, so the PO kept their text as-is.
- 5744cfd: feat(blocks): the AFFiNE chrome of media, documents, embeds and frames now resolves through the translation seam instead of raw English literals. Attachment's and image's slash-menu items, toolbars (Replace, Turn into card view, Download/Upload toasts with the file name or a formatted size) and error messages; bookmark's, embed-doc's and embed's slash-menu items, card-style switchers, "Open doc"/"Open this doc" toolbars, iframe error/idle/invalid-URL/link-popup cards and the HTML embed's empty state; surface-ref's slash-menu items (mind map, frame, group, including the live "Frame: {{title}}"/"Group: {{title}}" list entries, previously built by string concatenation) and its per-kind placeholder cards (deleted / cannot-display, one full sentence per reference kind); frame's dense-menu, surface toolbar, presentation mode (previous/next, fullscreen, frame order, reached-first/last) and the frame panel's header and settings menu — all now carry keys, resolved via `translateKey`/`labelWording`/`tooltipWording`/`nameWording`/`descriptionWording`/`captionWording`. Words shared across two or more of these packages (Caption, Download, Reload, Rename, Frame, Settings, Loading…, Untitled, the four card-style labels…) moved to `@labre/affine-shared/services`'s `chrome.ts` as single shared keys rather than being restated per package. Every non-framework package touched gained its own `./translations` export subpath, imported by `packages/affine/all/src/translations.ts`. With no catalogue registered every surface reads exactly as it did before — no visible change for a host that has not wired a `TranslationService`.

  Left untouched, and why: the surface-ref preview-tooltip illustrations (`configs/tooltips.ts`) keep their English figures per an earlier PO decision; displayed domains/URLs are unchanged per PO decision; the three linked-doc export adapters' (`embed-doc/src/embed-linked-doc-block/adapters/{html,markdown,plain-text}.ts`) own "untitled" fallback stays a plain literal — per the L2b lot's precedent, the paste/import pipeline's `Transformer` carries an optional `provider` never wired to the editor's `TranslationProvider` by any existing caller, so resolving a key there would be dead code rather than a real translation path; the `embed-youtube-block`, `embed-loom-block`, `embed-figma-block` and `embed-github-block` directories are out of scope (postponed embeds).

  Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>

### Patch Changes

- b2781b5: refactor(blocks): one chrome word, one key. Where several packages declared the same English interface word under different keys (Copy-style verbs, text formats, display modes, Reload, Rename, Settings…), they now share one wording from `@labre/affine-shared/services`, and the key manifest carries 52 fewer entries. Nothing changes on screen, and no key that existed in a previous release is removed: the merged keys were all introduced by this release's translation work. The manifest spec now fails when a new interface word is declared under a second key (real homonyms such as « Light » or « Left » are allow-listed with a reason).
- Updated dependencies [a513f05]
- Updated dependencies [6cfe313]
- Updated dependencies [5776733]
- Updated dependencies [4ed9484]
- Updated dependencies [c4661f2]
- Updated dependencies [6271b11]
- Updated dependencies [924f7d6]
- Updated dependencies [5744cfd]
- Updated dependencies [feca957]
- Updated dependencies [1dac32d]
- Updated dependencies [b2781b5]
- Updated dependencies [223b280]
- Updated dependencies [47d4ac6]
  - @labre/affine-block-note@0.41.0
  - @labre/affine-shared@0.41.0
  - @labre/affine-widget-slash-menu@0.41.0
  - @labre/affine-block-surface@0.41.0
  - @labre/std@0.41.0
  - @labre/affine-components@0.41.0
  - @labre/affine-gfx-turbo-renderer@0.41.0
  - @labre/affine-model@0.41.0
  - @labre/affine-ext-loader@0.41.0
  - @labre/global@0.41.0
  - @labre/store@0.41.0

## 0.40.0

### Patch Changes

- Updated dependencies [95ff0a5]
- Updated dependencies [95ff0a5]
  - @labre/affine-shared@0.40.0
  - @labre/affine-block-note@0.40.0
  - @labre/affine-block-surface@0.40.0
  - @labre/affine-components@0.40.0
  - @labre/affine-widget-slash-menu@0.40.0
  - @labre/affine-ext-loader@0.40.0
  - @labre/affine-gfx-turbo-renderer@0.40.0
  - @labre/affine-model@0.40.0
  - @labre/global@0.40.0
  - @labre/std@0.40.0
  - @labre/store@0.40.0

## 0.39.3

### Patch Changes

- Updated dependencies [4ab8a5b]
- Updated dependencies [070e1ec]
  - @labre/affine-block-surface@0.39.3
  - @labre/affine-components@0.39.3
  - @labre/affine-block-note@0.39.3
  - @labre/affine-widget-slash-menu@0.39.3
  - @labre/affine-ext-loader@0.39.3
  - @labre/affine-gfx-turbo-renderer@0.39.3
  - @labre/affine-model@0.39.3
  - @labre/affine-shared@0.39.3
  - @labre/global@0.39.3
  - @labre/std@0.39.3
  - @labre/store@0.39.3

## 0.39.2

### Patch Changes

- Updated dependencies [07b47b8]
  - @labre/affine-shared@0.39.2
  - @labre/affine-block-surface@0.39.2
  - @labre/affine-block-note@0.39.2
  - @labre/affine-components@0.39.2
  - @labre/affine-widget-slash-menu@0.39.2
  - @labre/affine-ext-loader@0.39.2
  - @labre/affine-gfx-turbo-renderer@0.39.2
  - @labre/affine-model@0.39.2
  - @labre/global@0.39.2
  - @labre/std@0.39.2
  - @labre/store@0.39.2

## 0.39.1

### Patch Changes

- Updated dependencies [00eab3d]
  - @labre/affine-model@0.39.1
  - @labre/affine-block-note@0.39.1
  - @labre/affine-block-surface@0.39.1
  - @labre/affine-components@0.39.1
  - @labre/affine-shared@0.39.1
  - @labre/affine-widget-slash-menu@0.39.1
  - @labre/affine-ext-loader@0.39.1
  - @labre/affine-gfx-turbo-renderer@0.39.1
  - @labre/global@0.39.1
  - @labre/std@0.39.1
  - @labre/store@0.39.1

## 0.39.0

### Patch Changes

- @labre/affine-block-note@0.39.0
- @labre/affine-block-surface@0.39.0
- @labre/affine-components@0.39.0
- @labre/affine-ext-loader@0.39.0
- @labre/affine-gfx-turbo-renderer@0.39.0
- @labre/affine-model@0.39.0
- @labre/affine-shared@0.39.0
- @labre/affine-widget-slash-menu@0.39.0
- @labre/global@0.39.0
- @labre/std@0.39.0
- @labre/store@0.39.0

## 0.38.2

### Patch Changes

- Updated dependencies [0ffa45b]
  - @labre/std@0.38.2
  - @labre/affine-block-note@0.38.2
  - @labre/affine-block-surface@0.38.2
  - @labre/affine-components@0.38.2
  - @labre/affine-gfx-turbo-renderer@0.38.2
  - @labre/affine-model@0.38.2
  - @labre/affine-shared@0.38.2
  - @labre/affine-widget-slash-menu@0.38.2
  - @labre/affine-ext-loader@0.38.2
  - @labre/global@0.38.2
  - @labre/store@0.38.2

## 0.38.1

### Patch Changes

- @labre/affine-block-note@0.38.1
- @labre/affine-block-surface@0.38.1
- @labre/affine-components@0.38.1
- @labre/affine-ext-loader@0.38.1
- @labre/affine-gfx-turbo-renderer@0.38.1
- @labre/affine-model@0.38.1
- @labre/affine-shared@0.38.1
- @labre/affine-widget-slash-menu@0.38.1
- @labre/global@0.38.1
- @labre/std@0.38.1
- @labre/store@0.38.1

## 0.38.0

### Patch Changes

- Updated dependencies [28c0609]
- Updated dependencies [206b5a1]
- Updated dependencies [6a7c31a]
- Updated dependencies [90a23e1]
- Updated dependencies [b202320]
- Updated dependencies [6aa0081]
- Updated dependencies [f28a24f]
- Updated dependencies [13d17cf]
- Updated dependencies [65bfe30]
- Updated dependencies [dd22937]
- Updated dependencies [2b18c93]
  - @labre/affine-block-surface@0.38.0
  - @labre/affine-model@0.38.0
  - @labre/affine-shared@0.38.0
  - @labre/affine-block-note@0.38.0
  - @labre/affine-components@0.38.0
  - @labre/affine-widget-slash-menu@0.38.0
  - @labre/affine-ext-loader@0.38.0
  - @labre/affine-gfx-turbo-renderer@0.38.0
  - @labre/global@0.38.0
  - @labre/std@0.38.0
  - @labre/store@0.38.0

## 0.37.0

### Patch Changes

- Updated dependencies [9c7947d]
  - @labre/affine-block-surface@0.37.0
  - @labre/affine-block-note@0.37.0
  - @labre/affine-components@0.37.0
  - @labre/affine-ext-loader@0.37.0
  - @labre/affine-gfx-turbo-renderer@0.37.0
  - @labre/affine-model@0.37.0
  - @labre/affine-shared@0.37.0
  - @labre/affine-widget-slash-menu@0.37.0
  - @labre/global@0.37.0
  - @labre/std@0.37.0
  - @labre/store@0.37.0

## 0.36.0

### Patch Changes

- Updated dependencies [9fa662a]
- Updated dependencies [60fb357]
- Updated dependencies [3db21ea]
- Updated dependencies [7381b0b]
- Updated dependencies [f7c5b9b]
  - @labre/affine-components@0.36.0
  - @labre/affine-block-surface@0.36.0
  - @labre/affine-shared@0.36.0
  - @labre/std@0.36.0
  - @labre/affine-model@0.36.0
  - @labre/affine-block-note@0.36.0
  - @labre/affine-widget-slash-menu@0.36.0
  - @labre/affine-gfx-turbo-renderer@0.36.0
  - @labre/affine-ext-loader@0.36.0
  - @labre/global@0.36.0
  - @labre/store@0.36.0

## 0.35.0

### Patch Changes

- Updated dependencies [ea5d249]
- Updated dependencies [e9cd7e1]
- Updated dependencies [de3560d]
- Updated dependencies [7f09608]
- Updated dependencies [cf0d8a1]
  - @labre/affine-components@0.35.0
  - @labre/affine-block-surface@0.35.0
  - @labre/affine-shared@0.35.0
  - @labre/std@0.35.0
  - @labre/affine-model@0.35.0
  - @labre/affine-block-note@0.35.0
  - @labre/affine-widget-slash-menu@0.35.0
  - @labre/affine-gfx-turbo-renderer@0.35.0
  - @labre/affine-ext-loader@0.35.0
  - @labre/global@0.35.0
  - @labre/store@0.35.0

## 0.34.2

### Patch Changes

- @labre/affine-block-note@0.34.2
- @labre/affine-block-surface@0.34.2
- @labre/affine-components@0.34.2
- @labre/affine-ext-loader@0.34.2
- @labre/affine-gfx-turbo-renderer@0.34.2
- @labre/affine-model@0.34.2
- @labre/affine-shared@0.34.2
- @labre/affine-widget-slash-menu@0.34.2
- @labre/global@0.34.2
- @labre/std@0.34.2
- @labre/store@0.34.2

## 0.34.1

### Patch Changes

- Updated dependencies [6120f7a]
- Updated dependencies [cb49bb1]
  - @labre/affine-model@0.34.1
  - @labre/std@0.34.1
  - @labre/affine-block-surface@0.34.1
  - @labre/affine-block-note@0.34.1
  - @labre/affine-components@0.34.1
  - @labre/affine-shared@0.34.1
  - @labre/affine-gfx-turbo-renderer@0.34.1
  - @labre/affine-widget-slash-menu@0.34.1
  - @labre/affine-ext-loader@0.34.1
  - @labre/global@0.34.1
  - @labre/store@0.34.1

## 0.34.0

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

- Updated dependencies [881d3f5]
- Updated dependencies [6c1bdfb]
- Updated dependencies [8b00f7d]
- Updated dependencies [5f76ab3]
- Updated dependencies [f09d68c]
  - @labre/std@0.34.0
  - @labre/affine-shared@0.34.0
  - @labre/affine-block-surface@0.34.0
  - @labre/affine-block-note@0.34.0
  - @labre/affine-components@0.34.0
  - @labre/affine-widget-slash-menu@0.34.0
  - @labre/affine-gfx-turbo-renderer@0.34.0
  - @labre/affine-model@0.34.0
  - @labre/affine-ext-loader@0.34.0
  - @labre/global@0.34.0
  - @labre/store@0.34.0

## 0.33.0

### Patch Changes

- Updated dependencies [3fbf69c]
- Updated dependencies [f929e12]
- Updated dependencies [13360cd]
- Updated dependencies [5c39582]
- Updated dependencies [8890efe]
- Updated dependencies [c03090c]
- Updated dependencies [32e4d45]
- Updated dependencies [139d77b]
- Updated dependencies [6bba40c]
- Updated dependencies [a8325bb]
- Updated dependencies [ff19911]
- Updated dependencies [7aa932c]
- Updated dependencies [b03132c]
- Updated dependencies [48049d6]
- Updated dependencies [7136db0]
- Updated dependencies [932bf35]
- Updated dependencies [5737a56]
- Updated dependencies [168617d]
- Updated dependencies [932bf35]
- Updated dependencies [9022c92]
- Updated dependencies [b97efc6]
- Updated dependencies [edfaba2]
- Updated dependencies [46ce0c9]
- Updated dependencies [334bd61]
- Updated dependencies [2ec39c0]
- Updated dependencies [e42e0c0]
- Updated dependencies [256ee0b]
- Updated dependencies [4a3b26e]
- Updated dependencies [48c3b52]
- Updated dependencies [6a20738]
- Updated dependencies [f09f9a3]
  - @labre/affine-block-surface@0.33.0
  - @labre/affine-components@0.33.0
  - @labre/affine-shared@0.33.0
  - @labre/affine-model@0.33.0
  - @labre/std@0.33.0
  - @labre/affine-block-note@0.33.0
  - @labre/affine-widget-slash-menu@0.33.0
  - @labre/affine-gfx-turbo-renderer@0.33.0
  - @labre/affine-ext-loader@0.33.0
  - @labre/global@0.33.0
  - @labre/store@0.33.0

## 0.32.0

### Patch Changes

- Updated dependencies [832c793]
- Updated dependencies [c5c07b9]
- Updated dependencies [a2b7c44]
- Updated dependencies [ff5f060]
- Updated dependencies [913da26]
- Updated dependencies [1b59f3c]
- Updated dependencies [41ab595]
- Updated dependencies [0bfc872]
- Updated dependencies [8ded589]
- Updated dependencies [9e23b5b]
- Updated dependencies [a3aa598]
- Updated dependencies [90a9168]
- Updated dependencies [6417a2f]
- Updated dependencies [d797f9a]
- Updated dependencies [9fde974]
- Updated dependencies [d360f72]
- Updated dependencies [9fe5773]
- Updated dependencies [50ab9ae]
- Updated dependencies [89b90e9]
- Updated dependencies [f7f23b2]
- Updated dependencies [751ac44]
- Updated dependencies [54488cd]
- Updated dependencies [9453013]
- Updated dependencies [b746d6b]
- Updated dependencies [5ac0c68]
- Updated dependencies [630633b]
- Updated dependencies [1fa46c1]
- Updated dependencies [0473dcb]
- Updated dependencies [5b6e9bb]
- Updated dependencies [86e7562]
- Updated dependencies [492bac6]
- Updated dependencies [72b334c]
- Updated dependencies [30580db]
- Updated dependencies [08e9b24]
- Updated dependencies [5076cb8]
- Updated dependencies [3c5c97e]
- Updated dependencies [7c10406]
- Updated dependencies [02797b5]
- Updated dependencies [413fe7b]
- Updated dependencies [724ed1c]
- Updated dependencies [c7612da]
- Updated dependencies [3e1665b]
- Updated dependencies [0ddfd47]
- Updated dependencies [3639562]
- Updated dependencies [5d16745]
- Updated dependencies [1c37478]
- Updated dependencies [b684b4c]
- Updated dependencies [48e90f4]
- Updated dependencies [5a61fb2]
- Updated dependencies [5edd916]
- Updated dependencies [5a16359]
- Updated dependencies [025d6f5]
- Updated dependencies [b1ed4ef]
- Updated dependencies [985a92f]
- Updated dependencies [b889326]
- Updated dependencies [1efc6d5]
- Updated dependencies [4162e4a]
- Updated dependencies [3ac3587]
- Updated dependencies [fad4c08]
- Updated dependencies [7b940cf]
- Updated dependencies [7b66d8d]
- Updated dependencies [184c412]
- Updated dependencies [4bb44ef]
- Updated dependencies [30061cb]
- Updated dependencies [c2735aa]
- Updated dependencies [346b5d9]
- Updated dependencies [77b0100]
- Updated dependencies [8d33c60]
- Updated dependencies [061729e]
- Updated dependencies [7a3458a]
  - @labre/std@0.32.0
  - @labre/affine-shared@0.32.0
  - @labre/store@0.32.0
  - @labre/affine-block-note@0.32.0
  - @labre/affine-components@0.32.0
  - @labre/affine-model@0.32.0
  - @labre/affine-block-surface@0.32.0
  - @labre/global@0.32.0
  - @labre/affine-widget-slash-menu@0.32.0
  - @labre/affine-gfx-turbo-renderer@0.32.0
  - @labre/affine-ext-loader@0.32.0

## 0.31.0

### Patch Changes

- Updated dependencies [6a663b6]
  - @labre/store@0.31.0
  - @labre/affine-block-note@0.31.0
  - @labre/affine-block-surface@0.31.0
  - @labre/affine-components@0.31.0
  - @labre/affine-ext-loader@0.31.0
  - @labre/affine-gfx-turbo-renderer@0.31.0
  - @labre/affine-model@0.31.0
  - @labre/affine-shared@0.31.0
  - @labre/affine-widget-slash-menu@0.31.0
  - @labre/std@0.31.0
  - @labre/global@0.31.0

## 0.30.2

### Patch Changes

- @labre/affine-block-note@0.30.2
- @labre/affine-block-surface@0.30.2
- @labre/affine-components@0.30.2
- @labre/affine-ext-loader@0.30.2
- @labre/affine-gfx-turbo-renderer@0.30.2
- @labre/affine-model@0.30.2
- @labre/affine-shared@0.30.2
- @labre/affine-widget-slash-menu@0.30.2
- @labre/global@0.30.2
- @labre/std@0.30.2
- @labre/store@0.30.2

## 0.30.1

### Patch Changes

- @labre/affine-block-note@0.30.1
- @labre/affine-block-surface@0.30.1
- @labre/affine-components@0.30.1
- @labre/affine-ext-loader@0.30.1
- @labre/affine-gfx-turbo-renderer@0.30.1
- @labre/affine-model@0.30.1
- @labre/affine-shared@0.30.1
- @labre/affine-widget-slash-menu@0.30.1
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
  - @labre/affine-block-note@0.30.0
  - @labre/affine-block-surface@0.30.0
  - @labre/affine-components@0.30.0
  - @labre/affine-gfx-turbo-renderer@0.30.0
  - @labre/affine-shared@0.30.0
  - @labre/affine-widget-slash-menu@0.30.0
  - @labre/affine-ext-loader@0.30.0
  - @labre/global@0.30.0
  - @labre/store@0.30.0

## 0.29.1

### Patch Changes

- @labre/affine-block-note@0.29.1
- @labre/affine-block-surface@0.29.1
- @labre/affine-components@0.29.1
- @labre/affine-ext-loader@0.29.1
- @labre/affine-gfx-turbo-renderer@0.29.1
- @labre/affine-model@0.29.1
- @labre/affine-shared@0.29.1
- @labre/affine-widget-slash-menu@0.29.1
- @labre/global@0.29.1
- @labre/std@0.29.1
- @labre/store@0.29.1

## 0.29.0

### Patch Changes

- Updated dependencies [7375b9a]
- Updated dependencies [9330750]
  - @labre/affine-shared@0.29.0
  - @labre/std@0.29.0
  - @labre/affine-block-note@0.29.0
  - @labre/affine-block-surface@0.29.0
  - @labre/affine-components@0.29.0
  - @labre/affine-widget-slash-menu@0.29.0
  - @labre/affine-gfx-turbo-renderer@0.29.0
  - @labre/affine-model@0.29.0
  - @labre/affine-ext-loader@0.29.0
  - @labre/global@0.29.0
  - @labre/store@0.29.0

## 0.28.0

### Patch Changes

- Updated dependencies [65cc055]
  - @labre/std@0.28.0
  - @labre/affine-block-note@0.28.0
  - @labre/affine-block-surface@0.28.0
  - @labre/affine-components@0.28.0
  - @labre/affine-gfx-turbo-renderer@0.28.0
  - @labre/affine-model@0.28.0
  - @labre/affine-shared@0.28.0
  - @labre/affine-widget-slash-menu@0.28.0
  - @labre/affine-ext-loader@0.28.0
  - @labre/global@0.28.0
  - @labre/store@0.28.0

## 0.27.0

### Patch Changes

- Updated dependencies [91f6397]
  - @labre/std@0.27.0
  - @labre/affine-block-note@0.27.0
  - @labre/affine-block-surface@0.27.0
  - @labre/affine-components@0.27.0
  - @labre/affine-gfx-turbo-renderer@0.27.0
  - @labre/affine-model@0.27.0
  - @labre/affine-shared@0.27.0
  - @labre/affine-widget-slash-menu@0.27.0
  - @labre/affine-ext-loader@0.27.0
  - @labre/global@0.27.0
  - @labre/store@0.27.0

## 0.26.0

### Patch Changes

- Updated dependencies [8960a6c]
- Updated dependencies [6795191]
  - @labre/affine-model@0.26.0
  - @labre/affine-components@0.26.0
  - @labre/affine-block-note@0.26.0
  - @labre/affine-block-surface@0.26.0
  - @labre/affine-shared@0.26.0
  - @labre/affine-widget-slash-menu@0.26.0
  - @labre/affine-ext-loader@0.26.0
  - @labre/affine-gfx-turbo-renderer@0.26.0
  - @labre/global@0.26.0
  - @labre/std@0.26.0
  - @labre/store@0.26.0

## 0.25.0

### Patch Changes

- Updated dependencies [8960a6c]
- Updated dependencies [6795191]
  - @labre/affine-model@0.25.0
  - @labre/affine-components@0.25.0
  - @labre/affine-block-note@0.25.0
  - @labre/affine-block-surface@0.25.0
  - @labre/affine-shared@0.25.0
  - @labre/affine-widget-slash-menu@0.25.0
  - @labre/affine-ext-loader@0.25.0
  - @labre/affine-gfx-turbo-renderer@0.25.0
  - @labre/global@0.25.0
  - @labre/std@0.25.0
  - @labre/store@0.25.0

## 0.24.0

### Patch Changes

- @labre/affine-block-note@0.24.0
- @labre/affine-block-surface@0.24.0
- @labre/affine-components@0.24.0
- @labre/affine-ext-loader@0.24.0
- @labre/affine-gfx-turbo-renderer@0.24.0
- @labre/affine-model@0.24.0
- @labre/affine-shared@0.24.0
- @labre/affine-widget-slash-menu@0.24.0
- @labre/global@0.24.0
- @labre/std@0.24.0
- @labre/store@0.24.0

## 0.23.3

### Patch Changes

- Updated dependencies
  - @labre/affine-shared@0.23.3
  - @labre/affine-block-note@0.23.3
  - @labre/affine-block-surface@0.23.3
  - @labre/affine-components@0.23.3
  - @labre/affine-widget-slash-menu@0.23.3
  - @labre/affine-ext-loader@0.23.3
  - @labre/affine-gfx-turbo-renderer@0.23.3
  - @labre/affine-model@0.23.3
  - @labre/global@0.23.3
  - @labre/std@0.23.3
  - @labre/store@0.23.3

## 0.23.2

### Patch Changes

- Updated dependencies [ee682da]
  - @labre/affine-shared@0.23.2
  - @labre/affine-block-note@0.23.2
  - @labre/affine-block-surface@0.23.2
  - @labre/affine-components@0.23.2
  - @labre/affine-widget-slash-menu@0.23.2
  - @labre/affine-ext-loader@0.23.2
  - @labre/affine-gfx-turbo-renderer@0.23.2
  - @labre/affine-model@0.23.2
  - @labre/global@0.23.2
  - @labre/std@0.23.2
  - @labre/store@0.23.2

## 0.23.1

### Patch Changes

- Updated dependencies [1beb60e]
  - @labre/affine-shared@0.23.1
  - @labre/affine-block-note@0.23.1
  - @labre/affine-block-surface@0.23.1
  - @labre/affine-components@0.23.1
  - @labre/affine-widget-slash-menu@0.23.1
  - @labre/affine-ext-loader@0.23.1
  - @labre/affine-gfx-turbo-renderer@0.23.1
  - @labre/affine-model@0.23.1
  - @labre/global@0.23.1
  - @labre/std@0.23.1
  - @labre/store@0.23.1

## 0.23.0

### Patch Changes

- Updated dependencies [9014c87]
- Updated dependencies [c775151]
  - @labre/affine-model@0.23.0
  - @labre/affine-block-surface@0.23.0
  - @labre/affine-shared@0.23.0
  - @labre/affine-block-note@0.23.0
  - @labre/affine-components@0.23.0
  - @labre/affine-widget-slash-menu@0.23.0
  - @labre/affine-ext-loader@0.23.0
  - @labre/affine-gfx-turbo-renderer@0.23.0
  - @labre/global@0.23.0
  - @labre/std@0.23.0
  - @labre/store@0.23.0
