---
'@labre/affine-block-surface': minor
'@labre/affine-gfx-wardley': minor
'@labre/affine-gfx-edgy': minor
'@labre/affine-gfx-uml': minor
'@labre/affine-block-image': minor
'@labre/affine-database-engine': minor
---

Headless, data-only exports for a host with no editor (a workspace connector writing a stored page):

- `@labre/affine-block-surface/interchange` gains the legend layout and derivation, with no editor behind them: `legendElements`, `legendSectionsFor`, `legendPresenceOf`, `boardLegendAt`, `measureLegend`, `legendTagValueKey` and their types. `addLegend` and `legendFromCommands` now run on them, so a headless legend is the one the toolbar places.
- `@labre/affine-gfx-wardley/interchange` exports `wardleyLegendElements(map, onMap, wording?)`: the Wardley legend `createBoardLegend` would place beside that map, as toolbox-contract elements (local ids, group last).
- `@labre/affine-gfx-edgy/interchange` exports `edgyDynamicElements(at?, wording?)`: the board `edgy.insertDynamic` inserts, as toolbox-contract elements. One builder feeds both.
- `@labre/affine-gfx-uml/interchange` exports `drawioDecoder({ maxBytes })`: `decodeDrawio` with the inflated-size ceiling lowered to the caller's budget. It fits the same `decode` hook, and `decodeDrawio` keeps its one-parameter shape. `XML_MAX_CHARACTERS` was already public on the surface `./interchange` entry.
- `@labre/affine-block-image/store` exports `imageReplacementProps`, `ratioCrop`, `cropToBox`, `storedImageBox`, `pageImageProps` and the `CropRect` and `Box` types: the props « Replace » writes, as plain data. `replacementProps` delegates to it.
- The database image cell resolves a value with no scheme (a blob id, the form an image block keeps in `sourceId`) through `store.blobSync` instead of handing it to `<img src>` raw. A URL renders as before. Any other scheme renders nothing.
