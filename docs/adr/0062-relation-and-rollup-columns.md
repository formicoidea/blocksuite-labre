# ADR 0062 — Relation and rollup columns of a hosted source

- Status: **accepted** (2026-12-12)
- Deciders: the product owner (Notion ticket « Nouveau type de propriété
  d'une base de données : Relation, Rollup », 2026-12-12) and the Labre
  architect's contract (decisions D1–D11 of the same day).
- **Red zones touched**: the stored format, by addition only. Two new
  column type ids, `relation` and `rollup`, and the shape of their `data`
  and of a relation cell's value. No schema of a block flavour changes, no
  model field is added, no migration, no flag: a column is already
  `{ id, type: string, name, data: Record<string, unknown> }`.
- Related: ADR 0035 (the database family; its amendment of 2026-10-14, the
  hosted text column, is the precedent), ADR 0009 (flags gate tooling, never
  content), ADR 0023 (every displayed string through a key), ADR 0061 (the
  date mode, the per-type setting this ADR generalises),
  `docs/integrate/04-host-seams.md` (the relation row).

## Context

Labre bases are hosted sources whose rows are documents (ADR 0035 §9f).
Users ask for Notion's Relation and Rollup columns: a cell that links rows
of another source (or of the same one), and a cell that computes over the
linked rows' values. The rows, their titles, the other sources and their
values are the host's: the library holds none of them, and a rollup over
rows the reader has not loaded cannot be computed in the editor.

## Decision

**Two persisted type ids, frozen forever: `relation` and `rollup`.** Both
are HOSTED-only, offered the way the hosted text column is: a source lists
`hostedRelationColumnConfig` / `hostedRollupColumnConfig` in
`getPropertyMetas` and answers them from `propertyMetaGet`. They are not in
`databaseBlockProperties`: the inline `affine:database` never offers them,
and an inline database that receives one (a paste) draws its unknown-type
fallback.

**Stored shapes** (every key optional, `undefined` default, nothing written
on load; a new column stores `data: {}`):

- relation column `data`: `{ sourceId?: string; limit?: 'one';
reverseOf?: { sourceId: string; propertyId: string } }`. `limit` absent is
  no limit. `reverseOf` marks a two-way MIRROR column.
- relation cell value: the host's existing shape
  `{ links: { docId: string; elementId?: string; blockId?: string }[] }`.
  The library adds and removes `{ docId }` entries and copies every other
  key, of the value and of each link, untouched.
- rollup column `data`: `{ relationPropertyId?: string;
targetPropertyId?: string; calculation?: string }`. `calculation` absent
  is `show-original`; its ids are `ROLLUP_CALCULATIONS`, append-only, never
  renamed; an id this build does not know reads as `show-original`.

**Derived values are never stored.** A rollup cell's value is computed by
the host and handed to the library as the cell's raw value (`RollupValue`:
a number with an optional `percent` or `days` format, a date in epoch ms,
or a list of texts with optional `docId`s). `HostedDataSourceBase`
answers `propertyReadonlyGet` with `true` for a rollup, and the cell
write itself (`CellBase.valueSet` / `jsonValueSet`) refuses a readonly
column, so no write path of a view (edit, paste, fill, clear, a group
move) reaches the host (amendment below). A mirror column's
values are derived by the host from the forward column; an edit of a
mirror cell reaches `cellValueChange` like any relation edit, and the host
turns it into writes of the forward cells. One reference side, one mirror.

**The seam.** `HostedDataSourceBase.relationHost?: RelationHost`, a
declared optional field read by duck typing (`relationHostOf`): the target
sources, the rows of a source (`undefined` while loading), a linked page's
title (`undefined`: no access), the columns of a source, `openRow`, and the
optional `addReverseProperty` that creates a mirror. Absent, a relation
cell shows its `docId`s as neutral chips and never opens a picker, a rollup
cell shows the host's value, both settings menus say "Not available here".

