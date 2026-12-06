---
'@labre/affine-inline-mention': patch
'@labre/affine-shared': patch
'@labre/std': patch
'@labre/affine': patch
---

A copied or exported @-mention now writes the words its chip shows instead of a blank: `@Name` when the host's `UserProvider` knows the member, the inactive-member wording for a removed one, the unknown-member wording otherwise, in `text/plain`, `text/html` and Markdown. The mention package gains a `./store` entry (`MentionStoreExtension`, registered by `getInternalStoreExtensions()`). The clipboard now hands its adapters a provider that resolves single services on the editor side, so a host's `UserServiceExtension` and `TranslationExtension` reach the copy; `MarkdownDeltaConverter` takes an optional `provider` and passes it to inline matchers, as the HTML and plain-text converters already did.
