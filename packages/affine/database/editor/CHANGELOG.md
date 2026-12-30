# @labre/affine-database-editor

## 6.0.0

### Patch Changes

- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
  - @labre/affine-components@6.0.0
  - @labre/affine-database-engine@6.0.0
  - @labre/affine-database-block@6.0.0
  - @labre/affine-widget-slash-menu@6.0.0
  - @labre/affine-ext-loader@6.0.0
  - @labre/affine-model@6.0.0
  - @labre/affine-shared@6.0.0
  - @labre/global@6.0.0
  - @labre/std@6.0.0
  - @labre/store@6.0.0

## 5.7.0

### Patch Changes

- Updated dependencies [42f50cc]
- Updated dependencies [3e64245]
- Updated dependencies [42f50cc]
- Updated dependencies [3e64245]
  - @labre/affine-database-engine@5.7.0
  - @labre/affine-database-block@5.7.0
  - @labre/affine-shared@5.7.0
  - @labre/affine-components@5.7.0
  - @labre/affine-widget-slash-menu@5.7.0
  - @labre/affine-ext-loader@5.7.0
  - @labre/affine-model@5.7.0
  - @labre/global@5.7.0
  - @labre/std@5.7.0
  - @labre/store@5.7.0

## 5.6.0

### Minor Changes

- d397e1b: Add a Mini app database view. Hosts opt in with `MiniAppConfigExtension({ views: true, pick, renderBody })` and connect each import to its view's source. Stored views stay readable without a host.

  Mini app blocks, views and insertion menus share a monochrome window icon. A view takes the imported title and follows replacements until renamed.

  The view keeps interaction and full screen on one row. Its optional menu offers replacement and a host-provided withdrawal action.

### Patch Changes

- f4123a2: A board that loses its grouping, because it now reads another source or was imported, takes the one a new board has there. Where a source has only text to group by, a gesture that makes a board (new view, layout, connection, change of source, import) adds a "Status" select to it, with three options, and groups by it. A source that takes no property keeps a board by title; one that is not loaded gives a table.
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
  - @labre/affine-database-block@5.6.0
  - @labre/affine-model@5.6.0
  - @labre/store@5.6.0
  - @labre/affine-widget-slash-menu@5.6.0
  - @labre/affine-ext-loader@5.6.0
  - @labre/global@5.6.0

## 5.5.1

### Patch Changes

- Updated dependencies [f9b9010]
- Updated dependencies [4aa60d2]
- Updated dependencies [b0d7aa6]
- Updated dependencies [910f591]
  - @labre/affine-database-engine@5.5.1
  - @labre/affine-shared@5.5.1
  - @labre/affine-components@5.5.1
  - @labre/affine-database-block@5.5.1
  - @labre/affine-widget-slash-menu@5.5.1
  - @labre/affine-ext-loader@5.5.1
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
- Updated dependencies [633bd04]
  - @labre/affine-database-engine@5.5.0
  - @labre/affine-database-block@5.5.0
  - @labre/affine-shared@5.5.0
  - @labre/affine-components@5.5.0
  - @labre/affine-widget-slash-menu@5.5.0
  - @labre/affine-ext-loader@5.5.0
  - @labre/global@5.5.0
  - @labre/std@5.5.0
  - @labre/store@5.5.0

## 5.4.0

### Patch Changes

- Updated dependencies [f29dd5c]
  - @labre/affine-components@5.4.0
  - @labre/affine-database-block@5.4.0
  - @labre/affine-database-engine@5.4.0
  - @labre/affine-widget-slash-menu@5.4.0
  - @labre/affine-ext-loader@5.4.0
  - @labre/affine-shared@5.4.0
  - @labre/global@5.4.0
  - @labre/std@5.4.0
  - @labre/store@5.4.0

## 5.3.2

### Patch Changes

- Updated dependencies [33d25cf]
- Updated dependencies [968412a]
- Updated dependencies [68eb194]
- Updated dependencies [b8b2315]
  - @labre/affine-database-block@5.3.2
  - @labre/std@5.3.2
  - @labre/affine-shared@5.3.2
  - @labre/affine-components@5.3.2
  - @labre/affine-database-engine@5.3.2
  - @labre/affine-widget-slash-menu@5.3.2
  - @labre/affine-ext-loader@5.3.2
  - @labre/global@5.3.2
  - @labre/store@5.3.2

## 5.3.1

### Patch Changes

