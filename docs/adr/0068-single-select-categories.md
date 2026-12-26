# 0068. Optional categories for single-select options

Status: proposed, 2026-12-26. Stored format, requires maintainer review.

## Context

A workflow can have several options in the same phase. Replacing their ids or
inferring phases from names or colours would change saved filters and boards.

## Decision

A stored select option may carry one append-only key `group` whose values
are `todo`, `doing` and `done`. The engine exports the ordered keys and type.
The host supplies translations through the existing wording service. Removing
a category omits the key. Opening a document writes nothing.

Only the Status column a new board creates starts with its three phases
classified. Creating a regular select or opening an existing board assigns
nothing.

Single-select pickers show non-empty sections in this order, with unassigned
options last, only when a category is used. Each section follows the existing
option order. Only an explicit category edit changes membership. Board lanes
still represent individual options. Multi-select keeps any metadata through
type changes and retains its flat list and array values.

## Consequences

Old documents load unchanged. No migration, backfill, flag or new cell format
is needed. Cell values, sorts, filters and lane identities still use the same
option ids. Older writers that rebuild options from known fields can lose
categories. Hosts projecting the schema must retain the optional key.

## Amendments

None.
