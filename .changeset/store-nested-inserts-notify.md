---
'@labre/store': patch
---

An object put in an array of a block by a peer, an undo or a redo now tells the store when it is edited in place. The document changed but neither `prop$` nor `blockUpdated` heard it: a database view added by someone else, or brought back by an undo, kept showing its old settings. For a nested write, `blockUpdated` is now sent once `prop$` has the new value, as for a write of the whole prop.
