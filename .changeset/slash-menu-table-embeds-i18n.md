---
'@labre/affine-block-table': patch
'@labre/affine-block-embed': patch
'@labre/affine-widget-slash-menu': patch
---

The "/" menu's Table, Figma, GitHub, Loom and YouTube items now resolve their name, description and tooltip caption through the translation seam. New keys: `com.labre.table.slash-menu.name`, `com.labre.table.slash-menu.description`, and `com.labre.embed.{figma,github,loom,youtube}.slash.{name,description}` plus `com.labre.embed.github.slash.caption` and `com.labre.embed.youtube.slash.caption`.

`@labre/affine-widget-slash-menu` now exports `resolveSlashItemName`, `resolveSlashItemDescription` and `resolveSlashTooltipCaption`, the resolvers the menu displays an item through.
