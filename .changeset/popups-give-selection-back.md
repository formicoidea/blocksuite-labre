---
'@labre/affine-block-code': patch
'@labre/affine-block-embed': patch
'@labre/affine-block-latex': patch
'@labre/affine-components': patch
'@labre/affine-inline-latex': patch
'@labre/affine-inline-link': patch
---

Closing a popup with the keyboard gives the selection back to the document. A confirmed equation block is selected again, a confirmed inline equation puts the caret after itself, and a click elsewhere closes the equation editor without moving the caret away from the click. Escape now closes the equation editor (the formula is kept) and the iframe URL popup. The link popup, the code language list and the embed card modal follow the same rule.

Editing an inline equation no longer loses what someone else types in the same paragraph at the same time. The whole text of the paragraph used to be replaced when the editor closed; only the formula is written now, and undo restores the previous one.