- Updated dependencies [1c7afba]
  - @labre/affine-database-engine@5.3.1
  - @labre/affine-database-block@5.3.1
  - @labre/affine-components@5.3.1
  - @labre/affine-ext-loader@5.3.1
  - @labre/affine-shared@5.3.1
  - @labre/affine-widget-slash-menu@5.3.1
  - @labre/global@5.3.1
  - @labre/std@5.3.1
  - @labre/store@5.3.1

## 5.3.0

### Patch Changes

- Updated dependencies [dcde63d]
- Updated dependencies [dcde63d]
  - @labre/affine-database-engine@5.3.0
  - @labre/affine-database-block@5.3.0
  - @labre/affine-components@5.3.0
  - @labre/affine-widget-slash-menu@5.3.0
  - @labre/affine-ext-loader@5.3.0
  - @labre/affine-shared@5.3.0
  - @labre/global@5.3.0
  - @labre/std@5.3.0
  - @labre/store@5.3.0

## 5.2.0

### Patch Changes

- Updated dependencies [c066d03]
  - @labre/affine-database-block@5.2.0
  - @labre/affine-database-engine@5.2.0
  - @labre/affine-components@5.2.0
  - @labre/affine-ext-loader@5.2.0
  - @labre/affine-shared@5.2.0
  - @labre/affine-widget-slash-menu@5.2.0
  - @labre/global@5.2.0
  - @labre/std@5.2.0
  - @labre/store@5.2.0

## 5.1.0

### Patch Changes

- Updated dependencies [ed62500]
  - @labre/affine-shared@5.1.0
  - @labre/affine-components@5.1.0
  - @labre/affine-database-block@5.1.0
  - @labre/affine-database-engine@5.1.0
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
  - @labre/affine-database-block@5.0.0
  - @labre/affine-database-engine@5.0.0
  - @labre/affine-ext-loader@5.0.0
  - @labre/affine-widget-slash-menu@5.0.0
  - @labre/std@5.0.0
  - @labre/store@5.0.0

## 4.12.0

### Patch Changes

- Updated dependencies [3824afb]
  - @labre/affine-shared@4.12.0
  - @labre/affine-database-engine@4.12.0
  - @labre/affine-components@4.12.0
  - @labre/affine-database-block@4.12.0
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

- 3cdf4d1: "Source" in the settings of a view whose source cannot be read (missing or unavailable) no longer leaves the view emptied of its columns, filters and grouping, with keys still naming the old source's properties: the pick, and a source created from its search, rebuild the view over the new source as "Connect a source" does (issue #831).
- Updated dependencies [88944d2]
- Updated dependencies [05a6ccc]
- Updated dependencies [af6689a]
- Updated dependencies [ce29ba4]
  - @labre/affine-database-block@4.11.0
  - @labre/affine-database-engine@4.11.0
  - @labre/global@4.11.0
  - @labre/affine-shared@4.11.0
  - @labre/affine-components@4.11.0
  - @labre/affine-ext-loader@4.11.0
  - @labre/affine-widget-slash-menu@4.11.0
  - @labre/std@4.11.0
  - @labre/store@4.11.0

## 4.10.0

### Patch Changes

- @labre/affine-components@4.10.0
- @labre/affine-database-block@4.10.0
- @labre/affine-database-engine@4.10.0
- @labre/affine-ext-loader@4.10.0
- @labre/affine-shared@4.10.0
- @labre/affine-widget-slash-menu@4.10.0
- @labre/global@4.10.0
- @labre/std@4.10.0
- @labre/store@4.10.0

## 4.9.0

### Patch Changes

- Updated dependencies [b28f9e0]
- Updated dependencies [bff537a]
- Updated dependencies [7fdf502]
- Updated dependencies [bb2c36b]
- Updated dependencies [429d2d4]
- Updated dependencies [37b0fca]
- Updated dependencies [e032f67]
- Updated dependencies [8b487f9]
  - @labre/affine-shared@4.9.0
  - @labre/std@4.9.0
  - @labre/affine-database-engine@4.9.0
  - @labre/affine-components@4.9.0
  - @labre/affine-widget-slash-menu@4.9.0
  - @labre/affine-database-block@4.9.0
  - @labre/affine-ext-loader@4.9.0
  - @labre/global@4.9.0
  - @labre/store@4.9.0

## 4.8.1

### Patch Changes

- @labre/affine-database-block@4.8.1
- @labre/affine-components@4.8.1
- @labre/affine-database-engine@4.8.1
- @labre/affine-ext-loader@4.8.1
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
  - @labre/std@4.8.0
  - @labre/affine-database-engine@4.8.0
  - @labre/affine-components@4.8.0
  - @labre/affine-database-block@4.8.0
  - @labre/affine-widget-slash-menu@4.8.0
  - @labre/affine-ext-loader@4.8.0
  - @labre/global@4.8.0
  - @labre/store@4.8.0

