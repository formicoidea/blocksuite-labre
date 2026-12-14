---
'@labre/affine-database-engine': patch
'@labre/affine-database-block': patch
---

On a phone, a tap on a base row's title cell left in editing without the focus (after "+", Escape, a tap elsewhere or the keyboard dismissed) gives its editor the focus back, so what is typed next is no longer lost; while the title is edited, its editor also takes the room of the hidden "Open" chip (labre#1321).
