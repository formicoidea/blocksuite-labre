/**
 * A doc link written with no `docLinkBaseUrl` (the host set none) writes the
 * title alone, never an empty link.
 *
 * Would have caught #806: after #807 made the inline reference's HTML write
 * its title alone, the linked doc card still wrote `<a href="">` (HTML),
 * `[Title]()` (Markdown) and `Title: ` (plain text), and the inline
 * reference still wrote `[Title]()` in Markdown. With a base set, every
 * output keeps its link, unchanged.
 *
 * The last case is a guard on why dropping `[Title]()` loses nothing: it
 * never re-imported as a reference or a link, only as plain text.
 */
import {
  HtmlAdapter,
  MarkdownAdapter,
  PlainTextAdapter,
} from '@labre/affine-shared/adapters';
import type { BlockSnapshot, TransformerMiddleware } from '@labre/store';
import { describe, expect, test } from 'vitest';

import { createJob } from '../utils/create-job.js';
import { getProvider } from '../utils/get-provider.js';

const provider = getProvider();
const PAGE = 'deadbeef';
const BASE = 'https://app.test/doc';

const titled =
  (base?: string): TransformerMiddleware =>
  ({ adapterConfigs }) => {
    adapterConfigs.set(`title:${PAGE}`, 'Roadmap');
    if (base !== undefined) adapterConfigs.set('docLinkBaseUrl', base);
  };

const note = (children: BlockSnapshot[]): BlockSnapshot => ({
  type: 'block',
  id: 'note',
  flavour: 'affine:note',
  props: { xywh: '[0,0,800,95]', index: 'a0', hidden: false },
  children,
});

const card = (): BlockSnapshot => ({
  type: 'block',
  id: 'card',
  flavour: 'affine:embed-linked-doc',
  props: {
    index: 'a0',
    xywh: '[0,0,0,0]',
    rotate: 0,
    pageId: PAGE,
    style: 'horizontal',
  },
  children: [],
});

const referenceParagraph = (): BlockSnapshot => ({
  type: 'block',
  id: 'p',
  flavour: 'affine:paragraph',
  props: {
    type: 'text',
    text: {
      '$blocksuite:internal:text$': true,
      delta: [
        { insert: 'See ' },
        {
          insert: ' ',
          attributes: { reference: { type: 'LinkedPage', pageId: PAGE } },
        },
      ],
    },
  },
  children: [],
});

async function markdown(block: BlockSnapshot, base?: string) {
  const adapter = new MarkdownAdapter(createJob([titled(base)]), provider);
  const { file } = await adapter.fromBlockSnapshot({ snapshot: note([block]) });
  return file;
}

async function html(block: BlockSnapshot, base?: string) {
  const adapter = new HtmlAdapter(createJob([titled(base)]), provider);
  const { file } = await adapter.fromBlockSnapshot({ snapshot: note([block]) });
  return file;
}

async function plainText(block: BlockSnapshot, base?: string) {
  const adapter = new PlainTextAdapter(createJob([titled(base)]), provider);
  const { file } = await adapter.fromBlockSnapshot({ snapshot: note([block]) });
  return file;
}

describe.each([[undefined], ['']])('no doc link base (%s) (#806)', base => {
  test('inline reference, Markdown: the title alone', async () => {
    expect(await markdown(referenceParagraph(), base)).toBe('See Roadmap\n');
  });

  test('linked doc card, HTML: the title alone, no link', async () => {
    const file = await html(card(), base);
    expect(file).toContain('Roadmap');
    expect(file).not.toContain('<a');
  });

  test('linked doc card, Markdown: the title alone', async () => {
    expect(await markdown(card(), base)).toBe('Roadmap\n');
  });

  test('linked doc card, plain text: the title alone', async () => {
    expect(await plainText(card(), base)).toBe('Roadmap\n');
  });
});

describe('with a doc link base, the link is unchanged (#806)', () => {
  const url = `${BASE}/${PAGE}`;

  test('inline reference, Markdown', async () => {
    expect(await markdown(referenceParagraph(), BASE)).toBe(
      `See [Roadmap](${url})\n`
    );
  });

  test('linked doc card, HTML', async () => {
    expect(await html(card(), BASE)).toContain(`<a href="${url}">Roadmap</a>`);
  });

  test('linked doc card, Markdown', async () => {
    expect(await markdown(card(), BASE)).toBe(`[Roadmap](${url})\n`);
  });

  test('linked doc card, plain text', async () => {
    expect(await plainText(card(), BASE)).toBe(`Roadmap: ${url}\n`);
  });
});

describe('what `[Title]()` reads back as (#806 guard)', () => {
  test('plain text: no reference, no link', async () => {
    const snapshot = await new MarkdownAdapter(
      createJob([titled()]),
      provider
    ).toSliceSnapshot({
      file: 'See [Roadmap]()',
      workspaceId: '',
      pageId: '',
    });
    const paragraph = snapshot!.content[0].children[0];
    const delta = (
      paragraph.props.text as {
        delta: { insert: string; attributes?: unknown }[];
      }
    ).delta;
    expect(delta.map(op => op.insert).join('')).toBe('See Roadmap');
    expect(delta.every(op => op.attributes === undefined)).toBe(true);
  });
});
