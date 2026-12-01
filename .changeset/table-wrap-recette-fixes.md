---
'@labre/affine-database-engine': patch
---

Recette of 4.5.0 in the Labre app:

- « Wrap text » now wraps the plain-text cell, which is the text and title columns of a hosted source; its editor stays a one-line input.
- When the column does not wrap, that cell ends in a visible ellipsis instead of cutting a letter.
- The phone table row gets a « … » beside « Open », opening the row menu (Open, Discuss, Delete), so the menu no longer depends on a long press.
- A table view whose stored header names no current property as its title column (created before a hosted source loaded, or before its source changed) now falls back to the source's title. Its rows had lost the open and « … » buttons. Nothing is written.
- A long title on a phone kanban card stops before the card's two buttons.
- The sort pill and its menu read the host language: `com.labre.data-view.sort.count` (no new key) replaces the literal « 1 Sort » / « N Sorts », and « Add sort » and « Delete » were always English.
