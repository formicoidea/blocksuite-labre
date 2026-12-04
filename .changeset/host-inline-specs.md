---
'@labre/std': minor
'@labre/affine-inline-preset': minor
'@labre/affine-shared': minor
---

Hosts can add their own inline specs to rich text.

`HostInlineSpecExtension(name, provider => spec)` (`@labre/affine/std/inline`) registers an inline spec under `HostInlineSpecIdentifier`; the default inline manager, read by paragraphs, lists, callouts, tables and database cells, appends every host spec after its built-in list, so the host's attribute survives normalisation and its renderer is chosen. The built-in order is unchanged. `InlineManagerExtension` gains an optional `hostSpecs` flag (default `false`) for a manager of your own. `AffineTextAttributes` accepts `host-${string}` keys. Without a registered host spec, its inline degrades to the inserted plain text; keep the spec registered for as long as stored documents hold it (docs/integrate/04-host-seams.md).
