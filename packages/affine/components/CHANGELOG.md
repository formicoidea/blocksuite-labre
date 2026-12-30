# @labre/affine-components

## 6.0.0

### Major Changes

- f23b469: The rest of the editor's chrome follows the dark theme: the phone panel's Embed and GitHub icons, the collapsed note's chevron, the embed cards' loading and error pictures, the canvas previews of a new note and a new frame, the Templates panel's spinner and scrollbar, the outline viewer's headings, the equation editor's confirm mark and the shadows of the database cards and floating panels now read theme tokens. In light, the code block's line numbers turn to the secondary grey they were meant to have; the rest looks as before.

  **Breaking change.** `@formicoidea/labre-core/components/icons` no longer exports `HighLightDuotoneIcon`. Import `HighLightDuotoneIcon` from `@blocksuite/icons/lit` instead. The unused custom element `affine-database-new-record-preview` is no longer registered.

### Patch Changes

- @labre/affine-model@6.0.0
- @labre/affine-shared@6.0.0
- @labre/global@6.0.0
- @labre/std@6.0.0
- @labre/store@6.0.0
- @labre/sync@6.0.0

## 5.7.0

### Patch Changes

- 42f50cc: Enter now opens the highlighted desktop submenu immediately, even in the first 100 ms after the menu appears. The hover delay still prevents accidental opening under the pointer.
- Updated dependencies [3e64245]
  - @labre/affine-shared@5.7.0
  - @labre/affine-model@5.7.0
  - @labre/global@5.7.0
  - @labre/std@5.7.0
  - @labre/store@5.7.0
  - @labre/sync@5.7.0

## 5.6.0

### Minor Changes

- 62b106b: A Node host can draw the charts of a view as the editor does: `@labre/affine/data-view/chart-option` exports `chartOption`, its input types, the default colours, the map's home framing and its offline outline, with no Lit, DOM or stylesheet.
- e08ed04: A Node host can group the rows of a view and total its columns as the editor does: `@labre/affine/data-view/calculations` exports `groupRows` and `columnTotal`. The hiding and the order of a date group set in one time zone now apply for readers in another.
- 803555b: The menus say what they are to a screen reader: the menu and its name, its entries, the ones that are checked (`menuitemradio`, `menuitemcheckbox`), the highlighted one, and a sub-menu that is open. A menu without a title or a search takes the name of the button it opened from, else "Options" (`com.labre.context-menu.name`). `menu.action` takes `multiple` for a list in which several entries can be selected at once. The two decimals buttons of a number's format measure 44 pixels on a touch screen, unchanged with a mouse.
- 76012e7: Renaming an option of a select writes its name once, when the field is left with Enter or a click elsewhere, instead of at each letter, and Escape gives the old name back: in a cell, in the title band and on the title of a board's column. A page locked meanwhile takes no name. `menu.input` takes `cancelOnEscape` for a field that works this way, and `onRemove`, called when the field leaves the page; without them, nothing changes.

### Patch Changes

- 7460efd: A date without time is the same calendar day for every reader: a line chart no longer moves it to the day before for a reader east of the chart's time zone, and a "before" or "after" condition means the day its author picked. `calculateChartRows` also takes such a date as `YYYY-MM-DD`. Dates with a time are unchanged.
- 8bddd1a: The date picker draws a new value in one render: the month is computed before the render instead of after it, which drew the previous one first.
- 3a755ac: A picture or file that is named on the page before its bytes are stored no longer says "not found" until a reload. It keeps loading while it is asked for again, six times over 90 seconds, once for all the blocks that show it. After that it says "not found", and is still asked for during about an hour, at one, two, four, then every five minutes. Later it is asked for each time the network is back or a block shows it again. An attachment can be replaced while its file is waited for. A host whose `get` throws is not asked again after its first error, even one that is not about the network: answer `null` for a file that may still come.
- df94deb: On a phone, a menu opened inside an element the host shows in the browser's top layer is no longer hidden under it: the host marks that element with `data-popup-root="top-layer"`.
- c987b13: Closing a popup with the keyboard gives the selection back to the document. A confirmed equation block is selected again, a confirmed inline equation puts the caret after itself, and a click elsewhere closes the equation editor without moving the caret away from the click. Escape now closes the equation editor (the formula is kept) and the iframe URL popup. The link popup, the code language list and the embed card modal follow the same rule.

  Editing an inline equation no longer loses what someone else types in the same paragraph at the same time. The whole text of the paragraph used to be replaced when the editor closed; only the formula is written now, and undo restores the previous one.

- 63b654c: Keep nested menus inside narrow windows when neither side of the parent has enough room.
- Updated dependencies [7460efd]
- Updated dependencies [6541436]
- Updated dependencies [e08ed04]
- Updated dependencies [52eb6e3]
- Updated dependencies [d397e1b]
- Updated dependencies [ec36026]
- Updated dependencies [f93e341]
- Updated dependencies [14e0596]
- Updated dependencies [6eb3746]
  - @labre/affine-shared@5.6.0
  - @labre/std@5.6.0
  - @labre/affine-model@5.6.0
  - @labre/store@5.6.0
  - @labre/global@5.6.0
  - @labre/sync@5.6.0

## 5.5.1

### Patch Changes

- b0d7aa6: A drop holding images and other files now inserts all of them, the images as images and the rest as attachments, next to each other in the page and side by side on the canvas; before, the images were silently lost. A host's drop option can declare the files it takes with the new optional `FileDropOptions.accept`; an option without it behaves as before.
- 910f591: A file dragged over a read-only document now shows the no-drop cursor and dropping it does nothing: it no longer throws "cannot modify data in readonly mode" on a page with no note, and the browser does not open the file in the tab.
- Updated dependencies [4aa60d2]
  - @labre/affine-shared@5.5.1
  - @labre/affine-model@5.5.1
  - @labre/global@5.5.1
  - @labre/std@5.5.1
  - @labre/store@5.5.1
  - @labre/sync@5.5.1

## 5.5.0

### Patch Changes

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

- Updated dependencies [633bd04]
  - @labre/affine-shared@5.5.0
  - @labre/affine-model@5.5.0
  - @labre/global@5.5.0
  - @labre/std@5.5.0
  - @labre/store@5.5.0
  - @labre/sync@5.5.0

## 5.4.0

### Minor Changes

- f29dd5c: The icon picker now opens on the default page and base glyphs (`Page`, `Table`, found by « page », « base », « database ») right after the Labre marks, then offers the senior-button glyph of each canvas framework twice: as drawn (`FrameworkWardley`, `FrameworkEdgy`, `FrameworkCynefin`, `FrameworkBpmn`, `FrameworkEventStorming`, `FrameworkCoreDomain`, `FrameworkContextMap`, `FrameworkC4`, `FrameworkUml`) and tinted with the picked colour (the same ids with `Color`). They paint without any framework bundle. The colour menu gains `slate`, `var(--affine-text-secondary-color, #475569)`, the grey of the default page glyph (new key `com.labre.color-name.slate`). Five AFFiNE logo variants are no longer offered (`Logo2`, `Logo2Duotone`, `Logo3`, `Logo3Duotone`, `Logo4Duotone`); a document that holds one still shows it.

### Patch Changes

- @labre/affine-model@5.4.0
- @labre/affine-shared@5.4.0
- @labre/global@5.4.0
- @labre/std@5.4.0
- @labre/store@5.4.0
- @labre/sync@5.4.0

## 5.3.2

### Patch Changes

