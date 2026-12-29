import { describe, expect, test } from 'vitest';

import { isSameFontFamily, wrapFontFamily } from '../utils/font.js';

// Surface fonts are registered under a namespaced family name.
const FAMILY = 'blocksuite:surface:Inter';

const QUOTED = `"${FAMILY}"`;

const fontFace = (family: string) => ({ family }) as FontFace;

test('a stored family is quoted and falls back to sans-serif, once', () => {
  expect(wrapFontFamily(FAMILY)).toBe(`${QUOTED}, sans-serif`);
});

describe('isSameFontFamily', () => {
  // The registered `FontFace.family` may keep the quotes the font loader adds,
  // while models store the family unquoted. Matching used to branch on
  // `IS_FIREFOX`, so every other browser matched nothing and the font style
  // menu rendered empty.
  test('matches a quoted font face against the unquoted family stored on models', () => {
    expect(isSameFontFamily(FAMILY)(fontFace(QUOTED))).toBe(true);
  });

  test('matches regardless of which side carries the quotes', () => {
    expect(isSameFontFamily(FAMILY)(fontFace(FAMILY))).toBe(true);
    expect(isSameFontFamily(QUOTED)(fontFace(FAMILY))).toBe(true);
    expect(isSameFontFamily(QUOTED)(fontFace(QUOTED))).toBe(true);
  });

  test('still discriminates different families', () => {
    expect(isSameFontFamily(FAMILY)(fontFace('"Inter"'))).toBe(false);
    expect(isSameFontFamily(FAMILY)(fontFace('Kalam'))).toBe(false);
  });
});
