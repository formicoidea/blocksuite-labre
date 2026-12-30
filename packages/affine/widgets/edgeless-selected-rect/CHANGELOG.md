# @labre/affine-widget-edgeless-selected-rect

## 6.0.0

### Patch Changes

- f23b469: The rest of the editor's chrome follows the dark theme: the phone panel's Embed and GitHub icons, the collapsed note's chevron, the embed cards' loading and error pictures, the canvas previews of a new note and a new frame, the Templates panel's spinner and scrollbar, the outline viewer's headings, the equation editor's confirm mark and the shadows of the database cards and floating panels now read theme tokens. In light, the code block's line numbers turn to the secondary grey they were meant to have; the rest looks as before.

  **Breaking change.** `@formicoidea/labre-core/components/icons` no longer exports `HighLightDuotoneIcon`. Import `HighLightDuotoneIcon` from `@blocksuite/icons/lit` instead. The unused custom element `affine-database-new-record-preview` is no longer registered.

- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
- Updated dependencies [f23b469]
  - @labre/affine-block-surface@6.0.0
  - @labre/affine-gfx-text@6.0.0
  - @labre/affine-gfx-shape@6.0.0
  - @labre/affine-gfx-connector@6.0.0
  - @labre/affine-components@6.0.0
  - @labre/affine-gfx-mindmap@6.0.0
  - @labre/affine-block-frame@6.0.0
  - @labre/affine-inline-reference@6.0.0
  - @labre/affine-ext-loader@6.0.0
  - @labre/affine-model@6.0.0
  - @labre/affine-shared@6.0.0
  - @labre/global@6.0.0
  - @labre/std@6.0.0

## 5.7.0

### Patch Changes

- Updated dependencies [3e64245]
- Updated dependencies [42f50cc]
  - @labre/affine-shared@5.7.0
  - @labre/affine-components@5.7.0
  - @labre/affine-block-frame@5.7.0
  - @labre/affine-block-surface@5.7.0
  - @labre/affine-gfx-connector@5.7.0
  - @labre/affine-gfx-mindmap@5.7.0
  - @labre/affine-gfx-shape@5.7.0
  - @labre/affine-gfx-text@5.7.0
  - @labre/affine-inline-reference@5.7.0
  - @labre/affine-ext-loader@5.7.0
  - @labre/affine-model@5.7.0
  - @labre/global@5.7.0
  - @labre/std@5.7.0

## 5.6.0

### Patch Changes

- 6eb3746: The stored box of a canvas text is the size its text is laid out at, whatever the zoom, the rotation or the part of the canvas in view: a rotated text no longer stores the box around its rotation, and the 50px minimum width no longer grows with the zoom. Only the author of a change stores it: a viewer writes nothing, so a text moved right after typing stays where it was put, and a viewer gets no undo step for someone else's words. An undo made at another zoom can be redone, and an undo no longer sends a text two people typed in to the origin. Opening a document or looking at it writes nothing: a missing or wrong box is corrected, outside the undo history, by the first click on the text, edit, move, resize or rotation, once its font is in and the text is on screen. Until then the pointer, the marquee and the selection frame go by the text as drawn. A new text whose font is still to come keeps the width it is drawn at when it is left, not the 50px it started with. A view can implement `beforeTransform()` to correct what a gesture is about to read; `store.history.correct()` writes outside the history without hiding the step below; `FontLoaderService.isLoaded()` tells whether a font file is in (#921, upstream AFFiNE #16109).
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
- Updated dependencies [c987b13]
- Updated dependencies [14e0596]
- Updated dependencies [63b654c]
- Updated dependencies [6eb3746]
- Updated dependencies [10a1065]
  - @labre/affine-shared@5.6.0
  - @labre/affine-components@5.6.0
  - @labre/std@5.6.0
  - @labre/affine-model@5.6.0
  - @labre/affine-block-surface@5.6.0
  - @labre/affine-gfx-text@5.6.0
  - @labre/affine-block-frame@5.6.0
  - @labre/affine-gfx-connector@5.6.0
  - @labre/affine-gfx-mindmap@5.6.0
  - @labre/affine-gfx-shape@5.6.0
  - @labre/affine-inline-reference@5.6.0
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
  - @labre/affine-block-frame@5.5.1
  - @labre/affine-gfx-connector@5.5.1
  - @labre/affine-gfx-mindmap@5.5.1
  - @labre/affine-gfx-shape@5.5.1
  - @labre/affine-gfx-text@5.5.1
  - @labre/affine-inline-reference@5.5.1
  - @labre/affine-ext-loader@5.5.1
  - @labre/affine-model@5.5.1
  - @labre/global@5.5.1
  - @labre/std@5.5.1

## 5.5.0

### Patch Changes

- Updated dependencies [633bd04]
- Updated dependencies [633bd04]
  - @labre/affine-shared@5.5.0
  - @labre/affine-components@5.5.0
  - @labre/affine-block-frame@5.5.0
  - @labre/affine-block-surface@5.5.0
  - @labre/affine-gfx-connector@5.5.0
  - @labre/affine-gfx-mindmap@5.5.0
  - @labre/affine-gfx-shape@5.5.0
  - @labre/affine-gfx-text@5.5.0
  - @labre/affine-inline-reference@5.5.0
  - @labre/affine-ext-loader@5.5.0
  - @labre/affine-model@5.5.0
  - @labre/global@5.5.0
  - @labre/std@5.5.0

## 5.4.0

### Patch Changes

- Updated dependencies [f29dd5c]
  - @labre/affine-components@5.4.0
  - @labre/affine-block-frame@5.4.0
  - @labre/affine-block-surface@5.4.0
  - @labre/affine-gfx-connector@5.4.0
  - @labre/affine-gfx-mindmap@5.4.0
  - @labre/affine-gfx-shape@5.4.0
  - @labre/affine-gfx-text@5.4.0
  - @labre/affine-inline-reference@5.4.0
  - @labre/affine-ext-loader@5.4.0
  - @labre/affine-model@5.4.0
  - @labre/affine-shared@5.4.0
  - @labre/global@5.4.0
  - @labre/std@5.4.0

## 5.3.2

### Patch Changes

- a8f0784: On a readonly document a selected connector no longer shows its end and curve handles, and a drag on either no longer moves the connector's ends or its curve: before, the drag wrote them despite readonly (#855).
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
  - @labre/affine-gfx-mindmap@5.3.2
  - @labre/affine-gfx-shape@5.3.2
  - @labre/affine-block-frame@5.3.2
  - @labre/affine-gfx-text@5.3.2
  - @labre/affine-inline-reference@5.3.2
  - @labre/affine-model@5.3.2
  - @labre/affine-ext-loader@5.3.2
  - @labre/global@5.3.2

## 5.3.1

### Patch Changes

- @labre/affine-block-frame@5.3.1
- @labre/affine-block-surface@5.3.1
- @labre/affine-components@5.3.1
- @labre/affine-ext-loader@5.3.1
- @labre/affine-gfx-connector@5.3.1
- @labre/affine-gfx-mindmap@5.3.1
- @labre/affine-gfx-shape@5.3.1
- @labre/affine-gfx-text@5.3.1
- @labre/affine-inline-reference@5.3.1
- @labre/affine-model@5.3.1
- @labre/affine-shared@5.3.1
- @labre/global@5.3.1
- @labre/std@5.3.1

## 5.3.0

### Patch Changes

- Updated dependencies [dcde63d]
  - @labre/affine-components@5.3.0
  - @labre/affine-block-frame@5.3.0
  - @labre/affine-block-surface@5.3.0
  - @labre/affine-gfx-connector@5.3.0
  - @labre/affine-gfx-mindmap@5.3.0
  - @labre/affine-gfx-shape@5.3.0
  - @labre/affine-gfx-text@5.3.0
  - @labre/affine-inline-reference@5.3.0
  - @labre/affine-ext-loader@5.3.0
  - @labre/affine-model@5.3.0
  - @labre/affine-shared@5.3.0
  - @labre/global@5.3.0
  - @labre/std@5.3.0

## 5.2.0

### Patch Changes

- @labre/affine-block-frame@5.2.0
- @labre/affine-block-surface@5.2.0
- @labre/affine-components@5.2.0
- @labre/affine-ext-loader@5.2.0
- @labre/affine-gfx-connector@5.2.0
- @labre/affine-gfx-mindmap@5.2.0
- @labre/affine-gfx-shape@5.2.0
- @labre/affine-gfx-text@5.2.0
- @labre/affine-inline-reference@5.2.0
- @labre/affine-model@5.2.0
- @labre/affine-shared@5.2.0
- @labre/global@5.2.0
- @labre/std@5.2.0

## 5.1.0

### Patch Changes

- Updated dependencies [ed62500]
- Updated dependencies [5894256]
  - @labre/affine-gfx-mindmap@5.1.0
  - @labre/affine-shared@5.1.0
  - @labre/affine-model@5.1.0
  - @labre/affine-gfx-shape@5.1.0
  - @labre/affine-block-surface@5.1.0
  - @labre/affine-block-frame@5.1.0
  - @labre/affine-components@5.1.0
  - @labre/affine-gfx-connector@5.1.0
  - @labre/affine-gfx-text@5.1.0
  - @labre/affine-inline-reference@5.1.0
  - @labre/affine-ext-loader@5.1.0
  - @labre/global@5.1.0
  - @labre/std@5.1.0

## 5.0.0

### Patch Changes

- Updated dependencies [6094855]
- Updated dependencies [e925796]
  - @labre/affine-gfx-connector@5.0.0
  - @labre/global@5.0.0
  - @labre/affine-shared@5.0.0
  - @labre/affine-components@5.0.0
  - @labre/affine-gfx-mindmap@5.0.0
  - @labre/affine-gfx-shape@5.0.0
  - @labre/affine-block-frame@5.0.0
  - @labre/affine-block-surface@5.0.0
  - @labre/affine-ext-loader@5.0.0
  - @labre/affine-gfx-text@5.0.0
  - @labre/affine-inline-reference@5.0.0
  - @labre/affine-model@5.0.0
  - @labre/std@5.0.0

