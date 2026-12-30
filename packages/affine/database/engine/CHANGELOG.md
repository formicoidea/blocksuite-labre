# @labre/data-view

## 6.0.0

### Minor Changes

- f23b469: Totals under a number or rollup column keep its currency, percent and decimals, in the host's language, and a grouped table no longer breaks on the total of a rollup column. Number cells are shown, typed and pasted in the host's language instead of the browser's. This applies where `enable_database_number_formatting` is on. Whatever the flag, "1,5" pasted in a number column under a language that writes a point is read as 1.5, no longer as 15. Hosts can set the new optional `numberFormat` on a rollup's number, pass `numberFormat` and `locale` to `columnTotal`, and write a number of their own with `formatTotal` and `readNumberFormat` (`@labre/affine/data-view/calculations`).
- f23b469: Support an editor in a narrow side panel beside another one.

  - `placeArtefact(std, command, point)` in `@labre/affine/host-panels` drops an artefact of a host's catalogue where the pointer is.
  - A shape, a mind map or a template dragged from the canvas toolbar and released outside its editor, or over another editor laid on it, is no longer created: the drag is cancelled and the cursor says so.
  - Placing an artefact on the canvas is one undo step: the first undo moved it to the centre of the view, a second one removed it.
  - The list view and the time series follow the width of their container, not of the window.

### Patch Changes

- f23b469: The rest of the editor's chrome follows the dark theme: the phone panel's Embed and GitHub icons, the collapsed note's chevron, the embed cards' loading and error pictures, the canvas previews of a new note and a new frame, the Templates panel's spinner and scrollbar, the outline viewer's headings, the equation editor's confirm mark and the shadows of the database cards and floating panels now read theme tokens. In light, the code block's line numbers turn to the secondary grey they were meant to have; the rest looks as before.

  **Breaking change.** `@formicoidea/labre-core/components/icons` no longer exports `HighLightDuotoneIcon`. Import `HighLightDuotoneIcon` from `@blocksuite/icons/lit` instead. The unused custom element `affine-database-new-record-preview` is no longer registered.

- Updated dependencies [f23b469]
  - @labre/affine-components@6.0.0
  - @labre/affine-model@6.0.0
  - @labre/affine-shared@6.0.0
  - @labre/global@6.0.0
  - @labre/std@6.0.0
  - @labre/store@6.0.0

## 5.7.0

### Minor Changes

- 42f50cc: Expose the tag list below Type in a local single-select property's menu. Editors can rename, recolour or recategorise unused tags even when the database has no rows.
- 3e64245: Single-select options can carry an optional `group` (`todo`, `doing`, `done`). Pickers and board titles let users edit categories, and conversion to a hosted source forwards option colours and categories.
- 3e64245: Hosted views can show, hide, reorder, sort and filter workspace properties. Hosts can initialize writable values on new rows from those filters.

### Patch Changes

- Updated dependencies [3e64245]
- Updated dependencies [42f50cc]
  - @labre/affine-shared@5.7.0
  - @labre/affine-components@5.7.0
  - @labre/affine-model@5.7.0
  - @labre/global@5.7.0
  - @labre/std@5.7.0
  - @labre/store@5.7.0

## 5.6.0

### Minor Changes

- 62b106b: A Node host can draw the charts of a view as the editor does: `@labre/affine/data-view/chart-option` exports `chartOption`, its input types, the default colours, the map's home framing and its offline outline, with no Lit, DOM or stylesheet.
- 24e53f9: Hosts can reuse chart compatibility and configuration rules from `@labre/affine/data-view/calculations` in Node and workers without loading the editor.
- 6f8afa2: A formula that writes linked pages in a text (`join(prop("Projects"), ", ")`) gives their names instead of their ids, with the words of a relation's chips: "Untitled", and "No access" for a page the reader may not open. A host that evaluates formulas itself passes `pageName` in the formula context or in `FormulaReaderKey`; without it the id is written, as before. Names can change or repeat: a formula that compares pages compares `id()`, not the text of `join`.
- e08ed04: A Node host can group the rows of a view and total its columns as the editor does: `@labre/affine/data-view/calculations` exports `groupRows` and `columnTotal`. The hiding and the order of a date group set in one time zone now apply for readers in another.
- 9d169fb: Hosts can open a base's property menu, new-property menu and sort panel, and list, write and read its number formats, from `@labre/affine/data-view`: `popPropertyMenu`, `propertyMenuItems`, `popNewPropertyMenu`, `inputConfig`, `typeConfig`, `dateModeConfig`, `typeSettingsConfig`, `popSortRoot`, `numberFormats`, `NumberFormatSchema`, `formatNumber`, `parseNumber` and `propertyPresets`.
- d397e1b: Add a Mini app database view. Hosts opt in with `MiniAppConfigExtension({ views: true, pick, renderBody })` and connect each import to its view's source. Stored views stay readable without a host.

  Mini app blocks, views and insertion menus share a monochrome window icon. A view takes the imported title and follows replacements until renamed.

  The view keeps interaction and full screen on one row. Its optional menu offers replacement and a host-provided withdrawal action.

### Patch Changes

- d487285: A gesture that makes a board over a source with only text to group by adds a "Status" select to it, with three options, and groups by it. `createBoardProperty` and `addViewWithBoardProperty` hold the rule, for a host that adds its own view menu.
- 7460efd: A date without time is the same calendar day for every reader: a line chart no longer moves it to the day before for a reader east of the chart's time zone, and a "before" or "after" condition means the day its author picked. `calculateChartRows` also takes such a date as `YYYY-MM-DD`. Dates with a time are unchanged.
- e792706: A text, number, date, link or progress cell writes only what its reader changed, when it is left (a text or a number at each pause in typing too): an untouched cell no longer writes over a colleague's value, an edit is no longer lost when the document closes, the view changes or the row leaves the screen, and nothing is written to a deleted row. An empty progress cell opened then left stays empty. A data source that extends `DatabaseBlockDataSource` and overrides `getRows()` must override the new `rowDeleted()` as well.
- e792706: A date picker, tag menu or page picker closes with its cell when the view or the document goes away.
- 2f4600a: Charts use the host font and repaint when it loads. Bar charts reserve space for formatted value labels at the edge of the plot.
  Line charts label actual periods in the source time zone and centre a single observation on its own date.
- badc531: Escape closes the list of rows opened from a chart's point when the focus is in that list, gives the focus back to the chart or the table row it was opened from, and goes no further. The key left the list open and reached the page.
- 47a18c6: Repaint charts and maps when the active editor theme changes, keeping the current map position and zoom.
- 49fb545: The title of a date group, and its name in a kanban card's "Move To" menu, name its months in the editor's language, and a month kept whole no longer reads "Next 30 days" beside the group of that name. The same menu reads "30 - 39" for a group of numbers and "Checked" or "Unchecked" for a checkbox, no longer "3" and "true".
- 803555b: The menus say what they are to a screen reader: the menu and its name, its entries, the ones that are checked (`menuitemradio`, `menuitemcheckbox`), the highlighted one, and a sub-menu that is open. A menu without a title or a search takes the name of the button it opened from, else "Options" (`com.labre.context-menu.name`). `menu.action` takes `multiple` for a list in which several entries can be selected at once. The two decimals buttons of a number's format measure 44 pixels on a touch screen, unchanged with a mouse.
- e792706: A number cell opens on its exact value, no longer on the rounded text it is displayed with, so leaving it no longer rounds the stored number. 0 opens as 0.
- 76012e7: Renaming an option of a select writes its name once, when the field is left with Enter or a click elsewhere, instead of at each letter, and Escape gives the old name back: in a cell, in the title band and on the title of a board's column. A page locked meanwhile takes no name. `menu.input` takes `cancelOnEscape` for a field that works this way, and `onRemove`, called when the field leaves the page; without them, nothing changes.
- 2745317: A select option stored without a colour, or with one no browser reads, is drawn with its name on a neutral chip in a cell, the tag menu, a group title and a filter. Without a colour, its cell threw and stayed empty. The document is not rewritten.
- f256b40: A progress value stays on one line: in a narrow column or panel the bar shrinks first, and only a value wider than its cell ends in an ellipsis. A negative value draws an empty bar instead of a full one.
- 8bb77e1: The "⋯" of an option and the "×" of a picked one are buttons the keyboard reaches: Tab from the field goes to the menu of the option the arrows selected, Enter opens it, and the focus comes back once it closes. Two wordings to translate: `com.labre.data-view.tag.edit-option` and `com.labre.data-view.tag.remove`.
- b90d814: Leaving a table cell closes the cell that was edited, even when a row was added above it meanwhile.
- 2761fdf: A row dragged to the top or bottom edge of the page scrolls the table, as a card does in a board, and the drop line follows the rows that pass under the pointer. A row could only be dropped among the rows in view when it was picked up. A drag that the browser cancels stops there: nothing moves, and the preview goes away.
- 92ccf28: The tools of a base's view (filter, sort, search, options, New) go to a second line in a column narrower than them, instead of past its edge.
- 0890e6a: Keys typed in one go on a selected cell of the virtual table (behind its flag) all land, after its view was mounted again.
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
  - @labre/global@5.6.0

## 5.5.1

### Patch Changes

- f9b9010: A data-view cell that was never set no longer breaks the view: an empty multi-select or progress cell used to throw in the view's search, the table copy, the detail panel and the "Count empty" statistics. Nothing is written to the document.
- Updated dependencies [4aa60d2]
- Updated dependencies [b0d7aa6]
- Updated dependencies [910f591]
  - @labre/affine-shared@5.5.1
  - @labre/affine-components@5.5.1
  - @labre/affine-model@5.5.1
  - @labre/global@5.5.1
  - @labre/std@5.5.1
  - @labre/store@5.5.1

## 5.5.0

### Minor Changes

- 633bd04: Calculate counts and numeric measures over a complete, filtered view, with
  optional grouping and contributing row ids. Hosts can signal incomplete or
  unavailable inputs to withhold results and existing table and group counts.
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
  - @labre/affine-shared@5.5.0
  - @labre/affine-components@5.5.0
  - @labre/affine-model@5.5.0
  - @labre/global@5.5.0
  - @labre/std@5.5.0
  - @labre/store@5.5.0

## 5.4.0

### Patch Changes

- Updated dependencies [f29dd5c]
  - @labre/affine-components@5.4.0
  - @labre/affine-model@5.4.0
  - @labre/affine-shared@5.4.0
  - @labre/global@5.4.0
  - @labre/std@5.4.0
  - @labre/store@5.4.0

## 5.3.2

### Patch Changes

- Updated dependencies [968412a]
- Updated dependencies [68eb194]
- Updated dependencies [b8b2315]
  - @labre/std@5.3.2
  - @labre/affine-shared@5.3.2
  - @labre/affine-components@5.3.2
  - @labre/affine-model@5.3.2
  - @labre/global@5.3.2
  - @labre/store@5.3.2

## 5.3.1

### Patch Changes

