# @labre/affine-gfx-shape

## 6.0.0

### Patch Changes

- f23b469: A canvas text stored in a font family the host does not load (the withdrawn Satoshi, for one) now falls back to `sans-serif` everywhere. The edgeless text block, the text, shape and connector label editors and the font picker named the stored family alone, so the browser painted them in its default serif font, and a text changed font while it was edited. With the DOM canvas renderer, a connector label now takes its stored family at all, instead of the font of the page. Line heights and vertical centring of such a text are measured in the fallback too. `TextUtils.wrapFontFamily` now returns the CSS list, `"<family>", sans-serif`; nothing is written to the document.
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
  - @labre/affine-block-surface@6.0.0
  - @labre/affine-gfx-text@6.0.0
  - @labre/affine-gfx-connector@6.0.0
  - @labre/affine-components@6.0.0
  - @labre/affine-widget-edgeless-toolbar@6.0.0
  - @labre/affine-rich-text@6.0.0
  - @labre/affine-ext-loader@6.0.0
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
  - @labre/affine-gfx-connector@5.7.0
  - @labre/affine-gfx-text@5.7.0
  - @labre/affine-rich-text@5.7.0
  - @labre/affine-widget-edgeless-toolbar@5.7.0
  - @labre/affine-ext-loader@5.7.0
  - @labre/affine-model@5.7.0
  - @labre/global@5.7.0
  - @labre/std@5.7.0
  - @labre/store@5.7.0

## 5.6.0

### Patch Changes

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
- Updated dependencies [10a1065]
  - @labre/affine-shared@5.6.0
  - @labre/affine-components@5.6.0
  - @labre/std@5.6.0
  - @labre/affine-model@5.6.0
  - @labre/store@5.6.0
  - @labre/affine-block-surface@5.6.0
  - @labre/affine-gfx-text@5.6.0
  - @labre/affine-gfx-connector@5.6.0
  - @labre/affine-rich-text@5.6.0
  - @labre/affine-widget-edgeless-toolbar@5.6.0
  - @labre/affine-ext-loader@5.6.0
  - @labre/global@5.6.0

## 5.5.1

### Patch Changes

- Updated dependencies [4aa60d2]
- Updated dependencies [b0d7aa6]
- Updated dependencies [910f591]
  - @labre/affine-block-surface@5.5.1
  - @labre/affine-shared@5.5.1
  - @labre/affine-components@5.5.1
  - @labre/affine-gfx-connector@5.5.1
  - @labre/affine-gfx-text@5.5.1
  - @labre/affine-widget-edgeless-toolbar@5.5.1
  - @labre/affine-rich-text@5.5.1
  - @labre/affine-ext-loader@5.5.1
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
  - @labre/affine-gfx-connector@5.5.0
  - @labre/affine-gfx-text@5.5.0
  - @labre/affine-rich-text@5.5.0
  - @labre/affine-widget-edgeless-toolbar@5.5.0
  - @labre/affine-ext-loader@5.5.0
  - @labre/affine-model@5.5.0
  - @labre/global@5.5.0
  - @labre/std@5.5.0
  - @labre/store@5.5.0

## 5.4.0

### Patch Changes

- Updated dependencies [f29dd5c]
  - @labre/affine-components@5.4.0
  - @labre/affine-block-surface@5.4.0
  - @labre/affine-gfx-connector@5.4.0
  - @labre/affine-gfx-text@5.4.0
  - @labre/affine-rich-text@5.4.0
  - @labre/affine-widget-edgeless-toolbar@5.4.0
  - @labre/affine-ext-loader@5.4.0
  - @labre/affine-model@5.4.0
  - @labre/affine-shared@5.4.0
  - @labre/global@5.4.0
  - @labre/std@5.4.0
  - @labre/store@5.4.0

## 5.3.2

### Patch Changes

- Updated dependencies [a8f0784]
- Updated dependencies [968412a]
- Updated dependencies [68eb194]
- Updated dependencies [7ff308a]
- Updated dependencies [b8b2315]
  - @labre/affine-gfx-connector@5.3.2
  - @labre/std@5.3.2
  - @labre/affine-shared@5.3.2
  - @labre/affine-block-surface@5.3.2
  - @labre/affine-components@5.3.2
  - @labre/affine-gfx-text@5.3.2
  - @labre/affine-model@5.3.2
  - @labre/affine-rich-text@5.3.2
  - @labre/affine-widget-edgeless-toolbar@5.3.2
  - @labre/affine-ext-loader@5.3.2
  - @labre/global@5.3.2
  - @labre/store@5.3.2

## 5.3.1

### Patch Changes

- @labre/affine-block-surface@5.3.1
- @labre/affine-components@5.3.1
- @labre/affine-ext-loader@5.3.1
- @labre/affine-gfx-connector@5.3.1
- @labre/affine-gfx-text@5.3.1
- @labre/affine-model@5.3.1
- @labre/affine-rich-text@5.3.1
- @labre/affine-shared@5.3.1
- @labre/affine-widget-edgeless-toolbar@5.3.1
- @labre/global@5.3.1
- @labre/std@5.3.1
- @labre/store@5.3.1

## 5.3.0

### Patch Changes

- Updated dependencies [dcde63d]
  - @labre/affine-components@5.3.0
  - @labre/affine-block-surface@5.3.0
  - @labre/affine-gfx-connector@5.3.0
  - @labre/affine-gfx-text@5.3.0
  - @labre/affine-rich-text@5.3.0
  - @labre/affine-widget-edgeless-toolbar@5.3.0
  - @labre/affine-ext-loader@5.3.0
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
- @labre/affine-gfx-connector@5.2.0
- @labre/affine-gfx-text@5.2.0
- @labre/affine-model@5.2.0
- @labre/affine-rich-text@5.2.0
- @labre/affine-shared@5.2.0
- @labre/affine-widget-edgeless-toolbar@5.2.0
- @labre/global@5.2.0
- @labre/std@5.2.0
- @labre/store@5.2.0

## 5.1.0

### Minor Changes

- 5894256: - New: `wardleyAreaPolygonElement(corners, name?)` on the Wardley `./interchange` builds the polygonal area the tool draws through those corners (ADR 0045).
  - New headless entries: `@labre/affine-gfx-shape/headless` (core `./gfx/shape/headless`), the polygon tool's corner and outline rules; `indexOverBackgrounds`, `StackedElement` and `ZOOM_MIN` on `@labre/affine-block-surface/interchange`.
  - Fixed: the polygon tool draws nothing on a readonly document or through collinear corners.

### Patch Changes

- Updated dependencies [ed62500]
- Updated dependencies [5894256]
  - @labre/affine-shared@5.1.0
  - @labre/affine-model@5.1.0
  - @labre/affine-block-surface@5.1.0
  - @labre/affine-components@5.1.0
  - @labre/affine-gfx-connector@5.1.0
  - @labre/affine-gfx-text@5.1.0
  - @labre/affine-rich-text@5.1.0
  - @labre/affine-widget-edgeless-toolbar@5.1.0
  - @labre/affine-ext-loader@5.1.0
  - @labre/global@5.1.0
  - @labre/std@5.1.0
  - @labre/store@5.1.0

## 5.0.0

### Patch Changes

- Updated dependencies [6094855]
- Updated dependencies [e925796]
  - @labre/affine-gfx-connector@5.0.0
  - @labre/global@5.0.0
  - @labre/affine-shared@5.0.0
  - @labre/affine-components@5.0.0
  - @labre/affine-block-surface@5.0.0
  - @labre/affine-ext-loader@5.0.0
  - @labre/affine-gfx-text@5.0.0
  - @labre/affine-model@5.0.0
  - @labre/affine-rich-text@5.0.0
  - @labre/affine-widget-edgeless-toolbar@5.0.0
  - @labre/std@5.0.0
  - @labre/store@5.0.0

## 4.12.0

### Patch Changes

- Updated dependencies [681d162]
- Updated dependencies [3824afb]
- Updated dependencies [83f4bb2]
  - @labre/affine-model@4.12.0
  - @labre/affine-gfx-connector@4.12.0
  - @labre/affine-shared@4.12.0
  - @labre/affine-block-surface@4.12.0
  - @labre/affine-components@4.12.0
  - @labre/affine-gfx-text@4.12.0
  - @labre/affine-rich-text@4.12.0
  - @labre/affine-widget-edgeless-toolbar@4.12.0
  - @labre/affine-ext-loader@4.12.0
  - @labre/global@4.12.0
  - @labre/std@4.12.0
  - @labre/store@4.12.0

## 4.11.0

### Patch Changes

- Updated dependencies [a387aa7]
- Updated dependencies [af6689a]
- Updated dependencies [ce29ba4]
  - @labre/affine-gfx-connector@4.11.0
  - @labre/global@4.11.0
  - @labre/affine-shared@4.11.0
  - @labre/affine-block-surface@4.11.0
  - @labre/affine-components@4.11.0
  - @labre/affine-ext-loader@4.11.0
  - @labre/affine-gfx-text@4.11.0
  - @labre/affine-model@4.11.0
  - @labre/affine-rich-text@4.11.0
  - @labre/affine-widget-edgeless-toolbar@4.11.0
  - @labre/std@4.11.0
  - @labre/store@4.11.0

