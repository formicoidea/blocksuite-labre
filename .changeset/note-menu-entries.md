---
'@labre/affine-gfx-note': minor
---

The host can add entries to the canvas note menu with `NoteMenuEntryExtension(id, { wording, icon, when?, action })` from `@labre/affine/gfx/note`. The action picks asynchronously and returns the function that places the result: it runs as one undo step, and never on a page locked or closed in the meantime. An entry runs once at a time, and leaves alone the tool the reader took while it was choosing.