- 1c7afba: On a phone, a tap on a base row's title cell left in editing without the focus (after "+", Escape, a tap elsewhere or the keyboard dismissed) gives its editor the focus back, so what is typed next is no longer lost; while the title is edited, its editor also takes the room of the hidden "Open" chip (labre#1321).
  - @labre/affine-components@5.3.1
  - @labre/affine-model@5.3.1
  - @labre/affine-shared@5.3.1
  - @labre/global@5.3.1
  - @labre/std@5.3.1
  - @labre/store@5.3.1

## 5.3.0

### Minor Changes

- dcde63d: Show reactive page icons beside hosted row titles in tables, galleries, lists and boards. Hosts can supply rowIconOf, changeRowIcon and canChangeRowIcon to display icons and open their own picker.

### Patch Changes

- Updated dependencies [dcde63d]
  - @labre/affine-components@5.3.0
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

- @labre/affine-components@5.2.0
- @labre/affine-model@5.2.0
- @labre/affine-shared@5.2.0
- @labre/global@5.2.0
- @labre/std@5.2.0
- @labre/store@5.2.0

## 5.1.0

### Patch Changes

- Updated dependencies [ed62500]
  - @labre/affine-shared@5.1.0
  - @labre/affine-model@5.1.0
  - @labre/affine-components@5.1.0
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
- Updated dependencies [3824afb]
- Updated dependencies [83f4bb2]
  - @labre/affine-model@4.12.0
  - @labre/affine-shared@4.12.0
  - @labre/affine-components@4.12.0
  - @labre/global@4.12.0
  - @labre/std@4.12.0
  - @labre/store@4.12.0

## 4.11.0

### Minor Changes

