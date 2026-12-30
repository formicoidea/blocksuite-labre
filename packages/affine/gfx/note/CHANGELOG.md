# @labre/affine-gfx-note

## 6.0.0

### Patch Changes

- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
  - @labre/affine-block-surface@6.0.0
  - @labre/affine-block-attachment@6.0.0
  - @labre/affine-block-bookmark@6.0.0
  - @labre/affine-block-image@6.0.0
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
  - @labre/affine-block-attachment@5.7.0
  - @labre/affine-block-bookmark@5.7.0
  - @labre/affine-block-image@5.7.0
  - @labre/affine-block-surface@5.7.0
  - @labre/affine-rich-text@5.7.0
  - @labre/affine-widget-edgeless-toolbar@5.7.0
  - @labre/affine-ext-loader@5.7.0
  - @labre/affine-model@5.7.0
  - @labre/global@5.7.0
  - @labre/std@5.7.0
  - @labre/store@5.7.0

## 5.6.0

### Minor Changes

- 52eb6e3: Hosts can register `MiniAppConfigExtension` to pick and display independent mini app imports in pages and on the canvas. The optional `requestFullscreen` callback adds a Full screen button for interactive mini apps, which a host names through the `com.labre.embed.mini-app.fullscreen` translation key. Without the extension the title stays readable. Legacy HTML blocks remain inert.

### Patch Changes

- d397e1b: Add a Mini app database view. Hosts opt in with `MiniAppConfigExtension({ views: true, pick, renderBody })` and connect each import to its view's source. Stored views stay readable without a host.

  Mini app blocks, views and insertion menus share a monochrome window icon. A view takes the imported title and follows replacements until renamed.

  The view keeps interaction and full screen on one row. Its optional menu offers replacement and a host-provided withdrawal action.

- 14e0596: A gesture that ends after the document turned read-only no longer half-writes: images and files are not uploaded for nothing, and the person is told nothing was imported when the lock came meanwhile; "Create linked page" and "Turn into linked page" no longer leave a page nothing links, nor announce it, and say that nothing was changed. The canvas note menu's image button answers again after an insertion that failed.
- Updated dependencies [7460efd]
- Updated dependencies [6541436]
- Updated dependencies [62b106b]
- Updated dependencies [8bddd1a]
- Updated dependencies [e08ed04]
- Updated dependencies [84064b6]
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
  - @labre/affine-block-image@5.6.0
  - @labre/affine-block-attachment@5.6.0
  - @labre/affine-model@5.6.0
  - @labre/store@5.6.0
  - @labre/affine-block-surface@5.6.0
  - @labre/affine-block-bookmark@5.6.0
  - @labre/affine-rich-text@5.6.0
  - @labre/affine-widget-edgeless-toolbar@5.6.0
  - @labre/affine-ext-loader@5.6.0
  - @labre/global@5.6.0

## 5.5.1

### Patch Changes

- Updated dependencies [1dfd1bd]
- Updated dependencies [4aa60d2]
- Updated dependencies [b0d7aa6]
- Updated dependencies [910f591]
  - @labre/affine-block-bookmark@5.5.1
  - @labre/affine-block-surface@5.5.1
  - @labre/affine-shared@5.5.1
  - @labre/affine-components@5.5.1
  - @labre/affine-block-image@5.5.1
  - @labre/affine-block-attachment@5.5.1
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
  - @labre/affine-block-attachment@5.5.0
  - @labre/affine-block-bookmark@5.5.0
  - @labre/affine-block-image@5.5.0
  - @labre/affine-block-surface@5.5.0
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
  - @labre/affine-block-attachment@5.4.0
  - @labre/affine-block-bookmark@5.4.0
  - @labre/affine-block-image@5.4.0
  - @labre/affine-block-surface@5.4.0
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

- Updated dependencies [968412a]
- Updated dependencies [68eb194]
- Updated dependencies [7ff308a]
- Updated dependencies [b8b2315]
  - @labre/std@5.3.2
  - @labre/affine-shared@5.3.2
  - @labre/affine-block-surface@5.3.2
  - @labre/affine-components@5.3.2
  - @labre/affine-block-image@5.3.2
  - @labre/affine-block-bookmark@5.3.2
  - @labre/affine-block-attachment@5.3.2
  - @labre/affine-model@5.3.2
  - @labre/affine-rich-text@5.3.2
  - @labre/affine-widget-edgeless-toolbar@5.3.2
  - @labre/affine-ext-loader@5.3.2
  - @labre/global@5.3.2
  - @labre/store@5.3.2

## 5.3.1

### Patch Changes

- @labre/affine-block-attachment@5.3.1
- @labre/affine-block-bookmark@5.3.1
- @labre/affine-block-image@5.3.1
- @labre/affine-block-surface@5.3.1
- @labre/affine-components@5.3.1
- @labre/affine-ext-loader@5.3.1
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
  - @labre/affine-block-attachment@5.3.0
  - @labre/affine-block-bookmark@5.3.0
  - @labre/affine-block-image@5.3.0
  - @labre/affine-block-surface@5.3.0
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

- @labre/affine-block-attachment@5.2.0
- @labre/affine-block-bookmark@5.2.0
- @labre/affine-block-image@5.2.0
- @labre/affine-block-surface@5.2.0
- @labre/affine-components@5.2.0
- @labre/affine-ext-loader@5.2.0
- @labre/affine-model@5.2.0
- @labre/affine-rich-text@5.2.0
- @labre/affine-shared@5.2.0
- @labre/affine-widget-edgeless-toolbar@5.2.0
- @labre/global@5.2.0
- @labre/std@5.2.0
- @labre/store@5.2.0

## 5.1.0

### Patch Changes

