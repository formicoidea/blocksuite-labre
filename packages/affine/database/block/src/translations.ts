import type { ChromeWording } from '@labre/affine-shared/services';

import {
  DATA_VIEW_STATS_AVERAGE,
  DATA_VIEW_STATS_CALCULATE,
  DATA_VIEW_STATS_CHECKED,
  DATA_VIEW_STATS_MAX,
  DATA_VIEW_STATS_MEDIAN,
  DATA_VIEW_STATS_MIN,
  DATA_VIEW_STATS_RANGE,
  DATA_VIEW_STATS_SUM,
  DATA_VIEW_STATS_UNCHECKED,
} from '@labre/affine-database-engine/translations';

import type { RollupCalculation } from './properties/rollup/calculations.js';

/* ── A hosted source (ADR 0035 §7, issue B1) ───────────────────────────── */

/** Drawn in place of a view whose `sourceId` the host cannot resolve. */
export const DATABASE_SOURCE_MISSING: ChromeWording = [
  'com.labre.database.source-missing',
  'Source not found',
];

export const DATABASE_SOURCE_MISSING_HINT: ChromeWording = [
  'com.labre.database.source-missing.hint',
  'The source this view reads was deleted or cannot be reached. Pick another view.',
];

/**
 * Drawn in place of a view whose source belongs to a database the reader
 * may not read (the resolver answers `{ unavailable: 'unshared' }`, ADR 0035
 * amendment of 2026-10-30): never an error, never "Connect a source".
 */
export const DATABASE_SOURCE_UNSHARED: ChromeWording = [
  'com.labre.database.source-unshared',
  'Database not shared',
];

export const DATABASE_SOURCE_UNSHARED_HINT: ChromeWording = [
  'com.labre.database.source-unshared.hint',
  'This view reads a source of a database that is not shared with you.',
];

/**
 * Drawn in place of a view whose source is in the trash (the resolver
 * answers `{ unavailable: 'trashed' }`, ADR 0035 amendment of 2026-10-30):
 * restorable, so never "Connect a source".
 */
export const DATABASE_SOURCE_TRASHED: ChromeWording = [
  'com.labre.database.source-trashed',
  'Source in the trash',
];

export const DATABASE_SOURCE_TRASHED_HINT: ChromeWording = [
  'com.labre.database.source-trashed.hint',
  'This view reads a source that is in the trash. Restore it to see its rows.',
];

/**
 * Drawn in place of a view whose source the host has not opened to the page
 * the reader reads, its database being shared (the resolver answers
 * `{ unavailable: 'not-open' }`, issue #693, ADR 0035 amendment of
 * 2026-11-20): the gesture that opens it is the host's, so no button. The
 * fallback names no role (the library holds no rights model): who may open
 * it is a line of the host's catalogue. The hint states the fact and asks
 * nothing of the reader (issue #704): the one who sees this state, a guest
 * in Labre, cannot open the source.
 */
export const DATABASE_SOURCE_NOT_OPEN: ChromeWording = [
  'com.labre.database.source-not-open',
  'Source not open',
];

export const DATABASE_SOURCE_NOT_OPEN_HINT: ChromeWording = [
  'com.labre.database.source-not-open.hint',
  'This view reads a source that is not open to this page.',
];

/**
 * Drawn in place of a database that waits for its source, when the host
 * requires one (`requireSource`, ADR 0035 amendment of 2026-10-29).
 */
export const DATABASE_SOURCE_REQUIRED: ChromeWording = [
  'com.labre.database.source-required',
  'No source connected',
];

export const DATABASE_SOURCE_REQUIRED_HINT: ChromeWording = [
  'com.labre.database.source-required.hint',
  'Connect a source to show its rows here.',
];

/** Over native rows shown read-only, under the same host. */
export const DATABASE_SOURCE_REQUIRED_READ_ONLY: ChromeWording = [
  'com.labre.database.source-required.read-only',
  'This table has no source: its rows are read-only.',
];

/**
 * The creation popover's title (`@labre/affine-database-editor`) and the
 * button of a database waiting for its source: one chrome word, one key,
 * declared in core, the lowest reader.
 */
