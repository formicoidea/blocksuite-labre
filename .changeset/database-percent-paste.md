---
'@labre/affine-database-engine': patch
---

A percentage pasted or typed with its sign in a percent column is stored as the share it is: "12 %" reads 0.12, not 12 shown as 1200 %. The typographic minus (U+2212) of a French spreadsheet is read as a minus, and a number too large to store is refused. A number without the sign, and a column in another format, are otherwise read as before.
