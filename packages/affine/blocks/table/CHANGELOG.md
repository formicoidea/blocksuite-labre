# @labre/affine-block-table

## 6.0.0

### Patch Changes

- f23b469: The rest of the editor's chrome follows the dark theme: the phone panel's Embed and GitHub icons, the collapsed note's chevron, the embed cards' loading and error pictures, the canvas previews of a new note and a new frame, the Templates panel's spinner and scrollbar, the outline viewer's headings, the equation editor's confirm mark and the shadows of the database cards and floating panels now read theme tokens. In light, the code block's line numbers turn to the secondary grey they were meant to have; the rest looks as before.

  **Breaking change.** `@formicoidea/labre-core/components/icons` no longer exports `HighLightDuotoneIcon`. Import `HighLightDuotoneIcon` from `@blocksuite/icons/lit` instead. The unused custom element `affine-database-new-record-preview` is no longer registered.

- Updated dependencies [f23b469]
  - @labre/affine-components@6.0.0
  - @labre/affine-inline-preset@6.0.0
  - @labre/affine-rich-text@6.0.0
  - @labre/affine-widget-slash-menu@6.0.0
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
  - @labre/affine-inline-preset@5.7.0
  - @labre/affine-rich-text@5.7.0
  - @labre/affine-widget-slash-menu@5.7.0
  - @labre/affine-ext-loader@5.7.0
  - @labre/affine-model@5.7.0
  - @labre/global@5.7.0
  - @labre/std@5.7.0
  - @labre/store@5.7.0

## 5.6.0

### Patch Changes

- 803555b: The menus say what they are to a screen reader: the menu and its name, its entries, the ones that are checked (`menuitemradio`, `menuitemcheckbox`), the highlighted one, and a sub-menu that is open. A menu without a title or a search takes the name of the button it opened from, else "Options" (`com.labre.context-menu.name`). `menu.action` takes `multiple` for a list in which several entries can be selected at once. The two decimals buttons of a number's format measure 44 pixels on a touch screen, unchanged with a mouse.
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
  - @labre/affine-inline-preset@5.6.0
  - @labre/affine-rich-text@5.6.0
  - @labre/affine-widget-slash-menu@5.6.0
  - @labre/affine-ext-loader@5.6.0
  - @labre/global@5.6.0

## 5.5.1

### Patch Changes

- Updated dependencies [4aa60d2]
- Updated dependencies [b0d7aa6]
- Updated dependencies [910f591]
  - @labre/affine-shared@5.5.1
  - @labre/affine-components@5.5.1
  - @labre/affine-inline-preset@5.5.1
  - @labre/affine-rich-text@5.5.1
  - @labre/affine-widget-slash-menu@5.5.1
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
  - @labre/affine-inline-preset@5.5.0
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
  - @labre/affine-inline-preset@5.4.0
  - @labre/affine-rich-text@5.4.0
  - @labre/affine-widget-slash-menu@5.4.0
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
- Updated dependencies [b8b2315]
  - @labre/std@5.3.2
  - @labre/affine-shared@5.3.2
  - @labre/affine-components@5.3.2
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
  - @labre/affine-inline-preset@5.3.0
  - @labre/affine-rich-text@5.3.0
  - @labre/affine-widget-slash-menu@5.3.0
  - @labre/affine-ext-loader@5.3.0
  - @labre/affine-model@5.3.0
  - @labre/affine-shared@5.3.0
  - @labre/global@5.3.0
  - @labre/std@5.3.0
  - @labre/store@5.3.0

## 5.2.0

### Patch Changes

- @labre/affine-components@5.2.0
- @labre/affine-ext-loader@5.2.0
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
  - @labre/affine-inline-preset@5.1.0
  - @labre/affine-rich-text@5.1.0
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
  - @labre/affine-ext-loader@5.0.0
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
  - @labre/affine-inline-preset@4.12.0
  - @labre/affine-rich-text@4.12.0
  - @labre/affine-widget-slash-menu@4.12.0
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
  - @labre/affine-components@4.11.0
  - @labre/affine-ext-loader@4.11.0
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

