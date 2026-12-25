import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import { defineConfig } from 'vitest/config';

import {
  decorators,
  vanillaExtractOptions,
} from '../../../scripts/vite-decorators.mjs';

export default defineConfig({
  oxc: {
    target: 'es2018',
  },
  plugins: [decorators, vanillaExtractPlugin(vanillaExtractOptions)],
  test: {
    globalSetup: '../../../scripts/vitest-global.js',
    include: ['src/__tests__/**/*.unit.spec.ts'],
    setupFiles: ['src/__tests__/utils/console-guard.ts'],
    // 10s like the other heavy view packages (components, widgets/toolbar…):
    // on a cold vite transform cache the first test to pull a lazy chunk
    // (image adapter, vanilla-extract .css.ts) pays the transform cost.
    testTimeout: 10000,
    coverage: {
      provider: 'istanbul', // or 'c8'
      reporter: ['lcov'],
      reportsDirectory: '../../../.coverage/blocksuite-affine',
    },
    environment: 'happy-dom',
  },
});
