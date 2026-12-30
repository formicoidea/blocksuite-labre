# @labre/affine-block-code

## 6.0.0

### Patch Changes

- f23b469: The rest of the editor's chrome follows the dark theme: the phone panel's Embed and GitHub icons, the collapsed note's chevron, the embed cards' loading and error pictures, the canvas previews of a new note and a new frame, the Templates panel's spinner and scrollbar, the outline viewer's headings, the equation editor's confirm mark and the shadows of the database cards and floating panels now read theme tokens. In light, the code block's line numbers turn to the secondary grey they were meant to have; the rest looks as before.

  **Breaking change.** `@formicoidea/labre-core/components/icons` no longer exports `HighLightDuotoneIcon`. Import `HighLightDuotoneIcon` from `@blocksuite/icons/lit` instead. The unused custom element `affine-database-new-record-preview` is no longer registered.

- Updated dependencies [f23b469]
  - @labre/affine-components@6.0.0
  - @labre/affine-inline-latex@6.0.0
  - @labre/affine-inline-link@6.0.0
  - @labre/affine-inline-preset@6.0.0
  - @labre/affine-rich-text@6.0.0
  - @labre/affine-widget-slash-menu@6.0.0
  - @labre/affine-inline-comment@6.0.0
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
  - @labre/affine-inline-comment@5.7.0
  - @labre/affine-inline-latex@5.7.0
  - @labre/affine-inline-link@5.7.0
  - @labre/affine-inline-preset@5.7.0
  - @labre/affine-rich-text@5.7.0
  - @labre/affine-widget-slash-menu@5.7.0
  - @labre/affine-ext-loader@5.7.0
  - @labre/affine-gfx-turbo-renderer@5.7.0
  - @labre/affine-model@5.7.0
  - @labre/global@5.7.0
  - @labre/std@5.7.0
  - @labre/store@5.7.0

## 5.6.0

### Patch Changes

- c987b13: Closing a popup with the keyboard gives the selection back to the document. A confirmed equation block is selected again, a confirmed inline equation puts the caret after itself, and a click elsewhere closes the equation editor without moving the caret away from the click. Escape now closes the equation editor (the formula is kept) and the iframe URL popup. The link popup, the code language list and the embed card modal follow the same rule.

  Editing an inline equation no longer loses what someone else types in the same paragraph at the same time. The whole text of the paragraph used to be replaced when the editor closed; only the formula is written now, and undo restores the previous one.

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
  - @labre/affine-inline-latex@5.6.0
  - @labre/affine-inline-link@5.6.0
  - @labre/affine-inline-comment@5.6.0
  - @labre/affine-inline-preset@5.6.0
  - @labre/affine-rich-text@5.6.0
  - @labre/affine-widget-slash-menu@5.6.0
  - @labre/affine-gfx-turbo-renderer@5.6.0
  - @labre/affine-ext-loader@5.6.0
  - @labre/global@5.6.0

## 5.5.1

### Patch Changes

- Updated dependencies [4aa60d2]
- Updated dependencies [b0d7aa6]
- Updated dependencies [910f591]
  - @labre/affine-shared@5.5.1
  - @labre/affine-components@5.5.1
  - @labre/affine-inline-comment@5.5.1
  - @labre/affine-inline-latex@5.5.1
  - @labre/affine-inline-link@5.5.1
  - @labre/affine-inline-preset@5.5.1
  - @labre/affine-rich-text@5.5.1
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
  - @labre/affine-inline-comment@5.5.0
  - @labre/affine-inline-latex@5.5.0
  - @labre/affine-inline-link@5.5.0
  - @labre/affine-inline-preset@5.5.0
  - @labre/affine-rich-text@5.5.0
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
  - @labre/affine-inline-latex@5.4.0
  - @labre/affine-inline-link@5.4.0
  - @labre/affine-inline-preset@5.4.0
  - @labre/affine-rich-text@5.4.0
  - @labre/affine-widget-slash-menu@5.4.0
  - @labre/affine-inline-comment@5.4.0
  - @labre/affine-ext-loader@5.4.0
  - @labre/affine-gfx-turbo-renderer@5.4.0
  - @labre/affine-model@5.4.0
  - @labre/affine-shared@5.4.0
  - @labre/global@5.4.0
  - @labre/std@5.4.0
  - @labre/store@5.4.0

## 5.3.2

### Patch Changes

- bcb7ee2: The code block's language picker always lists the languages the host configures; the browser now remembers only the order of recently used languages, so a list saved by another configuration can no longer offer a language the block cannot highlight (#880).
- Updated dependencies [968412a]
- Updated dependencies [68eb194]
- Updated dependencies [b8b2315]
  - @labre/std@5.3.2
  - @labre/affine-shared@5.3.2
  - @labre/affine-components@5.3.2
  - @labre/affine-gfx-turbo-renderer@5.3.2
  - @labre/affine-inline-comment@5.3.2
  - @labre/affine-inline-latex@5.3.2
  - @labre/affine-inline-link@5.3.2
  - @labre/affine-inline-preset@5.3.2
  - @labre/affine-model@5.3.2
  - @labre/affine-rich-text@5.3.2
  - @labre/affine-widget-slash-menu@5.3.2
  - @labre/affine-ext-loader@5.3.2
  - @labre/global@5.3.2
  - @labre/store@5.3.2

## 5.3.1

### Patch Changes

- @labre/affine-components@5.3.1
- @labre/affine-ext-loader@5.3.1
- @labre/affine-gfx-turbo-renderer@5.3.1
- @labre/affine-inline-comment@5.3.1
- @labre/affine-inline-latex@5.3.1
- @labre/affine-inline-link@5.3.1
- @labre/affine-inline-preset@5.3.1
- @labre/affine-model@5.3.1
- @labre/affine-rich-text@5.3.1
- @labre/affine-shared@5.3.1
- @labre/affine-widget-slash-menu@5.3.1
- @labre/global@5.3.1
- @labre/std@5.3.1
- @labre/store@5.3.1

## 5.3.0

### Patch Changes

- Updated dependencies [dcde63d]
  - @labre/affine-components@5.3.0
  - @labre/affine-inline-latex@5.3.0
  - @labre/affine-inline-link@5.3.0
  - @labre/affine-inline-preset@5.3.0
  - @labre/affine-rich-text@5.3.0
  - @labre/affine-widget-slash-menu@5.3.0
  - @labre/affine-inline-comment@5.3.0
  - @labre/affine-ext-loader@5.3.0
  - @labre/affine-gfx-turbo-renderer@5.3.0
  - @labre/affine-model@5.3.0
  - @labre/affine-shared@5.3.0
  - @labre/global@5.3.0
  - @labre/std@5.3.0
  - @labre/store@5.3.0

## 5.2.0

### Patch Changes

- @labre/affine-components@5.2.0
- @labre/affine-ext-loader@5.2.0
- @labre/affine-gfx-turbo-renderer@5.2.0
- @labre/affine-inline-comment@5.2.0
- @labre/affine-inline-latex@5.2.0
- @labre/affine-inline-link@5.2.0
- @labre/affine-inline-preset@5.2.0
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
  - @labre/affine-inline-comment@5.1.0
  - @labre/affine-inline-latex@5.1.0
  - @labre/affine-inline-link@5.1.0
  - @labre/affine-inline-preset@5.1.0
  - @labre/affine-rich-text@5.1.0
  - @labre/affine-widget-slash-menu@5.1.0
  - @labre/affine-ext-loader@5.1.0
  - @labre/affine-gfx-turbo-renderer@5.1.0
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
  - @labre/affine-ext-loader@5.0.0
  - @labre/affine-gfx-turbo-renderer@5.0.0
  - @labre/affine-inline-comment@5.0.0
  - @labre/affine-inline-latex@5.0.0
  - @labre/affine-inline-link@5.0.0
  - @labre/affine-inline-preset@5.0.0
  - @labre/affine-model@5.0.0
  - @labre/affine-rich-text@5.0.0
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
  - @labre/affine-components@4.12.0
  - @labre/affine-inline-comment@4.12.0
  - @labre/affine-inline-latex@4.12.0
  - @labre/affine-inline-link@4.12.0
  - @labre/affine-inline-preset@4.12.0
  - @labre/affine-rich-text@4.12.0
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
  - @labre/affine-components@4.11.0
  - @labre/affine-ext-loader@4.11.0
  - @labre/affine-gfx-turbo-renderer@4.11.0
  - @labre/affine-inline-comment@4.11.0
  - @labre/affine-inline-latex@4.11.0
  - @labre/affine-inline-link@4.11.0
  - @labre/affine-inline-preset@4.11.0
  - @labre/affine-model@4.11.0
  - @labre/affine-rich-text@4.11.0
  - @labre/affine-widget-slash-menu@4.11.0
  - @labre/std@4.11.0
  - @labre/store@4.11.0

