import { defineConfig } from 'vitest/config';

// The specs that measure a phone layout, which happy-dom does not compute
// (the mobile sheet of #802). Same setup as `gfx/wardley`'s browser specs.
export default defineConfig({
  esbuild: {
    target: 'es2018',
  },
  test: {
    name: '@labre/affine-components-browser',
    browser: {
      enabled: true,
      headless: true,
      name: 'chromium',
      provider: 'playwright',
      isolate: false,
      providerOptions: {},
    },
    include: ['src/__tests__/**/*.browser.spec.ts'],
    testTimeout: 10000,
  },
});
