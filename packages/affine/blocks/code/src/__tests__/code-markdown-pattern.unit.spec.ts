/**
 * Code fence language with a hyphen — issue #766, upstream AFFiNE#15943.
 *
 * Typing ```` ``` ```` + a language + space turns a paragraph into a code
 * block. The matcher only accepted `[a-zA-Z0-9]`, so a fence naming a
 * hyphenated language (`ts-tags`, `objective-c`, both shiki ids) stayed a
 * paragraph. The spec reads the pattern the extension registers, the one the
 * inline editor actually runs, rather than a copy of the regex.
 */
import { Container } from '@labre/global/di';
import { bundledLanguagesInfo } from 'shiki';
import { describe, expect, it } from 'vitest';

import { CodeBlockMarkdownExtension } from '../markdown.js';

function registeredPattern(): RegExp {
  const container = new Container();
  CodeBlockMarkdownExtension.setup(container);
  return container.provider().get(CodeBlockMarkdownExtension.identifier)
    .pattern;
}

describe('code block markdown shortcut', () => {
  const pattern = registeredPattern();

  it.each([
    ['```ts-tags ', 'ts-tags'],
    ['```objective-c ', 'objective-c'],
    ['```ts ', 'ts'],
    ['``` ', ''],
  ])('turns %j into a code block in %j', (typed, language) => {
    expect(typed.match(pattern)?.[1]).toBe(language);
  });

  it('names hyphenated languages shiki actually bundles', () => {
    const ids = bundledLanguagesInfo.map(info => info.id);
    expect(ids).toEqual(expect.arrayContaining(['ts-tags', 'objective-c']));
  });

  it('refuses a fence followed by more than a language', () => {
    expect('```ts x '.match(pattern)).toBeNull();
  });
});