- Updated dependencies [ed62500]
- Updated dependencies [5894256]
  - @labre/affine-shared@5.1.0
  - @labre/affine-model@5.1.0
  - @labre/affine-block-surface@5.1.0
  - @labre/affine-block-attachment@5.1.0
  - @labre/affine-block-bookmark@5.1.0
  - @labre/affine-block-image@5.1.0
  - @labre/affine-components@5.1.0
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
- Updated dependencies [a1349f2]
  - @labre/global@5.0.0
  - @labre/affine-shared@5.0.0
  - @labre/affine-components@5.0.0
  - @labre/affine-block-bookmark@5.0.0
  - @labre/affine-block-image@5.0.0
  - @labre/affine-block-attachment@5.0.0
  - @labre/affine-block-surface@5.0.0
  - @labre/affine-ext-loader@5.0.0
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
  - @labre/affine-shared@4.12.0
  - @labre/affine-block-attachment@4.12.0
  - @labre/affine-block-bookmark@4.12.0
  - @labre/affine-block-image@4.12.0
  - @labre/affine-block-surface@4.12.0
  - @labre/affine-components@4.12.0
  - @labre/affine-rich-text@4.12.0
  - @labre/affine-widget-edgeless-toolbar@4.12.0
  - @labre/affine-ext-loader@4.12.0
  - @labre/global@4.12.0
  - @labre/std@4.12.0
  - @labre/store@4.12.0

## 4.11.0

### Patch Changes

- Updated dependencies [af6689a]
- Updated dependencies [ce29ba4]
  - @labre/global@4.11.0
  - @labre/affine-shared@4.11.0
  - @labre/affine-block-attachment@4.11.0
  - @labre/affine-block-bookmark@4.11.0
  - @labre/affine-block-image@4.11.0
  - @labre/affine-block-surface@4.11.0
  - @labre/affine-components@4.11.0
  - @labre/affine-ext-loader@4.11.0
  - @labre/affine-model@4.11.0
  - @labre/affine-rich-text@4.11.0
  - @labre/affine-widget-edgeless-toolbar@4.11.0
  - @labre/std@4.11.0
  - @labre/store@4.11.0

## 4.10.0

### Patch Changes

- @labre/affine-block-image@4.10.0
- @labre/affine-block-attachment@4.10.0
- @labre/affine-block-bookmark@4.10.0
- @labre/affine-block-surface@4.10.0
- @labre/affine-components@4.10.0
- @labre/affine-ext-loader@4.10.0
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
  - @labre/affine-block-attachment@4.9.0
  - @labre/affine-block-bookmark@4.9.0
  - @labre/affine-block-image@4.9.0
  - @labre/affine-rich-text@4.9.0
  - @labre/affine-widget-edgeless-toolbar@4.9.0
  - @labre/affine-model@4.9.0
  - @labre/affine-ext-loader@4.9.0
  - @labre/global@4.9.0
  - @labre/store@4.9.0

## 4.8.1

### Patch Changes

- @labre/affine-block-bookmark@4.8.1
- @labre/affine-block-attachment@4.8.1
- @labre/affine-block-image@4.8.1
- @labre/affine-block-surface@4.8.1
- @labre/affine-components@4.8.1
- @labre/affine-ext-loader@4.8.1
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
  - @labre/affine-block-attachment@4.8.0
  - @labre/affine-block-bookmark@4.8.0
  - @labre/affine-block-image@4.8.0
  - @labre/affine-block-surface@4.8.0
  - @labre/affine-components@4.8.0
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
  - @labre/affine-block-image@4.7.0
  - @labre/affine-model@4.7.0
  - @labre/affine-block-attachment@4.7.0
  - @labre/affine-block-bookmark@4.7.0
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

- @labre/affine-block-attachment@4.6.1
- @labre/affine-block-bookmark@4.6.1
- @labre/affine-block-image@4.6.1
- @labre/affine-block-surface@4.6.1
- @labre/affine-components@4.6.1
- @labre/affine-ext-loader@4.6.1
- @labre/affine-model@4.6.1
- @labre/affine-rich-text@4.6.1
- @labre/affine-shared@4.6.1
- @labre/affine-widget-edgeless-toolbar@4.6.1
- @labre/global@4.6.1
- @labre/std@4.6.1
- @labre/store@4.6.1

## 4.6.0

### Patch Changes

- @labre/affine-block-attachment@4.6.0
- @labre/affine-block-bookmark@4.6.0
- @labre/affine-block-image@4.6.0
- @labre/affine-block-surface@4.6.0
- @labre/affine-components@4.6.0
- @labre/affine-ext-loader@4.6.0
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
  - @labre/affine-block-attachment@4.5.0
  - @labre/affine-block-bookmark@4.5.0
  - @labre/affine-block-image@4.5.0
  - @labre/affine-block-surface@4.5.0
  - @labre/affine-components@4.5.0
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
- Updated dependencies [67c493b]
- Updated dependencies [f7584b1]
- Updated dependencies [9416f0c]
- Updated dependencies [1bd38b0]
  - @labre/affine-block-attachment@4.4.0
  - @labre/affine-components@4.4.0
  - @labre/std@4.4.0
  - @labre/affine-shared@4.4.0
  - @labre/affine-block-image@4.4.0
  - @labre/store@4.4.0
  - @labre/affine-block-bookmark@4.4.0
  - @labre/affine-block-surface@4.4.0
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
  - @labre/affine-block-attachment@4.3.0
  - @labre/affine-block-bookmark@4.3.0
  - @labre/affine-block-image@4.3.0
  - @labre/affine-block-surface@4.3.0
  - @labre/affine-rich-text@4.3.0
  - @labre/affine-ext-loader@4.3.0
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
  - @labre/affine-widget-edgeless-toolbar@4.2.0
  - @labre/std@4.2.0
  - @labre/affine-shared@4.2.0
  - @labre/affine-components@4.2.0
  - @labre/affine-block-image@4.2.0
  - @labre/affine-block-attachment@4.2.0
  - @labre/affine-block-bookmark@4.2.0
  - @labre/affine-block-surface@4.2.0
  - @labre/affine-model@4.2.0
  - @labre/affine-rich-text@4.2.0
  - @labre/affine-ext-loader@4.2.0
  - @labre/global@4.2.0
  - @labre/store@4.2.0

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
  - @labre/affine-block-image@4.1.0
  - @labre/affine-shared@4.1.0
  - @labre/std@4.1.0
  - @labre/affine-block-surface@4.1.0
  - @labre/affine-block-attachment@4.1.0
  - @labre/affine-block-bookmark@4.1.0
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
  - @labre/affine-block-attachment@4.0.0
  - @labre/affine-block-bookmark@4.0.0
  - @labre/affine-block-image@4.0.0
  - @labre/affine-block-surface@4.0.0
  - @labre/affine-components@4.0.0
  - @labre/affine-ext-loader@4.0.0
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
  - @labre/std@3.5.0
  - @labre/affine-shared@3.5.0
  - @labre/affine-components@3.5.0
  - @labre/affine-block-attachment@3.5.0
  - @labre/affine-block-bookmark@3.5.0
  - @labre/affine-block-image@3.5.0
  - @labre/affine-block-surface@3.5.0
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
  - @labre/affine-block-attachment@3.4.0
  - @labre/affine-block-bookmark@3.4.0
  - @labre/affine-block-image@3.4.0
  - @labre/affine-block-surface@3.4.0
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
  - @labre/affine-block-attachment@3.3.0
  - @labre/affine-block-bookmark@3.3.0
  - @labre/affine-block-image@3.3.0
  - @labre/affine-block-surface@3.3.0
  - @labre/affine-components@3.3.0
  - @labre/affine-model@3.3.0
  - @labre/affine-rich-text@3.3.0
  - @labre/affine-widget-edgeless-toolbar@3.3.0
  - @labre/affine-ext-loader@3.3.0
  - @labre/global@3.3.0
  - @labre/store@3.3.0