## 4.12.0

### Patch Changes

- Updated dependencies [681d162]
- Updated dependencies [3824afb]
- Updated dependencies [83f4bb2]
  - @labre/affine-model@4.12.0
  - @labre/affine-gfx-connector@4.12.0
  - @labre/affine-shared@4.12.0
  - @labre/affine-block-frame@4.12.0
  - @labre/affine-block-surface@4.12.0
  - @labre/affine-components@4.12.0
  - @labre/affine-gfx-mindmap@4.12.0
  - @labre/affine-gfx-shape@4.12.0
  - @labre/affine-gfx-text@4.12.0
  - @labre/affine-inline-reference@4.12.0
  - @labre/affine-ext-loader@4.12.0
  - @labre/global@4.12.0
  - @labre/std@4.12.0

## 4.11.0

### Patch Changes

- Updated dependencies [a387aa7]
- Updated dependencies [af6689a]
- Updated dependencies [ce29ba4]
  - @labre/affine-gfx-connector@4.11.0
  - @labre/global@4.11.0
  - @labre/affine-shared@4.11.0
  - @labre/affine-gfx-mindmap@4.11.0
  - @labre/affine-gfx-shape@4.11.0
  - @labre/affine-block-frame@4.11.0
  - @labre/affine-block-surface@4.11.0
  - @labre/affine-components@4.11.0
  - @labre/affine-ext-loader@4.11.0
  - @labre/affine-gfx-text@4.11.0
  - @labre/affine-inline-reference@4.11.0
  - @labre/affine-model@4.11.0
  - @labre/std@4.11.0

## 4.10.0

### Patch Changes

- Updated dependencies [0c97886]
  - @labre/affine-gfx-connector@4.10.0
  - @labre/affine-gfx-shape@4.10.0
  - @labre/affine-gfx-mindmap@4.10.0
  - @labre/affine-block-frame@4.10.0
  - @labre/affine-block-surface@4.10.0
  - @labre/affine-components@4.10.0
  - @labre/affine-ext-loader@4.10.0
  - @labre/affine-gfx-text@4.10.0
  - @labre/affine-inline-reference@4.10.0
  - @labre/affine-model@4.10.0
  - @labre/affine-shared@4.10.0
  - @labre/global@4.10.0
  - @labre/std@4.10.0

## 4.9.0

### Patch Changes

- Updated dependencies [b28f9e0]
- Updated dependencies [3c98c60]
- Updated dependencies [bff537a]
- Updated dependencies [bb2c36b]
- Updated dependencies [37b0fca]
- Updated dependencies [ece6a19]
  - @labre/affine-shared@4.9.0
  - @labre/affine-inline-reference@4.9.0
  - @labre/std@4.9.0
  - @labre/affine-components@4.9.0
  - @labre/affine-block-surface@4.9.0
  - @labre/affine-block-frame@4.9.0
  - @labre/affine-gfx-connector@4.9.0
  - @labre/affine-gfx-mindmap@4.9.0
  - @labre/affine-gfx-shape@4.9.0
  - @labre/affine-gfx-text@4.9.0
  - @labre/affine-model@4.9.0
  - @labre/affine-ext-loader@4.9.0
  - @labre/global@4.9.0

## 4.8.1

### Patch Changes

- Updated dependencies [03806c4]
  - @labre/affine-inline-reference@4.8.1
  - @labre/affine-block-frame@4.8.1
  - @labre/affine-block-surface@4.8.1
  - @labre/affine-components@4.8.1
  - @labre/affine-ext-loader@4.8.1
  - @labre/affine-gfx-connector@4.8.1
  - @labre/affine-gfx-mindmap@4.8.1
  - @labre/affine-gfx-shape@4.8.1
  - @labre/affine-gfx-text@4.8.1
  - @labre/affine-model@4.8.1
  - @labre/affine-shared@4.8.1
  - @labre/global@4.8.1
  - @labre/std@4.8.1

## 4.8.0

### Patch Changes

- Updated dependencies [b687138]
- Updated dependencies [2564768]
  - @labre/affine-shared@4.8.0
  - @labre/affine-inline-reference@4.8.0
  - @labre/std@4.8.0
  - @labre/affine-block-frame@4.8.0
  - @labre/affine-block-surface@4.8.0
  - @labre/affine-components@4.8.0
  - @labre/affine-gfx-connector@4.8.0
  - @labre/affine-gfx-mindmap@4.8.0
  - @labre/affine-gfx-shape@4.8.0
  - @labre/affine-gfx-text@4.8.0
  - @labre/affine-model@4.8.0
  - @labre/affine-ext-loader@4.8.0
  - @labre/global@4.8.0

## 4.7.0

### Patch Changes

- Updated dependencies [14247c0]
- Updated dependencies [5da6a9c]
- Updated dependencies [3c11be6]
  - @labre/affine-block-surface@4.7.0
  - @labre/affine-model@4.7.0
  - @labre/affine-block-frame@4.7.0
  - @labre/affine-gfx-connector@4.7.0
  - @labre/affine-gfx-mindmap@4.7.0
  - @labre/affine-gfx-shape@4.7.0
  - @labre/affine-gfx-text@4.7.0
  - @labre/affine-components@4.7.0
  - @labre/affine-inline-reference@4.7.0
  - @labre/affine-shared@4.7.0
  - @labre/affine-ext-loader@4.7.0
  - @labre/global@4.7.0
  - @labre/std@4.7.0

## 4.6.1

### Patch Changes

- @labre/affine-block-frame@4.6.1
- @labre/affine-block-surface@4.6.1
- @labre/affine-components@4.6.1
- @labre/affine-ext-loader@4.6.1
- @labre/affine-gfx-connector@4.6.1
- @labre/affine-gfx-mindmap@4.6.1
- @labre/affine-gfx-shape@4.6.1
- @labre/affine-gfx-text@4.6.1
- @labre/affine-inline-reference@4.6.1
- @labre/affine-model@4.6.1
- @labre/affine-shared@4.6.1
- @labre/global@4.6.1
- @labre/std@4.6.1

## 4.6.0

### Patch Changes

- @labre/affine-block-frame@4.6.0
- @labre/affine-block-surface@4.6.0
- @labre/affine-components@4.6.0
- @labre/affine-ext-loader@4.6.0
- @labre/affine-gfx-connector@4.6.0
- @labre/affine-gfx-mindmap@4.6.0
- @labre/affine-gfx-shape@4.6.0
- @labre/affine-gfx-text@4.6.0
- @labre/affine-inline-reference@4.6.0
- @labre/affine-model@4.6.0
- @labre/affine-shared@4.6.0
- @labre/global@4.6.0
- @labre/std@4.6.0

## 4.5.0

### Patch Changes

- Updated dependencies [0473985]
  - @labre/affine-shared@4.5.0
  - @labre/affine-block-frame@4.5.0
  - @labre/affine-block-surface@4.5.0
  - @labre/affine-components@4.5.0
  - @labre/affine-gfx-connector@4.5.0
  - @labre/affine-gfx-mindmap@4.5.0
  - @labre/affine-gfx-shape@4.5.0
  - @labre/affine-gfx-text@4.5.0
  - @labre/affine-inline-reference@4.5.0
  - @labre/affine-ext-loader@4.5.0
  - @labre/affine-model@4.5.0
  - @labre/global@4.5.0
  - @labre/std@4.5.0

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
  - @labre/affine-block-surface@4.4.0
  - @labre/affine-block-frame@4.4.0
  - @labre/affine-gfx-mindmap@4.4.0
  - @labre/affine-gfx-shape@4.4.0
  - @labre/affine-gfx-text@4.4.0
  - @labre/affine-inline-reference@4.4.0
  - @labre/affine-model@4.4.0
  - @labre/affine-ext-loader@4.4.0
  - @labre/global@4.4.0

## 4.3.0

### Patch Changes

- Updated dependencies [bba6fbd]
  - @labre/affine-components@4.3.0
  - @labre/affine-block-frame@4.3.0
  - @labre/affine-block-surface@4.3.0
  - @labre/affine-gfx-connector@4.3.0
  - @labre/affine-gfx-mindmap@4.3.0
  - @labre/affine-gfx-shape@4.3.0
  - @labre/affine-gfx-text@4.3.0
  - @labre/affine-inline-reference@4.3.0
  - @labre/affine-ext-loader@4.3.0
  - @labre/affine-model@4.3.0
  - @labre/affine-shared@4.3.0
  - @labre/global@4.3.0
  - @labre/std@4.3.0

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
  - @labre/affine-gfx-shape@4.2.0
  - @labre/std@4.2.0
  - @labre/affine-shared@4.2.0
  - @labre/affine-components@4.2.0
  - @labre/affine-gfx-connector@4.2.0
  - @labre/affine-block-frame@4.2.0
  - @labre/affine-gfx-mindmap@4.2.0
  - @labre/affine-gfx-text@4.2.0
  - @labre/affine-block-surface@4.2.0
  - @labre/affine-inline-reference@4.2.0
  - @labre/affine-model@4.2.0
  - @labre/affine-ext-loader@4.2.0
  - @labre/global@4.2.0

## 4.1.0

### Patch Changes

