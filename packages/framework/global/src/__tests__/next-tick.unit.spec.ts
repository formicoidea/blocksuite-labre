import { afterEach, expect, test, vi } from 'vitest';

import { nextTick } from '../utils/function.js';

afterEach(() => vi.unstubAllGlobals());

test.each([undefined, { yield: undefined }])(
  'nextTick falls back when scheduler is %j',
  async scheduler => {
    vi.stubGlobal('window', { scheduler });
    vi.stubGlobal('requestIdleCallback', undefined);
    const pending: Promise<void> = nextTick();
    await expect(pending).resolves.toBeUndefined();
  }
);