- bb2c36b: A copied or exported @-mention now writes the words its chip shows instead of a blank: `@Name` when the host's `UserProvider` knows the member, the inactive-member wording for a removed one, the unknown-member wording otherwise, in `text/plain`, `text/html` and Markdown. The mention package gains a `./store` entry (`MentionStoreExtension`, registered by `getInternalStoreExtensions()`). The clipboard now hands its adapters a provider that resolves single services on the editor side, so a host's `UserServiceExtension` and `TranslationExtension` reach the copy; `MarkdownDeltaConverter` takes an optional `provider` and passes it to inline matchers, as the HTML and plain-text converters already did.

  The table's cell-range copy uses the same provider, exported from `@labre/std` as `ClipboardAdapterProvider`. Two visible effects of the host's services now reaching every copy: with a `ThemeProvider`, copied highlighted or coloured text writes its colour into `text/html` (`<mark style="background-color:…">`, coloured spans) instead of a bare `<span>`; with a `NotificationProvider`, a `ClipboardAdapter` error (file too large, size limit) now toasts.

- e032f67: The "/" menu's Table, Figma, GitHub, Loom and YouTube items now resolve their name, description and tooltip caption through the translation seam. New keys: `com.labre.table.slash-menu.name`, `com.labre.table.slash-menu.description`, and `com.labre.embed.{figma,github,loom,youtube}.slash.{name,description}` plus `com.labre.embed.github.slash.caption` and `com.labre.embed.youtube.slash.caption`.

  `@labre/affine-widget-slash-menu` now exports `resolveSlashItemName`, `resolveSlashItemDescription` and `resolveSlashTooltipCaption`, the resolvers the menu displays an item through.

- Updated dependencies [b28f9e0]
- Updated dependencies [bff537a]
- Updated dependencies [bb2c36b]
- Updated dependencies [37b0fca]
- Updated dependencies [e032f67]
  - @labre/affine-shared@4.9.0
  - @labre/std@4.9.0
  - @labre/affine-components@4.9.0
  - @labre/affine-widget-slash-menu@4.9.0
  - @labre/affine-inline-preset@4.9.0
  - @labre/affine-rich-text@4.9.0
  - @labre/affine-model@4.9.0
  - @labre/affine-ext-loader@4.9.0
  - @labre/global@4.9.0
  - @labre/store@4.9.0

## 4.8.1

### Patch Changes

- @labre/affine-inline-preset@4.8.1
- @labre/affine-components@4.8.1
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

- b687138: Copied text (`text/plain`) now writes inline atoms as words instead of blanks: an inline formula copies as its LaTeX, a doc reference as its title (and its link when the host sets a doc link base), and a host's own atom through its `InlineDeltaToPlainTextAdapterExtension`; a link still copies as its text alone. A whole table copies as its cells instead of nothing. Copying a range of table cells writes the same words, and its `text/html` part escapes the cells' text so it can no longer inject markup where it is pasted. The plain-text export of a doc reference with no doc link base now writes its title alone instead of "Title:". `createClipboardDeltaConverter` and `createPlainTextDeltaConverter` are exported from `@labre/affine-shared/adapters`, and a plain-text inline matcher now receives the provider as `toAST`'s third argument, as HTML matchers already do.
- ef98e15: Tab and Shift+Tab move the caret to the next and previous table cell, across rows, stopping at the first and last cell.
- Updated dependencies [b687138]
- Updated dependencies [2564768]
  - @labre/affine-shared@4.8.0
  - @labre/std@4.8.0
  - @labre/affine-inline-preset@4.8.0
  - @labre/affine-components@4.8.0
  - @labre/affine-rich-text@4.8.0
  - @labre/affine-widget-slash-menu@4.8.0
  - @labre/affine-model@4.8.0
  - @labre/affine-ext-loader@4.8.0
  - @labre/global@4.8.0
  - @labre/store@4.8.0

## 4.7.0

### Patch Changes

- Updated dependencies [3c11be6]
  - @labre/affine-model@4.7.0
  - @labre/affine-components@4.7.0
  - @labre/affine-inline-preset@4.7.0
  - @labre/affine-rich-text@4.7.0
  - @labre/affine-shared@4.7.0
  - @labre/affine-widget-slash-menu@4.7.0
  - @labre/affine-ext-loader@4.7.0
  - @labre/global@4.7.0
  - @labre/std@4.7.0
  - @labre/store@4.7.0