- Updated dependencies [6d7a084]
- Updated dependencies [84c6752]
- Updated dependencies [55d12e4]
- Updated dependencies [f92920b]
- Updated dependencies [1d9baf6]
- Updated dependencies [f54c196]
- Updated dependencies [bd9ba02]
- Updated dependencies [059fa65]
- Updated dependencies [810c0ed]
  - @labre/affine-components@4.1.0
  - @labre/affine-block-frame@4.1.0
  - @labre/affine-gfx-connector@4.1.0
  - @labre/affine-gfx-mindmap@4.1.0
  - @labre/affine-gfx-shape@4.1.0
  - @labre/affine-shared@4.1.0
  - @labre/std@4.1.0
  - @labre/affine-block-surface@4.1.0
  - @labre/affine-gfx-text@4.1.0
  - @labre/affine-inline-reference@4.1.0
  - @labre/affine-model@4.1.0
  - @labre/affine-ext-loader@4.1.0
  - @labre/global@4.1.0

## 4.0.0

### Patch Changes

- Updated dependencies [a5a067f]
  - @labre/affine-shared@4.0.0
  - @labre/affine-block-frame@4.0.0
  - @labre/affine-block-surface@4.0.0
  - @labre/affine-components@4.0.0
  - @labre/affine-ext-loader@4.0.0
  - @labre/affine-gfx-connector@4.0.0
  - @labre/affine-gfx-mindmap@4.0.0
  - @labre/affine-gfx-shape@4.0.0
  - @labre/affine-gfx-text@4.0.0
  - @labre/affine-inline-reference@4.0.0
  - @labre/affine-model@4.0.0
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
  - @labre/affine-block-frame@3.5.0
  - @labre/affine-block-surface@3.5.0
  - @labre/affine-gfx-connector@3.5.0
  - @labre/affine-gfx-mindmap@3.5.0
  - @labre/affine-gfx-shape@3.5.0
  - @labre/affine-inline-reference@3.5.0
  - @labre/affine-model@3.5.0
  - @labre/affine-ext-loader@3.5.0
  - @labre/global@3.5.0

## 3.4.0

### Patch Changes

- Updated dependencies [f0ccba0]
  - @labre/affine-components@3.4.0
  - @labre/affine-block-frame@3.4.0
  - @labre/affine-block-surface@3.4.0
  - @labre/affine-gfx-connector@3.4.0
  - @labre/affine-gfx-mindmap@3.4.0
  - @labre/affine-gfx-shape@3.4.0
  - @labre/affine-gfx-text@3.4.0
  - @labre/affine-inline-reference@3.4.0
  - @labre/affine-ext-loader@3.4.0
  - @labre/affine-model@3.4.0
  - @labre/affine-shared@3.4.0
  - @labre/global@3.4.0
  - @labre/std@3.4.0

## 3.3.0

### Patch Changes

- Updated dependencies [09a0c0b]
  - @labre/std@3.3.0
  - @labre/affine-shared@3.3.0
  - @labre/affine-block-frame@3.3.0
  - @labre/affine-block-surface@3.3.0
  - @labre/affine-components@3.3.0
  - @labre/affine-gfx-connector@3.3.0
  - @labre/affine-gfx-mindmap@3.3.0
  - @labre/affine-gfx-shape@3.3.0
  - @labre/affine-gfx-text@3.3.0
  - @labre/affine-inline-reference@3.3.0
  - @labre/affine-model@3.3.0
  - @labre/affine-ext-loader@3.3.0
  - @labre/global@3.3.0

## 3.2.0

### Patch Changes

- @labre/affine-block-frame@3.2.0
- @labre/affine-block-surface@3.2.0
- @labre/affine-components@3.2.0
- @labre/affine-ext-loader@3.2.0
- @labre/affine-gfx-connector@3.2.0
- @labre/affine-gfx-mindmap@3.2.0
- @labre/affine-gfx-shape@3.2.0
- @labre/affine-gfx-text@3.2.0
- @labre/affine-inline-reference@3.2.0
- @labre/affine-model@3.2.0
- @labre/affine-shared@3.2.0
- @labre/global@3.2.0
- @labre/std@3.2.0

## 3.1.0

### Patch Changes

- Updated dependencies [6181857]
  - @labre/affine-shared@3.1.0
  - @labre/affine-block-frame@3.1.0
  - @labre/affine-block-surface@3.1.0
  - @labre/affine-components@3.1.0
  - @labre/affine-gfx-connector@3.1.0
  - @labre/affine-gfx-mindmap@3.1.0
  - @labre/affine-gfx-shape@3.1.0
  - @labre/affine-gfx-text@3.1.0
  - @labre/affine-inline-reference@3.1.0
  - @labre/affine-ext-loader@3.1.0
  - @labre/affine-model@3.1.0
  - @labre/global@3.1.0
  - @labre/std@3.1.0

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
  - @labre/affine-gfx-mindmap@3.0.0
  - @labre/affine-block-frame@3.0.0
  - @labre/affine-block-surface@3.0.0
  - @labre/affine-gfx-connector@3.0.0
  - @labre/affine-gfx-shape@3.0.0
  - @labre/affine-gfx-text@3.0.0
  - @labre/affine-inline-reference@3.0.0
  - @labre/affine-ext-loader@3.0.0
  - @labre/affine-model@3.0.0
  - @labre/std@3.0.0

## 2.5.0

### Patch Changes

- @labre/affine-block-frame@2.5.0
- @labre/affine-block-surface@2.5.0
- @labre/affine-components@2.5.0
- @labre/affine-ext-loader@2.5.0
- @labre/affine-gfx-connector@2.5.0
- @labre/affine-gfx-mindmap@2.5.0
- @labre/affine-gfx-shape@2.5.0
- @labre/affine-gfx-text@2.5.0
- @labre/affine-inline-reference@2.5.0
- @labre/affine-model@2.5.0
- @labre/affine-shared@2.5.0
- @labre/global@2.5.0
- @labre/std@2.5.0

## 2.4.1

### Patch Changes

- @labre/affine-block-frame@2.4.1
- @labre/affine-block-surface@2.4.1
- @labre/affine-components@2.4.1
- @labre/affine-ext-loader@2.4.1
- @labre/affine-gfx-connector@2.4.1
- @labre/affine-gfx-mindmap@2.4.1
- @labre/affine-gfx-shape@2.4.1
- @labre/affine-gfx-text@2.4.1
- @labre/affine-inline-reference@2.4.1
- @labre/affine-model@2.4.1
- @labre/affine-shared@2.4.1
- @labre/global@2.4.1
- @labre/std@2.4.1

## 2.4.0

### Patch Changes

- @labre/affine-block-frame@2.4.0
- @labre/affine-block-surface@2.4.0
- @labre/affine-components@2.4.0
- @labre/affine-ext-loader@2.4.0
- @labre/affine-gfx-connector@2.4.0
- @labre/affine-gfx-mindmap@2.4.0
- @labre/affine-gfx-shape@2.4.0
- @labre/affine-gfx-text@2.4.0
- @labre/affine-inline-reference@2.4.0
- @labre/affine-model@2.4.0
- @labre/affine-shared@2.4.0
- @labre/global@2.4.0
- @labre/std@2.4.0

## 2.3.3

### Patch Changes

- @labre/affine-block-frame@2.3.3
- @labre/affine-block-surface@2.3.3
- @labre/affine-components@2.3.3
- @labre/affine-ext-loader@2.3.3
- @labre/affine-gfx-connector@2.3.3
- @labre/affine-gfx-mindmap@2.3.3
- @labre/affine-gfx-shape@2.3.3
- @labre/affine-gfx-text@2.3.3
- @labre/affine-inline-reference@2.3.3
- @labre/affine-model@2.3.3
- @labre/affine-shared@2.3.3
- @labre/global@2.3.3
- @labre/std@2.3.3

## 2.3.2

### Patch Changes

- @labre/affine-block-frame@2.3.2
- @labre/affine-block-surface@2.3.2
- @labre/affine-components@2.3.2
- @labre/affine-ext-loader@2.3.2
- @labre/affine-gfx-connector@2.3.2
- @labre/affine-gfx-mindmap@2.3.2
- @labre/affine-gfx-shape@2.3.2
- @labre/affine-gfx-text@2.3.2
- @labre/affine-inline-reference@2.3.2
- @labre/affine-model@2.3.2
- @labre/affine-shared@2.3.2
- @labre/global@2.3.2
- @labre/std@2.3.2

## 2.3.1

### Patch Changes

- @labre/affine-block-frame@2.3.1
- @labre/affine-block-surface@2.3.1
- @labre/affine-components@2.3.1
- @labre/affine-ext-loader@2.3.1
- @labre/affine-gfx-connector@2.3.1
- @labre/affine-gfx-mindmap@2.3.1
- @labre/affine-gfx-shape@2.3.1
- @labre/affine-gfx-text@2.3.1
- @labre/affine-inline-reference@2.3.1
- @labre/affine-model@2.3.1
- @labre/affine-shared@2.3.1
- @labre/global@2.3.1
- @labre/std@2.3.1

## 2.3.0

### Patch Changes

- @labre/affine-block-frame@2.3.0
- @labre/affine-block-surface@2.3.0
- @labre/affine-components@2.3.0
- @labre/affine-ext-loader@2.3.0
- @labre/affine-gfx-connector@2.3.0
- @labre/affine-gfx-mindmap@2.3.0
- @labre/affine-gfx-shape@2.3.0
- @labre/affine-gfx-text@2.3.0
- @labre/affine-inline-reference@2.3.0
- @labre/affine-model@2.3.0
- @labre/affine-shared@2.3.0
- @labre/global@2.3.0
- @labre/std@2.3.0

## 2.2.1

### Patch Changes

- @labre/affine-block-frame@2.2.1
- @labre/affine-block-surface@2.2.1
- @labre/affine-components@2.2.1
- @labre/affine-ext-loader@2.2.1
- @labre/affine-gfx-connector@2.2.1
- @labre/affine-gfx-mindmap@2.2.1
- @labre/affine-gfx-shape@2.2.1
- @labre/affine-gfx-text@2.2.1
- @labre/affine-inline-reference@2.2.1
- @labre/affine-model@2.2.1
- @labre/affine-shared@2.2.1
- @labre/global@2.2.1
- @labre/std@2.2.1