## 3.2.0

### Patch Changes

- @labre/affine-block-attachment@3.2.0
- @labre/affine-block-bookmark@3.2.0
- @labre/affine-block-image@3.2.0
- @labre/affine-block-surface@3.2.0
- @labre/affine-components@3.2.0
- @labre/affine-ext-loader@3.2.0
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
  - @labre/affine-block-attachment@3.1.0
  - @labre/affine-block-bookmark@3.1.0
  - @labre/affine-block-image@3.1.0
  - @labre/affine-block-surface@3.1.0
  - @labre/affine-components@3.1.0
  - @labre/affine-rich-text@3.1.0
  - @labre/affine-ext-loader@3.1.0
  - @labre/affine-model@3.1.0
  - @labre/global@3.1.0
  - @labre/std@3.1.0
  - @labre/store@3.1.0

## 3.0.0

### Patch Changes

- Updated dependencies [42a03f0]
- Updated dependencies [0d3dac4]
- Updated dependencies [0610ec1]
- Updated dependencies [260fcd6]
- Updated dependencies [ee98d7e]
- Updated dependencies [56c1183]
- Updated dependencies [3dd3c9f]
  - @labre/affine-block-attachment@3.0.0
  - @labre/affine-shared@3.0.0
  - @labre/global@3.0.0
  - @labre/affine-components@3.0.0
  - @labre/affine-block-bookmark@3.0.0
  - @labre/affine-block-image@3.0.0
  - @labre/affine-block-surface@3.0.0
  - @labre/affine-rich-text@3.0.0
  - @labre/affine-widget-edgeless-toolbar@3.0.0
  - @labre/affine-ext-loader@3.0.0
  - @labre/affine-model@3.0.0
  - @labre/std@3.0.0
  - @labre/store@3.0.0

## 2.5.0

### Patch Changes

- @labre/affine-block-attachment@2.5.0
- @labre/affine-block-bookmark@2.5.0
- @labre/affine-block-image@2.5.0
- @labre/affine-block-surface@2.5.0
- @labre/affine-components@2.5.0
- @labre/affine-ext-loader@2.5.0
- @labre/affine-model@2.5.0
- @labre/affine-rich-text@2.5.0
- @labre/affine-shared@2.5.0
- @labre/affine-widget-edgeless-toolbar@2.5.0
- @labre/global@2.5.0
- @labre/std@2.5.0
- @labre/store@2.5.0

## 2.4.1

### Patch Changes

- @labre/affine-block-attachment@2.4.1
- @labre/affine-block-bookmark@2.4.1
- @labre/affine-block-image@2.4.1
- @labre/affine-block-surface@2.4.1
- @labre/affine-components@2.4.1
- @labre/affine-ext-loader@2.4.1
- @labre/affine-model@2.4.1
- @labre/affine-rich-text@2.4.1
- @labre/affine-shared@2.4.1
- @labre/affine-widget-edgeless-toolbar@2.4.1
- @labre/global@2.4.1
- @labre/std@2.4.1
- @labre/store@2.4.1

## 2.4.0

### Patch Changes

- @labre/affine-block-attachment@2.4.0
- @labre/affine-block-bookmark@2.4.0
- @labre/affine-block-image@2.4.0
- @labre/affine-block-surface@2.4.0
- @labre/affine-components@2.4.0
- @labre/affine-ext-loader@2.4.0
- @labre/affine-model@2.4.0
- @labre/affine-rich-text@2.4.0
- @labre/affine-shared@2.4.0
- @labre/affine-widget-edgeless-toolbar@2.4.0
- @labre/global@2.4.0
- @labre/std@2.4.0
- @labre/store@2.4.0

## 2.3.3

### Patch Changes

- @labre/affine-block-attachment@2.3.3
- @labre/affine-block-bookmark@2.3.3
- @labre/affine-block-image@2.3.3
- @labre/affine-block-surface@2.3.3
- @labre/affine-components@2.3.3
- @labre/affine-ext-loader@2.3.3
- @labre/affine-model@2.3.3
- @labre/affine-rich-text@2.3.3
- @labre/affine-shared@2.3.3
- @labre/affine-widget-edgeless-toolbar@2.3.3
- @labre/global@2.3.3
- @labre/std@2.3.3
- @labre/store@2.3.3

## 2.3.2

### Patch Changes

- @labre/affine-block-attachment@2.3.2
- @labre/affine-block-bookmark@2.3.2
- @labre/affine-block-image@2.3.2
- @labre/affine-block-surface@2.3.2
- @labre/affine-components@2.3.2
- @labre/affine-ext-loader@2.3.2
- @labre/affine-model@2.3.2
- @labre/affine-rich-text@2.3.2
- @labre/affine-shared@2.3.2
- @labre/affine-widget-edgeless-toolbar@2.3.2
- @labre/global@2.3.2
- @labre/std@2.3.2
- @labre/store@2.3.2

## 2.3.1

### Patch Changes

