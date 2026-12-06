/**
 * Why this spec exists (issue #787): copying a range of table cells wrote
 * each cell with `text.toString()`, its stored characters, so an inline
 * latex in a cell copied as the single space its atom stores;
 * and the `text/html` entry put that text raw inside `<td>`, so a cell whose
 * prose read "<b>x</b>" or "<img onerror=…>" became markup wherever the copy
 * was pasted.
 *
 * What it would have caught: a cell read without the inline plain-text
 * matchers, a link in a cell copied as the export's "text: url", a doc
 * reference in a cell written without the titles a whole-table copy gets,
 * and a cell's text written into the HTML table unescaped.
 */
import { InlineDeltaToPlainTextAdapterExtension } from '@labre/affine-shared/adapters';
import {
  UserProvider,
  UserServiceExtension,
} from '@labre/affine-shared/services';
import { Container } from '@labre/global/di';
import { ClipboardAdapterProvider } from '@labre/std';
import { signal } from '@preact/signals-core';
import { describe, expect, test } from 'vitest';

import { cellRangeClipboardItems } from '../copy-cells.js';

// The inline latex's own matcher lives in a package the table does not
// depend on; this one writes what it writes (the formula).
const latex = InlineDeltaToPlainTextAdapterExtension({
  name: 'inlineLatex',
  match: delta => !!delta.attributes?.latex,
  toAST: delta => ({ content: delta.attributes?.latex ?? delta.insert }),
});

// Stands in for `@labre/affine-inline-link`'s export matcher ("text: url"),
// which a copy must skip: a link copies as its text alone.
const link = InlineDeltaToPlainTextAdapterExtension({
  name: 'link',
  match: delta => !!delta.attributes?.link,
  toAST: delta => ({
    content: `${delta.insert}: ${delta.attributes?.link ?? ''}`,
  }),
});

// Stands in for `@labre/affine-inline-reference`'s matcher: the title the
// configs hold for the doc.
const reference = InlineDeltaToPlainTextAdapterExtension({
  name: 'reference',
  match: delta => !!delta.attributes?.reference,
  toAST: (delta, context) => ({
    content:
      context.configs.get(`title:${delta.attributes?.reference?.pageId}`) ?? '',
  }),
});

function provider() {
  const container = new Container();
  latex.setup(container);
  link.setup(container);
  reference.setup(container);
  return container.provider();
}

const noConfigs = new Map<string, string>();

describe('copy of a range of table cells', () => {
  test('a latex in a cell copies as its formula, not a blank', () => {
    const { text, html } = cellRangeClipboardItems(provider(), noConfigs, [
      [[{ insert: 'Law' }], [{ insert: ' ', attributes: { latex: 'E=mc^2' } }]],
      [[{ insert: 'Empty' }], undefined],
    ]);
    expect(text).toBe('Law\tE=mc^2\nEmpty\t');
    expect(html).toContain('>E=mc^2</td>');
  });

  test('a linked word and an auto-linked URL copy as their text alone', () => {
    const url = 'https://example.com/b';
    const { text } = cellRangeClipboardItems(provider(), noConfigs, [
      [
        [{ insert: 'here', attributes: { link: 'https://example.com/a' } }],
        [{ insert: url, attributes: { link: url } }],
      ],
    ]);
    expect(text).toBe(`here\t${url}`);
  });

  test('a doc reference in a cell copies as the title its configs hold', () => {
    const { text } = cellRangeClipboardItems(
      provider(),
      new Map([['title:deadbeef', 'Roadmap']]),
      [
        [
          [
            { insert: 'See ' },
            {
              insert: ' ',
              attributes: {
                reference: { type: 'LinkedPage', pageId: 'deadbeef' },
              },
            },
          ],
        ],
      ]
    );
    expect(text).toBe('See Roadmap');
  });

  test("a cell's markup-looking text is escaped in text/html", () => {
    const { text, html } = cellRangeClipboardItems(provider(), noConfigs, [
      [[{ insert: '<b>x</b> & "y"' }]],
    ]);
    expect(text).toBe('<b>x</b> & "y"');
    expect(html).toContain('>&lt;b&gt;x&lt;/b&gt; &amp; &quot;y&quot;</td>');
    expect(html).not.toContain('<b>');
  });
});

/**
 * #795: the table's range copy built its converter with the store's
 * provider, which never sees a service the host registers on the editor
 * side, so a mention in a cell could not name its member. The range copy now
 * takes the clipboard's `ClipboardAdapterProvider`: matchers from the store,
 * single services from the editor. The real mention matcher is held by
 * affine/all `mention-clipboard.unit.spec.ts`; this stand-in reads the
 * `UserProvider` the same way, through the provider it is handed.
 */
describe('#795 a mention in a copied cell names its member', () => {
  const mention = InlineDeltaToPlainTextAdapterExtension({
    name: 'mention',
    match: delta => !!delta.attributes?.mention,
    toAST: (delta, _context, provider) => {
      const member = delta.attributes?.mention?.member ?? '';
      const info = provider
        ?.getOptional(UserProvider)
        ?.userInfo$(member)
        .peek();
      return { content: info && !info.removed ? `@${info.name}` : '@?' };
    },
  });
  const users = UserServiceExtension({
    userInfo$: id => signal(id === 'u1' ? { id: 'u1', name: 'Ana' } : null),
    isLoading$: () => signal(false),
    error$: () => signal(null),
    revalidateUserInfo: () => {},
  });

  /** Store container (parent) and editor container (child), as BlockStdScope builds them. */
  function scopes() {
    const store = new Container();
    mention.setup(store);
    const storeProvider = store.provider();
    const view = new Container();
    users.setup(view);
    return {
      storeProvider,
      viewProvider: view.provider(undefined, storeProvider),
    };
  }

  const cells = [
    [
      [
        { insert: 'Ping ' },
        { insert: ' ', attributes: { mention: { member: 'u1' } } },
      ],
    ],
  ];

  test('through the clipboard provider: the host user service is reached', () => {
    const { storeProvider, viewProvider } = scopes();
    const { text, html } = cellRangeClipboardItems(
      new ClipboardAdapterProvider(viewProvider, storeProvider),
      noConfigs,
      cells
    );
    expect(text).toBe('Ping @Ana');
    expect(html).toContain('>Ping @Ana</td>');
  });

  test('the store provider alone cannot see it (the old path)', () => {
    const { storeProvider } = scopes();
    const { text } = cellRangeClipboardItems(storeProvider, noConfigs, cells);
    expect(text).toBe('Ping @?');
  });
});
