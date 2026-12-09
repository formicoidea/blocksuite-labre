# ADR 0061 — A date on a mention, and a mode on dates

- Status: **accepted** (2026-12-09)
- Deciders: the product owner (2026-12-09): « stay with the member mention,
  but let it carry a date, set from its contextual menu, with a mode among
  none, expiry date, due date, start date; red when past; removable; the
  host's notification states the date. The database date property gets the
  same mode, as a setting of the property. »
- **Red zones touched**: the stored format, twice, both additions optional
  and approved by the product owner:
  1. the inline `mention` attribute gains `date?: number` and
     `dateMode?: string` (`AffineTextAttributes`, `packages/affine/shared`);
  2. the `affine:database` (and `affine:data-view`) date column's `data`
     gains `mode?: string`.
     No schema of a block flavour changes, no migration, no flag.
- Related: ADR 0035 (the database family and its split), ADR 0023 (every
  displayed string through a key), ADR 0009 (flags gate tooling, never
  content), `docs/integrate/04-host-seams.md` (the users row).

## Context

A member mention is one embed character carrying
`mention: { member, notification? }`. The host (the Labre app) inserts it
from its own `@` menu and notifies the member at insertion; the library never
inserts one and observes nothing. Architects use mentions in todos to assign
work ("@Ana by Friday"), and the date stayed prose the editor cannot read,
colour or tell the host about.

The database date property stores a timestamp per cell and nothing about
what the date means.

## Decision

**One vocabulary.** `DateMode = 'due' | 'expire' | 'start'`
(`DATE_MODES`, `packages/affine/shared/src/utils/date-mode.ts`). The values
are stored: append-only, never renamed. No mode is the ABSENCE of the key,
never a fourth value. `readDateMode` reads any other stored value as no mode,
so a mode a newer client appends still shows its date and still turns red.
The four labels are `com.labre.date-mode.*` chrome keys, worded once for both
callers. `affine/shared` is the lowest package both the mention inline and
the database engine already import: no new edge.

**One rule.** `isDatePast(date, mode, now)`: a date is past when its LOCAL
DAY is before today's. A due date today is not late. A start date is never
shown as past, its passing being the expected outcome; no mode, `'due'` and
`'expire'` are. This is an assumption of the library, stated here: the
product owner asked for "red when past" and did not single out the start
date. "Now" is read at render; a chip or a cell on screen across midnight
turns red at its next render (a `ponytail:` line names the upgrade).

**The mention.** The attribute becomes
`mention: { member, notification?, date?, dateMode? }`:

- `date` is the local midnight of the chosen day, in milliseconds;
  `dateMode` one of `DATE_MODES`. Both absent unless set; a fresh mention,
  and every mention written before this ADR, stores neither. A mode without
  a date is never written.
- The chip shows `@Name · <day>` (`Intl.DateTimeFormat` in the host's
  locale, `dateStyle: 'medium'`), turns Error Red (`--affine-error-color`,
  DESIGN.md) when past, and names the mode and "Past" in its `title`.
- Clicking the chip on a writable document opens a popover built from the
  library's context menu: the `DatePicker`, the four modes, and
  "Remove date". Each pick writes at once, through the inline editor's
  `formatText` on the one embed character, after `store.captureSync()`: one
  pick, one undo step; nothing is written when nothing changes, nor on a
  readonly store. A mode picked before any day dates the mention today.
  Remove date drops both keys, leaving the attribute exactly as it was.
  On a readonly document the chip shows its date and colour and opens
  nothing.
- Plain text, Markdown and HTML write `@Name (YYYY-MM-DD)`: ISO, the local
  day, no wording; the mode is not written.

**The host's notification** rides the existing users seam rather than a new
one: `UserService.onMentionDateChange?(change)`, optional. The popover calls
it once per local write, after the write, with
`{ docId, blockId, member, notification?, date?, dateMode?, previous }` —
ids and the date only, no prose, no URL. Nothing observes the document, so a
load, a remote edit, a paste or an undo never calls it. Absent, nothing is
notified, and the date is still stored, shown and coloured.

**The database date property.** Its `data` gains `mode?` (absent for none),
set from a "Date mode" sub-menu right after "Type" in the property menu
(`dateModeConfig`, `core/common/property-menu.ts`): every opener of that
menu offers it (the table headers, the properties list, mobile), on a date
property whose data can be written and whose source is not locked. The
setting belongs to the property, so every view reads it. A cell paints red
by the same `isDatePast`. Both live in `@labre/affine-database-engine`,
published in core, where the property menus already live; the colour is
read from stored data and depends on no flag (ADR 0009).
`Property.dataUpdate` now REMOVES a key its updater sets to `undefined`
instead of storing an `undefined` value, so "None" gives back the `{}` the
column had.

## Consequences

- Every existing document stays byte-identical: nothing is written on load,
  on render, on opening a menu or on reading a cell. A client before this
  ADR ignores `date` and `dateMode` (its zod schema strips them on its own
  rewrite of that character, the same as any unknown key) and the column's
  `mode` (its schema never reads it).
- The mention inline package now imports `@labre/affine-components` (the
  context menu and the date picker), a dependency the other inlines already
  have; both are in core.
- A host that wants the notification implements one optional method on the
  `UserService` it already registers; the seams table's users row says so.
- New keys: `com.labre.date-mode.{none,due,expire,start,menu,date,past}`
  and `com.labre.mention.date-remove`; the host's catalogue translates them.
- Not done: no reminder, no filter or sort by mode, no mode on the
  `created-time` property, no reading of a date typed in prose.
