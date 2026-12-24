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
so a mode a newer client appends still shows its date, coloured as no mode
is (below). A mention date outside what a `Date` holds (±8.64e15 ms, a
hostile shared document) reads as no date (`readMentionDate`): formatting it
would throw in the chip and in every export.
The four labels are `com.labre.date-mode.*` chrome keys, worded once for both
callers. `affine/shared` is the lowest package both the mention inline and
the database engine already import: no new edge.

**One rule.** `isDatePast(date, mode, now, zone)`: a date is past when its
calendar day is before the viewer's LOCAL today. A due date today is not
late. The date's own day is read in `zone`: `'local'` for a database cell,
`'utc'` for a mention (below). A start date is never
shown as past, its passing being the expected outcome. On a mention, no
mode, `'due'` and `'expire'` are. In a database cell only `'due'` and
`'expire'` are: no mode is never red there, so every date column stored
before the setting existed looks unchanged (`isDatePast` is called only
for a mode). This is an assumption of the library, stated here: the
product owner asked for "red when past" and did not single out the start
date. "Now" is read at render; a chip or a cell on screen across midnight
turns red at its next render (a `ponytail:` line names the upgrade).

**The mention.** The attribute becomes
`mention: { member, notification?, date?, dateMode? }`:

- `date` is a CALENDAR DAY, stored as the timestamp of its UTC midnight
  (`Date.UTC(y, m, d)` of the day the viewer clicked on their own calendar,
  `calendarDay(picked, 'local')`), and read, formatted, exported and
  compared in UTC. Why: a mention's date is a day agreed between people, not
  an instant. Stored as a local midnight, the 25th picked in Paris (UTC+1)
  is 24 December 23:00 UTC and reads as the 24th in New York; the same day
  must read the same for every collaborator. Only "is it past" involves the
  viewer's clock: the UTC day is compared with their LOCAL today.
  (Product owner's decision, relayed by the coordinator on review.)
- `dateMode` is one of `DATE_MODES`. Both keys are absent unless set; a
  fresh mention, and every mention written before this ADR, stores neither.
  A mode without a date is never written.
- The chip shows `@Name · <day>` (`Intl.DateTimeFormat` in the host's
  locale, `dateStyle: 'medium'`, `timeZone: 'UTC'`), turns Error Red
  (`--affine-error-color`, DESIGN.md) when past, and names the mode and
  "Past" in its `title`.
- Clicking the chip on a writable document opens a popover built from the
  library's context menu: the `DatePicker`, the four modes, and
  "Remove date". Each pick writes at once, through the inline editor's
  `formatText` on the one embed character, after `store.captureSync()`: one
  pick, one undo step; nothing is written when nothing changes, nor on a
  readonly store. A mode picked before any day dates the mention today (the
  viewer's calendar). Remove date drops both keys, leaving the attribute
  exactly as it was.
- The popover reads the mention from the editor's TEXT, never from the
  chip's last render (refreshed a tick after a write, which once made a
  mode picked right after a day lose that day). Before every read and
  write it re-locates the mention (`locateMention`): the char at the chip's
  index when it still holds a mention of the same member, otherwise the
  one mention of that member in the text (a peer typed before it),
  otherwise nothing; then nothing is written and the popover closes. The
  popover also closes when its chip leaves the DOM.
  On a readonly document the chip shows its date and colour and opens
  nothing.
- Plain text, Markdown and HTML write `@Name (YYYY-MM-DD)`: ISO, the stored
  UTC day, no wording; the mode is not written.

**The host's notification** rides the existing users seam rather than a new
one: `UserService.onMentionDateChange?(change)`, optional. The popover calls
it once per local write, after the write, with
`{ docId, blockId, member, notification?, date?, day?, dateMode?, previous }`
— ids and the date only, no prose, no URL. `day` is `date` as `YYYY-MM-DD`,
present with it: the host names that day in its notification, with no time
zone to get wrong. Nothing observes the document, so a
load, a remote edit, a paste or an undo never calls it. Absent, nothing is
notified, and the date is still stored, shown and coloured.

**The database date property.** Its `data` gains `mode?` (absent for none),
set from a "Date mode" sub-menu right after "Type" in the property menu
(`dateModeConfig`, `core/common/property-menu.ts`): every opener of that
menu offers it (the table headers, the properties list, mobile), on a date
property whose data can be written and whose source is not locked. The
setting belongs to the property, so every view reads it. A cell of a due or
an expiry date paints red by the same `isDatePast`, reading the cell's stored instant on the viewer's
local clock as it always has: how a date cell stores is unchanged. Both live in `@labre/affine-database-engine`,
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

## Amendment, 2026-12-22 · A date without time is a calendar day

The product owner confirmed the rule: a date without time is the same
calendar day for every reader, whatever their time zone, and accepted this
amendment on 2026-12-23. No stored value is rewritten and the format is
unchanged.

A cell still holds an instant and no zone. A host that knows the day hands it
over as the reader's midnight, and the table, the grouping, the colour and the
formulas read it on the reader's clock, so they already agreed. Two readers
did not:

- **The chart** cuts its periods in the zone it recorded. An instant that is
  the first of a day on the reader's clock (`timelessDay`) is now that day in
  the chart's zone. `ChartRows.cell` also takes a day as `YYYY-MM-DD`, which a
  headless caller should prefer: it has no reader's clock to guess from. Only
  the chart takes it; `evalFilter` still wants the instant.
- **A stored condition** ("before", "after") keeps its author's midnight. Its
  label, its calendar and its comparison with a date without time now read the
  day the author picked (`conditionDay`), for authors from UTC-10:45 to UTC+13,
  except between two zones 24 hours apart (UTC+13 and UTC-11, UTC-10 and
  UTC+14), where one instant is both midnights. Outside, it is right only for
  a reader in the author's zone. A date with a
  time is still compared to the stored instant, so away from the author it may
  fall on the other side of the day the label shows.

The picker offers every day at its own midnight, also after a clock change
that skips one.

What the format does not allow, left as it was:

- An instant with a time that falls exactly on the reader's midnight reads as
  a date without time, in a chart and in a condition.
- A day picked in a table stored in the document is its author's midnight and
  says nothing of their zone: a reader elsewhere may see the neighbouring
  day. Only a stored calendar day, a new format, would settle it. "Today" in
  the picker stores the current time.
- A condition written by a host on a round quarter of an hour is read as its
  author's midnight, so noon may name the next day: a host writes a midnight.
- A date with a time falls in the group of the day it has on the reader's
  clock, so a hidden day may not hold it elsewhere. A server that publishes a
  view runs on the clock of its author.

The order and the hiding of date groups are stored under the author's midnight.
Since 2026-12-24 a view and a server (`groupRows`) read them by the rule of
the conditions, within the same limits, and a view that writes them stores the
reader's midnight.