## 4.10.0

### Patch Changes

- @labre/affine-components@4.10.0
- @labre/affine-ext-loader@4.10.0
- @labre/affine-gfx-turbo-renderer@4.10.0
- @labre/affine-inline-comment@4.10.0
- @labre/affine-inline-latex@4.10.0
- @labre/affine-inline-link@4.10.0
- @labre/affine-inline-preset@4.10.0
- @labre/affine-model@4.10.0
- @labre/affine-rich-text@4.10.0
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
- Updated dependencies [e032f67]
  - @labre/affine-shared@4.9.0
  - @labre/std@4.9.0
  - @labre/affine-components@4.9.0
  - @labre/affine-widget-slash-menu@4.9.0
  - @labre/affine-inline-comment@4.9.0
  - @labre/affine-inline-latex@4.9.0
  - @labre/affine-inline-link@4.9.0
  - @labre/affine-inline-preset@4.9.0
  - @labre/affine-rich-text@4.9.0
  - @labre/affine-gfx-turbo-renderer@4.9.0
  - @labre/affine-model@4.9.0
  - @labre/affine-ext-loader@4.9.0
  - @labre/global@4.9.0
  - @labre/store@4.9.0

## 4.8.1

### Patch Changes

- Updated dependencies [03806c4]
  - @labre/affine-inline-latex@4.8.1
  - @labre/affine-inline-preset@4.8.1
  - @labre/affine-inline-link@4.8.1
  - @labre/affine-components@4.8.1
  - @labre/affine-ext-loader@4.8.1
  - @labre/affine-gfx-turbo-renderer@4.8.1
  - @labre/affine-inline-comment@4.8.1
  - @labre/affine-model@4.8.1
  - @labre/affine-rich-text@4.8.1
  - @labre/affine-shared@4.8.1
  - @labre/affine-widget-slash-menu@4.8.1
  - @labre/global@4.8.1
  - @labre/std@4.8.1
  - @labre/store@4.8.1

## 4.8.0

### Patch Changes

- 2466588: Typing a code fence with a hyphenated language (` ```ts-tags `, ` ```objective-c `) followed by a space now turns the line into a code block.
- Updated dependencies [b687138]
- Updated dependencies [2564768]
  - @labre/affine-shared@4.8.0
  - @labre/std@4.8.0
  - @labre/affine-inline-preset@4.8.0
  - @labre/affine-components@4.8.0
  - @labre/affine-inline-comment@4.8.0
  - @labre/affine-inline-latex@4.8.0
  - @labre/affine-inline-link@4.8.0
  - @labre/affine-rich-text@4.8.0
  - @labre/affine-widget-slash-menu@4.8.0
  - @labre/affine-gfx-turbo-renderer@4.8.0
  - @labre/affine-model@4.8.0
  - @labre/affine-ext-loader@4.8.0
  - @labre/global@4.8.0
  - @labre/store@4.8.0

## 4.7.0

### Patch Changes

- Updated dependencies [3c11be6]
  - @labre/affine-model@4.7.0
  - @labre/affine-components@4.7.0
  - @labre/affine-inline-comment@4.7.0
  - @labre/affine-inline-latex@4.7.0
  - @labre/affine-inline-link@4.7.0
  - @labre/affine-inline-preset@4.7.0
  - @labre/affine-rich-text@4.7.0
  - @labre/affine-shared@4.7.0
  - @labre/affine-widget-slash-menu@4.7.0
  - @labre/affine-ext-loader@4.7.0
  - @labre/affine-gfx-turbo-renderer@4.7.0
  - @labre/global@4.7.0
  - @labre/std@4.7.0
  - @labre/store@4.7.0

## 4.6.1

### Patch Changes

- @labre/affine-components@4.6.1
- @labre/affine-ext-loader@4.6.1
- @labre/affine-gfx-turbo-renderer@4.6.1
- @labre/affine-inline-comment@4.6.1
- @labre/affine-inline-latex@4.6.1
- @labre/affine-inline-link@4.6.1
- @labre/affine-inline-preset@4.6.1
- @labre/affine-model@4.6.1
- @labre/affine-rich-text@4.6.1
- @labre/affine-shared@4.6.1
- @labre/affine-widget-slash-menu@4.6.1
- @labre/global@4.6.1
- @labre/std@4.6.1
- @labre/store@4.6.1

## 4.6.0

### Patch Changes

- @labre/affine-components@4.6.0
- @labre/affine-ext-loader@4.6.0
- @labre/affine-gfx-turbo-renderer@4.6.0
- @labre/affine-inline-comment@4.6.0
- @labre/affine-inline-latex@4.6.0
- @labre/affine-inline-link@4.6.0
- @labre/affine-inline-preset@4.6.0
- @labre/affine-model@4.6.0
- @labre/affine-rich-text@4.6.0
- @labre/affine-shared@4.6.0
- @labre/affine-widget-slash-menu@4.6.0
- @labre/global@4.6.0
- @labre/std@4.6.0
- @labre/store@4.6.0

## 4.5.0

### Patch Changes

- Updated dependencies [0473985]
  - @labre/affine-shared@4.5.0
  - @labre/affine-components@4.5.0
  - @labre/affine-inline-comment@4.5.0
  - @labre/affine-inline-latex@4.5.0
  - @labre/affine-inline-link@4.5.0
  - @labre/affine-inline-preset@4.5.0
  - @labre/affine-rich-text@4.5.0
  - @labre/affine-widget-slash-menu@4.5.0
  - @labre/affine-ext-loader@4.5.0
  - @labre/affine-gfx-turbo-renderer@4.5.0
  - @labre/affine-model@4.5.0
  - @labre/global@4.5.0
  - @labre/std@4.5.0
  - @labre/store@4.5.0

## 4.4.0

### Patch Changes

- 67c493b: The browser spellchecker no longer underlines code in a code block: the
  block's editable area now has `spellcheck="false"`. Paragraphs and other text
  blocks keep the browser default. Fixes #733 (upstream
  toeverything/AFFiNE#15902).
- Updated dependencies [67c493b]
- Updated dependencies [098a74a]
- Updated dependencies [098a74a]
- Updated dependencies [53d49a9]
- Updated dependencies [f7584b1]
- Updated dependencies [9416f0c]
- Updated dependencies [1bd38b0]
  - @labre/affine-components@4.4.0
  - @labre/affine-inline-latex@4.4.0
  - @labre/std@4.4.0
  - @labre/affine-shared@4.4.0
  - @labre/store@4.4.0
  - @labre/affine-inline-link@4.4.0
  - @labre/affine-inline-preset@4.4.0
  - @labre/affine-rich-text@4.4.0
  - @labre/affine-widget-slash-menu@4.4.0
  - @labre/affine-gfx-turbo-renderer@4.4.0
  - @labre/affine-inline-comment@4.4.0
  - @labre/affine-model@4.4.0
  - @labre/affine-ext-loader@4.4.0
  - @labre/global@4.4.0

## 4.3.0

### Patch Changes

- Updated dependencies [bba6fbd]
  - @labre/affine-components@4.3.0
  - @labre/affine-inline-latex@4.3.0
  - @labre/affine-inline-link@4.3.0
  - @labre/affine-inline-preset@4.3.0
  - @labre/affine-rich-text@4.3.0
  - @labre/affine-widget-slash-menu@4.3.0
  - @labre/affine-inline-comment@4.3.0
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
  - @labre/std@4.2.0
  - @labre/affine-shared@4.2.0
  - @labre/affine-components@4.2.0
  - @labre/affine-gfx-turbo-renderer@4.2.0
  - @labre/affine-inline-comment@4.2.0
  - @labre/affine-inline-latex@4.2.0
  - @labre/affine-inline-link@4.2.0
  - @labre/affine-inline-preset@4.2.0
  - @labre/affine-model@4.2.0
  - @labre/affine-rich-text@4.2.0
  - @labre/affine-widget-slash-menu@4.2.0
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