## 2.2.0

### Patch Changes

- @labre/affine-block-frame@2.2.0
- @labre/affine-block-surface@2.2.0
- @labre/affine-components@2.2.0
- @labre/affine-ext-loader@2.2.0
- @labre/affine-gfx-connector@2.2.0
- @labre/affine-gfx-mindmap@2.2.0
- @labre/affine-gfx-shape@2.2.0
- @labre/affine-gfx-text@2.2.0
- @labre/affine-inline-reference@2.2.0
- @labre/affine-model@2.2.0
- @labre/affine-shared@2.2.0
- @labre/global@2.2.0
- @labre/std@2.2.0

## 2.1.3

### Patch Changes

- @labre/affine-block-frame@2.1.3
- @labre/affine-block-surface@2.1.3
- @labre/affine-components@2.1.3
- @labre/affine-ext-loader@2.1.3
- @labre/affine-gfx-connector@2.1.3
- @labre/affine-gfx-mindmap@2.1.3
- @labre/affine-gfx-shape@2.1.3
- @labre/affine-gfx-text@2.1.3
- @labre/affine-inline-reference@2.1.3
- @labre/affine-model@2.1.3
- @labre/affine-shared@2.1.3
- @labre/global@2.1.3
- @labre/std@2.1.3

## 2.1.2

### Patch Changes

- @labre/affine-block-frame@2.1.2
- @labre/affine-block-surface@2.1.2
- @labre/affine-components@2.1.2
- @labre/affine-ext-loader@2.1.2
- @labre/affine-gfx-connector@2.1.2
- @labre/affine-gfx-mindmap@2.1.2
- @labre/affine-gfx-shape@2.1.2
- @labre/affine-gfx-text@2.1.2
- @labre/affine-inline-reference@2.1.2
- @labre/affine-model@2.1.2
- @labre/affine-shared@2.1.2
- @labre/global@2.1.2
- @labre/std@2.1.2

## 2.1.1

### Patch Changes

- @labre/affine-block-frame@2.1.1
- @labre/affine-block-surface@2.1.1
- @labre/affine-components@2.1.1
- @labre/affine-ext-loader@2.1.1
- @labre/affine-gfx-connector@2.1.1
- @labre/affine-gfx-mindmap@2.1.1
- @labre/affine-gfx-shape@2.1.1
- @labre/affine-gfx-text@2.1.1
- @labre/affine-inline-reference@2.1.1
- @labre/affine-model@2.1.1
- @labre/affine-shared@2.1.1
- @labre/global@2.1.1
- @labre/std@2.1.1

## 2.1.0

### Patch Changes

- @labre/affine-block-frame@2.1.0
- @labre/affine-block-surface@2.1.0
- @labre/affine-components@2.1.0
- @labre/affine-ext-loader@2.1.0
- @labre/affine-gfx-connector@2.1.0
- @labre/affine-gfx-mindmap@2.1.0
- @labre/affine-gfx-shape@2.1.0
- @labre/affine-gfx-text@2.1.0
- @labre/affine-inline-reference@2.1.0
- @labre/affine-model@2.1.0
- @labre/affine-shared@2.1.0
- @labre/global@2.1.0
- @labre/std@2.1.0

## 2.0.1

### Patch Changes

- @labre/affine-block-frame@2.0.1
- @labre/affine-block-surface@2.0.1
- @labre/affine-components@2.0.1
- @labre/affine-ext-loader@2.0.1
- @labre/affine-gfx-connector@2.0.1
- @labre/affine-gfx-mindmap@2.0.1
- @labre/affine-gfx-shape@2.0.1
- @labre/affine-gfx-text@2.0.1
- @labre/affine-inline-reference@2.0.1
- @labre/affine-model@2.0.1
- @labre/affine-shared@2.0.1
- @labre/global@2.0.1
- @labre/std@2.0.1

## 2.0.0

### Patch Changes

- @labre/affine-block-frame@2.0.0
- @labre/affine-block-surface@2.0.0
- @labre/affine-components@2.0.0
- @labre/affine-ext-loader@2.0.0
- @labre/affine-gfx-connector@2.0.0
- @labre/affine-gfx-mindmap@2.0.0
- @labre/affine-gfx-shape@2.0.0
- @labre/affine-gfx-text@2.0.0
- @labre/affine-inline-reference@2.0.0
- @labre/affine-model@2.0.0
- @labre/affine-shared@2.0.0
- @labre/global@2.0.0
- @labre/std@2.0.0

## 1.1.0

### Patch Changes

- @labre/affine-block-frame@1.1.0
- @labre/affine-block-surface@1.1.0
- @labre/affine-components@1.1.0
- @labre/affine-ext-loader@1.1.0
- @labre/affine-gfx-connector@1.1.0
- @labre/affine-gfx-mindmap@1.1.0
- @labre/affine-gfx-shape@1.1.0
- @labre/affine-gfx-text@1.1.0
- @labre/affine-inline-reference@1.1.0
- @labre/affine-model@1.1.0
- @labre/affine-shared@1.1.0
- @labre/global@1.1.0
- @labre/std@1.1.0

## 1.0.0

### Patch Changes

- @labre/affine-block-frame@1.0.0
- @labre/affine-block-surface@1.0.0
- @labre/affine-components@1.0.0
- @labre/affine-ext-loader@1.0.0
- @labre/affine-gfx-connector@1.0.0
- @labre/affine-gfx-mindmap@1.0.0
- @labre/affine-gfx-shape@1.0.0
- @labre/affine-gfx-text@1.0.0
- @labre/affine-inline-reference@1.0.0
- @labre/affine-model@1.0.0
- @labre/affine-shared@1.0.0
- @labre/global@1.0.0
- @labre/std@1.0.0

## 0.61.0

### Patch Changes

- @labre/affine-gfx-mindmap@0.61.0
- @labre/affine-block-frame@0.61.0
- @labre/affine-block-surface@0.61.0
- @labre/affine-components@0.61.0
- @labre/affine-ext-loader@0.61.0
- @labre/affine-gfx-connector@0.61.0
- @labre/affine-gfx-shape@0.61.0
- @labre/affine-gfx-text@0.61.0
- @labre/affine-inline-reference@0.61.0
- @labre/affine-model@0.61.0
- @labre/affine-shared@0.61.0
- @labre/global@0.61.0
- @labre/std@0.61.0

## 0.60.0

### Patch Changes

- @labre/affine-block-frame@0.60.0
- @labre/affine-block-surface@0.60.0
- @labre/affine-components@0.60.0
- @labre/affine-ext-loader@0.60.0
- @labre/affine-gfx-connector@0.60.0
- @labre/affine-gfx-mindmap@0.60.0
- @labre/affine-gfx-shape@0.60.0
- @labre/affine-gfx-text@0.60.0
- @labre/affine-inline-reference@0.60.0
- @labre/affine-model@0.60.0
- @labre/affine-shared@0.60.0
- @labre/global@0.60.0
- @labre/std@0.60.0

## 0.59.0

### Patch Changes

- @labre/affine-block-frame@0.59.0
- @labre/affine-block-surface@0.59.0
- @labre/affine-components@0.59.0
- @labre/affine-ext-loader@0.59.0
- @labre/affine-gfx-connector@0.59.0
- @labre/affine-gfx-mindmap@0.59.0
- @labre/affine-gfx-shape@0.59.0
- @labre/affine-gfx-text@0.59.0
- @labre/affine-inline-reference@0.59.0
- @labre/affine-model@0.59.0
- @labre/affine-shared@0.59.0
- @labre/global@0.59.0
- @labre/std@0.59.0

## 0.58.0

### Patch Changes

- @labre/affine-block-frame@0.57.0
- @labre/affine-block-surface@0.57.0
- @labre/affine-components@0.57.0
- @labre/affine-ext-loader@0.57.0
- @labre/affine-gfx-connector@0.57.0
- @labre/affine-gfx-mindmap@0.57.0
- @labre/affine-gfx-shape@0.57.0
- @labre/affine-gfx-text@0.57.0
- @labre/affine-inline-reference@0.57.0
- @labre/affine-model@0.57.0
- @labre/affine-shared@0.57.0
- @labre/global@0.57.0
- @labre/std@0.57.0

## 0.56.0

### Patch Changes

- @labre/affine-block-frame@0.56.0
- @labre/affine-block-surface@0.56.0
- @labre/affine-components@0.56.0
- @labre/affine-ext-loader@0.56.0
- @labre/affine-gfx-connector@0.56.0
- @labre/affine-gfx-mindmap@0.56.0
- @labre/affine-gfx-shape@0.56.0
- @labre/affine-gfx-text@0.56.0
- @labre/affine-inline-reference@0.56.0
- @labre/affine-model@0.56.0
- @labre/affine-shared@0.56.0
- @labre/std@0.56.0
- @labre/global@0.56.0

## 0.55.0

### Patch Changes

- @labre/affine-block-frame@0.55.0
- @labre/affine-block-surface@0.55.0
- @labre/affine-components@0.55.0
- @labre/affine-ext-loader@0.55.0
- @labre/affine-gfx-connector@0.55.0
- @labre/affine-gfx-mindmap@0.55.0
- @labre/affine-gfx-shape@0.55.0
- @labre/affine-gfx-text@0.55.0
- @labre/affine-inline-reference@0.55.0
- @labre/affine-model@0.55.0
- @labre/affine-shared@0.55.0
- @labre/global@0.55.0
- @labre/std@0.55.0

## 0.54.0

### Patch Changes

