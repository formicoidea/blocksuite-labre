---
'@labre/affine-inline-mention': patch
'@labre/affine-shared': patch
'@labre/std': patch
'@labre/affine': patch
'@labre/affine-block-table': patch
---

A copied or exported @-mention now writes the words its chip shows instead of a blank: `@Name` when the host's `UserProvider` knows the member, the inactive-member wording for a removed one, the unknown-member wording otherwise, in `text/plain`, `text/html` and Markdown. The mention package gains a `./store` entry (`MentionStoreExtension`, registered by `getInternalStoreExtensions()`). The clipboard now hands its adapters a provider that resolves single services on the editor side, so a host's `UserServiceExtension` and `TranslationExtension` reach the copy; `MarkdownDeltaConverter` takes an optional `provider` and passes it to inline matchers, as the HTML and plain-text converters already did.

The table's cell-range copy uses the same provider, exported from `@labre/std` as `ClipboardAdapterProvider`. Two visible effects of the host's services now reaching every copy: with a `ThemeProvider`, copied highlighted or coloured text writes its colour into `text/html` (`<mark style="background-color:…">`, coloured spans) instead of a bare `<span>`; with a `NotificationProvider`, a `ClipboardAdapter` error (file too large, size limit) now toasts.
