---
'@labre/affine-database-engine': minor
---

A data source can now keep its rows: writable, not deletable (issue #763). Set the optional `rowsDeleteLocked$` signal on your `DataSource` (or override it on a subclass of `HostedDataSourceBase`); absent or `false`, nothing changes. This answers the request for a `rowsDeletable$` signal with the convention of its siblings `rowsLocked$` and `propertiesLocked$` (absent means allowed). While it is `true`, no row or card menu draws its delete entry, « Delete Cards » leaves the group menus, Delete and Backspace on selected rows or cards do nothing, a cut of selected rows copies without removing them, and `SingleView.rowsDelete` and `Row.delete` call no `rowDelete`. Adding rows and editing cells are unchanged.