export const DATABASE_CREATION_TITLE: ChromeWording = [
  'com.labre.database.creation.title',
  'Connect a source',
];

/* ── Turning a table into a source (ADR 0035, amendment of 2026-10-29) ── */

/** Over native rows shown read-only: moves them into a new host database. */
export const DATABASE_MOVE_INTO_SOURCE: ChromeWording = [
  'com.labre.database.turn-into.move',
  'Move into a database',
];

export const DATABASE_TURN_INTO_FAILED: ChromeWording = [
  'com.labre.database.turn-into.failed',
  'The table could not be created. Nothing was changed.',
];

export const DATABASE_TURN_INTO_NESTED: ChromeWording = [
  'com.labre.database.turn-into.nested',
  'Rows with nested blocks cannot be moved here. Nothing was changed.',
];

/* ── Cell hydration (ADR 0035 §9e, issue B2) ───────────────────────────── */

/** After 3 s of loading (`VALUES_SLOW_AFTER_MS`). */
export const DATABASE_VALUES_LOADING: ChromeWording = [
  'com.labre.database.values.loading',
  'Values are still loading…',
];

export const DATABASE_VALUES_ERROR: ChromeWording = [
  'com.labre.database.values.error',
  'Values could not be loaded. Nothing was changed.',
];

// Retry is the resource status's own word (`RESOURCE_STATUS_RETRY`,
// `@labre/affine-components/translations`): one chrome word, one key.

/* ── The host menu beside "New" (ADR 0035, amendment of 2026-10-14) ──── */

/** The chevron beside "New", as its label and tooltip. */
export const DATABASE_NEW_RECORD_MORE: ChromeWording = [
  'com.labre.database.new-record.more',
  'Templates and options',
];

/* ── Database chrome keyed at the recette of 1.1 (#572) ── */

export const DATABASE_TYPE_CREATED_TIME: ChromeWording = [
  'com.labre.database.property-type.created-time',
  'Created Time',
];

export const DATABASE_TYPE_LINK: ChromeWording = [
  'com.labre.database.property-type.link',
  'Link',
];

export const DATABASE_TYPE_TEXT: ChromeWording = [
  'com.labre.database.property-type.text',
  'Text',
];

export const DATABASE_TYPE_TITLE: ChromeWording = [
  'com.labre.database.property-type.title',
  'Title',
];

export const DATABASE_SLASH_TABLE_DESCRIPTION: ChromeWording = [
  'com.labre.database.slash.table.description',
  'Display items in a table format.',
];

export const DATABASE_SLASH_KANBAN_DESCRIPTION: ChromeWording = [
  'com.labre.database.slash.kanban.description',
  'Visualize data in a dashboard.',
];

export const DATABASE_TITLE_LABEL: ChromeWording = [
  'com.labre.database.title.label',
  'Database title',
];

export const DATABASE_DELETE: ChromeWording = [
  'com.labre.database.delete',
  'Delete Database',
];

export const DATABASE_DRAG_PREVIEW: ChromeWording = [
  'com.labre.database.drag-preview',
  'Database Block',
];

export const DATABASE_DETAIL_EMPTY_HINT: ChromeWording = [
  'com.labre.database.detail.empty-hint',
  'Click to create a linked doc in center peek.',
];

/* ── The data-view block's slash entry ── */

export const DATABASE_SLASH_TODO: ChromeWording = [
  'com.labre.database.slash.todo',
  'Todo',
];

/* ── Relation and rollup columns of a hosted source (ADR 0062) ── */

export const DATABASE_TYPE_RELATION: ChromeWording = [
  'com.labre.database.property-type.relation',
  'Relation',
];

export const DATABASE_TYPE_ROLLUP: ChromeWording = [
  'com.labre.database.property-type.rollup',
  'Rollup',
];

/** A linked page the reader cannot read, or whose title the host does not know. */
export const DATABASE_RELATION_NO_ACCESS: ChromeWording = [
  'com.labre.database.relation.no-access',
  'No access',
];