## 4.7.0

### Patch Changes

- Updated dependencies [14247c0]
  - @labre/affine-database-engine@4.7.0
  - @labre/affine-database-block@4.7.0
  - @labre/affine-components@4.7.0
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
  - @labre/affine-database-block@4.6.1
  - @labre/affine-components@4.6.1
  - @labre/affine-ext-loader@4.6.1
  - @labre/affine-shared@4.6.1
  - @labre/affine-widget-slash-menu@4.6.1
  - @labre/global@4.6.1
  - @labre/std@4.6.1
  - @labre/store@4.6.1

## 4.6.0

### Patch Changes

- Updated dependencies [f1f57c3]
- Updated dependencies [8eebb3b]
  - @labre/affine-database-engine@4.6.0
  - @labre/affine-database-block@4.6.0
  - @labre/affine-components@4.6.0
  - @labre/affine-ext-loader@4.6.0
  - @labre/affine-shared@4.6.0
  - @labre/affine-widget-slash-menu@4.6.0
  - @labre/global@4.6.0
  - @labre/std@4.6.0
  - @labre/store@4.6.0

## 4.5.0

### Patch Changes

- Updated dependencies [0473985]
- Updated dependencies [03bc39d]
  - @labre/affine-database-engine@4.5.0
  - @labre/affine-database-block@4.5.0
  - @labre/affine-shared@4.5.0
  - @labre/affine-components@4.5.0
  - @labre/affine-widget-slash-menu@4.5.0
  - @labre/affine-ext-loader@4.5.0
  - @labre/global@4.5.0
  - @labre/std@4.5.0
  - @labre/store@4.5.0

## 4.4.0

### Patch Changes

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
  - @labre/affine-database-block@4.4.0
  - @labre/affine-components@4.4.0
  - @labre/std@4.4.0
  - @labre/affine-shared@4.4.0
  - @labre/store@4.4.0
  - @labre/affine-widget-slash-menu@4.4.0
  - @labre/affine-ext-loader@4.4.0
  - @labre/global@4.4.0

## 4.3.0

### Patch Changes

- Updated dependencies [bba6fbd]
  - @labre/affine-components@4.3.0
  - @labre/affine-database-block@4.3.0
  - @labre/affine-database-engine@4.3.0
  - @labre/affine-widget-slash-menu@4.3.0
  - @labre/affine-ext-loader@4.3.0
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

### Patch Changes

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
  - @labre/affine-database-engine@4.2.0
  - @labre/affine-database-block@4.2.0
  - @labre/std@4.2.0
  - @labre/affine-shared@4.2.0
  - @labre/affine-components@4.2.0
  - @labre/affine-widget-slash-menu@4.2.0
  - @labre/affine-ext-loader@4.2.0
  - @labre/global@4.2.0
  - @labre/store@4.2.0

## 4.1.0

### Patch Changes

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
- Updated dependencies [b721773]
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
  - @labre/affine-database-block@4.1.0
  - @labre/affine-components@4.1.0
  - @labre/affine-shared@4.1.0
  - @labre/std@4.1.0
  - @labre/affine-widget-slash-menu@4.1.0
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
  - @labre/affine-database-block@4.0.0
  - @labre/affine-ext-loader@4.0.0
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
- Updated dependencies [d19e52a]
- Updated dependencies [d19e52a]
- Updated dependencies [d19e52a]
- Updated dependencies [d19e52a]
- Updated dependencies [d19e52a]
  - @labre/std@3.5.0
  - @labre/affine-shared@3.5.0
  - @labre/affine-components@3.5.0
  - @labre/affine-database-block@3.5.0
  - @labre/affine-database-engine@3.5.0
  - @labre/affine-widget-slash-menu@3.5.0
  - @labre/affine-ext-loader@3.5.0
  - @labre/global@3.5.0
  - @labre/store@3.5.0

## 3.4.0

### Patch Changes

- Updated dependencies [f0ccba0]
  - @labre/affine-components@3.4.0
  - @labre/affine-database-block@3.4.0
  - @labre/affine-database-engine@3.4.0
  - @labre/affine-widget-slash-menu@3.4.0
  - @labre/affine-ext-loader@3.4.0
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
  - @labre/affine-database-block@3.3.0
  - @labre/affine-database-engine@3.3.0
  - @labre/affine-widget-slash-menu@3.3.0
  - @labre/affine-ext-loader@3.3.0
  - @labre/global@3.3.0
  - @labre/store@3.3.0

## 3.2.0

### Patch Changes

