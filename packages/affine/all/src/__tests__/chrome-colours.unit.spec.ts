import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { combinedLightCssVariables } from '@toeverything/theme';
import { describe, expect, test } from 'vitest';

import {
  HERE,
  librarySources,
  type SourceText,
  toRepoRelative,
} from './translations/source-files.js';

/**
 * The dark-chrome guard: the editor's chrome reaches its colours through
 * theme tokens, so `[data-theme="dark"]` repaints it (ADR 0039).
 *
 * **What it would have caught** (the P7 dark audit, 2026-10-16): the
 * data-view drag bars (`#efeff0`), the colour picker's caption (`#8e8d91`),
 * the menu input's focus ring (the light accent spelled `rgba(28,158,228,.3)`),
 * the scrollbar thumb, the `@` menu's input mask, the auto-connect navigator
 * (a light panel and borders) and the keyboard toolbar's pressed state: each
 * stayed light on a dark editor because no token stood in front of it.
 *
 * And (the B16 audit) what the hex count alone let through: the phone panel's
 * Embed and GitHub icons (`color: black`, 1.1:1 in dark), the collapsed note's
 * chevron (`stroke="black"`), and tokens that exist nowhere, whose declaration
 * is dropped in both themes (`--affine-text-secondary` on the code line
 * numbers).
 *
 * ## How it counts
 *
 * A raw colour in a shipped file of the chrome: a `#hex`, an `rgb(`/`rgba(`
 * with a number in it, a `white` or `black` in a CSS declaration, a canvas
 * style or an SVG paint. Not counted: comments, a token's fallback
 * (`var(--x, #fff)`, `cssVarV2('x', '#fff')`: the token wins wherever the theme
 * is loaded), the inside of an SVG `mask` or `clipPath` (coverage, not paint).
 *
 * The baseline holds the EXACT count of each file, split in two:
 *
 * - `kept`: right as a literal, under one of the {@link REASONS}. A new literal
 *   is added here by hand, so its author names the reason in the diff.
 * - `debt`: wrong or dead, still there. It only shrinks: {@link DEBT} is
 *   lowered with it and never raised.
 */

const REASONS = new Set([
  // The slash menu's and the phone panel's previews: a white card by design.
  'menu picture',
  // Both values are written, the theme picks one.
  'light/dark pair',
  // It shows colours: hue wheel, checkerboard, thumb.
  'colour picker',
  // A table an import reads, never painted.
  'import data',
  // A third party's logo or status colour.
  'brand',
  // Printed or exported on white.
  'export',
  // Written into the document, or painted as its content.
  'document content',
  'readable in both themes',
  // The nearest token would visibly change light.
  'no token fits',
]);

/**
 * The literals still owed: the turbo painters, which paint a light page, and
 * the scale handle's corner, black in a data URI no token reaches.
 */
const DEBT = 8;

/**
 * Properties the chrome reads that neither the theme nor the library sets:
 * the host may, and each read carries its fallback.
 */
const HOST_PROPERTIES = new Set([
  // A host's own ring colour (`DESIGN.md`, The Focus Ring Rule).
  '--affine-focus-ring-color',
  // The room under the page's last block.
  '--affine-editor-bottom-padding',
]);

/** Sets properties for paper alone: a name found only here is not a token. */
const PRINT_SHEET = 'packages/affine/shared/src/utils/print-to-pdf.ts';

type Entry = { kept?: Record<string, number>; debt?: number };

const BASELINE = JSON.parse(
  readFileSync(join(HERE, '..', 'chrome-colours.baseline.json'), 'utf8')
) as Record<string, Entry>;

/**
 * Notation content outside `gfx/`: the icon picker's copies of the framework
 * senior-button glyphs, held to the originals by
 * `framework-glyph-parity.unit.spec.ts`.
 */
const NOTATION_COPIES =
  'packages/affine/components/src/icon-picker/framework-icons.ts';

/**
 * The chrome: `packages/affine` without `model` (the file format) and without
 * the notations of `gfx/`, whose colours are content under the
 * Standard-Fidelity Rule. A `gfx/` file that writes a stylesheet is a toolbar
 * or a panel, so it is chrome.
 */
function isChrome({ path, text }: SourceText): boolean {
  const file = toRepoRelative(path);
  if (!file.startsWith('packages/affine/') || file === NOTATION_COPIES) {
    return false;
  }
  if (file.startsWith('packages/affine/model/')) return false;
  return !file.startsWith('packages/affine/gfx/') || text.includes('css`');
}

