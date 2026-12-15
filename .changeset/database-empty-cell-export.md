---
'@labre/affine-database-block': patch
---

Exporting a database whose cells were cut, cleared or left behind by a column type change no longer fails in Markdown, HTML or plain text: each cell exports as the view shows it, so empty cells export empty (an empty progress as `0`, an empty checkbox as `False`) (#874).
