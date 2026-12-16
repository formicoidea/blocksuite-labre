import path, { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import type { Plugin } from 'vite';
import { defineConfig, loadEnv } from 'vite';
import wasm from 'vite-plugin-wasm';

import {
  decorators,
  vanillaExtractOptions,
} from '../../scripts/vite-decorators.mjs';
import { hmrPlugin } from './scripts/hmr-plugin/index.ts';

const enableIstanbul = !!process.env.COVERAGE;

export function sourcemapExclude(): Plugin {
  return {
    name: 'sourcemap-exclude',
    transform(code: string, id: string) {
      if (id.includes('node_modules') && !id.includes('@blocksuite')) {
        return {
          code,
          // https://github.com/rollup/rollup/blob/master/docs/plugin-development/index.md#source-code-transformations
          map: { mappings: '' },
        };
      }

      return undefined;
    },
  };
}

const clearSiteDataPlugin = () =>
  ({
    name: 'clear-site-data',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/Clear-Site-Data') {
          res.statusCode = 200;
          res.setHeader('Clear-Site-Data', '"*"');
        }
        next();
      });
    },
  }) as Plugin;

// https://vitejs.dev/config/
export default defineConfig(async ({ mode }) => {
  process.env = { ...process.env, ...loadEnv(mode, import.meta.dirname, '') };

  return {
    envDir: import.meta.dirname,
    plugins: [
      decorators,
      hmrPlugin,
      sourcemapExclude(),
      enableIstanbul &&
        (await import('vite-plugin-istanbul')).default({
          cwd: fileURLToPath(new URL('../..', import.meta.url)),
          include: ['packages/**/src/*'],
          exclude: [
            'node_modules',
            'tests',
            fileURLToPath(new URL('.', import.meta.url)),
          ],
          forceBuildInstrument: true,
        }),
      wasm(),
      vanillaExtractPlugin(vanillaExtractOptions),
      clearSiteDataPlugin(),
    ],
    oxc: {
      target: 'es2018',
    },
    resolve: {
      extensions: ['.ts', '.js'],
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
        input: {
          main: resolve(import.meta.dirname, 'index.html'),
          'examples/inline': resolve(
            import.meta.dirname,
            'examples/inline/index.html'
          ),
          'examples/canvas-viewer': resolve(
            import.meta.dirname,
            'examples/canvas-viewer/index.html'
          ),
          'examples/canvas-viewer/strict': resolve(
            import.meta.dirname,
            'examples/canvas-viewer/strict.html'
          ),
          'examples/p0-recette': resolve(
            import.meta.dirname,
            'examples/p0-recette/index.html'
          ),
          'examples/p2-recette': resolve(
            import.meta.dirname,
            'examples/p2-recette/index.html'
          ),
          'examples/p3-graphiques': resolve(
            import.meta.dirname,
            'examples/p3-graphiques/index.html'
          ),
          'examples/p3-courbes': resolve(
            import.meta.dirname,
            'examples/p3-courbes/index.html'
          ),
          'examples/p6-recette': resolve(
            import.meta.dirname,
            'examples/p6-recette/index.html'
          ),
        },
        treeshake: true,
        output: {
          sourcemapIgnoreList: relativeSourcePath => {
            const normalizedPath = path.normalize(relativeSourcePath);
            return normalizedPath.includes('node_modules');
          },
        },
      },
    },
  };
});
