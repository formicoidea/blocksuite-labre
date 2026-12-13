import { readFileSync } from 'node:fs';

import { transform } from 'esbuild';

const tsconfigRaw = readFileSync(
  new URL('../tsconfig.json', import.meta.url),
  'utf8'
);

// Oxc in Vite 8.4 leaves standard decorators and auto-accessors in the JS
// (including "override accessor"). Lit needs their TC39 semantics, so
// experimentalDecorators would change the behaviour of existing components.
/** @type {import('vite').Plugin} */
export const decorators = {
  name: 'labre-decorators',
  enforce: 'pre',
  transform: {
    filter: { id: /\.ts$/, code: /(?:^|\s)@[\w$(]|\baccessor\s/ },
    handler(code, id) {
      return transform(code, {
        loader: 'ts',
        target: 'es2022',
        sourcefile: id,
        sourcemap: true,
        tsconfigRaw,
      });
    },
  },
};

// The note styles import model classes in vanilla-extract's own Vite server.
export const vanillaExtractOptions = {
  unstable_pluginFilter: ({ name }) => name === decorators.name,
};
