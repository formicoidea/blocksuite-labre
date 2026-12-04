/**
 * Why this spec exists: a synced page (`affine:embed-synced-doc`) vanished
 * from the Markdown export. Its writers wrote something only under the
 * `embedSyncedDocMiddleware('content')` export AND when the page it shows was
 * loaded beside the exported one; any other export (the app's « Exporter »,
 * a headless store such as the labre connector's) wrote nothing at all
 * (Notion ticket 42c4341b, host workaround labre #1192).
 *
 * The block now falls back to the linked page card's own writer: same link
 * format, same `docLinkBaseUrl` / `title:<id>` configs, same degraded output
 * when the host sets no base URL. The HTML and plain-text writers had the same
 * gap and take the same fallback. The 'content' export of a loaded page is
 * unchanged (held by the `synced-doc` cases of markdown/html/plain-text specs).
 */
import {
  embedSyncedDocMiddleware,
  HtmlAdapter,
  MarkdownAdapter,
  PlainTextAdapter,
} from '@labre/affine-shared/adapters';
import type { BlockSnapshot, TransformerMiddleware } from '@labre/store';
import { describe, expect, test } from 'vitest';

import { createJob } from '../utils/create-job.js';
import { getProvider } from '../utils/get-provider.js';

const provider = getProvider();
const SHOWN = 'shownPageId';

const paragraph = (insert: string): BlockSnapshot => ({
  type: 'block',
  id: `block:${insert}`,
  flavour: 'affine:paragraph',
  props: {
    type: 'text',
    text: { '$blocksuite:internal:text$': true, delta: [{ insert }] },
  },
  children: [],
});

const embed = (flavour: string, style: string): BlockSnapshot => ({
  type: 'block',
  id: `block:${flavour}`,
  flavour,
  props: { index: 'a0', xywh: '[0,0,0,0]', rotate: 0, pageId: SHOWN, style },
  children: [],
});

const synced = () => embed('affine:embed-synced-doc', 'syncedDoc');
const linked = () => embed('affine:embed-linked-doc', 'horizontal');

const note = (children: BlockSnapshot[]): BlockSnapshot => ({
  type: 'block',
  id: 'block:note',
  flavour: 'affine:note',
  props: { xywh: '[0,0,800,95]', index: 'a0', hidden: false },
  children,
});

const host =
  (baseUrl?: string): TransformerMiddleware =>
  ({ adapterConfigs }) => {
    adapterConfigs.set(`title:${SHOWN}`, 'Annexe');
    if (baseUrl !== undefined) adapterConfigs.set('docLinkBaseUrl', baseUrl);
  };

async function markdown(
  block: BlockSnapshot,
  middlewares: TransformerMiddleware[]
) {
  const adapter = new MarkdownAdapter(createJob(middlewares), provider);
  const { file } = await adapter.fromBlockSnapshot({
    snapshot: note([paragraph('Avant.'), block, paragraph('Après.')]),
  });
  return file;
}

describe('synced page in the Markdown export', () => {
  test('is written as a link to the page it shows', async () => {
    expect(await markdown(synced(), [host('https://app.test/doc')])).toBe(
      `Avant.\n\n[Annexe](https://app.test/doc/${SHOWN})\n\nAprès.\n`
    );
  });

  test.each([['https://app.test/doc'], [''], [undefined]])(
    'is written exactly as a linked page card (docLinkBaseUrl %s)',
    async baseUrl => {
      expect(await markdown(synced(), [host(baseUrl)])).toBe(
        await markdown(linked(), [host(baseUrl)])
      );
    }
  );

  test("falls back to the link under the 'content' export when the page is not loaded", async () => {
    expect(
      await markdown(synced(), [
        host('https://app.test/doc'),
        embedSyncedDocMiddleware('content'),
      ])
    ).toBe(`Avant.\n\n[Annexe](https://app.test/doc/${SHOWN})\n\nAprès.\n`);
  });
});

describe('synced page in the HTML and plain-text exports', () => {
  test('HTML writes the linked card anchor', async () => {
    const adapter = new HtmlAdapter(
      createJob([host('https://app.test/doc')]),
      provider
    );
    const { file } = await adapter.fromBlockSnapshot({
      snapshot: note([synced()]),
    });
    expect(file).toContain(
      `<a href="https://app.test/doc/${SHOWN}">Annexe</a>`
    );
  });

  test('plain text writes the linked card line', async () => {
    const adapter = new PlainTextAdapter(
      createJob([host('https://app.test/doc')]),
      provider
    );
    const { file } = await adapter.fromBlockSnapshot({
      snapshot: note([synced()]),
    });
    expect(file).toBe(`Annexe: https://app.test/doc/${SHOWN}\n`);
  });
});
