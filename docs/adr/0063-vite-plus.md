# 0063. Development toolchain

Proposed, 2026-12-13

## Context

The playground, the browser suite and the unit projects compile the same Lit
sources. Contributors also pay for a full formatting check and a composite
TypeScript build. The published bundles have their own compilation pipeline.

## Decision

Pin Vite+ locally and keep Yarn 4 as the package manager. Use one Vite 8.4
implementation through the Yarn alias and align Vitest 5 with its Playwright
provider. The playground uses Rolldown. Keep the esbuild transform for
standard decorators until Oxc supports the Lit accessors used here.

Use Oxfmt for formatting and staged files. Preserve raw embedded templates
because whitespace can affect rendering. Keep snapshot, translation baseline
and generated changelog files out of the formatter. Run Oxlint on demand
with `yarn lint`. Start with unassigned variables, unsafe optional chaining and
constant binary expressions. Review warnings before promoting rules to errors.

Use native TypeScript 7 for project references, individual packages and
release bundles. Yarn 4.19 resolves the shared versions in `.yarnrc.yml`.
The Microsoft compatibility package provides the TypeScript 6 JavaScript API
under `typescript` for dependency-cruiser, architecture and shortcut tests.
The `@typescript/native` alias supplies the only `tsc` executable. Check its
version with `yarn tsc --version`. Remove the API shim once those consumers
support the native compiler API.

## Consequences

Use a Node version supported by the root `engines` range. Check
`yarn vp --version` after upgrades and update the CLI, Vite alias, Vitest
and browser provider together. Run the full unit and integration suites
separately. Formatting in model, store and sync changes no persisted data.