- @labre/affine-components@3.2.0
- @labre/affine-database-block@3.2.0
- @labre/affine-database-engine@3.2.0
- @labre/affine-ext-loader@3.2.0
- @labre/affine-shared@3.2.0
- @labre/affine-widget-slash-menu@3.2.0
- @labre/global@3.2.0
- @labre/std@3.2.0
- @labre/store@3.2.0

## 3.1.0

### Patch Changes

- Updated dependencies [6181857]
  - @labre/affine-shared@3.1.0
  - @labre/affine-components@3.1.0
  - @labre/affine-database-block@3.1.0
  - @labre/affine-database-engine@3.1.0
  - @labre/affine-widget-slash-menu@3.1.0
  - @labre/affine-ext-loader@3.1.0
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
  - @labre/affine-database-block@3.0.0
  - @labre/affine-database-engine@3.0.0
  - @labre/affine-widget-slash-menu@3.0.0
  - @labre/affine-ext-loader@3.0.0
  - @labre/std@3.0.0
  - @labre/store@3.0.0

## 2.5.0

### Patch Changes

- @labre/affine-components@2.5.0
- @labre/affine-database-block@2.5.0
- @labre/affine-database-engine@2.5.0
- @labre/affine-ext-loader@2.5.0
- @labre/affine-shared@2.5.0
- @labre/affine-widget-slash-menu@2.5.0
- @labre/global@2.5.0
- @labre/std@2.5.0
- @labre/store@2.5.0

## 2.4.1

### Patch Changes

- @labre/affine-components@2.4.1
- @labre/affine-database-block@2.4.1
- @labre/affine-database-engine@2.4.1
- @labre/affine-ext-loader@2.4.1
- @labre/affine-shared@2.4.1
- @labre/affine-widget-slash-menu@2.4.1
- @labre/global@2.4.1
- @labre/std@2.4.1
- @labre/store@2.4.1

## 2.4.0

### Patch Changes

- @labre/affine-components@2.4.0
- @labre/affine-database-block@2.4.0
- @labre/affine-database-engine@2.4.0
- @labre/affine-ext-loader@2.4.0
- @labre/affine-shared@2.4.0
- @labre/affine-widget-slash-menu@2.4.0
- @labre/global@2.4.0
- @labre/std@2.4.0
- @labre/store@2.4.0

## 2.3.3

### Patch Changes

- @labre/affine-components@2.3.3
- @labre/affine-database-block@2.3.3
- @labre/affine-database-engine@2.3.3
- @labre/affine-ext-loader@2.3.3
- @labre/affine-shared@2.3.3
- @labre/affine-widget-slash-menu@2.3.3
- @labre/global@2.3.3
- @labre/std@2.3.3
- @labre/store@2.3.3

## 2.3.2

### Patch Changes

- @labre/affine-components@2.3.2
- @labre/affine-database-block@2.3.2
- @labre/affine-database-engine@2.3.2
- @labre/affine-ext-loader@2.3.2
- @labre/affine-shared@2.3.2
- @labre/affine-widget-slash-menu@2.3.2
- @labre/global@2.3.2
- @labre/std@2.3.2
- @labre/store@2.3.2

## 2.3.1

### Patch Changes

- @labre/affine-components@2.3.1
- @labre/affine-database-block@2.3.1
- @labre/affine-database-engine@2.3.1
- @labre/affine-ext-loader@2.3.1
- @labre/affine-shared@2.3.1
- @labre/affine-widget-slash-menu@2.3.1
- @labre/global@2.3.1
- @labre/std@2.3.1
- @labre/store@2.3.1

## 2.3.0

### Patch Changes

- @labre/affine-components@2.3.0
- @labre/affine-database-block@2.3.0
- @labre/affine-database-engine@2.3.0
- @labre/affine-ext-loader@2.3.0
- @labre/affine-shared@2.3.0
- @labre/affine-widget-slash-menu@2.3.0
- @labre/global@2.3.0
- @labre/std@2.3.0
- @labre/store@2.3.0

## 2.2.1

### Patch Changes

- @labre/affine-components@2.2.1
- @labre/affine-database-block@2.2.1
- @labre/affine-database-engine@2.2.1
- @labre/affine-ext-loader@2.2.1
- @labre/affine-shared@2.2.1
- @labre/affine-widget-slash-menu@2.2.1
- @labre/global@2.2.1
- @labre/std@2.2.1
- @labre/store@2.2.1

## 2.2.0

### Patch Changes