- 05a6ccc: A data source can now keep its rows: writable, not deletable (issue #763). Set the optional `rowsDeleteLocked$` signal on your `DataSource` (or override it on a subclass of `HostedDataSourceBase`); absent or `false`, nothing changes. This answers the request for a `rowsDeletable$` signal with the convention of its siblings `rowsLocked$` and `propertiesLocked$` (absent means allowed). While it is `true`, no row or card menu draws its delete entry, « Delete Cards » leaves the group menus, Delete and Backspace on selected rows or cards do nothing, a cut of selected rows copies without removing them, and `SingleView.rowsDelete` and `Row.delete` call no `rowDelete`. Adding rows and editing cells are unchanged.
- ce29ba4: A host may put its own actions under a database view whose source cannot be read (issue #758): `DataSourcePickerService.unreadableViewAction?(view)` receives the view, its source, its database and the reason (`'missing'`, `'trashed'`, `'not-open'`, `'unshared'`), and answers a signal of `{ hint?, actions }`. At most two buttons are drawn, in the host's order, under the same status: `pick` lists the host's sources of the block's database (every database with `crossDatabaseViews`) and re-points the view through `placeView`, `create` names a new source and calls `createSource` in the block's database, `run` is the host's own. `null`, or no method, keeps the 4.10 notices; a non-null answer whose actions are all filtered out draws no button and still replaces "Connect a source". Never drawn on a read-only document; the status stays the one live region.

  Two deviations from the issue's text: `pick` places with gesture `'connect'` and the view's `viewId`, not `'change-source'`; and the buttons are drawn alike, with no primary variant (the host's order is the emphasis).

  `@labre/affine-database-engine` exports three keyboard helpers from its root entry: `activateOnEnterOrSpace`, `keyboardOpener` and `popupTargetReturningFocus`.

### Patch Changes

- Updated dependencies [af6689a]
- Updated dependencies [ce29ba4]
  - @labre/global@4.11.0
  - @labre/affine-shared@4.11.0
  - @labre/affine-components@4.11.0
  - @labre/affine-model@4.11.0
  - @labre/std@4.11.0
  - @labre/store@4.11.0

## 4.10.0

### Patch Changes

- @labre/affine-components@4.10.0
- @labre/affine-model@4.10.0
- @labre/affine-shared@4.10.0
- @labre/global@4.10.0
- @labre/std@4.10.0
- @labre/store@4.10.0

## 4.9.0

### Patch Changes

- 7fdf502: "Insert left" and "Insert right" in a column's menu now ask for the property type, as the header's "+" does, and add the column only once a type is picked; the record detail's "Add property" opens the same type picker.
- 429d2d4: In a base's table on a phone, the frozen title column now takes at most half the table's visible width (its stored width is unchanged and shows again on a wider screen), so the next columns stay visible when the table scrolls sideways. A cell that enters editing scrolls itself beside the frozen title instead of being edited under it.
- 8b487f9: Typing on a selected table cell respects readonly: a readonly view or column no longer enters the edit mode, and keys typed just before the store turned readonly are not written. A Backspace typed in a fast burst, before the cell's editor opens, now removes the last key instead of being lost, and a date typed at once on a date cell is kept after Escape.
- Updated dependencies [b28f9e0]
- Updated dependencies [bff537a]
- Updated dependencies [bb2c36b]
- Updated dependencies [37b0fca]
  - @labre/affine-shared@4.9.0
  - @labre/std@4.9.0
  - @labre/affine-components@4.9.0
  - @labre/affine-model@4.9.0
  - @labre/global@4.9.0
  - @labre/store@4.9.0

## 4.8.1

### Patch Changes

- @labre/affine-components@4.8.1
- @labre/affine-model@4.8.1
- @labre/affine-shared@4.8.1
- @labre/global@4.8.1
- @labre/std@4.8.1
- @labre/store@4.8.1

## 4.8.0

### Patch Changes

- d923fac: On a phone, the table header's "+" asks for the column's type first, as on a computer: dismissing the sheet creates nothing, and the column is added only once a type is picked. The database chrome also names parts a host's end-to-end specs reach: `dv-view-settings` (the view settings menu or sheet), `dv-view-properties` (its "Properties" entry), `dv-property-name` (a property's name field, through a new optional `testId` on `menu.input`), `tag-select-input` and `tag-select-create` (the phone "Tags" sheet's field and its "Create" entry).
- c40b037: Typing fast on a selected table cell keeps every key: the keys pressed before the cell's editor takes the focus are no longer dropped, and the first key is no longer written on its own.
- Updated dependencies [b687138]
- Updated dependencies [2564768]
  - @labre/affine-shared@4.8.0
  - @labre/std@4.8.0
  - @labre/affine-components@4.8.0
  - @labre/affine-model@4.8.0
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

- Updated dependencies [3c11be6]
  - @labre/affine-model@4.7.0
  - @labre/affine-components@4.7.0
  - @labre/affine-shared@4.7.0
  - @labre/global@4.7.0
  - @labre/std@4.7.0
  - @labre/store@4.7.0

## 4.6.1

### Patch Changes

- 2e4cad5: Recette of 4.6.0 in the Labre app:

  - The phone table row's « … » is named (`com.labre.toolbar.more`, no new key), as « Open » and the discussion bubble are.
  - On the desktop table, a title set to wrap ends its first line before the discussion bubble once the bubble slides left on hover, as a one-line title already did.
  - @labre/affine-components@4.6.1
  - @labre/affine-model@4.6.1
  - @labre/affine-shared@4.6.1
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

- 8eebb3b: Recette of 4.5.0 in the Labre app:

  - « Wrap text » now wraps the plain-text cell, which is the text and title columns of a hosted source; its editor stays a one-line input.
  - When the column does not wrap, that cell ends in a visible ellipsis instead of cutting a letter.
  - The phone table row gets a « … » beside « Open », opening the row menu (Open, Discuss, Delete), so the menu no longer depends on a long press.
  - A table view whose stored header names no current property as its title column (created before a hosted source loaded, or before its source changed) now falls back to the source's title. Its rows had lost the open and « … » buttons. Nothing is written.
  - A long title on a phone kanban card stops before the card's two buttons.
  - The sort pill and its menu read the host language: `com.labre.data-view.sort.count` (no new key) replaces the literal « 1 Sort » / « N Sorts », and « Add sort » and « Delete » were always English.
  - @labre/affine-components@4.6.0
  - @labre/affine-model@4.6.0
  - @labre/affine-shared@4.6.0
  - @labre/global@4.6.0
  - @labre/std@4.6.0
  - @labre/store@4.6.0

## 4.5.0

### Minor Changes

- 0473985: Database views: "Discuss" in every row and card menu (table, kanban, gallery, list), right after "Open", through the existing `ThreadMarksExtension` seam; not drawn when the host registers none. A row that is a block is sent as a `block` target, a row that is a document as the new `doc` target (`targetType: 'doc'`, `docId` and `targetId` the row), offered only when the host registers the seam with `docTargets: true`. Gallery and list rows now show the table's open and "⋯" pair, "⋯" opening the row menu (open, discuss, insert before/after, delete). `THREAD_DISCUSS` and `truncateThreadExcerpt` are now also exported from `@labre/affine-shared/services`.
- 03bc39d: Table views: « Wrap text » per column, in the column menu next to « Hide In View ». Off by default: a cell holds one line ending in an ellipsis (title, rich text, link and chip cells used to wrap and grow the row; every existing table now shows one line per cell until a column is switched on). Stored as `wrap: true` in the view's column entry (ADR 0035 amendment of 2026-12-01); a table no longer drops keys it does not know when it rewrites a column. New key: `com.labre.data-view.property.wrap` ("Wrap text").

### Patch Changes

- Updated dependencies [0473985]
  - @labre/affine-shared@4.5.0
  - @labre/affine-components@4.5.0
  - @labre/affine-model@4.5.0
  - @labre/global@4.5.0
  - @labre/std@4.5.0
  - @labre/store@4.5.0

## 4.4.0

### Minor Changes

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

- 9416f0c: A database cell edit is saved when its editor closes, not one frame later.
  The number, text, date, progress and link editors hand their value over on
  exit one animation frame later (`valueSetNextTick`); an editor removed in
  the exit's task (a host closing the document and disposing of its store)
  left that frame behind, so the write ran after the store was released,
  threw `store … is disposed`, and the edit was lost. The cell now writes the
  pending value as it leaves the DOM, once, and the frame never runs; a
  deferred write is also dropped if the cell turned readonly meanwhile. While
  the editor stays mounted the write still waits for the next frame. If that
  write throws (a host that disposed of the store before removing the
  editor), the element's teardown still runs.
- fa1fb74: A shortcut typed in a database view's search field now stays in the field
  (#730, upstream toeverything/AFFiNE#15900): Ctrl/Cmd+A selects the search
  text instead of selecting every row of the table, and Ctrl/Cmd+Z undoes the
  typing instead of undoing the document. Every key typed in a text field of
  the view toolbar, the views bar or the quick-setting bar is the field's,
  Escape excepted: from a search field opened with the mouse, Escape still
  reaches the page, as before. Shortcuts typed on a toolbar control (not a
  field) still go through to the editor.

  Hosts: a document-level shortcut of your own (Ctrl/Cmd+K, Ctrl+S) no longer
  fires while the caret is in one of these fields, since the keydown stops at
  the bar; listen in the capture phase if one must still fire there.

- fa1fb74: In a table view sorted by a column, typing into a selected cell no longer
  makes its row jump away (#739, upstream toeverything/AFFiNE#15915): the
  first key enters the edit mode and freezes the row order before it is
  written, so the row stays where it was and the cell keeps editing. Before,
  the first letter was written while the rows were still sorted live, the row
  moved to its new place and the editor was left on the row that took its
  place. Tag cells (select, multi-select), which open their picker instead of
  writing the key, are unchanged.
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
  - @labre/affine-model@4.4.0
  - @labre/global@4.4.0

## 4.3.0

### Patch Changes

- Updated dependencies [bba6fbd]
  - @labre/affine-components@4.3.0
  - @labre/affine-model@4.3.0
  - @labre/affine-shared@4.3.0
  - @labre/global@4.3.0
  - @labre/std@4.3.0
  - @labre/store@4.3.0

## 4.2.0

### Minor Changes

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

- 1f98095: The table's "+" column now opens the property type picker, as the virtual
  table, the properties list and the record detail already did: the column is
  created only once a type is picked, and Escape or a click outside creates and
  writes nothing.

  The title editor that follows opens on the column the gesture added, once it
  is drawn, never on "the last column next frame". A host whose data source
  applies the add asynchronously (it reads its server first) saw the previous
  column's editor open. The same wait now covers "Insert left / right" (classic,
  virtual and mobile tables), the mobile "+" and the properties list's "New
  property"; if the property never arrives, nothing opens.

  `editLastColumnTitle` of `<affine-database-column-header>` is gone (no caller
  in the library); `editColumnTitle(id)` opens the editor of one column.

- 5a66cd7: A title band chip can create options without offering "Rename" (issue #710):
  `TitleBandProperty` gains an optional `optionEdits` (`'create'` or
  `'create-rename'`, absent reading `'create-rename'` as before), read when the
  property is `dataWritable`. With `'create'`, the tag menu keeps "Create" and
  draws no option menu, for options whose id is their label. `TagOptionEdits`
  gains `'create'` (append-only).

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
  - @labre/std@4.2.0
  - @labre/affine-shared@4.2.0
  - @labre/affine-components@4.2.0
  - @labre/affine-model@4.2.0
  - @labre/global@4.2.0
  - @labre/store@4.2.0

## 4.1.0

### Minor Changes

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
  shown (`ViewManagerBase.currentViewId# @labre/data-view reads past a stale id).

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
  nor `readonly# @labre/data-view, both older than this change.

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

### Patch Changes

- 1d9baf6: `BlockStdScope.getView(flavour)` now answers `null` for a flavour with no registered view, as its `BlockViewType | null` type always said; it answered `undefined` (#682). The same holds for the other public reads typed `| null` that passed the optional service lookup through: `CodeBlockComponent.notificationService`, `EmbedIframeBlockComponent.notificationService`, `DefaultTool.interactivity`, `DataSourceBase.serviceGet` and `SingleViewBase.serviceGet` (which delegates to it), `ViewportLayoutPainter.getPainter`, `CitationService.docModeService` and `.telemetryService`, `ToolbarContext.telemetryProvider`. Code written against the declared types (a truthiness test, `?.`, `??`, `!= null`, `=== null`, `!== null`) is unaffected or now correct; a comparison with `=== undefined`, which the types never allowed for, no longer matches. `std.getOptional(...)` itself is unchanged.
- bd9ba02: No entry of a menu of a base is out of reach any more in a short window, with
  the mouse and with the keyboard. Menus are placed `fixed` against the window:
  on a short page (a base of three rows opened on its full page) a column menu
  ran past the bottom edge and its last entries ("Duplicate", "Delete") could
  not be reached. This predates the release (4.0.0 behaves the same).

  - Every menu opened with `popMenu`, with the default placement or a caller's
    own middleware, and every nested sub-menu, is capped at the room on the side
    it opens on when its content is taller, and then scrolls inside itself; a
    menu that fits carries no cap and no scroll. A menu that fits by less than
    8px is capped and scrolls by those few pixels. The field it opens on (a
    shown search, a column's name) stays in view above the list, covering the
    panel's top padding.
  - The arrow keys, down and up, scroll the highlighted entry wholly into view,
    below the field stuck at the top; nothing else scrolls a panel: not the
    pointer, not a sub-menu closing, not a click in a margin. The menu does not
    wrap and has no Home or End.
  - The tag selector of a select or multi-select cell caps its options list at
    the room its field leaves, the field staying in view, and its arrows bring
    the selected option into view (they wrap). The date picker of a date cell
    shifts to stay inside the window; with no room on either side it covers its
    cell, and a window shorter than the calendar still cuts its bottom.
  - New exports of `@labre/affine-components/context-menu`, for the base's own
    popups: `capToRoom`, `scrollDeltaToShow`, `scrollViewOf`, `WINDOW_PADDING`.

  Not covered: a scrolled page under the library's own lockfile. There,
  `@floating-ui/utils` 0.2.9 counts `container-type` as making a containing
  block (Chrome does not), and a popup opened on an inline base in a scrolled
  page lands off its anchor, outside the window. `@floating-ui/utils` 0.2.11 and
  later fix it, within the `^0.2.9` range `@floating-ui/dom` asks for; a host
  that resolves one of them (Labre resolves 0.2.11) does not have the defect.

  Nothing stored, no seam, no new key.

- Updated dependencies [6d7a084]
- Updated dependencies [84c6752]
- Updated dependencies [55d12e4]
- Updated dependencies [f92920b]
- Updated dependencies [1d9baf6]
- Updated dependencies [f54c196]
- Updated dependencies [bd9ba02]
- Updated dependencies [810c0ed]
  - @labre/affine-components@4.1.0
  - @labre/affine-shared@4.1.0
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
- Updated dependencies [a5a067f]
- Updated dependencies [1ede10d]
  - @labre/store@4.0.0
  - @labre/affine-shared@4.0.0
  - @labre/affine-components@4.0.0
  - @labre/affine-model@4.0.0
  - @labre/std@4.0.0
  - @labre/global@4.0.0

## 3.5.0

### Patch Changes

- d19e52a: A database cell whose stored value does not match its column (after a type change, an import, or a peer on another version) now reads as the column's default instead of `undefined`, so the cell renders and readers get a value of the expected type. The stored value is left untouched: nothing is written when the cell is read (#656). A shape a reader still reads is kept as stored: a rich-text cell stored as a plain string keeps its text when edited, converted, exported as JSON or copied by drag-to-fill (as a source or a target, in the table and the virtual table). `storedShapeIsReadable(type, value)` is exported for data sources that apply the same rule.
- d19e52a: A read-only database (a public share, a reader's view, a page in the trash) now opens its rows on desktop when they are pages and the host registered `DatabaseOpenRowExtension`: the table keeps its open button on the title column and a kanban card opens on a click, as the phone table already did. Editing stays off and opening writes nothing; without an opener, or over rows that are blocks, a read-only view behaves as before.
- d19e52a: A select or multi-select option whose name is empty or blank is now drawn as "Untitled" (new key `com.labre.data-view.tag.untitled`) in cells, in the tag menu (where typing it finds the option) and as a kanban group title, which keeps its height and opens its rename menu again. Display only: the stored option name is not changed. Hosts with their own catalogue add the new key (#657).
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
  - @labre/affine-model@3.5.0
  - @labre/global@3.5.0
  - @labre/store@3.5.0

## 3.4.0

### Patch Changes

- Updated dependencies [f0ccba0]
  - @labre/affine-components@3.4.0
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
  - @labre/affine-model@3.3.0
  - @labre/global@3.3.0
  - @labre/store@3.3.0

## 3.2.0

### Patch Changes

- @labre/affine-components@3.2.0
- @labre/affine-model@3.2.0
- @labre/affine-shared@3.2.0
- @labre/global@3.2.0
- @labre/std@3.2.0
- @labre/store@3.2.0

## 3.1.0

### Patch Changes

- Updated dependencies [6181857]
  - @labre/affine-shared@3.1.0
  - @labre/affine-components@3.1.0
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
  - @labre/affine-components@3.0.0
  - @labre/affine-model@3.0.0
  - @labre/std@3.0.0
  - @labre/store@3.0.0

## 2.5.0

### Patch Changes

- @labre/affine-components@2.5.0
- @labre/affine-model@2.5.0
- @labre/affine-shared@2.5.0
- @labre/global@2.5.0
- @labre/std@2.5.0
- @labre/store@2.5.0

## 2.4.1

### Patch Changes

- @labre/affine-components@2.4.1
- @labre/affine-model@2.4.1
- @labre/affine-shared@2.4.1
- @labre/global@2.4.1
- @labre/std@2.4.1
- @labre/store@2.4.1

## 2.4.0

### Patch Changes

- @labre/affine-components@2.4.0
- @labre/affine-model@2.4.0
- @labre/affine-shared@2.4.0
- @labre/global@2.4.0
- @labre/std@2.4.0
- @labre/store@2.4.0

## 2.3.3

### Patch Changes

- @labre/affine-components@2.3.3
- @labre/affine-model@2.3.3
- @labre/affine-shared@2.3.3
- @labre/global@2.3.3
- @labre/std@2.3.3
- @labre/store@2.3.3

## 2.3.2

### Patch Changes

- @labre/affine-components@2.3.2
- @labre/affine-model@2.3.2
- @labre/affine-shared@2.3.2
- @labre/global@2.3.2
- @labre/std@2.3.2
- @labre/store@2.3.2

## 2.3.1

### Patch Changes

- @labre/affine-components@2.3.1
- @labre/affine-model@2.3.1
- @labre/affine-shared@2.3.1
- @labre/global@2.3.1
- @labre/std@2.3.1
- @labre/store@2.3.1

## 2.3.0

### Patch Changes

- @labre/affine-components@2.3.0
- @labre/affine-model@2.3.0
- @labre/affine-shared@2.3.0
- @labre/global@2.3.0
- @labre/std@2.3.0
- @labre/store@2.3.0

## 2.2.1

### Patch Changes

- @labre/affine-components@2.2.1
- @labre/affine-model@2.2.1
- @labre/affine-shared@2.2.1
- @labre/global@2.2.1
- @labre/std@2.2.1
- @labre/store@2.2.1

## 2.2.0

### Patch Changes

- @labre/affine-components@2.2.0
- @labre/affine-model@2.2.0
- @labre/affine-shared@2.2.0
- @labre/global@2.2.0
- @labre/std@2.2.0
- @labre/store@2.2.0

## 2.1.3

### Patch Changes

- @labre/affine-components@2.1.3
- @labre/affine-model@2.1.3
- @labre/affine-shared@2.1.3
- @labre/global@2.1.3
- @labre/std@2.1.3
- @labre/store@2.1.3

## 2.1.2

### Patch Changes

- @labre/affine-components@2.1.2
- @labre/affine-model@2.1.2
- @labre/affine-shared@2.1.2
- @labre/global@2.1.2
- @labre/std@2.1.2
- @labre/store@2.1.2

## 2.1.1

### Patch Changes

- @labre/affine-components@2.1.1
- @labre/affine-model@2.1.1
- @labre/affine-shared@2.1.1
- @labre/global@2.1.1
- @labre/std@2.1.1
- @labre/store@2.1.1

## 2.1.0

### Patch Changes

- @labre/affine-components@2.1.0
- @labre/affine-model@2.1.0
- @labre/affine-shared@2.1.0
- @labre/global@2.1.0
- @labre/std@2.1.0
- @labre/store@2.1.0

## 2.0.1

### Patch Changes

- @labre/affine-components@2.0.1
- @labre/affine-model@2.0.1
- @labre/affine-shared@2.0.1
- @labre/global@2.0.1
- @labre/std@2.0.1
- @labre/store@2.0.1

## 2.0.0

### Patch Changes

- @labre/affine-components@2.0.0
- @labre/affine-model@2.0.0
- @labre/affine-shared@2.0.0
- @labre/global@2.0.0
- @labre/std@2.0.0
- @labre/store@2.0.0

## 1.1.0

### Patch Changes

- @labre/affine-components@1.1.0
- @labre/affine-model@1.1.0
- @labre/affine-shared@1.1.0
- @labre/global@1.1.0
- @labre/std@1.1.0
- @labre/store@1.1.0

## 1.0.0

### Patch Changes

- @labre/affine-components@1.0.0
- @labre/affine-model@1.0.0
- @labre/affine-shared@1.0.0
- @labre/global@1.0.0
- @labre/std@1.0.0
- @labre/store@1.0.0

## 0.61.0

### Patch Changes

- @labre/affine-components@0.61.0
- @labre/affine-model@0.61.0
- @labre/affine-shared@0.61.0
- @labre/global@0.61.0
- @labre/std@0.61.0
- @labre/store@0.61.0

## 0.60.0

### Patch Changes

- @labre/affine-components@0.60.0
- @labre/affine-model@0.60.0
- @labre/affine-shared@0.60.0
- @labre/global@0.60.0
- @labre/std@0.60.0
- @labre/store@0.60.0

## 0.59.0

### Patch Changes

- 8c10a71: The full-page database draws the host's page title: `<affine-database-page>` gains `heading` (an element, typically `<doc-title>` with its `bodyBlockId`) and renders it first in its own viewport, which is now the page's only scroller, so a long table no longer shows a second scrollbar inside the page. On that page the title sits on the view bar (no bottom padding under the title, no top margin or padding on the block), and a table view scrolls with the page in both directions: its column header sticks natively to the top (it no longer jumps while scrolling) and the title and the view bar stay in view sideways. The table's wrapper and scroller gain the stable classes `dv-table-wrapper` and `dv-table-scroll-container`, and the column header no longer offsets itself by script when a host makes it sticky. Without `heading`, the page renders as before; a host that wrapped the page in its own viewport should pass its title as `heading` instead.
  - @labre/affine-components@0.59.0
  - @labre/affine-model@0.59.0
  - @labre/affine-shared@0.59.0
  - @labre/global@0.59.0
  - @labre/std@0.59.0
  - @labre/store@0.59.0

## 0.58.0

### Patch Changes

- @labre/affine-components@0.57.0
- @labre/affine-model@0.57.0
- @labre/affine-shared@0.57.0
- @labre/global@0.57.0
- @labre/std@0.57.0
- @labre/store@0.57.0

## 0.56.0

### Patch Changes

- Updated dependencies [4b760e7]
  - @labre/store@0.56.0
  - @labre/affine-components@0.56.0
  - @labre/affine-model@0.56.0
  - @labre/affine-shared@0.56.0
  - @labre/std@0.56.0
  - @labre/global@0.56.0

## 0.55.0

### Minor Changes

- c213d34: Edit a base on a phone, after Notion's phone table. A tap on a table cell now edits it: up to 0.54 every tap threw before the cell could enter editing (the mobile table and kanban cells called the view logic's `setSelection` detached). Select, multi-select and date values are edited in the bottom sheet. The title column carries an "Open" chip (`com.labre.open-doc.open`, `data-testid="dv-row-open"`, also on the desktop row's open button) that opens the row through the root's detail panel, where the two floating ops used to cover the title; the row menu (Open, Delete) moved to a long press on the row. Filter and sort show in a phone's toolbar, 44px, their menus as sheets; the filter and sort bar follows the same rule as on a desktop instead of standing empty under every phone table. The toolbar's add button is a blue "+" on a phone (labelled `com.labre.data-view.new-page`), the footer row reads "+ New page" at 44px, and both open the row they add, as the desktop table does; the phone board's "+" does too. The header's "+" opens the "Property settings" sheet of the property it adds (it opened the previous last one) and is 44px. A tap on a kanban card, a gallery card or a list row opens the row on a phone instead of editing the value under the finger. Removed: `DATA_VIEW_NEW_RECORD_SHORT` (`com.labre.data-view.new-record.short`) from `@labre/data-view/translations`, now unused; the phone's "+" is labelled by `DATA_VIEW_NEW_PAGE`. No new key, no new seam, no stored format change.

### Patch Changes

- @labre/affine-components@0.55.0
- @labre/affine-model@0.55.0
- @labre/affine-shared@0.55.0
- @labre/global@0.55.0
- @labre/std@0.55.0
- @labre/store@0.55.0

## 0.54.0

### Patch Changes

- 5d40ad2: Dark canvas for the notations (ADR 0039). With `data-theme="dark"` the framework boards are no longer white cards: the paper and the inks drawn on it resolve at paint time through `NOTATION_NEUTRALS_DARK` and each framework's `NotationDarkPaletteExtension`, while the hues of every standard (EDGY's facets, the C4 ladder) stay as drawn. Nothing stored changes, a colour typed by hand is painted as stored, and the SVG export always paints light. New exports: `NOTATION_NEUTRALS_DARK` (`@labre/affine-shared/consts`), `NotationTint`, `notationColor`, `NotationDarkPaletteExtension` and `CanvasRenderer.withColorScheme` / `getInkColorValue` (`@labre/affine-block-surface`). The chrome's last hard-coded light colours (data-view drag bars, colour picker caption, menu input focus ring, scrollbar thumb, `@` menu mask, auto-connect navigator, auto-complete arrows, keyboard toolbar pressed state) now go through theme tokens.
- 5d40ad2: A base's "View settings" and "Property settings" sheets on a phone now speak the host's catalogue: every entry goes through a `com.labre.*` key, and "Done" (`com.labre.context-menu.done`) is translated on the sheet and on any sub-sheet it opens. A phone's sheet hangs from the body, out of the editor's DOM; its modal now provides the editor of the element it opens from (`PopupTarget.element`, optional, set by `popupTargetFromElement`). The view settings' "Layout" shows the preset's translated name, and the phone's column header reads the same property menu as the desktop's (`propertyMenuItems`).

  Reused keys: `com.labre.database.view-menu.layout` and `.group` (now declared by `@labre/data-view`, restated by the database editor), `com.labre.selection-pane.filter`, `com.labre.database.properties-panel.title`, `com.labre.data-view.views-bar.view-name`, `.move-left`, `.move-right`, `com.labre.toolbar.duplicate`, `.delete`. New keys: `com.labre.data-view.view-settings`, `.sort`, `.sort.count`, `.filter.count`, `.properties.shown`, `.property.settings`, `.property.name`, `.property.type-entry`, `.property.insert-left`, `.property.insert-right`. A sheet's "Done" is no longer cut to its first letters by a longer translation ("Terminé"): it takes the width it needs and the title stays centred. "Insert Left Column", "Insert Right Column", "Move Left" and "Move Right" read in sentence case on the phone.

- 5d40ad2: Base views on a phone. The mobile table scrolls sideways inside its own wrapper, the title column stays pinned and opaque, and the row actions no longer cover the title. A context menu on a phone (view settings, filter, sort) opens as a bottom action sheet over a scrim, and a tap on the scrim closes it. The view menu, search, "+ New" and "+ Add filter" are 44px under a coarse pointer. Search now shows on a phone; filter and sort were already in the view menu. "N more" and "+" no longer wrap over "+ Add filter". When the tabs and the tools do not fit side by side, the tools drop to their own line. The full-page base hides its own title row and narrows its margins to 24px under 640px. New keys: `com.labre.data-view.new-record`, `com.labre.data-view.new-record.short`, `com.labre.data-view.group.ungrouped`, `com.labre.data-view.filter.add`, `com.labre.data-view.search.placeholder`, `com.labre.data-view.search.clear-hint`. A base's empty title reads `com.labre.doc.untitled`. No stored format change.
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
  - @labre/affine-shared@0.54.0
  - @labre/affine-components@0.54.0
  - @labre/affine-model@0.54.0
  - @labre/global@0.54.0
  - @labre/std@0.54.0
  - @labre/store@0.54.0

## 0.53.0

### Patch Changes

- Updated dependencies [3d9e204]
  - @labre/affine-shared@0.53.0
  - @labre/affine-components@0.53.0
  - @labre/affine-model@0.53.0
  - @labre/global@0.53.0
  - @labre/std@0.53.0
  - @labre/store@0.53.0

## 0.52.0

### Patch Changes

- Updated dependencies [2124f31]
  - @labre/affine-shared@0.52.0
  - @labre/affine-components@0.52.0
  - @labre/affine-model@0.52.0
  - @labre/global@0.52.0
  - @labre/std@0.52.0
  - @labre/store@0.52.0

## 0.51.0

### Patch Changes

- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
  - @labre/affine-shared@0.51.0
  - @labre/affine-model@0.51.0
  - @labre/affine-components@0.51.0
  - @labre/global@0.51.0
  - @labre/std@0.51.0
  - @labre/store@0.51.0

## 0.50.0

### Minor Changes

- f3582d9: The database colour grid (a select option's colour, a conditional colour rule's, the kanban group header's) now pages like the canvas colour picker: the ten chip colours stay on the first page, then one page per framework whose tooling is on, its colours softened into chip colours that read in light and dark (ADR 0036 amendment of 2026-10-14, "framework pages"). A framework switched off offers no page; a colour picked from it keeps painting.

  - A softened colour is stored as one string, `color-mix(in srgb, #rrggbb NN%, var(--affine-v2-layer-background-primary))`: 30% of the framework colour, or, for a colour that is already pastel, the share that keeps its light look exactly. Every swatch carries primary text above WCAG AA in both themes (8.8:1 light, 5.4:1 dark at worst). A host theme must keep the `--affine-v2-layer-background-primary` name defined in both schemes (the Labre theme's `--affine-*` aliases do).
  - A conditional colour rule now paints such a value too, through a strict check of that exact shape (`isSoftenedChipColor`); any other unknown value is still refused. Picking a first-page colour writes exactly what it wrote before.
  - New exports from `@labre/data-view`: `softenedChipColor`, `isSoftenedChipColor`, `SOFTENED_BACKGROUND_TOKEN`, `SOFTENED_SHARE`, `PASTEL_MAX_SHARE`, `softenedFrameworkPalettes`, `selectOptionColorPages`, `DataViewColorCarousel` (`<dv-color-carousel>`, registered by `coreEffects`); `selectOptionColorGrid` and `TagSelectOptions` take an optional `std`. From `@labre/affine-components/color-picker`: `contributedFrameworkPalettes(std)`.
  - Every framework palette (`FrameworkPaletteExtension`) now registers in the page scope as well as the edgeless one, still from the flag-gated view extension.

- f3582d9: A database view can colour its rows and cards by a condition on their properties (conditional colours, ADR 0036).

  - `ViewBasicDataType` gains `colorRules?: DatabaseViewColorRule[]` (`{ id, color, filter }`, new exported types `DatabaseViewColorRule` and `DatabaseViewColorRuleFilter`). Optional and never written until a gesture adds a rule: no migration, a 0.49 client ignores and keeps it. The first rule that matches a row wins; `filter` is a view filter's own group shape, `color` a colour of the select options' palette.
  - Every table row, board card, gallery card and list row paints its rule's colour as a light background, in core, whatever the flags or bundles. Only a palette colour is painted; an unknown one paints nothing.
  - The view settings gain "Conditional colors", the rule editor made of the view filter's editor and the options' colour picker; the full page's "This view" lists it as the `'view-menu'` command `database.view.color-rules`.
  - A view template keeps the rules. `remapView` rewrites them through the property mapping, removes a rule that reads an ignored property, and counts it in the new `RemapDropped.colorRules`, for an import dialog to say so.
  - `evalFilter(filter, row, undecided?)` gains an optional third argument (default `true`, the previous behaviour). `selectOptionColorActions` is the select options' colour picker as menu entries. Seven new keys under `com.labre.data-view.color-rules`.

- f3582d9: A view's « Properties » list manages the properties, as in Notion, wherever it is drawn: the view options' "Properties" and the database's side panel (`affine-database-properties-panel`), for every view type, kanban, gallery and list included. A click on a row (not its eye, not its drag bar) opens the property's menu, the very one the table's column header opens: rename, type, hide in view, duplicate, delete. A last row « New property » adds one at the end of the source through the type picker, then opens its menu for the rename. Rename, type, duplicate, delete and add write the data source, so every view sees them; hiding and reordering stay per view. Read-only, the rows open nothing and « New property » is not drawn; the title keeps the header's rules (no type change, no hide, no delete). The menu is now one core builder, `propertyMenuItems(property, slots?)` / `popPropertyMenu(target, property, slots?)` in `data-view/src/core/common/property-menu.ts`, which the table header opens with its own entries (number format, filter, sort, insert, move) as slots; the header's menu is unchanged. `data-view-properties-setting` takes an optional `wording` (English without it), as do `popPropertiesSetting`, `typeConfig` and the menu builder; the table header resolves it from the editor. The menu's "Hide In View", "Duplicate" and "Delete", the "Property type" title and the popover's "Properties" now cross the translation seam ("Duplicate" and "Delete" reuse `com.labre.toolbar.{duplicate,delete}`; "Properties" reuses `com.labre.database.properties-panel.title`, now declared by `@labre/data-view` as `DATA_VIEW_PROPERTIES`, `PROPERTIES_PANEL_TITLE` being that wording). Nothing stored changes. New keys (FR in the host): `com.labre.data-view.properties.new`, `com.labre.data-view.property.{type,hide-in-view}`.

### Patch Changes

- f3582d9: A select option's colour and a conditional colour rule's are now picked from the canvas colour grid (`<edgeless-color-panel>`) instead of a list of ten menu rows, in the option menu, the rule menu and the kanban group header: the same ten chip colours, each named in the host's language, the current one ringed. The value written is unchanged, the same `selectOptionColors` string as before (ADR 0036 amendment of 2026-10-14).

  - `selectOptionColorGrid` (the grid as one menu entry) and `selectOptionColorPalettes` replace `selectOptionColorActions`, introduced in the same release.
  - Every colour panel, the canvas's included, is keyboard-operable: one Tab stop, the arrow keys move between swatches, Enter or Space picks, a focused swatch shows a focus ring. A swatch shows its colour name as a tooltip. Pointer picking is unchanged.
  - A colour panel swatch also paints through an inline `fill` style, so a CSS variable colour string paints in every engine; a plain colour paints as before.

- Updated dependencies [f3582d9]
- Updated dependencies [f3582d9]
- Updated dependencies [f3582d9]
  - @labre/affine-components@0.50.0
  - @labre/affine-model@0.50.0
  - @labre/affine-shared@0.50.0
  - @labre/global@0.50.0
  - @labre/std@0.50.0
  - @labre/store@0.50.0

## 0.49.0

### Minor Changes

- 651ffab: The tag menu, the date picker and new views' names speak the host's catalogue (ADR 0023). The tag menu of select and multi-select cells (the inline table, the bases, the chips band) keys its placeholder, tip, "Create", "Delete" and colour names; the date picker keys "Today", "Clear" and its arrows, and draws its day and month names with `Intl` in the editor's locale (`en-US` by default, which reads as before). A cell resolves these while it is in the editor and hands them to the popup (`BaseCellRenderer.wording`, `TagManagerOptions.wording`, `DatePicker.wording` and `DatePicker.locale`, all optional). A new view is named in the author's language at the gesture: each preset declares `defaultNameKey` beside its unchanged English `defaultName`, `viewDefaultName(meta, std)` resolves it, and `ViewManager.viewAdd(type, name?)`, `databaseViewInitTemplate(…, std?)` and `initDatabaseBlock(…, std?)` write the resolved name; the views bar's `addView`, which `AddViewMenuContext` hands the bundle, resolves it for "on an existing source" and "with a new source" too, and the bundle's preset entries show the resolved name; the table's group fold button keys "Expand group" / "Collapse group" (`com.labre.data-view.group.{expand,collapse}`); without an editor the English seed is written, as in 0.48, and a stored name is never re-translated. `SelectOptionColor` gains an optional `wording`. New keys (FR in the host): `com.labre.data-view.view.default-name.{table,kanban,calendar,gallery,list}`, `com.labre.data-view.tag.{placeholder,tip,create,color.teal}`, `com.labre.date-picker.{today,clear,previous-month,next-month}`; the colours reuse `com.labre.palette-name.*` and "Delete" `com.labre.toolbar.delete`.
- 651ffab: Two new database views, Gallery and List (ADR 0035 §1, issues B6 and B7), stored under the modes `gallery` and `list`. A gallery draws one card per row, its title then its visible properties; a list draws one line per row, the title on the left and the visible properties as chips on the right (an empty value draws no chip; on a narrow screen the chips wrap under the title). Both are the table transposed, not a new drawing: every value is drawn and edited by the cell renderer a table cell mounts, with the table's tag menu, date picker and inputs, and while a value edits the rows hold still as in a table. Per-view visibility is stored as table and kanban store it, `columns[].hide`, and the view's Properties popover hides, shows and reorders; filter, sort and search are the engine's. "New page" adds a row at the end and opens it; a click on a card or a row outside its values, or on its open button, opens the row through the detail panel, as the table and kanban open buttons do. A new gallery or list shows the title only, as in Notion; switching a table, a board or a calendar to a gallery or a list (and back to a table or a board) keeps the filter and the sort. One UI serves desktop and mobile (44px rows on a touch screen); editing on mobile follows the block's read-only state. A card has no cover image yet. Nothing is written when a stored gallery or list view is drawn. A value a hosted source has not delivered yet draws the table's skeleton and cannot be edited over; a source whose rows are documents titles its cards and rows through `titleOf`, as its table does.

  The database block registers both presets and gives them the table's toolbar (filter, sort, search, view options, New). New key `com.labre.data-view.new-page` ("New page", `@labre/data-view/translations`); the open button reuses `com.labre.open-doc.open`. `<dv-standalone-cell>` gains an optional `onEditingChange(editing)` callback, told when its editor opens and closes.

  A host older than this version meeting a stored `gallery` or `list` view takes its unknown-view path (ADR 0035 §6).

- 651ffab: Grouping on every database layout, hidden and folded groups, and "Open pages in" (ADR 0035 §8, issue B8; no new stored field).

  Gallery and List now group like Table and Board, from the same stored `groupBy` and `groupProperties`: View settings → Group picks the property, each group is drawn under the table's group header (name, count, "+" adding a page into the group, a menu), and switching a layout into a gallery or a list keeps the grouping. In every layout a group can be hidden for everyone ("Hide group" in its menu, or its eye in the Group settings), which writes the existing `groupProperties[].hide`; hidden groups are listed at the end of the view, each with "Show group" (no button on a read-only view). A group can also be folded: a personal state kept in `localStorage` on this device, never in the document; a Board column folds to its header. The table's fold moves from `sessionStorage` to that store, so a fold made before this version is not restored once.

  View settings gain "Open pages in" (side peek, center peek, full page) when the source's rows are documents (`rowsAreDocuments`): it writes the view's optional `openIn` on the pick, never when the pick changes nothing and never on load; absent reads side peek. New exports in `@labre/data-view`: `viewOpenIn`, `viewOpenInSet`, `rowsArePages`, `DEFAULT_OPEN_IN`; `GroupTrait` gains `visibleGroups# @labre/data-view, `hiddenGroups# @labre/data-view, `groupsCanHide`, `groupHideSet`, `collapsed# @labre/data-view and `collapsedSet`, and its ops two optional members, `groupHidden`and`groupHideSet`. `popViewOptions`and`popGroupSetting` take an optional wording resolver as their last argument.

  New keys, English fallbacks in `@labre/data-view/translations`: `com.labre.data-view.group.hide` ("Hide group"), `.group.show` ("Show group"), `.group.hidden` ("Hidden groups"), `.group.collapse` ("Collapse group"), `.group.expand` ("Expand group"), `com.labre.data-view.open-in` ("Open pages in"), `.open-in.side` ("Side peek"), `.open-in.center` ("Center peek"), `.open-in.full` ("Full page").

- 651ffab: Three database seams and option edits from the title band (ADR 0035 §9a to §9c, issues B9, B10, B12). `DatabaseOpenRowExtension({ open })` (`@labre/affine/blocks/database`) receives every row a view opens when the source's rows are documents, with the view's stored `openIn` as `mode` (`side` when absent) and `newTab` for a Ctrl/Cmd click; without it, rows open in the detail panel as before. The view options' "Properties" asks `PropertiesPanelExtension` with `scope: 'source'`, and the bundle's `affine-database-properties-panel` element draws the view's properties list for the host to mount where it wants; without the seam, the popover stays. `DataSourcePickerExtension({ list, createDatabase?, createSource? })` (`@labre/affine/shared/services`) adds a "Linked view of a database" slash entry that inserts a view of an existing source (`popDataSourcePicker` in `@labre/core-database/view`); registered without `createDatabase`, "Table View" and "Kanban View" leave the slash menu, with it they ask the host for a new database. `TitleBandService.setData?` and `TitleBandProperty.dataWritable?` let a select chip create and rename options. New keys: `com.labre.database.properties-panel.{title,show-all,hide-all,unavailable}`, `com.labre.database.picker.{title,new-source,new-database,empty}`, `com.labre.database.slash.linked-view` and `.linked-view.description`. Nothing is written on load.
- 651ffab: Hosted database sources (ADR 0035 §7, §9e, §9f; issues B1, B2, B15).

  `HostedDataSourceBase(hostModel, resolveSource?)` replaces `ExternalDataSourceBase(model)`, which stays exported as an alias with the same one-argument constructor: a 0.48 host source compiles and reads its rows unchanged. The views stay in `hostModel.props.views`; with `resolveSource`, each view reads the source its stored `sourceId` names (absent: the host's implicit source), `resolveSource` returning `{ schema, rows }` (the `affine:database` block that owns the source's schema and a signal of its row ids). The data layer answers for the current view's source (`source# @labre/data-view, `schema# @labre/data-view, `rows# @labre/data-view); a source the host cannot resolve (`null`, `sourceMissing# @labre/data-view) draws "Source not found" under the database title and its view bar instead of the view, never an error, and nothing is rewritten. Without `resolveSource`, every view reads the block itself, as in 0.48. `HostedSource` and `ResolveHostedSource` are exported.

  Cell hydration, a widening of the data-source contract: `cellStatus(rowId, propertyId)` (`ready`, `pending`, `error`), `valuesState# @labre/data-view (`{ status: 'loading' | 'ready' | 'error', since }`) and an optional `retryValues()`, `ready`by default on`DataSourceBase`, so the inline source and every 0.48 host source are unchanged. A pending cell draws a skeleton and a failed one stays empty in every table and kanban cell (desktop, virtual and mobile); neither mounts its editor, and `Cell.valueSet`/`jsonValueSet` do nothing on them, so no paste, fill or drop writes over an undelivered value. Group counts and column statistics show "…" until values are ready; a banner says values are still loading after 3 s (`com.labre.database.values.loading`) and, on error, that they could not be loaded (`com.labre.database.values.error`) with Retry (`com.labre.resource.status.retry`, the existing word) when the source offers `retryValues`. New exports in `@labre/data-view`: `CellStatus`, `ValuesState`, `ValuesStatus`, `DataSourceHydration`, `cellStatusOf`, `valuesStateOf`, `valuesReady`, `valuesBannerOf`, `VALUES_READY`, `VALUES_SLOW_AFTER_MS`, `VALUES_PENDING_MARK`, `renderCellStatus`; `Cell`gains an optional`status# @labre/data-view; `DataViewRendererConfig` an optional `viewPlaceholder`.

  Rows that are documents: a hosted source overrides `rowsAreDocuments`, answers titles from its own store with `titleOf(rowId)` and returns the new `hostedTitleColumnConfig` from `propertyMetaGet('title')`: the title column keeps its `title` type and fixed rules, its value is a plain string drawn and edited by the plain-text cell, and no row's document is loaded to draw it.

  New keys, English fallbacks in `@labre/affine-block-database/translations` (`DATABASE_WORDINGS`, a new entry point): `com.labre.database.source-missing`, `com.labre.database.source-missing.hint`, `com.labre.database.values.loading` and `com.labre.database.values.error`.

- 651ffab: Databases are editable on mobile (ADR 0035 §1, B5): `ExternalDataSourceBase.readonly# @labre/data-view is the store's read-only state alone and no longer adds `IS_MOBILE`. Editing goes through the touch renderers the table and kanban presets already ship (cell tap to edit, the mobile row and card menus, the mobile tag and date pickers); nothing new is drawn. Their touch targets grow to 44px: table rows and column headers, kanban cells and "add card", and the row and card ops through an invisible hit area that keeps their drawn size.
- 651ffab: Two additions for a host that backs a database with its own pages (ADR 0035, amendment of 2026-10-14). **The menu beside "New":** `DatabaseNewRowMenuExtension({ open })` (`@labre/affine/blocks/database`, identifier `DatabaseNewRowMenuProvider`) draws a chevron beside the "New" button of every view (table, kanban, gallery, list, calendar, inline and on the full page); a click calls `open({ anchor, blockId, viewId })` and the host draws its menu (its templates). "New" itself still adds a row through the source's `rowAdd`, where a host applies its default template. Absent or `null`, "New" is the single button it was. The chevron's label and tooltip is the new key `com.labre.database.new-record.more` ("Templates and options"); 44px on a coarse pointer. **A text column for hosted sources:** `hostedTextColumnConfig` (same entry) is data-view's plain-text preset (type `text`, a string value, the table's plain-text cell) offered by "+ property" and "Type" on a source that lists it in `getPropertyMetas` and answers it from `propertyMetaGet('text')`. The inline database does not offer it: its Text stays `rich-text`. No stored field changes.
- 651ffab: The `database` and `data-view` flags gate tooling, never a stored database (ADR 0009 amendment of 2026-10-14, ADR 0035 §5). The database view is split the callout's way: the new `DatabaseRenderViewExtension` (block view, flavour, `effects()`, the title band's link cell) is always registered, and `DatabaseViewExtension` keeps only the creation tooling under `database`: the slash entries, "+ view" / "Create …" in the views bar (through the new `DatabaseViewCreationIdentifier`; absent, the block sets the new data-view key `ViewCreationOffKey` on its source), and the host's `configure` of the block's "⋯" menu, so `viewManager.configure(DatabaseViewExtension, …)` still compiles. Same split for the data-view block: `DataViewRenderViewExtension` always on, `DataViewViewExtension` gated and empty. With `{ database: false, 'data-view': false }` a stored database renders with all its views, its cells stay editable and its rows open. A host that registers these extensions by hand (rather than through `getInternalViewExtensions`) must add the render halves.
- 651ffab: Database telemetry (ADR 0035 §12, B17), documented in the telemetry README's new "Databases" section with the boundary between the library's `Database*` events and the host's own `base.*`. New events, ids and closed vocabularies only, never a row id, a value, a title or a name: `DatabaseViewAdded { viewType, source: 'existing' | 'new' }` (the views bar's "+", once per gesture; "with a new source" reports `new` through `AddViewMenuContext.addView(type, source?)`, whose new parameter is optional), `DatabaseViewTypeChanged { fromViewType, toViewType }` (the Layout switch), `DatabaseGroupChanged { groupBy, propertyType? }` (every grouping menu, through `GroupTrait`), `DatabaseRowOpened { mode, newTab, rowKind }` (every preset's row open, gallery and list included, from the database block's `openDetailPanel` once B9's row-open request is built: the host's mode, `side` for the library's own peek or detail) and `DatabaseValuesLoadFailed { retryable }` (once per failure of a hosted source). Filters and sorts keep their historical `CreateDatabaseFilter` and `DatabaseSort*` series. `AddDatabaseView` is no longer emitted (replaced by `DatabaseViewAdded`); it and the never-emitted `CreateDatabaseView`, `ChangeDatabaseLayout` and `CreateDatabaseGroup` stay in `TelemetryEventMap`, deprecated. A host that forwards `track(event, props)` needs nothing; one that types an exhaustive `Record<keyof TelemetryEventMap, …>` adds the five keys. New in `@labre/data-view`: `DataViewEventTraceKey` (the tracer a database block gives its source), `traceViewEvent`. New in `@labre/affine-block-database`: `rowOpenedParams`.
- 651ffab: The full page of a database lists its view settings for a host's menu, and a view can be imported from another database (ADR 0035, amendment of 2026-10-14; labre PRD REQ-DB-2, DB-4, DB-10). **"This view":** `<affine-database-page>` registers six `'view-menu'` commands (`database.view.layout`, `.group`, `.open-in`, `.properties`, `.save-template`, `.import`), so `getViewActions(std, 'page')` lists them and `runViewAction` runs them, on the full page only; a setting opens the very menu of the view settings entry (`openSetting(key)` of the view's options button, `popViewSetting` in `@labre/data-view`), listed where the view offers it and never on a read-only page. New keys `com.labre.database.view-menu.{layout,group,save-template,import}` ("Layout", "Group", "Save as template", "Import a view…"); "Open pages in" and "Properties" reuse `com.labre.data-view.open-in` and `com.labre.database.properties-panel.title`. **Import and templates, through the picker:** `DataSourcePickerService` gains two optional verbs, `importView(request)` (the host picks a view and maps its properties, then calls `request.add({ view, properties, mapping })`, which copies it as a new view on the current view's source, one undo step) and `saveViewTemplate(template)` (the current view without its filters, sorts and manual orders). "+ view" adds "Import a view from another database" (`com.labre.database.add-view.import`) when the picker imports. `remapView`, `defaultMapping` and `viewTemplateData` (pure, `@labre/core-database`) preview the copy for the host's dialog. `DatabaseViewAdded.source` gains `import`. No stored field changes.
- 651ffab: A stored database view whose mode has no preset here (a `timeline` from an import, a mode written by a newer client) renders as a table instead of throwing `Unknown view type` and blanking the whole database (ADR 0035 §6). `viewMetaGet` never throws: the database answers the table preset over the source's properties. Such a view reads the table's default settings, never rewrites its stored data (`SingleView.dataUpdate` is a no-op on it), keeps editable cells, and its tab says "Shown as a table" (`com.labre.data-view.view.shown-as-table`); its menu offers "Duplicate as table" (`com.labre.data-view.view.duplicate-as-table`) instead of rename, Edit View and Duplicate. New on `SingleView`: `shownAsFallback# @labre/data-view; new in `@labre/data-view`: `duplicateAsShownPreset(manager, viewId)`and`./translations` (`DATA_VIEW_WORDINGS`). Calendar becomes render-only: a stored calendar view still renders and edits as a calendar and can still be switched to a table or a board, but no path creates one any more (the slash "Calendar View" entry is gone, `databaseBlockViews`, the list the views bar and Layout read, no longer holds calendar, and `databaseBlockViewConverts`drops the conversions into calendar). New exports:`databaseBlockRenderableViews`, `databaseBlockFallbackView`, `databaseBlockViewMetaGet(mode)`; `databaseBlockViewMap`has no prototype, so a mode named`constructor` falls back too. The view menu's Duplicate and Delete now read the toolbar's keys (`com.labre.toolbar.duplicate`, `com.labre.toolbar.delete`).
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
  - @labre/affine-components@0.49.0
  - @labre/affine-shared@0.49.0
  - @labre/affine-model@0.49.0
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
  - @labre/affine-shared@0.48.0
  - @labre/affine-components@0.48.0
  - @labre/affine-model@0.48.0
  - @labre/global@0.48.0
  - @labre/std@0.48.0
  - @labre/store@0.48.0

## 0.47.1

### Patch Changes

- Updated dependencies [d796aed]
  - @labre/affine-components@0.47.1
  - @labre/affine-shared@0.47.1
  - @labre/affine-model@0.47.1
  - @labre/global@0.47.1
  - @labre/std@0.47.1
  - @labre/store@0.47.1

## 0.47.0

### Minor Changes

- 9318a00: A band of property chips under the page title and at the head of the page note on the canvas, fed by the host (ADR 0035 §9d and §11). New seam `TitleBandExtension(service)` / `TitleBandProvider` in `@labre/affine/shared/services`: `sheet$(docId)` returns the page's visible properties as data-view types and cell values (`loading`, `ready`, `missing`, `error`), `set(docId, propertyId, value)` hands every edit back (the chip shows pending until it settles, the band never applies a value), and the optional `add`, `collapsed# @labre/data-view / `setCollapsed`and`notShown# @labre/data-view draw the "+", remember the collapse and, on the canvas only, a "Not shown in this document" row of page links. An empty visible property draws an empty chip that can still be clicked. On the canvas the band lives inside the note, so it follows the zoom. Without the seam nothing is drawn and nothing changes: no value lives in the document.

  New seam `PropertiesPanelExtension({ open, close } | null)` / `PropertiesPanelProvider`: the band's panel button sends `open({ scope: 'page', docId })`; absent or `null`, there is no button. The request type also declares `scope: 'source'` for the database chrome to come.

  `@labre/affine/host-panels` gains `formatPropertyValue(property, locale?)` and `isPropertyValueEmpty(property)`, so a host's panel reads values as the chips do, and re-exports the sheet and request types.

  The page title reads its family from `--labre-doc-title-font-family`, falling back to the body family: a host sets the title's face (Cabinet Grotesk in the Labre app) without touching the headings.

  `@labre/data-view/property-pure-presets` exports the number preset's `formatNumber`, `NumberFormat` and `NumberFormatSchema`. New keys `com.labre.title-band.*` (add, clear, collapse, empty, expand with `{{count}}`, label, loading, not-shown, open-panel).

### Patch Changes

- Updated dependencies [9318a00]
- Updated dependencies [9318a00]
  - @labre/affine-shared@0.47.0
  - @labre/std@0.47.0
  - @labre/affine-components@0.47.0
  - @labre/affine-model@0.47.0
  - @labre/global@0.47.0
  - @labre/store@0.47.0

## 0.46.2

### Patch Changes

- Updated dependencies [cc86d33]
  - @labre/affine-shared@0.46.2
  - @labre/affine-components@0.46.2
  - @labre/affine-model@0.46.2
  - @labre/global@0.46.2
  - @labre/std@0.46.2
  - @labre/store@0.46.2

## 0.46.1

### Patch Changes

- @labre/affine-components@0.46.1
- @labre/affine-model@0.46.1
- @labre/affine-shared@0.46.1
- @labre/global@0.46.1
- @labre/std@0.46.1
- @labre/store@0.46.1

## 0.46.0

### Patch Changes

- Updated dependencies [f076627]
  - @labre/affine-shared@0.46.0
  - @labre/affine-components@0.46.0
  - @labre/affine-model@0.46.0
  - @labre/global@0.46.0
  - @labre/std@0.46.0
  - @labre/store@0.46.0

## 0.45.1

### Patch Changes

- Updated dependencies [ffe75a2]
  - @labre/affine-shared@0.45.1
  - @labre/affine-components@0.45.1
  - @labre/affine-model@0.45.1
  - @labre/global@0.45.1
  - @labre/std@0.45.1
  - @labre/store@0.45.1

## 0.45.0

### Patch Changes

- bfce95b: The core bundle no longer installs a test runner: `vitest` leaves its
  dependencies, and the `vitest` helpers it used to carry as unreachable files
  are gone. It also no longer ships `getAttachmentFileIconRC` in
  `components/icons`, a React helper that loaded `react/jsx-runtime` although
  the bundle never declared `react`; `getAttachmentFileIcon` (Lit) is the icon
  lookup to use. No other API change.
- Updated dependencies [aab35cf]
- Updated dependencies [bfce95b]
- Updated dependencies [77998d4]
  - @labre/affine-shared@0.45.0
  - @labre/affine-components@0.45.0
  - @labre/std@0.45.0
  - @labre/affine-model@0.45.0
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
  - @labre/affine-shared@0.44.0
  - @labre/std@0.44.0
  - @labre/affine-components@0.44.0
  - @labre/global@0.44.0
  - @labre/store@0.44.0

## 0.43.1

### Patch Changes

- Updated dependencies [2602909]
  - @labre/affine-shared@0.43.1
  - @labre/affine-components@0.43.1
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
  - @labre/global@0.43.0
  - @labre/std@0.43.0
  - @labre/store@0.43.0

## 0.42.0

### Patch Changes

- Updated dependencies [87ef822]
- Updated dependencies [911d143]
- Updated dependencies [0dcd69b]
- Updated dependencies [4899136]
- Updated dependencies [2f5c621]
- Updated dependencies [911d143]
- Updated dependencies [48213e7]
- Updated dependencies [512ab39]
- Updated dependencies [7437481]
- Updated dependencies [2e179bb]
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
- Updated dependencies [55d9f13]
  - @labre/std@0.42.0
  - @labre/affine-shared@0.42.0
  - @labre/store@0.42.0
  - @labre/affine-components@0.42.0
  - @labre/global@0.42.0

## 0.41.0

### Patch Changes

- Updated dependencies [a513f05]
- Updated dependencies [6cfe313]
- Updated dependencies [5776733]
- Updated dependencies [4ed9484]
- Updated dependencies [6271b11]
- Updated dependencies [924f7d6]
- Updated dependencies [5744cfd]
- Updated dependencies [feca957]
- Updated dependencies [1dac32d]
- Updated dependencies [b2781b5]
- Updated dependencies [223b280]
- Updated dependencies [47d4ac6]
  - @labre/affine-shared@0.41.0
  - @labre/std@0.41.0
  - @labre/affine-components@0.41.0
  - @labre/global@0.41.0
  - @labre/store@0.41.0

## 0.40.0

### Patch Changes

- Updated dependencies [95ff0a5]
- Updated dependencies [95ff0a5]
  - @labre/affine-shared@0.40.0
  - @labre/affine-components@0.40.0
  - @labre/global@0.40.0
  - @labre/std@0.40.0
  - @labre/store@0.40.0

## 0.39.3

### Patch Changes

- Updated dependencies [070e1ec]
  - @labre/affine-components@0.39.3
  - @labre/affine-shared@0.39.3
  - @labre/global@0.39.3
  - @labre/std@0.39.3
  - @labre/store@0.39.3

## 0.39.2

### Patch Changes

- Updated dependencies [07b47b8]
  - @labre/affine-shared@0.39.2
  - @labre/affine-components@0.39.2
  - @labre/global@0.39.2
  - @labre/std@0.39.2
  - @labre/store@0.39.2

## 0.39.1

### Patch Changes

- @labre/affine-components@0.39.1
- @labre/affine-shared@0.39.1
- @labre/global@0.39.1
- @labre/std@0.39.1
- @labre/store@0.39.1

## 0.39.0

### Patch Changes

- @labre/affine-components@0.39.0
- @labre/affine-shared@0.39.0
- @labre/global@0.39.0
- @labre/std@0.39.0
- @labre/store@0.39.0

## 0.38.2

### Patch Changes

- Updated dependencies [0ffa45b]
  - @labre/std@0.38.2
  - @labre/affine-components@0.38.2
  - @labre/affine-shared@0.38.2
  - @labre/global@0.38.2
  - @labre/store@0.38.2

## 0.38.1

### Patch Changes

- @labre/affine-components@0.38.1
- @labre/affine-shared@0.38.1
- @labre/global@0.38.1
- @labre/std@0.38.1
- @labre/store@0.38.1

## 0.38.0

### Patch Changes

- Updated dependencies [6aa0081]
  - @labre/affine-shared@0.38.0
  - @labre/affine-components@0.38.0
  - @labre/global@0.38.0
  - @labre/std@0.38.0
  - @labre/store@0.38.0

## 0.37.0

### Patch Changes

- @labre/affine-components@0.37.0
- @labre/affine-shared@0.37.0
- @labre/global@0.37.0
- @labre/std@0.37.0
- @labre/store@0.37.0

## 0.36.0

### Patch Changes

- Updated dependencies [9fa662a]
- Updated dependencies [60fb357]
  - @labre/affine-components@0.36.0
  - @labre/affine-shared@0.36.0
  - @labre/std@0.36.0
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
  - @labre/global@0.35.0
  - @labre/store@0.35.0

## 0.34.2

### Patch Changes

- @labre/affine-components@0.34.2
- @labre/affine-shared@0.34.2
- @labre/global@0.34.2
- @labre/std@0.34.2
- @labre/store@0.34.2

## 0.34.1

### Patch Changes

- Updated dependencies [6120f7a]
  - @labre/std@0.34.1
  - @labre/affine-components@0.34.1
  - @labre/affine-shared@0.34.1
  - @labre/global@0.34.1
  - @labre/store@0.34.1

## 0.34.0

### Patch Changes

- Updated dependencies [881d3f5]
- Updated dependencies [6c1bdfb]
- Updated dependencies [8b00f7d]
- Updated dependencies [5f76ab3]
- Updated dependencies [f09d68c]
  - @labre/std@0.34.0
  - @labre/affine-shared@0.34.0
  - @labre/affine-components@0.34.0
  - @labre/global@0.34.0
  - @labre/store@0.34.0

## 0.33.0

### Patch Changes

- Updated dependencies [3fbf69c]
- Updated dependencies [f929e12]
- Updated dependencies [13360cd]
- Updated dependencies [32e4d45]
- Updated dependencies [b03132c]
- Updated dependencies [5737a56]
- Updated dependencies [9022c92]
- Updated dependencies [edfaba2]
- Updated dependencies [e42e0c0]
- Updated dependencies [256ee0b]
- Updated dependencies [48c3b52]
- Updated dependencies [6a20738]
- Updated dependencies [f09f9a3]
  - @labre/affine-components@0.33.0
  - @labre/affine-shared@0.33.0
  - @labre/std@0.33.0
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

- 50ab9ae: A date column can group a database, at the grain you choose

  Grouping a table or a kanban board offered tags, text, numbers and booleans —
  never dates, the one axis a roadmap is actually organised along. A date
  property is now groupable, and it is groupable at six grains: relative to
  today (Yesterday, Today, Next 7 days, Last 30 days, then by month further
  out), by day, by week starting Monday, by week starting Sunday, by month, or
  by year.

  The grain and the reading direction live in the group settings menu, beside
  "Group by", and both are stored with the view, so reopening the document
  finds the same reading rather than snapping back to the default. Date groups
  order themselves chronologically — oldest first or newest first — instead of
  offering a manual drag order that a recomputed set of groups could not honour
  anyway; the manual order stays exactly as it was for every other kind of
  grouping.

- f832f27: Dragging a kanban group no longer scrambles the order of the others

  Reordering groups spliced the moved key out of the list by the index of a
  `findIndex` that was never checked. Drop a group onto something the list did not
  know about — a group that had just been renamed away, or the group itself — and
  the index was `-1`: the _last_ group was cut out instead, then the dragged one
  was re-inserted near the end. The manual arrangement, which is what a kanban
  board mostly is, came back wrong and stayed wrong, because that scrambled list
  was written straight to the document.

  A move that cannot be honoured is now a move that does not happen: unknown
  group, unknown drop anchor, or a group dropped where it already sits all leave
  the order exactly as it was, and nothing is written. Legitimate drags behave as
  before.

- 9ffab42: A mobile cell enters and leaves editing mode once, not on every repaint

  On phones, table and kanban cells watched the selection through an effect that
  also read the signal holding the rendered cell component. Every repaint of the
  cell therefore re-ran the branch and called the cell's enter- or exit-editing
  hook again, on a cell whose editing state had not moved. For a number or date
  cell, whose exit hook re-parses and writes back the value, that meant a write on
  every tick — visible as a caret that jumps back, a value reformatted while you
  are still typing, and needless churn in the document.

  Each branch now runs only on a real transition, so the hooks fire once when the
  cell starts being edited and once when it stops.

- c6eac56: A number reads from the left in the record detail panel

  Number cells are right-aligned in a table, where the column edge gives the digits
  something to line up against. The detail panel has no such edge, so it carries a
  rule that flips a number back to the left — except the rule named a class the
  cell never renders, so it matched nothing and every number in the panel stayed
  pushed against the far right of a full-width row, adrift from its own label.

  The rule now names the element the cell actually renders, so numbers in the
  detail panel start where every other field starts.

- 6264dfc: A stored filter resolves to the function it means

  A condition is persisted as a function name and nothing else — the column type
  it was built for is not written down. Resolution took the first function
  answering to that name, whatever type it belonged to, so a name declared by two
  types resolved to the wrong implementation. Its argument then failed
  validation, and a condition that cannot be evaluated reports a match: the
  filter silently let every row through and looked as if it had been ignored.

  Every function answering to the name is now tried, and the first one that can
  actually decide answers. A condition no candidate can apply still lets the row
  through rather than hiding everything, as before.

- c2e1020: A grouped table can be folded down to its headings

  A table grouped by status, owner or phase gives every group its full column
  header, its rows, its add-row line and its statistics bar — useful while you
  work inside one group, in the way while you are looking for another.

  Each group heading now carries a chevron. Clicking it (or pressing Enter or
  Space on it, it is a real focusable control announcing its expanded state)
  folds the group down to its heading alone; clicking again brings the rows
  back. The state is remembered per view and per group for the length of the
  browsing session, so scrolling away and returning finds the table as you left
  it, while a fresh session starts with everything open.

  Both the desktop and the mobile table honour it.

- ceb2761: A view survives its own layout change, and a detail cell stops fighting itself

  Four small pieces of database behaviour that all went wrong on the way out of an
  interaction:

  Switching a view's layout — table to kanban and back — kept the old view's
  controller alive, because the cache holding it was keyed by the view id and the
  id does not change when the layout does. The board that appeared was still being
  driven by table logic: wrong hotkeys, wrong selection, wrong drag. The cache now
  remembers the layout alongside the id, and drops the entry of a deleted view
  instead of holding it forever.

  Re-picking the layout a view already has now does nothing, instead of resetting
  that view to the defaults of its own type and throwing away its column widths,
  filters and groups.

  Leaving edit mode in the record detail panel could loop: the cell's exit hook
  writes its value back, the write re-asks for the selection, and the selection
  runs the exit hook again. The panel now publishes the new selection before
  running the hook, and ignores a selection identical to the one already applied,
  so each hook fires once.

  Finally, a number column now reads a pasted "11,451.4" or "$1,200" as the number
  it obviously is, rather than discarding it because the grouping separators made
  it unparseable.

- d8eb24a: The Delete key clears a table selection, like Backspace already did

  Table views bound the clearing shortcut to Backspace only. On a full keyboard —
  and on every keyboard where Delete is the obvious key for "empty this" — pressing
  Delete over a selected cell, a rectangle of cells, or a set of rows did nothing
  at all, with no hint that another key was expected.

  Delete now runs the same handler as Backspace in both the standard and the
  virtualised table: it empties the selected cells, or deletes the selected rows.
  Nothing changes for Backspace, and neither key does anything while a cell is
  being edited, where Delete belongs to the text cursor.

- fc52023: A filter keeps working after its column is hidden

  Table and kanban views evaluated their filters against the visible properties
  only. Hide the column a condition points at — a perfectly ordinary way to tidy a
  table once the filter is set — and the condition evaluated against nothing: the
  rows it was hiding came flooding back, while the filter chip in the toolbar
  still claimed to be active.

  Filters are now evaluated against the view's full property list. Hiding a column
  changes what is drawn, never what is kept. The filter itself was never deleted,
  so views that lost their filtering get it back on reload with no migration.

- 9cf65a2: Typing a letter into a select cell searches instead of creating a broken tag

  Start typing over a focused select or multi-select cell and the first character
  was pushed through the generic "set this cell from a string" path. For a tag
  column that meant fabricating a tag out of a single character, and the picker
  then opened with an empty search box — so a one-letter tag could neither be
  found nor selected, only accidentally created.

  The typed character is now staged on the cell and handed to the tag picker as
  its initial search text. Typing `C` over a status cell opens the picker already
  filtered to `C`: existing one-letter tags show up and can be picked, and
  creating a new one stays a deliberate choice. Text, number and date columns keep
  the old behaviour.

- c7612da: A property name typed in the menu survives the menu closing

  Renaming a database/pivot property meant typing into the little input at the top
  of the property menu. That input only handed its value back on an explicit
  completion — Enter, or Escape. Dismiss the menu the way people actually dismiss
  menus, by clicking somewhere else, and the typed name was thrown away: the
  column kept its old title and the edit had to be done again, this time
  remembering to press Enter.

  Menu inputs now report on blur as well, and the property menu listens to that
  report. Losing focus is a save, so the name is kept whichever way the menu goes
  away. Mobile and desktop now follow the same path — the mobile branch used to
  write on every keystroke, which made an abandoned edit unabandonable.

  `menu.input` gains an optional `onBlur` callback; nothing that already passed
  `onComplete` or `onChange` changes behaviour.

- Updated dependencies [832c793]
- Updated dependencies [c5c07b9]
- Updated dependencies [a2b7c44]
- Updated dependencies [ff5f060]
- Updated dependencies [1b59f3c]
- Updated dependencies [41ab595]
- Updated dependencies [0bfc872]
- Updated dependencies [8ded589]
- Updated dependencies [9e23b5b]
- Updated dependencies [90a9168]
- Updated dependencies [d797f9a]
- Updated dependencies [9fde974]
- Updated dependencies [d360f72]
- Updated dependencies [50ab9ae]
- Updated dependencies [751ac44]
- Updated dependencies [54488cd]
- Updated dependencies [9453013]
- Updated dependencies [b746d6b]
- Updated dependencies [5ac0c68]
- Updated dependencies [1fa46c1]
- Updated dependencies [0473dcb]
- Updated dependencies [5b6e9bb]
- Updated dependencies [492bac6]
- Updated dependencies [72b334c]
- Updated dependencies [30580db]
- Updated dependencies [08e9b24]
- Updated dependencies [3c5c97e]
- Updated dependencies [7c10406]
- Updated dependencies [02797b5]
- Updated dependencies [413fe7b]
- Updated dependencies [724ed1c]
- Updated dependencies [c7612da]
- Updated dependencies [0ddfd47]
- Updated dependencies [3639562]
- Updated dependencies [5d16745]
- Updated dependencies [48e90f4]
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
  - @labre/store@0.32.0
  - @labre/affine-components@0.32.0
  - @labre/global@0.32.0

## 0.31.0

### Patch Changes

- Updated dependencies [6a663b6]
  - @labre/store@0.31.0
  - @labre/affine-components@0.31.0
  - @labre/affine-shared@0.31.0
  - @labre/std@0.31.0
  - @labre/global@0.31.0

## 0.30.2

### Patch Changes

- @labre/affine-components@0.30.2
- @labre/affine-shared@0.30.2
- @labre/global@0.30.2
- @labre/std@0.30.2
- @labre/store@0.30.2

## 0.30.1

### Patch Changes

- @labre/affine-components@0.30.1
- @labre/affine-shared@0.30.1
- @labre/global@0.30.1
- @labre/std@0.30.1
- @labre/store@0.30.1

## 0.30.0

### Patch Changes

- Updated dependencies [9d0fe0c]
- Updated dependencies [8de86f4]
  - @labre/std@0.30.0
  - @labre/affine-components@0.30.0
  - @labre/affine-shared@0.30.0
  - @labre/global@0.30.0
  - @labre/store@0.30.0

## 0.29.1

### Patch Changes

- @labre/affine-components@0.29.1
- @labre/affine-shared@0.29.1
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

- Updated dependencies [65cc055]
  - @labre/std@0.28.0
  - @labre/affine-components@0.28.0
  - @labre/affine-shared@0.28.0
  - @labre/global@0.28.0
  - @labre/store@0.28.0

## 0.27.0

### Patch Changes

- Updated dependencies [91f6397]
  - @labre/std@0.27.0
  - @labre/affine-components@0.27.0
  - @labre/affine-shared@0.27.0
  - @labre/global@0.27.0
  - @labre/store@0.27.0

## 0.26.0

### Patch Changes

- Updated dependencies [6795191]
  - @labre/affine-components@0.26.0
  - @labre/affine-shared@0.26.0
  - @labre/global@0.26.0
  - @labre/std@0.26.0
  - @labre/store@0.26.0

## 0.24.0

### Patch Changes

- @labre/affine-components@0.24.0
- @labre/affine-shared@0.24.0
- @labre/global@0.24.0
- @labre/std@0.24.0
- @labre/store@0.24.0

## 0.23.3

### Patch Changes

- Updated dependencies
  - @labre/affine-shared@0.23.3
  - @labre/affine-components@0.23.3
  - @labre/global@0.23.3
  - @labre/std@0.23.3
  - @labre/store@0.23.3

## 0.23.2

### Patch Changes

- Updated dependencies [ee682da]
  - @labre/affine-shared@0.23.2
  - @labre/affine-components@0.23.2
  - @labre/global@0.23.2
  - @labre/std@0.23.2
  - @labre/store@0.23.2

## 0.23.1

### Patch Changes

- Updated dependencies [1beb60e]
  - @labre/affine-shared@0.23.1
  - @labre/affine-components@0.23.1
  - @labre/global@0.23.1
  - @labre/std@0.23.1
  - @labre/store@0.23.1

## 0.23.0

### Patch Changes

- Updated dependencies [9014c87]
  - @labre/affine-shared@0.23.0
  - @labre/affine-components@0.23.0
  - @labre/global@0.23.0
  - @labre/std@0.23.0
  - @labre/store@0.23.0
