/**
 * GUARD — a mini app is asked for once as a preview and once to run. What it
 * would have caught: a signal the host reads while it answers (its theme, its
 * language) asked for a new body each time it changed, and what the reader was
 * doing in the running one was lost.
 */
import { effect, signal } from '@preact/signals-core';
import { expect, test, vi } from 'vitest';

import {
  createMiniAppSession,
  type MiniAppConfig,
} from '../../services/mini-app-config.js';

test('a signal the host reads never asks for the body again', () => {
  const theme = signal('light');
  const renderBody = vi.fn<MiniAppConfig['renderBody']>(() => {
    const body = document.createElement('iframe');
    body.title = theme.value;
    return body;
  });
  const session = createMiniAppSession(
    { renderBody },
    {
      docId: 'doc',
      blockId: 'block',
      miniApp: {
        version: 1,
        importId: 'import',
        title: 'Poll',
        fingerprint: 'a'.repeat(64),
        html: '',
        manifest: null,
        bindings: [],
      },
    }
  );
  const stop = effect(() => void session.body.value);
  theme.value = 'dark';
  expect(renderBody).toHaveBeenCalledTimes(1);

  session.toggle();
  const running = session.body.value;
  theme.value = 'light';
  expect(renderBody.mock.calls.map(([{ scripts }]) => scripts)).toEqual([
    false,
    true,
  ]);
  expect(session.body.value).toBe(running);
  stop();
});