- @labre/affine-components@2.2.0
- @labre/affine-database-block@2.2.0
- @labre/affine-database-engine@2.2.0
- @labre/affine-ext-loader@2.2.0
- @labre/affine-shared@2.2.0
- @labre/affine-widget-slash-menu@2.2.0
- @labre/global@2.2.0
- @labre/std@2.2.0
- @labre/store@2.2.0

## 2.1.3

### Patch Changes

- @labre/affine-components@2.1.3
- @labre/affine-database-block@2.1.3
- @labre/affine-database-engine@2.1.3
- @labre/affine-ext-loader@2.1.3
- @labre/affine-shared@2.1.3
- @labre/affine-widget-slash-menu@2.1.3
- @labre/global@2.1.3
- @labre/std@2.1.3
- @labre/store@2.1.3

## 2.1.2

### Patch Changes

- @labre/affine-components@2.1.2
- @labre/affine-database-block@2.1.2
- @labre/affine-database-engine@2.1.2
- @labre/affine-ext-loader@2.1.2
- @labre/affine-shared@2.1.2
- @labre/affine-widget-slash-menu@2.1.2
- @labre/global@2.1.2
- @labre/std@2.1.2
- @labre/store@2.1.2

## 2.1.1

### Patch Changes

- @labre/affine-components@2.1.1
- @labre/affine-database-block@2.1.1
- @labre/affine-database-engine@2.1.1
- @labre/affine-ext-loader@2.1.1
- @labre/affine-shared@2.1.1
- @labre/affine-widget-slash-menu@2.1.1
- @labre/global@2.1.1
- @labre/std@2.1.1
- @labre/store@2.1.1

## 2.1.0

### Patch Changes

- @labre/affine-components@2.1.0
- @labre/affine-database-block@2.1.0
- @labre/affine-database-engine@2.1.0
- @labre/affine-ext-loader@2.1.0
- @labre/affine-shared@2.1.0
- @labre/affine-widget-slash-menu@2.1.0
- @labre/global@2.1.0
- @labre/std@2.1.0
- @labre/store@2.1.0

## 2.0.1

### Patch Changes

- @labre/affine-components@2.0.1
- @labre/affine-database-block@2.0.1
- @labre/affine-database-engine@2.0.1
- @labre/affine-ext-loader@2.0.1
- @labre/affine-shared@2.0.1
- @labre/affine-widget-slash-menu@2.0.1
- @labre/global@2.0.1
- @labre/std@2.0.1
- @labre/store@2.0.1

## 2.0.0

### Patch Changes

- @labre/affine-components@2.0.0
- @labre/affine-database-block@2.0.0
- @labre/affine-database-engine@2.0.0
- @labre/affine-ext-loader@2.0.0
- @labre/affine-shared@2.0.0
- @labre/affine-widget-slash-menu@2.0.0
- @labre/global@2.0.0
- @labre/std@2.0.0
- @labre/store@2.0.0

## 1.1.0

### Patch Changes

- @labre/affine-components@1.1.0
- @labre/affine-database-block@1.1.0
- @labre/affine-database-engine@1.1.0
- @labre/affine-ext-loader@1.1.0
- @labre/affine-shared@1.1.0
- @labre/affine-widget-slash-menu@1.1.0
- @labre/global@1.1.0
- @labre/std@1.1.0
- @labre/store@1.1.0

## 1.0.0

### Patch Changes

- @labre/affine-components@1.0.0
- @labre/affine-database-block@1.0.0
- @labre/affine-database-engine@1.0.0
- @labre/affine-ext-loader@1.0.0
- @labre/affine-shared@1.0.0
- @labre/affine-widget-slash-menu@1.0.0
- @labre/global@1.0.0
- @labre/std@1.0.0
- @labre/store@1.0.0

## 0.61.0

### Patch Changes

- @labre/affine-block-database@0.61.0
- @labre/affine-components@0.61.0
- @labre/data-view@0.61.0
- @labre/affine-ext-loader@0.61.0
- @labre/affine-shared@0.61.0
- @labre/affine-widget-slash-menu@0.61.0
- @labre/global@0.61.0
- @labre/std@0.61.0
- @labre/store@0.61.0

## 0.60.0

### Patch Changes

- @labre/affine-block-database@0.60.0
- @labre/affine-components@0.60.0
- @labre/data-view@0.60.0
- @labre/affine-ext-loader@0.60.0
- @labre/affine-shared@0.60.0
- @labre/affine-widget-slash-menu@0.60.0
- @labre/global@0.60.0
- @labre/std@0.60.0
- @labre/store@0.60.0

## 0.59.0

### Minor Changes

