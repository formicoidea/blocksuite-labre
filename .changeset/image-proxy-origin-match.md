---
'@labre/affine-shared': patch
---

Behaviour change for hosts that set an image proxy: a remote image whose proxied fetch fails (image import, canvas export, copy-as-image) is now left out instead of being fetched direct from the user's browser, and a URL counts as already proxied, or as the page's own, only when its parsed origin matches exactly and its path lies under the proxy's path, so a look-alike host such as `https://proxy.example.com.evil.net` is proxied like any third party (#854). Hosts that set no proxy (`''`) still fetch direct.