export const DATABASE_RELATION_SEARCH: ChromeWording = [
  'com.labre.database.relation.search',
  'Search for a page…',
];

export const DATABASE_RELATION_LOADING: ChromeWording = [
  'com.labre.database.relation.loading',
  'Loading pages…',
];

export const DATABASE_RELATION_NO_ROWS: ChromeWording = [
  'com.labre.database.relation.no-rows',
  'No page in this source',
];

/** Settings of a relation or a rollup column whose host offers no relation seam. */
export const DATABASE_RELATION_UNAVAILABLE: ChromeWording = [
  'com.labre.database.relation.unavailable',
  'Not available here',
];

export const DATABASE_RELATION_RELATED_TO: ChromeWording = [
  'com.labre.database.relation.related-to',
  'Related to',
];

export const DATABASE_RELATION_NOT_SET: ChromeWording = [
  'com.labre.database.relation.not-set',
  'Not configured',
];

export const DATABASE_RELATION_LIMIT: ChromeWording = [
  'com.labre.database.relation.limit',
  'Limit',
];

export const DATABASE_RELATION_LIMIT_NONE: ChromeWording = [
  'com.labre.database.relation.limit.none',
  'No limit',
];

export const DATABASE_RELATION_LIMIT_ONE: ChromeWording = [
  'com.labre.database.relation.limit.one',
  '1 page',
];

/** The two-way entry; `{{source}}` is the target source's title. */
export const DATABASE_RELATION_SHOW_ON: ChromeWording = [
  'com.labre.database.relation.show-on',
  'Show on {{source}}',
];

/** A two-way relation already shown; `{{name}}` is the mirror's name. */
export const DATABASE_RELATION_SHOWN_ON: ChromeWording = [
  'com.labre.database.relation.shown-on',
  'Shown on {{source}} as {{name}}',
];

/** The settings of a mirror column; `{{source}}` is the forward column's source. */
export const DATABASE_RELATION_MIRROR_OF: ChromeWording = [
  'com.labre.database.relation.mirror-of',
  'Two-way relation with {{source}}',
];

/** The rollup's "Relation" entry: the type's own word, one key (L7). */
export const DATABASE_ROLLUP_RELATION = DATABASE_TYPE_RELATION;

export const DATABASE_ROLLUP_PROPERTY: ChromeWording = [
  'com.labre.database.rollup.property',
  'Property',
];

/** The statistics' word, one key (L7). */
export const DATABASE_ROLLUP_CALCULATE = DATA_VIEW_STATS_CALCULATE;

/** A rollup with no relation column in its source to read through. */
export const DATABASE_ROLLUP_NO_RELATION: ChromeWording = [
  'com.labre.database.rollup.no-relation',
  'Add a relation first',
];

/** `date-range`: the host pluralises on `count`. */
export const DATABASE_ROLLUP_DAYS: ChromeWording = [
  'com.labre.database.rollup.days',
  '{{count}} days',
];

/**
 * One wording per stored calculation id (`ROLLUP_CALCULATIONS`); a word the
 * statistics already say keeps their key (L7 dedupe).
 */
export const DATABASE_ROLLUP_CALCULATION_WORDINGS: Record<
  RollupCalculation,
  ChromeWording
