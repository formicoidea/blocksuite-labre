---
'@labre/affine-shared': minor
'@labre/affine-components': minor
'@labre/affine-block-embed-doc': minor
'@labre/affine-block-root': minor
'@labre/affine-block-surface-ref': minor
'@labre/affine-fragment-doc-title': minor
'@labre/affine-inline-link': minor
'@labre/affine-inline-reference': minor
'@labre/affine-widget-edgeless-selected-rect': minor
---

The reader chooses how a page opens where it is linked. Once the host lists its modes with `OpenDocExtension({ items })`, the toolbar of a reference, an internal link, a card, an embedded view, a drawing shown in a page and a linked shape offers them, and so does the right click (or the context-menu key) on a reference, an internal link, a card, an embedded view, a linked shape's arrow or a page of the title band's "Not shown on this page" row, on a read-only page too. Text the reader selected keeps the browser's menu, to copy it, unless the selection stays inside one link. For such a host, Ctrl/Cmd+click and the middle button ask for a new tab on all of them. `OpenDocMode` gains `'open-in-side-peek'`; an item's `icon` is now optional and it may carry a `label` (a key and its English). A host that lists nothing gets no new entry and no new gesture: every surface answers its clicks as before. A plain click still sends no mode: the host's default. Double-clicking a card sends no mode either when the host lists its modes without the centre peek.
