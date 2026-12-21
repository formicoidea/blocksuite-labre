# ADR 0065 · Mini app database view

Proposed, 2026-12-21. Additive stored format, under human review.
Related decisions are ADR 0035, ADR 0048 and ADR 0064.

## Context

A database can show a mini app connected to its source. Its writes may go to
another source. A block host cannot be assumed to understand this distinction.

## Decision

Append `mini-app` to the modes of an `affine:database` view. Keep the flat
view shape and its source coordinates. The optional `miniApp` field holds
one detached `MiniAppImport`, exactly as on an HTML block. No migration or
load-time write. An older client draws its usual fallback table. A reader
without a configured host sees an inert message, never raw HTML.

The existing mini app host opts into views. It receives the owning block,
view and source coordinates, resolves the implicit source, checks every
binding and permission, and owns the frame, consent and bridge. The editor
never guesses a write destination. Choosing the preset creates an empty
view. Choosing an import is a separate, cancellable gesture with one undo
step. Duplicating, importing or pasting renews the import identity, even
when another layout is active and the import is dormant. Reopening the
document keeps it.

## Consequences

The views bar owns names, ordering, deletion and database telemetry.
Authoring may disappear without hiding the stored view. An import or source
change invalidates the running session. An unknown import remains opaque.
The host must decline stale bindings and revalidate them before execution.

The store replaces the views array on edits, including the embedded HTML.
The host must enforce its import size limit before insertion. Both rename
menus commit once per edit to avoid rewriting the payload on every key.
Session invalidation compares the complete stored import, since an edit to
bindings or code may keep both the import id and the claimed fingerprint.