- @labre/affine-block-attachment@2.3.1
- @labre/affine-block-bookmark@2.3.1
- @labre/affine-block-image@2.3.1
- @labre/affine-block-surface@2.3.1
- @labre/affine-components@2.3.1
- @labre/affine-ext-loader@2.3.1
- @labre/affine-model@2.3.1
- @labre/affine-rich-text@2.3.1
- @labre/affine-shared@2.3.1
- @labre/affine-widget-edgeless-toolbar@2.3.1
- @labre/global@2.3.1
- @labre/std@2.3.1
- @labre/store@2.3.1

## 2.3.0

### Patch Changes

- @labre/affine-block-attachment@2.3.0
- @labre/affine-block-bookmark@2.3.0
- @labre/affine-block-image@2.3.0
- @labre/affine-block-surface@2.3.0
- @labre/affine-components@2.3.0
- @labre/affine-ext-loader@2.3.0
- @labre/affine-model@2.3.0
- @labre/affine-rich-text@2.3.0
- @labre/affine-shared@2.3.0
- @labre/affine-widget-edgeless-toolbar@2.3.0
- @labre/global@2.3.0
- @labre/std@2.3.0
- @labre/store@2.3.0

## 2.2.1

### Patch Changes

- @labre/affine-block-attachment@2.2.1
- @labre/affine-block-bookmark@2.2.1
- @labre/affine-block-image@2.2.1
- @labre/affine-block-surface@2.2.1
- @labre/affine-components@2.2.1
- @labre/affine-ext-loader@2.2.1
- @labre/affine-model@2.2.1
- @labre/affine-rich-text@2.2.1
- @labre/affine-shared@2.2.1
- @labre/affine-widget-edgeless-toolbar@2.2.1
- @labre/global@2.2.1
- @labre/std@2.2.1
- @labre/store@2.2.1

## 2.2.0

### Patch Changes

- @labre/affine-block-attachment@2.2.0
- @labre/affine-block-bookmark@2.2.0
- @labre/affine-block-image@2.2.0
- @labre/affine-block-surface@2.2.0
- @labre/affine-components@2.2.0
- @labre/affine-ext-loader@2.2.0
- @labre/affine-model@2.2.0
- @labre/affine-rich-text@2.2.0
- @labre/affine-shared@2.2.0
- @labre/affine-widget-edgeless-toolbar@2.2.0
- @labre/global@2.2.0
- @labre/std@2.2.0
- @labre/store@2.2.0

## 2.1.3

### Patch Changes

- @labre/affine-block-attachment@2.1.3
- @labre/affine-block-bookmark@2.1.3
- @labre/affine-block-image@2.1.3
- @labre/affine-block-surface@2.1.3
- @labre/affine-components@2.1.3
- @labre/affine-ext-loader@2.1.3
- @labre/affine-model@2.1.3
- @labre/affine-rich-text@2.1.3
- @labre/affine-shared@2.1.3
- @labre/affine-widget-edgeless-toolbar@2.1.3
- @labre/global@2.1.3
- @labre/std@2.1.3
- @labre/store@2.1.3

## 2.1.2

### Patch Changes

- @labre/affine-block-attachment@2.1.2
- @labre/affine-block-bookmark@2.1.2
- @labre/affine-block-image@2.1.2
- @labre/affine-block-surface@2.1.2
- @labre/affine-components@2.1.2
- @labre/affine-ext-loader@2.1.2
- @labre/affine-model@2.1.2
- @labre/affine-rich-text@2.1.2
- @labre/affine-shared@2.1.2
- @labre/affine-widget-edgeless-toolbar@2.1.2
- @labre/global@2.1.2
- @labre/std@2.1.2
- @labre/store@2.1.2

## 2.1.1

### Patch Changes

- @labre/affine-block-attachment@2.1.1
- @labre/affine-block-bookmark@2.1.1
- @labre/affine-block-image@2.1.1
- @labre/affine-block-surface@2.1.1
- @labre/affine-components@2.1.1
- @labre/affine-ext-loader@2.1.1
- @labre/affine-model@2.1.1
- @labre/affine-rich-text@2.1.1
- @labre/affine-shared@2.1.1
- @labre/affine-widget-edgeless-toolbar@2.1.1
- @labre/global@2.1.1
- @labre/std@2.1.1
- @labre/store@2.1.1

## 2.1.0

### Patch Changes

- @labre/affine-block-attachment@2.1.0
- @labre/affine-block-bookmark@2.1.0
- @labre/affine-block-image@2.1.0
- @labre/affine-block-surface@2.1.0
- @labre/affine-components@2.1.0
- @labre/affine-ext-loader@2.1.0
- @labre/affine-model@2.1.0
- @labre/affine-rich-text@2.1.0
- @labre/affine-shared@2.1.0
- @labre/affine-widget-edgeless-toolbar@2.1.0
- @labre/global@2.1.0
- @labre/std@2.1.0
- @labre/store@2.1.0

## 2.0.1

### Patch Changes

- @labre/affine-block-attachment@2.0.1
- @labre/affine-block-bookmark@2.0.1
- @labre/affine-block-image@2.0.1
- @labre/affine-block-surface@2.0.1
- @labre/affine-components@2.0.1
- @labre/affine-ext-loader@2.0.1
- @labre/affine-model@2.0.1
- @labre/affine-rich-text@2.0.1
- @labre/affine-shared@2.0.1
- @labre/affine-widget-edgeless-toolbar@2.0.1
- @labre/global@2.0.1
- @labre/std@2.0.1
- @labre/store@2.0.1

## 2.0.0

### Patch Changes

- @labre/affine-block-attachment@2.0.0
- @labre/affine-block-bookmark@2.0.0
- @labre/affine-block-image@2.0.0
- @labre/affine-block-surface@2.0.0
- @labre/affine-components@2.0.0
- @labre/affine-ext-loader@2.0.0
- @labre/affine-model@2.0.0
- @labre/affine-rich-text@2.0.0
- @labre/affine-shared@2.0.0
- @labre/affine-widget-edgeless-toolbar@2.0.0
- @labre/global@2.0.0
- @labre/std@2.0.0
- @labre/store@2.0.0

## 1.1.0

### Patch Changes

- @labre/affine-block-attachment@1.1.0
- @labre/affine-block-bookmark@1.1.0
- @labre/affine-block-image@1.1.0
- @labre/affine-block-surface@1.1.0
- @labre/affine-components@1.1.0
- @labre/affine-ext-loader@1.1.0
- @labre/affine-model@1.1.0
- @labre/affine-rich-text@1.1.0
- @labre/affine-shared@1.1.0
- @labre/affine-widget-edgeless-toolbar@1.1.0
- @labre/global@1.1.0
- @labre/std@1.1.0
- @labre/store@1.1.0

