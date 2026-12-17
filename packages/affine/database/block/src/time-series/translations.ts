import { SAVE_LABEL } from '@labre/affine-components/translations';
import {
  ACTION_CANCEL,
  type ChromeWording,
} from '@labre/affine-shared/services';

/* ── Time series (labre PRD lot J, plan « Dashboard V3 » P2) ──────────── */

type Unit =
  | 'millisecond'
  | 'second'
  | 'minute'
  | 'hour'
  | 'day'
  | 'week'
  | 'month'
  | 'year';

/** Spelled out: « m » could be a minute or a month. The host pluralises on `count`. */
export const DATABASE_SERIES_UNITS: Record<Unit, ChromeWording> = {
  millisecond: [
    'com.labre.database.series.unit.millisecond',
    '{{count}} millisecond(s)',
  ],
  second: ['com.labre.database.series.unit.second', '{{count}} second(s)'],
  minute: ['com.labre.database.series.unit.minute', '{{count}} minute(s)'],
  hour: ['com.labre.database.series.unit.hour', '{{count}} hour(s)'],
  day: ['com.labre.database.series.unit.day', '{{count}} day(s)'],
  week: ['com.labre.database.series.unit.week', '{{count}} week(s)'],
  month: ['com.labre.database.series.unit.month', '{{count}} month(s)'],
  year: ['com.labre.database.series.unit.year', '{{count}} year(s)'],
};

export const DATABASE_SERIES_UNTITLED_PERIOD: ChromeWording = [
  'com.labre.database.series.no-period',
  'No reading yet',
];

/* The navigation bar */
export const DATABASE_SERIES_BAR: ChromeWording = [
  'com.labre.database.series.bar',
  'Readings',
];
export const DATABASE_SERIES_PREVIOUS: ChromeWording = [
  'com.labre.database.series.previous',
  'Previous reading',
];
export const DATABASE_SERIES_NEXT: ChromeWording = [
  'com.labre.database.series.next',
  'Next reading',
];
export const DATABASE_SERIES_LATEST: ChromeWording = [
  'com.labre.database.series.latest',
  'Latest',
];
export const DATABASE_SERIES_PICK: ChromeWording = [
  'com.labre.database.series.pick',
  'Choose a reading',
];
export const DATABASE_SERIES_COMPARE_WITH: ChromeWording = [
  'com.labre.database.series.compare-with',
  'Compare with',
];
export const DATABASE_SERIES_COMPARE_STOP: ChromeWording = [
  'com.labre.database.series.compare-stop',
  'Stop comparing',
];
export const DATABASE_SERIES_PAST_READ_ONLY: ChromeWording = [
  'com.labre.database.series.past-read-only',
  'Older reading, read only',
];
export const DATABASE_SERIES_REFUSED: ChromeWording = [
  'com.labre.database.series.refused',
  'You are not allowed to do this.',
];
export const DATABASE_SERIES_CONFLICT: ChromeWording = [
  'com.labre.database.series.conflict',
  'This source changed meanwhile. Try again.',
];
export const DATABASE_SERIES_FAILED: ChromeWording = [
  'com.labre.database.series.failed',
  'This could not be done. Nothing was changed.',
];

/* « New reading », the panel anchored to its button */
export const DATABASE_SERIES_NEW: ChromeWording = [
  'com.labre.database.series.new',
  'New reading',
];
export const DATABASE_SERIES_NEW_DATE: ChromeWording = [
  'com.labre.database.series.new.date',
  'Date',
];
export const DATABASE_SERIES_NEW_POSITION: ChromeWording = [
  'com.labre.database.series.new.position',
  'Position',
];
export const DATABASE_SERIES_NEW_UNIT: ChromeWording = [
  'com.labre.database.series.new.unit',
  'In {{unit}}',
];
export const DATABASE_SERIES_NEW_STEP: ChromeWording = [
  'com.labre.database.series.new.step',
  'Proposed {{step}} after the previous reading.',
];
export const DATABASE_SERIES_NEW_EXCEPTION: ChromeWording = [
  'com.labre.database.series.new.exception',
  'Only this time: the default step stays {{step}}.',
];
export const DATABASE_SERIES_NEW_INVALID: ChromeWording = [
  'com.labre.database.series.new.invalid',
  'Enter a valid date or position.',
];
export const DATABASE_SERIES_NEW_LABEL: ChromeWording = [
  'com.labre.database.series.new.label',
  'Label (optional)',
];
export const DATABASE_SERIES_NEW_KEPT: ChromeWording = [
  'com.labre.database.series.new.kept',
  '{{count}} row(s) keep {{properties}}.',
];
export const DATABASE_SERIES_NEW_KEPT_ROWS: ChromeWording = [
  'com.labre.database.series.new.kept-rows',
  '{{count}} row(s) are kept.',
];
export const DATABASE_SERIES_NEW_TO_ENTER: ChromeWording = [
  'com.labre.database.series.new.to-enter',
  'To enter',
];
export const DATABASE_SERIES_NEW_INTACT: ChromeWording = [
  'com.labre.database.series.new.intact',
  'The reading of {{period}} stays as it is.',
];
export const DATABASE_SERIES_NEW_SCOPE: ChromeWording = [
  'com.labre.database.series.new.scope',
  'For the whole source, whatever this view filters.',
];
export const DATABASE_SERIES_NEW_EXISTS: ChromeWording = [
  'com.labre.database.series.new.exists',
  'A reading already exists on {{period}}.',
];
export const DATABASE_SERIES_NEW_OPEN: ChromeWording = [
  'com.labre.database.series.new.open',
  'Open it',
];
export const DATABASE_SERIES_CANCEL = ACTION_CANCEL;
export const DATABASE_SERIES_NEW_CREATE: ChromeWording = [
  'com.labre.database.series.new.create',
  'Create and enter',
];

