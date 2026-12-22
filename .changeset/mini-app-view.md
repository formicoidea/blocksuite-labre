---
"@labre/affine": minor
"@labre/affine-model": minor
"@labre/affine-shared": minor
"@labre/affine-block-embed": minor
"@labre/affine-block-image": patch
"@labre/affine-gfx-note": patch
"@labre/affine-database-block": minor
"@labre/affine-database-engine": minor
"@labre/affine-database-editor": minor
---

Add a Mini app database view. Hosts opt in with `MiniAppConfigExtension({ views: true, pick, renderBody })` and connect each import to its view's source. Stored views stay readable without a host. The full screen button on mini app blocks now uses a smaller icon and a touch-sized target.

Mini app blocks, views and insertion menus share a monochrome window icon. A view takes the imported title and follows replacements until renamed.

The view keeps interaction and full screen on one row. Its optional menu offers replacement and a host-provided withdrawal action.