## 1.0.0

### Patch Changes

- @labre/affine-block-attachment@1.0.0
- @labre/affine-block-bookmark@1.0.0
- @labre/affine-block-image@1.0.0
- @labre/affine-block-surface@1.0.0
- @labre/affine-components@1.0.0
- @labre/affine-ext-loader@1.0.0
- @labre/affine-model@1.0.0
- @labre/affine-rich-text@1.0.0
- @labre/affine-shared@1.0.0
- @labre/affine-widget-edgeless-toolbar@1.0.0
- @labre/global@1.0.0
- @labre/std@1.0.0
- @labre/store@1.0.0

## 0.61.0

### Patch Changes

- @labre/affine-block-attachment@0.61.0
- @labre/affine-block-bookmark@0.61.0
- @labre/affine-block-image@0.61.0
- @labre/affine-block-surface@0.61.0
- @labre/affine-components@0.61.0
- @labre/affine-ext-loader@0.61.0
- @labre/affine-model@0.61.0
- @labre/affine-rich-text@0.61.0
- @labre/affine-shared@0.61.0
- @labre/affine-widget-edgeless-toolbar@0.61.0
- @labre/global@0.61.0
- @labre/std@0.61.0
- @labre/store@0.61.0

## 0.60.0

### Patch Changes

- @labre/affine-block-attachment@0.60.0
- @labre/affine-block-bookmark@0.60.0
- @labre/affine-block-image@0.60.0
- @labre/affine-block-surface@0.60.0
- @labre/affine-components@0.60.0
- @labre/affine-ext-loader@0.60.0
- @labre/affine-model@0.60.0
- @labre/affine-rich-text@0.60.0
- @labre/affine-shared@0.60.0
- @labre/affine-widget-edgeless-toolbar@0.60.0
- @labre/global@0.60.0
- @labre/std@0.60.0
- @labre/store@0.60.0

## 0.59.0

### Patch Changes

- @labre/affine-block-attachment@0.59.0
- @labre/affine-block-bookmark@0.59.0
- @labre/affine-block-image@0.59.0
- @labre/affine-block-surface@0.59.0
- @labre/affine-components@0.59.0
- @labre/affine-ext-loader@0.59.0
- @labre/affine-model@0.59.0
- @labre/affine-rich-text@0.59.0
- @labre/affine-shared@0.59.0
- @labre/affine-widget-edgeless-toolbar@0.59.0
- @labre/global@0.59.0
- @labre/std@0.59.0
- @labre/store@0.59.0

## 0.58.0

### Patch Changes

- @labre/affine-block-attachment@0.57.0
- @labre/affine-block-bookmark@0.57.0
- @labre/affine-block-image@0.57.0
- @labre/affine-block-surface@0.57.0
- @labre/affine-components@0.57.0
- @labre/affine-ext-loader@0.57.0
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
  - @labre/affine-block-attachment@0.56.0
  - @labre/affine-block-bookmark@0.56.0
  - @labre/affine-block-image@0.56.0
  - @labre/affine-block-surface@0.56.0
  - @labre/affine-components@0.56.0
  - @labre/affine-ext-loader@0.56.0
  - @labre/affine-model@0.56.0
  - @labre/affine-rich-text@0.56.0
  - @labre/affine-shared@0.56.0
  - @labre/affine-widget-edgeless-toolbar@0.56.0
  - @labre/std@0.56.0
  - @labre/global@0.56.0

## 0.55.0

### Patch Changes

- @labre/affine-block-attachment@0.55.0
- @labre/affine-block-bookmark@0.55.0
- @labre/affine-block-image@0.55.0
- @labre/affine-block-surface@0.55.0
- @labre/affine-components@0.55.0
- @labre/affine-ext-loader@0.55.0
- @labre/affine-model@0.55.0
- @labre/affine-rich-text@0.55.0
- @labre/affine-shared@0.55.0
- @labre/affine-widget-edgeless-toolbar@0.55.0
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
  - @labre/affine-block-attachment@0.54.0
  - @labre/affine-block-bookmark@0.54.0
  - @labre/affine-block-image@0.54.0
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
  - @labre/affine-block-attachment@0.53.0
  - @labre/affine-block-bookmark@0.53.0
  - @labre/affine-block-image@0.53.0
  - @labre/affine-block-surface@0.53.0
  - @labre/affine-components@0.53.0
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
  - @labre/affine-block-attachment@0.52.0
  - @labre/affine-block-bookmark@0.52.0
  - @labre/affine-block-image@0.52.0
  - @labre/affine-components@0.52.0
  - @labre/affine-rich-text@0.52.0
  - @labre/affine-widget-edgeless-toolbar@0.52.0
  - @labre/affine-ext-loader@0.52.0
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

### Patch Changes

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
  - @labre/affine-block-surface@0.51.0
  - @labre/affine-model@0.51.0
  - @labre/affine-block-bookmark@0.51.0
  - @labre/affine-components@0.51.0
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
  - @labre/affine-block-attachment@0.50.0
  - @labre/affine-block-bookmark@0.50.0
  - @labre/affine-block-image@0.50.0
  - @labre/affine-block-surface@0.50.0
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
  - @labre/affine-block-attachment@0.49.0
  - @labre/affine-block-bookmark@0.49.0
  - @labre/affine-block-image@0.49.0
  - @labre/affine-block-surface@0.49.0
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
  - @labre/affine-block-bookmark@0.48.0
  - @labre/affine-block-attachment@0.48.0
  - @labre/affine-block-image@0.48.0
  - @labre/affine-block-surface@0.48.0
  - @labre/affine-components@0.48.0
  - @labre/affine-rich-text@0.48.0
  - @labre/affine-widget-edgeless-toolbar@0.48.0
  - @labre/affine-ext-loader@0.48.0
  - @labre/affine-model@0.48.0
  - @labre/global@0.48.0
  - @labre/std@0.48.0
  - @labre/store@0.48.0

## 0.47.1

### Patch Changes

