# @labre/affine-gfx-turbo-renderer

## 6.0.0

### Patch Changes

- @labre/global@6.0.0
- @labre/std@6.0.0
- @labre/store@6.0.0

## 5.7.0

### Patch Changes

- @labre/global@5.7.0
- @labre/std@5.7.0
- @labre/store@5.7.0

## 5.6.0

### Patch Changes

- Updated dependencies [6541436]
- Updated dependencies [ec36026]
- Updated dependencies [f93e341]
- Updated dependencies [6eb3746]
  - @labre/std@5.6.0
  - @labre/store@5.6.0
  - @labre/global@5.6.0

## 5.5.1

### Patch Changes

- @labre/global@5.5.1
- @labre/std@5.5.1
- @labre/store@5.5.1

## 5.5.0

### Patch Changes

- @labre/global@5.5.0
- @labre/std@5.5.0
- @labre/store@5.5.0

## 5.4.0

### Patch Changes

- @labre/global@5.4.0
- @labre/std@5.4.0
- @labre/store@5.4.0

## 5.3.2

### Patch Changes

- Updated dependencies [968412a]
  - @labre/std@5.3.2
  - @labre/global@5.3.2
  - @labre/store@5.3.2

## 5.3.1

### Patch Changes

- @labre/global@5.3.1
- @labre/std@5.3.1
- @labre/store@5.3.1

## 5.3.0

### Patch Changes

- @labre/global@5.3.0
- @labre/std@5.3.0
- @labre/store@5.3.0

## 5.2.0

### Patch Changes

- @labre/global@5.2.0
- @labre/std@5.2.0
- @labre/store@5.2.0

## 5.1.0

### Patch Changes

- @labre/global@5.1.0
- @labre/std@5.1.0
- @labre/store@5.1.0

## 5.0.0

### Patch Changes

- Updated dependencies [6094855]
  - @labre/global@5.0.0
  - @labre/std@5.0.0
  - @labre/store@5.0.0

## 4.12.0

### Patch Changes

- @labre/global@4.12.0
- @labre/std@4.12.0
- @labre/store@4.12.0

## 4.11.0

### Patch Changes

- Updated dependencies [af6689a]
  - @labre/global@4.11.0
  - @labre/std@4.11.0
  - @labre/store@4.11.0

## 4.10.0

### Patch Changes

- @labre/global@4.10.0
- @labre/std@4.10.0
- @labre/store@4.10.0

## 4.9.0

### Patch Changes

- Updated dependencies [bff537a]
- Updated dependencies [bb2c36b]
  - @labre/std@4.9.0
  - @labre/global@4.9.0
  - @labre/store@4.9.0

## 4.8.1

### Patch Changes

- @labre/global@4.8.1
- @labre/std@4.8.1
- @labre/store@4.8.1

## 4.8.0

### Patch Changes

- Updated dependencies [2564768]
  - @labre/std@4.8.0
  - @labre/global@4.8.0
  - @labre/store@4.8.0

## 4.7.0

### Patch Changes

- @labre/global@4.7.0
- @labre/std@4.7.0
- @labre/store@4.7.0

## 4.6.1

### Patch Changes

- @labre/global@4.6.1
- @labre/std@4.6.1
- @labre/store@4.6.1

## 4.6.0

### Patch Changes

- @labre/global@4.6.0
- @labre/std@4.6.0
- @labre/store@4.6.0

## 4.5.0

### Patch Changes

- @labre/global@4.5.0
- @labre/std@4.5.0
- @labre/store@4.5.0

## 4.4.0

### Patch Changes

- Updated dependencies [098a74a]
- Updated dependencies [098a74a]
- Updated dependencies [f7584b1]
- Updated dependencies [9416f0c]
  - @labre/std@4.4.0
  - @labre/store@4.4.0
  - @labre/global@4.4.0

## 4.3.0

### Patch Changes

- @labre/global@4.3.0
- @labre/std@4.3.0
- @labre/store@4.3.0

