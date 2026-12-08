---
'@labre/affine-shared': patch
'@labre/std': patch
'@labre/affine-block-root': patch
---

Raise the dompurify floor to ^3.5.1 (from ^3.4.16) for GHSA-hrxw-jjj6-2g2j. Same major; the library never sets `SAFE_FOR_TEMPLATES`, the option the advisory concerns. dompurify is a peer-level dependency hosts also import, so dedupe it to 3.5.1 or later on the host side.
