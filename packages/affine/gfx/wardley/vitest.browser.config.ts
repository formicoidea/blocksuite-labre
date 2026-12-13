import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

import { decorators } from '../../../../scripts/vite-decorators.mjs';

// The specs that run DOMPurify, which supports a real browser's DOM and not
// happy-dom's. Same setup as `blocks/surface`, whose parser they call.
export default defineConfig({
  plugins: [decorators],
  oxc: {
    target: 'es2018',
  },
  test: {
    name: '@labre/affine-gfx-wardley-browser',
    browser: {
      enabled: true,
      headless: true,
      instances: [{ browser: 'chromium' }],
      provider: playwright(),
      isolate: false,
    },
    include: ['src/__tests__/**/*.browser.spec.ts'],
    testTimeout: 1000,
  },
});