## 4.6.1

### Patch Changes

- @labre/affine-components@4.6.1
- @labre/affine-ext-loader@4.6.1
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
  - @labre/affine-inline-preset@4.5.0
  - @labre/affine-rich-text@4.5.0
  - @labre/affine-widget-slash-menu@4.5.0
  - @labre/affine-ext-loader@4.5.0
  - @labre/affine-model@4.5.0
  - @labre/global@4.5.0
  - @labre/std@4.5.0
  - @labre/store@4.5.0

## 4.4.0

### Patch Changes

- 5fcc199: A drag selection across table cells follows the pointer while the page or the
  table scrolls (#728, port of upstream toeverything/AFFiNE 05dd274). The
  selected area used to be computed from cell positions captured when the
  button went down, so after a scroll it no longer matched the cells under the
  pointer, and a scroll with the pointer at rest updated nothing. The cell
  positions are now read again on every move and on every scroll during the
  drag. A table removed while a drag selection is in progress no longer leaves
  that selection's listeners on the window (the column, row and width drags are
  unchanged).
- 5fcc199: Markdown, plain-text and HTML export (and copy as Markdown) no longer fail on
  a table cell stored as a plain string or with no text at all (#732, port of
  the table part of upstream toeverything/AFFiNE 89bdb9c). Such cells come from
  imported or older snapshots or from a host write; a string cell now exports
  its text and a cell without text exports as an empty cell, exactly like the
  equivalent rich-text cells. Export only reads the snapshot: nothing is
  rewritten.
- 5fcc199: Inserting a table from a nested list item, a nested paragraph or a paragraph
  inside a callout now works (#729, port of upstream toeverything/AFFiNE#14840).
  Nothing happened before: the table was refused next to a block whose parent
  cannot hold a table, and the error was swallowed. The table now goes after the
  closest enclosing block that can have a table beside it, as the document
  schema decides; the empty line left by the slash menu is still removed. A
  readonly document gets no table.
- 5fcc199: "Move Up" in a table row's menu moves the row up (#731, port of upstream
  toeverything/AFFiNE b90edc1); it did nothing before. "Move Down" on the last
  row and "Move Right" on the last column no longer give the moved item the
  order key of the first one, and a move that leaves a row or a column where it
  is (first row up, last column right, a drag dropped in place) writes nothing,
  so it adds no empty undo step. A row or column added or moved past the end
  lands after the last one with a key of its own. Readonly tables refuse moves.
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
  - @labre/affine-inline-preset@4.4.0
  - @labre/affine-rich-text@4.4.0
  - @labre/affine-widget-slash-menu@4.4.0
  - @labre/affine-model@4.4.0
  - @labre/affine-ext-loader@4.4.0
  - @labre/global@4.4.0

## 4.3.0

### Patch Changes

- Updated dependencies [bba6fbd]
  - @labre/affine-components@4.3.0
  - @labre/affine-inline-preset@4.3.0
  - @labre/affine-rich-text@4.3.0
  - @labre/affine-widget-slash-menu@4.3.0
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
  - @labre/std@4.2.0
  - @labre/affine-shared@4.2.0
  - @labre/affine-components@4.2.0
  - @labre/affine-inline-preset@4.2.0
  - @labre/affine-model@4.2.0
  - @labre/affine-rich-text@4.2.0
  - @labre/affine-widget-slash-menu@4.2.0
  - @labre/affine-ext-loader@4.2.0
  - @labre/global@4.2.0
  - @labre/store@4.2.0

## 4.1.0

### Patch Changes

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
  - @labre/affine-inline-preset@4.1.0
  - @labre/affine-rich-text@4.1.0
  - @labre/affine-widget-slash-menu@4.1.0
  - @labre/affine-model@4.1.0
  - @labre/affine-ext-loader@4.1.0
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
  - @labre/affine-ext-loader@4.0.0
  - @labre/affine-inline-preset@4.0.0
  - @labre/affine-model@4.0.0
  - @labre/affine-rich-text@4.0.0
  - @labre/affine-widget-slash-menu@4.0.0
  - @labre/std@4.0.0
  - @labre/global@4.0.0