- 5d40ad2: Dark canvas for the notations (ADR 0039). With `data-theme="dark"` the framework boards are no longer white cards: the paper and the inks drawn on it resolve at paint time through `NOTATION_NEUTRALS_DARK` and each framework's `NotationDarkPaletteExtension`, while the hues of every standard (EDGY's facets, the C4 ladder) stay as drawn. Nothing stored changes, a colour typed by hand is painted as stored, and the SVG export always paints light. New exports: `NOTATION_NEUTRALS_DARK` (`@labre/affine-shared/consts`), `NotationTint`, `notationColor`, `NotationDarkPaletteExtension` and `CanvasRenderer.withColorScheme` / `getInkColorValue` (`@labre/affine-block-surface`). The chrome's last hard-coded light colours (data-view drag bars, colour picker caption, menu input focus ring, scrollbar thumb, `@` menu mask, auto-connect navigator, auto-complete arrows, keyboard toolbar pressed state) now go through theme tokens.
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
- Updated dependencies [5d40ad2]
  - @labre/affine-block-surface@0.54.0
  - @labre/affine-shared@0.54.0
  - @labre/affine-components@0.54.0
  - @labre/affine-gfx-shape@0.54.0
  - @labre/affine-block-frame@0.54.0
  - @labre/affine-inline-reference@0.54.0
  - @labre/affine-gfx-connector@0.54.0
  - @labre/affine-gfx-mindmap@0.54.0
  - @labre/affine-gfx-text@0.54.0
  - @labre/affine-ext-loader@0.54.0
  - @labre/affine-model@0.54.0
  - @labre/global@0.54.0
  - @labre/std@0.54.0

## 0.53.0

### Patch Changes

- Updated dependencies [3d9e204]
  - @labre/affine-shared@0.53.0
  - @labre/affine-block-frame@0.53.0
  - @labre/affine-block-surface@0.53.0
  - @labre/affine-components@0.53.0
  - @labre/affine-gfx-connector@0.53.0
  - @labre/affine-gfx-mindmap@0.53.0
  - @labre/affine-gfx-shape@0.53.0
  - @labre/affine-gfx-text@0.53.0
  - @labre/affine-inline-reference@0.53.0
  - @labre/affine-ext-loader@0.53.0
  - @labre/affine-model@0.53.0
  - @labre/global@0.53.0
  - @labre/std@0.53.0

## 0.52.0

### Patch Changes

- Updated dependencies [2124f31]
  - @labre/affine-shared@0.52.0
  - @labre/affine-block-surface@0.52.0
  - @labre/affine-block-frame@0.52.0
  - @labre/affine-components@0.52.0
  - @labre/affine-gfx-connector@0.52.0
  - @labre/affine-gfx-mindmap@0.52.0
  - @labre/affine-gfx-shape@0.52.0
  - @labre/affine-gfx-text@0.52.0
  - @labre/affine-inline-reference@0.52.0
  - @labre/affine-ext-loader@0.52.0
  - @labre/affine-model@0.52.0
  - @labre/global@0.52.0
  - @labre/std@0.52.0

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
  - @labre/affine-block-frame@0.51.0
  - @labre/affine-model@0.51.0
  - @labre/affine-components@0.51.0
  - @labre/affine-gfx-connector@0.51.0
  - @labre/affine-gfx-mindmap@0.51.0
  - @labre/affine-gfx-shape@0.51.0
  - @labre/affine-gfx-text@0.51.0
  - @labre/affine-inline-reference@0.51.0
  - @labre/affine-ext-loader@0.51.0
  - @labre/global@0.51.0
  - @labre/std@0.51.0

## 0.50.0

### Patch Changes

- Updated dependencies [f3582d9]
- Updated dependencies [f3582d9]
- Updated dependencies [f3582d9]
  - @labre/affine-components@0.50.0
  - @labre/affine-model@0.50.0
  - @labre/affine-shared@0.50.0
  - @labre/affine-block-frame@0.50.0
  - @labre/affine-block-surface@0.50.0
  - @labre/affine-gfx-connector@0.50.0
  - @labre/affine-gfx-mindmap@0.50.0
  - @labre/affine-gfx-shape@0.50.0
  - @labre/affine-gfx-text@0.50.0
  - @labre/affine-inline-reference@0.50.0
  - @labre/affine-ext-loader@0.50.0
  - @labre/global@0.50.0
  - @labre/std@0.50.0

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
  - @labre/affine-block-frame@0.49.0
  - @labre/affine-block-surface@0.49.0
  - @labre/affine-gfx-connector@0.49.0
  - @labre/affine-gfx-mindmap@0.49.0
  - @labre/affine-gfx-shape@0.49.0
  - @labre/affine-gfx-text@0.49.0
  - @labre/affine-inline-reference@0.49.0
  - @labre/affine-ext-loader@0.49.0
  - @labre/global@0.49.0
  - @labre/std@0.49.0

## 0.48.0

### Patch Changes

- Updated dependencies [846e42c]
- Updated dependencies [846e42c]
  - @labre/affine-shared@0.48.0
  - @labre/affine-block-frame@0.48.0
  - @labre/affine-block-surface@0.48.0
  - @labre/affine-components@0.48.0
  - @labre/affine-gfx-connector@0.48.0
  - @labre/affine-gfx-mindmap@0.48.0
  - @labre/affine-gfx-shape@0.48.0
  - @labre/affine-gfx-text@0.48.0
  - @labre/affine-inline-reference@0.48.0
  - @labre/affine-ext-loader@0.48.0
  - @labre/affine-model@0.48.0
  - @labre/global@0.48.0
  - @labre/std@0.48.0

## 0.47.1

### Patch Changes

- d796aed: The English fallbacks call the Labre page a page: every `com.labre.*` wording that said "doc" or "document" for the page being edited now says "page" ("Copy page link", "Linked page created", "Insert into Page", "Switch to page mode…", the note display modes, the linked-page embeds and slash items, the import descriptions…). No key, command id or stored value changed; a host that ships its own English catalogue should take the new values (75 keys; `getTranslationKeyManifest()` returns the new values). "Document" stays where it names an imported file (a BPMN, XMI or PlantUML source, a file being imported) and in "Google Docs". The slash items "New Doc" and "Linked Doc" are now named "New Page" and "Linked Page", which is also the `control` their `SelectSlashMenuItem` telemetry reports.
- Updated dependencies [c22a43d]
- Updated dependencies [d796aed]
  - @labre/affine-block-surface@0.47.1
  - @labre/affine-block-frame@0.47.1
  - @labre/affine-components@0.47.1
  - @labre/affine-shared@0.47.1
  - @labre/affine-gfx-connector@0.47.1
  - @labre/affine-gfx-mindmap@0.47.1
  - @labre/affine-gfx-shape@0.47.1
  - @labre/affine-gfx-text@0.47.1
  - @labre/affine-inline-reference@0.47.1
  - @labre/affine-ext-loader@0.47.1
  - @labre/affine-model@0.47.1
  - @labre/global@0.47.1
  - @labre/std@0.47.1

## 0.47.0

### Patch Changes

- Updated dependencies [9318a00]
- Updated dependencies [9318a00]
  - @labre/affine-shared@0.47.0
  - @labre/std@0.47.0
  - @labre/affine-block-surface@0.47.0
  - @labre/affine-block-frame@0.47.0
  - @labre/affine-components@0.47.0
  - @labre/affine-gfx-connector@0.47.0
  - @labre/affine-gfx-mindmap@0.47.0
  - @labre/affine-gfx-shape@0.47.0
  - @labre/affine-gfx-text@0.47.0
  - @labre/affine-inline-reference@0.47.0
  - @labre/affine-model@0.47.0
  - @labre/affine-ext-loader@0.47.0
  - @labre/global@0.47.0

## 0.46.2

### Patch Changes

- cc86d33: Links only open `http:`, `https:` and `mailto:` addresses (and scheme-less ones such as `example.com`, read as https). A link stored with any other scheme (`javascript:`, `data:`, `vbscript:`, `file:`, also when spelled with mixed case, spaces or control characters) still shows its text but renders no href and opens nothing: the inline link, its hover preview, the bookmark and the GitHub, YouTube, Loom and Figma embed cards, footnote URL references, the database link cell and the canvas element link button. The Markdown import drops the link mark of such a link and keeps its text. Nothing stored is rewritten. New export `isSafeLinkUrl(url)` in `@labre/affine-shared/utils`, the predicate every one of these sites calls.
- Updated dependencies [cc86d33]
  - @labre/affine-shared@0.46.2
  - @labre/affine-components@0.46.2
  - @labre/affine-block-frame@0.46.2
  - @labre/affine-block-surface@0.46.2
  - @labre/affine-gfx-connector@0.46.2
  - @labre/affine-gfx-mindmap@0.46.2
  - @labre/affine-gfx-shape@0.46.2
  - @labre/affine-gfx-text@0.46.2
  - @labre/affine-inline-reference@0.46.2
  - @labre/affine-ext-loader@0.46.2
  - @labre/affine-model@0.46.2
  - @labre/global@0.46.2
  - @labre/std@0.46.2

## 0.46.1

### Patch Changes

- @labre/affine-block-frame@0.46.1
- @labre/affine-block-surface@0.46.1
- @labre/affine-components@0.46.1
- @labre/affine-ext-loader@0.46.1
- @labre/affine-gfx-connector@0.46.1
- @labre/affine-gfx-mindmap@0.46.1
- @labre/affine-gfx-shape@0.46.1
- @labre/affine-gfx-text@0.46.1
- @labre/affine-inline-reference@0.46.1
- @labre/affine-model@0.46.1
- @labre/affine-shared@0.46.1
- @labre/global@0.46.1
- @labre/std@0.46.1

## 0.46.0

### Patch Changes