- 8c10a71: The full-page database draws the host's page title: `<affine-database-page>` gains `heading` (an element, typically `<doc-title>` with its `bodyBlockId`) and renders it first in its own viewport, which is now the page's only scroller, so a long table no longer shows a second scrollbar inside the page. On that page the title sits on the view bar (no bottom padding under the title, no top margin or padding on the block), and a table view scrolls with the page in both directions: its column header sticks natively to the top (it no longer jumps while scrolling) and the title and the view bar stay in view sideways. The table's wrapper and scroller gain the stable classes `dv-table-wrapper` and `dv-table-scroll-container`, and the column header no longer offsets itself by script when a host makes it sticky. Without `heading`, the page renders as before; a host that wrapped the page in its own viewport should pass its title as `heading` instead.

### Patch Changes

- Updated dependencies [8c10a71]
  - @labre/data-view@0.59.0
  - @labre/affine-block-database@0.59.0
  - @labre/affine-components@0.59.0
  - @labre/affine-ext-loader@0.59.0
  - @labre/affine-shared@0.59.0
  - @labre/affine-widget-slash-menu@0.59.0
  - @labre/global@0.59.0
  - @labre/std@0.59.0
  - @labre/store@0.59.0

## 0.58.0

### Patch Changes

- @labre/affine-block-database@0.57.0
- @labre/affine-components@0.57.0
- @labre/data-view@0.57.0
- @labre/affine-ext-loader@0.57.0
- @labre/affine-shared@0.57.0
- @labre/affine-widget-slash-menu@0.57.0
- @labre/global@0.57.0
- @labre/std@0.57.0
- @labre/store@0.57.0

## 0.56.0

### Patch Changes

- Updated dependencies [4b760e7]
  - @labre/store@0.56.0
  - @labre/affine-block-database@0.56.0
  - @labre/affine-components@0.56.0
  - @labre/data-view@0.56.0
  - @labre/affine-ext-loader@0.56.0
  - @labre/affine-shared@0.56.0
  - @labre/affine-widget-slash-menu@0.56.0
  - @labre/std@0.56.0
  - @labre/global@0.56.0

## 0.55.0

### Patch Changes

- Updated dependencies [c213d34]
  - @labre/data-view@0.55.0
  - @labre/affine-block-database@0.55.0
  - @labre/affine-components@0.55.0
  - @labre/affine-ext-loader@0.55.0
  - @labre/affine-shared@0.55.0
  - @labre/affine-widget-slash-menu@0.55.0
  - @labre/global@0.55.0
  - @labre/std@0.55.0
  - @labre/store@0.55.0

## 0.54.0

### Patch Changes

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
  - @labre/data-view@0.54.0
  - @labre/affine-block-database@0.54.0
  - @labre/affine-widget-slash-menu@0.54.0
  - @labre/affine-ext-loader@0.54.0
  - @labre/global@0.54.0
  - @labre/std@0.54.0
  - @labre/store@0.54.0

## 0.53.0

### Patch Changes

- Updated dependencies [3d9e204]
  - @labre/affine-shared@0.53.0
  - @labre/affine-block-database@0.53.0
  - @labre/affine-components@0.53.0
  - @labre/data-view@0.53.0
  - @labre/affine-widget-slash-menu@0.53.0
  - @labre/affine-ext-loader@0.53.0
  - @labre/global@0.53.0
  - @labre/std@0.53.0
  - @labre/store@0.53.0

## 0.52.0

### Patch Changes

- Updated dependencies [2124f31]
  - @labre/affine-shared@0.52.0
  - @labre/affine-block-database@0.52.0
  - @labre/affine-components@0.52.0
  - @labre/data-view@0.52.0
  - @labre/affine-widget-slash-menu@0.52.0
  - @labre/affine-ext-loader@0.52.0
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
  - @labre/affine-block-database@0.51.0
  - @labre/affine-components@0.51.0
  - @labre/data-view@0.51.0
  - @labre/affine-widget-slash-menu@0.51.0
  - @labre/affine-ext-loader@0.51.0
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

