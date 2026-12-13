import { defineConfig } from 'vitest/config';

import { decorators } from '../../../../scripts/vite-decorators.mjs';

export default defineConfig({
  plugins: [decorators],
  test: {
    root: './packages/affine/gfx/connector',
    include: ['src/__tests__/**/*.unit.spec.ts'],
    testTimeout: 1000,
  },
});