- d796aed: The English fallbacks call the Labre page a page: every `com.labre.*` wording that said "doc" or "document" for the page being edited now says "page" ("Copy page link", "Linked page created", "Insert into Page", "Switch to page mode…", the note display modes, the linked-page embeds and slash items, the import descriptions…). No key, command id or stored value changed; a host that ships its own English catalogue should take the new values (75 keys; `getTranslationKeyManifest()` returns the new values). "Document" stays where it names an imported file (a BPMN, XMI or PlantUML source, a file being imported) and in "Google Docs". The slash items "New Doc" and "Linked Doc" are now named "New Page" and "Linked Page", which is also the `control` their `SelectSlashMenuItem` telemetry reports.
- Updated dependencies [c22a43d]
- Updated dependencies [d796aed]
  - @labre/affine-block-surface@0.47.1
  - @labre/affine-block-attachment@0.47.1
  - @labre/affine-components@0.47.1
  - @labre/affine-shared@0.47.1
  - @labre/affine-block-bookmark@0.47.1
  - @labre/affine-block-image@0.47.1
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
  - @labre/affine-block-attachment@0.47.0
  - @labre/affine-block-bookmark@0.47.0
  - @labre/affine-block-image@0.47.0
  - @labre/affine-components@0.47.0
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
  - @labre/affine-block-bookmark@0.46.2
  - @labre/affine-components@0.46.2
  - @labre/affine-block-attachment@0.46.2
  - @labre/affine-block-image@0.46.2
  - @labre/affine-block-surface@0.46.2
  - @labre/affine-rich-text@0.46.2
  - @labre/affine-widget-edgeless-toolbar@0.46.2
  - @labre/affine-ext-loader@0.46.2
  - @labre/affine-model@0.46.2
  - @labre/global@0.46.2
  - @labre/std@0.46.2
  - @labre/store@0.46.2

## 0.46.1

### Patch Changes

- @labre/affine-block-attachment@0.46.1
- @labre/affine-block-bookmark@0.46.1
- @labre/affine-block-image@0.46.1
- @labre/affine-block-surface@0.46.1
- @labre/affine-components@0.46.1
- @labre/affine-ext-loader@0.46.1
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
  - @labre/affine-block-attachment@0.46.0
  - @labre/affine-block-bookmark@0.46.0
  - @labre/affine-block-image@0.46.0
  - @labre/affine-block-surface@0.46.0
  - @labre/affine-components@0.46.0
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
  - @labre/affine-block-attachment@0.45.1
  - @labre/affine-block-bookmark@0.45.1
  - @labre/affine-block-image@0.45.1
  - @labre/affine-block-surface@0.45.1
  - @labre/affine-components@0.45.1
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
  - @labre/affine-block-attachment@0.45.0
  - @labre/affine-block-bookmark@0.45.0
  - @labre/affine-block-image@0.45.0
  - @labre/affine-rich-text@0.45.0
  - @labre/affine-model@0.45.0
  - @labre/affine-ext-loader@0.45.0
  - @labre/global@0.45.0
  - @labre/store@0.45.0

## 0.44.0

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
- Updated dependencies [2908a50]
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
  - @labre/affine-block-bookmark@0.44.0
  - @labre/affine-shared@0.44.0
  - @labre/std@0.44.0
  - @labre/affine-model@0.44.0
  - @labre/affine-components@0.44.0
  - @labre/affine-widget-edgeless-toolbar@0.44.0
  - @labre/affine-block-image@0.44.0
  - @labre/affine-block-attachment@0.44.0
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
  - @labre/affine-block-attachment@0.43.1
  - @labre/affine-block-bookmark@0.43.1
  - @labre/affine-block-image@0.43.1
  - @labre/affine-block-surface@0.43.1
  - @labre/affine-components@0.43.1
  - @labre/affine-rich-text@0.43.1
  - @labre/affine-ext-loader@0.43.1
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
  - @labre/affine-widget-edgeless-toolbar@0.43.0
  - @labre/affine-block-attachment@0.43.0
  - @labre/affine-block-bookmark@0.43.0
  - @labre/affine-block-image@0.43.0
  - @labre/affine-rich-text@0.43.0
  - @labre/affine-ext-loader@0.43.0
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
  - @labre/affine-components@0.42.0
  - @labre/global@0.42.0
  - @labre/affine-block-bookmark@0.42.0
  - @labre/affine-block-attachment@0.42.0
  - @labre/affine-block-image@0.42.0
  - @labre/affine-rich-text@0.42.0
  - @labre/affine-ext-loader@0.42.0

## 0.41.0

### Minor Changes

- 924f7d6: feat(blocks): the text blocks' and the slash menu's AFFiNE chrome resolves through the translation seam instead of raw English literals. The note block's edgeless surface — the style panel (fill color / shadow / border / corner-radius section titles, the custom-color tab, the "Note Style" button), the shadow/border/display-mode dropdowns, the surface toolbar's slicer/size/display-in-page buttons and their four notifications ("Note displayed in Page Mode", "Content removed/added…", "View in Toc") — now carries `translateKey`/`labelWording`/`tooltipWording` pairs everywhere `std` reaches or the toolbar's own static-config seam applies. The note's slash-menu tooltip captions, its conversion/format item names (`nameWording`, reusing the shared block-type words below), and the "Other Headings" submenu follow the same pattern; the move-up/move-down hotkey config's internal label now reads the shared wording's own fallback instead of restating it, so it can never drift from what the slash menu's own "Actions" group says. The paragraph block's placeholders (the empty-paragraph "Type '/' for commands" and the six heading-level placeholders) resolve through a lookup table a host's custom `getPlaceholder` is free to ignore. `gfx/note`'s "add note" senior tool, its quick-tool row (Image/File/Link, and every block kind offered), and its own shadow/display-mode panels are keyed too — distinct from `blocks/note`'s wording where the two surfaces say different words (e.g. "In Both" vs "Both"), including the pre-existing "Floation shadow" typo, kept letter-for-letter apart from `blocks/note`'s "Floating shadow". The code block's toolbar (copy/caption/comment/duplicate/delete/more, wrap/line-number toggles, the language search placeholder, the "Plain Text" fallback and the copy-failure toast) and the latex block's two slash-menu items (name/description/tooltip intro) and its empty/error placeholders are keyed; language names themselves stay English (proper names). The callout block's single slash-menu item is keyed. Block-type words used in more than one of these packages (Text, Heading 1-6, Code Block, Quote, Divider, Bulleted/Numbered/To-do List) and the note shadow options shared between `blocks/note` and `gfx/note` now live once in `@labre/affine-shared`'s `chrome.ts`. With no catalogue registered every surface reads exactly as it did before this change, letter for letter.

