---
'@labre/affine-block-embed': patch
---

A generic iframe embed no longer sets its own referrer policy: it follows the host's `Referrer-Policy`, so it no longer sends the page path to the embedded site, and with no host policy the browser default sends only the origin (#877). A host that wants a policy on these frames can override the `generic` config through `EmbedIframeConfigIdentifier('generic')`.
