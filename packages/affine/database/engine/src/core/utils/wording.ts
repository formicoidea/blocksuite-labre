import {
  type ChromeWording,
  fillPlaceholders,
  translateKey,
} from '@labre/affine-shared/services';
import { type BlockStdScope, stdContext } from '@labre/std';
import { ContextEvent } from '@lit/context';

import { DATA_VIEW_WORKSPACE } from '../../translations.js';
import { sayLabel, type Wording } from './say.js';

// The words themselves load no editor: a server says them too.
export { englishWording, sayLabel, type Wording } from './say.js';

/**
 * Resolve the data-view's wordings through the translation seam when an
 * editor is there (`stdContext`), in English otherwise (a unit test, a
 * standalone mount). A popup renders outside the host, so its opener
 * resolves the words and hands this function down.
 */
export const wordingOf =
  (std: BlockStdScope | undefined): Wording =>
  ([key, fallback], params) =>
    std
      ? translateKey(std, key, fallback, params)
      : fillPlaceholders(fallback, params);

/**
 * The editor an element sits in, asked the way a `@consume` asks: a menu or
 * a cell built by a function with only its anchor in hand resolves its words
 * from there. Outside an editor (a unit test, a host panel that provides no
 * `std`), English.
 */
export const stdAround = (
  element: Element | null | undefined
): BlockStdScope | undefined => {
  let std: BlockStdScope | undefined;
  element?.dispatchEvent(
    new ContextEvent(stdContext, element, value => {
      std = value;
    })
  );
  return std;
};

/** {@link wordingOf} the editor `element` sits in. */
export const wordingFrom = (element: Element | null | undefined): Wording =>
  wordingOf(stdAround(element));

export function variableLabel(
  variable: { name: string; workspace?: boolean },
  wording: Wording
) {
  return variable.workspace
    ? variable.name + ' · ' + wording(DATA_VIEW_WORKSPACE)
    : variable.name;
}

/** {@link sayLabel} for a property type. */
export const propertyTypeName = (
  wording: Wording,
  config: { name: string; nameWording?: ChromeWording }
): string => sayLabel(wording, config.name, config.nameWording);
