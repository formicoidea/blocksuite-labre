---
'@labre/affine-components': patch
'@labre/affine': patch
---

A picture or file that is named on the page before its bytes are stored no longer says "not found" until a reload. It keeps loading while it is asked for again, six times over 90 seconds, once for all the blocks that show it. After that it says "not found", and is still asked for as long as a block shows it: as soon as the network is back, and at one, two, four, then every five minutes.