## 4.10.0

### Patch Changes

- 0c97886: A connector stored with a centre `text` and no `labelXYWH` now shows its label. Several writers stored a label this way: the `.bpmn` importer (a sequence flow's `name`), the BPMN, DDD Core Domain, Event Storming, EDGY and UML toolboxes, and headless writers. The renderers paint a measured box centred at the label's offset distance, which is derived and never written, so opening a document still writes nothing. The first local gesture that routes the connector stores the box, as the label editor would. A shape in `contained` text fit (a BPMN task, a post-it) now shrinks its font until its widest word fits a line, instead of breaking the word in the middle (« Command / er au / fournisseur »).
- Updated dependencies [0c97886]
  - @labre/affine-gfx-connector@4.10.0
  - @labre/affine-block-surface@4.10.0
  - @labre/affine-components@4.10.0
  - @labre/affine-ext-loader@4.10.0
  - @labre/affine-gfx-text@4.10.0
  - @labre/affine-model@4.10.0
  - @labre/affine-rich-text@4.10.0
  - @labre/affine-shared@4.10.0
  - @labre/affine-widget-edgeless-toolbar@4.10.0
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
  - @labre/affine-shared@4.9.0
  - @labre/std@4.9.0
  - @labre/affine-components@4.9.0
  - @labre/affine-block-surface@4.9.0
  - @labre/affine-gfx-connector@4.9.0
  - @labre/affine-gfx-text@4.9.0
  - @labre/affine-rich-text@4.9.0
  - @labre/affine-widget-edgeless-toolbar@4.9.0
  - @labre/affine-model@4.9.0
  - @labre/affine-ext-loader@4.9.0
  - @labre/global@4.9.0
  - @labre/store@4.9.0

## 4.8.1

### Patch Changes

- @labre/affine-block-surface@4.8.1
- @labre/affine-components@4.8.1
- @labre/affine-ext-loader@4.8.1
- @labre/affine-gfx-connector@4.8.1
- @labre/affine-gfx-text@4.8.1
- @labre/affine-model@4.8.1
- @labre/affine-rich-text@4.8.1
- @labre/affine-shared@4.8.1
- @labre/affine-widget-edgeless-toolbar@4.8.1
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
  - @labre/affine-gfx-connector@4.8.0
  - @labre/affine-gfx-text@4.8.0
  - @labre/affine-rich-text@4.8.0
  - @labre/affine-widget-edgeless-toolbar@4.8.0
  - @labre/affine-model@4.8.0
  - @labre/affine-ext-loader@4.8.0
  - @labre/global@4.8.0
  - @labre/store@4.8.0

## 4.7.0

### Patch Changes

- Updated dependencies [14247c0]
- Updated dependencies [5da6a9c]
- Updated dependencies [3c11be6]
  - @labre/affine-block-surface@4.7.0
  - @labre/affine-model@4.7.0
  - @labre/affine-gfx-connector@4.7.0
  - @labre/affine-gfx-text@4.7.0
  - @labre/affine-widget-edgeless-toolbar@4.7.0
  - @labre/affine-components@4.7.0
  - @labre/affine-rich-text@4.7.0
  - @labre/affine-shared@4.7.0
  - @labre/affine-ext-loader@4.7.0
  - @labre/global@4.7.0
  - @labre/std@4.7.0
  - @labre/store@4.7.0

## 4.6.1

### Patch Changes

- @labre/affine-block-surface@4.6.1
- @labre/affine-components@4.6.1
- @labre/affine-ext-loader@4.6.1
- @labre/affine-gfx-connector@4.6.1
- @labre/affine-gfx-text@4.6.1
- @labre/affine-model@4.6.1
- @labre/affine-rich-text@4.6.1
- @labre/affine-shared@4.6.1
- @labre/affine-widget-edgeless-toolbar@4.6.1
- @labre/global@4.6.1
- @labre/std@4.6.1
- @labre/store@4.6.1

## 4.6.0

### Patch Changes

- @labre/affine-block-surface@4.6.0
- @labre/affine-components@4.6.0
- @labre/affine-ext-loader@4.6.0
- @labre/affine-gfx-connector@4.6.0
- @labre/affine-gfx-text@4.6.0
- @labre/affine-model@4.6.0
- @labre/affine-rich-text@4.6.0
- @labre/affine-shared@4.6.0
- @labre/affine-widget-edgeless-toolbar@4.6.0
- @labre/global@4.6.0
- @labre/std@4.6.0
- @labre/store@4.6.0

## 4.5.0

### Patch Changes

- Updated dependencies [0473985]
  - @labre/affine-shared@4.5.0
  - @labre/affine-block-surface@4.5.0
  - @labre/affine-components@4.5.0
  - @labre/affine-gfx-connector@4.5.0
  - @labre/affine-gfx-text@4.5.0
  - @labre/affine-rich-text@4.5.0
  - @labre/affine-widget-edgeless-toolbar@4.5.0
  - @labre/affine-ext-loader@4.5.0
  - @labre/affine-model@4.5.0
  - @labre/global@4.5.0
  - @labre/std@4.5.0
  - @labre/store@4.5.0

## 4.4.0

### Patch Changes

- Updated dependencies [1bd38b0]
- Updated dependencies [67c493b]
- Updated dependencies [098a74a]
- Updated dependencies [098a74a]
- Updated dependencies [53d49a9]
- Updated dependencies [f7584b1]
- Updated dependencies [9416f0c]
- Updated dependencies [1bd38b0]
  - @labre/affine-gfx-connector@4.4.0
  - @labre/affine-components@4.4.0
  - @labre/std@4.4.0
  - @labre/affine-shared@4.4.0
  - @labre/store@4.4.0
  - @labre/affine-block-surface@4.4.0
  - @labre/affine-gfx-text@4.4.0
  - @labre/affine-rich-text@4.4.0
  - @labre/affine-widget-edgeless-toolbar@4.4.0
  - @labre/affine-model@4.4.0
  - @labre/affine-ext-loader@4.4.0
  - @labre/global@4.4.0

## 4.3.0

### Patch Changes

- Updated dependencies [bba6fbd]
  - @labre/affine-components@4.3.0
  - @labre/affine-widget-edgeless-toolbar@4.3.0
  - @labre/affine-block-surface@4.3.0
  - @labre/affine-gfx-connector@4.3.0
  - @labre/affine-gfx-text@4.3.0
  - @labre/affine-rich-text@4.3.0
  - @labre/affine-ext-loader@4.3.0
  - @labre/affine-model@4.3.0
  - @labre/affine-shared@4.3.0
  - @labre/global@4.3.0
  - @labre/std@4.3.0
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
  new `ToolController.pointerOnHost# @labre/affine-gfx-shape
  signal; a pointer resting on the canvas
  keeps it where it rests. The mouse is unchanged.
- Updated dependencies [82c5534]
- Updated dependencies [53b75d4]
- Updated dependencies [53b75d4]
- Updated dependencies [99eeeb9]
- Updated dependencies [ab0b3ec]
- Updated dependencies [62dd689]
- Updated dependencies [1cb683c]
- Updated dependencies [f7cba5d]
- Updated dependencies [5a66cd7]
  - @labre/affine-widget-edgeless-toolbar@4.2.0
  - @labre/std@4.2.0
  - @labre/affine-shared@4.2.0
  - @labre/affine-components@4.2.0
  - @labre/affine-gfx-connector@4.2.0
  - @labre/affine-gfx-text@4.2.0
  - @labre/affine-block-surface@4.2.0
  - @labre/affine-model@4.2.0
  - @labre/affine-rich-text@4.2.0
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
- Updated dependencies [5475fda]
- Updated dependencies [810c0ed]
  - @labre/affine-widget-edgeless-toolbar@4.1.0
  - @labre/affine-components@4.1.0
  - @labre/affine-gfx-connector@4.1.0
  - @labre/affine-shared@4.1.0
  - @labre/std@4.1.0
  - @labre/affine-block-surface@4.1.0
  - @labre/affine-gfx-text@4.1.0
  - @labre/affine-rich-text@4.1.0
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
  - @labre/affine-gfx-connector@4.0.0
  - @labre/affine-gfx-text@4.0.0
  - @labre/affine-model@4.0.0
  - @labre/affine-rich-text@4.0.0
  - @labre/affine-widget-edgeless-toolbar@4.0.0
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
  - @labre/std@3.5.0
  - @labre/affine-shared@3.5.0
  - @labre/affine-components@3.5.0
  - @labre/affine-gfx-text@3.5.0
  - @labre/affine-block-surface@3.5.0
  - @labre/affine-gfx-connector@3.5.0
  - @labre/affine-model@3.5.0
  - @labre/affine-rich-text@3.5.0
  - @labre/affine-widget-edgeless-toolbar@3.5.0
  - @labre/affine-ext-loader@3.5.0
  - @labre/global@3.5.0
  - @labre/store@3.5.0

## 3.4.0

### Patch Changes

- Updated dependencies [f0ccba0]
  - @labre/affine-components@3.4.0
  - @labre/affine-block-surface@3.4.0
  - @labre/affine-gfx-connector@3.4.0
  - @labre/affine-gfx-text@3.4.0
  - @labre/affine-rich-text@3.4.0
  - @labre/affine-widget-edgeless-toolbar@3.4.0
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
  - @labre/affine-block-surface@3.3.0
  - @labre/affine-components@3.3.0
  - @labre/affine-gfx-connector@3.3.0
  - @labre/affine-gfx-text@3.3.0
  - @labre/affine-model@3.3.0
  - @labre/affine-rich-text@3.3.0
  - @labre/affine-widget-edgeless-toolbar@3.3.0
  - @labre/affine-ext-loader@3.3.0
  - @labre/global@3.3.0
  - @labre/store@3.3.0

## 3.2.0

### Patch Changes

- @labre/affine-block-surface@3.2.0
- @labre/affine-components@3.2.0
- @labre/affine-ext-loader@3.2.0
- @labre/affine-gfx-connector@3.2.0
- @labre/affine-gfx-text@3.2.0
- @labre/affine-model@3.2.0
- @labre/affine-rich-text@3.2.0
- @labre/affine-shared@3.2.0
- @labre/affine-widget-edgeless-toolbar@3.2.0
- @labre/global@3.2.0
- @labre/std@3.2.0
- @labre/store@3.2.0

## 3.1.0

### Patch Changes

- Updated dependencies [6181857]
  - @labre/affine-shared@3.1.0
  - @labre/affine-widget-edgeless-toolbar@3.1.0
  - @labre/affine-block-surface@3.1.0
  - @labre/affine-components@3.1.0
  - @labre/affine-gfx-connector@3.1.0
  - @labre/affine-gfx-text@3.1.0
  - @labre/affine-rich-text@3.1.0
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
  - @labre/affine-components@3.0.0
  - @labre/affine-block-surface@3.0.0
  - @labre/affine-gfx-connector@3.0.0
  - @labre/affine-gfx-text@3.0.0
  - @labre/affine-rich-text@3.0.0
  - @labre/affine-widget-edgeless-toolbar@3.0.0
  - @labre/affine-ext-loader@3.0.0
  - @labre/affine-model@3.0.0
  - @labre/std@3.0.0
  - @labre/store@3.0.0

## 2.5.0

### Patch Changes

- @labre/affine-block-surface@2.5.0
- @labre/affine-components@2.5.0
- @labre/affine-ext-loader@2.5.0
- @labre/affine-gfx-connector@2.5.0
- @labre/affine-gfx-text@2.5.0
- @labre/affine-model@2.5.0
- @labre/affine-rich-text@2.5.0
- @labre/affine-shared@2.5.0
- @labre/affine-widget-edgeless-toolbar@2.5.0
- @labre/global@2.5.0
- @labre/std@2.5.0
- @labre/store@2.5.0

## 2.4.1

### Patch Changes

- @labre/affine-block-surface@2.4.1
- @labre/affine-components@2.4.1
- @labre/affine-ext-loader@2.4.1
- @labre/affine-gfx-connector@2.4.1
- @labre/affine-gfx-text@2.4.1
- @labre/affine-model@2.4.1
- @labre/affine-rich-text@2.4.1
- @labre/affine-shared@2.4.1
- @labre/affine-widget-edgeless-toolbar@2.4.1
- @labre/global@2.4.1
- @labre/std@2.4.1
- @labre/store@2.4.1

## 2.4.0

### Patch Changes

- @labre/affine-block-surface@2.4.0
- @labre/affine-components@2.4.0
- @labre/affine-ext-loader@2.4.0
- @labre/affine-gfx-connector@2.4.0
- @labre/affine-gfx-text@2.4.0
- @labre/affine-model@2.4.0
- @labre/affine-rich-text@2.4.0
- @labre/affine-shared@2.4.0
- @labre/affine-widget-edgeless-toolbar@2.4.0
- @labre/global@2.4.0
- @labre/std@2.4.0
- @labre/store@2.4.0

## 2.3.3

### Patch Changes

- @labre/affine-block-surface@2.3.3
- @labre/affine-components@2.3.3
- @labre/affine-ext-loader@2.3.3
- @labre/affine-gfx-connector@2.3.3
- @labre/affine-gfx-text@2.3.3
- @labre/affine-model@2.3.3
- @labre/affine-rich-text@2.3.3
- @labre/affine-shared@2.3.3
- @labre/affine-widget-edgeless-toolbar@2.3.3
- @labre/global@2.3.3
- @labre/std@2.3.3
- @labre/store@2.3.3

## 2.3.2

### Patch Changes

- @labre/affine-block-surface@2.3.2
- @labre/affine-components@2.3.2
- @labre/affine-ext-loader@2.3.2
- @labre/affine-gfx-connector@2.3.2
- @labre/affine-gfx-text@2.3.2
- @labre/affine-model@2.3.2
- @labre/affine-rich-text@2.3.2
- @labre/affine-shared@2.3.2
- @labre/affine-widget-edgeless-toolbar@2.3.2
- @labre/global@2.3.2
- @labre/std@2.3.2
- @labre/store@2.3.2

## 2.3.1

### Patch Changes

- @labre/affine-block-surface@2.3.1
- @labre/affine-components@2.3.1
- @labre/affine-ext-loader@2.3.1
- @labre/affine-gfx-connector@2.3.1
- @labre/affine-gfx-text@2.3.1
- @labre/affine-model@2.3.1
- @labre/affine-rich-text@2.3.1
- @labre/affine-shared@2.3.1
- @labre/affine-widget-edgeless-toolbar@2.3.1
- @labre/global@2.3.1
- @labre/std@2.3.1
- @labre/store@2.3.1

## 2.3.0

### Patch Changes

- @labre/affine-block-surface@2.3.0
- @labre/affine-components@2.3.0
- @labre/affine-ext-loader@2.3.0
- @labre/affine-gfx-connector@2.3.0
- @labre/affine-gfx-text@2.3.0
- @labre/affine-model@2.3.0
- @labre/affine-rich-text@2.3.0
- @labre/affine-shared@2.3.0
- @labre/affine-widget-edgeless-toolbar@2.3.0
- @labre/global@2.3.0
- @labre/std@2.3.0
- @labre/store@2.3.0

## 2.2.1

### Patch Changes

- @labre/affine-block-surface@2.2.1
- @labre/affine-components@2.2.1
- @labre/affine-ext-loader@2.2.1
- @labre/affine-gfx-connector@2.2.1
- @labre/affine-gfx-text@2.2.1
- @labre/affine-model@2.2.1
- @labre/affine-rich-text@2.2.1
- @labre/affine-shared@2.2.1
- @labre/affine-widget-edgeless-toolbar@2.2.1
- @labre/global@2.2.1
- @labre/std@2.2.1
- @labre/store@2.2.1

## 2.2.0

### Patch Changes

- @labre/affine-block-surface@2.2.0
- @labre/affine-components@2.2.0
- @labre/affine-ext-loader@2.2.0
- @labre/affine-gfx-connector@2.2.0
- @labre/affine-gfx-text@2.2.0
- @labre/affine-model@2.2.0
- @labre/affine-rich-text@2.2.0
- @labre/affine-shared@2.2.0
- @labre/affine-widget-edgeless-toolbar@2.2.0
- @labre/global@2.2.0
- @labre/std@2.2.0
- @labre/store@2.2.0

## 2.1.3

### Patch Changes

- @labre/affine-block-surface@2.1.3
- @labre/affine-components@2.1.3
- @labre/affine-ext-loader@2.1.3
- @labre/affine-gfx-connector@2.1.3
- @labre/affine-gfx-text@2.1.3
- @labre/affine-model@2.1.3
- @labre/affine-rich-text@2.1.3
- @labre/affine-shared@2.1.3
- @labre/affine-widget-edgeless-toolbar@2.1.3
- @labre/global@2.1.3
- @labre/std@2.1.3
- @labre/store@2.1.3

## 2.1.2

### Patch Changes

- @labre/affine-block-surface@2.1.2
- @labre/affine-components@2.1.2
- @labre/affine-ext-loader@2.1.2
- @labre/affine-gfx-connector@2.1.2
- @labre/affine-gfx-text@2.1.2
- @labre/affine-model@2.1.2
- @labre/affine-rich-text@2.1.2
- @labre/affine-shared@2.1.2
- @labre/affine-widget-edgeless-toolbar@2.1.2
- @labre/global@2.1.2
- @labre/std@2.1.2
- @labre/store@2.1.2

## 2.1.1

### Patch Changes

- @labre/affine-block-surface@2.1.1
- @labre/affine-components@2.1.1
- @labre/affine-ext-loader@2.1.1
- @labre/affine-gfx-connector@2.1.1
- @labre/affine-gfx-text@2.1.1
- @labre/affine-model@2.1.1
- @labre/affine-rich-text@2.1.1
- @labre/affine-shared@2.1.1
- @labre/affine-widget-edgeless-toolbar@2.1.1
- @labre/global@2.1.1
- @labre/std@2.1.1
- @labre/store@2.1.1

## 2.1.0

### Patch Changes

- @labre/affine-block-surface@2.1.0
- @labre/affine-components@2.1.0
- @labre/affine-ext-loader@2.1.0
- @labre/affine-gfx-connector@2.1.0
- @labre/affine-gfx-text@2.1.0
- @labre/affine-model@2.1.0
- @labre/affine-rich-text@2.1.0
- @labre/affine-shared@2.1.0
- @labre/affine-widget-edgeless-toolbar@2.1.0
- @labre/global@2.1.0
- @labre/std@2.1.0
- @labre/store@2.1.0

## 2.0.1

### Patch Changes

- @labre/affine-block-surface@2.0.1
- @labre/affine-components@2.0.1
- @labre/affine-ext-loader@2.0.1
- @labre/affine-gfx-connector@2.0.1
- @labre/affine-gfx-text@2.0.1
- @labre/affine-model@2.0.1
- @labre/affine-rich-text@2.0.1
- @labre/affine-shared@2.0.1
- @labre/affine-widget-edgeless-toolbar@2.0.1
- @labre/global@2.0.1
- @labre/std@2.0.1
- @labre/store@2.0.1

## 2.0.0

### Patch Changes

- @labre/affine-block-surface@2.0.0
- @labre/affine-components@2.0.0
- @labre/affine-ext-loader@2.0.0
- @labre/affine-gfx-connector@2.0.0
- @labre/affine-gfx-text@2.0.0
- @labre/affine-model@2.0.0
- @labre/affine-rich-text@2.0.0
- @labre/affine-shared@2.0.0
- @labre/affine-widget-edgeless-toolbar@2.0.0
- @labre/global@2.0.0
- @labre/std@2.0.0
- @labre/store@2.0.0

## 1.1.0

### Patch Changes

- @labre/affine-block-surface@1.1.0
- @labre/affine-components@1.1.0
- @labre/affine-ext-loader@1.1.0
- @labre/affine-gfx-connector@1.1.0
- @labre/affine-gfx-text@1.1.0
- @labre/affine-model@1.1.0
- @labre/affine-rich-text@1.1.0
- @labre/affine-shared@1.1.0
- @labre/affine-widget-edgeless-toolbar@1.1.0
- @labre/global@1.1.0
- @labre/std@1.1.0
- @labre/store@1.1.0

## 1.0.0

### Patch Changes

- @labre/affine-block-surface@1.0.0
- @labre/affine-components@1.0.0
- @labre/affine-ext-loader@1.0.0
- @labre/affine-gfx-connector@1.0.0
- @labre/affine-gfx-text@1.0.0
- @labre/affine-model@1.0.0
- @labre/affine-rich-text@1.0.0
- @labre/affine-shared@1.0.0
- @labre/affine-widget-edgeless-toolbar@1.0.0
- @labre/global@1.0.0
- @labre/std@1.0.0
- @labre/store@1.0.0

## 0.61.0

### Patch Changes

- @labre/affine-block-surface@0.61.0
- @labre/affine-components@0.61.0
- @labre/affine-ext-loader@0.61.0
- @labre/affine-gfx-connector@0.61.0
- @labre/affine-gfx-text@0.61.0
- @labre/affine-model@0.61.0
- @labre/affine-rich-text@0.61.0
- @labre/affine-shared@0.61.0
- @labre/affine-widget-edgeless-toolbar@0.61.0
- @labre/global@0.61.0
- @labre/std@0.61.0
- @labre/store@0.61.0

## 0.60.0

### Patch Changes

- @labre/affine-block-surface@0.60.0
- @labre/affine-components@0.60.0
- @labre/affine-ext-loader@0.60.0
- @labre/affine-gfx-connector@0.60.0
- @labre/affine-gfx-text@0.60.0
- @labre/affine-model@0.60.0
- @labre/affine-rich-text@0.60.0
- @labre/affine-shared@0.60.0
- @labre/affine-widget-edgeless-toolbar@0.60.0
- @labre/global@0.60.0
- @labre/std@0.60.0
- @labre/store@0.60.0

## 0.59.0

### Patch Changes

- @labre/affine-block-surface@0.59.0
- @labre/affine-components@0.59.0
- @labre/affine-ext-loader@0.59.0
- @labre/affine-gfx-connector@0.59.0
- @labre/affine-gfx-text@0.59.0
- @labre/affine-model@0.59.0
- @labre/affine-rich-text@0.59.0
- @labre/affine-shared@0.59.0
- @labre/affine-widget-edgeless-toolbar@0.59.0
- @labre/global@0.59.0
- @labre/std@0.59.0
- @labre/store@0.59.0

## 0.58.0

### Patch Changes

- @labre/affine-block-surface@0.57.0
- @labre/affine-components@0.57.0
- @labre/affine-ext-loader@0.57.0
- @labre/affine-gfx-connector@0.57.0
- @labre/affine-gfx-text@0.57.0
- @labre/affine-model@0.57.0
- @labre/affine-rich-text@0.57.0
- @labre/affine-shared@0.57.0
- @labre/affine-widget-edgeless-toolbar@0.57.0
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
  - @labre/affine-gfx-connector@0.56.0
  - @labre/affine-gfx-text@0.56.0
  - @labre/affine-model@0.56.0
  - @labre/affine-rich-text@0.56.0
  - @labre/affine-shared@0.56.0
  - @labre/affine-widget-edgeless-toolbar@0.56.0
  - @labre/std@0.56.0
  - @labre/global@0.56.0

## 0.55.0

### Patch Changes

- @labre/affine-block-surface@0.55.0
- @labre/affine-components@0.55.0
- @labre/affine-ext-loader@0.55.0
- @labre/affine-gfx-connector@0.55.0
- @labre/affine-gfx-text@0.55.0
- @labre/affine-model@0.55.0
- @labre/affine-rich-text@0.55.0
- @labre/affine-shared@0.55.0
- @labre/affine-widget-edgeless-toolbar@0.55.0
- @labre/global@0.55.0
- @labre/std@0.55.0
- @labre/store@0.55.0

## 0.54.0

### Patch Changes

- 5d40ad2: Dark canvas for the notations (ADR 0039). With `data-theme="dark"` the framework boards are no longer white cards: the paper and the inks drawn on it resolve at paint time through `NOTATION_NEUTRALS_DARK` and each framework's `NotationDarkPaletteExtension`, while the hues of every standard (EDGY's facets, the C4 ladder) stay as drawn. Nothing stored changes, a colour typed by hand is painted as stored, and the SVG export always paints light. New exports: `NOTATION_NEUTRALS_DARK` (`@labre/affine-shared/consts`), `NotationTint`, `notationColor`, `NotationDarkPaletteExtension` and `CanvasRenderer.withColorScheme` / `getInkColorValue` (`@labre/affine-block-surface`). The chrome's last hard-coded light colours (data-view drag bars, colour picker caption, menu input focus ring, scrollbar thumb, `@` menu mask, auto-connect navigator, auto-complete arrows, keyboard toolbar pressed state) now go through theme tokens.
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
  - @labre/affine-block-surface@0.54.0
  - @labre/affine-shared@0.54.0
  - @labre/affine-components@0.54.0
  - @labre/affine-gfx-connector@0.54.0
  - @labre/affine-gfx-text@0.54.0
  - @labre/affine-widget-edgeless-toolbar@0.54.0
  - @labre/affine-rich-text@0.54.0
  - @labre/affine-ext-loader@0.54.0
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
  - @labre/affine-gfx-connector@0.53.0
  - @labre/affine-gfx-text@0.53.0
  - @labre/affine-rich-text@0.53.0
  - @labre/affine-widget-edgeless-toolbar@0.53.0
  - @labre/affine-ext-loader@0.53.0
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
  - @labre/affine-gfx-connector@0.52.0
  - @labre/affine-gfx-text@0.52.0
  - @labre/affine-rich-text@0.52.0
  - @labre/affine-widget-edgeless-toolbar@0.52.0
  - @labre/affine-ext-loader@0.52.0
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
- Updated dependencies [e043634]
- Updated dependencies [e043634]
- Updated dependencies [e043634]
  - @labre/affine-shared@0.51.0
  - @labre/affine-block-surface@0.51.0
  - @labre/affine-model@0.51.0
  - @labre/affine-components@0.51.0
  - @labre/affine-gfx-connector@0.51.0
  - @labre/affine-gfx-text@0.51.0
  - @labre/affine-rich-text@0.51.0
  - @labre/affine-widget-edgeless-toolbar@0.51.0
  - @labre/affine-ext-loader@0.51.0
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
  - @labre/affine-gfx-connector@0.50.0
  - @labre/affine-gfx-text@0.50.0
  - @labre/affine-rich-text@0.50.0
  - @labre/affine-widget-edgeless-toolbar@0.50.0
  - @labre/affine-ext-loader@0.50.0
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
  - @labre/affine-gfx-connector@0.49.0
  - @labre/affine-gfx-text@0.49.0
  - @labre/affine-rich-text@0.49.0
  - @labre/affine-widget-edgeless-toolbar@0.49.0
  - @labre/affine-ext-loader@0.49.0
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
  - @labre/affine-gfx-connector@0.48.0
  - @labre/affine-gfx-text@0.48.0
  - @labre/affine-rich-text@0.48.0
  - @labre/affine-widget-edgeless-toolbar@0.48.0
  - @labre/affine-ext-loader@0.48.0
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
  - @labre/affine-gfx-connector@0.47.1
  - @labre/affine-gfx-text@0.47.1
  - @labre/affine-widget-edgeless-toolbar@0.47.1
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
  - @labre/std@0.47.0
  - @labre/affine-block-surface@0.47.0
  - @labre/affine-components@0.47.0
  - @labre/affine-gfx-connector@0.47.0
  - @labre/affine-gfx-text@0.47.0
  - @labre/affine-rich-text@0.47.0
  - @labre/affine-widget-edgeless-toolbar@0.47.0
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
  - @labre/affine-gfx-connector@0.46.2
  - @labre/affine-gfx-text@0.46.2
  - @labre/affine-rich-text@0.46.2
  - @labre/affine-widget-edgeless-toolbar@0.46.2
  - @labre/affine-ext-loader@0.46.2
  - @labre/affine-model@0.46.2
  - @labre/global@0.46.2
  - @labre/std@0.46.2
  - @labre/store@0.46.2

## 0.46.1

### Patch Changes

- @labre/affine-block-surface@0.46.1
- @labre/affine-components@0.46.1
- @labre/affine-ext-loader@0.46.1
- @labre/affine-gfx-connector@0.46.1
- @labre/affine-gfx-text@0.46.1
- @labre/affine-model@0.46.1
- @labre/affine-rich-text@0.46.1
- @labre/affine-shared@0.46.1
- @labre/affine-widget-edgeless-toolbar@0.46.1
- @labre/global@0.46.1
- @labre/std@0.46.1
- @labre/store@0.46.1

## 0.46.0

### Patch Changes

- Updated dependencies [f076627]
  - @labre/affine-shared@0.46.0
  - @labre/affine-block-surface@0.46.0
  - @labre/affine-components@0.46.0
  - @labre/affine-gfx-connector@0.46.0
  - @labre/affine-gfx-text@0.46.0
  - @labre/affine-rich-text@0.46.0
  - @labre/affine-widget-edgeless-toolbar@0.46.0
  - @labre/affine-ext-loader@0.46.0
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
  - @labre/affine-gfx-connector@0.45.1
  - @labre/affine-gfx-text@0.45.1
  - @labre/affine-rich-text@0.45.1
  - @labre/affine-widget-edgeless-toolbar@0.45.1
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
- Updated dependencies [1e1a703]
- Updated dependencies [6fd3606]
- Updated dependencies [aa245ce]
  - @labre/affine-shared@0.45.0
  - @labre/affine-components@0.45.0
  - @labre/std@0.45.0
  - @labre/affine-block-surface@0.45.0
  - @labre/affine-widget-edgeless-toolbar@0.45.0
  - @labre/affine-gfx-connector@0.45.0
  - @labre/affine-gfx-text@0.45.0
  - @labre/affine-rich-text@0.45.0
  - @labre/affine-model@0.45.0
  - @labre/affine-ext-loader@0.45.0
  - @labre/global@0.45.0
  - @labre/store@0.45.0

## 0.44.0

### Minor Changes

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
- Updated dependencies [dfc4baa]
- Updated dependencies [4d12815]
- Updated dependencies [e13b46e]
- Updated dependencies [83fc2d3]
- Updated dependencies [066b754]
- Updated dependencies [b6dc00a]
- Updated dependencies [33e4341]
  - @labre/affine-block-surface@0.44.0
  - @labre/affine-shared@0.44.0
  - @labre/std@0.44.0
  - @labre/affine-model@0.44.0
  - @labre/affine-components@0.44.0
  - @labre/affine-widget-edgeless-toolbar@0.44.0
  - @labre/affine-gfx-text@0.44.0
  - @labre/affine-gfx-connector@0.44.0
  - @labre/affine-rich-text@0.44.0
  - @labre/affine-ext-loader@0.44.0
  - @labre/global@0.44.0
  - @labre/store@0.44.0

## 0.43.1

### Patch Changes

- Updated dependencies [2602909]
  - @labre/affine-widget-edgeless-toolbar@0.43.1
  - @labre/affine-shared@0.43.1
  - @labre/affine-model@0.43.1
  - @labre/affine-gfx-connector@0.43.1
  - @labre/affine-gfx-text@0.43.1
  - @labre/affine-block-surface@0.43.1
  - @labre/affine-components@0.43.1
  - @labre/affine-rich-text@0.43.1
  - @labre/affine-ext-loader@0.43.1
  - @labre/global@0.43.1
  - @labre/std@0.43.1
  - @labre/store@0.43.1

## 0.43.0

### Patch Changes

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

- Updated dependencies [da68dbb]
- Updated dependencies [72f7282]
- Updated dependencies [8f54236]
- Updated dependencies [f1a4af7]
- Updated dependencies [8a927dd]
  - @labre/affine-shared@0.43.0
  - @labre/affine-block-surface@0.43.0
  - @labre/affine-components@0.43.0
  - @labre/affine-widget-edgeless-toolbar@0.43.0
  - @labre/affine-gfx-text@0.43.0
  - @labre/affine-gfx-connector@0.43.0
  - @labre/affine-rich-text@0.43.0
  - @labre/affine-ext-loader@0.43.0
  - @labre/affine-model@0.43.0
  - @labre/global@0.43.0
  - @labre/std@0.43.0
  - @labre/store@0.43.0

## 0.42.0

### Patch Changes

- 2e179bb: Colour pickers on the canvas page through the palettes of the active frameworks: the editor palette is always the first page, and the picker opens on the palette of the framework the selected element belongs to — its own role, else the ends of a connector, else the smallest framework board it sits on. A connector between two Wardley components, a label beside them or a frame drawn round the map can now be tinted with the framework's own hues instead of a hex typed from memory. Offering a palette is tooling: a framework switched off simply loses its page, and every colour already stored stays exactly as it was drawn.
- fff6bea: The polygon tool shows a crosshair cursor and a marker at the pointer as soon as it is armed, before the first vertex.
- ad28f94: The Wardley Area (polygon) command draws the polygon vertex by vertex on the canvas instead of dropping a prefabricated one.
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
- Updated dependencies [dd1c772]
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
- Updated dependencies [7898f84]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [55d9f13]
  - @labre/affine-widget-edgeless-toolbar@0.42.0
  - @labre/std@0.42.0
  - @labre/affine-block-surface@0.42.0
  - @labre/affine-model@0.42.0
  - @labre/affine-shared@0.42.0
  - @labre/store@0.42.0
  - @labre/affine-gfx-text@0.42.0
  - @labre/affine-gfx-connector@0.42.0
  - @labre/affine-components@0.42.0
  - @labre/global@0.42.0
  - @labre/affine-rich-text@0.42.0
  - @labre/affine-ext-loader@0.42.0

## 0.41.0

### Minor Changes

- 1dac32d: feat(blocks): translate the edgeless toolbar, canvas tools and generic widgets at the seam. The edgeless toolbar (font weight/style, style toggles, tool tooltips, zoom bar), the mindmap and shape frameworks (senior/quick tools, style and layout menus, shape names, templates category tab), the text toolbar, the outline panel and its floating mini-viewer, the adapter/debug panel, the document title placeholder, the drag-and-drop preview, the auto-connect index badges, the "+" auto-complete panel and floating link button, the "⋮" overflow menu, and the "@" linked-doc menu (including its import dialog and the remote-cursor fallback name) now resolve through `translateKey`/`ChromeWording` instead of hardcoded English. A new `com.labre.mindmap.seed.new-node` seed replaces the mindmap model's own "New node" default at every call site in these packages. With no `TranslationProvider` registered every surface reads exactly as before, letter for letter.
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
  - @labre/affine-block-surface@0.41.0
  - @labre/affine-gfx-connector@0.41.0
  - @labre/std@0.41.0
  - @labre/affine-components@0.41.0
  - @labre/affine-rich-text@0.41.0
  - @labre/affine-gfx-text@0.41.0
  - @labre/affine-widget-edgeless-toolbar@0.41.0
  - @labre/affine-model@0.41.0
  - @labre/affine-ext-loader@0.41.0
  - @labre/global@0.41.0
  - @labre/store@0.41.0

## 0.40.0

### Patch Changes

- Updated dependencies [95ff0a5]
- Updated dependencies [95ff0a5]
  - @labre/affine-shared@0.40.0
  - @labre/affine-block-surface@0.40.0
  - @labre/affine-components@0.40.0
  - @labre/affine-gfx-connector@0.40.0
  - @labre/affine-gfx-text@0.40.0
  - @labre/affine-rich-text@0.40.0
  - @labre/affine-widget-edgeless-toolbar@0.40.0
  - @labre/affine-ext-loader@0.40.0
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
  - @labre/affine-gfx-connector@0.39.3
  - @labre/affine-gfx-text@0.39.3
  - @labre/affine-widget-edgeless-toolbar@0.39.3
  - @labre/affine-rich-text@0.39.3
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
  - @labre/affine-block-surface@0.39.2
  - @labre/affine-components@0.39.2
  - @labre/affine-gfx-connector@0.39.2
  - @labre/affine-gfx-text@0.39.2
  - @labre/affine-rich-text@0.39.2
  - @labre/affine-widget-edgeless-toolbar@0.39.2
  - @labre/affine-ext-loader@0.39.2
  - @labre/affine-model@0.39.2
  - @labre/global@0.39.2
  - @labre/std@0.39.2
  - @labre/store@0.39.2

## 0.39.1

### Patch Changes

- Updated dependencies [00eab3d]
  - @labre/affine-gfx-connector@0.39.1
  - @labre/affine-model@0.39.1
  - @labre/affine-block-surface@0.39.1
  - @labre/affine-components@0.39.1
  - @labre/affine-gfx-text@0.39.1
  - @labre/affine-rich-text@0.39.1
  - @labre/affine-shared@0.39.1
  - @labre/affine-widget-edgeless-toolbar@0.39.1
  - @labre/affine-ext-loader@0.39.1
  - @labre/global@0.39.1
  - @labre/std@0.39.1
  - @labre/store@0.39.1

## 0.39.0

### Patch Changes

- @labre/affine-block-surface@0.39.0
- @labre/affine-components@0.39.0
- @labre/affine-ext-loader@0.39.0
- @labre/affine-gfx-connector@0.39.0
- @labre/affine-gfx-text@0.39.0
- @labre/affine-model@0.39.0
- @labre/affine-rich-text@0.39.0
- @labre/affine-shared@0.39.0
- @labre/affine-widget-edgeless-toolbar@0.39.0
- @labre/global@0.39.0
- @labre/std@0.39.0
- @labre/store@0.39.0

## 0.38.2

### Patch Changes

- Updated dependencies [0ffa45b]
  - @labre/std@0.38.2
  - @labre/affine-block-surface@0.38.2
  - @labre/affine-components@0.38.2
  - @labre/affine-gfx-connector@0.38.2
  - @labre/affine-gfx-text@0.38.2
  - @labre/affine-model@0.38.2
  - @labre/affine-rich-text@0.38.2
  - @labre/affine-shared@0.38.2
  - @labre/affine-widget-edgeless-toolbar@0.38.2
  - @labre/affine-ext-loader@0.38.2
  - @labre/global@0.38.2
  - @labre/store@0.38.2

## 0.38.1

### Patch Changes

- @labre/affine-block-surface@0.38.1
- @labre/affine-components@0.38.1
- @labre/affine-ext-loader@0.38.1
- @labre/affine-gfx-connector@0.38.1
- @labre/affine-gfx-text@0.38.1
- @labre/affine-model@0.38.1
- @labre/affine-rich-text@0.38.1
- @labre/affine-shared@0.38.1
- @labre/affine-widget-edgeless-toolbar@0.38.1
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
  - @labre/affine-gfx-connector@0.38.0
  - @labre/affine-gfx-text@0.38.0
  - @labre/affine-widget-edgeless-toolbar@0.38.0
  - @labre/affine-components@0.38.0
  - @labre/affine-rich-text@0.38.0
  - @labre/affine-ext-loader@0.38.0
  - @labre/global@0.38.0
  - @labre/std@0.38.0
  - @labre/store@0.38.0

## 0.37.0

### Patch Changes

- Updated dependencies [9c7947d]
  - @labre/affine-block-surface@0.37.0
  - @labre/affine-gfx-connector@0.37.0
  - @labre/affine-gfx-text@0.37.0
  - @labre/affine-widget-edgeless-toolbar@0.37.0
  - @labre/affine-components@0.37.0
  - @labre/affine-ext-loader@0.37.0
  - @labre/affine-model@0.37.0
  - @labre/affine-rich-text@0.37.0
  - @labre/affine-shared@0.37.0
  - @labre/global@0.37.0
  - @labre/std@0.37.0
  - @labre/store@0.37.0

## 0.36.0

### Minor Changes

- 7381b0b: feat(edgeless): the wardley menu draws areas

  The Wardley sub-menu gains a section of its own, **Areas**, and two entries in
  it: **Area (rectangle)** and **Area (polygon)**. A zone you draw around the
  components it groups — a business unit, a team's territory, a scope under
  discussion — and until now an architect had to build one out of a shape, a fill
  with the right alpha, and a trip to "Send to back".

  Each is **one** element: a `wardleyNode` of kind `area`, translucent (Peace
  light at ~25 % opacity, `#c6dbfc40`) under a thin Peace rim, 240 × 160 for the
  rectangle and 200 × 200 for the polygon. **One kind, two shapes**: the
  `shapeType` carries the whole of what differs between them, so there is one
  role, one legend row and one silence in the export rather than two of each. The
  polygon opens on the editor's own default outline — a regular pentagon, copied
  fresh into the document — and its corners are then moved from the shape
  toolbar's vertex editor, which is the point of choosing it over the rectangle.

  **The name is the zone's own inner text.** Every other Wardley artefact wears
  its name as a text element beside it; a label parked outside a boundary would
  name whatever else happens to be there. So an area is created NAMELESS, a
  double-click opens the native shape editor on an empty line
  (`WardleyNodeView`'s handler, which until now served only the porter's letter),
  and the words are written top-left in `TextFitMode.Overflow` — a zone is a
  boundary drawn around real components, and a long name must never push it out
  and swallow one the author did not mean to include. It is also why this is the
  plainest creation site in the pack: one element and no group.

  **It is lowered as it is drawn — to just above the map.** The surface paints in
  index order, so a zone added after the components it covers would sit on top of
  them: a wash over the drawing, and every click meant for a component inside it
  eaten by the zone. But "the back of the surface" is one step too far, because a
  Wardley map is itself an opaque framework BACKGROUND — a zone sent all the way
  back went behind the map and was invisible. So the creation site mints an index
  just above the topmost framework background the zone actually OVERLAPS, and
  below everything else; with no background under it, the back of the surface is
  right again. The author can raise it by hand; what this buys is that the first
  thing they do after drawing a zone is not un-doing it.

  **`wardley:area` has no parent**, and that is the whole declaration rather than
  an omission. A zone is not a link in the value chain at any grain, and it is
  drawn precisely ON TOP of the components it names — so a parent of
  `wardley:component` would make W3 report an overlap on every area that does its
  job. Covering the chain is what a zone IS.

  The **map legend** grows a row when one stands inside the map — "Area (zone of
  the map)" — drawn as a small translucent rect whatever the map's own zones are:
  the row says what a zone is, and the number of corners is the author's choice
  rather than notation.

  **The OWM export says what it could not write.** OWM has no word for a zone of
  the map, so an area is skipped — before `nameOf` is asked, so a nameless zone is
  never christened "Component 3" and never counted among the artefacts that lost a
  name — and the export warns: "N area(s) could not be written: OWM has no word
  for a zone of the map". It is also excluded from label matching, which is the
  failure a zone could cause and a force could not: an area's box sits next to
  every label on the map, and one it claimed would be a name taken out of another
  artefact's mouth and then thrown away.

  **The toolbar** keeps what a Wardley node has always kept — the line-style
  action and the colour picker seeded with the evolution-cycle swatches — plus the
  shape toolbar's vertex editor, narrowed to `kind === 'area'`. Every other
  polygon this framework draws has an outline that IS the notation (an accelerator
  points right, a decelerator left), and dragging a barb would turn a statement
  about the climate into a grey blob.

  Making that button actually work took two small openings in
  `@labre/affine-gfx-shape`, both additive and both defaulting to today's
  behaviour:

  - **`WardleyNodeView` now extends `ShapeElementView`.** The vertex action ends
    in `if (view instanceof ShapeElementView) view.enterVertexEditingMode()`, so
    while the Wardley view extended `GfxElementModelView` directly the entry was
    on the row, enabled, and did nothing at all when clicked. `ShapeElementView`
    is now generic over its model, defaulting to `ShapeElementModel` so every
    existing call site is unchanged, and it exposes two
    protected hooks — `editsTextOnDblClick()` and `editsVerticesOnSelection()`,
    both `true` by default — for a framework node that inherits the vertex editor
    but not the "every shape is a box you write in" wiring beside it. Wardley
    answers the first with its porter/area gate and the second with
    `kind === 'area'`.
  - **`paletteColorAction` takes an optional `fillColorFor` hook.** A picked
    swatch is a hue, and a zone's fill is a WASH: writing `#5b9cf6` straight in
    replaced `#c6dbfc40` with an opaque colour and hid the map underneath. The
    Wardley toolbar passes a hook that re-appends the zone's alpha for an area and
    is the identity everywhere else — including on an 8-digit value the author
    chose from the custom picker, and on a theme token, neither of which it
    touches. EDGY and every other caller pass two arguments and are unaffected.

  Both entries nominate the sub-menu, like every Wardley artefact since the
  product owner's amendment of 2026-09-03 to ADR 0014 R4. The row is unchanged —
  thirteen arbitrated seats plus "More artefacts…" — and the catalogue lists
  everything, now under one more heading.

  **No document changes.** `WardleyNodeKind` gains `'area'` by appending, which is
  how every value on it has ever arrived: a map drawn before this release carries
  none and opens byte-identical. No schema bump, no migration.