- f3582d9: A view's « Properties » list manages the properties, as in Notion, wherever it is drawn: the view options' "Properties" and the database's side panel (`affine-database-properties-panel`), for every view type, kanban, gallery and list included. A click on a row (not its eye, not its drag bar) opens the property's menu, the very one the table's column header opens: rename, type, hide in view, duplicate, delete. A last row « New property » adds one at the end of the source through the type picker, then opens its menu for the rename. Rename, type, duplicate, delete and add write the data source, so every view sees them; hiding and reordering stay per view. Read-only, the rows open nothing and « New property » is not drawn; the title keeps the header's rules (no type change, no hide, no delete). The menu is now one core builder, `propertyMenuItems(property, slots?)` / `popPropertyMenu(target, property, slots?)` in `data-view/src/core/common/property-menu.ts`, which the table header opens with its own entries (number format, filter, sort, insert, move) as slots; the header's menu is unchanged. `data-view-properties-setting` takes an optional `wording` (English without it), as do `popPropertiesSetting`, `typeConfig` and the menu builder; the table header resolves it from the editor. The menu's "Hide In View", "Duplicate" and "Delete", the "Property type" title and the popover's "Properties" now cross the translation seam ("Duplicate" and "Delete" reuse `com.labre.toolbar.{duplicate,delete}`; "Properties" reuses `com.labre.database.properties-panel.title`, now declared by `@labre/data-view` as `DATA_VIEW_PROPERTIES`, `PROPERTIES_PANEL_TITLE` being that wording). Nothing stored changes. New keys (FR in the host): `com.labre.data-view.properties.new`, `com.labre.data-view.property.{type,hide-in-view}`.

### Patch Changes

- Updated dependencies [f3582d9]
- Updated dependencies [f3582d9]
- Updated dependencies [f3582d9]
- Updated dependencies [f3582d9]
  - @labre/data-view@0.50.0
  - @labre/affine-components@0.50.0
  - @labre/affine-shared@0.50.0
  - @labre/affine-block-database@0.50.0
  - @labre/affine-widget-slash-menu@0.50.0
  - @labre/affine-ext-loader@0.50.0
  - @labre/global@0.50.0
  - @labre/std@0.50.0
  - @labre/store@0.50.0

## 0.49.0

### Minor Changes

