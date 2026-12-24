/**
 * `@` on the canvas opens the host's page picker, and is not typed in it.
 *
 * A host mounts its search field and focuses it while the key is still going
 * down, so the browser typed the "@" there: no page matched, and Enter would
 * have created one named "@…".
 */
import {
  type QuickSearchService,
  QuickSearchProvider,
} from '@labre/affine-shared/services';
import {
  type BlockStdScope,
  UIEventState,
  UIEventStateContext,
} from '@labre/std';
import { expect, test, vi } from 'vitest';

import type { EdgelessRootBlockComponent } from '../edgeless/edgeless-root-block.js';
import { EdgelessPageKeyboardManager } from '../edgeless/edgeless-keyboard.js';

type Command = (ctx: object, next: (data: object) => void) => void;

/** Presses `@` on a canvas; `editing`: a text of it holds the caret. */
function pressAt(quickSearch: QuickSearchService | null, editing = false) {
  let keymap: Record<string, (ctx: UIEventStateContext) => unknown> = {};
  const std = {
    selection: {
      getGroup: () => [],
      find: () => (editing ? { editing } : undefined),
    },
    getOptional: (id: unknown) =>
      id === QuickSearchProvider ? quickSearch : null,
    command: {
      exec: (command: Command) => {
        let result = {};
        command({ std }, data => (result = data));
        return [true, result];
      },
    },
  } as unknown as BlockStdScope;
  new EdgelessPageKeyboardManager({
    std,
    bindHotKey: (bound: typeof keymap) => {
      keymap = bound;
    },
    handleEvent: () => {},
  } as unknown as EdgelessRootBlockComponent);

  const event = new KeyboardEvent('keydown', { key: '@', cancelable: true });
  keymap['@']!(UIEventStateContext.from(new UIEventState(event)));
  return event;
}

test('the "@" that opens the picker is not typed in it', () => {
  const openQuickSearch = vi.fn(async () => null);
  expect(pressAt({ openQuickSearch }).defaultPrevented).toBe(true);
  expect(openQuickSearch).toHaveBeenCalledTimes(1);
});

test('with no picker to open, or in a text, the "@" is left alone', () => {
  const openQuickSearch = vi.fn(async () => null);
  expect(pressAt(null).defaultPrevented).toBe(false);
  expect(pressAt({ openQuickSearch }, true).defaultPrevented).toBe(false);
  expect(openQuickSearch).not.toHaveBeenCalled();
});
