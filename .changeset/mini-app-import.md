---
"@labre/affine": minor
"@labre/affine-model": minor
"@labre/affine-shared": minor
"@labre/affine-block-embed": minor
"@labre/affine-block-attachment": minor
"@labre/affine-block-root": minor
"@labre/affine-gfx-note": minor
---

Hosts can register `MiniAppConfigExtension` to pick and display independent mini app imports in pages and on the canvas. The optional `requestFullscreen` callback adds a Full screen button for interactive mini apps, which a host names through the `com.labre.embed.mini-app.fullscreen` translation key. Without the extension the title stays readable. Legacy HTML blocks remain inert.
