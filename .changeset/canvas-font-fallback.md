---
'@labre/affine-block-surface': patch
'@labre/affine-block-edgeless-text': patch
'@labre/affine-gfx-text': patch
'@labre/affine-gfx-shape': patch
'@labre/affine-gfx-connector': patch
---

A canvas text stored in a font family the host does not load (the withdrawn Satoshi, for one) now falls back to `sans-serif` everywhere. The edgeless text block, the text, shape and connector label editors and the font picker named the stored family alone, so the browser painted them in its default serif font, and a text changed font while it was edited. With the DOM canvas renderer, a connector label now takes its stored family at all, instead of the font of the page. Line heights and vertical centring of such a text are measured in the fallback too. `TextUtils.wrapFontFamily` now returns the CSS list, `"<family>", sans-serif`; nothing is written to the document.
