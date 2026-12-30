# @labre/affine

## 6.0.0

### Major Changes

- f23b469: A canvas block turned into another one (card, embed, iframe, linked or synced page, image, file, imported page, "Replace") keeps its depth, layer, "Hide for everyone", comments, connectors, and its group or frame, and one undo brings everything back. Its discussions are no longer resolved at the next opening, and a block converted in a group inside a frame no longer ends up in both. An image turned into a file card on the canvas keeps its position instead of falling to the origin with no size.

  Added to `@labre/affine-block-surface`: `replaceCanvasBlock`, which does all of it, and `handOver`, its connectors and container part.

  **Breaking change.** `@formicoidea/labre-core/blocks/surface` no longer exports `reassociateConnectorsCommand` or `reassociateConnectors`. For canvas conversions, call `replaceCanvasBlock(std, oldModel, flavour, props)` outside a transaction. It creates the replacement, transfers connector bindings and removes the old model. It returns the new block id or `null` if it declines the conversion. There is no direct replacement for rebinding connectors alone.

- f23b469: The rest of the editor's chrome follows the dark theme: the phone panel's Embed and GitHub icons, the collapsed note's chevron, the embed cards' loading and error pictures, the canvas previews of a new note and a new frame, the Templates panel's spinner and scrollbar, the outline viewer's headings, the equation editor's confirm mark and the shadows of the database cards and floating panels now read theme tokens. In light, the code block's line numbers turn to the secondary grey they were meant to have; the rest looks as before.

  **Breaking change.** `@formicoidea/labre-core/components/icons` no longer exports `HighLightDuotoneIcon`. Import `HighLightDuotoneIcon` from `@blocksuite/icons/lit` instead. The unused custom element `affine-database-new-record-preview` is no longer registered.

### Minor Changes

- f23b469: Support an editor in a narrow side panel beside another one.

  - `placeArtefact(std, command, point)` in `@labre/affine/host-panels` drops an artefact of a host's catalogue where the pointer is.
  - A shape, a mind map or a template dragged from the canvas toolbar and released outside its editor, or over another editor laid on it, is no longer created: the drag is cancelled and the cursor says so.
  - Placing an artefact on the canvas is one undo step: the first undo moved it to the centre of the view, a second one removed it.
  - The list view and the time series follow the width of their container, not of the window.

- f23b469: feat(edgeless): six more slide masks in the Templates panel: Funnel, Laptop mockup, Watch mockup, Data table, Table and text, Feature comparison. The table masks hold a real, editable table on the slide; a host whose `table` flag is off does not list them. `Template` gains an optional `requiresBlock`, the flavour of a block the snapshot holds beside its elements: a placer with no editor that writes only elements and frames reads it to place the note, or to leave the template out. Eleven new `com.labre.template.slides.*` keys.

### Patch Changes

- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
  - @labre/affine-block-surface@6.0.0
  - @labre/affine-gfx-bpmn@6.0.0
  - @labre/affine-block-attachment@6.0.0
  - @labre/affine-block-bookmark@6.0.0
  - @labre/affine-block-embed@6.0.0
  - @labre/affine-block-embed-doc@6.0.0
  - @labre/affine-block-image@6.0.0
  - @labre/affine-block-root@6.0.0
  - @labre/affine-block-edgeless-text@6.0.0
  - @labre/affine-gfx-text@6.0.0
  - @labre/affine-gfx-shape@6.0.0
  - @labre/affine-gfx-connector@6.0.0
  - @labre/affine-components@6.0.0
  - @labre/affine-database-engine@6.0.0
  - @labre/affine-block-code@6.0.0
  - @labre/affine-block-note@6.0.0
  - @labre/affine-block-table@6.0.0
  - @labre/affine-fragment-frame-panel@6.0.0
  - @labre/affine-fragment-outline@6.0.0
  - @labre/affine-gfx-mindmap@6.0.0
  - @labre/affine-gfx-template@6.0.0
  - @labre/affine-inline-latex@6.0.0
  - @labre/affine-widget-drag-handle@6.0.0
  - @labre/affine-widget-edgeless-selected-rect@6.0.0
  - @labre/affine-widget-keyboard-toolbar@6.0.0
  - @labre/affine-database-block@6.0.0
  - @labre/affine-widget-edgeless-toolbar@6.0.0
  - @labre/affine-block-frame@6.0.0
  - @labre/affine-block-surface-ref@6.0.0
  - @labre/affine-fragment-doc-title@6.0.0
  - @labre/affine-gfx-brush@6.0.0
  - @labre/affine-gfx-c4@6.0.0
  - @labre/affine-gfx-cynefin-estuarine@6.0.0
  - @labre/affine-gfx-ddd-aggregate@6.0.0
  - @labre/affine-gfx-ddd-context-map@6.0.0
  - @labre/affine-gfx-ddd-core-domain@6.0.0
  - @labre/affine-gfx-ddd-event-storming@6.0.0
  - @labre/affine-gfx-ddd-shared@6.0.0
  - @labre/affine-gfx-edgy@6.0.0
  - @labre/affine-gfx-group@6.0.0
  - @labre/affine-gfx-link@6.0.0
  - @labre/affine-gfx-note@6.0.0
  - @labre/affine-gfx-pointer@6.0.0
  - @labre/affine-gfx-uml@6.0.0
  - @labre/affine-gfx-wardley@6.0.0
  - @labre/affine-widget-edgeless-auto-connect@6.0.0
  - @labre/affine-widget-edgeless-dragging-area@6.0.0
  - @labre/affine-widget-edgeless-zoom-toolbar@6.0.0
  - @labre/affine-widget-frame-title@6.0.0
  - @labre/affine-widget-note-slicer@6.0.0
  - @labre/affine-widget-remote-selection@6.0.0
  - @labre/affine-widget-thread-marks@6.0.0
  - @labre/affine-widget-toolbar@6.0.0
  - @labre/affine-block-callout@6.0.0
  - @labre/affine-block-divider@6.0.0
  - @labre/affine-block-latex@6.0.0
  - @labre/affine-block-list@6.0.0
  - @labre/affine-block-paragraph@6.0.0
  - @labre/affine-database-editor@6.0.0
  - @labre/affine-database-view-block@6.0.0
  - @labre/affine-foundation@6.0.0
  - @labre/affine-fragment-adapter-panel@6.0.0
  - @labre/affine-inline-footnote@6.0.0
  - @labre/affine-inline-link@6.0.0
  - @labre/affine-inline-mention@6.0.0
  - @labre/affine-inline-preset@6.0.0
  - @labre/affine-inline-reference@6.0.0
  - @labre/affine-rich-text@6.0.0
  - @labre/affine-widget-linked-doc@6.0.0
  - @labre/affine-widget-slash-menu@6.0.0
  - @labre/affine-inline-comment@6.0.0
  - @labre/affine-ext-loader@6.0.0
  - @labre/affine-gfx-turbo-renderer@6.0.0
  - @labre/affine-model@6.0.0
  - @labre/affine-shared@6.0.0
  - @labre/affine-widget-page-dragging-area@6.0.0
  - @labre/affine-widget-scroll-anchoring@6.0.0
  - @labre/affine-widget-viewport-overlay@6.0.0
  - @labre/global@6.0.0
  - @labre/std@6.0.0
  - @labre/store@6.0.0
  - @labre/sync@6.0.0

## 5.7.0

### Patch Changes

- Updated dependencies [3e64245]
- Updated dependencies [42f50cc]
- Updated dependencies [3e64245]
- Updated dependencies [42f50cc]
- Updated dependencies [3e64245]
  - @labre/affine-fragment-doc-title@5.7.0
  - @labre/affine-database-engine@5.7.0
  - @labre/affine-database-block@5.7.0
  - @labre/affine-shared@5.7.0
  - @labre/affine-components@5.7.0
  - @labre/affine-block-note@5.7.0
  - @labre/affine-fragment-outline@5.7.0
  - @labre/affine-widget-keyboard-toolbar@5.7.0
  - @labre/affine-block-root@5.7.0
  - @labre/affine-database-editor@5.7.0
  - @labre/affine-database-view-block@5.7.0
  - @labre/affine-foundation@5.7.0
  - @labre/affine-widget-toolbar@5.7.0
  - @labre/affine-block-attachment@5.7.0
  - @labre/affine-block-bookmark@5.7.0
  - @labre/affine-block-callout@5.7.0
  - @labre/affine-block-code@5.7.0
  - @labre/affine-block-divider@5.7.0
  - @labre/affine-block-edgeless-text@5.7.0
  - @labre/affine-block-embed@5.7.0
  - @labre/affine-block-embed-doc@5.7.0
  - @labre/affine-block-frame@5.7.0
  - @labre/affine-block-image@5.7.0
  - @labre/affine-block-latex@5.7.0
  - @labre/affine-block-list@5.7.0
  - @labre/affine-block-paragraph@5.7.0
  - @labre/affine-block-surface@5.7.0
  - @labre/affine-block-surface-ref@5.7.0
  - @labre/affine-block-table@5.7.0
  - @labre/affine-fragment-adapter-panel@5.7.0
  - @labre/affine-fragment-frame-panel@5.7.0
  - @labre/affine-gfx-bpmn@5.7.0
  - @labre/affine-gfx-brush@5.7.0
  - @labre/affine-gfx-c4@5.7.0
  - @labre/affine-gfx-connector@5.7.0
  - @labre/affine-gfx-cynefin-estuarine@5.7.0
  - @labre/affine-gfx-ddd-aggregate@5.7.0
  - @labre/affine-gfx-ddd-context-map@5.7.0
  - @labre/affine-gfx-ddd-core-domain@5.7.0
  - @labre/affine-gfx-ddd-event-storming@5.7.0
  - @labre/affine-gfx-ddd-shared@5.7.0
  - @labre/affine-gfx-edgy@5.7.0
  - @labre/affine-gfx-group@5.7.0
  - @labre/affine-gfx-link@5.7.0
  - @labre/affine-gfx-mindmap@5.7.0
  - @labre/affine-gfx-note@5.7.0
  - @labre/affine-gfx-pointer@5.7.0
  - @labre/affine-gfx-shape@5.7.0
  - @labre/affine-gfx-template@5.7.0
  - @labre/affine-gfx-text@5.7.0
  - @labre/affine-gfx-uml@5.7.0
  - @labre/affine-gfx-wardley@5.7.0
  - @labre/affine-inline-comment@5.7.0
  - @labre/affine-inline-footnote@5.7.0
  - @labre/affine-inline-latex@5.7.0
  - @labre/affine-inline-link@5.7.0
  - @labre/affine-inline-mention@5.7.0
  - @labre/affine-inline-preset@5.7.0
  - @labre/affine-inline-reference@5.7.0
  - @labre/affine-rich-text@5.7.0
  - @labre/affine-widget-drag-handle@5.7.0
  - @labre/affine-widget-edgeless-auto-connect@5.7.0
  - @labre/affine-widget-edgeless-dragging-area@5.7.0
  - @labre/affine-widget-edgeless-selected-rect@5.7.0
  - @labre/affine-widget-edgeless-toolbar@5.7.0
  - @labre/affine-widget-edgeless-zoom-toolbar@5.7.0
  - @labre/affine-widget-frame-title@5.7.0
  - @labre/affine-widget-linked-doc@5.7.0
  - @labre/affine-widget-note-slicer@5.7.0
  - @labre/affine-widget-page-dragging-area@5.7.0
  - @labre/affine-widget-remote-selection@5.7.0
  - @labre/affine-widget-scroll-anchoring@5.7.0
  - @labre/affine-widget-slash-menu@5.7.0
  - @labre/affine-widget-thread-marks@5.7.0
  - @labre/affine-widget-viewport-overlay@5.7.0
  - @labre/affine-ext-loader@5.7.0
  - @labre/affine-gfx-turbo-renderer@5.7.0
  - @labre/affine-model@5.7.0
  - @labre/global@5.7.0
  - @labre/std@5.7.0
  - @labre/store@5.7.0
  - @labre/sync@5.7.0

## 5.6.0

### Minor Changes

- 62b106b: A Node host can draw the charts of a view as the editor does: `@labre/affine/data-view/chart-option` exports `chartOption`, its input types, the default colours, the map's home framing and its offline outline, with no Lit, DOM or stylesheet.
- 24e53f9: Hosts can reuse chart compatibility and configuration rules from `@labre/affine/data-view/calculations` in Node and workers without loading the editor.
- 6f8afa2: A formula that writes linked pages in a text (`join(prop("Projects"), ", ")`) gives their names instead of their ids, with the words of a relation's chips: "Untitled", and "No access" for a page the reader may not open. A host that evaluates formulas itself passes `pageName` in the formula context or in `FormulaReaderKey`; without it the id is written, as before. Names can change or repeat: a formula that compares pages compares `id()`, not the text of `join`.
- e08ed04: A Node host can group the rows of a view and total its columns as the editor does: `@labre/affine/data-view/calculations` exports `groupRows` and `columnTotal`. The hiding and the order of a date group set in one time zone now apply for readers in another.
- 9d169fb: Hosts can open a base's property menu, new-property menu and sort panel, and list, write and read its number formats, from `@labre/affine/data-view`: `popPropertyMenu`, `propertyMenuItems`, `popNewPropertyMenu`, `inputConfig`, `typeConfig`, `dateModeConfig`, `typeSettingsConfig`, `popSortRoot`, `numberFormats`, `NumberFormatSchema`, `formatNumber`, `parseNumber` and `propertyPresets`.
- 52eb6e3: Hosts can register `MiniAppConfigExtension` to pick and display independent mini app imports in pages and on the canvas. The optional `requestFullscreen` callback adds a Full screen button for interactive mini apps, which a host names through the `com.labre.embed.mini-app.fullscreen` translation key. Without the extension the title stays readable. Legacy HTML blocks remain inert.
- d397e1b: Add a Mini app database view. Hosts opt in with `MiniAppConfigExtension({ views: true, pick, renderBody })` and connect each import to its view's source. Stored views stay readable without a host.

  Mini app blocks, views and insertion menus share a monochrome window icon. A view takes the imported title and follows replacements until renamed.

  The view keeps interaction and full screen on one row. Its optional menu offers replacement and a host-provided withdrawal action.

### Patch Changes

- f4123a2: A board that loses its grouping, because it now reads another source or was imported, takes the one a new board has there. Where a source has only text to group by, a gesture that makes a board (new view, layout, connection, change of source, import) adds a "Status" select to it, with three options, and groups by it. A source that takes no property keeps a board by title; one that is not loaded gives a table.
- 7460efd: A date without time is the same calendar day for every reader: a line chart no longer moves it to the day before for a reader east of the chart's time zone, and a "before" or "after" condition means the day its author picked. `calculateChartRows` also takes such a date as `YYYY-MM-DD`. Dates with a time are unchanged.
- cdac512: The first cell of the frame tool's menu on the canvas is as wide as its translated word, instead of letting it overflow.
- a25b51a: On the canvas, the `@` that opens the page picker is no longer typed in its search field.
- e792706: A text, number, date, link or progress cell writes only what its reader changed, when it is left (a text or a number at each pause in typing too): an untouched cell no longer writes over a colleague's value, an edit is no longer lost when the document closes, the view changes or the row leaves the screen, and nothing is written to a deleted row. An empty progress cell opened then left stays empty. A data source that extends `DatabaseBlockDataSource` and overrides `getRows()` must override the new `rowDeleted()` as well.
- e792706: A date picker, tag menu or page picker closes with its cell when the view or the document goes away.
- 2f4600a: Charts use the host font and repaint when it loads. Bar charts reserve space for formatted value labels at the edge of the plot.
  Line charts label actual periods in the source time zone and centre a single observation on its own date.
- 47a18c6: Repaint charts and maps when the active editor theme changes, keeping the current map position and zoom.
- 3a755ac: A picture or file that is named on the page before its bytes are stored no longer says "not found" until a reload. It keeps loading while it is asked for again, six times over 90 seconds, once for all the blocks that show it. After that it says "not found", and is still asked for during about an hour, at one, two, four, then every five minutes. Later it is asked for each time the network is back or a block shows it again. An attachment can be replaced while its file is waited for. A host whose `get` throws is not asked again after its first error, even one that is not about the network: answer `null` for a file that may still come.
- 70d04da: "Create linked page" keeps the blocks in their order: one with children no longer ends up after the ones that followed it. The notes of a canvas selection keep theirs too.
- df94deb: On a phone, a menu opened inside an element the host shows in the browser's top layer is no longer hidden under it: the host marks that element with `data-popup-root="top-layer"`.
- e792706: A number cell opens on its exact value, no longer on the rounded text it is displayed with, so leaving it no longer rounds the stored number. 0 opens as 0.
- ec36026: A picture or file pasted in a page is written once, naming its file: a page locked or closed during the upload, or a block taken out of view, no longer leaves a block that names no file. A file the host refuses is not inserted, and the rest of the paste is; a block that fails to convert no longer drops the ones after it. On a page locked before the host answers, the file is not inserted and the person is told. A paste that brings no file no longer leaves a listener behind. The caret follows the paste only if the person has not moved it meanwhile. A line pasted in another keeps the order of the lines under it, and brings the pictures it had under it.
- f93e341: A paste that brings pictures waits for the host to store them, and now lands where it was made: under the same block, whatever other people wrote above it or deleted meanwhile. Undoing it no longer takes away the words typed during the wait.
- f256b40: A progress value stays on one line: in a narrow column or panel the bar shrinks first, and only a value wider than its cell ends in an ellipsis. A negative value draws an empty bar instead of a full one.
- 14e0596: A gesture that ends after the document turned read-only no longer half-writes: images and files are not uploaded for nothing, and the person is told nothing was imported when the lock came meanwhile; "Create linked page" and "Turn into linked page" no longer leave a page nothing links, nor announce it, and say that nothing was changed. The canvas note menu's image button answers again after an insertion that failed.
- 63b654c: Keep nested menus inside narrow windows when neither side of the parent has enough room.
- b90d814: Leaving a table cell closes the cell that was edited, even when a row was added above it meanwhile.
- 0890e6a: Keys typed in one go on a selected cell of the virtual table (behind its flag) all land, after its view was mounted again.
- Updated dependencies [7460efd]
- Updated dependencies [a25b51a]
- Updated dependencies [6541436]
- Updated dependencies [e792706]
- Updated dependencies [e792706]
- Updated dependencies [2f4600a]
- Updated dependencies [62b106b]
- Updated dependencies [badc531]
- Updated dependencies [24e53f9]
- Updated dependencies [47a18c6]
- Updated dependencies [9242e21]
- Updated dependencies [49fb545]
- Updated dependencies [8bddd1a]
- Updated dependencies [6f8afa2]
- Updated dependencies [e08ed04]
- Updated dependencies [9d169fb]
- Updated dependencies [84064b6]
- Updated dependencies [3a755ac]
- Updated dependencies [f5e2457]
- Updated dependencies [c5c0414]
- Updated dependencies [70d04da]
- Updated dependencies [803555b]
- Updated dependencies [52eb6e3]
- Updated dependencies [d397e1b]
- Updated dependencies [df94deb]
- Updated dependencies [e792706]
- Updated dependencies [76012e7]
- Updated dependencies [2745317]
- Updated dependencies [ec36026]
- Updated dependencies [f93e341]
- Updated dependencies [c987b13]
- Updated dependencies [f256b40]
- Updated dependencies [14e0596]
- Updated dependencies [8d81190]
- Updated dependencies [8bb77e1]
- Updated dependencies [63b654c]
- Updated dependencies [b90d814]
- Updated dependencies [2761fdf]
- Updated dependencies [6eb3746]
- Updated dependencies [10a1065]
- Updated dependencies [5fd712a]
- Updated dependencies [92ccf28]
- Updated dependencies [0890e6a]
  - @labre/affine-database-engine@5.6.0
  - @labre/affine-shared@5.6.0
  - @labre/affine-components@5.6.0
  - @labre/affine-block-root@5.6.0
  - @labre/std@5.6.0
  - @labre/affine-database-block@5.6.0
  - @labre/affine-block-image@5.6.0
  - @labre/affine-block-attachment@5.6.0
  - @labre/affine-block-embed-doc@5.6.0
  - @labre/affine-block-embed@5.6.0
  - @labre/affine-block-table@5.6.0
  - @labre/affine-model@5.6.0
  - @labre/affine-gfx-note@5.6.0
  - @labre/affine-database-editor@5.6.0
  - @labre/store@5.6.0
  - @labre/affine-block-code@5.6.0
  - @labre/affine-block-latex@5.6.0
  - @labre/affine-inline-latex@5.6.0
  - @labre/affine-inline-link@5.6.0
  - @labre/affine-block-note@5.6.0
  - @labre/affine-block-surface@5.6.0
  - @labre/affine-block-edgeless-text@5.6.0
  - @labre/affine-gfx-text@5.6.0
  - @labre/affine-widget-edgeless-selected-rect@5.6.0
  - @labre/affine-database-view-block@5.6.0
  - @labre/affine-foundation@5.6.0
  - @labre/affine-fragment-doc-title@5.6.0
  - @labre/affine-widget-keyboard-toolbar@5.6.0
  - @labre/affine-block-bookmark@5.6.0
  - @labre/affine-block-callout@5.6.0
  - @labre/affine-block-divider@5.6.0
  - @labre/affine-block-frame@5.6.0
  - @labre/affine-block-list@5.6.0
  - @labre/affine-block-paragraph@5.6.0
  - @labre/affine-block-surface-ref@5.6.0
  - @labre/affine-fragment-adapter-panel@5.6.0
  - @labre/affine-fragment-frame-panel@5.6.0
  - @labre/affine-fragment-outline@5.6.0
  - @labre/affine-gfx-bpmn@5.6.0
  - @labre/affine-gfx-brush@5.6.0
  - @labre/affine-gfx-c4@5.6.0
  - @labre/affine-gfx-connector@5.6.0
  - @labre/affine-gfx-cynefin-estuarine@5.6.0
  - @labre/affine-gfx-ddd-aggregate@5.6.0
  - @labre/affine-gfx-ddd-context-map@5.6.0
  - @labre/affine-gfx-ddd-core-domain@5.6.0
  - @labre/affine-gfx-ddd-event-storming@5.6.0
  - @labre/affine-gfx-ddd-shared@5.6.0
  - @labre/affine-gfx-edgy@5.6.0
  - @labre/affine-gfx-group@5.6.0
  - @labre/affine-gfx-link@5.6.0
  - @labre/affine-gfx-mindmap@5.6.0
  - @labre/affine-gfx-pointer@5.6.0
  - @labre/affine-gfx-shape@5.6.0
  - @labre/affine-gfx-template@5.6.0
  - @labre/affine-gfx-uml@5.6.0
  - @labre/affine-gfx-wardley@5.6.0
  - @labre/affine-inline-comment@5.6.0
  - @labre/affine-inline-footnote@5.6.0
  - @labre/affine-inline-mention@5.6.0
  - @labre/affine-inline-preset@5.6.0
  - @labre/affine-inline-reference@5.6.0
  - @labre/affine-rich-text@5.6.0
  - @labre/affine-widget-drag-handle@5.6.0
  - @labre/affine-widget-edgeless-auto-connect@5.6.0
  - @labre/affine-widget-edgeless-dragging-area@5.6.0
  - @labre/affine-widget-edgeless-toolbar@5.6.0
  - @labre/affine-widget-edgeless-zoom-toolbar@5.6.0
  - @labre/affine-widget-frame-title@5.6.0
  - @labre/affine-widget-linked-doc@5.6.0
  - @labre/affine-widget-note-slicer@5.6.0
  - @labre/affine-widget-page-dragging-area@5.6.0
  - @labre/affine-widget-remote-selection@5.6.0
  - @labre/affine-widget-scroll-anchoring@5.6.0
  - @labre/affine-widget-slash-menu@5.6.0
  - @labre/affine-widget-thread-marks@5.6.0
  - @labre/affine-widget-toolbar@5.6.0
  - @labre/affine-widget-viewport-overlay@5.6.0
  - @labre/affine-gfx-turbo-renderer@5.6.0
  - @labre/affine-ext-loader@5.6.0
  - @labre/global@5.6.0
  - @labre/sync@5.6.0

## 5.5.1

### Patch Changes

- Updated dependencies [f9b9010]
- Updated dependencies [1dfd1bd]
- Updated dependencies [f4c611a]
- Updated dependencies [3f92ebf]
- Updated dependencies [4aa60d2]
- Updated dependencies [b0d7aa6]
- Updated dependencies [910f591]
  - @labre/affine-database-engine@5.5.1
  - @labre/affine-widget-drag-handle@5.5.1
  - @labre/affine-block-bookmark@5.5.1
  - @labre/affine-widget-thread-marks@5.5.1
  - @labre/affine-block-surface@5.5.1
  - @labre/affine-shared@5.5.1
  - @labre/affine-components@5.5.1
  - @labre/affine-block-image@5.5.1
  - @labre/affine-block-attachment@5.5.1
  - @labre/affine-block-root@5.5.1
  - @labre/affine-database-block@5.5.1
  - @labre/affine-database-editor@5.5.1
  - @labre/affine-database-view-block@5.5.1
  - @labre/affine-foundation@5.5.1
  - @labre/affine-fragment-doc-title@5.5.1
  - @labre/affine-widget-keyboard-toolbar@5.5.1
  - @labre/affine-gfx-note@5.5.1
  - @labre/affine-block-edgeless-text@5.5.1
  - @labre/affine-block-embed@5.5.1
  - @labre/affine-block-embed-doc@5.5.1
  - @labre/affine-block-frame@5.5.1
  - @labre/affine-block-note@5.5.1
  - @labre/affine-block-surface-ref@5.5.1
  - @labre/affine-fragment-frame-panel@5.5.1
  - @labre/affine-gfx-bpmn@5.5.1
  - @labre/affine-gfx-brush@5.5.1
  - @labre/affine-gfx-c4@5.5.1
  - @labre/affine-gfx-connector@5.5.1
  - @labre/affine-gfx-cynefin-estuarine@5.5.1
  - @labre/affine-gfx-ddd-aggregate@5.5.1
  - @labre/affine-gfx-ddd-context-map@5.5.1
  - @labre/affine-gfx-ddd-core-domain@5.5.1
  - @labre/affine-gfx-ddd-event-storming@5.5.1
  - @labre/affine-gfx-ddd-shared@5.5.1
  - @labre/affine-gfx-edgy@5.5.1
  - @labre/affine-gfx-group@5.5.1
  - @labre/affine-gfx-link@5.5.1
  - @labre/affine-gfx-mindmap@5.5.1
  - @labre/affine-gfx-pointer@5.5.1
  - @labre/affine-gfx-shape@5.5.1
  - @labre/affine-gfx-template@5.5.1
  - @labre/affine-gfx-text@5.5.1
  - @labre/affine-gfx-uml@5.5.1
  - @labre/affine-gfx-wardley@5.5.1
  - @labre/affine-widget-edgeless-auto-connect@5.5.1
  - @labre/affine-widget-edgeless-dragging-area@5.5.1
  - @labre/affine-widget-edgeless-selected-rect@5.5.1
  - @labre/affine-widget-edgeless-toolbar@5.5.1
  - @labre/affine-widget-edgeless-zoom-toolbar@5.5.1
  - @labre/affine-widget-frame-title@5.5.1
  - @labre/affine-widget-note-slicer@5.5.1
  - @labre/affine-widget-remote-selection@5.5.1
  - @labre/affine-widget-toolbar@5.5.1
  - @labre/affine-block-callout@5.5.1
  - @labre/affine-block-code@5.5.1
  - @labre/affine-block-divider@5.5.1
  - @labre/affine-block-latex@5.5.1
  - @labre/affine-block-list@5.5.1
  - @labre/affine-block-paragraph@5.5.1
  - @labre/affine-block-table@5.5.1
  - @labre/affine-fragment-adapter-panel@5.5.1
  - @labre/affine-fragment-outline@5.5.1
  - @labre/affine-inline-comment@5.5.1
  - @labre/affine-inline-footnote@5.5.1
  - @labre/affine-inline-latex@5.5.1
  - @labre/affine-inline-link@5.5.1
  - @labre/affine-inline-mention@5.5.1
  - @labre/affine-inline-preset@5.5.1
  - @labre/affine-inline-reference@5.5.1
  - @labre/affine-rich-text@5.5.1
  - @labre/affine-widget-linked-doc@5.5.1
  - @labre/affine-widget-page-dragging-area@5.5.1
  - @labre/affine-widget-scroll-anchoring@5.5.1
  - @labre/affine-widget-slash-menu@5.5.1
  - @labre/affine-widget-viewport-overlay@5.5.1
  - @labre/affine-ext-loader@5.5.1
  - @labre/affine-gfx-turbo-renderer@5.5.1
  - @labre/affine-model@5.5.1
  - @labre/global@5.5.1
  - @labre/std@5.5.1
  - @labre/store@5.5.1
  - @labre/sync@5.5.1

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

- Updated dependencies [633bd04]
- Updated dependencies [633bd04]
- Updated dependencies [633bd04]
  - @labre/affine-database-engine@5.5.0
  - @labre/affine-database-editor@5.5.0
  - @labre/affine-database-block@5.5.0
  - @labre/affine-shared@5.5.0
  - @labre/affine-widget-thread-marks@5.5.0
  - @labre/affine-widget-drag-handle@5.5.0
  - @labre/affine-block-surface-ref@5.5.0
  - @labre/affine-components@5.5.0
  - @labre/affine-block-root@5.5.0
  - @labre/affine-database-view-block@5.5.0
  - @labre/affine-foundation@5.5.0
  - @labre/affine-fragment-doc-title@5.5.0
  - @labre/affine-widget-keyboard-toolbar@5.5.0
  - @labre/affine-widget-toolbar@5.5.0
  - @labre/affine-block-attachment@5.5.0
  - @labre/affine-block-bookmark@5.5.0
  - @labre/affine-block-callout@5.5.0
  - @labre/affine-block-code@5.5.0
  - @labre/affine-block-divider@5.5.0
  - @labre/affine-block-edgeless-text@5.5.0
  - @labre/affine-block-embed@5.5.0
  - @labre/affine-block-embed-doc@5.5.0
  - @labre/affine-block-frame@5.5.0
  - @labre/affine-block-image@5.5.0
  - @labre/affine-block-latex@5.5.0
  - @labre/affine-block-list@5.5.0
  - @labre/affine-block-note@5.5.0
  - @labre/affine-block-paragraph@5.5.0
  - @labre/affine-block-surface@5.5.0
  - @labre/affine-block-table@5.5.0
  - @labre/affine-fragment-adapter-panel@5.5.0
  - @labre/affine-fragment-frame-panel@5.5.0
  - @labre/affine-fragment-outline@5.5.0
  - @labre/affine-gfx-bpmn@5.5.0
  - @labre/affine-gfx-brush@5.5.0
  - @labre/affine-gfx-c4@5.5.0
  - @labre/affine-gfx-connector@5.5.0
  - @labre/affine-gfx-cynefin-estuarine@5.5.0
  - @labre/affine-gfx-ddd-aggregate@5.5.0
  - @labre/affine-gfx-ddd-context-map@5.5.0
  - @labre/affine-gfx-ddd-core-domain@5.5.0
  - @labre/affine-gfx-ddd-event-storming@5.5.0
  - @labre/affine-gfx-ddd-shared@5.5.0
  - @labre/affine-gfx-edgy@5.5.0
  - @labre/affine-gfx-group@5.5.0
  - @labre/affine-gfx-link@5.5.0
  - @labre/affine-gfx-mindmap@5.5.0
  - @labre/affine-gfx-note@5.5.0
  - @labre/affine-gfx-pointer@5.5.0
  - @labre/affine-gfx-shape@5.5.0
  - @labre/affine-gfx-template@5.5.0
  - @labre/affine-gfx-text@5.5.0
  - @labre/affine-gfx-uml@5.5.0
  - @labre/affine-gfx-wardley@5.5.0
  - @labre/affine-inline-comment@5.5.0
  - @labre/affine-inline-footnote@5.5.0
  - @labre/affine-inline-latex@5.5.0
  - @labre/affine-inline-link@5.5.0
  - @labre/affine-inline-mention@5.5.0
  - @labre/affine-inline-preset@5.5.0
  - @labre/affine-inline-reference@5.5.0
  - @labre/affine-rich-text@5.5.0
  - @labre/affine-widget-edgeless-auto-connect@5.5.0
  - @labre/affine-widget-edgeless-dragging-area@5.5.0
  - @labre/affine-widget-edgeless-selected-rect@5.5.0
  - @labre/affine-widget-edgeless-toolbar@5.5.0
  - @labre/affine-widget-edgeless-zoom-toolbar@5.5.0
  - @labre/affine-widget-frame-title@5.5.0
  - @labre/affine-widget-linked-doc@5.5.0
  - @labre/affine-widget-note-slicer@5.5.0
  - @labre/affine-widget-page-dragging-area@5.5.0
  - @labre/affine-widget-remote-selection@5.5.0
  - @labre/affine-widget-scroll-anchoring@5.5.0
  - @labre/affine-widget-slash-menu@5.5.0
  - @labre/affine-widget-viewport-overlay@5.5.0
  - @labre/affine-ext-loader@5.5.0
  - @labre/affine-gfx-turbo-renderer@5.5.0
  - @labre/affine-model@5.5.0
  - @labre/global@5.5.0
  - @labre/std@5.5.0
  - @labre/store@5.5.0
  - @labre/sync@5.5.0

## 5.4.0

### Patch Changes

- Updated dependencies [f29dd5c]
- Updated dependencies [f29dd5c]
  - @labre/affine-fragment-doc-title@5.4.0
  - @labre/affine-components@5.4.0
  - @labre/affine-block-note@5.4.0
  - @labre/affine-fragment-outline@5.4.0
  - @labre/affine-widget-keyboard-toolbar@5.4.0
  - @labre/affine-block-attachment@5.4.0
  - @labre/affine-block-bookmark@5.4.0
  - @labre/affine-block-callout@5.4.0
  - @labre/affine-block-code@5.4.0
  - @labre/affine-block-divider@5.4.0
  - @labre/affine-block-edgeless-text@5.4.0
  - @labre/affine-block-embed@5.4.0
  - @labre/affine-block-embed-doc@5.4.0
  - @labre/affine-block-frame@5.4.0
  - @labre/affine-block-image@5.4.0
  - @labre/affine-block-latex@5.4.0
  - @labre/affine-block-list@5.4.0
  - @labre/affine-block-paragraph@5.4.0
  - @labre/affine-block-root@5.4.0
  - @labre/affine-block-surface@5.4.0
  - @labre/affine-block-surface-ref@5.4.0
  - @labre/affine-block-table@5.4.0
  - @labre/affine-database-block@5.4.0
  - @labre/affine-database-editor@5.4.0
  - @labre/affine-database-engine@5.4.0
  - @labre/affine-database-view-block@5.4.0
  - @labre/affine-foundation@5.4.0
  - @labre/affine-fragment-adapter-panel@5.4.0
  - @labre/affine-fragment-frame-panel@5.4.0
  - @labre/affine-gfx-bpmn@5.4.0
  - @labre/affine-gfx-brush@5.4.0
  - @labre/affine-gfx-c4@5.4.0
  - @labre/affine-gfx-connector@5.4.0
  - @labre/affine-gfx-cynefin-estuarine@5.4.0
  - @labre/affine-gfx-ddd-context-map@5.4.0
  - @labre/affine-gfx-ddd-core-domain@5.4.0
  - @labre/affine-gfx-ddd-event-storming@5.4.0
  - @labre/affine-gfx-edgy@5.4.0
  - @labre/affine-gfx-group@5.4.0
  - @labre/affine-gfx-link@5.4.0
  - @labre/affine-gfx-mindmap@5.4.0
  - @labre/affine-gfx-note@5.4.0
  - @labre/affine-gfx-pointer@5.4.0
  - @labre/affine-gfx-shape@5.4.0
  - @labre/affine-gfx-template@5.4.0
  - @labre/affine-gfx-text@5.4.0
  - @labre/affine-gfx-wardley@5.4.0
  - @labre/affine-inline-footnote@5.4.0
  - @labre/affine-inline-latex@5.4.0
  - @labre/affine-inline-link@5.4.0
  - @labre/affine-inline-mention@5.4.0
  - @labre/affine-inline-preset@5.4.0
  - @labre/affine-inline-reference@5.4.0
  - @labre/affine-rich-text@5.4.0
  - @labre/affine-widget-drag-handle@5.4.0
  - @labre/affine-widget-edgeless-auto-connect@5.4.0
  - @labre/affine-widget-edgeless-dragging-area@5.4.0
  - @labre/affine-widget-edgeless-selected-rect@5.4.0
  - @labre/affine-widget-edgeless-toolbar@5.4.0
  - @labre/affine-widget-edgeless-zoom-toolbar@5.4.0
  - @labre/affine-widget-frame-title@5.4.0
  - @labre/affine-widget-linked-doc@5.4.0
  - @labre/affine-widget-note-slicer@5.4.0
  - @labre/affine-widget-remote-selection@5.4.0
  - @labre/affine-widget-slash-menu@5.4.0
  - @labre/affine-widget-toolbar@5.4.0
  - @labre/affine-gfx-ddd-aggregate@5.4.0
  - @labre/affine-gfx-ddd-shared@5.4.0
  - @labre/affine-gfx-uml@5.4.0
  - @labre/affine-widget-thread-marks@5.4.0
  - @labre/affine-inline-comment@5.4.0
  - @labre/affine-ext-loader@5.4.0
  - @labre/affine-gfx-turbo-renderer@5.4.0
  - @labre/affine-model@5.4.0
  - @labre/affine-shared@5.4.0
  - @labre/affine-widget-page-dragging-area@5.4.0
  - @labre/affine-widget-scroll-anchoring@5.4.0
  - @labre/affine-widget-viewport-overlay@5.4.0
  - @labre/global@5.4.0
  - @labre/std@5.4.0
  - @labre/store@5.4.0
  - @labre/sync@5.4.0

## 5.3.2

### Patch Changes

- Updated dependencies [bcb7ee2]
- Updated dependencies [a8f0784]
- Updated dependencies [33d25cf]
- Updated dependencies [a9ec47d]
- Updated dependencies [2d8256c]
- Updated dependencies [968412a]
- Updated dependencies [68eb194]
- Updated dependencies [a774497]
- Updated dependencies [6167470]
- Updated dependencies [7ff308a]
- Updated dependencies [b8b2315]
  - @labre/affine-block-code@5.3.2
  - @labre/affine-gfx-connector@5.3.2
  - @labre/affine-widget-edgeless-selected-rect@5.3.2
  - @labre/affine-database-block@5.3.2
  - @labre/affine-widget-drag-handle@5.3.2
  - @labre/affine-block-embed@5.3.2
  - @labre/std@5.3.2
  - @labre/affine-shared@5.3.2
  - @labre/affine-block-root@5.3.2
  - @labre/affine-block-surface@5.3.2
  - @labre/affine-components@5.3.2
  - @labre/affine-block-image@5.3.2
  - @labre/affine-gfx-mindmap@5.3.2
  - @labre/affine-gfx-bpmn@5.3.2
  - @labre/affine-gfx-c4@5.3.2
  - @labre/affine-gfx-ddd-context-map@5.3.2
  - @labre/affine-gfx-ddd-core-domain@5.3.2
  - @labre/affine-gfx-ddd-event-storming@5.3.2
  - @labre/affine-gfx-edgy@5.3.2
  - @labre/affine-gfx-shape@5.3.2
  - @labre/affine-gfx-uml@5.3.2
  - @labre/affine-gfx-wardley@5.3.2
  - @labre/affine-widget-note-slicer@5.3.2
  - @labre/affine-database-editor@5.3.2
  - @labre/affine-database-view-block@5.3.2
  - @labre/affine-widget-keyboard-toolbar@5.3.2
  - @labre/affine-widget-toolbar@5.3.2
  - @labre/affine-block-bookmark@5.3.2
  - @labre/affine-block-embed-doc@5.3.2
  - @labre/affine-block-note@5.3.2
  - @labre/affine-gfx-link@5.3.2
  - @labre/affine-block-attachment@5.3.2
  - @labre/affine-block-callout@5.3.2
  - @labre/affine-block-divider@5.3.2
  - @labre/affine-block-edgeless-text@5.3.2
  - @labre/affine-block-frame@5.3.2
  - @labre/affine-block-latex@5.3.2
  - @labre/affine-block-list@5.3.2
  - @labre/affine-block-paragraph@5.3.2
  - @labre/affine-block-surface-ref@5.3.2
  - @labre/affine-block-table@5.3.2
  - @labre/affine-database-engine@5.3.2
  - @labre/affine-foundation@5.3.2
  - @labre/affine-fragment-adapter-panel@5.3.2
  - @labre/affine-fragment-doc-title@5.3.2
  - @labre/affine-fragment-frame-panel@5.3.2
  - @labre/affine-fragment-outline@5.3.2
  - @labre/affine-gfx-brush@5.3.2
  - @labre/affine-gfx-cynefin-estuarine@5.3.2
  - @labre/affine-gfx-ddd-aggregate@5.3.2
  - @labre/affine-gfx-ddd-shared@5.3.2
  - @labre/affine-gfx-group@5.3.2
  - @labre/affine-gfx-note@5.3.2
  - @labre/affine-gfx-pointer@5.3.2
  - @labre/affine-gfx-template@5.3.2
  - @labre/affine-gfx-text@5.3.2
  - @labre/affine-gfx-turbo-renderer@5.3.2
  - @labre/affine-inline-comment@5.3.2
  - @labre/affine-inline-footnote@5.3.2
  - @labre/affine-inline-latex@5.3.2
  - @labre/affine-inline-link@5.3.2
  - @labre/affine-inline-mention@5.3.2
  - @labre/affine-inline-preset@5.3.2
  - @labre/affine-inline-reference@5.3.2
  - @labre/affine-model@5.3.2
  - @labre/affine-rich-text@5.3.2
  - @labre/affine-widget-edgeless-auto-connect@5.3.2
  - @labre/affine-widget-edgeless-dragging-area@5.3.2
  - @labre/affine-widget-edgeless-toolbar@5.3.2
  - @labre/affine-widget-edgeless-zoom-toolbar@5.3.2
  - @labre/affine-widget-frame-title@5.3.2
  - @labre/affine-widget-linked-doc@5.3.2
  - @labre/affine-widget-page-dragging-area@5.3.2
  - @labre/affine-widget-remote-selection@5.3.2
  - @labre/affine-widget-scroll-anchoring@5.3.2
  - @labre/affine-widget-slash-menu@5.3.2
  - @labre/affine-widget-thread-marks@5.3.2
  - @labre/affine-widget-viewport-overlay@5.3.2
  - @labre/affine-ext-loader@5.3.2
  - @labre/global@5.3.2
  - @labre/store@5.3.2
  - @labre/sync@5.3.2

## 5.3.1

### Patch Changes

- Updated dependencies [1c7afba]
  - @labre/affine-database-engine@5.3.1
  - @labre/affine-database-block@5.3.1
  - @labre/affine-block-root@5.3.1
  - @labre/affine-database-editor@5.3.1
  - @labre/affine-database-view-block@5.3.1
  - @labre/affine-foundation@5.3.1
  - @labre/affine-fragment-doc-title@5.3.1
  - @labre/affine-widget-keyboard-toolbar@5.3.1
  - @labre/affine-widget-toolbar@5.3.1
  - @labre/affine-block-note@5.3.1
  - @labre/affine-fragment-outline@5.3.1
  - @labre/affine-block-latex@5.3.1
  - @labre/affine-widget-drag-handle@5.3.1
  - @labre/affine-widget-note-slicer@5.3.1
  - @labre/affine-block-attachment@5.3.1
  - @labre/affine-block-bookmark@5.3.1
  - @labre/affine-block-callout@5.3.1
  - @labre/affine-block-code@5.3.1
  - @labre/affine-block-divider@5.3.1
  - @labre/affine-block-edgeless-text@5.3.1
  - @labre/affine-block-embed@5.3.1
  - @labre/affine-block-embed-doc@5.3.1
  - @labre/affine-block-frame@5.3.1
  - @labre/affine-block-image@5.3.1
  - @labre/affine-block-list@5.3.1
  - @labre/affine-block-paragraph@5.3.1
  - @labre/affine-block-surface@5.3.1
  - @labre/affine-block-surface-ref@5.3.1
  - @labre/affine-block-table@5.3.1
  - @labre/affine-components@5.3.1
  - @labre/affine-ext-loader@5.3.1
  - @labre/affine-fragment-adapter-panel@5.3.1
  - @labre/affine-fragment-frame-panel@5.3.1
  - @labre/affine-gfx-bpmn@5.3.1
  - @labre/affine-gfx-brush@5.3.1
  - @labre/affine-gfx-c4@5.3.1
  - @labre/affine-gfx-connector@5.3.1
  - @labre/affine-gfx-cynefin-estuarine@5.3.1
  - @labre/affine-gfx-ddd-aggregate@5.3.1
  - @labre/affine-gfx-ddd-context-map@5.3.1
  - @labre/affine-gfx-ddd-core-domain@5.3.1
  - @labre/affine-gfx-ddd-event-storming@5.3.1
  - @labre/affine-gfx-ddd-shared@5.3.1
  - @labre/affine-gfx-edgy@5.3.1
  - @labre/affine-gfx-group@5.3.1
  - @labre/affine-gfx-link@5.3.1
  - @labre/affine-gfx-mindmap@5.3.1
  - @labre/affine-gfx-note@5.3.1
  - @labre/affine-gfx-pointer@5.3.1
  - @labre/affine-gfx-shape@5.3.1
  - @labre/affine-gfx-template@5.3.1
  - @labre/affine-gfx-text@5.3.1
  - @labre/affine-gfx-turbo-renderer@5.3.1
  - @labre/affine-gfx-uml@5.3.1
  - @labre/affine-gfx-wardley@5.3.1
  - @labre/affine-inline-comment@5.3.1
  - @labre/affine-inline-footnote@5.3.1
  - @labre/affine-inline-latex@5.3.1
  - @labre/affine-inline-link@5.3.1
  - @labre/affine-inline-mention@5.3.1
  - @labre/affine-inline-preset@5.3.1
  - @labre/affine-inline-reference@5.3.1
  - @labre/affine-model@5.3.1
  - @labre/affine-rich-text@5.3.1
  - @labre/affine-shared@5.3.1
  - @labre/affine-widget-edgeless-auto-connect@5.3.1
  - @labre/affine-widget-edgeless-dragging-area@5.3.1
  - @labre/affine-widget-edgeless-selected-rect@5.3.1
  - @labre/affine-widget-edgeless-toolbar@5.3.1
  - @labre/affine-widget-edgeless-zoom-toolbar@5.3.1
  - @labre/affine-widget-frame-title@5.3.1
  - @labre/affine-widget-linked-doc@5.3.1
  - @labre/affine-widget-page-dragging-area@5.3.1
  - @labre/affine-widget-remote-selection@5.3.1
  - @labre/affine-widget-scroll-anchoring@5.3.1
  - @labre/affine-widget-slash-menu@5.3.1
  - @labre/affine-widget-thread-marks@5.3.1
  - @labre/affine-widget-viewport-overlay@5.3.1
  - @labre/global@5.3.1
  - @labre/std@5.3.1
  - @labre/store@5.3.1
  - @labre/sync@5.3.1

## 5.3.0

### Patch Changes

- Updated dependencies [dcde63d]
- Updated dependencies [dcde63d]
- Updated dependencies [dcde63d]
  - @labre/affine-database-engine@5.3.0
  - @labre/affine-database-block@5.3.0
  - @labre/affine-components@5.3.0
  - @labre/affine-fragment-doc-title@5.3.0
  - @labre/affine-block-root@5.3.0
  - @labre/affine-database-editor@5.3.0
  - @labre/affine-database-view-block@5.3.0
  - @labre/affine-foundation@5.3.0
  - @labre/affine-widget-keyboard-toolbar@5.3.0
  - @labre/affine-widget-toolbar@5.3.0
  - @labre/affine-block-attachment@5.3.0
  - @labre/affine-block-bookmark@5.3.0
  - @labre/affine-block-callout@5.3.0
  - @labre/affine-block-code@5.3.0
  - @labre/affine-block-divider@5.3.0
  - @labre/affine-block-edgeless-text@5.3.0
  - @labre/affine-block-embed@5.3.0
  - @labre/affine-block-embed-doc@5.3.0
  - @labre/affine-block-frame@5.3.0
  - @labre/affine-block-image@5.3.0
  - @labre/affine-block-latex@5.3.0
  - @labre/affine-block-list@5.3.0
  - @labre/affine-block-note@5.3.0
  - @labre/affine-block-paragraph@5.3.0
  - @labre/affine-block-surface@5.3.0
  - @labre/affine-block-surface-ref@5.3.0
  - @labre/affine-block-table@5.3.0
  - @labre/affine-fragment-adapter-panel@5.3.0
  - @labre/affine-fragment-frame-panel@5.3.0
  - @labre/affine-fragment-outline@5.3.0
  - @labre/affine-gfx-bpmn@5.3.0
  - @labre/affine-gfx-brush@5.3.0
  - @labre/affine-gfx-c4@5.3.0
  - @labre/affine-gfx-connector@5.3.0
  - @labre/affine-gfx-cynefin-estuarine@5.3.0
  - @labre/affine-gfx-ddd-context-map@5.3.0
  - @labre/affine-gfx-ddd-core-domain@5.3.0
  - @labre/affine-gfx-ddd-event-storming@5.3.0
  - @labre/affine-gfx-edgy@5.3.0
  - @labre/affine-gfx-group@5.3.0
  - @labre/affine-gfx-link@5.3.0
  - @labre/affine-gfx-mindmap@5.3.0
  - @labre/affine-gfx-note@5.3.0
  - @labre/affine-gfx-pointer@5.3.0
  - @labre/affine-gfx-shape@5.3.0
  - @labre/affine-gfx-template@5.3.0
  - @labre/affine-gfx-text@5.3.0
  - @labre/affine-gfx-wardley@5.3.0
  - @labre/affine-inline-footnote@5.3.0
  - @labre/affine-inline-latex@5.3.0
  - @labre/affine-inline-link@5.3.0
  - @labre/affine-inline-mention@5.3.0
  - @labre/affine-inline-preset@5.3.0
  - @labre/affine-inline-reference@5.3.0
  - @labre/affine-rich-text@5.3.0
  - @labre/affine-widget-drag-handle@5.3.0
  - @labre/affine-widget-edgeless-auto-connect@5.3.0
  - @labre/affine-widget-edgeless-dragging-area@5.3.0
  - @labre/affine-widget-edgeless-selected-rect@5.3.0
  - @labre/affine-widget-edgeless-toolbar@5.3.0
  - @labre/affine-widget-edgeless-zoom-toolbar@5.3.0
  - @labre/affine-widget-frame-title@5.3.0
  - @labre/affine-widget-linked-doc@5.3.0
  - @labre/affine-widget-note-slicer@5.3.0
  - @labre/affine-widget-remote-selection@5.3.0
  - @labre/affine-widget-slash-menu@5.3.0
  - @labre/affine-gfx-ddd-aggregate@5.3.0
  - @labre/affine-gfx-ddd-shared@5.3.0
  - @labre/affine-gfx-uml@5.3.0
  - @labre/affine-widget-thread-marks@5.3.0
  - @labre/affine-inline-comment@5.3.0
  - @labre/affine-ext-loader@5.3.0
  - @labre/affine-gfx-turbo-renderer@5.3.0
  - @labre/affine-model@5.3.0
  - @labre/affine-shared@5.3.0
  - @labre/affine-widget-page-dragging-area@5.3.0
  - @labre/affine-widget-scroll-anchoring@5.3.0
  - @labre/affine-widget-viewport-overlay@5.3.0
  - @labre/global@5.3.0
  - @labre/std@5.3.0
  - @labre/store@5.3.0
  - @labre/sync@5.3.0

## 5.2.0

### Minor Changes

- c066d03: - New: Relation and Rollup columns for a hosted source whose rows are documents (ADR 0062). `hostedRelationColumnConfig` (type `relation`: chips of linked pages that open their row, a searchable picker, "Related to", "Limit", "Show on <target>") and `hostedRollupColumnConfig` (type `rollup`: a read-only value the host computes, "Relation", "Property", "Calculate"), from `@labre/affine/blocks/database`. The inline database does not offer them.
  - New seam: `HostedDataSourceBase.relationHost?: RelationHost` (sources, rows, titles, columns, open a row, create a two-way mirror). Absent: chips show their ids, no picker, the settings say "Not available here".
  - New: `ROLLUP_CALCULATIONS`, `rollupCalculationsFor(type)`, `RollupValue` and their readers, in an editor-free module.
  - New: `PropertyConfig.menu`, a type's own settings in every property menu, right after "Type".
  - New: `PropertyConfig.freeText: false` marks a type whose cell holds no free text (select, multi-select, relation): a key typed on the selected table cell opens its picker searching for it, and is never written as text. `fromString` and `fromJson` receive the cell's `oldValue`; `Property.valueSetFromString` writes nothing when the parse hands it back unchanged.
  - Fix: a readonly column (a rollup, a locked view) refuses every cell write, paste, fill, Delete and group moves included; the group-by writes a card's value as json, so a relation keeps its links' keys and its "1 page" limit.
  - Fix: a group by a relation is titled by its page title (a tag group reads the tags its column's type offers, not only the stored options); the relation and rollup settings stay open on a choice; a rollup number aligns right like a Number cell.
  - New: a mobile context menu that declares a search (the relation picker) shows a search field in its bottom sheet, filtering as on a desktop.
  - Fix: a context-menu item with `closeOnSelect: false` no longer runs the menu's `onComplete`, so a pick inside a sub-menu keeps the whole menu open (the relation and rollup settings are one flow).

### Patch Changes

- Updated dependencies [c066d03]
  - @labre/affine-database-block@5.2.0
  - @labre/affine-database-engine@5.2.0
  - @labre/affine-block-root@5.2.0
  - @labre/affine-database-editor@5.2.0
  - @labre/affine-database-view-block@5.2.0
  - @labre/affine-widget-keyboard-toolbar@5.2.0
  - @labre/affine-widget-toolbar@5.2.0
  - @labre/affine-foundation@5.2.0
  - @labre/affine-fragment-doc-title@5.2.0
  - @labre/affine-block-note@5.2.0
  - @labre/affine-fragment-outline@5.2.0
  - @labre/affine-block-latex@5.2.0
  - @labre/affine-widget-drag-handle@5.2.0
  - @labre/affine-widget-note-slicer@5.2.0
  - @labre/affine-block-attachment@5.2.0
  - @labre/affine-block-bookmark@5.2.0
  - @labre/affine-block-callout@5.2.0
  - @labre/affine-block-code@5.2.0
  - @labre/affine-block-divider@5.2.0
  - @labre/affine-block-edgeless-text@5.2.0
  - @labre/affine-block-embed@5.2.0
  - @labre/affine-block-embed-doc@5.2.0
  - @labre/affine-block-frame@5.2.0
  - @labre/affine-block-image@5.2.0
  - @labre/affine-block-list@5.2.0
  - @labre/affine-block-paragraph@5.2.0
  - @labre/affine-block-surface@5.2.0
  - @labre/affine-block-surface-ref@5.2.0
  - @labre/affine-block-table@5.2.0
  - @labre/affine-components@5.2.0
  - @labre/affine-ext-loader@5.2.0
  - @labre/affine-fragment-adapter-panel@5.2.0
  - @labre/affine-fragment-frame-panel@5.2.0
  - @labre/affine-gfx-bpmn@5.2.0
  - @labre/affine-gfx-brush@5.2.0
  - @labre/affine-gfx-c4@5.2.0
  - @labre/affine-gfx-connector@5.2.0
  - @labre/affine-gfx-cynefin-estuarine@5.2.0
  - @labre/affine-gfx-ddd-aggregate@5.2.0
  - @labre/affine-gfx-ddd-context-map@5.2.0
  - @labre/affine-gfx-ddd-core-domain@5.2.0
  - @labre/affine-gfx-ddd-event-storming@5.2.0
  - @labre/affine-gfx-ddd-shared@5.2.0
  - @labre/affine-gfx-edgy@5.2.0
  - @labre/affine-gfx-group@5.2.0
  - @labre/affine-gfx-link@5.2.0
  - @labre/affine-gfx-mindmap@5.2.0
  - @labre/affine-gfx-note@5.2.0
  - @labre/affine-gfx-pointer@5.2.0
  - @labre/affine-gfx-shape@5.2.0
  - @labre/affine-gfx-template@5.2.0
  - @labre/affine-gfx-text@5.2.0
  - @labre/affine-gfx-turbo-renderer@5.2.0
  - @labre/affine-gfx-uml@5.2.0
  - @labre/affine-gfx-wardley@5.2.0
  - @labre/affine-inline-comment@5.2.0
  - @labre/affine-inline-footnote@5.2.0
  - @labre/affine-inline-latex@5.2.0
  - @labre/affine-inline-link@5.2.0
  - @labre/affine-inline-mention@5.2.0
  - @labre/affine-inline-preset@5.2.0
  - @labre/affine-inline-reference@5.2.0
  - @labre/affine-model@5.2.0
  - @labre/affine-rich-text@5.2.0
  - @labre/affine-shared@5.2.0
  - @labre/affine-widget-edgeless-auto-connect@5.2.0
  - @labre/affine-widget-edgeless-dragging-area@5.2.0
  - @labre/affine-widget-edgeless-selected-rect@5.2.0
  - @labre/affine-widget-edgeless-toolbar@5.2.0
  - @labre/affine-widget-edgeless-zoom-toolbar@5.2.0
  - @labre/affine-widget-frame-title@5.2.0
  - @labre/affine-widget-linked-doc@5.2.0
  - @labre/affine-widget-page-dragging-area@5.2.0
  - @labre/affine-widget-remote-selection@5.2.0
  - @labre/affine-widget-scroll-anchoring@5.2.0
  - @labre/affine-widget-slash-menu@5.2.0
  - @labre/affine-widget-thread-marks@5.2.0
  - @labre/affine-widget-viewport-overlay@5.2.0
  - @labre/global@5.2.0
  - @labre/std@5.2.0
  - @labre/store@5.2.0
  - @labre/sync@5.2.0

## 5.1.0

### Minor Changes

- ed62500: A host with no editor (a server, the Labre workspace connector) can now read, search, localize and place the Templates panel's catalogue: `@formicoidea/labre-core/gfx/template/catalogue` exports the built-in categories in the panel's order (`builtInTemplateCategories`: Other, then Slides), the panel's own search predicate (`templateMatches`), `loadTemplates`, a template's stable id (`templateId(category, template)`, `<category name>/<template name>` in English), `localizeTemplate(template, translation?)`, which takes the object you pass to `TranslationExtension` and returns the snapshot the panel would insert in that language (the English build without one), always a fresh copy you may mutate, and `slideNumberOf`, the rank a slide mask's last element (its number) is given after insertion. The Mind Map category is `mindmapTemplateCategory` on `@formicoidea/labre-core/gfx/mindmap/interchange`, the Aggregate Design Canvas's `aggregateTemplateCategory` on the new `@formicoidea/labre-framework-ddd-aggregate/interchange`; these entries load no DOM, no Lit and no editor. The nine frameworks' full template categories still need the editor (their hand-composed templates do not: each framework's `...ComposedTemplateCategory` on its `/interchange`). `@formicoidea/labre-core/shared/headless` gains `translateKey`, `TranslationProvider`, `HEADING_SCALE` and three chrome wordings, `@formicoidea/labre-core/model/headless` `DefaultTheme`, `Color`, `ColorScheme` and `resolveColor`. Every template inserts exactly what it inserted before; nothing new is stored.
- 5894256: - New: `wardleyAreaPolygonElement(corners, name?)` on the Wardley `./interchange` builds the polygonal area the tool draws through those corners (ADR 0045).
  - New headless entries: `@labre/affine-gfx-shape/headless` (core `./gfx/shape/headless`), the polygon tool's corner and outline rules; `indexOverBackgrounds`, `StackedElement` and `ZOOM_MIN` on `@labre/affine-block-surface/interchange`.
  - Fixed: the polygon tool draws nothing on a readonly document or through collinear corners.

### Patch Changes

- Updated dependencies [4d97d4c]
- Updated dependencies [ed62500]
- Updated dependencies [5894256]
  - @labre/affine-gfx-wardley@5.1.0
  - @labre/affine-gfx-edgy@5.1.0
  - @labre/affine-gfx-bpmn@5.1.0
  - @labre/affine-gfx-cynefin-estuarine@5.1.0
  - @labre/affine-gfx-template@5.1.0
  - @labre/affine-gfx-mindmap@5.1.0
  - @labre/affine-gfx-ddd-aggregate@5.1.0
  - @labre/affine-shared@5.1.0
  - @labre/affine-model@5.1.0
  - @labre/affine-gfx-shape@5.1.0
  - @labre/affine-block-surface@5.1.0
  - @labre/affine-gfx-c4@5.1.0
  - @labre/affine-gfx-ddd-context-map@5.1.0
  - @labre/affine-gfx-ddd-core-domain@5.1.0
  - @labre/affine-gfx-ddd-event-storming@5.1.0
  - @labre/affine-gfx-uml@5.1.0
  - @labre/affine-block-root@5.1.0
  - @labre/affine-widget-edgeless-selected-rect@5.1.0
  - @labre/affine-block-attachment@5.1.0
  - @labre/affine-block-bookmark@5.1.0
  - @labre/affine-block-callout@5.1.0
  - @labre/affine-block-code@5.1.0
  - @labre/affine-block-divider@5.1.0
  - @labre/affine-block-edgeless-text@5.1.0
  - @labre/affine-block-embed@5.1.0
  - @labre/affine-block-embed-doc@5.1.0
  - @labre/affine-block-frame@5.1.0
  - @labre/affine-block-image@5.1.0
  - @labre/affine-block-latex@5.1.0
  - @labre/affine-block-list@5.1.0
  - @labre/affine-block-note@5.1.0
  - @labre/affine-block-paragraph@5.1.0
  - @labre/affine-block-surface-ref@5.1.0
  - @labre/affine-block-table@5.1.0
  - @labre/affine-components@5.1.0
  - @labre/affine-database-block@5.1.0
  - @labre/affine-database-editor@5.1.0
  - @labre/affine-database-engine@5.1.0
  - @labre/affine-database-view-block@5.1.0
  - @labre/affine-foundation@5.1.0
  - @labre/affine-fragment-adapter-panel@5.1.0
  - @labre/affine-fragment-doc-title@5.1.0
  - @labre/affine-fragment-frame-panel@5.1.0
  - @labre/affine-fragment-outline@5.1.0
  - @labre/affine-gfx-brush@5.1.0
  - @labre/affine-gfx-connector@5.1.0
  - @labre/affine-gfx-ddd-shared@5.1.0
  - @labre/affine-gfx-group@5.1.0
  - @labre/affine-gfx-link@5.1.0
  - @labre/affine-gfx-note@5.1.0
  - @labre/affine-gfx-pointer@5.1.0
  - @labre/affine-gfx-text@5.1.0
  - @labre/affine-inline-comment@5.1.0
  - @labre/affine-inline-footnote@5.1.0
  - @labre/affine-inline-latex@5.1.0
  - @labre/affine-inline-link@5.1.0
  - @labre/affine-inline-mention@5.1.0
  - @labre/affine-inline-preset@5.1.0
  - @labre/affine-inline-reference@5.1.0
  - @labre/affine-rich-text@5.1.0
  - @labre/affine-widget-drag-handle@5.1.0
  - @labre/affine-widget-edgeless-auto-connect@5.1.0
  - @labre/affine-widget-edgeless-dragging-area@5.1.0
  - @labre/affine-widget-edgeless-toolbar@5.1.0
  - @labre/affine-widget-edgeless-zoom-toolbar@5.1.0
  - @labre/affine-widget-frame-title@5.1.0
  - @labre/affine-widget-keyboard-toolbar@5.1.0
  - @labre/affine-widget-linked-doc@5.1.0
  - @labre/affine-widget-note-slicer@5.1.0
  - @labre/affine-widget-page-dragging-area@5.1.0
  - @labre/affine-widget-remote-selection@5.1.0
  - @labre/affine-widget-scroll-anchoring@5.1.0
  - @labre/affine-widget-slash-menu@5.1.0
  - @labre/affine-widget-thread-marks@5.1.0
  - @labre/affine-widget-toolbar@5.1.0
  - @labre/affine-widget-viewport-overlay@5.1.0
  - @labre/affine-ext-loader@5.1.0
  - @labre/affine-gfx-turbo-renderer@5.1.0
  - @labre/global@5.1.0
  - @labre/std@5.1.0
  - @labre/store@5.1.0
  - @labre/sync@5.1.0

## 5.0.0

### Patch Changes

- Updated dependencies [6094855]
- Updated dependencies [e925796]
- Updated dependencies [a1349f2]
- Updated dependencies [f19512f]
  - @labre/affine-gfx-connector@5.0.0
  - @labre/global@5.0.0
  - @labre/affine-shared@5.0.0
  - @labre/affine-components@5.0.0
  - @labre/affine-block-bookmark@5.0.0
  - @labre/affine-block-embed@5.0.0
  - @labre/affine-inline-footnote@5.0.0
  - @labre/affine-block-image@5.0.0
  - @labre/affine-gfx-wardley@5.0.0
  - @labre/affine-block-root@5.0.0
  - @labre/affine-gfx-bpmn@5.0.0
  - @labre/affine-gfx-c4@5.0.0
  - @labre/affine-gfx-ddd-context-map@5.0.0
  - @labre/affine-gfx-ddd-core-domain@5.0.0
  - @labre/affine-gfx-ddd-event-storming@5.0.0
  - @labre/affine-gfx-edgy@5.0.0
  - @labre/affine-gfx-mindmap@5.0.0
  - @labre/affine-gfx-shape@5.0.0
  - @labre/affine-gfx-uml@5.0.0
  - @labre/affine-widget-edgeless-selected-rect@5.0.0
  - @labre/affine-block-attachment@5.0.0
  - @labre/affine-block-callout@5.0.0
  - @labre/affine-block-code@5.0.0
  - @labre/affine-block-divider@5.0.0
  - @labre/affine-block-edgeless-text@5.0.0
  - @labre/affine-block-embed-doc@5.0.0
  - @labre/affine-block-frame@5.0.0
  - @labre/affine-block-latex@5.0.0
  - @labre/affine-block-list@5.0.0
  - @labre/affine-block-note@5.0.0
  - @labre/affine-block-paragraph@5.0.0
  - @labre/affine-block-surface@5.0.0
  - @labre/affine-block-surface-ref@5.0.0
  - @labre/affine-block-table@5.0.0
  - @labre/affine-database-block@5.0.0
  - @labre/affine-database-editor@5.0.0
  - @labre/affine-database-engine@5.0.0
  - @labre/affine-database-view-block@5.0.0
  - @labre/affine-ext-loader@5.0.0
  - @labre/affine-foundation@5.0.0
  - @labre/affine-fragment-adapter-panel@5.0.0
  - @labre/affine-fragment-doc-title@5.0.0
  - @labre/affine-fragment-frame-panel@5.0.0
  - @labre/affine-fragment-outline@5.0.0
  - @labre/affine-gfx-brush@5.0.0
  - @labre/affine-gfx-cynefin-estuarine@5.0.0
  - @labre/affine-gfx-ddd-aggregate@5.0.0
  - @labre/affine-gfx-ddd-shared@5.0.0
  - @labre/affine-gfx-group@5.0.0
  - @labre/affine-gfx-link@5.0.0
  - @labre/affine-gfx-note@5.0.0
  - @labre/affine-gfx-pointer@5.0.0
  - @labre/affine-gfx-template@5.0.0
  - @labre/affine-gfx-text@5.0.0
  - @labre/affine-gfx-turbo-renderer@5.0.0
  - @labre/affine-inline-comment@5.0.0
  - @labre/affine-inline-latex@5.0.0
  - @labre/affine-inline-link@5.0.0
  - @labre/affine-inline-mention@5.0.0
  - @labre/affine-inline-preset@5.0.0
  - @labre/affine-inline-reference@5.0.0
  - @labre/affine-model@5.0.0
  - @labre/affine-rich-text@5.0.0
  - @labre/affine-widget-drag-handle@5.0.0
  - @labre/affine-widget-edgeless-auto-connect@5.0.0
  - @labre/affine-widget-edgeless-dragging-area@5.0.0
  - @labre/affine-widget-edgeless-toolbar@5.0.0
  - @labre/affine-widget-edgeless-zoom-toolbar@5.0.0
  - @labre/affine-widget-frame-title@5.0.0
  - @labre/affine-widget-keyboard-toolbar@5.0.0
  - @labre/affine-widget-linked-doc@5.0.0
  - @labre/affine-widget-note-slicer@5.0.0
  - @labre/affine-widget-page-dragging-area@5.0.0
  - @labre/affine-widget-remote-selection@5.0.0
  - @labre/affine-widget-scroll-anchoring@5.0.0
  - @labre/affine-widget-slash-menu@5.0.0
  - @labre/affine-widget-thread-marks@5.0.0
  - @labre/affine-widget-toolbar@5.0.0
  - @labre/affine-widget-viewport-overlay@5.0.0
  - @labre/std@5.0.0
  - @labre/store@5.0.0
  - @labre/sync@5.0.0

## 4.12.0

### Patch Changes

- Updated dependencies [681d162]
- Updated dependencies [3824afb]
- Updated dependencies [83f4bb2]
  - @labre/affine-model@4.12.0
  - @labre/affine-gfx-connector@4.12.0
  - @labre/affine-shared@4.12.0
  - @labre/affine-inline-mention@4.12.0
  - @labre/affine-database-engine@4.12.0
  - @labre/affine-block-root@4.12.0
  - @labre/affine-gfx-template@4.12.0
  - @labre/affine-block-attachment@4.12.0
  - @labre/affine-block-bookmark@4.12.0
  - @labre/affine-block-callout@4.12.0
  - @labre/affine-block-code@4.12.0
  - @labre/affine-block-divider@4.12.0
  - @labre/affine-block-edgeless-text@4.12.0
  - @labre/affine-block-embed@4.12.0
  - @labre/affine-block-embed-doc@4.12.0
  - @labre/affine-block-frame@4.12.0
  - @labre/affine-block-image@4.12.0
  - @labre/affine-block-latex@4.12.0
  - @labre/affine-block-list@4.12.0
  - @labre/affine-block-note@4.12.0
  - @labre/affine-block-paragraph@4.12.0
  - @labre/affine-block-surface@4.12.0
  - @labre/affine-block-surface-ref@4.12.0
  - @labre/affine-block-table@4.12.0
  - @labre/affine-components@4.12.0
  - @labre/affine-database-block@4.12.0
  - @labre/affine-database-editor@4.12.0
  - @labre/affine-database-view-block@4.12.0
  - @labre/affine-fragment-adapter-panel@4.12.0
  - @labre/affine-fragment-doc-title@4.12.0
  - @labre/affine-fragment-frame-panel@4.12.0
  - @labre/affine-fragment-outline@4.12.0
  - @labre/affine-gfx-bpmn@4.12.0
  - @labre/affine-gfx-brush@4.12.0
  - @labre/affine-gfx-c4@4.12.0
  - @labre/affine-gfx-cynefin-estuarine@4.12.0
  - @labre/affine-gfx-ddd-aggregate@4.12.0
  - @labre/affine-gfx-ddd-context-map@4.12.0
  - @labre/affine-gfx-ddd-core-domain@4.12.0
  - @labre/affine-gfx-ddd-event-storming@4.12.0
  - @labre/affine-gfx-ddd-shared@4.12.0
  - @labre/affine-gfx-edgy@4.12.0
  - @labre/affine-gfx-group@4.12.0
  - @labre/affine-gfx-link@4.12.0
  - @labre/affine-gfx-mindmap@4.12.0
  - @labre/affine-gfx-note@4.12.0
  - @labre/affine-gfx-pointer@4.12.0
  - @labre/affine-gfx-shape@4.12.0
  - @labre/affine-gfx-text@4.12.0
  - @labre/affine-gfx-uml@4.12.0
  - @labre/affine-gfx-wardley@4.12.0
  - @labre/affine-inline-comment@4.12.0
  - @labre/affine-inline-footnote@4.12.0
  - @labre/affine-inline-latex@4.12.0
  - @labre/affine-inline-link@4.12.0
  - @labre/affine-inline-preset@4.12.0
  - @labre/affine-inline-reference@4.12.0
  - @labre/affine-rich-text@4.12.0
  - @labre/affine-widget-drag-handle@4.12.0
  - @labre/affine-widget-edgeless-auto-connect@4.12.0
  - @labre/affine-widget-edgeless-dragging-area@4.12.0
  - @labre/affine-widget-edgeless-selected-rect@4.12.0
  - @labre/affine-widget-edgeless-toolbar@4.12.0
  - @labre/affine-widget-edgeless-zoom-toolbar@4.12.0
  - @labre/affine-widget-frame-title@4.12.0
  - @labre/affine-widget-keyboard-toolbar@4.12.0
  - @labre/affine-widget-linked-doc@4.12.0
  - @labre/affine-widget-note-slicer@4.12.0
  - @labre/affine-widget-page-dragging-area@4.12.0
  - @labre/affine-widget-remote-selection@4.12.0
  - @labre/affine-widget-scroll-anchoring@4.12.0
  - @labre/affine-widget-slash-menu@4.12.0
  - @labre/affine-widget-toolbar@4.12.0
  - @labre/affine-widget-viewport-overlay@4.12.0
  - @labre/affine-foundation@4.12.0
  - @labre/affine-widget-thread-marks@4.12.0
  - @labre/affine-ext-loader@4.12.0
  - @labre/affine-gfx-turbo-renderer@4.12.0
  - @labre/global@4.12.0
  - @labre/std@4.12.0
  - @labre/store@4.12.0
  - @labre/sync@4.12.0

## 4.11.0

### Patch Changes

- Updated dependencies [7f01ba3]
- Updated dependencies [5edd5f0]
- Updated dependencies [a387aa7]
- Updated dependencies [88944d2]
- Updated dependencies [05a6ccc]
- Updated dependencies [3cdf4d1]
- Updated dependencies [af6689a]
- Updated dependencies [ce29ba4]
  - @labre/affine-gfx-bpmn@4.11.0
  - @labre/affine-gfx-connector@4.11.0
  - @labre/affine-database-block@4.11.0
  - @labre/affine-database-engine@4.11.0
  - @labre/affine-database-editor@4.11.0
  - @labre/global@4.11.0
  - @labre/affine-shared@4.11.0
  - @labre/affine-block-root@4.11.0
  - @labre/affine-gfx-c4@4.11.0
  - @labre/affine-gfx-ddd-context-map@4.11.0
  - @labre/affine-gfx-ddd-core-domain@4.11.0
  - @labre/affine-gfx-ddd-event-storming@4.11.0
  - @labre/affine-gfx-edgy@4.11.0
  - @labre/affine-gfx-mindmap@4.11.0
  - @labre/affine-gfx-shape@4.11.0
  - @labre/affine-gfx-uml@4.11.0
  - @labre/affine-gfx-wardley@4.11.0
  - @labre/affine-widget-edgeless-selected-rect@4.11.0
  - @labre/affine-database-view-block@4.11.0
  - @labre/affine-widget-keyboard-toolbar@4.11.0
  - @labre/affine-widget-toolbar@4.11.0
  - @labre/affine-foundation@4.11.0
  - @labre/affine-fragment-doc-title@4.11.0
  - @labre/affine-block-attachment@4.11.0
  - @labre/affine-block-bookmark@4.11.0
  - @labre/affine-block-callout@4.11.0
  - @labre/affine-block-code@4.11.0
  - @labre/affine-block-divider@4.11.0
  - @labre/affine-block-edgeless-text@4.11.0
  - @labre/affine-block-embed@4.11.0
  - @labre/affine-block-embed-doc@4.11.0
  - @labre/affine-block-frame@4.11.0
  - @labre/affine-block-image@4.11.0
  - @labre/affine-block-latex@4.11.0
  - @labre/affine-block-list@4.11.0
  - @labre/affine-block-note@4.11.0
  - @labre/affine-block-paragraph@4.11.0
  - @labre/affine-block-surface@4.11.0
  - @labre/affine-block-surface-ref@4.11.0
  - @labre/affine-block-table@4.11.0
  - @labre/affine-components@4.11.0
  - @labre/affine-ext-loader@4.11.0
  - @labre/affine-fragment-adapter-panel@4.11.0
  - @labre/affine-fragment-frame-panel@4.11.0
  - @labre/affine-fragment-outline@4.11.0
  - @labre/affine-gfx-brush@4.11.0
  - @labre/affine-gfx-cynefin-estuarine@4.11.0
  - @labre/affine-gfx-ddd-aggregate@4.11.0
  - @labre/affine-gfx-ddd-shared@4.11.0
  - @labre/affine-gfx-group@4.11.0
  - @labre/affine-gfx-link@4.11.0
  - @labre/affine-gfx-note@4.11.0
  - @labre/affine-gfx-pointer@4.11.0
  - @labre/affine-gfx-template@4.11.0
  - @labre/affine-gfx-text@4.11.0
  - @labre/affine-gfx-turbo-renderer@4.11.0
  - @labre/affine-inline-comment@4.11.0
  - @labre/affine-inline-footnote@4.11.0
  - @labre/affine-inline-latex@4.11.0
  - @labre/affine-inline-link@4.11.0
  - @labre/affine-inline-mention@4.11.0
  - @labre/affine-inline-preset@4.11.0
  - @labre/affine-inline-reference@4.11.0
  - @labre/affine-model@4.11.0
  - @labre/affine-rich-text@4.11.0
  - @labre/affine-widget-drag-handle@4.11.0
  - @labre/affine-widget-edgeless-auto-connect@4.11.0
  - @labre/affine-widget-edgeless-dragging-area@4.11.0
  - @labre/affine-widget-edgeless-toolbar@4.11.0
  - @labre/affine-widget-edgeless-zoom-toolbar@4.11.0
  - @labre/affine-widget-frame-title@4.11.0
  - @labre/affine-widget-linked-doc@4.11.0
  - @labre/affine-widget-note-slicer@4.11.0
  - @labre/affine-widget-page-dragging-area@4.11.0
  - @labre/affine-widget-remote-selection@4.11.0
  - @labre/affine-widget-scroll-anchoring@4.11.0
  - @labre/affine-widget-slash-menu@4.11.0
  - @labre/affine-widget-thread-marks@4.11.0
  - @labre/affine-widget-viewport-overlay@4.11.0
  - @labre/std@4.11.0
  - @labre/store@4.11.0
  - @labre/sync@4.11.0

## 4.10.0

### Patch Changes

- Updated dependencies [a90e1b0]
- Updated dependencies [0c97886]
  - @labre/affine-gfx-c4@4.10.0
  - @labre/affine-gfx-connector@4.10.0
  - @labre/affine-gfx-shape@4.10.0
  - @labre/affine-block-root@4.10.0
  - @labre/affine-gfx-bpmn@4.10.0
  - @labre/affine-gfx-ddd-context-map@4.10.0
  - @labre/affine-gfx-ddd-core-domain@4.10.0
  - @labre/affine-gfx-ddd-event-storming@4.10.0
  - @labre/affine-gfx-edgy@4.10.0
  - @labre/affine-gfx-mindmap@4.10.0
  - @labre/affine-gfx-uml@4.10.0
  - @labre/affine-gfx-wardley@4.10.0
  - @labre/affine-widget-edgeless-selected-rect@4.10.0
  - @labre/affine-block-image@4.10.0
  - @labre/affine-gfx-cynefin-estuarine@4.10.0
  - @labre/affine-widget-note-slicer@4.10.0
  - @labre/affine-block-attachment@4.10.0
  - @labre/affine-gfx-note@4.10.0
  - @labre/affine-widget-keyboard-toolbar@4.10.0
  - @labre/affine-block-bookmark@4.10.0
  - @labre/affine-block-callout@4.10.0
  - @labre/affine-block-code@4.10.0
  - @labre/affine-block-divider@4.10.0
  - @labre/affine-block-edgeless-text@4.10.0
  - @labre/affine-block-embed@4.10.0
  - @labre/affine-block-embed-doc@4.10.0
  - @labre/affine-block-frame@4.10.0
  - @labre/affine-block-latex@4.10.0
  - @labre/affine-block-list@4.10.0
  - @labre/affine-block-note@4.10.0
  - @labre/affine-block-paragraph@4.10.0
  - @labre/affine-block-surface@4.10.0
  - @labre/affine-block-surface-ref@4.10.0
  - @labre/affine-block-table@4.10.0
  - @labre/affine-components@4.10.0
  - @labre/affine-database-block@4.10.0
  - @labre/affine-database-editor@4.10.0
  - @labre/affine-database-engine@4.10.0
  - @labre/affine-database-view-block@4.10.0
  - @labre/affine-ext-loader@4.10.0
  - @labre/affine-foundation@4.10.0
  - @labre/affine-fragment-adapter-panel@4.10.0
  - @labre/affine-fragment-doc-title@4.10.0
  - @labre/affine-fragment-frame-panel@4.10.0
  - @labre/affine-fragment-outline@4.10.0
  - @labre/affine-gfx-brush@4.10.0
  - @labre/affine-gfx-ddd-aggregate@4.10.0
  - @labre/affine-gfx-ddd-shared@4.10.0
  - @labre/affine-gfx-group@4.10.0
  - @labre/affine-gfx-link@4.10.0
  - @labre/affine-gfx-pointer@4.10.0
  - @labre/affine-gfx-template@4.10.0
  - @labre/affine-gfx-text@4.10.0
  - @labre/affine-gfx-turbo-renderer@4.10.0
  - @labre/affine-inline-comment@4.10.0
  - @labre/affine-inline-footnote@4.10.0
  - @labre/affine-inline-latex@4.10.0
  - @labre/affine-inline-link@4.10.0
  - @labre/affine-inline-mention@4.10.0
  - @labre/affine-inline-preset@4.10.0
  - @labre/affine-inline-reference@4.10.0
  - @labre/affine-model@4.10.0
  - @labre/affine-rich-text@4.10.0
  - @labre/affine-shared@4.10.0
  - @labre/affine-widget-drag-handle@4.10.0
  - @labre/affine-widget-edgeless-auto-connect@4.10.0
  - @labre/affine-widget-edgeless-dragging-area@4.10.0
  - @labre/affine-widget-edgeless-toolbar@4.10.0
  - @labre/affine-widget-edgeless-zoom-toolbar@4.10.0
  - @labre/affine-widget-frame-title@4.10.0
  - @labre/affine-widget-linked-doc@4.10.0
  - @labre/affine-widget-page-dragging-area@4.10.0
  - @labre/affine-widget-remote-selection@4.10.0
  - @labre/affine-widget-scroll-anchoring@4.10.0
  - @labre/affine-widget-slash-menu@4.10.0
  - @labre/affine-widget-thread-marks@4.10.0
  - @labre/affine-widget-toolbar@4.10.0
  - @labre/affine-widget-viewport-overlay@4.10.0
  - @labre/global@4.10.0
  - @labre/std@4.10.0
  - @labre/store@4.10.0
  - @labre/sync@4.10.0

## 4.9.0

### Patch Changes

- bb2c36b: A copied or exported @-mention now writes the words its chip shows instead of a blank: `@Name` when the host's `UserProvider` knows the member, the inactive-member wording for a removed one, the unknown-member wording otherwise, in `text/plain`, `text/html` and Markdown. The mention package gains a `./store` entry (`MentionStoreExtension`, registered by `getInternalStoreExtensions()`). The clipboard now hands its adapters a provider that resolves single services on the editor side, so a host's `UserServiceExtension` and `TranslationExtension` reach the copy; `MarkdownDeltaConverter` takes an optional `provider` and passes it to inline matchers, as the HTML and plain-text converters already did.

  The table's cell-range copy uses the same provider, exported from `@labre/std` as `ClipboardAdapterProvider`. Two visible effects of the host's services now reaching every copy: with a `ThemeProvider`, copied highlighted or coloured text writes its colour into `text/html` (`<mark style="background-color:…">`, coloured spans) instead of a bare `<span>`; with a `NotificationProvider`, a `ClipboardAdapter` error (file too large, size limit) now toasts.

- Updated dependencies [b28f9e0]
- Updated dependencies [3c98c60]
- Updated dependencies [bff537a]
- Updated dependencies [7fdf502]
- Updated dependencies [bb2c36b]
- Updated dependencies [429d2d4]
- Updated dependencies [37b0fca]
- Updated dependencies [ece6a19]
- Updated dependencies [e032f67]
- Updated dependencies [4aa1037]
- Updated dependencies [8b487f9]
  - @labre/affine-shared@4.9.0
  - @labre/affine-block-embed-doc@4.9.0
  - @labre/affine-inline-reference@4.9.0
  - @labre/std@4.9.0
  - @labre/affine-block-root@4.9.0
  - @labre/affine-database-engine@4.9.0
  - @labre/affine-inline-mention@4.9.0
  - @labre/affine-block-table@4.9.0
  - @labre/affine-components@4.9.0
  - @labre/affine-block-surface@4.9.0
  - @labre/affine-gfx-bpmn@4.9.0
  - @labre/affine-block-embed@4.9.0
  - @labre/affine-widget-slash-menu@4.9.0
  - @labre/affine-gfx-wardley@4.9.0
  - @labre/affine-block-attachment@4.9.0
  - @labre/affine-block-bookmark@4.9.0
  - @labre/affine-block-callout@4.9.0
  - @labre/affine-block-code@4.9.0
  - @labre/affine-block-divider@4.9.0
  - @labre/affine-block-edgeless-text@4.9.0
  - @labre/affine-block-frame@4.9.0
  - @labre/affine-block-image@4.9.0
  - @labre/affine-block-latex@4.9.0
  - @labre/affine-block-list@4.9.0
  - @labre/affine-block-note@4.9.0
  - @labre/affine-block-paragraph@4.9.0
  - @labre/affine-block-surface-ref@4.9.0
  - @labre/affine-database-block@4.9.0
  - @labre/affine-database-editor@4.9.0
  - @labre/affine-database-view-block@4.9.0
  - @labre/affine-foundation@4.9.0
  - @labre/affine-fragment-adapter-panel@4.9.0
  - @labre/affine-fragment-doc-title@4.9.0
  - @labre/affine-fragment-frame-panel@4.9.0
  - @labre/affine-fragment-outline@4.9.0
  - @labre/affine-gfx-brush@4.9.0
  - @labre/affine-gfx-c4@4.9.0
  - @labre/affine-gfx-connector@4.9.0
  - @labre/affine-gfx-cynefin-estuarine@4.9.0
  - @labre/affine-gfx-ddd-aggregate@4.9.0
  - @labre/affine-gfx-ddd-context-map@4.9.0
  - @labre/affine-gfx-ddd-core-domain@4.9.0
  - @labre/affine-gfx-ddd-event-storming@4.9.0
  - @labre/affine-gfx-ddd-shared@4.9.0
  - @labre/affine-gfx-edgy@4.9.0
  - @labre/affine-gfx-group@4.9.0
  - @labre/affine-gfx-link@4.9.0
  - @labre/affine-gfx-mindmap@4.9.0
  - @labre/affine-gfx-note@4.9.0
  - @labre/affine-gfx-pointer@4.9.0
  - @labre/affine-gfx-shape@4.9.0
  - @labre/affine-gfx-template@4.9.0
  - @labre/affine-gfx-text@4.9.0
  - @labre/affine-gfx-uml@4.9.0
  - @labre/affine-inline-comment@4.9.0
  - @labre/affine-inline-footnote@4.9.0
  - @labre/affine-inline-latex@4.9.0
  - @labre/affine-inline-link@4.9.0
  - @labre/affine-inline-preset@4.9.0
  - @labre/affine-rich-text@4.9.0
  - @labre/affine-widget-drag-handle@4.9.0
  - @labre/affine-widget-edgeless-auto-connect@4.9.0
  - @labre/affine-widget-edgeless-dragging-area@4.9.0
  - @labre/affine-widget-edgeless-selected-rect@4.9.0
  - @labre/affine-widget-edgeless-toolbar@4.9.0
  - @labre/affine-widget-edgeless-zoom-toolbar@4.9.0
  - @labre/affine-widget-frame-title@4.9.0
  - @labre/affine-widget-keyboard-toolbar@4.9.0
  - @labre/affine-widget-linked-doc@4.9.0
  - @labre/affine-widget-note-slicer@4.9.0
  - @labre/affine-widget-page-dragging-area@4.9.0
  - @labre/affine-widget-remote-selection@4.9.0
  - @labre/affine-widget-scroll-anchoring@4.9.0
  - @labre/affine-widget-thread-marks@4.9.0
  - @labre/affine-widget-toolbar@4.9.0
  - @labre/affine-widget-viewport-overlay@4.9.0
  - @labre/affine-gfx-turbo-renderer@4.9.0
  - @labre/affine-model@4.9.0
  - @labre/affine-ext-loader@4.9.0
  - @labre/global@4.9.0
  - @labre/store@4.9.0
  - @labre/sync@4.9.0

## 4.8.1

### Patch Changes

- Updated dependencies [03806c4]
  - @labre/affine-inline-latex@4.8.1
  - @labre/affine-inline-reference@4.8.1
  - @labre/affine-block-code@4.8.1
  - @labre/affine-block-latex@4.8.1
  - @labre/affine-inline-preset@4.8.1
  - @labre/affine-widget-keyboard-toolbar@4.8.1
  - @labre/affine-block-embed-doc@4.8.1
  - @labre/affine-block-surface-ref@4.8.1
  - @labre/affine-database-block@4.8.1
  - @labre/affine-fragment-doc-title@4.8.1
  - @labre/affine-inline-link@4.8.1
  - @labre/affine-widget-edgeless-selected-rect@4.8.1
  - @labre/affine-widget-linked-doc@4.8.1
  - @labre/affine-block-callout@4.8.1
  - @labre/affine-block-edgeless-text@4.8.1
  - @labre/affine-block-list@4.8.1
  - @labre/affine-block-note@4.8.1
  - @labre/affine-block-paragraph@4.8.1
  - @labre/affine-block-root@4.8.1
  - @labre/affine-block-table@4.8.1
  - @labre/affine-block-bookmark@4.8.1
  - @labre/affine-database-editor@4.8.1
  - @labre/affine-database-view-block@4.8.1
  - @labre/affine-widget-toolbar@4.8.1
  - @labre/affine-fragment-outline@4.8.1
  - @labre/affine-widget-note-slicer@4.8.1
  - @labre/affine-widget-drag-handle@4.8.1
  - @labre/affine-gfx-note@4.8.1
  - @labre/affine-block-attachment@4.8.1
  - @labre/affine-block-divider@4.8.1
  - @labre/affine-block-embed@4.8.1
  - @labre/affine-block-frame@4.8.1
  - @labre/affine-block-image@4.8.1
  - @labre/affine-block-surface@4.8.1
  - @labre/affine-components@4.8.1
  - @labre/affine-database-engine@4.8.1
  - @labre/affine-ext-loader@4.8.1
  - @labre/affine-foundation@4.8.1
  - @labre/affine-fragment-adapter-panel@4.8.1
  - @labre/affine-fragment-frame-panel@4.8.1
  - @labre/affine-gfx-bpmn@4.8.1
  - @labre/affine-gfx-brush@4.8.1
  - @labre/affine-gfx-c4@4.8.1
  - @labre/affine-gfx-connector@4.8.1
  - @labre/affine-gfx-cynefin-estuarine@4.8.1
  - @labre/affine-gfx-ddd-aggregate@4.8.1
  - @labre/affine-gfx-ddd-context-map@4.8.1
  - @labre/affine-gfx-ddd-core-domain@4.8.1
  - @labre/affine-gfx-ddd-event-storming@4.8.1
  - @labre/affine-gfx-ddd-shared@4.8.1
  - @labre/affine-gfx-edgy@4.8.1
  - @labre/affine-gfx-group@4.8.1
  - @labre/affine-gfx-link@4.8.1
  - @labre/affine-gfx-mindmap@4.8.1
  - @labre/affine-gfx-pointer@4.8.1
  - @labre/affine-gfx-shape@4.8.1
  - @labre/affine-gfx-template@4.8.1
  - @labre/affine-gfx-text@4.8.1
  - @labre/affine-gfx-turbo-renderer@4.8.1
  - @labre/affine-gfx-uml@4.8.1
  - @labre/affine-gfx-wardley@4.8.1
  - @labre/affine-inline-comment@4.8.1
  - @labre/affine-inline-footnote@4.8.1
  - @labre/affine-inline-mention@4.8.1
  - @labre/affine-model@4.8.1
  - @labre/affine-rich-text@4.8.1
  - @labre/affine-shared@4.8.1
  - @labre/affine-widget-edgeless-auto-connect@4.8.1
  - @labre/affine-widget-edgeless-dragging-area@4.8.1
  - @labre/affine-widget-edgeless-toolbar@4.8.1
  - @labre/affine-widget-edgeless-zoom-toolbar@4.8.1
  - @labre/affine-widget-frame-title@4.8.1
  - @labre/affine-widget-page-dragging-area@4.8.1
  - @labre/affine-widget-remote-selection@4.8.1
  - @labre/affine-widget-scroll-anchoring@4.8.1
  - @labre/affine-widget-slash-menu@4.8.1
  - @labre/affine-widget-thread-marks@4.8.1
  - @labre/affine-widget-viewport-overlay@4.8.1
  - @labre/global@4.8.1
  - @labre/std@4.8.1
  - @labre/store@4.8.1
  - @labre/sync@4.8.1

## 4.8.0

### Patch Changes

- Updated dependencies [4cbfddb]
- Updated dependencies [b687138]
- Updated dependencies [2466588]
- Updated dependencies [2564768]
- Updated dependencies [d923fac]
- Updated dependencies [79ba768]
- Updated dependencies [ef98e15]
- Updated dependencies [c40b037]
  - @labre/affine-gfx-bpmn@4.8.0
  - @labre/affine-shared@4.8.0
  - @labre/affine-block-table@4.8.0
  - @labre/affine-inline-reference@4.8.0
  - @labre/affine-block-code@4.8.0
  - @labre/std@4.8.0
  - @labre/affine-inline-preset@4.8.0
  - @labre/affine-database-engine@4.8.0
  - @labre/affine-block-note@4.8.0
  - @labre/affine-block-attachment@4.8.0
  - @labre/affine-block-bookmark@4.8.0
  - @labre/affine-block-callout@4.8.0
  - @labre/affine-block-divider@4.8.0
  - @labre/affine-block-edgeless-text@4.8.0
  - @labre/affine-block-embed@4.8.0
  - @labre/affine-block-embed-doc@4.8.0
  - @labre/affine-block-frame@4.8.0
  - @labre/affine-block-image@4.8.0
  - @labre/affine-block-latex@4.8.0
  - @labre/affine-block-list@4.8.0
  - @labre/affine-block-paragraph@4.8.0
  - @labre/affine-block-root@4.8.0
  - @labre/affine-block-surface@4.8.0
  - @labre/affine-block-surface-ref@4.8.0
  - @labre/affine-components@4.8.0
  - @labre/affine-database-block@4.8.0
  - @labre/affine-database-editor@4.8.0
  - @labre/affine-database-view-block@4.8.0
  - @labre/affine-foundation@4.8.0
  - @labre/affine-fragment-adapter-panel@4.8.0
  - @labre/affine-fragment-doc-title@4.8.0
  - @labre/affine-fragment-frame-panel@4.8.0
  - @labre/affine-fragment-outline@4.8.0
  - @labre/affine-gfx-brush@4.8.0
  - @labre/affine-gfx-c4@4.8.0
  - @labre/affine-gfx-connector@4.8.0
  - @labre/affine-gfx-cynefin-estuarine@4.8.0
  - @labre/affine-gfx-ddd-aggregate@4.8.0
  - @labre/affine-gfx-ddd-context-map@4.8.0
  - @labre/affine-gfx-ddd-core-domain@4.8.0
  - @labre/affine-gfx-ddd-event-storming@4.8.0
  - @labre/affine-gfx-ddd-shared@4.8.0
  - @labre/affine-gfx-edgy@4.8.0
  - @labre/affine-gfx-group@4.8.0
  - @labre/affine-gfx-link@4.8.0
  - @labre/affine-gfx-mindmap@4.8.0
  - @labre/affine-gfx-note@4.8.0
  - @labre/affine-gfx-pointer@4.8.0
  - @labre/affine-gfx-shape@4.8.0
  - @labre/affine-gfx-template@4.8.0
  - @labre/affine-gfx-text@4.8.0
  - @labre/affine-gfx-uml@4.8.0
  - @labre/affine-gfx-wardley@4.8.0
  - @labre/affine-inline-comment@4.8.0
  - @labre/affine-inline-footnote@4.8.0
  - @labre/affine-inline-latex@4.8.0
  - @labre/affine-inline-link@4.8.0
  - @labre/affine-inline-mention@4.8.0
  - @labre/affine-rich-text@4.8.0
  - @labre/affine-widget-drag-handle@4.8.0
  - @labre/affine-widget-edgeless-auto-connect@4.8.0
  - @labre/affine-widget-edgeless-dragging-area@4.8.0
  - @labre/affine-widget-edgeless-selected-rect@4.8.0
  - @labre/affine-widget-edgeless-toolbar@4.8.0
  - @labre/affine-widget-edgeless-zoom-toolbar@4.8.0
  - @labre/affine-widget-frame-title@4.8.0
  - @labre/affine-widget-keyboard-toolbar@4.8.0
  - @labre/affine-widget-linked-doc@4.8.0
  - @labre/affine-widget-note-slicer@4.8.0
  - @labre/affine-widget-page-dragging-area@4.8.0
  - @labre/affine-widget-remote-selection@4.8.0
  - @labre/affine-widget-scroll-anchoring@4.8.0
  - @labre/affine-widget-slash-menu@4.8.0
  - @labre/affine-widget-thread-marks@4.8.0
  - @labre/affine-widget-toolbar@4.8.0
  - @labre/affine-widget-viewport-overlay@4.8.0
  - @labre/affine-gfx-turbo-renderer@4.8.0
  - @labre/affine-model@4.8.0
  - @labre/affine-ext-loader@4.8.0
  - @labre/global@4.8.0
  - @labre/store@4.8.0
  - @labre/sync@4.8.0

## 4.7.0

### Patch Changes

- Updated dependencies [4a2c27b]
- Updated dependencies [14247c0]
- Updated dependencies [5da6a9c]
- Updated dependencies [dbc7d05]
- Updated dependencies [3c11be6]
  - @labre/affine-gfx-bpmn@4.7.0
  - @labre/affine-block-surface@4.7.0
  - @labre/affine-gfx-wardley@4.7.0
  - @labre/affine-gfx-edgy@4.7.0
  - @labre/affine-gfx-uml@4.7.0
  - @labre/affine-block-image@4.7.0
  - @labre/affine-database-engine@4.7.0
  - @labre/affine-block-embed-doc@4.7.0
  - @labre/affine-model@4.7.0
  - @labre/affine-block-attachment@4.7.0
  - @labre/affine-block-bookmark@4.7.0
  - @labre/affine-block-edgeless-text@4.7.0
  - @labre/affine-block-embed@4.7.0
  - @labre/affine-block-frame@4.7.0
  - @labre/affine-block-note@4.7.0
  - @labre/affine-block-root@4.7.0
  - @labre/affine-block-surface-ref@4.7.0
  - @labre/affine-fragment-doc-title@4.7.0
  - @labre/affine-fragment-frame-panel@4.7.0
  - @labre/affine-gfx-brush@4.7.0
  - @labre/affine-gfx-c4@4.7.0
  - @labre/affine-gfx-connector@4.7.0
  - @labre/affine-gfx-cynefin-estuarine@4.7.0
  - @labre/affine-gfx-ddd-aggregate@4.7.0
  - @labre/affine-gfx-ddd-context-map@4.7.0
  - @labre/affine-gfx-ddd-core-domain@4.7.0
  - @labre/affine-gfx-ddd-event-storming@4.7.0
  - @labre/affine-gfx-ddd-shared@4.7.0
  - @labre/affine-gfx-group@4.7.0
  - @labre/affine-gfx-link@4.7.0
  - @labre/affine-gfx-mindmap@4.7.0
  - @labre/affine-gfx-note@4.7.0
  - @labre/affine-gfx-pointer@4.7.0
  - @labre/affine-gfx-shape@4.7.0
  - @labre/affine-gfx-template@4.7.0
  - @labre/affine-gfx-text@4.7.0
  - @labre/affine-widget-drag-handle@4.7.0
  - @labre/affine-widget-edgeless-auto-connect@4.7.0
  - @labre/affine-widget-edgeless-dragging-area@4.7.0
  - @labre/affine-widget-edgeless-selected-rect@4.7.0
  - @labre/affine-widget-edgeless-toolbar@4.7.0
  - @labre/affine-widget-edgeless-zoom-toolbar@4.7.0
  - @labre/affine-widget-frame-title@4.7.0
  - @labre/affine-widget-keyboard-toolbar@4.7.0
  - @labre/affine-widget-note-slicer@4.7.0
  - @labre/affine-widget-remote-selection@4.7.0
  - @labre/affine-widget-thread-marks@4.7.0
  - @labre/affine-widget-toolbar@4.7.0
  - @labre/affine-database-block@4.7.0
  - @labre/affine-database-editor@4.7.0
  - @labre/affine-database-view-block@4.7.0
  - @labre/affine-foundation@4.7.0
  - @labre/affine-block-callout@4.7.0
  - @labre/affine-block-code@4.7.0
  - @labre/affine-block-divider@4.7.0
  - @labre/affine-block-latex@4.7.0
  - @labre/affine-block-list@4.7.0
  - @labre/affine-block-paragraph@4.7.0
  - @labre/affine-block-table@4.7.0
  - @labre/affine-components@4.7.0
  - @labre/affine-fragment-adapter-panel@4.7.0
  - @labre/affine-fragment-outline@4.7.0
  - @labre/affine-inline-comment@4.7.0
  - @labre/affine-inline-footnote@4.7.0
  - @labre/affine-inline-latex@4.7.0
  - @labre/affine-inline-link@4.7.0
  - @labre/affine-inline-mention@4.7.0
  - @labre/affine-inline-preset@4.7.0
  - @labre/affine-inline-reference@4.7.0
  - @labre/affine-rich-text@4.7.0
  - @labre/affine-shared@4.7.0
  - @labre/affine-widget-linked-doc@4.7.0
  - @labre/affine-widget-page-dragging-area@4.7.0
  - @labre/affine-widget-scroll-anchoring@4.7.0
  - @labre/affine-widget-slash-menu@4.7.0
  - @labre/affine-widget-viewport-overlay@4.7.0
  - @labre/affine-ext-loader@4.7.0
  - @labre/affine-gfx-turbo-renderer@4.7.0
  - @labre/global@4.7.0
  - @labre/std@4.7.0
  - @labre/store@4.7.0
  - @labre/sync@4.7.0

## 4.6.1

### Patch Changes

- Updated dependencies [2e4cad5]
  - @labre/affine-database-engine@4.6.1
  - @labre/affine-block-root@4.6.1
  - @labre/affine-database-block@4.6.1
  - @labre/affine-database-editor@4.6.1
  - @labre/affine-database-view-block@4.6.1
  - @labre/affine-foundation@4.6.1
  - @labre/affine-fragment-doc-title@4.6.1
  - @labre/affine-widget-keyboard-toolbar@4.6.1
  - @labre/affine-widget-toolbar@4.6.1
  - @labre/affine-block-note@4.6.1
  - @labre/affine-fragment-outline@4.6.1
  - @labre/affine-block-latex@4.6.1
  - @labre/affine-widget-drag-handle@4.6.1
  - @labre/affine-widget-note-slicer@4.6.1
  - @labre/affine-block-attachment@4.6.1
  - @labre/affine-block-bookmark@4.6.1
  - @labre/affine-block-callout@4.6.1
  - @labre/affine-block-code@4.6.1
  - @labre/affine-block-divider@4.6.1
  - @labre/affine-block-edgeless-text@4.6.1
  - @labre/affine-block-embed@4.6.1
  - @labre/affine-block-embed-doc@4.6.1
  - @labre/affine-block-frame@4.6.1
  - @labre/affine-block-image@4.6.1
  - @labre/affine-block-list@4.6.1
  - @labre/affine-block-paragraph@4.6.1
  - @labre/affine-block-surface@4.6.1
  - @labre/affine-block-surface-ref@4.6.1
  - @labre/affine-block-table@4.6.1
  - @labre/affine-components@4.6.1
  - @labre/affine-ext-loader@4.6.1
  - @labre/affine-fragment-adapter-panel@4.6.1
  - @labre/affine-fragment-frame-panel@4.6.1
  - @labre/affine-gfx-bpmn@4.6.1
  - @labre/affine-gfx-brush@4.6.1
  - @labre/affine-gfx-c4@4.6.1
  - @labre/affine-gfx-connector@4.6.1
  - @labre/affine-gfx-cynefin-estuarine@4.6.1
  - @labre/affine-gfx-ddd-aggregate@4.6.1
  - @labre/affine-gfx-ddd-context-map@4.6.1
  - @labre/affine-gfx-ddd-core-domain@4.6.1
  - @labre/affine-gfx-ddd-event-storming@4.6.1
  - @labre/affine-gfx-ddd-shared@4.6.1
  - @labre/affine-gfx-edgy@4.6.1
  - @labre/affine-gfx-group@4.6.1
  - @labre/affine-gfx-link@4.6.1
  - @labre/affine-gfx-mindmap@4.6.1
  - @labre/affine-gfx-note@4.6.1
  - @labre/affine-gfx-pointer@4.6.1
  - @labre/affine-gfx-shape@4.6.1
  - @labre/affine-gfx-template@4.6.1
  - @labre/affine-gfx-text@4.6.1
  - @labre/affine-gfx-turbo-renderer@4.6.1
  - @labre/affine-gfx-uml@4.6.1
  - @labre/affine-gfx-wardley@4.6.1
  - @labre/affine-inline-comment@4.6.1
  - @labre/affine-inline-footnote@4.6.1
  - @labre/affine-inline-latex@4.6.1
  - @labre/affine-inline-link@4.6.1
  - @labre/affine-inline-mention@4.6.1
  - @labre/affine-inline-preset@4.6.1
  - @labre/affine-inline-reference@4.6.1
  - @labre/affine-model@4.6.1
  - @labre/affine-rich-text@4.6.1
  - @labre/affine-shared@4.6.1
  - @labre/affine-widget-edgeless-auto-connect@4.6.1
  - @labre/affine-widget-edgeless-dragging-area@4.6.1
  - @labre/affine-widget-edgeless-selected-rect@4.6.1
  - @labre/affine-widget-edgeless-toolbar@4.6.1
  - @labre/affine-widget-edgeless-zoom-toolbar@4.6.1
  - @labre/affine-widget-frame-title@4.6.1
  - @labre/affine-widget-linked-doc@4.6.1
  - @labre/affine-widget-page-dragging-area@4.6.1
  - @labre/affine-widget-remote-selection@4.6.1
  - @labre/affine-widget-scroll-anchoring@4.6.1
  - @labre/affine-widget-slash-menu@4.6.1
  - @labre/affine-widget-thread-marks@4.6.1
  - @labre/affine-widget-viewport-overlay@4.6.1
  - @labre/global@4.6.1
  - @labre/std@4.6.1
  - @labre/store@4.6.1
  - @labre/sync@4.6.1

## 4.6.0

### Patch Changes

- Updated dependencies [f1f57c3]
- Updated dependencies [8eebb3b]
  - @labre/affine-database-engine@4.6.0
  - @labre/affine-database-block@4.6.0
  - @labre/affine-block-root@4.6.0
  - @labre/affine-database-editor@4.6.0
  - @labre/affine-database-view-block@4.6.0
  - @labre/affine-foundation@4.6.0
  - @labre/affine-fragment-doc-title@4.6.0
  - @labre/affine-widget-keyboard-toolbar@4.6.0
  - @labre/affine-widget-toolbar@4.6.0
  - @labre/affine-block-note@4.6.0
  - @labre/affine-fragment-outline@4.6.0
  - @labre/affine-block-latex@4.6.0
  - @labre/affine-widget-drag-handle@4.6.0
  - @labre/affine-widget-note-slicer@4.6.0
  - @labre/affine-block-attachment@4.6.0
  - @labre/affine-block-bookmark@4.6.0
  - @labre/affine-block-callout@4.6.0
  - @labre/affine-block-code@4.6.0
  - @labre/affine-block-divider@4.6.0
  - @labre/affine-block-edgeless-text@4.6.0
  - @labre/affine-block-embed@4.6.0
  - @labre/affine-block-embed-doc@4.6.0
  - @labre/affine-block-frame@4.6.0
  - @labre/affine-block-image@4.6.0
  - @labre/affine-block-list@4.6.0
  - @labre/affine-block-paragraph@4.6.0
  - @labre/affine-block-surface@4.6.0
  - @labre/affine-block-surface-ref@4.6.0
  - @labre/affine-block-table@4.6.0
  - @labre/affine-components@4.6.0
  - @labre/affine-ext-loader@4.6.0
  - @labre/affine-fragment-adapter-panel@4.6.0
  - @labre/affine-fragment-frame-panel@4.6.0
  - @labre/affine-gfx-bpmn@4.6.0
  - @labre/affine-gfx-brush@4.6.0
  - @labre/affine-gfx-c4@4.6.0
  - @labre/affine-gfx-connector@4.6.0
  - @labre/affine-gfx-cynefin-estuarine@4.6.0
  - @labre/affine-gfx-ddd-aggregate@4.6.0
  - @labre/affine-gfx-ddd-context-map@4.6.0
  - @labre/affine-gfx-ddd-core-domain@4.6.0
  - @labre/affine-gfx-ddd-event-storming@4.6.0
  - @labre/affine-gfx-ddd-shared@4.6.0
  - @labre/affine-gfx-edgy@4.6.0
  - @labre/affine-gfx-group@4.6.0
  - @labre/affine-gfx-link@4.6.0
  - @labre/affine-gfx-mindmap@4.6.0
  - @labre/affine-gfx-note@4.6.0
  - @labre/affine-gfx-pointer@4.6.0
  - @labre/affine-gfx-shape@4.6.0
  - @labre/affine-gfx-template@4.6.0
  - @labre/affine-gfx-text@4.6.0
  - @labre/affine-gfx-turbo-renderer@4.6.0
  - @labre/affine-gfx-uml@4.6.0
  - @labre/affine-gfx-wardley@4.6.0
  - @labre/affine-inline-comment@4.6.0
  - @labre/affine-inline-footnote@4.6.0
  - @labre/affine-inline-latex@4.6.0
  - @labre/affine-inline-link@4.6.0
  - @labre/affine-inline-mention@4.6.0
  - @labre/affine-inline-preset@4.6.0
  - @labre/affine-inline-reference@4.6.0
  - @labre/affine-model@4.6.0
  - @labre/affine-rich-text@4.6.0
  - @labre/affine-shared@4.6.0
  - @labre/affine-widget-edgeless-auto-connect@4.6.0
  - @labre/affine-widget-edgeless-dragging-area@4.6.0
  - @labre/affine-widget-edgeless-selected-rect@4.6.0
  - @labre/affine-widget-edgeless-toolbar@4.6.0
  - @labre/affine-widget-edgeless-zoom-toolbar@4.6.0
  - @labre/affine-widget-frame-title@4.6.0
  - @labre/affine-widget-linked-doc@4.6.0
  - @labre/affine-widget-page-dragging-area@4.6.0
  - @labre/affine-widget-remote-selection@4.6.0
  - @labre/affine-widget-scroll-anchoring@4.6.0
  - @labre/affine-widget-slash-menu@4.6.0
  - @labre/affine-widget-thread-marks@4.6.0
  - @labre/affine-widget-viewport-overlay@4.6.0
  - @labre/global@4.6.0
  - @labre/std@4.6.0
  - @labre/store@4.6.0
  - @labre/sync@4.6.0

## 4.5.0

### Patch Changes

- Updated dependencies [0473985]
- Updated dependencies [03bc39d]
  - @labre/affine-database-engine@4.5.0
  - @labre/affine-database-block@4.5.0
  - @labre/affine-shared@4.5.0
  - @labre/affine-widget-thread-marks@4.5.0
  - @labre/affine-block-root@4.5.0
  - @labre/affine-database-editor@4.5.0
  - @labre/affine-database-view-block@4.5.0
  - @labre/affine-foundation@4.5.0
  - @labre/affine-fragment-doc-title@4.5.0
  - @labre/affine-widget-keyboard-toolbar@4.5.0
  - @labre/affine-widget-toolbar@4.5.0
  - @labre/affine-block-attachment@4.5.0
  - @labre/affine-block-bookmark@4.5.0
  - @labre/affine-block-callout@4.5.0
  - @labre/affine-block-code@4.5.0
  - @labre/affine-block-divider@4.5.0
  - @labre/affine-block-edgeless-text@4.5.0
  - @labre/affine-block-embed@4.5.0
  - @labre/affine-block-embed-doc@4.5.0
  - @labre/affine-block-frame@4.5.0
  - @labre/affine-block-image@4.5.0
  - @labre/affine-block-latex@4.5.0
  - @labre/affine-block-list@4.5.0
  - @labre/affine-block-note@4.5.0
  - @labre/affine-block-paragraph@4.5.0
  - @labre/affine-block-surface@4.5.0
  - @labre/affine-block-surface-ref@4.5.0
  - @labre/affine-block-table@4.5.0
  - @labre/affine-components@4.5.0
  - @labre/affine-fragment-adapter-panel@4.5.0
  - @labre/affine-fragment-frame-panel@4.5.0
  - @labre/affine-fragment-outline@4.5.0
  - @labre/affine-gfx-bpmn@4.5.0
  - @labre/affine-gfx-brush@4.5.0
  - @labre/affine-gfx-c4@4.5.0
  - @labre/affine-gfx-connector@4.5.0
  - @labre/affine-gfx-cynefin-estuarine@4.5.0
  - @labre/affine-gfx-ddd-aggregate@4.5.0
  - @labre/affine-gfx-ddd-context-map@4.5.0
  - @labre/affine-gfx-ddd-core-domain@4.5.0
  - @labre/affine-gfx-ddd-event-storming@4.5.0
  - @labre/affine-gfx-ddd-shared@4.5.0
  - @labre/affine-gfx-edgy@4.5.0
  - @labre/affine-gfx-group@4.5.0
  - @labre/affine-gfx-link@4.5.0
  - @labre/affine-gfx-mindmap@4.5.0
  - @labre/affine-gfx-note@4.5.0
  - @labre/affine-gfx-pointer@4.5.0
  - @labre/affine-gfx-shape@4.5.0
  - @labre/affine-gfx-template@4.5.0
  - @labre/affine-gfx-text@4.5.0
  - @labre/affine-gfx-uml@4.5.0
  - @labre/affine-gfx-wardley@4.5.0
  - @labre/affine-inline-comment@4.5.0
  - @labre/affine-inline-footnote@4.5.0
  - @labre/affine-inline-latex@4.5.0
  - @labre/affine-inline-link@4.5.0
  - @labre/affine-inline-mention@4.5.0
  - @labre/affine-inline-preset@4.5.0
  - @labre/affine-inline-reference@4.5.0
  - @labre/affine-rich-text@4.5.0
  - @labre/affine-widget-drag-handle@4.5.0
  - @labre/affine-widget-edgeless-auto-connect@4.5.0
  - @labre/affine-widget-edgeless-dragging-area@4.5.0
  - @labre/affine-widget-edgeless-selected-rect@4.5.0
  - @labre/affine-widget-edgeless-toolbar@4.5.0
  - @labre/affine-widget-edgeless-zoom-toolbar@4.5.0
  - @labre/affine-widget-frame-title@4.5.0
  - @labre/affine-widget-linked-doc@4.5.0
  - @labre/affine-widget-note-slicer@4.5.0
  - @labre/affine-widget-page-dragging-area@4.5.0
  - @labre/affine-widget-remote-selection@4.5.0
  - @labre/affine-widget-scroll-anchoring@4.5.0
  - @labre/affine-widget-slash-menu@4.5.0
  - @labre/affine-widget-viewport-overlay@4.5.0
  - @labre/affine-ext-loader@4.5.0
  - @labre/affine-gfx-turbo-renderer@4.5.0
  - @labre/affine-model@4.5.0
  - @labre/global@4.5.0
  - @labre/std@4.5.0
  - @labre/store@4.5.0
  - @labre/sync@4.5.0

## 4.4.0

### Patch Changes

- Updated dependencies [1bd38b0]
- Updated dependencies [9416f0c]
- Updated dependencies [67c493b]
- Updated dependencies [1bd38b0]
- Updated dependencies [f81c2ba]
- Updated dependencies [fa1fb74]
- Updated dependencies [fa1fb74]
- Updated dependencies [fa1fb74]
- Updated dependencies [67c493b]
- Updated dependencies [098a74a]
- Updated dependencies [098a74a]
- Updated dependencies [098a74a]
- Updated dependencies [53d49a9]
- Updated dependencies [67c493b]
- Updated dependencies [67c493b]
- Updated dependencies [f7584b1]
- Updated dependencies [9416f0c]
- Updated dependencies [5fcc199]
- Updated dependencies [5fcc199]
- Updated dependencies [5fcc199]
- Updated dependencies [5fcc199]
- Updated dependencies [1bd38b0]
  - @labre/affine-block-attachment@4.4.0
  - @labre/affine-database-engine@4.4.0
  - @labre/affine-block-code@4.4.0
  - @labre/affine-gfx-connector@4.4.0
  - @labre/affine-database-view-block@4.4.0
  - @labre/affine-database-block@4.4.0
  - @labre/affine-components@4.4.0
  - @labre/affine-widget-keyboard-toolbar@4.4.0
  - @labre/affine-inline-latex@4.4.0
  - @labre/std@4.4.0
  - @labre/affine-shared@4.4.0
  - @labre/affine-block-image@4.4.0
  - @labre/affine-fragment-outline@4.4.0
  - @labre/store@4.4.0
  - @labre/affine-widget-drag-handle@4.4.0
  - @labre/affine-block-embed-doc@4.4.0
  - @labre/affine-fragment-frame-panel@4.4.0
  - @labre/affine-block-surface-ref@4.4.0
  - @labre/affine-block-embed@4.4.0
  - @labre/affine-block-bookmark@4.4.0
  - @labre/affine-block-root@4.4.0
  - @labre/affine-block-surface@4.4.0
  - @labre/affine-block-frame@4.4.0
  - @labre/affine-gfx-mindmap@4.4.0
  - @labre/affine-widget-linked-doc@4.4.0
  - @labre/affine-block-table@4.4.0
  - @labre/affine-gfx-note@4.4.0
  - @labre/affine-database-editor@4.4.0
  - @labre/affine-foundation@4.4.0
  - @labre/affine-fragment-doc-title@4.4.0
  - @labre/affine-gfx-bpmn@4.4.0
  - @labre/affine-gfx-c4@4.4.0
  - @labre/affine-gfx-ddd-context-map@4.4.0
  - @labre/affine-gfx-ddd-core-domain@4.4.0
  - @labre/affine-gfx-ddd-event-storming@4.4.0
  - @labre/affine-gfx-edgy@4.4.0
  - @labre/affine-gfx-shape@4.4.0
  - @labre/affine-gfx-uml@4.4.0
  - @labre/affine-gfx-wardley@4.4.0
  - @labre/affine-widget-edgeless-selected-rect@4.4.0
  - @labre/affine-widget-toolbar@4.4.0
  - @labre/affine-block-callout@4.4.0
  - @labre/affine-block-divider@4.4.0
  - @labre/affine-block-edgeless-text@4.4.0
  - @labre/affine-block-latex@4.4.0
  - @labre/affine-block-list@4.4.0
  - @labre/affine-block-note@4.4.0
  - @labre/affine-block-paragraph@4.4.0
  - @labre/affine-fragment-adapter-panel@4.4.0
  - @labre/affine-gfx-brush@4.4.0
  - @labre/affine-gfx-cynefin-estuarine@4.4.0
  - @labre/affine-gfx-group@4.4.0
  - @labre/affine-gfx-link@4.4.0
  - @labre/affine-gfx-pointer@4.4.0
  - @labre/affine-gfx-template@4.4.0
  - @labre/affine-gfx-text@4.4.0
  - @labre/affine-inline-footnote@4.4.0
  - @labre/affine-inline-link@4.4.0
  - @labre/affine-inline-preset@4.4.0
  - @labre/affine-inline-reference@4.4.0
  - @labre/affine-rich-text@4.4.0
  - @labre/affine-widget-edgeless-auto-connect@4.4.0
  - @labre/affine-widget-edgeless-dragging-area@4.4.0
  - @labre/affine-widget-edgeless-toolbar@4.4.0
  - @labre/affine-widget-edgeless-zoom-toolbar@4.4.0
  - @labre/affine-widget-frame-title@4.4.0
  - @labre/affine-widget-note-slicer@4.4.0
  - @labre/affine-widget-remote-selection@4.4.0
  - @labre/affine-widget-slash-menu@4.4.0
  - @labre/affine-gfx-ddd-aggregate@4.4.0
  - @labre/affine-gfx-ddd-shared@4.4.0
  - @labre/affine-gfx-turbo-renderer@4.4.0
  - @labre/affine-inline-comment@4.4.0
  - @labre/affine-inline-mention@4.4.0
  - @labre/affine-model@4.4.0
  - @labre/affine-widget-page-dragging-area@4.4.0
  - @labre/affine-widget-scroll-anchoring@4.4.0
  - @labre/affine-widget-thread-marks@4.4.0
  - @labre/affine-widget-viewport-overlay@4.4.0
  - @labre/affine-ext-loader@4.4.0
  - @labre/global@4.4.0
  - @labre/sync@4.4.0

## 4.3.0

### Minor Changes

- bba6fbd: Every keyboard focus ring now reads `--affine-focus-ring-color` first, then
  the token it read before (issue #724). A host theme can give the ring its
  own colour, for instance one that keeps 3:1 under the toolbars' hover veils
  in dark while the accent stays dark enough to fill a control with a white
  label. The library ships no value: without it, nothing changes.

### Patch Changes

- Updated dependencies [bba6fbd]
  - @labre/affine-components@4.3.0
  - @labre/affine-widget-edgeless-toolbar@4.3.0
  - @labre/affine-block-attachment@4.3.0
  - @labre/affine-block-bookmark@4.3.0
  - @labre/affine-block-callout@4.3.0
  - @labre/affine-block-code@4.3.0
  - @labre/affine-block-divider@4.3.0
  - @labre/affine-block-edgeless-text@4.3.0
  - @labre/affine-block-embed@4.3.0
  - @labre/affine-block-embed-doc@4.3.0
  - @labre/affine-block-frame@4.3.0
  - @labre/affine-block-image@4.3.0
  - @labre/affine-block-latex@4.3.0
  - @labre/affine-block-list@4.3.0
  - @labre/affine-block-note@4.3.0
  - @labre/affine-block-paragraph@4.3.0
  - @labre/affine-block-root@4.3.0
  - @labre/affine-block-surface@4.3.0
  - @labre/affine-block-surface-ref@4.3.0
  - @labre/affine-block-table@4.3.0
  - @labre/affine-database-block@4.3.0
  - @labre/affine-database-editor@4.3.0
  - @labre/affine-database-engine@4.3.0
  - @labre/affine-database-view-block@4.3.0
  - @labre/affine-foundation@4.3.0
  - @labre/affine-fragment-adapter-panel@4.3.0
  - @labre/affine-fragment-doc-title@4.3.0
  - @labre/affine-fragment-frame-panel@4.3.0
  - @labre/affine-fragment-outline@4.3.0
  - @labre/affine-gfx-bpmn@4.3.0
  - @labre/affine-gfx-brush@4.3.0
  - @labre/affine-gfx-c4@4.3.0
  - @labre/affine-gfx-connector@4.3.0
  - @labre/affine-gfx-cynefin-estuarine@4.3.0
  - @labre/affine-gfx-ddd-context-map@4.3.0
  - @labre/affine-gfx-ddd-core-domain@4.3.0
  - @labre/affine-gfx-ddd-event-storming@4.3.0
  - @labre/affine-gfx-edgy@4.3.0
  - @labre/affine-gfx-group@4.3.0
  - @labre/affine-gfx-link@4.3.0
  - @labre/affine-gfx-mindmap@4.3.0
  - @labre/affine-gfx-note@4.3.0
  - @labre/affine-gfx-pointer@4.3.0
  - @labre/affine-gfx-shape@4.3.0
  - @labre/affine-gfx-template@4.3.0
  - @labre/affine-gfx-text@4.3.0
  - @labre/affine-gfx-wardley@4.3.0
  - @labre/affine-inline-footnote@4.3.0
  - @labre/affine-inline-latex@4.3.0
  - @labre/affine-inline-link@4.3.0
  - @labre/affine-inline-preset@4.3.0
  - @labre/affine-inline-reference@4.3.0
  - @labre/affine-rich-text@4.3.0
  - @labre/affine-widget-drag-handle@4.3.0
  - @labre/affine-widget-edgeless-auto-connect@4.3.0
  - @labre/affine-widget-edgeless-dragging-area@4.3.0
  - @labre/affine-widget-edgeless-selected-rect@4.3.0
  - @labre/affine-widget-edgeless-zoom-toolbar@4.3.0
  - @labre/affine-widget-frame-title@4.3.0
  - @labre/affine-widget-keyboard-toolbar@4.3.0
  - @labre/affine-widget-linked-doc@4.3.0
  - @labre/affine-widget-note-slicer@4.3.0
  - @labre/affine-widget-remote-selection@4.3.0
  - @labre/affine-widget-slash-menu@4.3.0
  - @labre/affine-widget-toolbar@4.3.0
  - @labre/affine-gfx-ddd-aggregate@4.3.0
  - @labre/affine-gfx-ddd-shared@4.3.0
  - @labre/affine-gfx-uml@4.3.0
  - @labre/affine-widget-thread-marks@4.3.0
  - @labre/affine-inline-comment@4.3.0
  - @labre/affine-ext-loader@4.3.0
  - @labre/affine-gfx-turbo-renderer@4.3.0
  - @labre/affine-inline-mention@4.3.0
  - @labre/affine-model@4.3.0
  - @labre/affine-shared@4.3.0
  - @labre/affine-widget-page-dragging-area@4.3.0
  - @labre/affine-widget-scroll-anchoring@4.3.0
  - @labre/affine-widget-viewport-overlay@4.3.0
  - @labre/global@4.3.0
  - @labre/std@4.3.0
  - @labre/store@4.3.0
  - @labre/sync@4.3.0

## 4.2.0

### Patch Changes

- Updated dependencies [e76c59e]
- Updated dependencies [7648275]
- Updated dependencies [82c5534]
- Updated dependencies [53b75d4]
- Updated dependencies [53b75d4]
- Updated dependencies [99eeeb9]
- Updated dependencies [ab0b3ec]
- Updated dependencies [62dd689]
- Updated dependencies [1cb683c]
- Updated dependencies [433c6a4]
- Updated dependencies [f7cba5d]
- Updated dependencies [1f98095]
- Updated dependencies [5a66cd7]
  - @labre/affine-database-view-block@4.2.0
  - @labre/affine-database-engine@4.2.0
  - @labre/affine-database-block@4.2.0
  - @labre/affine-widget-edgeless-toolbar@4.2.0
  - @labre/affine-gfx-template@4.2.0
  - @labre/affine-gfx-shape@4.2.0
  - @labre/std@4.2.0
  - @labre/affine-shared@4.2.0
  - @labre/affine-components@4.2.0
  - @labre/affine-database-editor@4.2.0
  - @labre/affine-fragment-doc-title@4.2.0
  - @labre/affine-gfx-connector@4.2.0
  - @labre/affine-block-root@4.2.0
  - @labre/affine-foundation@4.2.0
  - @labre/affine-widget-keyboard-toolbar@4.2.0
  - @labre/affine-widget-toolbar@4.2.0
  - @labre/affine-block-edgeless-text@4.2.0
  - @labre/affine-block-frame@4.2.0
  - @labre/affine-gfx-bpmn@4.2.0
  - @labre/affine-gfx-brush@4.2.0
  - @labre/affine-gfx-c4@4.2.0
  - @labre/affine-gfx-cynefin-estuarine@4.2.0
  - @labre/affine-gfx-ddd-aggregate@4.2.0
  - @labre/affine-gfx-ddd-context-map@4.2.0
  - @labre/affine-gfx-ddd-core-domain@4.2.0
  - @labre/affine-gfx-ddd-event-storming@4.2.0
  - @labre/affine-gfx-ddd-shared@4.2.0
  - @labre/affine-gfx-edgy@4.2.0
  - @labre/affine-gfx-group@4.2.0
  - @labre/affine-gfx-link@4.2.0
  - @labre/affine-gfx-mindmap@4.2.0
  - @labre/affine-gfx-note@4.2.0
  - @labre/affine-gfx-pointer@4.2.0
  - @labre/affine-gfx-text@4.2.0
  - @labre/affine-gfx-uml@4.2.0
  - @labre/affine-gfx-wardley@4.2.0
  - @labre/affine-widget-thread-marks@4.2.0
  - @labre/affine-block-image@4.2.0
  - @labre/affine-widget-edgeless-selected-rect@4.2.0
  - @labre/affine-block-attachment@4.2.0
  - @labre/affine-block-bookmark@4.2.0
  - @labre/affine-block-callout@4.2.0
  - @labre/affine-block-code@4.2.0
  - @labre/affine-block-divider@4.2.0
  - @labre/affine-block-embed@4.2.0
  - @labre/affine-block-embed-doc@4.2.0
  - @labre/affine-block-latex@4.2.0
  - @labre/affine-block-list@4.2.0
  - @labre/affine-block-note@4.2.0
  - @labre/affine-block-paragraph@4.2.0
  - @labre/affine-block-surface@4.2.0
  - @labre/affine-block-surface-ref@4.2.0
  - @labre/affine-block-table@4.2.0
  - @labre/affine-fragment-adapter-panel@4.2.0
  - @labre/affine-fragment-frame-panel@4.2.0
  - @labre/affine-fragment-outline@4.2.0
  - @labre/affine-gfx-turbo-renderer@4.2.0
  - @labre/affine-inline-comment@4.2.0
  - @labre/affine-inline-footnote@4.2.0
  - @labre/affine-inline-latex@4.2.0
  - @labre/affine-inline-link@4.2.0
  - @labre/affine-inline-mention@4.2.0
  - @labre/affine-inline-preset@4.2.0
  - @labre/affine-inline-reference@4.2.0
  - @labre/affine-model@4.2.0
  - @labre/affine-rich-text@4.2.0
  - @labre/affine-widget-drag-handle@4.2.0
  - @labre/affine-widget-edgeless-auto-connect@4.2.0
  - @labre/affine-widget-edgeless-dragging-area@4.2.0
  - @labre/affine-widget-edgeless-zoom-toolbar@4.2.0
  - @labre/affine-widget-frame-title@4.2.0
  - @labre/affine-widget-linked-doc@4.2.0
  - @labre/affine-widget-note-slicer@4.2.0
  - @labre/affine-widget-page-dragging-area@4.2.0
  - @labre/affine-widget-remote-selection@4.2.0
  - @labre/affine-widget-scroll-anchoring@4.2.0
  - @labre/affine-widget-slash-menu@4.2.0
  - @labre/affine-widget-viewport-overlay@4.2.0
  - @labre/affine-ext-loader@4.2.0
  - @labre/global@4.2.0
  - @labre/store@4.2.0
  - @labre/sync@4.2.0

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

### Patch Changes

- Updated dependencies [7a61224]
- Updated dependencies [b721773]
- Updated dependencies [2342f43]
- Updated dependencies [6d7a084]
- Updated dependencies [84c6752]
- Updated dependencies [55d12e4]
- Updated dependencies [f92920b]
- Updated dependencies [1d9baf6]
- Updated dependencies [f54c196]
- Updated dependencies [bd9ba02]
- Updated dependencies [059fa65]
- Updated dependencies [5475fda]
- Updated dependencies [810c0ed]
  - @labre/affine-database-engine@4.1.0
  - @labre/affine-database-block@4.1.0
  - @labre/affine-database-view-block@4.1.0
  - @labre/affine-fragment-doc-title@4.1.0
  - @labre/affine-database-editor@4.1.0
  - @labre/affine-widget-edgeless-toolbar@4.1.0
  - @labre/affine-components@4.1.0
  - @labre/affine-block-code@4.1.0
  - @labre/affine-block-frame@4.1.0
  - @labre/affine-gfx-brush@4.1.0
  - @labre/affine-gfx-connector@4.1.0
  - @labre/affine-gfx-pointer@4.1.0
  - @labre/affine-gfx-note@4.1.0
  - @labre/affine-gfx-template@4.1.0
  - @labre/affine-gfx-mindmap@4.1.0
  - @labre/affine-block-root@4.1.0
  - @labre/affine-gfx-shape@4.1.0
  - @labre/affine-block-note@4.1.0
  - @labre/affine-block-image@4.1.0
  - @labre/affine-shared@4.1.0
  - @labre/std@4.1.0
  - @labre/affine-gfx-bpmn@4.1.0
  - @labre/affine-gfx-uml@4.1.0
  - @labre/affine-gfx-edgy@4.1.0
  - @labre/affine-gfx-cynefin-estuarine@4.1.0
  - @labre/affine-gfx-ddd-core-domain@4.1.0
  - @labre/affine-gfx-ddd-context-map@4.1.0
  - @labre/affine-gfx-ddd-event-storming@4.1.0
  - @labre/affine-gfx-c4@4.1.0
  - @labre/affine-gfx-wardley@4.1.0
  - @labre/affine-block-embed@4.1.0
  - @labre/affine-block-surface@4.1.0
  - @labre/affine-gfx-turbo-renderer@4.1.0
  - @labre/affine-foundation@4.1.0
  - @labre/affine-widget-keyboard-toolbar@4.1.0
  - @labre/affine-widget-toolbar@4.1.0
  - @labre/affine-fragment-outline@4.1.0
  - @labre/affine-block-edgeless-text@4.1.0
  - @labre/affine-gfx-ddd-aggregate@4.1.0
  - @labre/affine-gfx-ddd-shared@4.1.0
  - @labre/affine-gfx-group@4.1.0
  - @labre/affine-gfx-link@4.1.0
  - @labre/affine-gfx-text@4.1.0
  - @labre/affine-widget-thread-marks@4.1.0
  - @labre/affine-block-attachment@4.1.0
  - @labre/affine-block-bookmark@4.1.0
  - @labre/affine-block-callout@4.1.0
  - @labre/affine-block-divider@4.1.0
  - @labre/affine-block-embed-doc@4.1.0
  - @labre/affine-block-latex@4.1.0
  - @labre/affine-block-list@4.1.0
  - @labre/affine-block-paragraph@4.1.0
  - @labre/affine-block-surface-ref@4.1.0
  - @labre/affine-block-table@4.1.0
  - @labre/affine-fragment-adapter-panel@4.1.0
  - @labre/affine-fragment-frame-panel@4.1.0
  - @labre/affine-inline-footnote@4.1.0
  - @labre/affine-inline-latex@4.1.0
  - @labre/affine-inline-link@4.1.0
  - @labre/affine-inline-preset@4.1.0
  - @labre/affine-inline-reference@4.1.0
  - @labre/affine-rich-text@4.1.0
  - @labre/affine-widget-drag-handle@4.1.0
  - @labre/affine-widget-edgeless-auto-connect@4.1.0
  - @labre/affine-widget-edgeless-dragging-area@4.1.0
  - @labre/affine-widget-edgeless-selected-rect@4.1.0
  - @labre/affine-widget-edgeless-zoom-toolbar@4.1.0
  - @labre/affine-widget-frame-title@4.1.0
  - @labre/affine-widget-linked-doc@4.1.0
  - @labre/affine-widget-note-slicer@4.1.0
  - @labre/affine-widget-remote-selection@4.1.0
  - @labre/affine-widget-slash-menu@4.1.0
  - @labre/affine-inline-comment@4.1.0
  - @labre/affine-inline-mention@4.1.0
  - @labre/affine-widget-page-dragging-area@4.1.0
  - @labre/affine-widget-scroll-anchoring@4.1.0
  - @labre/affine-widget-viewport-overlay@4.1.0
  - @labre/affine-model@4.1.0
  - @labre/affine-ext-loader@4.1.0
  - @labre/global@4.1.0
  - @labre/store@4.1.0
  - @labre/sync@4.1.0

## 4.0.0

### Patch Changes

- 852dcd8: The read-only canvas viewer draws the page title at the head of the page's note again (#668). 3.5.0 left out the provider that defines `<doc-title>`, so the title was missing on a published canvas.
- Updated dependencies [4575d50]
- Updated dependencies [a5a067f]
- Updated dependencies [1ede10d]
  - @labre/store@4.0.0
  - @labre/affine-block-table@4.0.0
  - @labre/affine-block-divider@4.0.0
  - @labre/affine-block-embed@4.0.0
  - @labre/affine-shared@4.0.0
  - @labre/affine-database-engine@4.0.0
  - @labre/affine-block-attachment@4.0.0
  - @labre/affine-block-bookmark@4.0.0
  - @labre/affine-block-callout@4.0.0
  - @labre/affine-block-code@4.0.0
  - @labre/affine-block-edgeless-text@4.0.0
  - @labre/affine-block-embed-doc@4.0.0
  - @labre/affine-block-frame@4.0.0
  - @labre/affine-block-image@4.0.0
  - @labre/affine-block-latex@4.0.0
  - @labre/affine-block-list@4.0.0
  - @labre/affine-block-note@4.0.0
  - @labre/affine-block-paragraph@4.0.0
  - @labre/affine-block-root@4.0.0
  - @labre/affine-block-surface@4.0.0
  - @labre/affine-block-surface-ref@4.0.0
  - @labre/affine-components@4.0.0
  - @labre/affine-database-block@4.0.0
  - @labre/affine-database-editor@4.0.0
  - @labre/affine-database-view-block@4.0.0
  - @labre/affine-ext-loader@4.0.0
  - @labre/affine-foundation@4.0.0
  - @labre/affine-fragment-adapter-panel@4.0.0
  - @labre/affine-fragment-doc-title@4.0.0
  - @labre/affine-fragment-frame-panel@4.0.0
  - @labre/affine-fragment-outline@4.0.0
  - @labre/affine-gfx-bpmn@4.0.0
  - @labre/affine-gfx-brush@4.0.0
  - @labre/affine-gfx-connector@4.0.0
  - @labre/affine-gfx-cynefin-estuarine@4.0.0
  - @labre/affine-gfx-ddd-aggregate@4.0.0
  - @labre/affine-gfx-ddd-context-map@4.0.0
  - @labre/affine-gfx-ddd-core-domain@4.0.0
  - @labre/affine-gfx-ddd-event-storming@4.0.0
  - @labre/affine-gfx-ddd-shared@4.0.0
  - @labre/affine-gfx-edgy@4.0.0
  - @labre/affine-gfx-group@4.0.0
  - @labre/affine-gfx-link@4.0.0
  - @labre/affine-gfx-mindmap@4.0.0
  - @labre/affine-gfx-note@4.0.0
  - @labre/affine-gfx-pointer@4.0.0
  - @labre/affine-gfx-shape@4.0.0
  - @labre/affine-gfx-template@4.0.0
  - @labre/affine-gfx-text@4.0.0
  - @labre/affine-gfx-turbo-renderer@4.0.0
  - @labre/affine-gfx-wardley@4.0.0
  - @labre/affine-inline-comment@4.0.0
  - @labre/affine-inline-footnote@4.0.0
  - @labre/affine-inline-latex@4.0.0
  - @labre/affine-inline-link@4.0.0
  - @labre/affine-inline-mention@4.0.0
  - @labre/affine-inline-preset@4.0.0
  - @labre/affine-inline-reference@4.0.0
  - @labre/affine-model@4.0.0
  - @labre/affine-rich-text@4.0.0
  - @labre/affine-widget-drag-handle@4.0.0
  - @labre/affine-widget-edgeless-toolbar@4.0.0
  - @labre/affine-widget-keyboard-toolbar@4.0.0
  - @labre/affine-widget-linked-doc@4.0.0
  - @labre/affine-widget-page-dragging-area@4.0.0
  - @labre/affine-widget-remote-selection@4.0.0
  - @labre/affine-widget-slash-menu@4.0.0
  - @labre/affine-widget-thread-marks@4.0.0
  - @labre/std@4.0.0
  - @labre/affine-widget-toolbar@4.0.0
  - @labre/affine-gfx-c4@4.0.0
  - @labre/affine-gfx-uml@4.0.0
  - @labre/affine-widget-edgeless-auto-connect@4.0.0
  - @labre/affine-widget-edgeless-dragging-area@4.0.0
  - @labre/affine-widget-edgeless-selected-rect@4.0.0
  - @labre/affine-widget-edgeless-zoom-toolbar@4.0.0
  - @labre/affine-widget-frame-title@4.0.0
  - @labre/affine-widget-note-slicer@4.0.0
  - @labre/affine-widget-scroll-anchoring@4.0.0
  - @labre/affine-widget-viewport-overlay@4.0.0
  - @labre/global@4.0.0
  - @labre/sync@4.0.0

## 3.5.0

### Minor Changes

- 3fd7f03: New entry `@labre/affine/canvas-viewer` (ADR 0050, ADR 0051): `mountCanvasViewer(host, state, options)` shows a stored canvas, read-only, on a host's public page. It is the edgeless editor itself on a read-only store, built from the view registry plus the host's own providers (`viewExtensions`: each framework bundle's view extensions, which the published core leaves to the bundles) minus the tooling listed in `READ_ONLY_EXCLUDED_VIEW_EXTENSIONS` and `READ_ONLY_EXCLUDED_EXTENSIONS` (exported from `@labre/affine/extensions/view` with `getReadOnlyViewProviders`); a guard spec proves no excluded entry paints content. The editor pans and zooms as it does for a read-only document. A page link goes to `onOpenDoc(docId)`, an external one to `onLinkClick(url)` after `isSafeLinkUrl`, with the main or the middle button (without `onLinkClick`, a click navigates the page and a middle click opens a new tab, `noopener`; a frozen view follows no link with either); `getBlob` feeds images; `docTitles` names the other pages. `focus: { kind: 'frame' | 'group', id }` shows one element the way a surface reference shows it in a page, frozen by default (`interactive`) with `onExpand` on a click or Enter. It returns `{ zoomIn, zoomOut, fit, dispose }` and imports the whole view graph (3.65 MB gzipped): load it with a dynamic `import()`.

  It holds under a strict Content-Security-Policy (no `'unsafe-inline'` style, no `'wasm-unsafe-eval'`): new `adoptShadowlessStyles()` (`@labre/std`) moves light-DOM styles to adopted style sheets, new `adoptEmotionStyles()` (`@labre/affine-shared/styles`) does the same for the library's own emotion instance (key `labre`, so its classes read `labre-…`; the table and database blocks now use it, and a host's `@emotion/css` is never touched, its rules still inserted as before), new `CodeBlockConfig.engine: 'oniguruma' | 'javascript'` (default `oniguruma`) highlights code without WebAssembly, and the paragraph block's in-template `<style>` moved to its static styles. The editor keeps `<style>` elements unless a host calls the two functions, which importing `@labre/affine/canvas-viewer` does for the whole page: load the viewer on a page without the editor.

  A frozen frame shows its title badge above it, as the editor draws it: its `aspect-ratio` includes the badge's strip. `CommunityCanvasTextFonts` is also exported from `@labre/affine/canvas-viewer`; the viewer loads no face itself and paints the canvas again whenever the page's own faces finish loading (`document.fonts` `loadingdone`). A frozen view's button is named `com.labre.canvas-viewer.open-titled` ("Open canvas: {{title}}"), or `com.labre.canvas-viewer.open` ("Open canvas") for an element with no title. A page `docTitles` leaves out (unshared, private or deleted: the viewer cannot tell) is named "Access denied" (`com.labre.canvas-viewer.access-denied`, `com.labre.canvas-viewer.access-denied.description`) in references and linked or synced doc cards, shows no synced content, and opens nothing: `onOpenDoc` only receives pages of `docTitles`, still as untrusted input. Links and embeds render as their author placed them; a host gives the viewer its link preview service and image proxy in a provider of `viewExtensions`, or the public defaults apply as in the editor. A key stopped inside the viewer no longer leaves its pointer and wheel paused. The two-finger pinch of the edgeless editor, which the viewer runs, ignores a step whose fingers started on the same point instead of zooming to infinity. Under `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'` the viewer still raises one `style-src-attr` report per icon (the `style` string `@blocksuite/icons` binds, whose declarations the viewer's sheet carries) and one `img-src` report (a `data:` drag image preloaded at import), neither visible (`docs/integrate/09-static-html.md`).

- 3b8f024: `HtmlAdapter` prints a callout, a bookmark and a surface reference as blocks a
  stylesheet can set apart, for a page published as static HTML. A callout is
  `div.affine-callout[data-emoji]` holding `span.affine-callout-emoji` (both left out
  when the emoji is empty) and
  `div.affine-callout-body` (its line as a `<p>`, then its children); it replaces
  the `aside.affine-callout` / `span.affine-callout-icon` of 3.4.0. A bookmark is
  `a.affine-bookmark[rel=noopener]` built from the stored link metadata only
  (`-title`, `-description`, `-host` spans, favicon on `data-icon`), in place of
  a bare link in a paragraph container. A surface reference is
  `div.affine-surface-ref[data-labre-surface-ref][data-labre-surface-ref-type=frame|group]`
  with
  `span.affine-surface-ref-title` (the frame's or group's title, read from the
  page's surface) and `span.affine-surface-ref-caption`; the mount attribute of
  3.4.0 and ADR 0050 is unchanged. Host guide: `docs/integrate/09-static-html.md`.
- d19e52a: The icon picker is public: `@labre/affine/components/icon-picker` (in
  `@formicoidea/labre-core`) exports `openIconPicker(anchor, options)`, which opens
  `affine-icon-picker` anchored to an element outside any editor and resolves
  with the choice as plain JSON (`{ type: 'emoji', unicode }` or
  `{ type: 'affine-icon', name, color }`), `null` for "Remove", or `undefined`
  when the user cancels (Escape, a click outside, the host's `signal`). Call the
  entry's `effects()` once at boot to register the elements; it no longer throws
  when called twice. Pass `translation` (the service you give
  `TranslationExtension`) to translate the picker without an editor, English
  otherwise; the element itself takes the same `translation` property. Redraw a
  stored icon with `renderAffineIcon(name)` painted in `color`, an emoji as text.
- d19e52a: A mind map can be built with no editor: `buildMindmap(tree, { measure, at, style, layoutType, local })`
  on the new core subpath `@labre/affine/gfx/mindmap/interchange` returns the
  elements the toolbar's mind map writes (one styled `shape` per node, sized as
  `fitContent` sizes it and placed by the view's layout, then the `mindmap`
  element naming them by local id). The caller injects the text measurement
  (`MindmapTextMeasure`: a line's width, and a line's height plus its gap as
  `measureTextInDOM` gives them, in the style's font); the library has no font
  metrics without a DOM. Long texts wrap exactly as the editor wraps them
  (`wrapMindmapText`). A measure that answers no size throws
  `MindmapMeasureError`; more than 500 nodes or 2 000 characters in a node throws
  `MindmapTooLargeError`. `materializeInterchangeImport`
  now rewrites a mind map's `children` and their `parent` onto the minted ids, as
  it does a group's. The mind map style getters (`mindmapStyleGetters`,
  `MINDMAP_NODE_MAX_WIDTH`, `NodeStyle`…) are on `@labre/affine/model/headless`;
  `MindmapStyleGetter.getNodeStyle` takes `MindmapNode | null`. ADR 0045,
  amendment of 2026-11-10; issue #662.
- d19e52a: One emoji picker: the Emoji tab of `affine-icon-picker`, and so of
  `openIconPicker`, is now emoji-mart's picker, the one a callout always opened
  (search, category bar, "Frequently used", skin tones, preview line), and a
  callout's icon opens `affine-icon-picker` on that tab alone. `openIconPicker`
  keeps its options, its result (`IconData`, `null` for Remove, `undefined` on a
  cancel) and its Escape handling. What a host may notice: the popup is 352×435
  (was 340×400); emoji recents now live in emoji-mart's `emoji-mart.frequently`
  instead of `affine:icon-picker:recent-emojis`, `rememberRecent: false` also
  hides the "Frequently used" row, and the chosen skin tone is remembered in
  `emoji-mart.skin`. The picker hands emoji-mart its dataset and its words, so
  opening it makes no network request. The element gains `tabs` (for instance
  `['emoji']`). Eleven new keys translate emoji-mart's chrome:
  `com.labre.emoji-picker.frequent`, `.search-results`, `.no-results-title`,
  `.pick`, `.skin.choose` and `.skin.1` to `.skin.6`. Removed: the callout's
  `affine-emoji-menu` element, and from `@labre/affine/components/icon-picker`
  (not yet in a release) `getEmojiGroups`, `filterEmojiGroups`, `emojiUnicode`,
  `SKIN_TONES`, `RECENT_GROUP_NAME`, `RECENT_EMOJIS_KEY`, `EmojiGroup` and
  `PickerEmoji`, which drew the emoji grid it replaces.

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
  - @labre/affine-block-code@3.5.0
  - @labre/affine-components@3.5.0
  - @labre/affine-database-view-block@3.5.0
  - @labre/affine-database-block@3.5.0
  - @labre/affine-database-engine@3.5.0
  - @labre/affine-block-list@3.5.0
  - @labre/affine-fragment-outline@3.5.0
  - @labre/affine-block-table@3.5.0
  - @labre/affine-gfx-text@3.5.0
  - @labre/affine-block-callout@3.5.0
  - @labre/affine-block-attachment@3.5.0
  - @labre/affine-block-bookmark@3.5.0
  - @labre/affine-block-divider@3.5.0
  - @labre/affine-block-edgeless-text@3.5.0
  - @labre/affine-block-embed@3.5.0
  - @labre/affine-block-embed-doc@3.5.0
  - @labre/affine-block-frame@3.5.0
  - @labre/affine-block-image@3.5.0
  - @labre/affine-block-latex@3.5.0
  - @labre/affine-block-note@3.5.0
  - @labre/affine-block-paragraph@3.5.0
  - @labre/affine-block-root@3.5.0
  - @labre/affine-block-surface@3.5.0
  - @labre/affine-block-surface-ref@3.5.0
  - @labre/affine-database-editor@3.5.0
  - @labre/affine-foundation@3.5.0
  - @labre/affine-fragment-adapter-panel@3.5.0
  - @labre/affine-fragment-doc-title@3.5.0
  - @labre/affine-fragment-frame-panel@3.5.0
  - @labre/affine-gfx-bpmn@3.5.0
  - @labre/affine-gfx-brush@3.5.0
  - @labre/affine-gfx-c4@3.5.0
  - @labre/affine-gfx-connector@3.5.0
  - @labre/affine-gfx-cynefin-estuarine@3.5.0
  - @labre/affine-gfx-ddd-aggregate@3.5.0
  - @labre/affine-gfx-ddd-context-map@3.5.0
  - @labre/affine-gfx-ddd-core-domain@3.5.0
  - @labre/affine-gfx-ddd-event-storming@3.5.0
  - @labre/affine-gfx-ddd-shared@3.5.0
  - @labre/affine-gfx-edgy@3.5.0
  - @labre/affine-gfx-group@3.5.0
  - @labre/affine-gfx-link@3.5.0
  - @labre/affine-gfx-mindmap@3.5.0
  - @labre/affine-gfx-note@3.5.0
  - @labre/affine-gfx-pointer@3.5.0
  - @labre/affine-gfx-shape@3.5.0
  - @labre/affine-gfx-template@3.5.0
  - @labre/affine-gfx-turbo-renderer@3.5.0
  - @labre/affine-gfx-uml@3.5.0
  - @labre/affine-gfx-wardley@3.5.0
  - @labre/affine-inline-comment@3.5.0
  - @labre/affine-inline-footnote@3.5.0
  - @labre/affine-inline-latex@3.5.0
  - @labre/affine-inline-link@3.5.0
  - @labre/affine-inline-mention@3.5.0
  - @labre/affine-inline-preset@3.5.0
  - @labre/affine-inline-reference@3.5.0
  - @labre/affine-model@3.5.0
  - @labre/affine-rich-text@3.5.0
  - @labre/affine-widget-drag-handle@3.5.0
  - @labre/affine-widget-edgeless-auto-connect@3.5.0
  - @labre/affine-widget-edgeless-dragging-area@3.5.0
  - @labre/affine-widget-edgeless-selected-rect@3.5.0
  - @labre/affine-widget-edgeless-toolbar@3.5.0
  - @labre/affine-widget-edgeless-zoom-toolbar@3.5.0
  - @labre/affine-widget-frame-title@3.5.0
  - @labre/affine-widget-keyboard-toolbar@3.5.0
  - @labre/affine-widget-linked-doc@3.5.0
  - @labre/affine-widget-note-slicer@3.5.0
  - @labre/affine-widget-page-dragging-area@3.5.0
  - @labre/affine-widget-remote-selection@3.5.0
  - @labre/affine-widget-scroll-anchoring@3.5.0
  - @labre/affine-widget-slash-menu@3.5.0
  - @labre/affine-widget-thread-marks@3.5.0
  - @labre/affine-widget-toolbar@3.5.0
  - @labre/affine-widget-viewport-overlay@3.5.0
  - @labre/affine-ext-loader@3.5.0
  - @labre/global@3.5.0
  - @labre/store@3.5.0
  - @labre/sync@3.5.0

## 3.4.0

### Patch Changes

- Updated dependencies [f0ccba0]
  - @labre/affine-components@3.4.0
  - @labre/affine-block-attachment@3.4.0
  - @labre/affine-block-bookmark@3.4.0
  - @labre/affine-block-callout@3.4.0
  - @labre/affine-block-code@3.4.0
  - @labre/affine-block-divider@3.4.0
  - @labre/affine-block-edgeless-text@3.4.0
  - @labre/affine-block-embed@3.4.0
  - @labre/affine-block-embed-doc@3.4.0
  - @labre/affine-block-frame@3.4.0
  - @labre/affine-block-image@3.4.0
  - @labre/affine-block-latex@3.4.0
  - @labre/affine-block-list@3.4.0
  - @labre/affine-block-note@3.4.0
  - @labre/affine-block-paragraph@3.4.0
  - @labre/affine-block-root@3.4.0
  - @labre/affine-block-surface@3.4.0
  - @labre/affine-block-surface-ref@3.4.0
  - @labre/affine-block-table@3.4.0
  - @labre/affine-database-block@3.4.0
  - @labre/affine-database-editor@3.4.0
  - @labre/affine-database-engine@3.4.0
  - @labre/affine-database-view-block@3.4.0
  - @labre/affine-foundation@3.4.0
  - @labre/affine-fragment-adapter-panel@3.4.0
  - @labre/affine-fragment-doc-title@3.4.0
  - @labre/affine-fragment-frame-panel@3.4.0
  - @labre/affine-fragment-outline@3.4.0
  - @labre/affine-gfx-bpmn@3.4.0
  - @labre/affine-gfx-brush@3.4.0
  - @labre/affine-gfx-c4@3.4.0
  - @labre/affine-gfx-connector@3.4.0
  - @labre/affine-gfx-cynefin-estuarine@3.4.0
  - @labre/affine-gfx-ddd-context-map@3.4.0
  - @labre/affine-gfx-ddd-core-domain@3.4.0
  - @labre/affine-gfx-ddd-event-storming@3.4.0
  - @labre/affine-gfx-edgy@3.4.0
  - @labre/affine-gfx-group@3.4.0
  - @labre/affine-gfx-link@3.4.0
  - @labre/affine-gfx-mindmap@3.4.0
  - @labre/affine-gfx-note@3.4.0
  - @labre/affine-gfx-pointer@3.4.0
  - @labre/affine-gfx-shape@3.4.0
  - @labre/affine-gfx-template@3.4.0
  - @labre/affine-gfx-text@3.4.0
  - @labre/affine-gfx-wardley@3.4.0
  - @labre/affine-inline-footnote@3.4.0
  - @labre/affine-inline-latex@3.4.0
  - @labre/affine-inline-link@3.4.0
  - @labre/affine-inline-preset@3.4.0
  - @labre/affine-inline-reference@3.4.0
  - @labre/affine-rich-text@3.4.0
  - @labre/affine-widget-drag-handle@3.4.0
  - @labre/affine-widget-edgeless-auto-connect@3.4.0
  - @labre/affine-widget-edgeless-dragging-area@3.4.0
  - @labre/affine-widget-edgeless-selected-rect@3.4.0
  - @labre/affine-widget-edgeless-toolbar@3.4.0
  - @labre/affine-widget-edgeless-zoom-toolbar@3.4.0
  - @labre/affine-widget-frame-title@3.4.0
  - @labre/affine-widget-keyboard-toolbar@3.4.0
  - @labre/affine-widget-linked-doc@3.4.0
  - @labre/affine-widget-note-slicer@3.4.0
  - @labre/affine-widget-remote-selection@3.4.0
  - @labre/affine-widget-slash-menu@3.4.0
  - @labre/affine-widget-toolbar@3.4.0
  - @labre/affine-gfx-ddd-aggregate@3.4.0
  - @labre/affine-gfx-ddd-shared@3.4.0
  - @labre/affine-gfx-uml@3.4.0
  - @labre/affine-widget-thread-marks@3.4.0
  - @labre/affine-inline-comment@3.4.0
  - @labre/affine-ext-loader@3.4.0
  - @labre/affine-gfx-turbo-renderer@3.4.0
  - @labre/affine-inline-mention@3.4.0
  - @labre/affine-model@3.4.0
  - @labre/affine-shared@3.4.0
  - @labre/affine-widget-page-dragging-area@3.4.0
  - @labre/affine-widget-scroll-anchoring@3.4.0
  - @labre/affine-widget-viewport-overlay@3.4.0
  - @labre/global@3.4.0
  - @labre/std@3.4.0
  - @labre/store@3.4.0
  - @labre/sync@3.4.0

## 3.3.0

### Minor Changes

- f1c8b51: On the canvas the arrow keys always move the selection (1px, 10px with Shift),
  whether a framework sub-menu is open or not; they no longer step the sub-menu's
  highlight. Alt+← / Alt+→ now walks the open sub-menu, or the toolbar's buttons
  when no sub-menu is open, and Enter presses what is highlighted. Shift+S keeps
  stepping the open sub-menu backwards. Also fixes the arrows doing nothing after
  a sub-menu was closed with its own toolbar button. A host that documents the
  canvas shortcuts should replace "←/→ in an open sub-menu" with "Alt+←/→".

### Patch Changes

- 8705c4e: On a dark canvas, the ghost an armed notation tool leaves under the pointer
  (a Wardley component, a BPMN task, a C4 container, a UML class, an EDGY, Cynefin
  or DDD element) is now painted with the notation dark palette, like the element
  it places, instead of its stored light colours. The ghost goes through the new
  `CanvasRenderer.renderDetached(elements, ctx, matrix, rc, bound)`, which paints
  elements that are not on the surface the way the render loop paints stored ones.
  Nothing is written to the document.
- 7f2543a: The layout picker of a view's settings (Table, Gallery, List, Kanban) fits a
  phone: below 480px its tiles wrap two by two and shrink with the sheet instead of
  running past its edge, a label too long for its tile ends with an ellipsis, and
  on a touch screen every tile is at least 44px high. A wide screen keeps the
  single row it had.
- Updated dependencies [09a0c0b]
  - @labre/std@3.3.0
  - @labre/affine-shared@3.3.0
  - @labre/affine-foundation@3.3.0
  - @labre/affine-block-attachment@3.3.0
  - @labre/affine-block-bookmark@3.3.0
  - @labre/affine-block-callout@3.3.0
  - @labre/affine-block-code@3.3.0
  - @labre/affine-block-divider@3.3.0
  - @labre/affine-block-edgeless-text@3.3.0
  - @labre/affine-block-embed@3.3.0
  - @labre/affine-block-embed-doc@3.3.0
  - @labre/affine-block-frame@3.3.0
  - @labre/affine-block-image@3.3.0
  - @labre/affine-block-latex@3.3.0
  - @labre/affine-block-list@3.3.0
  - @labre/affine-block-note@3.3.0
  - @labre/affine-block-paragraph@3.3.0
  - @labre/affine-block-root@3.3.0
  - @labre/affine-block-surface@3.3.0
  - @labre/affine-block-surface-ref@3.3.0
  - @labre/affine-block-table@3.3.0
  - @labre/affine-components@3.3.0
  - @labre/affine-database-block@3.3.0
  - @labre/affine-database-editor@3.3.0
  - @labre/affine-database-engine@3.3.0
  - @labre/affine-database-view-block@3.3.0
  - @labre/affine-fragment-adapter-panel@3.3.0
  - @labre/affine-fragment-doc-title@3.3.0
  - @labre/affine-fragment-frame-panel@3.3.0
  - @labre/affine-fragment-outline@3.3.0
  - @labre/affine-gfx-bpmn@3.3.0
  - @labre/affine-gfx-brush@3.3.0
  - @labre/affine-gfx-c4@3.3.0
  - @labre/affine-gfx-connector@3.3.0
  - @labre/affine-gfx-cynefin-estuarine@3.3.0
  - @labre/affine-gfx-ddd-aggregate@3.3.0
  - @labre/affine-gfx-ddd-context-map@3.3.0
  - @labre/affine-gfx-ddd-core-domain@3.3.0
  - @labre/affine-gfx-ddd-event-storming@3.3.0
  - @labre/affine-gfx-ddd-shared@3.3.0
  - @labre/affine-gfx-edgy@3.3.0
  - @labre/affine-gfx-group@3.3.0
  - @labre/affine-gfx-link@3.3.0
  - @labre/affine-gfx-mindmap@3.3.0
  - @labre/affine-gfx-note@3.3.0
  - @labre/affine-gfx-pointer@3.3.0
  - @labre/affine-gfx-shape@3.3.0
  - @labre/affine-gfx-template@3.3.0
  - @labre/affine-gfx-text@3.3.0
  - @labre/affine-gfx-turbo-renderer@3.3.0
  - @labre/affine-gfx-uml@3.3.0
  - @labre/affine-gfx-wardley@3.3.0
  - @labre/affine-inline-comment@3.3.0
  - @labre/affine-inline-footnote@3.3.0
  - @labre/affine-inline-latex@3.3.0
  - @labre/affine-inline-link@3.3.0
  - @labre/affine-inline-mention@3.3.0
  - @labre/affine-inline-preset@3.3.0
  - @labre/affine-inline-reference@3.3.0
  - @labre/affine-model@3.3.0
  - @labre/affine-rich-text@3.3.0
  - @labre/affine-widget-drag-handle@3.3.0
  - @labre/affine-widget-edgeless-auto-connect@3.3.0
  - @labre/affine-widget-edgeless-dragging-area@3.3.0
  - @labre/affine-widget-edgeless-selected-rect@3.3.0
  - @labre/affine-widget-edgeless-toolbar@3.3.0
  - @labre/affine-widget-edgeless-zoom-toolbar@3.3.0
  - @labre/affine-widget-frame-title@3.3.0
  - @labre/affine-widget-keyboard-toolbar@3.3.0
  - @labre/affine-widget-linked-doc@3.3.0
  - @labre/affine-widget-note-slicer@3.3.0
  - @labre/affine-widget-page-dragging-area@3.3.0
  - @labre/affine-widget-remote-selection@3.3.0
  - @labre/affine-widget-scroll-anchoring@3.3.0
  - @labre/affine-widget-slash-menu@3.3.0
  - @labre/affine-widget-thread-marks@3.3.0
  - @labre/affine-widget-toolbar@3.3.0
  - @labre/affine-widget-viewport-overlay@3.3.0
  - @labre/affine-ext-loader@3.3.0
  - @labre/global@3.3.0
  - @labre/store@3.3.0
  - @labre/sync@3.3.0

## 3.2.0

### Minor Changes

- 53f3a33: `HtmlAdapter` prints every stored block. New matchers for the callout (`aside.affine-callout`), the latex block (KaTeX, `<code>` when it refuses), the attachment (a link to `assets/<blobId>`, never read), the surface reference (`data-labre-surface-ref`, a place for a host to mount a viewer), the edgeless text and the HTML embed (its caption, never its markup). A block no matcher knows now prints `div.affine-unknown-block` with its title or text instead of nothing, and an image with no blob at hand prints under its id instead of disappearing. The surface matcher is now registered, as it never was: blocks placed on the canvas no longer print at the top of an exported page. `HastUtils.parseFragment` is new. Host guide: `docs/integrate/09-static-html.md`.

### Patch Changes

- aae5c2c: `HtmlAdapter` output no parser has to repair: a todo list item prints its checkbox and label as siblings instead of a stray `</input>`, and a document title is escaped before it reaches the page. A guard spec renders a stored page in plain Node.
  - @labre/affine-block-attachment@3.2.0
  - @labre/affine-block-bookmark@3.2.0
  - @labre/affine-block-callout@3.2.0
  - @labre/affine-block-code@3.2.0
  - @labre/affine-block-divider@3.2.0
  - @labre/affine-block-edgeless-text@3.2.0
  - @labre/affine-block-embed@3.2.0
  - @labre/affine-block-embed-doc@3.2.0
  - @labre/affine-block-frame@3.2.0
  - @labre/affine-block-image@3.2.0
  - @labre/affine-block-latex@3.2.0
  - @labre/affine-block-list@3.2.0
  - @labre/affine-block-note@3.2.0
  - @labre/affine-block-paragraph@3.2.0
  - @labre/affine-block-root@3.2.0
  - @labre/affine-block-surface@3.2.0
  - @labre/affine-block-surface-ref@3.2.0
  - @labre/affine-block-table@3.2.0
  - @labre/affine-components@3.2.0
  - @labre/affine-database-block@3.2.0
  - @labre/affine-database-editor@3.2.0
  - @labre/affine-database-engine@3.2.0
  - @labre/affine-database-view-block@3.2.0
  - @labre/affine-ext-loader@3.2.0
  - @labre/affine-foundation@3.2.0
  - @labre/affine-fragment-adapter-panel@3.2.0
  - @labre/affine-fragment-doc-title@3.2.0
  - @labre/affine-fragment-frame-panel@3.2.0
  - @labre/affine-fragment-outline@3.2.0
  - @labre/affine-gfx-bpmn@3.2.0
  - @labre/affine-gfx-brush@3.2.0
  - @labre/affine-gfx-c4@3.2.0
  - @labre/affine-gfx-connector@3.2.0
  - @labre/affine-gfx-cynefin-estuarine@3.2.0
  - @labre/affine-gfx-ddd-aggregate@3.2.0
  - @labre/affine-gfx-ddd-context-map@3.2.0
  - @labre/affine-gfx-ddd-core-domain@3.2.0
  - @labre/affine-gfx-ddd-event-storming@3.2.0
  - @labre/affine-gfx-ddd-shared@3.2.0
  - @labre/affine-gfx-edgy@3.2.0
  - @labre/affine-gfx-group@3.2.0
  - @labre/affine-gfx-link@3.2.0
  - @labre/affine-gfx-mindmap@3.2.0
  - @labre/affine-gfx-note@3.2.0
  - @labre/affine-gfx-pointer@3.2.0
  - @labre/affine-gfx-shape@3.2.0
  - @labre/affine-gfx-template@3.2.0
  - @labre/affine-gfx-text@3.2.0
  - @labre/affine-gfx-turbo-renderer@3.2.0
  - @labre/affine-gfx-uml@3.2.0
  - @labre/affine-gfx-wardley@3.2.0
  - @labre/affine-inline-comment@3.2.0
  - @labre/affine-inline-footnote@3.2.0
  - @labre/affine-inline-latex@3.2.0
  - @labre/affine-inline-link@3.2.0
  - @labre/affine-inline-mention@3.2.0
  - @labre/affine-inline-preset@3.2.0
  - @labre/affine-inline-reference@3.2.0
  - @labre/affine-model@3.2.0
  - @labre/affine-rich-text@3.2.0
  - @labre/affine-shared@3.2.0
  - @labre/affine-widget-drag-handle@3.2.0
  - @labre/affine-widget-edgeless-auto-connect@3.2.0
  - @labre/affine-widget-edgeless-dragging-area@3.2.0
  - @labre/affine-widget-edgeless-selected-rect@3.2.0
  - @labre/affine-widget-edgeless-toolbar@3.2.0
  - @labre/affine-widget-edgeless-zoom-toolbar@3.2.0
  - @labre/affine-widget-frame-title@3.2.0
  - @labre/affine-widget-keyboard-toolbar@3.2.0
  - @labre/affine-widget-linked-doc@3.2.0
  - @labre/affine-widget-note-slicer@3.2.0
  - @labre/affine-widget-page-dragging-area@3.2.0
  - @labre/affine-widget-remote-selection@3.2.0
  - @labre/affine-widget-scroll-anchoring@3.2.0
  - @labre/affine-widget-slash-menu@3.2.0
  - @labre/affine-widget-thread-marks@3.2.0
  - @labre/affine-widget-toolbar@3.2.0
  - @labre/affine-widget-viewport-overlay@3.2.0
  - @labre/global@3.2.0
  - @labre/std@3.2.0
  - @labre/store@3.2.0
  - @labre/sync@3.2.0

## 3.1.0

### Minor Changes

- b1a4e44: A BPMN pool's toolbar now offers two size dropdowns: "Pool title size" (13, 15, 18, 24, 32) and "Lane title size" (11, 13, 15, 18, 24, shown when the pool has lanes). The choice is stored in two new optional element fields, `nameFontSize` and `laneFontSize`, absent by default: a pool whose author picks nothing stays byte-identical and paints at 15 / 13 as before, and an older client ignores the keys (ADR 0049). The title bands thicken to hold a larger title, and the rename target follows. The framework-background primitive gains an optional `sizeProp` on a declared text and on an instance's zone label, read through `backgroundSizedStyle`. The `.bpmn` export does not carry the sizes. Two new chrome keys for the host catalogue: `com.labre.bpmn.toolbar.poolTitleSize` and `com.labre.bpmn.toolbar.laneTitleSize`.
- cb45e74: A view's "Source" list can rename the source the view reads, through a new optional
  `DataSourcePickerService.renameSource(databaseId, sourceId, name)` verb (issue #576).
  With it, "Rename source" heads the list and Enter hands the host the trimmed, changed
  name; `{ ok: false, message }` keeps the field open with the message under it. The
  library writes nothing: the host renames and updates `list()` and the source's title.
  Without the verb, the name stays read-only, as before.
- f3f5c40: "Export selection as SVG": a new core command, `selection.export.svg` (contextual "⋮" of any canvas selection that holds no board, palette, catalogue), downloads the selected elements as a vector SVG file with the same renderer replay and `data-labre-*` markers as the board and whole-canvas exports. Groups, mindmaps and frames bring their content, what this viewer hid is left out, and blocks without an SVG painter (notes, frames, images, embeds) are set aside; when nothing selected can be drawn, the host's `NotificationProvider` shows a toast (`com.labre.export.svg.selection.nothing`) and no file is downloaded. `@labre/affine-block-surface` adds `renderSelectionSvg`, `selectionSvgModels` and `exportSelectionSvg`. New keys for the host catalogue: `com.labre.command.selection.export.svg`, `com.labre.command.selection.export.svg.description`, `com.labre.export.svg.selection.nothing`. `export.svg` is unchanged and still exports the selected board.
- cc40908: The image crop frame gains four edge handles, a short bar at the middle of each
  side, that resize it along one axis: the dragged edge moves and the opposite
  edge stays put. A free frame changes that one dimension only; a 16:9, 4:3 or 1:1
  frame grows its other dimension with it, centred, and is pushed back inside the
  picture at its border. Like the corners, an edge drag keeps the picture still,
  the box follows the window, and one drag is one undo step. Each bar is named by
  a new key, `com.labre.image.crop.edge.top`, `.right`, `.bottom` and `.left`
  (« Resize from the top edge »…). Nothing persisted changes format (ADR 0037
  amendment of 2026-11-05).
- 2d8325a: The image crop frame no longer moves: only its corner handles resize it.
  Dragging inside the frame now pans the picture behind it, and a zoom slider
  above the frame (1x to 4x, the new `com.labre.image.crop.zoom` key, « Zoom »)
  zooms the picture about the frame's centre, as the wheel now does too. A pan or
  a zoom keeps the box where it is: `xywh` is untouched on the canvas, and on a
  page `width`/`height` (the whole picture) scale so the visible window keeps its
  size. `<affine-slider>` gains a continuous mode, `range: { min, max, step? }`
  beside the discrete `points`, with keyboard support and an ARIA slider role;
  the discrete users are unchanged. Nothing persisted changes format (ADR 0037
  amendment of 2026-11-04).
- 6181857: The selection pane and the frame panel scroll their list while a row is held near its top
  or bottom edge, so a row can be dropped below the fold; the drop line follows the rows that
  scroll under a still pointer, a wheel during the drag included. `PanelReorderDragOptions`
  (`@labre/affine/host-panels`) gains an optional `scroller`: absent, a host's list behaves as
  before; present, the controller scrolls it, faster the deeper in a 20 px band, at most 30 px
  a frame, and stops at the end of the list or of the drag. New export `panelEdgeScrollDelta`
  from `@labre/affine-shared/utils` (ADR 0034, amendment of 2026-11-04). Nothing persisted
  changes.
- 1794fd9: The viewport now knows which part of the canvas a docked panel covers:
  `Viewport.setOccupiedInset(owner, insets)` declares it (and returns its
  withdrawal), `occupiedInsets# @labre/affine
is the combined value (the max per side),
 `visibleRect`the container less it, and`paddingWithInsets(viewport, padding)`
  adds it to a fit padding. The selection pane and the artefact catalogue declare
  their width while open, so edge auto-pan triggers at the panel's edge instead of
  under it, fit to screen centres on the visible area and the element toolbar
  stays clear of the panel. Runtime state only: nothing is stored, and nothing
  changes while no panel is open.

### Patch Changes

- 65db749: BPMN interchange keeps where a name is drawn. An imported event, gateway or data shape now places its name in the box the file's `bpmndi:BPMNLabel` gives (beside or above the symbol, as bpmn.io draws it) instead of always under it, and falls back to under the symbol when that box is missing or not a sane rectangle. The `.bpmn` export writes a `BPMNLabel` from the real position of each grouped label, offset with the rest of the drawing, in place of the one an earlier import carried, so a label the user moved comes back where it was. `BpmnExportBoard` gains an optional `labelBounds` map beside `labels`; nothing persisted changes (ADR 0029, amendment of 2026-11-04).
- 253dbf6: An orthogonal connector no longer throws "Failed to get line intersections for
  getNextPoint" (nor a `TypeError` in the router) when one of its ends cannot be
  routed: an element with a flat or `[0,0,0,0]` bound, a NaN coordinate, or a stored
  position outside `[0, 1]`. Such a connector is drawn as a direct elbow, or not at
  all when an end has no finite point, and an end with no anchor now starts from its
  element's centre instead of the canvas origin. Only the local path is recomputed;
  nothing is written to the document.
- 485e489: The record detail panel's up and down arrows now walk the whole view: they
  used to reach the row next to the one the panel opened on and no further, the
  panel having memoised its opening row.
- 6005ee5: An Event Storming hotspot is now created at 180 instead of 120, so its name fits
  the diamond at the stickies' Kalam 20 instead of being shrunk by the contained
  fit (rule R38, ADR 0029 amendment). The command, the toolbox item and the
  template all read the new `HOTSPOT_SIZE`, exported beside `AGGREGATE_SIZE`.
  Nothing is migrated: a hotspot drawn earlier keeps its size, and a sticky
  morphed into a hotspot keeps its own.
- 8a61ece: Importing Markdown or HTML no longer leaves an empty paragraph above a picture
  that stands on its own, nor loses it. A linked image (`[![a](src)](href)`),
  images split by a hard line break and an HTML `<p><img></p>` now import as
  image blocks alone (the link target is still dropped: the image block has no
  link). An image alone in a list item becomes a child of the list block instead
  of disappearing, and an image inside a quote lands right after the quote,
  whose text is kept. Nothing persisted changes.
- 456d0df: A `label-presence` rule may declare `labelRole`: an element with no text of its own is then named by the text grouped with it under that role, the way the reading panel names it. `bpmn.unlabeled-step` (version 2) uses it and asks every activity, event and gateway again, so a check-up now reports an unnamed event or a gateway that asks no question, and stays silent on one named by its grouped label. Nothing persisted changes.
- 1de42b3: The Wardley "Change type" menu now offers Component + method beside component,
  market, ecosystem and pipeline, in both directions. A component that becomes a
  method paints Make until a method is picked. A method that becomes another kind
  keeps its `wardley:method` tag stored (unused) and gets it back when it becomes
  a method again. Name, centre, nature and connectors are kept, through the
  pipeline's handle when a pipeline is involved. Nothing persisted changes (ADR
  0046, amendment of 2026-11-04).
- 299c03f: A Wardley pipeline now carries a nature (activity, data, practice or knowledge)
  like a component: the qualification entry of its contextual toolbar offers the
  `wardley:nature` tag on the pipeline body, whether the pipeline was drawn or
  morphed, and never on its handle. The pipeline keeps its own role (no parent),
  so a component placed on a pipeline raises no overlap finding. The reading panel
  and the renderer JSON export do not read a pipeline's nature yet. Nothing
  persisted changes (ADR 0046, amendment of 2026-11-04).
- Updated dependencies [65db749]
- Updated dependencies [6181857]
  - @labre/affine-gfx-bpmn@3.1.0
  - @labre/affine-shared@3.1.0
  - @labre/affine-widget-edgeless-toolbar@3.1.0
  - @labre/affine-fragment-frame-panel@3.1.0
  - @labre/affine-block-attachment@3.1.0
  - @labre/affine-block-bookmark@3.1.0
  - @labre/affine-block-callout@3.1.0
  - @labre/affine-block-code@3.1.0
  - @labre/affine-block-divider@3.1.0
  - @labre/affine-block-edgeless-text@3.1.0
  - @labre/affine-block-embed@3.1.0
  - @labre/affine-block-embed-doc@3.1.0
  - @labre/affine-block-frame@3.1.0
  - @labre/affine-block-image@3.1.0
  - @labre/affine-block-latex@3.1.0
  - @labre/affine-block-list@3.1.0
  - @labre/affine-block-note@3.1.0
  - @labre/affine-block-paragraph@3.1.0
  - @labre/affine-block-root@3.1.0
  - @labre/affine-block-surface@3.1.0
  - @labre/affine-block-surface-ref@3.1.0
  - @labre/affine-block-table@3.1.0
  - @labre/affine-components@3.1.0
  - @labre/affine-database-block@3.1.0
  - @labre/affine-database-editor@3.1.0
  - @labre/affine-database-engine@3.1.0
  - @labre/affine-database-view-block@3.1.0
  - @labre/affine-foundation@3.1.0
  - @labre/affine-fragment-adapter-panel@3.1.0
  - @labre/affine-fragment-doc-title@3.1.0
  - @labre/affine-fragment-outline@3.1.0
  - @labre/affine-gfx-brush@3.1.0
  - @labre/affine-gfx-c4@3.1.0
  - @labre/affine-gfx-connector@3.1.0
  - @labre/affine-gfx-cynefin-estuarine@3.1.0
  - @labre/affine-gfx-ddd-aggregate@3.1.0
  - @labre/affine-gfx-ddd-context-map@3.1.0
  - @labre/affine-gfx-ddd-core-domain@3.1.0
  - @labre/affine-gfx-ddd-event-storming@3.1.0
  - @labre/affine-gfx-ddd-shared@3.1.0
  - @labre/affine-gfx-edgy@3.1.0
  - @labre/affine-gfx-group@3.1.0
  - @labre/affine-gfx-link@3.1.0
  - @labre/affine-gfx-mindmap@3.1.0
  - @labre/affine-gfx-note@3.1.0
  - @labre/affine-gfx-pointer@3.1.0
  - @labre/affine-gfx-shape@3.1.0
  - @labre/affine-gfx-template@3.1.0
  - @labre/affine-gfx-text@3.1.0
  - @labre/affine-gfx-uml@3.1.0
  - @labre/affine-gfx-wardley@3.1.0
  - @labre/affine-inline-comment@3.1.0
  - @labre/affine-inline-footnote@3.1.0
  - @labre/affine-inline-latex@3.1.0
  - @labre/affine-inline-link@3.1.0
  - @labre/affine-inline-mention@3.1.0
  - @labre/affine-inline-preset@3.1.0
  - @labre/affine-inline-reference@3.1.0
  - @labre/affine-rich-text@3.1.0
  - @labre/affine-widget-drag-handle@3.1.0
  - @labre/affine-widget-edgeless-auto-connect@3.1.0
  - @labre/affine-widget-edgeless-dragging-area@3.1.0
  - @labre/affine-widget-edgeless-selected-rect@3.1.0
  - @labre/affine-widget-edgeless-zoom-toolbar@3.1.0
  - @labre/affine-widget-frame-title@3.1.0
  - @labre/affine-widget-keyboard-toolbar@3.1.0
  - @labre/affine-widget-linked-doc@3.1.0
  - @labre/affine-widget-note-slicer@3.1.0
  - @labre/affine-widget-page-dragging-area@3.1.0
  - @labre/affine-widget-remote-selection@3.1.0
  - @labre/affine-widget-scroll-anchoring@3.1.0
  - @labre/affine-widget-slash-menu@3.1.0
  - @labre/affine-widget-thread-marks@3.1.0
  - @labre/affine-widget-toolbar@3.1.0
  - @labre/affine-widget-viewport-overlay@3.1.0
  - @labre/affine-ext-loader@3.1.0
  - @labre/affine-gfx-turbo-renderer@3.1.0
  - @labre/affine-model@3.1.0
  - @labre/global@3.1.0
  - @labre/std@3.1.0
  - @labre/store@3.1.0
  - @labre/sync@3.1.0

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

- ee98d7e: No script of an html attachment runs without a reader's gesture, Interact or full
  screen. `labre-html-frame` gains `scripts`, off by default and never on for a
  thumbnail, and answers the host's page with `{ html, scripts }`: a host's frame must
  run scripts only on an explicit `scripts: true`. A `srcdoc` is `sandbox=""` until the
  gesture. The html block asks for no scripts, so a stored block that draws itself with
  a script stays empty.

  An html file now opens on its embed view, in a page and on the canvas. "Interact" turns
  on every embed view of the document, a press outside all of them turns them off. An
  embed view scrolls when it can; on the canvas its width and height change on their own
  and it opens around its centre; in a page its height has a handle, stored in `xywh`. New
  key: `com.labre.attachment.html.resize` (ADR 0048).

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

- Updated dependencies [42a03f0]
- Updated dependencies [0d3dac4]
- Updated dependencies [aa5db0e]
- Updated dependencies [0610ec1]
- Updated dependencies [1a6e1d4]
- Updated dependencies [260fcd6]
- Updated dependencies [ee98d7e]
- Updated dependencies [56c1183]
- Updated dependencies [3dd3c9f]
  - @labre/affine-block-attachment@3.0.0
  - @labre/affine-shared@3.0.0
  - @labre/affine-block-paragraph@3.0.0
  - @labre/global@3.0.0
  - @labre/affine-inline-preset@3.0.0
  - @labre/affine-block-embed@3.0.0
  - @labre/affine-components@3.0.0
  - @labre/affine-block-bookmark@3.0.0
  - @labre/affine-block-image@3.0.0
  - @labre/affine-block-root@3.0.0
  - @labre/affine-gfx-mindmap@3.0.0
  - @labre/affine-gfx-note@3.0.0
  - @labre/affine-widget-keyboard-toolbar@3.0.0
  - @labre/affine-block-callout@3.0.0
  - @labre/affine-block-code@3.0.0
  - @labre/affine-block-divider@3.0.0
  - @labre/affine-block-edgeless-text@3.0.0
  - @labre/affine-block-embed-doc@3.0.0
  - @labre/affine-block-frame@3.0.0
  - @labre/affine-block-latex@3.0.0
  - @labre/affine-block-list@3.0.0
  - @labre/affine-block-note@3.0.0
  - @labre/affine-block-surface@3.0.0
  - @labre/affine-block-surface-ref@3.0.0
  - @labre/affine-block-table@3.0.0
  - @labre/affine-database-block@3.0.0
  - @labre/affine-database-editor@3.0.0
  - @labre/affine-database-engine@3.0.0
  - @labre/affine-database-view-block@3.0.0
  - @labre/affine-foundation@3.0.0
  - @labre/affine-fragment-adapter-panel@3.0.0
  - @labre/affine-fragment-doc-title@3.0.0
  - @labre/affine-fragment-frame-panel@3.0.0
  - @labre/affine-fragment-outline@3.0.0
  - @labre/affine-gfx-bpmn@3.0.0
  - @labre/affine-gfx-brush@3.0.0
  - @labre/affine-gfx-c4@3.0.0
  - @labre/affine-gfx-connector@3.0.0
  - @labre/affine-gfx-cynefin-estuarine@3.0.0
  - @labre/affine-gfx-ddd-aggregate@3.0.0
  - @labre/affine-gfx-ddd-context-map@3.0.0
  - @labre/affine-gfx-ddd-core-domain@3.0.0
  - @labre/affine-gfx-ddd-event-storming@3.0.0
  - @labre/affine-gfx-ddd-shared@3.0.0
  - @labre/affine-gfx-edgy@3.0.0
  - @labre/affine-gfx-group@3.0.0
  - @labre/affine-gfx-link@3.0.0
  - @labre/affine-gfx-pointer@3.0.0
  - @labre/affine-gfx-shape@3.0.0
  - @labre/affine-gfx-template@3.0.0
  - @labre/affine-gfx-text@3.0.0
  - @labre/affine-gfx-uml@3.0.0
  - @labre/affine-gfx-wardley@3.0.0
  - @labre/affine-inline-comment@3.0.0
  - @labre/affine-inline-footnote@3.0.0
  - @labre/affine-inline-latex@3.0.0
  - @labre/affine-inline-link@3.0.0
  - @labre/affine-inline-mention@3.0.0
  - @labre/affine-inline-reference@3.0.0
  - @labre/affine-rich-text@3.0.0
  - @labre/affine-widget-drag-handle@3.0.0
  - @labre/affine-widget-edgeless-auto-connect@3.0.0
  - @labre/affine-widget-edgeless-dragging-area@3.0.0
  - @labre/affine-widget-edgeless-selected-rect@3.0.0
  - @labre/affine-widget-edgeless-toolbar@3.0.0
  - @labre/affine-widget-edgeless-zoom-toolbar@3.0.0
  - @labre/affine-widget-frame-title@3.0.0
  - @labre/affine-widget-linked-doc@3.0.0
  - @labre/affine-widget-note-slicer@3.0.0
  - @labre/affine-widget-page-dragging-area@3.0.0
  - @labre/affine-widget-remote-selection@3.0.0
  - @labre/affine-widget-scroll-anchoring@3.0.0
  - @labre/affine-widget-slash-menu@3.0.0
  - @labre/affine-widget-thread-marks@3.0.0
  - @labre/affine-widget-toolbar@3.0.0
  - @labre/affine-widget-viewport-overlay@3.0.0
  - @labre/affine-ext-loader@3.0.0
  - @labre/affine-gfx-turbo-renderer@3.0.0
  - @labre/affine-model@3.0.0
  - @labre/std@3.0.0
  - @labre/store@3.0.0
  - @labre/sync@3.0.0

## 2.5.0

### Minor Changes

- 0233199: A host may answer a view's source with `{ unavailable: 'loading' }` while the database it belongs to is not loaded yet. The view keeps its title and view bar and draws a spinner in place of its body, never "Connect a source" (labre recette of 2.4.1: a view of another database offered "Connect a source" until that database loaded, and a click there re-points the view away for good). A build that does not know the reason still reads it as no source.

### Patch Changes

- @labre/affine-block-attachment@2.5.0
- @labre/affine-block-bookmark@2.5.0
- @labre/affine-block-callout@2.5.0
- @labre/affine-block-code@2.5.0
- @labre/affine-block-divider@2.5.0
- @labre/affine-block-edgeless-text@2.5.0
- @labre/affine-block-embed@2.5.0
- @labre/affine-block-embed-doc@2.5.0
- @labre/affine-block-frame@2.5.0
- @labre/affine-block-image@2.5.0
- @labre/affine-block-latex@2.5.0
- @labre/affine-block-list@2.5.0
- @labre/affine-block-note@2.5.0
- @labre/affine-block-paragraph@2.5.0
- @labre/affine-block-root@2.5.0
- @labre/affine-block-surface@2.5.0
- @labre/affine-block-surface-ref@2.5.0
- @labre/affine-block-table@2.5.0
- @labre/affine-components@2.5.0
- @labre/affine-database-block@2.5.0
- @labre/affine-database-editor@2.5.0
- @labre/affine-database-engine@2.5.0
- @labre/affine-database-view-block@2.5.0
- @labre/affine-ext-loader@2.5.0
- @labre/affine-foundation@2.5.0
- @labre/affine-fragment-adapter-panel@2.5.0
- @labre/affine-fragment-doc-title@2.5.0
- @labre/affine-fragment-frame-panel@2.5.0
- @labre/affine-fragment-outline@2.5.0
- @labre/affine-gfx-bpmn@2.5.0
- @labre/affine-gfx-brush@2.5.0
- @labre/affine-gfx-c4@2.5.0
- @labre/affine-gfx-connector@2.5.0
- @labre/affine-gfx-cynefin-estuarine@2.5.0
- @labre/affine-gfx-ddd-aggregate@2.5.0
- @labre/affine-gfx-ddd-context-map@2.5.0
- @labre/affine-gfx-ddd-core-domain@2.5.0
- @labre/affine-gfx-ddd-event-storming@2.5.0
- @labre/affine-gfx-ddd-shared@2.5.0
- @labre/affine-gfx-edgy@2.5.0
- @labre/affine-gfx-group@2.5.0
- @labre/affine-gfx-link@2.5.0
- @labre/affine-gfx-mindmap@2.5.0
- @labre/affine-gfx-note@2.5.0
- @labre/affine-gfx-pointer@2.5.0
- @labre/affine-gfx-shape@2.5.0
- @labre/affine-gfx-template@2.5.0
- @labre/affine-gfx-text@2.5.0
- @labre/affine-gfx-turbo-renderer@2.5.0
- @labre/affine-gfx-uml@2.5.0
- @labre/affine-gfx-wardley@2.5.0
- @labre/affine-inline-comment@2.5.0
- @labre/affine-inline-footnote@2.5.0
- @labre/affine-inline-latex@2.5.0
- @labre/affine-inline-link@2.5.0
- @labre/affine-inline-mention@2.5.0
- @labre/affine-inline-preset@2.5.0
- @labre/affine-inline-reference@2.5.0
- @labre/affine-model@2.5.0
- @labre/affine-rich-text@2.5.0
- @labre/affine-shared@2.5.0
- @labre/affine-widget-drag-handle@2.5.0
- @labre/affine-widget-edgeless-auto-connect@2.5.0
- @labre/affine-widget-edgeless-dragging-area@2.5.0
- @labre/affine-widget-edgeless-selected-rect@2.5.0
- @labre/affine-widget-edgeless-toolbar@2.5.0
- @labre/affine-widget-edgeless-zoom-toolbar@2.5.0
- @labre/affine-widget-frame-title@2.5.0
- @labre/affine-widget-keyboard-toolbar@2.5.0
- @labre/affine-widget-linked-doc@2.5.0
- @labre/affine-widget-note-slicer@2.5.0
- @labre/affine-widget-page-dragging-area@2.5.0
- @labre/affine-widget-remote-selection@2.5.0
- @labre/affine-widget-scroll-anchoring@2.5.0
- @labre/affine-widget-slash-menu@2.5.0
- @labre/affine-widget-thread-marks@2.5.0
- @labre/affine-widget-toolbar@2.5.0
- @labre/affine-widget-viewport-overlay@2.5.0
- @labre/global@2.5.0
- @labre/std@2.5.0
- @labre/store@2.5.0
- @labre/sync@2.5.0

## 2.4.1

### Patch Changes

- 6fd5c1e: A desktop menu and its sub-menus no longer open partly under the host's sidebar on a narrow window (labre recette of 2.4: the view settings' "Source" list, "+ view" and its sub-menu, 288px wide). They hung in the editor host, inside the database full page's `.affine-page-viewport`, which scrolls, masks its gutters and contains its editor: the menu was cut at the viewport's left edge, where the sidebar begins, and a menu past its right edge widened the scroller, which the search field's focus then scrolled, sliding the database under the sidebar. A popup is now placed against the window (`position: fixed`, floating-ui `strategy: 'fixed'`, exported as `POPUP_STRATEGY`), the database full page names itself the root its popups hang from, outside its viewport (`POPUP_ROOT_ATTR`, `data-popup-root`, read first by `getDefaultModalRoot`), and a popup hung outside an editor host gets the editor's `std` from its modal, as the phone's sheet does. A popup is also attached before its first placement, which measured a detached, zero-size element.
  - @labre/affine-block-attachment@2.4.1
  - @labre/affine-block-bookmark@2.4.1
  - @labre/affine-block-callout@2.4.1
  - @labre/affine-block-code@2.4.1
  - @labre/affine-block-divider@2.4.1
  - @labre/affine-block-edgeless-text@2.4.1
  - @labre/affine-block-embed@2.4.1
  - @labre/affine-block-embed-doc@2.4.1
  - @labre/affine-block-frame@2.4.1
  - @labre/affine-block-image@2.4.1
  - @labre/affine-block-latex@2.4.1
  - @labre/affine-block-list@2.4.1
  - @labre/affine-block-note@2.4.1
  - @labre/affine-block-paragraph@2.4.1
  - @labre/affine-block-root@2.4.1
  - @labre/affine-block-surface@2.4.1
  - @labre/affine-block-surface-ref@2.4.1
  - @labre/affine-block-table@2.4.1
  - @labre/affine-components@2.4.1
  - @labre/affine-database-block@2.4.1
  - @labre/affine-database-editor@2.4.1
  - @labre/affine-database-engine@2.4.1
  - @labre/affine-database-view-block@2.4.1
  - @labre/affine-ext-loader@2.4.1
  - @labre/affine-foundation@2.4.1
  - @labre/affine-fragment-adapter-panel@2.4.1
  - @labre/affine-fragment-doc-title@2.4.1
  - @labre/affine-fragment-frame-panel@2.4.1
  - @labre/affine-fragment-outline@2.4.1
  - @labre/affine-gfx-bpmn@2.4.1
  - @labre/affine-gfx-brush@2.4.1
  - @labre/affine-gfx-c4@2.4.1
  - @labre/affine-gfx-connector@2.4.1
  - @labre/affine-gfx-cynefin-estuarine@2.4.1
  - @labre/affine-gfx-ddd-aggregate@2.4.1
  - @labre/affine-gfx-ddd-context-map@2.4.1
  - @labre/affine-gfx-ddd-core-domain@2.4.1
  - @labre/affine-gfx-ddd-event-storming@2.4.1
  - @labre/affine-gfx-ddd-shared@2.4.1
  - @labre/affine-gfx-edgy@2.4.1
  - @labre/affine-gfx-group@2.4.1
  - @labre/affine-gfx-link@2.4.1
  - @labre/affine-gfx-mindmap@2.4.1
  - @labre/affine-gfx-note@2.4.1
  - @labre/affine-gfx-pointer@2.4.1
  - @labre/affine-gfx-shape@2.4.1
  - @labre/affine-gfx-template@2.4.1
  - @labre/affine-gfx-text@2.4.1
  - @labre/affine-gfx-turbo-renderer@2.4.1
  - @labre/affine-gfx-uml@2.4.1
  - @labre/affine-gfx-wardley@2.4.1
  - @labre/affine-inline-comment@2.4.1
  - @labre/affine-inline-footnote@2.4.1
  - @labre/affine-inline-latex@2.4.1
  - @labre/affine-inline-link@2.4.1
  - @labre/affine-inline-mention@2.4.1
  - @labre/affine-inline-preset@2.4.1
  - @labre/affine-inline-reference@2.4.1
  - @labre/affine-model@2.4.1
  - @labre/affine-rich-text@2.4.1
  - @labre/affine-shared@2.4.1
  - @labre/affine-widget-drag-handle@2.4.1
  - @labre/affine-widget-edgeless-auto-connect@2.4.1
  - @labre/affine-widget-edgeless-dragging-area@2.4.1
  - @labre/affine-widget-edgeless-selected-rect@2.4.1
  - @labre/affine-widget-edgeless-toolbar@2.4.1
  - @labre/affine-widget-edgeless-zoom-toolbar@2.4.1
  - @labre/affine-widget-frame-title@2.4.1
  - @labre/affine-widget-keyboard-toolbar@2.4.1
  - @labre/affine-widget-linked-doc@2.4.1
  - @labre/affine-widget-note-slicer@2.4.1
  - @labre/affine-widget-page-dragging-area@2.4.1
  - @labre/affine-widget-remote-selection@2.4.1
  - @labre/affine-widget-scroll-anchoring@2.4.1
  - @labre/affine-widget-slash-menu@2.4.1
  - @labre/affine-widget-thread-marks@2.4.1
  - @labre/affine-widget-toolbar@2.4.1
  - @labre/affine-widget-viewport-overlay@2.4.1
  - @labre/global@2.4.1
  - @labre/std@2.4.1
  - @labre/store@2.4.1
  - @labre/sync@2.4.1

## 2.4.0

### Minor Changes

- aa557c0: A database view may read a source of another database (ADR 0035 amendment of 2026-10-30, red zone: stored format). A view stores `databaseId` only when its source is not in its block's database; every stored view reads as before. Hosts opt in with `DataSourcePickerService.crossDatabaseViews: true`: the view settings' "Source" and "+ view" then list every database's sources (this one's first, then the others by name, labelled with their database), and the resolver receives the database as its second argument (`ResolveHostedSource = (sourceId, databaseId?)`, a one-argument resolver keeps working). A resolver may answer `{ unavailable: 'unshared' | 'trashed' }`: the view draws "Database not shared" (`com.labre.database.source-unshared`, `.hint`) or "Source in the trash" (`com.labre.database.source-trashed`, `.hint`), never "Connect a source". `sourcePolicy`, `deleteView`, `importView`, view templates and the properties panel's request (new optional `databaseId`) name the view's database. "Connect a source" on one view no longer moves the block's other views under the opt-in. The disabled "Create source" line of a refused name loses its "+". `com.labre.database.source-search.placeholder` and `.create` join the core-database bundle's translation manifest.

### Patch Changes

- @labre/affine-block-attachment@2.4.0
- @labre/affine-block-bookmark@2.4.0
- @labre/affine-block-callout@2.4.0
- @labre/affine-block-code@2.4.0
- @labre/affine-block-divider@2.4.0
- @labre/affine-block-edgeless-text@2.4.0
- @labre/affine-block-embed@2.4.0
- @labre/affine-block-embed-doc@2.4.0
- @labre/affine-block-frame@2.4.0
- @labre/affine-block-image@2.4.0
- @labre/affine-block-latex@2.4.0
- @labre/affine-block-list@2.4.0
- @labre/affine-block-note@2.4.0
- @labre/affine-block-paragraph@2.4.0
- @labre/affine-block-root@2.4.0
- @labre/affine-block-surface@2.4.0
- @labre/affine-block-surface-ref@2.4.0
- @labre/affine-block-table@2.4.0
- @labre/affine-components@2.4.0
- @labre/affine-database-block@2.4.0
- @labre/affine-database-editor@2.4.0
- @labre/affine-database-engine@2.4.0
- @labre/affine-database-view-block@2.4.0
- @labre/affine-ext-loader@2.4.0
- @labre/affine-foundation@2.4.0
- @labre/affine-fragment-adapter-panel@2.4.0
- @labre/affine-fragment-doc-title@2.4.0
- @labre/affine-fragment-frame-panel@2.4.0
- @labre/affine-fragment-outline@2.4.0
- @labre/affine-gfx-bpmn@2.4.0
- @labre/affine-gfx-brush@2.4.0
- @labre/affine-gfx-c4@2.4.0
- @labre/affine-gfx-connector@2.4.0
- @labre/affine-gfx-cynefin-estuarine@2.4.0
- @labre/affine-gfx-ddd-aggregate@2.4.0
- @labre/affine-gfx-ddd-context-map@2.4.0
- @labre/affine-gfx-ddd-core-domain@2.4.0
- @labre/affine-gfx-ddd-event-storming@2.4.0
- @labre/affine-gfx-ddd-shared@2.4.0
- @labre/affine-gfx-edgy@2.4.0
- @labre/affine-gfx-group@2.4.0
- @labre/affine-gfx-link@2.4.0
- @labre/affine-gfx-mindmap@2.4.0
- @labre/affine-gfx-note@2.4.0
- @labre/affine-gfx-pointer@2.4.0
- @labre/affine-gfx-shape@2.4.0
- @labre/affine-gfx-template@2.4.0
- @labre/affine-gfx-text@2.4.0
- @labre/affine-gfx-turbo-renderer@2.4.0
- @labre/affine-gfx-uml@2.4.0
- @labre/affine-gfx-wardley@2.4.0
- @labre/affine-inline-comment@2.4.0
- @labre/affine-inline-footnote@2.4.0
- @labre/affine-inline-latex@2.4.0
- @labre/affine-inline-link@2.4.0
- @labre/affine-inline-mention@2.4.0
- @labre/affine-inline-preset@2.4.0
- @labre/affine-inline-reference@2.4.0
- @labre/affine-model@2.4.0
- @labre/affine-rich-text@2.4.0
- @labre/affine-shared@2.4.0
- @labre/affine-widget-drag-handle@2.4.0
- @labre/affine-widget-edgeless-auto-connect@2.4.0
- @labre/affine-widget-edgeless-dragging-area@2.4.0
- @labre/affine-widget-edgeless-selected-rect@2.4.0
- @labre/affine-widget-edgeless-toolbar@2.4.0
- @labre/affine-widget-edgeless-zoom-toolbar@2.4.0
- @labre/affine-widget-frame-title@2.4.0
- @labre/affine-widget-keyboard-toolbar@2.4.0
- @labre/affine-widget-linked-doc@2.4.0
- @labre/affine-widget-note-slicer@2.4.0
- @labre/affine-widget-page-dragging-area@2.4.0
- @labre/affine-widget-remote-selection@2.4.0
- @labre/affine-widget-scroll-anchoring@2.4.0
- @labre/affine-widget-slash-menu@2.4.0
- @labre/affine-widget-thread-marks@2.4.0
- @labre/affine-widget-toolbar@2.4.0
- @labre/affine-widget-viewport-overlay@2.4.0
- @labre/global@2.4.0
- @labre/std@2.4.0
- @labre/store@2.4.0
- @labre/sync@2.4.0

## 2.3.3

### Patch Changes

- ae162f9: "+ view" follows the host's list of sources while it is open: a host that fills its `DataSourcePickerService.list()` after the first call (labre does) now sees its sources appear in the open menu, as the view settings' "Source" list already did, instead of only from the second opening. The list or presets shape is still decided at the opening.
  - @labre/affine-block-attachment@2.3.3
  - @labre/affine-block-bookmark@2.3.3
  - @labre/affine-block-callout@2.3.3
  - @labre/affine-block-code@2.3.3
  - @labre/affine-block-divider@2.3.3
  - @labre/affine-block-edgeless-text@2.3.3
  - @labre/affine-block-embed@2.3.3
  - @labre/affine-block-embed-doc@2.3.3
  - @labre/affine-block-frame@2.3.3
  - @labre/affine-block-image@2.3.3
  - @labre/affine-block-latex@2.3.3
  - @labre/affine-block-list@2.3.3
  - @labre/affine-block-note@2.3.3
  - @labre/affine-block-paragraph@2.3.3
  - @labre/affine-block-root@2.3.3
  - @labre/affine-block-surface@2.3.3
  - @labre/affine-block-surface-ref@2.3.3
  - @labre/affine-block-table@2.3.3
  - @labre/affine-components@2.3.3
  - @labre/affine-database-block@2.3.3
  - @labre/affine-database-editor@2.3.3
  - @labre/affine-database-engine@2.3.3
  - @labre/affine-database-view-block@2.3.3
  - @labre/affine-ext-loader@2.3.3
  - @labre/affine-foundation@2.3.3
  - @labre/affine-fragment-adapter-panel@2.3.3
  - @labre/affine-fragment-doc-title@2.3.3
  - @labre/affine-fragment-frame-panel@2.3.3
  - @labre/affine-fragment-outline@2.3.3
  - @labre/affine-gfx-bpmn@2.3.3
  - @labre/affine-gfx-brush@2.3.3
  - @labre/affine-gfx-c4@2.3.3
  - @labre/affine-gfx-connector@2.3.3
  - @labre/affine-gfx-cynefin-estuarine@2.3.3
  - @labre/affine-gfx-ddd-aggregate@2.3.3
  - @labre/affine-gfx-ddd-context-map@2.3.3
  - @labre/affine-gfx-ddd-core-domain@2.3.3
  - @labre/affine-gfx-ddd-event-storming@2.3.3
  - @labre/affine-gfx-ddd-shared@2.3.3
  - @labre/affine-gfx-edgy@2.3.3
  - @labre/affine-gfx-group@2.3.3
  - @labre/affine-gfx-link@2.3.3
  - @labre/affine-gfx-mindmap@2.3.3
  - @labre/affine-gfx-note@2.3.3
  - @labre/affine-gfx-pointer@2.3.3
  - @labre/affine-gfx-shape@2.3.3
  - @labre/affine-gfx-template@2.3.3
  - @labre/affine-gfx-text@2.3.3
  - @labre/affine-gfx-turbo-renderer@2.3.3
  - @labre/affine-gfx-uml@2.3.3
  - @labre/affine-gfx-wardley@2.3.3
  - @labre/affine-inline-comment@2.3.3
  - @labre/affine-inline-footnote@2.3.3
  - @labre/affine-inline-latex@2.3.3
  - @labre/affine-inline-link@2.3.3
  - @labre/affine-inline-mention@2.3.3
  - @labre/affine-inline-preset@2.3.3
  - @labre/affine-inline-reference@2.3.3
  - @labre/affine-model@2.3.3
  - @labre/affine-rich-text@2.3.3
  - @labre/affine-shared@2.3.3
  - @labre/affine-widget-drag-handle@2.3.3
  - @labre/affine-widget-edgeless-auto-connect@2.3.3
  - @labre/affine-widget-edgeless-dragging-area@2.3.3
  - @labre/affine-widget-edgeless-selected-rect@2.3.3
  - @labre/affine-widget-edgeless-toolbar@2.3.3
  - @labre/affine-widget-edgeless-zoom-toolbar@2.3.3
  - @labre/affine-widget-frame-title@2.3.3
  - @labre/affine-widget-keyboard-toolbar@2.3.3
  - @labre/affine-widget-linked-doc@2.3.3
  - @labre/affine-widget-note-slicer@2.3.3
  - @labre/affine-widget-page-dragging-area@2.3.3
  - @labre/affine-widget-remote-selection@2.3.3
  - @labre/affine-widget-scroll-anchoring@2.3.3
  - @labre/affine-widget-slash-menu@2.3.3
  - @labre/affine-widget-thread-marks@2.3.3
  - @labre/affine-widget-toolbar@2.3.3
  - @labre/affine-widget-viewport-overlay@2.3.3
  - @labre/global@2.3.3
  - @labre/std@2.3.3
  - @labre/store@2.3.3
  - @labre/sync@2.3.3

## 2.3.2

### Patch Changes

- 42db539: "+ view" lists the same sources as a view's settings › "Source": the host picker's sources of this database, in its order and under its titles, including one no view reads yet (its schema not loaded, it used to be dropped until a view read it), then any source a view reads that the picker does not list. The exact match that hides "Create source" compares against exactly those titles. Without the picker, the views' sources only, as before. The bundle-internal `AddViewSourcePicker.extraSourceIds` becomes `sources`.
  - @labre/affine-block-attachment@2.3.2
  - @labre/affine-block-bookmark@2.3.2
  - @labre/affine-block-callout@2.3.2
  - @labre/affine-block-code@2.3.2
  - @labre/affine-block-divider@2.3.2
  - @labre/affine-block-edgeless-text@2.3.2
  - @labre/affine-block-embed@2.3.2
  - @labre/affine-block-embed-doc@2.3.2
  - @labre/affine-block-frame@2.3.2
  - @labre/affine-block-image@2.3.2
  - @labre/affine-block-latex@2.3.2
  - @labre/affine-block-list@2.3.2
  - @labre/affine-block-note@2.3.2
  - @labre/affine-block-paragraph@2.3.2
  - @labre/affine-block-root@2.3.2
  - @labre/affine-block-surface@2.3.2
  - @labre/affine-block-surface-ref@2.3.2
  - @labre/affine-block-table@2.3.2
  - @labre/affine-components@2.3.2
  - @labre/affine-database-block@2.3.2
  - @labre/affine-database-editor@2.3.2
  - @labre/affine-database-engine@2.3.2
  - @labre/affine-database-view-block@2.3.2
  - @labre/affine-ext-loader@2.3.2
  - @labre/affine-foundation@2.3.2
  - @labre/affine-fragment-adapter-panel@2.3.2
  - @labre/affine-fragment-doc-title@2.3.2
  - @labre/affine-fragment-frame-panel@2.3.2
  - @labre/affine-fragment-outline@2.3.2
  - @labre/affine-gfx-bpmn@2.3.2
  - @labre/affine-gfx-brush@2.3.2
  - @labre/affine-gfx-c4@2.3.2
  - @labre/affine-gfx-connector@2.3.2
  - @labre/affine-gfx-cynefin-estuarine@2.3.2
  - @labre/affine-gfx-ddd-aggregate@2.3.2
  - @labre/affine-gfx-ddd-context-map@2.3.2
  - @labre/affine-gfx-ddd-core-domain@2.3.2
  - @labre/affine-gfx-ddd-event-storming@2.3.2
  - @labre/affine-gfx-ddd-shared@2.3.2
  - @labre/affine-gfx-edgy@2.3.2
  - @labre/affine-gfx-group@2.3.2
  - @labre/affine-gfx-link@2.3.2
  - @labre/affine-gfx-mindmap@2.3.2
  - @labre/affine-gfx-note@2.3.2
  - @labre/affine-gfx-pointer@2.3.2
  - @labre/affine-gfx-shape@2.3.2
  - @labre/affine-gfx-template@2.3.2
  - @labre/affine-gfx-text@2.3.2
  - @labre/affine-gfx-turbo-renderer@2.3.2
  - @labre/affine-gfx-uml@2.3.2
  - @labre/affine-gfx-wardley@2.3.2
  - @labre/affine-inline-comment@2.3.2
  - @labre/affine-inline-footnote@2.3.2
  - @labre/affine-inline-latex@2.3.2
  - @labre/affine-inline-link@2.3.2
  - @labre/affine-inline-mention@2.3.2
  - @labre/affine-inline-preset@2.3.2
  - @labre/affine-inline-reference@2.3.2
  - @labre/affine-model@2.3.2
  - @labre/affine-rich-text@2.3.2
  - @labre/affine-shared@2.3.2
  - @labre/affine-widget-drag-handle@2.3.2
  - @labre/affine-widget-edgeless-auto-connect@2.3.2
  - @labre/affine-widget-edgeless-dragging-area@2.3.2
  - @labre/affine-widget-edgeless-selected-rect@2.3.2
  - @labre/affine-widget-edgeless-toolbar@2.3.2
  - @labre/affine-widget-edgeless-zoom-toolbar@2.3.2
  - @labre/affine-widget-frame-title@2.3.2
  - @labre/affine-widget-keyboard-toolbar@2.3.2
  - @labre/affine-widget-linked-doc@2.3.2
  - @labre/affine-widget-note-slicer@2.3.2
  - @labre/affine-widget-page-dragging-area@2.3.2
  - @labre/affine-widget-remote-selection@2.3.2
  - @labre/affine-widget-scroll-anchoring@2.3.2
  - @labre/affine-widget-slash-menu@2.3.2
  - @labre/affine-widget-thread-marks@2.3.2
  - @labre/affine-widget-toolbar@2.3.2
  - @labre/affine-widget-viewport-overlay@2.3.2
  - @labre/global@2.3.2
  - @labre/std@2.3.2
  - @labre/store@2.3.2
  - @labre/sync@2.3.2

## 2.3.1

### Patch Changes

- cf6d2d8: In a menu's search field, Enter with nothing highlighted now takes the one item the filter left, or, when it left none, the item marked `enter-default` ("Create source “typed”" in the lists of sources); several left, Enter does nothing. A menu whose search field shows from the start is at least 288px wide, so a placeholder such as « Rechercher ou créer une source » is not cut.
  - @labre/affine-block-attachment@2.3.1
  - @labre/affine-block-bookmark@2.3.1
  - @labre/affine-block-callout@2.3.1
  - @labre/affine-block-code@2.3.1
  - @labre/affine-block-divider@2.3.1
  - @labre/affine-block-edgeless-text@2.3.1
  - @labre/affine-block-embed@2.3.1
  - @labre/affine-block-embed-doc@2.3.1
  - @labre/affine-block-frame@2.3.1
  - @labre/affine-block-image@2.3.1
  - @labre/affine-block-latex@2.3.1
  - @labre/affine-block-list@2.3.1
  - @labre/affine-block-note@2.3.1
  - @labre/affine-block-paragraph@2.3.1
  - @labre/affine-block-root@2.3.1
  - @labre/affine-block-surface@2.3.1
  - @labre/affine-block-surface-ref@2.3.1
  - @labre/affine-block-table@2.3.1
  - @labre/affine-components@2.3.1
  - @labre/affine-database-block@2.3.1
  - @labre/affine-database-editor@2.3.1
  - @labre/affine-database-engine@2.3.1
  - @labre/affine-database-view-block@2.3.1
  - @labre/affine-ext-loader@2.3.1
  - @labre/affine-foundation@2.3.1
  - @labre/affine-fragment-adapter-panel@2.3.1
  - @labre/affine-fragment-doc-title@2.3.1
  - @labre/affine-fragment-frame-panel@2.3.1
  - @labre/affine-fragment-outline@2.3.1
  - @labre/affine-gfx-bpmn@2.3.1
  - @labre/affine-gfx-brush@2.3.1
  - @labre/affine-gfx-c4@2.3.1
  - @labre/affine-gfx-connector@2.3.1
  - @labre/affine-gfx-cynefin-estuarine@2.3.1
  - @labre/affine-gfx-ddd-aggregate@2.3.1
  - @labre/affine-gfx-ddd-context-map@2.3.1
  - @labre/affine-gfx-ddd-core-domain@2.3.1
  - @labre/affine-gfx-ddd-event-storming@2.3.1
  - @labre/affine-gfx-ddd-shared@2.3.1
  - @labre/affine-gfx-edgy@2.3.1
  - @labre/affine-gfx-group@2.3.1
  - @labre/affine-gfx-link@2.3.1
  - @labre/affine-gfx-mindmap@2.3.1
  - @labre/affine-gfx-note@2.3.1
  - @labre/affine-gfx-pointer@2.3.1
  - @labre/affine-gfx-shape@2.3.1
  - @labre/affine-gfx-template@2.3.1
  - @labre/affine-gfx-text@2.3.1
  - @labre/affine-gfx-turbo-renderer@2.3.1
  - @labre/affine-gfx-uml@2.3.1
  - @labre/affine-gfx-wardley@2.3.1
  - @labre/affine-inline-comment@2.3.1
  - @labre/affine-inline-footnote@2.3.1
  - @labre/affine-inline-latex@2.3.1
  - @labre/affine-inline-link@2.3.1
  - @labre/affine-inline-mention@2.3.1
  - @labre/affine-inline-preset@2.3.1
  - @labre/affine-inline-reference@2.3.1
  - @labre/affine-model@2.3.1
  - @labre/affine-rich-text@2.3.1
  - @labre/affine-shared@2.3.1
  - @labre/affine-widget-drag-handle@2.3.1
  - @labre/affine-widget-edgeless-auto-connect@2.3.1
  - @labre/affine-widget-edgeless-dragging-area@2.3.1
  - @labre/affine-widget-edgeless-selected-rect@2.3.1
  - @labre/affine-widget-edgeless-toolbar@2.3.1
  - @labre/affine-widget-edgeless-zoom-toolbar@2.3.1
  - @labre/affine-widget-frame-title@2.3.1
  - @labre/affine-widget-keyboard-toolbar@2.3.1
  - @labre/affine-widget-linked-doc@2.3.1
  - @labre/affine-widget-note-slicer@2.3.1
  - @labre/affine-widget-page-dragging-area@2.3.1
  - @labre/affine-widget-remote-selection@2.3.1
  - @labre/affine-widget-scroll-anchoring@2.3.1
  - @labre/affine-widget-slash-menu@2.3.1
  - @labre/affine-widget-thread-marks@2.3.1
  - @labre/affine-widget-toolbar@2.3.1
  - @labre/affine-widget-viewport-overlay@2.3.1
  - @labre/global@2.3.1
  - @labre/std@2.3.1
  - @labre/store@2.3.1
  - @labre/sync@2.3.1

## 2.3.0

### Minor Changes

- 5ff9d94: One source list for a view's settings › "Source" and "+ view" (ADR 0035 amendment of 2026-10-30). Both show their search field from the start ("Search or create a source"), the sources of this database, and "Create source “typed”" for a typed name no listed source bears (disabled with the host's verdict when `sourceName.check` refuses it; created as typed without `sourceName`). The view settings' list checks the view's current source and drops "New source"; "+ view" drops "On an existing source" and "With a new source" (each source is a sub-menu of the presets, "Import a view from another database" under a divider). Data-view's `AddViewMenu` gains an optional `searchPlaceholder(context)`. Wordings: `com.labre.database.source-search.placeholder` changes, `com.labre.database.add-view.{existing-source,new-source}` are removed.

### Patch Changes

- @labre/affine-block-attachment@2.3.0
- @labre/affine-block-bookmark@2.3.0
- @labre/affine-block-callout@2.3.0
- @labre/affine-block-code@2.3.0
- @labre/affine-block-divider@2.3.0
- @labre/affine-block-edgeless-text@2.3.0
- @labre/affine-block-embed@2.3.0
- @labre/affine-block-embed-doc@2.3.0
- @labre/affine-block-frame@2.3.0
- @labre/affine-block-image@2.3.0
- @labre/affine-block-latex@2.3.0
- @labre/affine-block-list@2.3.0
- @labre/affine-block-note@2.3.0
- @labre/affine-block-paragraph@2.3.0
- @labre/affine-block-root@2.3.0
- @labre/affine-block-surface@2.3.0
- @labre/affine-block-surface-ref@2.3.0
- @labre/affine-block-table@2.3.0
- @labre/affine-components@2.3.0
- @labre/affine-database-block@2.3.0
- @labre/affine-database-editor@2.3.0
- @labre/affine-database-engine@2.3.0
- @labre/affine-database-view-block@2.3.0
- @labre/affine-ext-loader@2.3.0
- @labre/affine-foundation@2.3.0
- @labre/affine-fragment-adapter-panel@2.3.0
- @labre/affine-fragment-doc-title@2.3.0
- @labre/affine-fragment-frame-panel@2.3.0
- @labre/affine-fragment-outline@2.3.0
- @labre/affine-gfx-bpmn@2.3.0
- @labre/affine-gfx-brush@2.3.0
- @labre/affine-gfx-c4@2.3.0
- @labre/affine-gfx-connector@2.3.0
- @labre/affine-gfx-cynefin-estuarine@2.3.0
- @labre/affine-gfx-ddd-aggregate@2.3.0
- @labre/affine-gfx-ddd-context-map@2.3.0
- @labre/affine-gfx-ddd-core-domain@2.3.0
- @labre/affine-gfx-ddd-event-storming@2.3.0
- @labre/affine-gfx-ddd-shared@2.3.0
- @labre/affine-gfx-edgy@2.3.0
- @labre/affine-gfx-group@2.3.0
- @labre/affine-gfx-link@2.3.0
- @labre/affine-gfx-mindmap@2.3.0
- @labre/affine-gfx-note@2.3.0
- @labre/affine-gfx-pointer@2.3.0
- @labre/affine-gfx-shape@2.3.0
- @labre/affine-gfx-template@2.3.0
- @labre/affine-gfx-text@2.3.0
- @labre/affine-gfx-turbo-renderer@2.3.0
- @labre/affine-gfx-uml@2.3.0
- @labre/affine-gfx-wardley@2.3.0
- @labre/affine-inline-comment@2.3.0
- @labre/affine-inline-footnote@2.3.0
- @labre/affine-inline-latex@2.3.0
- @labre/affine-inline-link@2.3.0
- @labre/affine-inline-mention@2.3.0
- @labre/affine-inline-preset@2.3.0
- @labre/affine-inline-reference@2.3.0
- @labre/affine-model@2.3.0
- @labre/affine-rich-text@2.3.0
- @labre/affine-shared@2.3.0
- @labre/affine-widget-drag-handle@2.3.0
- @labre/affine-widget-edgeless-auto-connect@2.3.0
- @labre/affine-widget-edgeless-dragging-area@2.3.0
- @labre/affine-widget-edgeless-selected-rect@2.3.0
- @labre/affine-widget-edgeless-toolbar@2.3.0
- @labre/affine-widget-edgeless-zoom-toolbar@2.3.0
- @labre/affine-widget-frame-title@2.3.0
- @labre/affine-widget-keyboard-toolbar@2.3.0
- @labre/affine-widget-linked-doc@2.3.0
- @labre/affine-widget-note-slicer@2.3.0
- @labre/affine-widget-page-dragging-area@2.3.0
- @labre/affine-widget-remote-selection@2.3.0
- @labre/affine-widget-scroll-anchoring@2.3.0
- @labre/affine-widget-slash-menu@2.3.0
- @labre/affine-widget-thread-marks@2.3.0
- @labre/affine-widget-toolbar@2.3.0
- @labre/affine-widget-viewport-overlay@2.3.0
- @labre/global@2.3.0
- @labre/std@2.3.0
- @labre/store@2.3.0
- @labre/sync@2.3.0

## 2.2.1

### Patch Changes

- 8314ad2: The search of a list of sources explains a refused name: when the host's `sourceName.check` refuses the typed name (a source of another database bears it), the last entry stays, disabled, worded with the verdict (`com.labre.database.source-name.taken`) instead of disappearing behind "No results". The menus' search now folds accents as well as case ("SOURCÉ" finds "Source"), for the filter and for the exact match that hides "Create source".
  - @labre/affine-block-attachment@2.2.1
  - @labre/affine-block-bookmark@2.2.1
  - @labre/affine-block-callout@2.2.1
  - @labre/affine-block-code@2.2.1
  - @labre/affine-block-divider@2.2.1
  - @labre/affine-block-edgeless-text@2.2.1
  - @labre/affine-block-embed@2.2.1
  - @labre/affine-block-embed-doc@2.2.1
  - @labre/affine-block-frame@2.2.1
  - @labre/affine-block-image@2.2.1
  - @labre/affine-block-latex@2.2.1
  - @labre/affine-block-list@2.2.1
  - @labre/affine-block-note@2.2.1
  - @labre/affine-block-paragraph@2.2.1
  - @labre/affine-block-root@2.2.1
  - @labre/affine-block-surface@2.2.1
  - @labre/affine-block-surface-ref@2.2.1
  - @labre/affine-block-table@2.2.1
  - @labre/affine-components@2.2.1
  - @labre/affine-database-block@2.2.1
  - @labre/affine-database-editor@2.2.1
  - @labre/affine-database-engine@2.2.1
  - @labre/affine-database-view-block@2.2.1
  - @labre/affine-ext-loader@2.2.1
  - @labre/affine-foundation@2.2.1
  - @labre/affine-fragment-adapter-panel@2.2.1
  - @labre/affine-fragment-doc-title@2.2.1
  - @labre/affine-fragment-frame-panel@2.2.1
  - @labre/affine-fragment-outline@2.2.1
  - @labre/affine-gfx-bpmn@2.2.1
  - @labre/affine-gfx-brush@2.2.1
  - @labre/affine-gfx-c4@2.2.1
  - @labre/affine-gfx-connector@2.2.1
  - @labre/affine-gfx-cynefin-estuarine@2.2.1
  - @labre/affine-gfx-ddd-aggregate@2.2.1
  - @labre/affine-gfx-ddd-context-map@2.2.1
  - @labre/affine-gfx-ddd-core-domain@2.2.1
  - @labre/affine-gfx-ddd-event-storming@2.2.1
  - @labre/affine-gfx-ddd-shared@2.2.1
  - @labre/affine-gfx-edgy@2.2.1
  - @labre/affine-gfx-group@2.2.1
  - @labre/affine-gfx-link@2.2.1
  - @labre/affine-gfx-mindmap@2.2.1
  - @labre/affine-gfx-note@2.2.1
  - @labre/affine-gfx-pointer@2.2.1
  - @labre/affine-gfx-shape@2.2.1
  - @labre/affine-gfx-template@2.2.1
  - @labre/affine-gfx-text@2.2.1
  - @labre/affine-gfx-turbo-renderer@2.2.1
  - @labre/affine-gfx-uml@2.2.1
  - @labre/affine-gfx-wardley@2.2.1
  - @labre/affine-inline-comment@2.2.1
  - @labre/affine-inline-footnote@2.2.1
  - @labre/affine-inline-latex@2.2.1
  - @labre/affine-inline-link@2.2.1
  - @labre/affine-inline-mention@2.2.1
  - @labre/affine-inline-preset@2.2.1
  - @labre/affine-inline-reference@2.2.1
  - @labre/affine-model@2.2.1
  - @labre/affine-rich-text@2.2.1
  - @labre/affine-shared@2.2.1
  - @labre/affine-widget-drag-handle@2.2.1
  - @labre/affine-widget-edgeless-auto-connect@2.2.1
  - @labre/affine-widget-edgeless-dragging-area@2.2.1
  - @labre/affine-widget-edgeless-selected-rect@2.2.1
  - @labre/affine-widget-edgeless-toolbar@2.2.1
  - @labre/affine-widget-edgeless-zoom-toolbar@2.2.1
  - @labre/affine-widget-frame-title@2.2.1
  - @labre/affine-widget-keyboard-toolbar@2.2.1
  - @labre/affine-widget-linked-doc@2.2.1
  - @labre/affine-widget-note-slicer@2.2.1
  - @labre/affine-widget-page-dragging-area@2.2.1
  - @labre/affine-widget-remote-selection@2.2.1
  - @labre/affine-widget-scroll-anchoring@2.2.1
  - @labre/affine-widget-slash-menu@2.2.1
  - @labre/affine-widget-thread-marks@2.2.1
  - @labre/affine-widget-toolbar@2.2.1
  - @labre/affine-widget-viewport-overlay@2.2.1
  - @labre/global@2.2.1
  - @labre/std@2.2.1
  - @labre/store@2.2.1
  - @labre/sync@2.2.1

## 2.2.0

### Minor Changes

- 0e7ef94: Lists of sources are searchable: every menu that lists sources shows its search field from the start, and where it creates sources, a name typed there that no listed source bears and the host's `sourceName.check` accepts is offered as "Create source “name”", which creates it at once. New wordings `com.labre.database.source-search.{placeholder,create}`. No seam change (ADR 0035 amendment of 2026-10-30).

### Patch Changes

- @labre/affine-block-attachment@2.2.0
- @labre/affine-block-bookmark@2.2.0
- @labre/affine-block-callout@2.2.0
- @labre/affine-block-code@2.2.0
- @labre/affine-block-divider@2.2.0
- @labre/affine-block-edgeless-text@2.2.0
- @labre/affine-block-embed@2.2.0
- @labre/affine-block-embed-doc@2.2.0
- @labre/affine-block-frame@2.2.0
- @labre/affine-block-image@2.2.0
- @labre/affine-block-latex@2.2.0
- @labre/affine-block-list@2.2.0
- @labre/affine-block-note@2.2.0
- @labre/affine-block-paragraph@2.2.0
- @labre/affine-block-root@2.2.0
- @labre/affine-block-surface@2.2.0
- @labre/affine-block-surface-ref@2.2.0
- @labre/affine-block-table@2.2.0
- @labre/affine-components@2.2.0
- @labre/affine-database-block@2.2.0
- @labre/affine-database-editor@2.2.0
- @labre/affine-database-engine@2.2.0
- @labre/affine-database-view-block@2.2.0
- @labre/affine-ext-loader@2.2.0
- @labre/affine-foundation@2.2.0
- @labre/affine-fragment-adapter-panel@2.2.0
- @labre/affine-fragment-doc-title@2.2.0
- @labre/affine-fragment-frame-panel@2.2.0
- @labre/affine-fragment-outline@2.2.0
- @labre/affine-gfx-bpmn@2.2.0
- @labre/affine-gfx-brush@2.2.0
- @labre/affine-gfx-c4@2.2.0
- @labre/affine-gfx-connector@2.2.0
- @labre/affine-gfx-cynefin-estuarine@2.2.0
- @labre/affine-gfx-ddd-aggregate@2.2.0
- @labre/affine-gfx-ddd-context-map@2.2.0
- @labre/affine-gfx-ddd-core-domain@2.2.0
- @labre/affine-gfx-ddd-event-storming@2.2.0
- @labre/affine-gfx-ddd-shared@2.2.0
- @labre/affine-gfx-edgy@2.2.0
- @labre/affine-gfx-group@2.2.0
- @labre/affine-gfx-link@2.2.0
- @labre/affine-gfx-mindmap@2.2.0
- @labre/affine-gfx-note@2.2.0
- @labre/affine-gfx-pointer@2.2.0
- @labre/affine-gfx-shape@2.2.0
- @labre/affine-gfx-template@2.2.0
- @labre/affine-gfx-text@2.2.0
- @labre/affine-gfx-turbo-renderer@2.2.0
- @labre/affine-gfx-uml@2.2.0
- @labre/affine-gfx-wardley@2.2.0
- @labre/affine-inline-comment@2.2.0
- @labre/affine-inline-footnote@2.2.0
- @labre/affine-inline-latex@2.2.0
- @labre/affine-inline-link@2.2.0
- @labre/affine-inline-mention@2.2.0
- @labre/affine-inline-preset@2.2.0
- @labre/affine-inline-reference@2.2.0
- @labre/affine-model@2.2.0
- @labre/affine-rich-text@2.2.0
- @labre/affine-shared@2.2.0
- @labre/affine-widget-drag-handle@2.2.0
- @labre/affine-widget-edgeless-auto-connect@2.2.0
- @labre/affine-widget-edgeless-dragging-area@2.2.0
- @labre/affine-widget-edgeless-selected-rect@2.2.0
- @labre/affine-widget-edgeless-toolbar@2.2.0
- @labre/affine-widget-edgeless-zoom-toolbar@2.2.0
- @labre/affine-widget-frame-title@2.2.0
- @labre/affine-widget-keyboard-toolbar@2.2.0
- @labre/affine-widget-linked-doc@2.2.0
- @labre/affine-widget-note-slicer@2.2.0
- @labre/affine-widget-page-dragging-area@2.2.0
- @labre/affine-widget-remote-selection@2.2.0
- @labre/affine-widget-scroll-anchoring@2.2.0
- @labre/affine-widget-slash-menu@2.2.0
- @labre/affine-widget-thread-marks@2.2.0
- @labre/affine-widget-toolbar@2.2.0
- @labre/affine-widget-viewport-overlay@2.2.0
- @labre/global@2.2.0
- @labre/std@2.2.0
- @labre/store@2.2.0
- @labre/sync@2.2.0

## 2.1.3

### Patch Changes

- 73acb86: The library draws in the border box without asking the host for a global reset: `editor-host` and everything inside it, and every `affine-menu`, set `box-sizing: border-box`. A host without a global `* { box-sizing: border-box }` (labre) now gets the playground's layout; a host with one sees no change. The contract is in `docs/integrate/02-mount.md` « The box model ».
- 1c29364: A wide table block scrolls within the text column, as an inline database now does: it no longer bleeds its scroller into the page's gutters (its distance to the editor's edge, minus 72px); only its 10px of row handles hang into the gutter. `VirtualPaddingController` is deprecated, no block uses it any more.
  - @labre/affine-block-attachment@2.1.3
  - @labre/affine-block-bookmark@2.1.3
  - @labre/affine-block-callout@2.1.3
  - @labre/affine-block-code@2.1.3
  - @labre/affine-block-divider@2.1.3
  - @labre/affine-block-edgeless-text@2.1.3
  - @labre/affine-block-embed@2.1.3
  - @labre/affine-block-embed-doc@2.1.3
  - @labre/affine-block-frame@2.1.3
  - @labre/affine-block-image@2.1.3
  - @labre/affine-block-latex@2.1.3
  - @labre/affine-block-list@2.1.3
  - @labre/affine-block-note@2.1.3
  - @labre/affine-block-paragraph@2.1.3
  - @labre/affine-block-root@2.1.3
  - @labre/affine-block-surface@2.1.3
  - @labre/affine-block-surface-ref@2.1.3
  - @labre/affine-block-table@2.1.3
  - @labre/affine-components@2.1.3
  - @labre/affine-database-block@2.1.3
  - @labre/affine-database-editor@2.1.3
  - @labre/affine-database-engine@2.1.3
  - @labre/affine-database-view-block@2.1.3
  - @labre/affine-ext-loader@2.1.3
  - @labre/affine-foundation@2.1.3
  - @labre/affine-fragment-adapter-panel@2.1.3
  - @labre/affine-fragment-doc-title@2.1.3
  - @labre/affine-fragment-frame-panel@2.1.3
  - @labre/affine-fragment-outline@2.1.3
  - @labre/affine-gfx-bpmn@2.1.3
  - @labre/affine-gfx-brush@2.1.3
  - @labre/affine-gfx-c4@2.1.3
  - @labre/affine-gfx-connector@2.1.3
  - @labre/affine-gfx-cynefin-estuarine@2.1.3
  - @labre/affine-gfx-ddd-aggregate@2.1.3
  - @labre/affine-gfx-ddd-context-map@2.1.3
  - @labre/affine-gfx-ddd-core-domain@2.1.3
  - @labre/affine-gfx-ddd-event-storming@2.1.3
  - @labre/affine-gfx-ddd-shared@2.1.3
  - @labre/affine-gfx-edgy@2.1.3
  - @labre/affine-gfx-group@2.1.3
  - @labre/affine-gfx-link@2.1.3
  - @labre/affine-gfx-mindmap@2.1.3
  - @labre/affine-gfx-note@2.1.3
  - @labre/affine-gfx-pointer@2.1.3
  - @labre/affine-gfx-shape@2.1.3
  - @labre/affine-gfx-template@2.1.3
  - @labre/affine-gfx-text@2.1.3
  - @labre/affine-gfx-turbo-renderer@2.1.3
  - @labre/affine-gfx-uml@2.1.3
  - @labre/affine-gfx-wardley@2.1.3
  - @labre/affine-inline-comment@2.1.3
  - @labre/affine-inline-footnote@2.1.3
  - @labre/affine-inline-latex@2.1.3
  - @labre/affine-inline-link@2.1.3
  - @labre/affine-inline-mention@2.1.3
  - @labre/affine-inline-preset@2.1.3
  - @labre/affine-inline-reference@2.1.3
  - @labre/affine-model@2.1.3
  - @labre/affine-rich-text@2.1.3
  - @labre/affine-shared@2.1.3
  - @labre/affine-widget-drag-handle@2.1.3
  - @labre/affine-widget-edgeless-auto-connect@2.1.3
  - @labre/affine-widget-edgeless-dragging-area@2.1.3
  - @labre/affine-widget-edgeless-selected-rect@2.1.3
  - @labre/affine-widget-edgeless-toolbar@2.1.3
  - @labre/affine-widget-edgeless-zoom-toolbar@2.1.3
  - @labre/affine-widget-frame-title@2.1.3
  - @labre/affine-widget-keyboard-toolbar@2.1.3
  - @labre/affine-widget-linked-doc@2.1.3
  - @labre/affine-widget-note-slicer@2.1.3
  - @labre/affine-widget-page-dragging-area@2.1.3
  - @labre/affine-widget-remote-selection@2.1.3
  - @labre/affine-widget-scroll-anchoring@2.1.3
  - @labre/affine-widget-slash-menu@2.1.3
  - @labre/affine-widget-thread-marks@2.1.3
  - @labre/affine-widget-toolbar@2.1.3
  - @labre/affine-widget-viewport-overlay@2.1.3
  - @labre/global@2.1.3
  - @labre/std@2.1.3
  - @labre/store@2.1.3
  - @labre/sync@2.1.3

## 2.1.2

### Patch Changes

- 0353275: An inline table or board scrolls within the text column. The block no longer bleeds its scroller into the page's gutters (its distance to the editor's edge, minus 72px), so a wide inline view shows a horizontal scrollbar as wide as the column the person writes in, not across the whole editor. A database's full page is unchanged (its bleed was already 0).
- cef8f32: A menu's text field (a view's name, a new source's name) and its type-ahead field stay inside the menu in a host without a global `box-sizing: border-box` reset: the field declares its own box and shrinks with its row, where it ran a few pixels past the menu's right edge.
  - @labre/affine-block-attachment@2.1.2
  - @labre/affine-block-bookmark@2.1.2
  - @labre/affine-block-callout@2.1.2
  - @labre/affine-block-code@2.1.2
  - @labre/affine-block-divider@2.1.2
  - @labre/affine-block-edgeless-text@2.1.2
  - @labre/affine-block-embed@2.1.2
  - @labre/affine-block-embed-doc@2.1.2
  - @labre/affine-block-frame@2.1.2
  - @labre/affine-block-image@2.1.2
  - @labre/affine-block-latex@2.1.2
  - @labre/affine-block-list@2.1.2
  - @labre/affine-block-note@2.1.2
  - @labre/affine-block-paragraph@2.1.2
  - @labre/affine-block-root@2.1.2
  - @labre/affine-block-surface@2.1.2
  - @labre/affine-block-surface-ref@2.1.2
  - @labre/affine-block-table@2.1.2
  - @labre/affine-components@2.1.2
  - @labre/affine-database-block@2.1.2
  - @labre/affine-database-editor@2.1.2
  - @labre/affine-database-engine@2.1.2
  - @labre/affine-database-view-block@2.1.2
  - @labre/affine-ext-loader@2.1.2
  - @labre/affine-foundation@2.1.2
  - @labre/affine-fragment-adapter-panel@2.1.2
  - @labre/affine-fragment-doc-title@2.1.2
  - @labre/affine-fragment-frame-panel@2.1.2
  - @labre/affine-fragment-outline@2.1.2
  - @labre/affine-gfx-bpmn@2.1.2
  - @labre/affine-gfx-brush@2.1.2
  - @labre/affine-gfx-c4@2.1.2
  - @labre/affine-gfx-connector@2.1.2
  - @labre/affine-gfx-cynefin-estuarine@2.1.2
  - @labre/affine-gfx-ddd-aggregate@2.1.2
  - @labre/affine-gfx-ddd-context-map@2.1.2
  - @labre/affine-gfx-ddd-core-domain@2.1.2
  - @labre/affine-gfx-ddd-event-storming@2.1.2
  - @labre/affine-gfx-ddd-shared@2.1.2
  - @labre/affine-gfx-edgy@2.1.2
  - @labre/affine-gfx-group@2.1.2
  - @labre/affine-gfx-link@2.1.2
  - @labre/affine-gfx-mindmap@2.1.2
  - @labre/affine-gfx-note@2.1.2
  - @labre/affine-gfx-pointer@2.1.2
  - @labre/affine-gfx-shape@2.1.2
  - @labre/affine-gfx-template@2.1.2
  - @labre/affine-gfx-text@2.1.2
  - @labre/affine-gfx-turbo-renderer@2.1.2
  - @labre/affine-gfx-uml@2.1.2
  - @labre/affine-gfx-wardley@2.1.2
  - @labre/affine-inline-comment@2.1.2
  - @labre/affine-inline-footnote@2.1.2
  - @labre/affine-inline-latex@2.1.2
  - @labre/affine-inline-link@2.1.2
  - @labre/affine-inline-mention@2.1.2
  - @labre/affine-inline-preset@2.1.2
  - @labre/affine-inline-reference@2.1.2
  - @labre/affine-model@2.1.2
  - @labre/affine-rich-text@2.1.2
  - @labre/affine-shared@2.1.2
  - @labre/affine-widget-drag-handle@2.1.2
  - @labre/affine-widget-edgeless-auto-connect@2.1.2
  - @labre/affine-widget-edgeless-dragging-area@2.1.2
  - @labre/affine-widget-edgeless-selected-rect@2.1.2
  - @labre/affine-widget-edgeless-toolbar@2.1.2
  - @labre/affine-widget-edgeless-zoom-toolbar@2.1.2
  - @labre/affine-widget-frame-title@2.1.2
  - @labre/affine-widget-keyboard-toolbar@2.1.2
  - @labre/affine-widget-linked-doc@2.1.2
  - @labre/affine-widget-note-slicer@2.1.2
  - @labre/affine-widget-page-dragging-area@2.1.2
  - @labre/affine-widget-remote-selection@2.1.2
  - @labre/affine-widget-scroll-anchoring@2.1.2
  - @labre/affine-widget-slash-menu@2.1.2
  - @labre/affine-widget-thread-marks@2.1.2
  - @labre/affine-widget-toolbar@2.1.2
  - @labre/affine-widget-viewport-overlay@2.1.2
  - @labre/global@2.1.2
  - @labre/std@2.1.2
  - @labre/store@2.1.2
  - @labre/sync@2.1.2

## 2.1.1

### Patch Changes

- 6dcb602: A full-page database long enough to scroll down no longer shows a horizontal scrollbar. Its widths (the heading, the root's inset, the sticky view bar) read `100cqw` of the page's scroller, which in Chrome counts the vertical scrollbar, so the page overflowed sideways by that scrollbar's width; they now read the editor host, a child of the scroller, and the heading is `100%` wide.
  - @labre/affine-block-attachment@2.1.1
  - @labre/affine-block-bookmark@2.1.1
  - @labre/affine-block-callout@2.1.1
  - @labre/affine-block-code@2.1.1
  - @labre/affine-block-divider@2.1.1
  - @labre/affine-block-edgeless-text@2.1.1
  - @labre/affine-block-embed@2.1.1
  - @labre/affine-block-embed-doc@2.1.1
  - @labre/affine-block-frame@2.1.1
  - @labre/affine-block-image@2.1.1
  - @labre/affine-block-latex@2.1.1
  - @labre/affine-block-list@2.1.1
  - @labre/affine-block-note@2.1.1
  - @labre/affine-block-paragraph@2.1.1
  - @labre/affine-block-root@2.1.1
  - @labre/affine-block-surface@2.1.1
  - @labre/affine-block-surface-ref@2.1.1
  - @labre/affine-block-table@2.1.1
  - @labre/affine-components@2.1.1
  - @labre/affine-database-block@2.1.1
  - @labre/affine-database-editor@2.1.1
  - @labre/affine-database-engine@2.1.1
  - @labre/affine-database-view-block@2.1.1
  - @labre/affine-ext-loader@2.1.1
  - @labre/affine-foundation@2.1.1
  - @labre/affine-fragment-adapter-panel@2.1.1
  - @labre/affine-fragment-doc-title@2.1.1
  - @labre/affine-fragment-frame-panel@2.1.1
  - @labre/affine-fragment-outline@2.1.1
  - @labre/affine-gfx-bpmn@2.1.1
  - @labre/affine-gfx-brush@2.1.1
  - @labre/affine-gfx-c4@2.1.1
  - @labre/affine-gfx-connector@2.1.1
  - @labre/affine-gfx-cynefin-estuarine@2.1.1
  - @labre/affine-gfx-ddd-aggregate@2.1.1
  - @labre/affine-gfx-ddd-context-map@2.1.1
  - @labre/affine-gfx-ddd-core-domain@2.1.1
  - @labre/affine-gfx-ddd-event-storming@2.1.1
  - @labre/affine-gfx-ddd-shared@2.1.1
  - @labre/affine-gfx-edgy@2.1.1
  - @labre/affine-gfx-group@2.1.1
  - @labre/affine-gfx-link@2.1.1
  - @labre/affine-gfx-mindmap@2.1.1
  - @labre/affine-gfx-note@2.1.1
  - @labre/affine-gfx-pointer@2.1.1
  - @labre/affine-gfx-shape@2.1.1
  - @labre/affine-gfx-template@2.1.1
  - @labre/affine-gfx-text@2.1.1
  - @labre/affine-gfx-turbo-renderer@2.1.1
  - @labre/affine-gfx-uml@2.1.1
  - @labre/affine-gfx-wardley@2.1.1
  - @labre/affine-inline-comment@2.1.1
  - @labre/affine-inline-footnote@2.1.1
  - @labre/affine-inline-latex@2.1.1
  - @labre/affine-inline-link@2.1.1
  - @labre/affine-inline-mention@2.1.1
  - @labre/affine-inline-preset@2.1.1
  - @labre/affine-inline-reference@2.1.1
  - @labre/affine-model@2.1.1
  - @labre/affine-rich-text@2.1.1
  - @labre/affine-shared@2.1.1
  - @labre/affine-widget-drag-handle@2.1.1
  - @labre/affine-widget-edgeless-auto-connect@2.1.1
  - @labre/affine-widget-edgeless-dragging-area@2.1.1
  - @labre/affine-widget-edgeless-selected-rect@2.1.1
  - @labre/affine-widget-edgeless-toolbar@2.1.1
  - @labre/affine-widget-edgeless-zoom-toolbar@2.1.1
  - @labre/affine-widget-frame-title@2.1.1
  - @labre/affine-widget-keyboard-toolbar@2.1.1
  - @labre/affine-widget-linked-doc@2.1.1
  - @labre/affine-widget-note-slicer@2.1.1
  - @labre/affine-widget-page-dragging-area@2.1.1
  - @labre/affine-widget-remote-selection@2.1.1
  - @labre/affine-widget-scroll-anchoring@2.1.1
  - @labre/affine-widget-slash-menu@2.1.1
  - @labre/affine-widget-thread-marks@2.1.1
  - @labre/affine-widget-toolbar@2.1.1
  - @labre/affine-widget-viewport-overlay@2.1.1
  - @labre/global@2.1.1
  - @labre/std@2.1.1
  - @labre/store@2.1.1
  - @labre/sync@2.1.1

## 2.1.0

### Minor Changes

- 4c16dfb: A host may name a new source where it is created. With the data-source picker's new optional `sourceName` (`{ suggest, check }`), "New source", "New database", "With a new source" and "New empty source" open a naming step in the same menu cascade (the field on your suggestion, your verdict under it, "Create source") and pass the trimmed name to `createSource(databaseId, sourceName)` / `createDatabase(sourceName)`. Without it nothing changes. The context menu's input gains an optional `onEnter` that may keep the menu open. New wordings `com.labre.database.source-name.{placeholder,ok,taken,empty,create}`.

### Patch Changes

- @labre/affine-block-attachment@2.1.0
- @labre/affine-block-bookmark@2.1.0
- @labre/affine-block-callout@2.1.0
- @labre/affine-block-code@2.1.0
- @labre/affine-block-divider@2.1.0
- @labre/affine-block-edgeless-text@2.1.0
- @labre/affine-block-embed@2.1.0
- @labre/affine-block-embed-doc@2.1.0
- @labre/affine-block-frame@2.1.0
- @labre/affine-block-image@2.1.0
- @labre/affine-block-latex@2.1.0
- @labre/affine-block-list@2.1.0
- @labre/affine-block-note@2.1.0
- @labre/affine-block-paragraph@2.1.0
- @labre/affine-block-root@2.1.0
- @labre/affine-block-surface@2.1.0
- @labre/affine-block-surface-ref@2.1.0
- @labre/affine-block-table@2.1.0
- @labre/affine-components@2.1.0
- @labre/affine-database-block@2.1.0
- @labre/affine-database-editor@2.1.0
- @labre/affine-database-engine@2.1.0
- @labre/affine-database-view-block@2.1.0
- @labre/affine-ext-loader@2.1.0
- @labre/affine-foundation@2.1.0
- @labre/affine-fragment-adapter-panel@2.1.0
- @labre/affine-fragment-doc-title@2.1.0
- @labre/affine-fragment-frame-panel@2.1.0
- @labre/affine-fragment-outline@2.1.0
- @labre/affine-gfx-bpmn@2.1.0
- @labre/affine-gfx-brush@2.1.0
- @labre/affine-gfx-c4@2.1.0
- @labre/affine-gfx-connector@2.1.0
- @labre/affine-gfx-cynefin-estuarine@2.1.0
- @labre/affine-gfx-ddd-aggregate@2.1.0
- @labre/affine-gfx-ddd-context-map@2.1.0
- @labre/affine-gfx-ddd-core-domain@2.1.0
- @labre/affine-gfx-ddd-event-storming@2.1.0
- @labre/affine-gfx-ddd-shared@2.1.0
- @labre/affine-gfx-edgy@2.1.0
- @labre/affine-gfx-group@2.1.0
- @labre/affine-gfx-link@2.1.0
- @labre/affine-gfx-mindmap@2.1.0
- @labre/affine-gfx-note@2.1.0
- @labre/affine-gfx-pointer@2.1.0
- @labre/affine-gfx-shape@2.1.0
- @labre/affine-gfx-template@2.1.0
- @labre/affine-gfx-text@2.1.0
- @labre/affine-gfx-turbo-renderer@2.1.0
- @labre/affine-gfx-uml@2.1.0
- @labre/affine-gfx-wardley@2.1.0
- @labre/affine-inline-comment@2.1.0
- @labre/affine-inline-footnote@2.1.0
- @labre/affine-inline-latex@2.1.0
- @labre/affine-inline-link@2.1.0
- @labre/affine-inline-mention@2.1.0
- @labre/affine-inline-preset@2.1.0
- @labre/affine-inline-reference@2.1.0
- @labre/affine-model@2.1.0
- @labre/affine-rich-text@2.1.0
- @labre/affine-shared@2.1.0
- @labre/affine-widget-drag-handle@2.1.0
- @labre/affine-widget-edgeless-auto-connect@2.1.0
- @labre/affine-widget-edgeless-dragging-area@2.1.0
- @labre/affine-widget-edgeless-selected-rect@2.1.0
- @labre/affine-widget-edgeless-toolbar@2.1.0
- @labre/affine-widget-edgeless-zoom-toolbar@2.1.0
- @labre/affine-widget-frame-title@2.1.0
- @labre/affine-widget-keyboard-toolbar@2.1.0
- @labre/affine-widget-linked-doc@2.1.0
- @labre/affine-widget-note-slicer@2.1.0
- @labre/affine-widget-page-dragging-area@2.1.0
- @labre/affine-widget-remote-selection@2.1.0
- @labre/affine-widget-scroll-anchoring@2.1.0
- @labre/affine-widget-slash-menu@2.1.0
- @labre/affine-widget-thread-marks@2.1.0
- @labre/affine-widget-toolbar@2.1.0
- @labre/affine-widget-viewport-overlay@2.1.0
- @labre/global@2.1.0
- @labre/std@2.1.0
- @labre/store@2.1.0
- @labre/sync@2.1.0

## 2.0.1

### Patch Changes

- ed92d98: The database's full page keeps its gutters. A page table narrower than the page no longer overflows by both paddings (every page showed a sideways scrollbar); on a phone the view bar sits on the title's and the rows' 24px edge instead of the host's wider gutter; a wide table scrolled sideways fades into the gutters instead of being cut at the page's edges.
  - @labre/affine-block-attachment@2.0.1
  - @labre/affine-block-bookmark@2.0.1
  - @labre/affine-block-callout@2.0.1
  - @labre/affine-block-code@2.0.1
  - @labre/affine-block-divider@2.0.1
  - @labre/affine-block-edgeless-text@2.0.1
  - @labre/affine-block-embed@2.0.1
  - @labre/affine-block-embed-doc@2.0.1
  - @labre/affine-block-frame@2.0.1
  - @labre/affine-block-image@2.0.1
  - @labre/affine-block-latex@2.0.1
  - @labre/affine-block-list@2.0.1
  - @labre/affine-block-note@2.0.1
  - @labre/affine-block-paragraph@2.0.1
  - @labre/affine-block-root@2.0.1
  - @labre/affine-block-surface@2.0.1
  - @labre/affine-block-surface-ref@2.0.1
  - @labre/affine-block-table@2.0.1
  - @labre/affine-components@2.0.1
  - @labre/affine-database-block@2.0.1
  - @labre/affine-database-editor@2.0.1
  - @labre/affine-database-engine@2.0.1
  - @labre/affine-database-view-block@2.0.1
  - @labre/affine-ext-loader@2.0.1
  - @labre/affine-foundation@2.0.1
  - @labre/affine-fragment-adapter-panel@2.0.1
  - @labre/affine-fragment-doc-title@2.0.1
  - @labre/affine-fragment-frame-panel@2.0.1
  - @labre/affine-fragment-outline@2.0.1
  - @labre/affine-gfx-bpmn@2.0.1
  - @labre/affine-gfx-brush@2.0.1
  - @labre/affine-gfx-c4@2.0.1
  - @labre/affine-gfx-connector@2.0.1
  - @labre/affine-gfx-cynefin-estuarine@2.0.1
  - @labre/affine-gfx-ddd-aggregate@2.0.1
  - @labre/affine-gfx-ddd-context-map@2.0.1
  - @labre/affine-gfx-ddd-core-domain@2.0.1
  - @labre/affine-gfx-ddd-event-storming@2.0.1
  - @labre/affine-gfx-ddd-shared@2.0.1
  - @labre/affine-gfx-edgy@2.0.1
  - @labre/affine-gfx-group@2.0.1
  - @labre/affine-gfx-link@2.0.1
  - @labre/affine-gfx-mindmap@2.0.1
  - @labre/affine-gfx-note@2.0.1
  - @labre/affine-gfx-pointer@2.0.1
  - @labre/affine-gfx-shape@2.0.1
  - @labre/affine-gfx-template@2.0.1
  - @labre/affine-gfx-text@2.0.1
  - @labre/affine-gfx-turbo-renderer@2.0.1
  - @labre/affine-gfx-uml@2.0.1
  - @labre/affine-gfx-wardley@2.0.1
  - @labre/affine-inline-comment@2.0.1
  - @labre/affine-inline-footnote@2.0.1
  - @labre/affine-inline-latex@2.0.1
  - @labre/affine-inline-link@2.0.1
  - @labre/affine-inline-mention@2.0.1
  - @labre/affine-inline-preset@2.0.1
  - @labre/affine-inline-reference@2.0.1
  - @labre/affine-model@2.0.1
  - @labre/affine-rich-text@2.0.1
  - @labre/affine-shared@2.0.1
  - @labre/affine-widget-drag-handle@2.0.1
  - @labre/affine-widget-edgeless-auto-connect@2.0.1
  - @labre/affine-widget-edgeless-dragging-area@2.0.1
  - @labre/affine-widget-edgeless-selected-rect@2.0.1
  - @labre/affine-widget-edgeless-toolbar@2.0.1
  - @labre/affine-widget-edgeless-zoom-toolbar@2.0.1
  - @labre/affine-widget-frame-title@2.0.1
  - @labre/affine-widget-keyboard-toolbar@2.0.1
  - @labre/affine-widget-linked-doc@2.0.1
  - @labre/affine-widget-note-slicer@2.0.1
  - @labre/affine-widget-page-dragging-area@2.0.1
  - @labre/affine-widget-remote-selection@2.0.1
  - @labre/affine-widget-scroll-anchoring@2.0.1
  - @labre/affine-widget-slash-menu@2.0.1
  - @labre/affine-widget-thread-marks@2.0.1
  - @labre/affine-widget-toolbar@2.0.1
  - @labre/affine-widget-viewport-overlay@2.0.1
  - @labre/global@2.0.1
  - @labre/std@2.0.1
  - @labre/store@2.0.1
  - @labre/sync@2.0.1

## 2.0.0

### Major Changes

- ba393cf: The calendar view is removed (ADR 0035, amendment of 2026-10-29; product owner decision). `view-presets/calendar` of `@labre/affine-database-engine` is deleted with everything it exported: `calendarViewMeta`, `calendarViewModel`, `CalendarSingleView`, `CalendarExternalSourceProvider`, the calendar layout helpers and the `affine-data-view-calendar` element, plus `viewPresets.calendarViewMeta`, the conversions out of calendar and the key `com.labre.data-view.view.default-name.calendar`. A host that imported one gets a compile error: drop the import. Stored documents are untouched: a stored `calendar` view now takes the unknown-view path, drawn as a table tagged "Shown as a table", its settings read-only, its stored data never rewritten, "Duplicate as table" as the way out. It never throws.
- ba393cf: Fix #572: the database chrome that was hard-coded in English now goes through the translation seam, about 130 new `com.labre.data-view.*` / `com.labre.database.*` keys with English fallbacks (listed by `yarn i18n:manifest`): the slash entries' descriptions (their names and captions reuse the view default names), filter operators and the filter and sort panels, grouping and date groups, the footer « Calculate » menu and its statistics, property type names (also the name a new property is given, written resolved), number formats, row, card and group menus, the record detail, toasts and placeholders. The database packages leave the literal ratchet's deferred surface, so a new hard-coded string there fails the build. English fixes: « Does not contain » (was « Does not contains » / « Does no contains »), « Insert left column » and « Move left » in the table header (the keys the phone header already used).

  Breaking for a host that declares its own data-view filter: `FilterConfig.shortString` takes a `Wording` first, `(wording, ...args)`. Widenings: optional `labelWording` on filters, `nameWording` on property configs, `groupWording` / `menuWording` / `displayWording` on statistics (and an optional `wording` in a statistic's `impl` info), `wording` options on `popNewPropertyMenu` and `selectGroupByProperty`, an optional `wording` argument to a literal's `getItems` and to `GroupByConfig.groupName`; `NumberCellFormat.labelWording` is required. New helpers `wordingFrom(element)`, `stdAround(element)`, `sayLabel` and `propertyTypeName` in the engine's wording utilities.

  Still English, by design or out of reach: the slash tooltips' illustrations, the Notion import adapter (headless), the fixed « Block Type » property and the « Column » seed of a native source's new property (no editor to ask), the date group month and day formats (date-fns patterns, not keys), and the checkbox value's « True » / « False » text form.

### Minor Changes

- ba393cf: "New" (the toolbar's `addRow`) adds the row and puts its title in editing in every view, as a table's "New record" footer does, instead of opening the row (product owner, recette P3-15): table (also the virtual table and the phone table), kanban (desktop and phone: the new card's title), gallery and list (the new card's or row's title, drawn editable while it edits). Nothing else is written. On a phone, a gallery or a list still opens the new row, since their values are edited in the row page there (P7). A host whose own tests expected the row page to open after "New" updates them.
- f0ba9b9: A host may lock a source's properties and its new rows. New optional `sourcePolicy(databaseId, sourceId)` on the data-source picker, answering a signal of `{ propertiesLocked, rowsLocked }` (new type `DataSourcePickerSourcePolicy`, `@labre/affine/shared/services`) for every view of a host database (a block with an `externalSourceId`) that reads that source; a flip of the signal reaches the open views. Properties locked: no "+" column, no "Insert left / right", no rename, type change, duplicate or delete in a property's menu (its name shown read-only with "The properties of this source are locked"), no "New property" in the properties list or the record detail; hiding, ordering, widths, filters, sorts, groups, colour rules and cell values stay. Rows locked: "New" drawn disabled with "New pages cannot be added to this source" and without its menu, no "+" in group headers, table footers, boards, galleries and lists, no "Insert before / after" on a card, no keyboard row; existing rows stay editable and deletable. Both are also refused by the view layer (`SingleView.rowAdd` answers `''`, `propertyAdd` `undefined`, and a property's `nameSet`, `typeSet`, `duplicate` and `delete` write nothing), read from the new `SingleView.propertiesLocked# @labre/affine
/ `rowsLocked# @labre/affine
  , `Property.nameCanSet` and `DataSource.propertiesLocked# @labre/affine
/ `rowsLocked# @labre/affine
  . Two new keys: `com.labre.data-view.source.properties-locked`, `com.labre.data-view.source.rows-locked`. A host without `sourcePolicy` sees no change.
- ba393cf: Enter (or ArrowDown) in the page title of a database's full page (`<doc-title .bodyBlockId>`) now hands the caret to a kanban, a gallery or a list too: the first card's or row's title (top of the first unfolded group with one) goes into editing, writing nothing. A table still selects its first cell. The kanban used to aim at the first group even when it was empty.

### Patch Changes

- ba393cf: Fix #571: picking an entry two menu levels down (the creation popover's « Link an existing source » → database → source) closes the whole menu chain, as a pick one level down always did; the popover no longer stays open over the page and the next click is no longer swallowed. A nested sub-menu opens on the side its parent opened on (right first) and flips only when it does not fit, so the third level draws beside the second instead of back over the first.
- ba393cf: A property's menu opened from a view's « Properties » list sits beside the list, on the side with more room, and stays inside the viewport: below the row it covered the list, and in a host's narrow sidebar (about 470px) it hid the rows it edits while its « Type » sub-menu hung half off screen. A sub-menu now opens on the side its menu was placed on and shifts back into the viewport. `popPropertyMenu` takes an optional fourth argument `{ beside: true }`.
- ba393cf: `remapView` and `viewTemplateData` (`@labre/affine-database-editor`) accept a store's live view: they copied their input with `structuredClone`, which throws a `DataCloneError` on a `Proxy`, so a host passing the block's reactive view data crashed (seen in labre on import). They now take a JSON copy, which holds every key a view stores.
- ba393cf: The database view bar left-aligns with the title and the rows, inline and on the full page: the first tab's icon sat 4px right of both (the tab's padding, now hung into the gutter). On the full page, a table wide enough for the page layout no longer starts left of the centred page heading: the root pads by the heading's centring inset (`--affine-database-page-inset`), which the sticky view bar reads too.
  - @labre/affine-block-attachment@2.0.0
  - @labre/affine-block-bookmark@2.0.0
  - @labre/affine-block-callout@2.0.0
  - @labre/affine-block-code@2.0.0
  - @labre/affine-block-divider@2.0.0
  - @labre/affine-block-edgeless-text@2.0.0
  - @labre/affine-block-embed@2.0.0
  - @labre/affine-block-embed-doc@2.0.0
  - @labre/affine-block-frame@2.0.0
  - @labre/affine-block-image@2.0.0
  - @labre/affine-block-latex@2.0.0
  - @labre/affine-block-list@2.0.0
  - @labre/affine-block-note@2.0.0
  - @labre/affine-block-paragraph@2.0.0
  - @labre/affine-block-root@2.0.0
  - @labre/affine-block-surface@2.0.0
  - @labre/affine-block-surface-ref@2.0.0
  - @labre/affine-block-table@2.0.0
  - @labre/affine-components@2.0.0
  - @labre/affine-database-block@2.0.0
  - @labre/affine-database-editor@2.0.0
  - @labre/affine-database-engine@2.0.0
  - @labre/affine-database-view-block@2.0.0
  - @labre/affine-ext-loader@2.0.0
  - @labre/affine-foundation@2.0.0
  - @labre/affine-fragment-adapter-panel@2.0.0
  - @labre/affine-fragment-doc-title@2.0.0
  - @labre/affine-fragment-frame-panel@2.0.0
  - @labre/affine-fragment-outline@2.0.0
  - @labre/affine-gfx-bpmn@2.0.0
  - @labre/affine-gfx-brush@2.0.0
  - @labre/affine-gfx-c4@2.0.0
  - @labre/affine-gfx-connector@2.0.0
  - @labre/affine-gfx-cynefin-estuarine@2.0.0
  - @labre/affine-gfx-ddd-aggregate@2.0.0
  - @labre/affine-gfx-ddd-context-map@2.0.0
  - @labre/affine-gfx-ddd-core-domain@2.0.0
  - @labre/affine-gfx-ddd-event-storming@2.0.0
  - @labre/affine-gfx-ddd-shared@2.0.0
  - @labre/affine-gfx-edgy@2.0.0
  - @labre/affine-gfx-group@2.0.0
  - @labre/affine-gfx-link@2.0.0
  - @labre/affine-gfx-mindmap@2.0.0
  - @labre/affine-gfx-note@2.0.0
  - @labre/affine-gfx-pointer@2.0.0
  - @labre/affine-gfx-shape@2.0.0
  - @labre/affine-gfx-template@2.0.0
  - @labre/affine-gfx-text@2.0.0
  - @labre/affine-gfx-turbo-renderer@2.0.0
  - @labre/affine-gfx-uml@2.0.0
  - @labre/affine-gfx-wardley@2.0.0
  - @labre/affine-inline-comment@2.0.0
  - @labre/affine-inline-footnote@2.0.0
  - @labre/affine-inline-latex@2.0.0
  - @labre/affine-inline-link@2.0.0
  - @labre/affine-inline-mention@2.0.0
  - @labre/affine-inline-preset@2.0.0
  - @labre/affine-inline-reference@2.0.0
  - @labre/affine-model@2.0.0
  - @labre/affine-rich-text@2.0.0
  - @labre/affine-shared@2.0.0
  - @labre/affine-widget-drag-handle@2.0.0
  - @labre/affine-widget-edgeless-auto-connect@2.0.0
  - @labre/affine-widget-edgeless-dragging-area@2.0.0
  - @labre/affine-widget-edgeless-selected-rect@2.0.0
  - @labre/affine-widget-edgeless-toolbar@2.0.0
  - @labre/affine-widget-edgeless-zoom-toolbar@2.0.0
  - @labre/affine-widget-frame-title@2.0.0
  - @labre/affine-widget-keyboard-toolbar@2.0.0
  - @labre/affine-widget-linked-doc@2.0.0
  - @labre/affine-widget-note-slicer@2.0.0
  - @labre/affine-widget-page-dragging-area@2.0.0
  - @labre/affine-widget-remote-selection@2.0.0
  - @labre/affine-widget-scroll-anchoring@2.0.0
  - @labre/affine-widget-slash-menu@2.0.0
  - @labre/affine-widget-thread-marks@2.0.0
  - @labre/affine-widget-toolbar@2.0.0
  - @labre/affine-widget-viewport-overlay@2.0.0
  - @labre/global@2.0.0
  - @labre/std@2.0.0
  - @labre/store@2.0.0
  - @labre/sync@2.0.0

## 1.1.0

### Minor Changes

- 989f4ba: New optional `requireSource` on the data-source picker (`DataSourcePickerExtension({ ..., requireSource: true })`). The source decides, never the row count: a database with no source and no row, or whose source the host no longer resolves, draws an empty view ("No source connected") with a "Connect a source" button that reopens the creation popover (connecting the block, or re-pointing the hosted view); a database with no source but native rows shows them read-only; a connected database with no row is an ordinary table. Closing the popover still writes nothing. With a host picker, the mobile keyboard toolbar's "Table view" / "Kanban view" now run the slash entries' gesture, and "Create Table" is hidden when a source is required. New: `sourceRequirement`, `reconnectDatabaseView`, `canConvertToDatabase`, `canCreateDatabase`, `createDatabaseByGesture`, `HostedDataSourceBase.locked# @labre/affine
, `DatabaseCreationRequest.viewId` (`@labre/affine/blocks/database`), a `testId`on context-menu sub-menu entries, and three keys,`com.labre.database.source-required`, `.hint`and`.read-only`; the button reuses `com.labre.database.creation.title`, whose declaration moves to core (`DATABASE_CREATION_TITLE`, same key). Test ids for a host's end-to-end suite: `database-creation-new-source`, `database-creation-link-existing-entry`, `database-source-required`, `database-source-required-connect`, `database-source-required-read-only`. A host without a picker sees no change; a host with a picker but without the option sees only the mobile toolbar change.
- cae7eb9: New optional `createDatabaseFrom({ title, properties, rows })` and `rowBodies` on the data-source picker (`DataSourcePickerExtension`). Under `requireSource`, "Create Table" on selected paragraphs and the new "Move into a database" button over native rows shown read-only hand their content to it (titles as rich-text deltas, values as stored, nested blocks as page bodies when `rowBodies` is set, else refused) and connect the block to the database it answers, in one undo step; nothing is written on a refusal, a rejection, a read-only document or content changed meanwhile. New: `turnBlocksIntoSource`, `moveDatabaseRowsIntoSource`, `moveDatabaseIntoSource`, `blocksContent`, `databaseContent`, `canTurnIntoSource` (`@labre/affine/blocks/database`), the `DataSourcePickerContent` and `DataSourcePickerRow` types, three keys (`com.labre.database.turn-into.move`, `.failed`, `.nested`) and the test id `database-source-required-move`. A host that does not set `requireSource` sees no change.
- dd92980: Two optional members on the data-source picker. `deleteView(request)`: deleting a view of a host database (a block with an `externalSourceId`, on a writable document) asks the host first; it removes the view with `request.remove()` (one undo step, `false` when it could not), or keeps it by not calling it. Never called for a deleted block, an undo, a redo or a remote change. `viewHistory(view, 'undo' | 'redo')` reports each local undo and redo of such a removal. New types `DataSourcePickerViewRef` and `DataSourcePickerViewDeletion` (`@labre/affine/shared/services`). A host that sets neither sees no change.

### Patch Changes

- @labre/affine-block-attachment@1.1.0
- @labre/affine-block-bookmark@1.1.0
- @labre/affine-block-callout@1.1.0
- @labre/affine-block-code@1.1.0
- @labre/affine-block-divider@1.1.0
- @labre/affine-block-edgeless-text@1.1.0
- @labre/affine-block-embed@1.1.0
- @labre/affine-block-embed-doc@1.1.0
- @labre/affine-block-frame@1.1.0
- @labre/affine-block-image@1.1.0
- @labre/affine-block-latex@1.1.0
- @labre/affine-block-list@1.1.0
- @labre/affine-block-note@1.1.0
- @labre/affine-block-paragraph@1.1.0
- @labre/affine-block-root@1.1.0
- @labre/affine-block-surface@1.1.0
- @labre/affine-block-surface-ref@1.1.0
- @labre/affine-block-table@1.1.0
- @labre/affine-components@1.1.0
- @labre/affine-database-block@1.1.0
- @labre/affine-database-editor@1.1.0
- @labre/affine-database-engine@1.1.0
- @labre/affine-database-view-block@1.1.0
- @labre/affine-ext-loader@1.1.0
- @labre/affine-foundation@1.1.0
- @labre/affine-fragment-adapter-panel@1.1.0
- @labre/affine-fragment-doc-title@1.1.0
- @labre/affine-fragment-frame-panel@1.1.0
- @labre/affine-fragment-outline@1.1.0
- @labre/affine-gfx-bpmn@1.1.0
- @labre/affine-gfx-brush@1.1.0
- @labre/affine-gfx-c4@1.1.0
- @labre/affine-gfx-connector@1.1.0
- @labre/affine-gfx-cynefin-estuarine@1.1.0
- @labre/affine-gfx-ddd-aggregate@1.1.0
- @labre/affine-gfx-ddd-context-map@1.1.0
- @labre/affine-gfx-ddd-core-domain@1.1.0
- @labre/affine-gfx-ddd-event-storming@1.1.0
- @labre/affine-gfx-ddd-shared@1.1.0
- @labre/affine-gfx-edgy@1.1.0
- @labre/affine-gfx-group@1.1.0
- @labre/affine-gfx-link@1.1.0
- @labre/affine-gfx-mindmap@1.1.0
- @labre/affine-gfx-note@1.1.0
- @labre/affine-gfx-pointer@1.1.0
- @labre/affine-gfx-shape@1.1.0
- @labre/affine-gfx-template@1.1.0
- @labre/affine-gfx-text@1.1.0
- @labre/affine-gfx-turbo-renderer@1.1.0
- @labre/affine-gfx-uml@1.1.0
- @labre/affine-gfx-wardley@1.1.0
- @labre/affine-inline-comment@1.1.0
- @labre/affine-inline-footnote@1.1.0
- @labre/affine-inline-latex@1.1.0
- @labre/affine-inline-link@1.1.0
- @labre/affine-inline-mention@1.1.0
- @labre/affine-inline-preset@1.1.0
- @labre/affine-inline-reference@1.1.0
- @labre/affine-model@1.1.0
- @labre/affine-rich-text@1.1.0
- @labre/affine-shared@1.1.0
- @labre/affine-widget-drag-handle@1.1.0
- @labre/affine-widget-edgeless-auto-connect@1.1.0
- @labre/affine-widget-edgeless-dragging-area@1.1.0
- @labre/affine-widget-edgeless-selected-rect@1.1.0
- @labre/affine-widget-edgeless-toolbar@1.1.0
- @labre/affine-widget-edgeless-zoom-toolbar@1.1.0
- @labre/affine-widget-frame-title@1.1.0
- @labre/affine-widget-keyboard-toolbar@1.1.0
- @labre/affine-widget-linked-doc@1.1.0
- @labre/affine-widget-note-slicer@1.1.0
- @labre/affine-widget-page-dragging-area@1.1.0
- @labre/affine-widget-remote-selection@1.1.0
- @labre/affine-widget-scroll-anchoring@1.1.0
- @labre/affine-widget-slash-menu@1.1.0
- @labre/affine-widget-thread-marks@1.1.0
- @labre/affine-widget-toolbar@1.1.0
- @labre/affine-widget-viewport-overlay@1.1.0
- @labre/global@1.1.0
- @labre/std@1.1.0
- @labre/store@1.1.0
- @labre/sync@1.1.0

## 1.0.0

### Major Changes

- afee5da: The database packages move into `packages/affine/database/` and are renamed: `@labre/data-view` becomes `@labre/affine-database-engine`, `@labre/affine-block-database` becomes `@labre/affine-database-block` and `@labre/affine-block-data-view` becomes `@labre/affine-database-view-block` (`@labre/affine-database-editor` keeps its name). A host importing `@labre/data-view`, `@labre/affine-block-database` or `@labre/affine-block-data-view` directly updates its specifiers, subpaths included (`@labre/data-view/view-presets` becomes `@labre/affine-database-engine/view-presets`); no alias is kept. The published bundles are unchanged: same names (`labre-core`, `labre-core-database`), same entry points, same behaviour.

### Minor Changes

- 25ff5d5: A view of a hosted database can be pointed at another of its sources. "Source" in the view settings (after "Layout") and `database.view.source` on the full page open the data-source picker on that database's sources; a pick switches the view as one undo step, keeping every column, filter, sort, grouping and colour rule whose property the other source has (same name and type), and "New source" appears when the host gives `createSource`. It is reported as `DatabaseViewSourceChanged { source: 'existing' | 'new' }`. `popViewOptions` takes an optional last `std` parameter; with it, entries a `ViewSettingsMenuExtension` registers join the Layout group. A 0.61 caller compiles and draws the same menu.
- f5ce965: With a host data-source picker that creates databases, "Table View" and "Kanban View" now insert the database at once and offer its source in a popover ("New empty source", "Link an existing source"), connected in one undo step; closing the popover keeps the native database. New: `connectDatabaseToSource`, `DatabaseCreationMenuExtension` / `DatabaseCreationMenuIdentifier` (`@labre/affine/blocks/database`), `databaseCreationMenu` (`@labre/core-database/view`), the optional `initialRows` of `insertDatabaseBlockCommand` and `databaseViewInitTemplate`, and the picker's `offerCreate` option. A host without the `core-database` bundle keeps the 0.61 path.
- b8159a6: A Wardley "component + method" node can now be given a nature and a method from its toolbar, in the same "Qualify" dropdown and with the same labels as a plain component's nature (ADR 0046).

  - The role `wardley:method` now specialises `wardley:component`: the method node is offered the `wardley:nature` tag, is read by the reading panel like a component, is measured by the overlap rule (W3) and lights the "Component" legend row, as a market and an ecosystem already did.
  - New tag `wardley:method` in the Wardley pack, single-valued, on method nodes only, with nine values in three families, shown in the dropdown under their family titles: Buying policy (`make`, `buy`, `outsource`), Project management (`agile`, `lean`, `six-sigma`), Attitudes (`pioneers`, `settlers`, `town-planners`).
  - Each method paints its own prefabricated ring: buying policy in shades of grey inside a thick ink border, project management as an intensity of the ink, attitudes from the colour picker's own Wardley swatches read by their keys (Pioneers: Peace light in a Peace border; Settlers: solid Peace; Town planners: War light in a War border). Derived at paint time, never written. Dark mode follows the notation tint.
  - **Existing method nodes change look**: a method node with no method tag now paints the Make style (the buying-policy default), so the fill picked with the "colour = phase" palette no longer shows on any method node. The stored colours are kept in the document, untouched. The fill swatches of the colour picker have no visible effect on a method node any more; its stroke controls still set the inner component's outline.
  - The Wardley swatch table `WARDLEY_PALETTES` and its nine `WARDLEY_PALETTE_WORDING_*` constants (and `WARDLEY_PALETTE_WORDINGS`) moved, unchanged, from the toolbar module to `node/consts.ts` inside the package (not a public export), so the method rings can read the same swatches as the colour picker.
  - The legend lists every method the map uses, one row per value under its family's title, with a swatch painted like the node. Each row is an editable text of the legend box. The "Component + method" row now reads "Component + method (the ring names the method)".
  - New optional fields: `TagValueDef.group` (`{ label, labelKey? }`, a value's sub-title in a picker; its key is listed once in `tagDefsTranslationEntries`) and `CommandLegendEntry.tag` (`[tagId, valueId]`, a legend row lit only when that value is used). `legendFromCommands` takes the board's tag values as an optional fourth argument; `tagValuesOf(elements)` builds it.
  - New exports from the Wardley bundle: `WARDLEY_METHOD`, `WARDLEY_METHOD_TAG_ID`, `wardleyMethodOf(category, recommendation)` and `wardleyMethodParts(valueId)` (the wardley-map-renderer JSON pair, both directions), and the types `WardleyMethodFamily`, `WardleyMethodPhase`, `WardleyMethodParts`.
  - New translation keys (English fallbacks shipped, French belongs to the host): `com.labre.wardley.tag.method`, `com.labre.wardley.tag.method.description`; `com.labre.wardley.tag.method.group.buying-policy`, `.group.project-management`, `.group.attitudes`; and for each of `make`, `buy`, `outsource`, `agile`, `lean`, `six-sigma`, `pioneers`, `settlers`, `town-planners`: `com.labre.wardley.tag.method.<value>` and `com.labre.wardley.tag.method.<value>.description`. Changed English: `com.labre.wardley.legend.desc.method`.

- af4e030: Wardley maps can be read and written in the JSON language of `@formicoidea/wardley-map-renderer` (ADR 0012, amendment of 2026-10-28), beside OWM. `@formicoidea/labre-framework-wardley/interchange` and the package index export `WARDLEY_JSON_IMPORT` (`wardley:json:import`), `WARDLEY_JSON_EXPORT` (`wardley:json:export`), `WARDLEY_JSON_FORMAT`, `WARDLEY_JSON_EXTENSION`, `WARDLEY_JSON_MIME`, `importWardleyRendererJson` and `exportWardleyRendererJson`; both capabilities join `WARDLEY_INTERCHANGE`, so the editor lists an "Export Wardley as .json" view action and reads `.json` maps. The reader draws every Wardley element with the `WARDLEY_TOOLBOX` builders and their real parameters (kind, the `wardley:nature` and `wardley:method` tags, colours, the name's offset); an evolution is the toolbar's change arrow to the target point, labelled with its type, never a second component; a description, a step, an evolution range, the title and the context are plain shapes and free texts. Nothing it cannot show is stored: no foreign id, no carried field, and the report names what was dropped. The writer needs no editor and reads back what is visible, minting ids from the names. Ten import remark keys `com.labre.wardley.import.json.remark.*` join the manifest.

### Patch Changes

- faf1a90: A database derives its full-page layout from the page it is drawn in: rendered by the full page's root under a `<doc-title>` whose `bodyBlockId` names it, it hides its own title row and top margin and its table sticks its column header to the page; a full page mounted without that heading now renders the database as inline, its title shown, instead of hiding it anyway. `<doc-title>` reflects `bodyBlockId` as its `body-block-id` attribute. Nothing is written to measure it.
- 4c01e42: The database block paints no background of its own: the page's shows through, as for a note. The `affine:data-view` block's sheet styles its own tag instead of `affine-database` (it painted the database block's `--affine-background-primary-color` card, a second colour on a page whose background is another token). The sticky column header keeps the page token.
- d6b1cab: Escape closes the newest open popup wherever the focus is (the conditional colours editor, "Add a condition", the filter editor's own popups and "New filter" stayed open once the focus left the menu's search field). A popup closed another way is forgotten, so a later Escape never closes it twice.
  - @labre/affine-block-attachment@1.0.0
  - @labre/affine-block-bookmark@1.0.0
  - @labre/affine-block-callout@1.0.0
  - @labre/affine-block-code@1.0.0
  - @labre/affine-block-divider@1.0.0
  - @labre/affine-block-edgeless-text@1.0.0
  - @labre/affine-block-embed@1.0.0
  - @labre/affine-block-embed-doc@1.0.0
  - @labre/affine-block-frame@1.0.0
  - @labre/affine-block-image@1.0.0
  - @labre/affine-block-latex@1.0.0
  - @labre/affine-block-list@1.0.0
  - @labre/affine-block-note@1.0.0
  - @labre/affine-block-paragraph@1.0.0
  - @labre/affine-block-root@1.0.0
  - @labre/affine-block-surface@1.0.0
  - @labre/affine-block-surface-ref@1.0.0
  - @labre/affine-block-table@1.0.0
  - @labre/affine-components@1.0.0
  - @labre/affine-database-block@1.0.0
  - @labre/affine-database-editor@1.0.0
  - @labre/affine-database-engine@1.0.0
  - @labre/affine-database-view-block@1.0.0
  - @labre/affine-ext-loader@1.0.0
  - @labre/affine-foundation@1.0.0
  - @labre/affine-fragment-adapter-panel@1.0.0
  - @labre/affine-fragment-doc-title@1.0.0
  - @labre/affine-fragment-frame-panel@1.0.0
  - @labre/affine-fragment-outline@1.0.0
  - @labre/affine-gfx-bpmn@1.0.0
  - @labre/affine-gfx-brush@1.0.0
  - @labre/affine-gfx-c4@1.0.0
  - @labre/affine-gfx-connector@1.0.0
  - @labre/affine-gfx-cynefin-estuarine@1.0.0
  - @labre/affine-gfx-ddd-aggregate@1.0.0
  - @labre/affine-gfx-ddd-context-map@1.0.0
  - @labre/affine-gfx-ddd-core-domain@1.0.0
  - @labre/affine-gfx-ddd-event-storming@1.0.0
  - @labre/affine-gfx-ddd-shared@1.0.0
  - @labre/affine-gfx-edgy@1.0.0
  - @labre/affine-gfx-group@1.0.0
  - @labre/affine-gfx-link@1.0.0
  - @labre/affine-gfx-mindmap@1.0.0
  - @labre/affine-gfx-note@1.0.0
  - @labre/affine-gfx-pointer@1.0.0
  - @labre/affine-gfx-shape@1.0.0
  - @labre/affine-gfx-template@1.0.0
  - @labre/affine-gfx-text@1.0.0
  - @labre/affine-gfx-turbo-renderer@1.0.0
  - @labre/affine-gfx-uml@1.0.0
  - @labre/affine-gfx-wardley@1.0.0
  - @labre/affine-inline-comment@1.0.0
  - @labre/affine-inline-footnote@1.0.0
  - @labre/affine-inline-latex@1.0.0
  - @labre/affine-inline-link@1.0.0
  - @labre/affine-inline-mention@1.0.0
  - @labre/affine-inline-preset@1.0.0
  - @labre/affine-inline-reference@1.0.0
  - @labre/affine-model@1.0.0
  - @labre/affine-rich-text@1.0.0
  - @labre/affine-shared@1.0.0
  - @labre/affine-widget-drag-handle@1.0.0
  - @labre/affine-widget-edgeless-auto-connect@1.0.0
  - @labre/affine-widget-edgeless-dragging-area@1.0.0
  - @labre/affine-widget-edgeless-selected-rect@1.0.0
  - @labre/affine-widget-edgeless-toolbar@1.0.0
  - @labre/affine-widget-edgeless-zoom-toolbar@1.0.0
  - @labre/affine-widget-frame-title@1.0.0
  - @labre/affine-widget-keyboard-toolbar@1.0.0
  - @labre/affine-widget-linked-doc@1.0.0
  - @labre/affine-widget-note-slicer@1.0.0
  - @labre/affine-widget-page-dragging-area@1.0.0
  - @labre/affine-widget-remote-selection@1.0.0
  - @labre/affine-widget-scroll-anchoring@1.0.0
  - @labre/affine-widget-slash-menu@1.0.0
  - @labre/affine-widget-thread-marks@1.0.0
  - @labre/affine-widget-toolbar@1.0.0
  - @labre/affine-widget-viewport-overlay@1.0.0
  - @labre/global@1.0.0
  - @labre/std@1.0.0
  - @labre/store@1.0.0
  - @labre/sync@1.0.0

## 0.61.0

### Minor Changes

- cd3b734: Page cards placed in a note now default to the one-line view (`style: 'list'`, "Small horizontal style"): the slash menu's "New Page", a page dropped from the host's sidebar into a note, "Show here" in the page view, "Linked doc" from the quick search, an inline reference turned into a card and "Create linked doc" from a text selection. The new `LINKED_DOC_NOTE_STYLE` constant (`@labre/affine-shared/consts`) names it; cards on the canvas keep their style and stored cards are untouched. The title band seam gains an optional `TitleBandService.children$(docId)`: the ids of the document's child pages in the host's tree. A linked-doc card or a synced-doc embed of one of them draws the plain page (or canvas) icon, without the arrow of the linked-page icon that an inline `@` reference keeps. Without it, every card keeps the arrow, as before. `notShown# @labre/affine
  is unchanged.
- cd3b734: A host can choose the view a database opens on. `DatabaseInitialViewExtension({ initialView })` (`@labre/affine/blocks/database`) is asked `initialView({ blockId })` once, when the block builds its data source; a view id the block has opens that view, anything else keeps the previous behaviour (the view this tab last showed, else the first). Absent or `null`, nothing changes. Opening on a view writes nothing to the document.

### Patch Changes

- cd3b734: "Replace" on an attachment card's toolbar now opens the host's asset dialog when an `AssetPickerExtension` is registered: `pick({ kind: 'file', mode: 'replace', multiple: false, docId })`, the card takes the first ref's `sourceId`, `name`, `type` and `size` by reference (no `BlobSource.set`), in one undo step. Without the seam it still opens the system file chooser and uploads the file. A host's `pick` may now receive `kind: 'file'` with `mode: 'replace'`.
- cd3b734: The canvas's "Add file" tool (the senior button, and the media item of the mind map basket) now opens the host's asset dialog when an `AssetPickerExtension` is registered, like the note menu's Image and File buttons already did: `pick({ kind: 'file', mode: 'insert', multiple: false, docId })`, an `image/*` ref lands as an image block and any other as an attachment card, by reference (no `BlobSource.set`). Without the seam it still opens the system file chooser.
- cd3b734: A text or number cell of a table now saves what is typed as it is typed (after a short pause, 400 ms), when its input loses the focus and when the cell goes away while editing, not only when the selection leaves the cell (Enter, Tab, Escape, another cell). A click outside the editor used to lose the edit. A cell left with nothing new typed writes nothing, so a host is not sent an unchanged value and a value another peer wrote meanwhile is kept. Escape still leaves the cell and keeps what was typed. The plain-text cell serves a hosted source's text and title columns and the title band; the number cell every number column.
- cd3b734: A value still on its way now draws a spinner instead of a grey skeleton: a pending cell of a database view (table, kanban, gallery, list) shows the library's `LoadingIcon` centred in the cell, and the title band shows it centred while a page's properties load. A pending cell still mounts no editor and takes no write. The cell's test id is now `dv-cell-loading` (was `dv-cell-skeleton`); the band keeps `title-band-loading`. `LoadingIcon` now rotates by SMIL instead of a `<style>` in its SVG, which applied to every `.spinner` of the page.
- cd3b734: The "+" of the property band under a page title (add a property) now shows only while the band is expanded. On the collapsed row it added a property the reader could not see. A page with no property keeps its "+", since there is nothing to collapse.
- cd3b734: `TitleBandService.configure(docId, propertyId, anchor)`, optional: a right-click on a property chip's name under the page title (and in the note header on the canvas) asks the host to open its menu for that property under the name, and keeps the browser's menu from showing. Not on a read-only document, nor for a touch long-press. Without it, the right-click is the browser's, as before.
- Updated dependencies [cd3b734]
  - @labre/affine-gfx-template@0.61.0
  - @labre/affine-gfx-bpmn@0.61.0
  - @labre/affine-gfx-c4@0.61.0
  - @labre/affine-gfx-cynefin-estuarine@0.61.0
  - @labre/affine-gfx-ddd-aggregate@0.61.0
  - @labre/affine-gfx-ddd-context-map@0.61.0
  - @labre/affine-gfx-ddd-core-domain@0.61.0
  - @labre/affine-gfx-ddd-event-storming@0.61.0
  - @labre/affine-gfx-edgy@0.61.0
  - @labre/affine-gfx-mindmap@0.61.0
  - @labre/affine-gfx-uml@0.61.0
  - @labre/affine-gfx-wardley@0.61.0
  - @labre/affine-block-root@0.61.0
  - @labre/affine-widget-edgeless-selected-rect@0.61.0
  - @labre/affine-widget-note-slicer@0.61.0
  - @labre/affine-block-attachment@0.61.0
  - @labre/affine-block-bookmark@0.61.0
  - @labre/affine-block-callout@0.61.0
  - @labre/affine-block-code@0.61.0
  - @labre/affine-block-data-view@0.61.0
  - @labre/affine-block-database@0.61.0
  - @labre/affine-block-divider@0.61.0
  - @labre/affine-block-edgeless-text@0.61.0
  - @labre/affine-block-embed@0.61.0
  - @labre/affine-block-embed-doc@0.61.0
  - @labre/affine-block-frame@0.61.0
  - @labre/affine-block-image@0.61.0
  - @labre/affine-block-latex@0.61.0
  - @labre/affine-block-list@0.61.0
  - @labre/affine-block-note@0.61.0
  - @labre/affine-block-paragraph@0.61.0
  - @labre/affine-block-surface@0.61.0
  - @labre/affine-block-surface-ref@0.61.0
  - @labre/affine-block-table@0.61.0
  - @labre/affine-components@0.61.0
  - @labre/data-view@0.61.0
  - @labre/affine-database-editor@0.61.0
  - @labre/affine-ext-loader@0.61.0
  - @labre/affine-foundation@0.61.0
  - @labre/affine-fragment-adapter-panel@0.61.0
  - @labre/affine-fragment-doc-title@0.61.0
  - @labre/affine-fragment-frame-panel@0.61.0
  - @labre/affine-fragment-outline@0.61.0
  - @labre/affine-gfx-brush@0.61.0
  - @labre/affine-gfx-connector@0.61.0
  - @labre/affine-gfx-ddd-shared@0.61.0
  - @labre/affine-gfx-group@0.61.0
  - @labre/affine-gfx-link@0.61.0
  - @labre/affine-gfx-note@0.61.0
  - @labre/affine-gfx-pointer@0.61.0
  - @labre/affine-gfx-shape@0.61.0
  - @labre/affine-gfx-text@0.61.0
  - @labre/affine-gfx-turbo-renderer@0.61.0
  - @labre/affine-inline-comment@0.61.0
  - @labre/affine-inline-footnote@0.61.0
  - @labre/affine-inline-latex@0.61.0
  - @labre/affine-inline-link@0.61.0
  - @labre/affine-inline-mention@0.61.0
  - @labre/affine-inline-preset@0.61.0
  - @labre/affine-inline-reference@0.61.0
  - @labre/affine-model@0.61.0
  - @labre/affine-rich-text@0.61.0
  - @labre/affine-shared@0.61.0
  - @labre/affine-widget-drag-handle@0.61.0
  - @labre/affine-widget-edgeless-auto-connect@0.61.0
  - @labre/affine-widget-edgeless-dragging-area@0.61.0
  - @labre/affine-widget-edgeless-toolbar@0.61.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.61.0
  - @labre/affine-widget-frame-title@0.61.0
  - @labre/affine-widget-keyboard-toolbar@0.61.0
  - @labre/affine-widget-linked-doc@0.61.0
  - @labre/affine-widget-page-dragging-area@0.61.0
  - @labre/affine-widget-remote-selection@0.61.0
  - @labre/affine-widget-scroll-anchoring@0.61.0
  - @labre/affine-widget-slash-menu@0.61.0
  - @labre/affine-widget-thread-marks@0.61.0
  - @labre/affine-widget-toolbar@0.61.0
  - @labre/affine-widget-viewport-overlay@0.61.0
  - @labre/global@0.61.0
  - @labre/std@0.61.0
  - @labre/store@0.61.0
  - @labre/sync@0.61.0

## 0.60.0

### Minor Changes

- c0e7767: BPMN's toolbar can now be used without an editor (ADR 0045). `@formicoidea/labre-framework-bpmn/interchange` exports `BPMN_TOOLBOX`, the list of the toolbar's items (the pool, every event, activity, gateway, data shape, the text annotation and the group, and the sequence flow, message flow and association links), each with a pure builder that returns the elements the toolbar places: an event, a gateway or a data shape as the bare symbol, its `bpmn:label` text and their group; an activity, the annotation or the group as one element carrying its name; a pool with the lanes it is given; a flow connector in its tool's line. A host with no editor (a server, an MCP tool) writes them with `surface.addElement` or the import materializer and gets the same elements as a user. The builders are also exported from the package index as `bpmnNodeElements`, `bpmnPoolElement` and `bpmnFlowElement`, with the `BpmnNodeTexts` and `BpmnPoolTexts` types; the toolbar actions and the BPMN XML importer now share them.
- 0da6aab: C4's toolbar can now be used without an editor (ADR 0045). `@formicoidea/labre-framework-c4/interchange` exports `C4_TOOLBOX`, the list of the toolbar's items (board, every component kind, the two boundaries, the relationship), each with a pure builder that returns the elements the toolbar places: a component's shape, its three written tiers and their group, a board, a boundary, a relationship connector. A host with no editor (a server, an MCP tool) writes them with `surface.addElement` or the import materializer and gets the same elements as a user. The builders are also exported from the package index as `c4NodeElements`, `c4BoardElement`, `c4BoundaryElement` and `c4RelationshipElement`; the toolbar actions now call them. `@formicoidea/labre-core/interchange` exports the `FrameworkToolbox`, `ToolboxItem`, `ToolboxLink` and `ToolboxPoint` types, and `@formicoidea/labre-core/model/headless` now exports `C4_BOARD_TITLE_BAND_HEIGHT`.
- 67f58c7: The Cynefin and estuarine toolbar can now be used without an editor (ADR 0045). `@formicoidea/labre-framework-cynefin` gains an `./interchange` entry exporting `CYNEFIN_ESTUARINE_TOOLBOX`, the list of the toolbar's items (the Cynefin framework background, the estuarine map, the constraint hexagon), each with a pure builder that returns the element the toolbar places; the hexagon takes an optional name, written as its inner text. A host with no editor (a server, an MCP tool) writes them with `surface.addElement` or the import materializer and gets the same elements as a user. The builders are also exported from the package index as `cynefinElement`, `estuarineMapElement` and `constraintHexagonElement`; the toolbar actions now call them.
- b56685c: The Context Map's toolbar can now be used without an editor (ADR 0045, amendment of 2026-10-27). `@formicoidea/labre-framework-ddd-context-map/interchange` is a new entry exporting `CONTEXT_MAP_TOOLBOX` (the board, the bounded context, the cloud and the nine relationship patterns, each with a pure builder) and the builders `contextMapBoardElement`, `contextMapContextElement`, `contextMapSystemElements`, `contextMapRelationshipElement` and `contextMapRelationshipStyle`, also exported from the package index. `@formicoidea/labre-ddd-shared/headless` is a new entry carrying the DDD tables and the pure element builders `stickyElements`, `bubbleElement`, `dotElements`, `markerElements`, `cloudElements`, `dddConnectorElement` and `dddShapeElement`; the prefabs (`addSticky`, `addBubble`, `addDot`, `addMarker`, `addCloud`, `addConnector`) now write what they return, and the package index exports them with the types `StickyOpts`, `MarkerOpts`, `DddConnectorEnd` and `DddConnectorOpts`. `@formicoidea/labre-core/interchange` now exports `LABEL_COLOR`, `LABEL_FONT` and `LABEL_FONT_SIZE`.
- b39b319: The Core Domain Chart's toolbar can now be used without an editor (ADR 0045). `@formicoidea/labre-framework-ddd-core-domain/interchange` is a new entry exporting `CORE_DOMAIN_TOOLBOX` (the chart, the five sub-domain dots, the three Team Topologies markers and the movement over time, each with a pure builder) and the builders `coreDomainChartElement`, `coreDomainSubdomainElements`, `coreDomainMarkerElements`, `coreDomainMovementElement` and `coreDomainMovementStyle`, also exported from the package index. The dots and markers are built by the shared `dotElements` and `markerElements` of `@formicoidea/labre-ddd-shared/headless`, the very builders the palette's prefabs write.
- f3894fa: Event Storming's toolbar can now be used without an editor (ADR 0045). `@formicoidea/labre-framework-ddd-event-storming/interchange` is a new entry exporting `EVENT_STORMING_TOOLBOX` (the board, the eight colour-coded stickies and the hotspot, each with a pure builder, and the flow as its one link) and the builders `eventStormingBoardElement`, `eventStormingStickyElements`, `eventStormingStickyOpts`, `eventStormingFlowElement` and `eventStormingFlowStyle`, with `AGGREGATE_SIZE`, all also exported from the package index. The stickies are built by `stickyElements` from `@formicoidea/labre-ddd-shared/headless`, the builder the palette's prefab writes, and the toolbar's board, stickies and flow now read their props from the same builders, so nothing stored changes.
- 3c4db02: EDGY's toolbar can now be used without an editor (ADR 0045). `@formicoidea/labre-framework-edgy` gains an `./interchange` entry exporting `EDGY_TOOLBOX`, the list of the toolbar's items (the facets background, the board, People, Outcome, Object, Activity, the relation), each with a pure builder that returns the elements the toolbar places: a facets background with its three names, a board, a box carrying its name, People's glyph, name and their group, a relation connector. "EDGY dynamic" is not an item: it inserts a template snapshot. A host with no editor (a server, an MCP tool) writes them with `surface.addElement` or the import materializer and gets the same elements as a user. The builders are also exported from the package index as `edgyFacetsElement`, `edgyBoardElement`, `edgyBoxElement`, `edgyPeopleElements` and `edgyRelationElement`, with `EDGY_FACETS_SIZE` and `EDGY_PEOPLE_SIZE`; the toolbar actions now call them.
- af5756a: UML's toolbar can now be used without an editor (ADR 0045). `@formicoidea/labre-framework-uml/interchange` exports `UML_TOOLBOX`, the list of the toolbar's items that place elements (the diagram frame, the subject, the partition, the region, the combined fragment and the interaction use, every one of the 38 node kinds, and the 20 relationships as links), each with a pure builder that returns the elements the toolbar places: a classifier as its shape, its name, attributes and operations compartments and their group; a glyph as its shape, its one word and their group; a mark (an initial node, a fork…) as the shape alone; a frame with its role, kind or operator; a relationship connector in its tool's line. A host with no editor (a server, an MCP tool) writes them with `surface.addElement` or the import materializer and gets the same elements as a user. The builders are also exported from the package index as `umlNodeElements`, `umlFrameElement` and `umlRelationElement`, with the `UmlNodeTexts` and `UmlFrameOptions` types and the `UML_FRAME_SEED` table; the assembly they share with the PlantUML, XMI and draw.io readers is exported as `umlArtefactElements`, `umlFrameProps`, `umlConnectorProps` and `UML_FRAME_BOX` (with `UmlTierTexts`, `UmlArtefactPart`, `UmlFrameType`), and the body compartment's seed as `umlBodySeed`. The toolbar actions, the edge tools and the readers now share them.
- dbb08c3: Wardley's toolbar can now be used without an editor (ADR 0045). `@formicoidea/labre-framework-wardley/interchange` exports `WARDLEY_TOOLBOX`, the list of the toolbar's items (the four map backgrounds, component, component + method, market, ecosystem, anchor, pipeline, inertia, Porter's forces, accelerator, decelerator, rectangular area) and its two links (dependency, evolution arrow), each with a pure builder that returns the elements the toolbar places: a node with its `wardley:label` name and their group, the market's dots and triangle, the pipeline's handle and nested groups, the Porter circle with its letter and four arrows. The builders are also exported from the package index as `wardleyMapElement`, `wardleyNodeElements`, `wardleyMarketElements`, `wardleyPipelineElements`, `wardleyPorterElements`, `wardleyInertiaElement`, `wardleyAreaElement`, `wardleyDependencyElement` and `wardleyChangeArrowElement`, with the `WardleyMapTexts` and `WardleyNodeItemKind` types; `WARDLEY_AXIS_SEED` is now exported too. The toolbar actions and the OWM reader's links now call them. The polygon area is a drawing tool and is not in the toolbox.

### Patch Changes

- @labre/affine-block-attachment@0.60.0
- @labre/affine-block-bookmark@0.60.0
- @labre/affine-block-callout@0.60.0
- @labre/affine-block-code@0.60.0
- @labre/affine-block-data-view@0.60.0
- @labre/affine-block-database@0.60.0
- @labre/affine-block-divider@0.60.0
- @labre/affine-block-edgeless-text@0.60.0
- @labre/affine-block-embed@0.60.0
- @labre/affine-block-embed-doc@0.60.0
- @labre/affine-block-frame@0.60.0
- @labre/affine-block-image@0.60.0
- @labre/affine-block-latex@0.60.0
- @labre/affine-block-list@0.60.0
- @labre/affine-block-note@0.60.0
- @labre/affine-block-paragraph@0.60.0
- @labre/affine-block-root@0.60.0
- @labre/affine-block-surface@0.60.0
- @labre/affine-block-surface-ref@0.60.0
- @labre/affine-block-table@0.60.0
- @labre/affine-components@0.60.0
- @labre/data-view@0.60.0
- @labre/affine-database-editor@0.60.0
- @labre/affine-ext-loader@0.60.0
- @labre/affine-foundation@0.60.0
- @labre/affine-fragment-adapter-panel@0.60.0
- @labre/affine-fragment-doc-title@0.60.0
- @labre/affine-fragment-frame-panel@0.60.0
- @labre/affine-fragment-outline@0.60.0
- @labre/affine-gfx-bpmn@0.60.0
- @labre/affine-gfx-brush@0.60.0
- @labre/affine-gfx-c4@0.60.0
- @labre/affine-gfx-connector@0.60.0
- @labre/affine-gfx-cynefin-estuarine@0.60.0
- @labre/affine-gfx-ddd-aggregate@0.60.0
- @labre/affine-gfx-ddd-context-map@0.60.0
- @labre/affine-gfx-ddd-core-domain@0.60.0
- @labre/affine-gfx-ddd-event-storming@0.60.0
- @labre/affine-gfx-ddd-shared@0.60.0
- @labre/affine-gfx-edgy@0.60.0
- @labre/affine-gfx-group@0.60.0
- @labre/affine-gfx-link@0.60.0
- @labre/affine-gfx-mindmap@0.60.0
- @labre/affine-gfx-note@0.60.0
- @labre/affine-gfx-pointer@0.60.0
- @labre/affine-gfx-shape@0.60.0
- @labre/affine-gfx-template@0.60.0
- @labre/affine-gfx-text@0.60.0
- @labre/affine-gfx-turbo-renderer@0.60.0
- @labre/affine-gfx-uml@0.60.0
- @labre/affine-gfx-wardley@0.60.0
- @labre/affine-inline-comment@0.60.0
- @labre/affine-inline-footnote@0.60.0
- @labre/affine-inline-latex@0.60.0
- @labre/affine-inline-link@0.60.0
- @labre/affine-inline-mention@0.60.0
- @labre/affine-inline-preset@0.60.0
- @labre/affine-inline-reference@0.60.0
- @labre/affine-model@0.60.0
- @labre/affine-rich-text@0.60.0
- @labre/affine-shared@0.60.0
- @labre/affine-widget-drag-handle@0.60.0
- @labre/affine-widget-edgeless-auto-connect@0.60.0
- @labre/affine-widget-edgeless-dragging-area@0.60.0
- @labre/affine-widget-edgeless-selected-rect@0.60.0
- @labre/affine-widget-edgeless-toolbar@0.60.0
- @labre/affine-widget-edgeless-zoom-toolbar@0.60.0
- @labre/affine-widget-frame-title@0.60.0
- @labre/affine-widget-keyboard-toolbar@0.60.0
- @labre/affine-widget-linked-doc@0.60.0
- @labre/affine-widget-note-slicer@0.60.0
- @labre/affine-widget-page-dragging-area@0.60.0
- @labre/affine-widget-remote-selection@0.60.0
- @labre/affine-widget-scroll-anchoring@0.60.0
- @labre/affine-widget-slash-menu@0.60.0
- @labre/affine-widget-thread-marks@0.60.0
- @labre/affine-widget-toolbar@0.60.0
- @labre/affine-widget-viewport-overlay@0.60.0
- @labre/global@0.60.0
- @labre/std@0.60.0
- @labre/store@0.60.0
- @labre/sync@0.60.0

## 0.59.0

### Minor Changes

- 00eab7f: BPMN lanes can be reordered: click a lane's title band in a selected pool to focus it, then use "Move lane up" or "Move lane down" on the pool toolbar. Everything drawn in the lane moves with it, in one undo step. "Remove lane" now removes the focused lane, or the last one when none is focused.
- 52770cf: BPMN nodes now offer connection anchors on their outline: the four corners of a gateway, the side midpoints of a task or data shape, and the four cardinal points of an event, so a sequence flow can leave a node by the side you choose. Groups stay centre-only, and existing connectors are unchanged.
- 7925609: BPMN pool and lane title bands now grow with their names: a long participant name wraps onto up to three lines up its band, a long lane name onto up to two, and the band thickens to hold them instead of cutting the name. All lanes of a pool share the widest lane band, so their edges stay aligned. Only a name longer still is cut with an ellipsis; the stored name stays whole, nothing new is saved in the document, and the SVG export paints the same bands. The framework-background primitive gains `fit: 'wrap'` (with `maxLines`) for side-band and lane-band labels, and `backgroundBandWidths` to read the resulting band widths.
- c8599e5: The page note on the canvas now shows the document title by default, editable like the rest of the note once it is being edited and read-only on a read-only document. `NoteConfigExtension`'s `pageBlockTitle` became optional and may return `nothing`: a host that renders its own title registers `pageBlockTitle` (returning `nothing` to draw none on the canvas); a host that registered one keeps its title unchanged.
- 6d3a53a: Special characters. Two new core commands on the palette, the agent and the host's view menu (`getViewActions`), in both views:

  - `text.invisibles.toggle` ("Show special characters", `checked`): this viewer sees a dot per space, an arrow per tab, a degree sign per no-break space, a red mark per invisible character, and ↵ / ¶ at line ends. Nothing is written to the document; the choice is kept per viewer in `localStorage`. A host may set the default with the new optional `showInvisibles` field of `EditorSettingProvider` (absent: off). Telemetry `InvisibleCharactersToggled { visible }`.
  - `text.invisibles.remove` ("Remove invisible characters", editable documents only): strips the zero-width spaces (U+200B), word joiners (U+2060), BOMs (U+FEFF), soft hyphens (U+00AD), U+180E, the invisible operators (U+2061–U+2064), the tag characters (U+E0000–U+E007F) and stray zero-width joiners from every text of the document — paragraphs, title, table and database cells, canvas labels — in one undo step. Code blocks, emoji sequences, subdivision flags, the ZWNJ (U+200C) and the French no-break spaces (U+00A0, U+202F) are kept. Toast through the notification seam (`com.labre.command.text.invisibles.removed`, `{{count}}`); telemetry `InvisibleCharactersRemoved { count, blockCount }`.

  The inline editor now tells a placeholder from text by the `data-v-empty` attribute, not by its content: a zero-width space a user stored alone in a run no longer shifts the caret.

- 8c3f7de: The canvas image toolbar now has one "Replace" menu instead of two buttons. "Replace with image" puts another picture in the image, from the host's image library when one is connected or from the system file chooser otherwise, so it is available without a host too; "Replace with shape" opens a sub-menu of the shape tool's shapes (rectangle, ellipse, diamond, triangle, polygon, rounded rectangle) and puts the chosen one in the image's place, connectors kept. The new command `canvas.image.replaceWithImage` reaches the same action from the palette, and `canvas.image.replaceWithShape` accepts optional `shapeType` and `radius` params (a rectangle when absent). The page image toolbar's "Replace" is now offered without a host as well, falling back to the file chooser.
- 1e13312: Replace a shape by an image, and an image by a shape, on the canvas (ADR 0044).
  A plain shape's toolbar gains « Replace with image »: the picture comes from the
  host's `AssetPickerProvider` when one is registered, from the system file
  chooser otherwise, and is cut to the shape's box (the largest centred crop of
  its proportions, ADR 0037). A canvas image's toolbar gains « Replace with
  shape », which puts a rectangle in its place. Both keep the box, rotation,
  z-order, user layer, connectors, group and frame of what they replace, in one
  undo step; the new model has a new id. Notation shapes (with a role), shapes
  with text, images with a caption or comments, and locked models are not
  offered. New commands `canvas.shape.replaceWithImage` and
  `canvas.image.replaceWithShape` (core, behind the `image` flag), new telemetry
  event `ElementReplaced { from, to }` (kinds only), new wording keys
  `com.labre.image.replace.with-image`, `com.labre.image.replace.with-shape` and
  their `.description`. `reassociateConnectors(surface, oldId, newId)` is now
  exported by `@labre/affine-block-surface` beside the command it backs.
- 363f971: Nine more slide masks in the Templates panel's "Slides" category: a Gantt plan, and the chart, photo collage, bento, picture grid, feature bento, phone and tablet families, each drawn with dashed grey placeholder zones ("Chart", "Image", "Screen") the author replaces with the real artwork.
- 38c702f: Templates panel: a built-in **Slides** category of 25 16:9 slide masks (cover, section, statement, agenda, text and image, columns, image cards, key figures, timeline, roadmap, process, 2 × 2 matrix, Venn, market size, org chart, pricing, logo wall, quote, testimonials, team, contact…). Each mask inserts one 1600 × 900 frame titled after the mask, holding its title, texts, dashed image zones, a footer and a slide number written at insertion from the frame's place in the deck. Colours are base-palette pairs, so a slide follows the dark canvas. Every word is a `com.labre.template.slides.*` key with an English fallback (the quote slide reuses `com.labre.block-type.quote`); a host catalogue adds the French. `Template` gains an optional `keywords` list, and `makeTemplateSnapshot` an optional list of surface child blocks (the frame).
- 67e7cad: The simple table gets a header row and a header column (ADR 0043): a "Header row" toggle in the first row's menu and a "Header column" toggle in the first column's menu, stored as two optional keys (`headerRow`, `headerColumn`; `true` or absent) that older documents never gain on open. Header cells render bold on the theme's table header tint; an explicit row or column colour still wins. The HTML export writes `<thead>`/`<th>`, the HTML import reads a `<thead>` (and a column of leading `<th>`) back, and the Markdown import now marks the first row of every GFM table as a header, so an imported or pasted Markdown table shows a bold first row. Double-clicking a column's resize handle fits that column to the room left in the table's box. New keys `com.labre.table.header-row` and `com.labre.table.header-column` (English fallbacks shipped).

### Patch Changes

- 9837447: BPMN pool and lane names no longer run out of their band: a name longer than the band is cut with an ellipsis on the canvas and in the SVG export, while the stored name stays whole and the rename editor still shows it in full.
- 40933ef: Code block: the stored `language` is no longer rewritten while rendering (alias → id normalisation and the unknown → `null` fallback are derived for display), so opening a document writes nothing and a read-only store stays untouched; the language picker writes through `updateBlock` after `captureSync`, one undo step; the HTML and Notion importers store `null` for plain text instead of `'Plain Text'`.
- b109c70: Make two data-view block edits undoable: changing a cell of one of the block's own columns and deleting one of those columns now take one undo step each, where Ctrl+Z used to skip them. Remove the `@labre/affine-shared/test-utils` export (the `./test-utils` entry of `@labre/affine-shared`): it exposed internal test fixtures, no host imported it, and there is no replacement.
- 88cd1f5: Raise the dompurify floor to ^3.4.16 (from ^3.4.13) for GHSA-p98j-92pf-mc4p. Same major; dompurify is a peer-level dependency hosts also import, so dedupe it to 3.4.16 or later on the host side.
- 88cd1f5: Raise the happy-dom floor of the unit-test environment to ^21.0.4 (from ^20.8.9). Dev-only: no host-visible change.
- a782219: Cropping an image on the canvas no longer fights the canvas: while the crop frame is open the selection handles are hidden and the canvas zoom and pan are locked, so the frame's own corners can be dragged. The mouse wheel over the crop frame now zooms the picture inside it, around the pointer, in one undo step per scroll; this works on pages too.
- 88cd1f5: Raise the katex floor to ^0.18.10 (from ^0.16.11). KaTeX 0.18 prefixes its internal CSS classes, so a host must bump `katex` to 0.18 or later together with the `@formicoidea/*` ranges: the `katex/dist/katex.min.css` it imports and the runtime the library renders with must match. `@types/katex` is no longer needed, katex ships its own types.
- 469efae: Markdown adapters: a callout exports its marker unescaped (`> [!💡]`, not `> \[!💡]`) so GFM and Obsidian readers and a write-back keep it a callout (#520); a slice import keeps nested lists under `1.`, `1)`, `*` and `+` items, which the plain-text preprocessor used to fold into their parent's text (#519).
- 9144c78: Markdown import no longer leaves an empty paragraph above a standalone image: a paragraph that holds only images (and line breaks between them) emits the image blocks alone (#521).
- 53c225d: Pasting or duplicating notes, texts, images and attachments on the canvas is one undo step whatever the blob fetch time.
- 833eb52: Opening a large document is now linear in the number of blocks, whatever the view (#507): parent lookups are indexed in memory instead of walking the tree each time, and the store records the blocks it loads in one step instead of copying its list once per block. Opening 4000 blocks drops from about 4.2 s to under 0.1 s, and from about 34 s to under 0.1 s when the view hides blocks. Nothing stored changes.
- b430209: The Templates panel search now finds the built-in templates (SWOT, Kanban board, Business Model Canvas, Fishbone, Gantt chart) by their English or translated name. A frame inserted from a template, a saved frame included, now takes its own slideshow position after the existing frames instead of sharing the source frame's.
- 88cd1f5: Raise the vite floor of the playground, the integration suite and the workspace root to ^7.3.7 (from ^7.3.5). Dev-only, dev server and test runner: no host-visible change.
- Updated dependencies [8c10a71]
  - @labre/affine-database-editor@0.59.0
  - @labre/data-view@0.59.0
  - @labre/affine-block-data-view@0.59.0
  - @labre/affine-block-database@0.59.0
  - @labre/affine-block-root@0.59.0
  - @labre/affine-foundation@0.59.0
  - @labre/affine-fragment-doc-title@0.59.0
  - @labre/affine-widget-keyboard-toolbar@0.59.0
  - @labre/affine-widget-toolbar@0.59.0
  - @labre/affine-block-note@0.59.0
  - @labre/affine-fragment-outline@0.59.0
  - @labre/affine-block-latex@0.59.0
  - @labre/affine-widget-drag-handle@0.59.0
  - @labre/affine-widget-note-slicer@0.59.0
  - @labre/affine-block-attachment@0.59.0
  - @labre/affine-block-bookmark@0.59.0
  - @labre/affine-block-callout@0.59.0
  - @labre/affine-block-code@0.59.0
  - @labre/affine-block-divider@0.59.0
  - @labre/affine-block-edgeless-text@0.59.0
  - @labre/affine-block-embed@0.59.0
  - @labre/affine-block-embed-doc@0.59.0
  - @labre/affine-block-frame@0.59.0
  - @labre/affine-block-image@0.59.0
  - @labre/affine-block-list@0.59.0
  - @labre/affine-block-paragraph@0.59.0
  - @labre/affine-block-surface@0.59.0
  - @labre/affine-block-surface-ref@0.59.0
  - @labre/affine-block-table@0.59.0
  - @labre/affine-components@0.59.0
  - @labre/affine-ext-loader@0.59.0
  - @labre/affine-fragment-adapter-panel@0.59.0
  - @labre/affine-fragment-frame-panel@0.59.0
  - @labre/affine-gfx-bpmn@0.59.0
  - @labre/affine-gfx-brush@0.59.0
  - @labre/affine-gfx-c4@0.59.0
  - @labre/affine-gfx-connector@0.59.0
  - @labre/affine-gfx-cynefin-estuarine@0.59.0
  - @labre/affine-gfx-ddd-aggregate@0.59.0
  - @labre/affine-gfx-ddd-context-map@0.59.0
  - @labre/affine-gfx-ddd-core-domain@0.59.0
  - @labre/affine-gfx-ddd-event-storming@0.59.0
  - @labre/affine-gfx-ddd-shared@0.59.0
  - @labre/affine-gfx-edgy@0.59.0
  - @labre/affine-gfx-group@0.59.0
  - @labre/affine-gfx-link@0.59.0
  - @labre/affine-gfx-mindmap@0.59.0
  - @labre/affine-gfx-note@0.59.0
  - @labre/affine-gfx-pointer@0.59.0
  - @labre/affine-gfx-shape@0.59.0
  - @labre/affine-gfx-template@0.59.0
  - @labre/affine-gfx-text@0.59.0
  - @labre/affine-gfx-turbo-renderer@0.59.0
  - @labre/affine-gfx-uml@0.59.0
  - @labre/affine-gfx-wardley@0.59.0
  - @labre/affine-inline-comment@0.59.0
  - @labre/affine-inline-footnote@0.59.0
  - @labre/affine-inline-latex@0.59.0
  - @labre/affine-inline-link@0.59.0
  - @labre/affine-inline-mention@0.59.0
  - @labre/affine-inline-preset@0.59.0
  - @labre/affine-inline-reference@0.59.0
  - @labre/affine-model@0.59.0
  - @labre/affine-rich-text@0.59.0
  - @labre/affine-shared@0.59.0
  - @labre/affine-widget-edgeless-auto-connect@0.59.0
  - @labre/affine-widget-edgeless-dragging-area@0.59.0
  - @labre/affine-widget-edgeless-selected-rect@0.59.0
  - @labre/affine-widget-edgeless-toolbar@0.59.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.59.0
  - @labre/affine-widget-frame-title@0.59.0
  - @labre/affine-widget-linked-doc@0.59.0
  - @labre/affine-widget-page-dragging-area@0.59.0
  - @labre/affine-widget-remote-selection@0.59.0
  - @labre/affine-widget-scroll-anchoring@0.59.0
  - @labre/affine-widget-slash-menu@0.59.0
  - @labre/affine-widget-thread-marks@0.59.0
  - @labre/affine-widget-viewport-overlay@0.59.0
  - @labre/global@0.59.0
  - @labre/std@0.59.0
  - @labre/store@0.59.0
  - @labre/sync@0.59.0

## 0.58.0

### Minor Changes

- af9c2ae: The frame panel's cards take the panel's width and the frame's proportions (a portrait frame is capped at a square) and follow the panel when it is resized: a wider panel shows bigger cards, so fewer at once. A double-click on a card's name now opens a field committed once through `canvas.frame.rename`: Enter or leaving the field saves in one undo step, Escape and an unchanged name write nothing, a read-only document opens no field (it was a rich text written on every key). The order still changes by dragging a card, and a double-click on a preview still frames it on the canvas.

  `@labre/affine/host-panels` widens for a host's own slide list: `createFramePreview(std, frame, { fluid: true })` draws the same fluid preview; `createPanelReorderDrag`, `panelReorderGap` and their types are the library panels' drag-to-reorder gesture; `selectionPaneCommands` carries `canvas.frame.rename`, runnable in page mode like `canvas.frame.reorder`. Nothing stored changes.

### Patch Changes

- f080d37: The likeC4 config shipped in the core bundle's `architecture/` keeps LF line endings whatever the release checkout (0.57.0 shipped it in CRLF).
- e5dae42: The architecture map shipped in the core bundle gains `architecture/domain.c4`: each package and folder carries scored business-domain metadata (`domain`, `domain_<id>`), and one `domain-<id>` view per domain.
- Updated dependencies [af9c2ae]
- Updated dependencies [6d784cb]
  - @labre/affine-fragment-frame-panel@0.57.0
  - @labre/affine-fragment-doc-title@0.57.0
  - @labre/affine-block-note@0.57.0
  - @labre/affine-fragment-outline@0.57.0
  - @labre/affine-widget-keyboard-toolbar@0.57.0
  - @labre/affine-block-latex@0.57.0
  - @labre/affine-block-root@0.57.0
  - @labre/affine-widget-drag-handle@0.57.0
  - @labre/affine-widget-note-slicer@0.57.0
  - @labre/affine-block-database@0.57.0
  - @labre/affine-block-data-view@0.57.0
  - @labre/affine-database-editor@0.57.0
  - @labre/affine-widget-toolbar@0.57.0
  - @labre/affine-block-attachment@0.57.0
  - @labre/affine-block-bookmark@0.57.0
  - @labre/affine-block-callout@0.57.0
  - @labre/affine-block-code@0.57.0
  - @labre/affine-block-divider@0.57.0
  - @labre/affine-block-edgeless-text@0.57.0
  - @labre/affine-block-embed@0.57.0
  - @labre/affine-block-embed-doc@0.57.0
  - @labre/affine-block-frame@0.57.0
  - @labre/affine-block-image@0.57.0
  - @labre/affine-block-list@0.57.0
  - @labre/affine-block-paragraph@0.57.0
  - @labre/affine-block-surface@0.57.0
  - @labre/affine-block-surface-ref@0.57.0
  - @labre/affine-block-table@0.57.0
  - @labre/affine-components@0.57.0
  - @labre/data-view@0.57.0
  - @labre/affine-ext-loader@0.57.0
  - @labre/affine-foundation@0.57.0
  - @labre/affine-fragment-adapter-panel@0.57.0
  - @labre/affine-gfx-bpmn@0.57.0
  - @labre/affine-gfx-brush@0.57.0
  - @labre/affine-gfx-c4@0.57.0
  - @labre/affine-gfx-connector@0.57.0
  - @labre/affine-gfx-cynefin-estuarine@0.57.0
  - @labre/affine-gfx-ddd-aggregate@0.57.0
  - @labre/affine-gfx-ddd-context-map@0.57.0
  - @labre/affine-gfx-ddd-core-domain@0.57.0
  - @labre/affine-gfx-ddd-event-storming@0.57.0
  - @labre/affine-gfx-ddd-shared@0.57.0
  - @labre/affine-gfx-edgy@0.57.0
  - @labre/affine-gfx-group@0.57.0
  - @labre/affine-gfx-link@0.57.0
  - @labre/affine-gfx-mindmap@0.57.0
  - @labre/affine-gfx-note@0.57.0
  - @labre/affine-gfx-pointer@0.57.0
  - @labre/affine-gfx-shape@0.57.0
  - @labre/affine-gfx-template@0.57.0
  - @labre/affine-gfx-text@0.57.0
  - @labre/affine-gfx-turbo-renderer@0.57.0
  - @labre/affine-gfx-uml@0.57.0
  - @labre/affine-gfx-wardley@0.57.0
  - @labre/affine-inline-comment@0.57.0
  - @labre/affine-inline-footnote@0.57.0
  - @labre/affine-inline-latex@0.57.0
  - @labre/affine-inline-link@0.57.0
  - @labre/affine-inline-mention@0.57.0
  - @labre/affine-inline-preset@0.57.0
  - @labre/affine-inline-reference@0.57.0
  - @labre/affine-model@0.57.0
  - @labre/affine-rich-text@0.57.0
  - @labre/affine-shared@0.57.0
  - @labre/affine-widget-edgeless-auto-connect@0.57.0
  - @labre/affine-widget-edgeless-dragging-area@0.57.0
  - @labre/affine-widget-edgeless-selected-rect@0.57.0
  - @labre/affine-widget-edgeless-toolbar@0.57.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.57.0
  - @labre/affine-widget-frame-title@0.57.0
  - @labre/affine-widget-linked-doc@0.57.0
  - @labre/affine-widget-page-dragging-area@0.57.0
  - @labre/affine-widget-remote-selection@0.57.0
  - @labre/affine-widget-scroll-anchoring@0.57.0
  - @labre/affine-widget-slash-menu@0.57.0
  - @labre/affine-widget-thread-marks@0.57.0
  - @labre/affine-widget-viewport-overlay@0.57.0
  - @labre/global@0.57.0
  - @labre/std@0.57.0
  - @labre/store@0.57.0
  - @labre/sync@0.57.0

## 0.56.0

### Minor Changes

- 735f157: `@formicoidea/labre-core` now ships the library's architecture map under `architecture/`: the generated `code.c4` (layers, packages and `src/*` folders, with their imports), the hand-written `model.c4` (specification and views) and the `likec4.config.json` that names the likeC4 project `blocksuite` (ADR 0040). Each release carries the map of its own version. A host imports it as the `blocksuite` project (`import { framework } from 'blocksuite'` in its own `.c4` files; the top-level elements are the layers) once it has copied the folder out of `node_modules`, which likeC4 never scans; see "Architecture map" in `docs/integrate/01-install.md`. Nothing changes at runtime: no new export, no new dependency, no stored format change.

### Patch Changes

- Updated dependencies [4b760e7]
  - @labre/store@0.56.0
  - @labre/affine-block-attachment@0.56.0
  - @labre/affine-block-bookmark@0.56.0
  - @labre/affine-block-callout@0.56.0
  - @labre/affine-block-code@0.56.0
  - @labre/affine-block-data-view@0.56.0
  - @labre/affine-block-database@0.56.0
  - @labre/affine-block-divider@0.56.0
  - @labre/affine-block-edgeless-text@0.56.0
  - @labre/affine-block-embed@0.56.0
  - @labre/affine-block-embed-doc@0.56.0
  - @labre/affine-block-frame@0.56.0
  - @labre/affine-block-image@0.56.0
  - @labre/affine-block-latex@0.56.0
  - @labre/affine-block-list@0.56.0
  - @labre/affine-block-note@0.56.0
  - @labre/affine-block-paragraph@0.56.0
  - @labre/affine-block-root@0.56.0
  - @labre/affine-block-surface@0.56.0
  - @labre/affine-block-surface-ref@0.56.0
  - @labre/affine-block-table@0.56.0
  - @labre/affine-components@0.56.0
  - @labre/data-view@0.56.0
  - @labre/affine-database-editor@0.56.0
  - @labre/affine-ext-loader@0.56.0
  - @labre/affine-foundation@0.56.0
  - @labre/affine-fragment-adapter-panel@0.56.0
  - @labre/affine-fragment-doc-title@0.56.0
  - @labre/affine-fragment-frame-panel@0.56.0
  - @labre/affine-fragment-outline@0.56.0
  - @labre/affine-gfx-bpmn@0.56.0
  - @labre/affine-gfx-brush@0.56.0
  - @labre/affine-gfx-connector@0.56.0
  - @labre/affine-gfx-cynefin-estuarine@0.56.0
  - @labre/affine-gfx-ddd-aggregate@0.56.0
  - @labre/affine-gfx-ddd-context-map@0.56.0
  - @labre/affine-gfx-ddd-core-domain@0.56.0
  - @labre/affine-gfx-ddd-event-storming@0.56.0
  - @labre/affine-gfx-ddd-shared@0.56.0
  - @labre/affine-gfx-edgy@0.56.0
  - @labre/affine-gfx-group@0.56.0
  - @labre/affine-gfx-link@0.56.0
  - @labre/affine-gfx-mindmap@0.56.0
  - @labre/affine-gfx-note@0.56.0
  - @labre/affine-gfx-pointer@0.56.0
  - @labre/affine-gfx-shape@0.56.0
  - @labre/affine-gfx-template@0.56.0
  - @labre/affine-gfx-text@0.56.0
  - @labre/affine-gfx-turbo-renderer@0.56.0
  - @labre/affine-gfx-wardley@0.56.0
  - @labre/affine-inline-comment@0.56.0
  - @labre/affine-inline-footnote@0.56.0
  - @labre/affine-inline-latex@0.56.0
  - @labre/affine-inline-link@0.56.0
  - @labre/affine-inline-mention@0.56.0
  - @labre/affine-inline-preset@0.56.0
  - @labre/affine-inline-reference@0.56.0
  - @labre/affine-model@0.56.0
  - @labre/affine-rich-text@0.56.0
  - @labre/affine-shared@0.56.0
  - @labre/affine-widget-drag-handle@0.56.0
  - @labre/affine-widget-edgeless-toolbar@0.56.0
  - @labre/affine-widget-keyboard-toolbar@0.56.0
  - @labre/affine-widget-linked-doc@0.56.0
  - @labre/affine-widget-page-dragging-area@0.56.0
  - @labre/affine-widget-remote-selection@0.56.0
  - @labre/affine-widget-slash-menu@0.56.0
  - @labre/affine-widget-thread-marks@0.56.0
  - @labre/std@0.56.0
  - @labre/affine-widget-toolbar@0.56.0
  - @labre/affine-widget-edgeless-selected-rect@0.56.0
  - @labre/affine-widget-note-slicer@0.56.0
  - @labre/affine-gfx-c4@0.56.0
  - @labre/affine-gfx-uml@0.56.0
  - @labre/affine-widget-edgeless-auto-connect@0.56.0
  - @labre/affine-widget-edgeless-dragging-area@0.56.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.56.0
  - @labre/affine-widget-frame-title@0.56.0
  - @labre/affine-widget-scroll-anchoring@0.56.0
  - @labre/affine-widget-viewport-overlay@0.56.0
  - @labre/global@0.56.0
  - @labre/sync@0.56.0

## 0.55.0

### Patch Changes

- Updated dependencies [c213d34]
  - @labre/data-view@0.55.0
  - @labre/affine-block-data-view@0.55.0
  - @labre/affine-block-database@0.55.0
  - @labre/affine-block-root@0.55.0
  - @labre/affine-database-editor@0.55.0
  - @labre/affine-foundation@0.55.0
  - @labre/affine-fragment-doc-title@0.55.0
  - @labre/affine-widget-keyboard-toolbar@0.55.0
  - @labre/affine-widget-toolbar@0.55.0
  - @labre/affine-block-note@0.55.0
  - @labre/affine-fragment-outline@0.55.0
  - @labre/affine-block-latex@0.55.0
  - @labre/affine-widget-drag-handle@0.55.0
  - @labre/affine-widget-note-slicer@0.55.0
  - @labre/affine-block-attachment@0.55.0
  - @labre/affine-block-bookmark@0.55.0
  - @labre/affine-block-callout@0.55.0
  - @labre/affine-block-code@0.55.0
  - @labre/affine-block-divider@0.55.0
  - @labre/affine-block-edgeless-text@0.55.0
  - @labre/affine-block-embed@0.55.0
  - @labre/affine-block-embed-doc@0.55.0
  - @labre/affine-block-frame@0.55.0
  - @labre/affine-block-image@0.55.0
  - @labre/affine-block-list@0.55.0
  - @labre/affine-block-paragraph@0.55.0
  - @labre/affine-block-surface@0.55.0
  - @labre/affine-block-surface-ref@0.55.0
  - @labre/affine-block-table@0.55.0
  - @labre/affine-components@0.55.0
  - @labre/affine-ext-loader@0.55.0
  - @labre/affine-fragment-adapter-panel@0.55.0
  - @labre/affine-fragment-frame-panel@0.55.0
  - @labre/affine-gfx-bpmn@0.55.0
  - @labre/affine-gfx-brush@0.55.0
  - @labre/affine-gfx-c4@0.55.0
  - @labre/affine-gfx-connector@0.55.0
  - @labre/affine-gfx-cynefin-estuarine@0.55.0
  - @labre/affine-gfx-ddd-aggregate@0.55.0
  - @labre/affine-gfx-ddd-context-map@0.55.0
  - @labre/affine-gfx-ddd-core-domain@0.55.0
  - @labre/affine-gfx-ddd-event-storming@0.55.0
  - @labre/affine-gfx-ddd-shared@0.55.0
  - @labre/affine-gfx-edgy@0.55.0
  - @labre/affine-gfx-group@0.55.0
  - @labre/affine-gfx-link@0.55.0
  - @labre/affine-gfx-mindmap@0.55.0
  - @labre/affine-gfx-note@0.55.0
  - @labre/affine-gfx-pointer@0.55.0
  - @labre/affine-gfx-shape@0.55.0
  - @labre/affine-gfx-template@0.55.0
  - @labre/affine-gfx-text@0.55.0
  - @labre/affine-gfx-turbo-renderer@0.55.0
  - @labre/affine-gfx-uml@0.55.0
  - @labre/affine-gfx-wardley@0.55.0
  - @labre/affine-inline-comment@0.55.0
  - @labre/affine-inline-footnote@0.55.0
  - @labre/affine-inline-latex@0.55.0
  - @labre/affine-inline-link@0.55.0
  - @labre/affine-inline-mention@0.55.0
  - @labre/affine-inline-preset@0.55.0
  - @labre/affine-inline-reference@0.55.0
  - @labre/affine-model@0.55.0
  - @labre/affine-rich-text@0.55.0
  - @labre/affine-shared@0.55.0
  - @labre/affine-widget-edgeless-auto-connect@0.55.0
  - @labre/affine-widget-edgeless-dragging-area@0.55.0
  - @labre/affine-widget-edgeless-selected-rect@0.55.0
  - @labre/affine-widget-edgeless-toolbar@0.55.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.55.0
  - @labre/affine-widget-frame-title@0.55.0
  - @labre/affine-widget-linked-doc@0.55.0
  - @labre/affine-widget-page-dragging-area@0.55.0
  - @labre/affine-widget-remote-selection@0.55.0
  - @labre/affine-widget-scroll-anchoring@0.55.0
  - @labre/affine-widget-slash-menu@0.55.0
  - @labre/affine-widget-thread-marks@0.55.0
  - @labre/affine-widget-viewport-overlay@0.55.0
  - @labre/global@0.55.0
  - @labre/std@0.55.0
  - @labre/store@0.55.0
  - @labre/sync@0.55.0

## 0.54.0

### Patch Changes

- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5941027]
- Updated dependencies [5d40ad2]
  - @labre/affine-widget-linked-doc@0.54.0
  - @labre/affine-block-surface@0.54.0
  - @labre/affine-shared@0.54.0
  - @labre/affine-components@0.54.0
  - @labre/data-view@0.54.0
  - @labre/affine-gfx-bpmn@0.54.0
  - @labre/affine-gfx-c4@0.54.0
  - @labre/affine-gfx-cynefin-estuarine@0.54.0
  - @labre/affine-gfx-ddd-context-map@0.54.0
  - @labre/affine-gfx-ddd-core-domain@0.54.0
  - @labre/affine-gfx-ddd-event-storming@0.54.0
  - @labre/affine-gfx-edgy@0.54.0
  - @labre/affine-gfx-shape@0.54.0
  - @labre/affine-gfx-uml@0.54.0
  - @labre/affine-gfx-wardley@0.54.0
  - @labre/affine-widget-edgeless-auto-connect@0.54.0
  - @labre/affine-widget-edgeless-selected-rect@0.54.0
  - @labre/affine-widget-keyboard-toolbar@0.54.0
  - @labre/affine-block-frame@0.54.0
  - @labre/affine-database-editor@0.54.0
  - @labre/affine-block-database@0.54.0
  - @labre/affine-block-data-view@0.54.0
  - @labre/affine-block-embed-doc@0.54.0
  - @labre/affine-inline-reference@0.54.0
  - @labre/affine-inline-link@0.54.0
  - @labre/affine-widget-thread-marks@0.54.0
  - @labre/affine-widget-toolbar@0.54.0
  - @labre/affine-block-root@0.54.0
  - @labre/affine-block-attachment@0.54.0
  - @labre/affine-block-bookmark@0.54.0
  - @labre/affine-block-edgeless-text@0.54.0
  - @labre/affine-block-embed@0.54.0
  - @labre/affine-block-image@0.54.0
  - @labre/affine-block-note@0.54.0
  - @labre/affine-block-surface-ref@0.54.0
  - @labre/affine-fragment-doc-title@0.54.0
  - @labre/affine-fragment-frame-panel@0.54.0
  - @labre/affine-gfx-brush@0.54.0
  - @labre/affine-gfx-connector@0.54.0
  - @labre/affine-gfx-ddd-aggregate@0.54.0
  - @labre/affine-gfx-ddd-shared@0.54.0
  - @labre/affine-gfx-group@0.54.0
  - @labre/affine-gfx-link@0.54.0
  - @labre/affine-gfx-mindmap@0.54.0
  - @labre/affine-gfx-note@0.54.0
  - @labre/affine-gfx-pointer@0.54.0
  - @labre/affine-gfx-template@0.54.0
  - @labre/affine-gfx-text@0.54.0
  - @labre/affine-widget-drag-handle@0.54.0
  - @labre/affine-widget-edgeless-dragging-area@0.54.0
  - @labre/affine-widget-edgeless-toolbar@0.54.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.54.0
  - @labre/affine-widget-frame-title@0.54.0
  - @labre/affine-widget-note-slicer@0.54.0
  - @labre/affine-widget-remote-selection@0.54.0
  - @labre/affine-block-callout@0.54.0
  - @labre/affine-block-code@0.54.0
  - @labre/affine-block-divider@0.54.0
  - @labre/affine-block-latex@0.54.0
  - @labre/affine-block-list@0.54.0
  - @labre/affine-block-paragraph@0.54.0
  - @labre/affine-block-table@0.54.0
  - @labre/affine-foundation@0.54.0
  - @labre/affine-fragment-adapter-panel@0.54.0
  - @labre/affine-fragment-outline@0.54.0
  - @labre/affine-inline-comment@0.54.0
  - @labre/affine-inline-footnote@0.54.0
  - @labre/affine-inline-latex@0.54.0
  - @labre/affine-inline-mention@0.54.0
  - @labre/affine-inline-preset@0.54.0
  - @labre/affine-rich-text@0.54.0
  - @labre/affine-widget-page-dragging-area@0.54.0
  - @labre/affine-widget-scroll-anchoring@0.54.0
  - @labre/affine-widget-slash-menu@0.54.0
  - @labre/affine-widget-viewport-overlay@0.54.0
  - @labre/affine-ext-loader@0.54.0
  - @labre/affine-gfx-turbo-renderer@0.54.0
  - @labre/affine-model@0.54.0
  - @labre/global@0.54.0
  - @labre/std@0.54.0
  - @labre/store@0.54.0
  - @labre/sync@0.54.0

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

- Updated dependencies [3d9e204]
  - @labre/affine-shared@0.53.0
  - @labre/affine-widget-thread-marks@0.53.0
  - @labre/affine-block-attachment@0.53.0
  - @labre/affine-block-bookmark@0.53.0
  - @labre/affine-block-callout@0.53.0
  - @labre/affine-block-code@0.53.0
  - @labre/affine-block-data-view@0.53.0
  - @labre/affine-block-database@0.53.0
  - @labre/affine-block-divider@0.53.0
  - @labre/affine-block-edgeless-text@0.53.0
  - @labre/affine-block-embed@0.53.0
  - @labre/affine-block-embed-doc@0.53.0
  - @labre/affine-block-frame@0.53.0
  - @labre/affine-block-image@0.53.0
  - @labre/affine-block-latex@0.53.0
  - @labre/affine-block-list@0.53.0
  - @labre/affine-block-note@0.53.0
  - @labre/affine-block-paragraph@0.53.0
  - @labre/affine-block-root@0.53.0
  - @labre/affine-block-surface@0.53.0
  - @labre/affine-block-surface-ref@0.53.0
  - @labre/affine-block-table@0.53.0
  - @labre/affine-components@0.53.0
  - @labre/data-view@0.53.0
  - @labre/affine-database-editor@0.53.0
  - @labre/affine-foundation@0.53.0
  - @labre/affine-fragment-adapter-panel@0.53.0
  - @labre/affine-fragment-doc-title@0.53.0
  - @labre/affine-fragment-frame-panel@0.53.0
  - @labre/affine-fragment-outline@0.53.0
  - @labre/affine-gfx-bpmn@0.53.0
  - @labre/affine-gfx-brush@0.53.0
  - @labre/affine-gfx-c4@0.53.0
  - @labre/affine-gfx-connector@0.53.0
  - @labre/affine-gfx-cynefin-estuarine@0.53.0
  - @labre/affine-gfx-ddd-aggregate@0.53.0
  - @labre/affine-gfx-ddd-context-map@0.53.0
  - @labre/affine-gfx-ddd-core-domain@0.53.0
  - @labre/affine-gfx-ddd-event-storming@0.53.0
  - @labre/affine-gfx-ddd-shared@0.53.0
  - @labre/affine-gfx-edgy@0.53.0
  - @labre/affine-gfx-group@0.53.0
  - @labre/affine-gfx-link@0.53.0
  - @labre/affine-gfx-mindmap@0.53.0
  - @labre/affine-gfx-note@0.53.0
  - @labre/affine-gfx-pointer@0.53.0
  - @labre/affine-gfx-shape@0.53.0
  - @labre/affine-gfx-template@0.53.0
  - @labre/affine-gfx-text@0.53.0
  - @labre/affine-gfx-uml@0.53.0
  - @labre/affine-gfx-wardley@0.53.0
  - @labre/affine-inline-comment@0.53.0
  - @labre/affine-inline-footnote@0.53.0
  - @labre/affine-inline-latex@0.53.0
  - @labre/affine-inline-link@0.53.0
  - @labre/affine-inline-mention@0.53.0
  - @labre/affine-inline-preset@0.53.0
  - @labre/affine-inline-reference@0.53.0
  - @labre/affine-rich-text@0.53.0
  - @labre/affine-widget-drag-handle@0.53.0
  - @labre/affine-widget-edgeless-auto-connect@0.53.0
  - @labre/affine-widget-edgeless-dragging-area@0.53.0
  - @labre/affine-widget-edgeless-selected-rect@0.53.0
  - @labre/affine-widget-edgeless-toolbar@0.53.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.53.0
  - @labre/affine-widget-frame-title@0.53.0
  - @labre/affine-widget-keyboard-toolbar@0.53.0
  - @labre/affine-widget-linked-doc@0.53.0
  - @labre/affine-widget-note-slicer@0.53.0
  - @labre/affine-widget-page-dragging-area@0.53.0
  - @labre/affine-widget-remote-selection@0.53.0
  - @labre/affine-widget-scroll-anchoring@0.53.0
  - @labre/affine-widget-slash-menu@0.53.0
  - @labre/affine-widget-toolbar@0.53.0
  - @labre/affine-widget-viewport-overlay@0.53.0
  - @labre/affine-ext-loader@0.53.0
  - @labre/affine-gfx-turbo-renderer@0.53.0
  - @labre/affine-model@0.53.0
  - @labre/global@0.53.0
  - @labre/std@0.53.0
  - @labre/store@0.53.0
  - @labre/sync@0.53.0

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

- Updated dependencies [2124f31]
  - @labre/affine-shared@0.52.0
  - @labre/affine-block-surface@0.52.0
  - @labre/affine-widget-thread-marks@0.52.0
  - @labre/affine-block-attachment@0.52.0
  - @labre/affine-block-bookmark@0.52.0
  - @labre/affine-block-callout@0.52.0
  - @labre/affine-block-code@0.52.0
  - @labre/affine-block-data-view@0.52.0
  - @labre/affine-block-database@0.52.0
  - @labre/affine-block-divider@0.52.0
  - @labre/affine-block-edgeless-text@0.52.0
  - @labre/affine-block-embed@0.52.0
  - @labre/affine-block-embed-doc@0.52.0
  - @labre/affine-block-frame@0.52.0
  - @labre/affine-block-image@0.52.0
  - @labre/affine-block-latex@0.52.0
  - @labre/affine-block-list@0.52.0
  - @labre/affine-block-note@0.52.0
  - @labre/affine-block-paragraph@0.52.0
  - @labre/affine-block-root@0.52.0
  - @labre/affine-block-surface-ref@0.52.0
  - @labre/affine-block-table@0.52.0
  - @labre/affine-components@0.52.0
  - @labre/data-view@0.52.0
  - @labre/affine-database-editor@0.52.0
  - @labre/affine-foundation@0.52.0
  - @labre/affine-fragment-adapter-panel@0.52.0
  - @labre/affine-fragment-doc-title@0.52.0
  - @labre/affine-fragment-frame-panel@0.52.0
  - @labre/affine-fragment-outline@0.52.0
  - @labre/affine-gfx-bpmn@0.52.0
  - @labre/affine-gfx-brush@0.52.0
  - @labre/affine-gfx-c4@0.52.0
  - @labre/affine-gfx-connector@0.52.0
  - @labre/affine-gfx-cynefin-estuarine@0.52.0
  - @labre/affine-gfx-ddd-aggregate@0.52.0
  - @labre/affine-gfx-ddd-context-map@0.52.0
  - @labre/affine-gfx-ddd-core-domain@0.52.0
  - @labre/affine-gfx-ddd-event-storming@0.52.0
  - @labre/affine-gfx-ddd-shared@0.52.0
  - @labre/affine-gfx-edgy@0.52.0
  - @labre/affine-gfx-group@0.52.0
  - @labre/affine-gfx-link@0.52.0
  - @labre/affine-gfx-mindmap@0.52.0
  - @labre/affine-gfx-note@0.52.0
  - @labre/affine-gfx-pointer@0.52.0
  - @labre/affine-gfx-shape@0.52.0
  - @labre/affine-gfx-template@0.52.0
  - @labre/affine-gfx-text@0.52.0
  - @labre/affine-gfx-uml@0.52.0
  - @labre/affine-gfx-wardley@0.52.0
  - @labre/affine-inline-comment@0.52.0
  - @labre/affine-inline-footnote@0.52.0
  - @labre/affine-inline-latex@0.52.0
  - @labre/affine-inline-link@0.52.0
  - @labre/affine-inline-mention@0.52.0
  - @labre/affine-inline-preset@0.52.0
  - @labre/affine-inline-reference@0.52.0
  - @labre/affine-rich-text@0.52.0
  - @labre/affine-widget-drag-handle@0.52.0
  - @labre/affine-widget-edgeless-auto-connect@0.52.0
  - @labre/affine-widget-edgeless-dragging-area@0.52.0
  - @labre/affine-widget-edgeless-selected-rect@0.52.0
  - @labre/affine-widget-edgeless-toolbar@0.52.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.52.0
  - @labre/affine-widget-frame-title@0.52.0
  - @labre/affine-widget-keyboard-toolbar@0.52.0
  - @labre/affine-widget-linked-doc@0.52.0
  - @labre/affine-widget-note-slicer@0.52.0
  - @labre/affine-widget-page-dragging-area@0.52.0
  - @labre/affine-widget-remote-selection@0.52.0
  - @labre/affine-widget-scroll-anchoring@0.52.0
  - @labre/affine-widget-slash-menu@0.52.0
  - @labre/affine-widget-toolbar@0.52.0
  - @labre/affine-widget-viewport-overlay@0.52.0
  - @labre/affine-ext-loader@0.52.0
  - @labre/affine-gfx-turbo-renderer@0.52.0
  - @labre/affine-model@0.52.0
  - @labre/global@0.52.0
  - @labre/std@0.52.0
  - @labre/store@0.52.0
  - @labre/sync@0.52.0

## 0.51.0

### Minor Changes

- e043634: Readers run on a server, with no DOM and no editor (ADR 0012, P3 as amended).

  - New editor-free subpaths: `@formicoidea/labre-core/interchange` (the interchange registry types, `InterchangeImportError`, `parseSvgSketch`, `sanitizeSvg`, `readXml` and its DOM-shaped view `XmlElement`) and `./interchange` in the bpmn, c4, uml and wardley framework bundles (their import capabilities and the exporters that need no editor). Together about 350 KiB minified; they load under plain Node ESM and Deno. Also `./model/headless` and `./shared/headless` in core, which they import.
  - The BPMN reader and the SVG sketch no longer use `DOMParser` or DOMPurify. BPMN reads in linear time (2 000 tasks: 235 ms under Node). A `DOCTYPE` is skipped and no entity it declares is expanded or fetched; a declared `&name;` stays those characters where a DOM used to refuse the file or expand it.
  - `sanitizeSvg` is an allow-list on the read tree and returns an `XmlElement` instead of a DOM `Element` (same members the readers used: `localName`, `namespaceURI`, `attributes`, `getAttribute`, `children`, `childNodes`, `textContent`, `parentElement`, `querySelector(All)` for compound selectors). It removes every `on*` attribute, every `javascript:`, `vbscript:` or `data:` value (an inline PNG, JPEG, GIF or WebP on `<image>` excepted), every `url()` that is not a `#ref`, `<use>`, `<foreignObject>`, `<script>` and the animation elements, and cuts what is nested past 256 levels. An id such as `links` is kept (no DOM, nothing to clobber).
  - `decodeDrawio` refuses a `<diagram>` that inflates past 20 MiB (`DRAWIO_MAX_INFLATED_BYTES`), reading the stream with a count instead of buffering it, and an import over the host's `FileSizeLimitProvider` limit is refused before the file is read.
  - Constants that lived beside element classes in `@labre/affine-model` moved to `consts.ts` files (UML frame, fragment, partition and region bands, the UML diagram kind, BPMN pool bands, shape text padding); every existing export path still exports them.
  - `xml-reader` moved from the UML package to the surface package; UML still exports the same names.
  - `scripts/build-bundles.mjs` (red zone, one conditional line): a framework bundle's `exports` gains `./interchange` when the package declares it.
  - New translation keys: `com.labre.interchange.import.too-large`, `com.labre.interchange.svg.too-deep`, `com.labre.uml.import.drawio.error.no-decompression`, `com.labre.uml.import.drawio.error.empty-diagram`, `com.labre.uml.import.drawio.error.bad-payload`, `com.labre.uml.import.drawio.error.too-large`.

- e043634: The exports of a view, as one list a host draws in one "Export…" menu. `getViewExports(std, mode?)` (`@labre/affine/host-panels`) returns the view actions of section `'export'`; each resolves `runViewAction` with `{ file }` and downloads nothing (the palette path still downloads). New view actions: `page.export.markdown` and `page.export.html` in both views (the page through the existing adapters, a zip with an `assets/` folder when it holds images or files), `canvas.export.svg` (the whole canvas as vector SVG through the board export's renderer replay; notes, frames, images and embeds are not drawn), and one `canvas.export.<framework>.<format>` per `*:export` capability a framework registered — `canvas.export.bpmn.bpmn`, `canvas.export.c4.mermaid`, `canvas.export.uml.plantuml`, `canvas.export.uml.xmi`, `canvas.export.wardley.owm` — derived from the interchange registry (so the framework's flag decides), listed while the board holds that framework's elements, writing the whole board and reporting the framework's telemetry (element `canvas:export-<format>`). `ViewAction` gains an optional `labelParams`. `MarkdownTransformer.docFile` and `HtmlTransformer.docFile` return the file `exportDoc` downloads, whose name is now sanitised. New keys: `com.labre.command.page.export.markdown`, `com.labre.command.page.export.markdown.description`, `com.labre.command.page.export.html`, `com.labre.command.page.export.html.description`, `com.labre.command.canvas.export.svg`, `com.labre.command.canvas.export.svg.description`, `com.labre.command.canvas.export.interchange` (`{{framework}}`, `{{extension}}`), `com.labre.command.canvas.export.interchange.warnings`.

### Patch Changes

- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
  - @labre/affine-shared@0.51.0
  - @labre/affine-block-image@0.51.0
  - @labre/affine-block-attachment@0.51.0
  - @labre/affine-gfx-note@0.51.0
  - @labre/affine-widget-keyboard-toolbar@0.51.0
  - @labre/affine-block-surface@0.51.0
  - @labre/affine-gfx-uml@0.51.0
  - @labre/affine-block-frame@0.51.0
  - @labre/affine-gfx-template@0.51.0
  - @labre/affine-model@0.51.0
  - @labre/affine-widget-drag-handle@0.51.0
  - @labre/affine-gfx-bpmn@0.51.0
  - @labre/affine-gfx-wardley@0.51.0
  - @labre/affine-gfx-c4@0.51.0
  - @labre/affine-inline-link@0.51.0
  - @labre/affine-inline-footnote@0.51.0
  - @labre/affine-block-bookmark@0.51.0
  - @labre/affine-block-embed@0.51.0
  - @labre/affine-block-root@0.51.0
  - @labre/affine-block-table@0.51.0
  - @labre/affine-block-database@0.51.0
  - @labre/affine-widget-linked-doc@0.51.0
  - @labre/affine-block-callout@0.51.0
  - @labre/affine-block-code@0.51.0
  - @labre/affine-block-data-view@0.51.0
  - @labre/affine-block-divider@0.51.0
  - @labre/affine-block-edgeless-text@0.51.0
  - @labre/affine-block-embed-doc@0.51.0
  - @labre/affine-block-latex@0.51.0
  - @labre/affine-block-list@0.51.0
  - @labre/affine-block-note@0.51.0
  - @labre/affine-block-paragraph@0.51.0
  - @labre/affine-block-surface-ref@0.51.0
  - @labre/affine-components@0.51.0
  - @labre/data-view@0.51.0
  - @labre/affine-database-editor@0.51.0
  - @labre/affine-foundation@0.51.0
  - @labre/affine-fragment-adapter-panel@0.51.0
  - @labre/affine-fragment-doc-title@0.51.0
  - @labre/affine-fragment-frame-panel@0.51.0
  - @labre/affine-fragment-outline@0.51.0
  - @labre/affine-gfx-brush@0.51.0
  - @labre/affine-gfx-connector@0.51.0
  - @labre/affine-gfx-cynefin-estuarine@0.51.0
  - @labre/affine-gfx-ddd-aggregate@0.51.0
  - @labre/affine-gfx-ddd-context-map@0.51.0
  - @labre/affine-gfx-ddd-core-domain@0.51.0
  - @labre/affine-gfx-ddd-event-storming@0.51.0
  - @labre/affine-gfx-ddd-shared@0.51.0
  - @labre/affine-gfx-edgy@0.51.0
  - @labre/affine-gfx-group@0.51.0
  - @labre/affine-gfx-link@0.51.0
  - @labre/affine-gfx-mindmap@0.51.0
  - @labre/affine-gfx-pointer@0.51.0
  - @labre/affine-gfx-shape@0.51.0
  - @labre/affine-gfx-text@0.51.0
  - @labre/affine-inline-comment@0.51.0
  - @labre/affine-inline-latex@0.51.0
  - @labre/affine-inline-mention@0.51.0
  - @labre/affine-inline-preset@0.51.0
  - @labre/affine-inline-reference@0.51.0
  - @labre/affine-rich-text@0.51.0
  - @labre/affine-widget-edgeless-auto-connect@0.51.0
  - @labre/affine-widget-edgeless-dragging-area@0.51.0
  - @labre/affine-widget-edgeless-selected-rect@0.51.0
  - @labre/affine-widget-edgeless-toolbar@0.51.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.51.0
  - @labre/affine-widget-frame-title@0.51.0
  - @labre/affine-widget-note-slicer@0.51.0
  - @labre/affine-widget-page-dragging-area@0.51.0
  - @labre/affine-widget-remote-selection@0.51.0
  - @labre/affine-widget-scroll-anchoring@0.51.0
  - @labre/affine-widget-slash-menu@0.51.0
  - @labre/affine-widget-toolbar@0.51.0
  - @labre/affine-widget-viewport-overlay@0.51.0
  - @labre/affine-ext-loader@0.51.0
  - @labre/affine-gfx-turbo-renderer@0.51.0
  - @labre/global@0.51.0
  - @labre/std@0.51.0
  - @labre/store@0.51.0
  - @labre/sync@0.51.0

## 0.50.0

### Patch Changes

- Updated dependencies [f3582d9]
- Updated dependencies [f3582d9]
- Updated dependencies [f3582d9]
- Updated dependencies [f3582d9]
  - @labre/data-view@0.50.0
  - @labre/affine-components@0.50.0
  - @labre/affine-gfx-wardley@0.50.0
  - @labre/affine-gfx-bpmn@0.50.0
  - @labre/affine-gfx-c4@0.50.0
  - @labre/affine-gfx-cynefin-estuarine@0.50.0
  - @labre/affine-gfx-ddd-context-map@0.50.0
  - @labre/affine-gfx-ddd-core-domain@0.50.0
  - @labre/affine-gfx-ddd-event-storming@0.50.0
  - @labre/affine-gfx-edgy@0.50.0
  - @labre/affine-model@0.50.0
  - @labre/affine-database-editor@0.50.0
  - @labre/affine-shared@0.50.0
  - @labre/affine-block-data-view@0.50.0
  - @labre/affine-block-database@0.50.0
  - @labre/affine-block-root@0.50.0
  - @labre/affine-foundation@0.50.0
  - @labre/affine-fragment-doc-title@0.50.0
  - @labre/affine-widget-keyboard-toolbar@0.50.0
  - @labre/affine-block-attachment@0.50.0
  - @labre/affine-block-bookmark@0.50.0
  - @labre/affine-block-callout@0.50.0
  - @labre/affine-block-code@0.50.0
  - @labre/affine-block-divider@0.50.0
  - @labre/affine-block-edgeless-text@0.50.0
  - @labre/affine-block-embed@0.50.0
  - @labre/affine-block-embed-doc@0.50.0
  - @labre/affine-block-frame@0.50.0
  - @labre/affine-block-image@0.50.0
  - @labre/affine-block-latex@0.50.0
  - @labre/affine-block-list@0.50.0
  - @labre/affine-block-note@0.50.0
  - @labre/affine-block-paragraph@0.50.0
  - @labre/affine-block-surface@0.50.0
  - @labre/affine-block-surface-ref@0.50.0
  - @labre/affine-block-table@0.50.0
  - @labre/affine-fragment-adapter-panel@0.50.0
  - @labre/affine-fragment-frame-panel@0.50.0
  - @labre/affine-fragment-outline@0.50.0
  - @labre/affine-gfx-brush@0.50.0
  - @labre/affine-gfx-connector@0.50.0
  - @labre/affine-gfx-group@0.50.0
  - @labre/affine-gfx-link@0.50.0
  - @labre/affine-gfx-mindmap@0.50.0
  - @labre/affine-gfx-note@0.50.0
  - @labre/affine-gfx-pointer@0.50.0
  - @labre/affine-gfx-shape@0.50.0
  - @labre/affine-gfx-template@0.50.0
  - @labre/affine-gfx-text@0.50.0
  - @labre/affine-inline-footnote@0.50.0
  - @labre/affine-inline-latex@0.50.0
  - @labre/affine-inline-link@0.50.0
  - @labre/affine-inline-preset@0.50.0
  - @labre/affine-inline-reference@0.50.0
  - @labre/affine-rich-text@0.50.0
  - @labre/affine-widget-drag-handle@0.50.0
  - @labre/affine-widget-edgeless-auto-connect@0.50.0
  - @labre/affine-widget-edgeless-dragging-area@0.50.0
  - @labre/affine-widget-edgeless-selected-rect@0.50.0
  - @labre/affine-widget-edgeless-toolbar@0.50.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.50.0
  - @labre/affine-widget-frame-title@0.50.0
  - @labre/affine-widget-linked-doc@0.50.0
  - @labre/affine-widget-note-slicer@0.50.0
  - @labre/affine-widget-remote-selection@0.50.0
  - @labre/affine-widget-slash-menu@0.50.0
  - @labre/affine-widget-toolbar@0.50.0
  - @labre/affine-gfx-ddd-aggregate@0.50.0
  - @labre/affine-gfx-ddd-shared@0.50.0
  - @labre/affine-gfx-uml@0.50.0
  - @labre/affine-inline-comment@0.50.0
  - @labre/affine-inline-mention@0.50.0
  - @labre/affine-widget-page-dragging-area@0.50.0
  - @labre/affine-widget-scroll-anchoring@0.50.0
  - @labre/affine-widget-viewport-overlay@0.50.0
  - @labre/affine-ext-loader@0.50.0
  - @labre/affine-gfx-turbo-renderer@0.50.0
  - @labre/global@0.50.0
  - @labre/std@0.50.0
  - @labre/store@0.50.0
  - @labre/sync@0.50.0

## 0.49.0

### Minor Changes

- 651ffab: New bundle `@formicoidea/labre-core-database`, built from the new package `@labre/affine-database-editor` (ADR 0035 §4). It will hold the database editing chrome (the view bar, the full-page database, the creation entries); in this release its two extensions are registered but empty, so a host can wire them now: `DatabaseEditorViewExtension` always, `DatabaseEditorToolingViewExtension` under the `database` flag, both listed in `coreDatabaseBundle.extensions` from its `./descriptor`. The bundle depends on the exact `@formicoidea/labre-core` version and nothing else; core never imports it, and keeps rendering and editing every stored database without it. The `database` flag stays in core's `flags.ts`. `@labre/affine/frameworks` gains the data-only list `EDITOR_BUNDLES`; the umbrella registers both extensions, so the playground and the integration suite run them. Every other published bundle is unchanged.
- 651ffab: Two new database views, Gallery and List (ADR 0035 §1, issues B6 and B7), stored under the modes `gallery` and `list`. A gallery draws one card per row, its title then its visible properties; a list draws one line per row, the title on the left and the visible properties as chips on the right (an empty value draws no chip; on a narrow screen the chips wrap under the title). Both are the table transposed, not a new drawing: every value is drawn and edited by the cell renderer a table cell mounts, with the table's tag menu, date picker and inputs, and while a value edits the rows hold still as in a table. Per-view visibility is stored as table and kanban store it, `columns[].hide`, and the view's Properties popover hides, shows and reorders; filter, sort and search are the engine's. "New page" adds a row at the end and opens it; a click on a card or a row outside its values, or on its open button, opens the row through the detail panel, as the table and kanban open buttons do. A new gallery or list shows the title only, as in Notion; switching a table, a board or a calendar to a gallery or a list (and back to a table or a board) keeps the filter and the sort. One UI serves desktop and mobile (44px rows on a touch screen); editing on mobile follows the block's read-only state. A card has no cover image yet. Nothing is written when a stored gallery or list view is drawn. A value a hosted source has not delivered yet draws the table's skeleton and cannot be edited over; a source whose rows are documents titles its cards and rows through `titleOf`, as its table does.

  The database block registers both presets and gives them the table's toolbar (filter, sort, search, view options, New). New key `com.labre.data-view.new-page` ("New page", `@labre/data-view/translations`); the open button reuses `com.labre.open-doc.open`. `<dv-standalone-cell>` gains an optional `onEditingChange(editing)` callback, told when its editor opens and closes.

  A host older than this version meeting a stored `gallery` or `list` view takes its unknown-view path (ADR 0035 §6).

- 651ffab: Grouping on every database layout, hidden and folded groups, and "Open pages in" (ADR 0035 §8, issue B8; no new stored field).

  Gallery and List now group like Table and Board, from the same stored `groupBy` and `groupProperties`: View settings → Group picks the property, each group is drawn under the table's group header (name, count, "+" adding a page into the group, a menu), and switching a layout into a gallery or a list keeps the grouping. In every layout a group can be hidden for everyone ("Hide group" in its menu, or its eye in the Group settings), which writes the existing `groupProperties[].hide`; hidden groups are listed at the end of the view, each with "Show group" (no button on a read-only view). A group can also be folded: a personal state kept in `localStorage` on this device, never in the document; a Board column folds to its header. The table's fold moves from `sessionStorage` to that store, so a fold made before this version is not restored once.

  View settings gain "Open pages in" (side peek, center peek, full page) when the source's rows are documents (`rowsAreDocuments`): it writes the view's optional `openIn` on the pick, never when the pick changes nothing and never on load; absent reads side peek. New exports in `@labre/data-view`: `viewOpenIn`, `viewOpenInSet`, `rowsArePages`, `DEFAULT_OPEN_IN`; `GroupTrait` gains `visibleGroups# @labre/affine, `hiddenGroups# @labre/affine, `groupsCanHide`, `groupHideSet`, `collapsed# @labre/affine and `collapsedSet`, and its ops two optional members, `groupHidden`and`groupHideSet`. `popViewOptions`and`popGroupSetting` take an optional wording resolver as their last argument.

  New keys, English fallbacks in `@labre/data-view/translations`: `com.labre.data-view.group.hide` ("Hide group"), `.group.show` ("Show group"), `.group.hidden` ("Hidden groups"), `.group.collapse` ("Collapse group"), `.group.expand` ("Expand group"), `com.labre.data-view.open-in` ("Open pages in"), `.open-in.side` ("Side peek"), `.open-in.center` ("Center peek"), `.open-in.full` ("Full page").

- 651ffab: Three database seams and option edits from the title band (ADR 0035 §9a to §9c, issues B9, B10, B12). `DatabaseOpenRowExtension({ open })` (`@labre/affine/blocks/database`) receives every row a view opens when the source's rows are documents, with the view's stored `openIn` as `mode` (`side` when absent) and `newTab` for a Ctrl/Cmd click; without it, rows open in the detail panel as before. The view options' "Properties" asks `PropertiesPanelExtension` with `scope: 'source'`, and the bundle's `affine-database-properties-panel` element draws the view's properties list for the host to mount where it wants; without the seam, the popover stays. `DataSourcePickerExtension({ list, createDatabase?, createSource? })` (`@labre/affine/shared/services`) adds a "Linked view of a database" slash entry that inserts a view of an existing source (`popDataSourcePicker` in `@labre/core-database/view`); registered without `createDatabase`, "Table View" and "Kanban View" leave the slash menu, with it they ask the host for a new database. `TitleBandService.setData?` and `TitleBandProperty.dataWritable?` let a select chip create and rename options. New keys: `com.labre.database.properties-panel.{title,show-all,hide-all,unavailable}`, `com.labre.database.picker.{title,new-source,new-database,empty}`, `com.labre.database.slash.linked-view` and `.linked-view.description`. Nothing is written on load.
- 651ffab: Hosted database sources (ADR 0035 §7, §9e, §9f; issues B1, B2, B15).

  `HostedDataSourceBase(hostModel, resolveSource?)` replaces `ExternalDataSourceBase(model)`, which stays exported as an alias with the same one-argument constructor: a 0.48 host source compiles and reads its rows unchanged. The views stay in `hostModel.props.views`; with `resolveSource`, each view reads the source its stored `sourceId` names (absent: the host's implicit source), `resolveSource` returning `{ schema, rows }` (the `affine:database` block that owns the source's schema and a signal of its row ids). The data layer answers for the current view's source (`source# @labre/affine, `schema# @labre/affine, `rows# @labre/affine); a source the host cannot resolve (`null`, `sourceMissing# @labre/affine) draws "Source not found" under the database title and its view bar instead of the view, never an error, and nothing is rewritten. Without `resolveSource`, every view reads the block itself, as in 0.48. `HostedSource` and `ResolveHostedSource` are exported.

  Cell hydration, a widening of the data-source contract: `cellStatus(rowId, propertyId)` (`ready`, `pending`, `error`), `valuesState# @labre/affine (`{ status: 'loading' | 'ready' | 'error', since }`) and an optional `retryValues()`, `ready`by default on`DataSourceBase`, so the inline source and every 0.48 host source are unchanged. A pending cell draws a skeleton and a failed one stays empty in every table and kanban cell (desktop, virtual and mobile); neither mounts its editor, and `Cell.valueSet`/`jsonValueSet` do nothing on them, so no paste, fill or drop writes over an undelivered value. Group counts and column statistics show "…" until values are ready; a banner says values are still loading after 3 s (`com.labre.database.values.loading`) and, on error, that they could not be loaded (`com.labre.database.values.error`) with Retry (`com.labre.resource.status.retry`, the existing word) when the source offers `retryValues`. New exports in `@labre/data-view`: `CellStatus`, `ValuesState`, `ValuesStatus`, `DataSourceHydration`, `cellStatusOf`, `valuesStateOf`, `valuesReady`, `valuesBannerOf`, `VALUES_READY`, `VALUES_SLOW_AFTER_MS`, `VALUES_PENDING_MARK`, `renderCellStatus`; `Cell`gains an optional`status# @labre/affine; `DataViewRendererConfig` an optional `viewPlaceholder`.

  Rows that are documents: a hosted source overrides `rowsAreDocuments`, answers titles from its own store with `titleOf(rowId)` and returns the new `hostedTitleColumnConfig` from `propertyMetaGet('title')`: the title column keeps its `title` type and fixed rules, its value is a plain string drawn and edited by the plain-text cell, and no row's document is loaded to draw it.

  New keys, English fallbacks in `@labre/affine-block-database/translations` (`DATABASE_WORDINGS`, a new entry point): `com.labre.database.source-missing`, `com.labre.database.source-missing.hint`, `com.labre.database.values.loading` and `com.labre.database.values.error`.

- 651ffab: Two additions for a host that backs a database with its own pages (ADR 0035, amendment of 2026-10-14). **The menu beside "New":** `DatabaseNewRowMenuExtension({ open })` (`@labre/affine/blocks/database`, identifier `DatabaseNewRowMenuProvider`) draws a chevron beside the "New" button of every view (table, kanban, gallery, list, calendar, inline and on the full page); a click calls `open({ anchor, blockId, viewId })` and the host draws its menu (its templates). "New" itself still adds a row through the source's `rowAdd`, where a host applies its default template. Absent or `null`, "New" is the single button it was. The chevron's label and tooltip is the new key `com.labre.database.new-record.more` ("Templates and options"); 44px on a coarse pointer. **A text column for hosted sources:** `hostedTextColumnConfig` (same entry) is data-view's plain-text preset (type `text`, a string value, the table's plain-text cell) offered by "+ property" and "Type" on a source that lists it in `getPropertyMetas` and answers it from `propertyMetaGet('text')`. The inline database does not offer it: its Text stays `rich-text`. No stored field changes.
- 651ffab: The `database` and `data-view` flags gate tooling, never a stored database (ADR 0009 amendment of 2026-10-14, ADR 0035 §5). The database view is split the callout's way: the new `DatabaseRenderViewExtension` (block view, flavour, `effects()`, the title band's link cell) is always registered, and `DatabaseViewExtension` keeps only the creation tooling under `database`: the slash entries, "+ view" / "Create …" in the views bar (through the new `DatabaseViewCreationIdentifier`; absent, the block sets the new data-view key `ViewCreationOffKey` on its source), and the host's `configure` of the block's "⋯" menu, so `viewManager.configure(DatabaseViewExtension, …)` still compiles. Same split for the data-view block: `DataViewRenderViewExtension` always on, `DataViewViewExtension` gated and empty. With `{ database: false, 'data-view': false }` a stored database renders with all its views, its cells stay editable and its rows open. A host that registers these extensions by hand (rather than through `getInternalViewExtensions`) must add the render halves.

### Patch Changes

- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
  - @labre/affine-database-editor@0.49.0
  - @labre/data-view@0.49.0
  - @labre/affine-components@0.49.0
  - @labre/affine-block-database@0.49.0
  - @labre/affine-block-data-view@0.49.0
  - @labre/affine-shared@0.49.0
  - @labre/affine-fragment-doc-title@0.49.0
  - @labre/affine-model@0.49.0
  - @labre/affine-block-root@0.49.0
  - @labre/affine-foundation@0.49.0
  - @labre/affine-widget-keyboard-toolbar@0.49.0
  - @labre/affine-block-attachment@0.49.0
  - @labre/affine-block-bookmark@0.49.0
  - @labre/affine-block-callout@0.49.0
  - @labre/affine-block-code@0.49.0
  - @labre/affine-block-divider@0.49.0
  - @labre/affine-block-edgeless-text@0.49.0
  - @labre/affine-block-embed@0.49.0
  - @labre/affine-block-embed-doc@0.49.0
  - @labre/affine-block-frame@0.49.0
  - @labre/affine-block-image@0.49.0
  - @labre/affine-block-latex@0.49.0
  - @labre/affine-block-list@0.49.0
  - @labre/affine-block-note@0.49.0
  - @labre/affine-block-paragraph@0.49.0
  - @labre/affine-block-surface@0.49.0
  - @labre/affine-block-surface-ref@0.49.0
  - @labre/affine-block-table@0.49.0
  - @labre/affine-fragment-adapter-panel@0.49.0
  - @labre/affine-fragment-frame-panel@0.49.0
  - @labre/affine-fragment-outline@0.49.0
  - @labre/affine-gfx-bpmn@0.49.0
  - @labre/affine-gfx-brush@0.49.0
  - @labre/affine-gfx-c4@0.49.0
  - @labre/affine-gfx-connector@0.49.0
  - @labre/affine-gfx-cynefin-estuarine@0.49.0
  - @labre/affine-gfx-ddd-context-map@0.49.0
  - @labre/affine-gfx-ddd-core-domain@0.49.0
  - @labre/affine-gfx-ddd-event-storming@0.49.0
  - @labre/affine-gfx-edgy@0.49.0
  - @labre/affine-gfx-group@0.49.0
  - @labre/affine-gfx-link@0.49.0
  - @labre/affine-gfx-mindmap@0.49.0
  - @labre/affine-gfx-note@0.49.0
  - @labre/affine-gfx-pointer@0.49.0
  - @labre/affine-gfx-shape@0.49.0
  - @labre/affine-gfx-template@0.49.0
  - @labre/affine-gfx-text@0.49.0
  - @labre/affine-gfx-wardley@0.49.0
  - @labre/affine-inline-footnote@0.49.0
  - @labre/affine-inline-latex@0.49.0
  - @labre/affine-inline-link@0.49.0
  - @labre/affine-inline-preset@0.49.0
  - @labre/affine-inline-reference@0.49.0
  - @labre/affine-rich-text@0.49.0
  - @labre/affine-widget-drag-handle@0.49.0
  - @labre/affine-widget-edgeless-auto-connect@0.49.0
  - @labre/affine-widget-edgeless-dragging-area@0.49.0
  - @labre/affine-widget-edgeless-selected-rect@0.49.0
  - @labre/affine-widget-edgeless-toolbar@0.49.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.49.0
  - @labre/affine-widget-frame-title@0.49.0
  - @labre/affine-widget-linked-doc@0.49.0
  - @labre/affine-widget-note-slicer@0.49.0
  - @labre/affine-widget-remote-selection@0.49.0
  - @labre/affine-widget-slash-menu@0.49.0
  - @labre/affine-widget-toolbar@0.49.0
  - @labre/affine-gfx-ddd-aggregate@0.49.0
  - @labre/affine-gfx-ddd-shared@0.49.0
  - @labre/affine-gfx-uml@0.49.0
  - @labre/affine-inline-comment@0.49.0
  - @labre/affine-inline-mention@0.49.0
  - @labre/affine-widget-page-dragging-area@0.49.0
  - @labre/affine-widget-scroll-anchoring@0.49.0
  - @labre/affine-widget-viewport-overlay@0.49.0
  - @labre/affine-ext-loader@0.49.0
  - @labre/affine-gfx-turbo-renderer@0.49.0
  - @labre/global@0.49.0
  - @labre/std@0.49.0
  - @labre/store@0.49.0
  - @labre/sync@0.49.0

## 0.48.0

### Patch Changes

- Updated dependencies [846e42c]
- Updated dependencies [846e42c]
- Updated dependencies [846e42c]
  - @labre/affine-block-embed-doc@0.48.0
  - @labre/affine-shared@0.48.0
  - @labre/data-view@0.48.0
  - @labre/affine-fragment-doc-title@0.48.0
  - @labre/affine-block-database@0.48.0
  - @labre/affine-block-bookmark@0.48.0
  - @labre/affine-block-attachment@0.48.0
  - @labre/affine-block-callout@0.48.0
  - @labre/affine-block-code@0.48.0
  - @labre/affine-block-data-view@0.48.0
  - @labre/affine-block-divider@0.48.0
  - @labre/affine-block-edgeless-text@0.48.0
  - @labre/affine-block-embed@0.48.0
  - @labre/affine-block-frame@0.48.0
  - @labre/affine-block-image@0.48.0
  - @labre/affine-block-latex@0.48.0
  - @labre/affine-block-list@0.48.0
  - @labre/affine-block-note@0.48.0
  - @labre/affine-block-paragraph@0.48.0
  - @labre/affine-block-root@0.48.0
  - @labre/affine-block-surface@0.48.0
  - @labre/affine-block-surface-ref@0.48.0
  - @labre/affine-block-table@0.48.0
  - @labre/affine-components@0.48.0
  - @labre/affine-foundation@0.48.0
  - @labre/affine-fragment-adapter-panel@0.48.0
  - @labre/affine-fragment-frame-panel@0.48.0
  - @labre/affine-fragment-outline@0.48.0
  - @labre/affine-gfx-bpmn@0.48.0
  - @labre/affine-gfx-brush@0.48.0
  - @labre/affine-gfx-c4@0.48.0
  - @labre/affine-gfx-connector@0.48.0
  - @labre/affine-gfx-cynefin-estuarine@0.48.0
  - @labre/affine-gfx-ddd-aggregate@0.48.0
  - @labre/affine-gfx-ddd-context-map@0.48.0
  - @labre/affine-gfx-ddd-core-domain@0.48.0
  - @labre/affine-gfx-ddd-event-storming@0.48.0
  - @labre/affine-gfx-ddd-shared@0.48.0
  - @labre/affine-gfx-edgy@0.48.0
  - @labre/affine-gfx-group@0.48.0
  - @labre/affine-gfx-link@0.48.0
  - @labre/affine-gfx-mindmap@0.48.0
  - @labre/affine-gfx-note@0.48.0
  - @labre/affine-gfx-pointer@0.48.0
  - @labre/affine-gfx-shape@0.48.0
  - @labre/affine-gfx-template@0.48.0
  - @labre/affine-gfx-text@0.48.0
  - @labre/affine-gfx-uml@0.48.0
  - @labre/affine-gfx-wardley@0.48.0
  - @labre/affine-inline-comment@0.48.0
  - @labre/affine-inline-footnote@0.48.0
  - @labre/affine-inline-latex@0.48.0
  - @labre/affine-inline-link@0.48.0
  - @labre/affine-inline-mention@0.48.0
  - @labre/affine-inline-preset@0.48.0
  - @labre/affine-inline-reference@0.48.0
  - @labre/affine-rich-text@0.48.0
  - @labre/affine-widget-drag-handle@0.48.0
  - @labre/affine-widget-edgeless-auto-connect@0.48.0
  - @labre/affine-widget-edgeless-dragging-area@0.48.0
  - @labre/affine-widget-edgeless-selected-rect@0.48.0
  - @labre/affine-widget-edgeless-toolbar@0.48.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.48.0
  - @labre/affine-widget-frame-title@0.48.0
  - @labre/affine-widget-keyboard-toolbar@0.48.0
  - @labre/affine-widget-linked-doc@0.48.0
  - @labre/affine-widget-note-slicer@0.48.0
  - @labre/affine-widget-page-dragging-area@0.48.0
  - @labre/affine-widget-remote-selection@0.48.0
  - @labre/affine-widget-scroll-anchoring@0.48.0
  - @labre/affine-widget-slash-menu@0.48.0
  - @labre/affine-widget-toolbar@0.48.0
  - @labre/affine-widget-viewport-overlay@0.48.0
  - @labre/affine-ext-loader@0.48.0
  - @labre/affine-gfx-turbo-renderer@0.48.0
  - @labre/affine-model@0.48.0
  - @labre/global@0.48.0
  - @labre/std@0.48.0
  - @labre/store@0.48.0
  - @labre/sync@0.48.0

## 0.47.1

### Patch Changes

- d796aed: The English fallbacks call the Labre page a page: every `com.labre.*` wording that said "doc" or "document" for the page being edited now says "page" ("Copy page link", "Linked page created", "Insert into Page", "Switch to page mode…", the note display modes, the linked-page embeds and slash items, the import descriptions…). No key, command id or stored value changed; a host that ships its own English catalogue should take the new values (75 keys; `getTranslationKeyManifest()` returns the new values). "Document" stays where it names an imported file (a BPMN, XMI or PlantUML source, a file being imported) and in "Google Docs". The slash items "New Doc" and "Linked Doc" are now named "New Page" and "Linked Page", which is also the `control` their `SelectSlashMenuItem` telemetry reports.
- Updated dependencies [c22a43d]
- Updated dependencies [d796aed]
  - @labre/affine-block-surface@0.47.1
  - @labre/affine-block-attachment@0.47.1
  - @labre/affine-block-embed@0.47.1
  - @labre/affine-block-embed-doc@0.47.1
  - @labre/affine-block-frame@0.47.1
  - @labre/affine-block-note@0.47.1
  - @labre/affine-block-root@0.47.1
  - @labre/affine-block-surface-ref@0.47.1
  - @labre/affine-components@0.47.1
  - @labre/affine-fragment-doc-title@0.47.1
  - @labre/affine-gfx-bpmn@0.47.1
  - @labre/affine-gfx-group@0.47.1
  - @labre/affine-gfx-note@0.47.1
  - @labre/affine-gfx-uml@0.47.1
  - @labre/affine-gfx-wardley@0.47.1
  - @labre/affine-shared@0.47.1
  - @labre/affine-widget-edgeless-auto-connect@0.47.1
  - @labre/affine-widget-edgeless-selected-rect@0.47.1
  - @labre/affine-widget-linked-doc@0.47.1
  - @labre/affine-widget-slash-menu@0.47.1
  - @labre/affine-block-bookmark@0.47.1
  - @labre/affine-block-edgeless-text@0.47.1
  - @labre/affine-block-image@0.47.1
  - @labre/affine-fragment-frame-panel@0.47.1
  - @labre/affine-gfx-brush@0.47.1
  - @labre/affine-gfx-c4@0.47.1
  - @labre/affine-gfx-connector@0.47.1
  - @labre/affine-gfx-cynefin-estuarine@0.47.1
  - @labre/affine-gfx-ddd-aggregate@0.47.1
  - @labre/affine-gfx-ddd-context-map@0.47.1
  - @labre/affine-gfx-ddd-core-domain@0.47.1
  - @labre/affine-gfx-ddd-event-storming@0.47.1
  - @labre/affine-gfx-ddd-shared@0.47.1
  - @labre/affine-gfx-edgy@0.47.1
  - @labre/affine-gfx-link@0.47.1
  - @labre/affine-gfx-mindmap@0.47.1
  - @labre/affine-gfx-pointer@0.47.1
  - @labre/affine-gfx-shape@0.47.1
  - @labre/affine-gfx-template@0.47.1
  - @labre/affine-gfx-text@0.47.1
  - @labre/affine-widget-drag-handle@0.47.1
  - @labre/affine-widget-edgeless-dragging-area@0.47.1
  - @labre/affine-widget-edgeless-toolbar@0.47.1
  - @labre/affine-widget-edgeless-zoom-toolbar@0.47.1
  - @labre/affine-widget-frame-title@0.47.1
  - @labre/affine-widget-keyboard-toolbar@0.47.1
  - @labre/affine-widget-note-slicer@0.47.1
  - @labre/affine-widget-remote-selection@0.47.1
  - @labre/affine-widget-toolbar@0.47.1
  - @labre/affine-block-latex@0.47.1
  - @labre/affine-fragment-outline@0.47.1
  - @labre/affine-block-callout@0.47.1
  - @labre/affine-block-code@0.47.1
  - @labre/affine-block-data-view@0.47.1
  - @labre/affine-block-database@0.47.1
  - @labre/affine-block-divider@0.47.1
  - @labre/affine-block-list@0.47.1
  - @labre/affine-block-paragraph@0.47.1
  - @labre/affine-block-table@0.47.1
  - @labre/data-view@0.47.1
  - @labre/affine-foundation@0.47.1
  - @labre/affine-fragment-adapter-panel@0.47.1
  - @labre/affine-inline-footnote@0.47.1
  - @labre/affine-inline-latex@0.47.1
  - @labre/affine-inline-link@0.47.1
  - @labre/affine-inline-preset@0.47.1
  - @labre/affine-inline-reference@0.47.1
  - @labre/affine-rich-text@0.47.1
  - @labre/affine-inline-comment@0.47.1
  - @labre/affine-inline-mention@0.47.1
  - @labre/affine-widget-page-dragging-area@0.47.1
  - @labre/affine-widget-scroll-anchoring@0.47.1
  - @labre/affine-widget-viewport-overlay@0.47.1
  - @labre/affine-ext-loader@0.47.1
  - @labre/affine-gfx-turbo-renderer@0.47.1
  - @labre/affine-model@0.47.1
  - @labre/global@0.47.1
  - @labre/std@0.47.1
  - @labre/store@0.47.1
  - @labre/sync@0.47.1

## 0.47.0

### Minor Changes

- 9318a00: A band of property chips under the page title and at the head of the page note on the canvas, fed by the host (ADR 0035 §9d and §11). New seam `TitleBandExtension(service)` / `TitleBandProvider` in `@labre/affine/shared/services`: `sheet$(docId)` returns the page's visible properties as data-view types and cell values (`loading`, `ready`, `missing`, `error`), `set(docId, propertyId, value)` hands every edit back (the chip shows pending until it settles, the band never applies a value), and the optional `add`, `collapsed# @labre/affine / `setCollapsed`and`notShown# @labre/affine draw the "+", remember the collapse and, on the canvas only, a "Not shown in this document" row of page links. An empty visible property draws an empty chip that can still be clicked. On the canvas the band lives inside the note, so it follows the zoom. Without the seam nothing is drawn and nothing changes: no value lives in the document.

  New seam `PropertiesPanelExtension({ open, close } | null)` / `PropertiesPanelProvider`: the band's panel button sends `open({ scope: 'page', docId })`; absent or `null`, there is no button. The request type also declares `scope: 'source'` for the database chrome to come.

  `@labre/affine/host-panels` gains `formatPropertyValue(property, locale?)` and `isPropertyValueEmpty(property)`, so a host's panel reads values as the chips do, and re-exports the sheet and request types.

  The page title reads its family from `--labre-doc-title-font-family`, falling back to the body family: a host sets the title's face (Cabinet Grotesk in the Labre app) without touching the headings.

  `@labre/data-view/property-pure-presets` exports the number preset's `formatNumber`, `NumberFormat` and `NumberFormatSchema`. New keys `com.labre.title-band.*` (add, clear, collapse, empty, expand with `{{count}}`, label, loading, not-shown, open-panel).

- 9318a00: View actions for a host menu (ADR 0034, amendment of 2026-10-13). `@labre/affine/host-panels` gains `getViewActions(std, mode?)`, the actions proper to the view the editor shows as data (`ViewAction`: id, section, label, label key, icon key, `checked` on a toggle, `disabled`), and `runViewAction(std, id)`, which runs one through `runCommand`'s bottleneck, resolves when it is done, rejects when it fails, and hands back the file an export produced (`{ file?: { blob, filename } }`) instead of downloading it. On the canvas: the grid toggle (with its state), "Save the grid for everyone" (listed once the viewer toggled the grid), the new `canvas.export.png` and `canvas.export.pdf` commands, and the new `canvas.present` (removed with `frame: false`). The page view lists none yet. New in `@labre/std`: the `'view-menu'` command surface, `CommandDescriptor.checked`, `runCommandAsync`, and the `CommandFile` / `CommandFileParams` types. `ExportManager` gains `pngFile()` and `pdfFile()`, which render without downloading; `exportPng()` and `exportPdf()` now name the PDF like the PNG (the document title, or the translated "Untitled"). `canvas.grid.saveForEveryone` is now offered only once the viewer has a grid of their own. New keys for the host catalogue: `com.labre.command.canvas.export.png`, `com.labre.command.canvas.export.png.description`, `com.labre.command.canvas.export.pdf`, `com.labre.command.canvas.export.pdf.description`, `com.labre.command.canvas.present`, `com.labre.command.canvas.present.description`, and the catalogue categories `com.labre.catalogue.category.display`, `.export` and `.present`.

### Patch Changes

- Updated dependencies [9318a00]
- Updated dependencies [9318a00]
  - @labre/affine-shared@0.47.0
  - @labre/affine-fragment-doc-title@0.47.0
  - @labre/affine-block-note@0.47.0
  - @labre/data-view@0.47.0
  - @labre/std@0.47.0
  - @labre/affine-block-surface@0.47.0
  - @labre/affine-block-frame@0.47.0
  - @labre/affine-block-attachment@0.47.0
  - @labre/affine-block-bookmark@0.47.0
  - @labre/affine-block-callout@0.47.0
  - @labre/affine-block-code@0.47.0
  - @labre/affine-block-data-view@0.47.0
  - @labre/affine-block-database@0.47.0
  - @labre/affine-block-divider@0.47.0
  - @labre/affine-block-edgeless-text@0.47.0
  - @labre/affine-block-embed@0.47.0
  - @labre/affine-block-embed-doc@0.47.0
  - @labre/affine-block-image@0.47.0
  - @labre/affine-block-latex@0.47.0
  - @labre/affine-block-list@0.47.0
  - @labre/affine-block-paragraph@0.47.0
  - @labre/affine-block-root@0.47.0
  - @labre/affine-block-surface-ref@0.47.0
  - @labre/affine-block-table@0.47.0
  - @labre/affine-components@0.47.0
  - @labre/affine-foundation@0.47.0
  - @labre/affine-fragment-adapter-panel@0.47.0
  - @labre/affine-fragment-frame-panel@0.47.0
  - @labre/affine-fragment-outline@0.47.0
  - @labre/affine-gfx-bpmn@0.47.0
  - @labre/affine-gfx-brush@0.47.0
  - @labre/affine-gfx-c4@0.47.0
  - @labre/affine-gfx-connector@0.47.0
  - @labre/affine-gfx-cynefin-estuarine@0.47.0
  - @labre/affine-gfx-ddd-aggregate@0.47.0
  - @labre/affine-gfx-ddd-context-map@0.47.0
  - @labre/affine-gfx-ddd-core-domain@0.47.0
  - @labre/affine-gfx-ddd-event-storming@0.47.0
  - @labre/affine-gfx-ddd-shared@0.47.0
  - @labre/affine-gfx-edgy@0.47.0
  - @labre/affine-gfx-group@0.47.0
  - @labre/affine-gfx-link@0.47.0
  - @labre/affine-gfx-mindmap@0.47.0
  - @labre/affine-gfx-note@0.47.0
  - @labre/affine-gfx-pointer@0.47.0
  - @labre/affine-gfx-shape@0.47.0
  - @labre/affine-gfx-template@0.47.0
  - @labre/affine-gfx-text@0.47.0
  - @labre/affine-gfx-uml@0.47.0
  - @labre/affine-gfx-wardley@0.47.0
  - @labre/affine-inline-comment@0.47.0
  - @labre/affine-inline-footnote@0.47.0
  - @labre/affine-inline-latex@0.47.0
  - @labre/affine-inline-link@0.47.0
  - @labre/affine-inline-mention@0.47.0
  - @labre/affine-inline-preset@0.47.0
  - @labre/affine-inline-reference@0.47.0
  - @labre/affine-rich-text@0.47.0
  - @labre/affine-widget-drag-handle@0.47.0
  - @labre/affine-widget-edgeless-auto-connect@0.47.0
  - @labre/affine-widget-edgeless-dragging-area@0.47.0
  - @labre/affine-widget-edgeless-selected-rect@0.47.0
  - @labre/affine-widget-edgeless-toolbar@0.47.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.47.0
  - @labre/affine-widget-frame-title@0.47.0
  - @labre/affine-widget-keyboard-toolbar@0.47.0
  - @labre/affine-widget-linked-doc@0.47.0
  - @labre/affine-widget-note-slicer@0.47.0
  - @labre/affine-widget-page-dragging-area@0.47.0
  - @labre/affine-widget-remote-selection@0.47.0
  - @labre/affine-widget-scroll-anchoring@0.47.0
  - @labre/affine-widget-slash-menu@0.47.0
  - @labre/affine-widget-toolbar@0.47.0
  - @labre/affine-widget-viewport-overlay@0.47.0
  - @labre/affine-gfx-turbo-renderer@0.47.0
  - @labre/affine-model@0.47.0
  - @labre/affine-ext-loader@0.47.0
  - @labre/global@0.47.0
  - @labre/store@0.47.0
  - @labre/sync@0.47.0

## 0.46.2

### Patch Changes

- Updated dependencies [cc86d33]
  - @labre/affine-shared@0.46.2
  - @labre/affine-inline-link@0.46.2
  - @labre/affine-block-bookmark@0.46.2
  - @labre/affine-block-embed@0.46.2
  - @labre/affine-block-database@0.46.2
  - @labre/affine-components@0.46.2
  - @labre/affine-inline-footnote@0.46.2
  - @labre/affine-widget-edgeless-selected-rect@0.46.2
  - @labre/affine-block-attachment@0.46.2
  - @labre/affine-block-callout@0.46.2
  - @labre/affine-block-code@0.46.2
  - @labre/affine-block-data-view@0.46.2
  - @labre/affine-block-divider@0.46.2
  - @labre/affine-block-edgeless-text@0.46.2
  - @labre/affine-block-embed-doc@0.46.2
  - @labre/affine-block-frame@0.46.2
  - @labre/affine-block-image@0.46.2
  - @labre/affine-block-latex@0.46.2
  - @labre/affine-block-list@0.46.2
  - @labre/affine-block-note@0.46.2
  - @labre/affine-block-paragraph@0.46.2
  - @labre/affine-block-root@0.46.2
  - @labre/affine-block-surface@0.46.2
  - @labre/affine-block-surface-ref@0.46.2
  - @labre/affine-block-table@0.46.2
  - @labre/data-view@0.46.2
  - @labre/affine-foundation@0.46.2
  - @labre/affine-fragment-adapter-panel@0.46.2
  - @labre/affine-fragment-doc-title@0.46.2
  - @labre/affine-fragment-frame-panel@0.46.2
  - @labre/affine-fragment-outline@0.46.2
  - @labre/affine-gfx-bpmn@0.46.2
  - @labre/affine-gfx-brush@0.46.2
  - @labre/affine-gfx-c4@0.46.2
  - @labre/affine-gfx-connector@0.46.2
  - @labre/affine-gfx-cynefin-estuarine@0.46.2
  - @labre/affine-gfx-ddd-aggregate@0.46.2
  - @labre/affine-gfx-ddd-context-map@0.46.2
  - @labre/affine-gfx-ddd-core-domain@0.46.2
  - @labre/affine-gfx-ddd-event-storming@0.46.2
  - @labre/affine-gfx-ddd-shared@0.46.2
  - @labre/affine-gfx-edgy@0.46.2
  - @labre/affine-gfx-group@0.46.2
  - @labre/affine-gfx-link@0.46.2
  - @labre/affine-gfx-mindmap@0.46.2
  - @labre/affine-gfx-note@0.46.2
  - @labre/affine-gfx-pointer@0.46.2
  - @labre/affine-gfx-shape@0.46.2
  - @labre/affine-gfx-template@0.46.2
  - @labre/affine-gfx-text@0.46.2
  - @labre/affine-gfx-uml@0.46.2
  - @labre/affine-gfx-wardley@0.46.2
  - @labre/affine-inline-comment@0.46.2
  - @labre/affine-inline-latex@0.46.2
  - @labre/affine-inline-mention@0.46.2
  - @labre/affine-inline-preset@0.46.2
  - @labre/affine-inline-reference@0.46.2
  - @labre/affine-rich-text@0.46.2
  - @labre/affine-widget-drag-handle@0.46.2
  - @labre/affine-widget-edgeless-auto-connect@0.46.2
  - @labre/affine-widget-edgeless-dragging-area@0.46.2
  - @labre/affine-widget-edgeless-toolbar@0.46.2
  - @labre/affine-widget-edgeless-zoom-toolbar@0.46.2
  - @labre/affine-widget-frame-title@0.46.2
  - @labre/affine-widget-keyboard-toolbar@0.46.2
  - @labre/affine-widget-linked-doc@0.46.2
  - @labre/affine-widget-note-slicer@0.46.2
  - @labre/affine-widget-page-dragging-area@0.46.2
  - @labre/affine-widget-remote-selection@0.46.2
  - @labre/affine-widget-scroll-anchoring@0.46.2
  - @labre/affine-widget-slash-menu@0.46.2
  - @labre/affine-widget-toolbar@0.46.2
  - @labre/affine-widget-viewport-overlay@0.46.2
  - @labre/affine-ext-loader@0.46.2
  - @labre/affine-gfx-turbo-renderer@0.46.2
  - @labre/affine-model@0.46.2
  - @labre/global@0.46.2
  - @labre/std@0.46.2
  - @labre/store@0.46.2
  - @labre/sync@0.46.2

## 0.46.1

### Patch Changes

- c079846: Callouts already in a document keep rendering with `{ callout: false }`: they stay editable and keep their block toolbar (Turn into text, copy, duplicate, delete). The flag now removes only the ways to create one, the slash-menu "Callout" item and the "Turn into → Callout" entry (#418, ADR 0009). The callout view is split in two providers: `CalloutRenderViewExtension`, always registered, and `CalloutViewExtension`, flag-gated; a host that assembles its view extensions itself rather than through `getInternalViewExtensions(flags)` registers both.
- Updated dependencies [c079846]
- Updated dependencies [863b8a1]
  - @labre/affine-block-callout@0.46.1
  - @labre/affine-block-code@0.46.1
  - @labre/affine-widget-drag-handle@0.46.1
  - @labre/affine-block-database@0.46.1
  - @labre/affine-block-data-view@0.46.1
  - @labre/affine-block-root@0.46.1
  - @labre/affine-widget-keyboard-toolbar@0.46.1
  - @labre/affine-widget-toolbar@0.46.1
  - @labre/affine-block-attachment@0.46.1
  - @labre/affine-block-bookmark@0.46.1
  - @labre/affine-block-divider@0.46.1
  - @labre/affine-block-edgeless-text@0.46.1
  - @labre/affine-block-embed@0.46.1
  - @labre/affine-block-embed-doc@0.46.1
  - @labre/affine-block-frame@0.46.1
  - @labre/affine-block-image@0.46.1
  - @labre/affine-block-latex@0.46.1
  - @labre/affine-block-list@0.46.1
  - @labre/affine-block-note@0.46.1
  - @labre/affine-block-paragraph@0.46.1
  - @labre/affine-block-surface@0.46.1
  - @labre/affine-block-surface-ref@0.46.1
  - @labre/affine-block-table@0.46.1
  - @labre/affine-components@0.46.1
  - @labre/data-view@0.46.1
  - @labre/affine-ext-loader@0.46.1
  - @labre/affine-foundation@0.46.1
  - @labre/affine-fragment-adapter-panel@0.46.1
  - @labre/affine-fragment-doc-title@0.46.1
  - @labre/affine-fragment-frame-panel@0.46.1
  - @labre/affine-fragment-outline@0.46.1
  - @labre/affine-gfx-bpmn@0.46.1
  - @labre/affine-gfx-brush@0.46.1
  - @labre/affine-gfx-c4@0.46.1
  - @labre/affine-gfx-connector@0.46.1
  - @labre/affine-gfx-cynefin-estuarine@0.46.1
  - @labre/affine-gfx-ddd-aggregate@0.46.1
  - @labre/affine-gfx-ddd-context-map@0.46.1
  - @labre/affine-gfx-ddd-core-domain@0.46.1
  - @labre/affine-gfx-ddd-event-storming@0.46.1
  - @labre/affine-gfx-ddd-shared@0.46.1
  - @labre/affine-gfx-edgy@0.46.1
  - @labre/affine-gfx-group@0.46.1
  - @labre/affine-gfx-link@0.46.1
  - @labre/affine-gfx-mindmap@0.46.1
  - @labre/affine-gfx-note@0.46.1
  - @labre/affine-gfx-pointer@0.46.1
  - @labre/affine-gfx-shape@0.46.1
  - @labre/affine-gfx-template@0.46.1
  - @labre/affine-gfx-text@0.46.1
  - @labre/affine-gfx-turbo-renderer@0.46.1
  - @labre/affine-gfx-uml@0.46.1
  - @labre/affine-gfx-wardley@0.46.1
  - @labre/affine-inline-comment@0.46.1
  - @labre/affine-inline-footnote@0.46.1
  - @labre/affine-inline-latex@0.46.1
  - @labre/affine-inline-link@0.46.1
  - @labre/affine-inline-mention@0.46.1
  - @labre/affine-inline-preset@0.46.1
  - @labre/affine-inline-reference@0.46.1
  - @labre/affine-model@0.46.1
  - @labre/affine-rich-text@0.46.1
  - @labre/affine-shared@0.46.1
  - @labre/affine-widget-edgeless-auto-connect@0.46.1
  - @labre/affine-widget-edgeless-dragging-area@0.46.1
  - @labre/affine-widget-edgeless-selected-rect@0.46.1
  - @labre/affine-widget-edgeless-toolbar@0.46.1
  - @labre/affine-widget-edgeless-zoom-toolbar@0.46.1
  - @labre/affine-widget-frame-title@0.46.1
  - @labre/affine-widget-linked-doc@0.46.1
  - @labre/affine-widget-note-slicer@0.46.1
  - @labre/affine-widget-page-dragging-area@0.46.1
  - @labre/affine-widget-remote-selection@0.46.1
  - @labre/affine-widget-scroll-anchoring@0.46.1
  - @labre/affine-widget-slash-menu@0.46.1
  - @labre/affine-widget-viewport-overlay@0.46.1
  - @labre/global@0.46.1
  - @labre/std@0.46.1
  - @labre/store@0.46.1
  - @labre/sync@0.46.1

## 0.46.0

### Minor Changes

- d7642ca: New entry `@labre/affine/host-panels`: the verbs a host's own panel calls, in one module of plain functions with no Lit type in a signature (ADR 0034, `docs/integrate/08-host-panels.md`). It re-exports `runCommand`, `getCommandsForSurface`, `getCommandIcon`, `getRegisteredCommands` and the types `AnyCommandDescriptor`, `CommandInvocation`, `CommandOwner`, `CommandSurface`; `armArtefact`; `selectionPaneTree` and the type `SelectionPaneNode`; `frameCommands`, `reorderFramesParams` and the type `ReorderFramesParams`. Four functions are new: `frameList(std)` (the frames in presentation order), `selectModels(std, ids)`, `fitToModel(std, id, padding?)` (returns `false` for an unknown id, never switches mode) and `createFramePreview(std, frame, options?)` (the live read-only mini editor the library's frame panel draws on each card, as an element to append). `@labre/affine-fragment-frame-panel` now exports `FramePreview` and its tag `AFFINE_FRAME_PREVIEW`. Alias the subpath like `./commands`.

  Removed: `SidebarExtension`, `SidebarService` and `SidebarExtensionIdentifier` (`@labre/affine/shared/services`), the sidebar seam inherited from AFFiNE. Replaced by `OutlinePanelExtension({ open, close } | null)` and `OutlinePanelProvider`, shaped like `SelectionPaneExtension`. A host that registered the old seam gets a compile error at upgrade; the fix is one rename. Its only caller, the "View in TOC" link of the note toast, is now offered only when the outline seam answers, instead of always being shown and doing nothing without a sidebar; without it, the toast body also drops its "Find it in the TOC for quick navigation." sentence. New keys `com.labre.note.toast.removed-from-page.body-no-toc` and `com.labre.note.toast.added-to-page.body-no-toc`.

### Patch Changes

- Updated dependencies [c615e39]
- Updated dependencies [f076627]
  - @labre/affine-block-frame@0.46.0
  - @labre/affine-shared@0.46.0
  - @labre/affine-block-root@0.46.0
  - @labre/affine-block-surface-ref@0.46.0
  - @labre/affine-fragment-frame-panel@0.46.0
  - @labre/affine-widget-edgeless-selected-rect@0.46.0
  - @labre/affine-block-attachment@0.46.0
  - @labre/affine-block-bookmark@0.46.0
  - @labre/affine-block-callout@0.46.0
  - @labre/affine-block-code@0.46.0
  - @labre/affine-block-data-view@0.46.0
  - @labre/affine-block-database@0.46.0
  - @labre/affine-block-divider@0.46.0
  - @labre/affine-block-edgeless-text@0.46.0
  - @labre/affine-block-embed@0.46.0
  - @labre/affine-block-embed-doc@0.46.0
  - @labre/affine-block-image@0.46.0
  - @labre/affine-block-latex@0.46.0
  - @labre/affine-block-list@0.46.0
  - @labre/affine-block-note@0.46.0
  - @labre/affine-block-paragraph@0.46.0
  - @labre/affine-block-surface@0.46.0
  - @labre/affine-block-table@0.46.0
  - @labre/affine-components@0.46.0
  - @labre/data-view@0.46.0
  - @labre/affine-foundation@0.46.0
  - @labre/affine-fragment-adapter-panel@0.46.0
  - @labre/affine-fragment-doc-title@0.46.0
  - @labre/affine-fragment-outline@0.46.0
  - @labre/affine-gfx-bpmn@0.46.0
  - @labre/affine-gfx-brush@0.46.0
  - @labre/affine-gfx-c4@0.46.0
  - @labre/affine-gfx-connector@0.46.0
  - @labre/affine-gfx-cynefin-estuarine@0.46.0
  - @labre/affine-gfx-ddd-aggregate@0.46.0
  - @labre/affine-gfx-ddd-context-map@0.46.0
  - @labre/affine-gfx-ddd-core-domain@0.46.0
  - @labre/affine-gfx-ddd-event-storming@0.46.0
  - @labre/affine-gfx-ddd-shared@0.46.0
  - @labre/affine-gfx-edgy@0.46.0
  - @labre/affine-gfx-group@0.46.0
  - @labre/affine-gfx-link@0.46.0
  - @labre/affine-gfx-mindmap@0.46.0
  - @labre/affine-gfx-note@0.46.0
  - @labre/affine-gfx-pointer@0.46.0
  - @labre/affine-gfx-shape@0.46.0
  - @labre/affine-gfx-template@0.46.0
  - @labre/affine-gfx-text@0.46.0
  - @labre/affine-gfx-uml@0.46.0
  - @labre/affine-gfx-wardley@0.46.0
  - @labre/affine-inline-comment@0.46.0
  - @labre/affine-inline-footnote@0.46.0
  - @labre/affine-inline-latex@0.46.0
  - @labre/affine-inline-link@0.46.0
  - @labre/affine-inline-mention@0.46.0
  - @labre/affine-inline-preset@0.46.0
  - @labre/affine-inline-reference@0.46.0
  - @labre/affine-rich-text@0.46.0
  - @labre/affine-widget-drag-handle@0.46.0
  - @labre/affine-widget-edgeless-auto-connect@0.46.0
  - @labre/affine-widget-edgeless-dragging-area@0.46.0
  - @labre/affine-widget-edgeless-toolbar@0.46.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.46.0
  - @labre/affine-widget-frame-title@0.46.0
  - @labre/affine-widget-keyboard-toolbar@0.46.0
  - @labre/affine-widget-linked-doc@0.46.0
  - @labre/affine-widget-note-slicer@0.46.0
  - @labre/affine-widget-page-dragging-area@0.46.0
  - @labre/affine-widget-remote-selection@0.46.0
  - @labre/affine-widget-scroll-anchoring@0.46.0
  - @labre/affine-widget-slash-menu@0.46.0
  - @labre/affine-widget-toolbar@0.46.0
  - @labre/affine-widget-viewport-overlay@0.46.0
  - @labre/affine-ext-loader@0.46.0
  - @labre/affine-gfx-turbo-renderer@0.46.0
  - @labre/affine-model@0.46.0
  - @labre/global@0.46.0
  - @labre/std@0.46.0
  - @labre/store@0.46.0
  - @labre/sync@0.46.0

## 0.45.1

### Patch Changes

- Updated dependencies [ffe75a2]
- Updated dependencies [1ff2e09]
  - @labre/affine-block-callout@0.45.1
  - @labre/affine-block-root@0.45.1
  - @labre/affine-shared@0.45.1
  - @labre/affine-widget-drag-handle@0.45.1
  - @labre/affine-block-attachment@0.45.1
  - @labre/affine-block-bookmark@0.45.1
  - @labre/affine-block-code@0.45.1
  - @labre/affine-block-data-view@0.45.1
  - @labre/affine-block-database@0.45.1
  - @labre/affine-block-divider@0.45.1
  - @labre/affine-block-edgeless-text@0.45.1
  - @labre/affine-block-embed@0.45.1
  - @labre/affine-block-embed-doc@0.45.1
  - @labre/affine-block-frame@0.45.1
  - @labre/affine-block-image@0.45.1
  - @labre/affine-block-latex@0.45.1
  - @labre/affine-block-list@0.45.1
  - @labre/affine-block-note@0.45.1
  - @labre/affine-block-paragraph@0.45.1
  - @labre/affine-block-surface@0.45.1
  - @labre/affine-block-surface-ref@0.45.1
  - @labre/affine-block-table@0.45.1
  - @labre/affine-components@0.45.1
  - @labre/data-view@0.45.1
  - @labre/affine-foundation@0.45.1
  - @labre/affine-fragment-adapter-panel@0.45.1
  - @labre/affine-fragment-doc-title@0.45.1
  - @labre/affine-fragment-frame-panel@0.45.1
  - @labre/affine-fragment-outline@0.45.1
  - @labre/affine-gfx-bpmn@0.45.1
  - @labre/affine-gfx-brush@0.45.1
  - @labre/affine-gfx-c4@0.45.1
  - @labre/affine-gfx-connector@0.45.1
  - @labre/affine-gfx-cynefin-estuarine@0.45.1
  - @labre/affine-gfx-ddd-aggregate@0.45.1
  - @labre/affine-gfx-ddd-context-map@0.45.1
  - @labre/affine-gfx-ddd-core-domain@0.45.1
  - @labre/affine-gfx-ddd-event-storming@0.45.1
  - @labre/affine-gfx-ddd-shared@0.45.1
  - @labre/affine-gfx-edgy@0.45.1
  - @labre/affine-gfx-group@0.45.1
  - @labre/affine-gfx-link@0.45.1
  - @labre/affine-gfx-mindmap@0.45.1
  - @labre/affine-gfx-note@0.45.1
  - @labre/affine-gfx-pointer@0.45.1
  - @labre/affine-gfx-shape@0.45.1
  - @labre/affine-gfx-template@0.45.1
  - @labre/affine-gfx-text@0.45.1
  - @labre/affine-gfx-uml@0.45.1
  - @labre/affine-gfx-wardley@0.45.1
  - @labre/affine-inline-comment@0.45.1
  - @labre/affine-inline-footnote@0.45.1
  - @labre/affine-inline-latex@0.45.1
  - @labre/affine-inline-link@0.45.1
  - @labre/affine-inline-mention@0.45.1
  - @labre/affine-inline-preset@0.45.1
  - @labre/affine-inline-reference@0.45.1
  - @labre/affine-rich-text@0.45.1
  - @labre/affine-widget-edgeless-auto-connect@0.45.1
  - @labre/affine-widget-edgeless-dragging-area@0.45.1
  - @labre/affine-widget-edgeless-selected-rect@0.45.1
  - @labre/affine-widget-edgeless-toolbar@0.45.1
  - @labre/affine-widget-edgeless-zoom-toolbar@0.45.1
  - @labre/affine-widget-frame-title@0.45.1
  - @labre/affine-widget-keyboard-toolbar@0.45.1
  - @labre/affine-widget-linked-doc@0.45.1
  - @labre/affine-widget-note-slicer@0.45.1
  - @labre/affine-widget-page-dragging-area@0.45.1
  - @labre/affine-widget-remote-selection@0.45.1
  - @labre/affine-widget-scroll-anchoring@0.45.1
  - @labre/affine-widget-slash-menu@0.45.1
  - @labre/affine-widget-toolbar@0.45.1
  - @labre/affine-widget-viewport-overlay@0.45.1
  - @labre/affine-ext-loader@0.45.1
  - @labre/affine-gfx-turbo-renderer@0.45.1
  - @labre/affine-model@0.45.1
  - @labre/global@0.45.1
  - @labre/std@0.45.1
  - @labre/store@0.45.1
  - @labre/sync@0.45.1

## 0.45.0

### Patch Changes

- 1e1a703: `ReadingProfile.frame.label` and `frame.none` are optional again: 0.44.0's requirement is withdrawn before publication, so a reading profile written against 0.43 (`{ backgroundRole, background, axis }`) compiles unchanged and its panel shows what 0.43 showed, "Evolution phase" and "Not on a framework background — no phase to read.". That default wording is now owned by the reading engine (`READING_FRAME_DEFAULT_WORDING`, `readingFrameWording`) and ships with core whether or not the Wardley bundle is installed; Wardley inherits it. Keys and English are unchanged (`com.labre.reading.field.phase`, `com.labre.reading.phase.none`).
- Updated dependencies [aab35cf]
- Updated dependencies [bfce95b]
- Updated dependencies [7f3ec95]
- Updated dependencies [77998d4]
- Updated dependencies [1e1a703]
- Updated dependencies [6fd3606]
- Updated dependencies [aa245ce]
  - @labre/affine-block-callout@0.45.0
  - @labre/affine-shared@0.45.0
  - @labre/data-view@0.45.0
  - @labre/affine-components@0.45.0
  - @labre/affine-gfx-ddd-shared@0.45.0
  - @labre/std@0.45.0
  - @labre/affine-block-surface@0.45.0
  - @labre/affine-block-root@0.45.0
  - @labre/affine-widget-edgeless-toolbar@0.45.0
  - @labre/affine-gfx-wardley@0.45.0
  - @labre/affine-gfx-c4@0.45.0
  - @labre/affine-gfx-bpmn@0.45.0
  - @labre/affine-gfx-uml@0.45.0
  - @labre/affine-block-note@0.45.0
  - @labre/affine-widget-drag-handle@0.45.0
  - @labre/affine-block-attachment@0.45.0
  - @labre/affine-block-bookmark@0.45.0
  - @labre/affine-block-code@0.45.0
  - @labre/affine-block-data-view@0.45.0
  - @labre/affine-block-database@0.45.0
  - @labre/affine-block-divider@0.45.0
  - @labre/affine-block-edgeless-text@0.45.0
  - @labre/affine-block-embed@0.45.0
  - @labre/affine-block-embed-doc@0.45.0
  - @labre/affine-block-frame@0.45.0
  - @labre/affine-block-image@0.45.0
  - @labre/affine-block-latex@0.45.0
  - @labre/affine-block-list@0.45.0
  - @labre/affine-block-paragraph@0.45.0
  - @labre/affine-block-surface-ref@0.45.0
  - @labre/affine-block-table@0.45.0
  - @labre/affine-foundation@0.45.0
  - @labre/affine-fragment-adapter-panel@0.45.0
  - @labre/affine-fragment-doc-title@0.45.0
  - @labre/affine-fragment-frame-panel@0.45.0
  - @labre/affine-fragment-outline@0.45.0
  - @labre/affine-gfx-brush@0.45.0
  - @labre/affine-gfx-connector@0.45.0
  - @labre/affine-gfx-cynefin-estuarine@0.45.0
  - @labre/affine-gfx-ddd-aggregate@0.45.0
  - @labre/affine-gfx-ddd-context-map@0.45.0
  - @labre/affine-gfx-ddd-core-domain@0.45.0
  - @labre/affine-gfx-ddd-event-storming@0.45.0
  - @labre/affine-gfx-edgy@0.45.0
  - @labre/affine-gfx-group@0.45.0
  - @labre/affine-gfx-link@0.45.0
  - @labre/affine-gfx-mindmap@0.45.0
  - @labre/affine-gfx-note@0.45.0
  - @labre/affine-gfx-pointer@0.45.0
  - @labre/affine-gfx-shape@0.45.0
  - @labre/affine-gfx-template@0.45.0
  - @labre/affine-gfx-text@0.45.0
  - @labre/affine-inline-comment@0.45.0
  - @labre/affine-inline-footnote@0.45.0
  - @labre/affine-inline-latex@0.45.0
  - @labre/affine-inline-link@0.45.0
  - @labre/affine-inline-mention@0.45.0
  - @labre/affine-inline-preset@0.45.0
  - @labre/affine-inline-reference@0.45.0
  - @labre/affine-rich-text@0.45.0
  - @labre/affine-widget-edgeless-auto-connect@0.45.0
  - @labre/affine-widget-edgeless-dragging-area@0.45.0
  - @labre/affine-widget-edgeless-selected-rect@0.45.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.45.0
  - @labre/affine-widget-frame-title@0.45.0
  - @labre/affine-widget-keyboard-toolbar@0.45.0
  - @labre/affine-widget-linked-doc@0.45.0
  - @labre/affine-widget-note-slicer@0.45.0
  - @labre/affine-widget-page-dragging-area@0.45.0
  - @labre/affine-widget-remote-selection@0.45.0
  - @labre/affine-widget-scroll-anchoring@0.45.0
  - @labre/affine-widget-slash-menu@0.45.0
  - @labre/affine-widget-toolbar@0.45.0
  - @labre/affine-widget-viewport-overlay@0.45.0
  - @labre/affine-gfx-turbo-renderer@0.45.0
  - @labre/affine-model@0.45.0
  - @labre/affine-ext-loader@0.45.0
  - @labre/global@0.45.0
  - @labre/store@0.45.0
  - @labre/sync@0.45.0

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
  `registerLayers` / `hiddenLayerIds# @labre/affine, and `GfxController.hiddenForEveryone`gains`layerIds# @labre/affine: a model whose effective layer is hidden is not painted,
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
- c4cfd0e: The reading panel now says where an artefact sits on its frame beyond Wardley:
  a sub-domain on a Core Domain Chart reads its quadrant under "Zone", among the
  quadrants of the chart's variant (classic or migration), and a BPMN flow object
  or data shape inside a pool reads its lane under "Lane". A zone is named the way
  the board paints it — a renamed quadrant or a lane's name wins over the
  vocabulary — and a zone the board never names reads "Unnamed".
  `ReadingProfile.frame.axis` is now optional (absent reads the frame in two
  dimensions) and the frame declares its own `label` and `none` wordings, required;
  the panel no longer hard-codes "Evolution phase". New keys for hosts:
  `com.labre.core-domain.reading.field.zone`,
  `com.labre.core-domain.reading.zone.none`, `com.labre.bpmn.reading.field.lane`,
  `com.labre.bpmn.reading.lane.none`, `com.labre.reading.zone.unnamed`;
  `com.labre.reading.field.phase` and `com.labre.reading.phase.none` now ship with
  the Wardley bundle (same keys, same English). The map audit no longer reports a
  zone of a variant the chart is not turned to; `backgroundZones`,
  `backgroundZoneAt` and `backgroundPlotRatios` are the shared helpers.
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

- 83fc2d3: "Export SVG" in a board's "⋮" now asks what to include before it writes the
  file: three switches, all on by default — "Framework elements" (the board, its
  framework's artefacts and its legend), "Other shapes and strokes" and "Other
  texts" — remembered for the session. Edgeless text blocks, which the text tool
  creates by default, are now in the file as vector text. The palette, catalogue,
  shortcut and agent paths still export everything without asking. New keys:
  `com.labre.export.svg.option.framework`, `…option.shapes`, `…option.texts`,
  `com.labre.export.svg.confirm` and `com.labre.export.svg.nothing`.

### Patch Changes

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
- Updated dependencies [a12e678]
- Updated dependencies [2447500]
- Updated dependencies [227d893]
- Updated dependencies [5918f84]
- Updated dependencies [088a1db]
- Updated dependencies [900dade]
- Updated dependencies [dc738fa]
- Updated dependencies [2908a50]
- Updated dependencies [e677a3b]
- Updated dependencies [4697435]
- Updated dependencies [8ce6769]
- Updated dependencies [c4bec2c]
- Updated dependencies [c4cfd0e]
- Updated dependencies [6fa9539]
- Updated dependencies [2908a50]
- Updated dependencies [dfc4baa]
- Updated dependencies [c6ab710]
- Updated dependencies [dfc4baa]
- Updated dependencies [dfc4baa]
- Updated dependencies [4d12815]
- Updated dependencies [e13b46e]
- Updated dependencies [83fc2d3]
- Updated dependencies [066b754]
- Updated dependencies [b6dc00a]
- Updated dependencies [fdf80c5]
- Updated dependencies [f49246f]
- Updated dependencies [33e4341]
- Updated dependencies [c56172a]
  - @labre/affine-block-root@0.44.0
  - @labre/affine-block-surface@0.44.0
  - @labre/affine-block-bookmark@0.44.0
  - @labre/affine-block-embed@0.44.0
  - @labre/affine-block-embed-doc@0.44.0
  - @labre/affine-widget-edgeless-selected-rect@0.44.0
  - @labre/affine-widget-note-slicer@0.44.0
  - @labre/affine-gfx-wardley@0.44.0
  - @labre/affine-gfx-bpmn@0.44.0
  - @labre/affine-shared@0.44.0
  - @labre/std@0.44.0
  - @labre/affine-block-surface-ref@0.44.0
  - @labre/affine-model@0.44.0
  - @labre/affine-components@0.44.0
  - @labre/affine-widget-edgeless-toolbar@0.44.0
  - @labre/affine-gfx-group@0.44.0
  - @labre/affine-gfx-text@0.44.0
  - @labre/affine-gfx-shape@0.44.0
  - @labre/affine-gfx-connector@0.44.0
  - @labre/affine-block-edgeless-text@0.44.0
  - @labre/affine-block-code@0.44.0
  - @labre/affine-block-frame@0.44.0
  - @labre/affine-gfx-template@0.44.0
  - @labre/affine-block-image@0.44.0
  - @labre/affine-block-attachment@0.44.0
  - @labre/affine-inline-preset@0.44.0
  - @labre/affine-block-latex@0.44.0
  - @labre/affine-gfx-ddd-core-domain@0.44.0
  - @labre/affine-fragment-frame-panel@0.44.0
  - @labre/affine-gfx-edgy@0.44.0
  - @labre/affine-block-callout@0.44.0
  - @labre/affine-rich-text@0.44.0
  - @labre/affine-gfx-uml@0.44.0
  - @labre/affine-block-note@0.44.0
  - @labre/affine-fragment-doc-title@0.44.0
  - @labre/affine-gfx-brush@0.44.0
  - @labre/affine-gfx-c4@0.44.0
  - @labre/affine-gfx-cynefin-estuarine@0.44.0
  - @labre/affine-gfx-ddd-aggregate@0.44.0
  - @labre/affine-gfx-ddd-context-map@0.44.0
  - @labre/affine-gfx-ddd-event-storming@0.44.0
  - @labre/affine-gfx-ddd-shared@0.44.0
  - @labre/affine-gfx-link@0.44.0
  - @labre/affine-gfx-mindmap@0.44.0
  - @labre/affine-gfx-note@0.44.0
  - @labre/affine-gfx-pointer@0.44.0
  - @labre/affine-widget-drag-handle@0.44.0
  - @labre/affine-widget-edgeless-auto-connect@0.44.0
  - @labre/affine-widget-edgeless-dragging-area@0.44.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.44.0
  - @labre/affine-widget-frame-title@0.44.0
  - @labre/affine-widget-keyboard-toolbar@0.44.0
  - @labre/affine-widget-remote-selection@0.44.0
  - @labre/affine-widget-toolbar@0.44.0
  - @labre/affine-block-data-view@0.44.0
  - @labre/affine-block-database@0.44.0
  - @labre/affine-block-divider@0.44.0
  - @labre/affine-block-list@0.44.0
  - @labre/affine-block-paragraph@0.44.0
  - @labre/affine-block-table@0.44.0
  - @labre/data-view@0.44.0
  - @labre/affine-foundation@0.44.0
  - @labre/affine-fragment-adapter-panel@0.44.0
  - @labre/affine-fragment-outline@0.44.0
  - @labre/affine-inline-comment@0.44.0
  - @labre/affine-inline-footnote@0.44.0
  - @labre/affine-inline-latex@0.44.0
  - @labre/affine-inline-link@0.44.0
  - @labre/affine-inline-mention@0.44.0
  - @labre/affine-inline-reference@0.44.0
  - @labre/affine-widget-linked-doc@0.44.0
  - @labre/affine-widget-page-dragging-area@0.44.0
  - @labre/affine-widget-scroll-anchoring@0.44.0
  - @labre/affine-widget-slash-menu@0.44.0
  - @labre/affine-widget-viewport-overlay@0.44.0
  - @labre/affine-gfx-turbo-renderer@0.44.0
  - @labre/affine-ext-loader@0.44.0
  - @labre/global@0.44.0
  - @labre/store@0.44.0
  - @labre/sync@0.44.0

## 0.43.1

### Patch Changes

- Updated dependencies [2602909]
  - @labre/affine-widget-edgeless-toolbar@0.43.1
  - @labre/affine-shared@0.43.1
  - @labre/affine-model@0.43.1
  - @labre/affine-block-edgeless-text@0.43.1
  - @labre/affine-block-frame@0.43.1
  - @labre/affine-block-root@0.43.1
  - @labre/affine-gfx-bpmn@0.43.1
  - @labre/affine-gfx-brush@0.43.1
  - @labre/affine-gfx-c4@0.43.1
  - @labre/affine-gfx-connector@0.43.1
  - @labre/affine-gfx-cynefin-estuarine@0.43.1
  - @labre/affine-gfx-ddd-aggregate@0.43.1
  - @labre/affine-gfx-ddd-context-map@0.43.1
  - @labre/affine-gfx-ddd-core-domain@0.43.1
  - @labre/affine-gfx-ddd-event-storming@0.43.1
  - @labre/affine-gfx-ddd-shared@0.43.1
  - @labre/affine-gfx-edgy@0.43.1
  - @labre/affine-gfx-group@0.43.1
  - @labre/affine-gfx-link@0.43.1
  - @labre/affine-gfx-mindmap@0.43.1
  - @labre/affine-gfx-note@0.43.1
  - @labre/affine-gfx-pointer@0.43.1
  - @labre/affine-gfx-shape@0.43.1
  - @labre/affine-gfx-template@0.43.1
  - @labre/affine-gfx-text@0.43.1
  - @labre/affine-gfx-uml@0.43.1
  - @labre/affine-gfx-wardley@0.43.1
  - @labre/affine-block-attachment@0.43.1
  - @labre/affine-block-bookmark@0.43.1
  - @labre/affine-block-callout@0.43.1
  - @labre/affine-block-code@0.43.1
  - @labre/affine-block-data-view@0.43.1
  - @labre/affine-block-database@0.43.1
  - @labre/affine-block-divider@0.43.1
  - @labre/affine-block-embed@0.43.1
  - @labre/affine-block-embed-doc@0.43.1
  - @labre/affine-block-image@0.43.1
  - @labre/affine-block-latex@0.43.1
  - @labre/affine-block-list@0.43.1
  - @labre/affine-block-note@0.43.1
  - @labre/affine-block-paragraph@0.43.1
  - @labre/affine-block-surface@0.43.1
  - @labre/affine-block-surface-ref@0.43.1
  - @labre/affine-block-table@0.43.1
  - @labre/affine-components@0.43.1
  - @labre/data-view@0.43.1
  - @labre/affine-foundation@0.43.1
  - @labre/affine-fragment-adapter-panel@0.43.1
  - @labre/affine-fragment-doc-title@0.43.1
  - @labre/affine-fragment-frame-panel@0.43.1
  - @labre/affine-fragment-outline@0.43.1
  - @labre/affine-inline-comment@0.43.1
  - @labre/affine-inline-footnote@0.43.1
  - @labre/affine-inline-latex@0.43.1
  - @labre/affine-inline-link@0.43.1
  - @labre/affine-inline-mention@0.43.1
  - @labre/affine-inline-preset@0.43.1
  - @labre/affine-inline-reference@0.43.1
  - @labre/affine-rich-text@0.43.1
  - @labre/affine-widget-drag-handle@0.43.1
  - @labre/affine-widget-edgeless-auto-connect@0.43.1
  - @labre/affine-widget-edgeless-dragging-area@0.43.1
  - @labre/affine-widget-edgeless-selected-rect@0.43.1
  - @labre/affine-widget-edgeless-zoom-toolbar@0.43.1
  - @labre/affine-widget-frame-title@0.43.1
  - @labre/affine-widget-keyboard-toolbar@0.43.1
  - @labre/affine-widget-linked-doc@0.43.1
  - @labre/affine-widget-note-slicer@0.43.1
  - @labre/affine-widget-page-dragging-area@0.43.1
  - @labre/affine-widget-remote-selection@0.43.1
  - @labre/affine-widget-scroll-anchoring@0.43.1
  - @labre/affine-widget-slash-menu@0.43.1
  - @labre/affine-widget-toolbar@0.43.1
  - @labre/affine-widget-viewport-overlay@0.43.1
  - @labre/affine-ext-loader@0.43.1
  - @labre/affine-gfx-turbo-renderer@0.43.1
  - @labre/global@0.43.1
  - @labre/std@0.43.1
  - @labre/store@0.43.1
  - @labre/sync@0.43.1

## 0.43.0

### Patch Changes

- 02fcc50: refactor(blocks): no visible change; the chrome accent now follows the host theme token everywhere. The 61 hard-coded spellings of the AFFiNE blue (`#1e96eb`, `rgb(a)(30, 150, 235, …)`) that short-circuited the theme are gone: CSS and inline SVG reach it through `var(--affine-primary-color)`, canvas painters resolve it through the new `getChromeAccentColor(std)`, and the only literal left is the fallback of the standalone HTML export's stylesheet, which is opened without a theme sheet. Two of those literals were bugs that always won over their variable — `var(--affine—primary—color, …)` (em dashes instead of hyphens) on the edgeless text block and `var(--light-brand-color, …)` (a variable defined nowhere) on the frame panel's selected card — so both now take the accent they were meant to. A host that redefines `--affine-primary-color` repaints the whole editor, canvas included. One visible change comes with it: the direction chips of every framework now follow the theme accent token, so the Wardley dependency chip no longer stands out in a second blue — the "needs" and "is evolving towards" labels of one map are the same colour, and `wardley:dependency` no longer declares a chip colour of its own.
- 81563c6: fix(blocks): the dedicated YouTube, Figma and Loom embeds now render their iframe sandboxed, like every other embedded frame. They each carry `sandbox="allow-same-origin allow-scripts allow-presentation"` — enough for the players to run, no more — and the three levels of the iframe sandbox policy now live in one module of the embed package instead of inside the generic iframe block, so a new embed block cannot be shipped without one (a test sweeps every template of the package and names the offender).
- 9f9e3c8: fix(edgeless): pressing "Generate legend" a second time now REFRESHES the
  board's legend instead of stacking an identical box on top of the first one.
  The placement is derived from the board, so the copies landed at the same pixel
  and were invisible — one legend to the eye, N groups and N × ~15 elements in
  the document. The box is replaced in a single undo step (one Ctrl+Z brings the
  previous one back whole), which also means hand retouching of the box — a moved
  box, a renamed group, a recoloured swatch — is lost on a regenerate. Every
  framework that has a legend gets this from the shared button. Known limit: a
  legend generated before 0.42, when the `core:legend` role shipped, carries no
  role, is not recognised and still stacks; nothing is backfilled, so such a box
  has to be deleted by hand once.
- Updated dependencies [da68dbb]
- Updated dependencies [1b86f3a]
- Updated dependencies [72f7282]
- Updated dependencies [5d0f9b2]
- Updated dependencies [a672979]
- Updated dependencies [bd3f165]
- Updated dependencies [8f54236]
- Updated dependencies [f1a4af7]
- Updated dependencies [8a927dd]
  - @labre/affine-block-root@0.43.0
  - @labre/affine-shared@0.43.0
  - @labre/affine-gfx-ddd-core-domain@0.43.0
  - @labre/affine-block-surface@0.43.0
  - @labre/affine-gfx-cynefin-estuarine@0.43.0
  - @labre/affine-gfx-edgy@0.43.0
  - @labre/affine-widget-toolbar@0.43.0
  - @labre/affine-components@0.43.0
  - @labre/affine-widget-slash-menu@0.43.0
  - @labre/affine-gfx-template@0.43.0
  - @labre/affine-block-embed@0.43.0
  - @labre/affine-block-embed-doc@0.43.0
  - @labre/affine-widget-edgeless-toolbar@0.43.0
  - @labre/affine-gfx-shape@0.43.0
  - @labre/affine-gfx-mindmap@0.43.0
  - @labre/affine-gfx-text@0.43.0
  - @labre/affine-gfx-connector@0.43.0
  - @labre/affine-gfx-bpmn@0.43.0
  - @labre/affine-block-attachment@0.43.0
  - @labre/affine-block-bookmark@0.43.0
  - @labre/affine-block-callout@0.43.0
  - @labre/affine-block-code@0.43.0
  - @labre/affine-block-data-view@0.43.0
  - @labre/affine-block-database@0.43.0
  - @labre/affine-block-divider@0.43.0
  - @labre/affine-block-edgeless-text@0.43.0
  - @labre/affine-block-frame@0.43.0
  - @labre/affine-block-image@0.43.0
  - @labre/affine-block-latex@0.43.0
  - @labre/affine-block-list@0.43.0
  - @labre/affine-block-note@0.43.0
  - @labre/affine-block-paragraph@0.43.0
  - @labre/affine-block-surface-ref@0.43.0
  - @labre/affine-block-table@0.43.0
  - @labre/data-view@0.43.0
  - @labre/affine-foundation@0.43.0
  - @labre/affine-fragment-adapter-panel@0.43.0
  - @labre/affine-fragment-doc-title@0.43.0
  - @labre/affine-fragment-frame-panel@0.43.0
  - @labre/affine-fragment-outline@0.43.0
  - @labre/affine-gfx-brush@0.43.0
  - @labre/affine-gfx-c4@0.43.0
  - @labre/affine-gfx-ddd-aggregate@0.43.0
  - @labre/affine-gfx-ddd-context-map@0.43.0
  - @labre/affine-gfx-ddd-event-storming@0.43.0
  - @labre/affine-gfx-ddd-shared@0.43.0
  - @labre/affine-gfx-group@0.43.0
  - @labre/affine-gfx-link@0.43.0
  - @labre/affine-gfx-note@0.43.0
  - @labre/affine-gfx-pointer@0.43.0
  - @labre/affine-gfx-uml@0.43.0
  - @labre/affine-gfx-wardley@0.43.0
  - @labre/affine-inline-comment@0.43.0
  - @labre/affine-inline-footnote@0.43.0
  - @labre/affine-inline-latex@0.43.0
  - @labre/affine-inline-link@0.43.0
  - @labre/affine-inline-mention@0.43.0
  - @labre/affine-inline-preset@0.43.0
  - @labre/affine-inline-reference@0.43.0
  - @labre/affine-rich-text@0.43.0
  - @labre/affine-widget-drag-handle@0.43.0
  - @labre/affine-widget-edgeless-auto-connect@0.43.0
  - @labre/affine-widget-edgeless-dragging-area@0.43.0
  - @labre/affine-widget-edgeless-selected-rect@0.43.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.43.0
  - @labre/affine-widget-frame-title@0.43.0
  - @labre/affine-widget-keyboard-toolbar@0.43.0
  - @labre/affine-widget-linked-doc@0.43.0
  - @labre/affine-widget-note-slicer@0.43.0
  - @labre/affine-widget-page-dragging-area@0.43.0
  - @labre/affine-widget-remote-selection@0.43.0
  - @labre/affine-widget-scroll-anchoring@0.43.0
  - @labre/affine-widget-viewport-overlay@0.43.0
  - @labre/affine-ext-loader@0.43.0
  - @labre/affine-gfx-turbo-renderer@0.43.0
  - @labre/affine-model@0.43.0
  - @labre/global@0.43.0
  - @labre/std@0.43.0
  - @labre/store@0.43.0
  - @labre/sync@0.43.0

## 0.42.0

### Minor Changes

- 0dcd69b: Every framework board offers Export SVG in its contextual toolbar (⋮): the selected board and everything drawn on it, rendered as vector SVG through svgcanvas.
- 911d143: feat(edgeless): UML 2.5.1 pack, phase 1

  A ninth business framework on the edgeless senior row: **UML**, covering the
  four structural diagrams a transformation architect draws by hand — class,
  package, object and use case.

  What it puts on the canvas: a diagram frame with the cut-corner name tag and a
  kind picker (class / package / object / use case), a subject frame for the use
  cases one system offers, and ten artefacts — class, interface, enumeration,
  object, package, note, actor, use case — each arriving as its shape and its own
  compartments rather than as a box to type into. Nine typed relationships:
  association, aggregation, composition, generalization, realization, dependency,
  anchor, include and extend, each drawn with the endpoint UML gives it.

  What it can hand you: the selected diagram as **PlantUML** source, or as **XMI
  2.5.1** — the OMG's own interchange format, read by every UML tool. Both are
  semantic-tier capabilities (`docs/adr/0012`): the attributes and operations you
  typed are parsed and written as model, not as a picture of one.

  Flag-gated like every framework (`uml`, ADR 0009): switching it off removes the
  toolbar button, its menu, the templates shelf and the exports. A diagram already
  drawn keeps painting, stays selectable and stays editable.

- 911d143: UML 2.5.1 phase 2, structure and behaviour: component and deployment diagrams (component, port, provided and required interfaces, artifact, node, device, execution environment; deploy, manifest, communication path), activity and state machine diagrams (nineteen behaviour artefacts, partitions with an orientation toggle, regions, control flow, object flow, transitions with a parsed trigger/guard/effect label), their rules, readings, morphs, and their XMI and PlantUML exports.
- 911d143: UML 2.5.1 phase 3, sequence diagrams: the `sd` frame and the interaction it holds — lifelines with a named head and a dashed spine, execution bars, destruction marks, combined fragments whose operands are bands you add like a lane (alt, opt, loop, par, break, critical and the rest), and the `ref` interaction use. Five kinds of message (synchronous, asynchronous, reply, create, delete) draw §17.4.4's arrowheads and carry a parsed `name(args) : return` label; a sheet reads top to bottom, so the vertical order of the messages is the order of the conversation. Four rules, their readings, morphs, templates, toolbar and legend rows. PlantUML and XMI now **read** sequence diagrams as well as writing them — a `.puml` or a Papyrus `.xmi` opens as a drawn diagram, and a file this pack wrote comes back byte for byte — and draw.io recognises lifelines, destructions, fragments and messages best effort. Scope and exclusions in ADR 0022.

### Patch Changes

- 83807ae: fix(blocks): the published bundles now ship the MPL-2.0 `LICENSE` file. `scripts/build-bundles.mjs` copies the repo's root `LICENSE` into every generated bundle directory (core, the shared bundle and each framework), so `npm pack` embeds it — it always packs a root `LICENSE`, but only if one is there, and a generated directory holds nothing the script did not write. `scripts/publish-bundles.mjs` refuses to publish a bundle whose directory has no (or an empty) `LICENSE`.
- e5d0e6e: An interchange import whose document turns read-only while the file is being read now says so and writes nothing, instead of failing silently in a rejected promise.
- 911d143: feat(blocks): the UML pack's last displayed strings cross the translation seam (ADR 0023). Its automatic legend resolves its box title through the shared `BOARD_LEGEND_TITLE` and its three sections ("Elements", "Frames", "Relations") through keys of its own; its Templates category resolves its tile name through the senior button's `com.labre.framework.uml`; and the nineteen fixed-wording remarks the PlantUML, XMI and draw.io readers and the shared materializer put in an import report now carry a key and its `{{name}}` parameters, resolved at report time like BPMN's. The surface's own "same provisional name" remark is keyed with them. Every one of them reads exactly as before with no `TranslationProvider` registered, with one wording change the seam asks for: the XMI reader's "N elements are declared inside another" is now the plural-neutral "{{count}} element(s) are declared…", since agreement is the host's.
- Updated dependencies [87ef822]
- Updated dependencies [90ddf64]
- Updated dependencies [f294deb]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [0dcd69b]
- Updated dependencies [911d143]
- Updated dependencies [7cc5126]
- Updated dependencies [a441d96]
- Updated dependencies [4899136]
- Updated dependencies [2f5c621]
- Updated dependencies [911d143]
- Updated dependencies [8506cc4]
- Updated dependencies [9ecfc77]
- Updated dependencies [48213e7]
- Updated dependencies [dd1c772]
- Updated dependencies [512ab39]
- Updated dependencies [f5acc9b]
- Updated dependencies [7437481]
- Updated dependencies [2e179bb]
- Updated dependencies [911d143]
- Updated dependencies [4f5faa3]
- Updated dependencies [e5d0e6e]
- Updated dependencies [911d143]
- Updated dependencies [f3f412a]
- Updated dependencies [d756a4a]
- Updated dependencies [3c62c32]
- Updated dependencies [6bc897b]
- Updated dependencies [b1bf440]
- Updated dependencies [f6ece47]
- Updated dependencies [ef0e3da]
- Updated dependencies [e2f6ca5]
- Updated dependencies [d3253d3]
- Updated dependencies [fff6bea]
- Updated dependencies [d1851b1]
- Updated dependencies [5a8ec30]
- Updated dependencies [549056e]
- Updated dependencies [2bb7318]
- Updated dependencies [c73b25f]
- Updated dependencies [7898f84]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [9877228]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [46423ff]
- Updated dependencies [ad28f94]
- Updated dependencies [dddcc56]
- Updated dependencies [254c99d]
- Updated dependencies [55d9f13]
  - @labre/affine-widget-edgeless-toolbar@0.42.0
  - @labre/std@0.42.0
  - @labre/affine-block-root@0.42.0
  - @labre/affine-block-surface@0.42.0
  - @labre/affine-gfx-template@0.42.0
  - @labre/affine-gfx-wardley@0.42.0
  - @labre/affine-gfx-bpmn@0.42.0
  - @labre/affine-gfx-c4@0.42.0
  - @labre/affine-gfx-edgy@0.42.0
  - @labre/affine-gfx-cynefin-estuarine@0.42.0
  - @labre/affine-gfx-ddd-shared@0.42.0
  - @labre/affine-gfx-ddd-core-domain@0.42.0
  - @labre/affine-gfx-ddd-context-map@0.42.0
  - @labre/affine-gfx-ddd-event-storming@0.42.0
  - @labre/affine-model@0.42.0
  - @labre/affine-gfx-uml@0.42.0
  - @labre/affine-shared@0.42.0
  - @labre/affine-widget-page-dragging-area@0.42.0
  - @labre/affine-widget-keyboard-toolbar@0.42.0
  - @labre/affine-block-surface-ref@0.42.0
  - @labre/affine-widget-linked-doc@0.42.0
  - @labre/store@0.42.0
  - @labre/affine-gfx-text@0.42.0
  - @labre/affine-gfx-connector@0.42.0
  - @labre/affine-block-edgeless-text@0.42.0
  - @labre/affine-inline-preset@0.42.0
  - @labre/affine-block-embed@0.42.0
  - @labre/affine-components@0.42.0
  - @labre/affine-block-frame@0.42.0
  - @labre/affine-gfx-brush@0.42.0
  - @labre/affine-gfx-shape@0.42.0
  - @labre/affine-gfx-group@0.42.0
  - @labre/global@0.42.0
  - @labre/affine-block-paragraph@0.42.0
  - @labre/affine-block-note@0.42.0
  - @labre/affine-block-list@0.42.0
  - @labre/affine-block-bookmark@0.42.0
  - @labre/affine-gfx-ddd-aggregate@0.42.0
  - @labre/affine-gfx-link@0.42.0
  - @labre/affine-gfx-mindmap@0.42.0
  - @labre/affine-gfx-note@0.42.0
  - @labre/affine-gfx-pointer@0.42.0
  - @labre/affine-block-attachment@0.42.0
  - @labre/affine-block-callout@0.42.0
  - @labre/affine-block-code@0.42.0
  - @labre/affine-block-data-view@0.42.0
  - @labre/affine-block-database@0.42.0
  - @labre/affine-block-divider@0.42.0
  - @labre/affine-block-embed-doc@0.42.0
  - @labre/affine-block-image@0.42.0
  - @labre/affine-block-latex@0.42.0
  - @labre/affine-block-table@0.42.0
  - @labre/data-view@0.42.0
  - @labre/affine-foundation@0.42.0
  - @labre/affine-fragment-adapter-panel@0.42.0
  - @labre/affine-fragment-doc-title@0.42.0
  - @labre/affine-fragment-frame-panel@0.42.0
  - @labre/affine-fragment-outline@0.42.0
  - @labre/affine-gfx-turbo-renderer@0.42.0
  - @labre/affine-inline-comment@0.42.0
  - @labre/affine-inline-footnote@0.42.0
  - @labre/affine-inline-latex@0.42.0
  - @labre/affine-inline-link@0.42.0
  - @labre/affine-inline-mention@0.42.0
  - @labre/affine-inline-reference@0.42.0
  - @labre/affine-rich-text@0.42.0
  - @labre/affine-widget-drag-handle@0.42.0
  - @labre/affine-widget-edgeless-auto-connect@0.42.0
  - @labre/affine-widget-edgeless-dragging-area@0.42.0
  - @labre/affine-widget-edgeless-selected-rect@0.42.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.42.0
  - @labre/affine-widget-frame-title@0.42.0
  - @labre/affine-widget-note-slicer@0.42.0
  - @labre/affine-widget-remote-selection@0.42.0
  - @labre/affine-widget-scroll-anchoring@0.42.0
  - @labre/affine-widget-slash-menu@0.42.0
  - @labre/affine-widget-toolbar@0.42.0
  - @labre/affine-widget-viewport-overlay@0.42.0
  - @labre/affine-ext-loader@0.42.0
  - @labre/sync@0.42.0

## 0.41.0

### Minor Changes

- 6cfe313: feat(blocks): the translation seam takes interpolation parameters and the host's locale. `TranslationService.t(key, params?)` and `translateKey(std, key, fallback, params?)` carry the values of a sentence with holes in it; fallbacks use i18next placeholders (`{{name}}`), and the library fills them itself when the host has no entry. `hostLocale(std)` gives the host's full language tag for `Intl` formatting. Each package now declares its own wordings, which the key manifest collects. The slash menu resolves `nameWording`, `descriptionWording`, `captionWording` and its group headers against the host's catalogue, and search matches both the translated and the English name. Templates rebuild the text they write into the document in the inserting editor's language (`Template.localize`). With no `TranslationProvider` registered, nothing changes on screen. A host adapter should forward `params`: `t: (key, params) => i18n.exists(key, params) ? i18n.t(key, params) : undefined`.
- 5776733: feat(blocks): route bypassed i18n keys through the seam instead of raw literals. The DDD/EDGY/C4 auto-legends (`createAutoLegend`) now resolve every row's label and a section's own title through the role/preset key it always carried, wherever a host registers a catalogue — the Context Map "Relationships" row, the Core Domain "Sub-domains" row, the Event Storming "Stickies" row and EDGY's facet section titles (three new keys, `com.labre.edgy.legend.facet.*`) all reached this by accident before. The templates panel resolves a command-derived template's tile tooltip through the command's own `labelKey` (`resolveTemplateName`), a category's tab label through its own key (`com.labre.framework.<id>`, new `TemplateCategory.nameKey`), the "Add" hover caption through a new `com.labre.template.panel.add` key, and search now matches a translated name as well as the English one. The connector's "Reverse direction" tooltip and the edgeless embed toolbar's "Card view" / "Embed view" switcher now resolve through the same keys their page-mode counterparts already used, instead of restating the words. `UniverseTagDefs` (`TagDef` / `TagValueDef`) gains an optional `labelKey` beside `label` — backward compatible, a host pack needs no change — and the library's own Wardley-natures / Porter-competition pack uses it; every renderer of a tag label (the "Qualify" toolbar, the reading panel) resolves it. New manifest source `'tag'`. None of this changes what a catalogue-less playground shows: every fallback is the exact English text already on screen.
- 75770e1: feat(blocks): every seed the DDD frameworks, the generic diagrams and the gfx-primitive packages write into a document at creation now resolves through the translation seam (`translateKey`, ADR 0016), so a document created in a translated host starts in that language instead of English — a document created before these keys existed keeps its plain text.

  Event Storming's eight sticky captions and its hotspot; Core Domain's five sub-domain dots and three Team Topologies markers (both palettes derived from tables shared in `ddd-shared`, exported once as `dddSharedTranslationEntries` and spread into each consuming framework rather than restated); Context Map's bounded-context bubble and its cloud's "System" name; Cynefin/Estuarine's two hand-composed compositions ("Decision sorting"'s four domain stickies, "Constraint map"'s three hexagon captions); the standalone "Aggregate Design Canvas" template's header and nine section titles; the five generic ("Other") templates — SWOT's four quadrant labels, Kanban's card/column words, the Business Model Canvas's title and nine section names, Fishbone's category/effect/item words, Gantt's phase names and its `{{n}}`-parameterised week header; a frame's and a group's default title (`Frame {{n}}` / `Group {{n}}`); the "/ Mind Map" slash command's and the drag-from-basket mindmap tool's root and child captions; the four starter mindmap templates' root and three topic captions; and an imported `.mm`/`.opml` file's untitled-node fallback.

  Every hand-composed template touched (the mindmap starters, the two Cynefin/Estuarine compositions, the Aggregate Design Canvas, the five generic diagrams) gained a `localize` rebuild mirroring the derived-template mechanism already in place: without a host catalogue every one of them still inserts byte-identical English content. Non-framework packages that write seeds now have their own small `translations.ts`, listed under a new `PACKAGE_SEED_WORDINGS` table in the manifest (source `seed`, alongside the existing chrome-sourced `PACKAGE_WORDINGS`) — the same minimal extension the seed-source manifest already needed for a framework's own seeds.

  Left untouched, and why: the DDD Context Map's nine relationship patterns write no seed at all since WS2 (the palette arms the connector tool rather than dropping a labelled group — nothing to translate); the mindmap model's own "New node" default (a red zone — `packages/affine/model`) and the two callers that rely on it sit in packages outside this lot's scope; the code and shared-adapter "Plain Text"/"Untitled" fallbacks run in the paste/import pipeline's `Transformer`, whose optional `provider` is never wired to the editor's `TranslationProvider` by any existing caller.

  Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>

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
- 1dac32d: feat(blocks): translate the edgeless toolbar, canvas tools and generic widgets at the seam. The edgeless toolbar (font weight/style, style toggles, tool tooltips, zoom bar), the mindmap and shape frameworks (senior/quick tools, style and layout menus, shape names, templates category tab), the text toolbar, the outline panel and its floating mini-viewer, the adapter/debug panel, the document title placeholder, the drag-and-drop preview, the auto-connect index badges, the "+" auto-complete panel and floating link button, the "⋮" overflow menu, and the "@" linked-doc menu (including its import dialog and the remote-cursor fallback name) now resolve through `translateKey`/`ChromeWording` instead of hardcoded English. A new `com.labre.mindmap.seed.new-node` seed replaces the mindmap model's own "New node" default at every call site in these packages. With no `TranslationProvider` registered every surface reads exactly as before, letter for letter.

### Patch Changes

- 26988c0: fix(blocks): the Aggregate Design Canvas template's translation keys no longer make `@labre/core` import the ddd-aggregate bundle. The package exports `dddAggregateTranslationEntries` from its root, like a framework bundle exports its `…TranslationEntries`; a bundled host composes them with core's manifest when it installs `@formicoidea/labre-framework-ddd-aggregate`. The monorepo manifest is unchanged.
- b2781b5: refactor(blocks): one chrome word, one key. Where several packages declared the same English interface word under different keys (Copy-style verbs, text formats, display modes, Reload, Rename, Settings…), they now share one wording from `@labre/affine-shared/services`, and the key manifest carries 52 fewer entries. Nothing changes on screen, and no key that existed in a previous release is removed: the merged keys were all introduced by this release's translation work. The manifest spec now fails when a new interface word is declared under a second key (real homonyms such as « Light » or « Left » are allow-listed with a reason).
- Updated dependencies [26988c0]
- Updated dependencies [a513f05]
- Updated dependencies [6cfe313]
- Updated dependencies [5776733]
- Updated dependencies [515103b]
- Updated dependencies [75770e1]
- Updated dependencies [4ed9484]
- Updated dependencies [c4661f2]
- Updated dependencies [c226803]
- Updated dependencies [6271b11]
- Updated dependencies [924f7d6]
- Updated dependencies [5744cfd]
- Updated dependencies [feca957]
- Updated dependencies [1dac32d]
- Updated dependencies [b2781b5]
- Updated dependencies [223b280]
- Updated dependencies [47d4ac6]
- Updated dependencies [2764603]
  - @labre/affine-gfx-ddd-aggregate@0.41.0
  - @labre/affine-block-embed-doc@0.41.0
  - @labre/affine-block-frame@0.41.0
  - @labre/affine-block-note@0.41.0
  - @labre/affine-block-surface-ref@0.41.0
  - @labre/affine-fragment-frame-panel@0.41.0
  - @labre/affine-fragment-outline@0.41.0
  - @labre/affine-gfx-group@0.41.0
  - @labre/affine-gfx-mindmap@0.41.0
  - @labre/affine-gfx-note@0.41.0
  - @labre/affine-shared@0.41.0
  - @labre/affine-widget-drag-handle@0.41.0
  - @labre/affine-widget-slash-menu@0.41.0
  - @labre/affine-gfx-template@0.41.0
  - @labre/affine-block-embed@0.41.0
  - @labre/affine-block-surface@0.41.0
  - @labre/affine-gfx-bpmn@0.41.0
  - @labre/affine-gfx-c4@0.41.0
  - @labre/affine-gfx-connector@0.41.0
  - @labre/affine-gfx-cynefin-estuarine@0.41.0
  - @labre/affine-gfx-ddd-context-map@0.41.0
  - @labre/affine-gfx-ddd-core-domain@0.41.0
  - @labre/affine-gfx-ddd-event-storming@0.41.0
  - @labre/affine-gfx-ddd-shared@0.41.0
  - @labre/affine-gfx-edgy@0.41.0
  - @labre/affine-gfx-wardley@0.41.0
  - @labre/std@0.41.0
  - @labre/affine-widget-linked-doc@0.41.0
  - @labre/affine-block-attachment@0.41.0
  - @labre/affine-block-bookmark@0.41.0
  - @labre/affine-block-callout@0.41.0
  - @labre/affine-block-image@0.41.0
  - @labre/affine-block-root@0.41.0
  - @labre/affine-gfx-brush@0.41.0
  - @labre/affine-gfx-pointer@0.41.0
  - @labre/affine-gfx-link@0.41.0
  - @labre/affine-block-paragraph@0.41.0
  - @labre/affine-block-code@0.41.0
  - @labre/affine-block-latex@0.41.0
  - @labre/affine-components@0.41.0
  - @labre/affine-rich-text@0.41.0
  - @labre/affine-inline-latex@0.41.0
  - @labre/affine-inline-link@0.41.0
  - @labre/affine-inline-mention@0.41.0
  - @labre/affine-inline-preset@0.41.0
  - @labre/affine-inline-reference@0.41.0
  - @labre/affine-inline-footnote@0.41.0
  - @labre/affine-block-edgeless-text@0.41.0
  - @labre/affine-fragment-adapter-panel@0.41.0
  - @labre/affine-fragment-doc-title@0.41.0
  - @labre/affine-gfx-shape@0.41.0
  - @labre/affine-gfx-text@0.41.0
  - @labre/affine-widget-edgeless-auto-connect@0.41.0
  - @labre/affine-widget-edgeless-selected-rect@0.41.0
  - @labre/affine-widget-edgeless-toolbar@0.41.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.41.0
  - @labre/affine-widget-remote-selection@0.41.0
  - @labre/affine-widget-toolbar@0.41.0
  - @labre/affine-widget-edgeless-dragging-area@0.41.0
  - @labre/affine-widget-keyboard-toolbar@0.41.0
  - @labre/affine-widget-note-slicer@0.41.0
  - @labre/affine-block-data-view@0.41.0
  - @labre/affine-block-database@0.41.0
  - @labre/affine-block-divider@0.41.0
  - @labre/affine-block-list@0.41.0
  - @labre/affine-block-table@0.41.0
  - @labre/data-view@0.41.0
  - @labre/affine-foundation@0.41.0
  - @labre/affine-inline-comment@0.41.0
  - @labre/affine-widget-frame-title@0.41.0
  - @labre/affine-widget-page-dragging-area@0.41.0
  - @labre/affine-widget-scroll-anchoring@0.41.0
  - @labre/affine-widget-viewport-overlay@0.41.0
  - @labre/affine-gfx-turbo-renderer@0.41.0
  - @labre/affine-model@0.41.0
  - @labre/affine-ext-loader@0.41.0
  - @labre/global@0.41.0
  - @labre/store@0.41.0
  - @labre/sync@0.41.0

## 0.40.0

### Patch Changes

- Updated dependencies [5b41d83]
- Updated dependencies [95ff0a5]
- Updated dependencies [95ff0a5]
  - @labre/affine-inline-preset@0.40.0
  - @labre/affine-shared@0.40.0
  - @labre/affine-block-paragraph@0.40.0
  - @labre/affine-block-note@0.40.0
  - @labre/affine-block-callout@0.40.0
  - @labre/affine-block-surface@0.40.0
  - @labre/affine-gfx-wardley@0.40.0
  - @labre/affine-gfx-bpmn@0.40.0
  - @labre/affine-gfx-c4@0.40.0
  - @labre/affine-gfx-edgy@0.40.0
  - @labre/affine-gfx-cynefin-estuarine@0.40.0
  - @labre/affine-gfx-ddd-shared@0.40.0
  - @labre/affine-gfx-ddd-context-map@0.40.0
  - @labre/affine-gfx-ddd-core-domain@0.40.0
  - @labre/affine-gfx-ddd-event-storming@0.40.0
  - @labre/affine-gfx-template@0.40.0
  - @labre/affine-block-code@0.40.0
  - @labre/affine-block-database@0.40.0
  - @labre/affine-block-edgeless-text@0.40.0
  - @labre/affine-block-list@0.40.0
  - @labre/affine-block-root@0.40.0
  - @labre/affine-block-table@0.40.0
  - @labre/affine-widget-keyboard-toolbar@0.40.0
  - @labre/affine-block-attachment@0.40.0
  - @labre/affine-block-bookmark@0.40.0
  - @labre/affine-block-data-view@0.40.0
  - @labre/affine-block-divider@0.40.0
  - @labre/affine-block-embed@0.40.0
  - @labre/affine-block-embed-doc@0.40.0
  - @labre/affine-block-frame@0.40.0
  - @labre/affine-block-image@0.40.0
  - @labre/affine-block-latex@0.40.0
  - @labre/affine-block-surface-ref@0.40.0
  - @labre/affine-components@0.40.0
  - @labre/data-view@0.40.0
  - @labre/affine-foundation@0.40.0
  - @labre/affine-fragment-adapter-panel@0.40.0
  - @labre/affine-fragment-doc-title@0.40.0
  - @labre/affine-fragment-frame-panel@0.40.0
  - @labre/affine-fragment-outline@0.40.0
  - @labre/affine-gfx-brush@0.40.0
  - @labre/affine-gfx-connector@0.40.0
  - @labre/affine-gfx-ddd-aggregate@0.40.0
  - @labre/affine-gfx-group@0.40.0
  - @labre/affine-gfx-link@0.40.0
  - @labre/affine-gfx-mindmap@0.40.0
  - @labre/affine-gfx-note@0.40.0
  - @labre/affine-gfx-pointer@0.40.0
  - @labre/affine-gfx-shape@0.40.0
  - @labre/affine-gfx-text@0.40.0
  - @labre/affine-inline-comment@0.40.0
  - @labre/affine-inline-footnote@0.40.0
  - @labre/affine-inline-latex@0.40.0
  - @labre/affine-inline-link@0.40.0
  - @labre/affine-inline-mention@0.40.0
  - @labre/affine-inline-reference@0.40.0
  - @labre/affine-rich-text@0.40.0
  - @labre/affine-widget-drag-handle@0.40.0
  - @labre/affine-widget-edgeless-auto-connect@0.40.0
  - @labre/affine-widget-edgeless-dragging-area@0.40.0
  - @labre/affine-widget-edgeless-selected-rect@0.40.0
  - @labre/affine-widget-edgeless-toolbar@0.40.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.40.0
  - @labre/affine-widget-frame-title@0.40.0
  - @labre/affine-widget-linked-doc@0.40.0
  - @labre/affine-widget-note-slicer@0.40.0
  - @labre/affine-widget-page-dragging-area@0.40.0
  - @labre/affine-widget-remote-selection@0.40.0
  - @labre/affine-widget-scroll-anchoring@0.40.0
  - @labre/affine-widget-slash-menu@0.40.0
  - @labre/affine-widget-toolbar@0.40.0
  - @labre/affine-widget-viewport-overlay@0.40.0
  - @labre/affine-ext-loader@0.40.0
  - @labre/affine-gfx-turbo-renderer@0.40.0
  - @labre/affine-model@0.40.0
  - @labre/global@0.40.0
  - @labre/std@0.40.0
  - @labre/store@0.40.0
  - @labre/sync@0.40.0

## 0.39.3

### Patch Changes

- Updated dependencies [4ab8a5b]
- Updated dependencies [0a07883]
- Updated dependencies [070e1ec]
  - @labre/affine-block-surface@0.39.3
  - @labre/affine-block-paragraph@0.39.3
  - @labre/affine-block-list@0.39.3
  - @labre/affine-components@0.39.3
  - @labre/affine-block-root@0.39.3
  - @labre/affine-block-attachment@0.39.3
  - @labre/affine-block-bookmark@0.39.3
  - @labre/affine-block-edgeless-text@0.39.3
  - @labre/affine-block-embed@0.39.3
  - @labre/affine-block-embed-doc@0.39.3
  - @labre/affine-block-frame@0.39.3
  - @labre/affine-block-image@0.39.3
  - @labre/affine-block-note@0.39.3
  - @labre/affine-block-surface-ref@0.39.3
  - @labre/affine-fragment-doc-title@0.39.3
  - @labre/affine-fragment-frame-panel@0.39.3
  - @labre/affine-gfx-bpmn@0.39.3
  - @labre/affine-gfx-brush@0.39.3
  - @labre/affine-gfx-c4@0.39.3
  - @labre/affine-gfx-connector@0.39.3
  - @labre/affine-gfx-cynefin-estuarine@0.39.3
  - @labre/affine-gfx-ddd-aggregate@0.39.3
  - @labre/affine-gfx-ddd-context-map@0.39.3
  - @labre/affine-gfx-ddd-core-domain@0.39.3
  - @labre/affine-gfx-ddd-event-storming@0.39.3
  - @labre/affine-gfx-ddd-shared@0.39.3
  - @labre/affine-gfx-edgy@0.39.3
  - @labre/affine-gfx-group@0.39.3
  - @labre/affine-gfx-link@0.39.3
  - @labre/affine-gfx-mindmap@0.39.3
  - @labre/affine-gfx-note@0.39.3
  - @labre/affine-gfx-pointer@0.39.3
  - @labre/affine-gfx-shape@0.39.3
  - @labre/affine-gfx-template@0.39.3
  - @labre/affine-gfx-text@0.39.3
  - @labre/affine-gfx-wardley@0.39.3
  - @labre/affine-widget-drag-handle@0.39.3
  - @labre/affine-widget-edgeless-auto-connect@0.39.3
  - @labre/affine-widget-edgeless-dragging-area@0.39.3
  - @labre/affine-widget-edgeless-selected-rect@0.39.3
  - @labre/affine-widget-edgeless-toolbar@0.39.3
  - @labre/affine-widget-edgeless-zoom-toolbar@0.39.3
  - @labre/affine-widget-frame-title@0.39.3
  - @labre/affine-widget-keyboard-toolbar@0.39.3
  - @labre/affine-widget-note-slicer@0.39.3
  - @labre/affine-widget-remote-selection@0.39.3
  - @labre/affine-widget-toolbar@0.39.3
  - @labre/affine-block-callout@0.39.3
  - @labre/affine-block-code@0.39.3
  - @labre/affine-block-data-view@0.39.3
  - @labre/affine-block-database@0.39.3
  - @labre/affine-block-divider@0.39.3
  - @labre/affine-block-latex@0.39.3
  - @labre/affine-block-table@0.39.3
  - @labre/data-view@0.39.3
  - @labre/affine-foundation@0.39.3
  - @labre/affine-fragment-adapter-panel@0.39.3
  - @labre/affine-fragment-outline@0.39.3
  - @labre/affine-inline-footnote@0.39.3
  - @labre/affine-inline-latex@0.39.3
  - @labre/affine-inline-link@0.39.3
  - @labre/affine-inline-mention@0.39.3
  - @labre/affine-inline-preset@0.39.3
  - @labre/affine-inline-reference@0.39.3
  - @labre/affine-rich-text@0.39.3
  - @labre/affine-widget-linked-doc@0.39.3
  - @labre/affine-widget-page-dragging-area@0.39.3
  - @labre/affine-widget-slash-menu@0.39.3
  - @labre/affine-widget-viewport-overlay@0.39.3
  - @labre/affine-inline-comment@0.39.3
  - @labre/affine-ext-loader@0.39.3
  - @labre/affine-gfx-turbo-renderer@0.39.3
  - @labre/affine-model@0.39.3
  - @labre/affine-shared@0.39.3
  - @labre/affine-widget-scroll-anchoring@0.39.3
  - @labre/global@0.39.3
  - @labre/std@0.39.3
  - @labre/store@0.39.3
  - @labre/sync@0.39.3

## 0.39.2

### Patch Changes

- Updated dependencies [07b47b8]
  - @labre/affine-shared@0.39.2
  - @labre/affine-block-surface@0.39.2
  - @labre/affine-block-root@0.39.2
  - @labre/affine-block-attachment@0.39.2
  - @labre/affine-block-bookmark@0.39.2
  - @labre/affine-block-callout@0.39.2
  - @labre/affine-block-code@0.39.2
  - @labre/affine-block-data-view@0.39.2
  - @labre/affine-block-database@0.39.2
  - @labre/affine-block-divider@0.39.2
  - @labre/affine-block-edgeless-text@0.39.2
  - @labre/affine-block-embed@0.39.2
  - @labre/affine-block-embed-doc@0.39.2
  - @labre/affine-block-frame@0.39.2
  - @labre/affine-block-image@0.39.2
  - @labre/affine-block-latex@0.39.2
  - @labre/affine-block-list@0.39.2
  - @labre/affine-block-note@0.39.2
  - @labre/affine-block-paragraph@0.39.2
  - @labre/affine-block-surface-ref@0.39.2
  - @labre/affine-block-table@0.39.2
  - @labre/affine-components@0.39.2
  - @labre/data-view@0.39.2
  - @labre/affine-foundation@0.39.2
  - @labre/affine-fragment-adapter-panel@0.39.2
  - @labre/affine-fragment-doc-title@0.39.2
  - @labre/affine-fragment-frame-panel@0.39.2
  - @labre/affine-fragment-outline@0.39.2
  - @labre/affine-gfx-bpmn@0.39.2
  - @labre/affine-gfx-brush@0.39.2
  - @labre/affine-gfx-c4@0.39.2
  - @labre/affine-gfx-connector@0.39.2
  - @labre/affine-gfx-cynefin-estuarine@0.39.2
  - @labre/affine-gfx-ddd-aggregate@0.39.2
  - @labre/affine-gfx-ddd-context-map@0.39.2
  - @labre/affine-gfx-ddd-core-domain@0.39.2
  - @labre/affine-gfx-ddd-event-storming@0.39.2
  - @labre/affine-gfx-ddd-shared@0.39.2
  - @labre/affine-gfx-edgy@0.39.2
  - @labre/affine-gfx-group@0.39.2
  - @labre/affine-gfx-link@0.39.2
  - @labre/affine-gfx-mindmap@0.39.2
  - @labre/affine-gfx-note@0.39.2
  - @labre/affine-gfx-pointer@0.39.2
  - @labre/affine-gfx-shape@0.39.2
  - @labre/affine-gfx-template@0.39.2
  - @labre/affine-gfx-text@0.39.2
  - @labre/affine-gfx-wardley@0.39.2
  - @labre/affine-inline-comment@0.39.2
  - @labre/affine-inline-footnote@0.39.2
  - @labre/affine-inline-latex@0.39.2
  - @labre/affine-inline-link@0.39.2
  - @labre/affine-inline-mention@0.39.2
  - @labre/affine-inline-preset@0.39.2
  - @labre/affine-inline-reference@0.39.2
  - @labre/affine-rich-text@0.39.2
  - @labre/affine-widget-drag-handle@0.39.2
  - @labre/affine-widget-edgeless-auto-connect@0.39.2
  - @labre/affine-widget-edgeless-dragging-area@0.39.2
  - @labre/affine-widget-edgeless-selected-rect@0.39.2
  - @labre/affine-widget-edgeless-toolbar@0.39.2
  - @labre/affine-widget-edgeless-zoom-toolbar@0.39.2
  - @labre/affine-widget-frame-title@0.39.2
  - @labre/affine-widget-keyboard-toolbar@0.39.2
  - @labre/affine-widget-linked-doc@0.39.2
  - @labre/affine-widget-note-slicer@0.39.2
  - @labre/affine-widget-page-dragging-area@0.39.2
  - @labre/affine-widget-remote-selection@0.39.2
  - @labre/affine-widget-scroll-anchoring@0.39.2
  - @labre/affine-widget-slash-menu@0.39.2
  - @labre/affine-widget-toolbar@0.39.2
  - @labre/affine-widget-viewport-overlay@0.39.2
  - @labre/affine-ext-loader@0.39.2
  - @labre/affine-gfx-turbo-renderer@0.39.2
  - @labre/affine-model@0.39.2
  - @labre/global@0.39.2
  - @labre/std@0.39.2
  - @labre/store@0.39.2
  - @labre/sync@0.39.2

## 0.39.1

### Patch Changes

- Updated dependencies [186cd6d]
- Updated dependencies [82c0d48]
- Updated dependencies [00eab3d]
  - @labre/affine-block-database@0.39.1
  - @labre/affine-widget-keyboard-toolbar@0.39.1
  - @labre/affine-widget-linked-doc@0.39.1
  - @labre/affine-gfx-connector@0.39.1
  - @labre/affine-block-frame@0.39.1
  - @labre/affine-model@0.39.1
  - @labre/affine-gfx-mindmap@0.39.1
  - @labre/affine-block-data-view@0.39.1
  - @labre/affine-block-root@0.39.1
  - @labre/affine-widget-toolbar@0.39.1
  - @labre/affine-gfx-bpmn@0.39.1
  - @labre/affine-gfx-c4@0.39.1
  - @labre/affine-gfx-ddd-context-map@0.39.1
  - @labre/affine-gfx-ddd-core-domain@0.39.1
  - @labre/affine-gfx-ddd-event-storming@0.39.1
  - @labre/affine-gfx-edgy@0.39.1
  - @labre/affine-gfx-shape@0.39.1
  - @labre/affine-gfx-wardley@0.39.1
  - @labre/affine-widget-edgeless-selected-rect@0.39.1
  - @labre/affine-block-surface-ref@0.39.1
  - @labre/affine-fragment-doc-title@0.39.1
  - @labre/affine-fragment-frame-panel@0.39.1
  - @labre/affine-block-attachment@0.39.1
  - @labre/affine-block-bookmark@0.39.1
  - @labre/affine-block-callout@0.39.1
  - @labre/affine-block-code@0.39.1
  - @labre/affine-block-divider@0.39.1
  - @labre/affine-block-edgeless-text@0.39.1
  - @labre/affine-block-embed@0.39.1
  - @labre/affine-block-embed-doc@0.39.1
  - @labre/affine-block-image@0.39.1
  - @labre/affine-block-latex@0.39.1
  - @labre/affine-block-list@0.39.1
  - @labre/affine-block-note@0.39.1
  - @labre/affine-block-paragraph@0.39.1
  - @labre/affine-block-surface@0.39.1
  - @labre/affine-block-table@0.39.1
  - @labre/affine-components@0.39.1
  - @labre/affine-fragment-adapter-panel@0.39.1
  - @labre/affine-fragment-outline@0.39.1
  - @labre/affine-gfx-brush@0.39.1
  - @labre/affine-gfx-cynefin-estuarine@0.39.1
  - @labre/affine-gfx-ddd-aggregate@0.39.1
  - @labre/affine-gfx-ddd-shared@0.39.1
  - @labre/affine-gfx-group@0.39.1
  - @labre/affine-gfx-link@0.39.1
  - @labre/affine-gfx-note@0.39.1
  - @labre/affine-gfx-pointer@0.39.1
  - @labre/affine-gfx-template@0.39.1
  - @labre/affine-gfx-text@0.39.1
  - @labre/affine-inline-comment@0.39.1
  - @labre/affine-inline-footnote@0.39.1
  - @labre/affine-inline-latex@0.39.1
  - @labre/affine-inline-link@0.39.1
  - @labre/affine-inline-mention@0.39.1
  - @labre/affine-inline-preset@0.39.1
  - @labre/affine-inline-reference@0.39.1
  - @labre/affine-rich-text@0.39.1
  - @labre/affine-shared@0.39.1
  - @labre/affine-widget-drag-handle@0.39.1
  - @labre/affine-widget-edgeless-auto-connect@0.39.1
  - @labre/affine-widget-edgeless-dragging-area@0.39.1
  - @labre/affine-widget-edgeless-toolbar@0.39.1
  - @labre/affine-widget-edgeless-zoom-toolbar@0.39.1
  - @labre/affine-widget-frame-title@0.39.1
  - @labre/affine-widget-note-slicer@0.39.1
  - @labre/affine-widget-page-dragging-area@0.39.1
  - @labre/affine-widget-remote-selection@0.39.1
  - @labre/affine-widget-scroll-anchoring@0.39.1
  - @labre/affine-widget-viewport-overlay@0.39.1
  - @labre/data-view@0.39.1
  - @labre/affine-foundation@0.39.1
  - @labre/affine-widget-slash-menu@0.39.1
  - @labre/affine-ext-loader@0.39.1
  - @labre/affine-gfx-turbo-renderer@0.39.1
  - @labre/global@0.39.1
  - @labre/std@0.39.1
  - @labre/store@0.39.1
  - @labre/sync@0.39.1

## 0.39.0

### Patch Changes

- Updated dependencies [8f7a4f2]
  - @labre/affine-gfx-template@0.39.0
  - @labre/affine-gfx-bpmn@0.39.0
  - @labre/affine-gfx-c4@0.39.0
  - @labre/affine-gfx-cynefin-estuarine@0.39.0
  - @labre/affine-gfx-ddd-aggregate@0.39.0
  - @labre/affine-gfx-ddd-context-map@0.39.0
  - @labre/affine-gfx-ddd-core-domain@0.39.0
  - @labre/affine-gfx-ddd-event-storming@0.39.0
  - @labre/affine-gfx-edgy@0.39.0
  - @labre/affine-gfx-mindmap@0.39.0
  - @labre/affine-gfx-wardley@0.39.0
  - @labre/affine-gfx-ddd-shared@0.39.0
  - @labre/affine-block-root@0.39.0
  - @labre/affine-block-attachment@0.39.0
  - @labre/affine-block-bookmark@0.39.0
  - @labre/affine-block-callout@0.39.0
  - @labre/affine-block-code@0.39.0
  - @labre/affine-block-data-view@0.39.0
  - @labre/affine-block-database@0.39.0
  - @labre/affine-block-divider@0.39.0
  - @labre/affine-block-edgeless-text@0.39.0
  - @labre/affine-block-embed@0.39.0
  - @labre/affine-block-embed-doc@0.39.0
  - @labre/affine-block-frame@0.39.0
  - @labre/affine-block-image@0.39.0
  - @labre/affine-block-latex@0.39.0
  - @labre/affine-block-list@0.39.0
  - @labre/affine-block-note@0.39.0
  - @labre/affine-block-paragraph@0.39.0
  - @labre/affine-block-surface@0.39.0
  - @labre/affine-block-surface-ref@0.39.0
  - @labre/affine-block-table@0.39.0
  - @labre/affine-components@0.39.0
  - @labre/data-view@0.39.0
  - @labre/affine-ext-loader@0.39.0
  - @labre/affine-foundation@0.39.0
  - @labre/affine-fragment-adapter-panel@0.39.0
  - @labre/affine-fragment-doc-title@0.39.0
  - @labre/affine-fragment-frame-panel@0.39.0
  - @labre/affine-fragment-outline@0.39.0
  - @labre/affine-gfx-brush@0.39.0
  - @labre/affine-gfx-connector@0.39.0
  - @labre/affine-gfx-group@0.39.0
  - @labre/affine-gfx-link@0.39.0
  - @labre/affine-gfx-note@0.39.0
  - @labre/affine-gfx-pointer@0.39.0
  - @labre/affine-gfx-shape@0.39.0
  - @labre/affine-gfx-text@0.39.0
  - @labre/affine-gfx-turbo-renderer@0.39.0
  - @labre/affine-inline-comment@0.39.0
  - @labre/affine-inline-footnote@0.39.0
  - @labre/affine-inline-latex@0.39.0
  - @labre/affine-inline-link@0.39.0
  - @labre/affine-inline-mention@0.39.0
  - @labre/affine-inline-preset@0.39.0
  - @labre/affine-inline-reference@0.39.0
  - @labre/affine-model@0.39.0
  - @labre/affine-rich-text@0.39.0
  - @labre/affine-shared@0.39.0
  - @labre/affine-widget-drag-handle@0.39.0
  - @labre/affine-widget-edgeless-auto-connect@0.39.0
  - @labre/affine-widget-edgeless-dragging-area@0.39.0
  - @labre/affine-widget-edgeless-selected-rect@0.39.0
  - @labre/affine-widget-edgeless-toolbar@0.39.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.39.0
  - @labre/affine-widget-frame-title@0.39.0
  - @labre/affine-widget-keyboard-toolbar@0.39.0
  - @labre/affine-widget-linked-doc@0.39.0
  - @labre/affine-widget-note-slicer@0.39.0
  - @labre/affine-widget-page-dragging-area@0.39.0
  - @labre/affine-widget-remote-selection@0.39.0
  - @labre/affine-widget-scroll-anchoring@0.39.0
  - @labre/affine-widget-slash-menu@0.39.0
  - @labre/affine-widget-toolbar@0.39.0
  - @labre/affine-widget-viewport-overlay@0.39.0
  - @labre/global@0.39.0
  - @labre/std@0.39.0
  - @labre/store@0.39.0
  - @labre/sync@0.39.0

## 0.38.2

### Patch Changes

- Updated dependencies [0ffa45b]
  - @labre/std@0.38.2
  - @labre/affine-block-attachment@0.38.2
  - @labre/affine-block-bookmark@0.38.2
  - @labre/affine-block-callout@0.38.2
  - @labre/affine-block-code@0.38.2
  - @labre/affine-block-data-view@0.38.2
  - @labre/affine-block-database@0.38.2
  - @labre/affine-block-divider@0.38.2
  - @labre/affine-block-edgeless-text@0.38.2
  - @labre/affine-block-embed@0.38.2
  - @labre/affine-block-embed-doc@0.38.2
  - @labre/affine-block-frame@0.38.2
  - @labre/affine-block-image@0.38.2
  - @labre/affine-block-latex@0.38.2
  - @labre/affine-block-list@0.38.2
  - @labre/affine-block-note@0.38.2
  - @labre/affine-block-paragraph@0.38.2
  - @labre/affine-block-root@0.38.2
  - @labre/affine-block-surface@0.38.2
  - @labre/affine-block-surface-ref@0.38.2
  - @labre/affine-block-table@0.38.2
  - @labre/affine-components@0.38.2
  - @labre/data-view@0.38.2
  - @labre/affine-foundation@0.38.2
  - @labre/affine-fragment-adapter-panel@0.38.2
  - @labre/affine-fragment-doc-title@0.38.2
  - @labre/affine-fragment-frame-panel@0.38.2
  - @labre/affine-fragment-outline@0.38.2
  - @labre/affine-gfx-bpmn@0.38.2
  - @labre/affine-gfx-brush@0.38.2
  - @labre/affine-gfx-c4@0.38.2
  - @labre/affine-gfx-connector@0.38.2
  - @labre/affine-gfx-cynefin-estuarine@0.38.2
  - @labre/affine-gfx-ddd-aggregate@0.38.2
  - @labre/affine-gfx-ddd-context-map@0.38.2
  - @labre/affine-gfx-ddd-core-domain@0.38.2
  - @labre/affine-gfx-ddd-event-storming@0.38.2
  - @labre/affine-gfx-ddd-shared@0.38.2
  - @labre/affine-gfx-edgy@0.38.2
  - @labre/affine-gfx-group@0.38.2
  - @labre/affine-gfx-link@0.38.2
  - @labre/affine-gfx-mindmap@0.38.2
  - @labre/affine-gfx-note@0.38.2
  - @labre/affine-gfx-pointer@0.38.2
  - @labre/affine-gfx-shape@0.38.2
  - @labre/affine-gfx-template@0.38.2
  - @labre/affine-gfx-text@0.38.2
  - @labre/affine-gfx-turbo-renderer@0.38.2
  - @labre/affine-gfx-wardley@0.38.2
  - @labre/affine-inline-comment@0.38.2
  - @labre/affine-inline-footnote@0.38.2
  - @labre/affine-inline-latex@0.38.2
  - @labre/affine-inline-link@0.38.2
  - @labre/affine-inline-mention@0.38.2
  - @labre/affine-inline-preset@0.38.2
  - @labre/affine-inline-reference@0.38.2
  - @labre/affine-model@0.38.2
  - @labre/affine-rich-text@0.38.2
  - @labre/affine-shared@0.38.2
  - @labre/affine-widget-drag-handle@0.38.2
  - @labre/affine-widget-edgeless-auto-connect@0.38.2
  - @labre/affine-widget-edgeless-dragging-area@0.38.2
  - @labre/affine-widget-edgeless-selected-rect@0.38.2
  - @labre/affine-widget-edgeless-toolbar@0.38.2
  - @labre/affine-widget-edgeless-zoom-toolbar@0.38.2
  - @labre/affine-widget-frame-title@0.38.2
  - @labre/affine-widget-keyboard-toolbar@0.38.2
  - @labre/affine-widget-linked-doc@0.38.2
  - @labre/affine-widget-note-slicer@0.38.2
  - @labre/affine-widget-page-dragging-area@0.38.2
  - @labre/affine-widget-remote-selection@0.38.2
  - @labre/affine-widget-scroll-anchoring@0.38.2
  - @labre/affine-widget-slash-menu@0.38.2
  - @labre/affine-widget-toolbar@0.38.2
  - @labre/affine-widget-viewport-overlay@0.38.2
  - @labre/affine-ext-loader@0.38.2
  - @labre/global@0.38.2
  - @labre/store@0.38.2
  - @labre/sync@0.38.2

## 0.38.1

### Patch Changes

- Updated dependencies [f0e3906]
  - @labre/affine-gfx-ddd-event-storming@0.38.1
  - @labre/affine-gfx-ddd-core-domain@0.38.1
  - @labre/affine-gfx-ddd-context-map@0.38.1
  - @labre/affine-gfx-ddd-aggregate@0.38.1
  - @labre/affine-block-attachment@0.38.1
  - @labre/affine-block-bookmark@0.38.1
  - @labre/affine-block-callout@0.38.1
  - @labre/affine-block-code@0.38.1
  - @labre/affine-block-data-view@0.38.1
  - @labre/affine-block-database@0.38.1
  - @labre/affine-block-divider@0.38.1
  - @labre/affine-block-edgeless-text@0.38.1
  - @labre/affine-block-embed@0.38.1
  - @labre/affine-block-embed-doc@0.38.1
  - @labre/affine-block-frame@0.38.1
  - @labre/affine-block-image@0.38.1
  - @labre/affine-block-latex@0.38.1
  - @labre/affine-block-list@0.38.1
  - @labre/affine-block-note@0.38.1
  - @labre/affine-block-paragraph@0.38.1
  - @labre/affine-block-root@0.38.1
  - @labre/affine-block-surface@0.38.1
  - @labre/affine-block-surface-ref@0.38.1
  - @labre/affine-block-table@0.38.1
  - @labre/affine-components@0.38.1
  - @labre/data-view@0.38.1
  - @labre/affine-ext-loader@0.38.1
  - @labre/affine-foundation@0.38.1
  - @labre/affine-fragment-adapter-panel@0.38.1
  - @labre/affine-fragment-doc-title@0.38.1
  - @labre/affine-fragment-frame-panel@0.38.1
  - @labre/affine-fragment-outline@0.38.1
  - @labre/affine-gfx-bpmn@0.38.1
  - @labre/affine-gfx-brush@0.38.1
  - @labre/affine-gfx-c4@0.38.1
  - @labre/affine-gfx-connector@0.38.1
  - @labre/affine-gfx-cynefin-estuarine@0.38.1
  - @labre/affine-gfx-ddd-shared@0.38.1
  - @labre/affine-gfx-edgy@0.38.1
  - @labre/affine-gfx-group@0.38.1
  - @labre/affine-gfx-link@0.38.1
  - @labre/affine-gfx-mindmap@0.38.1
  - @labre/affine-gfx-note@0.38.1
  - @labre/affine-gfx-pointer@0.38.1
  - @labre/affine-gfx-shape@0.38.1
  - @labre/affine-gfx-template@0.38.1
  - @labre/affine-gfx-text@0.38.1
  - @labre/affine-gfx-turbo-renderer@0.38.1
  - @labre/affine-gfx-wardley@0.38.1
  - @labre/affine-inline-comment@0.38.1
  - @labre/affine-inline-footnote@0.38.1
  - @labre/affine-inline-latex@0.38.1
  - @labre/affine-inline-link@0.38.1
  - @labre/affine-inline-mention@0.38.1
  - @labre/affine-inline-preset@0.38.1
  - @labre/affine-inline-reference@0.38.1
  - @labre/affine-model@0.38.1
  - @labre/affine-rich-text@0.38.1
  - @labre/affine-shared@0.38.1
  - @labre/affine-widget-drag-handle@0.38.1
  - @labre/affine-widget-edgeless-auto-connect@0.38.1
  - @labre/affine-widget-edgeless-dragging-area@0.38.1
  - @labre/affine-widget-edgeless-selected-rect@0.38.1
  - @labre/affine-widget-edgeless-toolbar@0.38.1
  - @labre/affine-widget-edgeless-zoom-toolbar@0.38.1
  - @labre/affine-widget-frame-title@0.38.1
  - @labre/affine-widget-keyboard-toolbar@0.38.1
  - @labre/affine-widget-linked-doc@0.38.1
  - @labre/affine-widget-note-slicer@0.38.1
  - @labre/affine-widget-page-dragging-area@0.38.1
  - @labre/affine-widget-remote-selection@0.38.1
  - @labre/affine-widget-scroll-anchoring@0.38.1
  - @labre/affine-widget-slash-menu@0.38.1
  - @labre/affine-widget-toolbar@0.38.1
  - @labre/affine-widget-viewport-overlay@0.38.1
  - @labre/global@0.38.1
  - @labre/std@0.38.1
  - @labre/store@0.38.1
  - @labre/sync@0.38.1

## 0.38.0

### Patch Changes

- 206b5a1: fix(edgeless): a framework background never covers what is drawn on it

  - A board, map or pool created AFTER the elements it surrounds now lands under them instead of hiding them.
  - Anything dropped onto a board that sits above it is raised just above that board, and still below the board's own artefacts.
  - Superposed boards stack in the order they were placed, each under its own artefacts — a cross-reading is now possible.
  - One rule for every framework: EDGY, Wardley, C4, BPMN, Cynefin, Estuarine and the DDD boards all answer the same way.

- Updated dependencies [28c0609]
- Updated dependencies [206b5a1]
- Updated dependencies [6a7c31a]
- Updated dependencies [90a23e1]
- Updated dependencies [b202320]
- Updated dependencies [4566e8f]
- Updated dependencies [6aa0081]
- Updated dependencies [f28a24f]
- Updated dependencies [bdcf958]
- Updated dependencies [3fcaf5d]
- Updated dependencies [495ceb9]
- Updated dependencies [5bf6a03]
- Updated dependencies [5faf2db]
- Updated dependencies [13d17cf]
- Updated dependencies [65bfe30]
- Updated dependencies [dd22937]
- Updated dependencies [2b18c93]
  - @labre/affine-block-surface@0.38.0
  - @labre/affine-block-frame@0.38.0
  - @labre/affine-model@0.38.0
  - @labre/affine-gfx-bpmn@0.38.0
  - @labre/affine-gfx-wardley@0.38.0
  - @labre/affine-inline-link@0.38.0
  - @labre/affine-shared@0.38.0
  - @labre/affine-gfx-c4@0.38.0
  - @labre/affine-gfx-cynefin-estuarine@0.38.0
  - @labre/affine-gfx-ddd-shared@0.38.0
  - @labre/affine-gfx-ddd-event-storming@0.38.0
  - @labre/affine-gfx-ddd-core-domain@0.38.0
  - @labre/affine-gfx-ddd-context-map@0.38.0
  - @labre/affine-gfx-ddd-aggregate@0.38.0
  - @labre/affine-gfx-edgy@0.38.0
  - @labre/affine-gfx-template@0.38.0
  - @labre/affine-gfx-group@0.38.0
  - @labre/affine-block-attachment@0.38.0
  - @labre/affine-block-bookmark@0.38.0
  - @labre/affine-block-edgeless-text@0.38.0
  - @labre/affine-block-embed@0.38.0
  - @labre/affine-block-embed-doc@0.38.0
  - @labre/affine-block-image@0.38.0
  - @labre/affine-block-note@0.38.0
  - @labre/affine-block-root@0.38.0
  - @labre/affine-block-surface-ref@0.38.0
  - @labre/affine-fragment-doc-title@0.38.0
  - @labre/affine-fragment-frame-panel@0.38.0
  - @labre/affine-gfx-brush@0.38.0
  - @labre/affine-gfx-connector@0.38.0
  - @labre/affine-gfx-link@0.38.0
  - @labre/affine-gfx-mindmap@0.38.0
  - @labre/affine-gfx-note@0.38.0
  - @labre/affine-gfx-pointer@0.38.0
  - @labre/affine-gfx-shape@0.38.0
  - @labre/affine-gfx-text@0.38.0
  - @labre/affine-widget-drag-handle@0.38.0
  - @labre/affine-widget-edgeless-auto-connect@0.38.0
  - @labre/affine-widget-edgeless-dragging-area@0.38.0
  - @labre/affine-widget-edgeless-selected-rect@0.38.0
  - @labre/affine-widget-edgeless-toolbar@0.38.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.38.0
  - @labre/affine-widget-frame-title@0.38.0
  - @labre/affine-widget-keyboard-toolbar@0.38.0
  - @labre/affine-widget-note-slicer@0.38.0
  - @labre/affine-widget-remote-selection@0.38.0
  - @labre/affine-widget-toolbar@0.38.0
  - @labre/affine-block-callout@0.38.0
  - @labre/affine-block-code@0.38.0
  - @labre/affine-block-data-view@0.38.0
  - @labre/affine-block-database@0.38.0
  - @labre/affine-block-divider@0.38.0
  - @labre/affine-block-latex@0.38.0
  - @labre/affine-block-list@0.38.0
  - @labre/affine-block-paragraph@0.38.0
  - @labre/affine-block-table@0.38.0
  - @labre/affine-components@0.38.0
  - @labre/affine-fragment-adapter-panel@0.38.0
  - @labre/affine-fragment-outline@0.38.0
  - @labre/affine-inline-comment@0.38.0
  - @labre/affine-inline-footnote@0.38.0
  - @labre/affine-inline-latex@0.38.0
  - @labre/affine-inline-mention@0.38.0
  - @labre/affine-inline-preset@0.38.0
  - @labre/affine-inline-reference@0.38.0
  - @labre/affine-rich-text@0.38.0
  - @labre/affine-widget-linked-doc@0.38.0
  - @labre/affine-widget-page-dragging-area@0.38.0
  - @labre/affine-widget-scroll-anchoring@0.38.0
  - @labre/affine-widget-viewport-overlay@0.38.0
  - @labre/data-view@0.38.0
  - @labre/affine-foundation@0.38.0
  - @labre/affine-widget-slash-menu@0.38.0
  - @labre/affine-ext-loader@0.38.0
  - @labre/affine-gfx-turbo-renderer@0.38.0
  - @labre/global@0.38.0
  - @labre/std@0.38.0
  - @labre/store@0.38.0
  - @labre/sync@0.38.0

## 0.37.0

### Patch Changes

- 9c7947d: feat(edgeless): every framework's artefacts can be read, not only Wardley's

  The reversed reading (MF3) shipped generic and was used once. The engine, the
  click on the contextual toolbar and the panel never named a framework — but
  `gfx/wardley/src/view.ts` was the only file that ever registered a
  `ReadingProfile`, and the panel is gated on one. So "Read this component"
  appeared on a Wardley component and nowhere else: an EDGY element, a BPMN task,
  a C4 container, an Estuarine constraint had no entry at all, and nothing
  failed. The product owner found it by clicking.

  **Seven profiles more, declared where they belong.** Each framework now
  declares its own `reading.ts` and registers it from its FLAG-GATED view
  extension, exactly as Wardley does (reading is tooling, `docs/adr/0009`).
  Selecting any role-carrying artefact opens the panel with its type and the
  chain it specialises, its typed relations, and the Linked / Not linked section
  with "Link to a record". Four frameworks needed more than one profile —
  BPMN has four parent-less node families and C4's four levels are deliberately
  flat — and no role was invented to spare them: an id is forever
  (`docs/adr/0007`).

  **The panel stopped speaking Wardley.** `ReadingProfile.relation` now carries
  the framework's own two words for the ends of its relation, so a sequence flow
  reads "Followed by" / "Preceded by", a context map "Downstream" / "Upstream",
  a storming board "Leads to" / "Follows". It also carries an opt-in
  `geometry: 'vertical'`, which only Wardley takes: on a value chain a consumer
  is drawn above what it needs, so a link pointing the other way contradicts the
  drawing and the value flow can be read from the bottom up. On a pool or a
  context map neither sentence is true, so the contradiction note and the value
  flow section are simply absent — as is the evolution phase for a framework
  that declares no frame. A Wardley map's panel is unchanged, word for word.

  **Reading is not validation**, and `docs/adr/0013` says so in an amendment: the
  Estuarine constraint hexagon gets a profile (type and record, no rule, no
  verdict); a free element on a Cynefin board carries no role and stays
  unreadable, which is that decision working rather than a gap.

  Two smaller corrections travel with it. The phase comparison now accepts the
  zone label the HOST's catalogue gives, so a French deployment storing
  "Produit" is no longer told for ever that its board disagrees. And the two
  relation wordings moved out of the translation manifest's chrome table into
  Wardley's own declaration, with the same keys and the same English — a host
  that already translated them translates nothing twice.

- Updated dependencies [9c7947d]
  - @labre/affine-block-surface@0.37.0
  - @labre/affine-gfx-edgy@0.37.0
  - @labre/affine-gfx-bpmn@0.37.0
  - @labre/affine-gfx-c4@0.37.0
  - @labre/affine-gfx-cynefin-estuarine@0.37.0
  - @labre/affine-gfx-ddd-event-storming@0.37.0
  - @labre/affine-gfx-ddd-core-domain@0.37.0
  - @labre/affine-gfx-ddd-context-map@0.37.0
  - @labre/affine-gfx-wardley@0.37.0
  - @labre/affine-block-attachment@0.37.0
  - @labre/affine-block-bookmark@0.37.0
  - @labre/affine-block-edgeless-text@0.37.0
  - @labre/affine-block-embed@0.37.0
  - @labre/affine-block-embed-doc@0.37.0
  - @labre/affine-block-frame@0.37.0
  - @labre/affine-block-image@0.37.0
  - @labre/affine-block-note@0.37.0
  - @labre/affine-block-root@0.37.0
  - @labre/affine-block-surface-ref@0.37.0
  - @labre/affine-fragment-doc-title@0.37.0
  - @labre/affine-fragment-frame-panel@0.37.0
  - @labre/affine-gfx-brush@0.37.0
  - @labre/affine-gfx-connector@0.37.0
  - @labre/affine-gfx-ddd-aggregate@0.37.0
  - @labre/affine-gfx-ddd-shared@0.37.0
  - @labre/affine-gfx-group@0.37.0
  - @labre/affine-gfx-link@0.37.0
  - @labre/affine-gfx-mindmap@0.37.0
  - @labre/affine-gfx-note@0.37.0
  - @labre/affine-gfx-pointer@0.37.0
  - @labre/affine-gfx-shape@0.37.0
  - @labre/affine-gfx-template@0.37.0
  - @labre/affine-gfx-text@0.37.0
  - @labre/affine-widget-drag-handle@0.37.0
  - @labre/affine-widget-edgeless-auto-connect@0.37.0
  - @labre/affine-widget-edgeless-dragging-area@0.37.0
  - @labre/affine-widget-edgeless-selected-rect@0.37.0
  - @labre/affine-widget-edgeless-toolbar@0.37.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.37.0
  - @labre/affine-widget-frame-title@0.37.0
  - @labre/affine-widget-keyboard-toolbar@0.37.0
  - @labre/affine-widget-note-slicer@0.37.0
  - @labre/affine-widget-remote-selection@0.37.0
  - @labre/affine-widget-toolbar@0.37.0
  - @labre/affine-widget-linked-doc@0.37.0
  - @labre/affine-block-latex@0.37.0
  - @labre/affine-fragment-outline@0.37.0
  - @labre/affine-block-database@0.37.0
  - @labre/affine-block-data-view@0.37.0
  - @labre/affine-block-callout@0.37.0
  - @labre/affine-block-code@0.37.0
  - @labre/affine-block-divider@0.37.0
  - @labre/affine-block-list@0.37.0
  - @labre/affine-block-paragraph@0.37.0
  - @labre/affine-block-table@0.37.0
  - @labre/affine-components@0.37.0
  - @labre/data-view@0.37.0
  - @labre/affine-ext-loader@0.37.0
  - @labre/affine-foundation@0.37.0
  - @labre/affine-fragment-adapter-panel@0.37.0
  - @labre/affine-gfx-turbo-renderer@0.37.0
  - @labre/affine-inline-comment@0.37.0
  - @labre/affine-inline-footnote@0.37.0
  - @labre/affine-inline-latex@0.37.0
  - @labre/affine-inline-link@0.37.0
  - @labre/affine-inline-mention@0.37.0
  - @labre/affine-inline-preset@0.37.0
  - @labre/affine-inline-reference@0.37.0
  - @labre/affine-model@0.37.0
  - @labre/affine-rich-text@0.37.0
  - @labre/affine-shared@0.37.0
  - @labre/affine-widget-page-dragging-area@0.37.0
  - @labre/affine-widget-scroll-anchoring@0.37.0
  - @labre/affine-widget-slash-menu@0.37.0
  - @labre/affine-widget-viewport-overlay@0.37.0
  - @labre/global@0.37.0
  - @labre/std@0.37.0
  - @labre/store@0.37.0
  - @labre/sync@0.37.0

## 0.36.0

### Patch Changes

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

- Updated dependencies [eab1785]
- Updated dependencies [9fa662a]
- Updated dependencies [60fb357]
- Updated dependencies [3db21ea]
- Updated dependencies [7381b0b]
- Updated dependencies [f7c5b9b]
- Updated dependencies [1149791]
  - @labre/affine-gfx-wardley@0.36.0
  - @labre/affine-components@0.36.0
  - @labre/affine-block-surface@0.36.0
  - @labre/affine-shared@0.36.0
  - @labre/std@0.36.0
  - @labre/affine-gfx-bpmn@0.36.0
  - @labre/affine-gfx-c4@0.36.0
  - @labre/affine-gfx-edgy@0.36.0
  - @labre/affine-gfx-cynefin-estuarine@0.36.0
  - @labre/affine-gfx-ddd-event-storming@0.36.0
  - @labre/affine-gfx-ddd-core-domain@0.36.0
  - @labre/affine-gfx-ddd-context-map@0.36.0
  - @labre/affine-model@0.36.0
  - @labre/affine-gfx-shape@0.36.0
  - @labre/affine-block-attachment@0.36.0
  - @labre/affine-block-bookmark@0.36.0
  - @labre/affine-block-callout@0.36.0
  - @labre/affine-block-code@0.36.0
  - @labre/affine-block-data-view@0.36.0
  - @labre/affine-block-database@0.36.0
  - @labre/affine-block-divider@0.36.0
  - @labre/affine-block-edgeless-text@0.36.0
  - @labre/affine-block-embed@0.36.0
  - @labre/affine-block-embed-doc@0.36.0
  - @labre/affine-block-frame@0.36.0
  - @labre/affine-block-image@0.36.0
  - @labre/affine-block-latex@0.36.0
  - @labre/affine-block-list@0.36.0
  - @labre/affine-block-note@0.36.0
  - @labre/affine-block-paragraph@0.36.0
  - @labre/affine-block-root@0.36.0
  - @labre/affine-block-surface-ref@0.36.0
  - @labre/affine-block-table@0.36.0
  - @labre/data-view@0.36.0
  - @labre/affine-foundation@0.36.0
  - @labre/affine-fragment-adapter-panel@0.36.0
  - @labre/affine-fragment-doc-title@0.36.0
  - @labre/affine-fragment-frame-panel@0.36.0
  - @labre/affine-fragment-outline@0.36.0
  - @labre/affine-gfx-brush@0.36.0
  - @labre/affine-gfx-connector@0.36.0
  - @labre/affine-gfx-group@0.36.0
  - @labre/affine-gfx-link@0.36.0
  - @labre/affine-gfx-mindmap@0.36.0
  - @labre/affine-gfx-note@0.36.0
  - @labre/affine-gfx-pointer@0.36.0
  - @labre/affine-gfx-template@0.36.0
  - @labre/affine-gfx-text@0.36.0
  - @labre/affine-inline-footnote@0.36.0
  - @labre/affine-inline-latex@0.36.0
  - @labre/affine-inline-link@0.36.0
  - @labre/affine-inline-mention@0.36.0
  - @labre/affine-inline-preset@0.36.0
  - @labre/affine-inline-reference@0.36.0
  - @labre/affine-rich-text@0.36.0
  - @labre/affine-widget-drag-handle@0.36.0
  - @labre/affine-widget-edgeless-auto-connect@0.36.0
  - @labre/affine-widget-edgeless-dragging-area@0.36.0
  - @labre/affine-widget-edgeless-selected-rect@0.36.0
  - @labre/affine-widget-edgeless-toolbar@0.36.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.36.0
  - @labre/affine-widget-frame-title@0.36.0
  - @labre/affine-widget-keyboard-toolbar@0.36.0
  - @labre/affine-widget-linked-doc@0.36.0
  - @labre/affine-widget-note-slicer@0.36.0
  - @labre/affine-widget-page-dragging-area@0.36.0
  - @labre/affine-widget-remote-selection@0.36.0
  - @labre/affine-widget-slash-menu@0.36.0
  - @labre/affine-widget-toolbar@0.36.0
  - @labre/affine-widget-viewport-overlay@0.36.0
  - @labre/affine-gfx-ddd-aggregate@0.36.0
  - @labre/affine-gfx-ddd-shared@0.36.0
  - @labre/affine-inline-comment@0.36.0
  - @labre/affine-widget-scroll-anchoring@0.36.0
  - @labre/affine-gfx-turbo-renderer@0.36.0
  - @labre/affine-ext-loader@0.36.0
  - @labre/global@0.36.0
  - @labre/store@0.36.0
  - @labre/sync@0.36.0

## 0.35.0

### Patch Changes

- Updated dependencies [aca4653]
- Updated dependencies [e389df0]
- Updated dependencies [6e4306c]
- Updated dependencies [ea5d249]
- Updated dependencies [e9cd7e1]
- Updated dependencies [de3560d]
- Updated dependencies [7f09608]
- Updated dependencies [ad21e60]
- Updated dependencies [cf0d8a1]
- Updated dependencies [053735f]
  - @labre/affine-gfx-ddd-core-domain@0.35.0
  - @labre/affine-gfx-ddd-shared@0.35.0
  - @labre/affine-gfx-ddd-event-storming@0.35.0
  - @labre/affine-components@0.35.0
  - @labre/affine-block-surface@0.35.0
  - @labre/affine-gfx-c4@0.35.0
  - @labre/affine-gfx-wardley@0.35.0
  - @labre/affine-shared@0.35.0
  - @labre/std@0.35.0
  - @labre/affine-model@0.35.0
  - @labre/affine-gfx-connector@0.35.0
  - @labre/affine-widget-edgeless-toolbar@0.35.0
  - @labre/affine-gfx-ddd-aggregate@0.35.0
  - @labre/affine-gfx-ddd-context-map@0.35.0
  - @labre/affine-gfx-edgy@0.35.0
  - @labre/affine-block-attachment@0.35.0
  - @labre/affine-block-bookmark@0.35.0
  - @labre/affine-block-callout@0.35.0
  - @labre/affine-block-code@0.35.0
  - @labre/affine-block-data-view@0.35.0
  - @labre/affine-block-database@0.35.0
  - @labre/affine-block-divider@0.35.0
  - @labre/affine-block-edgeless-text@0.35.0
  - @labre/affine-block-embed@0.35.0
  - @labre/affine-block-embed-doc@0.35.0
  - @labre/affine-block-frame@0.35.0
  - @labre/affine-block-image@0.35.0
  - @labre/affine-block-latex@0.35.0
  - @labre/affine-block-list@0.35.0
  - @labre/affine-block-note@0.35.0
  - @labre/affine-block-paragraph@0.35.0
  - @labre/affine-block-root@0.35.0
  - @labre/affine-block-surface-ref@0.35.0
  - @labre/affine-block-table@0.35.0
  - @labre/data-view@0.35.0
  - @labre/affine-foundation@0.35.0
  - @labre/affine-fragment-adapter-panel@0.35.0
  - @labre/affine-fragment-doc-title@0.35.0
  - @labre/affine-fragment-frame-panel@0.35.0
  - @labre/affine-fragment-outline@0.35.0
  - @labre/affine-gfx-bpmn@0.35.0
  - @labre/affine-gfx-brush@0.35.0
  - @labre/affine-gfx-group@0.35.0
  - @labre/affine-gfx-link@0.35.0
  - @labre/affine-gfx-mindmap@0.35.0
  - @labre/affine-gfx-note@0.35.0
  - @labre/affine-gfx-pointer@0.35.0
  - @labre/affine-gfx-shape@0.35.0
  - @labre/affine-gfx-template@0.35.0
  - @labre/affine-gfx-text@0.35.0
  - @labre/affine-inline-footnote@0.35.0
  - @labre/affine-inline-latex@0.35.0
  - @labre/affine-inline-link@0.35.0
  - @labre/affine-inline-mention@0.35.0
  - @labre/affine-inline-preset@0.35.0
  - @labre/affine-inline-reference@0.35.0
  - @labre/affine-rich-text@0.35.0
  - @labre/affine-widget-drag-handle@0.35.0
  - @labre/affine-widget-edgeless-auto-connect@0.35.0
  - @labre/affine-widget-edgeless-dragging-area@0.35.0
  - @labre/affine-widget-edgeless-selected-rect@0.35.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.35.0
  - @labre/affine-widget-frame-title@0.35.0
  - @labre/affine-widget-keyboard-toolbar@0.35.0
  - @labre/affine-widget-linked-doc@0.35.0
  - @labre/affine-widget-note-slicer@0.35.0
  - @labre/affine-widget-page-dragging-area@0.35.0
  - @labre/affine-widget-remote-selection@0.35.0
  - @labre/affine-widget-slash-menu@0.35.0
  - @labre/affine-widget-toolbar@0.35.0
  - @labre/affine-widget-viewport-overlay@0.35.0
  - @labre/affine-gfx-cynefin-estuarine@0.35.0
  - @labre/affine-inline-comment@0.35.0
  - @labre/affine-widget-scroll-anchoring@0.35.0
  - @labre/affine-gfx-turbo-renderer@0.35.0
  - @labre/affine-ext-loader@0.35.0
  - @labre/global@0.35.0
  - @labre/store@0.35.0
  - @labre/sync@0.35.0

## 0.34.2

### Patch Changes

- Updated dependencies [ba50b12]
  - @labre/affine-gfx-wardley@0.34.2
  - @labre/affine-block-attachment@0.34.2
  - @labre/affine-block-bookmark@0.34.2
  - @labre/affine-block-callout@0.34.2
  - @labre/affine-block-code@0.34.2
  - @labre/affine-block-data-view@0.34.2
  - @labre/affine-block-database@0.34.2
  - @labre/affine-block-divider@0.34.2
  - @labre/affine-block-edgeless-text@0.34.2
  - @labre/affine-block-embed@0.34.2
  - @labre/affine-block-embed-doc@0.34.2
  - @labre/affine-block-frame@0.34.2
  - @labre/affine-block-image@0.34.2
  - @labre/affine-block-latex@0.34.2
  - @labre/affine-block-list@0.34.2
  - @labre/affine-block-note@0.34.2
  - @labre/affine-block-paragraph@0.34.2
  - @labre/affine-block-root@0.34.2
  - @labre/affine-block-surface@0.34.2
  - @labre/affine-block-surface-ref@0.34.2
  - @labre/affine-block-table@0.34.2
  - @labre/affine-components@0.34.2
  - @labre/data-view@0.34.2
  - @labre/affine-ext-loader@0.34.2
  - @labre/affine-foundation@0.34.2
  - @labre/affine-fragment-adapter-panel@0.34.2
  - @labre/affine-fragment-doc-title@0.34.2
  - @labre/affine-fragment-frame-panel@0.34.2
  - @labre/affine-fragment-outline@0.34.2
  - @labre/affine-gfx-bpmn@0.34.2
  - @labre/affine-gfx-brush@0.34.2
  - @labre/affine-gfx-c4@0.34.2
  - @labre/affine-gfx-connector@0.34.2
  - @labre/affine-gfx-cynefin-estuarine@0.34.2
  - @labre/affine-gfx-ddd-aggregate@0.34.2
  - @labre/affine-gfx-ddd-context-map@0.34.2
  - @labre/affine-gfx-ddd-core-domain@0.34.2
  - @labre/affine-gfx-ddd-event-storming@0.34.2
  - @labre/affine-gfx-ddd-shared@0.34.2
  - @labre/affine-gfx-edgy@0.34.2
  - @labre/affine-gfx-group@0.34.2
  - @labre/affine-gfx-link@0.34.2
  - @labre/affine-gfx-mindmap@0.34.2
  - @labre/affine-gfx-note@0.34.2
  - @labre/affine-gfx-pointer@0.34.2
  - @labre/affine-gfx-shape@0.34.2
  - @labre/affine-gfx-template@0.34.2
  - @labre/affine-gfx-text@0.34.2
  - @labre/affine-gfx-turbo-renderer@0.34.2
  - @labre/affine-inline-comment@0.34.2
  - @labre/affine-inline-footnote@0.34.2
  - @labre/affine-inline-latex@0.34.2
  - @labre/affine-inline-link@0.34.2
  - @labre/affine-inline-mention@0.34.2
  - @labre/affine-inline-preset@0.34.2
  - @labre/affine-inline-reference@0.34.2
  - @labre/affine-model@0.34.2
  - @labre/affine-rich-text@0.34.2
  - @labre/affine-shared@0.34.2
  - @labre/affine-widget-drag-handle@0.34.2
  - @labre/affine-widget-edgeless-auto-connect@0.34.2
  - @labre/affine-widget-edgeless-dragging-area@0.34.2
  - @labre/affine-widget-edgeless-selected-rect@0.34.2
  - @labre/affine-widget-edgeless-toolbar@0.34.2
  - @labre/affine-widget-edgeless-zoom-toolbar@0.34.2
  - @labre/affine-widget-frame-title@0.34.2
  - @labre/affine-widget-keyboard-toolbar@0.34.2
  - @labre/affine-widget-linked-doc@0.34.2
  - @labre/affine-widget-note-slicer@0.34.2
  - @labre/affine-widget-page-dragging-area@0.34.2
  - @labre/affine-widget-remote-selection@0.34.2
  - @labre/affine-widget-scroll-anchoring@0.34.2
  - @labre/affine-widget-slash-menu@0.34.2
  - @labre/affine-widget-toolbar@0.34.2
  - @labre/affine-widget-viewport-overlay@0.34.2
  - @labre/global@0.34.2
  - @labre/std@0.34.2
  - @labre/store@0.34.2
  - @labre/sync@0.34.2

## 0.34.1

### Patch Changes

- Updated dependencies [6120f7a]
- Updated dependencies [cb49bb1]
  - @labre/affine-model@0.34.1
  - @labre/affine-gfx-bpmn@0.34.1
  - @labre/affine-gfx-c4@0.34.1
  - @labre/affine-gfx-edgy@0.34.1
  - @labre/affine-gfx-wardley@0.34.1
  - @labre/std@0.34.1
  - @labre/affine-block-surface@0.34.1
  - @labre/affine-block-attachment@0.34.1
  - @labre/affine-block-bookmark@0.34.1
  - @labre/affine-block-callout@0.34.1
  - @labre/affine-block-code@0.34.1
  - @labre/affine-block-data-view@0.34.1
  - @labre/affine-block-database@0.34.1
  - @labre/affine-block-divider@0.34.1
  - @labre/affine-block-edgeless-text@0.34.1
  - @labre/affine-block-embed@0.34.1
  - @labre/affine-block-embed-doc@0.34.1
  - @labre/affine-block-frame@0.34.1
  - @labre/affine-block-image@0.34.1
  - @labre/affine-block-latex@0.34.1
  - @labre/affine-block-list@0.34.1
  - @labre/affine-block-note@0.34.1
  - @labre/affine-block-paragraph@0.34.1
  - @labre/affine-block-root@0.34.1
  - @labre/affine-block-surface-ref@0.34.1
  - @labre/affine-block-table@0.34.1
  - @labre/affine-components@0.34.1
  - @labre/affine-fragment-adapter-panel@0.34.1
  - @labre/affine-fragment-doc-title@0.34.1
  - @labre/affine-fragment-frame-panel@0.34.1
  - @labre/affine-fragment-outline@0.34.1
  - @labre/affine-gfx-brush@0.34.1
  - @labre/affine-gfx-connector@0.34.1
  - @labre/affine-gfx-cynefin-estuarine@0.34.1
  - @labre/affine-gfx-ddd-aggregate@0.34.1
  - @labre/affine-gfx-ddd-context-map@0.34.1
  - @labre/affine-gfx-ddd-core-domain@0.34.1
  - @labre/affine-gfx-ddd-event-storming@0.34.1
  - @labre/affine-gfx-ddd-shared@0.34.1
  - @labre/affine-gfx-group@0.34.1
  - @labre/affine-gfx-link@0.34.1
  - @labre/affine-gfx-mindmap@0.34.1
  - @labre/affine-gfx-note@0.34.1
  - @labre/affine-gfx-pointer@0.34.1
  - @labre/affine-gfx-shape@0.34.1
  - @labre/affine-gfx-template@0.34.1
  - @labre/affine-gfx-text@0.34.1
  - @labre/affine-inline-comment@0.34.1
  - @labre/affine-inline-footnote@0.34.1
  - @labre/affine-inline-latex@0.34.1
  - @labre/affine-inline-link@0.34.1
  - @labre/affine-inline-mention@0.34.1
  - @labre/affine-inline-preset@0.34.1
  - @labre/affine-inline-reference@0.34.1
  - @labre/affine-rich-text@0.34.1
  - @labre/affine-shared@0.34.1
  - @labre/affine-widget-drag-handle@0.34.1
  - @labre/affine-widget-edgeless-auto-connect@0.34.1
  - @labre/affine-widget-edgeless-dragging-area@0.34.1
  - @labre/affine-widget-edgeless-selected-rect@0.34.1
  - @labre/affine-widget-edgeless-toolbar@0.34.1
  - @labre/affine-widget-edgeless-zoom-toolbar@0.34.1
  - @labre/affine-widget-frame-title@0.34.1
  - @labre/affine-widget-keyboard-toolbar@0.34.1
  - @labre/affine-widget-linked-doc@0.34.1
  - @labre/affine-widget-note-slicer@0.34.1
  - @labre/affine-widget-page-dragging-area@0.34.1
  - @labre/affine-widget-remote-selection@0.34.1
  - @labre/affine-widget-scroll-anchoring@0.34.1
  - @labre/affine-widget-toolbar@0.34.1
  - @labre/affine-widget-viewport-overlay@0.34.1
  - @labre/data-view@0.34.1
  - @labre/affine-foundation@0.34.1
  - @labre/affine-gfx-turbo-renderer@0.34.1
  - @labre/affine-widget-slash-menu@0.34.1
  - @labre/affine-ext-loader@0.34.1
  - @labre/global@0.34.1
  - @labre/store@0.34.1
  - @labre/sync@0.34.1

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
- Updated dependencies [6551c82]
- Updated dependencies [5f76ab3]
- Updated dependencies [f09d68c]
  - @labre/std@0.34.0
  - @labre/affine-gfx-wardley@0.34.0
  - @labre/affine-gfx-edgy@0.34.0
  - @labre/affine-gfx-cynefin-estuarine@0.34.0
  - @labre/affine-gfx-bpmn@0.34.0
  - @labre/affine-gfx-c4@0.34.0
  - @labre/affine-gfx-ddd-event-storming@0.34.0
  - @labre/affine-gfx-ddd-core-domain@0.34.0
  - @labre/affine-gfx-ddd-context-map@0.34.0
  - @labre/affine-shared@0.34.0
  - @labre/affine-block-root@0.34.0
  - @labre/affine-block-surface@0.34.0
  - @labre/affine-block-attachment@0.34.0
  - @labre/affine-block-bookmark@0.34.0
  - @labre/affine-block-code@0.34.0
  - @labre/affine-block-database@0.34.0
  - @labre/affine-block-embed@0.34.0
  - @labre/affine-block-embed-doc@0.34.0
  - @labre/affine-block-frame@0.34.0
  - @labre/affine-block-image@0.34.0
  - @labre/affine-block-note@0.34.0
  - @labre/affine-block-surface-ref@0.34.0
  - @labre/affine-components@0.34.0
  - @labre/affine-inline-link@0.34.0
  - @labre/affine-inline-reference@0.34.0
  - @labre/affine-widget-toolbar@0.34.0
  - @labre/affine-widget-edgeless-toolbar@0.34.0
  - @labre/affine-widget-slash-menu@0.34.0
  - @labre/affine-widget-keyboard-toolbar@0.34.0
  - @labre/affine-block-callout@0.34.0
  - @labre/affine-block-data-view@0.34.0
  - @labre/affine-block-divider@0.34.0
  - @labre/affine-block-edgeless-text@0.34.0
  - @labre/affine-block-latex@0.34.0
  - @labre/affine-block-list@0.34.0
  - @labre/affine-block-paragraph@0.34.0
  - @labre/affine-block-table@0.34.0
  - @labre/data-view@0.34.0
  - @labre/affine-foundation@0.34.0
  - @labre/affine-fragment-adapter-panel@0.34.0
  - @labre/affine-fragment-doc-title@0.34.0
  - @labre/affine-fragment-frame-panel@0.34.0
  - @labre/affine-fragment-outline@0.34.0
  - @labre/affine-gfx-brush@0.34.0
  - @labre/affine-gfx-connector@0.34.0
  - @labre/affine-gfx-ddd-aggregate@0.34.0
  - @labre/affine-gfx-ddd-shared@0.34.0
  - @labre/affine-gfx-group@0.34.0
  - @labre/affine-gfx-link@0.34.0
  - @labre/affine-gfx-mindmap@0.34.0
  - @labre/affine-gfx-note@0.34.0
  - @labre/affine-gfx-pointer@0.34.0
  - @labre/affine-gfx-shape@0.34.0
  - @labre/affine-gfx-template@0.34.0
  - @labre/affine-gfx-text@0.34.0
  - @labre/affine-gfx-turbo-renderer@0.34.0
  - @labre/affine-inline-comment@0.34.0
  - @labre/affine-inline-footnote@0.34.0
  - @labre/affine-inline-latex@0.34.0
  - @labre/affine-inline-mention@0.34.0
  - @labre/affine-inline-preset@0.34.0
  - @labre/affine-model@0.34.0
  - @labre/affine-rich-text@0.34.0
  - @labre/affine-widget-drag-handle@0.34.0
  - @labre/affine-widget-edgeless-auto-connect@0.34.0
  - @labre/affine-widget-edgeless-dragging-area@0.34.0
  - @labre/affine-widget-edgeless-selected-rect@0.34.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.34.0
  - @labre/affine-widget-frame-title@0.34.0
  - @labre/affine-widget-linked-doc@0.34.0
  - @labre/affine-widget-note-slicer@0.34.0
  - @labre/affine-widget-page-dragging-area@0.34.0
  - @labre/affine-widget-remote-selection@0.34.0
  - @labre/affine-widget-scroll-anchoring@0.34.0
  - @labre/affine-widget-viewport-overlay@0.34.0
  - @labre/affine-ext-loader@0.34.0
  - @labre/global@0.34.0
  - @labre/store@0.34.0
  - @labre/sync@0.34.0

## 0.33.0

### Minor Changes

- 5c39582: feat(edgeless): an SVG file imports as an editable sketch

  **Somebody sent you a picture of a process, not a `.bpmn`.** Open the artefact
  catalogue, pick **Import SVG sketch**, and the drawing arrives on the canvas as
  elements you can move, recolour and rewrite: rectangles, ellipses, polygons,
  brush strokes — and every `<text>` in the file as a **free-text element you can
  double-click and edit**, which is the whole point. A label that arrived as a
  picture of a word would be a label nobody could correct.

  The entry is under **Interchange** in the catalogue sidepanel (one click away
  via _More artefacts…_), on both the BPMN and the Wardley frameworks, and it is
  also in the command palette and available to an agent. It is deliberately **not**
  in the senior sub-menu: that row carries a framework's native-format import —
  **Import BPMN XML** today — and this is the fallback for everything else.

  ### It says what it is before it opens the file

  "Best effort: recognises shapes and text, no round-trip." That sentence is the
  contract (`docs/adr/0012`, P2), and it is on the button rather than in a report
  afterwards. What lands is a **sketch you then promote**: nothing here decides
  that a rounded rectangle in your picture was a task, or that a circle was a
  Wardley component. An SVG carries a rendering, not a model, so there is nothing
  to preserve and nothing is written into the document beyond the drawing itself —
  no hidden payload, and no round-trip implied.

  ### And it never drops anything quietly

  The import report names every construct it could not read, **once per kind**: a
  `scale` or `rotate` transform it ignored (the shape is imported, at its
  untransformed position), curves it approximated by their endpoints, gradients it
  replaced with a flat neutral, transparency it flattened, and the constructs the
  sanitizer removed before the reader saw them — `<use>` and `<foreignObject>`,
  which is why a drawing built out of symbol instances can arrive nearly empty and
  now says so instead of leaving you to guess. Three hundred `<use>` instances are
  one remark, not three hundred.

  Parts of a file marked `display:none` or `visibility:hidden` are **not**
  imported, and the report says so: they draw nothing where the file came from,
  and SVG's initial fill is black — so importing an exporter's off-canvas
  scaffolding "faithfully" would put a large black slab over your board.

  The drawing also arrives at the **size the file displays it at**. An SVG whose
  `viewBox` is 1000 units wide and whose `width` is 200 is a drawing at one-fifth
  scale, and the import applies that factor to positions, sizes, stroke widths and
  font sizes alike.

  One thing worth knowing before you reach for it: a **mermaid** diagram paints
  almost entirely through a CSS `<style>` sheet, which this reader does not apply
  — so a mermaid SVG arrives in the initial colours, mostly black, with a remark
  saying why.

  A blank drawing imports as nothing plus a remark rather than an error. A file
  that is not well-formed XML is refused, by name.

  Both frameworks read through **one** parser, so they cannot drift into
  recognising different pictures — and which framework's vocabulary a picture is a
  picture _of_ stays your call, never an inference from the filename.

  ### For hosts

  `@labre/affine` is a **minor** because the library gains two commands and a new
  public function, not because anything was removed. `parseSvgSketch`,
  `SVG_SKETCH_FORMAT_ID`, `SVG_SKETCH_EXTENSION` and `SVG_SKETCH_MIME` are
  exported from `@labre/affine-block-surface`, and each framework exports its own
  capability (`BPMN_SVG_IMPORT`, `WARDLEY_SVG_IMPORT`) — so a host can build its
  own drop zone on `importInterchangeFile` without going near a picker.

  One thing to know if you render the command palette flat: `bpmn.importSvg` and
  `wardley.importSvg` **share the label "Import SVG sketch"**, because they do the
  same thing to the same file and only the framework offering it differs.
  Disambiguate on `owner` — the ids are distinct, and so is every other field.

- 48049d6: feat(edgeless): a context map is drawn on a board, and its relationships are typed

  A Context Map now has a **board** to be drawn on — a white card, deliberately
  without axes or zones, because nothing about where a bounded context sits on the
  sheet means anything. What the board is for is the frame: it is what tells the
  tool which artefacts belong to the map, and it is what a per-map level of
  requirement is written on. It is created 1400 × 900 from a new first entry in the
  Context Map palette and can be stretched freely in either direction.

  The nine **relationship patterns changed gesture**. They used to drop a little
  drawing in mid-air — a line between two points, an abbreviation tag, two letters
  — that looked like the notation and said nothing: the line was attached to
  nothing, so nobody, human or machine, could tell which contexts it related, and
  the user still had to drag both ends onto the bubbles by hand. Choosing a pattern
  now arms the link tool, pre-styled (dashed for Separate Ways and Big Ball of Mud,
  an arrowhead towards the downstream end for the five upstream/downstream ones),
  and the user draws the relationship between two contexts. For the patterns that
  have a direction the tool says which way to drag: from the upstream context to
  the downstream one.

  That is what makes the map **readable by the tool**, and five checks come with
  it. It says so when a relationship loops back onto its own context, when the same
  pattern is drawn twice between the same two contexts, when a context is parked
  off the board, and — the two that are really about DDD — when a couple carries
  both a Conformist and an Anticorruption Layer, or a Customer/Supplier plus a
  pattern that contradicts it. An Anticorruption Layer on a Customer/Supplier is
  reported more quietly, at every level of requirement, because it is a question
  and not a mistake: it is legitimate while a model is being retired, and only the
  team knows whether that is the case. Everything else stays silent — a
  relationship drawn onto a cloud, onto a note, onto anything the model has not
  named is somebody sketching.

  Two levels of requirement ship with it, **Sketch** (the default: findings are
  recorded, the canvas says nothing) and **Strict**, chosen per board from the
  board's toolbar, plus a four-point quality checklist the tool cannot judge for
  you: every relationship carries a discussed pattern, Separate Ways are
  documented, every downstream of a Big Ball of Mud is protected, the map has a
  legend.

  **Nothing already drawn changes.** Maps made before this release carry no roles,
  so not one of them is judged, and the old relationship drawings keep rendering
  exactly as they are — they are simply drawings now, and the tool has nothing to
  say about them. Redrawing one with the new tool is what makes it a statement.

- 168617d: feat(edgeless): an event storming board carries a timeline, and its flows are typed

  Event Storming now has a **board** to be stormed on — a wide white roll, 3200 ×
  1400, freely stretchable in either direction — and it carries the one thing the
  method actually has a frame of reference for: a **time axis** along the bottom,
  running left to right. Nothing else is graduated, on purpose. How high a sticky
  sits on the wall means nothing, and drawing lanes to suggest it did would invent
  a meaning the framework does not have; swimlanes are deliberately left for a
  later release rather than half-shipped. The board is created from a new first
  entry in the Event Storming palette. The axis is drawn **heavy, and labelled
  big**: the word "Time" is set large enough to be read at the zoom where a whole
  3200-wide Big Picture fits on screen, which is the zoom a Big Picture is
  actually looked at. It is the only thing the board declares, and it should not
  be the smallest thing on it.

  The palette also gains the **Aggregate**, the pale-yellow sticky a command lands
  on and the thing that raises the event. Without it the canonical sentence —
  command, aggregate, domain event — could not be drawn at all. It is created
  larger than the others, as it is on a real wall, and in a paler yellow chosen so
  that the three yellows of the notation (constraint, actor, aggregate) can be told
  apart at a glance rather than only by position.

  **Flow changed gesture.** It used to drop a little arrow in mid-air, attached to
  nothing: it looked like the notation and said nothing, and the user still had to
  drag both ends onto the stickies by hand. Choosing Flow now arms the link tool
  and says which way to drag — from what happens first to what follows — and the
  arc the user draws references the two stickies for real.

  That is what makes the wall **readable by the tool**, and three checks come with
  it. It says so when a flow runs backwards along the timeline, when an arc is not
  one of the nine sentences Event Storming says (an actor issues a command; the
  command lands on an aggregate or an external system; that raises a domain event;
  the event triggers a policy or feeds a read model), and when two stickies cover
  each other badly enough to hide a word. Everything else stays silent: an arrow
  drawn at a **hotspot** or a constraint is somebody parking a question, not making
  a claim, and the tool has nothing to say about it — nor about an arc onto a note,
  onto a plain rectangle, or onto anything the model has not named. Two flows drawn
  between the same two stickies are not reported either: a wall gets a line drawn
  twice while three people talk at once.

  There is deliberately **no check on how stickies are named**. "Order placed"
  versus "Place order" is the first thing a facilitator corrects and the most
  tempting rule of the lot — and reading marker-pen prose in whatever language the
  room speaks is not something a tool can do without being wrong every fifth
  sticky. It is a checklist item instead, beside four others the tool cannot judge
  for you: the timeline has been read out loud and reordered, every hotspot has
  been discussed, the actors and external systems are identified, the pivotal
  events are marked.

  Three levels of requirement ship with it, chosen per board from the board's own
  toolbar, because Event Storming is not one activity but three. **Big Picture
  (Sketch)** (the default) says nothing at all — a Big Picture is supposed to be
  chaotic, and a tool arguing with that hand is judging one stage of the workshop
  by the criteria of a later one. **Process modelling** turns on the timeline and
  only the timeline: that stage is about ordering the frieze, and the kinds are
  still being settled. **Software design** turns on all three.

  **Nothing already drawn changes.** Walls stormed before this release carry no
  roles, so not one of them is judged, and the old flow arrows keep rendering
  exactly as they are — they are simply drawings now. Redrawing one with the new
  tool is what makes it a statement.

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

- 8890efe: feat(edgeless): the senior row and the c4 catalogue follow the boards-first order, and only the board arbitrates the checklist

  Three arbitrations from the second recette wave, none of which changes what a
  document contains — all three are about the order things are met in, and about
  which element a decision is made on.

  **The senior row reads in the order the PO asked for.** Left to right: Wardley
  Maps, EDGY, Cynefin, BPMN, Event storming, C4, Core Domain Chart, Context
  Mapping. Only one button moved — Event storming now sits before C4 — but the
  mechanism that decides the row was worth writing down while we were in it. No
  framework declares a `SeniorTool.order`, so they all share the default sort
  group; `Array.prototype.sort` is stable, so the row is exactly the registration
  order of the flag-gated tooling extensions. That order is declared once, in
  `FRAMEWORK_DESCRIPTORS`, and a new spec holds `view.ts` to it — along with the
  premise it rests on, that nobody has quietly declared an `order` that would make
  the sort start mattering. The three DDD frameworks, whose always-on and
  flag-gated halves had drifted into two separate blocks, are paired back up like
  every other framework, so moving one in the row moves both halves with it.

  **The C4 sub-menu leads with the board.** A new house convention, decided on
  this pack and stated where the order is declared: for a framework of fourteen
  commands or fewer — one whose sub-menu is never arbitrated, so the author's
  order is the only order anybody ever sees — boards come first, then the base
  components, then the niche ones, and components of the same type stay adjacent.
  C4 now reads: the board, then person and person (external), system and system
  (external), container, component, then the database, the mobile app and the web
  browser, then the relationship, the two boundaries, and the export.

  This supersedes the previous order, which led with the four levels and put the
  board sixth. That order was built to make the would-be cold start _drawable_;
  the PO's answer is that a cold start opening with the sheet is drawable sooner,
  and that an external variant belongs next to the plain form it varies rather
  than in a trailing ghetto of externals. The artefact catalogue follows: its
  first section is now Diagrams rather than Elements.

  **Only the board arbitrates the level of requirement.** The Sketch / Review
  checklist selector belongs on the C4 board and on nothing else — a boundary is
  part of a diagram, not a diagram, and offering the picker twice invited two
  answers to one question.

  That left a real gap, because two of C4's rules — the homeless component and
  the person drawn inside a boundary — frame their question against the
  _boundary_, and a finding is judged by the profile of the instance it is
  attributed to. Raising a board to its review checklist would have hardened
  eleven rules and silently left those two at the sketch level for ever.

  So the engine learned the general form of the missing sentence: **a frame that
  names no profile inherits the one chosen on the frame it is drawn inside** — the
  innermost of them, by the same centre-in-the-frame arithmetic the audit, the
  membership families and the C4 export already use to answer "which frame is this
  drawn on". A frame that _does_ name one keeps it, so a framework can still offer
  a second picker the day it wants one. A frame drawn inside nothing still falls
  back to its framework's default. Cross-framework nesting needs no special case:
  a profile id belonging to another framework was already ignored, so a frame that
  inherits a foreign one lands exactly where it landed before.

  It costs nothing on a document whose author never left the default level, which
  is most of them: choosing the default back _deletes_ the field, so the engine
  still reads no geometry at all unless somebody has actually chosen something.

- 4671780: feat(edgeless): the BPMN descriptive profile gets its toolbox

  The previous release taught the pack to DRAW the descriptive conformance
  subclass of BPMN 2.0 — seventeen artefacts, twenty-five roles, every glyph the
  notation asks for. It shipped no way to reach them: the palette still offered the
  four basics, and the other thirteen existed only for a document that already
  contained one. This release is the other half. **Fifteen commands** join the
  eight that were there, and the BPMN toolbox goes from 8 entries to **23**.

  Thirteen of them create an artefact: the **message** and **timer** starts, the
  **message** and **terminate** ends, the **user** and **service** tasks, the
  **sub-process** and the **call activity**, the **parallel gateway**, the **data
  object**, the **data store**, the **text annotation** and the **group**. Two arm
  a tool:

  - the **message flow** — dashed, an open circle where the message leaves and an
    open arrowhead where it lands, which is exactly how BPMN tells it from the
    sequence flow. Its role (`bpmn:message-flow`) was declared last release and
    stamped by nothing; this tool is what finally writes it, so the arrow is born
    saying "sends a message to" rather than acquiring the sentence afterwards;
  - the **association** — dashed, and with no head at either end. That absence is
    the point: an association names no relation, so there is no direction for
    either end to be wrong about, and an arrowhead would be the picture claiming
    one the vocabulary explicitly refuses.

  One simplification, noted in the code: the spec draws the association DOTTED and
  this editor has no dotted stroke (and no stroke thinner than the message flow's —
  a connector's width is a closed enum), so the two share a line and the endpoints
  carry the whole distinction. A message flow always shows its circle and its head;
  an association never shows either.

  **The catalogue now has sections.** All twenty-three entries used to be filed
  under one heading called "flow", which is what a framework declares when it has
  six things and no reason to sort them. They are now grouped as **events**,
  **activities**, **gateways**, **flows**, **data**, **annotations** and
  **swimlanes** — a framework naming its own sections, with a host's catalogue free
  to translate every header.

  **And BPMN is the first framework to outgrow its own sub-menu.** Twenty-three
  entries against fourteen slots is exactly the case the senior menu was built for
  last month: the popover now opens on the seven commands this user actually
  reaches for, plus a permanent "More artefacts…" that opens the full catalogue
  beside the board. Nothing is unreachable — every one of the twenty-three is in
  the catalogue, in the command palette, bindable from Settings › Shortcuts and
  available to the agent.

  A new template card, **Message exchange**, ships with it: two participants
  stacked, a sequence flow inside the first and a message flow crossing to the
  second. It exists because that is the piece of BPMN people get wrong first — a
  sequence flow may never leave its pool, and the thing that does leave is a
  different statement drawn with a different line.

- c03090c: feat(edgeless): the BPMN pack draws the whole descriptive profile

  The BPMN pack knew four artefacts: a start event, an end event, a task and an
  exclusive gateway. That is enough to draw a diagram and not enough to draw a
  PROCESS — the moment an architect has to say what starts the thing, who does the
  work, what the parallel branch is, or which system of record it writes to, they
  were drawing rectangles and explaining them in a meeting. Seventeen artefacts now
  ship: the **descriptive conformance subclass** of BPMN 2.0, which is the subset
  the standard itself defines for people who model processes rather than execute
  them.

  What arrives: the **message** and **timer** starts and the **message** and
  **terminate** ends; the **user** and **service** tasks, the collapsed
  **sub-process** and the **call activity**; the **parallel gateway**; the three
  artefacts a process needs to point at things outside itself — the **data
  object**, the **data store** and the **text annotation**; and the **group**.

  The group is the one that is not a node at all. It is a lasso: a dashed grey
  rectangle drawn AROUND part of the picture, to say "this much of it is the
  returns process" without claiming any of it. The spec exempts it from every
  connection and containment rule there is — it attaches to no flow, it is not
  bounded by the pool it overlaps, and it may straddle several at once — and it
  behaves that way here because it has no fill: it is grabbed by its border and
  its name, so it never steals a click from the work inside it, and the work
  inside it never becomes its content. Its label sits in the top-left corner
  rather than the middle, for the obvious reason.

  Each is drawn the way the notation draws it, and each is drawn ON the shape it
  already was: a message start is the same thin green ring with an envelope in it,
  a user task the same rounded rectangle with a person in its corner, a call
  activity the same rectangle with the border thickened to say "this stands for a
  whole process defined somewhere else". Nothing was re-skinned, so a process drawn
  last month sits beside one drawn today and they are the same picture.

  Two deliberate simplifications against the reference rendering, both noted in the
  code: a message END event's envelope is drawn hollow rather than solid — the
  thick red ring already says it is an end, and it says it from further away — and
  the timer has no hour ticks. An expanded (drilled-into) sub-process is not here
  either: `subProcess` is the collapsed representation, the `+` box, because an
  expanded one is a container with its own flow inside it and that is a different
  feature.

  **Fifteen roles** join the vocabulary underneath the families that were declared
  for exactly this — the message and timer starts under `bpmn:start-event`, the
  user and service tasks under `bpmn:task`, the parallel gateway under
  `bpmn:gateway` — so everything already written about "an event" or "an activity"
  keeps applying, unchanged, to artefacts that did not exist when it was written.

  Two of them sit outside every family that existed. **`bpmn:data`** is a new
  family of its own — the paperwork is not the work, and a rule about what a
  process DOES must never reach a data store. **`bpmn:text-annotation`** and
  **`bpmn:group`** are families of one, parent-less and childless, because
  commentary is never evidence and a lasso is not a thing the process does — and
  because a parent anywhere in the tree would have inherited the group exactly the
  containment rules the spec exempts it from. And one new edge role,
  **`bpmn:association`**, is the only one in this library
  with no verb at all: "this note is about that task" reads the same from either
  end, so it has no direction to be wrong about and none to fix.

  **Nothing already drawn changes.** The new artefacts are new VALUES of the field
  every BPMN node already carries — no schema change, no migration, no backfill. A
  process authored before this release loads byte for byte and paints exactly as it
  did.

  The palette entries, shortcuts and templates for the thirteen new artefacts
  follow in the next release; this one is the model, the vocabulary and the
  rendering.

- 766eae8: feat(edgeless): bpmn elements declare their roles and the sequence flow speaks

  BPMN artefacts now carry a **semantic role** beside the `kind` they already had.
  `kind` has not moved and still decides which glyph is painted; what it is no
  longer is the authority on what the glyph MEANS. That authority is the role, and
  it is what everything written about a process from now on reads — because on this
  canvas the whole notation is drawn with three native shapes, and an ellipse is a
  start event, an end event or somebody's doodle depending entirely on what the
  author meant.

  Ten roles ship: the three families BPMN's own taxonomy has — **event**,
  **activity**, **gateway** — with the four artefacts of the lean pack underneath
  them (start event, end event, task, exclusive gateway), the **pool** as the frame
  they are drawn in, and the two connecting objects. Declaring the families now,
  with one or two children each, is what lets the message and timer events, the
  sub-process and the parallel gateway arrive later as leaves rather than as a
  reshuffle: anything written about "an event" is written once and stays written.

  The **sequence flow becomes a typed edge**. It says "is followed by", so its
  source is what happens first and its target is what comes next — and the tool now
  says so before the user draws, rather than leaving the meaning of the arrow to
  depend on which end their finger landed on first. Hovering a sequence flow
  reveals that sentence, and the arrow can be reversed from its toolbar, on a
  process opened with the BPMN tooling switched off as much as on. The **message
  flow** is declared alongside it ("sends a message to") and stamped by nothing
  yet: it is reserved for the tool that draws it.

  The shipped templates produce exactly the artefacts the palette does, so a
  process started from a preset reads the same as a hand-drawn one — with one
  deliberate exception, the free arrow of the "Sequence flow" card, which is
  attached to nothing and therefore claims nothing.

  **Nothing already drawn changes.** Processes made before this release carry no
  roles, so nothing is judged and nothing is said about them; they keep rendering
  exactly as they are. Drawing with the tools again is what makes them statements.

- 82d2795: feat(edgeless): a BPMN board leaves as a `.bpmn` file

  Select a pool, open the "⋮" on its toolbar, and "Export BPMN XML" downloads the
  board as a BPMN 2.0 interchange document — the semantic model and the BPMN DI
  diagram in one file, which is what bpmn.io, Camunda Modeler, Signavio and every
  other BPMN tool opens. A process drawn here is no longer only a picture of a
  process.

  It exports the WHOLE board, whichever pool's toolbar launched it. A BPMN
  document is a process, and half a process is not a smaller process: a file
  holding one participant of a two-participant collaboration would be a picture of
  a conversation with one side deleted. The selected pool decides the filename and
  nothing else — the document's own title first, the pool's name if it has none.

  Each lane is drawn as well as listed: the pool arrives in bpmn.io divided into
  the bands you drew, with their names, in the same places.

  What comes out follows what is drawn. One pool or more gives a `collaboration`
  with a `participant` and a `process` each, the message flows under the
  collaboration where the spec puts them, and one extra participant-less process
  for anything drawn outside every pool. No pool at all gives a single `process`
  and no collaboration, which is what a process drawn without swimlanes IS. A
  pool's lanes become a flat `laneSet`, and each artefact is listed in the lane it
  is drawn in — the same centre-in-the-plot arithmetic the audit and the
  validation rules already read, so the file and the badge on the canvas can never
  disagree.

  All seventeen artefacts map: the plain, message and timer starts, the plain,
  message and terminate ends, the task, user task, service task, sub-process, call
  activity, exclusive and parallel gateways, data object, data store, text
  annotation and group. The four triggered events carry the event definition the
  spec asks for rather than becoming elements of their own; a data object arrives
  with the `dataObjectReference` that DI attaches to; a group carries its label on
  a `categoryValue`, which is where BPMN keeps the words a group shows.

  **The export speaks only what the author stated.** A connector with no BPMN role
  relates nothing, so it is not an untyped sequence flow — it is not a flow, and
  it is absent. So is a plain rectangle drawn beside a pool, and so is an arrow
  with a free end, which the format has no way to write down: `sourceRef` and
  `targetRef` are required on every flow. Guessing here would put words in an
  architect's mouth in a file they are about to hand to an execution engine.

  Two limits worth knowing before the first import. A data association is exported
  as a plain `association`, not as the `dataInputAssociation` / `dataOutputAssociation`
  pair — those drag in an `ioSpecification`, a `dataInput`, a `dataOutput`, an
  `inputSet` and an `outputSet` per arrow, which the Descriptive conformance
  sub-class does not ask for. And a message flow drawn on a board with no pool is
  dropped rather than demoted to a sequence flow: "sends a message to" and "is
  followed by" are two different sentences.

  Two more things worth knowing when a BPMN tool complains about a file the
  editor was happy with. A sequence flow you drew from one pool into another is
  exported as you drew it, filed with the process its source is in — BPMN forbids
  a sequence flow crossing a pool boundary, so bpmn.io's linter will say so, and
  the warning is about the board rather than about the export. And a flow object
  left on bare canvas beside the pools goes into a process with no participant:
  correct in the model, and undrawable on a collaboration, so bpmn.io will not
  show it. Both are the export declining to invent a pool nobody drew. Artifacts —
  annotations and groups — are not affected: they have a legal home on the
  collaboration and are drawn where you put them.

  The drawing is translated so its top-left sits at the origin. BPMN DI
  coordinates are relative to the plane and the canvas lets you drag left of zero;
  a tool that clamps at zero would otherwise fold half the process onto its own
  edge.

  Labels survive whatever is in them: `Q&A`, `<draft>` and a two-line task name
  all come back exactly as they went in.

  The serializer is a pure function — element models in, XML string out, no editor
  anywhere near it — and is exported from the package, so a host can serialize a
  board it never rendered.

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

- 139d77b: refactor(edgeless): the BPMN pool is a declared framework background

  The pool was the last background in the library still drawn by hand: ninety
  lines of canvas code, and a model class that restated the five geometry answers
  every other background inherits. It is now an **instantiation of the
  framework-background primitive**, declared as data in `background.ts` like the
  Wardley map, the Core Domain Chart and the Event Storming board before it.

  One thing changes on screen, and it was asked for: **a pool now paints an opaque
  white card**, like every other framework background. It used to be transparent
  — a decision taken at the red-zone review of 26/08/2026, on the ground that a
  pool IS a map background, and a board where one framework's backdrop is
  see-through and every other one is not reads as a bug. A pool dropped over
  strokes already on the canvas covers them, exactly as a Wardley map dropped over
  them always has; sending the background to the back is the answer in both cases.

  Everything else is reproduced operation for operation — the frame, its rounded
  corners, the filled name band, the divider and the participant name rotated up
  the band — and pinned by a fidelity suite that asserts every literal the deleted
  renderer used to emit. Three further differences are known and recorded there,
  none of them visible: the divider is stroked before the frame instead of after
  (same ink, same width), a `lineJoin` that had nothing to act on is no longer
  set, and the participant name is no longer hidden on a pool narrower than twelve
  model units — a pool narrower than one character of its own name.

  The primitive gains the one concept the pool needed: **side bands**, a filled
  strip painted over a margin, with its own divider and its own label. A band has
  no width of its own — it IS the margin it covers — and it belongs to the card,
  painted over the card's fill and under its border so the frame keeps outlining
  the whole element. A text can now also declare a `middle` baseline, which is
  what centres a name across a band rather than sitting it on a line inside one.

  **Assumed behaviour change: a frame no longer adopts a pool.** Frames have
  excluded framework backgrounds since PF2 — a backdrop the frame was drawn on top
  of would be permanently buried behind its own child — and the pool, now one of
  them, joins that rule. Drawing a frame over a lane groups the flow objects
  inside it and leaves the lane where it is, which is what already happens on a
  Wardley map, a Core Domain Chart and a Context Map board.

  **No document changes.** The persisted element type is still `bpmnPool` and its
  props are still the four it has always written (`name`, `resizeEnabled`,
  `rotate`, `xywh`), with the same defaults, in the same order. A pool authored
  before this change opens, round-trips and paints identically.

- 6bba40c: feat(blocks): a BPMN pool carries its lanes

  A pool can now be divided into lanes (couloirs). "Add lane" and "Remove lane"
  sit on the pool's own toolbar; each lane wears a title band down its leading
  edge, inside the participant's own, with its name turned on its side — the way
  BPMN 2.0 draws a lane. Double-clicking a title band renames what is written in
  it, and the separator between two lanes is dragged to give one of them more
  room. The lanes are DATA on the pool — how many there are, what they are called
  and how the height is shared between them — so the background primitive paints
  them and the audit reports an element's lane the same way it reports any other
  zone.

  A new lane arrives named `Lane 1`, `Lane 2`, and so on: a plain string written
  into the document, exactly like the pool's own `Pool` default, and yours to
  rewrite immediately. It is what makes the first "Add lane" click visible — a
  titled band appears on a pool that had none.

  The title band is chrome INSIDE the lane, not a gutter beside it: an element
  dropped on a lane's band is in that lane, and naming a lane does not shrink its
  share of the pool.

  Renaming is now zoned. A double-click renames the band it landed in — the
  participant in the pool's own strip, a lane in that lane's — and does nothing
  on open canvas. Previously a double-click anywhere on the pool renamed the
  participant, which with a name per lane would have made the flow area a
  rename target for the one name that is not written there. The `text` cursor
  over either band is what says where the names are.

  The framework-background primitive grew the band placement to make this
  possible (`BackgroundInstanceZonesDef.label.band`). It is purely additive: a
  framework that declares no band keeps the corner placement it had, unchanged
  down to the painting operation.

  Nothing changes for a pool that has none. `lanes` is an optional field with no
  default, so no key is written until the first lane exists: a document authored
  before this release opens and paints byte for byte as it did, with no migration
  and no schema version bump. Removing the last lane takes the key back out
  rather than leaving an empty array, so a pool returns to exactly the bytes it
  had. In the other direction, a pool WITH lanes opened by an older build keeps
  them: unknown element props are preserved verbatim (#73), so the lanes survive
  the round trip and are still there when the newer build opens the document
  again.

  Removing a lane moves nothing. An element is in a lane because its centre falls
  in that band, so the lane below simply grows over whatever was drawn in the one
  that went — nothing on the canvas jumps, and the sequence flows still land
  where they were drawn.

  The band placement, the default names and the zoned renaming all come from the
  PO's visual recette of 2026-08-26, which replaced a first pass that wrote each
  lane name across the lane's top-left corner.

- 70dffb7: feat(blocks): a `.bpmn` file becomes a board, and what Labre cannot draw travels sealed

  BPMN could write a `.bpmn` and not read one. It can now read one, which is what
  turns last release's export into an **interoperability claim** rather than a
  download: Labre → `.bpmn` → bpmn.io → `.bpmn` → Labre, with the part of the file
  Labre has no artefact for still in it at the end.

  The reader sorts every node of the file into three states and never a fourth.
  **Mapped** is the vocabulary the pack draws — the seventeen kinds, the pools,
  the lanes, the three edge roles, the diagram — and it lands as ordinary,
  editable artefacts: a task read out of a file and a task drawn from the palette
  are the same element in the document, down to the stroke width. **Carried** is
  everything with no artefact and a home to ride on: a `camunda:` extension, a
  `documentation`, an `ioSpecification`, and the Analytic vocabulary the
  descriptive profile leaves out — a boundary event, an inclusive gateway — kept
  whole on the pool of the process they were written in, with the namespace
  declarations without which they could never be read again. **Quarantined** is
  the short list of things that are kept and deliberately not written back,
  because writing them back would produce a file that contradicts the drawing: a
  vendor colour beside a shape whose fill the author can now change, the body of
  an expanded sub-process drawn collapsed, a nested lane set beside the flat one
  that replaced it, an `<import>` of a document nobody resolved.

  What is kept is filed under the source element it came off, so two lanes of one
  pool that each carry a `camunda:owner` still have two owners afterwards, and a
  flow whose end is something Labre does not draw — a boundary event's error path,
  the commonest Analytic construct there is — is kept whole beside the event it
  runs to rather than drawn as an arrow attached to nothing.

  Nothing is dropped in silence. The import returns a **report** — three counts
  and a list of notes naming what happened to what, by the file's own ids — and
  the notes are precise enough to act on: which fragment was quarantined and why,
  which shape arrived with no diagram and was placed by Labre rather than by the
  file, which lane the file lists an artefact in when the drawing puts it in
  another one. Where the file's `flowNodeRef` and its diagram disagree, the
  **drawing wins**: Labre stores no lane membership, it reads it off the geometry,
  and a second source of truth would be contradicted by the first drag.

  **The round trip is a fixed point.** A board exported, read back and exported
  again is byte-identical — every id in the second file is one the first file
  handed over, because an import records what it was given and an export gives it
  back. That is now pinned twice: once over plain objects, and once through a live
  store, a connector manager and a real browser parser.

  A file's own losses are written down rather than discovered: the loss table
  lives beside the reader, and says which rows are invisible (and recoverable) and
  which are gone.

  Two things this release does not do. There is no menu entry yet — the reader is
  a pure function and a declared registry capability (`bpmn:bpmn:import`), and the
  file picker, the report panel and the export warnings toast are the next
  chantier's. And the carried and quarantined payloads are written to the document
  without yet being written back out to a `.bpmn`: the reader puts them there
  whole, and the writer that puts them back is the other half.

- a9a0a61: feat(blocks): a re-exported board gives back what the import did not understand

  The previous release taught Labre to READ a `.bpmn` and to keep, verbatim and on
  the element it came off, every part of the file it has no artefact for — a
  boundary event, a `camunda:` extension, a vendor's namespace declaration. It
  kept all of it in the document and wrote none of it back. A file with a boundary
  event survived the import and was lost on the next export, which is the
  invisible loss the whole chantier exists to prevent, delayed by one step.

  This release closes the loop. **The exporter reads the payload the importer
  wrote** and puts each piece back where it came from: an attribute onto the
  element its scope names, a fragment inside the element it was a child of, a
  carried flow node into the process, its `BPMNShape` back onto the plane, the
  file's namespace declarations back onto `definitions`. `isExecutable="true"` is
  given back instead of being downgraded to `false` on every round trip.

  **Where a fragment goes is the schema's answer, not the payload's.** A scope
  records which element a fragment was a child of and says nothing about which
  slot of it — and `tProcess` is an `xsd:sequence`, so a carried `<auditing>`
  written after the lane set is a document a validating parser refuses even though
  every character of it is right. Placement is derived from the same XSD sequences
  the exporter already writes its own children in: the base type's children first,
  then lane sets, flow elements, artifacts, and the resource roles that follow
  them. Carried matter lands in a legal slot, always.

  **The claim is a fixed point, and it is a test.** Read a file this library did
  not write, export it, and read it again: the carried payloads are identical, key
  for key, and the second export is byte-identical to the first. That mirrors the
  round-trip guarantee a Labre-drawn board already had, on matter Labre does not
  understand — which is the harder half and the one an architect actually relies
  on. A board that never met an import writes exactly the bytes it wrote before.

  Two things the writer found and fixed on the way, both of which would have been
  silent:

  - **the file's own prefix.** bpmn.io writes BPMN's namespace as `bpmn2:` and
    this library writes it as `bpmn:`. Fragments are stored with the prefixes the
    file spelled them in, so a document that declares only `xmlns:bpmn` cannot
    parse a single one of them. The reader now keeps a declaration unless the
    prefix AND the URI are both ones the writer makes anyway;
  - **quarantine defeated by its own leftovers.** The body of an expanded
    sub-process is quarantined (D5); its inner shapes were then orphaned, carried
    by the residue sweep, and would have been drawn by the writer. Quarantine now
    takes the whole subtree's diagram with it.

  **A carried element is written back at most once, and the unit is the id.** A
  board's foreign payload travels with the element through a copy-paste — that is
  what `interchange` is declared on the base model for — so a pool imported from a
  `.bpmn` and then pasted holds its carried boundary event, its lane's
  documentation and its shape twice. Written twice they are duplicate `xsd:ID`s,
  which is the one thing no BPMN tool survives. The guard is document-wide, keyed
  on the id a carried fragment claims rather than on its text, so it also catches
  two different elements from two different files claiming one id: the first is
  written, the rest are named in the export's warnings.

  **Neither half of a carried attribute is trusted as markup.** A value is escaped
  and a name is interpolated, so a name is the half that can close its own element
  and open others — and `interchange` is ordinary collaborative document data. A
  carried name is written only if it is a name: an NCName, or the `prefix:local`
  pair every foreign attribute in a `.bpmn` wears.

  What still does not round-trip is in the loss table, in `import.ts` and in ADR
  0012, and five rows are new because the writer put them there — a carried shape
  keeps the source file's coordinates and so lands beside a drawing that has since
  moved; a declaration rebinding one of this library's own four prefixes is kept
  in the document and out of the file, and the matter under it is then read under
  Labre's meaning rather than the original's; a declaration scoped to anything but
  `definitions` is not carried at all; a duplicate id keeps its first claimant;
  and two pools disagreeing about one `definitions` attribute resolve last-wins.
  Every one of them is named in the export's warnings rather than left to be
  discovered. Quarantined material is never re-emitted, by design and by test.

- a8325bb: feat(edgeless): a c4 component is the shape and its own text, grouped

  The PO's recette rejected the mechanism the last change shipped, and it was
  right to: an element's technology and its description were typed into a
  "Details" popover on the toolbar and painted back onto the box by the renderer.
  Two lines of the notation that an architect could read and never write on. On a
  whiteboard you write on the picture.

  **So a C4 element is now five elements that behave as one.** The shape, which
  carries no text at all; a canvas text holding the NAME; one holding the type
  line — `[Person]`, `[Container: Java and Spring MVC]`; one holding the
  description; and a group joining the four. One click selects the whole component
  and moves, copies or deletes it as one thing. A double-click opens the ordinary
  in-place editor on whichever line is under the pointer — the same gesture, the
  same editor and the same toolbar as any other words on the canvas, for all three
  of them. There is no form left anywhere in the pack, and no second kind of text.

  Double-clicking the BODY of the shape edits the name, which is what everybody's
  hand does anyway: the gesture is routed to the name's own editor rather than
  opening the shape's, so an element can never grow an invisible second name under
  its real one.

  **All three tiers exist from the moment you draw one**, carrying the official
  stencil's own prompts: the kind's label as the name, `[Container: technology]`
  under it and `description` under that. You meet three lines of stencil and
  overwrite what you have something to say about, rather than a bare box and three
  invisible slots somebody has to tell you about. A prompt is not a value: an
  element whose tiers are untouched exports as `Container(alias, "Container")`,
  not as one built with a technology called "technology". The NAME is the
  exception and goes out verbatim — an unnamed container really is a container,
  and saying so beats printing `?`.

  **Elements are taller, because the words now need the room.** A default box goes
  from 212.6 × 148.8 to **212.6 × 172.8**, and a person from 212.6 × 244.4 to
  **212.6 × 268.3**. The width is untouched — every glyph is proportioned off it,
  a person's head included. The height is no longer the stencil's textRect but the
  sum of what the box actually holds: a margin, two lines for the name, a small
  gap, the type line, a wider gap, two lines for the description, the same margin
  again. Two lines for the name is what drove the growth: "Internet Banking
  System" does not fit on one at this size, and it should not have to. Change a
  tier's size or a gap and the footprint follows, so a box can never disagree with
  its own contents. **Existing elements keep the size they were drawn at.**

  **The type line stays half the notation's.** Which of the four levels a box is,
  is the diagram's business — it comes from the element's kind, which is what the
  picture paints — so the bracketed word is rewritten from the kind whenever you
  finish editing the line, and only the TECHNOLOGY is kept. Type `Java` into a
  container's type line and it becomes `[Container: Java]`; type
  `[Person: Java]` and it still becomes `[Container: Java]`; clear it and it
  becomes `[Container]`. The rewrite happens when the editor closes, never while
  you are typing, and it is one undo away.

  The reading is deliberately forgiving, because you are typing on a picture and
  not filling in a field: a line left as `Container: Java`, as `Java`, or split
  over two lines all state the same technology. A colon that is not the notation's
  is left alone — an author whose technology is `https://internal/docs` gets to
  keep it.

  **The two removed model fields.** `technology` and `description` are gone from
  the C4 node's schema: they were added in the previous change, never released,
  and are now written on the canvas instead. Nothing in any document is migrated
  or lost — a node that never stated one wrote no key for it, which is exactly why
  they could be added without a schema bump and why they can be removed the same
  way.

  **The mermaid export says exactly what it said before**, byte for byte on the
  same diagram: the name, the technology and the description all come out of the
  words the author typed, resolved through the group and the role each text
  carries. Which text belongs to which box is answered by the GROUP, and which of
  a component's texts is the name by its ROLE — never by the order the elements
  happen to sit in, so reordering, copying or regrouping cannot swap one
  architect's technology onto another's box.

  Four behaviours worth knowing, all of them pinned:

  - an element drawn **before this change** keeps its name in the shape's own
    text, which is where the previous iteration put it, and the export reads it
    from there. Nothing is migrated or rewritten, and double-clicking such an
    element still opens the editor its name is actually in;
  - an **ungrouped** element — one whose group was released, or whose texts were
    deleted — exports with no name, no technology and no description. It is still
    a C4 element, the role being on the shape, and nothing is invented for it;
  - a **relationship dropped on the component** rather than exactly on its shape —
    on the group, or on one of the two lines of words — is written against the
    shape all the same. All four parts accept a connector and all four look like
    the same box on the canvas, so without this every such arrow would have
    vanished from the exported file with no sign that it had;
  - a group holding **two** C4 elements speaks for neither. That is a lasso drawn
    round two boxes, and an arrow landing on it points at nothing in particular.

  The node renderer no longer paints any text at all: the glyphs — the person, the
  cylinder, the phone, the browser window — are untouched, and every word on a
  component is a real element.

- 280ac0c: feat(edgeless): a C4 board leaves as a mermaid diagram

  Select a C4 board, open the "⋮" on its toolbar, and "Export as mermaid"
  downloads it as a `.mmd` file in mermaid's C4 syntax — the one you paste into
  mermaid.live, into a GitHub or GitLab markdown file, into Notion, or commit next
  to the code the diagram is about. A C4 diagram drawn here is no longer only a
  picture of an architecture.

  It exports the SELECTED board, and this is the one place C4's export deliberately
  does not do what BPMN's does. A BPMN document is a process and half a process is
  not a smaller process, so that export takes the whole surface. A C4 board is one
  LEVEL of one model — a context diagram, a container diagram, a component diagram
  — and the whole point of drawing three of them side by side is that they are
  three separate diagrams. Select several and you get several documents in one
  file, each complete and each announced by a comment; mermaid renders one diagram
  per document, so merging them would produce a file no renderer accepts.

  The diagram type is read off what is actually drawn rather than asked of you: a
  board holding a component is a `C4Component`, one holding a container, a
  database, a mobile app or a web browser is a `C4Container`, and anything else is
  a `C4Context`. The board's name becomes the diagram's `title`.

  All nine elements map. A person and an external person become `Person` and
  `Person_Ext`, a system and an external system `System` and `System_Ext`, a
  container `Container`, a database `ContainerDb`, and a component `Component`. A
  mobile app and a web browser are containers with a technology written on them —
  `Container(…, "mobile app")` and `Container(…, "web browser")` — because neither
  is a level of its own: they are a container with a picture.

  Boundaries come out nested the way you drew them. A container boundary drawn
  inside a system boundary is written inside it, and an element belongs to the
  innermost boundary whose frame its centre sits in — the same centre-in-the-plot
  arithmetic the audit and the validation rules already use, so the file and the
  canvas can never disagree about what is inside what.

  Aliases are derived from the names, so the file reads: `Rel(customer,
single_page_app, "Uses")` rather than a line of surface ids. Two elements with
  the same name get a counting suffix (`billing`, `billing_2`), and a name that
  folds to nothing keeps a short placeholder.

  **The export speaks only what the author stated.** A connector with no C4 role
  relates nothing, so it is not an untyped relationship — it is not a relationship
  at all, and it is absent. So is a box drawn with the C4 stencil and never stamped
  with a role, an element sitting on another board, and a relationship with a free
  end or an end on something outside the diagram, which mermaid has no way to write
  down. Guessing here would put words in an architect's mouth.

  Labels survive whatever is in them, with three exceptions the format forces: a
  multi-line label is joined into one line (a macro call is one line), a double
  quote becomes an apostrophe (the C4 grammar has no escape for one inside a
  quoted argument), and a run of `%%` collapses to one `%` (it would otherwise open
  a comment and swallow the rest of the statement). Accents, CJK and emoji all come
  through untouched. An element or a boundary with nothing written on it is named
  `"?"` rather than exported as a blank box.

  One consequence worth knowing: the export is C4's fourteenth catalogue entry
  against fourteen slots, so the framework still fits its sub-menu exactly — the
  thirteen artefacts, in author order, with nothing arbitrated. It has spent the
  last slot, and a fifteenth entry of any kind would start ranking the sub-menu by
  what you reach for, as BPMN's already is.

  The serializer is a pure function — element models in, mermaid string out, no
  editor anywhere near it — and is exported from the package, so a host can
  serialize a board it never rendered.

- b744736: feat(edgeless): the C4 mermaid export becomes a declared interchange capability

  The mermaid export joins the interchange registry as `c4:mermaid:export` —
  framework `c4`, format `mermaid` (semantic, `.mmd`), direction export — so the
  platform's answer to "what can Labre write, and for which framework" now
  includes C4 without anyone reading a toolbar to find out.

  Nothing about the file changes. The capability is a thin adapter over the same
  pure serializer the command has always run: it picks the C4 artefacts out of
  the elements it is handed — the shapes, the boundaries, the relationships, and
  since the grouped component the written tiers and their groups too — names the
  file, and states the content type. The `c4.exportMermaid` command now runs THIS
  capability, so the command and the registry cannot produce different bytes,
  filenames or content types — there is one door, and the registry is the label
  on it.

  One reading is C4's own: the selection is expressed through which boards the
  caller puts in the element list. A C4 board is one level of one model, so every
  board in the list becomes a document — the command passes the selected boards,
  and a headless host that hands over the whole surface gets every board, one
  document each.

  Declared by the flag-gated view extension, like the rules and profiles: with
  the `c4` flag off the capability is not offered, while a stored diagram keeps
  painting (`docs/adr/0009`, `docs/adr/0012`).

- ff19911: feat(edgeless): c4 nodes carry their name, type and description, and every node edits its text

  Three things the PO's recette asked for, on the C4 pack.

  **Every node now edits its text.** A person, a database, a mobile app and a web
  browser are drawn by their glyph rather than by a native rectangle, so the shape
  underneath them is created unfilled — and an unfilled shape is hit only near its
  border and on the few characters of its own label. The body you could plainly
  see was not a target: double-clicking it opened nothing, and dragging or
  selecting from the middle missed too. A C4 element is a BOX and its whole area
  belongs to it, so it now says so, whatever its fill. Nothing is stored and
  nothing is migrated: a diagram drawn last week behaves the same way the moment
  it is opened.

  **Nodes carry three tiers, as the notation does.** The name is the shape's own
  inner text, edited in place on a double-click. Under it the type line —
  `[Person]`, `[Software System]`, `[Container: Java]` — whose bracketed word says
  what the element is and can therefore never disagree with the picture; and under
  that the author's description. How those two are edited changed again before
  release, in the very next entry: they are canvas text you write on directly, not
  a popover, and the model carries no field for either.

  The type wording follows the official stencil, including the one entry that
  looks like a mistake: a **database says `[Container: technology]`**, not
  `[Database: …]`. A database is a container and the cylinder is a picture of one,
  not a fourth level. The mermaid export still writes `ContainerDb` — a different
  question in a different grammar. An external element says the same word as the
  kind it is external to; what "external" changes is the colour.

  **The mermaid export carries them.** `Person(alias, "name", "description")`,
  `Container(alias, "name", "technology", "description")`, and — the case worth
  knowing — `ContainerDb(alias, "name", "", "description")` when there is a
  description and no technology: those arguments are positional, and a sentence
  written in the technology's slot would be read as the technology. An author's own
  technology now wins over the default a phone or a browser window carries. A
  technology typed on a person is drawn on the canvas and does not survive the
  export, because mermaid's `Person` has no slot for one.

  **The glyphs are redrawn against the reference stencil**, path by path, from the
  PO's own model file rather than from memory. The person is a circular head about
  half the box wide, its top flush with the element, fused into a strongly rounded
  body — one silhouette, not a disc parked over a block. The phone and the browser
  window are no longer a band painted over a coloured box: their outer rectangle
  is the darker colour — the bezel, the frame — with a lighter screen inset in it,
  a home button and a speaker slot on the one, three dots and an address bar on
  the other. The four boxed levels lose their rounded corners, because the stencil
  draws them square. Every border is the stencil's own darker shade of its fill
  rather than one darkened by eye, which is what makes the two devices read at all.

  **Sizes change.** Seven of the nine kinds now share one footprint — 212 × 148,
  the stencil's single repeated box at ×2 — so a row of elements lines up without
  anybody arranging them. The two people are 212 × 244, and that is the stencil's
  own exception rather than a preference: its person path puts the head clear
  above a body that is itself the standard height, and its sheet shifts the person
  down the page to make room. Squeezing that into the shared box would turn the
  head into a flat ellipse, which is the one thing about a C4 person everybody
  recognises. **Existing nodes keep the size they were drawn at** — this is a
  creation-time default, like every other value here.

  Boundaries and relationships pick up the stencil's own line work too: both are
  drawn in one neutral grey at the stencil's weights and dashes, and a boundary's
  corners are square. A boundary now writes its level under its name —
  `[Software System]` or `[Container]` — derived from the variant, so a boundary
  drawn before this change gets its line as well. That line is vocabulary rather
  than the author's words: it goes through the host's catalogue like every other
  piece of framework wording, and the in-place editor still opens on the name and
  only the name.

  One limit, stated rather than worked around: the relationship's label is drawn
  by the connector primitive, which has no white background pill of the kind the
  stencil puts behind "Uses [technology]". The line, its dash, its weight, its
  grey and its filled arrowhead all match; the label sits on the diagram.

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

- 90145f1: test(blocks): the image adapter snapshot suites stop racing the vite cache

  The `image` cases of the html and markdown adapter suites failed on every cold
  vite transform cache and passed on every warm one — the first test to pull a
  lazily-imported chunk paid the whole transform cost against a `testTimeout` of
  1000 ms that assumed a warm, idle machine. The package's test timeout is now
  10 s, the same budget the other heavy view packages (`affine-components`, the
  toolbar widgets, the gfx template) already use for the same reason. Test
  configuration only; no runtime behaviour changes.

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

- b97efc6: feat(blocks): imports and exports become declared interchange capabilities; the BPMN export is the first

  Reading a foreign file and writing one stop being something a toolbar happens to
  do and become a **declared platform capability**, registered the way validation
  rules and profiles already are. The platform can now answer a question it could
  not ask before: what can Labre read, what can it write, and for which framework.

  The unit of declaration is the **triple** — framework × format × direction — and
  a direction is never implied by its opposite. BPMN writes a `.bpmn` and cannot
  yet read one; the registry says exactly that instead of leaving a caller to
  assume a symmetry nobody implemented. The triple is also the id and the DI key,
  so a capability whose id disagrees with its own three fields is refused at
  registration, and a second capability cannot quietly take the first one's place.

  Each format declares its **tier**, and the tier is what a user is entitled to
  expect. A `semantic` format carries a model — `.bpmn`, mermaid, the OWM DSL — so
  an import of one is a translation and owes the full preservation contract. A
  `visual` format carries a rendering, so an import of one is best-effort
  recognition of shapes and promises no round-trip. A single "Import…" entry that
  hid the difference between the two would earn a support ticket per user.

  The two halves are mirror images and neither knows what an editor is. An
  exporter takes element models and returns the document, its suggested filename
  and its mime type. An importer takes text and returns **serialized element
  props** — never live models: it has no surface to add them to, and the caller
  does the writing. That is what lets the same function serve an editor command
  and an MCP tool, and lets both be tested with plain objects and no container.
  A capability's two halves are declared as one union, so an importer handed over
  as an export does not compile.

  **An export now says what it could not write down.** A board can hold sentences
  BPMN has no way to express, and until now the person who clicked Export was the
  only one not told. Three of them, each of which was a code comment: artefacts
  drawn outside every pool are in the file but most BPMN tools will not draw them,
  because only a pool has a shape to hold them; a message flow on a board with no
  pool is left out rather than quietly demoted to "is followed by"; and an arrow
  with a loose end, or an end attached to something that is not a BPMN artefact,
  cannot be written at all, because BPMN requires both ends of a flow to be named.
  A connector you deliberately left neutral is not one of these and says nothing —
  it states nothing, so it loses nothing.

  **An import report names things, it does not only count them.** Alongside the
  mapped / carried / quarantined counts, a report carries a note per item worth
  naming — which element, its id in the source file verbatim, and what happened to
  it: kept but not re-emitted, an id we could not give back, a position the file
  never carried, or a warning that our reading may be wrong. A tool that says "I
  lost some things" and cannot say which has told you nothing you can act on. A
  report also records the format version it actually read.

  **The `.bpmn` export shipped in #149 is the registry's first entry**, declared
  as `bpmn:bpmn:export`. Nothing about the file it produces changes. There is no
  second door: "Export BPMN XML" runs the declared capability and downloads what
  it returns, so the document, the file name and the content type all come from
  one place and cannot drift apart.

  Registering a capability is tooling, so it lives with the framework's flag: turn
  `bpmn` off and the export is gone. What a past import wrote is content and is
  gated by nothing — the board still opens, still paints, and keeps every byte it
  was given.

- 2ec39c0: validation rules carry their provenance — standard, recommendation or Labre convention — and the violation bubble says so

  A rule now declares where its authority comes from, as data rather than as prose
  buried in its message: `standard` with the page of the specification it reads,
  `recommendation` for a SHOULD or an industry linter's rule, `labre-convention`
  for a house style of this editor and nothing else. The violation bubble shows it
  as one discreet line under the finding, with the rule's own citation printed
  verbatim — so a convention can never reach an architect dressed as a norm
  violation, which is what an external review of the BPMN integration asked for.

  The field is purely descriptive: no evaluator reads it, and a rule that declares
  one raises exactly the findings it raised before.

  All twenty-two BPMN rules declare it — twelve `standard`, each with its page,
  eight `recommendation` naming a linter or the sentence the standard merely
  permits, and two conventions that say so out loud. The self-loop check left
  `bpmn.sequence-flow-endpoints` and became `bpmn.sequence-flow-self-loop`: the
  endpoints matrix is BPMN 2.0.2 p.95 and the no-self-loop habit is ours, so one
  rule could not have declared either honestly. Same wording, same severity, same
  i18n keys, one new rule id in the profiles.

  That new id is the one thing this change does not carry over: user exceptions
  are persisted per rule id, so an exception granted on a self-looping flow under
  `bpmn.sequence-flow-endpoints` no longer matches and the finding returns. No
  migration ships, because BPMN landed days ago and these packages are
  unpublished, so the set of affected documents is empty — but the same rename
  after publication would need a migration or an alias, and should not lean on
  this precedent.

  The other five frameworks' rules are annotated too — mostly `recommendation`
  naming the method, with the readability nudges declared as the Labre
  conventions they always were.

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

- 4a3b26e: feat(edgeless): the C4 pack draws people, systems, containers and boundaries

  C4 is the notation an architect reaches for when somebody asks "what IS this
  system" — four levels, drawn one zoom at a time: the people and systems around
  it, the containers it is made of, the components inside one of those. Until now
  it was drawn here with rectangles and explained in a meeting. The pack now ships
  its model, its vocabulary and its rendering.

  **Nine artefacts.** A **person** and an **external person**, drawn as the
  stencil draws them — a head over a rounded body block; a **software system** and
  an **external system**; a **container**, and the three flavours C4 gives a
  picture of their own: a **database** (a cylinder), a **mobile app** (a phone
  bezel down its leading edge) and a **web app** (a browser chrome band with its
  three dots); and a **component**.

  They are drawn in C4's own colour code, which is not decoration but the
  notation: the four levels run from the near-navy of a person through the blue of
  a system and the lighter blue of a container to the pale wash of a component,
  and anything outside the scope of the diagram is grey. That colour is what tells
  a container from a component when both are rounded rectangles with words in
  them — and it is why the pack has nine artefacts but only five element roles.

  **Two frames.** The **C4 board** is a plain titled white card: no axes, no
  zones, because a C4 diagram is a graph and a system drawn top left says nothing
  more than one drawn bottom right. Its title is what names the level being drawn,
  and a double-click on it renames it in place.

  The **boundary** is the dashed rectangle drawn round a group of elements to say
  "all of this is one system". It is the first background in the library that is
  deliberately TRANSPARENT: every other one is a card you put things on, and this
  one is drawn OVER a diagram that is already there — an opaque card would hide
  the very thing it is pointing at. Its name sits in the bottom-left corner, where
  C4 puts it, and renames the same way. A boundary can say which level it encloses
  (a system boundary or a container boundary); the field is optional, and a
  boundary that says nothing reads as the outer one.

  **Eight roles** join the vocabulary: `c4:person`, `c4:system`, `c4:container`,
  `c4:database`, `c4:component`, the two frames, and one edge —
  `c4:relationship`, because C4 has exactly one kind of line and its label is
  where the author says which kind of using it is. The four LEVELS are deliberately
  flat: a container is _part of_ a system, not _a kind of_ system, so filing them
  in a chain would make every rule about systems fall on every container. The one
  specialisation declared is the one C4 itself draws — a database is a container,
  so everything written about containers already reaches it.

  **Nothing already drawn changes.** The three element types are new; no existing
  model is touched, no field is renamed, and the one optional field in the pack
  writes nothing when it is not used — so there is no schema version bump and no
  migration.

  The framework-background primitive gains one thing along the way: a background
  may now declare its card's border DASHED. That is what the boundary is, and it
  belongs in the declaration a reviewer can read rather than in a renderer only
  one framework would ever have. Every existing declaration is unchanged and
  paints the solid line it always painted.

  The palette entries, shortcuts, templates and the senior toolbar button follow
  in the next release; this one is the model, the vocabulary and the rendering.

- 6882201: feat(edgeless): the C4 senior button, board and catalogue tooling

  The C4 pack shipped its models and its rendering last week: a diagram drawn by
  hand painted correctly, and there was no way to draw one. This is the toolbox.

  A **C4 button** joins the edgeless toolbar, and its sub-menu holds thirteen
  entries: the four levels of the model (person, software system, container,
  component), the relationship that joins any two of them, the board they are
  drawn on, the database, the system and container boundaries, the mobile app and
  the web browser, and the two "somebody else owns this" variants of the person
  and the system. Thirteen against a menu that holds fourteen — C4 is the last
  framework that FITS, so nothing is ranked away and the row is exactly the list
  above, in that order.

  The order is not decorative. It leads with the seven a C4 diagram cannot be
  drawn without, because the day a fourteenth artefact lands those seven become
  the first thing a new user meets. BPMN learned that in a live recette, with a
  first contact that offered six ways to draw a circle and nothing to connect
  them.

  Everything is in the **artefact catalogue** and bindable from
  Settings › Shortcuts, filed under four headers: Elements, Relations, Diagrams
  and Boundaries — the last of which is new to the library, because a boundary is
  neither an element of the model nor the sheet it is drawn on.

  Every element is created in the stencil's own colours and stamped with the role
  that says what it MEANS — which is the only thing that can say so, since three
  of the four levels are the same rounded rectangle. The person and the database
  are created as outlines the renderer fills in, so their head-and-body and their
  cylinder are drawn rather than approximated.

  The **relationship tool** arms a straight, dashed, grey arrow with a filled
  head: the stencil's own line, and the only kind of line C4 has. It is a typed
  edge — its verb is "uses", the source is the element with the need — so hovering
  it says which way it reads, on a board whose C4 button is switched off as much
  as on one where it is on.

  Selecting a board offers its own row: lock or unlock resizing, and **generate a
  legend** of the notation actually used on it. The legend lists what is drawn and
  nothing else — a board of cylinders lists a database and not a container — and
  it arrives as real, editable elements you can move and rewrite. It is reached
  from that button and from nowhere else: generating a legend is something you do
  to a board you are looking at, not an artefact to pick off a palette, so it is
  deliberately absent from the catalogue and from Settings › Shortcuts. Renaming a
  board or a boundary is unchanged: double-click the words.

  With the C4 tooling switched off, a stored board keeps painting, stays
  selectable and keeps its resize toggle; the legend button goes with the rest of
  the C4 gestures, since generating one CREATES elements.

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

- 2bcfef0: The context map legend lives on its board alone

  The palette carried a static, full-notation Legend entry beside the board's
  own automatic legend — two answers to one question. The PO's recette
  (27/08/2026) removed the palette entry: the ONE legend is the contextual
  auto-legend on the selected board, the same single gesture Core Domain Chart
  has always had. The palette shrinks to twelve commands; the removal is pinned
  by test so a duplicate has to explain itself.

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

- 7d49a23: feat(edgeless): a Wardley map arrives from and leaves as an OnlineWardleyMaps `.owm` file

  Two new entries in the Wardley catalogue, and they are one subject in two
  directions: **Import Wardley map (OWM)** and **Export Wardley map (OWM)**.

  **Import** is in the Wardley sub-menu, because on an empty canvas that row is
  the first thing you open and "start from the map somebody sent me" belongs in
  it. Pick a `.owm` (or `.wm`) file and the map is on the board: the axes, every
  component, anchor, market, ecosystem and pipeline where the file's coordinates
  put them, every dependency drawn from the consumer to what it needs, every
  `evolve` line drawn as an evolved twin with the red arrow that says it is
  moving, and the notes. It needs nothing selected. It writes, so it withdraws
  from every surface on a read-only document rather than sitting there lit and
  doing nothing. The whole file is one undo step, and it arrives in view.

  **Export** is in the catalogue, the command palette and the agent surface. It
  downloads the whole map as an `.owm`, ready to open in any Wardley mapping tool.
  It reads and never writes, so it is offered on a locked map and on a read-only
  document — which is precisely the board somebody wants to take away. It appears
  whenever there is a Wardley map on the board, because a Wardley component has no
  "evolution" property: where it sits on the plot **is** its coordinate, so with no
  map there is nothing to measure against.

  **A map you imported keeps the title its file gave it.** Export writes the
  title the `.owm` carried, not the name of the Labre document it happens to be
  sitting in — so a map you opened from a colleague's file goes back to them under
  the title they gave it. The document's name is still what the download is
  called, and it becomes the title only when the file carried none. When the two
  differ the export says so.

  **The import says what it cost.** A notification names what was drawn and what
  was carried — kept verbatim in the document, invisible on the canvas, because
  Labre draws no artefact for it. Everything the pack does not draw is carried and
  given back on the next export, in place: `style`, `size`, the evolution-axis
  labels, `annotation`, the attitudes, `submap`, `url`, `accelerator`, the flow
  links, a link with a `;` context, a pipeline with a `{ … }` body, and every `//`
  comment. A modifier written on a line that IS drawn — `label [12, -8]`,
  `(build)`, `inertia` — comes back on that very line rather than at the bottom of
  the file.

  **And it never claims a position it invented.** A statement with no coordinates —
  `anchor Client`, which is how half the maps in the wild are written — is laid out
  at the top of the value chain and the report says, by name, that the file did not
  say where it goes. Unreadable coordinates get the same treatment plus a warning.

  **Export warnings reach the user too.** A board with two maps on it (an `.owm`
  holds one), an artefact with no name (a component is identified by its name), a
  component sitting off the plot, an evolution arrow that also climbs the value
  chain, a link with a loose end — each is a sentence the format has no way to
  write down, and the person who clicked Export is the one entitled to hear about
  it. The file still downloads, and it is still valid.

  Both notifications go through the host's notification service; a standalone
  playground registers none and degrades to silence.

  **The Wardley sub-menu now has a "More artefacts…" button.** Fifteen commands is one past the fourteen the row seats, so — exactly as BPMN's does — the Wardley palette becomes the thirteen artefacts you reach for most, plus one button that opens the full catalogue. Nothing became unreachable, and everything is still in the catalogue, the command palette and Settings › Shortcuts.

  **The serializer now lives in the library.** It used to live outside this
  repository, which meant one format with two implementations that nothing
  compared. `exportWardleyOwm` and `importWardleyOwm` are pure functions exported
  from the Wardley package, so the editor command and any host tool call the same
  one — and the round trip they make together is pinned: a map this library wrote
  comes back byte for byte, and a map it did not settles after a single cycle.

- Updated dependencies [3fbf69c]
- Updated dependencies [f929e12]
- Updated dependencies [13360cd]
- Updated dependencies [5c39582]
- Updated dependencies [8890efe]
- Updated dependencies [4671780]
- Updated dependencies [c03090c]
- Updated dependencies [766eae8]
- Updated dependencies [82d2795]
- Updated dependencies [2b41d04]
- Updated dependencies [32e4d45]
- Updated dependencies [139d77b]
- Updated dependencies [6bba40c]
- Updated dependencies [70dffb7]
- Updated dependencies [a9a0a61]
- Updated dependencies [91fdeed]
- Updated dependencies [d892d97]
- Updated dependencies [a8325bb]
- Updated dependencies [f2aba60]
- Updated dependencies [280ac0c]
- Updated dependencies [b744736]
- Updated dependencies [ff19911]
- Updated dependencies [04ac693]
- Updated dependencies [7aa932c]
- Updated dependencies [b03132c]
- Updated dependencies [48049d6]
- Updated dependencies [7136db0]
- Updated dependencies [cbd9471]
- Updated dependencies [932bf35]
- Updated dependencies [6fd58e5]
- Updated dependencies [21aa9d8]
- Updated dependencies [9f91a96]
- Updated dependencies [5737a56]
- Updated dependencies [753872b]
- Updated dependencies [2dc39cf]
- Updated dependencies [168617d]
- Updated dependencies [932bf35]
- Updated dependencies [1dbd735]
- Updated dependencies [9022c92]
- Updated dependencies [b97efc6]
- Updated dependencies [edfaba2]
- Updated dependencies [46ce0c9]
- Updated dependencies [334bd61]
- Updated dependencies [2ec39c0]
- Updated dependencies [7ec4478]
- Updated dependencies [a9eb4f6]
- Updated dependencies [e42e0c0]
- Updated dependencies [256ee0b]
- Updated dependencies [4a3b26e]
- Updated dependencies [6882201]
- Updated dependencies [48c3b52]
- Updated dependencies [6a20738]
- Updated dependencies [2bcfef0]
- Updated dependencies [d5c6f07]
- Updated dependencies [e58b13e]
- Updated dependencies [f09f9a3]
- Updated dependencies [7d49a23]
  - @labre/affine-block-surface@0.33.0
  - @labre/affine-components@0.33.0
  - @labre/affine-gfx-bpmn@0.33.0
  - @labre/affine-shared@0.33.0
  - @labre/affine-gfx-c4@0.33.0
  - @labre/affine-model@0.33.0
  - @labre/affine-widget-toolbar@0.33.0
  - @labre/affine-gfx-wardley@0.33.0
  - @labre/std@0.33.0
  - @labre/affine-gfx-ddd-shared@0.33.0
  - @labre/affine-gfx-ddd-context-map@0.33.0
  - @labre/affine-gfx-ddd-core-domain@0.33.0
  - @labre/affine-gfx-ddd-event-storming@0.33.0
  - @labre/affine-gfx-edgy@0.33.0
  - @labre/affine-gfx-cynefin-estuarine@0.33.0
  - @labre/affine-gfx-connector@0.33.0
  - @labre/affine-widget-edgeless-toolbar@0.33.0
  - @labre/affine-block-attachment@0.33.0
  - @labre/affine-block-bookmark@0.33.0
  - @labre/affine-block-edgeless-text@0.33.0
  - @labre/affine-block-embed@0.33.0
  - @labre/affine-block-embed-doc@0.33.0
  - @labre/affine-block-frame@0.33.0
  - @labre/affine-block-image@0.33.0
  - @labre/affine-block-note@0.33.0
  - @labre/affine-block-root@0.33.0
  - @labre/affine-block-surface-ref@0.33.0
  - @labre/affine-fragment-doc-title@0.33.0
  - @labre/affine-fragment-frame-panel@0.33.0
  - @labre/affine-gfx-brush@0.33.0
  - @labre/affine-gfx-ddd-aggregate@0.33.0
  - @labre/affine-gfx-group@0.33.0
  - @labre/affine-gfx-link@0.33.0
  - @labre/affine-gfx-mindmap@0.33.0
  - @labre/affine-gfx-note@0.33.0
  - @labre/affine-gfx-pointer@0.33.0
  - @labre/affine-gfx-shape@0.33.0
  - @labre/affine-gfx-template@0.33.0
  - @labre/affine-gfx-text@0.33.0
  - @labre/affine-widget-drag-handle@0.33.0
  - @labre/affine-widget-edgeless-auto-connect@0.33.0
  - @labre/affine-widget-edgeless-dragging-area@0.33.0
  - @labre/affine-widget-edgeless-selected-rect@0.33.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.33.0
  - @labre/affine-widget-frame-title@0.33.0
  - @labre/affine-widget-keyboard-toolbar@0.33.0
  - @labre/affine-widget-note-slicer@0.33.0
  - @labre/affine-widget-remote-selection@0.33.0
  - @labre/affine-block-callout@0.33.0
  - @labre/affine-block-code@0.33.0
  - @labre/affine-block-data-view@0.33.0
  - @labre/affine-block-database@0.33.0
  - @labre/affine-block-divider@0.33.0
  - @labre/affine-block-latex@0.33.0
  - @labre/affine-block-list@0.33.0
  - @labre/affine-block-paragraph@0.33.0
  - @labre/affine-block-table@0.33.0
  - @labre/data-view@0.33.0
  - @labre/affine-foundation@0.33.0
  - @labre/affine-fragment-adapter-panel@0.33.0
  - @labre/affine-fragment-outline@0.33.0
  - @labre/affine-inline-footnote@0.33.0
  - @labre/affine-inline-latex@0.33.0
  - @labre/affine-inline-link@0.33.0
  - @labre/affine-inline-mention@0.33.0
  - @labre/affine-inline-preset@0.33.0
  - @labre/affine-inline-reference@0.33.0
  - @labre/affine-rich-text@0.33.0
  - @labre/affine-widget-linked-doc@0.33.0
  - @labre/affine-widget-page-dragging-area@0.33.0
  - @labre/affine-widget-slash-menu@0.33.0
  - @labre/affine-widget-viewport-overlay@0.33.0
  - @labre/affine-inline-comment@0.33.0
  - @labre/affine-widget-scroll-anchoring@0.33.0
  - @labre/affine-gfx-turbo-renderer@0.33.0
  - @labre/affine-ext-loader@0.33.0
  - @labre/global@0.33.0
  - @labre/store@0.33.0
  - @labre/sync@0.33.0

## 0.32.0

### Minor Changes

- bb482e8: The AI audit seam, for a host-side assistant (PF14.1)
  A framework can now declare **audit criteria** as versioned data, and a host can
  plug an assistant in to evaluate them. The library ships the seam and nothing
  else: no model, no prompt runner, and no dependency on one. Wardley ships the
  first three criteria — A1 positioning is justified (contextual ubiquity, not
  technical maturity), A2 the value chain is legible, A3 the model applies here
  (competitive landscapes only). See `docs/adr/0008` § surface `'agent'`.
  **The invariant.** The deterministic engine never depends on the AI. Levels 1
  and 2 — the rules evaluated inside the 16 ms frame budget — are computed,
  rendered and arbitrated with no knowledge that the seam exists. Audit results
  land in a **separate signal** (`ValidationManager.auditFindings# @labre/affine
), never in
  `violations# @labre/affine
  , and their severity is forced to `audit` library-side rather than
  trusted, so a provider cannot put a model's opinion behind a canvas bracket. A
  bench asserts the numeric half: a board carrying a finding per element re-judges
  in the same time as a clean one.
  **What hosts get.**

  1. `AuditExtension(service)` injects an `AuditService`:

     ```ts
     runAudit(
       request: { criteria: AuditCriterion[]; facts: AuditFacts },
       options: { onProgress?: (p: AuditProgress) => void; signal?: AbortSignal }
     ): Promise<AuditResult>
     ```

     `facts` is render-free and serializable end to end (ADR 0006 § 5): the role
     vocabulary, each framework frame with its axes and named zones as plot
     ratios, every role-carrying element placed inside its frame, and the level
     1/2 findings the engine already computed. No element model, no `Bound`, no
     template, no function — it survives a `postMessage`.

  2. The `map.audit` command, on the `'agent'` and `'palette'` surfaces,
     `availability: 'selection:framework'`, keyless but bindable.

  3. Three telemetry events — `MapAuditStarted`, `MapAuditCompleted`,
     `MapAuditInterrupted` — carrying counts and ids only.
     **A new switch axis: `OPTIONAL_CAPABILITIES`.** `ai-audit` gates the command,
     with the same contract as a block flag (missing key = enabled, disabling removes
     tooling only) but on its **own list**, because `OPTIONAL_BLOCKS` answers "does
     this block or framework exist for this user" and every entry there names
     something a document can contain. A capability names none. Hosts still pass one
     object: `LabreFlags = BlockFlags & CapabilityFlags`, and the two key spaces are
     disjoint, so a host that only ever spoke `BlockFlags` keeps compiling and
     behaving identically.
     Nothing here is persisted — criteria are code, findings are session state — so
     switching `ai-audit` off cannot lose data even in principle.
     **The request is isolated on the way out.** `requestAudit` hands the provider a
     `structuredClone` of the request, not the caller's objects. This is the outbound
     half of "a provider is not believed", symmetric with the finding normalisation:
     some facts are not fresh objects — an axis `forward` vector came straight from a
     module constant the engine multiplies against — so a provider writing into its
     own input could flip an axis convention and turn correct arrows into violations
     on the canvas. The clone closes the whole class, at a cost the seam already
     claims (the request must be serializable).
     **Two audits at once: the newest wins.** An audit is a network call and takes
     seconds, so a user asking again while the first is in flight is ordinary. Runs
     carry a generation; a run superseded by a newer one publishes nothing and
     reports `MapAuditInterrupted` with `reason: 'superseded'` rather than a
     completion whose `findingCount` describes findings nobody will see.
     **Degradation is the default path.** No noop provider is registered. With none
     injected (the standalone playground, every unit suite), `map.audit` is still
     enumerable but refuses cleanly with `status: 'unavailable'` — not a throw, not a
     console error — and levels 1 and 2 are untouched. A registered provider may also
     _declare_ itself unavailable (assistant behind an app-side feature flag, quota
     exhausted, no model configured); that is passed through rather than folded into
     `complete`. A provider that throws becomes `status: 'error'`; an abort, whatever
     shape it arrives in, becomes `status: 'aborted'` and **keeps the findings already
     produced**.
     **Host panels must tolerate stale element ids.** `AuditFinding.elementIds` is
     checked for type and not validated against the surface: the board moves on while
     an audit is in flight, so an id naming a departed element is stale rather than
     wrong, and a lookup per id would be paid on every finding to say so.
     **`map.audit` carries no read-only guard, deliberately.** Unlike `pivot.bind`,
     it writes nothing: reviewing a map you have been given and cannot change is not
     an edge case for an audit, it is the case. A test asserts it runs to completion
     against a read-only store that throws on any write.

- 612c859: One command registry behind every surface (PF3)

  Every framework artefact is now declared exactly once, as a `CommandDescriptor`
  in `@labre/std`. The senior button sub-menu, the keyboard bindings and
  Settings › Shortcuts all read that one list instead of each keeping their own
  — which is how Wardley's menu had drifted to 13 artefacts against 7 in the
  shortcut manifest, and how EDGY, BPMN, Cynefin/Estuarine and the three DDD
  palettes were completely absent from Settings › Shortcuts. See
  `docs/adr/0008`.

  60 framework commands were converted in one release (wardley 13, edgy 7, bpmn
  6, cynefin-estuarine 3, ddd-event-storming 9, ddd-core-domain 10,
  ddd-context-map 12), plus the 6 core ones.

  **What users see.** Settings › Shortcuts grows from ~10 rows to 66: every
  command is listed and bindable, including the ~53 that ship with no default
  chord. The effective keymap is unchanged — the same combos trigger the same
  actions, and existing override tables keep working (a golden test compares the
  resolved keymap, per platform and per scope, against the pre-switchover one).
  Cynefin/Estuarine starts reporting telemetry, which it never did.

  **What hosts must change.**

  1. `ShortcutManifestEntry` changes shape. It still describes shortcuts and
     nothing else — no `iconKey`, no `category` — but `when?: string` is gone (no
     descriptor in the library ever set it), `defaultKeys` is always present, and
     `owner` narrows from `string` to `CommandOwner`. Recompile; nothing changes
     at runtime.
  2. Framework bundles' `descriptor.ts` renames `telemetry` to `telemetryKey`,
     which now carries the historical analytics value in every case (it used to
     echo the flag key, so the three DDD bundles advertised a value the library
     never sent):

     ```diff
     - import { dddEventStormingFramework } from '@formicoidea/labre-framework-ddd-event-storming/descriptor';
     - registerFramework(dddEventStormingFramework.telemetry);   // 'ddd-event-storming'
     + registerFramework(dddEventStormingFramework.telemetryKey); // 'event-storming'
     ```

  3. Menu tooltips are i18n keys now (`com.labre.commands.<id>`). Each command
     also ships the English wording it replaced as a fallback, so a host with no
     catalogue entry reads exactly as before — but a host that wants them
     localised must extend its catalogue with the new keys. **No existing key was
     renamed**: `com.affine.keyboardShortcuts.*` and the seven
     `com.labre.keyboardShortcuts.wardley.*` are carried over verbatim.
  4. **`undo` / `redo` now stop propagation.** Their handlers used to return
     `undefined` after `preventDefault()`, so the keystroke kept travelling; the
     projection returns `true` uniformly. Nothing inside the editor was reading
     `Mod-z` / `Shift-Mod-z` — they are the only handlers bound to those combos —
     but **an application listener mounted above the editor will no longer see
     those keystrokes**. This does not fail at compile time; if you rely on it,
     listen in the capture phase.
  5. New entry points: `@labre/affine/commands` (`getCommands`,
     `getCommandManifest`, `getCommandManifestForSurface`) and
     `@labre/affine/frameworks` (`FRAMEWORK_DESCRIPTORS` — per-framework label,
     icon, chord prefix, analytics keys and packaging, the identity that was
     previously spelled five times and had drifted).

  **Analytics are unaffected.** The per-menu `track()` helpers are gone; emission
  happens once, in the registry's `run()`. `framework` and `segment` keep their
  historical PostHog values through `FrameworkDescriptor.telemetryKey` /
  `telemetrySegment`, and events gain one field — `control`, naming which surface
  invoked the command. Existing dashboards keep working untouched.

  Disabling a framework's flag now removes its commands from the registry, the
  keymap and the sub-menu at once, while its already-drawn elements keep painting
  as before.

  **Known limitation.** Telemetry reports that a command was _invoked_, not that
  its gesture _completed_: `edgy.insertDynamic` is asynchronous and emits while
  its template insertion is still pending. That was already true of the per-menu
  `track()` it replaces, so no metric changes — but it is now one central
  decision rather than five scattered ones, and therefore worth revisiting when
  outcome-level reporting is needed.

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

- 499b305: Add a font size selector to the edgeless text toolbar

  The context toolbar of a free text component on the canvas offered font,
  color, style and alignment but no size — the only way to size text was
  dragging the selection handles, which makes consistent sizing across a board
  tedious. The edgeless text block has no `fontSize` prop by design (its visual
  size is `scale` over the 15px base font), so the new dropdown drives `scale`:
  presets (16–128) plus a custom integer input, displayed as the pixel size
  users reason about. Picking a size rescales the block exactly like
  ratio-locked corner resizing (top-left anchored, layout width preserved, so
  text wrapping does not change), and undo restores each step.

  Also registers the surface and edgeless-text packages in the root vitest
  workspace so their unit tests run in CI.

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
    land on `ValidationManager.checkup# @labre/affine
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

- 3e1665b: The reversed reading comes back from the PO recette of 02/08/2026 with a place
  of its own and a sentence it was missing.

  **It is no longer hidden behind the toolbars.** The proposal shipped as a bubble
  floating beside the element, and it rendered BEHIND the contextual toolbar: the
  widget host sat at `z-index: 2`, while `editor-toolbar` takes
  `--affine-z-index-popover`, which the theme sets to `1000`. It is now anchored
  to the EDITOR — bottom-centre, at a comfortable 480px measure instead of the
  300px of a bubble — in a layer above every toolbar, the senior menu and its
  sub-menu included. The panel is what the user is reading; the toolbars can wait
  underneath it.

  The layer is `calc(var(--affine-z-index-popover, 1000) + 10)`, set on the HOST
  rather than on the panel, because every widget host is a sibling in
  `.widgets-container` and `affine-toolbar-widget` declares no stacking context of
  its own — that sibling level is where the contest is actually decided. The
  fallback is not decoration: it is the host's theme stylesheet that defines the
  variable, never this library. What still paints above it, correctly, is what
  mounts outside the contained widgets layer: `popMenu` context menus and the
  toolbar drag preview.

  The host stays ZERO-SIZED, and that is not a style choice either:
  `.widgets-container > * { pointer-events: auto }` is an outer-tree rule on a
  shadowless component and beats `:host { pointer-events: none }` outright, so a
  host with a real box would swallow canvas clicks across the whole bottom of the
  board. The panel carries the box; the host only carries the anchor.

  A pan or a zoom no longer closes the panel. It closed because it hung off an
  element that the gesture moved out from under it; anchored to the editor,
  following what the reading is talking about while the reading is on screen is
  simply the obvious thing to want. A resize still re-renders it, because its box
  is clamped to the editor's.

  **A new section: value flow.** For each typed edge touching the component, one
  sentence saying which way the VALUE runs — up, from the supplier to the
  consumer: _"Value flows up from Kettle to Brewing tea"_. It is the opposite
  direction from the dependency arrow, which is the whole reason it deserves its
  own words: ADR 0010 § 2 fixes `source` as the consumer and `target` as what it
  needs, so a map read from the bottom up is a map read against its arrows. The
  section is derived from the relations already read — no second traversal, no
  second convention to keep in step with ADR 0010 — and an element with no typed
  link gets no section at all rather than an empty heading.

  Two i18n slots (`com.labre.reading.value-flow` and its `.to` suffix) so a host
  catalogue can put the halves where its own grammar wants them; the English
  fallback is what a silent host gets.

  `ElementReading` gains a `name` field — what the subject is CALLED, its own text
  or its label sibling's — because both ends of a flow sentence must be said by
  name, and every renderer re-deriving it was one renderer too many.

- 521accb: feat(blocks): flags gate tooling only — a disabled framework stays visible in documents

  Block flags used to decide whether a block was registered at all. A document
  containing a block or framework whose flag was off degraded on load: the schema
  was missing, the block and its whole subtree silently disappeared from the
  model, and snapshot export / copy-paste broke for the entire document.

  The contract is now reversed (see `docs/adr/0009`):

  - **Content is never gated.** `getAffineSchemas` and
    `getInternalStoreExtensions` register everything unconditionally. Every
    document opens, renders, round-trips and saves identically whatever the flags
    say — no deletion, no downgrade, no schema-validation failure on load. Both
    keep their `flags` parameter (now ignored) so existing calls compile
    unchanged.
  - **Only tooling is gated.** A flag removes the framework's senior toolbar
    button, its submenus, its Templates-panel category and its keyboard
    shortcuts. Turning a framework off no longer touches what is already drawn:
    elements keep painting, stay selectable and stay editable, and an OFF → ON
    cycle requires no re-entry of anything.
  - Brush, Wardley, EDGY, BPMN and Cynefin/Estuarine now expose two view
    extensions — an always-registered `…RenderViewExtension` and a flag-gated
    `…ViewExtension` — mirroring what Mindmap and DDD Core Domain already did.

  Consequence accepted: the bundle now always carries every framework's renderer,
  so a framework can no longer ship fully "dark" behind a flag.

  **BREAKING — published framework descriptors.** The four split framework
  bundles (`@formicoidea/labre-framework-{wardley,edgy,bpmn,cynefin}`) change the
  shape of their exported descriptor:

  ```diff
    export const wardleyFramework = {
      flag: 'wardley',
      telemetry: 'wardley',
  -   viewExtension: WardleyViewExtension,
  +   extensions: [
  +     { viewExtension: WardleyRenderViewExtension },
  +     { flag: 'wardley', viewExtension: WardleyViewExtension },
  +   ],
    } as const;
  ```

  `flag` and `telemetry` are unchanged. **`viewExtension` is removed** and is
  deliberately not aliased: no single extension has the old
  `flags[flag] ? register(viewExtension) : skip` semantics any more — aliasing it
  to the gated extension would leave the renderer unregistered even with the flag
  ON, and aliasing it to a composite would drop rendering with the flag OFF.

  Host migration — register every entry in `extensions`, applying `flag` only
  where present:

  ```ts
  const exts = wardleyFramework.extensions
    .filter((e) => !e.flag || flags[e.flag] !== false)
    .map((e) => e.viewExtension);
  ```

  `@formicoidea/labre-framework-ddd-core-domain` already shipped this list shape;
  the three single-extension DDD bundles keep the original shape untouched.

  Known residual: block view extensions (`database`, `code`, `image`, `frame`, …)
  still bundle renderer and tooling together, so a disabled _block_ renders as
  nothing. Its data is now safe in every case and comes back untouched when the
  flag is re-enabled.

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

### Patch Changes

- be100e3: fix(edgeless): the direction reveal is one sentence, laid along the link

  PO acceptance of 02/08/2026, point 5: `depends on` was hiding the chevron and
  did not say what it was about. It now reads as the whole statement, turned onto
  the line it describes:

  ```
  Kettle | depends on > Electricity
  ```

  - **The sentence, not the verb.** The label is `{consumer} {verb} {provider}`,
    the two names read from the document — an element's own text, or the text of
    the sibling in its group carrying a role of `kind: 'text'`, which is how a
    framework artefact is composed on this canvas. Read generically, by kind: no
    framework's label role is named. An unnamed end is dropped rather than
    blanked, so a bare map still reads `depends on`.
  - **Along the link.** The label centres on the middle of the drawn path by ARC
    LENGTH and is rotated to the angle of the median segment. The old placement
    took the middle VERTEX, which on a two-point path is the target endpoint —
    which is how the tooltip ended up on the tip of the link, on top of the
    chevron. When the angle would stand the text on its head the box is turned by
    180°; the sentence itself never reverses.
  - **The point IS the arrow.** The box ends in a point on the side facing the
    target, so the reveal is one mark instead of two that cover each other. On a
    box turned 180° the point moves to its other end, because that is the end
    still facing the provider. Reversing the edge (M3) turns the box over and
    moves the point with it.
  - **The canvas chevron is gone**, and with it `EdgeDirectionOverlay`: there is
    nothing left for it to draw. The reveal is DOM only now, still in model units
    (the box scales with the zoom), still on hover AND selection, still silent on
    an edge bound to nothing, and still wording the verb through the host's
    catalogue.

  Breaking for a host that reached into these: `EdgeDirectionOverlay`,
  `targetAnchorOf` and `midpointOf` are removed in favour of `labelAnchorOf`, and
  the label's test id is `edge-direction-label` (was `edge-direction-verb`).

- ff3a5f7: fix(edgeless): the direction label is the verb alone, and it stays under the toolbars

  Second PO pass on the direction reveal (recette of 02/08/2026, points 4 and 5).
  Two complaints, one about the layer and one about the length.

  **It painted over the senior menu.** The label belongs to the canvas — it is
  glued to a link, in model units, turning and scaling with the map — and the
  toolbars overhang the canvas. Its host sat at `z-index: 2`, which cleared
  `edgeless-toolbar-widget`'s `1`, and the senior menu rides on that host's
  z-index because its sub-menus are appended inside its own subtree. The host is
  at `0` now: under the bottom toolbar and under `editor-toolbar`'s
  `--affine-z-index-popover`, and still over the canvas, since
  `.widgets-container` has `contain: layout` and paints as a whole above
  `.edgeless-container`. This is the deliberate reverse of the reading panel's
  choice — that panel is what the user is reading, so the toolbars wait
  underneath it; this one is part of the drawing.

  The armed tool's hint now hangs upwards from its anchor line rather than
  downwards, so the whole box clears the toolbar strip instead of having its
  lower third clipped by the toolbar it no longer paints over.

  **The label said too much.** `Kettle depends on Electricity` is a box longer
  than most links: it overhung both ends and covered the very components it was
  naming. The label is the **verb alone** now — `depends on` — still laid along
  the link, still ending in a point aimed at the provider, and still turning that
  point over when the edge is reversed. The two names are already drawn at both
  ends of the line; what the drawing does not say is what the line MEANS.

  Reading the names out of the document (`endpointNamesOf`) had no consumer left
  and is deleted. The reading panel resolves its own names through
  `readRelations`, where a name in prose is the point rather than an overlay.

- f0b2a0b: Fix the empty font style menu outside Firefox

  Surface fonts are registered with quoted family names (`"blocksuite:surface:Inter"`)
  while models store them unquoted (`blocksuite:surface:Inter`). `isSameFontFamily`
  branched on `IS_FIREFOX` and only added the quotes on the Firefox path, so on
  Chrome — and every other non-Firefox browser — `getFontFacesByFontFamily` matched
  nothing.

  With no matching font face, `edgeless-font-weight-and-style-panel` rendered zero
  rows: opening "Font style" on a text, shape, connector or edgeless text element
  showed an empty 124×36 box, making weight and italic unreachable. Family matching
  is now quote-insensitive on both sides and no longer depends on the engine.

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

- Updated dependencies [832c793]
- Updated dependencies [c5c07b9]
- Updated dependencies [a2b7c44]
- Updated dependencies [ff5f060]
- Updated dependencies [913da26]
- Updated dependencies [1b59f3c]
- Updated dependencies [41ab595]
- Updated dependencies [0bfc872]
- Updated dependencies [8ded589]
- Updated dependencies [50ab9ae]
- Updated dependencies [d6a0c71]
- Updated dependencies [f832f27]
- Updated dependencies [9e23b5b]
- Updated dependencies [b9ed412]
- Updated dependencies [a3aa598]
- Updated dependencies [90a9168]
- Updated dependencies [aa08529]
- Updated dependencies [6417a2f]
- Updated dependencies [9ffab42]
- Updated dependencies [c6eac56]
- Updated dependencies [acbec17]
- Updated dependencies [d797f9a]
- Updated dependencies [9fde974]
- Updated dependencies [d360f72]
- Updated dependencies [9fe5773]
- Updated dependencies [50ab9ae]
- Updated dependencies [6264dfc]
- Updated dependencies [89b90e9]
- Updated dependencies [4868d70]
- Updated dependencies [9c440fb]
- Updated dependencies [c2e1020]
- Updated dependencies [463989f]
- Updated dependencies [a5eca31]
- Updated dependencies [ceb2761]
- Updated dependencies [f7f23b2]
- Updated dependencies [865abd4]
- Updated dependencies [3b30d8f]
- Updated dependencies [751ac44]
- Updated dependencies [54488cd]
- Updated dependencies [9453013]
- Updated dependencies [695471f]
- Updated dependencies [c4c9b9e]
- Updated dependencies [cef3b1a]
- Updated dependencies [b746d6b]
- Updated dependencies [b93b43c]
- Updated dependencies [5ac0c68]
- Updated dependencies [630633b]
- Updated dependencies [1fa46c1]
- Updated dependencies [d8eb24a]
- Updated dependencies [be100e3]
- Updated dependencies [ff3a5f7]
- Updated dependencies [0473dcb]
- Updated dependencies [5b6e9bb]
- Updated dependencies [86e7562]
- Updated dependencies [492bac6]
- Updated dependencies [72b334c]
- Updated dependencies [9bf1d3e]
- Updated dependencies [fc52023]
- Updated dependencies [30580db]
- Updated dependencies [08e9b24]
- Updated dependencies [dc5261e]
- Updated dependencies [5076cb8]
- Updated dependencies [7a12ce2]
- Updated dependencies [864f07a]
- Updated dependencies [3c5c97e]
- Updated dependencies [1b72bcd]
- Updated dependencies [9cf65a2]
- Updated dependencies [19edf48]
- Updated dependencies [69cdc3d]
- Updated dependencies [7c10406]
- Updated dependencies [02797b5]
- Updated dependencies [413fe7b]
- Updated dependencies [724ed1c]
- Updated dependencies [c7612da]
- Updated dependencies [3e1665b]
- Updated dependencies [0ddfd47]
- Updated dependencies [3639562]
- Updated dependencies [521accb]
- Updated dependencies [5d16745]
- Updated dependencies [1c37478]
- Updated dependencies [b684b4c]
- Updated dependencies [6618345]
- Updated dependencies [48e90f4]
- Updated dependencies [141de0e]
- Updated dependencies [5a61fb2]
- Updated dependencies [8f339d1]
- Updated dependencies [5cfcc6a]
- Updated dependencies [fb26f85]
- Updated dependencies [0991104]
- Updated dependencies [5edd916]
- Updated dependencies [5a16359]
- Updated dependencies [4668921]
- Updated dependencies [025d6f5]
- Updated dependencies [9acadeb]
- Updated dependencies [b1ed4ef]
- Updated dependencies [ce64e4f]
- Updated dependencies [985a92f]
- Updated dependencies [f05ff48]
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
- Updated dependencies [55c6597]
  - @labre/std@0.32.0
  - @labre/affine-shared@0.32.0
  - @labre/affine-widget-drag-handle@0.32.0
  - @labre/store@0.32.0
  - @labre/affine-block-embed-doc@0.32.0
  - @labre/affine-block-note@0.32.0
  - @labre/affine-components@0.32.0
  - @labre/affine-gfx-template@0.32.0
  - @labre/data-view@0.32.0
  - @labre/affine-block-database@0.32.0
  - @labre/affine-block-data-view@0.32.0
  - @labre/affine-block-code@0.32.0
  - @labre/affine-widget-toolbar@0.32.0
  - @labre/affine-block-edgeless-text@0.32.0
  - @labre/affine-model@0.32.0
  - @labre/affine-gfx-shape@0.32.0
  - @labre/affine-gfx-brush@0.32.0
  - @labre/affine-gfx-connector@0.32.0
  - @labre/affine-block-surface@0.32.0
  - @labre/affine-block-table@0.32.0
  - @labre/affine-gfx-text@0.32.0
  - @labre/affine-gfx-group@0.32.0
  - @labre/affine-widget-frame-title@0.32.0
  - @labre/affine-block-latex@0.32.0
  - @labre/affine-inline-latex@0.32.0
  - @labre/affine-widget-edgeless-selected-rect@0.32.0
  - @labre/affine-widget-remote-selection@0.32.0
  - @labre/affine-block-callout@0.32.0
  - @labre/affine-inline-preset@0.32.0
  - @labre/global@0.32.0
  - @labre/affine-block-root@0.32.0
  - @labre/affine-gfx-edgy@0.32.0
  - @labre/affine-block-frame@0.32.0
  - @labre/affine-gfx-wardley@0.32.0
  - @labre/affine-widget-linked-doc@0.32.0
  - @labre/affine-gfx-pointer@0.32.0
  - @labre/affine-widget-edgeless-toolbar@0.32.0
  - @labre/affine-gfx-bpmn@0.32.0
  - @labre/affine-gfx-cynefin-estuarine@0.32.0
  - @labre/affine-widget-slash-menu@0.32.0
  - @labre/affine-inline-link@0.32.0
  - @labre/affine-gfx-ddd-event-storming@0.32.0
  - @labre/affine-gfx-ddd-core-domain@0.32.0
  - @labre/affine-gfx-ddd-context-map@0.32.0
  - @labre/affine-foundation@0.32.0
  - @labre/affine-block-attachment@0.32.0
  - @labre/affine-block-bookmark@0.32.0
  - @labre/affine-block-divider@0.32.0
  - @labre/affine-block-embed@0.32.0
  - @labre/affine-block-image@0.32.0
  - @labre/affine-block-list@0.32.0
  - @labre/affine-block-paragraph@0.32.0
  - @labre/affine-block-surface-ref@0.32.0
  - @labre/affine-fragment-adapter-panel@0.32.0
  - @labre/affine-fragment-doc-title@0.32.0
  - @labre/affine-fragment-frame-panel@0.32.0
  - @labre/affine-fragment-outline@0.32.0
  - @labre/affine-gfx-ddd-aggregate@0.32.0
  - @labre/affine-gfx-ddd-shared@0.32.0
  - @labre/affine-gfx-link@0.32.0
  - @labre/affine-gfx-mindmap@0.32.0
  - @labre/affine-gfx-note@0.32.0
  - @labre/affine-gfx-turbo-renderer@0.32.0
  - @labre/affine-inline-comment@0.32.0
  - @labre/affine-inline-footnote@0.32.0
  - @labre/affine-inline-mention@0.32.0
  - @labre/affine-inline-reference@0.32.0
  - @labre/affine-rich-text@0.32.0
  - @labre/affine-widget-edgeless-auto-connect@0.32.0
  - @labre/affine-widget-edgeless-dragging-area@0.32.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.32.0
  - @labre/affine-widget-keyboard-toolbar@0.32.0
  - @labre/affine-widget-note-slicer@0.32.0
  - @labre/affine-widget-page-dragging-area@0.32.0
  - @labre/affine-widget-scroll-anchoring@0.32.0
  - @labre/affine-widget-viewport-overlay@0.32.0
  - @labre/affine-ext-loader@0.32.0
  - @labre/sync@0.32.0

## 0.31.0

### Patch Changes

- Updated dependencies [6a663b6]
  - @labre/store@0.31.0
  - @labre/affine-block-attachment@0.31.0
  - @labre/affine-block-bookmark@0.31.0
  - @labre/affine-block-callout@0.31.0
  - @labre/affine-block-code@0.31.0
  - @labre/affine-block-data-view@0.31.0
  - @labre/affine-block-database@0.31.0
  - @labre/affine-block-divider@0.31.0
  - @labre/affine-block-edgeless-text@0.31.0
  - @labre/affine-block-embed@0.31.0
  - @labre/affine-block-embed-doc@0.31.0
  - @labre/affine-block-frame@0.31.0
  - @labre/affine-block-image@0.31.0
  - @labre/affine-block-latex@0.31.0
  - @labre/affine-block-list@0.31.0
  - @labre/affine-block-note@0.31.0
  - @labre/affine-block-paragraph@0.31.0
  - @labre/affine-block-root@0.31.0
  - @labre/affine-block-surface@0.31.0
  - @labre/affine-block-surface-ref@0.31.0
  - @labre/affine-block-table@0.31.0
  - @labre/affine-components@0.31.0
  - @labre/data-view@0.31.0
  - @labre/affine-ext-loader@0.31.0
  - @labre/affine-foundation@0.31.0
  - @labre/affine-fragment-adapter-panel@0.31.0
  - @labre/affine-fragment-doc-title@0.31.0
  - @labre/affine-fragment-frame-panel@0.31.0
  - @labre/affine-fragment-outline@0.31.0
  - @labre/affine-gfx-bpmn@0.31.0
  - @labre/affine-gfx-brush@0.31.0
  - @labre/affine-gfx-connector@0.31.0
  - @labre/affine-gfx-cynefin-estuarine@0.31.0
  - @labre/affine-gfx-ddd-aggregate@0.31.0
  - @labre/affine-gfx-ddd-context-map@0.31.0
  - @labre/affine-gfx-ddd-core-domain@0.31.0
  - @labre/affine-gfx-ddd-event-storming@0.31.0
  - @labre/affine-gfx-ddd-shared@0.31.0
  - @labre/affine-gfx-edgy@0.31.0
  - @labre/affine-gfx-group@0.31.0
  - @labre/affine-gfx-link@0.31.0
  - @labre/affine-gfx-mindmap@0.31.0
  - @labre/affine-gfx-note@0.31.0
  - @labre/affine-gfx-pointer@0.31.0
  - @labre/affine-gfx-shape@0.31.0
  - @labre/affine-gfx-template@0.31.0
  - @labre/affine-gfx-text@0.31.0
  - @labre/affine-gfx-turbo-renderer@0.31.0
  - @labre/affine-gfx-wardley@0.31.0
  - @labre/affine-inline-comment@0.31.0
  - @labre/affine-inline-footnote@0.31.0
  - @labre/affine-inline-latex@0.31.0
  - @labre/affine-inline-link@0.31.0
  - @labre/affine-inline-mention@0.31.0
  - @labre/affine-inline-preset@0.31.0
  - @labre/affine-inline-reference@0.31.0
  - @labre/affine-model@0.31.0
  - @labre/affine-rich-text@0.31.0
  - @labre/affine-shared@0.31.0
  - @labre/affine-widget-drag-handle@0.31.0
  - @labre/affine-widget-keyboard-toolbar@0.31.0
  - @labre/affine-widget-linked-doc@0.31.0
  - @labre/affine-widget-page-dragging-area@0.31.0
  - @labre/affine-widget-slash-menu@0.31.0
  - @labre/std@0.31.0
  - @labre/affine-widget-toolbar@0.31.0
  - @labre/affine-widget-edgeless-selected-rect@0.31.0
  - @labre/affine-widget-edgeless-auto-connect@0.31.0
  - @labre/affine-widget-edgeless-dragging-area@0.31.0
  - @labre/affine-widget-note-slicer@0.31.0
  - @labre/affine-widget-edgeless-toolbar@0.31.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.31.0
  - @labre/affine-widget-frame-title@0.31.0
  - @labre/affine-widget-remote-selection@0.31.0
  - @labre/affine-widget-viewport-overlay@0.31.0
  - @labre/affine-widget-scroll-anchoring@0.31.0
  - @labre/global@0.31.0
  - @labre/sync@0.31.0

## 0.30.2

### Patch Changes

- 33acdfa: Publish bundles whose ESM specifiers Node can resolve

  The compiled bundles emitted specifiers verbatim from the vendored source, so
  `dist` shipped extensionless relative imports (`from './shortcuts'`), extensionless
  subpath imports (`from 'lodash-es/last'`), and bare imports of bundler-only proxy
  directories (`@atlaskit/pragmatic-drag-and-drop/element/adapter`). Bundlers accept
  all three; Node's ESM resolver accepts none, so any consumer that let Node resolve
  the bundles — a test runner treating them as externalized deps, a bundler-less
  import — failed with ERR_MODULE_NOT_FOUND / ERR_UNSUPPORTED_DIR_IMPORT.

  `compile-bundles.mjs` now rewrites every emitted specifier to an explicit one and
  fails the build on any relative import that resolves to nothing.

  - @labre/affine-block-attachment@0.30.2
  - @labre/affine-block-bookmark@0.30.2
  - @labre/affine-block-callout@0.30.2
  - @labre/affine-block-code@0.30.2
  - @labre/affine-block-data-view@0.30.2
  - @labre/affine-block-database@0.30.2
  - @labre/affine-block-divider@0.30.2
  - @labre/affine-block-edgeless-text@0.30.2
  - @labre/affine-block-embed@0.30.2
  - @labre/affine-block-embed-doc@0.30.2
  - @labre/affine-block-frame@0.30.2
  - @labre/affine-block-image@0.30.2
  - @labre/affine-block-latex@0.30.2
  - @labre/affine-block-list@0.30.2
  - @labre/affine-block-note@0.30.2
  - @labre/affine-block-paragraph@0.30.2
  - @labre/affine-block-root@0.30.2
  - @labre/affine-block-surface@0.30.2
  - @labre/affine-block-surface-ref@0.30.2
  - @labre/affine-block-table@0.30.2
  - @labre/affine-components@0.30.2
  - @labre/data-view@0.30.2
  - @labre/affine-ext-loader@0.30.2
  - @labre/affine-foundation@0.30.2
  - @labre/affine-fragment-adapter-panel@0.30.2
  - @labre/affine-fragment-doc-title@0.30.2
  - @labre/affine-fragment-frame-panel@0.30.2
  - @labre/affine-fragment-outline@0.30.2
  - @labre/affine-gfx-bpmn@0.30.2
  - @labre/affine-gfx-brush@0.30.2
  - @labre/affine-gfx-connector@0.30.2
  - @labre/affine-gfx-cynefin-estuarine@0.30.2
  - @labre/affine-gfx-ddd-aggregate@0.30.2
  - @labre/affine-gfx-ddd-context-map@0.30.2
  - @labre/affine-gfx-ddd-core-domain@0.30.2
  - @labre/affine-gfx-ddd-event-storming@0.30.2
  - @labre/affine-gfx-ddd-shared@0.30.2
  - @labre/affine-gfx-edgy@0.30.2
  - @labre/affine-gfx-group@0.30.2
  - @labre/affine-gfx-link@0.30.2
  - @labre/affine-gfx-mindmap@0.30.2
  - @labre/affine-gfx-note@0.30.2
  - @labre/affine-gfx-pointer@0.30.2
  - @labre/affine-gfx-shape@0.30.2
  - @labre/affine-gfx-template@0.30.2
  - @labre/affine-gfx-text@0.30.2
  - @labre/affine-gfx-turbo-renderer@0.30.2
  - @labre/affine-gfx-wardley@0.30.2
  - @labre/affine-inline-comment@0.30.2
  - @labre/affine-inline-footnote@0.30.2
  - @labre/affine-inline-latex@0.30.2
  - @labre/affine-inline-link@0.30.2
  - @labre/affine-inline-mention@0.30.2
  - @labre/affine-inline-preset@0.30.2
  - @labre/affine-inline-reference@0.30.2
  - @labre/affine-model@0.30.2
  - @labre/affine-rich-text@0.30.2
  - @labre/affine-shared@0.30.2
  - @labre/affine-widget-drag-handle@0.30.2
  - @labre/affine-widget-edgeless-auto-connect@0.30.2
  - @labre/affine-widget-edgeless-dragging-area@0.30.2
  - @labre/affine-widget-edgeless-selected-rect@0.30.2
  - @labre/affine-widget-edgeless-toolbar@0.30.2
  - @labre/affine-widget-edgeless-zoom-toolbar@0.30.2
  - @labre/affine-widget-frame-title@0.30.2
  - @labre/affine-widget-keyboard-toolbar@0.30.2
  - @labre/affine-widget-linked-doc@0.30.2
  - @labre/affine-widget-note-slicer@0.30.2
  - @labre/affine-widget-page-dragging-area@0.30.2
  - @labre/affine-widget-remote-selection@0.30.2
  - @labre/affine-widget-scroll-anchoring@0.30.2
  - @labre/affine-widget-slash-menu@0.30.2
  - @labre/affine-widget-toolbar@0.30.2
  - @labre/affine-widget-viewport-overlay@0.30.2
  - @labre/global@0.30.2
  - @labre/std@0.30.2
  - @labre/store@0.30.2
  - @labre/sync@0.30.2

## 0.30.1

### Patch Changes

- Updated dependencies [09f1d82]
  - @labre/affine-gfx-cynefin-estuarine@0.30.1
  - @labre/affine-block-attachment@0.30.1
  - @labre/affine-block-bookmark@0.30.1
  - @labre/affine-block-callout@0.30.1
  - @labre/affine-block-code@0.30.1
  - @labre/affine-block-data-view@0.30.1
  - @labre/affine-block-database@0.30.1
  - @labre/affine-block-divider@0.30.1
  - @labre/affine-block-edgeless-text@0.30.1
  - @labre/affine-block-embed@0.30.1
  - @labre/affine-block-embed-doc@0.30.1
  - @labre/affine-block-frame@0.30.1
  - @labre/affine-block-image@0.30.1
  - @labre/affine-block-latex@0.30.1
  - @labre/affine-block-list@0.30.1
  - @labre/affine-block-note@0.30.1
  - @labre/affine-block-paragraph@0.30.1
  - @labre/affine-block-root@0.30.1
  - @labre/affine-block-surface@0.30.1
  - @labre/affine-block-surface-ref@0.30.1
  - @labre/affine-block-table@0.30.1
  - @labre/affine-components@0.30.1
  - @labre/data-view@0.30.1
  - @labre/affine-ext-loader@0.30.1
  - @labre/affine-foundation@0.30.1
  - @labre/affine-fragment-adapter-panel@0.30.1
  - @labre/affine-fragment-doc-title@0.30.1
  - @labre/affine-fragment-frame-panel@0.30.1
  - @labre/affine-fragment-outline@0.30.1
  - @labre/affine-gfx-bpmn@0.30.1
  - @labre/affine-gfx-brush@0.30.1
  - @labre/affine-gfx-connector@0.30.1
  - @labre/affine-gfx-ddd-aggregate@0.30.1
  - @labre/affine-gfx-ddd-context-map@0.30.1
  - @labre/affine-gfx-ddd-core-domain@0.30.1
  - @labre/affine-gfx-ddd-event-storming@0.30.1
  - @labre/affine-gfx-ddd-shared@0.30.1
  - @labre/affine-gfx-edgy@0.30.1
  - @labre/affine-gfx-group@0.30.1
  - @labre/affine-gfx-link@0.30.1
  - @labre/affine-gfx-mindmap@0.30.1
  - @labre/affine-gfx-note@0.30.1
  - @labre/affine-gfx-pointer@0.30.1
  - @labre/affine-gfx-shape@0.30.1
  - @labre/affine-gfx-template@0.30.1
  - @labre/affine-gfx-text@0.30.1
  - @labre/affine-gfx-turbo-renderer@0.30.1
  - @labre/affine-gfx-wardley@0.30.1
  - @labre/affine-inline-comment@0.30.1
  - @labre/affine-inline-footnote@0.30.1
  - @labre/affine-inline-latex@0.30.1
  - @labre/affine-inline-link@0.30.1
  - @labre/affine-inline-mention@0.30.1
  - @labre/affine-inline-preset@0.30.1
  - @labre/affine-inline-reference@0.30.1
  - @labre/affine-model@0.30.1
  - @labre/affine-rich-text@0.30.1
  - @labre/affine-shared@0.30.1
  - @labre/affine-widget-drag-handle@0.30.1
  - @labre/affine-widget-edgeless-auto-connect@0.30.1
  - @labre/affine-widget-edgeless-dragging-area@0.30.1
  - @labre/affine-widget-edgeless-selected-rect@0.30.1
  - @labre/affine-widget-edgeless-toolbar@0.30.1
  - @labre/affine-widget-edgeless-zoom-toolbar@0.30.1
  - @labre/affine-widget-frame-title@0.30.1
  - @labre/affine-widget-keyboard-toolbar@0.30.1
  - @labre/affine-widget-linked-doc@0.30.1
  - @labre/affine-widget-note-slicer@0.30.1
  - @labre/affine-widget-page-dragging-area@0.30.1
  - @labre/affine-widget-remote-selection@0.30.1
  - @labre/affine-widget-scroll-anchoring@0.30.1
  - @labre/affine-widget-slash-menu@0.30.1
  - @labre/affine-widget-toolbar@0.30.1
  - @labre/affine-widget-viewport-overlay@0.30.1
  - @labre/global@0.30.1
  - @labre/std@0.30.1
  - @labre/store@0.30.1
  - @labre/sync@0.30.1

## 0.30.0

### Minor Changes

- 8deda2d: Wardley canvas keyboard chords: press `w`, then `c` (component), `l` (link
  tool), `a` (evolution arrow), `i` (inertia), `p` (pipeline), `m` (method) or
  `b` (classic background). Edgeless-only, disabled with the `wardley` block
  flag, host-rebindable via the shortcut manifest (`getShortcutManifest` now
  lists the `wardley` group). The wardley menu actions were extracted into
  standalone functions shared by the toolbar and the shortcuts.

### Patch Changes

- Updated dependencies [9d0fe0c]
- Updated dependencies [4aeb85e]
- Updated dependencies [ecba791]
- Updated dependencies [ecba791]
- Updated dependencies [8de86f4]
- Updated dependencies [d295c58]
- Updated dependencies [8deda2d]
  - @labre/std@0.30.0
  - @labre/affine-block-frame@0.30.0
  - @labre/affine-gfx-ddd-shared@0.30.0
  - @labre/affine-gfx-ddd-context-map@0.30.0
  - @labre/affine-gfx-cynefin-estuarine@0.30.0
  - @labre/affine-gfx-bpmn@0.30.0
  - @labre/affine-gfx-wardley@0.30.0
  - @labre/affine-model@0.30.0
  - @labre/affine-gfx-shape@0.30.0
  - @labre/affine-block-root@0.30.0
  - @labre/affine-block-attachment@0.30.0
  - @labre/affine-block-bookmark@0.30.0
  - @labre/affine-block-callout@0.30.0
  - @labre/affine-block-code@0.30.0
  - @labre/affine-block-data-view@0.30.0
  - @labre/affine-block-database@0.30.0
  - @labre/affine-block-divider@0.30.0
  - @labre/affine-block-edgeless-text@0.30.0
  - @labre/affine-block-embed@0.30.0
  - @labre/affine-block-embed-doc@0.30.0
  - @labre/affine-block-image@0.30.0
  - @labre/affine-block-latex@0.30.0
  - @labre/affine-block-list@0.30.0
  - @labre/affine-block-note@0.30.0
  - @labre/affine-block-paragraph@0.30.0
  - @labre/affine-block-surface@0.30.0
  - @labre/affine-block-surface-ref@0.30.0
  - @labre/affine-block-table@0.30.0
  - @labre/affine-components@0.30.0
  - @labre/data-view@0.30.0
  - @labre/affine-foundation@0.30.0
  - @labre/affine-fragment-adapter-panel@0.30.0
  - @labre/affine-fragment-doc-title@0.30.0
  - @labre/affine-fragment-frame-panel@0.30.0
  - @labre/affine-fragment-outline@0.30.0
  - @labre/affine-gfx-brush@0.30.0
  - @labre/affine-gfx-connector@0.30.0
  - @labre/affine-gfx-ddd-aggregate@0.30.0
  - @labre/affine-gfx-ddd-core-domain@0.30.0
  - @labre/affine-gfx-ddd-event-storming@0.30.0
  - @labre/affine-gfx-edgy@0.30.0
  - @labre/affine-gfx-group@0.30.0
  - @labre/affine-gfx-link@0.30.0
  - @labre/affine-gfx-mindmap@0.30.0
  - @labre/affine-gfx-note@0.30.0
  - @labre/affine-gfx-pointer@0.30.0
  - @labre/affine-gfx-template@0.30.0
  - @labre/affine-gfx-text@0.30.0
  - @labre/affine-gfx-turbo-renderer@0.30.0
  - @labre/affine-inline-comment@0.30.0
  - @labre/affine-inline-footnote@0.30.0
  - @labre/affine-inline-latex@0.30.0
  - @labre/affine-inline-link@0.30.0
  - @labre/affine-inline-mention@0.30.0
  - @labre/affine-inline-preset@0.30.0
  - @labre/affine-inline-reference@0.30.0
  - @labre/affine-rich-text@0.30.0
  - @labre/affine-shared@0.30.0
  - @labre/affine-widget-drag-handle@0.30.0
  - @labre/affine-widget-edgeless-auto-connect@0.30.0
  - @labre/affine-widget-edgeless-dragging-area@0.30.0
  - @labre/affine-widget-edgeless-selected-rect@0.30.0
  - @labre/affine-widget-edgeless-toolbar@0.30.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.30.0
  - @labre/affine-widget-frame-title@0.30.0
  - @labre/affine-widget-keyboard-toolbar@0.30.0
  - @labre/affine-widget-linked-doc@0.30.0
  - @labre/affine-widget-note-slicer@0.30.0
  - @labre/affine-widget-page-dragging-area@0.30.0
  - @labre/affine-widget-remote-selection@0.30.0
  - @labre/affine-widget-scroll-anchoring@0.30.0
  - @labre/affine-widget-slash-menu@0.30.0
  - @labre/affine-widget-toolbar@0.30.0
  - @labre/affine-widget-viewport-overlay@0.30.0
  - @labre/affine-ext-loader@0.30.0
  - @labre/global@0.30.0
  - @labre/store@0.30.0
  - @labre/sync@0.30.0

## 0.29.1

### Patch Changes

- Re-publish so the host seams shipped in #30 and #37 are reachable from the
  published bundle via `@formicoidea/labre-core/shared/services`:

  - `KeymapOverrideExtension`, `ShortcutConflictReporterExtension`, `canonicalCombo`
    and the `ShortcutOverrides` / `ShortcutManifestEntry` / `ShortcutConflict` types (#30)
  - `LinkedDocContentResolverExtension`, `LinkedDocContentResolverIdentifier`
    and the `LinkedDocContentResolver` type (#37)

  The re-exports already exist in source (`shared/services` barrel); they only
  predated the `0.29.0` npm tarball, so the host could not import them. No code
  change — a fresh release exposes them. Closes #43.

  - @labre/affine-block-attachment@0.29.1
  - @labre/affine-block-bookmark@0.29.1
  - @labre/affine-block-callout@0.29.1
  - @labre/affine-block-code@0.29.1
  - @labre/affine-block-data-view@0.29.1
  - @labre/affine-block-database@0.29.1
  - @labre/affine-block-divider@0.29.1
  - @labre/affine-block-edgeless-text@0.29.1
  - @labre/affine-block-embed@0.29.1
  - @labre/affine-block-embed-doc@0.29.1
  - @labre/affine-block-frame@0.29.1
  - @labre/affine-block-image@0.29.1
  - @labre/affine-block-latex@0.29.1
  - @labre/affine-block-list@0.29.1
  - @labre/affine-block-note@0.29.1
  - @labre/affine-block-paragraph@0.29.1
  - @labre/affine-block-root@0.29.1
  - @labre/affine-block-surface@0.29.1
  - @labre/affine-block-surface-ref@0.29.1
  - @labre/affine-block-table@0.29.1
  - @labre/affine-components@0.29.1
  - @labre/data-view@0.29.1
  - @labre/affine-ext-loader@0.29.1
  - @labre/affine-foundation@0.29.1
  - @labre/affine-fragment-adapter-panel@0.29.1
  - @labre/affine-fragment-doc-title@0.29.1
  - @labre/affine-fragment-frame-panel@0.29.1
  - @labre/affine-fragment-outline@0.29.1
  - @labre/affine-gfx-bpmn@0.29.1
  - @labre/affine-gfx-brush@0.29.1
  - @labre/affine-gfx-connector@0.29.1
  - @labre/affine-gfx-cynefin-estuarine@0.29.1
  - @labre/affine-gfx-ddd-aggregate@0.29.1
  - @labre/affine-gfx-ddd-context-map@0.29.1
  - @labre/affine-gfx-ddd-core-domain@0.29.1
  - @labre/affine-gfx-ddd-event-storming@0.29.1
  - @labre/affine-gfx-ddd-shared@0.29.1
  - @labre/affine-gfx-edgy@0.29.1
  - @labre/affine-gfx-group@0.29.1
  - @labre/affine-gfx-link@0.29.1
  - @labre/affine-gfx-mindmap@0.29.1
  - @labre/affine-gfx-note@0.29.1
  - @labre/affine-gfx-pointer@0.29.1
  - @labre/affine-gfx-shape@0.29.1
  - @labre/affine-gfx-template@0.29.1
  - @labre/affine-gfx-text@0.29.1
  - @labre/affine-gfx-turbo-renderer@0.29.1
  - @labre/affine-gfx-wardley@0.29.1
  - @labre/affine-inline-comment@0.29.1
  - @labre/affine-inline-footnote@0.29.1
  - @labre/affine-inline-latex@0.29.1
  - @labre/affine-inline-link@0.29.1
  - @labre/affine-inline-mention@0.29.1
  - @labre/affine-inline-preset@0.29.1
  - @labre/affine-inline-reference@0.29.1
  - @labre/affine-model@0.29.1
  - @labre/affine-rich-text@0.29.1
  - @labre/affine-shared@0.29.1
  - @labre/affine-widget-drag-handle@0.29.1
  - @labre/affine-widget-edgeless-auto-connect@0.29.1
  - @labre/affine-widget-edgeless-dragging-area@0.29.1
  - @labre/affine-widget-edgeless-selected-rect@0.29.1
  - @labre/affine-widget-edgeless-toolbar@0.29.1
  - @labre/affine-widget-edgeless-zoom-toolbar@0.29.1
  - @labre/affine-widget-frame-title@0.29.1
  - @labre/affine-widget-keyboard-toolbar@0.29.1
  - @labre/affine-widget-linked-doc@0.29.1
  - @labre/affine-widget-note-slicer@0.29.1
  - @labre/affine-widget-page-dragging-area@0.29.1
  - @labre/affine-widget-remote-selection@0.29.1
  - @labre/affine-widget-scroll-anchoring@0.29.1
  - @labre/affine-widget-slash-menu@0.29.1
  - @labre/affine-widget-toolbar@0.29.1
  - @labre/affine-widget-viewport-overlay@0.29.1
  - @labre/global@0.29.1
  - @labre/std@0.29.1
  - @labre/store@0.29.1
  - @labre/sync@0.29.1

## 0.29.0

### Minor Changes

- 054423b: Replace the edgeless "Others" senior toolbar button (and its submenu) with two
  standalone senior buttons placed next to pen/eraser: **Text** (insert an
  editable text element) and **Add file** (open the file picker and insert the
  image/attachment). Each is a single tap and is individually flag-gated
  (`edgeless-text`, `edgeless-media`, replacing the old `other` flag). The actions
  reuse the former submenu's `textRender` / `mediaRender`, so text/file insertion
  is unchanged.
- 7aab287: Add `getShortcutManifest(flags)` (#30, phase 2): the enumerable, framework-aware
  shortcut manifest for a host "Shortcuts" settings panel. It returns the core
  shortcuts plus the shortcuts contributed by the currently-enabled frameworks
  (flag-gated like `getInternalViewExtensions`), as metadata-only entries (no
  runtime handler). Enumerable without an editor instance. Exposed at
  `@labre/affine/shortcuts`. The per-framework contribution seam is ready
  (`coreShortcuts` is now exported from the root block); no framework ships
  shortcuts yet, so the manifest currently returns core only.

### Patch Changes

- Updated dependencies [cbdd8c6]
- Updated dependencies [ad7a655]
- Updated dependencies [7375b9a]
- Updated dependencies [3a3c99b]
- Updated dependencies [43462b5]
- Updated dependencies [054423b]
- Updated dependencies [ab409c5]
- Updated dependencies [40db887]
- Updated dependencies [7aab287]
- Updated dependencies [9330750]
  - @labre/affine-gfx-ddd-core-domain@0.29.0
  - @labre/affine-gfx-link@0.29.0
  - @labre/affine-shared@0.29.0
  - @labre/affine-block-embed-doc@0.29.0
  - @labre/affine-gfx-mindmap@0.29.0
  - @labre/affine-block-root@0.29.0
  - @labre/std@0.29.0
  - @labre/affine-block-attachment@0.29.0
  - @labre/affine-block-bookmark@0.29.0
  - @labre/affine-block-callout@0.29.0
  - @labre/affine-block-code@0.29.0
  - @labre/affine-block-data-view@0.29.0
  - @labre/affine-block-database@0.29.0
  - @labre/affine-block-divider@0.29.0
  - @labre/affine-block-edgeless-text@0.29.0
  - @labre/affine-block-embed@0.29.0
  - @labre/affine-block-frame@0.29.0
  - @labre/affine-block-image@0.29.0
  - @labre/affine-block-latex@0.29.0
  - @labre/affine-block-list@0.29.0
  - @labre/affine-block-note@0.29.0
  - @labre/affine-block-paragraph@0.29.0
  - @labre/affine-block-surface@0.29.0
  - @labre/affine-block-surface-ref@0.29.0
  - @labre/affine-block-table@0.29.0
  - @labre/affine-components@0.29.0
  - @labre/data-view@0.29.0
  - @labre/affine-foundation@0.29.0
  - @labre/affine-fragment-adapter-panel@0.29.0
  - @labre/affine-fragment-doc-title@0.29.0
  - @labre/affine-fragment-frame-panel@0.29.0
  - @labre/affine-fragment-outline@0.29.0
  - @labre/affine-gfx-bpmn@0.29.0
  - @labre/affine-gfx-brush@0.29.0
  - @labre/affine-gfx-connector@0.29.0
  - @labre/affine-gfx-cynefin-estuarine@0.29.0
  - @labre/affine-gfx-ddd-aggregate@0.29.0
  - @labre/affine-gfx-ddd-context-map@0.29.0
  - @labre/affine-gfx-ddd-event-storming@0.29.0
  - @labre/affine-gfx-ddd-shared@0.29.0
  - @labre/affine-gfx-edgy@0.29.0
  - @labre/affine-gfx-group@0.29.0
  - @labre/affine-gfx-note@0.29.0
  - @labre/affine-gfx-pointer@0.29.0
  - @labre/affine-gfx-shape@0.29.0
  - @labre/affine-gfx-template@0.29.0
  - @labre/affine-gfx-text@0.29.0
  - @labre/affine-gfx-wardley@0.29.0
  - @labre/affine-inline-comment@0.29.0
  - @labre/affine-inline-footnote@0.29.0
  - @labre/affine-inline-latex@0.29.0
  - @labre/affine-inline-link@0.29.0
  - @labre/affine-inline-mention@0.29.0
  - @labre/affine-inline-preset@0.29.0
  - @labre/affine-inline-reference@0.29.0
  - @labre/affine-rich-text@0.29.0
  - @labre/affine-widget-drag-handle@0.29.0
  - @labre/affine-widget-edgeless-auto-connect@0.29.0
  - @labre/affine-widget-edgeless-dragging-area@0.29.0
  - @labre/affine-widget-edgeless-selected-rect@0.29.0
  - @labre/affine-widget-edgeless-toolbar@0.29.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.29.0
  - @labre/affine-widget-frame-title@0.29.0
  - @labre/affine-widget-keyboard-toolbar@0.29.0
  - @labre/affine-widget-linked-doc@0.29.0
  - @labre/affine-widget-note-slicer@0.29.0
  - @labre/affine-widget-page-dragging-area@0.29.0
  - @labre/affine-widget-remote-selection@0.29.0
  - @labre/affine-widget-scroll-anchoring@0.29.0
  - @labre/affine-widget-slash-menu@0.29.0
  - @labre/affine-widget-toolbar@0.29.0
  - @labre/affine-widget-viewport-overlay@0.29.0
  - @labre/affine-gfx-turbo-renderer@0.29.0
  - @labre/affine-model@0.29.0
  - @labre/affine-ext-loader@0.29.0
  - @labre/global@0.29.0
  - @labre/store@0.29.0
  - @labre/sync@0.29.0

## 0.28.0

### Patch Changes

- Updated dependencies [1cd6c92]
- Updated dependencies [65cc055]
  - @labre/affine-block-database@0.28.0
  - @labre/data-view@0.28.0
  - @labre/std@0.28.0
  - @labre/affine-block-data-view@0.28.0
  - @labre/affine-block-root@0.28.0
  - @labre/affine-widget-keyboard-toolbar@0.28.0
  - @labre/affine-widget-toolbar@0.28.0
  - @labre/affine-block-table@0.28.0
  - @labre/affine-foundation@0.28.0
  - @labre/affine-block-attachment@0.28.0
  - @labre/affine-block-bookmark@0.28.0
  - @labre/affine-block-callout@0.28.0
  - @labre/affine-block-code@0.28.0
  - @labre/affine-block-divider@0.28.0
  - @labre/affine-block-edgeless-text@0.28.0
  - @labre/affine-block-embed@0.28.0
  - @labre/affine-block-embed-doc@0.28.0
  - @labre/affine-block-frame@0.28.0
  - @labre/affine-block-image@0.28.0
  - @labre/affine-block-latex@0.28.0
  - @labre/affine-block-list@0.28.0
  - @labre/affine-block-note@0.28.0
  - @labre/affine-block-paragraph@0.28.0
  - @labre/affine-block-surface@0.28.0
  - @labre/affine-block-surface-ref@0.28.0
  - @labre/affine-components@0.28.0
  - @labre/affine-fragment-adapter-panel@0.28.0
  - @labre/affine-fragment-doc-title@0.28.0
  - @labre/affine-fragment-frame-panel@0.28.0
  - @labre/affine-fragment-outline@0.28.0
  - @labre/affine-gfx-bpmn@0.28.0
  - @labre/affine-gfx-brush@0.28.0
  - @labre/affine-gfx-connector@0.28.0
  - @labre/affine-gfx-cynefin-estuarine@0.28.0
  - @labre/affine-gfx-ddd-aggregate@0.28.0
  - @labre/affine-gfx-ddd-context-map@0.28.0
  - @labre/affine-gfx-ddd-core-domain@0.28.0
  - @labre/affine-gfx-ddd-event-storming@0.28.0
  - @labre/affine-gfx-ddd-shared@0.28.0
  - @labre/affine-gfx-edgy@0.28.0
  - @labre/affine-gfx-group@0.28.0
  - @labre/affine-gfx-link@0.28.0
  - @labre/affine-gfx-mindmap@0.28.0
  - @labre/affine-gfx-note@0.28.0
  - @labre/affine-gfx-pointer@0.28.0
  - @labre/affine-gfx-shape@0.28.0
  - @labre/affine-gfx-template@0.28.0
  - @labre/affine-gfx-text@0.28.0
  - @labre/affine-gfx-turbo-renderer@0.28.0
  - @labre/affine-gfx-wardley@0.28.0
  - @labre/affine-inline-comment@0.28.0
  - @labre/affine-inline-footnote@0.28.0
  - @labre/affine-inline-latex@0.28.0
  - @labre/affine-inline-link@0.28.0
  - @labre/affine-inline-mention@0.28.0
  - @labre/affine-inline-preset@0.28.0
  - @labre/affine-inline-reference@0.28.0
  - @labre/affine-model@0.28.0
  - @labre/affine-rich-text@0.28.0
  - @labre/affine-shared@0.28.0
  - @labre/affine-widget-drag-handle@0.28.0
  - @labre/affine-widget-edgeless-auto-connect@0.28.0
  - @labre/affine-widget-edgeless-dragging-area@0.28.0
  - @labre/affine-widget-edgeless-selected-rect@0.28.0
  - @labre/affine-widget-edgeless-toolbar@0.28.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.28.0
  - @labre/affine-widget-frame-title@0.28.0
  - @labre/affine-widget-linked-doc@0.28.0
  - @labre/affine-widget-note-slicer@0.28.0
  - @labre/affine-widget-page-dragging-area@0.28.0
  - @labre/affine-widget-remote-selection@0.28.0
  - @labre/affine-widget-scroll-anchoring@0.28.0
  - @labre/affine-widget-slash-menu@0.28.0
  - @labre/affine-widget-viewport-overlay@0.28.0
  - @labre/affine-ext-loader@0.28.0
  - @labre/global@0.28.0
  - @labre/store@0.28.0
  - @labre/sync@0.28.0

## 0.27.0

### Patch Changes

- Updated dependencies [14ef3e7]
- Updated dependencies [91f6397]
- Updated dependencies [91f6397]
  - @labre/affine-block-database@0.27.0
  - @labre/affine-block-root@0.27.0
  - @labre/affine-widget-edgeless-selected-rect@0.27.0
  - @labre/std@0.27.0
  - @labre/affine-block-data-view@0.27.0
  - @labre/affine-widget-keyboard-toolbar@0.27.0
  - @labre/affine-widget-toolbar@0.27.0
  - @labre/affine-widget-note-slicer@0.27.0
  - @labre/affine-block-attachment@0.27.0
  - @labre/affine-block-bookmark@0.27.0
  - @labre/affine-block-callout@0.27.0
  - @labre/affine-block-code@0.27.0
  - @labre/affine-block-divider@0.27.0
  - @labre/affine-block-edgeless-text@0.27.0
  - @labre/affine-block-embed@0.27.0
  - @labre/affine-block-embed-doc@0.27.0
  - @labre/affine-block-frame@0.27.0
  - @labre/affine-block-image@0.27.0
  - @labre/affine-block-latex@0.27.0
  - @labre/affine-block-list@0.27.0
  - @labre/affine-block-note@0.27.0
  - @labre/affine-block-paragraph@0.27.0
  - @labre/affine-block-surface@0.27.0
  - @labre/affine-block-surface-ref@0.27.0
  - @labre/affine-block-table@0.27.0
  - @labre/affine-components@0.27.0
  - @labre/data-view@0.27.0
  - @labre/affine-foundation@0.27.0
  - @labre/affine-fragment-adapter-panel@0.27.0
  - @labre/affine-fragment-doc-title@0.27.0
  - @labre/affine-fragment-frame-panel@0.27.0
  - @labre/affine-fragment-outline@0.27.0
  - @labre/affine-gfx-bpmn@0.27.0
  - @labre/affine-gfx-brush@0.27.0
  - @labre/affine-gfx-connector@0.27.0
  - @labre/affine-gfx-cynefin-estuarine@0.27.0
  - @labre/affine-gfx-ddd-aggregate@0.27.0
  - @labre/affine-gfx-ddd-context-map@0.27.0
  - @labre/affine-gfx-ddd-core-domain@0.27.0
  - @labre/affine-gfx-ddd-event-storming@0.27.0
  - @labre/affine-gfx-ddd-shared@0.27.0
  - @labre/affine-gfx-edgy@0.27.0
  - @labre/affine-gfx-group@0.27.0
  - @labre/affine-gfx-link@0.27.0
  - @labre/affine-gfx-mindmap@0.27.0
  - @labre/affine-gfx-note@0.27.0
  - @labre/affine-gfx-pointer@0.27.0
  - @labre/affine-gfx-shape@0.27.0
  - @labre/affine-gfx-template@0.27.0
  - @labre/affine-gfx-text@0.27.0
  - @labre/affine-gfx-turbo-renderer@0.27.0
  - @labre/affine-gfx-wardley@0.27.0
  - @labre/affine-inline-comment@0.27.0
  - @labre/affine-inline-footnote@0.27.0
  - @labre/affine-inline-latex@0.27.0
  - @labre/affine-inline-link@0.27.0
  - @labre/affine-inline-mention@0.27.0
  - @labre/affine-inline-preset@0.27.0
  - @labre/affine-inline-reference@0.27.0
  - @labre/affine-model@0.27.0
  - @labre/affine-rich-text@0.27.0
  - @labre/affine-shared@0.27.0
  - @labre/affine-widget-drag-handle@0.27.0
  - @labre/affine-widget-edgeless-auto-connect@0.27.0
  - @labre/affine-widget-edgeless-dragging-area@0.27.0
  - @labre/affine-widget-edgeless-toolbar@0.27.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.27.0
  - @labre/affine-widget-frame-title@0.27.0
  - @labre/affine-widget-linked-doc@0.27.0
  - @labre/affine-widget-page-dragging-area@0.27.0
  - @labre/affine-widget-remote-selection@0.27.0
  - @labre/affine-widget-scroll-anchoring@0.27.0
  - @labre/affine-widget-slash-menu@0.27.0
  - @labre/affine-widget-viewport-overlay@0.27.0
  - @labre/affine-ext-loader@0.27.0
  - @labre/global@0.27.0
  - @labre/store@0.27.0
  - @labre/sync@0.27.0

## 0.26.0

### Minor Changes

- 66cd7e6: feat(blocks): ship each DDD senior button as its own package + bundle

  DDD was a single package holding three senior buttons (Event Storming, Core
  Domain Chart, Context Map), so the release bundler vendored it into
  `labre-core` instead of emitting framework bundles. It is now split per the
  "one senior button = one package" rule:

  - `@labre/affine-gfx-ddd-shared` → published as `@formicoidea/labre-ddd-shared`
    (shared base: consts/prefabs/menu-base/icons/template builders).
  - `@labre/affine-gfx-ddd-event-storming`, `-core-domain`, `-context-map`,
    `-aggregate` → published as `@formicoidea/labre-framework-ddd-*`, each
    depending on `labre-core` + `labre-ddd-shared`.

  `scripts/build-bundles.mjs` is now data-driven (adding a senior-button package
  is one `FRAMEWORKS` entry, with multi-extension/flag support), and
  `compile-/publish-bundles.mjs` resolve and order bundle→bundle dependencies
  (core → shared → frameworks). DDD no longer ships inside `labre-core` —
  consumers import it from the dedicated framework packages.

### Patch Changes

- Updated dependencies [8960a6c]
- Updated dependencies [6795191]
  - @labre/affine-block-database@0.26.0
  - @labre/affine-model@0.26.0
  - @labre/affine-components@0.26.0
  - @labre/affine-widget-toolbar@0.26.0
  - @labre/affine-gfx-wardley@0.26.0
  - @labre/affine-gfx-bpmn@0.26.0
  - @labre/affine-gfx-cynefin-estuarine@0.26.0
  - @labre/affine-gfx-edgy@0.26.0
  - @labre/affine-gfx-mindmap@0.26.0
  - @labre/affine-gfx-ddd-shared@0.26.0
  - @labre/affine-block-data-view@0.26.0
  - @labre/affine-block-root@0.26.0
  - @labre/affine-widget-keyboard-toolbar@0.26.0
  - @labre/affine-block-attachment@0.26.0
  - @labre/affine-block-bookmark@0.26.0
  - @labre/affine-block-callout@0.26.0
  - @labre/affine-block-code@0.26.0
  - @labre/affine-block-divider@0.26.0
  - @labre/affine-block-edgeless-text@0.26.0
  - @labre/affine-block-embed@0.26.0
  - @labre/affine-block-embed-doc@0.26.0
  - @labre/affine-block-frame@0.26.0
  - @labre/affine-block-image@0.26.0
  - @labre/affine-block-latex@0.26.0
  - @labre/affine-block-list@0.26.0
  - @labre/affine-block-note@0.26.0
  - @labre/affine-block-paragraph@0.26.0
  - @labre/affine-block-surface@0.26.0
  - @labre/affine-block-surface-ref@0.26.0
  - @labre/affine-block-table@0.26.0
  - @labre/affine-fragment-adapter-panel@0.26.0
  - @labre/affine-fragment-doc-title@0.26.0
  - @labre/affine-fragment-frame-panel@0.26.0
  - @labre/affine-fragment-outline@0.26.0
  - @labre/affine-gfx-brush@0.26.0
  - @labre/affine-gfx-connector@0.26.0
  - @labre/affine-gfx-ddd-aggregate@0.26.0
  - @labre/affine-gfx-ddd-context-map@0.26.0
  - @labre/affine-gfx-ddd-core-domain@0.26.0
  - @labre/affine-gfx-ddd-event-storming@0.26.0
  - @labre/affine-gfx-group@0.26.0
  - @labre/affine-gfx-link@0.26.0
  - @labre/affine-gfx-note@0.26.0
  - @labre/affine-gfx-pointer@0.26.0
  - @labre/affine-gfx-shape@0.26.0
  - @labre/affine-gfx-template@0.26.0
  - @labre/affine-gfx-text@0.26.0
  - @labre/affine-inline-comment@0.26.0
  - @labre/affine-inline-footnote@0.26.0
  - @labre/affine-inline-latex@0.26.0
  - @labre/affine-inline-link@0.26.0
  - @labre/affine-inline-mention@0.26.0
  - @labre/affine-inline-preset@0.26.0
  - @labre/affine-inline-reference@0.26.0
  - @labre/affine-rich-text@0.26.0
  - @labre/affine-shared@0.26.0
  - @labre/affine-widget-drag-handle@0.26.0
  - @labre/affine-widget-edgeless-auto-connect@0.26.0
  - @labre/affine-widget-edgeless-dragging-area@0.26.0
  - @labre/affine-widget-edgeless-selected-rect@0.26.0
  - @labre/affine-widget-edgeless-toolbar@0.26.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.26.0
  - @labre/affine-widget-frame-title@0.26.0
  - @labre/affine-widget-linked-doc@0.26.0
  - @labre/affine-widget-note-slicer@0.26.0
  - @labre/affine-widget-page-dragging-area@0.26.0
  - @labre/affine-widget-remote-selection@0.26.0
  - @labre/affine-widget-scroll-anchoring@0.26.0
  - @labre/affine-widget-viewport-overlay@0.26.0
  - @labre/data-view@0.26.0
  - @labre/affine-foundation@0.26.0
  - @labre/affine-widget-slash-menu@0.26.0
  - @labre/affine-ext-loader@0.26.0
  - @labre/affine-gfx-turbo-renderer@0.26.0
  - @labre/global@0.26.0
  - @labre/std@0.26.0
  - @labre/store@0.26.0
  - @labre/sync@0.26.0

## 0.25.0

### Minor Changes

- 66cd7e6: feat(blocks): ship each DDD senior button as its own package + bundle

  DDD was a single package holding three senior buttons (Event Storming, Core
  Domain Chart, Context Map), so the release bundler vendored it into
  `labre-core` instead of emitting framework bundles. It is now split per the
  "one senior button = one package" rule:

  - `@labre/affine-gfx-ddd-shared` → published as `@formicoidea/labre-ddd-shared`
    (shared base: consts/prefabs/menu-base/icons/template builders).
  - `@labre/affine-gfx-ddd-event-storming`, `-core-domain`, `-context-map`,
    `-aggregate` → published as `@formicoidea/labre-framework-ddd-*`, each
    depending on `labre-core` + `labre-ddd-shared`.

  `scripts/build-bundles.mjs` is now data-driven (adding a senior-button package
  is one `FRAMEWORKS` entry, with multi-extension/flag support), and
  `compile-/publish-bundles.mjs` resolve and order bundle→bundle dependencies
  (core → shared → frameworks). DDD no longer ships inside `labre-core` —
  consumers import it from the dedicated framework packages.

### Patch Changes

- Updated dependencies [8960a6c]
- Updated dependencies [6795191]
  - @labre/affine-block-database@0.25.0
  - @labre/affine-model@0.25.0
  - @labre/affine-components@0.25.0
  - @labre/affine-widget-toolbar@0.25.0
  - @labre/affine-gfx-wardley@0.25.0
  - @labre/affine-gfx-bpmn@0.25.0
  - @labre/affine-gfx-cynefin-estuarine@0.25.0
  - @labre/affine-gfx-edgy@0.25.0
  - @labre/affine-gfx-mindmap@0.25.0
  - @labre/affine-gfx-ddd-shared@0.25.0
  - @labre/affine-block-data-view@0.25.0
  - @labre/affine-block-root@0.25.0
  - @labre/affine-widget-keyboard-toolbar@0.25.0
  - @labre/affine-block-attachment@0.25.0
  - @labre/affine-block-bookmark@0.25.0
  - @labre/affine-block-callout@0.25.0
  - @labre/affine-block-code@0.25.0
  - @labre/affine-block-divider@0.25.0
  - @labre/affine-block-edgeless-text@0.25.0
  - @labre/affine-block-embed@0.25.0
  - @labre/affine-block-embed-doc@0.25.0
  - @labre/affine-block-frame@0.25.0
  - @labre/affine-block-image@0.25.0
  - @labre/affine-block-latex@0.25.0
  - @labre/affine-block-list@0.25.0
  - @labre/affine-block-note@0.25.0
  - @labre/affine-block-paragraph@0.25.0
  - @labre/affine-block-surface@0.25.0
  - @labre/affine-block-surface-ref@0.25.0
  - @labre/affine-block-table@0.25.0
  - @labre/affine-fragment-adapter-panel@0.25.0
  - @labre/affine-fragment-doc-title@0.25.0
  - @labre/affine-fragment-frame-panel@0.25.0
  - @labre/affine-fragment-outline@0.25.0
  - @labre/affine-gfx-brush@0.25.0
  - @labre/affine-gfx-connector@0.25.0
  - @labre/affine-gfx-ddd-aggregate@0.25.0
  - @labre/affine-gfx-ddd-context-map@0.25.0
  - @labre/affine-gfx-ddd-core-domain@0.25.0
  - @labre/affine-gfx-ddd-event-storming@0.25.0
  - @labre/affine-gfx-group@0.25.0
  - @labre/affine-gfx-link@0.25.0
  - @labre/affine-gfx-note@0.25.0
  - @labre/affine-gfx-pointer@0.25.0
  - @labre/affine-gfx-shape@0.25.0
  - @labre/affine-gfx-template@0.25.0
  - @labre/affine-gfx-text@0.25.0
  - @labre/affine-inline-comment@0.25.0
  - @labre/affine-inline-footnote@0.25.0
  - @labre/affine-inline-latex@0.25.0
  - @labre/affine-inline-link@0.25.0
  - @labre/affine-inline-mention@0.25.0
  - @labre/affine-inline-preset@0.25.0
  - @labre/affine-inline-reference@0.25.0
  - @labre/affine-rich-text@0.25.0
  - @labre/affine-shared@0.25.0
  - @labre/affine-widget-drag-handle@0.25.0
  - @labre/affine-widget-edgeless-auto-connect@0.25.0
  - @labre/affine-widget-edgeless-dragging-area@0.25.0
  - @labre/affine-widget-edgeless-selected-rect@0.25.0
  - @labre/affine-widget-edgeless-toolbar@0.25.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.25.0
  - @labre/affine-widget-frame-title@0.25.0
  - @labre/affine-widget-linked-doc@0.25.0
  - @labre/affine-widget-note-slicer@0.25.0
  - @labre/affine-widget-page-dragging-area@0.25.0
  - @labre/affine-widget-remote-selection@0.25.0
  - @labre/affine-widget-scroll-anchoring@0.25.0
  - @labre/affine-widget-viewport-overlay@0.25.0
  - @labre/data-view@0.25.0
  - @labre/affine-foundation@0.25.0
  - @labre/affine-widget-slash-menu@0.25.0
  - @labre/affine-ext-loader@0.25.0
  - @labre/affine-gfx-turbo-renderer@0.25.0
  - @labre/global@0.25.0
  - @labre/std@0.25.0
  - @labre/store@0.25.0
  - @labre/sync@0.25.0

## 0.24.0

### Minor Changes

- bc31490: feat(edgeless): add Domain-Driven Design framework tools

  Three independently flag-gated edgeless senior buttons — Event Storming
  (Brandolini colour-coded stickies), Core Domain Chart (a new drawn background
  element + sub-domain dots, movement arrows and a Notation legend) and Context
  Map (bounded-context bubbles + the nine relationship patterns) — plus
  dedicated Templates-panel sections: one per senior button (Event Storming,
  Core Domain Chart, Context Map) and a standalone Aggregate Design Canvas.

  All three sub-menus compose the same shared prefab builders (sticky, dot,
  bubble, connector, group) over native shape/connector/text/group elements, so
  only the Core Domain Chart background adds a new element model. Flags:
  `ddd-event-storming`, `ddd-core-domain`, `ddd-context-map`, `ddd-templates`.

  A senior-button flag gates only its toolbar button: Core Domain Chart
  rendering (element view, painter, interaction and contextual toolbar) is
  always registered, so disabling `ddd-core-domain` no longer un-paints existing
  charts, and Templates-panel insertion still renders them.

- bc31490: feat(edgeless): split the "Others" toolbox into a dedicated Mind Map button

  The combined senior button now splits in two:

  - **Mind Map** — a dedicated senior button (the mindmap glyph, the `m` shortcut,
    the style picker + import), flag-gated by `mindmap`.
  - **Others** — keeps free-text and add-file, flag-gated by a new `other` flag
    (it no longer rides the `mindmap` flag), same basket icon minus the mindmap.

  Both buttons share one parameterized component/menu (`variant`). Mindmap
  rendering (element view, painter, interaction, contextual toolbars) is now
  always registered, independent of either flag — so disabling a button never
  un-paints existing mindmaps nor breaks Templates-panel insertion.

  A new **"Mind Map"** section in the Templates panel offers the 4 built-in styles
  as starter mindmaps. Inserting a mindmap template required teaching the
  template id-regeneration middleware (`replaceIdMiddleware`) to remap a mindmap's
  node-id references (`children` keys + `parent` back-refs), so inserted mindmaps
  rebuild correctly.

### Patch Changes

- Updated dependencies [bc31490]
- Updated dependencies [bc31490]
- Updated dependencies [bc31490]
  - @labre/affine-gfx-ddd@0.24.0
  - @labre/affine-gfx-mindmap@0.24.0
  - @labre/affine-gfx-template@0.24.0
  - @labre/affine-gfx-wardley@0.24.0
  - @labre/affine-block-root@0.24.0
  - @labre/affine-gfx-bpmn@0.24.0
  - @labre/affine-gfx-cynefin-estuarine@0.24.0
  - @labre/affine-gfx-edgy@0.24.0
  - @labre/affine-block-attachment@0.24.0
  - @labre/affine-block-bookmark@0.24.0
  - @labre/affine-block-callout@0.24.0
  - @labre/affine-block-code@0.24.0
  - @labre/affine-block-data-view@0.24.0
  - @labre/affine-block-database@0.24.0
  - @labre/affine-block-divider@0.24.0
  - @labre/affine-block-edgeless-text@0.24.0
  - @labre/affine-block-embed@0.24.0
  - @labre/affine-block-embed-doc@0.24.0
  - @labre/affine-block-frame@0.24.0
  - @labre/affine-block-image@0.24.0
  - @labre/affine-block-latex@0.24.0
  - @labre/affine-block-list@0.24.0
  - @labre/affine-block-note@0.24.0
  - @labre/affine-block-paragraph@0.24.0
  - @labre/affine-block-surface@0.24.0
  - @labre/affine-block-surface-ref@0.24.0
  - @labre/affine-block-table@0.24.0
  - @labre/affine-components@0.24.0
  - @labre/data-view@0.24.0
  - @labre/affine-ext-loader@0.24.0
  - @labre/affine-foundation@0.24.0
  - @labre/affine-fragment-adapter-panel@0.24.0
  - @labre/affine-fragment-doc-title@0.24.0
  - @labre/affine-fragment-frame-panel@0.24.0
  - @labre/affine-fragment-outline@0.24.0
  - @labre/affine-gfx-brush@0.24.0
  - @labre/affine-gfx-connector@0.24.0
  - @labre/affine-gfx-group@0.24.0
  - @labre/affine-gfx-link@0.24.0
  - @labre/affine-gfx-note@0.24.0
  - @labre/affine-gfx-pointer@0.24.0
  - @labre/affine-gfx-shape@0.24.0
  - @labre/affine-gfx-text@0.24.0
  - @labre/affine-gfx-turbo-renderer@0.24.0
  - @labre/affine-inline-comment@0.24.0
  - @labre/affine-inline-footnote@0.24.0
  - @labre/affine-inline-latex@0.24.0
  - @labre/affine-inline-link@0.24.0
  - @labre/affine-inline-mention@0.24.0
  - @labre/affine-inline-preset@0.24.0
  - @labre/affine-inline-reference@0.24.0
  - @labre/affine-model@0.24.0
  - @labre/affine-rich-text@0.24.0
  - @labre/affine-shared@0.24.0
  - @labre/affine-widget-drag-handle@0.24.0
  - @labre/affine-widget-edgeless-auto-connect@0.24.0
  - @labre/affine-widget-edgeless-dragging-area@0.24.0
  - @labre/affine-widget-edgeless-selected-rect@0.24.0
  - @labre/affine-widget-edgeless-toolbar@0.24.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.24.0
  - @labre/affine-widget-frame-title@0.24.0
  - @labre/affine-widget-keyboard-toolbar@0.24.0
  - @labre/affine-widget-linked-doc@0.24.0
  - @labre/affine-widget-note-slicer@0.24.0
  - @labre/affine-widget-page-dragging-area@0.24.0
  - @labre/affine-widget-remote-selection@0.24.0
  - @labre/affine-widget-scroll-anchoring@0.24.0
  - @labre/affine-widget-slash-menu@0.24.0
  - @labre/affine-widget-toolbar@0.24.0
  - @labre/affine-widget-viewport-overlay@0.24.0
  - @labre/global@0.24.0
  - @labre/std@0.24.0
  - @labre/store@0.24.0
  - @labre/sync@0.24.0

## 0.23.3

### Patch Changes

- Updated dependencies
  - @labre/affine-shared@0.23.3
  - @labre/affine-block-attachment@0.23.3
  - @labre/affine-block-bookmark@0.23.3
  - @labre/affine-block-callout@0.23.3
  - @labre/affine-block-code@0.23.3
  - @labre/affine-block-data-view@0.23.3
  - @labre/affine-block-database@0.23.3
  - @labre/affine-block-divider@0.23.3
  - @labre/affine-block-edgeless-text@0.23.3
  - @labre/affine-block-embed@0.23.3
  - @labre/affine-block-embed-doc@0.23.3
  - @labre/affine-block-frame@0.23.3
  - @labre/affine-block-image@0.23.3
  - @labre/affine-block-latex@0.23.3
  - @labre/affine-block-list@0.23.3
  - @labre/affine-block-note@0.23.3
  - @labre/affine-block-paragraph@0.23.3
  - @labre/affine-block-root@0.23.3
  - @labre/affine-block-surface@0.23.3
  - @labre/affine-block-surface-ref@0.23.3
  - @labre/affine-block-table@0.23.3
  - @labre/affine-components@0.23.3
  - @labre/data-view@0.23.3
  - @labre/affine-foundation@0.23.3
  - @labre/affine-fragment-adapter-panel@0.23.3
  - @labre/affine-fragment-doc-title@0.23.3
  - @labre/affine-fragment-frame-panel@0.23.3
  - @labre/affine-fragment-outline@0.23.3
  - @labre/affine-gfx-bpmn@0.23.3
  - @labre/affine-gfx-brush@0.23.3
  - @labre/affine-gfx-connector@0.23.3
  - @labre/affine-gfx-cynefin-estuarine@0.23.3
  - @labre/affine-gfx-edgy@0.23.3
  - @labre/affine-gfx-group@0.23.3
  - @labre/affine-gfx-link@0.23.3
  - @labre/affine-gfx-mindmap@0.23.3
  - @labre/affine-gfx-note@0.23.3
  - @labre/affine-gfx-pointer@0.23.3
  - @labre/affine-gfx-shape@0.23.3
  - @labre/affine-gfx-template@0.23.3
  - @labre/affine-gfx-text@0.23.3
  - @labre/affine-gfx-wardley@0.23.3
  - @labre/affine-inline-comment@0.23.3
  - @labre/affine-inline-footnote@0.23.3
  - @labre/affine-inline-latex@0.23.3
  - @labre/affine-inline-link@0.23.3
  - @labre/affine-inline-mention@0.23.3
  - @labre/affine-inline-preset@0.23.3
  - @labre/affine-inline-reference@0.23.3
  - @labre/affine-rich-text@0.23.3
  - @labre/affine-widget-drag-handle@0.23.3
  - @labre/affine-widget-edgeless-auto-connect@0.23.3
  - @labre/affine-widget-edgeless-dragging-area@0.23.3
  - @labre/affine-widget-edgeless-selected-rect@0.23.3
  - @labre/affine-widget-edgeless-toolbar@0.23.3
  - @labre/affine-widget-edgeless-zoom-toolbar@0.23.3
  - @labre/affine-widget-frame-title@0.23.3
  - @labre/affine-widget-keyboard-toolbar@0.23.3
  - @labre/affine-widget-linked-doc@0.23.3
  - @labre/affine-widget-note-slicer@0.23.3
  - @labre/affine-widget-page-dragging-area@0.23.3
  - @labre/affine-widget-remote-selection@0.23.3
  - @labre/affine-widget-scroll-anchoring@0.23.3
  - @labre/affine-widget-slash-menu@0.23.3
  - @labre/affine-widget-toolbar@0.23.3
  - @labre/affine-widget-viewport-overlay@0.23.3
  - @labre/affine-ext-loader@0.23.3
  - @labre/affine-gfx-turbo-renderer@0.23.3
  - @labre/affine-model@0.23.3
  - @labre/global@0.23.3
  - @labre/std@0.23.3
  - @labre/store@0.23.3
  - @labre/sync@0.23.3

## 0.23.2

### Patch Changes

- Updated dependencies [ee682da]
  - @labre/affine-shared@0.23.2
  - @labre/affine-block-attachment@0.23.2
  - @labre/affine-block-bookmark@0.23.2
  - @labre/affine-block-callout@0.23.2
  - @labre/affine-block-code@0.23.2
  - @labre/affine-block-data-view@0.23.2
  - @labre/affine-block-database@0.23.2
  - @labre/affine-block-divider@0.23.2
  - @labre/affine-block-edgeless-text@0.23.2
  - @labre/affine-block-embed@0.23.2
  - @labre/affine-block-embed-doc@0.23.2
  - @labre/affine-block-frame@0.23.2
  - @labre/affine-block-image@0.23.2
  - @labre/affine-block-latex@0.23.2
  - @labre/affine-block-list@0.23.2
  - @labre/affine-block-note@0.23.2
  - @labre/affine-block-paragraph@0.23.2
  - @labre/affine-block-root@0.23.2
  - @labre/affine-block-surface@0.23.2
  - @labre/affine-block-surface-ref@0.23.2
  - @labre/affine-block-table@0.23.2
  - @labre/affine-components@0.23.2
  - @labre/data-view@0.23.2
  - @labre/affine-foundation@0.23.2
  - @labre/affine-fragment-adapter-panel@0.23.2
  - @labre/affine-fragment-doc-title@0.23.2
  - @labre/affine-fragment-frame-panel@0.23.2
  - @labre/affine-fragment-outline@0.23.2
  - @labre/affine-gfx-bpmn@0.23.2
  - @labre/affine-gfx-brush@0.23.2
  - @labre/affine-gfx-connector@0.23.2
  - @labre/affine-gfx-cynefin-estuarine@0.23.2
  - @labre/affine-gfx-edgy@0.23.2
  - @labre/affine-gfx-group@0.23.2
  - @labre/affine-gfx-link@0.23.2
  - @labre/affine-gfx-mindmap@0.23.2
  - @labre/affine-gfx-note@0.23.2
  - @labre/affine-gfx-pointer@0.23.2
  - @labre/affine-gfx-shape@0.23.2
  - @labre/affine-gfx-template@0.23.2
  - @labre/affine-gfx-text@0.23.2
  - @labre/affine-gfx-wardley@0.23.2
  - @labre/affine-inline-comment@0.23.2
  - @labre/affine-inline-footnote@0.23.2
  - @labre/affine-inline-latex@0.23.2
  - @labre/affine-inline-link@0.23.2
  - @labre/affine-inline-mention@0.23.2
  - @labre/affine-inline-preset@0.23.2
  - @labre/affine-inline-reference@0.23.2
  - @labre/affine-rich-text@0.23.2
  - @labre/affine-widget-drag-handle@0.23.2
  - @labre/affine-widget-edgeless-auto-connect@0.23.2
  - @labre/affine-widget-edgeless-dragging-area@0.23.2
  - @labre/affine-widget-edgeless-selected-rect@0.23.2
  - @labre/affine-widget-edgeless-toolbar@0.23.2
  - @labre/affine-widget-edgeless-zoom-toolbar@0.23.2
  - @labre/affine-widget-frame-title@0.23.2
  - @labre/affine-widget-keyboard-toolbar@0.23.2
  - @labre/affine-widget-linked-doc@0.23.2
  - @labre/affine-widget-note-slicer@0.23.2
  - @labre/affine-widget-page-dragging-area@0.23.2
  - @labre/affine-widget-remote-selection@0.23.2
  - @labre/affine-widget-scroll-anchoring@0.23.2
  - @labre/affine-widget-slash-menu@0.23.2
  - @labre/affine-widget-toolbar@0.23.2
  - @labre/affine-widget-viewport-overlay@0.23.2
  - @labre/affine-ext-loader@0.23.2
  - @labre/affine-gfx-turbo-renderer@0.23.2
  - @labre/affine-model@0.23.2
  - @labre/global@0.23.2
  - @labre/std@0.23.2
  - @labre/store@0.23.2
  - @labre/sync@0.23.2

## 0.23.1

### Patch Changes

- Updated dependencies [1beb60e]
  - @labre/affine-shared@0.23.1
  - @labre/affine-block-attachment@0.23.1
  - @labre/affine-block-bookmark@0.23.1
  - @labre/affine-block-callout@0.23.1
  - @labre/affine-block-code@0.23.1
  - @labre/affine-block-data-view@0.23.1
  - @labre/affine-block-database@0.23.1
  - @labre/affine-block-divider@0.23.1
  - @labre/affine-block-edgeless-text@0.23.1
  - @labre/affine-block-embed@0.23.1
  - @labre/affine-block-embed-doc@0.23.1
  - @labre/affine-block-frame@0.23.1
  - @labre/affine-block-image@0.23.1
  - @labre/affine-block-latex@0.23.1
  - @labre/affine-block-list@0.23.1
  - @labre/affine-block-note@0.23.1
  - @labre/affine-block-paragraph@0.23.1
  - @labre/affine-block-root@0.23.1
  - @labre/affine-block-surface@0.23.1
  - @labre/affine-block-surface-ref@0.23.1
  - @labre/affine-block-table@0.23.1
  - @labre/affine-components@0.23.1
  - @labre/data-view@0.23.1
  - @labre/affine-foundation@0.23.1
  - @labre/affine-fragment-adapter-panel@0.23.1
  - @labre/affine-fragment-doc-title@0.23.1
  - @labre/affine-fragment-frame-panel@0.23.1
  - @labre/affine-fragment-outline@0.23.1
  - @labre/affine-gfx-bpmn@0.23.1
  - @labre/affine-gfx-brush@0.23.1
  - @labre/affine-gfx-connector@0.23.1
  - @labre/affine-gfx-cynefin-estuarine@0.23.1
  - @labre/affine-gfx-edgy@0.23.1
  - @labre/affine-gfx-group@0.23.1
  - @labre/affine-gfx-link@0.23.1
  - @labre/affine-gfx-mindmap@0.23.1
  - @labre/affine-gfx-note@0.23.1
  - @labre/affine-gfx-pointer@0.23.1
  - @labre/affine-gfx-shape@0.23.1
  - @labre/affine-gfx-template@0.23.1
  - @labre/affine-gfx-text@0.23.1
  - @labre/affine-gfx-wardley@0.23.1
  - @labre/affine-inline-comment@0.23.1
  - @labre/affine-inline-footnote@0.23.1
  - @labre/affine-inline-latex@0.23.1
  - @labre/affine-inline-link@0.23.1
  - @labre/affine-inline-mention@0.23.1
  - @labre/affine-inline-preset@0.23.1
  - @labre/affine-inline-reference@0.23.1
  - @labre/affine-rich-text@0.23.1
  - @labre/affine-widget-drag-handle@0.23.1
  - @labre/affine-widget-edgeless-auto-connect@0.23.1
  - @labre/affine-widget-edgeless-dragging-area@0.23.1
  - @labre/affine-widget-edgeless-selected-rect@0.23.1
  - @labre/affine-widget-edgeless-toolbar@0.23.1
  - @labre/affine-widget-edgeless-zoom-toolbar@0.23.1
  - @labre/affine-widget-frame-title@0.23.1
  - @labre/affine-widget-keyboard-toolbar@0.23.1
  - @labre/affine-widget-linked-doc@0.23.1
  - @labre/affine-widget-note-slicer@0.23.1
  - @labre/affine-widget-page-dragging-area@0.23.1
  - @labre/affine-widget-remote-selection@0.23.1
  - @labre/affine-widget-scroll-anchoring@0.23.1
  - @labre/affine-widget-slash-menu@0.23.1
  - @labre/affine-widget-toolbar@0.23.1
  - @labre/affine-widget-viewport-overlay@0.23.1
  - @labre/affine-ext-loader@0.23.1
  - @labre/affine-gfx-turbo-renderer@0.23.1
  - @labre/affine-model@0.23.1
  - @labre/global@0.23.1
  - @labre/std@0.23.1
  - @labre/store@0.23.1
  - @labre/sync@0.23.1

## 0.23.0

### Patch Changes

- Updated dependencies [9014c87]
- Updated dependencies [c775151]
- Updated dependencies [c775151]
- Updated dependencies [d2f435f]
  - @labre/affine-gfx-bpmn@0.23.0
  - @labre/affine-model@0.23.0
  - @labre/affine-block-surface@0.23.0
  - @labre/affine-shared@0.23.0
  - @labre/affine-gfx-cynefin-estuarine@0.23.0
  - @labre/affine-gfx-template@0.23.0
  - @labre/affine-gfx-wardley@0.23.0
  - @labre/affine-gfx-edgy@0.23.0
  - @labre/affine-widget-edgeless-toolbar@0.23.0
  - @labre/affine-block-attachment@0.23.0
  - @labre/affine-block-bookmark@0.23.0
  - @labre/affine-block-callout@0.23.0
  - @labre/affine-block-code@0.23.0
  - @labre/affine-block-data-view@0.23.0
  - @labre/affine-block-database@0.23.0
  - @labre/affine-block-divider@0.23.0
  - @labre/affine-block-edgeless-text@0.23.0
  - @labre/affine-block-embed@0.23.0
  - @labre/affine-block-embed-doc@0.23.0
  - @labre/affine-block-frame@0.23.0
  - @labre/affine-block-image@0.23.0
  - @labre/affine-block-latex@0.23.0
  - @labre/affine-block-list@0.23.0
  - @labre/affine-block-note@0.23.0
  - @labre/affine-block-paragraph@0.23.0
  - @labre/affine-block-root@0.23.0
  - @labre/affine-block-surface-ref@0.23.0
  - @labre/affine-block-table@0.23.0
  - @labre/affine-components@0.23.0
  - @labre/affine-fragment-adapter-panel@0.23.0
  - @labre/affine-fragment-doc-title@0.23.0
  - @labre/affine-fragment-frame-panel@0.23.0
  - @labre/affine-fragment-outline@0.23.0
  - @labre/affine-gfx-brush@0.23.0
  - @labre/affine-gfx-connector@0.23.0
  - @labre/affine-gfx-group@0.23.0
  - @labre/affine-gfx-link@0.23.0
  - @labre/affine-gfx-mindmap@0.23.0
  - @labre/affine-gfx-note@0.23.0
  - @labre/affine-gfx-pointer@0.23.0
  - @labre/affine-gfx-shape@0.23.0
  - @labre/affine-gfx-text@0.23.0
  - @labre/affine-inline-comment@0.23.0
  - @labre/affine-inline-footnote@0.23.0
  - @labre/affine-inline-latex@0.23.0
  - @labre/affine-inline-link@0.23.0
  - @labre/affine-inline-mention@0.23.0
  - @labre/affine-inline-preset@0.23.0
  - @labre/affine-inline-reference@0.23.0
  - @labre/affine-rich-text@0.23.0
  - @labre/affine-widget-drag-handle@0.23.0
  - @labre/affine-widget-edgeless-auto-connect@0.23.0
  - @labre/affine-widget-edgeless-dragging-area@0.23.0
  - @labre/affine-widget-edgeless-selected-rect@0.23.0
  - @labre/affine-widget-edgeless-zoom-toolbar@0.23.0
  - @labre/affine-widget-frame-title@0.23.0
  - @labre/affine-widget-keyboard-toolbar@0.23.0
  - @labre/affine-widget-linked-doc@0.23.0
  - @labre/affine-widget-note-slicer@0.23.0
  - @labre/affine-widget-page-dragging-area@0.23.0
  - @labre/affine-widget-remote-selection@0.23.0
  - @labre/affine-widget-scroll-anchoring@0.23.0
  - @labre/affine-widget-toolbar@0.23.0
  - @labre/affine-widget-viewport-overlay@0.23.0
  - @labre/data-view@0.23.0
  - @labre/affine-foundation@0.23.0
  - @labre/affine-widget-slash-menu@0.23.0
  - @labre/affine-ext-loader@0.23.0
  - @labre/affine-gfx-turbo-renderer@0.23.0
  - @labre/global@0.23.0
  - @labre/std@0.23.0
  - @labre/store@0.23.0
  - @labre/sync@0.23.0
