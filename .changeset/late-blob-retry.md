---
'@labre/affine-block-attachment': patch
'@labre/affine-components': patch
'@labre/affine': patch
---

A picture or file that is named on the page before its bytes are stored no longer says "not found" until a reload. It keeps loading while it is asked for again, six times over 90 seconds, once for all the blocks that show it. After that it says "not found", and is still asked for during about an hour, at one, two, four, then every five minutes. Later it is asked for each time the network is back or a block shows it again. An attachment can be replaced while its file is waited for. A host whose `get` throws is not asked again after its first error, even one that is not about the network: answer `null` for a file that may still come.