- b8b2315: A photo with no MIME type is now inserted as an image, not as an attachment card, when it is dropped (page or canvas), pasted on the canvas, picked from the basket or chosen in « Replace » (#853). Pasting such a file in a page still makes an attachment.
- Updated dependencies [968412a]
- Updated dependencies [68eb194]
- Updated dependencies [b8b2315]
  - @labre/std@5.3.2
  - @labre/affine-shared@5.3.2
  - @labre/affine-model@5.3.2
  - @labre/global@5.3.2
  - @labre/store@5.3.2
  - @labre/sync@5.3.2

## 5.3.1

### Patch Changes

- @labre/affine-model@5.3.1
- @labre/affine-shared@5.3.1
- @labre/global@5.3.1
- @labre/std@5.3.1
- @labre/store@5.3.1
- @labre/sync@5.3.1

## 5.3.0

### Minor Changes

- dcde63d: Offer the Labre fish in its original colours and in the selected tint. Hide the previous brand in the picker while preserving icons in saved documents.

### Patch Changes

- @labre/affine-model@5.3.0
- @labre/affine-shared@5.3.0
- @labre/global@5.3.0
- @labre/std@5.3.0
- @labre/store@5.3.0
- @labre/sync@5.3.0

## 5.2.0

### Patch Changes

- @labre/affine-model@5.2.0
- @labre/affine-shared@5.2.0
- @labre/global@5.2.0
- @labre/std@5.2.0
- @labre/store@5.2.0
- @labre/sync@5.2.0

## 5.1.0

### Patch Changes

- Updated dependencies [ed62500]
  - @labre/affine-shared@5.1.0
  - @labre/affine-model@5.1.0
  - @labre/global@5.1.0
  - @labre/std@5.1.0
  - @labre/store@5.1.0
  - @labre/sync@5.1.0

## 5.0.0

### Major Changes

- e925796: Link-card images served by the image proxy now load with `crossorigin="anonymous"`, and the proxy URL is reactive (#844, port of toeverything/AFFiNE#16009). The bookmark card's favicon and banner, the GitHub, Loom and YouTube embed banners and the YouTube creator picture, the citation card's favicon and the footnote popup's favicon carry the attribute whenever their source goes through `ImageProxyService`, so a canvas export or a copy-as-image can read them. **Host action**: your image proxy must answer with `Access-Control-Allow-Origin` for the app's origin, or those images no longer display. With no proxy (`setImageProxyURL('')`) the remote URL is shown as before, without the attribute. `setImageProxyURL` called after the editor mounted now re-renders the cards already drawn. New method `ImageProxyService.crossOriginOf(src)`: `'anonymous'` for a source served by the proxy, `undefined` otherwise.

### Patch Changes

- Updated dependencies [6094855]
- Updated dependencies [e925796]
  - @labre/global@5.0.0
  - @labre/affine-shared@5.0.0
  - @labre/affine-model@5.0.0
  - @labre/std@5.0.0
  - @labre/store@5.0.0
  - @labre/sync@5.0.0

## 4.12.0

### Patch Changes

- Updated dependencies [681d162]
- Updated dependencies [3824afb]
- Updated dependencies [83f4bb2]
  - @labre/affine-model@4.12.0
  - @labre/affine-shared@4.12.0
  - @labre/global@4.12.0
  - @labre/std@4.12.0
  - @labre/store@4.12.0
  - @labre/sync@4.12.0

## 4.11.0

### Patch Changes

- Updated dependencies [af6689a]
- Updated dependencies [ce29ba4]
  - @labre/global@4.11.0
  - @labre/affine-shared@4.11.0
  - @labre/affine-model@4.11.0
  - @labre/std@4.11.0
  - @labre/store@4.11.0
  - @labre/sync@4.11.0

## 4.10.0

### Patch Changes

- @labre/affine-model@4.10.0
- @labre/affine-shared@4.10.0
- @labre/global@4.10.0
- @labre/std@4.10.0
- @labre/store@4.10.0
- @labre/sync@4.10.0

## 4.9.0

### Patch Changes

- 37b0fca: The mobile bottom sheet of a context menu (a base's property and view menus on a phone) now fits the screen width on a host that sets no global `box-sizing: border-box`: it no longer overflows by 16px, and "Done" and the toggle rows are no longer cut. "Done" is a full 44px touch target.

  The sheet and every light-DOM descendant of it (`mobile-menu *`, `::before`, `::after`) are now drawn in the border box. On a host without a global reset, an item rendered inside a phone sheet that sets both a width and a padding or border becomes narrower by that padding and border.

- Updated dependencies [b28f9e0]
- Updated dependencies [bff537a]
- Updated dependencies [bb2c36b]
  - @labre/affine-shared@4.9.0
  - @labre/std@4.9.0
  - @labre/affine-model@4.9.0
  - @labre/global@4.9.0
  - @labre/store@4.9.0
  - @labre/sync@4.9.0

## 4.8.1

### Patch Changes

- @labre/affine-model@4.8.1
- @labre/affine-shared@4.8.1
- @labre/global@4.8.1
- @labre/std@4.8.1
- @labre/store@4.8.1
- @labre/sync@4.8.1

## 4.8.0

### Patch Changes

- Updated dependencies [b687138]
- Updated dependencies [2564768]
  - @labre/affine-shared@4.8.0
  - @labre/std@4.8.0
  - @labre/affine-model@4.8.0
  - @labre/global@4.8.0
  - @labre/store@4.8.0
  - @labre/sync@4.8.0

## 4.7.0

### Patch Changes

- Updated dependencies [3c11be6]
  - @labre/affine-model@4.7.0
  - @labre/affine-shared@4.7.0
  - @labre/global@4.7.0
  - @labre/std@4.7.0
  - @labre/store@4.7.0
  - @labre/sync@4.7.0

## 4.6.1

### Patch Changes

- @labre/affine-model@4.6.1
- @labre/affine-shared@4.6.1
- @labre/global@4.6.1
- @labre/std@4.6.1
- @labre/store@4.6.1
- @labre/sync@4.6.1

## 4.6.0

### Patch Changes

- @labre/affine-model@4.6.0
- @labre/affine-shared@4.6.0
- @labre/global@4.6.0
- @labre/std@4.6.0
- @labre/store@4.6.0
- @labre/sync@4.6.0

## 4.5.0

### Patch Changes

- Updated dependencies [0473985]
  - @labre/affine-shared@4.5.0
  - @labre/affine-model@4.5.0
  - @labre/global@4.5.0
  - @labre/std@4.5.0
  - @labre/store@4.5.0
  - @labre/sync@4.5.0

## 4.4.0

### Patch Changes

- 67c493b: A screen reader now reads a date picker day as a full date in the picker's
  `locale` ("Tuesday, November 24, 2026" in `en-US`) instead of "2026-10-24(2)",
  which gave the month one too low. The cell's `data-date` attribute is now an
  ISO date (`2026-11-24`, zero-padded) instead of `2026-10-24(2)`. Fixes #736
  (upstream toeverything/AFFiNE#15870).
- Updated dependencies [098a74a]
- Updated dependencies [098a74a]
- Updated dependencies [53d49a9]
- Updated dependencies [f7584b1]
- Updated dependencies [9416f0c]
- Updated dependencies [1bd38b0]
  - @labre/std@4.4.0
  - @labre/affine-shared@4.4.0
  - @labre/store@4.4.0
  - @labre/affine-model@4.4.0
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

- @labre/affine-model@4.3.0
- @labre/affine-shared@4.3.0
- @labre/global@4.3.0
- @labre/std@4.3.0
- @labre/store@4.3.0
- @labre/sync@4.3.0

## 4.2.0

### Patch Changes

- ab0b3ec: Raise the `@floating-ui/dom` floor to `^1.7.6` in every manifest that declares it, which brings `@floating-ui/utils` to 0.2.12 (from 0.2.9): from 0.2.11 on, popups anchored in a scrolled page are placed where they belong. The lockfile now holds one version of each `@floating-ui/*` package (`@floating-ui/dom` 1.8.0, `@floating-ui/core` 1.8.0).
- Updated dependencies [82c5534]
- Updated dependencies [53b75d4]
- Updated dependencies [53b75d4]
- Updated dependencies [99eeeb9]
- Updated dependencies [62dd689]
- Updated dependencies [1cb683c]
- Updated dependencies [f7cba5d]
- Updated dependencies [5a66cd7]
  - @labre/std@4.2.0
  - @labre/affine-shared@4.2.0
  - @labre/affine-model@4.2.0
  - @labre/global@4.2.0
  - @labre/store@4.2.0
  - @labre/sync@4.2.0

## 4.1.0

### Minor Changes

- 6d7a084: Edgeless toolbar names, state and element toolbar height (#679). Every button
  of the canvas toolbar now has an accessible name, the same translated wording
  as its tooltip: the quick tools, the pen and the eraser, each senior tool
  (a framework's button is named after the framework, "Wardley map",
  "Cynefin / Estuarine"), "More Tools" and the two pager arrows. The tools expose
  their state as `aria-pressed` (the note and template tools and the mind map
  menu included); an action (undo, insert a text, add a file) exposes none. After paging the senior row, the arrow no longer keeps the
  tooltip of the tool it brought in. `edgeless-tool-icon-button` gains `label`
  (its name when its tooltip is a template) and `onToolbarRow`; it names and
  states itself only on the toolbar row or when given a `label`, so its other
  uses (panels, menus, auto-complete) keep the attributes their owner gives; its `active`
  defaults to `undefined` instead of `false`. The pen's senior tool declares the
  `com.labre.brush.tooltip.pen` key. New keys for the host's catalogue:
  `com.labre.edgeless-toolbar.previous-tools` ("Previous tools") and
  `com.labre.edgeless-toolbar.next-tools` ("Next tools"). The element (contextual)
  toolbar, which also draws the page view's formatting toolbar, is 40px tall
  border included (`box-sizing: border-box`), instead of a 36px content box plus its
  border (measured 37 to 38px depending on the browser, in 4.0.0 and before); the code block's bar keeps its size.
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

- f54c196: Every context-menu (`affine-menu`) entry flagged `delete-item` (database, table
  block and selection pane menus, such as a database column's or row's "Delete")
  is drawn as destructive at rest: label and icon in `--affine-error-color`, with
  `--affine-background-error-color` as the row background on hover and while the
  entry holds a popup open. On a phone the label of such an entry, which stayed
  in the primary text colour, now takes the error colour too (#677). The menu
  panel keeps its 4px corners and its `--affine-overlay-panel-shadow`. The
  library ships no colour value: the host theme must give `errorColor` a 4.5:1
  contrast on `layer/background/overlayPanel` and on `backgroundErrorColor`, in
  each theme.

### Patch Changes

- 84c6752: Canvas toolbar keyboard focus, as accepted on #691 (ADR 0054, amendment of
  2026-11-21). Tab from the canvas now comes back to the toolbar button the user
  last used — the last one the keyboard stood on, clicked (primary button) or
  pressed through the Alt+←/→ highlight — instead of always the active tool,
  which a placed shape turned back into the first button; until the toolbar is
  used, it is the active tool's, as before. A clicked one-shot button (Undo, Add
  file) therefore becomes the stop too. A click still focuses nothing; a tool
  picked from the canvas moves no stop; a remembered tool on another page of the
  senior row has the row turned to it; one folded away by a narrow width leaves
  the stop on the active tool, and the first Tab there makes that the one used
  last. Nothing is stored. Sub-menus are unchanged.

  The keyboard's ring is drawn whole: on the large tools (Note, Pen, the
  frameworks…) it sits inside the toolbar, clear of its border, instead of on
  it and cut at the bottom; every large tool drawn as one button (Note, Text,
  Add file, Shape, the frameworks…) gets the same ring round its whole cell,
  where Text's crossed its lettering and Add file's left the card and paperclip
  out; the pen and the eraser keep one ring each; every ring is drawn above the
  tool's artwork, which used to hide part of it; the buttons of a slide-out menu
  draw their ring on their own box again, not 2px inside it over the icon. On a
  colour swatch, everywhere the colour grid is used, the selection ring (now
  28px) and the focus ring are drawn from one box, concentric at any pixel ratio,
  where they sat visibly off-centre. In the slide-out menus a control the
  keyboard reaches at the strip's edge (the width slider, the last swatch) is
  scrolled in with its ring; a mouse press on a half-shown control no longer
  slides the strip under the pointer. After a prefix (the pen menu's pens) the
  strip's content starts 5px further right and the menu is 5px wider. An Escape
  typed while a menu is still sliding shut no longer opens it again. A large
  tool's ring shows only for a focus that shows rings (`:focus-visible`), as
  every other button's: a host's `focusRow()` after a mouse gesture draws none,
  and while the tool's menu has the keyboard the cell draws none either.
  A press through the highlight just after it turned the page remembers the tool
  pressed, not the one the page showed before. An unchosen swatch has no border
  at all, so forced-colours mode does not draw it as chosen.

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

- Updated dependencies [f92920b]
- Updated dependencies [1d9baf6]
- Updated dependencies [810c0ed]
  - @labre/affine-shared@4.1.0
  - @labre/std@4.1.0
  - @labre/affine-model@4.1.0
  - @labre/global@4.1.0
  - @labre/store@4.1.0
  - @labre/sync@4.1.0

## 4.0.0

### Patch Changes

- Updated dependencies [4575d50]
- Updated dependencies [a5a067f]
- Updated dependencies [1ede10d]
  - @labre/store@4.0.0
  - @labre/affine-shared@4.0.0
  - @labre/affine-model@4.0.0
  - @labre/std@4.0.0
  - @labre/global@4.0.0
  - @labre/sync@4.0.0

## 3.5.0

### Minor Changes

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

- d19e52a: The Wrap and Line number switches of the code block's "more" menu flip their setting once, whether the user clicks the switch or the row, and the switch always shows the stored value (#660, upstream toeverything/AFFiNE#15782). `<toggle-switch>` now keeps its click to itself (a row holding one no longer receives it), reads the new value from its checkbox and binds it as a property; a host that relied on a switch's click reaching an enclosing element must listen to `onChange` instead.
- d19e52a: A `menu.toggleSwitch` row now flips its setting once per click: a click on the row calls `onChange(!on)` (it used to hand back the value the row was built with, so it changed nothing or undid a flip), and a click on its switch no longer also reaches the row. A caller that keeps a static `on` still needs to rebuild the row (for instance through `menu.dynamic`) for a second click on the row to flip back.
- d19e52a: `createLitPortal({ closeOnClickAway: true })` no longer closes a portal on a click inside it when the portal is held by a shadow tree: the click-away test reads the event's composed path instead of its retargeted `target`. The zoom bar's vertical menu now stays open while you zoom with it; a click outside still closes every such portal.
- Updated dependencies [3fd7f03]
- Updated dependencies [d19e52a]
- Updated dependencies [d19e52a]
- Updated dependencies [d19e52a]
- Updated dependencies [d19e52a]
  - @labre/std@3.5.0
  - @labre/affine-shared@3.5.0
  - @labre/affine-model@3.5.0
  - @labre/global@3.5.0
  - @labre/store@3.5.0
  - @labre/sync@3.5.0

## 3.4.0

### Minor Changes

- f0ccba0: `edgeless-color-picker` mounts outside an editor. `std` is now optional (read
  from the Lit context when an editor provides it, undefined and never touched
  otherwise), and three optional properties serve a host that embeds the picker
  on its own: `labels` carries the host's words for the `Colors` / `Custom` tabs
  and the `Normal` / `Light` / `Dark` modes (the editor's English wording fills
  any gap), `hideAlpha` drops the alpha slider and the `%` field and makes
  `pick` report a 6-digit hex, `hideTabs` drops the tab bar so only the
  single-colour custom picker shows. `hex6# @labre/affine-components reads the current colour as
`#rrggbb` either way. The palette canvas no longer throws where there is no 2d
  context (jsdom, happy-dom). Toolbars that leave the options off see no change.

### Patch Changes

- @labre/affine-model@3.4.0
- @labre/affine-shared@3.4.0
- @labre/global@3.4.0
- @labre/std@3.4.0
- @labre/store@3.4.0
- @labre/sync@3.4.0

## 3.3.0

### Patch Changes

- Updated dependencies [09a0c0b]
  - @labre/std@3.3.0
  - @labre/affine-shared@3.3.0
  - @labre/affine-model@3.3.0
  - @labre/global@3.3.0
  - @labre/store@3.3.0
  - @labre/sync@3.3.0

## 3.2.0

### Patch Changes

- @labre/affine-model@3.2.0
- @labre/affine-shared@3.2.0
- @labre/global@3.2.0
- @labre/std@3.2.0
- @labre/store@3.2.0
- @labre/sync@3.2.0

## 3.1.0

### Patch Changes

- Updated dependencies [6181857]
  - @labre/affine-shared@3.1.0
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

### Patch Changes

- Updated dependencies [0d3dac4]
- Updated dependencies [0610ec1]
- Updated dependencies [260fcd6]
- Updated dependencies [56c1183]
- Updated dependencies [3dd3c9f]
  - @labre/affine-shared@3.0.0
  - @labre/global@3.0.0
  - @labre/affine-model@3.0.0
  - @labre/std@3.0.0
  - @labre/store@3.0.0
  - @labre/sync@3.0.0

## 2.5.0

### Patch Changes

- @labre/affine-model@2.5.0
- @labre/affine-shared@2.5.0
- @labre/global@2.5.0
- @labre/std@2.5.0
- @labre/store@2.5.0
- @labre/sync@2.5.0

## 2.4.1

### Patch Changes

- @labre/affine-model@2.4.1
- @labre/affine-shared@2.4.1
- @labre/global@2.4.1
- @labre/std@2.4.1
- @labre/store@2.4.1
- @labre/sync@2.4.1

## 2.4.0

### Patch Changes

- @labre/affine-model@2.4.0
- @labre/affine-shared@2.4.0
- @labre/global@2.4.0
- @labre/std@2.4.0
- @labre/store@2.4.0
- @labre/sync@2.4.0

## 2.3.3

### Patch Changes

- @labre/affine-model@2.3.3
- @labre/affine-shared@2.3.3
- @labre/global@2.3.3
- @labre/std@2.3.3
- @labre/store@2.3.3
- @labre/sync@2.3.3

## 2.3.2

### Patch Changes

- @labre/affine-model@2.3.2
- @labre/affine-shared@2.3.2
- @labre/global@2.3.2
- @labre/std@2.3.2
- @labre/store@2.3.2
- @labre/sync@2.3.2

## 2.3.1

### Patch Changes

- @labre/affine-model@2.3.1
- @labre/affine-shared@2.3.1
- @labre/global@2.3.1
- @labre/std@2.3.1
- @labre/store@2.3.1
- @labre/sync@2.3.1

## 2.3.0

### Patch Changes

- @labre/affine-model@2.3.0
- @labre/affine-shared@2.3.0
- @labre/global@2.3.0
- @labre/std@2.3.0
- @labre/store@2.3.0
- @labre/sync@2.3.0

## 2.2.1

### Patch Changes

- @labre/affine-model@2.2.1
- @labre/affine-shared@2.2.1
- @labre/global@2.2.1
- @labre/std@2.2.1
- @labre/store@2.2.1
- @labre/sync@2.2.1

## 2.2.0

### Patch Changes

- @labre/affine-model@2.2.0
- @labre/affine-shared@2.2.0
- @labre/global@2.2.0
- @labre/std@2.2.0
- @labre/store@2.2.0
- @labre/sync@2.2.0

## 2.1.3

### Patch Changes

- @labre/affine-model@2.1.3
- @labre/affine-shared@2.1.3
- @labre/global@2.1.3
- @labre/std@2.1.3
- @labre/store@2.1.3
- @labre/sync@2.1.3

## 2.1.2

### Patch Changes

- @labre/affine-model@2.1.2
- @labre/affine-shared@2.1.2
- @labre/global@2.1.2
- @labre/std@2.1.2
- @labre/store@2.1.2
- @labre/sync@2.1.2

## 2.1.1

### Patch Changes

- @labre/affine-model@2.1.1
- @labre/affine-shared@2.1.1
- @labre/global@2.1.1
- @labre/std@2.1.1
- @labre/store@2.1.1
- @labre/sync@2.1.1

## 2.1.0

### Patch Changes

- @labre/affine-model@2.1.0
- @labre/affine-shared@2.1.0
- @labre/global@2.1.0
- @labre/std@2.1.0
- @labre/store@2.1.0
- @labre/sync@2.1.0

## 2.0.1

### Patch Changes

- @labre/affine-model@2.0.1
- @labre/affine-shared@2.0.1
- @labre/global@2.0.1
- @labre/std@2.0.1
- @labre/store@2.0.1
- @labre/sync@2.0.1

## 2.0.0

### Patch Changes

- @labre/affine-model@2.0.0
- @labre/affine-shared@2.0.0
- @labre/global@2.0.0
- @labre/std@2.0.0
- @labre/store@2.0.0
- @labre/sync@2.0.0

## 1.1.0

### Patch Changes

- @labre/affine-model@1.1.0
- @labre/affine-shared@1.1.0
- @labre/global@1.1.0
- @labre/std@1.1.0
- @labre/store@1.1.0
- @labre/sync@1.1.0

## 1.0.0

### Patch Changes

- @labre/affine-model@1.0.0
- @labre/affine-shared@1.0.0
- @labre/global@1.0.0
- @labre/std@1.0.0
- @labre/store@1.0.0
- @labre/sync@1.0.0

## 0.61.0

### Patch Changes

- @labre/affine-model@0.61.0
- @labre/affine-shared@0.61.0
- @labre/global@0.61.0
- @labre/std@0.61.0
- @labre/store@0.61.0
- @labre/sync@0.61.0

## 0.60.0

### Patch Changes

- @labre/affine-model@0.60.0
- @labre/affine-shared@0.60.0
- @labre/global@0.60.0
- @labre/std@0.60.0
- @labre/store@0.60.0
- @labre/sync@0.60.0

## 0.59.0

### Patch Changes

- @labre/affine-model@0.59.0
- @labre/affine-shared@0.59.0
- @labre/global@0.59.0
- @labre/std@0.59.0
- @labre/store@0.59.0
- @labre/sync@0.59.0

## 0.58.0

### Patch Changes

- @labre/affine-model@0.57.0
- @labre/affine-shared@0.57.0
- @labre/global@0.57.0
- @labre/std@0.57.0
- @labre/store@0.57.0
- @labre/sync@0.57.0

## 0.56.0

### Patch Changes

- Updated dependencies [4b760e7]
  - @labre/store@0.56.0
  - @labre/affine-model@0.56.0
  - @labre/affine-shared@0.56.0
  - @labre/std@0.56.0
  - @labre/global@0.56.0
  - @labre/sync@0.56.0

## 0.55.0

### Patch Changes

- @labre/affine-model@0.55.0
- @labre/affine-shared@0.55.0
- @labre/global@0.55.0
- @labre/std@0.55.0
- @labre/store@0.55.0
- @labre/sync@0.55.0

## 0.54.0

### Minor Changes

- 5d40ad2: New host seam `PageDropExtension({ verdict, drop })`: a page dragged from the host's own chrome (a sidebar tree) into the editor. On every dragover the editor asks `verdict({ types, docId })`: a refused page draws no drop line and the browser shows its no-drop cursor (a read-only document always refuses); an accepted one draws the drop line. On the drop the host's `drop({ dataTransfer, docId })` decides what it means (Labre moves the page under the open one) and returns `{ pageId, undo?, redo? }`; the editor places an ordinary `affine:embed-linked-doc` card on the drop line, or centred on the drop point on the canvas, in one undo step that also calls the host's `undo` / `redo`. No stored format changes. Without the seam nothing changes.

### Patch Changes

- 5d40ad2: Dark canvas for the notations (ADR 0039). With `data-theme="dark"` the framework boards are no longer white cards: the paper and the inks drawn on it resolve at paint time through `NOTATION_NEUTRALS_DARK` and each framework's `NotationDarkPaletteExtension`, while the hues of every standard (EDGY's facets, the C4 ladder) stay as drawn. Nothing stored changes, a colour typed by hand is painted as stored, and the SVG export always paints light. New exports: `NOTATION_NEUTRALS_DARK` (`@labre/affine-shared/consts`), `NotationTint`, `notationColor`, `NotationDarkPaletteExtension` and `CanvasRenderer.withColorScheme` / `getInkColorValue` (`@labre/affine-block-surface`). The chrome's last hard-coded light colours (data-view drag bars, colour picker caption, menu input focus ring, scrollbar thumb, `@` menu mask, auto-connect navigator, auto-complete arrows, keyboard toolbar pressed state) now go through theme tokens.
- 5d40ad2: A base's "View settings" and "Property settings" sheets on a phone now speak the host's catalogue: every entry goes through a `com.labre.*` key, and "Done" (`com.labre.context-menu.done`) is translated on the sheet and on any sub-sheet it opens. A phone's sheet hangs from the body, out of the editor's DOM; its modal now provides the editor of the element it opens from (`PopupTarget.element`, optional, set by `popupTargetFromElement`). The view settings' "Layout" shows the preset's translated name, and the phone's column header reads the same property menu as the desktop's (`propertyMenuItems`).

  Reused keys: `com.labre.database.view-menu.layout` and `.group` (now declared by `@labre/data-view`, restated by the database editor), `com.labre.selection-pane.filter`, `com.labre.database.properties-panel.title`, `com.labre.data-view.views-bar.view-name`, `.move-left`, `.move-right`, `com.labre.toolbar.duplicate`, `.delete`. New keys: `com.labre.data-view.view-settings`, `.sort`, `.sort.count`, `.filter.count`, `.properties.shown`, `.property.settings`, `.property.name`, `.property.type-entry`, `.property.insert-left`, `.property.insert-right`. A sheet's "Done" is no longer cut to its first letters by a longer translation ("Terminé"): it takes the width it needs and the title stays centred. "Insert Left Column", "Insert Right Column", "Move Left" and "Move Right" read in sentence case on the phone.

- 5d40ad2: Base views on a phone. The mobile table scrolls sideways inside its own wrapper, the title column stays pinned and opaque, and the row actions no longer cover the title. A context menu on a phone (view settings, filter, sort) opens as a bottom action sheet over a scrim, and a tap on the scrim closes it. The view menu, search, "+ New" and "+ Add filter" are 44px under a coarse pointer. Search now shows on a phone; filter and sort were already in the view menu. "N more" and "+" no longer wrap over "+ Add filter". When the tabs and the tools do not fit side by side, the tools drop to their own line. The full-page base hides its own title row and narrows its margins to 24px under 640px. New keys: `com.labre.data-view.new-record`, `com.labre.data-view.new-record.short`, `com.labre.data-view.group.ungrouped`, `com.labre.data-view.filter.add`, `com.labre.data-view.search.placeholder`, `com.labre.data-view.search.clear-hint`. A base's empty title reads `com.labre.doc.untitled`. No stored format change.
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
  - @labre/affine-shared@0.54.0
  - @labre/affine-model@0.54.0
  - @labre/global@0.54.0
  - @labre/std@0.54.0
  - @labre/store@0.54.0
  - @labre/sync@0.54.0

## 0.53.0

### Patch Changes

- Updated dependencies [3d9e204]
  - @labre/affine-shared@0.53.0
  - @labre/affine-model@0.53.0
  - @labre/global@0.53.0
  - @labre/std@0.53.0
  - @labre/store@0.53.0
  - @labre/sync@0.53.0

## 0.52.0

### Patch Changes

- Updated dependencies [2124f31]
  - @labre/affine-shared@0.52.0
  - @labre/affine-model@0.52.0
  - @labre/global@0.52.0
  - @labre/std@0.52.0
  - @labre/store@0.52.0
  - @labre/sync@0.52.0

## 0.51.0

### Patch Changes

- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
  - @labre/affine-shared@0.51.0
  - @labre/affine-model@0.51.0
  - @labre/global@0.51.0
  - @labre/std@0.51.0
  - @labre/store@0.51.0
  - @labre/sync@0.51.0

## 0.50.0

### Patch Changes

- f3582d9: The database colour grid (a select option's colour, a conditional colour rule's, the kanban group header's) now pages like the canvas colour picker: the ten chip colours stay on the first page, then one page per framework whose tooling is on, its colours softened into chip colours that read in light and dark (ADR 0036 amendment of 2026-10-14, "framework pages"). A framework switched off offers no page; a colour picked from it keeps painting.

  - A softened colour is stored as one string, `color-mix(in srgb, #rrggbb NN%, var(--affine-v2-layer-background-primary))`: 30% of the framework colour, or, for a colour that is already pastel, the share that keeps its light look exactly. Every swatch carries primary text above WCAG AA in both themes (8.8:1 light, 5.4:1 dark at worst). A host theme must keep the `--affine-v2-layer-background-primary` name defined in both schemes (the Labre theme's `--affine-*` aliases do).
  - A conditional colour rule now paints such a value too, through a strict check of that exact shape (`isSoftenedChipColor`); any other unknown value is still refused. Picking a first-page colour writes exactly what it wrote before.
  - New exports from `@labre/data-view`: `softenedChipColor`, `isSoftenedChipColor`, `SOFTENED_BACKGROUND_TOKEN`, `SOFTENED_SHARE`, `PASTEL_MAX_SHARE`, `softenedFrameworkPalettes`, `selectOptionColorPages`, `DataViewColorCarousel` (`<dv-color-carousel>`, registered by `coreEffects`); `selectOptionColorGrid` and `TagSelectOptions` take an optional `std`. From `@labre/affine-components/color-picker`: `contributedFrameworkPalettes(std)`.
  - Every framework palette (`FrameworkPaletteExtension`) now registers in the page scope as well as the edgeless one, still from the flag-gated view extension.

- f3582d9: A select option's colour and a conditional colour rule's are now picked from the canvas colour grid (`<edgeless-color-panel>`) instead of a list of ten menu rows, in the option menu, the rule menu and the kanban group header: the same ten chip colours, each named in the host's language, the current one ringed. The value written is unchanged, the same `selectOptionColors` string as before (ADR 0036 amendment of 2026-10-14).

  - `selectOptionColorGrid` (the grid as one menu entry) and `selectOptionColorPalettes` replace `selectOptionColorActions`, introduced in the same release.
  - Every colour panel, the canvas's included, is keyboard-operable: one Tab stop, the arrow keys move between swatches, Enter or Space picks, a focused swatch shows a focus ring. A swatch shows its colour name as a tooltip. Pointer picking is unchanged.
  - A colour panel swatch also paints through an inline `fill` style, so a CSS variable colour string paints in every engine; a plain colour paints as before.

- Updated dependencies [f3582d9]
  - @labre/affine-model@0.50.0
  - @labre/affine-shared@0.50.0
  - @labre/global@0.50.0
  - @labre/std@0.50.0
  - @labre/store@0.50.0
  - @labre/sync@0.50.0

## 0.49.0

### Minor Changes

- 651ffab: The tag menu, the date picker and new views' names speak the host's catalogue (ADR 0023). The tag menu of select and multi-select cells (the inline table, the bases, the chips band) keys its placeholder, tip, "Create", "Delete" and colour names; the date picker keys "Today", "Clear" and its arrows, and draws its day and month names with `Intl` in the editor's locale (`en-US` by default, which reads as before). A cell resolves these while it is in the editor and hands them to the popup (`BaseCellRenderer.wording`, `TagManagerOptions.wording`, `DatePicker.wording` and `DatePicker.locale`, all optional). A new view is named in the author's language at the gesture: each preset declares `defaultNameKey` beside its unchanged English `defaultName`, `viewDefaultName(meta, std)` resolves it, and `ViewManager.viewAdd(type, name?)`, `databaseViewInitTemplate(…, std?)` and `initDatabaseBlock(…, std?)` write the resolved name; the views bar's `addView`, which `AddViewMenuContext` hands the bundle, resolves it for "on an existing source" and "with a new source" too, and the bundle's preset entries show the resolved name; the table's group fold button keys "Expand group" / "Collapse group" (`com.labre.data-view.group.{expand,collapse}`); without an editor the English seed is written, as in 0.48, and a stored name is never re-translated. `SelectOptionColor` gains an optional `wording`. New keys (FR in the host): `com.labre.data-view.view.default-name.{table,kanban,calendar,gallery,list}`, `com.labre.data-view.tag.{placeholder,tip,create,color.teal}`, `com.labre.date-picker.{today,clear,previous-month,next-month}`; the colours reuse `com.labre.palette-name.*` and "Delete" `com.labre.toolbar.delete`.

### Patch Changes

- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
- Updated dependencies [651ffab]
  - @labre/affine-shared@0.49.0
  - @labre/affine-model@0.49.0
  - @labre/global@0.49.0
  - @labre/std@0.49.0
  - @labre/store@0.49.0
  - @labre/sync@0.49.0

## 0.48.0

### Patch Changes

- Updated dependencies [846e42c]
- Updated dependencies [846e42c]
  - @labre/affine-shared@0.48.0
  - @labre/affine-model@0.48.0
  - @labre/global@0.48.0
  - @labre/std@0.48.0
  - @labre/store@0.48.0
  - @labre/sync@0.48.0

## 0.47.1

### Patch Changes

- d796aed: The English fallbacks call the Labre page a page: every `com.labre.*` wording that said "doc" or "document" for the page being edited now says "page" ("Copy page link", "Linked page created", "Insert into Page", "Switch to page mode…", the note display modes, the linked-page embeds and slash items, the import descriptions…). No key, command id or stored value changed; a host that ships its own English catalogue should take the new values (75 keys; `getTranslationKeyManifest()` returns the new values). "Document" stays where it names an imported file (a BPMN, XMI or PlantUML source, a file being imported) and in "Google Docs". The slash items "New Doc" and "Linked Doc" are now named "New Page" and "Linked Page", which is also the `control` their `SelectSlashMenuItem` telemetry reports.
- Updated dependencies [d796aed]
  - @labre/affine-shared@0.47.1
  - @labre/affine-model@0.47.1
  - @labre/global@0.47.1
  - @labre/std@0.47.1
  - @labre/store@0.47.1
  - @labre/sync@0.47.1

## 0.47.0

### Patch Changes

- Updated dependencies [9318a00]
- Updated dependencies [9318a00]
  - @labre/affine-shared@0.47.0
  - @labre/std@0.47.0
  - @labre/affine-model@0.47.0
  - @labre/global@0.47.0
  - @labre/store@0.47.0
  - @labre/sync@0.47.0

## 0.46.2

### Patch Changes

- cc86d33: Links only open `http:`, `https:` and `mailto:` addresses (and scheme-less ones such as `example.com`, read as https). A link stored with any other scheme (`javascript:`, `data:`, `vbscript:`, `file:`, also when spelled with mixed case, spaces or control characters) still shows its text but renders no href and opens nothing: the inline link, its hover preview, the bookmark and the GitHub, YouTube, Loom and Figma embed cards, footnote URL references, the database link cell and the canvas element link button. The Markdown import drops the link mark of such a link and keeps its text. Nothing stored is rewritten. New export `isSafeLinkUrl(url)` in `@labre/affine-shared/utils`, the predicate every one of these sites calls.
- Updated dependencies [cc86d33]
  - @labre/affine-shared@0.46.2
  - @labre/affine-model@0.46.2
  - @labre/global@0.46.2
  - @labre/std@0.46.2
  - @labre/store@0.46.2
  - @labre/sync@0.46.2

## 0.46.1

### Patch Changes

- @labre/affine-model@0.46.1
- @labre/affine-shared@0.46.1
- @labre/global@0.46.1
- @labre/std@0.46.1
- @labre/store@0.46.1
- @labre/sync@0.46.1

## 0.46.0

### Patch Changes

- Updated dependencies [f076627]
  - @labre/affine-shared@0.46.0
  - @labre/affine-model@0.46.0
  - @labre/global@0.46.0
  - @labre/std@0.46.0
  - @labre/store@0.46.0
  - @labre/sync@0.46.0

## 0.45.1

### Patch Changes

- Updated dependencies [ffe75a2]
  - @labre/affine-shared@0.45.1
  - @labre/affine-model@0.45.1
  - @labre/global@0.45.1
  - @labre/std@0.45.1
  - @labre/store@0.45.1
  - @labre/sync@0.45.1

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
  - @labre/std@0.45.0
  - @labre/affine-model@0.45.0
  - @labre/global@0.45.0
  - @labre/store@0.45.0
  - @labre/sync@0.45.0

## 0.44.0

### Minor Changes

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

### Patch Changes

- 2447500: The code block's language search now matches the display label as well as the
  id and aliases, case-insensitively, ranking id and alias hits above label-only
  hits, and no longer reorders the recently-used language list when the query is
  empty. Switching language while a grammar is still loading no longer repaints
  the block with the previous language's highlighting, and concurrent loads of
  the same grammar share one request.
- Updated dependencies [a7c4643]
- Updated dependencies [871e571]
- Updated dependencies [e13b46e]
- Updated dependencies [68242dc]
- Updated dependencies [11a7710]
- Updated dependencies [11a7710]
- Updated dependencies [4d12815]
- Updated dependencies [2f4df91]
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
  - @labre/affine-model@0.44.0
  - @labre/global@0.44.0
  - @labre/store@0.44.0
  - @labre/sync@0.44.0

## 0.43.1

### Patch Changes

- Updated dependencies [2602909]
  - @labre/affine-shared@0.43.1
  - @labre/affine-model@0.43.1
  - @labre/global@0.43.1
  - @labre/std@0.43.1
  - @labre/store@0.43.1
  - @labre/sync@0.43.1

## 0.43.0

### Patch Changes

- 8f54236: The selection toolbar keeps its whole row at every window size: it now measures the room the editor has instead of what a row centred on the selection would overhang by, slides along the edge rather than sending an action into the "⋮", and can no longer paint outside its own background.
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

- 8a927dd: Paging the palette carousel of a colour picker no longer flashes a horizontal scrollbar across the popup: a toolbar menu is no longer a sideways scroll container by accident.
- Updated dependencies [da68dbb]
- Updated dependencies [f1a4af7]
  - @labre/affine-shared@0.43.0
  - @labre/affine-model@0.43.0
  - @labre/global@0.43.0
  - @labre/std@0.43.0
  - @labre/store@0.43.0
  - @labre/sync@0.43.0

## 0.42.0

### Minor Changes

- 2e179bb: Colour pickers on the canvas page through the palettes of the active frameworks: the editor palette is always the first page, and the picker opens on the palette of the framework the selected element belongs to — its own role, else the ends of a connector, else the smallest framework board it sits on. A connector between two Wardley components, a label beside them or a frame drawn round the map can now be tinted with the framework's own hues instead of a hex typed from memory. Offering a palette is tooling: a framework switched off simply loses its page, and every colour already stored stays exactly as it was drawn.

### Patch Changes

- e2f6ca5: A colour picker's palette name now reads as the panel's title, on the same left edge as its labels and its swatches, and clicking it swaps the swatches for a list of every palette — each row showing its own colours, one click to any of them. Paging (by the list or by a wheel anywhere over the picker) slides the swatches in from the side the palette came from, with a spring settle that stops under `prefers-reduced-motion`, and the panel keeps its width throughout.
- c73b25f: The blob state subscription no longer writes a signal inside the effect that creates it, which raised `Cycle detected` on a synchronously emitting host.
- Updated dependencies [87ef822]
- Updated dependencies [f294deb]
- Updated dependencies [911d143]
- Updated dependencies [0dcd69b]
- Updated dependencies [4899136]
- Updated dependencies [2f5c621]
- Updated dependencies [911d143]
- Updated dependencies [48213e7]
- Updated dependencies [512ab39]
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
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [55d9f13]
  - @labre/std@0.42.0
  - @labre/affine-model@0.42.0
  - @labre/affine-shared@0.42.0
  - @labre/store@0.42.0
  - @labre/global@0.42.0
  - @labre/sync@0.42.0

## 0.41.0

### Minor Changes

- feca957: feat(blocks): the shared component library, rich text and the inline nodes (link, reference, mention, latex, the text-format bar, the footnote popup) resolve their chrome, placeholders, aria-labels, toasts, tooltips, dropdown labels, empty states, through the translation seam (translateKey, ADR 0016) instead of hard-coded English. Most of these components have no std of their own; where one now renders inside the editor's DOM it consumes stdContext (the same seam block-caption.ts already used), so with no provider registered every surface reads exactly as it did before.

  ResourceController.blob()'s "Image not found" / "Failed to retrieve Image" pair becomes one key per kind times message (Blob, File, Image, six keys total): the kind set is closed and the seam has no grammar to recompose a sentence from a noun, so each whole sentence gets its own key rather than a parameterised hole. The highlight menu's and icon picker's shared colour names, the icon picker's eight emoji-mart group names, and the Confirm/Cancel/Save/Reset verbs shared by the two embed-card modals and the reference popup, are each declared once and reused rather than re-minted per caller.

  rich-text/src/conversion.ts's text-block primitive names and descriptions (Text, Heading 1 through Heading 6, Bulleted List, Numbered List, To-do List, Code Block, Quote, Divider, the one list the slash menu and the format bar's Turn into menu both read) move to a new Block types section of chrome.ts's shared CHROME_WORDINGS, so the text-block packages (blocks/note, blocks/paragraph, blocks/list, widgets/slash-menu) can point at the same keys instead of minting their own. The LaTeX equation's empty/error placeholders and the untitled-document fallback are declared there too, for the same reason.

  Left untouched, with the reason: the date-picker (components/src/date-picker) is rendered only by the postponed data-view/database/table surfaces; the "A / C" and "e / t" notation letters, SeniorTool.name, and the resize-handle aria-labels are PO decisions out of scope for every lot.

  Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>

- 47d4ac6: feat(blocks): close four i18n seams the earlier lots reported missing. A colour panel's swatch (`edgeless-color-panel`, shape/note/connector/brush pickers) now resolves its visible name and aria-label through `resolvePaletteLabel` (`@labre/affine-components/color-picker`) instead of showing `Palette.key` raw — the default theme's colours (`Red`, `LightBlue`…) translate through a shared `PALETTE_NAME_WORDINGS` table, and a framework's own swatches (Wardley's evolution-cycle colours, EDGY's facet palette) translate through their own `NamedPalette.labelWording`, with no cross-framework import. `UniverseTagDefs` (tag packs) gained an optional pack-level `labelKey` and `descriptionKey` on `TagDef` / `TagValueDef`, resolved by `translateTagLabel` / the new `translateTagDescription`; Wardley's own nature and Porter-competition tags are keyed end to end. `InterchangeNote`'s `messageKey` can now carry a whole sentence with `{{name}}` / `{{count}}` holes (`messageParams`, already wired into `reportInterchangeImport`) — the remaining 16 BPMN import remarks and refusals (the last four now throw a translatable `InterchangeImportError` instead of a plain `Error`) and the 2 remaining Wardley OWM import remarks are keyed. With no `TranslationProvider` registered every one of these reads exactly as it did before.

### Patch Changes

- b2781b5: refactor(blocks): one chrome word, one key. Where several packages declared the same English interface word under different keys (Copy-style verbs, text formats, display modes, Reload, Rename, Settings…), they now share one wording from `@labre/affine-shared/services`, and the key manifest carries 52 fewer entries. Nothing changes on screen, and no key that existed in a previous release is removed: the merged keys were all introduced by this release's translation work. The manifest spec now fails when a new interface word is declared under a second key (real homonyms such as « Light » or « Left » are allow-listed with a reason).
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
  - @labre/affine-model@0.41.0
  - @labre/global@0.41.0
  - @labre/store@0.41.0
  - @labre/sync@0.41.0

## 0.40.0

### Patch Changes

- Updated dependencies [95ff0a5]
- Updated dependencies [95ff0a5]
  - @labre/affine-shared@0.40.0
  - @labre/affine-model@0.40.0
  - @labre/global@0.40.0
  - @labre/std@0.40.0
  - @labre/store@0.40.0
  - @labre/sync@0.40.0

## 0.39.3

### Patch Changes

- 070e1ec: feat(blocks): the collapse chevron of headings and lists is a real button (aria-expanded / aria-controls / visible focus), reachable and operable by keyboard; Tab is no longer swallowed by the editor when the focus sits on a native control outside the text
  - @labre/affine-model@0.39.3
  - @labre/affine-shared@0.39.3
  - @labre/global@0.39.3
  - @labre/std@0.39.3
  - @labre/store@0.39.3
  - @labre/sync@0.39.3

## 0.39.2

### Patch Changes

- Updated dependencies [07b47b8]
  - @labre/affine-shared@0.39.2
  - @labre/affine-model@0.39.2
  - @labre/global@0.39.2
  - @labre/std@0.39.2
  - @labre/store@0.39.2
  - @labre/sync@0.39.2

## 0.39.1

### Patch Changes

- Updated dependencies [00eab3d]
  - @labre/affine-model@0.39.1
  - @labre/affine-shared@0.39.1
  - @labre/global@0.39.1
  - @labre/std@0.39.1
  - @labre/store@0.39.1
  - @labre/sync@0.39.1

## 0.39.0

### Patch Changes

- @labre/affine-model@0.39.0
- @labre/affine-shared@0.39.0
- @labre/global@0.39.0
- @labre/std@0.39.0
- @labre/store@0.39.0
- @labre/sync@0.39.0

## 0.38.2

### Patch Changes

- Updated dependencies [0ffa45b]
  - @labre/std@0.38.2
  - @labre/affine-model@0.38.2
  - @labre/affine-shared@0.38.2
  - @labre/global@0.38.2
  - @labre/store@0.38.2
  - @labre/sync@0.38.2

## 0.38.1

### Patch Changes

- @labre/affine-model@0.38.1
- @labre/affine-shared@0.38.1
- @labre/global@0.38.1
- @labre/std@0.38.1
- @labre/store@0.38.1
- @labre/sync@0.38.1

## 0.38.0

### Patch Changes

- Updated dependencies [6a7c31a]
- Updated dependencies [6aa0081]
  - @labre/affine-model@0.38.0
  - @labre/affine-shared@0.38.0
  - @labre/global@0.38.0
  - @labre/std@0.38.0
  - @labre/store@0.38.0
  - @labre/sync@0.38.0

## 0.37.0

### Patch Changes

- @labre/affine-model@0.37.0
- @labre/affine-shared@0.37.0
- @labre/global@0.37.0
- @labre/std@0.37.0
- @labre/store@0.37.0
- @labre/sync@0.37.0

## 0.36.0

### Patch Changes

- 9fa662a: fix(edgeless): a selected qualification value can be un-picked again

  Clicking a Wardley nature — or any tag value — a second time is how it is
  removed. With a real mouse it did nothing: the row in force was the one row of
  the dropdown that took no pointer at all, so the click fell **through** the tick
  onto the section behind it and the qualification stayed put. The only way out
  was to pick a different value, which for a single-valued tag means stating
  something the user does not believe.

  `editor-menu-action` renders a `data-selected` row inert
  (`pointer-events: none`). That is right for a one-of-N menu — re-picking the
  option already in force is a no-op, so swallowing the click costs nothing — and
  wrong for a TOGGLE, where the selected row is the only one that can clear the
  value. The tag rows now say which they are, with `data-toggle` beside the
  `data-option` they already carried, and `editor-menu-action` gives a toggle its
  pointer back. Every other option row — the C4 level menu, the validation profile
  menu, the conversion and size menus — is a genuine one-of-N and keeps the inert
  reading unchanged.

  The integration spec no longer dispatches its clicks onto a node it chose
  itself: it opens the dropdown as a user does and lets the browser's own hit test
  say which node receives the event. That is what makes the defect visible from a
  test at all — a dispatched click reaches a handler an inert row would never
  have been given.

- Updated dependencies [60fb357]
- Updated dependencies [3db21ea]
- Updated dependencies [7381b0b]
- Updated dependencies [f7c5b9b]
  - @labre/affine-shared@0.36.0
  - @labre/std@0.36.0
  - @labre/affine-model@0.36.0
  - @labre/global@0.36.0
  - @labre/store@0.36.0
  - @labre/sync@0.36.0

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
  - @labre/affine-shared@0.35.0
  - @labre/std@0.35.0
  - @labre/affine-model@0.35.0
  - @labre/global@0.35.0
  - @labre/store@0.35.0
  - @labre/sync@0.35.0

## 0.34.2

### Patch Changes

- @labre/affine-model@0.34.2
- @labre/affine-shared@0.34.2
- @labre/global@0.34.2
- @labre/std@0.34.2
- @labre/store@0.34.2
- @labre/sync@0.34.2

## 0.34.1

### Patch Changes

- Updated dependencies [6120f7a]
- Updated dependencies [cb49bb1]
  - @labre/affine-model@0.34.1
  - @labre/std@0.34.1
  - @labre/affine-shared@0.34.1
  - @labre/global@0.34.1
  - @labre/store@0.34.1
  - @labre/sync@0.34.1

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
  - @labre/affine-model@0.34.0
  - @labre/global@0.34.0
  - @labre/store@0.34.0
  - @labre/sync@0.34.0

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
  - @labre/affine-shared@0.33.0
  - @labre/affine-model@0.33.0
  - @labre/std@0.33.0
  - @labre/global@0.33.0
  - @labre/store@0.33.0
  - @labre/sync@0.33.0

## 0.32.0

### Minor Changes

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

### Patch Changes

- 1b59f3c: A closed popup stops following its anchor

  Menus, sub-menus and the edgeless template panel are kept glued to the element
  that opened them by a floating-ui positioning loop. That loop installs scroll
  and resize listeners on every ancestor plus a resize observer, and it hands
  back a function that removes them again. Three of them threw that function
  away: the loop kept measuring a popup that had already been removed, and its
  listeners kept the popup, its anchor and everything they closed over alive.
  Opening and closing a context menu or the template panel repeatedly therefore
  grew memory and slowly made scrolling heavier.

  Each of the three now stops its loop: a sub-menu when its owning item is
  removed even though the sub-menu is still open, a popup when it closes, and the
  template panel both when it closes and when the toolbar button goes away.
  Positioning while a popup is open is unchanged.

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

- 90a9168: A menu opened near the edge of a narrow window stays on screen

  Menus were allowed to pick between four corners of their button and were then
  nudged four pixels away from it, but nothing kept the result inside the window.
  On a constrained viewport — a split view, a small laptop screen, the editor
  embedded in a panel — all four corners can overflow, and the menu simply hung
  off the edge with its items out of reach.

  Menus now slide back into view when they would otherwise overflow, keeping an
  eight pixel margin. A menu that already fits does not move, so toolbars and
  their submenus open exactly where they used to.

- d360f72: A reusable emoji and icon picker, ready for the business frameworks to adopt

  Frameworks that want to let an author brand a node — a Wardley component, an
  EDGY element, a callout — each had to invent their own emoji affordance, and
  the only one that existed was a bare third-party emoji panel bolted onto the
  callout block.

  `@labre/affine-components/icon-picker` now offers `<affine-icon-picker>`: two
  tabs (Emoji and Icons), a filter box on each, recents remembered per viewer,
  skin tones for emojis and nine tints for icons, and a Remove affordance. It
  emits a single bubbling `select` event carrying either
  `{ type: 'emoji', unicode }`, `{ type: 'affine-icon', name, color }`, or
  `null` when the author asks for the icon to be taken away.

  The two panels — `<affine-emoji-picker-panel>` and
  `<affine-icon-picker-panel>` — are exported on their own for hosts that only
  want one of them. Nothing in the editor is wired to the picker yet: it is
  offered, not imposed, so no existing toolbar or menu changes behaviour.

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

- 72b334c: Enter commits a column rename instead of dropping it

  Pressing Enter in a menu input closed the menu straight away. Unmounting a
  focused input emits no `blur` event, so the value never reached the listener
  that saves it, and a column header renamed with Enter came back with its old
  name.

  The input now blurs itself before the menu closes. Enter, Escape and clicking
  outside all end on the same code path, so the typed value is written exactly
  once whichever way the edit is finished.

- 08e9b24: Folding a code block is reported, and menu labels stop being selectable

  The code toolbar reported the language picker and the HTML preview toggle but
  said nothing about the collapse toggle, so how often long snippets are folded
  away was invisible. It now emits `codeBlockToggleCollapse`, carrying which way
  the fold went. As everywhere else on this bus, a host with no telemetry adapter
  is unaffected.

  Dragging across a menu entry in a toolbar used to select its label as text; the
  entries are buttons, so they no longer take a text selection.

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
- Updated dependencies [41ab595]
- Updated dependencies [0bfc872]
- Updated dependencies [9e23b5b]
- Updated dependencies [a3aa598]
- Updated dependencies [6417a2f]
- Updated dependencies [d797f9a]
- Updated dependencies [9fde974]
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
- Updated dependencies [30580db]
- Updated dependencies [08e9b24]
- Updated dependencies [5076cb8]
- Updated dependencies [3c5c97e]
- Updated dependencies [7c10406]
- Updated dependencies [02797b5]
- Updated dependencies [413fe7b]
- Updated dependencies [724ed1c]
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
  - @labre/affine-model@0.32.0
  - @labre/global@0.32.0
  - @labre/sync@0.32.0

## 0.31.0

### Patch Changes

- Updated dependencies [6a663b6]
  - @labre/store@0.31.0
  - @labre/affine-model@0.31.0
  - @labre/affine-shared@0.31.0
  - @labre/std@0.31.0
  - @labre/global@0.31.0
  - @labre/sync@0.31.0

## 0.30.2

### Patch Changes

- @labre/affine-model@0.30.2
- @labre/affine-shared@0.30.2
- @labre/global@0.30.2
- @labre/std@0.30.2
- @labre/store@0.30.2
- @labre/sync@0.30.2

## 0.30.1

### Patch Changes

- @labre/affine-model@0.30.1
- @labre/affine-shared@0.30.1
- @labre/global@0.30.1
- @labre/std@0.30.1
- @labre/store@0.30.1
- @labre/sync@0.30.1

## 0.30.0

### Patch Changes

- Updated dependencies [9d0fe0c]
- Updated dependencies [ecba791]
- Updated dependencies [8de86f4]
  - @labre/std@0.30.0
  - @labre/affine-model@0.30.0
  - @labre/affine-shared@0.30.0
  - @labre/global@0.30.0
  - @labre/store@0.30.0
  - @labre/sync@0.30.0

## 0.29.1

### Patch Changes

- @labre/affine-model@0.29.1
- @labre/affine-shared@0.29.1
- @labre/global@0.29.1
- @labre/std@0.29.1
- @labre/store@0.29.1
- @labre/sync@0.29.1

## 0.29.0

### Patch Changes

- Updated dependencies [7375b9a]
- Updated dependencies [9330750]
  - @labre/affine-shared@0.29.0
  - @labre/std@0.29.0
  - @labre/affine-model@0.29.0
  - @labre/global@0.29.0
  - @labre/store@0.29.0
  - @labre/sync@0.29.0

## 0.28.0

### Patch Changes

- Updated dependencies [65cc055]
  - @labre/std@0.28.0
  - @labre/affine-model@0.28.0
  - @labre/affine-shared@0.28.0
  - @labre/global@0.28.0
  - @labre/store@0.28.0
  - @labre/sync@0.28.0

## 0.27.0

### Patch Changes

- Updated dependencies [91f6397]
  - @labre/std@0.27.0
  - @labre/affine-model@0.27.0
  - @labre/affine-shared@0.27.0
  - @labre/global@0.27.0
  - @labre/store@0.27.0
  - @labre/sync@0.27.0

## 0.26.0

### Patch Changes

- 6795191: fix(edgeless): keep mobile canvas toolbars within the viewport

  On narrow (mobile) viewports two canvas toolbars overflowed off-screen,
  hiding actions:

  - The selected-element contextual toolbar grew to `max-content` with no
    upper bound. It is now capped to the available viewport width (floating-ui
    `size` middleware) and wraps to a second row instead of overflowing. (A
    scroll container was avoided on purpose: the "More" dropdown is a descendant
    of the toolbar, so `overflow` would clip it and make it unclickable.)
  - The senior framework slide-menu was sized to `max-width: calc(100vw - 16px)`
    but right-aligned to a center-ish toolbar button, so a near-full-width menu
    hung off the LEFT edge on mobile. It is now centered on the main toolbar and
    capped to 95% of the toolbar's width (the existing slide-menu scroll handles
    any remaining overflow), via a shared `clampSeniorMenuToToolbar` helper that
    replaces the duplicated inline positioning in all six framework senior
    buttons (Wardley, BPMN, Cynefin, EDGY, Mind Map, DDD). Desktop is unaffected
    since those menus are narrower than the cap.

- Updated dependencies [8960a6c]
  - @labre/affine-model@0.26.0
  - @labre/affine-shared@0.26.0
  - @labre/global@0.26.0
  - @labre/std@0.26.0
  - @labre/store@0.26.0
  - @labre/sync@0.26.0

## 0.25.0

### Patch Changes

- 6795191: fix(edgeless): keep mobile canvas toolbars within the viewport

  On narrow (mobile) viewports two canvas toolbars overflowed off-screen,
  hiding actions:

  - The selected-element contextual toolbar grew to `max-content` with no
    upper bound. It is now capped to the available viewport width (floating-ui
    `size` middleware) and wraps to a second row instead of overflowing. (A
    scroll container was avoided on purpose: the "More" dropdown is a descendant
    of the toolbar, so `overflow` would clip it and make it unclickable.)
  - The senior framework slide-menu was sized to `max-width: calc(100vw - 16px)`
    but right-aligned to a center-ish toolbar button, so a near-full-width menu
    hung off the LEFT edge on mobile. It is now centered on the main toolbar and
    capped to 95% of the toolbar's width (the existing slide-menu scroll handles
    any remaining overflow), via a shared `clampSeniorMenuToToolbar` helper that
    replaces the duplicated inline positioning in all six framework senior
    buttons (Wardley, BPMN, Cynefin, EDGY, Mind Map, DDD). Desktop is unaffected
    since those menus are narrower than the cap.

- Updated dependencies [8960a6c]
  - @labre/affine-model@0.25.0
  - @labre/affine-shared@0.25.0
  - @labre/global@0.25.0
  - @labre/std@0.25.0
  - @labre/store@0.25.0
  - @labre/sync@0.25.0

## 0.24.0

### Patch Changes

- @labre/affine-model@0.24.0
- @labre/affine-shared@0.24.0
- @labre/global@0.24.0
- @labre/std@0.24.0
- @labre/store@0.24.0
- @labre/sync@0.24.0

## 0.23.3

### Patch Changes

- Updated dependencies
  - @labre/affine-shared@0.23.3
  - @labre/affine-model@0.23.3
  - @labre/global@0.23.3
  - @labre/std@0.23.3
  - @labre/store@0.23.3
  - @labre/sync@0.23.3

## 0.23.2

### Patch Changes

- Updated dependencies [ee682da]
  - @labre/affine-shared@0.23.2
  - @labre/affine-model@0.23.2
  - @labre/global@0.23.2
  - @labre/std@0.23.2
  - @labre/store@0.23.2
  - @labre/sync@0.23.2

## 0.23.1

### Patch Changes

- Updated dependencies [1beb60e]
  - @labre/affine-shared@0.23.1
  - @labre/affine-model@0.23.1
  - @labre/global@0.23.1
  - @labre/std@0.23.1
  - @labre/store@0.23.1
  - @labre/sync@0.23.1

## 0.23.0

### Patch Changes

- Updated dependencies [9014c87]
- Updated dependencies [c775151]
  - @labre/affine-model@0.23.0
  - @labre/affine-shared@0.23.0
  - @labre/global@0.23.0
  - @labre/std@0.23.0
  - @labre/store@0.23.0
  - @labre/sync@0.23.0
