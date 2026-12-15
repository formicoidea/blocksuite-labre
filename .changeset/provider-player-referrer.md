---
'@labre/affine-block-embed': patch
---

YouTube embeds now send their origin as Referer, so they keep playing under a strict host `Referrer-Policy` (`same-origin`, `no-referrer`) instead of showing "Error 153" (#873). Loom and Figma embeds set no policy of their own and follow the host's.
