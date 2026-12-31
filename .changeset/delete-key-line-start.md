---
'@labre/std': patch
---

Delete at the start of a line now removes the character to the right of the caret in Firefox, as it does in the middle of a line. In a paragraph nothing was removed; in the page title the whole text after the first character was; after a soft break the break was removed instead.

Delete before a mention or another inline embed removes it alone: Firefox took the character that follows it too.