- 1d9baf6: `BlockStdScope.getView(flavour)` now answers `null` for a flavour with no registered view, as its `BlockViewType | null` type always said; it answered `undefined` (#682). The same holds for the other public reads typed `| null` that passed the optional service lookup through: `CodeBlockComponent.notificationService`, `EmbedIframeBlockComponent.notificationService`, `DefaultTool.interactivity`, `DataSourceBase.serviceGet` and `SingleViewBase.serviceGet` (which delegates to it), `ViewportLayoutPainter.getPainter`, `CitationService.docModeService` and `.telemetryService`, `ToolbarContext.telemetryProvider`. Code written against the declared types (a truthiness test, `?.`, `??`, `!= null`, `=== null`, `!== null`) is unaffected or now correct; a comparison with `=== undefined`, which the types never allowed for, no longer matches. `std.getOptional(...)` itself is unchanged.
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
  - @labre/affine-gfx-turbo-renderer@4.1.0
  - @labre/affine-inline-latex@4.1.0
  - @labre/affine-inline-link@4.1.0
  - @labre/affine-inline-preset@4.1.0
  - @labre/affine-rich-text@4.1.0
  - @labre/affine-widget-slash-menu@4.1.0
  - @labre/affine-inline-comment@4.1.0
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
  - @labre/affine-components@4.0.0
  - @labre/affine-ext-loader@4.0.0
  - @labre/affine-gfx-turbo-renderer@4.0.0
  - @labre/affine-inline-comment@4.0.0
  - @labre/affine-inline-latex@4.0.0
  - @labre/affine-inline-link@4.0.0
  - @labre/affine-inline-preset@4.0.0
  - @labre/affine-model@4.0.0
  - @labre/affine-rich-text@4.0.0
  - @labre/affine-widget-slash-menu@4.0.0
  - @labre/std@4.0.0
  - @labre/global@4.0.0

## 3.5.0

### Minor Changes

- 3fd7f03: New entry `@labre/affine/canvas-viewer` (ADR 0050, ADR 0051): `mountCanvasViewer(host, state, options)` shows a stored canvas, read-only, on a host's public page. It is the edgeless editor itself on a read-only store, built from the view registry plus the host's own providers (`viewExtensions`: each framework bundle's view extensions, which the published core leaves to the bundles) minus the tooling listed in `READ_ONLY_EXCLUDED_VIEW_EXTENSIONS` and `READ_ONLY_EXCLUDED_EXTENSIONS` (exported from `@labre/affine/extensions/view` with `getReadOnlyViewProviders`); a guard spec proves no excluded entry paints content. The editor pans and zooms as it does for a read-only document. A page link goes to `onOpenDoc(docId)`, an external one to `onLinkClick(url)` after `isSafeLinkUrl`, with the main or the middle button (without `onLinkClick`, a click navigates the page and a middle click opens a new tab, `noopener`; a frozen view follows no link with either); `getBlob` feeds images; `docTitles` names the other pages. `focus: { kind: 'frame' | 'group', id }` shows one element the way a surface reference shows it in a page, frozen by default (`interactive`) with `onExpand` on a click or Enter. It returns `{ zoomIn, zoomOut, fit, dispose }` and imports the whole view graph (3.65 MB gzipped): load it with a dynamic `import()`.

  It holds under a strict Content-Security-Policy (no `'unsafe-inline'` style, no `'wasm-unsafe-eval'`): new `adoptShadowlessStyles()` (`@labre/std`) moves light-DOM styles to adopted style sheets, new `adoptEmotionStyles()` (`@labre/affine-shared/styles`) does the same for the library's own emotion instance (key `labre`, so its classes read `labre-…`; the table and database blocks now use it, and a host's `@emotion/css` is never touched, its rules still inserted as before), new `CodeBlockConfig.engine: 'oniguruma' | 'javascript'` (default `oniguruma`) highlights code without WebAssembly, and the paragraph block's in-template `<style>` moved to its static styles. The editor keeps `<style>` elements unless a host calls the two functions, which importing `@labre/affine/canvas-viewer` does for the whole page: load the viewer on a page without the editor.

  A frozen frame shows its title badge above it, as the editor draws it: its `aspect-ratio` includes the badge's strip. `CommunityCanvasTextFonts` is also exported from `@labre/affine/canvas-viewer`; the viewer loads no face itself and paints the canvas again whenever the page's own faces finish loading (`document.fonts` `loadingdone`). A frozen view's button is named `com.labre.canvas-viewer.open-titled` ("Open canvas: {{title}}"), or `com.labre.canvas-viewer.open` ("Open canvas") for an element with no title. A page `docTitles` leaves out (unshared, private or deleted: the viewer cannot tell) is named "Access denied" (`com.labre.canvas-viewer.access-denied`, `com.labre.canvas-viewer.access-denied.description`) in references and linked or synced doc cards, shows no synced content, and opens nothing: `onOpenDoc` only receives pages of `docTitles`, still as untrusted input. Links and embeds render as their author placed them; a host gives the viewer its link preview service and image proxy in a provider of `viewExtensions`, or the public defaults apply as in the editor. A key stopped inside the viewer no longer leaves its pointer and wheel paused. The two-finger pinch of the edgeless editor, which the viewer runs, ignores a step whose fingers started on the same point instead of zooming to infinity. Under `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'` the viewer still raises one `style-src-attr` report per icon (the `style` string `@blocksuite/icons` binds, whose declarations the viewer's sheet carries) and one `img-src` report (a `data:` drag image preloaded at import), neither visible (`docs/integrate/09-static-html.md`).

### Patch Changes

- d19e52a: The Wrap and Line number switches of the code block's "more" menu flip their setting once, whether the user clicks the switch or the row, and the switch always shows the stored value (#660, upstream toeverything/AFFiNE#15782). `<toggle-switch>` now keeps its click to itself (a row holding one no longer receives it), reads the new value from its checkbox and binds it as a property; a host that relied on a switch's click reaching an enclosing element must listen to `onChange` instead.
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
  - @labre/affine-gfx-turbo-renderer@3.5.0
  - @labre/affine-inline-comment@3.5.0
  - @labre/affine-inline-latex@3.5.0
  - @labre/affine-inline-link@3.5.0
  - @labre/affine-inline-preset@3.5.0
  - @labre/affine-model@3.5.0
  - @labre/affine-rich-text@3.5.0
  - @labre/affine-widget-slash-menu@3.5.0
  - @labre/affine-ext-loader@3.5.0
  - @labre/global@3.5.0
  - @labre/store@3.5.0

## 3.4.0

### Patch Changes

- Updated dependencies [f0ccba0]
  - @labre/affine-components@3.4.0
  - @labre/affine-inline-latex@3.4.0
  - @labre/affine-inline-link@3.4.0
  - @labre/affine-inline-preset@3.4.0
  - @labre/affine-rich-text@3.4.0
  - @labre/affine-widget-slash-menu@3.4.0
  - @labre/affine-inline-comment@3.4.0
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
  - @labre/affine-components@3.3.0
  - @labre/affine-gfx-turbo-renderer@3.3.0
  - @labre/affine-inline-comment@3.3.0
  - @labre/affine-inline-latex@3.3.0
  - @labre/affine-inline-link@3.3.0
  - @labre/affine-inline-preset@3.3.0
  - @labre/affine-model@3.3.0
  - @labre/affine-rich-text@3.3.0
  - @labre/affine-widget-slash-menu@3.3.0
  - @labre/affine-ext-loader@3.3.0
  - @labre/global@3.3.0
  - @labre/store@3.3.0

## 3.2.0

### Patch Changes

- @labre/affine-components@3.2.0
- @labre/affine-ext-loader@3.2.0
- @labre/affine-gfx-turbo-renderer@3.2.0
- @labre/affine-inline-comment@3.2.0
- @labre/affine-inline-latex@3.2.0
- @labre/affine-inline-link@3.2.0
- @labre/affine-inline-preset@3.2.0
- @labre/affine-model@3.2.0
- @labre/affine-rich-text@3.2.0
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
  - @labre/affine-inline-comment@3.1.0
  - @labre/affine-inline-latex@3.1.0
  - @labre/affine-inline-link@3.1.0
  - @labre/affine-inline-preset@3.1.0
  - @labre/affine-rich-text@3.1.0
  - @labre/affine-widget-slash-menu@3.1.0
  - @labre/affine-ext-loader@3.1.0
  - @labre/affine-gfx-turbo-renderer@3.1.0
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
  - @labre/affine-inline-comment@3.0.0
  - @labre/affine-inline-latex@3.0.0
  - @labre/affine-inline-link@3.0.0
  - @labre/affine-rich-text@3.0.0
  - @labre/affine-widget-slash-menu@3.0.0
  - @labre/affine-ext-loader@3.0.0
  - @labre/affine-gfx-turbo-renderer@3.0.0
  - @labre/affine-model@3.0.0
  - @labre/std@3.0.0
  - @labre/store@3.0.0

## 2.5.0

### Patch Changes

- @labre/affine-components@2.5.0
- @labre/affine-ext-loader@2.5.0
- @labre/affine-gfx-turbo-renderer@2.5.0
- @labre/affine-inline-comment@2.5.0
- @labre/affine-inline-latex@2.5.0
- @labre/affine-inline-link@2.5.0
- @labre/affine-inline-preset@2.5.0
- @labre/affine-model@2.5.0
- @labre/affine-rich-text@2.5.0
- @labre/affine-shared@2.5.0
- @labre/affine-widget-slash-menu@2.5.0
- @labre/global@2.5.0
- @labre/std@2.5.0
- @labre/store@2.5.0

## 2.4.1

### Patch Changes

- @labre/affine-components@2.4.1
- @labre/affine-ext-loader@2.4.1
- @labre/affine-gfx-turbo-renderer@2.4.1
- @labre/affine-inline-comment@2.4.1
- @labre/affine-inline-latex@2.4.1
- @labre/affine-inline-link@2.4.1
- @labre/affine-inline-preset@2.4.1
- @labre/affine-model@2.4.1
- @labre/affine-rich-text@2.4.1
- @labre/affine-shared@2.4.1
- @labre/affine-widget-slash-menu@2.4.1
- @labre/global@2.4.1
- @labre/std@2.4.1
- @labre/store@2.4.1

## 2.4.0

### Patch Changes

- @labre/affine-components@2.4.0
- @labre/affine-ext-loader@2.4.0
- @labre/affine-gfx-turbo-renderer@2.4.0
- @labre/affine-inline-comment@2.4.0
- @labre/affine-inline-latex@2.4.0
- @labre/affine-inline-link@2.4.0
- @labre/affine-inline-preset@2.4.0
- @labre/affine-model@2.4.0
- @labre/affine-rich-text@2.4.0
- @labre/affine-shared@2.4.0
- @labre/affine-widget-slash-menu@2.4.0
- @labre/global@2.4.0
- @labre/std@2.4.0
- @labre/store@2.4.0

## 2.3.3

### Patch Changes

- @labre/affine-components@2.3.3
- @labre/affine-ext-loader@2.3.3
- @labre/affine-gfx-turbo-renderer@2.3.3
- @labre/affine-inline-comment@2.3.3
- @labre/affine-inline-latex@2.3.3
- @labre/affine-inline-link@2.3.3
- @labre/affine-inline-preset@2.3.3
- @labre/affine-model@2.3.3
- @labre/affine-rich-text@2.3.3
- @labre/affine-shared@2.3.3
- @labre/affine-widget-slash-menu@2.3.3
- @labre/global@2.3.3
- @labre/std@2.3.3
- @labre/store@2.3.3

## 2.3.2

### Patch Changes

- @labre/affine-components@2.3.2
- @labre/affine-ext-loader@2.3.2
- @labre/affine-gfx-turbo-renderer@2.3.2
- @labre/affine-inline-comment@2.3.2
- @labre/affine-inline-latex@2.3.2
- @labre/affine-inline-link@2.3.2
- @labre/affine-inline-preset@2.3.2
- @labre/affine-model@2.3.2
- @labre/affine-rich-text@2.3.2
- @labre/affine-shared@2.3.2
- @labre/affine-widget-slash-menu@2.3.2
- @labre/global@2.3.2
- @labre/std@2.3.2
- @labre/store@2.3.2

## 2.3.1

### Patch Changes

- @labre/affine-components@2.3.1
- @labre/affine-ext-loader@2.3.1
- @labre/affine-gfx-turbo-renderer@2.3.1
- @labre/affine-inline-comment@2.3.1
- @labre/affine-inline-latex@2.3.1
- @labre/affine-inline-link@2.3.1
- @labre/affine-inline-preset@2.3.1
- @labre/affine-model@2.3.1
- @labre/affine-rich-text@2.3.1
- @labre/affine-shared@2.3.1
- @labre/affine-widget-slash-menu@2.3.1
- @labre/global@2.3.1
- @labre/std@2.3.1
- @labre/store@2.3.1

## 2.3.0

### Patch Changes

- @labre/affine-components@2.3.0
- @labre/affine-ext-loader@2.3.0
- @labre/affine-gfx-turbo-renderer@2.3.0
- @labre/affine-inline-comment@2.3.0
- @labre/affine-inline-latex@2.3.0
- @labre/affine-inline-link@2.3.0
- @labre/affine-inline-preset@2.3.0
- @labre/affine-model@2.3.0
- @labre/affine-rich-text@2.3.0
- @labre/affine-shared@2.3.0
- @labre/affine-widget-slash-menu@2.3.0
- @labre/global@2.3.0
- @labre/std@2.3.0
- @labre/store@2.3.0

## 2.2.1

### Patch Changes

- @labre/affine-components@2.2.1
- @labre/affine-ext-loader@2.2.1
- @labre/affine-gfx-turbo-renderer@2.2.1
- @labre/affine-inline-comment@2.2.1
- @labre/affine-inline-latex@2.2.1
- @labre/affine-inline-link@2.2.1
- @labre/affine-inline-preset@2.2.1
- @labre/affine-model@2.2.1
- @labre/affine-rich-text@2.2.1
- @labre/affine-shared@2.2.1
- @labre/affine-widget-slash-menu@2.2.1
- @labre/global@2.2.1
- @labre/std@2.2.1
- @labre/store@2.2.1

## 2.2.0

### Patch Changes

- @labre/affine-components@2.2.0
- @labre/affine-ext-loader@2.2.0
- @labre/affine-gfx-turbo-renderer@2.2.0
- @labre/affine-inline-comment@2.2.0
- @labre/affine-inline-latex@2.2.0
- @labre/affine-inline-link@2.2.0
- @labre/affine-inline-preset@2.2.0
- @labre/affine-model@2.2.0
- @labre/affine-rich-text@2.2.0
- @labre/affine-shared@2.2.0
- @labre/affine-widget-slash-menu@2.2.0
- @labre/global@2.2.0
- @labre/std@2.2.0
- @labre/store@2.2.0

## 2.1.3

### Patch Changes

- @labre/affine-components@2.1.3
- @labre/affine-ext-loader@2.1.3
- @labre/affine-gfx-turbo-renderer@2.1.3
- @labre/affine-inline-comment@2.1.3
- @labre/affine-inline-latex@2.1.3
- @labre/affine-inline-link@2.1.3
- @labre/affine-inline-preset@2.1.3
- @labre/affine-model@2.1.3
- @labre/affine-rich-text@2.1.3
- @labre/affine-shared@2.1.3
- @labre/affine-widget-slash-menu@2.1.3
- @labre/global@2.1.3
- @labre/std@2.1.3
- @labre/store@2.1.3

## 2.1.2

### Patch Changes

- @labre/affine-components@2.1.2
- @labre/affine-ext-loader@2.1.2
- @labre/affine-gfx-turbo-renderer@2.1.2
- @labre/affine-inline-comment@2.1.2
- @labre/affine-inline-latex@2.1.2
- @labre/affine-inline-link@2.1.2
- @labre/affine-inline-preset@2.1.2
- @labre/affine-model@2.1.2
- @labre/affine-rich-text@2.1.2
- @labre/affine-shared@2.1.2
- @labre/affine-widget-slash-menu@2.1.2
- @labre/global@2.1.2
- @labre/std@2.1.2
- @labre/store@2.1.2

## 2.1.1

### Patch Changes

- @labre/affine-components@2.1.1
- @labre/affine-ext-loader@2.1.1
- @labre/affine-gfx-turbo-renderer@2.1.1
- @labre/affine-inline-comment@2.1.1
- @labre/affine-inline-latex@2.1.1
- @labre/affine-inline-link@2.1.1
- @labre/affine-inline-preset@2.1.1
- @labre/affine-model@2.1.1
- @labre/affine-rich-text@2.1.1
- @labre/affine-shared@2.1.1
- @labre/affine-widget-slash-menu@2.1.1
- @labre/global@2.1.1
- @labre/std@2.1.1
- @labre/store@2.1.1

## 2.1.0

### Patch Changes

- @labre/affine-components@2.1.0
- @labre/affine-ext-loader@2.1.0
- @labre/affine-gfx-turbo-renderer@2.1.0
- @labre/affine-inline-comment@2.1.0
- @labre/affine-inline-latex@2.1.0
- @labre/affine-inline-link@2.1.0
- @labre/affine-inline-preset@2.1.0
- @labre/affine-model@2.1.0
- @labre/affine-rich-text@2.1.0
- @labre/affine-shared@2.1.0
- @labre/affine-widget-slash-menu@2.1.0
- @labre/global@2.1.0
- @labre/std@2.1.0
- @labre/store@2.1.0

## 2.0.1

### Patch Changes

- @labre/affine-components@2.0.1
- @labre/affine-ext-loader@2.0.1
- @labre/affine-gfx-turbo-renderer@2.0.1
- @labre/affine-inline-comment@2.0.1
- @labre/affine-inline-latex@2.0.1
- @labre/affine-inline-link@2.0.1
- @labre/affine-inline-preset@2.0.1
- @labre/affine-model@2.0.1
- @labre/affine-rich-text@2.0.1
- @labre/affine-shared@2.0.1
- @labre/affine-widget-slash-menu@2.0.1
- @labre/global@2.0.1
- @labre/std@2.0.1
- @labre/store@2.0.1

## 2.0.0

### Patch Changes

- @labre/affine-components@2.0.0
- @labre/affine-ext-loader@2.0.0
- @labre/affine-gfx-turbo-renderer@2.0.0
- @labre/affine-inline-comment@2.0.0
- @labre/affine-inline-latex@2.0.0
- @labre/affine-inline-link@2.0.0
- @labre/affine-inline-preset@2.0.0
- @labre/affine-model@2.0.0
- @labre/affine-rich-text@2.0.0
- @labre/affine-shared@2.0.0
- @labre/affine-widget-slash-menu@2.0.0
- @labre/global@2.0.0
- @labre/std@2.0.0
- @labre/store@2.0.0

## 1.1.0

### Patch Changes

- @labre/affine-components@1.1.0
- @labre/affine-ext-loader@1.1.0
- @labre/affine-gfx-turbo-renderer@1.1.0
- @labre/affine-inline-comment@1.1.0
- @labre/affine-inline-latex@1.1.0
- @labre/affine-inline-link@1.1.0
- @labre/affine-inline-preset@1.1.0
- @labre/affine-model@1.1.0
- @labre/affine-rich-text@1.1.0
- @labre/affine-shared@1.1.0
- @labre/affine-widget-slash-menu@1.1.0
- @labre/global@1.1.0
- @labre/std@1.1.0
- @labre/store@1.1.0

## 1.0.0

### Patch Changes

- @labre/affine-components@1.0.0
- @labre/affine-ext-loader@1.0.0
- @labre/affine-gfx-turbo-renderer@1.0.0
- @labre/affine-inline-comment@1.0.0
- @labre/affine-inline-latex@1.0.0
- @labre/affine-inline-link@1.0.0
- @labre/affine-inline-preset@1.0.0
- @labre/affine-model@1.0.0
- @labre/affine-rich-text@1.0.0
- @labre/affine-shared@1.0.0
- @labre/affine-widget-slash-menu@1.0.0
- @labre/global@1.0.0
- @labre/std@1.0.0
- @labre/store@1.0.0

## 0.61.0

### Patch Changes

- @labre/affine-components@0.61.0
- @labre/affine-ext-loader@0.61.0
- @labre/affine-gfx-turbo-renderer@0.61.0
- @labre/affine-inline-comment@0.61.0
- @labre/affine-inline-latex@0.61.0
- @labre/affine-inline-link@0.61.0
- @labre/affine-inline-preset@0.61.0
- @labre/affine-model@0.61.0
- @labre/affine-rich-text@0.61.0
- @labre/affine-shared@0.61.0
- @labre/affine-widget-slash-menu@0.61.0
- @labre/global@0.61.0
- @labre/std@0.61.0
- @labre/store@0.61.0

## 0.60.0

### Patch Changes

- @labre/affine-components@0.60.0
- @labre/affine-ext-loader@0.60.0
- @labre/affine-gfx-turbo-renderer@0.60.0
- @labre/affine-inline-comment@0.60.0
- @labre/affine-inline-latex@0.60.0
- @labre/affine-inline-link@0.60.0
- @labre/affine-inline-preset@0.60.0
- @labre/affine-model@0.60.0
- @labre/affine-rich-text@0.60.0
- @labre/affine-shared@0.60.0
- @labre/affine-widget-slash-menu@0.60.0
- @labre/global@0.60.0
- @labre/std@0.60.0
- @labre/store@0.60.0

## 0.59.0

### Patch Changes

- @labre/affine-components@0.59.0
- @labre/affine-ext-loader@0.59.0
- @labre/affine-gfx-turbo-renderer@0.59.0
- @labre/affine-inline-comment@0.59.0
- @labre/affine-inline-latex@0.59.0
- @labre/affine-inline-link@0.59.0
- @labre/affine-inline-preset@0.59.0
- @labre/affine-model@0.59.0
- @labre/affine-rich-text@0.59.0
- @labre/affine-shared@0.59.0
- @labre/affine-widget-slash-menu@0.59.0
- @labre/global@0.59.0
- @labre/std@0.59.0
- @labre/store@0.59.0

## 0.58.0

### Patch Changes

- @labre/affine-components@0.57.0
- @labre/affine-ext-loader@0.57.0
- @labre/affine-gfx-turbo-renderer@0.57.0
- @labre/affine-inline-comment@0.57.0
- @labre/affine-inline-latex@0.57.0
- @labre/affine-inline-link@0.57.0
- @labre/affine-inline-preset@0.57.0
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
  - @labre/affine-ext-loader@0.56.0
  - @labre/affine-gfx-turbo-renderer@0.56.0
  - @labre/affine-inline-comment@0.56.0
  - @labre/affine-inline-latex@0.56.0
  - @labre/affine-inline-link@0.56.0
  - @labre/affine-inline-preset@0.56.0
  - @labre/affine-model@0.56.0
  - @labre/affine-rich-text@0.56.0
  - @labre/affine-shared@0.56.0
  - @labre/affine-widget-slash-menu@0.56.0
  - @labre/std@0.56.0
  - @labre/global@0.56.0

## 0.55.0

### Patch Changes

- @labre/affine-components@0.55.0
- @labre/affine-ext-loader@0.55.0
- @labre/affine-gfx-turbo-renderer@0.55.0
- @labre/affine-inline-comment@0.55.0
- @labre/affine-inline-latex@0.55.0
- @labre/affine-inline-link@0.55.0
- @labre/affine-inline-preset@0.55.0
- @labre/affine-model@0.55.0
- @labre/affine-rich-text@0.55.0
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
- Updated dependencies [5d40ad2]
  - @labre/affine-shared@0.54.0
  - @labre/affine-components@0.54.0
  - @labre/affine-inline-link@0.54.0
  - @labre/affine-inline-comment@0.54.0
  - @labre/affine-inline-latex@0.54.0
  - @labre/affine-inline-preset@0.54.0
  - @labre/affine-rich-text@0.54.0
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
  - @labre/affine-components@0.53.0
  - @labre/affine-inline-comment@0.53.0
  - @labre/affine-inline-latex@0.53.0
  - @labre/affine-inline-link@0.53.0
  - @labre/affine-inline-preset@0.53.0
  - @labre/affine-rich-text@0.53.0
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
  - @labre/affine-components@0.52.0
  - @labre/affine-inline-comment@0.52.0
  - @labre/affine-inline-latex@0.52.0
  - @labre/affine-inline-link@0.52.0
  - @labre/affine-inline-preset@0.52.0
  - @labre/affine-rich-text@0.52.0
  - @labre/affine-widget-slash-menu@0.52.0
  - @labre/affine-ext-loader@0.52.0
  - @labre/affine-gfx-turbo-renderer@0.52.0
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
  - @labre/affine-shared@0.51.0
  - @labre/affine-model@0.51.0
  - @labre/affine-inline-link@0.51.0
  - @labre/affine-components@0.51.0
  - @labre/affine-inline-comment@0.51.0
  - @labre/affine-inline-latex@0.51.0
  - @labre/affine-inline-preset@0.51.0
  - @labre/affine-rich-text@0.51.0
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
  - @labre/affine-inline-latex@0.50.0
  - @labre/affine-inline-link@0.50.0
  - @labre/affine-inline-preset@0.50.0
  - @labre/affine-rich-text@0.50.0
  - @labre/affine-widget-slash-menu@0.50.0
  - @labre/affine-inline-comment@0.50.0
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
  - @labre/affine-inline-latex@0.49.0
  - @labre/affine-inline-link@0.49.0
  - @labre/affine-inline-preset@0.49.0
  - @labre/affine-rich-text@0.49.0
  - @labre/affine-widget-slash-menu@0.49.0
  - @labre/affine-inline-comment@0.49.0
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
  - @labre/affine-components@0.48.0
  - @labre/affine-inline-comment@0.48.0
  - @labre/affine-inline-latex@0.48.0
  - @labre/affine-inline-link@0.48.0
  - @labre/affine-inline-preset@0.48.0
  - @labre/affine-rich-text@0.48.0
  - @labre/affine-widget-slash-menu@0.48.0
  - @labre/affine-ext-loader@0.48.0
  - @labre/affine-gfx-turbo-renderer@0.48.0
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
  - @labre/affine-inline-latex@0.47.1
  - @labre/affine-inline-link@0.47.1
  - @labre/affine-inline-preset@0.47.1
  - @labre/affine-rich-text@0.47.1
  - @labre/affine-inline-comment@0.47.1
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
  - @labre/affine-components@0.47.0
  - @labre/affine-inline-comment@0.47.0
  - @labre/affine-inline-latex@0.47.0
  - @labre/affine-inline-link@0.47.0
  - @labre/affine-inline-preset@0.47.0
  - @labre/affine-rich-text@0.47.0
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
  - @labre/affine-inline-link@0.46.2
  - @labre/affine-components@0.46.2
  - @labre/affine-inline-comment@0.46.2
  - @labre/affine-inline-latex@0.46.2
  - @labre/affine-inline-preset@0.46.2
  - @labre/affine-rich-text@0.46.2
  - @labre/affine-widget-slash-menu@0.46.2
  - @labre/affine-ext-loader@0.46.2
  - @labre/affine-gfx-turbo-renderer@0.46.2
  - @labre/affine-model@0.46.2
  - @labre/global@0.46.2
  - @labre/std@0.46.2
  - @labre/store@0.46.2

## 0.46.1

### Patch Changes

- 863b8a1: The code block's "Plain Text" language entry is also found by typing
  "plaintext" or "txt", the two spellings markdown writers reach for. Lists of
  recently-used languages saved before this change pick the new aliases up on
  the next open; nothing stored in the document changes.
  - @labre/affine-components@0.46.1
  - @labre/affine-ext-loader@0.46.1
  - @labre/affine-gfx-turbo-renderer@0.46.1
  - @labre/affine-inline-comment@0.46.1
  - @labre/affine-inline-latex@0.46.1
  - @labre/affine-inline-link@0.46.1
  - @labre/affine-inline-preset@0.46.1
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
  - @labre/affine-inline-comment@0.46.0
  - @labre/affine-inline-latex@0.46.0
  - @labre/affine-inline-link@0.46.0
  - @labre/affine-inline-preset@0.46.0
  - @labre/affine-rich-text@0.46.0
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
  - @labre/affine-components@0.45.1
  - @labre/affine-inline-comment@0.45.1
  - @labre/affine-inline-latex@0.45.1
  - @labre/affine-inline-link@0.45.1
  - @labre/affine-inline-preset@0.45.1
  - @labre/affine-rich-text@0.45.1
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
  - @labre/affine-shared@0.45.0
  - @labre/affine-components@0.45.0
  - @labre/std@0.45.0
  - @labre/affine-inline-comment@0.45.0
  - @labre/affine-inline-latex@0.45.0
  - @labre/affine-inline-link@0.45.0
  - @labre/affine-inline-preset@0.45.0
  - @labre/affine-rich-text@0.45.0
  - @labre/affine-widget-slash-menu@0.45.0
  - @labre/affine-gfx-turbo-renderer@0.45.0
  - @labre/affine-model@0.45.0
  - @labre/affine-ext-loader@0.45.0
  - @labre/global@0.45.0
  - @labre/store@0.45.0

## 0.44.0

### Minor Changes

- 227d893: The code block's language picker now starts with a "Plain Text" entry that
  clears the block's language (no highlighting), shows the active mark when the
  block has none, joins the recently-used order like any other language, and is
  found by typing "plain", "text", "none" or its label. It reuses the existing
  `com.labre.code.language.plain-text` key; no stored format changes.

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
  - @labre/affine-inline-comment@0.44.0
  - @labre/affine-inline-latex@0.44.0
  - @labre/affine-inline-link@0.44.0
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
  - @labre/affine-components@0.43.1
  - @labre/affine-inline-comment@0.43.1
  - @labre/affine-inline-latex@0.43.1
  - @labre/affine-inline-link@0.43.1
  - @labre/affine-inline-preset@0.43.1
  - @labre/affine-rich-text@0.43.1
  - @labre/affine-widget-slash-menu@0.43.1
  - @labre/affine-ext-loader@0.43.1
  - @labre/affine-gfx-turbo-renderer@0.43.1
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
  - @labre/affine-inline-comment@0.43.0
  - @labre/affine-inline-latex@0.43.0
  - @labre/affine-inline-link@0.43.0
  - @labre/affine-inline-preset@0.43.0
  - @labre/affine-rich-text@0.43.0
  - @labre/affine-ext-loader@0.43.0
  - @labre/affine-gfx-turbo-renderer@0.43.0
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
  - @labre/affine-gfx-turbo-renderer@0.42.0
  - @labre/affine-inline-comment@0.42.0
  - @labre/affine-inline-latex@0.42.0
  - @labre/affine-inline-link@0.42.0
  - @labre/affine-rich-text@0.42.0
  - @labre/affine-widget-slash-menu@0.42.0
  - @labre/affine-ext-loader@0.42.0

## 0.41.0

### Minor Changes

- 924f7d6: feat(blocks): the text blocks' and the slash menu's AFFiNE chrome resolves through the translation seam instead of raw English literals. The note block's edgeless surface — the style panel (fill color / shadow / border / corner-radius section titles, the custom-color tab, the "Note Style" button), the shadow/border/display-mode dropdowns, the surface toolbar's slicer/size/display-in-page buttons and their four notifications ("Note displayed in Page Mode", "Content removed/added…", "View in Toc") — now carries `translateKey`/`labelWording`/`tooltipWording` pairs everywhere `std` reaches or the toolbar's own static-config seam applies. The note's slash-menu tooltip captions, its conversion/format item names (`nameWording`, reusing the shared block-type words below), and the "Other Headings" submenu follow the same pattern; the move-up/move-down hotkey config's internal label now reads the shared wording's own fallback instead of restating it, so it can never drift from what the slash menu's own "Actions" group says. The paragraph block's placeholders (the empty-paragraph "Type '/' for commands" and the six heading-level placeholders) resolve through a lookup table a host's custom `getPlaceholder` is free to ignore. `gfx/note`'s "add note" senior tool, its quick-tool row (Image/File/Link, and every block kind offered), and its own shadow/display-mode panels are keyed too — distinct from `blocks/note`'s wording where the two surfaces say different words (e.g. "In Both" vs "Both"), including the pre-existing "Floation shadow" typo, kept letter-for-letter apart from `blocks/note`'s "Floating shadow". The code block's toolbar (copy/caption/comment/duplicate/delete/more, wrap/line-number toggles, the language search placeholder, the "Plain Text" fallback and the copy-failure toast) and the latex block's two slash-menu items (name/description/tooltip intro) and its empty/error placeholders are keyed; language names themselves stay English (proper names). The callout block's single slash-menu item is keyed. Block-type words used in more than one of these packages (Text, Heading 1-6, Code Block, Quote, Divider, Bulleted/Numbered/To-do List) and the note shadow options shared between `blocks/note` and `gfx/note` now live once in `@labre/affine-shared`'s `chrome.ts`. With no catalogue registered every surface reads exactly as it did before this change, letter for letter.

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
  - @labre/affine-shared@0.41.0
  - @labre/affine-widget-slash-menu@0.41.0
  - @labre/std@0.41.0
  - @labre/affine-components@0.41.0
  - @labre/affine-rich-text@0.41.0
  - @labre/affine-inline-latex@0.41.0
  - @labre/affine-inline-link@0.41.0
  - @labre/affine-inline-preset@0.41.0
  - @labre/affine-inline-comment@0.41.0
  - @labre/affine-gfx-turbo-renderer@0.41.0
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
  - @labre/affine-inline-comment@0.40.0
  - @labre/affine-inline-latex@0.40.0
  - @labre/affine-inline-link@0.40.0
  - @labre/affine-rich-text@0.40.0
  - @labre/affine-widget-slash-menu@0.40.0
  - @labre/affine-ext-loader@0.40.0
  - @labre/affine-gfx-turbo-renderer@0.40.0
  - @labre/affine-model@0.40.0
  - @labre/global@0.40.0
  - @labre/std@0.40.0
  - @labre/store@0.40.0

## 0.39.3

### Patch Changes

- Updated dependencies [070e1ec]
  - @labre/affine-components@0.39.3
  - @labre/affine-inline-latex@0.39.3
  - @labre/affine-inline-link@0.39.3
  - @labre/affine-inline-preset@0.39.3
  - @labre/affine-rich-text@0.39.3
  - @labre/affine-widget-slash-menu@0.39.3
  - @labre/affine-inline-comment@0.39.3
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
  - @labre/affine-components@0.39.2
  - @labre/affine-inline-comment@0.39.2
  - @labre/affine-inline-latex@0.39.2
  - @labre/affine-inline-link@0.39.2
  - @labre/affine-inline-preset@0.39.2
  - @labre/affine-rich-text@0.39.2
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
  - @labre/affine-components@0.39.1
  - @labre/affine-inline-comment@0.39.1
  - @labre/affine-inline-latex@0.39.1
  - @labre/affine-inline-link@0.39.1
  - @labre/affine-inline-preset@0.39.1
  - @labre/affine-rich-text@0.39.1
  - @labre/affine-shared@0.39.1
  - @labre/affine-widget-slash-menu@0.39.1
  - @labre/affine-ext-loader@0.39.1
  - @labre/affine-gfx-turbo-renderer@0.39.1
  - @labre/global@0.39.1
  - @labre/std@0.39.1
  - @labre/store@0.39.1

## 0.39.0

### Patch Changes

- @labre/affine-components@0.39.0
- @labre/affine-ext-loader@0.39.0
- @labre/affine-gfx-turbo-renderer@0.39.0
- @labre/affine-inline-comment@0.39.0
- @labre/affine-inline-latex@0.39.0
- @labre/affine-inline-link@0.39.0
- @labre/affine-inline-preset@0.39.0
- @labre/affine-model@0.39.0
- @labre/affine-rich-text@0.39.0
- @labre/affine-shared@0.39.0
- @labre/affine-widget-slash-menu@0.39.0
- @labre/global@0.39.0
- @labre/std@0.39.0
- @labre/store@0.39.0

## 0.38.2

### Patch Changes

- Updated dependencies [0ffa45b]
  - @labre/std@0.38.2
  - @labre/affine-components@0.38.2
  - @labre/affine-gfx-turbo-renderer@0.38.2
  - @labre/affine-inline-comment@0.38.2
  - @labre/affine-inline-latex@0.38.2
  - @labre/affine-inline-link@0.38.2
  - @labre/affine-inline-preset@0.38.2
  - @labre/affine-model@0.38.2
  - @labre/affine-rich-text@0.38.2
  - @labre/affine-shared@0.38.2
  - @labre/affine-widget-slash-menu@0.38.2
  - @labre/affine-ext-loader@0.38.2
  - @labre/global@0.38.2
  - @labre/store@0.38.2

## 0.38.1

### Patch Changes

- @labre/affine-components@0.38.1
- @labre/affine-ext-loader@0.38.1
- @labre/affine-gfx-turbo-renderer@0.38.1
- @labre/affine-inline-comment@0.38.1
- @labre/affine-inline-latex@0.38.1
- @labre/affine-inline-link@0.38.1
- @labre/affine-inline-preset@0.38.1
- @labre/affine-model@0.38.1
- @labre/affine-rich-text@0.38.1
- @labre/affine-shared@0.38.1
- @labre/affine-widget-slash-menu@0.38.1
- @labre/global@0.38.1
- @labre/std@0.38.1
- @labre/store@0.38.1

## 0.38.0

### Patch Changes

- Updated dependencies [6a7c31a]
- Updated dependencies [4566e8f]
- Updated dependencies [6aa0081]
  - @labre/affine-model@0.38.0
  - @labre/affine-inline-link@0.38.0
  - @labre/affine-shared@0.38.0
  - @labre/affine-components@0.38.0
  - @labre/affine-inline-comment@0.38.0
  - @labre/affine-inline-latex@0.38.0
  - @labre/affine-inline-preset@0.38.0
  - @labre/affine-rich-text@0.38.0
  - @labre/affine-widget-slash-menu@0.38.0
  - @labre/affine-ext-loader@0.38.0
  - @labre/affine-gfx-turbo-renderer@0.38.0
  - @labre/global@0.38.0
  - @labre/std@0.38.0
  - @labre/store@0.38.0

## 0.37.0

### Patch Changes

- @labre/affine-components@0.37.0
- @labre/affine-ext-loader@0.37.0
- @labre/affine-gfx-turbo-renderer@0.37.0
- @labre/affine-inline-comment@0.37.0
- @labre/affine-inline-latex@0.37.0
- @labre/affine-inline-link@0.37.0
- @labre/affine-inline-preset@0.37.0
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
  - @labre/affine-inline-latex@0.36.0
  - @labre/affine-inline-link@0.36.0
  - @labre/affine-inline-preset@0.36.0
  - @labre/affine-rich-text@0.36.0
  - @labre/affine-widget-slash-menu@0.36.0
  - @labre/affine-inline-comment@0.36.0
  - @labre/affine-gfx-turbo-renderer@0.36.0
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
  - @labre/affine-inline-latex@0.35.0
  - @labre/affine-inline-link@0.35.0
  - @labre/affine-inline-preset@0.35.0
  - @labre/affine-rich-text@0.35.0
  - @labre/affine-widget-slash-menu@0.35.0
  - @labre/affine-inline-comment@0.35.0
  - @labre/affine-gfx-turbo-renderer@0.35.0
  - @labre/affine-ext-loader@0.35.0
  - @labre/global@0.35.0
  - @labre/store@0.35.0

## 0.34.2

### Patch Changes

- @labre/affine-components@0.34.2
- @labre/affine-ext-loader@0.34.2
- @labre/affine-gfx-turbo-renderer@0.34.2
- @labre/affine-inline-comment@0.34.2
- @labre/affine-inline-latex@0.34.2
- @labre/affine-inline-link@0.34.2
- @labre/affine-inline-preset@0.34.2
- @labre/affine-model@0.34.2
- @labre/affine-rich-text@0.34.2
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
  - @labre/affine-components@0.34.1
  - @labre/affine-inline-comment@0.34.1
  - @labre/affine-inline-latex@0.34.1
  - @labre/affine-inline-link@0.34.1
  - @labre/affine-inline-preset@0.34.1
  - @labre/affine-rich-text@0.34.1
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
  - @labre/affine-components@0.34.0
  - @labre/affine-inline-link@0.34.0
  - @labre/affine-widget-slash-menu@0.34.0
  - @labre/affine-gfx-turbo-renderer@0.34.0
  - @labre/affine-inline-comment@0.34.0
  - @labre/affine-inline-latex@0.34.0
  - @labre/affine-inline-preset@0.34.0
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
  - @labre/affine-inline-latex@0.33.0
  - @labre/affine-inline-link@0.33.0
  - @labre/affine-inline-preset@0.33.0
  - @labre/affine-rich-text@0.33.0
  - @labre/affine-widget-slash-menu@0.33.0
  - @labre/affine-inline-comment@0.33.0
  - @labre/affine-gfx-turbo-renderer@0.33.0
  - @labre/affine-ext-loader@0.33.0
  - @labre/global@0.33.0
  - @labre/store@0.33.0

## 0.32.0

### Patch Changes

- d6a0c71: A fresh code line renders before it is coloured

  Syntax colours arrive asynchronously: while shiki re-tokenises the snippet, the
  inline editor is already drawing the line the user just typed. The token table
  still described the previous, shorter text, so the new line pointed past the end
  of it and the render threw — taking the whole code block down mid-typing.

  A line the highlighter has no tokens for is now drawn as plain text, and picks
  up its colours on the next pass.

- a3aa598: A long code snippet can be folded away

  A pasted stack trace or a whole config file took over the page: the code block
  grew to the height of its content and pushed everything after it below the
  fold, and the only way back was to delete lines.

  The code toolbar now carries a collapse toggle. A folded block shows its first
  eight lines and fades out into its own background; the language preview is
  hidden while it is folded, and unfolding brings both back. The fold is written
  onto the block, so it survives a reload and travels with the document — a block
  that was never folded keeps no such state and loads exactly as before.

- 08e9b24: Folding a code block is reported, and menu labels stop being selectable

  The code toolbar reported the language picker and the HTML preview toggle but
  said nothing about the collapse toggle, so how often long snippets are folded
  away was invisible. It now emits `codeBlockToggleCollapse`, carrying which way
  the fold went. As everywhere else on this bus, a host with no telemetry adapter
  is unaffected.

  Dragging across a menu entry in a toolbar used to select its label as text; the
  entries are buttons, so they no longer take a text selection.

- 7a12ce2: Code block line numbers answer to a global preference, not only to each block

  Turning line numbers off was a per-block chore: every new snippet came back
  with them, and there was no way to state the preference once.

  A code block now resolves the question in three steps — the embedder's feature
  flag still overrules everything (mobile keeps line numbers off), then the
  block's own toolbar override, then a global default read from the host's
  `EditorSettingProvider` under the `codeBlockLineNumbers` key. The library reads
  that setting and never writes it: persisting the preference is the host's
  business, the same seam as the telemetry adapter. With no setting service
  injected the default stays "shown", so nothing changes for a standalone editor.

- 9acadeb: The second click on "Cancel line number" lands

  The code block's More menu was drawn once into a floating portal and never
  redrawn, so its entries kept the state they had read at that moment. Clicking
  "Cancel line number" turned line numbers off; clicking it again wrote the same
  value, so the entry looked dead and its label and switch never caught up. Wrap
  had the same fault.

  The menu is now a component of its own that redraws when `wrap` or `lineNumber`
  changes, and both entries read the current state at the moment they are
  clicked. Opening the menu, toggling, and toggling back now works as many times
  as you like without closing it.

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
- Updated dependencies [3b30d8f]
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
- Updated dependencies [5076cb8]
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
- Updated dependencies [5a61fb2]
- Updated dependencies [8f339d1]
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
  - @labre/affine-model@0.32.0
  - @labre/affine-inline-latex@0.32.0
  - @labre/affine-inline-preset@0.32.0
  - @labre/global@0.32.0
  - @labre/affine-widget-slash-menu@0.32.0
  - @labre/affine-inline-link@0.32.0
  - @labre/affine-gfx-turbo-renderer@0.32.0
  - @labre/affine-inline-comment@0.32.0
  - @labre/affine-rich-text@0.32.0
  - @labre/affine-ext-loader@0.32.0

## 0.31.0

### Patch Changes

- Updated dependencies [6a663b6]
  - @labre/store@0.31.0
  - @labre/affine-components@0.31.0
  - @labre/affine-ext-loader@0.31.0
  - @labre/affine-gfx-turbo-renderer@0.31.0
  - @labre/affine-inline-comment@0.31.0
  - @labre/affine-inline-latex@0.31.0
  - @labre/affine-inline-link@0.31.0
  - @labre/affine-inline-preset@0.31.0
  - @labre/affine-model@0.31.0
  - @labre/affine-rich-text@0.31.0
  - @labre/affine-shared@0.31.0
  - @labre/affine-widget-slash-menu@0.31.0
  - @labre/std@0.31.0
  - @labre/global@0.31.0

## 0.30.2

### Patch Changes

- @labre/affine-components@0.30.2
- @labre/affine-ext-loader@0.30.2
- @labre/affine-gfx-turbo-renderer@0.30.2
- @labre/affine-inline-comment@0.30.2
- @labre/affine-inline-latex@0.30.2
- @labre/affine-inline-link@0.30.2
- @labre/affine-inline-preset@0.30.2
- @labre/affine-model@0.30.2
- @labre/affine-rich-text@0.30.2
- @labre/affine-shared@0.30.2
- @labre/affine-widget-slash-menu@0.30.2
- @labre/global@0.30.2
- @labre/std@0.30.2
- @labre/store@0.30.2

## 0.30.1

### Patch Changes

- @labre/affine-components@0.30.1
- @labre/affine-ext-loader@0.30.1
- @labre/affine-gfx-turbo-renderer@0.30.1
- @labre/affine-inline-comment@0.30.1
- @labre/affine-inline-latex@0.30.1
- @labre/affine-inline-link@0.30.1
- @labre/affine-inline-preset@0.30.1
- @labre/affine-model@0.30.1
- @labre/affine-rich-text@0.30.1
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
  - @labre/affine-components@0.30.0
  - @labre/affine-gfx-turbo-renderer@0.30.0
  - @labre/affine-inline-comment@0.30.0
  - @labre/affine-inline-latex@0.30.0
  - @labre/affine-inline-link@0.30.0
  - @labre/affine-inline-preset@0.30.0
  - @labre/affine-rich-text@0.30.0
  - @labre/affine-shared@0.30.0
  - @labre/affine-widget-slash-menu@0.30.0
  - @labre/affine-ext-loader@0.30.0
  - @labre/global@0.30.0
  - @labre/store@0.30.0

## 0.29.1

### Patch Changes

- @labre/affine-components@0.29.1
- @labre/affine-ext-loader@0.29.1
- @labre/affine-gfx-turbo-renderer@0.29.1
- @labre/affine-inline-comment@0.29.1
- @labre/affine-inline-latex@0.29.1
- @labre/affine-inline-link@0.29.1
- @labre/affine-inline-preset@0.29.1
- @labre/affine-model@0.29.1
- @labre/affine-rich-text@0.29.1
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
  - @labre/affine-components@0.29.0
  - @labre/affine-inline-comment@0.29.0
  - @labre/affine-inline-latex@0.29.0
  - @labre/affine-inline-link@0.29.0
  - @labre/affine-inline-preset@0.29.0
  - @labre/affine-rich-text@0.29.0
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
  - @labre/affine-components@0.28.0
  - @labre/affine-gfx-turbo-renderer@0.28.0
  - @labre/affine-inline-comment@0.28.0
  - @labre/affine-inline-latex@0.28.0
  - @labre/affine-inline-link@0.28.0
  - @labre/affine-inline-preset@0.28.0
  - @labre/affine-model@0.28.0
  - @labre/affine-rich-text@0.28.0
  - @labre/affine-shared@0.28.0
  - @labre/affine-widget-slash-menu@0.28.0
  - @labre/affine-ext-loader@0.28.0
  - @labre/global@0.28.0
  - @labre/store@0.28.0

## 0.27.0

### Patch Changes

- Updated dependencies [91f6397]
  - @labre/std@0.27.0
  - @labre/affine-components@0.27.0
  - @labre/affine-gfx-turbo-renderer@0.27.0
  - @labre/affine-inline-comment@0.27.0
  - @labre/affine-inline-latex@0.27.0
  - @labre/affine-inline-link@0.27.0
  - @labre/affine-inline-preset@0.27.0
  - @labre/affine-model@0.27.0
  - @labre/affine-rich-text@0.27.0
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
  - @labre/affine-inline-comment@0.26.0
  - @labre/affine-inline-latex@0.26.0
  - @labre/affine-inline-link@0.26.0
  - @labre/affine-inline-preset@0.26.0
  - @labre/affine-rich-text@0.26.0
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
  - @labre/affine-inline-comment@0.25.0
  - @labre/affine-inline-latex@0.25.0
  - @labre/affine-inline-link@0.25.0
  - @labre/affine-inline-preset@0.25.0
  - @labre/affine-rich-text@0.25.0
  - @labre/affine-shared@0.25.0
  - @labre/affine-widget-slash-menu@0.25.0
  - @labre/affine-ext-loader@0.25.0
  - @labre/affine-gfx-turbo-renderer@0.25.0
  - @labre/global@0.25.0
  - @labre/std@0.25.0
  - @labre/store@0.25.0

## 0.24.0

### Patch Changes

- @labre/affine-components@0.24.0
- @labre/affine-ext-loader@0.24.0
- @labre/affine-gfx-turbo-renderer@0.24.0
- @labre/affine-inline-comment@0.24.0
- @labre/affine-inline-latex@0.24.0
- @labre/affine-inline-link@0.24.0
- @labre/affine-inline-preset@0.24.0
- @labre/affine-model@0.24.0
- @labre/affine-rich-text@0.24.0
- @labre/affine-shared@0.24.0
- @labre/affine-widget-slash-menu@0.24.0
- @labre/global@0.24.0
- @labre/std@0.24.0
- @labre/store@0.24.0

## 0.23.3

### Patch Changes

- Updated dependencies
  - @labre/affine-shared@0.23.3
  - @labre/affine-components@0.23.3
  - @labre/affine-inline-comment@0.23.3
  - @labre/affine-inline-latex@0.23.3
  - @labre/affine-inline-link@0.23.3
  - @labre/affine-inline-preset@0.23.3
  - @labre/affine-rich-text@0.23.3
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
  - @labre/affine-components@0.23.2
  - @labre/affine-inline-comment@0.23.2
  - @labre/affine-inline-latex@0.23.2
  - @labre/affine-inline-link@0.23.2
  - @labre/affine-inline-preset@0.23.2
  - @labre/affine-rich-text@0.23.2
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
  - @labre/affine-components@0.23.1
  - @labre/affine-inline-comment@0.23.1
  - @labre/affine-inline-latex@0.23.1
  - @labre/affine-inline-link@0.23.1
  - @labre/affine-inline-preset@0.23.1
  - @labre/affine-rich-text@0.23.1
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
  - @labre/affine-shared@0.23.0
  - @labre/affine-components@0.23.0
  - @labre/affine-inline-comment@0.23.0
  - @labre/affine-inline-latex@0.23.0
  - @labre/affine-inline-link@0.23.0
  - @labre/affine-inline-preset@0.23.0
  - @labre/affine-rich-text@0.23.0
  - @labre/affine-widget-slash-menu@0.23.0
  - @labre/affine-ext-loader@0.23.0
  - @labre/affine-gfx-turbo-renderer@0.23.0
  - @labre/global@0.23.0
  - @labre/std@0.23.0
  - @labre/store@0.23.0
