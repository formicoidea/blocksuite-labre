import { defineConfig } from 'vitest/config';

import { decorators } from '../../../../scripts/vite-decorators.mjs';

export default defineConfig({
  plugins: [decorators],
  oxc: {
    target: 'es2018',
  },
  test: {
    root: './packages/affine/widgets/edgeless-toolbar',
    include: ['src/__tests__/**/*.unit.spec.ts'],
    testTimeout: 10000,
    environment: 'happy-dom',
  },
});
