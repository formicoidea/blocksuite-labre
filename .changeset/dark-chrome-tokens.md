---
'@labre/affine-components': minor
'@labre/affine-database-engine': patch
'@labre/affine-block-code': patch
'@labre/affine-block-embed': patch
'@labre/affine-block-embed-doc': patch
'@labre/affine-block-note': patch
'@labre/affine-block-table': patch
'@labre/affine-fragment-frame-panel': patch
'@labre/affine-fragment-outline': patch
'@labre/affine-gfx-mindmap': patch
'@labre/affine-gfx-template': patch
'@labre/affine-inline-latex': patch
'@labre/affine-widget-drag-handle': patch
'@labre/affine-widget-edgeless-selected-rect': patch
'@labre/affine-widget-keyboard-toolbar': patch
---

The rest of the editor's chrome follows the dark theme: the phone panel's Embed and GitHub icons, the collapsed note's chevron, the embed cards' loading and error pictures, the canvas previews of a new note and a new frame, the Templates panel's spinner and scrollbar, the outline viewer's headings, the equation editor's confirm mark and the shadows of the database cards and floating panels now read theme tokens. In light, the code block's line numbers turn to the secondary grey they were meant to have; the rest looks as before.

Removed from `@labre/affine-components/icons`: `HighLightDuotoneIcon`, which nothing used. The icon of the same name in `@blocksuite/icons/lit` replaces it. The element `affine-database-new-record-preview`, registered and never created, is gone too.
