# @labre/affine-block-database

## 6.0.0

### Minor Changes

- f23b469: Totals under a number or rollup column keep its currency, percent and decimals, in the host's language, and a grouped table no longer breaks on the total of a rollup column. Number cells are shown, typed and pasted in the host's language instead of the browser's. This applies where `enable_database_number_formatting` is on. Whatever the flag, "1,5" pasted in a number column under a language that writes a point is read as 1.5, no longer as 15. Hosts can set the new optional `numberFormat` on a rollup's number, pass `numberFormat` and `locale` to `columnTotal`, and write a number of their own with `formatTotal` and `readNumberFormat` (`@labre/affine/data-view/calculations`).
- f23b469: Support an editor in a narrow side panel beside another one.

  - `placeArtefact(std, command, point)` in `@labre/affine/host-panels` drops an artefact of a host's catalogue where the pointer is.
  - A shape, a mind map or a template dragged from the canvas toolbar and released outside its editor, or over another editor laid on it, is no longer created: the drag is cancelled and the cursor says so.
  - Placing an artefact on the canvas is one undo step: the first undo moved it to the centre of the view, a second one removed it.
  - The list view and the time series follow the width of their container, not of the window.

### Patch Changes

- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
  - @labre/affine-components@6.0.0
  - @labre/affine-database-engine@6.0.0
  - @labre/affine-widget-drag-handle@6.0.0
  - @labre/affine-inline-preset@6.0.0
  - @labre/affine-inline-reference@6.0.0
  - @labre/affine-rich-text@6.0.0
  - @labre/affine-widget-slash-menu@6.0.0
  - @labre/affine-ext-loader@6.0.0
  - @labre/affine-model@6.0.0
  - @labre/affine-shared@6.0.0
  - @labre/global@6.0.0
  - @labre/std@6.0.0
  - @labre/store@6.0.0

## 5.7.0

### Minor Changes

- 3e64245: Single-select options can carry an optional `group` (`todo`, `doing`, `done`). Pickers and board titles let users edit categories, and conversion to a hosted source forwards option colours and categories.
- 3e64245: Hosted views can show, hide, reorder, sort and filter workspace properties. Hosts can initialize writable values on new rows from those filters.

### Patch Changes

- Updated dependencies [42f50cc]
- Updated dependencies [3e64245]
- Updated dependencies [42f50cc]
- Updated dependencies [3e64245]
  - @labre/affine-database-engine@5.7.0
  - @labre/affine-shared@5.7.0
  - @labre/affine-components@5.7.0
  - @labre/affine-inline-preset@5.7.0
  - @labre/affine-inline-reference@5.7.0
  - @labre/affine-rich-text@5.7.0
  - @labre/affine-widget-drag-handle@5.7.0
  - @labre/affine-widget-slash-menu@5.7.0
  - @labre/affine-ext-loader@5.7.0
  - @labre/affine-model@5.7.0
  - @labre/global@5.7.0
  - @labre/std@5.7.0
  - @labre/store@5.7.0

## 5.6.0

### Minor Changes

- 6f8afa2: A formula that writes linked pages in a text (`join(prop("Projects"), ", ")`) gives their names instead of their ids, with the words of a relation's chips: "Untitled", and "No access" for a page the reader may not open. A host that evaluates formulas itself passes `pageName` in the formula context or in `FormulaReaderKey`; without it the id is written, as before. Names can change or repeat: a formula that compares pages compares `id()`, not the text of `join`.
- d397e1b: Add a Mini app database view. Hosts opt in with `MiniAppConfigExtension({ views: true, pick, renderBody })` and connect each import to its view's source. Stored views stay readable without a host.

  Mini app blocks, views and insertion menus share a monochrome window icon. A view takes the imported title and follows replacements until renamed.

  The view keeps interaction and full screen on one row. Its optional menu offers replacement and a host-provided withdrawal action.

### Patch Changes

- f4123a2: A board that loses its grouping, because it now reads another source or was imported, takes the one a new board has there. Where a source has only text to group by, a gesture that makes a board (new view, layout, connection, change of source, import) adds a "Status" select to it, with three options, and groups by it. A source that takes no property keeps a board by title; one that is not loaded gives a table.
- e792706: A text, number, date, link or progress cell writes only what its reader changed, when it is left (a text or a number at each pause in typing too): an untouched cell no longer writes over a colleague's value, an edit is no longer lost when the document closes, the view changes or the row leaves the screen, and nothing is written to a deleted row. An empty progress cell opened then left stays empty. A data source that extends `DatabaseBlockDataSource` and overrides `getRows()` must override the new `rowDeleted()` as well.
- e792706: A date picker, tag menu or page picker closes with its cell when the view or the document goes away.
- 803555b: The menus say what they are to a screen reader: the menu and its name, its entries, the ones that are checked (`menuitemradio`, `menuitemcheckbox`), the highlighted one, and a sub-menu that is open. A menu without a title or a search takes the name of the button it opened from, else "Options" (`com.labre.context-menu.name`). `menu.action` takes `multiple` for a list in which several entries can be selected at once. The two decimals buttons of a number's format measure 44 pixels on a touch screen, unchanged with a mouse.
- 14e0596: A gesture that ends after the document turned read-only no longer half-writes: images and files are not uploaded for nothing, and the person is told nothing was imported when the lock came meanwhile; "Create linked page" and "Turn into linked page" no longer leave a page nothing links, nor announce it, and say that nothing was changed. The canvas note menu's image button answers again after an insertion that failed.
- Updated dependencies [7460efd]
- Updated dependencies [6541436]
- Updated dependencies [e792706]
- Updated dependencies [e792706]
- Updated dependencies [2f4600a]
- Updated dependencies [62b106b]
- Updated dependencies [badc531]
- Updated dependencies [24e53f9]
- Updated dependencies [47a18c6]
- Updated dependencies [49fb545]
- Updated dependencies [8bddd1a]
- Updated dependencies [6f8afa2]
- Updated dependencies [e08ed04]
- Updated dependencies [9d169fb]
- Updated dependencies [3a755ac]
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
- Updated dependencies [8bb77e1]
- Updated dependencies [63b654c]
- Updated dependencies [b90d814]
- Updated dependencies [2761fdf]
- Updated dependencies [6eb3746]
- Updated dependencies [92ccf28]
- Updated dependencies [0890e6a]
  - @labre/affine-database-engine@5.6.0
  - @labre/affine-shared@5.6.0
  - @labre/affine-components@5.6.0
  - @labre/std@5.6.0
  - @labre/affine-model@5.6.0
  - @labre/store@5.6.0
  - @labre/affine-inline-preset@5.6.0
  - @labre/affine-inline-reference@5.6.0
  - @labre/affine-rich-text@5.6.0
  - @labre/affine-widget-drag-handle@5.6.0
  - @labre/affine-widget-slash-menu@5.6.0
  - @labre/affine-ext-loader@5.6.0
  - @labre/global@5.6.0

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
  - @labre/affine-shared@5.5.1
  - @labre/affine-components@5.5.1
  - @labre/affine-inline-preset@5.5.1
  - @labre/affine-inline-reference@5.5.1
  - @labre/affine-rich-text@5.5.1
  - @labre/affine-widget-slash-menu@5.5.1
  - @labre/affine-ext-loader@5.5.1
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
- 633bd04: Group map markers into proportional circles or pie charts by continent, country
  or region. The map fits the data, follows the zoom and loads local boundaries on
  demand. Hosts can use the same geography for chart calculations.

  Edit a number chart's target, unit and caption in place. Compare readings in one
  read-only table and return to view settings from the tracking panel.

  Hosts can now let editors change the tracking interval, track another property,
  pause tracking and resume it with the original readings. Information buttons
  use the editor tooltip, which now honors the requested stacking order.

  Calculate previous values, changes, rolling averages and cumulative flows on
  tracked numeric properties. The formula preview reports window coverage. A
  host supplies the authorized reading history up to the selected period.

  Use the same chart glyphs in the document icon picker, tabs, view menu and
  configuration controls. Find them by their French and English names. Box plots
  have a horizontal glyph and a lighter hover. Read flows by their labels and
  edit indicator text without a cell outline. Read-only tables keep the editor's
  spacing without vertical lines. Open the contributing rows from the title cell.
  Circular graphs show links without endpoint discs. In a circular graph or
  chord diagram, click a label to open its document with current permissions.

  Feed cards can follow a page already open in the host, including its first
  edit and a return to an empty page. The initial snapshot remains sufficient
  for hosts that do not supply live updates.

### Patch Changes

- Updated dependencies [633bd04]
- Updated dependencies [633bd04]
- Updated dependencies [633bd04]
  - @labre/affine-database-engine@5.5.0
  - @labre/affine-shared@5.5.0
  - @labre/affine-widget-drag-handle@5.5.0
  - @labre/affine-components@5.5.0
  - @labre/affine-inline-preset@5.5.0
  - @labre/affine-inline-reference@5.5.0
  - @labre/affine-rich-text@5.5.0
  - @labre/affine-widget-slash-menu@5.5.0
  - @labre/affine-ext-loader@5.5.0
  - @labre/affine-model@5.5.0
  - @labre/global@5.5.0
  - @labre/std@5.5.0
  - @labre/store@5.5.0

## 5.4.0

### Patch Changes

- Updated dependencies [f29dd5c]
  - @labre/affine-components@5.4.0
  - @labre/affine-database-engine@5.4.0
  - @labre/affine-inline-preset@5.4.0
  - @labre/affine-inline-reference@5.4.0
  - @labre/affine-rich-text@5.4.0
  - @labre/affine-widget-drag-handle@5.4.0
  - @labre/affine-widget-slash-menu@5.4.0
  - @labre/affine-ext-loader@5.4.0
  - @labre/affine-model@5.4.0
  - @labre/affine-shared@5.4.0
  - @labre/global@5.4.0
  - @labre/std@5.4.0
  - @labre/store@5.4.0

## 5.3.2

### Patch Changes

