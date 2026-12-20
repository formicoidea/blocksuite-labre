---
'@labre/affine-widget-drag-handle': patch
'@labre/affine-block-bookmark': patch
---

A host that registers no `EditorSettingExtension` can drag blocks again and insert a doc picked in quick search: both now fall back to the `GeneralSettingSchema` defaults the seams table promises, instead of throwing `Service [AffineEditorSettingProvider] not found`.