- Updated dependencies [c615e39]
- Updated dependencies [f076627]
  - @labre/affine-block-frame@0.46.0
  - @labre/affine-shared@0.46.0
  - @labre/affine-block-surface@0.46.0
  - @labre/affine-components@0.46.0
  - @labre/affine-gfx-connector@0.46.0
  - @labre/affine-gfx-mindmap@0.46.0
  - @labre/affine-gfx-shape@0.46.0
  - @labre/affine-gfx-text@0.46.0
  - @labre/affine-inline-reference@0.46.0
  - @labre/affine-ext-loader@0.46.0
  - @labre/affine-model@0.46.0
  - @labre/global@0.46.0
  - @labre/std@0.46.0

## 0.45.1

### Patch Changes

- Updated dependencies [ffe75a2]
  - @labre/affine-shared@0.45.1
  - @labre/affine-block-frame@0.45.1
  - @labre/affine-block-surface@0.45.1
  - @labre/affine-components@0.45.1
  - @labre/affine-gfx-connector@0.45.1
  - @labre/affine-gfx-mindmap@0.45.1
  - @labre/affine-gfx-shape@0.45.1
  - @labre/affine-gfx-text@0.45.1
  - @labre/affine-inline-reference@0.45.1
  - @labre/affine-ext-loader@0.45.1
  - @labre/affine-model@0.45.1
  - @labre/global@0.45.1
  - @labre/std@0.45.1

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
  - @labre/affine-block-frame@0.45.0
  - @labre/affine-gfx-connector@0.45.0
  - @labre/affine-gfx-mindmap@0.45.0
  - @labre/affine-gfx-shape@0.45.0
  - @labre/affine-gfx-text@0.45.0
  - @labre/affine-inline-reference@0.45.0
  - @labre/affine-model@0.45.0
  - @labre/affine-ext-loader@0.45.0
  - @labre/global@0.45.0

## 0.44.0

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
- Updated dependencies [4d12815]
- Updated dependencies [e13b46e]
- Updated dependencies [83fc2d3]
- Updated dependencies [066b754]
- Updated dependencies [33e4341]
  - @labre/affine-block-surface@0.44.0
  - @labre/affine-shared@0.44.0
  - @labre/std@0.44.0
  - @labre/affine-model@0.44.0
  - @labre/affine-components@0.44.0
  - @labre/affine-gfx-text@0.44.0
  - @labre/affine-gfx-shape@0.44.0
  - @labre/affine-gfx-connector@0.44.0
  - @labre/affine-block-frame@0.44.0
  - @labre/affine-block-note@0.44.0
  - @labre/affine-gfx-mindmap@0.44.0
  - @labre/affine-inline-reference@0.44.0
  - @labre/affine-ext-loader@0.44.0
  - @labre/global@0.44.0

## 0.43.1

### Patch Changes

- Updated dependencies [2602909]
  - @labre/affine-shared@0.43.1
  - @labre/affine-model@0.43.1
  - @labre/affine-block-frame@0.43.1
  - @labre/affine-gfx-connector@0.43.1
  - @labre/affine-gfx-mindmap@0.43.1
  - @labre/affine-gfx-shape@0.43.1
  - @labre/affine-gfx-text@0.43.1
  - @labre/affine-block-note@0.43.1
  - @labre/affine-block-surface@0.43.1
  - @labre/affine-components@0.43.1
  - @labre/affine-inline-reference@0.43.1
  - @labre/affine-ext-loader@0.43.1
  - @labre/global@0.43.1
  - @labre/std@0.43.1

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
  - @labre/affine-gfx-shape@0.43.0
  - @labre/affine-gfx-mindmap@0.43.0
  - @labre/affine-gfx-text@0.43.0
  - @labre/affine-gfx-connector@0.43.0
  - @labre/affine-block-frame@0.43.0
  - @labre/affine-block-note@0.43.0
  - @labre/affine-inline-reference@0.43.0
  - @labre/affine-ext-loader@0.43.0
  - @labre/affine-model@0.43.0
  - @labre/global@0.43.0
  - @labre/std@0.43.0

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
- Updated dependencies [fff6bea]
- Updated dependencies [d1851b1]
- Updated dependencies [5a8ec30]
- Updated dependencies [549056e]
- Updated dependencies [2bb7318]
- Updated dependencies [c73b25f]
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
  - @labre/std@0.42.0
  - @labre/affine-block-surface@0.42.0
  - @labre/affine-model@0.42.0
  - @labre/affine-shared@0.42.0
  - @labre/affine-gfx-text@0.42.0
  - @labre/affine-gfx-connector@0.42.0
  - @labre/affine-components@0.42.0
  - @labre/affine-block-frame@0.42.0
  - @labre/affine-gfx-shape@0.42.0
  - @labre/global@0.42.0
  - @labre/affine-block-note@0.42.0
  - @labre/affine-gfx-mindmap@0.42.0
  - @labre/affine-inline-reference@0.42.0
  - @labre/affine-ext-loader@0.42.0

## 0.41.0

### Minor Changes

- 1dac32d: feat(blocks): translate the edgeless toolbar, canvas tools and generic widgets at the seam. The edgeless toolbar (font weight/style, style toggles, tool tooltips, zoom bar), the mindmap and shape frameworks (senior/quick tools, style and layout menus, shape names, templates category tab), the text toolbar, the outline panel and its floating mini-viewer, the adapter/debug panel, the document title placeholder, the drag-and-drop preview, the auto-connect index badges, the "+" auto-complete panel and floating link button, the "⋮" overflow menu, and the "@" linked-doc menu (including its import dialog and the remote-cursor fallback name) now resolve through `translateKey`/`ChromeWording` instead of hardcoded English. A new `com.labre.mindmap.seed.new-node` seed replaces the mindmap model's own "New node" default at every call site in these packages. With no `TranslationProvider` registered every surface reads exactly as before, letter for letter.

### Patch Changes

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
  - @labre/affine-block-frame@0.41.0
  - @labre/affine-block-note@0.41.0
  - @labre/affine-gfx-mindmap@0.41.0
  - @labre/affine-shared@0.41.0
  - @labre/affine-block-surface@0.41.0
  - @labre/affine-gfx-connector@0.41.0
  - @labre/std@0.41.0
  - @labre/affine-components@0.41.0
  - @labre/affine-inline-reference@0.41.0
  - @labre/affine-gfx-shape@0.41.0
  - @labre/affine-gfx-text@0.41.0
  - @labre/affine-model@0.41.0
  - @labre/affine-ext-loader@0.41.0
  - @labre/global@0.41.0

## 0.40.0

### Patch Changes

- Updated dependencies [95ff0a5]
- Updated dependencies [95ff0a5]
  - @labre/affine-shared@0.40.0
  - @labre/affine-block-note@0.40.0
  - @labre/affine-block-surface@0.40.0
  - @labre/affine-block-frame@0.40.0
  - @labre/affine-components@0.40.0
  - @labre/affine-gfx-connector@0.40.0
  - @labre/affine-gfx-shape@0.40.0
  - @labre/affine-gfx-text@0.40.0
  - @labre/affine-inline-reference@0.40.0
  - @labre/affine-ext-loader@0.40.0
  - @labre/affine-model@0.40.0
  - @labre/global@0.40.0
  - @labre/std@0.40.0

## 0.39.3

### Patch Changes

- Updated dependencies [4ab8a5b]
- Updated dependencies [070e1ec]
  - @labre/affine-block-surface@0.39.3
  - @labre/affine-components@0.39.3
  - @labre/affine-block-frame@0.39.3
  - @labre/affine-block-note@0.39.3
  - @labre/affine-gfx-connector@0.39.3
  - @labre/affine-gfx-shape@0.39.3
  - @labre/affine-gfx-text@0.39.3
  - @labre/affine-inline-reference@0.39.3
  - @labre/affine-ext-loader@0.39.3
  - @labre/affine-model@0.39.3
  - @labre/affine-shared@0.39.3
  - @labre/global@0.39.3
  - @labre/std@0.39.3

## 0.39.2

### Patch Changes

- Updated dependencies [07b47b8]
  - @labre/affine-shared@0.39.2
  - @labre/affine-block-surface@0.39.2
  - @labre/affine-block-frame@0.39.2
  - @labre/affine-block-note@0.39.2
  - @labre/affine-components@0.39.2
  - @labre/affine-gfx-connector@0.39.2
  - @labre/affine-gfx-shape@0.39.2
  - @labre/affine-gfx-text@0.39.2
  - @labre/affine-inline-reference@0.39.2
  - @labre/affine-ext-loader@0.39.2
  - @labre/affine-model@0.39.2
  - @labre/global@0.39.2
  - @labre/std@0.39.2

## 0.39.1

### Patch Changes

- Updated dependencies [00eab3d]
  - @labre/affine-gfx-connector@0.39.1
  - @labre/affine-block-frame@0.39.1
  - @labre/affine-model@0.39.1
  - @labre/affine-gfx-shape@0.39.1
  - @labre/affine-block-note@0.39.1
  - @labre/affine-block-surface@0.39.1
  - @labre/affine-components@0.39.1
  - @labre/affine-gfx-text@0.39.1
  - @labre/affine-inline-reference@0.39.1
  - @labre/affine-shared@0.39.1
  - @labre/affine-ext-loader@0.39.1
  - @labre/global@0.39.1
  - @labre/std@0.39.1

## 0.39.0

### Patch Changes

- @labre/affine-block-frame@0.39.0
- @labre/affine-block-note@0.39.0
- @labre/affine-block-surface@0.39.0
- @labre/affine-components@0.39.0
- @labre/affine-ext-loader@0.39.0
- @labre/affine-gfx-connector@0.39.0
- @labre/affine-gfx-shape@0.39.0
- @labre/affine-gfx-text@0.39.0
- @labre/affine-inline-reference@0.39.0
- @labre/affine-model@0.39.0
- @labre/affine-shared@0.39.0
- @labre/global@0.39.0
- @labre/std@0.39.0

