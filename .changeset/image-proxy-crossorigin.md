---
'@labre/affine-shared': major
'@labre/affine-components': major
'@labre/affine-block-bookmark': major
'@labre/affine-block-embed': major
'@labre/affine-inline-footnote': major
---

Link-card images served by the image proxy now load with `crossorigin="anonymous"`, and the proxy URL is reactive (#844, port of toeverything/AFFiNE#16009). The bookmark card's favicon and banner, the GitHub, Loom and YouTube embed banners and the YouTube creator picture, the citation card's favicon and the footnote popup's favicon carry the attribute whenever their source goes through `ImageProxyService`, so a canvas export or a copy-as-image can read them. **Host action**: your image proxy must answer with `Access-Control-Allow-Origin` for the app's origin, or those images no longer display. With no proxy (`setImageProxyURL('')`) the remote URL is shown as before, without the attribute. `setImageProxyURL` called after the editor mounted now re-renders the cards already drawn. New method `ImageProxyService.crossOriginOf(src)`: `'anonymous'` for a source served by the proxy, `undefined` otherwise.
