# @labre/affine-block-root

## 6.0.0

### Patch Changes

- f23b469: A canvas block turned into another one (card, embed, iframe, linked or synced page, image, file, imported page, "Replace") keeps its depth, layer, "Hide for everyone", comments, connectors, and its group or frame, and one undo brings everything back. Its discussions are no longer resolved at the next opening, and a block converted in a group inside a frame no longer ends up in both. An image turned into a file card on the canvas keeps its position instead of falling to the origin with no size.

  Added to `@labre/affine-block-surface`: `replaceCanvasBlock`, which does all of it, and `handOver`, its connectors and container part.

  **Breaking change.** `@formicoidea/labre-core/blocks/surface` no longer exports `reassociateConnectorsCommand` or `reassociateConnectors`. For canvas conversions, call `replaceCanvasBlock(std, oldModel, flavour, props)` outside a transaction. It creates the replacement, transfers connector bindings and removes the old model. It returns the new block id or `null` if it declines the conversion. There is no direct replacement for rebinding connectors alone.

- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
  - @labre/affine-block-surface@6.0.0
  - @labre/affine-block-attachment@6.0.0
  - @labre/affine-block-bookmark@6.0.0
  - @labre/affine-block-embed@6.0.0
  - @labre/affine-block-image@6.0.0
  - @labre/affine-block-edgeless-text@6.0.0
  - @labre/affine-gfx-text@6.0.0
  - @labre/affine-gfx-shape@6.0.0
  - @labre/affine-gfx-connector@6.0.0
  - @labre/affine-components@6.0.0
  - @labre/affine-database-engine@6.0.0
  - @labre/affine-block-note@6.0.0
  - @labre/affine-gfx-mindmap@6.0.0
  - @labre/affine-database-block@6.0.0
  - @labre/affine-widget-edgeless-toolbar@6.0.0
  - @labre/affine-block-frame@6.0.0
  - @labre/affine-gfx-brush@6.0.0
  - @labre/affine-gfx-group@6.0.0
  - @labre/affine-gfx-note@6.0.0
  - @labre/affine-gfx-pointer@6.0.0
  - @labre/affine-block-paragraph@6.0.0
  - @labre/affine-inline-link@6.0.0
  - @labre/affine-inline-preset@6.0.0
  - @labre/affine-rich-text@6.0.0
  - @labre/affine-widget-linked-doc@6.0.0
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
  - @labre/affine-block-note@5.7.0
  - @labre/affine-block-attachment@5.7.0
  - @labre/affine-block-bookmark@5.7.0
  - @labre/affine-block-edgeless-text@5.7.0
  - @labre/affine-block-embed@5.7.0
  - @labre/affine-block-frame@5.7.0
  - @labre/affine-block-image@5.7.0
  - @labre/affine-block-paragraph@5.7.0
  - @labre/affine-block-surface@5.7.0
  - @labre/affine-gfx-brush@5.7.0
  - @labre/affine-gfx-connector@5.7.0
  - @labre/affine-gfx-group@5.7.0
  - @labre/affine-gfx-mindmap@5.7.0
  - @labre/affine-gfx-note@5.7.0
  - @labre/affine-gfx-pointer@5.7.0
  - @labre/affine-gfx-shape@5.7.0
  - @labre/affine-gfx-text@5.7.0
  - @labre/affine-inline-link@5.7.0
  - @labre/affine-inline-preset@5.7.0
  - @labre/affine-rich-text@5.7.0
  - @labre/affine-widget-edgeless-toolbar@5.7.0
  - @labre/affine-widget-linked-doc@5.7.0
  - @labre/affine-ext-loader@5.7.0
  - @labre/affine-model@5.7.0
  - @labre/global@5.7.0
  - @labre/std@5.7.0
  - @labre/store@5.7.0

## 5.6.0

### Minor Changes

- 52eb6e3: Hosts can register `MiniAppConfigExtension` to pick and display independent mini app imports in pages and on the canvas. The optional `requestFullscreen` callback adds a Full screen button for interactive mini apps, which a host names through the `com.labre.embed.mini-app.fullscreen` translation key. Without the extension the title stays readable. Legacy HTML blocks remain inert.

### Patch Changes

- a25b51a: On the canvas, the `@` that opens the page picker is no longer typed in its search field.
- 9242e21: Enter in the label of a connector goes to a new line. The canvas took the key for its own, the one that opens the label of the selected connector: it opened a second editor over the first, no line was added, and the next letter was typed before the text. Enter on a selected connector still opens its label, and Escape or Ctrl+Enter still closes it with its text. Enter on a selected text block opens it without adding a line to it.
- f5e2457: The root block's own `Mod-Shift-l` handler asks for the title of the linked page instead of throwing a ReferenceError on any selected block.
- 70d04da: "Create linked page" keeps the blocks in their order: one with children no longer ends up after the ones that followed it. The notes of a canvas selection keep theirs too.
- ec36026: A picture or file pasted in a page is written once, naming its file: a page locked or closed during the upload, or a block taken out of view, no longer leaves a block that names no file. A file the host refuses is not inserted, and the rest of the paste is; a block that fails to convert no longer drops the ones after it. On a page locked before the host answers, the file is not inserted and the person is told. A paste that brings no file no longer leaves a listener behind. The caret follows the paste only if the person has not moved it meanwhile. A line pasted in another keeps the order of the lines under it, and brings the pictures it had under it.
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
- Updated dependencies [84064b6]
- Updated dependencies [3a755ac]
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
  - @labre/std@5.6.0
  - @labre/affine-database-block@5.6.0
  - @labre/affine-block-image@5.6.0
  - @labre/affine-block-attachment@5.6.0
  - @labre/affine-block-embed@5.6.0
  - @labre/affine-model@5.6.0
  - @labre/affine-gfx-note@5.6.0
  - @labre/store@5.6.0
  - @labre/affine-inline-link@5.6.0
  - @labre/affine-block-note@5.6.0
  - @labre/affine-block-surface@5.6.0
  - @labre/affine-block-edgeless-text@5.6.0
  - @labre/affine-gfx-text@5.6.0
  - @labre/affine-block-bookmark@5.6.0
  - @labre/affine-block-frame@5.6.0
  - @labre/affine-block-paragraph@5.6.0
  - @labre/affine-gfx-brush@5.6.0
  - @labre/affine-gfx-connector@5.6.0
  - @labre/affine-gfx-group@5.6.0
  - @labre/affine-gfx-mindmap@5.6.0
  - @labre/affine-gfx-pointer@5.6.0
  - @labre/affine-gfx-shape@5.6.0
  - @labre/affine-inline-preset@5.6.0
  - @labre/affine-rich-text@5.6.0
  - @labre/affine-widget-edgeless-toolbar@5.6.0
  - @labre/affine-widget-linked-doc@5.6.0
  - @labre/affine-ext-loader@5.6.0
  - @labre/global@5.6.0

## 5.5.1

### Patch Changes

- Updated dependencies [f9b9010]
- Updated dependencies [1dfd1bd]
- Updated dependencies [4aa60d2]
- Updated dependencies [b0d7aa6]
- Updated dependencies [910f591]
  - @labre/affine-database-engine@5.5.1
  - @labre/affine-block-bookmark@5.5.1
  - @labre/affine-block-surface@5.5.1
  - @labre/affine-shared@5.5.1
  - @labre/affine-components@5.5.1
  - @labre/affine-block-image@5.5.1
  - @labre/affine-block-attachment@5.5.1
  - @labre/affine-database-block@5.5.1
  - @labre/affine-gfx-note@5.5.1
  - @labre/affine-block-edgeless-text@5.5.1
  - @labre/affine-block-embed@5.5.1
  - @labre/affine-block-frame@5.5.1
  - @labre/affine-block-note@5.5.1
  - @labre/affine-gfx-brush@5.5.1
  - @labre/affine-gfx-connector@5.5.1
  - @labre/affine-gfx-group@5.5.1
  - @labre/affine-gfx-mindmap@5.5.1
  - @labre/affine-gfx-pointer@5.5.1
  - @labre/affine-gfx-shape@5.5.1
  - @labre/affine-gfx-text@5.5.1
  - @labre/affine-widget-edgeless-toolbar@5.5.1
  - @labre/affine-block-paragraph@5.5.1
  - @labre/affine-inline-link@5.5.1
  - @labre/affine-inline-preset@5.5.1
  - @labre/affine-rich-text@5.5.1
  - @labre/affine-widget-linked-doc@5.5.1
  - @labre/affine-ext-loader@5.5.1
  - @labre/affine-model@5.5.1
  - @labre/global@5.5.1
  - @labre/std@5.5.1
  - @labre/store@5.5.1

## 5.5.0

### Patch Changes

- Updated dependencies [633bd04]
- Updated dependencies [633bd04]
- Updated dependencies [633bd04]
  - @labre/affine-database-engine@5.5.0
  - @labre/affine-database-block@5.5.0
  - @labre/affine-shared@5.5.0
  - @labre/affine-components@5.5.0
  - @labre/affine-block-attachment@5.5.0
  - @labre/affine-block-bookmark@5.5.0
  - @labre/affine-block-edgeless-text@5.5.0
  - @labre/affine-block-embed@5.5.0
  - @labre/affine-block-frame@5.5.0
  - @labre/affine-block-image@5.5.0
  - @labre/affine-block-note@5.5.0
  - @labre/affine-block-paragraph@5.5.0
  - @labre/affine-block-surface@5.5.0
  - @labre/affine-gfx-brush@5.5.0
  - @labre/affine-gfx-connector@5.5.0
  - @labre/affine-gfx-group@5.5.0
  - @labre/affine-gfx-mindmap@5.5.0
  - @labre/affine-gfx-note@5.5.0
  - @labre/affine-gfx-pointer@5.5.0
  - @labre/affine-gfx-shape@5.5.0
  - @labre/affine-gfx-text@5.5.0
  - @labre/affine-inline-link@5.5.0
  - @labre/affine-inline-preset@5.5.0
  - @labre/affine-rich-text@5.5.0
  - @labre/affine-widget-edgeless-toolbar@5.5.0
  - @labre/affine-widget-linked-doc@5.5.0
  - @labre/affine-ext-loader@5.5.0
  - @labre/affine-model@5.5.0
  - @labre/global@5.5.0
  - @labre/std@5.5.0
  - @labre/store@5.5.0

## 5.4.0

### Patch Changes

- Updated dependencies [f29dd5c]
  - @labre/affine-components@5.4.0
  - @labre/affine-block-note@5.4.0
  - @labre/affine-block-attachment@5.4.0
  - @labre/affine-block-bookmark@5.4.0
  - @labre/affine-block-edgeless-text@5.4.0
  - @labre/affine-block-embed@5.4.0
  - @labre/affine-block-frame@5.4.0
  - @labre/affine-block-image@5.4.0
  - @labre/affine-block-paragraph@5.4.0
  - @labre/affine-block-surface@5.4.0
  - @labre/affine-database-block@5.4.0
  - @labre/affine-database-engine@5.4.0
  - @labre/affine-gfx-brush@5.4.0
  - @labre/affine-gfx-connector@5.4.0
  - @labre/affine-gfx-group@5.4.0
  - @labre/affine-gfx-mindmap@5.4.0
  - @labre/affine-gfx-note@5.4.0
  - @labre/affine-gfx-pointer@5.4.0
  - @labre/affine-gfx-shape@5.4.0
  - @labre/affine-gfx-text@5.4.0
  - @labre/affine-inline-link@5.4.0
  - @labre/affine-inline-preset@5.4.0
  - @labre/affine-rich-text@5.4.0
  - @labre/affine-widget-edgeless-toolbar@5.4.0
  - @labre/affine-widget-linked-doc@5.4.0
  - @labre/affine-ext-loader@5.4.0
  - @labre/affine-model@5.4.0
  - @labre/affine-shared@5.4.0
  - @labre/global@5.4.0
  - @labre/std@5.4.0
  - @labre/store@5.4.0

## 5.3.2

### Patch Changes

