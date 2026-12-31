# ADR 0070 — Columns frozen up to a boundary in a table

- Status: **proposed** (2026-12-30).
- Decider: the product owner.
- Scope: database engine (the three table renderers) and editor (moving a view
  to another source). **Red zone** (additive stored format).
- Related: [ADR 0035](0035-core-database-bundle-and-panel-seams.md) (touch
  targets of the phone table), [ADR 0064](0064-database-derived-views.md)
  (additive view settings, nothing written by a read).

## Context

A table wider than its page loses its title as soon as it is scrolled
sideways, and every value then belongs to a row nobody can name. The phone's
table keeps its title in place without anyone's choice, capped at half the
screen (labre#803). The desktop's had nothing.

## Decision

A column's menu offers "Freeze up to this column", after "Wrap text": that
column and every one before it hold while the others scroll under them.
"Unfreeze columns" is in the menu of every column as long as one is frozen, so
a person never has to look for the boundary.

**Stored format.** One optional key on a table view, `frozenThrough`:

| Value           | Desktop                      | Phone                          |
| --------------- | ---------------------------- | ------------------------------ |
| absent          | nothing is frozen            | the title is frozen, as before |
| a property's id | frozen up to it, it included | the same                       |
| `null`          | nothing is frozen            | nothing is frozen, title too   |

Nothing writes it but the two menu entries. A view moved to another source
carries it when the property has a match there, and drops it otherwise.

**Rules.**

1. The setting is the view's, shared by everyone who opens it. There is no
   personal setting.
2. The boundary is a property, not a count: moved, it takes the boundary along,
   and a column dropped before it is frozen.
3. A hidden or a deleted boundary counts as an absent key: nothing is frozen
   but the phone's title. A hidden one freezes again once it is shown. Neither
   is repaired in the document.
4. The frozen columns take at most half of the shown table, the gutter of the
   row handles included. The ones that do not fit scroll, from the first that
   overflows; the stored boundary stays, and freezes again on a wider screen.
5. The first column is the exception: it is frozen however wide it is (product
   owner, 2026-12-30). Alone and past the half, it is drawn at its own width as
   long as the others keep room for one column of the default width (180px).
   Past that it is drawn narrower, down to half of the table, so every other
   column can be scrolled into sight beside it. Its stored width is not touched
   and shows again on a wider screen. The rule is one for the three tables: on
   a phone it gives the half its title always took (labre#803), and in a wider
   phone layout a wide title may now exceed it.
6. A reader sees the frozen columns and gets no menu entry. The separator after
   the boundary is drawn for a reader too, who sees no other.
7. On paper nothing is held: a printed table does not scroll.

**Drawing.** A frozen cell is the same cell, `position: sticky`, and opaque: the
page's colour, with the tint of the row (selection or colour rule) over it.
Offsets and drawn widths come from one place, `view-presets/table/freeze.ts`,
for the header, the rows and the totals. The virtual table places its cells
itself, so its frozen ones live in a sticky box of no size, and are never culled
sideways.

## Consequences

- While a frozen first column is drawn narrower than it is stored, dragging its
  edge stores the width it is dropped at, starting from the one it is drawn at.
- Unfreezing writes `null` for everyone: the phone's title stops sticking too.
  That is what the entry says; freezing the title brings it back.
- An older release ignores the key and draws the table as before.
- A frozen cell takes the page's background, as the header always did. In a
  note of another colour the frozen part shows that background.
- Known limit: right to left is not supported. The table draws and takes the
  keyboard without an error, but the frozen columns and the frame of a selected
  cell are placed for left to right.
- The virtual table neither resizes nor moves a column with the pointer, which
  predates this decision. Its menu moves them, and the boundary follows.