- 33d25cf: Exporting a database whose cells were cut, cleared or left behind by a column type change no longer fails in Markdown, HTML or plain text: each cell exports as the view shows it, so empty cells export empty (an empty progress as `0`, an empty checkbox as `False`) (#874).
- Updated dependencies [a9ec47d]
- Updated dependencies [968412a]
- Updated dependencies [68eb194]
- Updated dependencies [b8b2315]
  - @labre/affine-widget-drag-handle@5.3.2
  - @labre/std@5.3.2
  - @labre/affine-shared@5.3.2
  - @labre/affine-components@5.3.2
  - @labre/affine-database-engine@5.3.2
  - @labre/affine-inline-preset@5.3.2
  - @labre/affine-inline-reference@5.3.2
  - @labre/affine-model@5.3.2
  - @labre/affine-rich-text@5.3.2
  - @labre/affine-widget-slash-menu@5.3.2
  - @labre/affine-ext-loader@5.3.2
  - @labre/global@5.3.2
  - @labre/store@5.3.2

## 5.3.1

### Patch Changes

- 1c7afba: On a phone, a tap on a base row's title cell left in editing without the focus (after "+", Escape, a tap elsewhere or the keyboard dismissed) gives its editor the focus back, so what is typed next is no longer lost; while the title is edited, its editor also takes the room of the hidden "Open" chip (labre#1321).
- Updated dependencies [1c7afba]
  - @labre/affine-database-engine@5.3.1
  - @labre/affine-widget-drag-handle@5.3.1
  - @labre/affine-components@5.3.1
  - @labre/affine-ext-loader@5.3.1
  - @labre/affine-inline-preset@5.3.1
  - @labre/affine-inline-reference@5.3.1
  - @labre/affine-model@5.3.1
  - @labre/affine-rich-text@5.3.1
  - @labre/affine-shared@5.3.1
  - @labre/affine-widget-slash-menu@5.3.1
  - @labre/global@5.3.1
  - @labre/std@5.3.1
  - @labre/store@5.3.1

## 5.3.0

### Minor Changes

- dcde63d: Show reactive page icons beside hosted row titles in tables, galleries, lists and boards. Hosts can supply rowIconOf, changeRowIcon and canChangeRowIcon to display icons and open their own picker.

### Patch Changes

- Updated dependencies [dcde63d]
- Updated dependencies [dcde63d]
  - @labre/affine-database-engine@5.3.0
  - @labre/affine-components@5.3.0
  - @labre/affine-inline-preset@5.3.0
  - @labre/affine-inline-reference@5.3.0
  - @labre/affine-rich-text@5.3.0
  - @labre/affine-widget-drag-handle@5.3.0
  - @labre/affine-widget-slash-menu@5.3.0
  - @labre/affine-ext-loader@5.3.0
  - @labre/affine-model@5.3.0
  - @labre/affine-shared@5.3.0
  - @labre/global@5.3.0
  - @labre/std@5.3.0
  - @labre/store@5.3.0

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
  - @labre/affine-database-engine@5.2.0
  - @labre/affine-widget-drag-handle@5.2.0
  - @labre/affine-components@5.2.0
  - @labre/affine-ext-loader@5.2.0
  - @labre/affine-inline-preset@5.2.0
  - @labre/affine-inline-reference@5.2.0
  - @labre/affine-model@5.2.0
  - @labre/affine-rich-text@5.2.0
  - @labre/affine-shared@5.2.0
  - @labre/affine-widget-slash-menu@5.2.0
  - @labre/global@5.2.0
  - @labre/std@5.2.0
  - @labre/store@5.2.0

## 5.1.0

### Patch Changes

- Updated dependencies [ed62500]
  - @labre/affine-shared@5.1.0
  - @labre/affine-model@5.1.0
  - @labre/affine-components@5.1.0
  - @labre/affine-database-engine@5.1.0
  - @labre/affine-inline-preset@5.1.0
  - @labre/affine-inline-reference@5.1.0
  - @labre/affine-rich-text@5.1.0
  - @labre/affine-widget-drag-handle@5.1.0
  - @labre/affine-widget-slash-menu@5.1.0
  - @labre/affine-ext-loader@5.1.0
  - @labre/global@5.1.0
  - @labre/std@5.1.0
  - @labre/store@5.1.0

## 5.0.0

### Patch Changes

- Updated dependencies [6094855]
- Updated dependencies [e925796]
  - @labre/global@5.0.0
  - @labre/affine-shared@5.0.0
  - @labre/affine-components@5.0.0
  - @labre/affine-database-engine@5.0.0
  - @labre/affine-ext-loader@5.0.0
  - @labre/affine-inline-preset@5.0.0
  - @labre/affine-inline-reference@5.0.0
  - @labre/affine-model@5.0.0
  - @labre/affine-rich-text@5.0.0
  - @labre/affine-widget-drag-handle@5.0.0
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
  - @labre/affine-database-engine@4.12.0
  - @labre/affine-components@4.12.0
  - @labre/affine-inline-preset@4.12.0
  - @labre/affine-inline-reference@4.12.0
  - @labre/affine-rich-text@4.12.0
  - @labre/affine-widget-drag-handle@4.12.0
  - @labre/affine-widget-slash-menu@4.12.0
  - @labre/affine-ext-loader@4.12.0
  - @labre/global@4.12.0
  - @labre/std@4.12.0
  - @labre/store@4.12.0

## 4.11.0

### Minor Changes

- ce29ba4: A host may put its own actions under a database view whose source cannot be read (issue #758): `DataSourcePickerService.unreadableViewAction?(view)` receives the view, its source, its database and the reason (`'missing'`, `'trashed'`, `'not-open'`, `'unshared'`), and answers a signal of `{ hint?, actions }`. At most two buttons are drawn, in the host's order, under the same status: `pick` lists the host's sources of the block's database (every database with `crossDatabaseViews`) and re-points the view through `placeView`, `create` names a new source and calls `createSource` in the block's database, `run` is the host's own. `null`, or no method, keeps the 4.10 notices; a non-null answer whose actions are all filtered out draws no button and still replaces "Connect a source". Never drawn on a read-only document; the status stays the one live region.

  Two deviations from the issue's text: `pick` places with gesture `'connect'` and the view's `viewId`, not `'change-source'`; and the buttons are drawn alike, with no primary variant (the host's order is the emphasis).

  `@labre/affine-database-engine` exports three keyboard helpers from its root entry: `activateOnEnterOrSpace`, `keyboardOpener` and `popupTargetReturningFocus`.

### Patch Changes

- 88944d2: "Connect a source" and "Move into a database", under a database that needs a source, are reachable with Tab and run with Enter or Space; the popover "Connect a source" opens from the keyboard gives the focus back to the button when it closes (#830).
- Updated dependencies [05a6ccc]
- Updated dependencies [af6689a]
- Updated dependencies [ce29ba4]
  - @labre/affine-database-engine@4.11.0
  - @labre/global@4.11.0
  - @labre/affine-shared@4.11.0
  - @labre/affine-components@4.11.0
  - @labre/affine-ext-loader@4.11.0
  - @labre/affine-inline-preset@4.11.0
  - @labre/affine-inline-reference@4.11.0
  - @labre/affine-model@4.11.0
  - @labre/affine-rich-text@4.11.0
  - @labre/affine-widget-drag-handle@4.11.0
  - @labre/affine-widget-slash-menu@4.11.0
  - @labre/std@4.11.0
  - @labre/store@4.11.0

## 4.10.0

### Patch Changes

- @labre/affine-components@4.10.0
- @labre/affine-database-engine@4.10.0
- @labre/affine-ext-loader@4.10.0
- @labre/affine-inline-preset@4.10.0
- @labre/affine-inline-reference@4.10.0
- @labre/affine-model@4.10.0
- @labre/affine-rich-text@4.10.0
- @labre/affine-shared@4.10.0
- @labre/affine-widget-drag-handle@4.10.0
- @labre/affine-widget-slash-menu@4.10.0
- @labre/global@4.10.0
- @labre/std@4.10.0
- @labre/store@4.10.0

## 4.9.0

### Patch Changes

- Updated dependencies [b28f9e0]
- Updated dependencies [3c98c60]
- Updated dependencies [bff537a]
- Updated dependencies [7fdf502]
- Updated dependencies [bb2c36b]
- Updated dependencies [429d2d4]
- Updated dependencies [37b0fca]
- Updated dependencies [e032f67]
- Updated dependencies [8b487f9]
  - @labre/affine-shared@4.9.0
  - @labre/affine-inline-reference@4.9.0
  - @labre/std@4.9.0
  - @labre/affine-database-engine@4.9.0
  - @labre/affine-components@4.9.0
  - @labre/affine-widget-slash-menu@4.9.0
  - @labre/affine-inline-preset@4.9.0
  - @labre/affine-rich-text@4.9.0
  - @labre/affine-widget-drag-handle@4.9.0
  - @labre/affine-model@4.9.0
  - @labre/affine-ext-loader@4.9.0
  - @labre/global@4.9.0
  - @labre/store@4.9.0

## 4.8.1

### Patch Changes

- Updated dependencies [03806c4]
  - @labre/affine-inline-reference@4.8.1
  - @labre/affine-inline-preset@4.8.1
  - @labre/affine-widget-drag-handle@4.8.1
  - @labre/affine-components@4.8.1
  - @labre/affine-database-engine@4.8.1
  - @labre/affine-ext-loader@4.8.1
  - @labre/affine-model@4.8.1
  - @labre/affine-rich-text@4.8.1
  - @labre/affine-shared@4.8.1
  - @labre/affine-widget-slash-menu@4.8.1
  - @labre/global@4.8.1
  - @labre/std@4.8.1
  - @labre/store@4.8.1

## 4.8.0

### Patch Changes

- Updated dependencies [b687138]
- Updated dependencies [2564768]
- Updated dependencies [d923fac]
- Updated dependencies [c40b037]
  - @labre/affine-shared@4.8.0
  - @labre/affine-inline-reference@4.8.0
  - @labre/std@4.8.0
  - @labre/affine-inline-preset@4.8.0
  - @labre/affine-database-engine@4.8.0
  - @labre/affine-components@4.8.0
  - @labre/affine-rich-text@4.8.0
  - @labre/affine-widget-drag-handle@4.8.0
  - @labre/affine-widget-slash-menu@4.8.0
  - @labre/affine-model@4.8.0
  - @labre/affine-ext-loader@4.8.0
  - @labre/global@4.8.0
  - @labre/store@4.8.0

## 4.7.0

### Patch Changes

- Updated dependencies [14247c0]
- Updated dependencies [3c11be6]
  - @labre/affine-database-engine@4.7.0
  - @labre/affine-model@4.7.0
  - @labre/affine-widget-drag-handle@4.7.0
  - @labre/affine-components@4.7.0
  - @labre/affine-inline-preset@4.7.0
  - @labre/affine-inline-reference@4.7.0
  - @labre/affine-rich-text@4.7.0
  - @labre/affine-shared@4.7.0
  - @labre/affine-widget-slash-menu@4.7.0
  - @labre/affine-ext-loader@4.7.0
  - @labre/global@4.7.0
  - @labre/std@4.7.0
  - @labre/store@4.7.0

## 4.6.1

### Patch Changes

- Updated dependencies [2e4cad5]
  - @labre/affine-database-engine@4.6.1
  - @labre/affine-widget-drag-handle@4.6.1
  - @labre/affine-components@4.6.1
  - @labre/affine-ext-loader@4.6.1
  - @labre/affine-inline-preset@4.6.1
  - @labre/affine-inline-reference@4.6.1
  - @labre/affine-model@4.6.1
  - @labre/affine-rich-text@4.6.1
  - @labre/affine-shared@4.6.1
  - @labre/affine-widget-slash-menu@4.6.1
  - @labre/global@4.6.1
  - @labre/std@4.6.1
  - @labre/store@4.6.1

## 4.6.0

### Minor Changes

- f1f57c3: Database views: a discussion bubble on a row that has a discussion. It appears on the table's title cell, the kanban card, and the gallery and list rows, and is visible without hovering. On a phone (table, kanban) it sits beside the always-visible buttons. On hover it slides left to leave room for the open and « … » pair. A click opens the row's discussion, as « Discuss » does.

  The host publishes row marks on the existing `marks$` seam (ADR 0038 amendment of 2026-12-01 (2)):

  - `{ targetType: 'doc', targetId: <row id>, count, unread }` for a document row, with `docTargets: true`;
  - `{ targetType: 'block', targetId: <row id>, count, unread }` for a block row.

  No new seam or key.

### Patch Changes

- Updated dependencies [f1f57c3]
- Updated dependencies [8eebb3b]
  - @labre/affine-database-engine@4.6.0
  - @labre/affine-widget-drag-handle@4.6.0
  - @labre/affine-components@4.6.0
  - @labre/affine-ext-loader@4.6.0
  - @labre/affine-inline-preset@4.6.0
  - @labre/affine-inline-reference@4.6.0
  - @labre/affine-model@4.6.0
  - @labre/affine-rich-text@4.6.0
  - @labre/affine-shared@4.6.0
  - @labre/affine-widget-slash-menu@4.6.0
  - @labre/global@4.6.0
  - @labre/std@4.6.0
  - @labre/store@4.6.0

## 4.5.0

### Minor Changes

- 0473985: Database views: "Discuss" in every row and card menu (table, kanban, gallery, list), right after "Open", through the existing `ThreadMarksExtension` seam; not drawn when the host registers none. A row that is a block is sent as a `block` target, a row that is a document as the new `doc` target (`targetType: 'doc'`, `docId` and `targetId` the row), offered only when the host registers the seam with `docTargets: true`. Gallery and list rows now show the table's open and "⋯" pair, "⋯" opening the row menu (open, discuss, insert before/after, delete). `THREAD_DISCUSS` and `truncateThreadExcerpt` are now also exported from `@labre/affine-shared/services`.

### Patch Changes

- Updated dependencies [0473985]
- Updated dependencies [03bc39d]
  - @labre/affine-database-engine@4.5.0
  - @labre/affine-shared@4.5.0
  - @labre/affine-components@4.5.0
  - @labre/affine-inline-preset@4.5.0
  - @labre/affine-inline-reference@4.5.0
  - @labre/affine-rich-text@4.5.0
  - @labre/affine-widget-drag-handle@4.5.0
  - @labre/affine-widget-slash-menu@4.5.0
  - @labre/affine-ext-loader@4.5.0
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

### Patch Changes

- fa1fb74: A database title or text cell holding a linked-doc reference now reads as
  the editor shows it (#742, upstream toeverything/AFFiNE#15865): the linked
  doc's title, or the alias the reference carries. The view search finds the
  row by that title, and the cell's copy, `stringValue$` and export
  (`jsonValue$`) carry it, where they held a blank placeholder (search, copy)
  or ignored the alias (export). A reference to a deleted or untitled doc
  reads with the editor's own wordings, through the existing translation keys.

  The title is read from the workspace's doc metadata: no store of the linked
  doc is created and no doc is loaded, so a table linking many docs costs a
  lookup per reference. A rename of the linked doc, local or from a peer, is
  followed by the cell's `stringValue$` and `jsonValue$` and by the view
  search; a one-off read (an adapter's export) gets the title of the moment.
  A host's override of `DocDisplayMetaProvider` titles is not consulted here.
  A data source built outside an editor keeps the raw text, as before.

  An empty rich-text cell exports as `null`, as it always did; its JSON schema
  is unchanged.

  Property types: `PropertyConfig.rawValue.toString` receives an optional
  `dataSource` (a view's cell passes it). A type written against the previous
  shape keeps compiling and keeps its behaviour, and a call without it still
  compiles.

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
- Updated dependencies [fa1fb74]
- Updated dependencies [fa1fb74]
- Updated dependencies [fa1fb74]
- Updated dependencies [67c493b]
- Updated dependencies [098a74a]
- Updated dependencies [098a74a]
- Updated dependencies [53d49a9]
- Updated dependencies [f7584b1]
- Updated dependencies [9416f0c]
- Updated dependencies [1bd38b0]
  - @labre/affine-database-engine@4.4.0
  - @labre/affine-components@4.4.0
  - @labre/std@4.4.0
  - @labre/affine-shared@4.4.0
  - @labre/store@4.4.0
  - @labre/affine-widget-drag-handle@4.4.0
  - @labre/affine-inline-preset@4.4.0
  - @labre/affine-inline-reference@4.4.0
  - @labre/affine-rich-text@4.4.0
  - @labre/affine-widget-slash-menu@4.4.0
  - @labre/affine-model@4.4.0
  - @labre/affine-ext-loader@4.4.0
  - @labre/global@4.4.0

## 4.3.0

### Patch Changes

- Updated dependencies [bba6fbd]
  - @labre/affine-components@4.3.0
  - @labre/affine-database-engine@4.3.0
  - @labre/affine-inline-preset@4.3.0
  - @labre/affine-inline-reference@4.3.0
  - @labre/affine-rich-text@4.3.0
  - @labre/affine-widget-drag-handle@4.3.0
  - @labre/affine-widget-slash-menu@4.3.0
  - @labre/affine-ext-loader@4.3.0
  - @labre/affine-model@4.3.0
  - @labre/affine-shared@4.3.0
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

### Patch Changes

- 7648275: The views bar and the quick-setting bar of a database are now driven from the
  keyboard, as the view toolbar beside them has been since 4.1.0 (#678's
  follow-up): each view tab, "N more", "+", the sort chip, each filter chip,
  each filter group chip and "Add filter" is a named `role="button"` in the tab
  order, in visual order, activated by Enter and Space (a key held down
  activates once), with the toolbar's 2px `--affine-primary-color` ring under
  `:focus-visible`. The current view's tab says so (`aria-current="true"`)
  and, on a writable view, that it opens a menu (`aria-haspopup`, `aria-expanded` while open); a tab the
  bar's width hides is out of the tab order and of the accessibility tree
  (`visibility: hidden`), reached through "N more". A menu opened from the
  keyboard gives the focus back to its control when it closes; when that
  control left with what the menu did (the last filter or sort removed, the
  current view deleted), the focus goes to the view settings "⋯". A view picked
  from the keyboard keeps the focus on its tab.

  Tab from a base's full-page title now reaches the current view's tab first,
  then the other tabs and "+", then Filter. Inline, the views bar sits between
  the text before the database and the toolbar.

  The rule is the toolbar's: the bars take only the keys of their own model,
  and only in keyboard mode; after any mouse gesture the content behaves as
  before (a pressed control has no `tabindex` for the length of the press).
  Shortcuts with a modifier (undo, redo, a host's) always go through.

  `DataViewRootUI.restoreFocus(selector?)` takes an optional selector of the
  element to focus (default `[data-view-focus-fallback]`, the previous
  behaviour).

  A redo (Ctrl+Shift+Z, Ctrl+Y) typed on a control of the database (the view
  settings "⋯" after an undo that brought a view back) now reaches the
  editor: a title or text cell holding a leftover caret no longer swallows a
  key whose target is outside it. Typing in a cell is unchanged.

  Not reached from the keyboard yet: the rows of the sort panel (a rule's
  property, its order, its ✕) inside the menu the sort chip opens; its "Add
  sort" and "Delete" (all sorts) are.

- 433c6a4: The English fallback of `com.labre.database.source-not-open.hint` no longer
  tells the reader to open the source (issue #704): only a reader who cannot
  open it sees that state. It now reads "This view reads a source that is not
  open to this page." A host that names who may open the source keeps doing so
  in its own catalogue; the key is unchanged.
- Updated dependencies [7648275]
- Updated dependencies [82c5534]
- Updated dependencies [53b75d4]
- Updated dependencies [53b75d4]
- Updated dependencies [99eeeb9]
- Updated dependencies [ab0b3ec]
- Updated dependencies [62dd689]
- Updated dependencies [1cb683c]
- Updated dependencies [f7cba5d]
- Updated dependencies [1f98095]
- Updated dependencies [5a66cd7]
  - @labre/affine-database-engine@4.2.0
  - @labre/std@4.2.0
  - @labre/affine-shared@4.2.0
  - @labre/affine-components@4.2.0
  - @labre/affine-inline-preset@4.2.0
  - @labre/affine-inline-reference@4.2.0
  - @labre/affine-model@4.2.0
  - @labre/affine-rich-text@4.2.0
  - @labre/affine-widget-drag-handle@4.2.0
  - @labre/affine-widget-slash-menu@4.2.0
  - @labre/affine-ext-loader@4.2.0
  - @labre/global@4.2.0
  - @labre/store@4.2.0

## 4.1.0

### Minor Changes

- b721773: A view's source may now be unavailable because it is not open to the page the
  reader reads (#693): a resolver (`DatabaseDataSourceProvider`'s
  `resolveSource`) may answer `{ unavailable: 'not-open' }`, appended to
  `HostedSourceUnavailableReason`. The view keeps its title and view bar and
  draws "Source not open" in place of its body, exactly as for `'unshared'`
  (`data-testid="database-source-not-open"`, `role="status"`): no row, even one
  your answer still carries, no "New", no cell to edit, never "Connect a source",
  even with `requireSource`, nothing written, and no button (opening the source
  is yours). A mounted view whose answer flips to `'not-open'` drops its rows and
  a cell selected before the flip writes nothing. The host decides the state; the
  library holds no rights logic. Two new keys, with their English fallbacks:

  - `com.labre.database.source-not-open`: "Source not open"
  - `com.labre.database.source-not-open.hint`: "This view reads a source that is
    not open to this page. Open the source to this page to see its rows."

  The fallback names no role, since the library has no rights model: the line
  saying who may open the source (in Labre, an owner or a member of the
  workspace) belongs to your catalogue, in every language you ship.

  An `{ unavailable }` answer whose reason the library does not know no longer
  reads as a missing source, which `requireSource` answered with "Connect a
  source": it draws the neutral "Source not found" wording
  (`com.labre.database.source-missing`, `.hint`) in the same layout,
  `data-testid="database-source-unknown"`. A falsy non-object answer (`false`,
  `0`, `''`) reads as a missing source instead of throwing.

  Upgrade order: send `'not-open'` only once you run the library version that
  ships this change. An older library reads a reason it does not know as a
  missing source, which under `requireSource` draws "No source connected" with
  "Connect a source". Keep `'unshared'` for that state until then.

  `sourceUnavailable# @labre/affine-block-database now also answers `'not-open'`and`'unknown'`(typed by
the new`HostedSourceUnavailableState`): code that handles its values
exhaustively sees the two new members. `isHostedSourceUnavailable` still
  recognises only the reasons a host sends.

### Patch Changes

- 7a61224: A database whose every view was deleted no longer disappears (ADR 0035,
  amendment of 2026-11-20). Deleting the only view ("⋯" › Delete, or the tab's
  menu) used to leave nothing on the page: no title, no views bar, no "+", no
  table, and no way back but Ctrl+Z. Such a database, or one stored with no
  view, now draws its title row (with its "⋯") above an empty state: "No view",
  and, where a view may be added, a hint and a "New view" button that opens what
  the views bar's "+" opens (with `labre-core-database`, the database's sources,
  and "Create source" once a name is typed in its search; without it, the
  layouts). A read-only document, or `{ database: false }`, shows the status
  alone. It holds inline, on the canvas and on a base's full page. Nothing is
  written: undo brings the view back, redo the empty state, and a peer's deletion
  lands on it too.

  Native rows with no view under a host that sets `requireSource` are locked, so
  they offer no "New view": the empty state now shows their read-only notice, and
  "Move into a database" turns them into a host source that offers "New view".

  Focus (WCAG 2.4.3): when a removal leaves no view and nothing holds the focus
  once the empty state has drawn, the focus goes to "New view" (or to the status
  where there is no button), whether the removal came from the keyboard, from a
  host's `deleteView` → `remove()`, an undo or a redo; an undo that brings the
  view back gives it to the view's "⋯". A peer's write and a mouse gesture move
  nothing, and the page never scrolls to the block. A preset picked from the
  empty state's menu with the keyboard lands the focus on the new view's "⋯". A
  click in the frame takes no focus.

  A view current only by an id that no longer exists (deleted by a peer, an undo
  or a host's later `remove()`) is no longer drawn as nothing: the first view is
  shown (`ViewManagerBase.currentViewId# @labre/affine-block-database reads past a stale id).

  "Delete" on the last view is unchanged and still reaches the host's
  `deleteView`, which decides what goes with it.

  For the host:

  - Two new translation keys (English fallback):
    `com.labre.data-view.no-view` "No view",
    `com.labre.data-view.no-view.hint` "Add a view to show this database's
    rows." The button reuses `com.labre.data-view.views-bar.add-view` ("New
    view").
  - `deleteView`: close your confirmation dialog, its focus return included,
    before you call `remove()`; a dialog still holding the focus when the view
    goes keeps it, and returns it to the "⋯" the removal takes away (the Labre
    shell today calls `remove()` before `sourceTrashStore.done()`: swap them).
  - The focus rule needs remote updates applied with an origin: one applied
    without reads as local and would move the focus on an idle peer.
  - A host that builds its own `DataViewRootUILogic` now gets the empty state
    where it got nothing; `DataViewRendererConfig` gains two optional members,
    `noViewHeader` (what of your header to draw above it) and `onChangeView` (a
    view added from it). The 4.0 config still types.

  The `affine:data-view` block passes its header too, but is not verified: it
  throws at construction and its data source implements neither `viewManager`
  nor `readonly# @labre/affine-block-database, both older than this change.

- 2342f43: The view toolbar of a database (filter, sort, search, view settings "⋯", New
  and the arrow of the host's menu beside it) is now driven from the keyboard
  (#678): each control is in the tab order in visual order, named, activated
  by Enter and Space (a key held down activates once), and shows a 2px
  `--affine-primary-color` focus ring under `:focus-visible`. The toolbar is no
  longer at opacity 0 while one of its controls holds the focus, and it is shown
  at rest on a database opened as the page itself (the views' `PageLayoutKey`,
  as the table's page layout already reads it); inline in a text it still
  appears on hover. Menu buttons say their state (`aria-expanded`); filter and
  sort, once a filter or a sort exists, say whether the quick-setting bar they
  toggle is shown. Filter, sort and view settings menus opened from the keyboard
  give the focus back to their control when they close, Escape included (the view
  settings take two Escapes: the first leaves their name field). Search is a
  named button that opens its field with the focus inside; opened from the
  keyboard, Escape clears the text, a second Escape closes the field and returns
  to the button.

  The rule: the toolbar takes only the keys of its own model, and only in
  keyboard mode; after any mouse gesture the content behaves as in 4.0.0.

  - On a control the reader tabbed to (`:focus-visible`), a key without Ctrl,
    Meta or Alt (Enter, Space, letters, arrows, Backspace, Delete) stays in the
    toolbar: it no longer reaches the editor, the view's keys or your listeners
    on the document (with a cell still selected, Tab used to move the cell and a
    letter edited it). Tab and Shift+Tab on a control always move the focus.
    Escape is never stopped on a control: the open popups' Escape and your own
    menus still get it.
  - In the search field, every key but Escape stays in the field. Escape stays
    there too when the field was opened from the keyboard; opened with the
    mouse, it goes on to the editor as before and the focus is not moved.
  - A pointer press on a control focuses what 4.0.0 focused: for the length of
    the press the control has no `tabindex`, so the press blurs the focused
    element (an editing cell commits) and the browser focuses the nearest
    focusable ancestor; the menu the click opens then takes the focus.
  - Shortcuts with a modifier (undo) always go through.

  Other behaviour a host may notice:

  - the folded search field is `inert`: out of the tab order and of the
    accessibility tree, reached through the Search button;
  - Tab in the title of a page of one block (`<doc-title .bodyBlockId>`, a
    base's full page) now leaves the title for that block's controls, the view
    toolbar first, and Shift+Tab comes back. An ordinary document's title keeps
    Tab, as before. For that, the editor host of `affine-database-page` leaves
    the tab order (`tabindex="-1"`, still focusable by script): Tab stopped on
    it between the title and the views, and the editor keeps a Tab pressed
    there;
  - a host that fills `DatabaseNewRowMenuExtension`: read
    `anchor.matches(':focus-visible')` when you open your menu. `true` (opened
    from the keyboard): give the focus back to `anchor` itself, not to a
    descendant, when your menu closes, Escape included. `false` (opened with the
    pointer): do not focus `anchor`, or it would hold the keys a selected cell
    expects.

  Not reached from the keyboard yet: the view tabs and the "+" of the views bar
  (Tab goes from the title or the control before the toolbar straight to
  Filter), and the filter and sort chips of the quick-setting bar (a filter
  created from the keyboard cannot be edited or removed from it).

  No new translation key: the search button and its field are named by
  `com.labre.filterable-list.search-placeholder` ("Search", one chrome word, one
  key), and the "⋯" button by `com.labre.data-view.view-settings` ("View
  settings"); check that your catalogue's wording of the first reads as a button
  name.

- Updated dependencies [7a61224]
- Updated dependencies [2342f43]
- Updated dependencies [6d7a084]
- Updated dependencies [84c6752]
- Updated dependencies [55d12e4]
- Updated dependencies [f92920b]
- Updated dependencies [1d9baf6]
- Updated dependencies [f54c196]
- Updated dependencies [bd9ba02]
- Updated dependencies [810c0ed]
  - @labre/affine-database-engine@4.1.0
  - @labre/affine-components@4.1.0
  - @labre/affine-shared@4.1.0
  - @labre/std@4.1.0
  - @labre/affine-inline-preset@4.1.0
  - @labre/affine-inline-reference@4.1.0
  - @labre/affine-rich-text@4.1.0
  - @labre/affine-widget-drag-handle@4.1.0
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
  - @labre/affine-database-engine@4.0.0
  - @labre/affine-components@4.0.0
  - @labre/affine-ext-loader@4.0.0
  - @labre/affine-inline-preset@4.0.0
  - @labre/affine-inline-reference@4.0.0
  - @labre/affine-model@4.0.0
  - @labre/affine-rich-text@4.0.0
  - @labre/affine-widget-drag-handle@4.0.0
  - @labre/affine-widget-slash-menu@4.0.0
  - @labre/std@4.0.0
  - @labre/global@4.0.0

## 3.5.0

### Patch Changes

- d19e52a: A data-view (`affine:data-view`) cell whose stored value does not match its column (after a type change, an import, or a peer on another version) now reads as the column's default instead of reaching the views raw, where a malformed date or multi-select threw and a malformed checkbox rendered as ticked. The stored value is left untouched: nothing is written when the cell is read. Same rule as the database block (#656). A shape a reader still reads is kept as stored: a rich-text cell stored as a plain string keeps its text when edited or converted. `storedShapeIsReadable(type, value)` is exported for data sources that apply the same rule.
- d19e52a: A database cell whose stored value does not match its column (after a type change, an import, or a peer on another version) now reads as the column's default instead of `undefined`, so the cell renders and readers get a value of the expected type. The stored value is left untouched: nothing is written when the cell is read (#656). A shape a reader still reads is kept as stored: a rich-text cell stored as a plain string keeps its text when edited, converted, exported as JSON or copied by drag-to-fill (as a source or a target, in the table and the virtual table). `storedShapeIsReadable(type, value)` is exported for data sources that apply the same rule.
- d19e52a: "Duplicate property" on a select or multi-select column now gives the copy its own option ids, and the duplicated cells point at them: the two columns no longer share an option, so editing a tag in one leaves the other alone. Labels, colours and the source column are unchanged, the duplicate is one undo step, and nothing is written on a read-only document. `copyCellsByProperty` takes an optional fourth argument mapping each copied value.
- d19e52a: A read-only database (a public share, a reader's view, a page in the trash) now opens its rows on desktop when they are pages and the host registered `DatabaseOpenRowExtension`: the table keeps its open button on the title column and a kanban card opens on a click, as the phone table already did. Editing stays off and opening writes nothing; without an opener, or over rows that are blocks, a read-only view behaves as before.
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
  - @labre/std@3.5.0
  - @labre/affine-shared@3.5.0
  - @labre/affine-components@3.5.0
  - @labre/affine-database-engine@3.5.0
  - @labre/affine-inline-preset@3.5.0
  - @labre/affine-inline-reference@3.5.0
  - @labre/affine-model@3.5.0
  - @labre/affine-rich-text@3.5.0
  - @labre/affine-widget-drag-handle@3.5.0
  - @labre/affine-widget-slash-menu@3.5.0
  - @labre/affine-ext-loader@3.5.0
  - @labre/global@3.5.0
  - @labre/store@3.5.0

## 3.4.0

### Patch Changes

- Updated dependencies [f0ccba0]
  - @labre/affine-components@3.4.0
  - @labre/affine-database-engine@3.4.0
  - @labre/affine-inline-preset@3.4.0
  - @labre/affine-inline-reference@3.4.0
  - @labre/affine-rich-text@3.4.0
  - @labre/affine-widget-drag-handle@3.4.0
  - @labre/affine-widget-slash-menu@3.4.0
  - @labre/affine-ext-loader@3.4.0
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
  - @labre/affine-components@3.3.0
  - @labre/affine-database-engine@3.3.0
  - @labre/affine-inline-preset@3.3.0
  - @labre/affine-inline-reference@3.3.0
  - @labre/affine-model@3.3.0
  - @labre/affine-rich-text@3.3.0
  - @labre/affine-widget-drag-handle@3.3.0
  - @labre/affine-widget-slash-menu@3.3.0
  - @labre/affine-ext-loader@3.3.0
  - @labre/global@3.3.0
  - @labre/store@3.3.0

## 3.2.0

### Patch Changes

- @labre/affine-components@3.2.0
- @labre/affine-database-engine@3.2.0
- @labre/affine-ext-loader@3.2.0
- @labre/affine-inline-preset@3.2.0
- @labre/affine-inline-reference@3.2.0
- @labre/affine-model@3.2.0
- @labre/affine-rich-text@3.2.0
- @labre/affine-shared@3.2.0
- @labre/affine-widget-drag-handle@3.2.0
- @labre/affine-widget-slash-menu@3.2.0
- @labre/global@3.2.0
- @labre/std@3.2.0
- @labre/store@3.2.0

## 3.1.0

### Patch Changes

- Updated dependencies [6181857]
  - @labre/affine-shared@3.1.0
  - @labre/affine-components@3.1.0
  - @labre/affine-database-engine@3.1.0
  - @labre/affine-inline-preset@3.1.0
  - @labre/affine-inline-reference@3.1.0
  - @labre/affine-rich-text@3.1.0
  - @labre/affine-widget-drag-handle@3.1.0
  - @labre/affine-widget-slash-menu@3.1.0
  - @labre/affine-ext-loader@3.1.0
  - @labre/affine-model@3.1.0
  - @labre/global@3.1.0
  - @labre/std@3.1.0
  - @labre/store@3.1.0

## 3.0.0

### Patch Changes

- Updated dependencies [0d3dac4]
- Updated dependencies [0610ec1]
- Updated dependencies [260fcd6]
- Updated dependencies [ee98d7e]
- Updated dependencies [56c1183]
- Updated dependencies [3dd3c9f]
  - @labre/affine-shared@3.0.0
  - @labre/global@3.0.0
  - @labre/affine-inline-preset@3.0.0
  - @labre/affine-components@3.0.0
  - @labre/affine-database-engine@3.0.0
  - @labre/affine-inline-reference@3.0.0
  - @labre/affine-rich-text@3.0.0
  - @labre/affine-widget-drag-handle@3.0.0
  - @labre/affine-widget-slash-menu@3.0.0
  - @labre/affine-ext-loader@3.0.0
  - @labre/affine-model@3.0.0
  - @labre/std@3.0.0
  - @labre/store@3.0.0

## 2.5.0

### Patch Changes

- @labre/affine-components@2.5.0
- @labre/affine-database-engine@2.5.0
- @labre/affine-ext-loader@2.5.0
- @labre/affine-inline-preset@2.5.0
- @labre/affine-inline-reference@2.5.0
- @labre/affine-model@2.5.0
- @labre/affine-rich-text@2.5.0
- @labre/affine-shared@2.5.0
- @labre/affine-widget-drag-handle@2.5.0
- @labre/affine-widget-slash-menu@2.5.0
- @labre/global@2.5.0
- @labre/std@2.5.0
- @labre/store@2.5.0

## 2.4.1

### Patch Changes

- @labre/affine-components@2.4.1
- @labre/affine-database-engine@2.4.1
- @labre/affine-ext-loader@2.4.1
- @labre/affine-inline-preset@2.4.1
- @labre/affine-inline-reference@2.4.1
- @labre/affine-model@2.4.1
- @labre/affine-rich-text@2.4.1
- @labre/affine-shared@2.4.1
- @labre/affine-widget-drag-handle@2.4.1
- @labre/affine-widget-slash-menu@2.4.1
- @labre/global@2.4.1
- @labre/std@2.4.1
- @labre/store@2.4.1

## 2.4.0

### Patch Changes

- @labre/affine-components@2.4.0
- @labre/affine-database-engine@2.4.0
- @labre/affine-ext-loader@2.4.0
- @labre/affine-inline-preset@2.4.0
- @labre/affine-inline-reference@2.4.0
- @labre/affine-model@2.4.0
- @labre/affine-rich-text@2.4.0
- @labre/affine-shared@2.4.0
- @labre/affine-widget-drag-handle@2.4.0
- @labre/affine-widget-slash-menu@2.4.0
- @labre/global@2.4.0
- @labre/std@2.4.0
- @labre/store@2.4.0

## 2.3.3

### Patch Changes

- @labre/affine-components@2.3.3
- @labre/affine-database-engine@2.3.3
- @labre/affine-ext-loader@2.3.3
- @labre/affine-inline-preset@2.3.3
- @labre/affine-inline-reference@2.3.3
- @labre/affine-model@2.3.3
- @labre/affine-rich-text@2.3.3
- @labre/affine-shared@2.3.3
- @labre/affine-widget-drag-handle@2.3.3
- @labre/affine-widget-slash-menu@2.3.3
- @labre/global@2.3.3
- @labre/std@2.3.3
- @labre/store@2.3.3

## 2.3.2

### Patch Changes

- @labre/affine-components@2.3.2
- @labre/affine-database-engine@2.3.2
- @labre/affine-ext-loader@2.3.2
- @labre/affine-inline-preset@2.3.2
- @labre/affine-inline-reference@2.3.2
- @labre/affine-model@2.3.2
- @labre/affine-rich-text@2.3.2
- @labre/affine-shared@2.3.2
- @labre/affine-widget-drag-handle@2.3.2
- @labre/affine-widget-slash-menu@2.3.2
- @labre/global@2.3.2
- @labre/std@2.3.2
- @labre/store@2.3.2

## 2.3.1

### Patch Changes

- @labre/affine-components@2.3.1
- @labre/affine-database-engine@2.3.1
- @labre/affine-ext-loader@2.3.1
- @labre/affine-inline-preset@2.3.1
- @labre/affine-inline-reference@2.3.1
- @labre/affine-model@2.3.1
- @labre/affine-rich-text@2.3.1
- @labre/affine-shared@2.3.1
- @labre/affine-widget-drag-handle@2.3.1
- @labre/affine-widget-slash-menu@2.3.1
- @labre/global@2.3.1
- @labre/std@2.3.1
- @labre/store@2.3.1

## 2.3.0

### Patch Changes

- @labre/affine-components@2.3.0
- @labre/affine-database-engine@2.3.0
- @labre/affine-ext-loader@2.3.0
- @labre/affine-inline-preset@2.3.0
- @labre/affine-inline-reference@2.3.0
- @labre/affine-model@2.3.0
- @labre/affine-rich-text@2.3.0
- @labre/affine-shared@2.3.0
- @labre/affine-widget-drag-handle@2.3.0
- @labre/affine-widget-slash-menu@2.3.0
- @labre/global@2.3.0
- @labre/std@2.3.0
- @labre/store@2.3.0

## 2.2.1

### Patch Changes

- @labre/affine-components@2.2.1
- @labre/affine-database-engine@2.2.1
- @labre/affine-ext-loader@2.2.1
- @labre/affine-inline-preset@2.2.1
- @labre/affine-inline-reference@2.2.1
- @labre/affine-model@2.2.1
- @labre/affine-rich-text@2.2.1
- @labre/affine-shared@2.2.1
- @labre/affine-widget-drag-handle@2.2.1
- @labre/affine-widget-slash-menu@2.2.1
- @labre/global@2.2.1
- @labre/std@2.2.1
- @labre/store@2.2.1

## 2.2.0

### Patch Changes

- @labre/affine-components@2.2.0
- @labre/affine-database-engine@2.2.0
- @labre/affine-ext-loader@2.2.0
- @labre/affine-inline-preset@2.2.0
- @labre/affine-inline-reference@2.2.0
- @labre/affine-model@2.2.0
- @labre/affine-rich-text@2.2.0
- @labre/affine-shared@2.2.0
- @labre/affine-widget-drag-handle@2.2.0
- @labre/affine-widget-slash-menu@2.2.0
- @labre/global@2.2.0
- @labre/std@2.2.0
- @labre/store@2.2.0

## 2.1.3

### Patch Changes

- @labre/affine-components@2.1.3
- @labre/affine-database-engine@2.1.3
- @labre/affine-ext-loader@2.1.3
- @labre/affine-inline-preset@2.1.3
- @labre/affine-inline-reference@2.1.3
- @labre/affine-model@2.1.3
- @labre/affine-rich-text@2.1.3
- @labre/affine-shared@2.1.3
- @labre/affine-widget-drag-handle@2.1.3
- @labre/affine-widget-slash-menu@2.1.3
- @labre/global@2.1.3
- @labre/std@2.1.3
- @labre/store@2.1.3

## 2.1.2

### Patch Changes

- @labre/affine-components@2.1.2
- @labre/affine-database-engine@2.1.2
- @labre/affine-ext-loader@2.1.2
- @labre/affine-inline-preset@2.1.2
- @labre/affine-inline-reference@2.1.2
- @labre/affine-model@2.1.2
- @labre/affine-rich-text@2.1.2
- @labre/affine-shared@2.1.2
- @labre/affine-widget-drag-handle@2.1.2
- @labre/affine-widget-slash-menu@2.1.2
- @labre/global@2.1.2
- @labre/std@2.1.2
- @labre/store@2.1.2

## 2.1.1

### Patch Changes

- @labre/affine-components@2.1.1
- @labre/affine-database-engine@2.1.1
- @labre/affine-ext-loader@2.1.1
- @labre/affine-inline-preset@2.1.1
- @labre/affine-inline-reference@2.1.1
- @labre/affine-model@2.1.1
- @labre/affine-rich-text@2.1.1
- @labre/affine-shared@2.1.1
- @labre/affine-widget-drag-handle@2.1.1
- @labre/affine-widget-slash-menu@2.1.1
- @labre/global@2.1.1
- @labre/std@2.1.1
- @labre/store@2.1.1

## 2.1.0

### Patch Changes

- @labre/affine-components@2.1.0
- @labre/affine-database-engine@2.1.0
- @labre/affine-ext-loader@2.1.0
- @labre/affine-inline-preset@2.1.0
- @labre/affine-inline-reference@2.1.0
- @labre/affine-model@2.1.0
- @labre/affine-rich-text@2.1.0
- @labre/affine-shared@2.1.0
- @labre/affine-widget-drag-handle@2.1.0
- @labre/affine-widget-slash-menu@2.1.0
- @labre/global@2.1.0
- @labre/std@2.1.0
- @labre/store@2.1.0

## 2.0.1

### Patch Changes

- @labre/affine-components@2.0.1
- @labre/affine-database-engine@2.0.1
- @labre/affine-ext-loader@2.0.1
- @labre/affine-inline-preset@2.0.1
- @labre/affine-inline-reference@2.0.1
- @labre/affine-model@2.0.1
- @labre/affine-rich-text@2.0.1
- @labre/affine-shared@2.0.1
- @labre/affine-widget-drag-handle@2.0.1
- @labre/affine-widget-slash-menu@2.0.1
- @labre/global@2.0.1
- @labre/std@2.0.1
- @labre/store@2.0.1

## 2.0.0

### Patch Changes

- @labre/affine-components@2.0.0
- @labre/affine-database-engine@2.0.0
- @labre/affine-ext-loader@2.0.0
- @labre/affine-inline-preset@2.0.0
- @labre/affine-inline-reference@2.0.0
- @labre/affine-model@2.0.0
- @labre/affine-rich-text@2.0.0
- @labre/affine-shared@2.0.0
- @labre/affine-widget-drag-handle@2.0.0
- @labre/affine-widget-slash-menu@2.0.0
- @labre/global@2.0.0
- @labre/std@2.0.0
- @labre/store@2.0.0

## 1.1.0

### Patch Changes

- @labre/affine-components@1.1.0
- @labre/affine-database-engine@1.1.0
- @labre/affine-ext-loader@1.1.0
- @labre/affine-inline-preset@1.1.0
- @labre/affine-inline-reference@1.1.0
- @labre/affine-model@1.1.0
- @labre/affine-rich-text@1.1.0
- @labre/affine-shared@1.1.0
- @labre/affine-widget-drag-handle@1.1.0
- @labre/affine-widget-slash-menu@1.1.0
- @labre/global@1.1.0
- @labre/std@1.1.0
- @labre/store@1.1.0

## 1.0.0

### Patch Changes

- @labre/affine-components@1.0.0
- @labre/affine-database-engine@1.0.0
- @labre/affine-ext-loader@1.0.0
- @labre/affine-inline-preset@1.0.0
- @labre/affine-inline-reference@1.0.0
- @labre/affine-model@1.0.0
- @labre/affine-rich-text@1.0.0
- @labre/affine-shared@1.0.0
- @labre/affine-widget-drag-handle@1.0.0
- @labre/affine-widget-slash-menu@1.0.0
- @labre/global@1.0.0
- @labre/std@1.0.0
- @labre/store@1.0.0

## 0.61.0

### Patch Changes

- @labre/affine-components@0.61.0
- @labre/data-view@0.61.0
- @labre/affine-ext-loader@0.61.0
- @labre/affine-inline-preset@0.61.0
- @labre/affine-inline-reference@0.61.0
- @labre/affine-model@0.61.0
- @labre/affine-rich-text@0.61.0
- @labre/affine-shared@0.61.0
- @labre/affine-widget-drag-handle@0.61.0
- @labre/affine-widget-slash-menu@0.61.0
- @labre/global@0.61.0
- @labre/std@0.61.0
- @labre/store@0.61.0

## 0.60.0

### Patch Changes

- @labre/affine-components@0.60.0
- @labre/data-view@0.60.0
- @labre/affine-ext-loader@0.60.0
- @labre/affine-inline-preset@0.60.0
- @labre/affine-inline-reference@0.60.0
- @labre/affine-model@0.60.0
- @labre/affine-rich-text@0.60.0
- @labre/affine-shared@0.60.0
- @labre/affine-widget-drag-handle@0.60.0
- @labre/affine-widget-slash-menu@0.60.0
- @labre/global@0.60.0
- @labre/std@0.60.0
- @labre/store@0.60.0

## 0.59.0

### Patch Changes

- Updated dependencies [8c10a71]
  - @labre/data-view@0.59.0
  - @labre/affine-widget-drag-handle@0.59.0
  - @labre/affine-components@0.59.0
  - @labre/affine-ext-loader@0.59.0
  - @labre/affine-inline-preset@0.59.0
  - @labre/affine-inline-reference@0.59.0
  - @labre/affine-model@0.59.0
  - @labre/affine-rich-text@0.59.0
  - @labre/affine-shared@0.59.0
  - @labre/affine-widget-slash-menu@0.59.0
  - @labre/global@0.59.0
  - @labre/std@0.59.0
  - @labre/store@0.59.0

## 0.58.0

### Patch Changes

- @labre/affine-widget-drag-handle@0.57.0
- @labre/affine-components@0.57.0
- @labre/data-view@0.57.0
- @labre/affine-ext-loader@0.57.0
- @labre/affine-inline-preset@0.57.0
- @labre/affine-inline-reference@0.57.0
- @labre/affine-model@0.57.0
- @labre/affine-rich-text@0.57.0
- @labre/affine-shared@0.57.0
- @labre/affine-widget-slash-menu@0.57.0
- @labre/global@0.57.0
- @labre/std@0.57.0
- @labre/store@0.57.0

## 0.56.0

### Patch Changes

- Updated dependencies [4b760e7]
  - @labre/store@0.56.0
  - @labre/affine-components@0.56.0
  - @labre/data-view@0.56.0
  - @labre/affine-ext-loader@0.56.0
  - @labre/affine-inline-preset@0.56.0
  - @labre/affine-inline-reference@0.56.0
  - @labre/affine-model@0.56.0
  - @labre/affine-rich-text@0.56.0
  - @labre/affine-shared@0.56.0
  - @labre/affine-widget-drag-handle@0.56.0
  - @labre/affine-widget-slash-menu@0.56.0
  - @labre/std@0.56.0
  - @labre/global@0.56.0

## 0.55.0

### Patch Changes

- Updated dependencies [c213d34]
  - @labre/data-view@0.55.0
  - @labre/affine-widget-drag-handle@0.55.0
  - @labre/affine-components@0.55.0
  - @labre/affine-ext-loader@0.55.0
  - @labre/affine-inline-preset@0.55.0
  - @labre/affine-inline-reference@0.55.0
  - @labre/affine-model@0.55.0
  - @labre/affine-rich-text@0.55.0
  - @labre/affine-shared@0.55.0
  - @labre/affine-widget-slash-menu@0.55.0
  - @labre/global@0.55.0
  - @labre/std@0.55.0
  - @labre/store@0.55.0

## 0.54.0

### Patch Changes

- 5d40ad2: Base views on a phone. The mobile table scrolls sideways inside its own wrapper, the title column stays pinned and opaque, and the row actions no longer cover the title. A context menu on a phone (view settings, filter, sort) opens as a bottom action sheet over a scrim, and a tap on the scrim closes it. The view menu, search, "+ New" and "+ Add filter" are 44px under a coarse pointer. Search now shows on a phone; filter and sort were already in the view menu. "N more" and "+" no longer wrap over "+ Add filter". When the tabs and the tools do not fit side by side, the tools drop to their own line. The full-page base hides its own title row and narrows its margins to 24px under 640px. New keys: `com.labre.data-view.new-record`, `com.labre.data-view.new-record.short`, `com.labre.data-view.group.ungrouped`, `com.labre.data-view.filter.add`, `com.labre.data-view.search.placeholder`, `com.labre.data-view.search.clear-hint`. A base's empty title reads `com.labre.doc.untitled`. No stored format change.
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
  - @labre/affine-shared@0.54.0
  - @labre/affine-components@0.54.0
  - @labre/data-view@0.54.0
  - @labre/affine-inline-reference@0.54.0
  - @labre/affine-widget-drag-handle@0.54.0
  - @labre/affine-inline-preset@0.54.0
  - @labre/affine-rich-text@0.54.0
  - @labre/affine-widget-slash-menu@0.54.0
  - @labre/affine-ext-loader@0.54.0
  - @labre/affine-model@0.54.0
  - @labre/global@0.54.0
  - @labre/std@0.54.0
  - @labre/store@0.54.0

## 0.53.0

### Patch Changes

- Updated dependencies [3d9e204]
  - @labre/affine-shared@0.53.0
  - @labre/affine-components@0.53.0
  - @labre/data-view@0.53.0
  - @labre/affine-inline-preset@0.53.0
  - @labre/affine-inline-reference@0.53.0
  - @labre/affine-rich-text@0.53.0
  - @labre/affine-widget-drag-handle@0.53.0
  - @labre/affine-widget-slash-menu@0.53.0
  - @labre/affine-ext-loader@0.53.0
  - @labre/affine-model@0.53.0
  - @labre/global@0.53.0
  - @labre/std@0.53.0
  - @labre/store@0.53.0

## 0.52.0

### Patch Changes

- Updated dependencies [2124f31]
  - @labre/affine-shared@0.52.0
  - @labre/affine-components@0.52.0
  - @labre/data-view@0.52.0
  - @labre/affine-inline-preset@0.52.0
  - @labre/affine-inline-reference@0.52.0
  - @labre/affine-rich-text@0.52.0
  - @labre/affine-widget-drag-handle@0.52.0
  - @labre/affine-widget-slash-menu@0.52.0
  - @labre/affine-ext-loader@0.52.0
  - @labre/affine-model@0.52.0
  - @labre/global@0.52.0
  - @labre/std@0.52.0
  - @labre/store@0.52.0

## 0.51.0

### Patch Changes

- e043634: Pasting a lone http(s) URL in a page still writes a plain link, then opens the link's own toolbar on it, so its view switcher offers "Card view" and "Embed view" beside "Inline view"; the next key or a press outside the toolbar closes it and the link stays. `@labre/affine-inline-link` exports `lonePastedUrl(text)` and `proposeLinkViews(std, url)`, and `AffineLink` gains `proposeViews()`. A GFM table pasted or imported as Markdown always becomes an inline table, never a database (the database's Markdown matcher no longer claims `table` nodes), and an image inside a cell is kept as a link named by its alt text instead of vanishing. No new key, no stored format change.
- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
  - @labre/affine-shared@0.51.0
  - @labre/affine-model@0.51.0
  - @labre/affine-widget-drag-handle@0.51.0
  - @labre/affine-components@0.51.0
  - @labre/data-view@0.51.0
  - @labre/affine-inline-preset@0.51.0
  - @labre/affine-inline-reference@0.51.0
  - @labre/affine-rich-text@0.51.0
  - @labre/affine-widget-slash-menu@0.51.0
  - @labre/affine-ext-loader@0.51.0
  - @labre/global@0.51.0
  - @labre/std@0.51.0
  - @labre/store@0.51.0

## 0.50.0

### Patch Changes

- Updated dependencies [f3582d9]
- Updated dependencies [f3582d9]
- Updated dependencies [f3582d9]
- Updated dependencies [f3582d9]
  - @labre/data-view@0.50.0
  - @labre/affine-components@0.50.0
  - @labre/affine-model@0.50.0
  - @labre/affine-shared@0.50.0
  - @labre/affine-inline-preset@0.50.0
  - @labre/affine-inline-reference@0.50.0
  - @labre/affine-rich-text@0.50.0
  - @labre/affine-widget-drag-handle@0.50.0
  - @labre/affine-widget-slash-menu@0.50.0
  - @labre/affine-ext-loader@0.50.0
  - @labre/global@0.50.0
  - @labre/std@0.50.0
  - @labre/store@0.50.0

## 0.49.0

### Minor Changes

- 651ffab: The tag menu, the date picker and new views' names speak the host's catalogue (ADR 0023). The tag menu of select and multi-select cells (the inline table, the bases, the chips band) keys its placeholder, tip, "Create", "Delete" and colour names; the date picker keys "Today", "Clear" and its arrows, and draws its day and month names with `Intl` in the editor's locale (`en-US` by default, which reads as before). A cell resolves these while it is in the editor and hands them to the popup (`BaseCellRenderer.wording`, `TagManagerOptions.wording`, `DatePicker.wording` and `DatePicker.locale`, all optional). A new view is named in the author's language at the gesture: each preset declares `defaultNameKey` beside its unchanged English `defaultName`, `viewDefaultName(meta, std)` resolves it, and `ViewManager.viewAdd(type, name?)`, `databaseViewInitTemplate(…, std?)` and `initDatabaseBlock(…, std?)` write the resolved name; the views bar's `addView`, which `AddViewMenuContext` hands the bundle, resolves it for "on an existing source" and "with a new source" too, and the bundle's preset entries show the resolved name; the table's group fold button keys "Expand group" / "Collapse group" (`com.labre.data-view.group.{expand,collapse}`); without an editor the English seed is written, as in 0.48, and a stored name is never re-translated. `SelectOptionColor` gains an optional `wording`. New keys (FR in the host): `com.labre.data-view.view.default-name.{table,kanban,calendar,gallery,list}`, `com.labre.data-view.tag.{placeholder,tip,create,color.teal}`, `com.labre.date-picker.{today,clear,previous-month,next-month}`; the colours reuse `com.labre.palette-name.*` and "Delete" `com.labre.toolbar.delete`.
- 651ffab: Two new database views, Gallery and List (ADR 0035 §1, issues B6 and B7), stored under the modes `gallery` and `list`. A gallery draws one card per row, its title then its visible properties; a list draws one line per row, the title on the left and the visible properties as chips on the right (an empty value draws no chip; on a narrow screen the chips wrap under the title). Both are the table transposed, not a new drawing: every value is drawn and edited by the cell renderer a table cell mounts, with the table's tag menu, date picker and inputs, and while a value edits the rows hold still as in a table. Per-view visibility is stored as table and kanban store it, `columns[].hide`, and the view's Properties popover hides, shows and reorders; filter, sort and search are the engine's. "New page" adds a row at the end and opens it; a click on a card or a row outside its values, or on its open button, opens the row through the detail panel, as the table and kanban open buttons do. A new gallery or list shows the title only, as in Notion; switching a table, a board or a calendar to a gallery or a list (and back to a table or a board) keeps the filter and the sort. One UI serves desktop and mobile (44px rows on a touch screen); editing on mobile follows the block's read-only state. A card has no cover image yet. Nothing is written when a stored gallery or list view is drawn. A value a hosted source has not delivered yet draws the table's skeleton and cannot be edited over; a source whose rows are documents titles its cards and rows through `titleOf`, as its table does.

  The database block registers both presets and gives them the table's toolbar (filter, sort, search, view options, New). New key `com.labre.data-view.new-page` ("New page", `@labre/data-view/translations`); the open button reuses `com.labre.open-doc.open`. `<dv-standalone-cell>` gains an optional `onEditingChange(editing)` callback, told when its editor opens and closes.

  A host older than this version meeting a stored `gallery` or `list` view takes its unknown-view path (ADR 0035 §6).

- 651ffab: Three database seams and option edits from the title band (ADR 0035 §9a to §9c, issues B9, B10, B12). `DatabaseOpenRowExtension({ open })` (`@labre/affine/blocks/database`) receives every row a view opens when the source's rows are documents, with the view's stored `openIn` as `mode` (`side` when absent) and `newTab` for a Ctrl/Cmd click; without it, rows open in the detail panel as before. The view options' "Properties" asks `PropertiesPanelExtension` with `scope: 'source'`, and the bundle's `affine-database-properties-panel` element draws the view's properties list for the host to mount where it wants; without the seam, the popover stays. `DataSourcePickerExtension({ list, createDatabase?, createSource? })` (`@labre/affine/shared/services`) adds a "Linked view of a database" slash entry that inserts a view of an existing source (`popDataSourcePicker` in `@labre/core-database/view`); registered without `createDatabase`, "Table View" and "Kanban View" leave the slash menu, with it they ask the host for a new database. `TitleBandService.setData?` and `TitleBandProperty.dataWritable?` let a select chip create and rename options. New keys: `com.labre.database.properties-panel.{title,show-all,hide-all,unavailable}`, `com.labre.database.picker.{title,new-source,new-database,empty}`, `com.labre.database.slash.linked-view` and `.linked-view.description`. Nothing is written on load.
- 651ffab: Hosted database sources (ADR 0035 §7, §9e, §9f; issues B1, B2, B15).

  `HostedDataSourceBase(hostModel, resolveSource?)` replaces `ExternalDataSourceBase(model)`, which stays exported as an alias with the same one-argument constructor: a 0.48 host source compiles and reads its rows unchanged. The views stay in `hostModel.props.views`; with `resolveSource`, each view reads the source its stored `sourceId` names (absent: the host's implicit source), `resolveSource` returning `{ schema, rows }` (the `affine:database` block that owns the source's schema and a signal of its row ids). The data layer answers for the current view's source (`source# @labre/affine-block-database, `schema# @labre/affine-block-database, `rows# @labre/affine-block-database); a source the host cannot resolve (`null`, `sourceMissing# @labre/affine-block-database) draws "Source not found" under the database title and its view bar instead of the view, never an error, and nothing is rewritten. Without `resolveSource`, every view reads the block itself, as in 0.48. `HostedSource` and `ResolveHostedSource` are exported.

  Cell hydration, a widening of the data-source contract: `cellStatus(rowId, propertyId)` (`ready`, `pending`, `error`), `valuesState# @labre/affine-block-database (`{ status: 'loading' | 'ready' | 'error', since }`) and an optional `retryValues()`, `ready`by default on`DataSourceBase`, so the inline source and every 0.48 host source are unchanged. A pending cell draws a skeleton and a failed one stays empty in every table and kanban cell (desktop, virtual and mobile); neither mounts its editor, and `Cell.valueSet`/`jsonValueSet` do nothing on them, so no paste, fill or drop writes over an undelivered value. Group counts and column statistics show "…" until values are ready; a banner says values are still loading after 3 s (`com.labre.database.values.loading`) and, on error, that they could not be loaded (`com.labre.database.values.error`) with Retry (`com.labre.resource.status.retry`, the existing word) when the source offers `retryValues`. New exports in `@labre/data-view`: `CellStatus`, `ValuesState`, `ValuesStatus`, `DataSourceHydration`, `cellStatusOf`, `valuesStateOf`, `valuesReady`, `valuesBannerOf`, `VALUES_READY`, `VALUES_SLOW_AFTER_MS`, `VALUES_PENDING_MARK`, `renderCellStatus`; `Cell`gains an optional`status# @labre/affine-block-database; `DataViewRendererConfig` an optional `viewPlaceholder`.

  Rows that are documents: a hosted source overrides `rowsAreDocuments`, answers titles from its own store with `titleOf(rowId)` and returns the new `hostedTitleColumnConfig` from `propertyMetaGet('title')`: the title column keeps its `title` type and fixed rules, its value is a plain string drawn and edited by the plain-text cell, and no row's document is loaded to draw it.

  New keys, English fallbacks in `@labre/affine-block-database/translations` (`DATABASE_WORDINGS`, a new entry point): `com.labre.database.source-missing`, `com.labre.database.source-missing.hint`, `com.labre.database.values.loading` and `com.labre.database.values.error`.

- 651ffab: Databases are editable on mobile (ADR 0035 §1, B5): `ExternalDataSourceBase.readonly# @labre/affine-block-database is the store's read-only state alone and no longer adds `IS_MOBILE`. Editing goes through the touch renderers the table and kanban presets already ship (cell tap to edit, the mobile row and card menus, the mobile tag and date pickers); nothing new is drawn. Their touch targets grow to 44px: table rows and column headers, kanban cells and "add card", and the row and card ops through an invisible hit area that keeps their drawn size.
- 651ffab: Two additions for a host that backs a database with its own pages (ADR 0035, amendment of 2026-10-14). **The menu beside "New":** `DatabaseNewRowMenuExtension({ open })` (`@labre/affine/blocks/database`, identifier `DatabaseNewRowMenuProvider`) draws a chevron beside the "New" button of every view (table, kanban, gallery, list, calendar, inline and on the full page); a click calls `open({ anchor, blockId, viewId })` and the host draws its menu (its templates). "New" itself still adds a row through the source's `rowAdd`, where a host applies its default template. Absent or `null`, "New" is the single button it was. The chevron's label and tooltip is the new key `com.labre.database.new-record.more` ("Templates and options"); 44px on a coarse pointer. **A text column for hosted sources:** `hostedTextColumnConfig` (same entry) is data-view's plain-text preset (type `text`, a string value, the table's plain-text cell) offered by "+ property" and "Type" on a source that lists it in `getPropertyMetas` and answers it from `propertyMetaGet('text')`. The inline database does not offer it: its Text stays `rich-text`. No stored field changes.
- 651ffab: The `database` and `data-view` flags gate tooling, never a stored database (ADR 0009 amendment of 2026-10-14, ADR 0035 §5). The database view is split the callout's way: the new `DatabaseRenderViewExtension` (block view, flavour, `effects()`, the title band's link cell) is always registered, and `DatabaseViewExtension` keeps only the creation tooling under `database`: the slash entries, "+ view" / "Create …" in the views bar (through the new `DatabaseViewCreationIdentifier`; absent, the block sets the new data-view key `ViewCreationOffKey` on its source), and the host's `configure` of the block's "⋯" menu, so `viewManager.configure(DatabaseViewExtension, …)` still compiles. Same split for the data-view block: `DataViewRenderViewExtension` always on, `DataViewViewExtension` gated and empty. With `{ database: false, 'data-view': false }` a stored database renders with all its views, its cells stay editable and its rows open. A host that registers these extensions by hand (rather than through `getInternalViewExtensions`) must add the render halves.
- 651ffab: Database telemetry (ADR 0035 §12, B17), documented in the telemetry README's new "Databases" section with the boundary between the library's `Database*` events and the host's own `base.*`. New events, ids and closed vocabularies only, never a row id, a value, a title or a name: `DatabaseViewAdded { viewType, source: 'existing' | 'new' }` (the views bar's "+", once per gesture; "with a new source" reports `new` through `AddViewMenuContext.addView(type, source?)`, whose new parameter is optional), `DatabaseViewTypeChanged { fromViewType, toViewType }` (the Layout switch), `DatabaseGroupChanged { groupBy, propertyType? }` (every grouping menu, through `GroupTrait`), `DatabaseRowOpened { mode, newTab, rowKind }` (every preset's row open, gallery and list included, from the database block's `openDetailPanel` once B9's row-open request is built: the host's mode, `side` for the library's own peek or detail) and `DatabaseValuesLoadFailed { retryable }` (once per failure of a hosted source). Filters and sorts keep their historical `CreateDatabaseFilter` and `DatabaseSort*` series. `AddDatabaseView` is no longer emitted (replaced by `DatabaseViewAdded`); it and the never-emitted `CreateDatabaseView`, `ChangeDatabaseLayout` and `CreateDatabaseGroup` stay in `TelemetryEventMap`, deprecated. A host that forwards `track(event, props)` needs nothing; one that types an exhaustive `Record<keyof TelemetryEventMap, …>` adds the five keys. New in `@labre/data-view`: `DataViewEventTraceKey` (the tracer a database block gives its source), `traceViewEvent`. New in `@labre/affine-block-database`: `rowOpenedParams`.
- 651ffab: A stored database view whose mode has no preset here (a `timeline` from an import, a mode written by a newer client) renders as a table instead of throwing `Unknown view type` and blanking the whole database (ADR 0035 §6). `viewMetaGet` never throws: the database answers the table preset over the source's properties. Such a view reads the table's default settings, never rewrites its stored data (`SingleView.dataUpdate` is a no-op on it), keeps editable cells, and its tab says "Shown as a table" (`com.labre.data-view.view.shown-as-table`); its menu offers "Duplicate as table" (`com.labre.data-view.view.duplicate-as-table`) instead of rename, Edit View and Duplicate. New on `SingleView`: `shownAsFallback# @labre/affine-block-database; new in `@labre/data-view`: `duplicateAsShownPreset(manager, viewId)`and`./translations` (`DATA_VIEW_WORDINGS`). Calendar becomes render-only: a stored calendar view still renders and edits as a calendar and can still be switched to a table or a board, but no path creates one any more (the slash "Calendar View" entry is gone, `databaseBlockViews`, the list the views bar and Layout read, no longer holds calendar, and `databaseBlockViewConverts`drops the conversions into calendar). New exports:`databaseBlockRenderableViews`, `databaseBlockFallbackView`, `databaseBlockViewMetaGet(mode)`; `databaseBlockViewMap`has no prototype, so a mode named`constructor` falls back too. The view menu's Duplicate and Delete now read the toolbar's keys (`com.labre.toolbar.duplicate`, `com.labre.toolbar.delete`).
- 651ffab: The database view bar behaves like Notion's and a database can be shown as a full page (ADR 0035 B11, B13).

  - **View bar (core).** As many tabs as the width allows, the rest under "N more" (`com.labre.data-view.views-bar.more`, `{{count}}`), which lists the views without a tab. The current view always keeps its tab, in place of the last one that would have fitted. "+" is always drawn after the tabs (no longer only when every tab fits) and is the bar's only creation entry: "N more" no longer offers "Create …". On a phone the tabs, "N more" and "+" are 44px tall. The tab menu's wordings are keys now (`com.labre.data-view.views-bar.view-name`, `.edit-view`, `.move-left`, `.move-right`, `.add-view`). `component-overflow` takes a `pinned` item and passes the hidden indices to `renderMore` as a second argument. New registry `AddViewMenuExtension` / `AddViewMenuIdentifier`, filled by the bundle, never by a host: absent, "+" lists the creatable presets as before.
  - **Hosted sources.** `HostedDataSourceBase` gains `resolvesSources` and `sourceOf(sourceId)`, read-only.
  - **`@labre/core-database`.** `DatabaseEditorToolingViewExtension` gives "+" its source entries on a source that resolves sources: "On an existing source" (each source the views read, and the sources of its database that the host's `DataSourcePickerExtension` lists with no view yet) and "With a new source" when that picker has `createSource`; a view added on a source stores its `sourceId`, and its default data is derived from that source. `DatabaseEditorViewExtension` defines `<affine-database-page .store .extensions .hostBlockId>` (`DatabasePageHost`): it builds a page editor on the database document that draws the views' block alone, without its title row or the page root's chrome; the schema blocks and the note can be neither selected, deleted, moved nor inserted into, and nothing is written. New keys: `com.labre.database.add-view.existing-source`, `.new-source`, `.untitled-source`, `com.labre.database.page.host-missing`.

- 651ffab: A database's full page no longer writes into its note from the title, and the menu beside "New" can be offered per database (ADR 0035, amendment of 2026-10-14).

  - `<doc-title>` gains `bodyBlockId` (optional). Set to the database block a full page shows, Enter and ArrowDown leave the title for that block (the first cell of a table or kanban view, through the new `DatabaseBlockComponent.focusFirstCell()`) and never add a paragraph to the note. Unset, the title behaves as before.
  - `DatabaseNewRowMenuService` gains `canOpen?({ blockId, viewId })` (type `DatabaseNewRowMenuTarget`): the chevron beside "New" is drawn only where it returns `true`, asked at each render. Absent, every view keeps its chevron, as before.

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
  - @labre/data-view@0.49.0
  - @labre/affine-components@0.49.0
  - @labre/affine-shared@0.49.0
  - @labre/affine-model@0.49.0
  - @labre/affine-inline-preset@0.49.0
  - @labre/affine-inline-reference@0.49.0
  - @labre/affine-rich-text@0.49.0
  - @labre/affine-widget-drag-handle@0.49.0
  - @labre/affine-widget-slash-menu@0.49.0
  - @labre/affine-ext-loader@0.49.0
  - @labre/global@0.49.0
  - @labre/std@0.49.0
  - @labre/store@0.49.0

## 0.48.0

### Minor Changes

- 846e42c: The title band's chips are now the inline table's own cells (ADR 0035 §11, amended 2026-10-13): each value is drawn and edited by the cell renderer a table cell mounts for its type, with the table's look, in the page view and in the note header on the canvas. The checkbox toggles; a select or multi-select opens the table's tag menu, on the host's options only (no "Create", no option menu, no reordering, since the band cannot write a property's config); a date opens the table's date picker; a number, a progress and the text types open the table's inputs; a `link` or `url` is the database block's link cell. A number reads as in a table cell, unformatted unless `enable_database_number_formatting` is on, and a date reads `yyyy/MM/dd`. `TitleBandService` is unchanged: a committed value still goes through `set`, `null` for an emptied one, nothing for an unchanged one.

  `@labre/data-view` gains a cell outside any view: `createStandaloneCell(meta, source)`, the `<dv-standalone-cell>` element that owns the table's edit lifecycle, and `StandaloneCellMetaExtension(meta)` / `StandaloneCellMetaProvider` for a cell type a package above registers (the database block registers its link cell). `Property` gains an optional `dataCanSet` (absent means writable), and the tag menu's `onOptionsChange` becomes optional: absent, its options are fixed. The text cell no longer writes its old value back after Enter.

  Removed from the `doc-title` entry: `chipEditorKind` and `ChipEditorKind` (unused: the cell of each type decides what a click opens; no replacement). The key `com.labre.title-band.clear` is gone (the date picker's own Clear replaces it).

### Patch Changes

- Updated dependencies [846e42c]
- Updated dependencies [846e42c]
- Updated dependencies [846e42c]
  - @labre/affine-shared@0.48.0
  - @labre/data-view@0.48.0
  - @labre/affine-components@0.48.0
  - @labre/affine-inline-preset@0.48.0
  - @labre/affine-inline-reference@0.48.0
  - @labre/affine-rich-text@0.48.0
  - @labre/affine-widget-drag-handle@0.48.0
  - @labre/affine-widget-slash-menu@0.48.0
  - @labre/affine-ext-loader@0.48.0
  - @labre/affine-model@0.48.0
  - @labre/global@0.48.0
  - @labre/std@0.48.0
  - @labre/store@0.48.0

## 0.47.1

### Patch Changes

- Updated dependencies [d796aed]
  - @labre/affine-components@0.47.1
  - @labre/affine-shared@0.47.1
  - @labre/affine-widget-slash-menu@0.47.1
  - @labre/affine-widget-drag-handle@0.47.1
  - @labre/data-view@0.47.1
  - @labre/affine-inline-preset@0.47.1
  - @labre/affine-inline-reference@0.47.1
  - @labre/affine-rich-text@0.47.1
  - @labre/affine-ext-loader@0.47.1
  - @labre/affine-model@0.47.1
  - @labre/global@0.47.1
  - @labre/std@0.47.1
  - @labre/store@0.47.1

## 0.47.0

### Patch Changes

- Updated dependencies [9318a00]
- Updated dependencies [9318a00]
  - @labre/affine-shared@0.47.0
  - @labre/data-view@0.47.0
  - @labre/std@0.47.0
  - @labre/affine-components@0.47.0
  - @labre/affine-inline-preset@0.47.0
  - @labre/affine-inline-reference@0.47.0
  - @labre/affine-rich-text@0.47.0
  - @labre/affine-widget-drag-handle@0.47.0
  - @labre/affine-widget-slash-menu@0.47.0
  - @labre/affine-model@0.47.0
  - @labre/affine-ext-loader@0.47.0
  - @labre/global@0.47.0
  - @labre/store@0.47.0

## 0.46.2

### Patch Changes

- cc86d33: Links only open `http:`, `https:` and `mailto:` addresses (and scheme-less ones such as `example.com`, read as https). A link stored with any other scheme (`javascript:`, `data:`, `vbscript:`, `file:`, also when spelled with mixed case, spaces or control characters) still shows its text but renders no href and opens nothing: the inline link, its hover preview, the bookmark and the GitHub, YouTube, Loom and Figma embed cards, footnote URL references, the database link cell and the canvas element link button. The Markdown import drops the link mark of such a link and keeps its text. Nothing stored is rewritten. New export `isSafeLinkUrl(url)` in `@labre/affine-shared/utils`, the predicate every one of these sites calls.
- Updated dependencies [cc86d33]
  - @labre/affine-shared@0.46.2
  - @labre/affine-components@0.46.2
  - @labre/data-view@0.46.2
  - @labre/affine-inline-preset@0.46.2
  - @labre/affine-inline-reference@0.46.2
  - @labre/affine-rich-text@0.46.2
  - @labre/affine-widget-drag-handle@0.46.2
  - @labre/affine-widget-slash-menu@0.46.2
  - @labre/affine-ext-loader@0.46.2
  - @labre/affine-model@0.46.2
  - @labre/global@0.46.2
  - @labre/std@0.46.2
  - @labre/store@0.46.2

## 0.46.1

### Patch Changes

- @labre/affine-widget-drag-handle@0.46.1
- @labre/affine-components@0.46.1
- @labre/data-view@0.46.1
- @labre/affine-ext-loader@0.46.1
- @labre/affine-inline-preset@0.46.1
- @labre/affine-inline-reference@0.46.1
- @labre/affine-model@0.46.1
- @labre/affine-rich-text@0.46.1
- @labre/affine-shared@0.46.1
- @labre/affine-widget-slash-menu@0.46.1
- @labre/global@0.46.1
- @labre/std@0.46.1
- @labre/store@0.46.1

## 0.46.0

### Patch Changes

- Updated dependencies [f076627]
  - @labre/affine-shared@0.46.0
  - @labre/affine-components@0.46.0
  - @labre/data-view@0.46.0
  - @labre/affine-inline-preset@0.46.0
  - @labre/affine-inline-reference@0.46.0
  - @labre/affine-rich-text@0.46.0
  - @labre/affine-widget-drag-handle@0.46.0
  - @labre/affine-widget-slash-menu@0.46.0
  - @labre/affine-ext-loader@0.46.0
  - @labre/affine-model@0.46.0
  - @labre/global@0.46.0
  - @labre/std@0.46.0
  - @labre/store@0.46.0

## 0.45.1

### Patch Changes

- Updated dependencies [ffe75a2]
  - @labre/affine-shared@0.45.1
  - @labre/affine-widget-drag-handle@0.45.1
  - @labre/affine-components@0.45.1
  - @labre/data-view@0.45.1
  - @labre/affine-inline-preset@0.45.1
  - @labre/affine-inline-reference@0.45.1
  - @labre/affine-rich-text@0.45.1
  - @labre/affine-widget-slash-menu@0.45.1
  - @labre/affine-ext-loader@0.45.1
  - @labre/affine-model@0.45.1
  - @labre/global@0.45.1
  - @labre/std@0.45.1
  - @labre/store@0.45.1

## 0.45.0

### Patch Changes

- Updated dependencies [aab35cf]
- Updated dependencies [bfce95b]
- Updated dependencies [77998d4]
  - @labre/affine-shared@0.45.0
  - @labre/data-view@0.45.0
  - @labre/affine-components@0.45.0
  - @labre/std@0.45.0
  - @labre/affine-widget-drag-handle@0.45.0
  - @labre/affine-inline-preset@0.45.0
  - @labre/affine-inline-reference@0.45.0
  - @labre/affine-rich-text@0.45.0
  - @labre/affine-widget-slash-menu@0.45.0
  - @labre/affine-model@0.45.0
  - @labre/affine-ext-loader@0.45.0
  - @labre/global@0.45.0
  - @labre/store@0.45.0

## 0.44.0

### Patch Changes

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
- Updated dependencies [2908a50]
- Updated dependencies [dfc4baa]
- Updated dependencies [4d12815]
- Updated dependencies [b6dc00a]
  - @labre/affine-shared@0.44.0
  - @labre/std@0.44.0
  - @labre/affine-model@0.44.0
  - @labre/affine-components@0.44.0
  - @labre/affine-inline-preset@0.44.0
  - @labre/affine-rich-text@0.44.0
  - @labre/affine-widget-drag-handle@0.44.0
  - @labre/data-view@0.44.0
  - @labre/affine-inline-reference@0.44.0
  - @labre/affine-widget-slash-menu@0.44.0
  - @labre/affine-ext-loader@0.44.0
  - @labre/global@0.44.0
  - @labre/store@0.44.0

## 0.43.1

### Patch Changes

- Updated dependencies [2602909]
  - @labre/affine-shared@0.43.1
  - @labre/affine-model@0.43.1
  - @labre/affine-components@0.43.1
  - @labre/data-view@0.43.1
  - @labre/affine-inline-preset@0.43.1
  - @labre/affine-inline-reference@0.43.1
  - @labre/affine-rich-text@0.43.1
  - @labre/affine-widget-drag-handle@0.43.1
  - @labre/affine-widget-slash-menu@0.43.1
  - @labre/affine-ext-loader@0.43.1
  - @labre/global@0.43.1
  - @labre/std@0.43.1
  - @labre/store@0.43.1

## 0.43.0

### Patch Changes

- Updated dependencies [da68dbb]
- Updated dependencies [8f54236]
- Updated dependencies [f1a4af7]
- Updated dependencies [8a927dd]
  - @labre/affine-shared@0.43.0
  - @labre/affine-components@0.43.0
  - @labre/affine-widget-slash-menu@0.43.0
  - @labre/data-view@0.43.0
  - @labre/affine-inline-preset@0.43.0
  - @labre/affine-inline-reference@0.43.0
  - @labre/affine-rich-text@0.43.0
  - @labre/affine-widget-drag-handle@0.43.0
  - @labre/affine-ext-loader@0.43.0
  - @labre/affine-model@0.43.0
  - @labre/global@0.43.0
  - @labre/std@0.43.0
  - @labre/store@0.43.0

## 0.42.0

### Patch Changes

- Updated dependencies [87ef822]
- Updated dependencies [f294deb]
- Updated dependencies [911d143]
- Updated dependencies [0dcd69b]
- Updated dependencies [4899136]
- Updated dependencies [2f5c621]
- Updated dependencies [911d143]
- Updated dependencies [48213e7]
- Updated dependencies [512ab39]
- Updated dependencies [f5acc9b]
- Updated dependencies [7437481]
- Updated dependencies [2e179bb]
- Updated dependencies [911d143]
- Updated dependencies [4f5faa3]
- Updated dependencies [f3f412a]
- Updated dependencies [f6ece47]
- Updated dependencies [e2f6ca5]
- Updated dependencies [d1851b1]
- Updated dependencies [5a8ec30]
- Updated dependencies [549056e]
- Updated dependencies [2bb7318]
- Updated dependencies [c73b25f]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [55d9f13]
  - @labre/std@0.42.0
  - @labre/affine-model@0.42.0
  - @labre/affine-shared@0.42.0
  - @labre/store@0.42.0
  - @labre/affine-inline-preset@0.42.0
  - @labre/affine-components@0.42.0
  - @labre/global@0.42.0
  - @labre/data-view@0.42.0
  - @labre/affine-inline-reference@0.42.0
  - @labre/affine-rich-text@0.42.0
  - @labre/affine-widget-drag-handle@0.42.0
  - @labre/affine-widget-slash-menu@0.42.0
  - @labre/affine-ext-loader@0.42.0

## 0.41.0

### Patch Changes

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
  - @labre/affine-shared@0.41.0
  - @labre/affine-widget-drag-handle@0.41.0
  - @labre/affine-widget-slash-menu@0.41.0
  - @labre/std@0.41.0
  - @labre/affine-components@0.41.0
  - @labre/affine-rich-text@0.41.0
  - @labre/affine-inline-preset@0.41.0
  - @labre/affine-inline-reference@0.41.0
  - @labre/data-view@0.41.0
  - @labre/affine-model@0.41.0
  - @labre/affine-ext-loader@0.41.0
  - @labre/global@0.41.0
  - @labre/store@0.41.0

## 0.40.0

### Patch Changes

- Updated dependencies [5b41d83]
- Updated dependencies [95ff0a5]
- Updated dependencies [95ff0a5]
  - @labre/affine-inline-preset@0.40.0
  - @labre/affine-shared@0.40.0
  - @labre/affine-components@0.40.0
  - @labre/data-view@0.40.0
  - @labre/affine-inline-reference@0.40.0
  - @labre/affine-rich-text@0.40.0
  - @labre/affine-widget-drag-handle@0.40.0
  - @labre/affine-widget-slash-menu@0.40.0
  - @labre/affine-ext-loader@0.40.0
  - @labre/affine-model@0.40.0
  - @labre/global@0.40.0
  - @labre/std@0.40.0
  - @labre/store@0.40.0

## 0.39.3

### Patch Changes

- Updated dependencies [070e1ec]
  - @labre/affine-components@0.39.3
  - @labre/affine-widget-drag-handle@0.39.3
  - @labre/data-view@0.39.3
  - @labre/affine-inline-preset@0.39.3
  - @labre/affine-inline-reference@0.39.3
  - @labre/affine-rich-text@0.39.3
  - @labre/affine-widget-slash-menu@0.39.3
  - @labre/affine-ext-loader@0.39.3
  - @labre/affine-model@0.39.3
  - @labre/affine-shared@0.39.3
  - @labre/global@0.39.3
  - @labre/std@0.39.3
  - @labre/store@0.39.3

## 0.39.2

### Patch Changes

- Updated dependencies [07b47b8]
  - @labre/affine-shared@0.39.2
  - @labre/affine-components@0.39.2
  - @labre/data-view@0.39.2
  - @labre/affine-inline-preset@0.39.2
  - @labre/affine-inline-reference@0.39.2
  - @labre/affine-rich-text@0.39.2
  - @labre/affine-widget-drag-handle@0.39.2
  - @labre/affine-widget-slash-menu@0.39.2
  - @labre/affine-ext-loader@0.39.2
  - @labre/affine-model@0.39.2
  - @labre/global@0.39.2
  - @labre/std@0.39.2
  - @labre/store@0.39.2

## 0.39.1

### Patch Changes

- 186cd6d: Pasting into a database text cell whose inline range cannot be resolved no
  longer swallows the clipboard silently: the cell now lets the default paste
  path act instead of cancelling the event with nothing inserted. The cell's
  clipboard listeners are also removed with the capture flag they were added
  with, so they no longer leak on disconnect. A regression test pins that a
  property of any type added from the Table view shows up in it immediately.
- Updated dependencies [00eab3d]
  - @labre/affine-model@0.39.1
  - @labre/affine-components@0.39.1
  - @labre/affine-inline-preset@0.39.1
  - @labre/affine-inline-reference@0.39.1
  - @labre/affine-rich-text@0.39.1
  - @labre/affine-shared@0.39.1
  - @labre/affine-widget-drag-handle@0.39.1
  - @labre/data-view@0.39.1
  - @labre/affine-widget-slash-menu@0.39.1
  - @labre/affine-ext-loader@0.39.1
  - @labre/global@0.39.1
  - @labre/std@0.39.1
  - @labre/store@0.39.1

## 0.39.0

### Patch Changes

- @labre/affine-components@0.39.0
- @labre/data-view@0.39.0
- @labre/affine-ext-loader@0.39.0
- @labre/affine-inline-preset@0.39.0
- @labre/affine-inline-reference@0.39.0
- @labre/affine-model@0.39.0
- @labre/affine-rich-text@0.39.0
- @labre/affine-shared@0.39.0
- @labre/affine-widget-drag-handle@0.39.0
- @labre/affine-widget-slash-menu@0.39.0
- @labre/global@0.39.0
- @labre/std@0.39.0
- @labre/store@0.39.0

## 0.38.2

### Patch Changes

- Updated dependencies [0ffa45b]
  - @labre/std@0.38.2
  - @labre/affine-components@0.38.2
  - @labre/data-view@0.38.2
  - @labre/affine-inline-preset@0.38.2
  - @labre/affine-inline-reference@0.38.2
  - @labre/affine-model@0.38.2
  - @labre/affine-rich-text@0.38.2
  - @labre/affine-shared@0.38.2
  - @labre/affine-widget-drag-handle@0.38.2
  - @labre/affine-widget-slash-menu@0.38.2
  - @labre/affine-ext-loader@0.38.2
  - @labre/global@0.38.2
  - @labre/store@0.38.2

## 0.38.1

### Patch Changes

- @labre/affine-components@0.38.1
- @labre/data-view@0.38.1
- @labre/affine-ext-loader@0.38.1
- @labre/affine-inline-preset@0.38.1
- @labre/affine-inline-reference@0.38.1
- @labre/affine-model@0.38.1
- @labre/affine-rich-text@0.38.1
- @labre/affine-shared@0.38.1
- @labre/affine-widget-drag-handle@0.38.1
- @labre/affine-widget-slash-menu@0.38.1
- @labre/global@0.38.1
- @labre/std@0.38.1
- @labre/store@0.38.1

## 0.38.0

### Patch Changes

- Updated dependencies [6a7c31a]
- Updated dependencies [6aa0081]
  - @labre/affine-model@0.38.0
  - @labre/affine-shared@0.38.0
  - @labre/affine-widget-drag-handle@0.38.0
  - @labre/affine-components@0.38.0
  - @labre/affine-inline-preset@0.38.0
  - @labre/affine-inline-reference@0.38.0
  - @labre/affine-rich-text@0.38.0
  - @labre/data-view@0.38.0
  - @labre/affine-widget-slash-menu@0.38.0
  - @labre/affine-ext-loader@0.38.0
  - @labre/global@0.38.0
  - @labre/std@0.38.0
  - @labre/store@0.38.0

## 0.37.0

### Patch Changes

- @labre/affine-widget-drag-handle@0.37.0
- @labre/affine-components@0.37.0
- @labre/data-view@0.37.0
- @labre/affine-ext-loader@0.37.0
- @labre/affine-inline-preset@0.37.0
- @labre/affine-inline-reference@0.37.0
- @labre/affine-model@0.37.0
- @labre/affine-rich-text@0.37.0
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
  - @labre/affine-shared@0.36.0
  - @labre/std@0.36.0
  - @labre/affine-model@0.36.0
  - @labre/data-view@0.36.0
  - @labre/affine-inline-preset@0.36.0
  - @labre/affine-inline-reference@0.36.0
  - @labre/affine-rich-text@0.36.0
  - @labre/affine-widget-drag-handle@0.36.0
  - @labre/affine-widget-slash-menu@0.36.0
  - @labre/affine-ext-loader@0.36.0
  - @labre/global@0.36.0
  - @labre/store@0.36.0

## 0.35.0

### Patch Changes

- Updated dependencies [ea5d249]
- Updated dependencies [de3560d]
- Updated dependencies [7f09608]
- Updated dependencies [cf0d8a1]
  - @labre/affine-components@0.35.0
  - @labre/affine-shared@0.35.0
  - @labre/std@0.35.0
  - @labre/affine-model@0.35.0
  - @labre/data-view@0.35.0
  - @labre/affine-inline-preset@0.35.0
  - @labre/affine-inline-reference@0.35.0
  - @labre/affine-rich-text@0.35.0
  - @labre/affine-widget-drag-handle@0.35.0
  - @labre/affine-widget-slash-menu@0.35.0
  - @labre/affine-ext-loader@0.35.0
  - @labre/global@0.35.0
  - @labre/store@0.35.0

## 0.34.2

### Patch Changes

- @labre/affine-components@0.34.2
- @labre/data-view@0.34.2
- @labre/affine-ext-loader@0.34.2
- @labre/affine-inline-preset@0.34.2
- @labre/affine-inline-reference@0.34.2
- @labre/affine-model@0.34.2
- @labre/affine-rich-text@0.34.2
- @labre/affine-shared@0.34.2
- @labre/affine-widget-drag-handle@0.34.2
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
  - @labre/affine-components@0.34.1
  - @labre/affine-inline-preset@0.34.1
  - @labre/affine-inline-reference@0.34.1
  - @labre/affine-rich-text@0.34.1
  - @labre/affine-shared@0.34.1
  - @labre/affine-widget-drag-handle@0.34.1
  - @labre/data-view@0.34.1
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
  - @labre/affine-components@0.34.0
  - @labre/affine-inline-reference@0.34.0
  - @labre/affine-widget-slash-menu@0.34.0
  - @labre/data-view@0.34.0
  - @labre/affine-inline-preset@0.34.0
  - @labre/affine-model@0.34.0
  - @labre/affine-rich-text@0.34.0
  - @labre/affine-widget-drag-handle@0.34.0
  - @labre/affine-ext-loader@0.34.0
  - @labre/global@0.34.0
  - @labre/store@0.34.0

## 0.33.0

### Patch Changes

- Updated dependencies [3fbf69c]
- Updated dependencies [f929e12]
- Updated dependencies [13360cd]
- Updated dependencies [c03090c]
- Updated dependencies [32e4d45]
- Updated dependencies [139d77b]
- Updated dependencies [6bba40c]
- Updated dependencies [a8325bb]
- Updated dependencies [ff19911]
- Updated dependencies [b03132c]
- Updated dependencies [48049d6]
- Updated dependencies [7136db0]
- Updated dependencies [5737a56]
- Updated dependencies [168617d]
- Updated dependencies [9022c92]
- Updated dependencies [edfaba2]
- Updated dependencies [e42e0c0]
- Updated dependencies [256ee0b]
- Updated dependencies [4a3b26e]
- Updated dependencies [48c3b52]
- Updated dependencies [6a20738]
- Updated dependencies [f09f9a3]
  - @labre/affine-components@0.33.0
  - @labre/affine-shared@0.33.0
  - @labre/affine-model@0.33.0
  - @labre/std@0.33.0
  - @labre/affine-widget-drag-handle@0.33.0
  - @labre/data-view@0.33.0
  - @labre/affine-inline-preset@0.33.0
  - @labre/affine-inline-reference@0.33.0
  - @labre/affine-rich-text@0.33.0
  - @labre/affine-widget-slash-menu@0.33.0
  - @labre/affine-ext-loader@0.33.0
  - @labre/global@0.33.0
  - @labre/store@0.33.0

## 0.32.0

### Patch Changes

- 8ded589: A database can now be read as a month

  Until now a database offered two shapes: a table and a kanban board. Neither
  of them answers the question a transformation roadmap asks first — what is
  happening in March? A calendar view now sits beside them: pick it from the
  slash menu ("Calendar View"), from the view switcher, or convert an existing
  table or kanban into one and keep its filters and sort.

  The view maps one date property to the grid and, optionally, a second one to
  close a range, so a workstream that runs from the 4th to the 19th is drawn as
  a single bar across the weeks it spans rather than as a dot on its start day.
  Cards can be dragged from one day to another (a range keeps its length), a
  range can be stretched by its edges, and clicking an empty day creates a row
  already dated. Months are navigated with the arrows or the "Today" button.

  Hosts can feed the same grid from outside the document by registering a
  `CalendarExternalSourceProvider`; the editor ships none, so a standalone
  playground simply shows the database's own rows.

- acbec17: A link pasted into a database cell no longer swallows the sentence around it

  Pasting into a title or rich-text cell was all-or-nothing: if the whole
  clipboard happened to parse as a URL the entire paste became one link,
  otherwise nothing was linked at all. So `docs:https://example.com` arrived as
  flat text with a dead address in it, and `(https://example.com).` became a link
  that quietly included the closing bracket and the full stop.

  The paste is now read segment by segment: prose stays prose, addresses become
  links, and the punctuation hugging an address stays outside it. A paste that is
  nothing but a single address still resolves to a linked doc when it points at
  one, exactly as before. Title cells also claim the paste before the document
  clipboard sees it, so a paste there can no longer leak into the page.

- 9bf1d3e: Enter on a database title no longer leaves a phantom record behind

  Validating the title of a database with Enter — the one gesture everybody makes
  after typing a name — prepended a row to the table. The user got a title and an
  empty record they never asked for, at the top of their data, and the field kept
  the caret so nothing signalled what had happened.

  Enter now does what it looks like it does: it commits the title and leaves the
  field. Adding a record stays where it belongs, on the "+" affordances of the
  view. An Enter that only confirms an IME composition is still ignored, as
  before.

- Updated dependencies [832c793]
- Updated dependencies [c5c07b9]
- Updated dependencies [a2b7c44]
- Updated dependencies [ff5f060]
- Updated dependencies [1b59f3c]
- Updated dependencies [41ab595]
- Updated dependencies [0bfc872]
- Updated dependencies [8ded589]
- Updated dependencies [50ab9ae]
- Updated dependencies [f832f27]
- Updated dependencies [9e23b5b]
- Updated dependencies [a3aa598]
- Updated dependencies [90a9168]
- Updated dependencies [6417a2f]
- Updated dependencies [9ffab42]
- Updated dependencies [c6eac56]
- Updated dependencies [d797f9a]
- Updated dependencies [9fde974]
- Updated dependencies [d360f72]
- Updated dependencies [50ab9ae]
- Updated dependencies [6264dfc]
- Updated dependencies [c2e1020]
- Updated dependencies [463989f]
- Updated dependencies [ceb2761]
- Updated dependencies [751ac44]
- Updated dependencies [54488cd]
- Updated dependencies [9453013]
- Updated dependencies [b746d6b]
- Updated dependencies [5ac0c68]
- Updated dependencies [1fa46c1]
- Updated dependencies [d8eb24a]
- Updated dependencies [0473dcb]
- Updated dependencies [5b6e9bb]
- Updated dependencies [492bac6]
- Updated dependencies [72b334c]
- Updated dependencies [fc52023]
- Updated dependencies [30580db]
- Updated dependencies [08e9b24]
- Updated dependencies [5076cb8]
- Updated dependencies [3c5c97e]
- Updated dependencies [9cf65a2]
- Updated dependencies [7c10406]
- Updated dependencies [02797b5]
- Updated dependencies [413fe7b]
- Updated dependencies [724ed1c]
- Updated dependencies [c7612da]
- Updated dependencies [0ddfd47]
- Updated dependencies [3639562]
- Updated dependencies [5d16745]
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
- Updated dependencies [fad4c08]
- Updated dependencies [7b66d8d]
- Updated dependencies [4bb44ef]
- Updated dependencies [30061cb]
- Updated dependencies [77b0100]
- Updated dependencies [8d33c60]
- Updated dependencies [7a3458a]
  - @labre/std@0.32.0
  - @labre/affine-shared@0.32.0
  - @labre/affine-widget-drag-handle@0.32.0
  - @labre/store@0.32.0
  - @labre/affine-components@0.32.0
  - @labre/data-view@0.32.0
  - @labre/affine-model@0.32.0
  - @labre/affine-inline-preset@0.32.0
  - @labre/global@0.32.0
  - @labre/affine-widget-slash-menu@0.32.0
  - @labre/affine-inline-reference@0.32.0
  - @labre/affine-rich-text@0.32.0
  - @labre/affine-ext-loader@0.32.0

## 0.31.0

### Patch Changes

- Updated dependencies [6a663b6]
  - @labre/store@0.31.0
  - @labre/affine-components@0.31.0
  - @labre/data-view@0.31.0
  - @labre/affine-ext-loader@0.31.0
  - @labre/affine-inline-preset@0.31.0
  - @labre/affine-inline-reference@0.31.0
  - @labre/affine-model@0.31.0
  - @labre/affine-rich-text@0.31.0
  - @labre/affine-shared@0.31.0
  - @labre/affine-widget-drag-handle@0.31.0
  - @labre/affine-widget-slash-menu@0.31.0
  - @labre/std@0.31.0
  - @labre/global@0.31.0

## 0.30.2

### Patch Changes

- @labre/affine-components@0.30.2
- @labre/data-view@0.30.2
- @labre/affine-ext-loader@0.30.2
- @labre/affine-inline-preset@0.30.2
- @labre/affine-inline-reference@0.30.2
- @labre/affine-model@0.30.2
- @labre/affine-rich-text@0.30.2
- @labre/affine-shared@0.30.2
- @labre/affine-widget-drag-handle@0.30.2
- @labre/affine-widget-slash-menu@0.30.2
- @labre/global@0.30.2
- @labre/std@0.30.2
- @labre/store@0.30.2

## 0.30.1

### Patch Changes

- @labre/affine-components@0.30.1
- @labre/data-view@0.30.1
- @labre/affine-ext-loader@0.30.1
- @labre/affine-inline-preset@0.30.1
- @labre/affine-inline-reference@0.30.1
- @labre/affine-model@0.30.1
- @labre/affine-rich-text@0.30.1
- @labre/affine-shared@0.30.1
- @labre/affine-widget-drag-handle@0.30.1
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
  - @labre/affine-components@0.30.0
  - @labre/data-view@0.30.0
  - @labre/affine-inline-preset@0.30.0
  - @labre/affine-inline-reference@0.30.0
  - @labre/affine-rich-text@0.30.0
  - @labre/affine-shared@0.30.0
  - @labre/affine-widget-drag-handle@0.30.0
  - @labre/affine-widget-slash-menu@0.30.0
  - @labre/affine-ext-loader@0.30.0
  - @labre/global@0.30.0
  - @labre/store@0.30.0

## 0.29.1

### Patch Changes

- @labre/affine-components@0.29.1
- @labre/data-view@0.29.1
- @labre/affine-ext-loader@0.29.1
- @labre/affine-inline-preset@0.29.1
- @labre/affine-inline-reference@0.29.1
- @labre/affine-model@0.29.1
- @labre/affine-rich-text@0.29.1
- @labre/affine-shared@0.29.1
- @labre/affine-widget-drag-handle@0.29.1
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
  - @labre/affine-components@0.29.0
  - @labre/data-view@0.29.0
  - @labre/affine-inline-preset@0.29.0
  - @labre/affine-inline-reference@0.29.0
  - @labre/affine-rich-text@0.29.0
  - @labre/affine-widget-drag-handle@0.29.0
  - @labre/affine-widget-slash-menu@0.29.0
  - @labre/affine-model@0.29.0
  - @labre/affine-ext-loader@0.29.0
  - @labre/global@0.29.0
  - @labre/store@0.29.0

## 0.28.0

### Minor Changes

- 1cd6c92: Add `ExternalDataSourceBase` and a rebuildable, disposable database source
  (closes #22).

  Hosts that back an `affine:database` with their own collection (via
  `DatabaseDataSourceProvider`) previously had to reimplement the whole
  `DataSourceBase` (~33 abstract members). They can now extend
  **`ExternalDataSourceBase`**, which keeps the view config in the model blob and
  implements all the generic machinery — view manager / metas / converts, view-data
  CRUD, feature flags, readonly, and the reactive plumbing. A concrete source only
  provides a small synchronous data contract (`getRows`, `getCellValue`,
  `getProperty*`, `getPropertyMetas`) plus the mutations, and calls the protected
  `invalidate()` from its own change observers to refresh the view. The inline blob
  source (`DatabaseBlockDataSource`) now extends this base, so it keeps exercising
  every shared code path.

  `DataSourceBase` gains an overridable `dispose()`. The database block now holds a
  _reference_ to its source: it rebuilds (and disposes the old one) whenever
  `externalSourceId` changes — covering promote-swap, detach, import and re-point —
  and disposes on disconnect, ending the observer leak. The block never couples the
  source's lifecycle to its own (a source may be embedded in several blocks).

### Patch Changes

- Updated dependencies [1cd6c92]
- Updated dependencies [65cc055]
  - @labre/data-view@0.28.0
  - @labre/std@0.28.0
  - @labre/affine-components@0.28.0
  - @labre/affine-inline-preset@0.28.0
  - @labre/affine-inline-reference@0.28.0
  - @labre/affine-model@0.28.0
  - @labre/affine-rich-text@0.28.0
  - @labre/affine-shared@0.28.0
  - @labre/affine-widget-drag-handle@0.28.0
  - @labre/affine-widget-slash-menu@0.28.0
  - @labre/affine-ext-loader@0.28.0
  - @labre/global@0.28.0
  - @labre/store@0.28.0

## 0.27.0

### Patch Changes

- 14ef3e7: feat(database): export databaseBlockViews (view metas) for external DataSources

  An external `DataSource` (the seam from #18) must populate `viewMetas` with the
  table + kanban `ViewMeta`, exactly as the inline `DatabaseBlockDataSource` does
  via `viewMetas = databaseBlockViews`. Those metas were defined in `./views` but
  not re-exported from the package index, so host apps couldn't reach them.

  Re-export `./views` from the package surface — `databaseBlockViews`,
  `databaseBlockViewMap`, `databaseBlockViewConverts` are now importable. No
  behavior change to the inline block.

- Updated dependencies [91f6397]
  - @labre/std@0.27.0
  - @labre/affine-components@0.27.0
  - @labre/data-view@0.27.0
  - @labre/affine-inline-preset@0.27.0
  - @labre/affine-inline-reference@0.27.0
  - @labre/affine-model@0.27.0
  - @labre/affine-rich-text@0.27.0
  - @labre/affine-shared@0.27.0
  - @labre/affine-widget-drag-handle@0.27.0
  - @labre/affine-widget-slash-menu@0.27.0
  - @labre/affine-ext-loader@0.27.0
  - @labre/global@0.27.0
  - @labre/store@0.27.0

## 0.26.0

### Minor Changes

- 8960a6c: feat(database): pluggable DataSource for affine:database (injection seam)

  The inline database block (`affine:database`) always built its own
  `DatabaseBlockDataSource`, so a host app could not back it with an external
  source. This adds a minimal, backward-compatible injection seam:

  - New optional model prop `externalSourceId?: string` (schema version 3 → 4;
    no runtime migration — optional prop with a default).
  - New `DatabaseDataSourceProvider` identifier (exported from
    `@labre/affine-block-database`). When a host registers it **and** the block
    carries an `externalSourceId`, the block renders via the injected source.

  With no provider registered and no `externalSourceId`, behavior is identical to
  before. Persistence stays entirely host-side.

### Patch Changes

- Updated dependencies [8960a6c]
- Updated dependencies [6795191]
  - @labre/affine-model@0.26.0
  - @labre/affine-components@0.26.0
  - @labre/affine-inline-preset@0.26.0
  - @labre/affine-inline-reference@0.26.0
  - @labre/affine-rich-text@0.26.0
  - @labre/affine-shared@0.26.0
  - @labre/affine-widget-drag-handle@0.26.0
  - @labre/data-view@0.26.0
  - @labre/affine-widget-slash-menu@0.26.0
  - @labre/affine-ext-loader@0.26.0
  - @labre/global@0.26.0
  - @labre/std@0.26.0
  - @labre/store@0.26.0

## 0.25.0

### Minor Changes

- 8960a6c: feat(database): pluggable DataSource for affine:database (injection seam)

  The inline database block (`affine:database`) always built its own
  `DatabaseBlockDataSource`, so a host app could not back it with an external
  source. This adds a minimal, backward-compatible injection seam:

  - New optional model prop `externalSourceId?: string` (schema version 3 → 4;
    no runtime migration — optional prop with a default).
  - New `DatabaseDataSourceProvider` identifier (exported from
    `@labre/affine-block-database`). When a host registers it **and** the block
    carries an `externalSourceId`, the block renders via the injected source.

  With no provider registered and no `externalSourceId`, behavior is identical to
  before. Persistence stays entirely host-side.

### Patch Changes

- Updated dependencies [8960a6c]
- Updated dependencies [6795191]
  - @labre/affine-model@0.25.0
  - @labre/affine-components@0.25.0
  - @labre/affine-inline-preset@0.25.0
  - @labre/affine-inline-reference@0.25.0
  - @labre/affine-rich-text@0.25.0
  - @labre/affine-shared@0.25.0
  - @labre/affine-widget-drag-handle@0.25.0
  - @labre/data-view@0.25.0
  - @labre/affine-widget-slash-menu@0.25.0
  - @labre/affine-ext-loader@0.25.0
  - @labre/global@0.25.0
  - @labre/std@0.25.0
  - @labre/store@0.25.0

## 0.24.0

### Patch Changes

- @labre/affine-components@0.24.0
- @labre/data-view@0.24.0
- @labre/affine-ext-loader@0.24.0
- @labre/affine-inline-preset@0.24.0
- @labre/affine-inline-reference@0.24.0
- @labre/affine-model@0.24.0
- @labre/affine-rich-text@0.24.0
- @labre/affine-shared@0.24.0
- @labre/affine-widget-drag-handle@0.24.0
- @labre/affine-widget-slash-menu@0.24.0
- @labre/global@0.24.0
- @labre/std@0.24.0
- @labre/store@0.24.0

## 0.23.3

### Patch Changes

- Updated dependencies
  - @labre/affine-shared@0.23.3
  - @labre/affine-components@0.23.3
  - @labre/data-view@0.23.3
  - @labre/affine-inline-preset@0.23.3
  - @labre/affine-inline-reference@0.23.3
  - @labre/affine-rich-text@0.23.3
  - @labre/affine-widget-drag-handle@0.23.3
  - @labre/affine-widget-slash-menu@0.23.3
  - @labre/affine-ext-loader@0.23.3
  - @labre/affine-model@0.23.3
  - @labre/global@0.23.3
  - @labre/std@0.23.3
  - @labre/store@0.23.3

## 0.23.2

### Patch Changes

- Updated dependencies [ee682da]
  - @labre/affine-shared@0.23.2
  - @labre/affine-components@0.23.2
  - @labre/data-view@0.23.2
  - @labre/affine-inline-preset@0.23.2
  - @labre/affine-inline-reference@0.23.2
  - @labre/affine-rich-text@0.23.2
  - @labre/affine-widget-drag-handle@0.23.2
  - @labre/affine-widget-slash-menu@0.23.2
  - @labre/affine-ext-loader@0.23.2
  - @labre/affine-model@0.23.2
  - @labre/global@0.23.2
  - @labre/std@0.23.2
  - @labre/store@0.23.2

## 0.23.1

### Patch Changes

- Updated dependencies [1beb60e]
  - @labre/affine-shared@0.23.1
  - @labre/affine-components@0.23.1
  - @labre/data-view@0.23.1
  - @labre/affine-inline-preset@0.23.1
  - @labre/affine-inline-reference@0.23.1
  - @labre/affine-rich-text@0.23.1
  - @labre/affine-widget-drag-handle@0.23.1
  - @labre/affine-widget-slash-menu@0.23.1
  - @labre/affine-ext-loader@0.23.1
  - @labre/affine-model@0.23.1
  - @labre/global@0.23.1
  - @labre/std@0.23.1
  - @labre/store@0.23.1

## 0.23.0

### Patch Changes

- Updated dependencies [9014c87]
- Updated dependencies [c775151]
  - @labre/affine-model@0.23.0
  - @labre/affine-shared@0.23.0
  - @labre/affine-components@0.23.0
  - @labre/affine-inline-preset@0.23.0
  - @labre/affine-inline-reference@0.23.0
  - @labre/affine-rich-text@0.23.0
  - @labre/affine-widget-drag-handle@0.23.0
  - @labre/data-view@0.23.0
  - @labre/affine-widget-slash-menu@0.23.0
  - @labre/affine-ext-loader@0.23.0
  - @labre/global@0.23.0
  - @labre/std@0.23.0
  - @labre/store@0.23.0
