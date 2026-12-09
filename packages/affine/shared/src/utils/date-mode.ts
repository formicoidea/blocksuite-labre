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
 * shows and still turns red when past.
 */
export function readDateMode(value: unknown): DateMode | undefined {
  return (DATE_MODES as readonly unknown[]).includes(value)
    ? (value as DateMode)
    : undefined;
}

/** Local midnight of the day `time` falls on. */
export function startOfLocalDay(time: number): number {
  const day = new Date(time);
  day.setHours(0, 0, 0, 0);
  return day.getTime();
}

/**
 * Whether a date shows as past (red). Compared by local DAY: a due date
 * today is not late yet. A start date passing is the expected outcome, so a
 * `'start'` date is never shown as past; no mode, `'due'` and `'expire'` are.
 * `now` is a parameter so the rule stays pure (the callers pass
 * `Date.now()`).
 */
export function isDatePast(
  date: number,
  mode: DateMode | undefined,
  now: number
): boolean {
  if (mode === 'start' || !Number.isFinite(date)) return false;
  return startOfLocalDay(date) < startOfLocalDay(now);
}

/**
 * The local day of `time` as `YYYY-MM-DD`: how a dated mention reads in plain
 * text, Markdown and HTML (ADR 0061), a format with no wording to translate.
 */
export function isoLocalDay(time: number): string {
  const day = new Date(time);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}