## 4.2.0

### Patch Changes

- Updated dependencies [82c5534]
- Updated dependencies [53b75d4]
- Updated dependencies [53b75d4]
- Updated dependencies [f7cba5d]
  - @labre/std@4.2.0
  - @labre/global@4.2.0
  - @labre/store@4.2.0

## 4.1.0

### Patch Changes

- 1d9baf6: `BlockStdScope.getView(flavour)` now answers `null` for a flavour with no registered view, as its `BlockViewType | null` type always said; it answered `undefined` (#682). The same holds for the other public reads typed `| null` that passed the optional service lookup through: `CodeBlockComponent.notificationService`, `EmbedIframeBlockComponent.notificationService`, `DefaultTool.interactivity`, `DataSourceBase.serviceGet` and `SingleViewBase.serviceGet` (which delegates to it), `ViewportLayoutPainter.getPainter`, `CitationService.docModeService` and `.telemetryService`, `ToolbarContext.telemetryProvider`. Code written against the declared types (a truthiness test, `?.`, `??`, `!= null`, `=== null`, `!== null`) is unaffected or now correct; a comparison with `=== undefined`, which the types never allowed for, no longer matches. `std.getOptional(...)` itself is unchanged.
- Updated dependencies [f92920b]
- Updated dependencies [1d9baf6]
- Updated dependencies [810c0ed]
  - @labre/std@4.1.0
  - @labre/global@4.1.0
  - @labre/store@4.1.0

## 4.0.0

### Patch Changes

- Updated dependencies [4575d50]
- Updated dependencies [1ede10d]
  - @labre/store@4.0.0
  - @labre/std@4.0.0
  - @labre/global@4.0.0

## 3.5.0

### Patch Changes

- Updated dependencies [3fd7f03]
  - @labre/std@3.5.0
  - @labre/global@3.5.0
  - @labre/store@3.5.0

## 3.4.0

### Patch Changes

- @labre/global@3.4.0
- @labre/std@3.4.0
- @labre/store@3.4.0

## 3.3.0

### Patch Changes

- Updated dependencies [09a0c0b]
  - @labre/std@3.3.0
  - @labre/global@3.3.0
  - @labre/store@3.3.0

## 3.2.0

### Patch Changes

- @labre/global@3.2.0
- @labre/std@3.2.0
- @labre/store@3.2.0

## 3.1.0

### Patch Changes

- @labre/global@3.1.0
- @labre/std@3.1.0
- @labre/store@3.1.0

## 3.0.0

### Patch Changes

- Updated dependencies [0610ec1]
  - @labre/global@3.0.0
  - @labre/std@3.0.0
  - @labre/store@3.0.0

## 2.5.0

### Patch Changes

- @labre/global@2.5.0
- @labre/std@2.5.0
- @labre/store@2.5.0

## 2.4.1

### Patch Changes

- @labre/global@2.4.1
- @labre/std@2.4.1
- @labre/store@2.4.1

## 2.4.0

### Patch Changes

- @labre/global@2.4.0
- @labre/std@2.4.0
- @labre/store@2.4.0

## 2.3.3

### Patch Changes

- @labre/global@2.3.3
- @labre/std@2.3.3
- @labre/store@2.3.3

## 2.3.2

### Patch Changes

- @labre/global@2.3.2
- @labre/std@2.3.2
- @labre/store@2.3.2

## 2.3.1

### Patch Changes

- @labre/global@2.3.1
- @labre/std@2.3.1
- @labre/store@2.3.1

## 2.3.0

### Patch Changes

- @labre/global@2.3.0
- @labre/std@2.3.0
- @labre/store@2.3.0

## 2.2.1

### Patch Changes

- @labre/global@2.2.1
- @labre/std@2.2.1
- @labre/store@2.2.1

## 2.2.0

### Patch Changes

- @labre/global@2.2.0
- @labre/std@2.2.0
- @labre/store@2.2.0

## 2.1.3

### Patch Changes

- @labre/global@2.1.3
- @labre/std@2.1.3
- @labre/store@2.1.3

## 2.1.2

### Patch Changes

- @labre/global@2.1.2
- @labre/std@2.1.2
- @labre/store@2.1.2

## 2.1.1

### Patch Changes

- @labre/global@2.1.1
- @labre/std@2.1.1
- @labre/store@2.1.1

## 2.1.0

### Patch Changes

- @labre/global@2.1.0
- @labre/std@2.1.0
- @labre/store@2.1.0

## 2.0.1

### Patch Changes

- @labre/global@2.0.1
- @labre/std@2.0.1
- @labre/store@2.0.1

## 2.0.0

### Patch Changes

- @labre/global@2.0.0
- @labre/std@2.0.0
- @labre/store@2.0.0

## 1.1.0

### Patch Changes

- @labre/global@1.1.0
- @labre/std@1.1.0
- @labre/store@1.1.0

## 1.0.0

### Patch Changes

- @labre/global@1.0.0
- @labre/std@1.0.0
- @labre/store@1.0.0

## 0.61.0

### Patch Changes

- @labre/global@0.61.0
- @labre/std@0.61.0
- @labre/store@0.61.0

## 0.60.0

### Patch Changes

- @labre/global@0.60.0
- @labre/std@0.60.0
- @labre/store@0.60.0

## 0.59.0

### Patch Changes

- @labre/global@0.59.0
- @labre/std@0.59.0
- @labre/store@0.59.0

## 0.58.0

### Patch Changes

- @labre/global@0.57.0
- @labre/std@0.57.0
- @labre/store@0.57.0

## 0.56.0

### Patch Changes

- Updated dependencies [4b760e7]
  - @labre/store@0.56.0
  - @labre/std@0.56.0
  - @labre/global@0.56.0

## 0.55.0

### Patch Changes

- @labre/global@0.55.0
- @labre/std@0.55.0
- @labre/store@0.55.0

## 0.54.0

### Patch Changes

- @labre/global@0.54.0
- @labre/std@0.54.0
- @labre/store@0.54.0

## 0.53.0

### Patch Changes

- @labre/global@0.53.0
- @labre/std@0.53.0
- @labre/store@0.53.0

## 0.52.0

### Patch Changes

- @labre/global@0.52.0
- @labre/std@0.52.0
- @labre/store@0.52.0

## 0.51.0

### Patch Changes

- @labre/global@0.51.0
- @labre/std@0.51.0
- @labre/store@0.51.0

## 0.50.0

### Patch Changes

- @labre/global@0.50.0
- @labre/std@0.50.0
- @labre/store@0.50.0

## 0.49.0

### Patch Changes

- @labre/global@0.49.0
- @labre/std@0.49.0
- @labre/store@0.49.0

## 0.48.0

### Patch Changes

- @labre/global@0.48.0
- @labre/std@0.48.0
- @labre/store@0.48.0

## 0.47.1

### Patch Changes

- @labre/global@0.47.1
- @labre/std@0.47.1
- @labre/store@0.47.1

## 0.47.0

### Patch Changes

- Updated dependencies [9318a00]
  - @labre/std@0.47.0
  - @labre/global@0.47.0
  - @labre/store@0.47.0

## 0.46.2

### Patch Changes

- @labre/global@0.46.2
- @labre/std@0.46.2
- @labre/store@0.46.2

## 0.46.1

### Patch Changes

- @labre/global@0.46.1
- @labre/std@0.46.1
- @labre/store@0.46.1

## 0.46.0

### Patch Changes

- @labre/global@0.46.0
- @labre/std@0.46.0
- @labre/store@0.46.0

## 0.45.1

### Patch Changes

- @labre/global@0.45.1
- @labre/std@0.45.1
- @labre/store@0.45.1

## 0.45.0

### Patch Changes

- Updated dependencies [77998d4]
  - @labre/std@0.45.0
  - @labre/global@0.45.0
  - @labre/store@0.45.0

## 0.44.0

### Patch Changes

- Updated dependencies [e13b46e]
- Updated dependencies [68242dc]
- Updated dependencies [11a7710]
- Updated dependencies [11a7710]
- Updated dependencies [4d12815]
- Updated dependencies [900dade]
- Updated dependencies [8ce6769]
- Updated dependencies [2908a50]
  - @labre/std@0.44.0
  - @labre/global@0.44.0
  - @labre/store@0.44.0

## 0.43.1

### Patch Changes

- @labre/global@0.43.1
- @labre/std@0.43.1
- @labre/store@0.43.1

## 0.43.0

### Patch Changes

- @labre/global@0.43.0
- @labre/std@0.43.0
- @labre/store@0.43.0

## 0.42.0

### Patch Changes

- Updated dependencies [87ef822]
- Updated dependencies [911d143]
- Updated dependencies [4899136]
- Updated dependencies [48213e7]
- Updated dependencies [512ab39]
- Updated dependencies [2e179bb]
- Updated dependencies [4f5faa3]
- Updated dependencies [f3f412a]
- Updated dependencies [f6ece47]
- Updated dependencies [d1851b1]
- Updated dependencies [2bb7318]
- Updated dependencies [55d9f13]
  - @labre/std@0.42.0
  - @labre/store@0.42.0
  - @labre/global@0.42.0

## 0.41.0

### Patch Changes

- Updated dependencies [5776733]
- Updated dependencies [6271b11]
  - @labre/std@0.41.0
  - @labre/global@0.41.0
  - @labre/store@0.41.0

## 0.40.0

### Patch Changes

- @labre/global@0.40.0
- @labre/std@0.40.0
- @labre/store@0.40.0

## 0.39.3

### Patch Changes

- @labre/global@0.39.3
- @labre/std@0.39.3
- @labre/store@0.39.3

## 0.39.2

### Patch Changes

- @labre/global@0.39.2
- @labre/std@0.39.2
- @labre/store@0.39.2

## 0.39.1

### Patch Changes

- @labre/global@0.39.1
- @labre/std@0.39.1
- @labre/store@0.39.1

## 0.39.0

### Patch Changes

- @labre/global@0.39.0
- @labre/std@0.39.0
- @labre/store@0.39.0

## 0.38.2

### Patch Changes

- Updated dependencies [0ffa45b]
  - @labre/std@0.38.2
  - @labre/global@0.38.2
  - @labre/store@0.38.2

## 0.38.1

### Patch Changes

- @labre/global@0.38.1
- @labre/std@0.38.1
- @labre/store@0.38.1

## 0.38.0

### Patch Changes

- @labre/global@0.38.0
- @labre/std@0.38.0
- @labre/store@0.38.0

## 0.37.0

### Patch Changes

- @labre/global@0.37.0
- @labre/std@0.37.0
- @labre/store@0.37.0

## 0.36.0

### Patch Changes

- Updated dependencies [60fb357]
  - @labre/std@0.36.0
  - @labre/global@0.36.0
  - @labre/store@0.36.0

## 0.35.0

### Patch Changes

- Updated dependencies [ea5d249]
- Updated dependencies [de3560d]
- Updated dependencies [7f09608]
- Updated dependencies [cf0d8a1]
  - @labre/std@0.35.0
  - @labre/global@0.35.0
  - @labre/store@0.35.0

## 0.34.2

### Patch Changes

- @labre/global@0.34.2
- @labre/std@0.34.2
- @labre/store@0.34.2

## 0.34.1

### Patch Changes

- Updated dependencies [6120f7a]
  - @labre/std@0.34.1
  - @labre/global@0.34.1
  - @labre/store@0.34.1

## 0.34.0

### Patch Changes

- Updated dependencies [881d3f5]
- Updated dependencies [8b00f7d]
- Updated dependencies [5f76ab3]
  - @labre/std@0.34.0
  - @labre/global@0.34.0
  - @labre/store@0.34.0

## 0.33.0

### Patch Changes

- Updated dependencies [b03132c]
- Updated dependencies [5737a56]
- Updated dependencies [e42e0c0]
- Updated dependencies [48c3b52]
- Updated dependencies [f09f9a3]
  - @labre/std@0.33.0
  - @labre/global@0.33.0
  - @labre/store@0.33.0

## 0.32.0

### Patch Changes

- Updated dependencies [832c793]
- Updated dependencies [a2b7c44]
- Updated dependencies [0bfc872]
- Updated dependencies [9e23b5b]
- Updated dependencies [d797f9a]
- Updated dependencies [54488cd]
- Updated dependencies [5ac0c68]
- Updated dependencies [1fa46c1]
- Updated dependencies [5b6e9bb]
- Updated dependencies [492bac6]
- Updated dependencies [30580db]
- Updated dependencies [3c5c97e]
- Updated dependencies [02797b5]
- Updated dependencies [413fe7b]
- Updated dependencies [724ed1c]
- Updated dependencies [0ddfd47]
- Updated dependencies [3639562]
- Updated dependencies [48e90f4]
- Updated dependencies [5edd916]
- Updated dependencies [025d6f5]
- Updated dependencies [b889326]
- Updated dependencies [1efc6d5]
- Updated dependencies [4162e4a]
- Updated dependencies [fad4c08]
- Updated dependencies [7b66d8d]
- Updated dependencies [4bb44ef]
- Updated dependencies [8d33c60]
- Updated dependencies [7a3458a]
  - @labre/std@0.32.0
  - @labre/store@0.32.0
  - @labre/global@0.32.0

## 0.31.0

### Patch Changes

- Updated dependencies [6a663b6]
  - @labre/store@0.31.0
  - @labre/std@0.31.0
  - @labre/global@0.31.0

## 0.30.2

### Patch Changes

- @labre/global@0.30.2
- @labre/std@0.30.2
- @labre/store@0.30.2

## 0.30.1

### Patch Changes

- @labre/global@0.30.1
- @labre/std@0.30.1
- @labre/store@0.30.1

## 0.30.0

### Patch Changes

- Updated dependencies [9d0fe0c]
- Updated dependencies [8de86f4]
  - @labre/std@0.30.0
  - @labre/global@0.30.0
  - @labre/store@0.30.0

## 0.29.1

### Patch Changes

- @labre/global@0.29.1
- @labre/std@0.29.1
- @labre/store@0.29.1

## 0.29.0

### Patch Changes

- Updated dependencies [9330750]
  - @labre/std@0.29.0
  - @labre/global@0.29.0
  - @labre/store@0.29.0

## 0.28.0

### Patch Changes

- Updated dependencies [65cc055]
  - @labre/std@0.28.0
  - @labre/global@0.28.0
  - @labre/store@0.28.0

## 0.27.0

### Patch Changes

- Updated dependencies [91f6397]
  - @labre/std@0.27.0
  - @labre/global@0.27.0
  - @labre/store@0.27.0

## 0.26.0

### Patch Changes

- @labre/global@0.26.0
- @labre/std@0.26.0
- @labre/store@0.26.0

## 0.24.0

### Patch Changes

- @labre/global@0.24.0
- @labre/std@0.24.0
- @labre/store@0.24.0

## 0.23.3

### Patch Changes

- @labre/global@0.23.3
- @labre/std@0.23.3
- @labre/store@0.23.3

## 0.23.2

### Patch Changes

- @labre/global@0.23.2
- @labre/std@0.23.2
- @labre/store@0.23.2

## 0.23.1

### Patch Changes

- @labre/global@0.23.1
- @labre/std@0.23.1
- @labre/store@0.23.1

## 0.23.0

### Patch Changes

- @labre/global@0.23.0
- @labre/std@0.23.0
- @labre/store@0.23.0
