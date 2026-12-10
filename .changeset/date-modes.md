---
'@labre/affine-shared': minor
'@labre/affine-inline-mention': minor
'@labre/affine-database-engine': minor
---

A member mention can carry a date (ADR 0061). Clicking the chip opens a popover with a date picker, a mode (None, Due date, Expiry date, Start date) and "Remove date"; the chip then reads `@Name · <day>` and turns red once the day is past, except for a start date. The date is stored on the mention as two optional keys, `date` (the calendar day as its UTC midnight, so every collaborator reads the same day) and `dateMode` (`'due' | 'expire' | 'start'`, absent for none); a mention without a date stores exactly what it stored before. A copied or exported dated mention writes `@Name (YYYY-MM-DD)`.

A host learns about a date set, changed or removed from the popover through the new optional `UserService.onMentionDateChange?(change)`, called once per local gesture with `{ docId, blockId, member, notification?, date?, day?, dateMode?, previous }` (`day` is the ISO `YYYY-MM-DD` to name in the notification); never on load, a remote edit, a paste or an undo. Without it nothing is notified.

The database date property gains a "Date mode" setting in its property menu (None, Due date, Expiry date, Start date), stored as an optional `mode` in the property's data; a cell turns red once its day is past only for a due or an expiry date, so a date column with no mode looks as it did. `Property.dataUpdate` now removes a key the updater sets to `undefined` instead of storing it.

`@labre/affine-shared` exports `DATE_MODES`, `DateMode`, `readDateMode`, `isDatePast`, `calendarDay`, `localDateOfDay`, `isoDay`, `DateZone` and the `MentionDate` / `MentionDateChange` types; `@labre/affine-inline-mention` exports `locateMention`, `readMentionDate`, `mentionWithDate`, `writeMentionDate` (returns `{ mention }`, or `null` when it cannot write), `popMentionDateMenu` and `mentionAttributeSchema`. New keys: `com.labre.date-mode.{none,due,expire,start,menu,date,past}`, `com.labre.mention.date-remove`.