const COMMENTS = /\/\*[\s\S]*?\*\/|(^|[^:'"`\w])\/\/.*$/gm;
const SVG_COVERAGE = /<(mask|clipPath)\b[\s\S]*?<\/\1>/g;
const VAR_FALLBACK =
  /\bvar\(\s*--[\w-]+\s*,(?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g;
const V2_FALLBACK =
  /\b(?:unsafe)?[cC][sS][sS]Var(?:V2)?\(\s*(['"`])[^'"`]+\1\s*,\s*(['"`])[^'"`]*\2\s*\)/g;
const COLOUR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(\s*[\d.]/g;
// `color: black`, `border: 1px solid white`, `fillStyle = 'black'`,
// `fill="white"`; not `var(--affine-white)`, `white-space`, `name: 'white'`.
const NAMED_COLOUR =
  /(?:color|background|border|outline|shadow|fill|stroke)[\w-]*\s*[:=]\s*['"]?[^;:'"`{}]*(?<![\w.-])(?:white|black)(?![\w-])/gi;

function countRawColours(source: string): number {
  const painted = source
    .replace(COMMENTS, '$1')
    .replace(SVG_COVERAGE, '')
    .replace(VAR_FALLBACK, 'var()')
    .replace(V2_FALLBACK, 'v2()');
  return [COLOUR, NAMED_COLOUR].reduce(
    (count, colour) => count + (painted.match(colour)?.length ?? 0),
    0
  );
}

const PROPERTY_READ =
  /(?:\bvar|getCssVariableColor)\(\s*['"]?(--affine-[\w-]*\w)(?![\w-]|\$)/g;
const PROPERTY_SET = /(--affine-[\w-]+)['"]?\s*(?::|,\s*[^)\s])/g;

const readProperties = (source: string) =>
  [...source.replace(COMMENTS, '$1').matchAll(PROPERTY_READ)].map(m => m[1]!);

/** `--x: …`, `'--x': …`, `setProperty('--x', …)`; not `var(--x, …)`. */
const setProperties = (source: string) =>
  [
    ...source
      .replace(COMMENTS, '$1')
      .replace(PROPERTY_READ, '')
      .matchAll(PROPERTY_SET),
  ].map(m => m[1]!);

const allowed = ({ kept = {}, debt = 0 }: Entry) =>
  Object.values(kept).reduce((sum, count) => sum + count, debt);

describe('dark chrome guard', () => {
  test('counts raw colours, not tokens, their fallbacks or comments', () => {
    expect(countRawColours(`color: #8e8d91;`)).toBe(1);
    expect(countRawColours(`box-shadow: 0 0 2px rgba(28,158,228,.3);`)).toBe(1);
    expect(countRawColours(`const url = 'https://x.y/#abc';`)).toBe(1);
    expect(countRawColours(`color: var(--affine-icon-color, #77757d);`)).toBe(
      0
    );
    expect(countRawColours(`color: var(--a, rgba(0, 0, 0, 0.1));`)).toBe(0);
    expect(countRawColours(`cssVarV2('icon/primary', '#77757d')`)).toBe(0);
    expect(countRawColours(`/* was #efeff0 */ // and #c0bfc1`)).toBe(0);
    expect(countRawColours('`rgba(${r}, ${g}, ${b}, ${a})`')).toBe(0);
  });

  test('counts white and black where they paint', () => {
    expect(countRawColours('EmbedIcon({ style: `color: black` })')).toBe(1);
    expect(countRawColours(`border: 1px solid white;`)).toBe(1);
    expect(countRawColours(`ctx.fillStyle = 'black';`)).toBe(1);
    expect(countRawColours(`<path fill="none" stroke="black" />`)).toBe(1);
    expect(countRawColours(`<rect fill="white"/><path fill="black"/>`)).toBe(2);
    expect(countRawColours(`color: var(--affine-white);`)).toBe(0);
    expect(countRawColours(`color: red; white-space: pre;`)).toBe(0);
    expect(
      countRawColours(`<clipPath id="a"><rect fill="white" /></clipPath>`)
    ).toBe(0);
  });

  test('tells a property read from one that is set', () => {
    const source = `--affine-a: 1px; { '--affine-b': 0 };
      el.style.setProperty('--affine-c', x);
      margin: var(--affine-d, 0) var( --affine-e);
      theme.getCssVariableColor('--affine-f');`;
    expect(setProperties(source)).toEqual([
      '--affine-a',
      '--affine-b',
      '--affine-c',
    ]);
    expect(readProperties(source)).toEqual([
      '--affine-d',
      '--affine-e',
      '--affine-f',
    ]);
    expect(readProperties('var(--affine-font-h-${level})')).toEqual([]);
  });

  test('every raw colour of the chrome is in the baseline, exactly', async () => {
    const counts = new Map(
      (await librarySources())
        .filter(isChrome)
        .map(
          ({ path, text }) =>
            [toRepoRelative(path), countRawColours(text)] as const
        )
    );
    const files = new Set([...counts.keys(), ...Object.keys(BASELINE)]);
    const drift = [...files]
      .map(
        file =>
          [file, allowed(BASELINE[file] ?? {}), counts.get(file) ?? 0] as const
      )
      .filter(([, expected, found]) => expected !== found)
      .map(([file, expected, found]) => `${file}: ${expected} -> ${found}`);

    expect(
      drift,
      'More: a raw colour stays light on a dark editor, use a theme token ' +
        '(`var(--affine-…)`, `cssVarV2(…)`), or add it under `kept` in ' +
        '`chrome-colours.baseline.json` with its reason. ' +
        'Fewer: lower the count there.'
    ).toEqual([]);
  });

  test('every kept colour has a known reason, and the debt only shrinks', () => {
    const entries = Object.values(BASELINE);
    const unknown = entries
      .flatMap(({ kept = {} }) => Object.keys(kept))
      .filter(reason => !REASONS.has(reason));

    expect(unknown).toEqual([]);
    expect(entries.reduce((sum, { debt = 0 }) => sum + debt, 0)).toBe(DEBT);
  });

  test('every --affine-* property the chrome reads exists', async () => {
    const sources = await librarySources();
    const known = new Set([
      ...Object.keys(combinedLightCssVariables),
      ...sources
        .filter(({ path }) => toRepoRelative(path) !== PRINT_SHEET)
        .flatMap(({ text }) => setProperties(text)),
      ...HOST_PROPERTIES,
    ]);
    const phantoms = sources.filter(isChrome).flatMap(({ path, text }) =>
      readProperties(text)
        .filter(property => !known.has(property))
        .map(property => `${toRepoRelative(path)}: ${property}`)
    );

    expect(
      phantoms,
      'No theme and no code sets this property: the declaration is dropped. ' +
        'Read the token that was meant.'
    ).toEqual([]);
  });
});
