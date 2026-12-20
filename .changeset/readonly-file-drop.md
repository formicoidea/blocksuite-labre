---
'@labre/affine-components': patch
---

A file dragged over a read-only document now shows the no-drop cursor and dropping it does nothing: it no longer throws "cannot modify data in readonly mode" on a page with no note, and the browser does not open the file in the tab.
