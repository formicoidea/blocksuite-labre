---
'@labre/affine-shared': patch
---

A Markdown callout marker now accepts a whole emoji sequence, so `> [!⚠️]`, `> [!👩‍💻]`, `> [!👍🏽]` or `> [!🇫🇷]` imports as a callout instead of a quote, and a callout with such an emoji survives a Markdown export then import.
