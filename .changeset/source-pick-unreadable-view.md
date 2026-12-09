---
'@labre/affine-database-editor': patch
---

"Source" in the settings of a view whose source cannot be read (missing or unavailable) no longer leaves the view emptied of its columns, filters and grouping, with keys still naming the old source's properties: the pick, and a source created from its search, rebuild the view over the new source as "Connect a source" does (issue #831).
