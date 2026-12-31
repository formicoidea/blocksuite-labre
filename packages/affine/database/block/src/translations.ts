import { ADD_ROW_WORDINGS } from './time-series/add-row-wordings.js';
import type {
  FormulaError,
  FormulaFunction,
} from '@labre/affine-database-engine';
import type { ChromeWording } from '@labre/affine-shared/services';

import {
  DATA_VIEW_STATS_AVERAGE,
  DATA_VIEW_STATS_CHECKED,
  DATA_VIEW_STATS_COUNT_ALL,
  DATA_VIEW_STATS_COUNT_EMPTY,
  DATA_VIEW_STATS_COUNT_NOT_EMPTY,
  DATA_VIEW_STATS_COUNT_UNIQUE,
  DATA_VIEW_STATS_COUNT_VALUES,
  DATA_VIEW_STATS_MAX,
  DATA_VIEW_STATS_MEDIAN,
  DATA_VIEW_STATS_MIN,
  DATA_VIEW_STATS_PERCENT_CHECKED,
  DATA_VIEW_STATS_PERCENT_EMPTY,
  DATA_VIEW_STATS_PERCENT_NOT_EMPTY,
  DATA_VIEW_STATS_PERCENT_UNCHECKED,
  DATA_VIEW_STATS_RANGE,
  DATA_VIEW_STATS_SUM,
  DATA_VIEW_STATS_UNCHECKED,
  DATA_VIEW_TYPE_CHECKBOX,
  DATA_VIEW_TYPE_NUMBER,
} from '@labre/affine-database-engine/translations';

import type { FormulaValueKind } from './properties/formula/values.js';
import type { RollupCalculation } from './properties/rollup/calculations.js';
import { COMPARE_GRID_WORDINGS } from './time-series/compare-grid-wordings.js';
import { SETTINGS_WORDINGS } from './time-series/settings-wordings.js';
import {
  DATABASE_SERIES_BAR,
  DATABASE_SERIES_WORDINGS,
} from './time-series/translations.js';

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

/** The seed of a new property's name, numbered from the second ("Column 2"). */
export const DATABASE_PROPERTY_DEFAULT_NAME: ChromeWording = [
  'com.labre.database.property.default-name',
  'Column',
];

/** The read-only property that shows each row's block icon. */
export const DATABASE_PROPERTY_BLOCK_TYPE: ChromeWording = [
  'com.labre.database.property.block-type',
  'Block Type',
];

/* ── The pictures beside the slash entries: a drawn table and board ── */

export const DATABASE_FIGURE_TABLE: ChromeWording = [
  'com.labre.database.figure.table',
  'Untitled Table',
];

export const DATABASE_FIGURE_KANBAN: ChromeWording = [
  'com.labre.database.figure.kanban',
  'Untitled Kanban',
];

/** `number` of the row or card. */
export const DATABASE_FIGURE_TASK: ChromeWording = [
  'com.labre.database.figure.task',
  'Task {{number}}',
];

export const DATABASE_FIGURE_TODO_CHECKED: ChromeWording = [
  'com.labre.database.figure.todo-checked',
  'Here is an example of todo list.',
];

