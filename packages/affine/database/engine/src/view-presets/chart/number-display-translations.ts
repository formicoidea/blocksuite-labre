import type { ChromeWording } from '@labre/affine-shared/services';

/**
 * The number chart's presentation wordings (`numberDisplay`, ADR 0064):
 * one key per part and gesture, never a part's name spliced into a verb,
 * so a language can agree each article and verb on its own.
 */

export const CHART_NUMBER_TOOLS: ChromeWording = [
  'com.labre.data-view.chart.number.tools',
  'Number display',
];
export const CHART_NUMBER_ROWS: ChromeWording = [
  'com.labre.data-view.chart.number.rows',
  'Rows read: {{count}}.',
];
export const CHART_NUMBER_TARGET_OF: ChromeWording = [
  'com.labre.data-view.chart.number.target-of',
  'out of',
];
export const CHART_NUMBER_TARGET_INVALID: ChromeWording = [
  'com.labre.data-view.chart.number.target.invalid',
  'Enter a number greater than 0.',
];

export const CHART_NUMBER_DESCRIPTION: ChromeWording = [
  'com.labre.data-view.chart.number.description',
  'Description',
];
export const CHART_NUMBER_ADD_DESCRIPTION: ChromeWording = [
  'com.labre.data-view.chart.number.description.add',
  'Add a description',
];
export const CHART_NUMBER_HIDE_DESCRIPTION: ChromeWording = [
  'com.labre.data-view.chart.number.description.hide',
  'Hide the description',
];
export const CHART_NUMBER_SHOW_DESCRIPTION: ChromeWording = [
  'com.labre.data-view.chart.number.description.show',
  'Show the description',
];
export const CHART_NUMBER_DELETE_DESCRIPTION: ChromeWording = [
  'com.labre.data-view.chart.number.description.delete',
  'Delete the description',
];

export const CHART_NUMBER_TARGET: ChromeWording = [
  'com.labre.data-view.chart.number.target',
  'Target',
];
export const CHART_NUMBER_ADD_TARGET: ChromeWording = [
  'com.labre.data-view.chart.number.target.add',
  'Add a target',
];
export const CHART_NUMBER_HIDE_TARGET: ChromeWording = [
  'com.labre.data-view.chart.number.target.hide',
  'Hide the target',
];
export const CHART_NUMBER_SHOW_TARGET: ChromeWording = [
  'com.labre.data-view.chart.number.target.show',
  'Show the target',
];
export const CHART_NUMBER_DELETE_TARGET: ChromeWording = [
  'com.labre.data-view.chart.number.target.delete',
  'Delete the target',
];

export const CHART_NUMBER_UNIT: ChromeWording = [
  'com.labre.data-view.chart.number.unit',
  'Unit',
];
export const CHART_NUMBER_ADD_UNIT: ChromeWording = [
  'com.labre.data-view.chart.number.unit.add',
  'Add a unit',
];
export const CHART_NUMBER_HIDE_UNIT: ChromeWording = [
  'com.labre.data-view.chart.number.unit.hide',
  'Hide the unit',
];
export const CHART_NUMBER_SHOW_UNIT: ChromeWording = [
  'com.labre.data-view.chart.number.unit.show',
  'Show the unit',
];
export const CHART_NUMBER_DELETE_UNIT: ChromeWording = [
  'com.labre.data-view.chart.number.unit.delete',
  'Delete the unit',
];

/** To spread into `DATA_VIEW_WORDINGS` beside `CHART_VIEW_WORDINGS`. */
export const CHART_NUMBER_DISPLAY_WORDINGS: readonly ChromeWording[] = [
  CHART_NUMBER_TOOLS,
  CHART_NUMBER_ROWS,
  CHART_NUMBER_TARGET_OF,
  CHART_NUMBER_TARGET_INVALID,
  CHART_NUMBER_DESCRIPTION,
  CHART_NUMBER_ADD_DESCRIPTION,
  CHART_NUMBER_HIDE_DESCRIPTION,
  CHART_NUMBER_SHOW_DESCRIPTION,
  CHART_NUMBER_DELETE_DESCRIPTION,
  CHART_NUMBER_TARGET,
  CHART_NUMBER_ADD_TARGET,
  CHART_NUMBER_HIDE_TARGET,
  CHART_NUMBER_SHOW_TARGET,
  CHART_NUMBER_DELETE_TARGET,
  CHART_NUMBER_UNIT,
  CHART_NUMBER_ADD_UNIT,
  CHART_NUMBER_HIDE_UNIT,
  CHART_NUMBER_SHOW_UNIT,
  CHART_NUMBER_DELETE_UNIT,
];
