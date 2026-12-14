import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

import { decorators } from '../../../../scripts/vite-decorators.mjs';

export default defineConfig({
  plugins: [decorators],
  oxc: {
    target: 'es2018',
  },
  test: {
    // The slash command mocks rich-text while card-line-style loads it for real.
    isolate: true,
    browser: {
      enabled: true,
      headless: true,
      instances: [{ browser: 'chromium' }],
      provider: playwright(),
    },
    include: ['src/__tests__/**/*.unit.spec.ts'],
    testTimeout: 500,
    coverage: {
      provider: 'istanbul',
      reporter: ['lcov'],
      reportsDirectory: '../../../.coverage/embed-doc',
    },
    restoreMocks: true,
  },
});
