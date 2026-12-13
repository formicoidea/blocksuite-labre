# Setup

**Clone, install, run the playground, run one package's tests. Ten minutes.**

## Install

```bash
git clone https://github.com/formicoidea/blocksuite-labre.git
cd blocksuite-labre
git checkout blocksuite-labre-main
yarn install --immutable
```

Node `^22.18.0 || ^24.11.0 || ^26.0.0`. Yarn 4 is pinned by `packageManager` in `package.json`;
Corepack picks it up. The install takes about three minutes; `postinstall`
installs the git hooks.

## Run the playground

```bash
yarn dev
```

Opens Vite on `http://localhost:5173`. Useful entries:

- `/starter/?init` a fresh document, page mode.
- `/starter/?init&mode=edgeless` the whiteboard.
- `/starter/?init&room=x` plus a second tab on `/starter/?room=x` to see
  collaboration through a broadcast channel.

The playground imports the packages from source: edits reload live.

## Build and typecheck

```bash
yarn build          # tsc -b on every package, playground and tests included
```

This is what CI runs. A partial `tsc -b packages/affine/gfx/wardley` may
reuse a stale `.tsbuildinfo` and skip a file you just added; use `--force`
when in doubt.

## Tests

```bash
yarn test:unit                  # every unit suite (root vitest projects)
yarn test:integration           # browser suite, chromium, serial
npx vitest run --config packages/affine/gfx/wardley/vitest.config.ts roles   # one package, one filter
cd packages/affine/all && npx vitest run registry                              # from a package directory
```

Each Vitest 5 project uses the package as its root. To select a file from the
repository root, pass a filter to `yarn test:unit`. To run one package,
change to its directory and run `npx vitest run`.

Run `yarn test:unit` alone: a concurrent `tsc -b` starves the browser-mode
projects and the vanilla-extract transforms time out.

The first integration run downloads chromium: `npx playwright install`.

## Format

```bash
yarn lint:format    # yarn vp fmt --check
yarn format         # yarn vp fmt --write
```

Oxfmt formats staged files on commit. Run `yarn lint` for advisory Oxlint diagnostics.
Both tools use the root `vite.config.mts` through the local Vite+ CLI.
Run `yarn build` for the native TypeScript 7 workspace build. The same compiler
builds individual packages and release bundles. The architecture and shortcut
checks use the JavaScript API from TypeScript 6 (ADR 0063).

## Things that bite on a fresh checkout

- **Worktrees and CRLF.** Git worktrees created by tools often check out with
  `core.autocrlf=true`. Use `core.autocrlf=false`
  to preserve LF for Oxfmt. CRLF can also break the
  declaration emit: thousands of TS1005 in one `dist/*.d.ts` come from a
  `/** */` on a property inside a `z.object({...})` literal, not from a
  transient state; write that comment with `//`
  ([lessons.md](../lessons.md) 32, guard `zod-schema-jsdoc.unit.spec.ts`).
- **Worktrees have no `node_modules`.** Run `yarn install --immutable` in
  each.
- **No `python` on some machines.** Script edits with Node.
- **The Wardley benchmark is load-sensitive.** `validation.bench.unit.spec.ts`
  asserts a 16 ms frame budget and fails about one run in three under load.
  Rerun it alone before calling it a regression.
- **Browser pane screenshots may fail** on the playground. Verify through the
  integration suite or by reading application state, not by subscribing to
  signals from the console (Vite serves a second signals-core instance).

## Layout to know

| Path                                                                         | What                                   |
| ---------------------------------------------------------------------------- | -------------------------------------- |
| `packages/framework/`                                                        | store, sync, std, global               |
| `packages/affine/model/`                                                     | schemas and element models             |
| `packages/affine/{blocks,database,gfx,widgets,fragments,components,shared}/` | features                               |
| `packages/affine/all/`                                                       | assembly, flags, framework descriptors |
| `packages/playground/`                                                       | dev app                                |
| `packages/integration-test/`                                                 | browser tests                          |
| `scripts/`                                                                   | bundle build and publish               |
| `docs/adr/`                                                                  | decisions                              |
| `.changeset/`                                                                | pending release notes                  |

Next: [02-workflow.md](02-workflow.md).
