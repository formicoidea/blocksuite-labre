---
'@labre/affine-block-embed-doc': patch
---

A synced page (`affine:embed-synced-doc`) no longer vanishes from the Markdown, HTML and plain-text exports. Unless the export asks for its content (`embedSyncedDocMiddleware('content')`) and the page it shows is loaded, it is written exactly as a linked page card: a link to that page under the host's `docLinkBaseUrl`, titled from `title:<pageId>`. A host that rewrote synced pages into linked page cards before exporting can drop that rewrite.
