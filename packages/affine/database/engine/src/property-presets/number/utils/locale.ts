import { TranslationProvider } from '@labre/affine-shared/headless';

import type { DataSource } from '../../../core/data-source/base.js';
import { EditorHostKey } from '../../../core/data-source/host.js';

/**
 * The host's language for the numbers of a base, `undefined` (the browser's)
 * when no host said or numbers are not formatted.
 *
 * A cell's text, its input, a typed key and a paste all ask here, from the
 * view or its data source: a "1,5" written in one language and read in another
 * is stored as 15. A cell's own `chromeStd` would not do, since a paste has no
 * cell. Outside a base (the title band) the source answers for the editor.
 */
export function numberLocale(
  source: Partial<Pick<DataSource, 'featureFlags$' | 'serviceGet'>> | undefined
): string | undefined {
  if (!source?.featureFlags$?.value.enable_number_formatting) return undefined;
  const translation =
    source.serviceGet?.(EditorHostKey)?.std?.getOptional(TranslationProvider) ??
    source.serviceGet?.(TranslationProvider);
  return translation?.language || undefined;
}
