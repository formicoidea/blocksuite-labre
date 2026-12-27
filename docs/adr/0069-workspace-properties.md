# 0069. Workspace properties in hosted views

Status: proposed, 2026-12-26

## Context

A document row can have fields outside its source. Sharing a table must
never copy their schema, labels, options or values into the view. Two readers
of the same view can have different rights.

## Decision

A hosted source may offer a reactive catalogue of workspace properties for
the current reader and source. Reserve `workspace:` plus an opaque stable
identifier. The host checks membership and access at every read. The
source's ordinary schema remains local, including formula inputs, board
grouping candidates and defaults for new views.

Use existing column ids, visibility, order, width and other presentation settings.
An unmentioned workspace field is hidden. A workspace property cannot drive grouping,
whose keys may contain values.

With the optional preferences port, the reader's filter and sort override
their shared counterparts independently. Each override keeps its original
shared baseline in private host storage, scoped to the person, workspace,
document, block, source and view. Empty conditions or sort keys explicitly
clear that layer for this reader.

Only an explicit save can write changed criteria to the shared view. Check
view rights, allowed operands and original baselines again at that gesture.
A concurrent change to a modified layer blocks the save. Preserve changes to
other layers. Reset drops only the current reader's overrides. Remove saved
overrides after verifying the write. Comparison covers changes received by
this client. Offline concurrent edits follow normal document merge semantics.

Only the host can initialize writable workspace values on the row it just
created. The view offers typed defaults from applicable filter conditions
in one synchronous call. The host checks creation, source, permissions and
the current property definition before writing. Computed and system fields
remain protected. A refusal never changes another row or the definition.

## Consequences

Older readers can ignore unavailable ids. A reader without the provider
sees ordinary properties. Losing access removes the field and its values
from rendering and evaluation.
Neither opening a view nor opening a menu writes to the document.
