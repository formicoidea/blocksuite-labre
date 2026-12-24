import {
  type ChromeWording,
  fillPlaceholders,
  type TranslationParams,
} from '@labre/affine-shared/headless';

/**
 * `params` fills `{{name}}` placeholders; the host pluralises on `count`, the
 * English fallback stays neutral.
 */
export type Wording = (
  wording: ChromeWording,
  params?: TranslationParams
) => string;

export const englishWording: Wording = ([, fallback], params) =>
  fillPlaceholders(fallback, params);

/**
 * A label declared with an optional wording beside its English text (a
 * filter, a property type, a statistic): the wording when there is one, the
 * text otherwise.
 */
export const sayLabel = (
  wording: Wording,
  label: string,
  pair: ChromeWording | undefined
): string => (pair ? wording(pair) : label);
