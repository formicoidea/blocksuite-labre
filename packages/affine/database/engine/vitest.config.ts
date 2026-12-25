import { defineConfig } from 'vitest/config';

import { decorators } from '../../../../scripts/vite-decorators.mjs';

export default defineConfig({
  plugins: [decorators],
  oxc: {
    target: 'es2018',
  },
  test: {
    globalSetup: '../../../../scripts/vitest-global.js',
    include: ['src/__tests__/**/*.unit.spec.ts'],
    // 10s like the other heavy view packages: on a busy machine a map or a
    // chart menu takes over a second to render (#923).
    testTimeout: 10000,
    coverage: {
      provider: 'istanbul',
      reporter: ['lcov'],
      reportsDirectory: '../../../.coverage/data-view',
    },
    onConsoleLog(log, type) {
      if (log.includes('lit.dev/msg/dev-mode')) {
        return false;
      }
      console.warn(`Unexpected ${type} log`, log);
      throw new Error(log);
    },
    environment: 'happy-dom',
  },
});
