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
 *
 * An internal link edited in place opening the page it led to before, and
 * « Copy » out of reach of a reader who selected text around a link.
 *
 * And a host that declared no mode finding its clicks changed: what each
 * surface answered before the modes is pinned below, gesture by gesture.
 */

const MODES: OpenDocMode[] = [
  'open-in-side-peek',
  'open-in-active-view',
  'open-in-new-tab',
];
const INTERNAL = 'https://labre.invalid/child';
const OTHER = 'https://labre.invalid/other';
const WEB = 'https://example.org';

const parseDocUrl = ParseDocUrlExtension({
  parseDocUrl: url =>
    ({ [INTERNAL]: { docId: CHILD }, [OTHER]: { docId: 'doc:other' } })[url],
});
const extensions = [
  OpenDocExtension({ items: MODES.map(type => ({ type })) }),
  parseDocUrl,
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

/** The first words in `el`. */
const wordsOf = (el: Element) =>
  document
    .createTreeWalker(el, NodeFilter.SHOW_TEXT, node =>
      node.textContent?.trim()
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_SKIP
    )
    .nextNode()!;

/** A page with the four surfaces, and ordinary words beside them. */
const addSurfaces = () => {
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
};

describe.each([
  ['a writer', false],
  ['a reader', true],
])('in a page, for %s', (_name, readonly) => {
  beforeEach(async () => {
    const cleanup = await setupEditor('page', extensions);
    rootBlock().std.event.active = true;
    addChildPage();
    addSurfaces();
    window.doc.readonly = readonly;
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

  // A plain click in the app leaves the reference selected, one character
  // long: that is no text to copy.
  test('a reference selected by itself still lists the modes', async () => {
    const reference = surfaces[0]![1]();
    document.getSelection()!.selectAllChildren(reference.closest('v-element')!);
    await settle();
    expect(
      await browserMenu(() => userEvent.click(reference, { button: 'right' }))
    ).toBe(false);
    await settle();
    expect(entries()).toEqual(MODES);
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

  test.each<[from: string, wide: boolean]>([
    ['the words before a link', true],
    ['the link itself', false],
  ])('a right click on text selected from %s', async (_n, wide) => {
    const link = surfaces[1]![1]();
    const words = wordsOf(link);
    const length = words.textContent!.length;
    const from = wide ? wordsOf(block(ids.text)) : words;
    document.getSelection()!.setBaseAndExtent(from, 0, words, length);
    await settle();
    expect(
      await browserMenu(() => userEvent.click(link, { button: 'right' }))
    ).toBe(wide);
    await settle();
    expect(entries()).toEqual(wide ? [] : MODES);
  });

  test.skipIf(readonly)(
    'the menu key answers for a selected card',
    async () => {
      await selectBlocks(ids.card);
      const kept = await browserMenu(() => press('{ContextMenu}'));
      expect(kept).toBe(false);
      expect(entries()).toEqual(MODES);

      await press('{Escape}');
      expect(entries()).toEqual([]);
      expect(window.editor.std.selection.value).toMatchObject([
        { type: 'block', blockId: ids.card },
      ]);
    }
  );

  test.skipIf(readonly)(
    'Escape gives an internal link its caret back',
    async () => {
      const link = surfaces[1]![1]();
      const words = wordsOf(link);
      window.editor.host!.focus();
      document.getSelection()!.collapse(words, 3);
      await settle();
      const trigger = document.activeElement;
      expect(trigger).not.toBe(document.body);
      expect(await browserMenu(() => press('{ContextMenu}'))).toBe(false);
      expect(entries()).toEqual(MODES);
      await press('{Escape}');
      expect(entries()).toEqual([]);
      const { anchorNode, anchorOffset } = document.getSelection()!;
      expect(document.activeElement).toBe(trigger);
      expect(link.contains(anchorNode)).toBe(true);
      expect(anchorOffset).toBe(3);
    }
  );

  // The handler of the `<a>` once opened the page before the drag was seen.
  test('a Ctrl/Cmd+click that ends a drag opens nothing', async () => {
    const link = surfaces[1]![1]();
    const at = { bubbles: true, composed: true, cancelable: true };
    link.dispatchEvent(new PointerEvent('pointerdown', { ...at, clientX: 10 }));
    const click = new MouseEvent('click', {
      ...at,
      clientX: 60,
      ctrlKey: true,
      detail: 1,
    });
    link.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(opened).toEqual([]);
  });
});

describe.each([
  ['declared', extensions],
  ['undeclared', [parseDocUrl]],
])('a link edited in place, modes %s', (_name, exts) => {
  test.each<[name: string, before: string, after: string, pages: string[]]>([
    ['one page to another', INTERNAL, OTHER, ['doc:other']],
    ['the web to a page', WEB, INTERNAL, [CHILD]],
    ['a page to the web', INTERNAL, WEB, []],
  ])('from %s', async (_n, before, after, pages) => {
    const cleanup = await setupEditor('page', exts);
    const stay = (event: Event) => event.preventDefault();
    window.addEventListener('click', stay);
    let stop = () => {};
    try {
      addChildPage();
      const { doc } = window;
      const note = doc.addBlock('affine:note', {}, doc.root!.id);
      const text = new Text<AffineTextAttributes>([
        { insert: 'a link', attributes: { link: before } },
      ]);
      const id = doc.addBlock('affine:paragraph', { text }, note);
      await settle(300);
      stop = listen();
      const link = () => block(id).querySelector('affine-link a')!;
      // Its toolbar asks where the link leads.
      await userEvent.hover(link());
      await settle(800);
      const edited = link().closest('affine-link');
      text.format(0, text.length, { link: after });
      await settle();
      // The same element: nothing kept from the first address may survive.
      expect(link().closest('affine-link')).toBe(edited);
      await userEvent.click(link());
      await settle();
      expect(opened.map(([page]) => page)).toEqual(pages);
    } finally {
      stop();
      window.removeEventListener('click', stay);
      cleanup();
    }
  });
});

describe.each<[string, typeof extensions, OpenDocMode | undefined]>([
  ['declared', extensions, 'open-in-new-tab'],
  ['undeclared', [parseDocUrl], undefined],
])('the page title in a toolbar, modes %s', (_name, exts, mode) => {
  test.each(['reference', 'card'])('of an aliased %s', async kind => {
    const cleanup = await setupEditor('page', exts);
    let stop = () => {};
    try {
      rootBlock().std.event.active = true;
      addChildPage();
      const { doc } = window;
      const note = doc.addBlock('affine:note', {}, doc.root!.id);
      const target = { pageId: CHILD, title: 'Another name' };
      const id =
        kind === 'card'
          ? doc.addBlock(
              'affine:embed-linked-doc',
              { ...target, style: 'horizontal' },
              note
            )
          : doc.addBlock(
              'affine:paragraph',
              {
                text: new Text<AffineTextAttributes>([
                  {
                    insert: REFERENCE_NODE,
                    attributes: {
                      reference: { type: 'LinkedPage', ...target },
                    },
                  },
                ]),
              },
              note
            );
      await settle(300);
      stop = listen();
      if (kind === 'card') await selectBlocks(id);
      else await userEvent.hover(block(id).querySelector('.affine-reference')!);
      await settle(800);
      const [title] = deepQueryAll(document, 'affine-linked-doc-title');
      const { open } = title as HTMLElement & {
        open: (event: MouseEvent) => void;
      };
      open(new MouseEvent('click', { ctrlKey: true }));
      open(new MouseEvent('click'));
      expect(opened).toEqual([
        [CHILD, mode],
        [CHILD, undefined],
      ]);
    } finally {
      stop();
      cleanup();
    }
  });
});

test('a base inside an embedded view keeps its own right click', async () => {
  const cleanup = await setupEditor('page', extensions);
  try {
    const child = addChildPage();
    const [note] = child.getModelsByFlavour('affine:note');
    const columns = [{ id: 'title', hide: false }];
    const filter = { type: 'group', op: 'and', conditions: [] };
    const base = child.addBlock(
      'affine:database',
      {
        columns: [],
        title: new Text('Plan'),
        views: [{ id: 't', name: 'T', mode: 'table', columns, filter }],
      } as never,
      note
    );
    child.addBlock('affine:paragraph', { text: new Text('Alpha') }, base);
    addSurfaces();
    await settle(500);
    const view = block(ids.view);
    const row = view.querySelector('affine-database data-view-table-row')!;
    expect(row).not.toBeNull();
    // Dispatched: a preview is inert to the pointer, not to the focus.
    const event = new PointerEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      composed: true,
      button: 2,
    });
    row.dispatchEvent(event);
    await settle();
    expect(event.defaultPrevented).toBe(false);
    expect(entries()).toEqual([]);
  } finally {
    cleanup();
  }
});

describe('for a host that declared no mode', () => {
  beforeEach(async () => {
    const cleanup = await setupEditor('page', [parseDocUrl]);
    rootBlock().std.event.active = true;
    addChildPage();
    addSurfaces();
    await settle(300);
    const stop = listen();
    return () => {
      stop();
      cleanup();
    };
  });

  const TAB = 'open-in-new-tab';
  test.each<
    [index: number, ctrl: unknown[], ctrlAlt: unknown[], middle: unknown[]]
  >([
    [0, [undefined], [undefined], [TAB]],
    [1, [undefined], [undefined], [TAB]],
    [2, [TAB], ['open-in-new-view'], []],
    [3, [], [], []],
  ])(
    'surface %i answers its clicks as before',
    async (i, ctrl, ctrlAlt, middle) => {
      const el = surfaces[i]![1]();
      const modes = async (gesture: Promise<void>) => {
        await gesture;
        await settle();
        return opened.splice(0).map(([, mode]) => mode);
      };
      const click = userEvent.click;
      expect(await modes(click(el, { modifiers: ['ControlOrMeta'] }))).toEqual(
        ctrl
      );
      expect(
        await modes(click(el, { modifiers: ['ControlOrMeta', 'Alt'] }))
      ).toEqual(ctrlAlt);
      // Dispatched: the browser's autoscroll may take a real one, as before.
      const auxclick = { bubbles: true, composed: true, cancelable: true };
      const press = async () => {
        el.dispatchEvent(
          new MouseEvent('auxclick', { ...auxclick, button: 1 })
        );
      };
      expect(await modes(press())).toEqual(middle);
      const kept = await browserMenu(() => click(el, { button: 'right' }));
      expect(kept).toBe(true);
      expect(await modes(Promise.resolve())).toEqual([]);
      expect(entries()).toEqual([]);
    }
  );
});

test('on a canvas, a host that declared no mode keeps the clicks of a card', async () => {
  const cleanup = await setupEditor('edgeless');
  addChildPage();
  const { doc } = window;
  const card = doc.addBlock(
    'affine:embed-linked-doc',
    { pageId: CHILD, style: 'vertical', xywh: '[0,0,364,390]' },
    doc.getModelsByFlavour('affine:surface')[0]!.id
  );
  await settle(500);
  const stop = listen();
  try {
    await userEvent.click(block(card), { modifiers: ['ControlOrMeta'] });
    await userEvent.click(block(card), { button: 'middle' });
    await settle();
    expect(opened).toEqual([[CHILD, 'open-in-new-tab']]);
  } finally {
    stop();
    cleanup();
  }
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