/* Configuration, from the view settings */
export const DATABASE_SERIES_SETTINGS: ChromeWording = [
  'com.labre.database.series.settings',
  'Track over time',
];
export const DATABASE_SERIES_SETTINGS_ON: ChromeWording = [
  'com.labre.database.series.settings.on',
  'On',
];
export const DATABASE_SERIES_SETTINGS_OFF: ChromeWording = [
  'com.labre.database.series.settings.off',
  'Off',
];
export const DATABASE_SERIES_SETTINGS_PROPERTIES: ChromeWording = [
  'com.labre.database.series.settings.properties',
  'Variable over time',
];
export const DATABASE_SERIES_SETTINGS_PROPERTIES_HINT: ChromeWording = [
  'com.labre.database.series.settings.properties-hint',
  'The other properties stay common to every reading.',
];
export const DATABASE_SERIES_SETTINGS_AXIS: ChromeWording = [
  'com.labre.database.series.settings.axis',
  'Time',
];
export const DATABASE_SERIES_SETTINGS_CLOCK: ChromeWording = [
  'com.labre.database.series.settings.clock',
  'Date and time ({{zone}})',
];
export const DATABASE_SERIES_SETTINGS_RELATIVE: ChromeWording = [
  'com.labre.database.series.settings.relative',
  'Relative, from zero',
];
export const DATABASE_SERIES_SETTINGS_STEP: ChromeWording = [
  'com.labre.database.series.settings.step',
  'Default step',
];
export const DATABASE_SERIES_SETTINGS_FIRST: ChromeWording = [
  'com.labre.database.series.settings.first',
  'The current values belong to',
];
export const DATABASE_SERIES_SETTINGS_FIRST_HINT: ChromeWording = [
  'com.labre.database.series.settings.first-hint',
  'They become the first reading. No past value is invented.',
];
export const DATABASE_SERIES_SETTINGS_NONE: ChromeWording = [
  'com.labre.database.series.settings.none',
  'Choose at least one property.',
];
export const DATABASE_SERIES_SETTINGS_START: ChromeWording = [
  'com.labre.database.series.settings.start',
  'Start tracking',
];
export const DATABASE_SERIES_SETTINGS_SAVE = SAVE_LABEL;

/* A configured series: one action per sub-panel, nothing saved partially */
export const DATABASE_SERIES_SETTINGS_PAUSED: ChromeWording = [
  'com.labre.database.series.settings.paused',
  'Paused',
];
export const DATABASE_SERIES_MANAGE_BACK: ChromeWording = [
  'com.labre.database.series.manage.back',
  'Back to tracking settings',
];
export const DATABASE_SERIES_MANAGE_SCOPE: ChromeWording = [
  'com.labre.database.series.manage.scope',
  'Whole source: {{count}} readable row(s)',
];
export const DATABASE_SERIES_MANAGE_TRACK: ChromeWording = [
  'com.labre.database.series.manage.track',
  'Track a property',
];
export const DATABASE_SERIES_MANAGE_TRACK_HINT: ChromeWording = [
  'com.labre.database.series.manage.track-hint',
  'Current values will apply to this reading only.',
];
export const DATABASE_SERIES_MANAGE_PAUSE: ChromeWording = [
  'com.labre.database.series.manage.pause',
  'Pause tracking',
];
export const DATABASE_SERIES_MANAGE_KEPT: ChromeWording = [
  'com.labre.database.series.manage.kept',
  'History kept: {{count}} reading(s)',
];
export const DATABASE_SERIES_MANAGE_COMMON: ChromeWording = [
  'com.labre.database.series.manage.common',
  'Common again',
];
export const DATABASE_SERIES_MANAGE_RESUME: ChromeWording = [
  'com.labre.database.series.manage.resume',
  'Resume tracking',
];

