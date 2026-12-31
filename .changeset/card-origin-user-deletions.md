---
'@labre/affine-model': minor
'@labre/affine-shared': minor
'@labre/affine-block-embed-doc': minor
'@labre/affine-block-surface': minor
'@labre/affine-components': minor
'@labre/affine-database-engine': minor
'@labre/affine-inline-reference': minor
'@labre/std': minor
'@labre/store': minor
---

Pages: a page's card now records where it comes from. `origin` is `true` on the card written with its page, `false` on a link to a page that existed, and absent on older cards; a copy never makes a second original, and a card taken to another document, cut or copied, is a link there. A host can register `UserDeletionExtension({ onDelete })` to learn, once per gesture, which blocks the user explicitly deleted (a cut or a paste over a selection is silent), tie its own change to undo and redo, and bring the blocks back if it refuses. Cards, embeds and mentions now tell a page in the trash (`com.labre.embed.linked-doc.trashed`, "In trash") from one that is not available (`com.labre.embed.linked-doc.unavailable`, "Unavailable"). On the canvas, the card shown in place of an embed that cannot be read now fits its frame. See ADR 0071.
