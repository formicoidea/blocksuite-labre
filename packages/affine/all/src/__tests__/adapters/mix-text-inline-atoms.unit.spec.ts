/**
 * Why this spec exists (issue #787): the clipboard writes `text/plain` with
 * the MixTextAdapter (`PlainTextClipboardConfig`, `affine/foundation`), which
 * joined the stored characters of each delta and never asked the registered
 * inline plain-text matchers. Every embed atom stores a single space, so an
 * inline latex, a doc reference or a host's own atom (labre's
 * property mention, #786) copied as a blank — `Note : <atom>` pasted as
 * `"Note :  "`. (The `text/html` part asks its matchers; its own gaps, the
 * inline latex and a reference with no base, are #805.) A table, which MixText had no rule for, copied as nothing at all.
 *
 * What it would have caught: a copy that reads `delta.insert` instead of the
 * matchers, a host matcher (`InlineDeltaToPlainTextAdapterExtension`) the
 * copy never consults, and a table dropped from the copy. The plain-text
 * export already wrote all of them; the copy now writes the same words.
 *
 * Two exceptions it holds: a link copies as its text alone (the export's
 * "text: url" made an auto-linked URL copy as "https://x: https://x"; the
 * `text/html` part carries the link), and a reference with no doc link base
 * (none of the library's clipboard middlewares sets one) copies as its title,
 * never as "Title:".
 *
 * A mention is not covered: the clipboard hands adapters the store provider,
 * which does not see the view's UserProvider, so a mention matcher could
 * only write "@Unknown Member" for a known member (follow-up of #787).
 */
import {
  InlineDeltaToPlainTextAdapterExtension,
  MixTextAdapter,
} from '@labre/affine-shared/adapters';
import { Container } from '@labre/global/di';
import type { BlockSnapshot, TransformerMiddleware } from '@labre/store';
import { describe, expect, test } from 'vitest';

import { createJob } from '../utils/create-job.js';
import { testStoreExtensions } from '../utils/store.js';

type Delta = { insert: string; attributes?: Record<string, unknown> };

function paragraph(delta: Delta[]): BlockSnapshot {
  return {
    type: 'block',
    id: `p:${delta.map(d => d.insert).join('')}`,
    flavour: 'affine:paragraph',
    props: {
      type: 'text',
      text: { '$blocksuite:internal:text$': true, delta },
    },
    children: [],
  };
}

const cell = (insert: string) => ({
  text: { '$blocksuite:internal:text$': true, delta: [{ insert }] },
});

const table: BlockSnapshot = {
  type: 'block',
  id: 'table',
  flavour: 'affine:table',
  props: {
    rows: {
      r0: { rowId: 'r0', order: 'a0' },
      r1: { rowId: 'r1', order: 'a1' },
    },
    columns: {
      c0: { columnId: 'c0', order: 'a0' },
      c1: { columnId: 'c1', order: 'a1' },
    },
    cells: {
      'r0:c0': cell('Role'),
      'r0:c1': cell('Owner'),
      'r1:c0': cell('Approve'),
      'r1:c1': cell('Ana'),
    },
  },
  children: [],
};

/** The store extensions every editor mounts, plus what a host adds. */
function providerWith(...extra: { setup: (c: Container) => void }[]) {
  const container = new Container();
  testStoreExtensions.forEach(ext => ext.setup(container));
  extra.forEach(ext => ext.setup(container));
  return container.provider();
}

async function copied(
  content: BlockSnapshot[],
  provider = providerWith(),
  middlewares: TransformerMiddleware[] = []
) {
  const adapter = new MixTextAdapter(createJob(middlewares), provider);
  const result = await adapter.fromSliceSnapshot({
    snapshot: { type: 'slice', workspaceId: 'w', pageId: 'p', content },
  });
  return result.file;
}

describe('text/plain copy of inline atoms (#787)', () => {
  test('an inline latex copies as its formula', async () => {
    const text = await copied([
      paragraph([
        { insert: 'Energy: ' },
        { insert: ' ', attributes: { latex: 'E=mc^2' } },
      ]),
    ]);
    expect(text).toBe('Energy: E=mc^2');
  });

  test('a doc reference with no doc link base copies as its title', async () => {
    const titles: TransformerMiddleware = ({ adapterConfigs }) => {
      adapterConfigs.set('title:deadbeef', 'Roadmap');
    };
    const text = await copied(
      [
        paragraph([
          { insert: 'See ' },
          {
            insert: ' ',
            attributes: {
              reference: { type: 'LinkedPage', pageId: 'deadbeef' },
            },
          },
        ]),
      ],
      providerWith(),
      [titles]
    );
    expect(text).toBe('See Roadmap');
  });

  test('a linked word and an auto-linked URL copy as their text alone', async () => {
    const text = await copied([
      paragraph([
        { insert: 'click ' },
        { insert: 'here', attributes: { link: 'https://example.com/a' } },
        { insert: ' or ' },
        {
          insert: 'https://example.com/b',
          attributes: { link: 'https://example.com/b' },
        },
      ]),
    ]);
    expect(text).toBe('click here or https://example.com/b');
  });

  test('a doc reference copies as its title and link where a host sets a base', async () => {
    const titles: TransformerMiddleware = ({ adapterConfigs }) => {
      adapterConfigs.set('title:deadbeef', 'Roadmap');
      adapterConfigs.set('docLinkBaseUrl', 'https://example.com');
    };
    const text = await copied(
      [
        paragraph([
          { insert: 'See ' },
          {
            insert: ' ',
            attributes: {
              reference: { type: 'LinkedPage', pageId: 'deadbeef' },
            },
          },
        ]),
      ],
      providerWith(),
      [titles]
    );
    expect(text).toBe('See Roadmap: https://example.com/deadbeef');
  });

  test("a host's atom copies through its registered matcher", async () => {
    const hostAtom = InlineDeltaToPlainTextAdapterExtension({
      name: 'host-property',
      match: delta => !!delta.attributes?.['host-property' as never],
      toAST: () => ({ content: 'Q3 budget' }),
    });
    const text = await copied(
      [
        paragraph([
          { insert: 'Note : ' },
          { insert: ' ', attributes: { 'host-property': 'p1' } },
        ]),
      ],
      providerWith(hostAtom)
    );
    expect(text).toBe('Note : Q3 budget');
  });

  test('plain text is unchanged', async () => {
    expect(await copied([paragraph([{ insert: 'aaa' }])])).toBe('aaa');
  });

  test('a whole table copies as its cells, between its neighbours', async () => {
    const text = await copied([
      paragraph([{ insert: 'before' }]),
      table,
      paragraph([{ insert: 'after' }]),
    ]);
    const lines = text.split('\n');
    expect(lines[0]).toBe('before');
    expect(lines.at(-1)).toBe('after');
    const grid = lines.slice(1, -1).join('\n');
    expect(
      ['Role', 'Owner', 'Approve', 'Ana'].filter(w => !grid.includes(w))
    ).toEqual([]);
  });
});
