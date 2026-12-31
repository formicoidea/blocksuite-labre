import { defineConfig } from 'vitest/config';

import { decorators } from '../../../scripts/vite-decorators.mjs';

export default defineConfig({
  plugins: [decorators],
  oxc: {
    target: 'es2018',
  },
  test: {
    root: import.meta.dirname,
    // Scoped on purpose: this package has no historical unit suite, so only
    // the specs added alongside a harness-aware component run here.
    include: [
      'src/__tests__/icon-picker*.unit.spec.ts',
      'src/__tests__/context-menu*.unit.spec.ts',
      'src/__tests__/toggle-button*.unit.spec.ts',
      'src/__tests__/resolve-palette-label*.unit.spec.ts',
      'src/__tests__/color-button*.unit.spec.ts',
      'src/__tests__/color-panel*.unit.spec.ts',
      'src/__tests__/color-picker*.unit.spec.ts',
      'src/__tests__/framework-palette*.unit.spec.ts',
      'src/__tests__/palette-carousel*.unit.spec.ts',
      'src/__tests__/open-doc*.unit.spec.ts',
      'src/__tests__/popup-overflow*.unit.spec.ts',
      'src/__tests__/resource-controller*.unit.spec.ts',
      'src/__tests__/filterable-list*.unit.spec.ts',
      'src/__tests__/date-picker*.unit.spec.ts',
      'src/__tests__/file-drop-page-verdict*.unit.spec.ts',
      'src/__tests__/file-drop-untyped-image*.unit.spec.ts',
      'src/__tests__/file-drop-accept*.unit.spec.ts',
      'src/__tests__/html-frame*.unit.spec.ts',
      'src/__tests__/slider*.unit.spec.ts',
      'src/__tests__/portal*.unit.spec.ts',
    ],
    testTimeout: 10000,
    environment: 'happy-dom',
  },
});