### Patch Changes

- a513f05: Displayed English now says "Canvas" where it said "Edgeless" and "Document" where "Page" named the document mode (display-mode options, note and frame toolbars, toasts, slash-menu group headers, surface-ref placeholders, the frame and mind-map slash-menu previews). Translation keys, identifiers and stored values are unchanged. Three keys that already shipped change their English fallback: `com.labre.embed.synced-doc.empty-preview`, `com.labre.toast.frame-inserted-into-page` and `com.labre.toast.note-removed-from-page-mode`. The mobile keyboard toolbar is left as is.
- b2781b5: refactor(blocks): one chrome word, one key. Where several packages declared the same English interface word under different keys (Copy-style verbs, text formats, display modes, Reload, Rename, Settings…), they now share one wording from `@labre/affine-shared/services`, and the key manifest carries 52 fewer entries. Nothing changes on screen, and no key that existed in a previous release is removed: the merged keys were all introduced by this release's translation work. The manifest spec now fails when a new interface word is declared under a second key (real homonyms such as « Light » or « Left » are allow-listed with a reason).
- 2764603: Reword three English defaults: the note-index badge tooltips now say "Hidden on document" and "Document mode index", and the note display-mode option says "In Canvas Only".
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
  - @labre/affine-block-surface@0.41.0
  - @labre/std@0.41.0
  - @labre/affine-block-attachment@0.41.0
  - @labre/affine-block-bookmark@0.41.0
  - @labre/affine-block-image@0.41.0
  - @labre/affine-components@0.41.0
  - @labre/affine-rich-text@0.41.0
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
  - @labre/affine-block-attachment@0.40.0
  - @labre/affine-block-bookmark@0.40.0
  - @labre/affine-block-image@0.40.0
  - @labre/affine-components@0.40.0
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
  - @labre/affine-block-attachment@0.39.3
  - @labre/affine-block-bookmark@0.39.3
  - @labre/affine-block-image@0.39.3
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
  - @labre/affine-block-attachment@0.39.2
  - @labre/affine-block-bookmark@0.39.2
  - @labre/affine-block-image@0.39.2
  - @labre/affine-components@0.39.2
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
  - @labre/affine-model@0.39.1
  - @labre/affine-block-attachment@0.39.1
  - @labre/affine-block-bookmark@0.39.1
  - @labre/affine-block-image@0.39.1
  - @labre/affine-block-surface@0.39.1
  - @labre/affine-components@0.39.1
  - @labre/affine-rich-text@0.39.1
  - @labre/affine-shared@0.39.1
  - @labre/affine-widget-edgeless-toolbar@0.39.1
  - @labre/affine-ext-loader@0.39.1
  - @labre/global@0.39.1
  - @labre/std@0.39.1
  - @labre/store@0.39.1

## 0.39.0

### Patch Changes

- @labre/affine-block-attachment@0.39.0
- @labre/affine-block-bookmark@0.39.0
- @labre/affine-block-image@0.39.0
- @labre/affine-block-surface@0.39.0
- @labre/affine-components@0.39.0
- @labre/affine-ext-loader@0.39.0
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
  - @labre/affine-block-attachment@0.38.2
  - @labre/affine-block-bookmark@0.38.2
  - @labre/affine-block-image@0.38.2
  - @labre/affine-block-surface@0.38.2
  - @labre/affine-components@0.38.2
  - @labre/affine-model@0.38.2
  - @labre/affine-rich-text@0.38.2
  - @labre/affine-shared@0.38.2
  - @labre/affine-widget-edgeless-toolbar@0.38.2
  - @labre/affine-ext-loader@0.38.2
  - @labre/global@0.38.2
  - @labre/store@0.38.2

## 0.38.1

### Patch Changes

- @labre/affine-block-attachment@0.38.1
- @labre/affine-block-bookmark@0.38.1
- @labre/affine-block-image@0.38.1
- @labre/affine-block-surface@0.38.1
- @labre/affine-components@0.38.1
- @labre/affine-ext-loader@0.38.1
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
  - @labre/affine-block-attachment@0.38.0
  - @labre/affine-block-bookmark@0.38.0
  - @labre/affine-block-image@0.38.0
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
  - @labre/affine-block-attachment@0.37.0
  - @labre/affine-block-bookmark@0.37.0
  - @labre/affine-block-image@0.37.0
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
  - @labre/affine-block-attachment@0.36.0
  - @labre/affine-block-bookmark@0.36.0
  - @labre/affine-block-image@0.36.0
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
  - @labre/affine-widget-edgeless-toolbar@0.35.0
  - @labre/affine-block-attachment@0.35.0
  - @labre/affine-block-bookmark@0.35.0
  - @labre/affine-block-image@0.35.0
  - @labre/affine-rich-text@0.35.0
  - @labre/affine-ext-loader@0.35.0
  - @labre/global@0.35.0
  - @labre/store@0.35.0

## 0.34.2

### Patch Changes

- @labre/affine-block-attachment@0.34.2
- @labre/affine-block-bookmark@0.34.2
- @labre/affine-block-image@0.34.2
- @labre/affine-block-surface@0.34.2
- @labre/affine-components@0.34.2
- @labre/affine-ext-loader@0.34.2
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
  - @labre/affine-block-attachment@0.34.1
  - @labre/affine-block-bookmark@0.34.1
  - @labre/affine-block-image@0.34.1
  - @labre/affine-components@0.34.1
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
  - @labre/affine-block-attachment@0.34.0
  - @labre/affine-block-bookmark@0.34.0
  - @labre/affine-block-image@0.34.0
  - @labre/affine-components@0.34.0
  - @labre/affine-widget-edgeless-toolbar@0.34.0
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
  - @labre/affine-widget-edgeless-toolbar@0.33.0
  - @labre/affine-block-attachment@0.33.0
  - @labre/affine-block-bookmark@0.33.0
  - @labre/affine-block-image@0.33.0
  - @labre/affine-rich-text@0.33.0
  - @labre/affine-ext-loader@0.33.0
  - @labre/global@0.33.0
  - @labre/store@0.33.0

