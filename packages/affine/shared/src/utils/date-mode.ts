/**
 * What a stored date means (ADR 0061): the one vocabulary the @-mention's date
 * (`mention.dateMode`) and the database date property's setting
 * (`data.mode`) share, so a "due date" reads and turns red the same way in a
 * paragraph and in a table.
 *
 * The values are STORED: append-only, never renamed. No mode is the absence
 * of the key, never a fourth value, so a document that never chose one stays
 * byte-identical.
 */
export const DATE_MODES = ['due', 'expire', 'start'] as const;

export type DateMode = (typeof DATE_MODES)[number];

/**
 * The stored value as a mode this client knows, `undefined` otherwise: a
 * mode appended by a newer client reads as no mode here, so its date still
 * shows, coloured as no mode is (a mention red when past, a database cell
 * never).
 */
export function readDateMode(value: unknown): DateMode | undefined {
  return (DATE_MODES as readonly unknown[]).includes(value)
    ? (value as DateMode)
    : undefined;
}

/**
 * Where a stored date's calendar day is read. A database date cell stores a
 * local instant and is read on the viewer's clock (`'local'`); a mention
 * stores a calendar day as UTC midnight and is read in `'utc'`, so every
 * collaborator sees the same day (ADR 0061).
 */
export type DateZone = 'local' | 'utc';

/**
 * The calendar day `time` falls on, read in `zone`, as the UTC midnight of
 * that day: comparable across zones, and the very value a mention stores.
 * `calendarDay(picked.getTime(), 'local')` turns the day a viewer picked on
 * their own calendar into a mention's stored day.
 */
export function calendarDay(time: number, zone: DateZone): number {
  const day = new Date(time);
  return zone === 'utc'
    ? Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate())
    : Date.UTC(day.getFullYear(), day.getMonth(), day.getDate());
}

/**
 * The local midnight of a stored UTC day: the value a date picker, which
 * works on the viewer's calendar, shows that day as.
 */
export function localDateOfDay(day: number): number {
  const utc = new Date(day);
  return new Date(
    utc.getUTCFullYear(),
    utc.getUTCMonth(),
    utc.getUTCDate()
  ).getTime();
}

/**
 * A stored UTC day as `YYYY-MM-DD`: how a dated mention reads in plain text,
 * Markdown and HTML, and the day its notification names (ADR 0061). ISO, so
 * there is no wording to translate.
 */
export function isoDay(day: number): string {
  return new Date(day).toISOString().slice(0, 10);
}

/**
 * The calendar day (`YYYY-MM-DD`) of a database date that carries no time,
 * `undefined` when it carries one. A cell holds an instant and no zone, so a
 * date without time reaches the viewer as the first instant of its day on
 * their clock: that is what tells it apart, 1 a.m. included on the days a
 * clock change skips midnight (ADR 0061, amendment of 2026-12-22).
 */
export function timelessDay(time: number): string | undefined {
  const day = calendarDay(time, 'local');
  return localDateOfDay(day) === time ? isoDay(day) : undefined;
}

/**
 * Whether a date shows as past (red): its calendar day, read in `zone`, is
 * before the viewer's LOCAL today. A due date today is not late yet. A start
 * date passing is the expected outcome, so a `'start'` date is never shown as
 * past; no mode, `'due'` and `'expire'` are. `now` is a parameter so the
 * rule stays pure (the callers pass `Date.now()`).
 */
export function isDatePast(
  date: number,
  mode: DateMode | undefined,
  now: number,
  zone: DateZone = 'local'
): boolean {
  if (mode === 'start' || !Number.isFinite(date)) return false;
  return calendarDay(date, zone) < calendarDay(now, 'local');
}
