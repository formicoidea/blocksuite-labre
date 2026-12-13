import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import { defineConfig } from 'vitest/config';

import {
  decorators,
  vanillaExtractOptions,
} from '../../../../scripts/vite-decorators.mjs';

export default defineConfig({
  oxc: {
    target: 'es2018',
  },
  plugins: [decorators, vanillaExtractPlugin(vanillaExtractOptions)],
  test: {
    root: './packages/affine/database/view-block',
    include: ['src/__tests__/**/*.unit.spec.ts'],
    // The data source pulls the database block and the data-view views: on a
    // cold transform cache the first import costs seconds, not milliseconds.
    testTimeout: 10000,
    environment: 'happy-dom',
  },
});
