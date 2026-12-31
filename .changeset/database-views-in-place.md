---
'@labre/affine-database-block': minor
---

Two people who change the views of a database at the same time keep both changes: one can filter a view while the other resizes one, adds a view, moves or deletes another. A view is now edited where it is stored instead of rewriting the whole list. The stored format does not change.

Two people who move the same view at the same time still see one view: the document may then hold it twice, the first is the view for everyone, and the next edit, move or deletion of that view removes the other. Reading writes nothing. A host that reads `props.views` itself passes it through the new `uniqueViews`. A view moved by one person is kept when another deletes it meanwhile, and an edit another makes to it meanwhile is lost.
