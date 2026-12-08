---
'@labre/affine-database-engine': patch
---

In a base's table on a phone, the frozen title column now takes at most half the table's visible width (its stored width is unchanged and shows again on a wider screen), so the next columns stay visible when the table scrolls sideways. A cell that enters editing scrolls itself beside the frozen title instead of being edited under it.