/* The comparison */
export const DATABASE_SERIES_COMPARE_ROW: ChromeWording = [
  'com.labre.database.series.compare.row',
  'Row',
];
export const DATABASE_SERIES_COMPARE_CHANGE: ChromeWording = [
  'com.labre.database.series.compare.change',
  'Change',
];
export const DATABASE_SERIES_COMPARE_NO_MEASURE: ChromeWording = [
  'com.labre.database.series.compare.no-measure',
  'No measure',
];
export const DATABASE_SERIES_COMPARE_COMPLETE: ChromeWording = [
  'com.labre.database.series.compare.complete',
  '{{count}} measured of {{expected}} readable row(s)',
];

export const DATABASE_SERIES_WORDINGS: readonly ChromeWording[] = [
  ...Object.values(DATABASE_SERIES_UNITS),
  DATABASE_SERIES_UNTITLED_PERIOD,
  DATABASE_SERIES_BAR,
  DATABASE_SERIES_PREVIOUS,
  DATABASE_SERIES_NEXT,
  DATABASE_SERIES_LATEST,
  DATABASE_SERIES_PICK,
  DATABASE_SERIES_COMPARE_WITH,
  DATABASE_SERIES_COMPARE_STOP,
  DATABASE_SERIES_PAST_READ_ONLY,
  DATABASE_SERIES_REFUSED,
  DATABASE_SERIES_CONFLICT,
  DATABASE_SERIES_FAILED,
  DATABASE_SERIES_NEW,
  DATABASE_SERIES_NEW_DATE,
  DATABASE_SERIES_NEW_POSITION,
  DATABASE_SERIES_NEW_UNIT,
  DATABASE_SERIES_NEW_STEP,
  DATABASE_SERIES_NEW_EXCEPTION,
  DATABASE_SERIES_NEW_INVALID,
  DATABASE_SERIES_NEW_LABEL,
  DATABASE_SERIES_NEW_KEPT,
  DATABASE_SERIES_NEW_KEPT_ROWS,
  DATABASE_SERIES_NEW_TO_ENTER,
  DATABASE_SERIES_NEW_INTACT,
  DATABASE_SERIES_NEW_SCOPE,
  DATABASE_SERIES_NEW_EXISTS,
  DATABASE_SERIES_NEW_OPEN,
  DATABASE_SERIES_NEW_CREATE,
  DATABASE_SERIES_SETTINGS,
  DATABASE_SERIES_SETTINGS_ON,
  DATABASE_SERIES_SETTINGS_OFF,
  DATABASE_SERIES_SETTINGS_PROPERTIES,
  DATABASE_SERIES_SETTINGS_PROPERTIES_HINT,
  DATABASE_SERIES_SETTINGS_AXIS,
  DATABASE_SERIES_SETTINGS_CLOCK,
  DATABASE_SERIES_SETTINGS_RELATIVE,
  DATABASE_SERIES_SETTINGS_STEP,
  DATABASE_SERIES_SETTINGS_FIRST,
  DATABASE_SERIES_SETTINGS_FIRST_HINT,
  DATABASE_SERIES_SETTINGS_NONE,
  DATABASE_SERIES_SETTINGS_START,
  DATABASE_SERIES_SETTINGS_PAUSED,
  DATABASE_SERIES_MANAGE_BACK,
  DATABASE_SERIES_MANAGE_SCOPE,
  DATABASE_SERIES_MANAGE_TRACK,
  DATABASE_SERIES_MANAGE_TRACK_HINT,
  DATABASE_SERIES_MANAGE_PAUSE,
  DATABASE_SERIES_MANAGE_KEPT,
  DATABASE_SERIES_MANAGE_COMMON,
  DATABASE_SERIES_MANAGE_RESUME,
  DATABASE_SERIES_COMPARE_ROW,
  DATABASE_SERIES_COMPARE_CHANGE,
  DATABASE_SERIES_COMPARE_NO_MEASURE,
  DATABASE_SERIES_COMPARE_COMPLETE,
];