**Filters, groups and statistics come from the jsonValue type.** A
relation's jsonValue is its `docId[]`, typed `array<tag>` whose options are
the target rows (`id` = `docId`, `value` = title), so the multi-select
filters, group-by and count statistics apply unchanged. A rollup's type
follows its calculation: `string` for `show-original` / `show-unique`,
`date` for `earliest-date` / `latest-date`, `number` otherwise.

**One generic per-type settings hook.** `PropertyConfig.menu?({ property,
wording })` returns the type's own entries, drawn right after "Type" by
every property menu (`propertyMenuItems`, and the virtual table header's
copy), hidden while the data or the name cannot be written. Shared menu
code holds no relation or rollup branch. The date mode keeps its own entry:
migrating it is out of scope.

**The calculation list is pure.** `ROLLUP_CALCULATIONS`,
`rollupCalculationsFor(targetType)`, `RollupValue` and their readers live in
a module with no Lit and no editor import, so a host holds parity with its
own computation cheaply. Every type gets the counts, percents and
`show-*`; `number` adds sum to range; `date` and `created-time` add the
date ones; `checkbox` the checked ones; `rollup` gets none (a rollup never
rolls up a rollup).

## Consequences

- A document stored before this version never holds either type; one
  holding them opened by an older library draws the unknown-type fallback
  (ADR 0009): readable, never an error.
- The host owns the math and the mirror semantics; the Labre app keeps a
  parity test between its calculation list and `ROLLUP_CALCULATIONS` /
  `rollupCalculationsFor`.
- "Show on <target>" only creates a mirror; removing a two-way relation is
  deleting the mirror column through the host's usual delete.
- Out of scope, deliberately: a rollup at the workspace property level,
  Notion's "show as bar/ring", a rollup of a rollup, a relation in the
  inline (non-hosted) database.

## Amendment of 2026-12-12 — review before the first release

An independent review of the first implementation found write paths the
decision above did not hold. Each is fixed where the rule lives, not in the
two types:

- **Readonly is enforced at the write, not at the edit mode.** A rollup was
  only refused its edit mode; paste, drag-to-fill, Delete and the group
  moves wrote anyway. `CellBase.valueSet` / `jsonValueSet` and
  `Property.valueSetFromString` now read `readonly$` first, for every
  column type (a locked view included).
- **"No free text" is a property of the type** (`PropertyConfig.freeText:
false`), replacing the table's hard-coded select / multi-select list. A
  key typed on a selected relation cell once parsed as titles and wrote the
  links away; it now opens the picker searching for the key, and keys no
  picker took are dropped.
- **The group-by writes json, merged.** Adding a card to a group, moving
  it, or ungrouping wrote the group config's json (`string[]` of
  `docId`s) as the raw value. The group trait now writes through
  `jsonValueSet`, and `fromJson` (like `fromString`) receives the cell's
  `oldValue`: a relation keeps each existing link's object and its
  `limit: 'one'`.
- **A paste never overwrites what it cannot read.** With no host, no
  target, rows still `undefined`, or no token resolved, the relation's
  `fromString` hands `oldValue` back and `valueSetFromString` writes
  nothing (an unchanged value is never written, for every type). A token
  equal to a linked `docId` keeps that link, a no-access one included.
- **A mirror's target.** A mirror column may be written with `reverseOf`
  alone: every reader of the target (the cell, the tag options, the
  rollup's property list) reads `sourceId ?? reverseOf.sourceId`
  (`relationTargetOf`).
- **A link the rows do not list** (no access, gone) heads the picker,
  picked, so it can be unlinked from the keyboard.
- **The row-detail field menu** draws `PropertyConfig.menu` too.
- **Words.** The counts and percents reuse the statistics' keys
  (`com.labre.data-view.stats.*`, one word one key); the `days` fallback
  is plural-neutral (`Days: {{count}}`).
