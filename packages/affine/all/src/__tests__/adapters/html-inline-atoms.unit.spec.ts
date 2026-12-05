/**
 * Why this spec exists (issue #805, seen at the Labre recette of 4.8.0): the
 * clipboard writes `text/html` with the HtmlAdapter. An inline latex stores a
 * single space and had no HTML matcher, so a copied formula pasted as blanks;
 * a doc reference with no doc link base (the library's clipboard sets none)
 * was written `<a href="">Title</a>`, a link to nowhere.
 *
 * What it would have caught: a latex matcher missing from the HTML adapter,
 * and a reference that wraps its title in a link whatever its URL. The same
 * words as `text/plain` (#787): the formula, the title, and the link only
 * where a host gives a base.
 */
import { HtmlAdapter } from '@labre/affine-shared/adapters';
import type { BlockSnapshot, TransformerMiddleware } from '@labre/store';
import { describe, expect, test } from 'vitest';

import { createJob } from '../utils/create-job.js';
import { getProvider } from '../utils/get-provider.js';

type Delta = { insert: string; attributes?: Record<string, unknown> };

const provider = getProvider();

function paragraph(delta: Delta[]): BlockSnapshot {
  return {
    type: 'block',
    id: 'p',
    flavour: 'affine:paragraph',
    props: {
      type: 'text',
      text: { '$blocksuite:internal:text$': true, delta },
    },
    children: [],
  };
}

const reference: Delta = {
  insert: ' ',
  attributes: { reference: { type: 'LinkedPage', pageId: 'deadbeef' } },
};

async function copiedHtml(
  delta: Delta[],
  middlewares: TransformerMiddleware[] = []
) {
  const adapter = new HtmlAdapter(createJob(middlewares), provider);
  const result = await adapter.fromSliceSnapshot({
    snapshot: {
      type: 'slice',
      workspaceId: 'w',
      pageId: 'p',
      content: [paragraph(delta)],
    },
  });
  return result.file;
}

const titled =
  (base?: string): TransformerMiddleware =>
  ({ adapterConfigs }) => {
    adapterConfigs.set('title:deadbeef', 'Roadmap');
    if (base) adapterConfigs.set('docLinkBaseUrl', base);
  };

describe('text/html copy of inline atoms (#805)', () => {
  test('an inline latex copies as its formula', async () => {
    const html = await copiedHtml([
      { insert: 'Energy: ' },
      { insert: ' ', attributes: { latex: 'E=mc^2' } },
      { insert: ' end' },
    ]);
    expect(html).toContain('Energy: E=mc^2 end');
  });

  test('a formula is escaped, never read as markup', async () => {
    const html = await copiedHtml([
      { insert: ' ', attributes: { latex: 'a<b>&c</b>' } },
    ]);
    expect(html).not.toContain('<b>');
    expect(html).toContain('&#x26;c');
  });

  test('a doc reference with no doc link base copies as its title, no link', async () => {
    const html = await copiedHtml([{ insert: 'See ' }, reference], [titled()]);
    expect(html).toContain('See Roadmap');
    expect(html).not.toContain('<a');
  });

  test('a doc reference links to its doc where a host sets a base', async () => {
    const html = await copiedHtml(
      [{ insert: 'See ' }, reference],
      [titled('https://example.com/doc')]
    );
    expect(html).toContain(
      '<a href="https://example.com/doc/deadbeef">Roadmap</a>'
    );
  });
});