export const DATABASE_FIGURE_TODO_OPEN: ChromeWording = [
  'com.labre.database.figure.todo-open',
  'Make a list for building preview.',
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

export const DATABASE_TYPE_FORMULA: ChromeWording = [
  'com.labre.database.property-type.formula',
  'Formula',
];

/* ── The formula column (dashboard V3, lot F) ──────────────────────────── */

export const DATABASE_FORMULA_EDIT: ChromeWording = [
  'com.labre.database.formula.edit',
  'Edit formula',
];

export const DATABASE_FORMULA_PLACEHOLDER: ChromeWording = [
  'com.labre.database.formula.placeholder',
  "Type a formula, for example prop('Quantity') * prop('Price')",
];

export const DATABASE_FORMULA_PREVIEW: ChromeWording = [
  'com.labre.database.formula.preview',
  'Preview on',
];

export const DATABASE_FORMULA_NO_ROWS: ChromeWording = [
  'com.labre.database.formula.no-rows',
  'No row to preview',
];

export const DATABASE_FORMULA_RESULT_TYPE: ChromeWording = [
  'com.labre.database.formula.result-type',
  'Result type: {{type}}',
];

/** One input of the formula and the value it read on the previewed row. */
export const DATABASE_FORMULA_DEBUG_VALUE: ChromeWording = [
  'com.labre.database.formula.debug-value',
  '{{name}}: {{value}}',
];

export const DATABASE_FORMULA_DEBUG: ChromeWording = [
  'com.labre.database.formula.debug',
  'Debug',
];

export const DATABASE_FORMULA_DEBUG_EXPRESSION: ChromeWording = [
  'com.labre.database.formula.debug-expression',
  'Stored expression',
];

export const DATABASE_FORMULA_DEBUG_VALUES: ChromeWording = [
  'com.labre.database.formula.debug-values',
  'Values read on this row',
];

export const DATABASE_FORMULA_UNREADABLE: ChromeWording = [
  'com.labre.database.formula.unreadable',
  'Unavailable',
];

/** The formula field's accessible name: the editor shows no title. */
export const DATABASE_FORMULA_INPUT_LABEL: ChromeWording = [
  'com.labre.database.formula.input-label',
  'Formula of {{name}}',
];

export const DATABASE_FORMULA_SEARCH: ChromeWording = [
  'com.labre.database.formula.search',
  'Property or function',
];

/** A row of the preview picker without a title: its place in the view. */
export const DATABASE_FORMULA_ROW_NUMBER: ChromeWording = [
  'com.labre.database.formula.row-number',
  'Row {{number}}',
];

/** The preview's row field, empty: what it searches. */
export const DATABASE_FORMULA_ROW_SEARCH: ChromeWording = [
  'com.labre.database.formula.row-search',
  'Search a row',
];

export const DATABASE_FORMULA_ROW_NO_MATCH: ChromeWording = [
  'com.labre.database.formula.row-no-match',
  'No row matches',
];

export const DATABASE_FORMULA_NO_MATCH: ChromeWording = [
  'com.labre.database.formula.no-match',
  'No property or function matches',
];

/** What the help pane says before anything is pointed at. */
export const DATABASE_FORMULA_HINT: ChromeWording = [
  'com.labre.database.formula.hint',
  'Click a property or a function to insert it at the cursor. Write text between quotes.',
];

/** Under a pointed property: its value on the previewed row. */
export const DATABASE_FORMULA_PROPERTY_VALUE: ChromeWording = [
  'com.labre.database.formula.property-value',
  'On the previewed row: {{value}}',
];

export const DATABASE_FORMULA_SHORTCUTS: ChromeWording = [
  'com.labre.database.formula.shortcuts',
  'Ctrl+Enter to save, Esc to cancel',
];

/** One word per family of `FORMULA_FUNCTIONS`. */
export const DATABASE_FORMULA_FAMILY_WORDINGS: Record<
  FormulaFunction['family'],
  ChromeWording
> = {
  logic: [
    'com.labre.database.formula.family.logic',
    'Conditions and variables',
  ],
  text: ['com.labre.database.formula.family.text', 'Text'],
  number: ['com.labre.database.formula.family.number', 'Numbers'],
  date: ['com.labre.database.formula.family.date', 'Dates'],
  identity: ['com.labre.database.formula.family.identity', 'People and IDs'],
  list: ['com.labre.database.formula.family.list', 'Lists'],
  series: DATABASE_SERIES_BAR,
};

/** One line per function of `FORMULA_SERIES_FUNCTIONS`, under its signature. */
export const DATABASE_FORMULA_SERIES_HELP: Record<string, ChromeWording> = {
  previous: [
    'com.labre.database.formula.series.previous',
    'The measure at the reading before this one. Empty if it was not measured.',
  ],
  change: [
    'com.labre.database.formula.series.change',
    'This reading minus the previous one. Empty if either is missing.',
  ],
  relativeChange: [
    'com.labre.database.formula.series.relative-change',
    'The change as a fraction of the previous reading: 0.1 is +10%. Empty if the previous reading is zero.',
  ],
  movingAverage: [
    'com.labre.database.formula.series.moving-average',
    'The average over the last N readings, this one included. Missing measures are left out and counted in the preview.',
  ],
  measuredCount: [
    'com.labre.database.formula.series.measured-count',
    'How many of the last N readings have a measure.',
  ],
  periodCount: [
    'com.labre.database.formula.series.period-count',
    'How many readings the last N cover: N, or fewer at the start.',
  ],
  cumulativeFlow: [
    'com.labre.database.formula.series.cumulative-flow',
    'The running total of a flow, such as sales or arrivals, since the first reading. Not for a stock such as a balance.',
  ],
};

/** A moving average's window: the readings it averaged out of those it spans. */
export const DATABASE_FORMULA_COVERAGE: ChromeWording = [
  'com.labre.database.formula.coverage',
  'Readings measured: {{measured}} of {{expected}}',
];

export const DATABASE_FORMULA_COVERAGE_GAP: ChromeWording = [
  'com.labre.database.formula.coverage-gap',
  'Not measured: {{missing}}',
];

/** What the editor's preview says a result is. */
export const DATABASE_FORMULA_KIND_WORDINGS: Record<
  FormulaValueKind,
  ChromeWording
> = {
  empty: ['com.labre.database.formula.kind.empty', 'Empty'],
  boolean: DATA_VIEW_TYPE_CHECKBOX,
  number: DATA_VIEW_TYPE_NUMBER,
  text: ['com.labre.database.formula.kind.text', 'Text'],
  date: ['com.labre.database.formula.kind.date', 'Date'],
  person: ['com.labre.database.formula.kind.person', 'Person'],
  page: ['com.labre.database.formula.kind.page', 'Page'],
  list: ['com.labre.database.formula.kind.list', 'List of values'],
};

/** One sentence per engine error code, in the cell and the editor. */
export const DATABASE_FORMULA_ERROR_WORDINGS: Record<
  FormulaError['code'],
  ChromeWording
> = {
  syntax: ['com.labre.database.formula.error.syntax', 'Syntax error'],
  'unknown-function': [
    'com.labre.database.formula.error.unknown-function',
    'Unknown function',
  ],
  'unknown-variable': [
    'com.labre.database.formula.error.unknown-variable',
    'Unknown variable',
  ],
  'missing-property': [
    'com.labre.database.formula.error.missing-property',
    'Property not found',
  ],
  'ambiguous-property': [
    'com.labre.database.formula.error.ambiguous-property',
    'Several properties have this name',
  ],
  unavailable: [
    'com.labre.database.formula.error.unavailable',
    'A value cannot be read',
  ],
  cycle: [
    'com.labre.database.formula.error.cycle',
    'This formula depends on itself',
  ],
  'division-by-zero': [
    'com.labre.database.formula.error.division-by-zero',
    'Division by zero',
  ],
  'invalid-number': [
    'com.labre.database.formula.error.invalid-number',
    'Invalid number',
  ],
  'invalid-date': [
    'com.labre.database.formula.error.invalid-date',
    'Invalid date',
  ],
  'invalid-pattern': [
    'com.labre.database.formula.error.invalid-pattern',
    'Invalid pattern',
  ],
  'invalid-link': [
    'com.labre.database.formula.error.invalid-link',
    'Invalid web address',
  ],
  'invalid-style': [
    'com.labre.database.formula.error.invalid-style',
    'Invalid style',
  ],
  arity: [
    'com.labre.database.formula.error.arity',
    'Wrong number of arguments',
  ],
  type: ['com.labre.database.formula.error.type', 'Wrong type of value'],
  limit: ['com.labre.database.formula.error.limit', 'Result too large'],
  version: [
    'com.labre.database.formula.error.version',
    'Formula written by a newer version',
  ],
};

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

export const DATABASE_ROLLUP_PROPERTY: ChromeWording = [
  'com.labre.database.rollup.property',
  'Property',
];

/** A rollup with no relation column in its source to read through. */
export const DATABASE_ROLLUP_NO_RELATION: ChromeWording = [
  'com.labre.database.rollup.no-relation',
  'Add a relation first',
];

/** `date-range`: plural-neutral, the host pluralises on `count`. */
export const DATABASE_ROLLUP_DAYS: ChromeWording = [
  'com.labre.database.rollup.days',
  'Days: {{count}}',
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
  'count-all': DATA_VIEW_STATS_COUNT_ALL,
  'count-values': DATA_VIEW_STATS_COUNT_VALUES,
  'count-unique': DATA_VIEW_STATS_COUNT_UNIQUE,
  'count-empty': DATA_VIEW_STATS_COUNT_EMPTY,
  'count-not-empty': DATA_VIEW_STATS_COUNT_NOT_EMPTY,
  'percent-empty': DATA_VIEW_STATS_PERCENT_EMPTY,
  'percent-not-empty': DATA_VIEW_STATS_PERCENT_NOT_EMPTY,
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
  'percent-checked': DATA_VIEW_STATS_PERCENT_CHECKED,
  'percent-unchecked': DATA_VIEW_STATS_PERCENT_UNCHECKED,
};

export const DATABASE_WORDINGS: readonly ChromeWording[] = [
  DATABASE_FIGURE_KANBAN,
  DATABASE_FIGURE_TABLE,
  DATABASE_FIGURE_TASK,
  DATABASE_FIGURE_TODO_CHECKED,
  DATABASE_FIGURE_TODO_OPEN,
  DATABASE_PROPERTY_BLOCK_TYPE,
  DATABASE_PROPERTY_DEFAULT_NAME,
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
  DATABASE_TYPE_FORMULA,
  DATABASE_FORMULA_EDIT,
  DATABASE_FORMULA_PLACEHOLDER,
  DATABASE_FORMULA_PREVIEW,
  DATABASE_FORMULA_NO_ROWS,
  DATABASE_FORMULA_RESULT_TYPE,
  DATABASE_FORMULA_DEBUG,
  DATABASE_FORMULA_DEBUG_EXPRESSION,
  DATABASE_FORMULA_DEBUG_VALUES,
  DATABASE_FORMULA_DEBUG_VALUE,
  DATABASE_FORMULA_UNREADABLE,
  DATABASE_FORMULA_INPUT_LABEL,
  DATABASE_FORMULA_SEARCH,
  DATABASE_FORMULA_NO_MATCH,
  DATABASE_FORMULA_ROW_NUMBER,
  DATABASE_FORMULA_ROW_SEARCH,
  DATABASE_FORMULA_ROW_NO_MATCH,
  DATABASE_FORMULA_HINT,
  DATABASE_FORMULA_PROPERTY_VALUE,
  DATABASE_FORMULA_SHORTCUTS,
  ...Object.values(DATABASE_FORMULA_FAMILY_WORDINGS).filter(
    word => word !== DATABASE_SERIES_BAR
  ),
  ...Object.values(DATABASE_FORMULA_SERIES_HELP),
  DATABASE_FORMULA_COVERAGE,
  DATABASE_FORMULA_COVERAGE_GAP,
  // The kinds the property types already name keep the types' keys.
  ...Object.values(DATABASE_FORMULA_KIND_WORDINGS).filter(([key]) =>
    key.startsWith('com.labre.database.')
  ),
  ...Object.values(DATABASE_FORMULA_ERROR_WORDINGS),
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
  ...DATABASE_SERIES_WORDINGS,
  ...Object.values(COMPARE_GRID_WORDINGS),
  ...Object.values(SETTINGS_WORDINGS),
  ...Object.values(ADD_ROW_WORDINGS),
  // The statistics declare the words they share with the rollup.
  ...Object.values(DATABASE_ROLLUP_CALCULATION_WORDINGS).filter(([key]) =>
    key.startsWith('com.labre.database.')
  ),
];