### Patch Changes

- 1149791: feat(edgeless): the wardley node colour picker offers the cycle swatches

  Selecting a Wardley artefact used to open the editor's historical palette —
  twenty hues that say nothing on a map, and none of the three the notation
  actually thinks in. Colouring a component by where it sits in the evolution
  cycle meant reaching for the custom picker and typing a hex, once per node,
  with nothing to keep two maps agreeing on what "War" looks like.

  The picker now leads with the cycle itself: **Wonder**, **Peace**, **War**
  (Simon Wardley's climatic pattern), saturated first and then in a light shade
  for a fill that has to sit under a label, followed by the three colours the map
  already draws with — the evolution arrow's red, the inertia bar's near-black,
  and a method's neutral grey. After them come the neutrals of the default
  palette, which every drawing needs and no notation owns; the legacy editor
  colours are gone. They are shortcuts, never constraints: no rule reads a node's
  colour, and the custom picker is still one click away.

  EDGY has had exactly this for its own facets, so the ~100 lines that wire the
  shape colour picker to a framework's swatches move into the shape package as
  `paletteColorAction(id, palettes)` (plus `neutralPalettes()`, the filter both
  lists end with). EDGY now calls the factory and keeps only its swatch list —
  same behaviour, said once — and the next framework that wants its palette in
  front of the picker declares an array instead of copying a file.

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
  - @labre/affine-gfx-connector@0.36.0
  - @labre/affine-gfx-text@0.36.0
  - @labre/affine-rich-text@0.36.0
  - @labre/affine-widget-edgeless-toolbar@0.36.0
  - @labre/affine-ext-loader@0.36.0
  - @labre/global@0.36.0
  - @labre/store@0.36.0

## 0.35.0

### Patch Changes

- Updated dependencies [ea5d249]
- Updated dependencies [e9cd7e1]
- Updated dependencies [de3560d]
- Updated dependencies [7f09608]
- Updated dependencies [ad21e60]
- Updated dependencies [cf0d8a1]
  - @labre/affine-components@0.35.0
  - @labre/affine-block-surface@0.35.0
  - @labre/affine-shared@0.35.0
  - @labre/std@0.35.0
  - @labre/affine-model@0.35.0
  - @labre/affine-gfx-connector@0.35.0
  - @labre/affine-widget-edgeless-toolbar@0.35.0
  - @labre/affine-gfx-text@0.35.0
  - @labre/affine-rich-text@0.35.0
  - @labre/affine-ext-loader@0.35.0
  - @labre/global@0.35.0
  - @labre/store@0.35.0

## 0.34.2

### Patch Changes

- @labre/affine-block-surface@0.34.2
- @labre/affine-components@0.34.2
- @labre/affine-ext-loader@0.34.2
- @labre/affine-gfx-connector@0.34.2
- @labre/affine-gfx-text@0.34.2
- @labre/affine-model@0.34.2
- @labre/affine-rich-text@0.34.2
- @labre/affine-shared@0.34.2
- @labre/affine-widget-edgeless-toolbar@0.34.2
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
  - @labre/affine-components@0.34.1
  - @labre/affine-gfx-connector@0.34.1
  - @labre/affine-gfx-text@0.34.1
  - @labre/affine-rich-text@0.34.1
  - @labre/affine-shared@0.34.1
  - @labre/affine-widget-edgeless-toolbar@0.34.1
  - @labre/affine-ext-loader@0.34.1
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
  - @labre/affine-block-surface@0.34.0
  - @labre/affine-components@0.34.0
  - @labre/affine-widget-edgeless-toolbar@0.34.0
  - @labre/affine-gfx-connector@0.34.0
  - @labre/affine-gfx-text@0.34.0
  - @labre/affine-model@0.34.0
  - @labre/affine-rich-text@0.34.0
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
- Updated dependencies [1dbd735]
- Updated dependencies [9022c92]
- Updated dependencies [b97efc6]
- Updated dependencies [edfaba2]
- Updated dependencies [46ce0c9]
- Updated dependencies [334bd61]
- Updated dependencies [2ec39c0]
- Updated dependencies [a9eb4f6]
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
  - @labre/affine-gfx-connector@0.33.0
  - @labre/affine-widget-edgeless-toolbar@0.33.0
  - @labre/affine-gfx-text@0.33.0
  - @labre/affine-rich-text@0.33.0
  - @labre/affine-ext-loader@0.33.0
  - @labre/global@0.33.0
  - @labre/store@0.33.0

## 0.32.0

### Patch Changes

- aa08529: A shape grows while an IME composition is still under way

  Typing Chinese, Japanese or Korean into a shape — a mindmap node above all —
  builds the word in a preedit string that lives only in the DOM until the user
  validates it. Nothing told the shape to remeasure in the meantime, so the word
  being composed ran outside the node it was being typed into, and the node only
  caught up once the composition ended.

  The editor now remeasures once per frame while a composition is in progress, and
  once more when it ends. A mindmap re-places its nodes for that measurement
  without re-applying its style, which used to fit each node back to the text the
  model still held and undo the growth on the spot.

- 6417a2f: A mindmap node wraps instead of stretching across the board

  A node whose text was long grew a single line as wide as the sentence, pushing
  the rest of the branch off screen and making the map unreadable. The four
  mindmap styles now cap their nodes at 512px: past that width the text wraps and
  the node grows downwards. The cap is applied while typing too — the editor
  measures the wrapped text rather than the line it would have drawn, so what is
  being written stays inside the node.

  This is a deliberate change of rendering for documents that already contain
  long nodes. Opening such a document changes nothing: no layout runs on load, so
  the map paints exactly as it was stored. The first layout of the session — the
  first node added, moved, collapsed or edited — is what adopts the cap, and the
  long nodes then re-wrap. Nothing else moves: nodes shorter than 512px are laid
  out exactly as before.

  Shapes other than mindmap nodes are untouched. They carry no maximum width, and
  the editor keeps measuring them the way it always has, so the Grow mode of the
  Wardley, EDGY, DDD and Cynefin shapes behaves identically.

  Also fixes a mindmap that wrote its node positions to the document mid-edit: a
  layout requested while the tree was already stashed used to un-stash it and
  flush every intermediate position into the history.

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

- Updated dependencies [832c793]
- Updated dependencies [c5c07b9]
- Updated dependencies [a2b7c44]
- Updated dependencies [ff5f060]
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
- Updated dependencies [50ab9ae]
- Updated dependencies [89b90e9]
- Updated dependencies [463989f]
- Updated dependencies [f7f23b2]
- Updated dependencies [751ac44]
- Updated dependencies [54488cd]
- Updated dependencies [9453013]
- Updated dependencies [b746d6b]
- Updated dependencies [b93b43c]
- Updated dependencies [5ac0c68]
- Updated dependencies [630633b]
- Updated dependencies [1fa46c1]
- Updated dependencies [be100e3]
- Updated dependencies [ff3a5f7]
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
- Updated dependencies [48e90f4]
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
  - @labre/affine-components@0.32.0
  - @labre/affine-model@0.32.0
  - @labre/affine-gfx-connector@0.32.0
  - @labre/affine-block-surface@0.32.0
  - @labre/affine-gfx-text@0.32.0
  - @labre/global@0.32.0
  - @labre/affine-widget-edgeless-toolbar@0.32.0
  - @labre/affine-rich-text@0.32.0
  - @labre/affine-ext-loader@0.32.0

## 0.31.0

### Patch Changes

- Updated dependencies [6a663b6]
  - @labre/store@0.31.0
  - @labre/affine-block-surface@0.31.0
  - @labre/affine-components@0.31.0
  - @labre/affine-ext-loader@0.31.0
  - @labre/affine-gfx-connector@0.31.0
  - @labre/affine-gfx-text@0.31.0
  - @labre/affine-model@0.31.0
  - @labre/affine-rich-text@0.31.0
  - @labre/affine-shared@0.31.0
  - @labre/std@0.31.0
  - @labre/affine-widget-edgeless-toolbar@0.31.0
  - @labre/global@0.31.0

## 0.30.2

### Patch Changes

- @labre/affine-block-surface@0.30.2
- @labre/affine-components@0.30.2
- @labre/affine-ext-loader@0.30.2
- @labre/affine-gfx-connector@0.30.2
- @labre/affine-gfx-text@0.30.2
- @labre/affine-model@0.30.2
- @labre/affine-rich-text@0.30.2
- @labre/affine-shared@0.30.2
- @labre/affine-widget-edgeless-toolbar@0.30.2
- @labre/global@0.30.2
- @labre/std@0.30.2
- @labre/store@0.30.2

## 0.30.1

### Patch Changes

- @labre/affine-block-surface@0.30.1
- @labre/affine-components@0.30.1
- @labre/affine-ext-loader@0.30.1
- @labre/affine-gfx-connector@0.30.1
- @labre/affine-gfx-text@0.30.1
- @labre/affine-model@0.30.1
- @labre/affine-rich-text@0.30.1
- @labre/affine-shared@0.30.1
- @labre/affine-widget-edgeless-toolbar@0.30.1
- @labre/global@0.30.1
- @labre/std@0.30.1
- @labre/store@0.30.1

## 0.30.0

### Minor Changes

- ecba791: Shape text fit modes: a new `textFitMode` prop on shapes (and polygons)
  chooses how text and bounds reconcile — `grow` (fixed font, the shape grows;
  the previous and default behavior), `contained` (fixed shape, the font size
  shrinks so the text fits — post-it behavior) or `overflow` (fixed shape and
  font; the text may paint past the bounds). Existing documents are untouched:
  the prop reads `grow` via the field fallback. In contained/overflow the
  resize clamp ("cannot shrink below the text") is lifted.

### Patch Changes

- Updated dependencies [9d0fe0c]
- Updated dependencies [ecba791]
- Updated dependencies [8de86f4]
  - @labre/std@0.30.0
  - @labre/affine-model@0.30.0
  - @labre/affine-block-surface@0.30.0
  - @labre/affine-components@0.30.0
  - @labre/affine-gfx-connector@0.30.0
  - @labre/affine-gfx-text@0.30.0
  - @labre/affine-rich-text@0.30.0
  - @labre/affine-shared@0.30.0
  - @labre/affine-widget-edgeless-toolbar@0.30.0
  - @labre/affine-ext-loader@0.30.0
  - @labre/global@0.30.0
  - @labre/store@0.30.0

## 0.29.1

### Patch Changes

- @labre/affine-block-surface@0.29.1
- @labre/affine-components@0.29.1
- @labre/affine-ext-loader@0.29.1
- @labre/affine-gfx-connector@0.29.1
- @labre/affine-gfx-text@0.29.1
- @labre/affine-model@0.29.1
- @labre/affine-rich-text@0.29.1
- @labre/affine-shared@0.29.1
- @labre/affine-widget-edgeless-toolbar@0.29.1
- @labre/global@0.29.1
- @labre/std@0.29.1
- @labre/store@0.29.1

## 0.29.0

### Patch Changes

- Updated dependencies [7375b9a]
- Updated dependencies [9330750]
  - @labre/affine-shared@0.29.0
  - @labre/std@0.29.0
  - @labre/affine-block-surface@0.29.0
  - @labre/affine-components@0.29.0
  - @labre/affine-gfx-connector@0.29.0
  - @labre/affine-gfx-text@0.29.0
  - @labre/affine-rich-text@0.29.0
  - @labre/affine-widget-edgeless-toolbar@0.29.0
  - @labre/affine-model@0.29.0
  - @labre/affine-ext-loader@0.29.0
  - @labre/global@0.29.0
  - @labre/store@0.29.0

## 0.28.0

### Patch Changes

- Updated dependencies [65cc055]
  - @labre/std@0.28.0
  - @labre/affine-block-surface@0.28.0
  - @labre/affine-components@0.28.0
  - @labre/affine-gfx-connector@0.28.0
  - @labre/affine-gfx-text@0.28.0
  - @labre/affine-model@0.28.0
  - @labre/affine-rich-text@0.28.0
  - @labre/affine-shared@0.28.0
  - @labre/affine-widget-edgeless-toolbar@0.28.0
  - @labre/affine-ext-loader@0.28.0
  - @labre/global@0.28.0
  - @labre/store@0.28.0

## 0.27.0

### Patch Changes

- Updated dependencies [91f6397]
  - @labre/std@0.27.0
  - @labre/affine-block-surface@0.27.0
  - @labre/affine-components@0.27.0
  - @labre/affine-gfx-connector@0.27.0
  - @labre/affine-gfx-text@0.27.0
  - @labre/affine-model@0.27.0
  - @labre/affine-rich-text@0.27.0
  - @labre/affine-shared@0.27.0
  - @labre/affine-widget-edgeless-toolbar@0.27.0
  - @labre/affine-ext-loader@0.27.0
  - @labre/global@0.27.0
  - @labre/store@0.27.0

## 0.26.0

### Patch Changes

- Updated dependencies [8960a6c]
- Updated dependencies [6795191]
  - @labre/affine-model@0.26.0
  - @labre/affine-components@0.26.0
  - @labre/affine-block-surface@0.26.0
  - @labre/affine-gfx-connector@0.26.0
  - @labre/affine-gfx-text@0.26.0
  - @labre/affine-rich-text@0.26.0
  - @labre/affine-shared@0.26.0
  - @labre/affine-widget-edgeless-toolbar@0.26.0
  - @labre/affine-ext-loader@0.26.0
  - @labre/global@0.26.0
  - @labre/std@0.26.0
  - @labre/store@0.26.0

## 0.25.0

### Patch Changes

- Updated dependencies [8960a6c]
- Updated dependencies [6795191]
  - @labre/affine-model@0.25.0
  - @labre/affine-components@0.25.0
  - @labre/affine-block-surface@0.25.0
  - @labre/affine-gfx-connector@0.25.0
  - @labre/affine-gfx-text@0.25.0
  - @labre/affine-rich-text@0.25.0
  - @labre/affine-shared@0.25.0
  - @labre/affine-widget-edgeless-toolbar@0.25.0
  - @labre/affine-ext-loader@0.25.0
  - @labre/global@0.25.0
  - @labre/std@0.25.0
  - @labre/store@0.25.0

## 0.24.0

### Patch Changes

- @labre/affine-block-surface@0.24.0
- @labre/affine-components@0.24.0
- @labre/affine-ext-loader@0.24.0
- @labre/affine-gfx-connector@0.24.0
- @labre/affine-gfx-text@0.24.0
- @labre/affine-model@0.24.0
- @labre/affine-rich-text@0.24.0
- @labre/affine-shared@0.24.0
- @labre/affine-widget-edgeless-toolbar@0.24.0
- @labre/global@0.24.0
- @labre/std@0.24.0
- @labre/store@0.24.0

## 0.23.3

### Patch Changes

- Updated dependencies
  - @labre/affine-shared@0.23.3
  - @labre/affine-block-surface@0.23.3
  - @labre/affine-components@0.23.3
  - @labre/affine-gfx-connector@0.23.3
  - @labre/affine-gfx-text@0.23.3
  - @labre/affine-rich-text@0.23.3
  - @labre/affine-widget-edgeless-toolbar@0.23.3
  - @labre/affine-ext-loader@0.23.3
  - @labre/affine-model@0.23.3
  - @labre/global@0.23.3
  - @labre/std@0.23.3
  - @labre/store@0.23.3

## 0.23.2

### Patch Changes

- Updated dependencies [ee682da]
  - @labre/affine-shared@0.23.2
  - @labre/affine-block-surface@0.23.2
  - @labre/affine-components@0.23.2
  - @labre/affine-gfx-connector@0.23.2
  - @labre/affine-gfx-text@0.23.2
  - @labre/affine-rich-text@0.23.2
  - @labre/affine-widget-edgeless-toolbar@0.23.2
  - @labre/affine-ext-loader@0.23.2
  - @labre/affine-model@0.23.2
  - @labre/global@0.23.2
  - @labre/std@0.23.2
  - @labre/store@0.23.2

## 0.23.1

### Patch Changes

- Updated dependencies [1beb60e]
  - @labre/affine-shared@0.23.1
  - @labre/affine-block-surface@0.23.1
  - @labre/affine-components@0.23.1
  - @labre/affine-gfx-connector@0.23.1
  - @labre/affine-gfx-text@0.23.1
  - @labre/affine-rich-text@0.23.1
  - @labre/affine-widget-edgeless-toolbar@0.23.1
  - @labre/affine-ext-loader@0.23.1
  - @labre/affine-model@0.23.1
  - @labre/global@0.23.1
  - @labre/std@0.23.1
  - @labre/store@0.23.1

## 0.23.0

### Patch Changes

- Updated dependencies [9014c87]
- Updated dependencies [c775151]
- Updated dependencies [d2f435f]
  - @labre/affine-model@0.23.0
  - @labre/affine-block-surface@0.23.0
  - @labre/affine-shared@0.23.0
  - @labre/affine-widget-edgeless-toolbar@0.23.0
  - @labre/affine-components@0.23.0
  - @labre/affine-gfx-connector@0.23.0
  - @labre/affine-gfx-text@0.23.0
  - @labre/affine-rich-text@0.23.0
  - @labre/affine-ext-loader@0.23.0
  - @labre/global@0.23.0
  - @labre/std@0.23.0
  - @labre/store@0.23.0