- 651ffab: New bundle `@formicoidea/labre-core-database`, built from the new package `@labre/affine-database-editor` (ADR 0035 §4). It will hold the database editing chrome (the view bar, the full-page database, the creation entries); in this release its two extensions are registered but empty, so a host can wire them now: `DatabaseEditorViewExtension` always, `DatabaseEditorToolingViewExtension` under the `database` flag, both listed in `coreDatabaseBundle.extensions` from its `./descriptor`. The bundle depends on the exact `@formicoidea/labre-core` version and nothing else; core never imports it, and keeps rendering and editing every stored database without it. The `database` flag stays in core's `flags.ts`. `@labre/affine/frameworks` gains the data-only list `EDITOR_BUNDLES`; the umbrella registers both extensions, so the playground and the integration suite run them. Every other published bundle is unchanged.
- 651ffab: The tag menu, the date picker and new views' names speak the host's catalogue (ADR 0023). The tag menu of select and multi-select cells (the inline table, the bases, the chips band) keys its placeholder, tip, "Create", "Delete" and colour names; the date picker keys "Today", "Clear" and its arrows, and draws its day and month names with `Intl` in the editor's locale (`en-US` by default, which reads as before). A cell resolves these while it is in the editor and hands them to the popup (`BaseCellRenderer.wording`, `TagManagerOptions.wording`, `DatePicker.wording` and `DatePicker.locale`, all optional). A new view is named in the author's language at the gesture: each preset declares `defaultNameKey` beside its unchanged English `defaultName`, `viewDefaultName(meta, std)` resolves it, and `ViewManager.viewAdd(type, name?)`, `databaseViewInitTemplate(…, std?)` and `initDatabaseBlock(…, std?)` write the resolved name; the views bar's `addView`, which `AddViewMenuContext` hands the bundle, resolves it for "on an existing source" and "with a new source" too, and the bundle's preset entries show the resolved name; the table's group fold button keys "Expand group" / "Collapse group" (`com.labre.data-view.group.{expand,collapse}`); without an editor the English seed is written, as in 0.48, and a stored name is never re-translated. `SelectOptionColor` gains an optional `wording`. New keys (FR in the host): `com.labre.data-view.view.default-name.{table,kanban,calendar,gallery,list}`, `com.labre.data-view.tag.{placeholder,tip,create,color.teal}`, `com.labre.date-picker.{today,clear,previous-month,next-month}`; the colours reuse `com.labre.palette-name.*` and "Delete" `com.labre.toolbar.delete`.
- 651ffab: Three database seams and option edits from the title band (ADR 0035 §9a to §9c, issues B9, B10, B12). `DatabaseOpenRowExtension({ open })` (`@labre/affine/blocks/database`) receives every row a view opens when the source's rows are documents, with the view's stored `openIn` as `mode` (`side` when absent) and `newTab` for a Ctrl/Cmd click; without it, rows open in the detail panel as before. The view options' "Properties" asks `PropertiesPanelExtension` with `scope: 'source'`, and the bundle's `affine-database-properties-panel` element draws the view's properties list for the host to mount where it wants; without the seam, the popover stays. `DataSourcePickerExtension({ list, createDatabase?, createSource? })` (`@labre/affine/shared/services`) adds a "Linked view of a database" slash entry that inserts a view of an existing source (`popDataSourcePicker` in `@labre/core-database/view`); registered without `createDatabase`, "Table View" and "Kanban View" leave the slash menu, with it they ask the host for a new database. `TitleBandService.setData?` and `TitleBandProperty.dataWritable?` let a select chip create and rename options. New keys: `com.labre.database.properties-panel.{title,show-all,hide-all,unavailable}`, `com.labre.database.picker.{title,new-source,new-database,empty}`, `com.labre.database.slash.linked-view` and `.linked-view.description`. Nothing is written on load.
- 651ffab: The full page of a database lists its view settings for a host's menu, and a view can be imported from another database (ADR 0035, amendment of 2026-10-14; labre PRD REQ-DB-2, DB-4, DB-10). **"This view":** `<affine-database-page>` registers six `'view-menu'` commands (`database.view.layout`, `.group`, `.open-in`, `.properties`, `.save-template`, `.import`), so `getViewActions(std, 'page')` lists them and `runViewAction` runs them, on the full page only; a setting opens the very menu of the view settings entry (`openSetting(key)` of the view's options button, `popViewSetting` in `@labre/data-view`), listed where the view offers it and never on a read-only page. New keys `com.labre.database.view-menu.{layout,group,save-template,import}` ("Layout", "Group", "Save as template", "Import a view…"); "Open pages in" and "Properties" reuse `com.labre.data-view.open-in` and `com.labre.database.properties-panel.title`. **Import and templates, through the picker:** `DataSourcePickerService` gains two optional verbs, `importView(request)` (the host picks a view and maps its properties, then calls `request.add({ view, properties, mapping })`, which copies it as a new view on the current view's source, one undo step) and `saveViewTemplate(template)` (the current view without its filters, sorts and manual orders). "+ view" adds "Import a view from another database" (`com.labre.database.add-view.import`) when the picker imports. `remapView`, `defaultMapping` and `viewTemplateData` (pure, `@labre/core-database`) preview the copy for the host's dialog. `DatabaseViewAdded.source` gains `import`. No stored field changes.
- 651ffab: The database view bar behaves like Notion's and a database can be shown as a full page (ADR 0035 B11, B13).

  - **View bar (core).** As many tabs as the width allows, the rest under "N more" (`com.labre.data-view.views-bar.more`, `{{count}}`), which lists the views without a tab. The current view always keeps its tab, in place of the last one that would have fitted. "+" is always drawn after the tabs (no longer only when every tab fits) and is the bar's only creation entry: "N more" no longer offers "Create …". On a phone the tabs, "N more" and "+" are 44px tall. The tab menu's wordings are keys now (`com.labre.data-view.views-bar.view-name`, `.edit-view`, `.move-left`, `.move-right`, `.add-view`). `component-overflow` takes a `pinned` item and passes the hidden indices to `renderMore` as a second argument. New registry `AddViewMenuExtension` / `AddViewMenuIdentifier`, filled by the bundle, never by a host: absent, "+" lists the creatable presets as before.
  - **Hosted sources.** `HostedDataSourceBase` gains `resolvesSources` and `sourceOf(sourceId)`, read-only.
  - **`@labre/core-database`.** `DatabaseEditorToolingViewExtension` gives "+" its source entries on a source that resolves sources: "On an existing source" (each source the views read, and the sources of its database that the host's `DataSourcePickerExtension` lists with no view yet) and "With a new source" when that picker has `createSource`; a view added on a source stores its `sourceId`, and its default data is derived from that source. `DatabaseEditorViewExtension` defines `<affine-database-page .store .extensions .hostBlockId>` (`DatabasePageHost`): it builds a page editor on the database document that draws the views' block alone, without its title row or the page root's chrome; the schema blocks and the note can be neither selected, deleted, moved nor inserted into, and nothing is written. New keys: `com.labre.database.add-view.existing-source`, `.new-source`, `.untitled-source`, `com.labre.database.page.host-missing`.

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
  - @labre/data-view@0.49.0
  - @labre/affine-components@0.49.0
  - @labre/affine-block-database@0.49.0
  - @labre/affine-shared@0.49.0
  - @labre/affine-widget-slash-menu@0.49.0
  - @labre/affine-ext-loader@0.49.0
  - @labre/global@0.49.0
  - @labre/std@0.49.0
  - @labre/store@0.49.0
