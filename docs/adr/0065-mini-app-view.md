# ADR 0065 · Mini app database view

Accepted by the product owner on 2026-12-23, with its amendment of 2026-12-22.
Proposed 2026-12-21. Red zone, additive stored format.
Related decisions are ADR 0035, ADR 0048 and ADR 0064.

## Context

A database can show a mini app connected to its source. Its writes may go to
another source. A block host cannot be assumed to understand this distinction.

## Decision

Append `mini-app` to the modes of an `affine:database` view. Keep the flat
view shape and its source coordinates. Each configured view refers to
one detached import stored on its database block. No migration or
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

## Amendment, 2026-12-22 · Immutable contents

The store replaces the views array on edits. Storing HTML there sent over
256 KiB for a single column resize. The initial proposal shipped no data.
Use this format for both the editor and server writers.

- A view in `prop:views` carries only `miniAppRef?: { contentId: string,
  importId: string }` for its app, including while another layout is active.
- The optional block property `prop:miniAppContents` is a Y.Map keyed by
  content UUID. Each value is one immutable JSON **string** encoding
  `Omit<MiniAppImport, 'importId'>`, including HTML, manifest, bindings,
  fingerprint, title, version and opaque fields. No Y.Text or nested markers.
  Adding a Mini app view or switching to that layout initializes the map
  in the same gesture, so peers can later populate different keys. Opening
  a database writes nothing.
- Resolve an own key on the same block, parse the string, overlay the
  reference's importId and validate before use. Never execute an inline
  field on a view. A missing entry draws an inert message until it arrives.
- A pick writes a fresh content UUID and the identity supplied by the
  host. Duplicating a view shares bytes and renews only importId. A pasted
  block owns its own map. Copies and transfers renew import identities.
  Remove a displaced entry only when no remaining view cites it. Leave
  unrelated entries alone because references may be arriving separately.
  During undo and redo, check the live references already received from
  peers. Keep entries still cited and keep the map while it has entries
  or another Mini app view needs it.
- For a cross-block import, send the reference in `view` and the cited
  string in the optional `miniAppContents` dictionary alongside `view`
  on `DataSourcePickerImportedView`. Reject an incomplete transfer before
  writing, even if a local key matches. A saved template exports only its own
  entry. Neither `MiniAppConfig` callback deals with these storage details.
- Write the reference and contents in the same store transaction and undo
  step. In a block with contents, update the affected view's Y.Map in place
  so concurrent edits to different views do not resurrect stale references.
  Ordinary view edits never replace the content map. This bounds subsequent
  updates, but the initial import still needs the host's size limit and
  transport support.

## History across clients

Undo protects copies that have reached this client. An offline copy can
arrive after the last known reference and its content have been removed.
Likewise, if a peer deletes the last copy between undo and redo, redo can
restore the reference alone. Both cases use the missing-content fallback.
The host can offer a new import if the content never arrives.

Independent undo histories can also leave an unreferenced entry, for
example when both peers undo their respective pick and duplication.
Do not sweep unknown entries on load. Another client may still hold a
reference that has yet to synchronize.
