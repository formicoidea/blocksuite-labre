import { REFERENCE_NODE } from '@labre/affine/shared/consts';
import type { AffineTextAttributes } from '@labre/affine/shared/types';
import {
  OpenDocExtension,
  type OpenDocMode,
  ParseDocUrlExtension,
} from '@labre/affine/shared/services';
import {
  type DocLinkClickedEvent,
  RefNodeSlotsProvider,
} from '@labre/affine/inlines/reference';
import { Text } from '@labre/store';
import { beforeEach, describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';

import { deepQueryAll } from '../utils/deep-query.js';
import {
  addChildPage,
  CHILD,
  press,
  rootBlock,
  selectBlocks,
  selectOnCanvas,
  settle,
} from '../utils/doc-cards.js';
import { setupEditor } from '../utils/setup.js';

/**
 * How a page opens is chosen where it is linked: the right button (or the
 * context-menu key) on a reference, an internal link, a card or an embedded
 * view lists the host's modes, Ctrl/Cmd+click and the middle button ask for a
 * new tab, for a reader too.
 *
 * What it would have caught: the browser's menu on a reference (nothing but
 * « Copy »), a menu a reader does not get, the right button opening the page
 * behind the menu, two pages opened by one gesture, and the library's menu
 * taking the place of the browser's on ordinary text, its spelling included.
 */

const MODES: OpenDocMode[] = [
  'open-in-side-peek',
  'open-in-active-view',
  'open-in-new-tab',
];
const INTERNAL = 'https://labre.invalid/child';

const extensions = [
  OpenDocExtension({ items: MODES.map(type => ({ type })) }),
  ParseDocUrlExtension({
    parseDocUrl: url => (url === INTERNAL ? { docId: CHILD } : undefined),
  }),
];

let opened: [pageId: string, mode: OpenDocMode | undefined][];
let ids: Record<'text' | 'reference' | 'card' | 'view', string>;

const listen = () => {
  opened = [];
  const sub = window.editor.std
    .get(RefNodeSlotsProvider)
    .docLinkClicked.subscribe(({ pageId, openMode }: DocLinkClickedEvent) =>
      opened.push([pageId, openMode])
    );
  return () => sub.unsubscribe();
};

const block = (id: string) =>
  document.querySelector<HTMLElement>(`[data-block-id="${id}"]`)!;

const surfaces: [name: string, el: () => HTMLElement][] = [
  ['a reference', () => document.querySelector('.affine-reference')!],
  [
    'an internal link',
    () => document.querySelector(`affine-link a[href="${INTERNAL}"]`)!,
  ],
  ['a card', () => block(ids.card)],
  ['an embedded view', () => block(ids.view)],
];

const items = () =>
  deepQueryAll(document, '.affine-menu-button[data-testid^="open-in-"]');
const entries = () => items().map(item => item.dataset.testid);
const entry = (mode: OpenDocMode) =>
  items().find(item => item.dataset.testid === mode)!;

/** Whether the browser keeps its own menu for the gesture. */
const browserMenu = async (gesture: () => Promise<void>) => {
  // An event the library answers stops before the window.
  let kept = false;
  const record = (event: Event) => {
    kept = !event.defaultPrevented;
    // Never a native menu over a run with a window.
    event.preventDefault();
  };
  window.addEventListener('contextmenu', record);
  try {
    await gesture();
  } finally {
    window.removeEventListener('contextmenu', record);
  }
  return kept;
};

describe.each([
  ['a writer', false],
  ['a reader', true],
])('in a page, for %s', (_name, readonly) => {
  beforeEach(async () => {
    const cleanup = await setupEditor('page', extensions);
    rootBlock().std.event.active = true;
    addChildPage();
    const { doc } = window;
    const note = doc.addBlock('affine:note', {}, doc.root!.id);
    ids = {
      text: doc.addBlock(
        'affine:paragraph',
        {
          text: new Text([
            { insert: 'ordinary words ' },
            { insert: 'inside', attributes: { link: INTERNAL } },
            { insert: ' and ' },
            { insert: 'outside', attributes: { link: 'https://example.org' } },
          ]),
        },
        note
      ),
      reference: doc.addBlock(
        'affine:paragraph',
        {
          text: new Text<AffineTextAttributes>([
            {
              insert: REFERENCE_NODE,
              attributes: { reference: { type: 'LinkedPage', pageId: CHILD } },
            },
          ]),
        },
        note
      ),
      card: doc.addBlock(
        'affine:embed-linked-doc',
        { pageId: CHILD, style: 'horizontal' },
        note
      ),
      view: doc.addBlock('affine:embed-synced-doc', { pageId: CHILD }, note),
    };
    doc.readonly = readonly;
    await settle(300);
    const stop = listen();
    return () => {
      stop();
      cleanup();
    };
  });

  test.each(surfaces)(
    'the right click on %s lists the modes',
    async (_n, el) => {
      await userEvent.click(el(), { button: 'right' });
      await settle();
      expect(entries()).toEqual(MODES);
      expect(opened).toEqual([]);

      await userEvent.click(entry('open-in-side-peek'));
      await settle();
      expect(opened).toEqual([[CHILD, 'open-in-side-peek']]);
      expect(entries()).toEqual([]);
    }
  );

  test.each(surfaces)('%s opens once in a new tab', async (_n, el) => {
    await userEvent.click(el(), { button: 'middle' });
    await userEvent.click(el(), { modifiers: ['ControlOrMeta'] });
    await settle();
    expect(opened).toEqual([
      [CHILD, 'open-in-new-tab'],
      [CHILD, 'open-in-new-tab'],
    ]);
  });

  test('a plain click on a reference keeps the default of the host', async () => {
    await userEvent.click(surfaces[0]![1]());
    await settle();
    expect(opened).toEqual([[CHILD, undefined]]);
  });

  test('ordinary text and a web link keep the browser menu', async () => {
    const text = block(ids.text);
    const web = text.querySelector('a[href^="https://example.org"]')!;
    for (const [el, options] of [
      [text.querySelector('v-text')!, { position: { x: 5, y: 5 } }],
      [web, {}],
    ] as const) {
      const kept = await browserMenu(() =>
        userEvent.click(el, { button: 'right', ...options })
      );
      expect(kept).toBe(true);
      await settle();
      expect(entries()).toEqual([]);
    }
  });

  test.skipIf(readonly)(
    'the menu key answers for a selected card',
    async () => {
      await selectBlocks(ids.card);
      const kept = await browserMenu(() => press('{ContextMenu}'));
      expect(kept).toBe(false);
      expect(entries()).toEqual(MODES);
    }
  );
});

describe('on a canvas', () => {
  let card: string;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless', extensions);
    addChildPage();
    const { doc } = window;
    card = doc.addBlock(
      'affine:embed-linked-doc',
      { pageId: CHILD, style: 'vertical', xywh: '[0,0,364,390]' },
      doc.getModelsByFlavour('affine:surface')[0]!.id
    );
    await settle(500);
    const stop = listen();
    return () => {
      stop();
      cleanup();
    };
  });

  test('the right click on a card lists the modes', async () => {
    await selectOnCanvas(card);
    await userEvent.click(block(card), { button: 'right' });
    await settle();
    expect(entries()).toEqual(MODES);
    await userEvent.click(entry('open-in-active-view'));
    await settle();
    expect(opened).toEqual([[CHILD, 'open-in-active-view']]);
  });

  test('the menu key answers for the selected card', async () => {
    await selectOnCanvas(card);
    const kept = await browserMenu(() => press('{ContextMenu}'));
    expect(kept).toBe(false);
    expect(entries()).toEqual(MODES);
  });

  test('the middle button opens the card in a new tab', async () => {
    await userEvent.click(block(card), { button: 'middle' });
    await settle();
    expect(opened).toEqual([[CHILD, 'open-in-new-tab']]);
  });
});