- a774497: On the canvas, a copy then paste (and a duplicate or an alt-drag) of a selection that takes a frame's or a group's member without its container keeps the stacking order the user saw, instead of possibly inverting that member and the shapes around it (#882).
- b8b2315: A photo with no MIME type is now inserted as an image, not as an attachment card, when it is dropped (page or canvas), pasted on the canvas, picked from the basket or chosen in « Replace » (#853). Pasting such a file in a page still makes an attachment.
- Updated dependencies [a8f0784]
- Updated dependencies [33d25cf]
- Updated dependencies [a9ec47d]
- Updated dependencies [2d8256c]
- Updated dependencies [968412a]
- Updated dependencies [68eb194]
- Updated dependencies [6167470]
- Updated dependencies [7ff308a]
- Updated dependencies [b8b2315]
  - @labre/affine-gfx-connector@5.3.2
  - @labre/affine-database-block@5.3.2
  - @labre/affine-block-embed@5.3.2
  - @labre/std@5.3.2
  - @labre/affine-shared@5.3.2
  - @labre/affine-block-surface@5.3.2
  - @labre/affine-components@5.3.2
  - @labre/affine-block-image@5.3.2
  - @labre/affine-gfx-mindmap@5.3.2
  - @labre/affine-gfx-shape@5.3.2
  - @labre/affine-block-bookmark@5.3.2
  - @labre/affine-block-note@5.3.2
  - @labre/affine-block-attachment@5.3.2
  - @labre/affine-block-edgeless-text@5.3.2
  - @labre/affine-block-frame@5.3.2
  - @labre/affine-block-paragraph@5.3.2
  - @labre/affine-database-engine@5.3.2
  - @labre/affine-gfx-brush@5.3.2
  - @labre/affine-gfx-group@5.3.2
  - @labre/affine-gfx-note@5.3.2
  - @labre/affine-gfx-pointer@5.3.2
  - @labre/affine-gfx-text@5.3.2
  - @labre/affine-inline-link@5.3.2
  - @labre/affine-inline-preset@5.3.2
  - @labre/affine-model@5.3.2
  - @labre/affine-rich-text@5.3.2
  - @labre/affine-widget-edgeless-toolbar@5.3.2
  - @labre/affine-widget-linked-doc@5.3.2
  - @labre/affine-ext-loader@5.3.2
  - @labre/global@5.3.2
  - @labre/store@5.3.2

## 5.3.1

### Patch Changes

- Updated dependencies [1c7afba]
  - @labre/affine-database-engine@5.3.1
  - @labre/affine-database-block@5.3.1
  - @labre/affine-block-note@5.3.1
  - @labre/affine-block-attachment@5.3.1
  - @labre/affine-block-bookmark@5.3.1
  - @labre/affine-block-edgeless-text@5.3.1
  - @labre/affine-block-embed@5.3.1
  - @labre/affine-block-frame@5.3.1
  - @labre/affine-block-image@5.3.1
  - @labre/affine-block-paragraph@5.3.1
  - @labre/affine-block-surface@5.3.1
  - @labre/affine-components@5.3.1
  - @labre/affine-ext-loader@5.3.1
  - @labre/affine-gfx-brush@5.3.1
  - @labre/affine-gfx-connector@5.3.1
  - @labre/affine-gfx-group@5.3.1
  - @labre/affine-gfx-mindmap@5.3.1
  - @labre/affine-gfx-note@5.3.1
  - @labre/affine-gfx-pointer@5.3.1
  - @labre/affine-gfx-shape@5.3.1
  - @labre/affine-gfx-text@5.3.1
  - @labre/affine-inline-link@5.3.1
  - @labre/affine-inline-preset@5.3.1
  - @labre/affine-model@5.3.1
  - @labre/affine-rich-text@5.3.1
  - @labre/affine-shared@5.3.1
  - @labre/affine-widget-edgeless-toolbar@5.3.1
  - @labre/affine-widget-linked-doc@5.3.1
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
  - @labre/affine-block-attachment@5.3.0
  - @labre/affine-block-bookmark@5.3.0
  - @labre/affine-block-edgeless-text@5.3.0
  - @labre/affine-block-embed@5.3.0
  - @labre/affine-block-frame@5.3.0
  - @labre/affine-block-image@5.3.0
  - @labre/affine-block-note@5.3.0
  - @labre/affine-block-paragraph@5.3.0
  - @labre/affine-block-surface@5.3.0
  - @labre/affine-gfx-brush@5.3.0
  - @labre/affine-gfx-connector@5.3.0
  - @labre/affine-gfx-group@5.3.0
  - @labre/affine-gfx-mindmap@5.3.0
  - @labre/affine-gfx-note@5.3.0
  - @labre/affine-gfx-pointer@5.3.0
  - @labre/affine-gfx-shape@5.3.0
  - @labre/affine-gfx-text@5.3.0
  - @labre/affine-inline-link@5.3.0
  - @labre/affine-inline-preset@5.3.0
  - @labre/affine-rich-text@5.3.0
  - @labre/affine-widget-edgeless-toolbar@5.3.0
  - @labre/affine-widget-linked-doc@5.3.0
  - @labre/affine-ext-loader@5.3.0
  - @labre/affine-model@5.3.0
  - @labre/affine-shared@5.3.0
  - @labre/global@5.3.0
  - @labre/std@5.3.0
  - @labre/store@5.3.0

## 5.2.0

### Patch Changes

- Updated dependencies [c066d03]
  - @labre/affine-database-block@5.2.0
  - @labre/affine-database-engine@5.2.0
  - @labre/affine-block-note@5.2.0
  - @labre/affine-block-attachment@5.2.0
  - @labre/affine-block-bookmark@5.2.0
  - @labre/affine-block-edgeless-text@5.2.0
  - @labre/affine-block-embed@5.2.0
  - @labre/affine-block-frame@5.2.0
  - @labre/affine-block-image@5.2.0
  - @labre/affine-block-paragraph@5.2.0
  - @labre/affine-block-surface@5.2.0
  - @labre/affine-components@5.2.0
  - @labre/affine-ext-loader@5.2.0
  - @labre/affine-gfx-brush@5.2.0
  - @labre/affine-gfx-connector@5.2.0
  - @labre/affine-gfx-group@5.2.0
  - @labre/affine-gfx-mindmap@5.2.0
  - @labre/affine-gfx-note@5.2.0
  - @labre/affine-gfx-pointer@5.2.0
  - @labre/affine-gfx-shape@5.2.0
  - @labre/affine-gfx-text@5.2.0
  - @labre/affine-inline-link@5.2.0
  - @labre/affine-inline-preset@5.2.0
  - @labre/affine-model@5.2.0
  - @labre/affine-rich-text@5.2.0
  - @labre/affine-shared@5.2.0
  - @labre/affine-widget-edgeless-toolbar@5.2.0
  - @labre/affine-widget-linked-doc@5.2.0
  - @labre/global@5.2.0
  - @labre/std@5.2.0
  - @labre/store@5.2.0

## 5.1.0

### Patch Changes

- Updated dependencies [ed62500]
- Updated dependencies [5894256]
  - @labre/affine-gfx-mindmap@5.1.0
  - @labre/affine-shared@5.1.0
  - @labre/affine-model@5.1.0
  - @labre/affine-gfx-shape@5.1.0
  - @labre/affine-block-surface@5.1.0
  - @labre/affine-block-attachment@5.1.0
  - @labre/affine-block-bookmark@5.1.0
  - @labre/affine-block-edgeless-text@5.1.0
  - @labre/affine-block-embed@5.1.0
  - @labre/affine-block-frame@5.1.0
  - @labre/affine-block-image@5.1.0
  - @labre/affine-block-note@5.1.0
  - @labre/affine-block-paragraph@5.1.0
  - @labre/affine-components@5.1.0
  - @labre/affine-database-block@5.1.0
  - @labre/affine-database-engine@5.1.0
  - @labre/affine-gfx-brush@5.1.0
  - @labre/affine-gfx-connector@5.1.0
  - @labre/affine-gfx-group@5.1.0
  - @labre/affine-gfx-note@5.1.0
  - @labre/affine-gfx-pointer@5.1.0
  - @labre/affine-gfx-text@5.1.0
  - @labre/affine-inline-link@5.1.0
  - @labre/affine-inline-preset@5.1.0
  - @labre/affine-rich-text@5.1.0
  - @labre/affine-widget-edgeless-toolbar@5.1.0
  - @labre/affine-widget-linked-doc@5.1.0
  - @labre/affine-ext-loader@5.1.0
  - @labre/global@5.1.0
  - @labre/std@5.1.0
  - @labre/store@5.1.0

## 5.0.0

### Patch Changes

- Updated dependencies [6094855]
- Updated dependencies [e925796]
- Updated dependencies [a1349f2]
  - @labre/affine-gfx-connector@5.0.0
  - @labre/global@5.0.0
  - @labre/affine-shared@5.0.0
  - @labre/affine-components@5.0.0
  - @labre/affine-block-bookmark@5.0.0
  - @labre/affine-block-embed@5.0.0
  - @labre/affine-block-image@5.0.0
  - @labre/affine-gfx-mindmap@5.0.0
  - @labre/affine-gfx-shape@5.0.0
  - @labre/affine-block-attachment@5.0.0
  - @labre/affine-block-edgeless-text@5.0.0
  - @labre/affine-block-frame@5.0.0
  - @labre/affine-block-note@5.0.0
  - @labre/affine-block-paragraph@5.0.0
  - @labre/affine-block-surface@5.0.0
  - @labre/affine-database-block@5.0.0
  - @labre/affine-database-engine@5.0.0
  - @labre/affine-ext-loader@5.0.0
  - @labre/affine-gfx-brush@5.0.0
  - @labre/affine-gfx-group@5.0.0
  - @labre/affine-gfx-note@5.0.0
  - @labre/affine-gfx-pointer@5.0.0
  - @labre/affine-gfx-text@5.0.0
  - @labre/affine-inline-link@5.0.0
  - @labre/affine-inline-preset@5.0.0
  - @labre/affine-model@5.0.0
  - @labre/affine-rich-text@5.0.0
  - @labre/affine-widget-edgeless-toolbar@5.0.0
  - @labre/affine-widget-linked-doc@5.0.0
  - @labre/std@5.0.0
  - @labre/store@5.0.0

## 4.12.0

### Patch Changes

- 83f4bb2: An elbowed (orthogonal) connector — the master connector and every framework connector — shows a handle on each of its segments when selected: drag one to move that part of the route (a horizontal segment moves up or down, a vertical one left or right; an end segment moves whole too, its end staying on the shape and a leg running along the shape's side to it). Double-click a handle to shorten the detour of that segment to a single corner. The route is kept when a connected shape moves: only the short joins next to that end follow. "Reset route" on the connector toolbar, or switching to another connector shape, gives back the automatic route. Stored in a new optional connector key, `orthogonalRoute`, absent unless a segment was moved (ADR 0059); a paste, a duplicate and "Reverse direction" carry it along. A template insertion moves it with the template.

  Fixed: resizing or rotating a curved connector (with its shapes) compounded the move on its curve handle at every pointer move, so the curve ended far from where it should; it now follows the gesture exactly. A template inserted elsewhere on the board now brings its curved connectors' handles along.

- Updated dependencies [681d162]
- Updated dependencies [3824afb]
- Updated dependencies [83f4bb2]
  - @labre/affine-model@4.12.0
  - @labre/affine-gfx-connector@4.12.0
  - @labre/affine-shared@4.12.0
  - @labre/affine-database-engine@4.12.0
  - @labre/affine-block-attachment@4.12.0
  - @labre/affine-block-bookmark@4.12.0
  - @labre/affine-block-edgeless-text@4.12.0
  - @labre/affine-block-embed@4.12.0
  - @labre/affine-block-frame@4.12.0
  - @labre/affine-block-image@4.12.0
  - @labre/affine-block-note@4.12.0
  - @labre/affine-block-paragraph@4.12.0
  - @labre/affine-block-surface@4.12.0
  - @labre/affine-components@4.12.0
  - @labre/affine-database-block@4.12.0
  - @labre/affine-gfx-brush@4.12.0
  - @labre/affine-gfx-group@4.12.0
  - @labre/affine-gfx-mindmap@4.12.0
  - @labre/affine-gfx-note@4.12.0
  - @labre/affine-gfx-pointer@4.12.0
  - @labre/affine-gfx-shape@4.12.0
  - @labre/affine-gfx-text@4.12.0
  - @labre/affine-inline-link@4.12.0
  - @labre/affine-inline-preset@4.12.0
  - @labre/affine-rich-text@4.12.0
  - @labre/affine-widget-edgeless-toolbar@4.12.0
  - @labre/affine-widget-linked-doc@4.12.0
  - @labre/affine-ext-loader@4.12.0
  - @labre/global@4.12.0
  - @labre/std@4.12.0
  - @labre/store@4.12.0

## 4.11.0

### Patch Changes

- Updated dependencies [a387aa7]
- Updated dependencies [88944d2]
- Updated dependencies [05a6ccc]
- Updated dependencies [af6689a]
- Updated dependencies [ce29ba4]
  - @labre/affine-gfx-connector@4.11.0
  - @labre/affine-database-block@4.11.0
  - @labre/affine-database-engine@4.11.0
  - @labre/global@4.11.0
  - @labre/affine-shared@4.11.0
  - @labre/affine-gfx-mindmap@4.11.0
  - @labre/affine-gfx-shape@4.11.0
  - @labre/affine-block-attachment@4.11.0
  - @labre/affine-block-bookmark@4.11.0
  - @labre/affine-block-edgeless-text@4.11.0
  - @labre/affine-block-embed@4.11.0
  - @labre/affine-block-frame@4.11.0
  - @labre/affine-block-image@4.11.0
  - @labre/affine-block-note@4.11.0
  - @labre/affine-block-paragraph@4.11.0
  - @labre/affine-block-surface@4.11.0
  - @labre/affine-components@4.11.0
  - @labre/affine-ext-loader@4.11.0
  - @labre/affine-gfx-brush@4.11.0
  - @labre/affine-gfx-group@4.11.0
  - @labre/affine-gfx-note@4.11.0
  - @labre/affine-gfx-pointer@4.11.0
  - @labre/affine-gfx-text@4.11.0
  - @labre/affine-inline-link@4.11.0
  - @labre/affine-inline-preset@4.11.0
  - @labre/affine-model@4.11.0
  - @labre/affine-rich-text@4.11.0
  - @labre/affine-widget-edgeless-toolbar@4.11.0
  - @labre/affine-widget-linked-doc@4.11.0
  - @labre/std@4.11.0
  - @labre/store@4.11.0

## 4.10.0

### Patch Changes

- Updated dependencies [0c97886]
  - @labre/affine-gfx-connector@4.10.0
  - @labre/affine-gfx-shape@4.10.0
  - @labre/affine-gfx-mindmap@4.10.0
  - @labre/affine-block-image@4.10.0
  - @labre/affine-block-attachment@4.10.0
  - @labre/affine-gfx-note@4.10.0
  - @labre/affine-block-bookmark@4.10.0
  - @labre/affine-block-edgeless-text@4.10.0
  - @labre/affine-block-embed@4.10.0
  - @labre/affine-block-frame@4.10.0
  - @labre/affine-block-note@4.10.0
  - @labre/affine-block-paragraph@4.10.0
  - @labre/affine-block-surface@4.10.0
  - @labre/affine-components@4.10.0
  - @labre/affine-database-block@4.10.0
  - @labre/affine-database-engine@4.10.0
  - @labre/affine-ext-loader@4.10.0
  - @labre/affine-gfx-brush@4.10.0
  - @labre/affine-gfx-group@4.10.0
  - @labre/affine-gfx-pointer@4.10.0
  - @labre/affine-gfx-text@4.10.0
  - @labre/affine-inline-link@4.10.0
  - @labre/affine-inline-preset@4.10.0
  - @labre/affine-model@4.10.0
  - @labre/affine-rich-text@4.10.0
  - @labre/affine-shared@4.10.0
  - @labre/affine-widget-edgeless-toolbar@4.10.0
  - @labre/affine-widget-linked-doc@4.10.0
  - @labre/global@4.10.0
  - @labre/std@4.10.0
  - @labre/store@4.10.0

## 4.9.0

### Patch Changes

- bff537a: Raise the dompurify floor to ^3.5.1 (from ^3.4.16) for GHSA-hrxw-jjj6-2g2j. Same major; the library never sets `SAFE_FOR_TEMPLATES`, the option the advisory concerns. dompurify is a peer-level dependency hosts also import, so dedupe it to 3.5.1 or later on the host side.
- Updated dependencies [b28f9e0]
- Updated dependencies [bff537a]
- Updated dependencies [7fdf502]
- Updated dependencies [bb2c36b]
- Updated dependencies [429d2d4]
- Updated dependencies [37b0fca]
- Updated dependencies [ece6a19]
- Updated dependencies [e032f67]
- Updated dependencies [8b487f9]
  - @labre/affine-shared@4.9.0
  - @labre/std@4.9.0
  - @labre/affine-database-engine@4.9.0
  - @labre/affine-components@4.9.0
  - @labre/affine-block-surface@4.9.0
  - @labre/affine-block-embed@4.9.0
  - @labre/affine-block-attachment@4.9.0
  - @labre/affine-block-bookmark@4.9.0
  - @labre/affine-block-edgeless-text@4.9.0
  - @labre/affine-block-frame@4.9.0
  - @labre/affine-block-image@4.9.0
  - @labre/affine-block-note@4.9.0
  - @labre/affine-block-paragraph@4.9.0
  - @labre/affine-database-block@4.9.0
  - @labre/affine-gfx-brush@4.9.0
  - @labre/affine-gfx-connector@4.9.0
  - @labre/affine-gfx-group@4.9.0
  - @labre/affine-gfx-mindmap@4.9.0
  - @labre/affine-gfx-note@4.9.0
  - @labre/affine-gfx-pointer@4.9.0
  - @labre/affine-gfx-shape@4.9.0
  - @labre/affine-gfx-text@4.9.0
  - @labre/affine-inline-link@4.9.0
  - @labre/affine-inline-preset@4.9.0
  - @labre/affine-rich-text@4.9.0
  - @labre/affine-widget-edgeless-toolbar@4.9.0
  - @labre/affine-widget-linked-doc@4.9.0
  - @labre/affine-model@4.9.0
  - @labre/affine-ext-loader@4.9.0
  - @labre/global@4.9.0
  - @labre/store@4.9.0

## 4.8.1

### Patch Changes

- @labre/affine-inline-preset@4.8.1
- @labre/affine-database-block@4.8.1
- @labre/affine-inline-link@4.8.1
- @labre/affine-widget-linked-doc@4.8.1
- @labre/affine-block-edgeless-text@4.8.1
- @labre/affine-block-note@4.8.1
- @labre/affine-block-paragraph@4.8.1
- @labre/affine-block-bookmark@4.8.1
- @labre/affine-gfx-note@4.8.1
- @labre/affine-block-attachment@4.8.1
- @labre/affine-block-embed@4.8.1
- @labre/affine-block-frame@4.8.1
- @labre/affine-block-image@4.8.1
- @labre/affine-block-surface@4.8.1
- @labre/affine-components@4.8.1
- @labre/affine-database-engine@4.8.1
- @labre/affine-ext-loader@4.8.1
- @labre/affine-gfx-brush@4.8.1
- @labre/affine-gfx-connector@4.8.1
- @labre/affine-gfx-group@4.8.1
- @labre/affine-gfx-mindmap@4.8.1
- @labre/affine-gfx-pointer@4.8.1
- @labre/affine-gfx-shape@4.8.1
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
- Updated dependencies [d923fac]
- Updated dependencies [79ba768]
- Updated dependencies [c40b037]
  - @labre/affine-shared@4.8.0
  - @labre/std@4.8.0
  - @labre/affine-inline-preset@4.8.0
  - @labre/affine-database-engine@4.8.0
  - @labre/affine-block-note@4.8.0
  - @labre/affine-block-attachment@4.8.0
  - @labre/affine-block-bookmark@4.8.0
  - @labre/affine-block-edgeless-text@4.8.0
  - @labre/affine-block-embed@4.8.0
  - @labre/affine-block-frame@4.8.0
  - @labre/affine-block-image@4.8.0
  - @labre/affine-block-paragraph@4.8.0
  - @labre/affine-block-surface@4.8.0
  - @labre/affine-components@4.8.0
  - @labre/affine-database-block@4.8.0
  - @labre/affine-gfx-brush@4.8.0
  - @labre/affine-gfx-connector@4.8.0
  - @labre/affine-gfx-group@4.8.0
  - @labre/affine-gfx-mindmap@4.8.0
  - @labre/affine-gfx-note@4.8.0
  - @labre/affine-gfx-pointer@4.8.0
  - @labre/affine-gfx-shape@4.8.0
  - @labre/affine-gfx-text@4.8.0
  - @labre/affine-inline-link@4.8.0
  - @labre/affine-rich-text@4.8.0
  - @labre/affine-widget-edgeless-toolbar@4.8.0
  - @labre/affine-widget-linked-doc@4.8.0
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
  - @labre/affine-database-engine@4.7.0
  - @labre/affine-model@4.7.0
  - @labre/affine-block-attachment@4.7.0
  - @labre/affine-block-bookmark@4.7.0
  - @labre/affine-block-edgeless-text@4.7.0
  - @labre/affine-block-embed@4.7.0
  - @labre/affine-block-frame@4.7.0
  - @labre/affine-block-note@4.7.0
  - @labre/affine-gfx-brush@4.7.0
  - @labre/affine-gfx-connector@4.7.0
  - @labre/affine-gfx-group@4.7.0
  - @labre/affine-gfx-mindmap@4.7.0
  - @labre/affine-gfx-note@4.7.0
  - @labre/affine-gfx-pointer@4.7.0
  - @labre/affine-gfx-shape@4.7.0
  - @labre/affine-gfx-text@4.7.0
  - @labre/affine-widget-edgeless-toolbar@4.7.0
  - @labre/affine-database-block@4.7.0
  - @labre/affine-block-paragraph@4.7.0
  - @labre/affine-components@4.7.0
  - @labre/affine-inline-link@4.7.0
  - @labre/affine-inline-preset@4.7.0
  - @labre/affine-rich-text@4.7.0
  - @labre/affine-shared@4.7.0
  - @labre/affine-widget-linked-doc@4.7.0
  - @labre/affine-ext-loader@4.7.0
  - @labre/global@4.7.0
  - @labre/std@4.7.0
  - @labre/store@4.7.0

## 4.6.1

### Patch Changes

- Updated dependencies [2e4cad5]
  - @labre/affine-database-engine@4.6.1
  - @labre/affine-database-block@4.6.1
  - @labre/affine-block-note@4.6.1
  - @labre/affine-block-attachment@4.6.1
  - @labre/affine-block-bookmark@4.6.1
  - @labre/affine-block-edgeless-text@4.6.1
  - @labre/affine-block-embed@4.6.1
  - @labre/affine-block-frame@4.6.1
  - @labre/affine-block-image@4.6.1
  - @labre/affine-block-paragraph@4.6.1
  - @labre/affine-block-surface@4.6.1
  - @labre/affine-components@4.6.1
  - @labre/affine-ext-loader@4.6.1
  - @labre/affine-gfx-brush@4.6.1
  - @labre/affine-gfx-connector@4.6.1
  - @labre/affine-gfx-group@4.6.1
  - @labre/affine-gfx-mindmap@4.6.1
  - @labre/affine-gfx-note@4.6.1
  - @labre/affine-gfx-pointer@4.6.1
  - @labre/affine-gfx-shape@4.6.1
  - @labre/affine-gfx-text@4.6.1
  - @labre/affine-inline-link@4.6.1
  - @labre/affine-inline-preset@4.6.1
  - @labre/affine-model@4.6.1
  - @labre/affine-rich-text@4.6.1
  - @labre/affine-shared@4.6.1
  - @labre/affine-widget-edgeless-toolbar@4.6.1
  - @labre/affine-widget-linked-doc@4.6.1
  - @labre/global@4.6.1
  - @labre/std@4.6.1
  - @labre/store@4.6.1

## 4.6.0

### Patch Changes

- Updated dependencies [f1f57c3]
- Updated dependencies [8eebb3b]
  - @labre/affine-database-engine@4.6.0
  - @labre/affine-database-block@4.6.0
  - @labre/affine-block-note@4.6.0
  - @labre/affine-block-attachment@4.6.0
  - @labre/affine-block-bookmark@4.6.0
  - @labre/affine-block-edgeless-text@4.6.0
  - @labre/affine-block-embed@4.6.0
  - @labre/affine-block-frame@4.6.0
  - @labre/affine-block-image@4.6.0
  - @labre/affine-block-paragraph@4.6.0
  - @labre/affine-block-surface@4.6.0
  - @labre/affine-components@4.6.0
  - @labre/affine-ext-loader@4.6.0
  - @labre/affine-gfx-brush@4.6.0
  - @labre/affine-gfx-connector@4.6.0
  - @labre/affine-gfx-group@4.6.0
  - @labre/affine-gfx-mindmap@4.6.0
  - @labre/affine-gfx-note@4.6.0
  - @labre/affine-gfx-pointer@4.6.0
  - @labre/affine-gfx-shape@4.6.0
  - @labre/affine-gfx-text@4.6.0
  - @labre/affine-inline-link@4.6.0
  - @labre/affine-inline-preset@4.6.0
  - @labre/affine-model@4.6.0
  - @labre/affine-rich-text@4.6.0
  - @labre/affine-shared@4.6.0
  - @labre/affine-widget-edgeless-toolbar@4.6.0
  - @labre/affine-widget-linked-doc@4.6.0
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
  - @labre/affine-block-attachment@4.5.0
  - @labre/affine-block-bookmark@4.5.0
  - @labre/affine-block-edgeless-text@4.5.0
  - @labre/affine-block-embed@4.5.0
  - @labre/affine-block-frame@4.5.0
  - @labre/affine-block-image@4.5.0
  - @labre/affine-block-note@4.5.0
  - @labre/affine-block-paragraph@4.5.0
  - @labre/affine-block-surface@4.5.0
  - @labre/affine-components@4.5.0
  - @labre/affine-gfx-brush@4.5.0
  - @labre/affine-gfx-connector@4.5.0
  - @labre/affine-gfx-group@4.5.0
  - @labre/affine-gfx-mindmap@4.5.0
  - @labre/affine-gfx-note@4.5.0
  - @labre/affine-gfx-pointer@4.5.0
  - @labre/affine-gfx-shape@4.5.0
  - @labre/affine-gfx-text@4.5.0
  - @labre/affine-inline-link@4.5.0
  - @labre/affine-inline-preset@4.5.0
  - @labre/affine-rich-text@4.5.0
  - @labre/affine-widget-edgeless-toolbar@4.5.0
  - @labre/affine-widget-linked-doc@4.5.0
  - @labre/affine-ext-loader@4.5.0
  - @labre/affine-model@4.5.0
  - @labre/global@4.5.0
  - @labre/std@4.5.0
  - @labre/store@4.5.0

## 4.4.0

### Patch Changes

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

- Updated dependencies [1bd38b0]
- Updated dependencies [9416f0c]
- Updated dependencies [1bd38b0]
- Updated dependencies [fa1fb74]
- Updated dependencies [fa1fb74]
- Updated dependencies [fa1fb74]
- Updated dependencies [67c493b]
- Updated dependencies [098a74a]
- Updated dependencies [098a74a]
- Updated dependencies [53d49a9]
- Updated dependencies [67c493b]
- Updated dependencies [f7584b1]
- Updated dependencies [9416f0c]
- Updated dependencies [1bd38b0]
  - @labre/affine-block-attachment@4.4.0
  - @labre/affine-database-engine@4.4.0
  - @labre/affine-gfx-connector@4.4.0
  - @labre/affine-database-block@4.4.0
  - @labre/affine-components@4.4.0
  - @labre/std@4.4.0
  - @labre/affine-shared@4.4.0
  - @labre/affine-block-image@4.4.0
  - @labre/store@4.4.0
  - @labre/affine-block-embed@4.4.0
  - @labre/affine-block-bookmark@4.4.0
  - @labre/affine-block-surface@4.4.0
  - @labre/affine-block-frame@4.4.0
  - @labre/affine-gfx-mindmap@4.4.0
  - @labre/affine-widget-linked-doc@4.4.0
  - @labre/affine-gfx-note@4.4.0
  - @labre/affine-gfx-shape@4.4.0
  - @labre/affine-block-edgeless-text@4.4.0
  - @labre/affine-block-note@4.4.0
  - @labre/affine-block-paragraph@4.4.0
  - @labre/affine-gfx-brush@4.4.0
  - @labre/affine-gfx-group@4.4.0
  - @labre/affine-gfx-pointer@4.4.0
  - @labre/affine-gfx-text@4.4.0
  - @labre/affine-inline-link@4.4.0
  - @labre/affine-inline-preset@4.4.0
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
  - @labre/affine-block-edgeless-text@4.3.0
  - @labre/affine-block-embed@4.3.0
  - @labre/affine-block-frame@4.3.0
  - @labre/affine-block-image@4.3.0
  - @labre/affine-block-note@4.3.0
  - @labre/affine-block-paragraph@4.3.0
  - @labre/affine-block-surface@4.3.0
  - @labre/affine-database-block@4.3.0
  - @labre/affine-database-engine@4.3.0
  - @labre/affine-gfx-brush@4.3.0
  - @labre/affine-gfx-connector@4.3.0
  - @labre/affine-gfx-group@4.3.0
  - @labre/affine-gfx-mindmap@4.3.0
  - @labre/affine-gfx-note@4.3.0
  - @labre/affine-gfx-pointer@4.3.0
  - @labre/affine-gfx-shape@4.3.0
  - @labre/affine-gfx-text@4.3.0
  - @labre/affine-inline-link@4.3.0
  - @labre/affine-inline-preset@4.3.0
  - @labre/affine-rich-text@4.3.0
  - @labre/affine-widget-linked-doc@4.3.0
  - @labre/affine-ext-loader@4.3.0
  - @labre/affine-model@4.3.0
  - @labre/affine-shared@4.3.0
  - @labre/global@4.3.0
  - @labre/std@4.3.0
  - @labre/store@4.3.0

## 4.2.0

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
  - @labre/affine-widget-edgeless-toolbar@4.2.0
  - @labre/affine-gfx-shape@4.2.0
  - @labre/std@4.2.0
  - @labre/affine-shared@4.2.0
  - @labre/affine-components@4.2.0
  - @labre/affine-gfx-connector@4.2.0
  - @labre/affine-block-edgeless-text@4.2.0
  - @labre/affine-block-frame@4.2.0
  - @labre/affine-gfx-brush@4.2.0
  - @labre/affine-gfx-group@4.2.0
  - @labre/affine-gfx-mindmap@4.2.0
  - @labre/affine-gfx-note@4.2.0
  - @labre/affine-gfx-pointer@4.2.0
  - @labre/affine-gfx-text@4.2.0
  - @labre/affine-block-image@4.2.0
  - @labre/affine-block-attachment@4.2.0
  - @labre/affine-block-bookmark@4.2.0
  - @labre/affine-block-embed@4.2.0
  - @labre/affine-block-note@4.2.0
  - @labre/affine-block-paragraph@4.2.0
  - @labre/affine-block-surface@4.2.0
  - @labre/affine-inline-link@4.2.0
  - @labre/affine-inline-preset@4.2.0
  - @labre/affine-model@4.2.0
  - @labre/affine-rich-text@4.2.0
  - @labre/affine-widget-linked-doc@4.2.0
  - @labre/affine-ext-loader@4.2.0
  - @labre/global@4.2.0
  - @labre/store@4.2.0

## 4.1.0

### Minor Changes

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
  - @labre/affine-widget-edgeless-toolbar@4.1.0
  - @labre/affine-components@4.1.0
  - @labre/affine-block-frame@4.1.0
  - @labre/affine-gfx-brush@4.1.0
  - @labre/affine-gfx-connector@4.1.0
  - @labre/affine-gfx-pointer@4.1.0
  - @labre/affine-gfx-note@4.1.0
  - @labre/affine-gfx-mindmap@4.1.0
  - @labre/affine-gfx-shape@4.1.0
  - @labre/affine-block-note@4.1.0
  - @labre/affine-block-image@4.1.0
  - @labre/affine-shared@4.1.0
  - @labre/std@4.1.0
  - @labre/affine-block-embed@4.1.0
  - @labre/affine-block-surface@4.1.0
  - @labre/affine-block-edgeless-text@4.1.0
  - @labre/affine-gfx-group@4.1.0
  - @labre/affine-gfx-text@4.1.0
  - @labre/affine-block-attachment@4.1.0
  - @labre/affine-block-bookmark@4.1.0
  - @labre/affine-block-paragraph@4.1.0
  - @labre/affine-inline-link@4.1.0
  - @labre/affine-inline-preset@4.1.0
  - @labre/affine-rich-text@4.1.0
  - @labre/affine-widget-linked-doc@4.1.0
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
  - @labre/affine-block-embed@4.0.0
  - @labre/affine-shared@4.0.0
  - @labre/affine-database-engine@4.0.0
  - @labre/affine-block-attachment@4.0.0
  - @labre/affine-block-bookmark@4.0.0
  - @labre/affine-block-edgeless-text@4.0.0
  - @labre/affine-block-frame@4.0.0
  - @labre/affine-block-image@4.0.0
  - @labre/affine-block-note@4.0.0
  - @labre/affine-block-paragraph@4.0.0
  - @labre/affine-block-surface@4.0.0
  - @labre/affine-components@4.0.0
  - @labre/affine-database-block@4.0.0
  - @labre/affine-ext-loader@4.0.0
  - @labre/affine-gfx-brush@4.0.0
  - @labre/affine-gfx-connector@4.0.0
  - @labre/affine-gfx-group@4.0.0
  - @labre/affine-gfx-mindmap@4.0.0
  - @labre/affine-gfx-note@4.0.0
  - @labre/affine-gfx-pointer@4.0.0
  - @labre/affine-gfx-shape@4.0.0
  - @labre/affine-gfx-text@4.0.0
  - @labre/affine-inline-link@4.0.0
  - @labre/affine-inline-preset@4.0.0
  - @labre/affine-model@4.0.0
  - @labre/affine-rich-text@4.0.0
  - @labre/affine-widget-edgeless-toolbar@4.0.0
  - @labre/affine-widget-linked-doc@4.0.0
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
- Updated dependencies [d19e52a]
  - @labre/std@3.5.0
  - @labre/affine-shared@3.5.0
  - @labre/affine-components@3.5.0
  - @labre/affine-database-block@3.5.0
  - @labre/affine-database-engine@3.5.0
  - @labre/affine-gfx-text@3.5.0
  - @labre/affine-block-attachment@3.5.0
  - @labre/affine-block-bookmark@3.5.0
  - @labre/affine-block-edgeless-text@3.5.0
  - @labre/affine-block-embed@3.5.0
  - @labre/affine-block-frame@3.5.0
  - @labre/affine-block-image@3.5.0
  - @labre/affine-block-note@3.5.0
  - @labre/affine-block-paragraph@3.5.0
  - @labre/affine-block-surface@3.5.0
  - @labre/affine-gfx-brush@3.5.0
  - @labre/affine-gfx-connector@3.5.0
  - @labre/affine-gfx-group@3.5.0
  - @labre/affine-gfx-mindmap@3.5.0
  - @labre/affine-gfx-note@3.5.0
  - @labre/affine-gfx-pointer@3.5.0
  - @labre/affine-gfx-shape@3.5.0
  - @labre/affine-inline-link@3.5.0
  - @labre/affine-inline-preset@3.5.0
  - @labre/affine-model@3.5.0
  - @labre/affine-rich-text@3.5.0
  - @labre/affine-widget-edgeless-toolbar@3.5.0
  - @labre/affine-widget-linked-doc@3.5.0
  - @labre/affine-ext-loader@3.5.0
  - @labre/global@3.5.0
  - @labre/store@3.5.0

## 3.4.0

### Patch Changes

- Updated dependencies [f0ccba0]
  - @labre/affine-components@3.4.0
  - @labre/affine-block-attachment@3.4.0
  - @labre/affine-block-bookmark@3.4.0
  - @labre/affine-block-edgeless-text@3.4.0
  - @labre/affine-block-embed@3.4.0
  - @labre/affine-block-frame@3.4.0
  - @labre/affine-block-image@3.4.0
  - @labre/affine-block-note@3.4.0
  - @labre/affine-block-paragraph@3.4.0
  - @labre/affine-block-surface@3.4.0
  - @labre/affine-database-block@3.4.0
  - @labre/affine-database-engine@3.4.0
  - @labre/affine-gfx-brush@3.4.0
  - @labre/affine-gfx-connector@3.4.0
  - @labre/affine-gfx-group@3.4.0
  - @labre/affine-gfx-mindmap@3.4.0
  - @labre/affine-gfx-note@3.4.0
  - @labre/affine-gfx-pointer@3.4.0
  - @labre/affine-gfx-shape@3.4.0
  - @labre/affine-gfx-text@3.4.0
  - @labre/affine-inline-link@3.4.0
  - @labre/affine-inline-preset@3.4.0
  - @labre/affine-rich-text@3.4.0
  - @labre/affine-widget-edgeless-toolbar@3.4.0
  - @labre/affine-widget-linked-doc@3.4.0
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
  - @labre/affine-block-edgeless-text@3.3.0
  - @labre/affine-block-embed@3.3.0
  - @labre/affine-block-frame@3.3.0
  - @labre/affine-block-image@3.3.0
  - @labre/affine-block-note@3.3.0
  - @labre/affine-block-paragraph@3.3.0
  - @labre/affine-block-surface@3.3.0
  - @labre/affine-components@3.3.0
  - @labre/affine-database-block@3.3.0
  - @labre/affine-database-engine@3.3.0
  - @labre/affine-gfx-brush@3.3.0
  - @labre/affine-gfx-connector@3.3.0
  - @labre/affine-gfx-group@3.3.0
  - @labre/affine-gfx-mindmap@3.3.0
  - @labre/affine-gfx-note@3.3.0
  - @labre/affine-gfx-pointer@3.3.0
  - @labre/affine-gfx-shape@3.3.0
  - @labre/affine-gfx-text@3.3.0
  - @labre/affine-inline-link@3.3.0
  - @labre/affine-inline-preset@3.3.0
  - @labre/affine-model@3.3.0
  - @labre/affine-rich-text@3.3.0
  - @labre/affine-widget-edgeless-toolbar@3.3.0
  - @labre/affine-widget-linked-doc@3.3.0
  - @labre/affine-ext-loader@3.3.0
  - @labre/global@3.3.0
  - @labre/store@3.3.0

## 3.2.0

### Patch Changes

- @labre/affine-block-attachment@3.2.0
- @labre/affine-block-bookmark@3.2.0
- @labre/affine-block-edgeless-text@3.2.0
- @labre/affine-block-embed@3.2.0
- @labre/affine-block-frame@3.2.0
- @labre/affine-block-image@3.2.0
- @labre/affine-block-note@3.2.0
- @labre/affine-block-paragraph@3.2.0
- @labre/affine-block-surface@3.2.0
- @labre/affine-components@3.2.0
- @labre/affine-database-block@3.2.0
- @labre/affine-database-engine@3.2.0
- @labre/affine-ext-loader@3.2.0
- @labre/affine-gfx-brush@3.2.0
- @labre/affine-gfx-connector@3.2.0
- @labre/affine-gfx-group@3.2.0
- @labre/affine-gfx-mindmap@3.2.0
- @labre/affine-gfx-note@3.2.0
- @labre/affine-gfx-pointer@3.2.0
- @labre/affine-gfx-shape@3.2.0
- @labre/affine-gfx-text@3.2.0
- @labre/affine-inline-link@3.2.0
- @labre/affine-inline-preset@3.2.0
- @labre/affine-model@3.2.0
- @labre/affine-rich-text@3.2.0
- @labre/affine-shared@3.2.0
- @labre/affine-widget-edgeless-toolbar@3.2.0
- @labre/affine-widget-linked-doc@3.2.0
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
  - @labre/affine-block-edgeless-text@3.1.0
  - @labre/affine-block-embed@3.1.0
  - @labre/affine-block-frame@3.1.0
  - @labre/affine-block-image@3.1.0
  - @labre/affine-block-note@3.1.0
  - @labre/affine-block-paragraph@3.1.0
  - @labre/affine-block-surface@3.1.0
  - @labre/affine-components@3.1.0
  - @labre/affine-database-block@3.1.0
  - @labre/affine-database-engine@3.1.0
  - @labre/affine-gfx-brush@3.1.0
  - @labre/affine-gfx-connector@3.1.0
  - @labre/affine-gfx-group@3.1.0
  - @labre/affine-gfx-mindmap@3.1.0
  - @labre/affine-gfx-note@3.1.0
  - @labre/affine-gfx-pointer@3.1.0
  - @labre/affine-gfx-shape@3.1.0
  - @labre/affine-gfx-text@3.1.0
  - @labre/affine-inline-link@3.1.0
  - @labre/affine-inline-preset@3.1.0
  - @labre/affine-rich-text@3.1.0
  - @labre/affine-widget-linked-doc@3.1.0
  - @labre/affine-ext-loader@3.1.0
  - @labre/affine-model@3.1.0
  - @labre/global@3.1.0
  - @labre/std@3.1.0
  - @labre/store@3.1.0

## 3.0.0

### Patch Changes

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
  - @labre/affine-gfx-mindmap@3.0.0
  - @labre/affine-gfx-note@3.0.0
  - @labre/affine-block-edgeless-text@3.0.0
  - @labre/affine-block-frame@3.0.0
  - @labre/affine-block-note@3.0.0
  - @labre/affine-block-surface@3.0.0
  - @labre/affine-database-block@3.0.0
  - @labre/affine-database-engine@3.0.0
  - @labre/affine-gfx-brush@3.0.0
  - @labre/affine-gfx-connector@3.0.0
  - @labre/affine-gfx-group@3.0.0
  - @labre/affine-gfx-pointer@3.0.0
  - @labre/affine-gfx-shape@3.0.0
  - @labre/affine-gfx-text@3.0.0
  - @labre/affine-inline-link@3.0.0
  - @labre/affine-rich-text@3.0.0
  - @labre/affine-widget-edgeless-toolbar@3.0.0
  - @labre/affine-widget-linked-doc@3.0.0
  - @labre/affine-ext-loader@3.0.0
  - @labre/affine-model@3.0.0
  - @labre/std@3.0.0
  - @labre/store@3.0.0

## 2.5.0

### Patch Changes

- @labre/affine-block-attachment@2.5.0
- @labre/affine-block-bookmark@2.5.0
- @labre/affine-block-edgeless-text@2.5.0
- @labre/affine-block-embed@2.5.0
- @labre/affine-block-frame@2.5.0
- @labre/affine-block-image@2.5.0
- @labre/affine-block-note@2.5.0
- @labre/affine-block-paragraph@2.5.0
- @labre/affine-block-surface@2.5.0
- @labre/affine-components@2.5.0
- @labre/affine-database-block@2.5.0
- @labre/affine-database-engine@2.5.0
- @labre/affine-ext-loader@2.5.0
- @labre/affine-gfx-brush@2.5.0
- @labre/affine-gfx-connector@2.5.0
- @labre/affine-gfx-group@2.5.0
- @labre/affine-gfx-mindmap@2.5.0
- @labre/affine-gfx-note@2.5.0
- @labre/affine-gfx-pointer@2.5.0
- @labre/affine-gfx-shape@2.5.0
- @labre/affine-gfx-text@2.5.0
- @labre/affine-inline-link@2.5.0
- @labre/affine-inline-preset@2.5.0
- @labre/affine-model@2.5.0
- @labre/affine-rich-text@2.5.0
- @labre/affine-shared@2.5.0
- @labre/affine-widget-edgeless-toolbar@2.5.0
- @labre/affine-widget-linked-doc@2.5.0
- @labre/global@2.5.0
- @labre/std@2.5.0
- @labre/store@2.5.0

## 2.4.1

### Patch Changes

- @labre/affine-block-attachment@2.4.1
- @labre/affine-block-bookmark@2.4.1
- @labre/affine-block-edgeless-text@2.4.1
- @labre/affine-block-embed@2.4.1
- @labre/affine-block-frame@2.4.1
- @labre/affine-block-image@2.4.1
- @labre/affine-block-note@2.4.1
- @labre/affine-block-paragraph@2.4.1
- @labre/affine-block-surface@2.4.1
- @labre/affine-components@2.4.1
- @labre/affine-database-block@2.4.1
- @labre/affine-database-engine@2.4.1
- @labre/affine-ext-loader@2.4.1
- @labre/affine-gfx-brush@2.4.1
- @labre/affine-gfx-connector@2.4.1
- @labre/affine-gfx-group@2.4.1
- @labre/affine-gfx-mindmap@2.4.1
- @labre/affine-gfx-note@2.4.1
- @labre/affine-gfx-pointer@2.4.1
- @labre/affine-gfx-shape@2.4.1
- @labre/affine-gfx-text@2.4.1
- @labre/affine-inline-link@2.4.1
- @labre/affine-inline-preset@2.4.1
- @labre/affine-model@2.4.1
- @labre/affine-rich-text@2.4.1
- @labre/affine-shared@2.4.1
- @labre/affine-widget-edgeless-toolbar@2.4.1
- @labre/affine-widget-linked-doc@2.4.1
- @labre/global@2.4.1
- @labre/std@2.4.1
- @labre/store@2.4.1

## 2.4.0

### Patch Changes

- @labre/affine-block-attachment@2.4.0
- @labre/affine-block-bookmark@2.4.0
- @labre/affine-block-edgeless-text@2.4.0
- @labre/affine-block-embed@2.4.0
- @labre/affine-block-frame@2.4.0
- @labre/affine-block-image@2.4.0
- @labre/affine-block-note@2.4.0
- @labre/affine-block-paragraph@2.4.0
- @labre/affine-block-surface@2.4.0
- @labre/affine-components@2.4.0
- @labre/affine-database-block@2.4.0
- @labre/affine-database-engine@2.4.0
- @labre/affine-ext-loader@2.4.0
- @labre/affine-gfx-brush@2.4.0
- @labre/affine-gfx-connector@2.4.0
- @labre/affine-gfx-group@2.4.0
- @labre/affine-gfx-mindmap@2.4.0
- @labre/affine-gfx-note@2.4.0
- @labre/affine-gfx-pointer@2.4.0
- @labre/affine-gfx-shape@2.4.0
- @labre/affine-gfx-text@2.4.0
- @labre/affine-inline-link@2.4.0
- @labre/affine-inline-preset@2.4.0
- @labre/affine-model@2.4.0
- @labre/affine-rich-text@2.4.0
- @labre/affine-shared@2.4.0
- @labre/affine-widget-edgeless-toolbar@2.4.0
- @labre/affine-widget-linked-doc@2.4.0
- @labre/global@2.4.0
- @labre/std@2.4.0
- @labre/store@2.4.0

## 2.3.3

### Patch Changes

- @labre/affine-block-attachment@2.3.3
- @labre/affine-block-bookmark@2.3.3
- @labre/affine-block-edgeless-text@2.3.3
- @labre/affine-block-embed@2.3.3
- @labre/affine-block-frame@2.3.3
- @labre/affine-block-image@2.3.3
- @labre/affine-block-note@2.3.3
- @labre/affine-block-paragraph@2.3.3
- @labre/affine-block-surface@2.3.3
- @labre/affine-components@2.3.3
- @labre/affine-database-block@2.3.3
- @labre/affine-database-engine@2.3.3
- @labre/affine-ext-loader@2.3.3
- @labre/affine-gfx-brush@2.3.3
- @labre/affine-gfx-connector@2.3.3
- @labre/affine-gfx-group@2.3.3
- @labre/affine-gfx-mindmap@2.3.3
- @labre/affine-gfx-note@2.3.3
- @labre/affine-gfx-pointer@2.3.3
- @labre/affine-gfx-shape@2.3.3
- @labre/affine-gfx-text@2.3.3
- @labre/affine-inline-link@2.3.3
- @labre/affine-inline-preset@2.3.3
- @labre/affine-model@2.3.3
- @labre/affine-rich-text@2.3.3
- @labre/affine-shared@2.3.3
- @labre/affine-widget-edgeless-toolbar@2.3.3
- @labre/affine-widget-linked-doc@2.3.3
- @labre/global@2.3.3
- @labre/std@2.3.3
- @labre/store@2.3.3

## 2.3.2

### Patch Changes

- @labre/affine-block-attachment@2.3.2
- @labre/affine-block-bookmark@2.3.2
- @labre/affine-block-edgeless-text@2.3.2
- @labre/affine-block-embed@2.3.2
- @labre/affine-block-frame@2.3.2
- @labre/affine-block-image@2.3.2
- @labre/affine-block-note@2.3.2
- @labre/affine-block-paragraph@2.3.2
- @labre/affine-block-surface@2.3.2
- @labre/affine-components@2.3.2
- @labre/affine-database-block@2.3.2
- @labre/affine-database-engine@2.3.2
- @labre/affine-ext-loader@2.3.2
- @labre/affine-gfx-brush@2.3.2
- @labre/affine-gfx-connector@2.3.2
- @labre/affine-gfx-group@2.3.2
- @labre/affine-gfx-mindmap@2.3.2
- @labre/affine-gfx-note@2.3.2
- @labre/affine-gfx-pointer@2.3.2
- @labre/affine-gfx-shape@2.3.2
- @labre/affine-gfx-text@2.3.2
- @labre/affine-inline-link@2.3.2
- @labre/affine-inline-preset@2.3.2
- @labre/affine-model@2.3.2
- @labre/affine-rich-text@2.3.2
- @labre/affine-shared@2.3.2
- @labre/affine-widget-edgeless-toolbar@2.3.2
- @labre/affine-widget-linked-doc@2.3.2
- @labre/global@2.3.2
- @labre/std@2.3.2
- @labre/store@2.3.2

## 2.3.1

### Patch Changes

- @labre/affine-block-attachment@2.3.1
- @labre/affine-block-bookmark@2.3.1
- @labre/affine-block-edgeless-text@2.3.1
- @labre/affine-block-embed@2.3.1
- @labre/affine-block-frame@2.3.1
- @labre/affine-block-image@2.3.1
- @labre/affine-block-note@2.3.1
- @labre/affine-block-paragraph@2.3.1
- @labre/affine-block-surface@2.3.1
- @labre/affine-components@2.3.1
- @labre/affine-database-block@2.3.1
- @labre/affine-database-engine@2.3.1
- @labre/affine-ext-loader@2.3.1
- @labre/affine-gfx-brush@2.3.1
- @labre/affine-gfx-connector@2.3.1
- @labre/affine-gfx-group@2.3.1
- @labre/affine-gfx-mindmap@2.3.1
- @labre/affine-gfx-note@2.3.1
- @labre/affine-gfx-pointer@2.3.1
- @labre/affine-gfx-shape@2.3.1
- @labre/affine-gfx-text@2.3.1
- @labre/affine-inline-link@2.3.1
- @labre/affine-inline-preset@2.3.1
- @labre/affine-model@2.3.1
- @labre/affine-rich-text@2.3.1
- @labre/affine-shared@2.3.1
- @labre/affine-widget-edgeless-toolbar@2.3.1
- @labre/affine-widget-linked-doc@2.3.1
- @labre/global@2.3.1
- @labre/std@2.3.1
- @labre/store@2.3.1

## 2.3.0

### Patch Changes

- @labre/affine-block-attachment@2.3.0
- @labre/affine-block-bookmark@2.3.0
- @labre/affine-block-edgeless-text@2.3.0
- @labre/affine-block-embed@2.3.0
- @labre/affine-block-frame@2.3.0
- @labre/affine-block-image@2.3.0
- @labre/affine-block-note@2.3.0
- @labre/affine-block-paragraph@2.3.0
- @labre/affine-block-surface@2.3.0
- @labre/affine-components@2.3.0
- @labre/affine-database-block@2.3.0
- @labre/affine-database-engine@2.3.0
- @labre/affine-ext-loader@2.3.0
- @labre/affine-gfx-brush@2.3.0
- @labre/affine-gfx-connector@2.3.0
- @labre/affine-gfx-group@2.3.0
- @labre/affine-gfx-mindmap@2.3.0
- @labre/affine-gfx-note@2.3.0
- @labre/affine-gfx-pointer@2.3.0
- @labre/affine-gfx-shape@2.3.0
- @labre/affine-gfx-text@2.3.0
- @labre/affine-inline-link@2.3.0
- @labre/affine-inline-preset@2.3.0
- @labre/affine-model@2.3.0
- @labre/affine-rich-text@2.3.0
- @labre/affine-shared@2.3.0
- @labre/affine-widget-edgeless-toolbar@2.3.0
- @labre/affine-widget-linked-doc@2.3.0
- @labre/global@2.3.0
- @labre/std@2.3.0
- @labre/store@2.3.0

## 2.2.1

### Patch Changes

- @labre/affine-block-attachment@2.2.1
- @labre/affine-block-bookmark@2.2.1
- @labre/affine-block-edgeless-text@2.2.1
- @labre/affine-block-embed@2.2.1
- @labre/affine-block-frame@2.2.1
- @labre/affine-block-image@2.2.1
- @labre/affine-block-note@2.2.1
- @labre/affine-block-paragraph@2.2.1
- @labre/affine-block-surface@2.2.1
- @labre/affine-components@2.2.1
- @labre/affine-database-block@2.2.1
- @labre/affine-database-engine@2.2.1
- @labre/affine-ext-loader@2.2.1
- @labre/affine-gfx-brush@2.2.1
- @labre/affine-gfx-connector@2.2.1
- @labre/affine-gfx-group@2.2.1
- @labre/affine-gfx-mindmap@2.2.1
- @labre/affine-gfx-note@2.2.1
- @labre/affine-gfx-pointer@2.2.1
- @labre/affine-gfx-shape@2.2.1
- @labre/affine-gfx-text@2.2.1
- @labre/affine-inline-link@2.2.1
- @labre/affine-inline-preset@2.2.1
- @labre/affine-model@2.2.1
- @labre/affine-rich-text@2.2.1
- @labre/affine-shared@2.2.1
- @labre/affine-widget-edgeless-toolbar@2.2.1
- @labre/affine-widget-linked-doc@2.2.1
- @labre/global@2.2.1
- @labre/std@2.2.1
- @labre/store@2.2.1

## 2.2.0

### Patch Changes

- @labre/affine-block-attachment@2.2.0
- @labre/affine-block-bookmark@2.2.0
- @labre/affine-block-edgeless-text@2.2.0
- @labre/affine-block-embed@2.2.0
- @labre/affine-block-frame@2.2.0
- @labre/affine-block-image@2.2.0
- @labre/affine-block-note@2.2.0
- @labre/affine-block-paragraph@2.2.0
- @labre/affine-block-surface@2.2.0
- @labre/affine-components@2.2.0
- @labre/affine-database-block@2.2.0
- @labre/affine-database-engine@2.2.0
- @labre/affine-ext-loader@2.2.0
- @labre/affine-gfx-brush@2.2.0
- @labre/affine-gfx-connector@2.2.0
- @labre/affine-gfx-group@2.2.0
- @labre/affine-gfx-mindmap@2.2.0
- @labre/affine-gfx-note@2.2.0
- @labre/affine-gfx-pointer@2.2.0
- @labre/affine-gfx-shape@2.2.0
- @labre/affine-gfx-text@2.2.0
- @labre/affine-inline-link@2.2.0
- @labre/affine-inline-preset@2.2.0
- @labre/affine-model@2.2.0
- @labre/affine-rich-text@2.2.0
- @labre/affine-shared@2.2.0
- @labre/affine-widget-edgeless-toolbar@2.2.0
- @labre/affine-widget-linked-doc@2.2.0
- @labre/global@2.2.0
- @labre/std@2.2.0
- @labre/store@2.2.0

## 2.1.3

### Patch Changes

- @labre/affine-block-attachment@2.1.3
- @labre/affine-block-bookmark@2.1.3
- @labre/affine-block-edgeless-text@2.1.3
- @labre/affine-block-embed@2.1.3
- @labre/affine-block-frame@2.1.3
- @labre/affine-block-image@2.1.3
- @labre/affine-block-note@2.1.3
- @labre/affine-block-paragraph@2.1.3
- @labre/affine-block-surface@2.1.3
- @labre/affine-components@2.1.3
- @labre/affine-database-block@2.1.3
- @labre/affine-database-engine@2.1.3
- @labre/affine-ext-loader@2.1.3
- @labre/affine-gfx-brush@2.1.3
- @labre/affine-gfx-connector@2.1.3
- @labre/affine-gfx-group@2.1.3
- @labre/affine-gfx-mindmap@2.1.3
- @labre/affine-gfx-note@2.1.3
- @labre/affine-gfx-pointer@2.1.3
- @labre/affine-gfx-shape@2.1.3
- @labre/affine-gfx-text@2.1.3
- @labre/affine-inline-link@2.1.3
- @labre/affine-inline-preset@2.1.3
- @labre/affine-model@2.1.3
- @labre/affine-rich-text@2.1.3
- @labre/affine-shared@2.1.3
- @labre/affine-widget-edgeless-toolbar@2.1.3
- @labre/affine-widget-linked-doc@2.1.3
- @labre/global@2.1.3
- @labre/std@2.1.3
- @labre/store@2.1.3

## 2.1.2

### Patch Changes

- @labre/affine-block-attachment@2.1.2
- @labre/affine-block-bookmark@2.1.2
- @labre/affine-block-edgeless-text@2.1.2
- @labre/affine-block-embed@2.1.2
- @labre/affine-block-frame@2.1.2
- @labre/affine-block-image@2.1.2
- @labre/affine-block-note@2.1.2
- @labre/affine-block-paragraph@2.1.2
- @labre/affine-block-surface@2.1.2
- @labre/affine-components@2.1.2
- @labre/affine-database-block@2.1.2
- @labre/affine-database-engine@2.1.2
- @labre/affine-ext-loader@2.1.2
- @labre/affine-gfx-brush@2.1.2
- @labre/affine-gfx-connector@2.1.2
- @labre/affine-gfx-group@2.1.2
- @labre/affine-gfx-mindmap@2.1.2
- @labre/affine-gfx-note@2.1.2
- @labre/affine-gfx-pointer@2.1.2
- @labre/affine-gfx-shape@2.1.2
- @labre/affine-gfx-text@2.1.2
- @labre/affine-inline-link@2.1.2
- @labre/affine-inline-preset@2.1.2
- @labre/affine-model@2.1.2
- @labre/affine-rich-text@2.1.2
- @labre/affine-shared@2.1.2
- @labre/affine-widget-edgeless-toolbar@2.1.2
- @labre/affine-widget-linked-doc@2.1.2
- @labre/global@2.1.2
- @labre/std@2.1.2
- @labre/store@2.1.2

## 2.1.1

### Patch Changes

- @labre/affine-block-attachment@2.1.1
- @labre/affine-block-bookmark@2.1.1
- @labre/affine-block-edgeless-text@2.1.1
- @labre/affine-block-embed@2.1.1
- @labre/affine-block-frame@2.1.1
- @labre/affine-block-image@2.1.1
- @labre/affine-block-note@2.1.1
- @labre/affine-block-paragraph@2.1.1
- @labre/affine-block-surface@2.1.1
- @labre/affine-components@2.1.1
- @labre/affine-database-block@2.1.1
- @labre/affine-database-engine@2.1.1
- @labre/affine-ext-loader@2.1.1
- @labre/affine-gfx-brush@2.1.1
- @labre/affine-gfx-connector@2.1.1
- @labre/affine-gfx-group@2.1.1
- @labre/affine-gfx-mindmap@2.1.1
- @labre/affine-gfx-note@2.1.1
- @labre/affine-gfx-pointer@2.1.1
- @labre/affine-gfx-shape@2.1.1
- @labre/affine-gfx-text@2.1.1
- @labre/affine-inline-link@2.1.1
- @labre/affine-inline-preset@2.1.1
- @labre/affine-model@2.1.1
- @labre/affine-rich-text@2.1.1
- @labre/affine-shared@2.1.1
- @labre/affine-widget-edgeless-toolbar@2.1.1
- @labre/affine-widget-linked-doc@2.1.1
- @labre/global@2.1.1
- @labre/std@2.1.1
- @labre/store@2.1.1

## 2.1.0

### Patch Changes

- @labre/affine-block-attachment@2.1.0
- @labre/affine-block-bookmark@2.1.0
- @labre/affine-block-edgeless-text@2.1.0
- @labre/affine-block-embed@2.1.0
- @labre/affine-block-frame@2.1.0
- @labre/affine-block-image@2.1.0
- @labre/affine-block-note@2.1.0
- @labre/affine-block-paragraph@2.1.0
- @labre/affine-block-surface@2.1.0
- @labre/affine-components@2.1.0
- @labre/affine-database-block@2.1.0
- @labre/affine-database-engine@2.1.0
- @labre/affine-ext-loader@2.1.0
- @labre/affine-gfx-brush@2.1.0
- @labre/affine-gfx-connector@2.1.0
- @labre/affine-gfx-group@2.1.0
- @labre/affine-gfx-mindmap@2.1.0
- @labre/affine-gfx-note@2.1.0
- @labre/affine-gfx-pointer@2.1.0
- @labre/affine-gfx-shape@2.1.0
- @labre/affine-gfx-text@2.1.0
- @labre/affine-inline-link@2.1.0
- @labre/affine-inline-preset@2.1.0
- @labre/affine-model@2.1.0
- @labre/affine-rich-text@2.1.0
- @labre/affine-shared@2.1.0
- @labre/affine-widget-edgeless-toolbar@2.1.0
- @labre/affine-widget-linked-doc@2.1.0
- @labre/global@2.1.0
- @labre/std@2.1.0
- @labre/store@2.1.0

## 2.0.1

### Patch Changes

- @labre/affine-block-attachment@2.0.1
- @labre/affine-block-bookmark@2.0.1
- @labre/affine-block-edgeless-text@2.0.1
- @labre/affine-block-embed@2.0.1
- @labre/affine-block-frame@2.0.1
- @labre/affine-block-image@2.0.1
- @labre/affine-block-note@2.0.1
- @labre/affine-block-paragraph@2.0.1
- @labre/affine-block-surface@2.0.1
- @labre/affine-components@2.0.1
- @labre/affine-database-block@2.0.1
- @labre/affine-database-engine@2.0.1
- @labre/affine-ext-loader@2.0.1
- @labre/affine-gfx-brush@2.0.1
- @labre/affine-gfx-connector@2.0.1
- @labre/affine-gfx-group@2.0.1
- @labre/affine-gfx-mindmap@2.0.1
- @labre/affine-gfx-note@2.0.1
- @labre/affine-gfx-pointer@2.0.1
- @labre/affine-gfx-shape@2.0.1
- @labre/affine-gfx-text@2.0.1
- @labre/affine-inline-link@2.0.1
- @labre/affine-inline-preset@2.0.1
- @labre/affine-model@2.0.1
- @labre/affine-rich-text@2.0.1
- @labre/affine-shared@2.0.1
- @labre/affine-widget-edgeless-toolbar@2.0.1
- @labre/affine-widget-linked-doc@2.0.1
- @labre/global@2.0.1
- @labre/std@2.0.1
- @labre/store@2.0.1

## 2.0.0

### Patch Changes

- @labre/affine-block-attachment@2.0.0
- @labre/affine-block-bookmark@2.0.0
- @labre/affine-block-edgeless-text@2.0.0
- @labre/affine-block-embed@2.0.0
- @labre/affine-block-frame@2.0.0
- @labre/affine-block-image@2.0.0
- @labre/affine-block-note@2.0.0
- @labre/affine-block-paragraph@2.0.0
- @labre/affine-block-surface@2.0.0
- @labre/affine-components@2.0.0
- @labre/affine-database-block@2.0.0
- @labre/affine-database-engine@2.0.0
- @labre/affine-ext-loader@2.0.0
- @labre/affine-gfx-brush@2.0.0
- @labre/affine-gfx-connector@2.0.0
- @labre/affine-gfx-group@2.0.0
- @labre/affine-gfx-mindmap@2.0.0
- @labre/affine-gfx-note@2.0.0
- @labre/affine-gfx-pointer@2.0.0
- @labre/affine-gfx-shape@2.0.0
- @labre/affine-gfx-text@2.0.0
- @labre/affine-inline-link@2.0.0
- @labre/affine-inline-preset@2.0.0
- @labre/affine-model@2.0.0
- @labre/affine-rich-text@2.0.0
- @labre/affine-shared@2.0.0
- @labre/affine-widget-edgeless-toolbar@2.0.0
- @labre/affine-widget-linked-doc@2.0.0
- @labre/global@2.0.0
- @labre/std@2.0.0
- @labre/store@2.0.0

## 1.1.0

### Patch Changes

- @labre/affine-block-attachment@1.1.0
- @labre/affine-block-bookmark@1.1.0
- @labre/affine-block-edgeless-text@1.1.0
- @labre/affine-block-embed@1.1.0
- @labre/affine-block-frame@1.1.0
- @labre/affine-block-image@1.1.0
- @labre/affine-block-note@1.1.0
- @labre/affine-block-paragraph@1.1.0
- @labre/affine-block-surface@1.1.0
- @labre/affine-components@1.1.0
- @labre/affine-database-block@1.1.0
- @labre/affine-database-engine@1.1.0
- @labre/affine-ext-loader@1.1.0
- @labre/affine-gfx-brush@1.1.0
- @labre/affine-gfx-connector@1.1.0
- @labre/affine-gfx-group@1.1.0
- @labre/affine-gfx-mindmap@1.1.0
- @labre/affine-gfx-note@1.1.0
- @labre/affine-gfx-pointer@1.1.0
- @labre/affine-gfx-shape@1.1.0
- @labre/affine-gfx-text@1.1.0
- @labre/affine-inline-link@1.1.0
- @labre/affine-inline-preset@1.1.0
- @labre/affine-model@1.1.0
- @labre/affine-rich-text@1.1.0
- @labre/affine-shared@1.1.0
- @labre/affine-widget-edgeless-toolbar@1.1.0
- @labre/affine-widget-linked-doc@1.1.0
- @labre/global@1.1.0
- @labre/std@1.1.0
- @labre/store@1.1.0

## 1.0.0

### Patch Changes

- @labre/affine-block-attachment@1.0.0
- @labre/affine-block-bookmark@1.0.0
- @labre/affine-block-edgeless-text@1.0.0
- @labre/affine-block-embed@1.0.0
- @labre/affine-block-frame@1.0.0
- @labre/affine-block-image@1.0.0
- @labre/affine-block-note@1.0.0
- @labre/affine-block-paragraph@1.0.0
- @labre/affine-block-surface@1.0.0
- @labre/affine-components@1.0.0
- @labre/affine-database-block@1.0.0
- @labre/affine-database-engine@1.0.0
- @labre/affine-ext-loader@1.0.0
- @labre/affine-gfx-brush@1.0.0
- @labre/affine-gfx-connector@1.0.0
- @labre/affine-gfx-group@1.0.0
- @labre/affine-gfx-mindmap@1.0.0
- @labre/affine-gfx-note@1.0.0
- @labre/affine-gfx-pointer@1.0.0
- @labre/affine-gfx-shape@1.0.0
- @labre/affine-gfx-text@1.0.0
- @labre/affine-inline-link@1.0.0
- @labre/affine-inline-preset@1.0.0
- @labre/affine-model@1.0.0
- @labre/affine-rich-text@1.0.0
- @labre/affine-shared@1.0.0
- @labre/affine-widget-edgeless-toolbar@1.0.0
- @labre/affine-widget-linked-doc@1.0.0
- @labre/global@1.0.0
- @labre/std@1.0.0
- @labre/store@1.0.0

## 0.61.0

### Patch Changes

- @labre/affine-gfx-mindmap@0.61.0
- @labre/affine-block-attachment@0.61.0
- @labre/affine-block-bookmark@0.61.0
- @labre/affine-block-database@0.61.0
- @labre/affine-block-edgeless-text@0.61.0
- @labre/affine-block-embed@0.61.0
- @labre/affine-block-frame@0.61.0
- @labre/affine-block-image@0.61.0
- @labre/affine-block-note@0.61.0
- @labre/affine-block-paragraph@0.61.0
- @labre/affine-block-surface@0.61.0
- @labre/affine-components@0.61.0
- @labre/data-view@0.61.0
- @labre/affine-ext-loader@0.61.0
- @labre/affine-gfx-brush@0.61.0
- @labre/affine-gfx-connector@0.61.0
- @labre/affine-gfx-group@0.61.0
- @labre/affine-gfx-note@0.61.0
- @labre/affine-gfx-pointer@0.61.0
- @labre/affine-gfx-shape@0.61.0
- @labre/affine-gfx-text@0.61.0
- @labre/affine-inline-link@0.61.0
- @labre/affine-inline-preset@0.61.0
- @labre/affine-model@0.61.0
- @labre/affine-rich-text@0.61.0
- @labre/affine-shared@0.61.0
- @labre/affine-widget-edgeless-toolbar@0.61.0
- @labre/affine-widget-linked-doc@0.61.0
- @labre/global@0.61.0
- @labre/std@0.61.0
- @labre/store@0.61.0

## 0.60.0

### Patch Changes

- @labre/affine-block-attachment@0.60.0
- @labre/affine-block-bookmark@0.60.0
- @labre/affine-block-database@0.60.0
- @labre/affine-block-edgeless-text@0.60.0
- @labre/affine-block-embed@0.60.0
- @labre/affine-block-frame@0.60.0
- @labre/affine-block-image@0.60.0
- @labre/affine-block-note@0.60.0
- @labre/affine-block-paragraph@0.60.0
- @labre/affine-block-surface@0.60.0
- @labre/affine-components@0.60.0
- @labre/data-view@0.60.0
- @labre/affine-ext-loader@0.60.0
- @labre/affine-gfx-brush@0.60.0
- @labre/affine-gfx-connector@0.60.0
- @labre/affine-gfx-group@0.60.0
- @labre/affine-gfx-mindmap@0.60.0
- @labre/affine-gfx-note@0.60.0
- @labre/affine-gfx-pointer@0.60.0
- @labre/affine-gfx-shape@0.60.0
- @labre/affine-gfx-text@0.60.0
- @labre/affine-inline-link@0.60.0
- @labre/affine-inline-preset@0.60.0
- @labre/affine-model@0.60.0
- @labre/affine-rich-text@0.60.0
- @labre/affine-shared@0.60.0
- @labre/affine-widget-edgeless-toolbar@0.60.0
- @labre/affine-widget-linked-doc@0.60.0
- @labre/global@0.60.0
- @labre/std@0.60.0
- @labre/store@0.60.0

## 0.59.0

### Patch Changes

- Updated dependencies [8c10a71]
  - @labre/data-view@0.59.0
  - @labre/affine-block-database@0.59.0
  - @labre/affine-block-note@0.59.0
  - @labre/affine-block-attachment@0.59.0
  - @labre/affine-block-bookmark@0.59.0
  - @labre/affine-block-edgeless-text@0.59.0
  - @labre/affine-block-embed@0.59.0
  - @labre/affine-block-frame@0.59.0
  - @labre/affine-block-image@0.59.0
  - @labre/affine-block-paragraph@0.59.0
  - @labre/affine-block-surface@0.59.0
  - @labre/affine-components@0.59.0
  - @labre/affine-ext-loader@0.59.0
  - @labre/affine-gfx-brush@0.59.0
  - @labre/affine-gfx-connector@0.59.0
  - @labre/affine-gfx-group@0.59.0
  - @labre/affine-gfx-mindmap@0.59.0
  - @labre/affine-gfx-note@0.59.0
  - @labre/affine-gfx-pointer@0.59.0
  - @labre/affine-gfx-shape@0.59.0
  - @labre/affine-gfx-text@0.59.0
  - @labre/affine-inline-link@0.59.0
  - @labre/affine-inline-preset@0.59.0
  - @labre/affine-model@0.59.0
  - @labre/affine-rich-text@0.59.0
  - @labre/affine-shared@0.59.0
  - @labre/affine-widget-edgeless-toolbar@0.59.0
  - @labre/affine-widget-linked-doc@0.59.0
  - @labre/global@0.59.0
  - @labre/std@0.59.0
  - @labre/store@0.59.0

## 0.58.0

### Patch Changes

- @labre/affine-block-note@0.57.0
- @labre/affine-block-database@0.57.0
- @labre/affine-block-attachment@0.57.0
- @labre/affine-block-bookmark@0.57.0
- @labre/affine-block-edgeless-text@0.57.0
- @labre/affine-block-embed@0.57.0
- @labre/affine-block-frame@0.57.0
- @labre/affine-block-image@0.57.0
- @labre/affine-block-paragraph@0.57.0
- @labre/affine-block-surface@0.57.0
- @labre/affine-components@0.57.0
- @labre/data-view@0.57.0
- @labre/affine-ext-loader@0.57.0
- @labre/affine-gfx-brush@0.57.0
- @labre/affine-gfx-connector@0.57.0
- @labre/affine-gfx-group@0.57.0
- @labre/affine-gfx-mindmap@0.57.0
- @labre/affine-gfx-note@0.57.0
- @labre/affine-gfx-pointer@0.57.0
- @labre/affine-gfx-shape@0.57.0
- @labre/affine-gfx-text@0.57.0
- @labre/affine-inline-link@0.57.0
- @labre/affine-inline-preset@0.57.0
- @labre/affine-model@0.57.0
- @labre/affine-rich-text@0.57.0
- @labre/affine-shared@0.57.0
- @labre/affine-widget-edgeless-toolbar@0.57.0
- @labre/affine-widget-linked-doc@0.57.0
- @labre/global@0.57.0
- @labre/std@0.57.0
- @labre/store@0.57.0

## 0.56.0

### Patch Changes

- Updated dependencies [4b760e7]
  - @labre/store@0.56.0
  - @labre/affine-block-attachment@0.56.0
  - @labre/affine-block-bookmark@0.56.0
  - @labre/affine-block-database@0.56.0
  - @labre/affine-block-edgeless-text@0.56.0
  - @labre/affine-block-embed@0.56.0
  - @labre/affine-block-frame@0.56.0
  - @labre/affine-block-image@0.56.0
  - @labre/affine-block-note@0.56.0
  - @labre/affine-block-paragraph@0.56.0
  - @labre/affine-block-surface@0.56.0
  - @labre/affine-components@0.56.0
  - @labre/data-view@0.56.0
  - @labre/affine-ext-loader@0.56.0
  - @labre/affine-gfx-brush@0.56.0
  - @labre/affine-gfx-connector@0.56.0
  - @labre/affine-gfx-group@0.56.0
  - @labre/affine-gfx-mindmap@0.56.0
  - @labre/affine-gfx-note@0.56.0
  - @labre/affine-gfx-pointer@0.56.0
  - @labre/affine-gfx-shape@0.56.0
  - @labre/affine-gfx-text@0.56.0
  - @labre/affine-inline-link@0.56.0
  - @labre/affine-inline-preset@0.56.0
  - @labre/affine-model@0.56.0
  - @labre/affine-rich-text@0.56.0
  - @labre/affine-shared@0.56.0
  - @labre/affine-widget-edgeless-toolbar@0.56.0
  - @labre/affine-widget-linked-doc@0.56.0
  - @labre/std@0.56.0
  - @labre/global@0.56.0

## 0.55.0

### Patch Changes

- Updated dependencies [c213d34]
  - @labre/data-view@0.55.0
  - @labre/affine-block-database@0.55.0
  - @labre/affine-block-note@0.55.0
  - @labre/affine-block-attachment@0.55.0
  - @labre/affine-block-bookmark@0.55.0
  - @labre/affine-block-edgeless-text@0.55.0
  - @labre/affine-block-embed@0.55.0
  - @labre/affine-block-frame@0.55.0
  - @labre/affine-block-image@0.55.0
  - @labre/affine-block-paragraph@0.55.0
  - @labre/affine-block-surface@0.55.0
  - @labre/affine-components@0.55.0
  - @labre/affine-ext-loader@0.55.0
  - @labre/affine-gfx-brush@0.55.0
  - @labre/affine-gfx-connector@0.55.0
  - @labre/affine-gfx-group@0.55.0
  - @labre/affine-gfx-mindmap@0.55.0
  - @labre/affine-gfx-note@0.55.0
  - @labre/affine-gfx-pointer@0.55.0
  - @labre/affine-gfx-shape@0.55.0
  - @labre/affine-gfx-text@0.55.0
  - @labre/affine-inline-link@0.55.0
  - @labre/affine-inline-preset@0.55.0
  - @labre/affine-model@0.55.0
  - @labre/affine-rich-text@0.55.0
  - @labre/affine-shared@0.55.0
  - @labre/affine-widget-edgeless-toolbar@0.55.0
  - @labre/affine-widget-linked-doc@0.55.0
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
- Updated dependencies [5d40ad2]
  - @labre/affine-widget-linked-doc@0.54.0
  - @labre/affine-block-surface@0.54.0
  - @labre/affine-shared@0.54.0
  - @labre/affine-components@0.54.0
  - @labre/data-view@0.54.0
  - @labre/affine-gfx-shape@0.54.0
  - @labre/affine-block-frame@0.54.0
  - @labre/affine-block-database@0.54.0
  - @labre/affine-inline-link@0.54.0
  - @labre/affine-block-attachment@0.54.0
  - @labre/affine-block-bookmark@0.54.0
  - @labre/affine-block-edgeless-text@0.54.0
  - @labre/affine-block-embed@0.54.0
  - @labre/affine-block-image@0.54.0
  - @labre/affine-block-note@0.54.0
  - @labre/affine-gfx-brush@0.54.0
  - @labre/affine-gfx-connector@0.54.0
  - @labre/affine-gfx-group@0.54.0
  - @labre/affine-gfx-mindmap@0.54.0
  - @labre/affine-gfx-note@0.54.0
  - @labre/affine-gfx-pointer@0.54.0
  - @labre/affine-gfx-text@0.54.0
  - @labre/affine-widget-edgeless-toolbar@0.54.0
  - @labre/affine-block-paragraph@0.54.0
  - @labre/affine-inline-preset@0.54.0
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
  - @labre/affine-block-database@0.53.0
  - @labre/affine-block-edgeless-text@0.53.0
  - @labre/affine-block-embed@0.53.0
  - @labre/affine-block-frame@0.53.0
  - @labre/affine-block-image@0.53.0
  - @labre/affine-block-note@0.53.0
  - @labre/affine-block-paragraph@0.53.0
  - @labre/affine-block-surface@0.53.0
  - @labre/affine-components@0.53.0
  - @labre/data-view@0.53.0
  - @labre/affine-gfx-brush@0.53.0
  - @labre/affine-gfx-connector@0.53.0
  - @labre/affine-gfx-group@0.53.0
  - @labre/affine-gfx-mindmap@0.53.0
  - @labre/affine-gfx-note@0.53.0
  - @labre/affine-gfx-pointer@0.53.0
  - @labre/affine-gfx-shape@0.53.0
  - @labre/affine-gfx-text@0.53.0
  - @labre/affine-inline-link@0.53.0
  - @labre/affine-inline-preset@0.53.0
  - @labre/affine-rich-text@0.53.0
  - @labre/affine-widget-edgeless-toolbar@0.53.0
  - @labre/affine-widget-linked-doc@0.53.0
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
  - @labre/affine-block-database@0.52.0
  - @labre/affine-block-edgeless-text@0.52.0
  - @labre/affine-block-embed@0.52.0
  - @labre/affine-block-frame@0.52.0
  - @labre/affine-block-image@0.52.0
  - @labre/affine-block-note@0.52.0
  - @labre/affine-block-paragraph@0.52.0
  - @labre/affine-components@0.52.0
  - @labre/data-view@0.52.0
  - @labre/affine-gfx-brush@0.52.0
  - @labre/affine-gfx-connector@0.52.0
  - @labre/affine-gfx-group@0.52.0
  - @labre/affine-gfx-mindmap@0.52.0
  - @labre/affine-gfx-note@0.52.0
  - @labre/affine-gfx-pointer@0.52.0
  - @labre/affine-gfx-shape@0.52.0
  - @labre/affine-gfx-text@0.52.0
  - @labre/affine-inline-link@0.52.0
  - @labre/affine-inline-preset@0.52.0
  - @labre/affine-rich-text@0.52.0
  - @labre/affine-widget-edgeless-toolbar@0.52.0
  - @labre/affine-widget-linked-doc@0.52.0
  - @labre/affine-ext-loader@0.52.0
  - @labre/affine-model@0.52.0
  - @labre/global@0.52.0
  - @labre/std@0.52.0
  - @labre/store@0.52.0

## 0.51.0

### Minor Changes

- e043634: Pasting a lone http(s) URL in a page still writes a plain link, then opens the link's own toolbar on it, so its view switcher offers "Card view" and "Embed view" beside "Inline view"; the next key or a press outside the toolbar closes it and the link stays. `@labre/affine-inline-link` exports `lonePastedUrl(text)` and `proposeLinkViews(std, url)`, and `AffineLink` gains `proposeViews()`. A GFM table pasted or imported as Markdown always becomes an inline table, never a database (the database's Markdown matcher no longer claims `table` nodes), and an image inside a cell is kept as a link named by its alt text instead of vanishing. No new key, no stored format change.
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
  - @labre/affine-block-surface@0.51.0
  - @labre/affine-block-frame@0.51.0
  - @labre/affine-model@0.51.0
  - @labre/affine-inline-link@0.51.0
  - @labre/affine-block-bookmark@0.51.0
  - @labre/affine-block-embed@0.51.0
  - @labre/affine-block-database@0.51.0
  - @labre/affine-widget-linked-doc@0.51.0
  - @labre/affine-block-edgeless-text@0.51.0
  - @labre/affine-block-note@0.51.0
  - @labre/affine-block-paragraph@0.51.0
  - @labre/affine-components@0.51.0
  - @labre/data-view@0.51.0
  - @labre/affine-gfx-brush@0.51.0
  - @labre/affine-gfx-connector@0.51.0
  - @labre/affine-gfx-group@0.51.0
  - @labre/affine-gfx-mindmap@0.51.0
  - @labre/affine-gfx-pointer@0.51.0
  - @labre/affine-gfx-shape@0.51.0
  - @labre/affine-gfx-text@0.51.0
  - @labre/affine-inline-preset@0.51.0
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
- Updated dependencies [f3582d9]
  - @labre/data-view@0.50.0
  - @labre/affine-components@0.50.0
  - @labre/affine-model@0.50.0
  - @labre/affine-shared@0.50.0
  - @labre/affine-block-database@0.50.0
  - @labre/affine-block-attachment@0.50.0
  - @labre/affine-block-bookmark@0.50.0
  - @labre/affine-block-edgeless-text@0.50.0
  - @labre/affine-block-embed@0.50.0
  - @labre/affine-block-frame@0.50.0
  - @labre/affine-block-image@0.50.0
  - @labre/affine-block-note@0.50.0
  - @labre/affine-block-paragraph@0.50.0
  - @labre/affine-block-surface@0.50.0
  - @labre/affine-gfx-brush@0.50.0
  - @labre/affine-gfx-connector@0.50.0
  - @labre/affine-gfx-group@0.50.0
  - @labre/affine-gfx-mindmap@0.50.0
  - @labre/affine-gfx-note@0.50.0
  - @labre/affine-gfx-pointer@0.50.0
  - @labre/affine-gfx-shape@0.50.0
  - @labre/affine-gfx-text@0.50.0
  - @labre/affine-inline-preset@0.50.0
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
  - @labre/affine-model@0.49.0
  - @labre/affine-block-attachment@0.49.0
  - @labre/affine-block-bookmark@0.49.0
  - @labre/affine-block-edgeless-text@0.49.0
  - @labre/affine-block-embed@0.49.0
  - @labre/affine-block-frame@0.49.0
  - @labre/affine-block-image@0.49.0
  - @labre/affine-block-note@0.49.0
  - @labre/affine-block-paragraph@0.49.0
  - @labre/affine-block-surface@0.49.0
  - @labre/affine-gfx-brush@0.49.0
  - @labre/affine-gfx-connector@0.49.0
  - @labre/affine-gfx-group@0.49.0
  - @labre/affine-gfx-mindmap@0.49.0
  - @labre/affine-gfx-note@0.49.0
  - @labre/affine-gfx-pointer@0.49.0
  - @labre/affine-gfx-shape@0.49.0
  - @labre/affine-gfx-text@0.49.0
  - @labre/affine-inline-preset@0.49.0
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
- Updated dependencies [846e42c]
  - @labre/affine-shared@0.48.0
  - @labre/data-view@0.48.0
  - @labre/affine-block-database@0.48.0
  - @labre/affine-block-bookmark@0.48.0
  - @labre/affine-block-attachment@0.48.0
  - @labre/affine-block-edgeless-text@0.48.0
  - @labre/affine-block-embed@0.48.0
  - @labre/affine-block-frame@0.48.0
  - @labre/affine-block-image@0.48.0
  - @labre/affine-block-note@0.48.0
  - @labre/affine-block-paragraph@0.48.0
  - @labre/affine-block-surface@0.48.0
  - @labre/affine-components@0.48.0
  - @labre/affine-gfx-brush@0.48.0
  - @labre/affine-gfx-connector@0.48.0
  - @labre/affine-gfx-group@0.48.0
  - @labre/affine-gfx-mindmap@0.48.0
  - @labre/affine-gfx-note@0.48.0
  - @labre/affine-gfx-pointer@0.48.0
  - @labre/affine-gfx-shape@0.48.0
  - @labre/affine-gfx-text@0.48.0
  - @labre/affine-inline-preset@0.48.0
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
  - @labre/affine-block-embed@0.47.1
  - @labre/affine-block-frame@0.47.1
  - @labre/affine-block-note@0.47.1
  - @labre/affine-components@0.47.1
  - @labre/affine-gfx-group@0.47.1
  - @labre/affine-gfx-note@0.47.1
  - @labre/affine-shared@0.47.1
  - @labre/affine-block-bookmark@0.47.1
  - @labre/affine-block-edgeless-text@0.47.1
  - @labre/affine-block-image@0.47.1
  - @labre/affine-gfx-brush@0.47.1
  - @labre/affine-gfx-connector@0.47.1
  - @labre/affine-gfx-mindmap@0.47.1
  - @labre/affine-gfx-pointer@0.47.1
  - @labre/affine-gfx-shape@0.47.1
  - @labre/affine-gfx-text@0.47.1
  - @labre/affine-widget-edgeless-toolbar@0.47.1
  - @labre/affine-block-database@0.47.1
  - @labre/affine-block-paragraph@0.47.1
  - @labre/data-view@0.47.1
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
  - @labre/affine-block-note@0.47.0
  - @labre/data-view@0.47.0
  - @labre/std@0.47.0
  - @labre/affine-block-surface@0.47.0
  - @labre/affine-block-frame@0.47.0
  - @labre/affine-block-attachment@0.47.0
  - @labre/affine-block-bookmark@0.47.0
  - @labre/affine-block-database@0.47.0
  - @labre/affine-block-edgeless-text@0.47.0
  - @labre/affine-block-embed@0.47.0
  - @labre/affine-block-image@0.47.0
  - @labre/affine-block-paragraph@0.47.0
  - @labre/affine-components@0.47.0
  - @labre/affine-gfx-brush@0.47.0
  - @labre/affine-gfx-connector@0.47.0
  - @labre/affine-gfx-group@0.47.0
  - @labre/affine-gfx-mindmap@0.47.0
  - @labre/affine-gfx-note@0.47.0
  - @labre/affine-gfx-pointer@0.47.0
  - @labre/affine-gfx-shape@0.47.0
  - @labre/affine-gfx-text@0.47.0
  - @labre/affine-inline-preset@0.47.0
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
  - @labre/affine-block-embed@0.46.2
  - @labre/affine-block-database@0.46.2
  - @labre/affine-components@0.46.2
  - @labre/affine-block-attachment@0.46.2
  - @labre/affine-block-edgeless-text@0.46.2
  - @labre/affine-block-frame@0.46.2
  - @labre/affine-block-image@0.46.2
  - @labre/affine-block-note@0.46.2
  - @labre/affine-block-paragraph@0.46.2
  - @labre/affine-block-surface@0.46.2
  - @labre/data-view@0.46.2
  - @labre/affine-gfx-brush@0.46.2
  - @labre/affine-gfx-connector@0.46.2
  - @labre/affine-gfx-group@0.46.2
  - @labre/affine-gfx-mindmap@0.46.2
  - @labre/affine-gfx-note@0.46.2
  - @labre/affine-gfx-pointer@0.46.2
  - @labre/affine-gfx-shape@0.46.2
  - @labre/affine-gfx-text@0.46.2
  - @labre/affine-inline-preset@0.46.2
  - @labre/affine-rich-text@0.46.2
  - @labre/affine-widget-edgeless-toolbar@0.46.2
  - @labre/affine-ext-loader@0.46.2
  - @labre/affine-model@0.46.2
  - @labre/global@0.46.2
  - @labre/std@0.46.2
  - @labre/store@0.46.2

## 0.46.1

### Patch Changes

- @labre/affine-block-database@0.46.1
- @labre/affine-block-attachment@0.46.1
- @labre/affine-block-bookmark@0.46.1
- @labre/affine-block-edgeless-text@0.46.1
- @labre/affine-block-embed@0.46.1
- @labre/affine-block-frame@0.46.1
- @labre/affine-block-image@0.46.1
- @labre/affine-block-note@0.46.1
- @labre/affine-block-paragraph@0.46.1
- @labre/affine-block-surface@0.46.1
- @labre/affine-components@0.46.1
- @labre/data-view@0.46.1
- @labre/affine-ext-loader@0.46.1
- @labre/affine-gfx-brush@0.46.1
- @labre/affine-gfx-connector@0.46.1
- @labre/affine-gfx-group@0.46.1
- @labre/affine-gfx-mindmap@0.46.1
- @labre/affine-gfx-note@0.46.1
- @labre/affine-gfx-pointer@0.46.1
- @labre/affine-gfx-shape@0.46.1
- @labre/affine-gfx-text@0.46.1
- @labre/affine-inline-preset@0.46.1
- @labre/affine-model@0.46.1
- @labre/affine-rich-text@0.46.1
- @labre/affine-shared@0.46.1
- @labre/affine-widget-edgeless-toolbar@0.46.1
- @labre/global@0.46.1
- @labre/std@0.46.1
- @labre/store@0.46.1

## 0.46.0

### Patch Changes

- Updated dependencies [c615e39]
- Updated dependencies [f076627]
  - @labre/affine-block-frame@0.46.0
  - @labre/affine-shared@0.46.0
  - @labre/affine-block-attachment@0.46.0
  - @labre/affine-block-bookmark@0.46.0
  - @labre/affine-block-database@0.46.0
  - @labre/affine-block-edgeless-text@0.46.0
  - @labre/affine-block-embed@0.46.0
  - @labre/affine-block-image@0.46.0
  - @labre/affine-block-note@0.46.0
  - @labre/affine-block-paragraph@0.46.0
  - @labre/affine-block-surface@0.46.0
  - @labre/affine-components@0.46.0
  - @labre/data-view@0.46.0
  - @labre/affine-gfx-brush@0.46.0
  - @labre/affine-gfx-connector@0.46.0
  - @labre/affine-gfx-group@0.46.0
  - @labre/affine-gfx-mindmap@0.46.0
  - @labre/affine-gfx-note@0.46.0
  - @labre/affine-gfx-pointer@0.46.0
  - @labre/affine-gfx-shape@0.46.0
  - @labre/affine-gfx-text@0.46.0
  - @labre/affine-inline-preset@0.46.0
  - @labre/affine-rich-text@0.46.0
  - @labre/affine-widget-edgeless-toolbar@0.46.0
  - @labre/affine-ext-loader@0.46.0
  - @labre/affine-model@0.46.0
  - @labre/global@0.46.0
  - @labre/std@0.46.0
  - @labre/store@0.46.0

## 0.45.1

### Patch Changes

- ffe75a2: A callout selected with its drag handle now opens a block toolbar (#468),
  centred above it like the paragraph and code block rows. As on those rows,
  "Turn into" appears only once the callout holds some text.
  Its "Turn into" offers the text kinds — text, headings, lists, code block,
  quote — and unwraps the callout: its children take its place, converted to
  the chosen kind (merged into one code block for "Code block"), their own
  children kept; the emoji goes with the callout. One undo step restores it,
  and an entry whose conversion could not complete is not offered. The "⋮"
  menu adds copy, duplicate and delete, each taking the callout with its
  content, and the comment button appears when the
  host provides comments.

  No new translation key: the row reuses `com.labre.root.toolbar.turn-into`
  ("Turn into") and `com.labre.root.toolbar.conversions` ("Conversions"), now
  shared chrome wordings (`TOOLBAR_TURN_INTO`, `TOOLBAR_CONVERSIONS_ARIA` in
  `@labre/affine-shared/services`); the root block's `ROOT_TOOLBAR_*` names for
  them remain as aliases.

- 1ff2e09: Duplicate in the page block toolbar's "⋮" menu copies a block with its nested children, right after it. A paragraph with an indented child used to duplicate without the child, and with the parent and its child both selected the copy landed inside the parent.
- Updated dependencies [ffe75a2]
  - @labre/affine-shared@0.45.1
  - @labre/affine-block-attachment@0.45.1
  - @labre/affine-block-bookmark@0.45.1
  - @labre/affine-block-database@0.45.1
  - @labre/affine-block-edgeless-text@0.45.1
  - @labre/affine-block-embed@0.45.1
  - @labre/affine-block-frame@0.45.1
  - @labre/affine-block-image@0.45.1
  - @labre/affine-block-note@0.45.1
  - @labre/affine-block-paragraph@0.45.1
  - @labre/affine-block-surface@0.45.1
  - @labre/affine-components@0.45.1
  - @labre/data-view@0.45.1
  - @labre/affine-gfx-brush@0.45.1
  - @labre/affine-gfx-connector@0.45.1
  - @labre/affine-gfx-group@0.45.1
  - @labre/affine-gfx-mindmap@0.45.1
  - @labre/affine-gfx-note@0.45.1
  - @labre/affine-gfx-pointer@0.45.1
  - @labre/affine-gfx-shape@0.45.1
  - @labre/affine-gfx-text@0.45.1
  - @labre/affine-inline-preset@0.45.1
  - @labre/affine-rich-text@0.45.1
  - @labre/affine-widget-edgeless-toolbar@0.45.1
  - @labre/affine-ext-loader@0.45.1
  - @labre/affine-model@0.45.1
  - @labre/global@0.45.1
  - @labre/std@0.45.1
  - @labre/store@0.45.1

## 0.45.0

### Patch Changes

- 77998d4: Duplicated helpers now have a single copy, with no host-visible change in
  behaviour. `wardleySafeFilename`, `c4SafeFilename`, `bpmnSafeFilename` and
  `umlSafeFilename` keep their names and signatures and call the shared
  `safeFilename`, and a parity table holds every exported file name to it. The
  Wardley SVG recognisers start their answer from one builder. The rule that a
  group's outermost group carries its layer (ADR 0031 §5) is exported once from
  `@labre/std/gfx` as `layerCarrierOf`. The selection pane draws its "hide for
  everyone" entry, row name and eye toggle from one helper each. A parity test
  now holds the paste's z-order to the canvas comparator.
- Updated dependencies [aab35cf]
- Updated dependencies [bfce95b]
- Updated dependencies [77998d4]
- Updated dependencies [1e1a703]
- Updated dependencies [6fd3606]
- Updated dependencies [aa245ce]
  - @labre/affine-shared@0.45.0
  - @labre/data-view@0.45.0
  - @labre/affine-components@0.45.0
  - @labre/std@0.45.0
  - @labre/affine-block-surface@0.45.0
  - @labre/affine-widget-edgeless-toolbar@0.45.0
  - @labre/affine-block-note@0.45.0
  - @labre/affine-block-attachment@0.45.0
  - @labre/affine-block-bookmark@0.45.0
  - @labre/affine-block-database@0.45.0
  - @labre/affine-block-edgeless-text@0.45.0
  - @labre/affine-block-embed@0.45.0
  - @labre/affine-block-frame@0.45.0
  - @labre/affine-block-image@0.45.0
  - @labre/affine-block-paragraph@0.45.0
  - @labre/affine-gfx-brush@0.45.0
  - @labre/affine-gfx-connector@0.45.0
  - @labre/affine-gfx-group@0.45.0
  - @labre/affine-gfx-mindmap@0.45.0
  - @labre/affine-gfx-note@0.45.0
  - @labre/affine-gfx-pointer@0.45.0
  - @labre/affine-gfx-shape@0.45.0
  - @labre/affine-gfx-text@0.45.0
  - @labre/affine-inline-preset@0.45.0
  - @labre/affine-rich-text@0.45.0
  - @labre/affine-model@0.45.0
  - @labre/affine-ext-loader@0.45.0
  - @labre/global@0.45.0
  - @labre/store@0.45.0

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
- b6dc00a: "Turn into" now offers Callout for a paragraph, a list item or a code block:
  the callout takes the block's place, the text moves into a paragraph inside
  it, the block's children move under that paragraph, and the caret lands in it.
  One undo step; a conversion that cannot complete leaves every source block as
  it was. The entry is hidden inside a callout, answers to the same
  `enable_callout` feature flag as the slash-menu item, and disappears with
  `{ callout: false }`: it is registered by `CalloutViewExtension` through the
  new `TextConversionEntryExtension` of `@labre/affine-rich-text`, which the
  "Turn into" menu reads beside the static `textConversionConfigs`. Its label
  reuses `com.labre.callout.slash-menu.name` ("Callout"); no new key.

### Patch Changes

- 38c4a78: With user layers (unreleased), a duplicated, alt-dragged or copy-pasted frame,
  image, attachment, bookmark, embed or other canvas block now stays in its
  source's layer, as elements, notes and edgeless texts already did, instead of
  landing in the viewer's active layer; a copy of a block hidden for everyone
  stays hidden. Duplicate (Mod+D) and alt-drag keep the copy of an element or a
  block of the default layer in the default layer too (ADR 0031 amendment),
  while a paste, which cannot tell the default layer from another document,
  still lands in the active layer unless it names a layer of this document.
  A block made from another one also lands beside it: the note or shape an
  auto-complete arrow clones, the note the slicer splits off, the block that replaces a link
  when its view changes, a linked doc turned into a synced doc and back, and the
  note "Duplicate as note" puts beside a synced doc. `sourceLayerOf` is exported
  beside `applyCreationLayer` for host code doing the same.

  Behaviour change on a released feature, independent of layers: an alt+drag
  clone is now ONE undo step. The first Ctrl+Z used to only move the copy back
  onto its source, so the copy seemed to survive, and a second one removed it;
  now the first removes the copy and leaves the source where it was. A plain
  drag is still its own undo step, unchanged.

- 871e571: PNG/PDF export and "copy as image" no longer fail under a theme written in
  `oklch()` (or any colour html2canvas cannot parse, including the library's own
  `color-mix()`): the rasterised clone's computed colours, the page background and
  the `backgroundColor` option are converted to `rgb()` / `rgba()` first. New
  `normalizeCanvasExportColors` and `toLegacyColors` in `@labre/affine-shared/utils`.
- 088a1db: Duplicating or pasting a group inside a frame no longer leaves its children
  claimed by both the frame and the group, and a duplicate no longer copies such
  a child twice. The paste now takes its own children back from a frame that
  adopted them before their group existed, the frame manager no longer adopts a
  block that a group already claims (nor writes on a readonly store), and the
  clone order visits each element once, so documents that already hold a doubly
  claimed child duplicate it once without being rewritten.
- 8ce6769: Duplicating or pasting a large selection no longer freezes the page:
  duplicating a frame holding 400 shapes and 5 groups now takes about 0.6 s
  instead of 4.7 s (8.7 s in 0.43.1), and one undo removes it whole. Pasted
  canvas elements are created with their final stacking index instead of being
  re-indexed one by one, the layer manager finds an element's place by bisection
  instead of comparing it with every element of the board, and the last-used
  style merge no longer validates every plain value against the colour schema.
- c4bec2c: Pasting or duplicating canvas elements writes them, and their final stacking
  indexes, in one Yjs transaction instead of two per element: duplicating 50
  shapes sends peers one update instead of 100, and inside a frame the frame's
  adoptions follow in a single second update instead of one per element. The
  paste starts a new undo step, so one undo removes the whole paste and nothing
  from the gesture before it. Blocks (notes, texts, images, attachments) are
  still created one transaction each, because their creation is asynchronous.
- 6fa9539: Ctrl+Y now redoes on Linux as well as Windows. The `redo-windows` alias was
  gated on Windows alone, so on Linux the keystroke did nothing; it stays unbound
  on mac, and its id is unchanged so persisted shortcut overrides keep resolving.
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
- Updated dependencies [088a1db]
- Updated dependencies [900dade]
- Updated dependencies [dc738fa]
- Updated dependencies [2908a50]
- Updated dependencies [e677a3b]
- Updated dependencies [8ce6769]
- Updated dependencies [c4bec2c]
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
  - @labre/affine-block-embed@0.44.0
  - @labre/affine-widget-edgeless-selected-rect@0.44.0
  - @labre/affine-shared@0.44.0
  - @labre/std@0.44.0
  - @labre/affine-model@0.44.0
  - @labre/affine-components@0.44.0
  - @labre/affine-widget-edgeless-toolbar@0.44.0
  - @labre/affine-gfx-group@0.44.0
  - @labre/affine-gfx-text@0.44.0
  - @labre/affine-gfx-shape@0.44.0
  - @labre/affine-gfx-connector@0.44.0
  - @labre/affine-block-edgeless-text@0.44.0
  - @labre/affine-block-frame@0.44.0
  - @labre/affine-block-image@0.44.0
  - @labre/affine-block-attachment@0.44.0
  - @labre/affine-inline-preset@0.44.0
  - @labre/affine-rich-text@0.44.0
  - @labre/affine-block-note@0.44.0
  - @labre/affine-gfx-brush@0.44.0
  - @labre/affine-gfx-mindmap@0.44.0
  - @labre/affine-gfx-note@0.44.0
  - @labre/affine-gfx-pointer@0.44.0
  - @labre/affine-block-database@0.44.0
  - @labre/affine-block-paragraph@0.44.0
  - @labre/data-view@0.44.0
  - @labre/affine-ext-loader@0.44.0
  - @labre/global@0.44.0
  - @labre/store@0.44.0

## 0.43.1

### Patch Changes

- Updated dependencies [2602909]
  - @labre/affine-widget-edgeless-toolbar@0.43.1
  - @labre/affine-shared@0.43.1
  - @labre/affine-model@0.43.1
  - @labre/affine-block-edgeless-text@0.43.1
  - @labre/affine-block-frame@0.43.1
  - @labre/affine-gfx-brush@0.43.1
  - @labre/affine-gfx-connector@0.43.1
  - @labre/affine-gfx-group@0.43.1
  - @labre/affine-gfx-mindmap@0.43.1
  - @labre/affine-gfx-note@0.43.1
  - @labre/affine-gfx-pointer@0.43.1
  - @labre/affine-gfx-shape@0.43.1
  - @labre/affine-gfx-text@0.43.1
  - @labre/affine-block-attachment@0.43.1
  - @labre/affine-block-bookmark@0.43.1
  - @labre/affine-block-database@0.43.1
  - @labre/affine-block-embed@0.43.1
  - @labre/affine-block-image@0.43.1
  - @labre/affine-block-note@0.43.1
  - @labre/affine-block-paragraph@0.43.1
  - @labre/affine-block-surface@0.43.1
  - @labre/affine-components@0.43.1
  - @labre/data-view@0.43.1
  - @labre/affine-inline-preset@0.43.1
  - @labre/affine-rich-text@0.43.1
  - @labre/affine-widget-edgeless-selected-rect@0.43.1
  - @labre/affine-ext-loader@0.43.1
  - @labre/global@0.43.1
  - @labre/std@0.43.1
  - @labre/store@0.43.1

## 0.43.0

### Minor Changes

- da68dbb: Copy a link to the current document with Ctrl/Cmd+Alt+L, anchored on the selected blocks or canvas elements, ready to be pasted into a text as a reference — available wherever the host registers `GenerateDocUrlExtension`.

### Patch Changes

- Updated dependencies [da68dbb]
- Updated dependencies [72f7282]
- Updated dependencies [8f54236]
- Updated dependencies [f1a4af7]
- Updated dependencies [8a927dd]
  - @labre/affine-shared@0.43.0
  - @labre/affine-block-surface@0.43.0
  - @labre/affine-components@0.43.0
  - @labre/affine-block-embed@0.43.0
  - @labre/affine-widget-edgeless-toolbar@0.43.0
  - @labre/affine-gfx-shape@0.43.0
  - @labre/affine-gfx-mindmap@0.43.0
  - @labre/affine-gfx-text@0.43.0
  - @labre/affine-gfx-connector@0.43.0
  - @labre/affine-block-attachment@0.43.0
  - @labre/affine-block-bookmark@0.43.0
  - @labre/affine-block-database@0.43.0
  - @labre/affine-block-edgeless-text@0.43.0
  - @labre/affine-block-frame@0.43.0
  - @labre/affine-block-image@0.43.0
  - @labre/affine-block-note@0.43.0
  - @labre/affine-block-paragraph@0.43.0
  - @labre/data-view@0.43.0
  - @labre/affine-gfx-brush@0.43.0
  - @labre/affine-gfx-group@0.43.0
  - @labre/affine-gfx-note@0.43.0
  - @labre/affine-gfx-pointer@0.43.0
  - @labre/affine-inline-preset@0.43.0
  - @labre/affine-rich-text@0.43.0
  - @labre/affine-widget-edgeless-selected-rect@0.43.0
  - @labre/affine-ext-loader@0.43.0
  - @labre/affine-model@0.43.0
  - @labre/global@0.43.0
  - @labre/std@0.43.0
  - @labre/store@0.43.0

## 0.42.0

### Patch Changes

- 87ef822: An armed framework artefact shows itself under the cursor, drawn exactly as it will be placed; connectors show only the crosshair.
- 90ddf64: Framework artefacts are placed like shapes: choosing one arms a tool with a ghost under the cursor, Shift+S cycles the armed artefact, a click places it there.
- 48213e7: Raise the floor of the shipped `dompurify` to `^3.4.13`, the smallest version
  clear of its five open advisories (up to GHSA-55q2-fjhq-7xh7, an XSS through a
  detached subtree). No behaviour change in a browser.
- 2e179bb: Colour pickers on the canvas page through the palettes of the active frameworks: the editor palette is always the first page, and the picker opens on the palette of the framework the selected element belongs to — its own role, else the ends of a connector, else the smallest framework board it sits on. A connector between two Wardley components, a label beside them or a frame drawn round the map can now be tinted with the framework's own hues instead of a hex typed from memory. Offering a palette is tooling: a framework switched off simply loses its page, and every colour already stored stays exactly as it was drawn.
- d3253d3: Ctrl+wheel and trackpad pinch zoom the canvas, never the browser page, even while a popup, the validation bubble or a toolbar is under the pointer.
- fff6bea: The polygon tool shows a crosshair cursor and a marker at the pointer as soon as it is armed, before the first vertex.
- 5a8ec30: Tab, Shift-Tab and Enter pressed on a native control such as the collapse button act on that control, in every block keymap and not only in the root fallback.
- 7898f84: In an open framework senior menu, Shift+S and the left/right arrows move the highlight between the commands and Enter runs the highlighted one.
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
- Updated dependencies [f5acc9b]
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
- Updated dependencies [911d143]
- Updated dependencies [911d143]
- Updated dependencies [ad28f94]
- Updated dependencies [55d9f13]
  - @labre/affine-widget-edgeless-toolbar@0.42.0
  - @labre/std@0.42.0
  - @labre/affine-block-surface@0.42.0
  - @labre/affine-model@0.42.0
  - @labre/affine-shared@0.42.0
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
  - @labre/affine-block-bookmark@0.42.0
  - @labre/affine-gfx-mindmap@0.42.0
  - @labre/affine-gfx-note@0.42.0
  - @labre/affine-gfx-pointer@0.42.0
  - @labre/affine-block-attachment@0.42.0
  - @labre/affine-block-database@0.42.0
  - @labre/affine-block-image@0.42.0
  - @labre/data-view@0.42.0
  - @labre/affine-rich-text@0.42.0
  - @labre/affine-widget-edgeless-selected-rect@0.42.0
  - @labre/affine-ext-loader@0.42.0

## 0.41.0

### Minor Changes

- 6271b11: feat(blocks): the DDD frameworks' automatic legends, the surface/root editor chrome, the generic gfx tools (brush, connector, pointer, group, link, template) and a handful of shared services now resolve their strings through the translation seam instead of a baked-in English literal.

  Every DDD auto-legend's box title ("Legend") joins the shared `com.labre.board.legend.title` wording, and each framework's section titles (Context Map's "Boundaries"/"Relationships", Core Domain's "Sub-domains"/"Team interaction modes"/"Movement", Event Storming's "Stickies"/"Flow") get their own seed key via `AutoLegendSectionSpec.titleKey`. The Context Map relationship rows drop their pre-built `"PS — Partnership"` string in favor of `labelPrefix` + the role's own translated `labelKey`, resolved at legend-build time. The Aggregate Design Canvas template tab now carries a `TemplateCategory.nameKey` instead of a literal name.

  The edgeless block toolbar (turn-into menu, alignment menu, misc actions, the "More" submenu, zoom-to-selection and mindmap Tab/Enter shortcuts), the SVG importer's eighteen best-effort remarks (one key per sentence shape, `{{name}}`/`{{unit}}`/`{{kind}}` interpolated), the brush/eraser/pen tooltips, the connector toolbar (modes, styles, add-text) and quick-tool, the pointer hand/select tooltips, the group toolbar and its "Group {{n}}" seed, the link undo button, and the templates panel's search placeholder are all translated the same way — `translateKey(std, ...WORDING)` for chrome rendered with `std` in hand, a sibling `…Wording` field for static toolbar-action configs.

  Three importers (markdown, mix-text, plain-text `toDocSnapshot`) resolve their "Untitled" seed through a new shared `resolveWording(provider, wording)` helper (`@labre/affine-shared/adapters`, also now backing `ClipboardAdapter`'s size-limit toasts), since these transformers carry a `ServiceProvider` but no `std`. The doc-display-meta service's "Untitled"/"Deleted doc" fallbacks, the PNG export's untitled-doc filename, the comment toolbar button and the generic notification's "Undo" action follow the same pattern.

  `@labre/std`'s "Block Version Mismatched" card resolves its four wordings through a `TranslationProvider` looked up by NAME (`createIdentifier('AffineTranslationService')`) rather than by importing `@labre/affine-shared` — the dependency between the two packages runs the other way — proven by a new unit test that registers a fake provider under the same name from an independently-constructed identifier.

  With no host catalogue registered, every one of these surfaces renders exactly the English text it always has.

  Left as-is, and why: `MindmapElementModel.addNode`'s "New node" default is a model default (red zone) — the Tab/Enter call sites in `blocks/root` now pass the text explicitly instead, using a seed key declared in `blocks/root`'s own table since the mindmap framework's table does not carry it yet. `bracket-pairs.ts`'s pair names and the code-block language ids are internal matching keys, never displayed. The native `showOpenFilePicker` filter descriptions (`filesys.ts`) have no reasonable seam to a host catalogue from a plain module constant. `open-doc-config.ts`'s item labels are dead code today (only `.isAllowed` is read). The `senior-tool.ts` "Pen"/"Template" names are core tools with no framework descriptor, by the same design already documented for every other core tool.

  Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>

- 223b280: feat(blocks): close three shared translation seams the earlier i18n lots flagged as missing, then translate every string that was waiting on them. `Template.nameKey` gives a hand-composed template (a worked scene, an example map) a tile name of its own -- `resolveTemplateName` checks it before the `commandId`-derived path -- and every BPMN, Wardley, EDGY, Cynefin, Estuarine and mind-map hand-authored card now carries one. `AutoLegendSpec.titleKey` (already resolved by `createAutoLegend`) is now set for EDGY and C4's own "Legend" boxes, so both translate through the shared `BOARD_LEGEND_TITLE` key exactly like the three DDD boards already did. `MorphSpec.afterMorph` takes an optional 4th `std` parameter, which the morph toolbar now passes through: morphing an untouched TRANSLATED placeholder rewrites it to the target kind's own translated placeholder (`c4MorphedTypeLine`, `wardleyMorphedLabel`), where it used to fall back to English. Beyond the three seams: the note tool's overlay caption and a document's "Untitled" fallback (`inlines/reference`, the linked-doc HTML/Markdown exporters) now resolve through the shared `BLOCK_NAME_TEXT` / `DOC_UNTITLED` wordings instead of a raw literal; the "Template" senior-tool button gained a `labelKey`. Per a PO decision (2026-09-12), the linked-doc import dialog's English fallback now says "Labre" instead of the inherited "AFFiNE" in the two sentences that named it. Every addition is optional and retro-compatible: with no `TranslationProvider` registered, nothing on screen changes.

### Patch Changes

- b2781b5: refactor(blocks): one chrome word, one key. Where several packages declared the same English interface word under different keys (Copy-style verbs, text formats, display modes, Reload, Rename, Settings…), they now share one wording from `@labre/affine-shared/services`, and the key manifest carries 52 fewer entries. Nothing changes on screen, and no key that existed in a previous release is removed: the merged keys were all introduced by this release's translation work. The manifest spec now fails when a new interface word is declared under a second key (real homonyms such as « Light » or « Left » are allow-listed with a reason).
- Updated dependencies [a513f05]
- Updated dependencies [6cfe313]
- Updated dependencies [5776733]
- Updated dependencies [75770e1]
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
- Updated dependencies [2764603]
  - @labre/affine-block-frame@0.41.0
  - @labre/affine-block-note@0.41.0
  - @labre/affine-gfx-group@0.41.0
  - @labre/affine-gfx-mindmap@0.41.0
  - @labre/affine-gfx-note@0.41.0
  - @labre/affine-shared@0.41.0
  - @labre/affine-block-embed@0.41.0
  - @labre/affine-block-surface@0.41.0
  - @labre/affine-gfx-connector@0.41.0
  - @labre/std@0.41.0
  - @labre/affine-block-attachment@0.41.0
  - @labre/affine-block-bookmark@0.41.0
  - @labre/affine-block-image@0.41.0
  - @labre/affine-gfx-brush@0.41.0
  - @labre/affine-gfx-pointer@0.41.0
  - @labre/affine-block-paragraph@0.41.0
  - @labre/affine-components@0.41.0
  - @labre/affine-rich-text@0.41.0
  - @labre/affine-inline-preset@0.41.0
  - @labre/affine-block-edgeless-text@0.41.0
  - @labre/affine-gfx-shape@0.41.0
  - @labre/affine-gfx-text@0.41.0
  - @labre/affine-widget-edgeless-selected-rect@0.41.0
  - @labre/affine-widget-edgeless-toolbar@0.41.0
  - @labre/affine-block-database@0.41.0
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
  - @labre/affine-block-paragraph@0.40.0
  - @labre/affine-block-note@0.40.0
  - @labre/affine-block-surface@0.40.0
  - @labre/affine-block-database@0.40.0
  - @labre/affine-block-edgeless-text@0.40.0
  - @labre/affine-block-attachment@0.40.0
  - @labre/affine-block-bookmark@0.40.0
  - @labre/affine-block-embed@0.40.0
  - @labre/affine-block-frame@0.40.0
  - @labre/affine-block-image@0.40.0
  - @labre/affine-components@0.40.0
  - @labre/data-view@0.40.0
  - @labre/affine-gfx-brush@0.40.0
  - @labre/affine-gfx-connector@0.40.0
  - @labre/affine-gfx-group@0.40.0
  - @labre/affine-gfx-mindmap@0.40.0
  - @labre/affine-gfx-note@0.40.0
  - @labre/affine-gfx-pointer@0.40.0
  - @labre/affine-gfx-shape@0.40.0
  - @labre/affine-gfx-text@0.40.0
  - @labre/affine-rich-text@0.40.0
  - @labre/affine-widget-edgeless-selected-rect@0.40.0
  - @labre/affine-widget-edgeless-toolbar@0.40.0
  - @labre/affine-ext-loader@0.40.0
  - @labre/affine-model@0.40.0
  - @labre/global@0.40.0
  - @labre/std@0.40.0
  - @labre/store@0.40.0

## 0.39.3

### Patch Changes

- 070e1ec: feat(blocks): the collapse chevron of headings and lists is a real button (aria-expanded / aria-controls / visible focus), reachable and operable by keyboard; Tab is no longer swallowed by the editor when the focus sits on a native control outside the text
- Updated dependencies [4ab8a5b]
- Updated dependencies [0a07883]
- Updated dependencies [070e1ec]
  - @labre/affine-block-surface@0.39.3
  - @labre/affine-block-paragraph@0.39.3
  - @labre/affine-components@0.39.3
  - @labre/affine-block-attachment@0.39.3
  - @labre/affine-block-bookmark@0.39.3
  - @labre/affine-block-edgeless-text@0.39.3
  - @labre/affine-block-embed@0.39.3
  - @labre/affine-block-frame@0.39.3
  - @labre/affine-block-image@0.39.3
  - @labre/affine-block-note@0.39.3
  - @labre/affine-gfx-brush@0.39.3
  - @labre/affine-gfx-connector@0.39.3
  - @labre/affine-gfx-group@0.39.3
  - @labre/affine-gfx-mindmap@0.39.3
  - @labre/affine-gfx-note@0.39.3
  - @labre/affine-gfx-pointer@0.39.3
  - @labre/affine-gfx-shape@0.39.3
  - @labre/affine-gfx-text@0.39.3
  - @labre/affine-widget-edgeless-selected-rect@0.39.3
  - @labre/affine-widget-edgeless-toolbar@0.39.3
  - @labre/affine-block-database@0.39.3
  - @labre/data-view@0.39.3
  - @labre/affine-inline-preset@0.39.3
  - @labre/affine-rich-text@0.39.3
  - @labre/affine-ext-loader@0.39.3
  - @labre/affine-model@0.39.3
  - @labre/affine-shared@0.39.3
  - @labre/global@0.39.3
  - @labre/std@0.39.3
  - @labre/store@0.39.3

## 0.39.2

### Patch Changes

- 07b47b8: fix(blocks): `ImageProxyService` now governs every remote-image fetch — the canvas PNG/PDF export and copy-as-image resolve the proxy through it instead of a hard-coded AFFiNE worker endpoint, an empty proxy means « fetch direct » (`buildUrl` hands the URL back untouched), and the default transformer middleware reads the URL set by `setImageProxyURL` at run time instead of the value captured at module load
- Updated dependencies [07b47b8]
  - @labre/affine-shared@0.39.2
  - @labre/affine-block-surface@0.39.2
  - @labre/affine-block-attachment@0.39.2
  - @labre/affine-block-bookmark@0.39.2
  - @labre/affine-block-database@0.39.2
  - @labre/affine-block-edgeless-text@0.39.2
  - @labre/affine-block-embed@0.39.2
  - @labre/affine-block-frame@0.39.2
  - @labre/affine-block-image@0.39.2
  - @labre/affine-block-note@0.39.2
  - @labre/affine-block-paragraph@0.39.2
  - @labre/affine-components@0.39.2
  - @labre/data-view@0.39.2
  - @labre/affine-gfx-brush@0.39.2
  - @labre/affine-gfx-connector@0.39.2
  - @labre/affine-gfx-group@0.39.2
  - @labre/affine-gfx-mindmap@0.39.2
  - @labre/affine-gfx-note@0.39.2
  - @labre/affine-gfx-pointer@0.39.2
  - @labre/affine-gfx-shape@0.39.2
  - @labre/affine-gfx-text@0.39.2
  - @labre/affine-inline-preset@0.39.2
  - @labre/affine-rich-text@0.39.2
  - @labre/affine-widget-edgeless-selected-rect@0.39.2
  - @labre/affine-widget-edgeless-toolbar@0.39.2
  - @labre/affine-ext-loader@0.39.2
  - @labre/affine-model@0.39.2
  - @labre/global@0.39.2
  - @labre/std@0.39.2
  - @labre/store@0.39.2

## 0.39.1

### Patch Changes

- Updated dependencies [186cd6d]
- Updated dependencies [00eab3d]
  - @labre/affine-block-database@0.39.1
  - @labre/affine-gfx-connector@0.39.1
  - @labre/affine-block-frame@0.39.1
  - @labre/affine-model@0.39.1
  - @labre/affine-gfx-mindmap@0.39.1
  - @labre/affine-gfx-shape@0.39.1
  - @labre/affine-widget-edgeless-selected-rect@0.39.1
  - @labre/affine-block-attachment@0.39.1
  - @labre/affine-block-bookmark@0.39.1
  - @labre/affine-block-edgeless-text@0.39.1
  - @labre/affine-block-embed@0.39.1
  - @labre/affine-block-image@0.39.1
  - @labre/affine-block-note@0.39.1
  - @labre/affine-block-paragraph@0.39.1
  - @labre/affine-block-surface@0.39.1
  - @labre/affine-components@0.39.1
  - @labre/affine-gfx-brush@0.39.1
  - @labre/affine-gfx-group@0.39.1
  - @labre/affine-gfx-note@0.39.1
  - @labre/affine-gfx-pointer@0.39.1
  - @labre/affine-gfx-text@0.39.1
  - @labre/affine-inline-preset@0.39.1
  - @labre/affine-rich-text@0.39.1
  - @labre/affine-shared@0.39.1
  - @labre/affine-widget-edgeless-toolbar@0.39.1
  - @labre/data-view@0.39.1
  - @labre/affine-ext-loader@0.39.1
  - @labre/global@0.39.1
  - @labre/std@0.39.1
  - @labre/store@0.39.1

## 0.39.0

### Patch Changes

- Updated dependencies [8f7a4f2]
  - @labre/affine-gfx-mindmap@0.39.0
  - @labre/affine-block-attachment@0.39.0
  - @labre/affine-block-bookmark@0.39.0
  - @labre/affine-block-database@0.39.0
  - @labre/affine-block-edgeless-text@0.39.0
  - @labre/affine-block-embed@0.39.0
  - @labre/affine-block-frame@0.39.0
  - @labre/affine-block-image@0.39.0
  - @labre/affine-block-note@0.39.0
  - @labre/affine-block-paragraph@0.39.0
  - @labre/affine-block-surface@0.39.0
  - @labre/affine-components@0.39.0
  - @labre/data-view@0.39.0
  - @labre/affine-ext-loader@0.39.0
  - @labre/affine-gfx-brush@0.39.0
  - @labre/affine-gfx-connector@0.39.0
  - @labre/affine-gfx-group@0.39.0
  - @labre/affine-gfx-note@0.39.0
  - @labre/affine-gfx-pointer@0.39.0
  - @labre/affine-gfx-shape@0.39.0
  - @labre/affine-gfx-text@0.39.0
  - @labre/affine-inline-preset@0.39.0
  - @labre/affine-model@0.39.0
  - @labre/affine-rich-text@0.39.0
  - @labre/affine-shared@0.39.0
  - @labre/affine-widget-edgeless-selected-rect@0.39.0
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
  - @labre/affine-block-database@0.38.2
  - @labre/affine-block-edgeless-text@0.38.2
  - @labre/affine-block-embed@0.38.2
  - @labre/affine-block-frame@0.38.2
  - @labre/affine-block-image@0.38.2
  - @labre/affine-block-note@0.38.2
  - @labre/affine-block-paragraph@0.38.2
  - @labre/affine-block-surface@0.38.2
  - @labre/affine-components@0.38.2
  - @labre/data-view@0.38.2
  - @labre/affine-gfx-brush@0.38.2
  - @labre/affine-gfx-connector@0.38.2
  - @labre/affine-gfx-group@0.38.2
  - @labre/affine-gfx-mindmap@0.38.2
  - @labre/affine-gfx-note@0.38.2
  - @labre/affine-gfx-pointer@0.38.2
  - @labre/affine-gfx-shape@0.38.2
  - @labre/affine-gfx-text@0.38.2
  - @labre/affine-inline-preset@0.38.2
  - @labre/affine-model@0.38.2
  - @labre/affine-rich-text@0.38.2
  - @labre/affine-shared@0.38.2
  - @labre/affine-widget-edgeless-selected-rect@0.38.2
  - @labre/affine-widget-edgeless-toolbar@0.38.2
  - @labre/affine-ext-loader@0.38.2
  - @labre/global@0.38.2
  - @labre/store@0.38.2

## 0.38.1

### Patch Changes

- @labre/affine-block-attachment@0.38.1
- @labre/affine-block-bookmark@0.38.1
- @labre/affine-block-database@0.38.1
- @labre/affine-block-edgeless-text@0.38.1
- @labre/affine-block-embed@0.38.1
- @labre/affine-block-frame@0.38.1
- @labre/affine-block-image@0.38.1
- @labre/affine-block-note@0.38.1
- @labre/affine-block-paragraph@0.38.1
- @labre/affine-block-surface@0.38.1
- @labre/affine-components@0.38.1
- @labre/data-view@0.38.1
- @labre/affine-ext-loader@0.38.1
- @labre/affine-gfx-brush@0.38.1
- @labre/affine-gfx-connector@0.38.1
- @labre/affine-gfx-group@0.38.1
- @labre/affine-gfx-mindmap@0.38.1
- @labre/affine-gfx-note@0.38.1
- @labre/affine-gfx-pointer@0.38.1
- @labre/affine-gfx-shape@0.38.1
- @labre/affine-gfx-text@0.38.1
- @labre/affine-inline-preset@0.38.1
- @labre/affine-model@0.38.1
- @labre/affine-rich-text@0.38.1
- @labre/affine-shared@0.38.1
- @labre/affine-widget-edgeless-selected-rect@0.38.1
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
  - @labre/affine-block-frame@0.38.0
  - @labre/affine-model@0.38.0
  - @labre/affine-shared@0.38.0
  - @labre/affine-gfx-group@0.38.0
  - @labre/affine-block-attachment@0.38.0
  - @labre/affine-block-bookmark@0.38.0
  - @labre/affine-block-edgeless-text@0.38.0
  - @labre/affine-block-embed@0.38.0
  - @labre/affine-block-image@0.38.0
  - @labre/affine-block-note@0.38.0
  - @labre/affine-gfx-brush@0.38.0
  - @labre/affine-gfx-connector@0.38.0
  - @labre/affine-gfx-mindmap@0.38.0
  - @labre/affine-gfx-note@0.38.0
  - @labre/affine-gfx-pointer@0.38.0
  - @labre/affine-gfx-shape@0.38.0
  - @labre/affine-gfx-text@0.38.0
  - @labre/affine-widget-edgeless-selected-rect@0.38.0
  - @labre/affine-widget-edgeless-toolbar@0.38.0
  - @labre/affine-block-database@0.38.0
  - @labre/affine-block-paragraph@0.38.0
  - @labre/affine-components@0.38.0
  - @labre/affine-inline-preset@0.38.0
  - @labre/affine-rich-text@0.38.0
  - @labre/data-view@0.38.0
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
  - @labre/affine-block-edgeless-text@0.37.0
  - @labre/affine-block-embed@0.37.0
  - @labre/affine-block-frame@0.37.0
  - @labre/affine-block-image@0.37.0
  - @labre/affine-block-note@0.37.0
  - @labre/affine-gfx-brush@0.37.0
  - @labre/affine-gfx-connector@0.37.0
  - @labre/affine-gfx-group@0.37.0
  - @labre/affine-gfx-mindmap@0.37.0
  - @labre/affine-gfx-note@0.37.0
  - @labre/affine-gfx-pointer@0.37.0
  - @labre/affine-gfx-shape@0.37.0
  - @labre/affine-gfx-text@0.37.0
  - @labre/affine-widget-edgeless-selected-rect@0.37.0
  - @labre/affine-widget-edgeless-toolbar@0.37.0
  - @labre/affine-block-database@0.37.0
  - @labre/affine-block-paragraph@0.37.0
  - @labre/affine-components@0.37.0
  - @labre/data-view@0.37.0
  - @labre/affine-ext-loader@0.37.0
  - @labre/affine-inline-preset@0.37.0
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
- Updated dependencies [1149791]
  - @labre/affine-components@0.36.0
  - @labre/affine-block-surface@0.36.0
  - @labre/affine-shared@0.36.0
  - @labre/std@0.36.0
  - @labre/affine-model@0.36.0
  - @labre/affine-gfx-shape@0.36.0
  - @labre/affine-block-attachment@0.36.0
  - @labre/affine-block-bookmark@0.36.0
  - @labre/affine-block-database@0.36.0
  - @labre/affine-block-edgeless-text@0.36.0
  - @labre/affine-block-embed@0.36.0
  - @labre/affine-block-frame@0.36.0
  - @labre/affine-block-image@0.36.0
  - @labre/affine-block-note@0.36.0
  - @labre/affine-block-paragraph@0.36.0
  - @labre/data-view@0.36.0
  - @labre/affine-gfx-brush@0.36.0
  - @labre/affine-gfx-connector@0.36.0
  - @labre/affine-gfx-group@0.36.0
  - @labre/affine-gfx-mindmap@0.36.0
  - @labre/affine-gfx-note@0.36.0
  - @labre/affine-gfx-pointer@0.36.0
  - @labre/affine-gfx-text@0.36.0
  - @labre/affine-inline-preset@0.36.0
  - @labre/affine-rich-text@0.36.0
  - @labre/affine-widget-edgeless-selected-rect@0.36.0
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
  - @labre/affine-block-attachment@0.35.0
  - @labre/affine-block-bookmark@0.35.0
  - @labre/affine-block-database@0.35.0
  - @labre/affine-block-edgeless-text@0.35.0
  - @labre/affine-block-embed@0.35.0
  - @labre/affine-block-frame@0.35.0
  - @labre/affine-block-image@0.35.0
  - @labre/affine-block-note@0.35.0
  - @labre/affine-block-paragraph@0.35.0
  - @labre/data-view@0.35.0
  - @labre/affine-gfx-brush@0.35.0
  - @labre/affine-gfx-group@0.35.0
  - @labre/affine-gfx-mindmap@0.35.0
  - @labre/affine-gfx-note@0.35.0
  - @labre/affine-gfx-pointer@0.35.0
  - @labre/affine-gfx-shape@0.35.0
  - @labre/affine-gfx-text@0.35.0
  - @labre/affine-inline-preset@0.35.0
  - @labre/affine-rich-text@0.35.0
  - @labre/affine-widget-edgeless-selected-rect@0.35.0
  - @labre/affine-ext-loader@0.35.0
  - @labre/global@0.35.0
  - @labre/store@0.35.0

## 0.34.2

### Patch Changes

- @labre/affine-block-attachment@0.34.2
- @labre/affine-block-bookmark@0.34.2
- @labre/affine-block-database@0.34.2
- @labre/affine-block-edgeless-text@0.34.2
- @labre/affine-block-embed@0.34.2
- @labre/affine-block-frame@0.34.2
- @labre/affine-block-image@0.34.2
- @labre/affine-block-note@0.34.2
- @labre/affine-block-paragraph@0.34.2
- @labre/affine-block-surface@0.34.2
- @labre/affine-components@0.34.2
- @labre/data-view@0.34.2
- @labre/affine-ext-loader@0.34.2
- @labre/affine-gfx-brush@0.34.2
- @labre/affine-gfx-connector@0.34.2
- @labre/affine-gfx-group@0.34.2
- @labre/affine-gfx-mindmap@0.34.2
- @labre/affine-gfx-note@0.34.2
- @labre/affine-gfx-pointer@0.34.2
- @labre/affine-gfx-shape@0.34.2
- @labre/affine-gfx-text@0.34.2
- @labre/affine-inline-preset@0.34.2
- @labre/affine-model@0.34.2
- @labre/affine-rich-text@0.34.2
- @labre/affine-shared@0.34.2
- @labre/affine-widget-edgeless-selected-rect@0.34.2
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
  - @labre/affine-block-database@0.34.1
  - @labre/affine-block-edgeless-text@0.34.1
  - @labre/affine-block-embed@0.34.1
  - @labre/affine-block-frame@0.34.1
  - @labre/affine-block-image@0.34.1
  - @labre/affine-block-note@0.34.1
  - @labre/affine-block-paragraph@0.34.1
  - @labre/affine-components@0.34.1
  - @labre/affine-gfx-brush@0.34.1
  - @labre/affine-gfx-connector@0.34.1
  - @labre/affine-gfx-group@0.34.1
  - @labre/affine-gfx-mindmap@0.34.1
  - @labre/affine-gfx-note@0.34.1
  - @labre/affine-gfx-pointer@0.34.1
  - @labre/affine-gfx-shape@0.34.1
  - @labre/affine-gfx-text@0.34.1
  - @labre/affine-inline-preset@0.34.1
  - @labre/affine-rich-text@0.34.1
  - @labre/affine-shared@0.34.1
  - @labre/affine-widget-edgeless-selected-rect@0.34.1
  - @labre/affine-widget-edgeless-toolbar@0.34.1
  - @labre/data-view@0.34.1
  - @labre/affine-ext-loader@0.34.1
  - @labre/global@0.34.1
  - @labre/store@0.34.1

## 0.34.0

### Patch Changes

- 6c1bdfb: fix(edgeless): a read-only mount no longer overwrites the saved session viewport

  `edgeless-root-block._initViewport` saves the current viewport on unmount, under
  a key shared by every mount of the same doc (`blocksuite:<docId>:edgelessViewport`).
  A host embedding the same doc read-only — a mini map, a frame preview in a
  conversation bubble — therefore taught the full editor to reopen framed like the
  preview, and, now that such previews can pan, framed arbitrarily.

  The save goes through a new `EditPropsStore.saveViewport`, which skips the write
  when `store.readonly` is true: a read-only mount is a preview, not an editing
  session, and has no business writing the shared session state. Readonly is read
  at save time, so a session that turns read-only before unmounting stops writing
  too. Deliberate hand-offs that still go through `setStorage('viewport', …)`
  (surface-ref, frame panel) are unchanged.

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
  - @labre/affine-block-attachment@0.34.0
  - @labre/affine-block-bookmark@0.34.0
  - @labre/affine-block-database@0.34.0
  - @labre/affine-block-embed@0.34.0
  - @labre/affine-block-frame@0.34.0
  - @labre/affine-block-image@0.34.0
  - @labre/affine-block-note@0.34.0
  - @labre/affine-components@0.34.0
  - @labre/affine-widget-edgeless-toolbar@0.34.0
  - @labre/affine-block-edgeless-text@0.34.0
  - @labre/affine-block-paragraph@0.34.0
  - @labre/data-view@0.34.0
  - @labre/affine-gfx-brush@0.34.0
  - @labre/affine-gfx-connector@0.34.0
  - @labre/affine-gfx-group@0.34.0
  - @labre/affine-gfx-mindmap@0.34.0
  - @labre/affine-gfx-note@0.34.0
  - @labre/affine-gfx-pointer@0.34.0
  - @labre/affine-gfx-shape@0.34.0
  - @labre/affine-gfx-text@0.34.0
  - @labre/affine-inline-preset@0.34.0
  - @labre/affine-model@0.34.0
  - @labre/affine-rich-text@0.34.0
  - @labre/affine-widget-edgeless-selected-rect@0.34.0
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
  - @labre/affine-block-attachment@0.33.0
  - @labre/affine-block-bookmark@0.33.0
  - @labre/affine-block-edgeless-text@0.33.0
  - @labre/affine-block-embed@0.33.0
  - @labre/affine-block-frame@0.33.0
  - @labre/affine-block-image@0.33.0
  - @labre/affine-block-note@0.33.0
  - @labre/affine-gfx-brush@0.33.0
  - @labre/affine-gfx-group@0.33.0
  - @labre/affine-gfx-mindmap@0.33.0
  - @labre/affine-gfx-note@0.33.0
  - @labre/affine-gfx-pointer@0.33.0
  - @labre/affine-gfx-shape@0.33.0
  - @labre/affine-gfx-text@0.33.0
  - @labre/affine-widget-edgeless-selected-rect@0.33.0
  - @labre/affine-block-database@0.33.0
  - @labre/affine-block-paragraph@0.33.0
  - @labre/data-view@0.33.0
  - @labre/affine-inline-preset@0.33.0
  - @labre/affine-rich-text@0.33.0
  - @labre/affine-ext-loader@0.33.0
  - @labre/global@0.33.0
  - @labre/store@0.33.0

## 0.32.0

### Minor Changes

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

- 630633b: fix(edgeless): keep both connector endpoints valid on self-loops and partial clones

  Two connector robustness fixes from the ADR 0010 recon (PR #86):

  - `reassociateConnectorsCommand` re-points **both** endpoints of a self-loop
    connector (source and target on the same element). Previously an early
    `continue` left `target` bound to the old element id after a block
    conversion.
  - Turning a partial selection into a linked doc no longer breaks a connector
    whose other end stays behind. That endpoint now becomes an **absolute
    position** — the same conversion the clipboard already applies through
    `serializeConnector` — instead of keeping an element id that means nothing
    in the new document. The connector arrives visible, selectable and at the
    place it occupied in the source document.

- 0ddfd47: fix(edgeless): a readonly board refuses element moves, resizes and tool arming

  Surface-element writes go through `store.transact`. `SurfaceBlockModel` does
  throw on readonly, but that is an exception raised at the bottom of a gesture:
  several paths never reach it, and the ones that do surface an uncaught error on
  `window` instead of a clean refusal.

  What actually changes on a readonly board:

  - **The mouse no longer moves anything.** `DefaultTool.dragStart` went straight
    to `handleElementMove`, which writes `xywh` through a `@field()` accessor —
    raw `store.transact`, no crud, no exception. A drag on a readonly board wrote
    into the Yjs document exactly as on an editable one. The refusal sits in
    `InteractivityManager.handleElementMove` / `handleElementResize` /
    `handleElementRotate` / `requestElementClone` — the layer that actually
    writes, so no gesture entry point can go round it. Panning, rubber-band
    selection and plain selection stay available; moving content, alt-drag
    cloning and resizing do not.
  - **`edgeless-selected-rect` drops its 8 resize handles.** The gate existed but
    only ran on selection change, so a board switched to readonly while something
    was selected kept its handles — and dragging one wrote.
  - **Creation tools refuse to arm** (`p`, `Shift-p`, `c`, `t`, `n`, `f`, `e`,
    `s`). They call `surface.addElement` / `store.addBlock` directly and raised
    uncaught `BlockSuiteError`s on ordinary keystrokes. The whitelist lives on
    `ToolController.setTool`, the single bottleneck every entry point goes
    through — keyboard managers, the toolbar and its mixins, senior buttons —
    because `s` is bound by `shape-draggable.ts` straight onto the mixin and
    never reaches the edgeless keyboard manager. Selection, pan and the
    presentation navigator still switch.
  - **`createGroupFromSelectedCommand` / `ungroupCommand`** refuse **before**
    their `removeChild` calls, which used to run even though the follow-up
    `addElement` would refuse — orphaning the selection out of its parent group,
    or dissolving the group outright on `Shift+Mod+G`. This is the one
    destructive bug of the set.
  - **Mindmap keyboard writes**: node text overwrite on letter-typing (both the
    wrapped hotkeys and the generic keyDown listener), `addNode` on Enter/Tab,
    arrow-key element moves (arrow **navigation** stays), Backspace/Delete.
  - **`ValidationManager.setException` / `setProfile` / `revokeExceptionsOn`**
    return empty/`false`; every caller gates its `track` on those returns, so a
    write that never happened is never reported.
  - **`applyLastStyle`**: no targets, so the command's `when` fails and the
    keystroke falls through to the `redo-windows` alias that shares Mod+Y on
    Windows.

  `EdgelessCRUDExtension` (`addElement` / `updateElement` / `deleteElements` /
  `removeElement`) and `EdgelessRootService.removeElement` / `reorderElement` now
  refuse with a `console.error` instead of letting the model throw — the same
  contract as `store.updateBlock` / `deleteBlock` / `moveBlocks`. That is a change
  of failure MODE, not a new refusal: the surface model already said no.

  `framework/store` and `sync` are untouched.

- 6618345: Shift + wheel scrolls the canvas sideways on every platform

  Holding shift while turning the wheel scrolls the edgeless canvas horizontally.
  That only worked on Windows: elsewhere the gesture was handed straight to the
  vertical pan, so a plain mouse — one with a vertical wheel and nothing else —
  could not scroll sideways at all on macOS or Linux.

  The substitution now also applies whenever the browser reports no horizontal
  delta of its own, which is exactly the plain-mouse case. Trackpads and
  horizontal-capable mice, whose shift+wheel the OS already converts, are
  untouched.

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
- Updated dependencies [913da26]
- Updated dependencies [1b59f3c]
- Updated dependencies [41ab595]
- Updated dependencies [0bfc872]
- Updated dependencies [8ded589]
- Updated dependencies [50ab9ae]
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
- Updated dependencies [c2e1020]
- Updated dependencies [463989f]
- Updated dependencies [ceb2761]
- Updated dependencies [f7f23b2]
- Updated dependencies [751ac44]
- Updated dependencies [54488cd]
- Updated dependencies [9453013]
- Updated dependencies [695471f]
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
- Updated dependencies [3c5c97e]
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
- Updated dependencies [48e90f4]
- Updated dependencies [0991104]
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
  - @labre/data-view@0.32.0
  - @labre/affine-block-database@0.32.0
  - @labre/affine-block-edgeless-text@0.32.0
  - @labre/affine-model@0.32.0
  - @labre/affine-gfx-shape@0.32.0
  - @labre/affine-gfx-brush@0.32.0
  - @labre/affine-gfx-connector@0.32.0
  - @labre/affine-block-surface@0.32.0
  - @labre/affine-gfx-text@0.32.0
  - @labre/affine-gfx-group@0.32.0
  - @labre/affine-widget-edgeless-selected-rect@0.32.0
  - @labre/affine-inline-preset@0.32.0
  - @labre/global@0.32.0
  - @labre/affine-block-frame@0.32.0
  - @labre/affine-gfx-pointer@0.32.0
  - @labre/affine-widget-edgeless-toolbar@0.32.0
  - @labre/affine-block-attachment@0.32.0
  - @labre/affine-block-bookmark@0.32.0
  - @labre/affine-block-embed@0.32.0
  - @labre/affine-block-image@0.32.0
  - @labre/affine-block-paragraph@0.32.0
  - @labre/affine-gfx-mindmap@0.32.0
  - @labre/affine-gfx-note@0.32.0
  - @labre/affine-rich-text@0.32.0
  - @labre/affine-ext-loader@0.32.0

## 0.31.0

### Patch Changes

- Updated dependencies [6a663b6]
  - @labre/store@0.31.0
  - @labre/affine-block-attachment@0.31.0
  - @labre/affine-block-bookmark@0.31.0
  - @labre/affine-block-database@0.31.0
  - @labre/affine-block-edgeless-text@0.31.0
  - @labre/affine-block-embed@0.31.0
  - @labre/affine-block-frame@0.31.0
  - @labre/affine-block-image@0.31.0
  - @labre/affine-block-note@0.31.0
  - @labre/affine-block-paragraph@0.31.0
  - @labre/affine-block-surface@0.31.0
  - @labre/affine-components@0.31.0
  - @labre/data-view@0.31.0
  - @labre/affine-ext-loader@0.31.0
  - @labre/affine-gfx-brush@0.31.0
  - @labre/affine-gfx-connector@0.31.0
  - @labre/affine-gfx-group@0.31.0
  - @labre/affine-gfx-mindmap@0.31.0
  - @labre/affine-gfx-note@0.31.0
  - @labre/affine-gfx-pointer@0.31.0
  - @labre/affine-gfx-shape@0.31.0
  - @labre/affine-gfx-text@0.31.0
  - @labre/affine-inline-preset@0.31.0
  - @labre/affine-model@0.31.0
  - @labre/affine-rich-text@0.31.0
  - @labre/affine-shared@0.31.0
  - @labre/std@0.31.0
  - @labre/affine-widget-edgeless-selected-rect@0.31.0
  - @labre/affine-widget-edgeless-toolbar@0.31.0
  - @labre/global@0.31.0

## 0.30.2

### Patch Changes

- @labre/affine-block-attachment@0.30.2
- @labre/affine-block-bookmark@0.30.2
- @labre/affine-block-database@0.30.2
- @labre/affine-block-edgeless-text@0.30.2
- @labre/affine-block-embed@0.30.2
- @labre/affine-block-frame@0.30.2
- @labre/affine-block-image@0.30.2
- @labre/affine-block-note@0.30.2
- @labre/affine-block-paragraph@0.30.2
- @labre/affine-block-surface@0.30.2
- @labre/affine-components@0.30.2
- @labre/data-view@0.30.2
- @labre/affine-ext-loader@0.30.2
- @labre/affine-gfx-brush@0.30.2
- @labre/affine-gfx-connector@0.30.2
- @labre/affine-gfx-group@0.30.2
- @labre/affine-gfx-mindmap@0.30.2
- @labre/affine-gfx-note@0.30.2
- @labre/affine-gfx-pointer@0.30.2
- @labre/affine-gfx-shape@0.30.2
- @labre/affine-gfx-text@0.30.2
- @labre/affine-inline-preset@0.30.2
- @labre/affine-model@0.30.2
- @labre/affine-rich-text@0.30.2
- @labre/affine-shared@0.30.2
- @labre/affine-widget-edgeless-selected-rect@0.30.2
- @labre/affine-widget-edgeless-toolbar@0.30.2
- @labre/global@0.30.2
- @labre/std@0.30.2
- @labre/store@0.30.2

## 0.30.1

### Patch Changes

- @labre/affine-block-attachment@0.30.1
- @labre/affine-block-bookmark@0.30.1
- @labre/affine-block-database@0.30.1
- @labre/affine-block-edgeless-text@0.30.1
- @labre/affine-block-embed@0.30.1
- @labre/affine-block-frame@0.30.1
- @labre/affine-block-image@0.30.1
- @labre/affine-block-note@0.30.1
- @labre/affine-block-paragraph@0.30.1
- @labre/affine-block-surface@0.30.1
- @labre/affine-components@0.30.1
- @labre/data-view@0.30.1
- @labre/affine-ext-loader@0.30.1
- @labre/affine-gfx-brush@0.30.1
- @labre/affine-gfx-connector@0.30.1
- @labre/affine-gfx-group@0.30.1
- @labre/affine-gfx-mindmap@0.30.1
- @labre/affine-gfx-note@0.30.1
- @labre/affine-gfx-pointer@0.30.1
- @labre/affine-gfx-shape@0.30.1
- @labre/affine-gfx-text@0.30.1
- @labre/affine-inline-preset@0.30.1
- @labre/affine-model@0.30.1
- @labre/affine-rich-text@0.30.1
- @labre/affine-shared@0.30.1
- @labre/affine-widget-edgeless-selected-rect@0.30.1
- @labre/affine-widget-edgeless-toolbar@0.30.1
- @labre/global@0.30.1
- @labre/std@0.30.1
- @labre/store@0.30.1

## 0.30.0

### Minor Changes

- 8de86f4: Shortcut manifest: chord sequences and per-mode scoping. A shortcut's keys are
  now a sequence of keystrokes (`['Mod-z']`, or `['w', 'c']` for "press w, then
  c"); the dispatcher keymap resolves multi-keystroke chords with a short arming
  timeout, never while typing in an editable. The `'page'`/`'edgeless'` shortcut
  scopes are now installed by the matching root view-extension branch, so scoped
  shortcuts only exist in that editor mode.

### Patch Changes

- Updated dependencies [9d0fe0c]
- Updated dependencies [4aeb85e]
- Updated dependencies [ecba791]
- Updated dependencies [8de86f4]
  - @labre/std@0.30.0
  - @labre/affine-block-frame@0.30.0
  - @labre/affine-model@0.30.0
  - @labre/affine-gfx-shape@0.30.0
  - @labre/affine-block-attachment@0.30.0
  - @labre/affine-block-bookmark@0.30.0
  - @labre/affine-block-database@0.30.0
  - @labre/affine-block-edgeless-text@0.30.0
  - @labre/affine-block-embed@0.30.0
  - @labre/affine-block-image@0.30.0
  - @labre/affine-block-note@0.30.0
  - @labre/affine-block-paragraph@0.30.0
  - @labre/affine-block-surface@0.30.0
  - @labre/affine-components@0.30.0
  - @labre/data-view@0.30.0
  - @labre/affine-gfx-brush@0.30.0
  - @labre/affine-gfx-connector@0.30.0
  - @labre/affine-gfx-group@0.30.0
  - @labre/affine-gfx-mindmap@0.30.0
  - @labre/affine-gfx-note@0.30.0
  - @labre/affine-gfx-pointer@0.30.0
  - @labre/affine-gfx-text@0.30.0
  - @labre/affine-inline-preset@0.30.0
  - @labre/affine-rich-text@0.30.0
  - @labre/affine-shared@0.30.0
  - @labre/affine-widget-edgeless-selected-rect@0.30.0
  - @labre/affine-widget-edgeless-toolbar@0.30.0
  - @labre/affine-ext-loader@0.30.0
  - @labre/global@0.30.0
  - @labre/store@0.30.0

## 0.29.1

### Patch Changes

- @labre/affine-block-attachment@0.29.1
- @labre/affine-block-bookmark@0.29.1
- @labre/affine-block-database@0.29.1
- @labre/affine-block-edgeless-text@0.29.1
- @labre/affine-block-embed@0.29.1
- @labre/affine-block-frame@0.29.1
- @labre/affine-block-image@0.29.1
- @labre/affine-block-note@0.29.1
- @labre/affine-block-paragraph@0.29.1
- @labre/affine-block-surface@0.29.1
- @labre/affine-components@0.29.1
- @labre/data-view@0.29.1
- @labre/affine-ext-loader@0.29.1
- @labre/affine-gfx-brush@0.29.1
- @labre/affine-gfx-connector@0.29.1
- @labre/affine-gfx-group@0.29.1
- @labre/affine-gfx-mindmap@0.29.1
- @labre/affine-gfx-note@0.29.1
- @labre/affine-gfx-pointer@0.29.1
- @labre/affine-gfx-shape@0.29.1
- @labre/affine-gfx-text@0.29.1
- @labre/affine-inline-preset@0.29.1
- @labre/affine-model@0.29.1
- @labre/affine-rich-text@0.29.1
- @labre/affine-shared@0.29.1
- @labre/affine-widget-edgeless-selected-rect@0.29.1
- @labre/affine-widget-edgeless-toolbar@0.29.1
- @labre/global@0.29.1
- @labre/std@0.29.1
- @labre/store@0.29.1

## 0.29.0

### Minor Changes

- 9330750: Add an enumerable, host-overridable keyboard shortcut system (#30, phase 1).

  - `ShortcutDescriptor` + `ShortcutExtension` register shortcuts that are both
    manifest entries and binding sources; `ShortcutKeymapExtension` installs the
    effective keymap via the normal dispatcher mechanism.
  - `KeymapOverrideExtension(overrides)` lets the host rebind by id
    (`{ undo: ['Ctrl','Shift','Z'] }`) or disable (`'disabled'`); the effective
    combo is `override ?? default`.
  - Combo conflicts within a scope are reported (via an optional
    `ShortcutConflictReporterExtension`, else the console) and the duplicate is
    never bound silently.
  - Core `undo` / `redo` are migrated from the imperative page keymap to core
    descriptors, so they are now enumerable and rebindable.

  The framework-aware manifest (`getShortcutManifest(flags)`) and per-framework
  contributions are phase 2.

### Patch Changes

- 7aab287: Add `getShortcutManifest(flags)` (#30, phase 2): the enumerable, framework-aware
  shortcut manifest for a host "Shortcuts" settings panel. It returns the core
  shortcuts plus the shortcuts contributed by the currently-enabled frameworks
  (flag-gated like `getInternalViewExtensions`), as metadata-only entries (no
  runtime handler). Enumerable without an editor instance. Exposed at
  `@labre/affine/shortcuts`. The per-framework contribution seam is ready
  (`coreShortcuts` is now exported from the root block); no framework ships
  shortcuts yet, so the manifest currently returns core only.
- Updated dependencies [7375b9a]
- Updated dependencies [3a3c99b]
- Updated dependencies [43462b5]
- Updated dependencies [054423b]
- Updated dependencies [ab409c5]
- Updated dependencies [40db887]
- Updated dependencies [9330750]
  - @labre/affine-shared@0.29.0
  - @labre/affine-gfx-mindmap@0.29.0
  - @labre/std@0.29.0
  - @labre/affine-block-attachment@0.29.0
  - @labre/affine-block-bookmark@0.29.0
  - @labre/affine-block-database@0.29.0
  - @labre/affine-block-edgeless-text@0.29.0
  - @labre/affine-block-embed@0.29.0
  - @labre/affine-block-frame@0.29.0
  - @labre/affine-block-image@0.29.0
  - @labre/affine-block-note@0.29.0
  - @labre/affine-block-paragraph@0.29.0
  - @labre/affine-block-surface@0.29.0
  - @labre/affine-components@0.29.0
  - @labre/data-view@0.29.0
  - @labre/affine-gfx-brush@0.29.0
  - @labre/affine-gfx-connector@0.29.0
  - @labre/affine-gfx-group@0.29.0
  - @labre/affine-gfx-note@0.29.0
  - @labre/affine-gfx-pointer@0.29.0
  - @labre/affine-gfx-shape@0.29.0
  - @labre/affine-gfx-text@0.29.0
  - @labre/affine-inline-preset@0.29.0
  - @labre/affine-rich-text@0.29.0
  - @labre/affine-widget-edgeless-selected-rect@0.29.0
  - @labre/affine-widget-edgeless-toolbar@0.29.0
  - @labre/affine-model@0.29.0
  - @labre/affine-ext-loader@0.29.0
  - @labre/global@0.29.0
  - @labre/store@0.29.0

## 0.28.0

### Patch Changes

- Updated dependencies [1cd6c92]
- Updated dependencies [65cc055]
  - @labre/affine-block-database@0.28.0
  - @labre/data-view@0.28.0
  - @labre/std@0.28.0
  - @labre/affine-block-attachment@0.28.0
  - @labre/affine-block-bookmark@0.28.0
  - @labre/affine-block-edgeless-text@0.28.0
  - @labre/affine-block-embed@0.28.0
  - @labre/affine-block-frame@0.28.0
  - @labre/affine-block-image@0.28.0
  - @labre/affine-block-note@0.28.0
  - @labre/affine-block-paragraph@0.28.0
  - @labre/affine-block-surface@0.28.0
  - @labre/affine-components@0.28.0
  - @labre/affine-gfx-brush@0.28.0
  - @labre/affine-gfx-connector@0.28.0
  - @labre/affine-gfx-group@0.28.0
  - @labre/affine-gfx-mindmap@0.28.0
  - @labre/affine-gfx-note@0.28.0
  - @labre/affine-gfx-pointer@0.28.0
  - @labre/affine-gfx-shape@0.28.0
  - @labre/affine-gfx-text@0.28.0
  - @labre/affine-inline-preset@0.28.0
  - @labre/affine-model@0.28.0
  - @labre/affine-rich-text@0.28.0
  - @labre/affine-shared@0.28.0
  - @labre/affine-widget-edgeless-selected-rect@0.28.0
  - @labre/affine-widget-edgeless-toolbar@0.28.0
  - @labre/affine-ext-loader@0.28.0
  - @labre/global@0.28.0
  - @labre/store@0.28.0

## 0.27.0

### Minor Changes

- 91f6397: Round out the canvas element link feature (edit / remove / groups / a11y).

  - The context menu is now link-state aware: an unlinked element shows **Link**,
    a linked one shows **Edit link** (re-pick a doc or URL) and **Remove link**
    (clears the stored target). External-URL links now emit a `Link` telemetry
    event, matching the existing `LinkedDocCreated` for doc links.
  - The hover arrow now resolves to the nearest **linked group**: hovering a child
    of a group that carries a link shows the arrow on the group's bounds (a child
    with its own link still wins).
  - The hover arrow is keyboard accessible: `role="button"`, focusable, with an
    `aria-label`/`title` and Enter/Space activation.
  - **Link** / **Edit link** are hidden when the host does not provide
    `QuickSearchProvider` (they would otherwise no-op); **Remove link** stays
    available since clearing needs no picker.

- 91f6397: Link a canvas drawing element to an existing doc or an external URL.

  A new **Link** item in the edgeless element context menu opens the same
  quick-search modal as the existing link feature (doc of the workspace _or_ an
  internet URL) and attaches the chosen target to the selected drawing element
  (shape, text, connector, group — anything but blocks/frames). The link is
  stored as two optional fields on the surface element base model
  (`externalLink` / `linkedDocId`), which are backward-compatible (old documents
  read `undefined`, no migration).

  When the linked element is hovered on the canvas, a small arrow button appears
  (via the `edgeless-element-link` widget): clicking it opens the doc in the host
  side-view (through `docLinkClicked`) or the URL in a new tab. Minimal by
  design — no embed card, unlike "Create linked doc".

  Out of scope for v1: links on block-type canvas elements (image / note /
  bookmark), selecting-time affordance, and editing/removing the link from the
  menu.

### Patch Changes

- Updated dependencies [14ef3e7]
- Updated dependencies [91f6397]
- Updated dependencies [91f6397]
  - @labre/affine-block-database@0.27.0
  - @labre/affine-widget-edgeless-selected-rect@0.27.0
  - @labre/std@0.27.0
  - @labre/affine-block-attachment@0.27.0
  - @labre/affine-block-bookmark@0.27.0
  - @labre/affine-block-edgeless-text@0.27.0
  - @labre/affine-block-embed@0.27.0
  - @labre/affine-block-frame@0.27.0
  - @labre/affine-block-image@0.27.0
  - @labre/affine-block-note@0.27.0
  - @labre/affine-block-paragraph@0.27.0
  - @labre/affine-block-surface@0.27.0
  - @labre/affine-components@0.27.0
  - @labre/data-view@0.27.0
  - @labre/affine-gfx-brush@0.27.0
  - @labre/affine-gfx-connector@0.27.0
  - @labre/affine-gfx-group@0.27.0
  - @labre/affine-gfx-mindmap@0.27.0
  - @labre/affine-gfx-note@0.27.0
  - @labre/affine-gfx-pointer@0.27.0
  - @labre/affine-gfx-shape@0.27.0
  - @labre/affine-gfx-text@0.27.0
  - @labre/affine-inline-preset@0.27.0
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
  - @labre/affine-block-database@0.26.0
  - @labre/affine-model@0.26.0
  - @labre/affine-components@0.26.0
  - @labre/affine-gfx-mindmap@0.26.0
  - @labre/affine-block-attachment@0.26.0
  - @labre/affine-block-bookmark@0.26.0
  - @labre/affine-block-edgeless-text@0.26.0
  - @labre/affine-block-embed@0.26.0
  - @labre/affine-block-frame@0.26.0
  - @labre/affine-block-image@0.26.0
  - @labre/affine-block-note@0.26.0
  - @labre/affine-block-paragraph@0.26.0
  - @labre/affine-block-surface@0.26.0
  - @labre/affine-gfx-brush@0.26.0
  - @labre/affine-gfx-connector@0.26.0
  - @labre/affine-gfx-group@0.26.0
  - @labre/affine-gfx-note@0.26.0
  - @labre/affine-gfx-pointer@0.26.0
  - @labre/affine-gfx-shape@0.26.0
  - @labre/affine-gfx-text@0.26.0
  - @labre/affine-inline-preset@0.26.0
  - @labre/affine-rich-text@0.26.0
  - @labre/affine-shared@0.26.0
  - @labre/affine-widget-edgeless-selected-rect@0.26.0
  - @labre/affine-widget-edgeless-toolbar@0.26.0
  - @labre/data-view@0.26.0
  - @labre/affine-ext-loader@0.26.0
  - @labre/global@0.26.0
  - @labre/std@0.26.0
  - @labre/store@0.26.0

## 0.25.0

### Patch Changes

- Updated dependencies [8960a6c]
- Updated dependencies [6795191]
  - @labre/affine-block-database@0.25.0
  - @labre/affine-model@0.25.0
  - @labre/affine-components@0.25.0
  - @labre/affine-gfx-mindmap@0.25.0
  - @labre/affine-block-attachment@0.25.0
  - @labre/affine-block-bookmark@0.25.0
  - @labre/affine-block-edgeless-text@0.25.0
  - @labre/affine-block-embed@0.25.0
  - @labre/affine-block-frame@0.25.0
  - @labre/affine-block-image@0.25.0
  - @labre/affine-block-note@0.25.0
  - @labre/affine-block-paragraph@0.25.0
  - @labre/affine-block-surface@0.25.0
  - @labre/affine-gfx-brush@0.25.0
  - @labre/affine-gfx-connector@0.25.0
  - @labre/affine-gfx-group@0.25.0
  - @labre/affine-gfx-note@0.25.0
  - @labre/affine-gfx-pointer@0.25.0
  - @labre/affine-gfx-shape@0.25.0
  - @labre/affine-gfx-text@0.25.0
  - @labre/affine-inline-preset@0.25.0
  - @labre/affine-rich-text@0.25.0
  - @labre/affine-shared@0.25.0
  - @labre/affine-widget-edgeless-selected-rect@0.25.0
  - @labre/affine-widget-edgeless-toolbar@0.25.0
  - @labre/data-view@0.25.0
  - @labre/affine-ext-loader@0.25.0
  - @labre/global@0.25.0
  - @labre/std@0.25.0
  - @labre/store@0.25.0

## 0.24.0

### Patch Changes

- Updated dependencies [bc31490]
- Updated dependencies [bc31490]
  - @labre/affine-gfx-mindmap@0.24.0
  - @labre/affine-block-attachment@0.24.0
  - @labre/affine-block-bookmark@0.24.0
  - @labre/affine-block-database@0.24.0
  - @labre/affine-block-edgeless-text@0.24.0
  - @labre/affine-block-embed@0.24.0
  - @labre/affine-block-frame@0.24.0
  - @labre/affine-block-image@0.24.0
  - @labre/affine-block-note@0.24.0
  - @labre/affine-block-paragraph@0.24.0
  - @labre/affine-block-surface@0.24.0
  - @labre/affine-components@0.24.0
  - @labre/data-view@0.24.0
  - @labre/affine-ext-loader@0.24.0
  - @labre/affine-gfx-brush@0.24.0
  - @labre/affine-gfx-connector@0.24.0
  - @labre/affine-gfx-group@0.24.0
  - @labre/affine-gfx-note@0.24.0
  - @labre/affine-gfx-pointer@0.24.0
  - @labre/affine-gfx-shape@0.24.0
  - @labre/affine-gfx-text@0.24.0
  - @labre/affine-inline-preset@0.24.0
  - @labre/affine-model@0.24.0
  - @labre/affine-rich-text@0.24.0
  - @labre/affine-shared@0.24.0
  - @labre/affine-widget-edgeless-selected-rect@0.24.0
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
  - @labre/affine-block-database@0.23.3
  - @labre/affine-block-edgeless-text@0.23.3
  - @labre/affine-block-embed@0.23.3
  - @labre/affine-block-frame@0.23.3
  - @labre/affine-block-image@0.23.3
  - @labre/affine-block-note@0.23.3
  - @labre/affine-block-paragraph@0.23.3
  - @labre/affine-block-surface@0.23.3
  - @labre/affine-components@0.23.3
  - @labre/data-view@0.23.3
  - @labre/affine-gfx-brush@0.23.3
  - @labre/affine-gfx-connector@0.23.3
  - @labre/affine-gfx-group@0.23.3
  - @labre/affine-gfx-mindmap@0.23.3
  - @labre/affine-gfx-note@0.23.3
  - @labre/affine-gfx-pointer@0.23.3
  - @labre/affine-gfx-shape@0.23.3
  - @labre/affine-gfx-text@0.23.3
  - @labre/affine-inline-preset@0.23.3
  - @labre/affine-rich-text@0.23.3
  - @labre/affine-widget-edgeless-selected-rect@0.23.3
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
  - @labre/affine-block-database@0.23.2
  - @labre/affine-block-edgeless-text@0.23.2
  - @labre/affine-block-embed@0.23.2
  - @labre/affine-block-frame@0.23.2
  - @labre/affine-block-image@0.23.2
  - @labre/affine-block-note@0.23.2
  - @labre/affine-block-paragraph@0.23.2
  - @labre/affine-block-surface@0.23.2
  - @labre/affine-components@0.23.2
  - @labre/data-view@0.23.2
  - @labre/affine-gfx-brush@0.23.2
  - @labre/affine-gfx-connector@0.23.2
  - @labre/affine-gfx-group@0.23.2
  - @labre/affine-gfx-mindmap@0.23.2
  - @labre/affine-gfx-note@0.23.2
  - @labre/affine-gfx-pointer@0.23.2
  - @labre/affine-gfx-shape@0.23.2
  - @labre/affine-gfx-text@0.23.2
  - @labre/affine-inline-preset@0.23.2
  - @labre/affine-rich-text@0.23.2
  - @labre/affine-widget-edgeless-selected-rect@0.23.2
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
  - @labre/affine-block-database@0.23.1
  - @labre/affine-block-edgeless-text@0.23.1
  - @labre/affine-block-embed@0.23.1
  - @labre/affine-block-frame@0.23.1
  - @labre/affine-block-image@0.23.1
  - @labre/affine-block-note@0.23.1
  - @labre/affine-block-paragraph@0.23.1
  - @labre/affine-block-surface@0.23.1
  - @labre/affine-components@0.23.1
  - @labre/data-view@0.23.1
  - @labre/affine-gfx-brush@0.23.1
  - @labre/affine-gfx-connector@0.23.1
  - @labre/affine-gfx-group@0.23.1
  - @labre/affine-gfx-mindmap@0.23.1
  - @labre/affine-gfx-note@0.23.1
  - @labre/affine-gfx-pointer@0.23.1
  - @labre/affine-gfx-shape@0.23.1
  - @labre/affine-gfx-text@0.23.1
  - @labre/affine-inline-preset@0.23.1
  - @labre/affine-rich-text@0.23.1
  - @labre/affine-widget-edgeless-selected-rect@0.23.1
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
  - @labre/affine-block-database@0.23.0
  - @labre/affine-block-edgeless-text@0.23.0
  - @labre/affine-block-embed@0.23.0
  - @labre/affine-block-frame@0.23.0
  - @labre/affine-block-image@0.23.0
  - @labre/affine-block-note@0.23.0
  - @labre/affine-block-paragraph@0.23.0
  - @labre/affine-components@0.23.0
  - @labre/affine-gfx-brush@0.23.0
  - @labre/affine-gfx-connector@0.23.0
  - @labre/affine-gfx-group@0.23.0
  - @labre/affine-gfx-mindmap@0.23.0
  - @labre/affine-gfx-note@0.23.0
  - @labre/affine-gfx-pointer@0.23.0
  - @labre/affine-gfx-shape@0.23.0
  - @labre/affine-gfx-text@0.23.0
  - @labre/affine-inline-preset@0.23.0
  - @labre/affine-rich-text@0.23.0
  - @labre/affine-widget-edgeless-selected-rect@0.23.0
  - @labre/data-view@0.23.0
  - @labre/affine-ext-loader@0.23.0
  - @labre/global@0.23.0
  - @labre/std@0.23.0
  - @labre/store@0.23.0