## 3.5.0

### Patch Changes

- d19e52a: A table selection no longer wipes the canvas selection: in edgeless, placing the caret in a table cell or selecting then clearing a column keeps the note in edit mode and leaves other selected canvas elements selected (#659, upstream toeverything/AFFiNE#15791).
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
  - @labre/affine-inline-preset@3.4.0
  - @labre/affine-rich-text@3.4.0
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
  - @labre/affine-inline-preset@3.1.0
  - @labre/affine-rich-text@3.1.0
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
  - @labre/affine-rich-text@3.0.0
  - @labre/affine-widget-slash-menu@3.0.0
  - @labre/affine-ext-loader@3.0.0
  - @labre/affine-model@3.0.0
  - @labre/std@3.0.0
  - @labre/store@3.0.0

## 2.5.0

### Patch Changes

- @labre/affine-components@2.5.0
- @labre/affine-ext-loader@2.5.0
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
  - @labre/affine-shared@0.54.0
  - @labre/affine-components@0.54.0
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
  - @labre/affine-inline-preset@0.53.0
  - @labre/affine-rich-text@0.53.0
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
  - @labre/affine-inline-preset@0.52.0
  - @labre/affine-rich-text@0.52.0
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
  - @labre/affine-components@0.51.0
  - @labre/affine-inline-preset@0.51.0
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
  - @labre/affine-components@0.50.0
  - @labre/affine-model@0.50.0
  - @labre/affine-shared@0.50.0
  - @labre/affine-inline-preset@0.50.0
  - @labre/affine-rich-text@0.50.0
  - @labre/affine-widget-slash-menu@0.50.0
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
  - @labre/affine-inline-preset@0.49.0
  - @labre/affine-rich-text@0.49.0
  - @labre/affine-widget-slash-menu@0.49.0
  - @labre/affine-ext-loader@0.49.0
  - @labre/global@0.49.0
  - @labre/std@0.49.0
  - @labre/store@0.49.0

## 0.48.0

### Patch Changes

- Updated dependencies [846e42c]
- Updated dependencies [846e42c]
  - @labre/affine-shared@0.48.0
  - @labre/affine-components@0.48.0
  - @labre/affine-inline-preset@0.48.0
  - @labre/affine-rich-text@0.48.0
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
  - @labre/affine-inline-preset@0.47.1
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
  - @labre/affine-components@0.47.0
  - @labre/affine-inline-preset@0.47.0
  - @labre/affine-rich-text@0.47.0
  - @labre/affine-widget-slash-menu@0.47.0
  - @labre/affine-model@0.47.0
  - @labre/affine-ext-loader@0.47.0
  - @labre/global@0.47.0
  - @labre/store@0.47.0

## 0.46.2

### Patch Changes

- Updated dependencies [cc86d33]
  - @labre/affine-shared@0.46.2
  - @labre/affine-components@0.46.2
  - @labre/affine-inline-preset@0.46.2
  - @labre/affine-rich-text@0.46.2
  - @labre/affine-widget-slash-menu@0.46.2
  - @labre/affine-ext-loader@0.46.2
  - @labre/affine-model@0.46.2
  - @labre/global@0.46.2
  - @labre/std@0.46.2
  - @labre/store@0.46.2

## 0.46.1

### Patch Changes

- @labre/affine-components@0.46.1
- @labre/affine-ext-loader@0.46.1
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
  - @labre/affine-inline-preset@0.46.0
  - @labre/affine-rich-text@0.46.0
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
  - @labre/affine-components@0.45.1
  - @labre/affine-inline-preset@0.45.1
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
  - @labre/affine-components@0.45.0
  - @labre/std@0.45.0
  - @labre/affine-inline-preset@0.45.0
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
  - @labre/data-view@0.44.0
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
  - @labre/affine-rich-text@0.43.1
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
  - @labre/affine-rich-text@0.43.0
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
  - @labre/affine-rich-text@0.42.0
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
  - @labre/affine-widget-slash-menu@0.41.0
  - @labre/std@0.41.0
  - @labre/affine-components@0.41.0
  - @labre/affine-rich-text@0.41.0
  - @labre/affine-inline-preset@0.41.0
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
  - @labre/affine-rich-text@0.40.0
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
  - @labre/data-view@0.39.3
  - @labre/affine-inline-preset@0.39.3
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
  - @labre/affine-rich-text@0.39.2
  - @labre/affine-widget-slash-menu@0.39.2
  - @labre/affine-ext-loader@0.39.2
  - @labre/affine-model@0.39.2
  - @labre/global@0.39.2
  - @labre/std@0.39.2
  - @labre/store@0.39.2

## 0.39.1

### Patch Changes

- Updated dependencies [00eab3d]
  - @labre/affine-model@0.39.1
  - @labre/affine-components@0.39.1
  - @labre/affine-inline-preset@0.39.1
  - @labre/affine-rich-text@0.39.1
  - @labre/affine-shared@0.39.1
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
  - @labre/data-view@0.38.2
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
- @labre/data-view@0.38.1
- @labre/affine-ext-loader@0.38.1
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
- Updated dependencies [6aa0081]
  - @labre/affine-model@0.38.0
  - @labre/affine-shared@0.38.0
  - @labre/affine-components@0.38.0
  - @labre/affine-inline-preset@0.38.0
  - @labre/affine-rich-text@0.38.0
  - @labre/data-view@0.38.0
  - @labre/affine-widget-slash-menu@0.38.0
  - @labre/affine-ext-loader@0.38.0
  - @labre/global@0.38.0
  - @labre/std@0.38.0
  - @labre/store@0.38.0

## 0.37.0

### Patch Changes

- @labre/affine-components@0.37.0
- @labre/data-view@0.37.0
- @labre/affine-ext-loader@0.37.0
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
  - @labre/data-view@0.36.0
  - @labre/affine-inline-preset@0.36.0
  - @labre/affine-rich-text@0.36.0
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
  - @labre/affine-rich-text@0.35.0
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
  - @labre/affine-inline-preset@0.34.1
  - @labre/affine-rich-text@0.34.1
  - @labre/affine-shared@0.34.1
  - @labre/data-view@0.34.1
  - @labre/affine-widget-slash-menu@0.34.1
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
  - @labre/affine-components@0.34.0
  - @labre/affine-widget-slash-menu@0.34.0
  - @labre/data-view@0.34.0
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
  - @labre/data-view@0.33.0
  - @labre/affine-inline-preset@0.33.0
  - @labre/affine-rich-text@0.33.0
  - @labre/affine-widget-slash-menu@0.33.0
  - @labre/affine-ext-loader@0.33.0
  - @labre/global@0.33.0
  - @labre/store@0.33.0

## 0.32.0

### Patch Changes

- 9c440fb: Table columns resize on the whiteboard again

  On the canvas, grabbing a column edge — or a column/row drag handle — moved the
  whole table instead of the column: the edgeless layer picks up the pointer
  first, so the gesture became a block drag before the table's own listener ever
  saw it. The affordance was there, it just did nothing you wanted.

  The table now claims a gesture that starts on one of its handles, so resizing
  and reordering behave the same on a page and on a whiteboard. Dragging anywhere
  else in the table still selects cells, and moving the table itself is unchanged.

- 413fe7b: Drag and drop runs on Pragmatic drag-and-drop v2

  `@atlaskit/pragmatic-drag-and-drop` moves to v2, its hitbox companion to v2 and
  its auto-scroll companion to v3. The three majors only drop the legacy
  TypeScript 4 type declarations, which we never consumed — the runtime API is
  unchanged, so dragging blocks, table rows and columns, and the edge detection
  that decides where a drop lands, all behave exactly as before.

  The bump also brings in the fixes released since 1.x: custom native drag
  previews now render in the browser's top layer instead of relying on a maximal
  `z-index`, and previews inside Safari's top layer no longer pick up stray user
  agent styles.

- 141de0e: Keyboard shortcuts work inside a table cell, and stay there

  A table cell used to swallow every keystroke that was not Escape or Tab, so
  none of the shortcuts a person uses while writing — bold, italic, underline,
  code, the bracket helpers — did anything once the caret was in a table. The
  only way to format text in a cell was the toolbar.

  The cell now lets those keystrokes through to a keymap registered for the table
  itself: the shortcuts work in the cell and are answered there, rather than
  leaking out to the document and acting on the page. Tab still stays inside the
  table, and the framework chords (Wardley and friends) are untouched — they have
  never armed while the caret is in editable text.

- 5cfcc6a: Remove the unused `@atlaskit/pragmatic-drag-and-drop` dependency from the table block. Table drag behaviour goes through `@labre/std`'s `DndController`, which owns the real dependency, so the table package now ships a slimmer dependency set.
- fb26f85: fix(blocks): guard table scale detection against sub-pixel rounding

  `getScale()` compared `getBoundingClientRect().width` to `offsetWidth` to
  detect a CSS transform, but `offsetWidth` is rounded to an integer while the
  rect is fractional. On a fractional devicePixelRatio (Windows 175% → dpr 1.75)
  a plain fractional CSS width therefore read as a phantom ~1.0001 scale, which
  skewed the selection overlay rects and — worse — the column widths persisted
  into the document on resize drag.

  The fix: within rounding distance (|rect.width − offsetWidth| ≤ 0.5) there is
  no transform, return exactly 1. Same guard rationale as the sub-pixel fix
  pattern; the identical unguarded quotient in the std gfx viewport is tracked
  separately.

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
  - @labre/store@0.32.0
  - @labre/affine-components@0.32.0
  - @labre/data-view@0.32.0
  - @labre/affine-model@0.32.0
  - @labre/affine-inline-preset@0.32.0
  - @labre/global@0.32.0
  - @labre/affine-widget-slash-menu@0.32.0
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
  - @labre/affine-model@0.31.0
  - @labre/affine-rich-text@0.31.0
  - @labre/affine-shared@0.31.0
  - @labre/affine-widget-slash-menu@0.31.0
  - @labre/std@0.31.0
  - @labre/global@0.31.0

## 0.30.2

### Patch Changes

- @labre/affine-components@0.30.2
- @labre/data-view@0.30.2
- @labre/affine-ext-loader@0.30.2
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
- @labre/data-view@0.30.1
- @labre/affine-ext-loader@0.30.1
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
  - @labre/data-view@0.30.0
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
- @labre/data-view@0.29.1
- @labre/affine-ext-loader@0.29.1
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
  - @labre/data-view@0.29.0
  - @labre/affine-inline-preset@0.29.0
  - @labre/affine-rich-text@0.29.0
  - @labre/affine-widget-slash-menu@0.29.0
  - @labre/affine-model@0.29.0
  - @labre/affine-ext-loader@0.29.0
  - @labre/global@0.29.0
  - @labre/store@0.29.0

## 0.28.0

### Patch Changes

- Updated dependencies [1cd6c92]
- Updated dependencies [65cc055]
  - @labre/data-view@0.28.0
  - @labre/std@0.28.0
  - @labre/affine-components@0.28.0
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
  - @labre/data-view@0.27.0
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
  - @labre/affine-inline-preset@0.26.0
  - @labre/affine-rich-text@0.26.0
  - @labre/affine-shared@0.26.0
  - @labre/data-view@0.26.0
  - @labre/affine-widget-slash-menu@0.26.0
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
  - @labre/affine-inline-preset@0.25.0
  - @labre/affine-rich-text@0.25.0
  - @labre/affine-shared@0.25.0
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
  - @labre/data-view@0.23.3
  - @labre/affine-inline-preset@0.23.3
  - @labre/affine-rich-text@0.23.3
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
  - @labre/affine-rich-text@0.23.2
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
  - @labre/affine-rich-text@0.23.1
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
  - @labre/affine-rich-text@0.23.0
  - @labre/data-view@0.23.0
  - @labre/affine-widget-slash-menu@0.23.0
  - @labre/affine-ext-loader@0.23.0
  - @labre/global@0.23.0
  - @labre/std@0.23.0
  - @labre/store@0.23.0