## 0.32.0

### Patch Changes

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
  - @labre/affine-block-surface@0.32.0
  - @labre/global@0.32.0
  - @labre/affine-widget-edgeless-toolbar@0.32.0
  - @labre/affine-block-attachment@0.32.0
  - @labre/affine-block-bookmark@0.32.0
  - @labre/affine-block-image@0.32.0
  - @labre/affine-rich-text@0.32.0
  - @labre/affine-ext-loader@0.32.0

## 0.31.0

### Patch Changes

- Updated dependencies [6a663b6]
  - @labre/store@0.31.0
  - @labre/affine-block-attachment@0.31.0
  - @labre/affine-block-bookmark@0.31.0
  - @labre/affine-block-image@0.31.0
  - @labre/affine-block-surface@0.31.0
  - @labre/affine-components@0.31.0
  - @labre/affine-ext-loader@0.31.0
  - @labre/affine-model@0.31.0
  - @labre/affine-rich-text@0.31.0
  - @labre/affine-shared@0.31.0
  - @labre/std@0.31.0
  - @labre/affine-widget-edgeless-toolbar@0.31.0
  - @labre/global@0.31.0

## 0.30.2

### Patch Changes

- @labre/affine-block-attachment@0.30.2
- @labre/affine-block-bookmark@0.30.2
- @labre/affine-block-image@0.30.2
- @labre/affine-block-surface@0.30.2
- @labre/affine-components@0.30.2
- @labre/affine-ext-loader@0.30.2
- @labre/affine-model@0.30.2
- @labre/affine-rich-text@0.30.2
- @labre/affine-shared@0.30.2
- @labre/affine-widget-edgeless-toolbar@0.30.2
- @labre/global@0.30.2
- @labre/std@0.30.2
- @labre/store@0.30.2

## 0.30.1

### Patch Changes

- @labre/affine-block-attachment@0.30.1
- @labre/affine-block-bookmark@0.30.1
- @labre/affine-block-image@0.30.1
- @labre/affine-block-surface@0.30.1
- @labre/affine-components@0.30.1
- @labre/affine-ext-loader@0.30.1
- @labre/affine-model@0.30.1
- @labre/affine-rich-text@0.30.1
- @labre/affine-shared@0.30.1
- @labre/affine-widget-edgeless-toolbar@0.30.1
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
  - @labre/affine-block-attachment@0.30.0
  - @labre/affine-block-bookmark@0.30.0
  - @labre/affine-block-image@0.30.0
  - @labre/affine-block-surface@0.30.0
  - @labre/affine-components@0.30.0
  - @labre/affine-rich-text@0.30.0
  - @labre/affine-shared@0.30.0
  - @labre/affine-widget-edgeless-toolbar@0.30.0
  - @labre/affine-ext-loader@0.30.0
  - @labre/global@0.30.0
  - @labre/store@0.30.0

## 0.29.1

### Patch Changes

- @labre/affine-block-attachment@0.29.1
- @labre/affine-block-bookmark@0.29.1
- @labre/affine-block-image@0.29.1
- @labre/affine-block-surface@0.29.1
- @labre/affine-components@0.29.1
- @labre/affine-ext-loader@0.29.1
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
  - @labre/affine-block-attachment@0.29.0
  - @labre/affine-block-bookmark@0.29.0
  - @labre/affine-block-image@0.29.0
  - @labre/affine-block-surface@0.29.0
  - @labre/affine-components@0.29.0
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
  - @labre/affine-block-attachment@0.28.0
  - @labre/affine-block-bookmark@0.28.0
  - @labre/affine-block-image@0.28.0
  - @labre/affine-block-surface@0.28.0
  - @labre/affine-components@0.28.0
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
  - @labre/affine-block-attachment@0.27.0
  - @labre/affine-block-bookmark@0.27.0
  - @labre/affine-block-image@0.27.0
  - @labre/affine-block-surface@0.27.0
  - @labre/affine-components@0.27.0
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
  - @labre/affine-block-attachment@0.26.0
  - @labre/affine-block-bookmark@0.26.0
  - @labre/affine-block-image@0.26.0
  - @labre/affine-block-surface@0.26.0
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
  - @labre/affine-block-attachment@0.25.0
  - @labre/affine-block-bookmark@0.25.0
  - @labre/affine-block-image@0.25.0
  - @labre/affine-block-surface@0.25.0
  - @labre/affine-rich-text@0.25.0
  - @labre/affine-shared@0.25.0
  - @labre/affine-widget-edgeless-toolbar@0.25.0
  - @labre/affine-ext-loader@0.25.0
  - @labre/global@0.25.0
  - @labre/std@0.25.0
  - @labre/store@0.25.0

## 0.24.0

### Patch Changes

- @labre/affine-block-attachment@0.24.0
- @labre/affine-block-bookmark@0.24.0
- @labre/affine-block-image@0.24.0
- @labre/affine-block-surface@0.24.0
- @labre/affine-components@0.24.0
- @labre/affine-ext-loader@0.24.0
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
  - @labre/affine-block-attachment@0.23.3
  - @labre/affine-block-bookmark@0.23.3
  - @labre/affine-block-image@0.23.3
  - @labre/affine-block-surface@0.23.3
  - @labre/affine-components@0.23.3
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
  - @labre/affine-block-attachment@0.23.2
  - @labre/affine-block-bookmark@0.23.2
  - @labre/affine-block-image@0.23.2
  - @labre/affine-block-surface@0.23.2
  - @labre/affine-components@0.23.2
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
  - @labre/affine-block-attachment@0.23.1
  - @labre/affine-block-bookmark@0.23.1
  - @labre/affine-block-image@0.23.1
  - @labre/affine-block-surface@0.23.1
  - @labre/affine-components@0.23.1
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
  - @labre/affine-block-attachment@0.23.0
  - @labre/affine-block-bookmark@0.23.0
  - @labre/affine-block-image@0.23.0
  - @labre/affine-components@0.23.0
  - @labre/affine-rich-text@0.23.0
  - @labre/affine-ext-loader@0.23.0
  - @labre/global@0.23.0
  - @labre/std@0.23.0
  - @labre/store@0.23.0