## 0.38.2

### Patch Changes

- Updated dependencies [0ffa45b]
  - @labre/std@0.38.2
  - @labre/affine-block-frame@0.38.2
  - @labre/affine-block-note@0.38.2
  - @labre/affine-block-surface@0.38.2
  - @labre/affine-components@0.38.2
  - @labre/affine-gfx-connector@0.38.2
  - @labre/affine-gfx-shape@0.38.2
  - @labre/affine-gfx-text@0.38.2
  - @labre/affine-inline-reference@0.38.2
  - @labre/affine-model@0.38.2
  - @labre/affine-shared@0.38.2
  - @labre/affine-ext-loader@0.38.2
  - @labre/global@0.38.2

## 0.38.1

### Patch Changes

- @labre/affine-block-frame@0.38.1
- @labre/affine-block-note@0.38.1
- @labre/affine-block-surface@0.38.1
- @labre/affine-components@0.38.1
- @labre/affine-ext-loader@0.38.1
- @labre/affine-gfx-connector@0.38.1
- @labre/affine-gfx-shape@0.38.1
- @labre/affine-gfx-text@0.38.1
- @labre/affine-inline-reference@0.38.1
- @labre/affine-model@0.38.1
- @labre/affine-shared@0.38.1
- @labre/global@0.38.1
- @labre/std@0.38.1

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
  - @labre/affine-block-note@0.38.0
  - @labre/affine-gfx-connector@0.38.0
  - @labre/affine-gfx-shape@0.38.0
  - @labre/affine-gfx-text@0.38.0
  - @labre/affine-components@0.38.0
  - @labre/affine-inline-reference@0.38.0
  - @labre/affine-ext-loader@0.38.0
  - @labre/global@0.38.0
  - @labre/std@0.38.0

## 0.37.0

### Patch Changes

- Updated dependencies [9c7947d]
  - @labre/affine-block-surface@0.37.0
  - @labre/affine-block-frame@0.37.0
  - @labre/affine-block-note@0.37.0
  - @labre/affine-gfx-connector@0.37.0
  - @labre/affine-gfx-shape@0.37.0
  - @labre/affine-gfx-text@0.37.0
  - @labre/affine-components@0.37.0
  - @labre/affine-ext-loader@0.37.0
  - @labre/affine-inline-reference@0.37.0
  - @labre/affine-model@0.37.0
  - @labre/affine-shared@0.37.0
  - @labre/global@0.37.0
  - @labre/std@0.37.0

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
  - @labre/affine-block-frame@0.36.0
  - @labre/affine-block-note@0.36.0
  - @labre/affine-gfx-connector@0.36.0
  - @labre/affine-gfx-text@0.36.0
  - @labre/affine-inline-reference@0.36.0
  - @labre/affine-ext-loader@0.36.0
  - @labre/global@0.36.0

## 0.35.0

### Patch Changes

- Updated dependencies [ea5d249]
- Updated dependencies [e9cd7e1]
- Updated dependencies [de3560d]
- Updated dependencies [7f09608]
- Updated dependencies [cf0d8a1]
  - @labre/affine-components@0.35.0
  - @labre/affine-block-surface@0.35.0
  - @labre/affine-shared@0.35.0
  - @labre/std@0.35.0
  - @labre/affine-model@0.35.0
  - @labre/affine-gfx-connector@0.35.0
  - @labre/affine-block-frame@0.35.0
  - @labre/affine-block-note@0.35.0
  - @labre/affine-gfx-shape@0.35.0
  - @labre/affine-gfx-text@0.35.0
  - @labre/affine-inline-reference@0.35.0
  - @labre/affine-ext-loader@0.35.0
  - @labre/global@0.35.0

## 0.34.2

### Patch Changes

- @labre/affine-block-frame@0.34.2
- @labre/affine-block-note@0.34.2
- @labre/affine-block-surface@0.34.2
- @labre/affine-components@0.34.2
- @labre/affine-ext-loader@0.34.2
- @labre/affine-gfx-connector@0.34.2
- @labre/affine-gfx-shape@0.34.2
- @labre/affine-gfx-text@0.34.2
- @labre/affine-inline-reference@0.34.2
- @labre/affine-model@0.34.2
- @labre/affine-shared@0.34.2
- @labre/global@0.34.2
- @labre/std@0.34.2

## 0.34.1

### Patch Changes

- Updated dependencies [6120f7a]
- Updated dependencies [cb49bb1]
  - @labre/affine-model@0.34.1
  - @labre/std@0.34.1
  - @labre/affine-block-surface@0.34.1
  - @labre/affine-block-frame@0.34.1
  - @labre/affine-block-note@0.34.1
  - @labre/affine-components@0.34.1
  - @labre/affine-gfx-connector@0.34.1
  - @labre/affine-gfx-shape@0.34.1
  - @labre/affine-gfx-text@0.34.1
  - @labre/affine-inline-reference@0.34.1
  - @labre/affine-shared@0.34.1
  - @labre/affine-ext-loader@0.34.1
  - @labre/global@0.34.1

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
  - @labre/affine-block-frame@0.34.0
  - @labre/affine-block-note@0.34.0
  - @labre/affine-components@0.34.0
  - @labre/affine-inline-reference@0.34.0
  - @labre/affine-gfx-connector@0.34.0
  - @labre/affine-gfx-shape@0.34.0
  - @labre/affine-gfx-text@0.34.0
  - @labre/affine-model@0.34.0
  - @labre/affine-ext-loader@0.34.0
  - @labre/global@0.34.0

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
  - @labre/affine-block-frame@0.33.0
  - @labre/affine-block-note@0.33.0
  - @labre/affine-gfx-shape@0.33.0
  - @labre/affine-gfx-text@0.33.0
  - @labre/affine-inline-reference@0.33.0
  - @labre/affine-ext-loader@0.33.0
  - @labre/global@0.33.0

## 0.32.0

### Patch Changes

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

- 695471f: The auto-complete arrow only appears on what the click can actually complete

  Clicking an auto-complete arrow on a Wardley map threw
  `TypeError: Cannot read properties of undefined (reading 'background')` and left
  the canvas untouched. The arrow was being offered on a **group**: a Wardley
  component is a `wardleyNode` plus its text label bundled together, and selecting
  it on the canvas selects that group, not the node. `createEdgelessElement` then
  took "not a shape" to mean "therefore a note" and read `current.props.background`
  — a surface element has no `props` bag at all.

  **Two levels, so the crash cannot come back by another door.**
  `createEdgelessElement` now recognises the two things it can clone — a shape
  (subclasses included: Wardley, EDGY and BPMN nodes all pass) and a note block —
  and returns `null` for anything else instead of reading a `props` bag on faith.
  The caller already treated a falsy id as "nothing to complete".

  **And the arrows now agree with the click.** The render guard hung on a stale
  hover flag rather than on the predicate the click handlers use, so any selected
  element grew arrows as soon as the pointer left it — a group, a free text label,
  a framework background, or the first element of a multi-selection. It is now the
  same single predicate throughout: exactly one element selected, it is the one the
  widget holds, and it is a shape or a note. The dead hover flag and the pointer
  tracking that fed it are gone.

  Nothing changes for a shape (four arrows, click clones it and draws the
  connector), a note (two arrows, click adds a note), a mindmap node (its sub- and
  sibling-node buttons), or the drag-out gesture that opens the shape picker. A
  lone Wardley node — selected by entering the group — is a shape, and completes
  into a properly typed Wardley clone rather than a plain rectangle.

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

- 5a16359: Auto-complete puts the caret in the note it just created, and its panel where it was clicked

  Completing a shape into a note asked the browser to place the caret at a point
  measured from the editor's own top left corner, while the browser reads such a
  point from the window's. Wherever the editor is not flush against the window —
  a sidebar, a header, a panel — the caret was dropped that far away from the new
  note, and typing went nowhere. The panel of shape and note choices was opened
  from the pointer with the same mismatch, in the opposite direction.

  Both now speak the coordinates the browser does. The panel also states its own
  position, and the edges it keeps away from, in the space of the container an
  embedding host may have scaled, so it stays on screen there too.

- Updated dependencies [832c793]
- Updated dependencies [c5c07b9]
- Updated dependencies [ff5f060]
- Updated dependencies [913da26]
- Updated dependencies [1b59f3c]
- Updated dependencies [41ab595]
- Updated dependencies [0bfc872]
- Updated dependencies [8ded589]
- Updated dependencies [9e23b5b]
- Updated dependencies [a3aa598]
- Updated dependencies [90a9168]
- Updated dependencies [aa08529]
- Updated dependencies [6417a2f]
- Updated dependencies [d797f9a]
- Updated dependencies [9fde974]
- Updated dependencies [d360f72]
- Updated dependencies [9fe5773]
- Updated dependencies [50ab9ae]
- Updated dependencies [89b90e9]
- Updated dependencies [463989f]
- Updated dependencies [f7f23b2]
- Updated dependencies [751ac44]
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
- Updated dependencies [dc5261e]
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
- Updated dependencies [b684b4c]
- Updated dependencies [48e90f4]
- Updated dependencies [5edd916]
- Updated dependencies [5a16359]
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
  - @labre/affine-block-note@0.32.0
  - @labre/affine-components@0.32.0
  - @labre/affine-model@0.32.0
  - @labre/affine-gfx-shape@0.32.0
  - @labre/affine-gfx-connector@0.32.0
  - @labre/affine-block-surface@0.32.0
  - @labre/affine-gfx-text@0.32.0
  - @labre/global@0.32.0
  - @labre/affine-block-frame@0.32.0
  - @labre/affine-inline-reference@0.32.0
  - @labre/affine-ext-loader@0.32.0

## 0.31.0

