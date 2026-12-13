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
    root: './packages/affine/fragments/doc-title',
    include: ['src/__tests__/**/*.unit.spec.ts'],
    testTimeout: 2000,
    environment: 'happy-dom',
  },
});
