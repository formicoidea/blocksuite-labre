# ADR 0066 · What an open cell editor writes, and when

Proposed 2026-12-23. Awaits the product owner. No stored format changes.
Related decisions are ADR 0035 (hosted sources) and ADR 0057.

## Context

A cell whose editor keeps a value until the reader leaves it (text, number,
date, link, progress) wrote that value in its own way. Each had its own idea
of "changed" and its own list of exits. The same three defects came back type
by type.

- An editor opened and left untouched wrote its value back, over a
  colleague's, or rounded to the column's display format.
- A cell taken away without an exit (document closed, view switched, row
  filtered out or scrolled away) lost the edit, or left its popup on screen.
- A row added above an open editor in a table made the exit reach the cell
  now at that place. The edited cell stayed open.

## Decision

`BaseCellRenderer` owns the commit. A cell that holds a value back overrides
`editedValue()` and says what its editor holds. The base class writes it when
the cell is left and when it leaves the DOM, under one rule. Text and number
also commit at a pause in typing and when their input loses the focus, through
the same rule.

1. **Only a change is written, once.** The reference is the value the editor
   opened on, then the last one committed. An untouched editor writes nothing.
2. **The last person who really changed the value wins.** A colleague's write
   never replaces what is being typed. It shows on exit if the reader changed
   nothing, and is overwritten if they did.
3. **The editor opens on the exact value**, never on its formatted copy.
4. **Nothing unusable is written.** Text that is no number yields `undefined`
   and the stored value stays. `unfinished` marks a value kept only when the
   reader leaves the cell on purpose. A link holding a text that is no
   address uses it: cut short by a teardown, it is half an address.
5. **No write without a place.** Nothing lands when the store is readonly,
   when the column is gone or has another type, or when the row is deleted.
   An editor on a deleted row closes. A source says so through the optional
   `DataSource.rowDeleted(rowId)`. A row only missing from `rows$` may be
   reloading or filtered, and still takes the edit.
6. **A popup closes with its cell.**
7. **Keys typed on a selected cell are a change.** A table holds them until
   the editor opens. An editor that does not take them itself opens on them
   through `openOnDraft`, and they are committed like any other change.
8. **Leaving the DOM does not end the edit.** A sort or a column change takes a
   cell out, in and out again before it draws. What the editor opened on must
   survive that, or its old text reads as a change.

Escape keeps the meaning it had in each cell, and today all of them keep what
was typed. Leaving the DOM after it adds no write.

A table remembers the cell it opened and leaves that one, not the one its old
coordinates now point to.

Every cell class of the library picks its side. It declares `editedValue()`,
or it is listed as writing at each gesture, or as having no editor.
`cell-edit-side.unit.spec.ts` fails on a class it does not know.

## Consequences

The contract is optional. A cell from another package that overrides neither
method behaves as before. One that overrides `beforeExitEditingMode()` alone
keeps its own commit.

While a date or progress cell is edited it shows the value it opened on. A
colleague's value appears on exit.

A hosted source that does not implement `rowDeleted` keeps the editor of a
deleted row open until the reader leaves it, and decides itself what a write
to a missing row does.

A host that extends `DatabaseBlockDataSource` and overrides `getRows()` inherits
a `rowDeleted` that looks at the block's own children, and must override it too.

A long edit of a text or a number may take several undo steps, one per pause in
typing, as before.

Text typed in a link that is no address, whether half an address or free text,
is dropped if a colleague's change moves its cell. Left for a later change:
`isConnected` is still true in the `disconnectedCallback` of a moved host, which
tells a move from a teardown.

Not covered: closing the browser tab, where no teardown runs, and the rich
text cells, which edit their shared text live.

## Rejected

- **A fix per cell.** It was done for text, number and progress in turn, and
  each time left the others.
- **Writing at each keystroke, or each day clicked.** It fills the undo
  history and shows half values to colleagues.
- **Reading "deleted" from `rows$`.** A filter or a reload would drop an edit.