> = {
  'show-original': [
    'com.labre.database.rollup.calculation.show-original',
    'Show original',
  ],
  'show-unique': [
    'com.labre.database.rollup.calculation.show-unique',
    'Show unique values',
  ],
  'count-all': ['com.labre.database.rollup.calculation.count-all', 'Count all'],
  'count-values': [
    'com.labre.database.rollup.calculation.count-values',
    'Count values',
  ],
  'count-unique': [
    'com.labre.database.rollup.calculation.count-unique',
    'Count unique values',
  ],
  'count-empty': [
    'com.labre.database.rollup.calculation.count-empty',
    'Count empty',
  ],
  'count-not-empty': [
    'com.labre.database.rollup.calculation.count-not-empty',
    'Count not empty',
  ],
  'percent-empty': [
    'com.labre.database.rollup.calculation.percent-empty',
    'Percent empty',
  ],
  'percent-not-empty': [
    'com.labre.database.rollup.calculation.percent-not-empty',
    'Percent not empty',
  ],
  sum: DATA_VIEW_STATS_SUM,
  average: DATA_VIEW_STATS_AVERAGE,
  median: DATA_VIEW_STATS_MEDIAN,
  min: DATA_VIEW_STATS_MIN,
  max: DATA_VIEW_STATS_MAX,
  range: DATA_VIEW_STATS_RANGE,
  'earliest-date': [
    'com.labre.database.rollup.calculation.earliest-date',
    'Earliest date',
  ],
  'latest-date': [
    'com.labre.database.rollup.calculation.latest-date',
    'Latest date',
  ],
  'date-range': [
    'com.labre.database.rollup.calculation.date-range',
    'Date range',
  ],
  checked: DATA_VIEW_STATS_CHECKED,
  unchecked: DATA_VIEW_STATS_UNCHECKED,
  'percent-checked': [
    'com.labre.database.rollup.calculation.percent-checked',
    'Percent checked',
  ],
  'percent-unchecked': [
    'com.labre.database.rollup.calculation.percent-unchecked',
    'Percent unchecked',
  ],
};

export const DATABASE_WORDINGS: readonly ChromeWording[] = [
  DATABASE_CREATION_TITLE,
  DATABASE_MOVE_INTO_SOURCE,
  DATABASE_NEW_RECORD_MORE,
  DATABASE_SOURCE_MISSING,
  DATABASE_SOURCE_MISSING_HINT,
  DATABASE_SOURCE_NOT_OPEN,
  DATABASE_SOURCE_NOT_OPEN_HINT,
  DATABASE_SOURCE_REQUIRED,
  DATABASE_SOURCE_REQUIRED_HINT,
  DATABASE_SOURCE_REQUIRED_READ_ONLY,
  DATABASE_SOURCE_TRASHED,
  DATABASE_SOURCE_TRASHED_HINT,
  DATABASE_SOURCE_UNSHARED,
  DATABASE_SOURCE_UNSHARED_HINT,
  DATABASE_TURN_INTO_FAILED,
  DATABASE_TURN_INTO_NESTED,
  DATABASE_VALUES_ERROR,
  DATABASE_VALUES_LOADING,
  DATABASE_TYPE_CREATED_TIME,
  DATABASE_TYPE_LINK,
  DATABASE_TYPE_TEXT,
  DATABASE_TYPE_TITLE,
  DATABASE_SLASH_TABLE_DESCRIPTION,
  DATABASE_SLASH_KANBAN_DESCRIPTION,
  DATABASE_TITLE_LABEL,
  DATABASE_DELETE,
  DATABASE_DRAG_PREVIEW,
  DATABASE_DETAIL_EMPTY_HINT,
  DATABASE_SLASH_TODO,
  DATABASE_TYPE_RELATION,
  DATABASE_TYPE_ROLLUP,
  DATABASE_RELATION_NO_ACCESS,
  DATABASE_RELATION_SEARCH,
  DATABASE_RELATION_LOADING,
  DATABASE_RELATION_NO_ROWS,
  DATABASE_RELATION_UNAVAILABLE,
  DATABASE_RELATION_RELATED_TO,
  DATABASE_RELATION_NOT_SET,
  DATABASE_RELATION_LIMIT,
  DATABASE_RELATION_LIMIT_NONE,
  DATABASE_RELATION_LIMIT_ONE,
  DATABASE_RELATION_SHOW_ON,
  DATABASE_RELATION_SHOWN_ON,
  DATABASE_RELATION_MIRROR_OF,
  DATABASE_ROLLUP_PROPERTY,
  DATABASE_ROLLUP_NO_RELATION,
  DATABASE_ROLLUP_DAYS,
  // The statistics declare the words they share with the rollup.
  ...Object.values(DATABASE_ROLLUP_CALCULATION_WORDINGS).filter(([key]) =>
    key.startsWith('com.labre.database.')
  ),
];
