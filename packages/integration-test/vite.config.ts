import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import { defineConfig } from 'vite';
import wasm from 'vite-plugin-wasm';

import {
  decorators,
  vanillaExtractOptions,
} from '../../scripts/vite-decorators.mjs';

// https://vitejs.dev/config/
export default defineConfig(() => {
  return {
    plugins: [decorators, wasm(), vanillaExtractPlugin(vanillaExtractOptions)],
    oxc: {
      target: 'es2022',
    },
    resolve: {
      extensions: ['.ts', '.js'],
    },
    server: {
      host: true,
      allowedHosts: true,
    },
    build: {
      target: 'es2022',
      sourcemap: true,
      rolldownOptions: {
        onwarn(warning, defaultHandler) {
          if (
            warning.code &&
            ['EVAL', 'SOURCEMAP_ERROR'].includes(warning.code)
          ) {
            return;
          }
          defaultHandler(warning);
        },
        treeshake: true,
      },
    },
  };
});