### Patch Changes

- @labre/affine-block-frame@0.31.0
- @labre/affine-block-note@0.31.0
- @labre/affine-block-surface@0.31.0
- @labre/affine-components@0.31.0
- @labre/affine-ext-loader@0.31.0
- @labre/affine-gfx-connector@0.31.0
- @labre/affine-gfx-shape@0.31.0
- @labre/affine-gfx-text@0.31.0
- @labre/affine-inline-reference@0.31.0
- @labre/affine-model@0.31.0
- @labre/affine-shared@0.31.0
- @labre/std@0.31.0
- @labre/global@0.31.0

## 0.30.2

### Patch Changes

- @labre/affine-block-frame@0.30.2
- @labre/affine-block-note@0.30.2
- @labre/affine-block-surface@0.30.2
- @labre/affine-components@0.30.2
- @labre/affine-ext-loader@0.30.2
- @labre/affine-gfx-connector@0.30.2
- @labre/affine-gfx-shape@0.30.2
- @labre/affine-gfx-text@0.30.2
- @labre/affine-inline-reference@0.30.2
- @labre/affine-model@0.30.2
- @labre/affine-shared@0.30.2
- @labre/global@0.30.2
- @labre/std@0.30.2

## 0.30.1

### Patch Changes

- @labre/affine-block-frame@0.30.1
- @labre/affine-block-note@0.30.1
- @labre/affine-block-surface@0.30.1
- @labre/affine-components@0.30.1
- @labre/affine-ext-loader@0.30.1
- @labre/affine-gfx-connector@0.30.1
- @labre/affine-gfx-shape@0.30.1
- @labre/affine-gfx-text@0.30.1
- @labre/affine-inline-reference@0.30.1
- @labre/affine-model@0.30.1
- @labre/affine-shared@0.30.1
- @labre/global@0.30.1
- @labre/std@0.30.1

## 0.30.0

### Patch Changes

- Updated dependencies [9d0fe0c]
- Updated dependencies [4aeb85e]
- Updated dependencies [ecba791]
- Updated dependencies [8de86f4]
  - @labre/std@0.30.0
  - @labre/affine-block-frame@0.30.0
  - @labre/affine-model@0.30.0
  - @labre/affine-gfx-shape@0.30.0
  - @labre/affine-block-note@0.30.0
  - @labre/affine-block-surface@0.30.0
  - @labre/affine-components@0.30.0
  - @labre/affine-gfx-connector@0.30.0
  - @labre/affine-gfx-text@0.30.0
  - @labre/affine-inline-reference@0.30.0
  - @labre/affine-shared@0.30.0
  - @labre/affine-ext-loader@0.30.0
  - @labre/global@0.30.0

## 0.29.1

### Patch Changes

- @labre/affine-block-frame@0.29.1
- @labre/affine-block-note@0.29.1
- @labre/affine-block-surface@0.29.1
- @labre/affine-components@0.29.1
- @labre/affine-ext-loader@0.29.1
- @labre/affine-gfx-connector@0.29.1
- @labre/affine-gfx-shape@0.29.1
- @labre/affine-gfx-text@0.29.1
- @labre/affine-inline-reference@0.29.1
- @labre/affine-model@0.29.1
- @labre/affine-shared@0.29.1
- @labre/global@0.29.1
- @labre/std@0.29.1

## 0.29.0

### Patch Changes

- Updated dependencies [7375b9a]
- Updated dependencies [9330750]
  - @labre/affine-shared@0.29.0
  - @labre/std@0.29.0
  - @labre/affine-block-frame@0.29.0
  - @labre/affine-block-note@0.29.0
  - @labre/affine-block-surface@0.29.0
  - @labre/affine-components@0.29.0
  - @labre/affine-gfx-connector@0.29.0
  - @labre/affine-gfx-shape@0.29.0
  - @labre/affine-gfx-text@0.29.0
  - @labre/affine-inline-reference@0.29.0
  - @labre/affine-model@0.29.0
  - @labre/affine-ext-loader@0.29.0
  - @labre/global@0.29.0

## 0.28.0

### Patch Changes

- Updated dependencies [65cc055]
  - @labre/std@0.28.0
  - @labre/affine-block-frame@0.28.0
  - @labre/affine-block-note@0.28.0
  - @labre/affine-block-surface@0.28.0
  - @labre/affine-components@0.28.0
  - @labre/affine-gfx-connector@0.28.0
  - @labre/affine-gfx-shape@0.28.0
  - @labre/affine-gfx-text@0.28.0
  - @labre/affine-inline-reference@0.28.0
  - @labre/affine-model@0.28.0
  - @labre/affine-shared@0.28.0
  - @labre/affine-ext-loader@0.28.0
  - @labre/global@0.28.0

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

- Updated dependencies [91f6397]
  - @labre/std@0.27.0
  - @labre/affine-block-frame@0.27.0
  - @labre/affine-block-note@0.27.0
  - @labre/affine-block-surface@0.27.0
  - @labre/affine-components@0.27.0
  - @labre/affine-gfx-connector@0.27.0
  - @labre/affine-gfx-shape@0.27.0
  - @labre/affine-gfx-text@0.27.0
  - @labre/affine-inline-reference@0.27.0
  - @labre/affine-model@0.27.0
  - @labre/affine-shared@0.27.0
  - @labre/affine-ext-loader@0.27.0
  - @labre/global@0.27.0

## 0.26.0

### Patch Changes

- Updated dependencies [8960a6c]
- Updated dependencies [6795191]
  - @labre/affine-model@0.26.0
  - @labre/affine-components@0.26.0
  - @labre/affine-block-frame@0.26.0
  - @labre/affine-block-note@0.26.0
  - @labre/affine-block-surface@0.26.0
  - @labre/affine-gfx-connector@0.26.0
  - @labre/affine-gfx-shape@0.26.0
  - @labre/affine-gfx-text@0.26.0
  - @labre/affine-shared@0.26.0
  - @labre/affine-ext-loader@0.26.0
  - @labre/global@0.26.0
  - @labre/std@0.26.0

## 0.25.0

### Patch Changes

- Updated dependencies [8960a6c]
- Updated dependencies [6795191]
  - @labre/affine-model@0.25.0
  - @labre/affine-components@0.25.0
  - @labre/affine-block-frame@0.25.0
  - @labre/affine-block-note@0.25.0
  - @labre/affine-block-surface@0.25.0
  - @labre/affine-gfx-connector@0.25.0
  - @labre/affine-gfx-shape@0.25.0
  - @labre/affine-gfx-text@0.25.0
  - @labre/affine-shared@0.25.0
  - @labre/affine-ext-loader@0.25.0
  - @labre/global@0.25.0
  - @labre/std@0.25.0

## 0.24.0

### Patch Changes

- @labre/affine-block-frame@0.24.0
- @labre/affine-block-note@0.24.0
- @labre/affine-block-surface@0.24.0
- @labre/affine-components@0.24.0
- @labre/affine-ext-loader@0.24.0
- @labre/affine-gfx-connector@0.24.0
- @labre/affine-gfx-shape@0.24.0
- @labre/affine-gfx-text@0.24.0
- @labre/affine-model@0.24.0
- @labre/affine-shared@0.24.0
- @labre/global@0.24.0
- @labre/std@0.24.0

## 0.23.3

### Patch Changes

- Updated dependencies
  - @labre/affine-shared@0.23.3
  - @labre/affine-block-frame@0.23.3
  - @labre/affine-block-note@0.23.3
  - @labre/affine-block-surface@0.23.3
  - @labre/affine-components@0.23.3
  - @labre/affine-gfx-connector@0.23.3
  - @labre/affine-gfx-shape@0.23.3
  - @labre/affine-gfx-text@0.23.3
  - @labre/affine-ext-loader@0.23.3
  - @labre/affine-model@0.23.3
  - @labre/global@0.23.3
  - @labre/std@0.23.3

## 0.23.2

### Patch Changes

- Updated dependencies [ee682da]
  - @labre/affine-shared@0.23.2
  - @labre/affine-block-frame@0.23.2
  - @labre/affine-block-note@0.23.2
  - @labre/affine-block-surface@0.23.2
  - @labre/affine-components@0.23.2
  - @labre/affine-gfx-connector@0.23.2
  - @labre/affine-gfx-shape@0.23.2
  - @labre/affine-gfx-text@0.23.2
  - @labre/affine-ext-loader@0.23.2
  - @labre/affine-model@0.23.2
  - @labre/global@0.23.2
  - @labre/std@0.23.2

## 0.23.1

### Patch Changes

- Updated dependencies [1beb60e]
  - @labre/affine-shared@0.23.1
  - @labre/affine-block-frame@0.23.1
  - @labre/affine-block-note@0.23.1
  - @labre/affine-block-surface@0.23.1
  - @labre/affine-components@0.23.1
  - @labre/affine-gfx-connector@0.23.1
  - @labre/affine-gfx-shape@0.23.1
  - @labre/affine-gfx-text@0.23.1
  - @labre/affine-ext-loader@0.23.1
  - @labre/affine-model@0.23.1
  - @labre/global@0.23.1
  - @labre/std@0.23.1

## 0.23.0

### Patch Changes

- Updated dependencies [9014c87]
- Updated dependencies [c775151]
  - @labre/affine-model@0.23.0
  - @labre/affine-block-surface@0.23.0
  - @labre/affine-shared@0.23.0
  - @labre/affine-block-frame@0.23.0
  - @labre/affine-block-note@0.23.0
  - @labre/affine-components@0.23.0
  - @labre/affine-gfx-connector@0.23.0
  - @labre/affine-gfx-shape@0.23.0
  - @labre/affine-gfx-text@0.23.0
  - @labre/affine-ext-loader@0.23.0
  - @labre/global@0.23.0
  - @labre/std@0.23.0
