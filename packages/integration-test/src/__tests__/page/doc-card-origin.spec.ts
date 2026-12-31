import {
  insertEmbedLinkedDocCommand,
  insertEmbedSyncedDocCommand,
} from '@labre/affine/blocks/embed-doc';
import { createElementsFromClipboardDataCommand } from '@labre/affine/blocks/root';
import { replaceIdMiddleware } from '@labre/affine/shared/adapters';
import { REFERENCE_NODE } from '@labre/affine/shared/consts';
import {
  ParseDocUrlExtension,
  ToolbarRegistryIdentifier,
} from '@labre/affine/shared/services';
import type { ExtensionType } from '@labre/store';
import { Text } from '@labre/store';
import { beforeEach, describe, expect, test } from 'vitest';

import { dragModel } from '../utils/canvas-gesture.js';
import { deepQueryAll } from '../utils/deep-query.js';
import {
  addChildPage,
  cards,
  CHILD,
  clickToolbar,
  openAnotherPage,
  press,
  pressMod,
  rootBlock,
  selectBlocks,
  selectOnCanvas,
  settle,
  withClipboard,
} from '../utils/doc-cards.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

/**
 * Where a page's card comes from, stored on the card (ADR 0071): `true` when it
 * was written with its page, `false` for a link to a page that existed, absent
 * on a card older than the field. The host sends a page to its trash with its
 * original card, so a wrong `true` deletes a page and a wrong `false` keeps
 * one nobody shows.
 *
 * What it would have caught: a way to insert a card that writes nothing, a
 * copy that is a second original, a cut that loses the mark, a conversion that
 * forgets it, a card taken to another document that is an original there: once
 * its page is moved under that document, deleting the copy would trash it. The slash menu's « New page », the page drop and « Show here »
 * have their own unit specs, which hold their value.
 */

const parseDocUrl: ExtensionType = ParseDocUrlExtension({
  parseDocUrl: url =>
    url === 'https://labre.invalid/child' ? { docId: CHILD } : undefined,
});

/** The page the last gesture created, which the one card left here shows. */
const createdPage = () => {
  const [card] = window.doc.getModelsByFlavour([
    'affine:embed-linked-doc',
    'affine:embed-synced-doc',
  ]);
  const { pageId } = card.props as { pageId: string };
  return window.collection.getDoc(pageId)!.getStore();
};

describe('in a page', () => {
  let note: string;
  let line: string;

  beforeEach(async () => {
    const cleanup = await setupEditor('page', [parseDocUrl]);
    rootBlock().std.event.active = true;
    addChildPage();
    const { doc } = window;
    note = doc.addBlock('affine:note', {}, doc.root!.id);
    line = doc.addBlock('affine:paragraph', { text: new Text('line') }, note);
    doc.resetHistory();
    await settle();
    return cleanup;
  });

  const addCard = async (origin?: boolean) => {
    const id = window.doc.addBlock(
      'affine:embed-linked-doc',
      { pageId: CHILD, style: 'list', origin },
      note
    );
    window.doc.resetHistory();
    await settle();
    return id;
  };

  test('the selection turned into a page leaves its original card', async () => {
    await selectBlocks(line);
    await press(
      navigator.platform.startsWith('Mac')
        ? '{Meta>}{Shift>}l{/Shift}{/Meta}'
        : '{Control>}{Shift>}l{/Shift}{/Control}'
    );
    await settle();
    expect(cards()).toEqual([['linked-doc', true]]);
  });

  test('a card or an embed of a page picked in the search is a link', async () => {
    await selectBlocks(line);
    const { command } = window.editor.std;
    command.exec(insertEmbedLinkedDocCommand, { docId: CHILD });
    command.exec(insertEmbedSyncedDocCommand, { docId: CHILD });
    expect(cards().sort()).toEqual([
      ['linked-doc', false],
      ['synced-doc', false],
    ]);
  });

  test.for([
    ['card', 'linked-doc'],
    ['embed', 'synced-doc'],
  ])('a mention turned into its %s view is a link', async ([view, flavour]) => {
    const mention = window.doc.addBlock(
      'affine:paragraph',
      {
        text: new Text([
          {
            insert: REFERENCE_NODE,
            attributes: { reference: { type: 'LinkedPage', pageId: CHILD } },
          },
        ] as never),
      },
      note
    );
    await settle();
    const element = window.editor.host!.querySelector<HTMLElement>(
      `[data-block-id="${mention}"] affine-reference`
    )!;
    const { message$ } = window.editor.std.get(ToolbarRegistryIdentifier);
    message$.value = {
      flavour: 'affine:reference',
      element,
      setFloating: () => {},
    };
    await settle(300);
    const { toolbar } = rootBlock().widgetComponents[
      'affine-toolbar-widget'
    ] as unknown as { toolbar: HTMLElement };
    const [dropdown] = deepQueryAll(toolbar, 'affine-view-dropdown-menu');
    const entry = deepQueryAll(dropdown.shadowRoot!, 'editor-menu-action').find(
      el => el.textContent?.toLowerCase().includes(view)
    );
    entry!.click();
    await settle();
    expect(cards()).toEqual([[flavour, false]]);
  });

  test('a copy pasted beside its original is a link, a cut card is not', () =>
    withClipboard(async () => {
      const id = await addCard(true);
      // The paste replaces the line it is made on: one line each.
      const pasteOnALine = async () => {
        await selectBlocks(
          window.doc.addBlock(
            'affine:paragraph',
            { text: new Text('line') },
            note
          )
        );
        await pressMod('v');
      };

      await selectBlocks(id);
      await pressMod('c');
      await pasteOnALine();
      expect(cards()).toEqual([
        ['linked-doc', true],
        ['linked-doc', false],
      ]);

      await selectBlocks(id);
      await pressMod('x');
      expect(cards()).toEqual([['linked-doc', false]]);
      await pasteOnALine();
      await pasteOnALine();
      expect(cards(), 'one original, however often it is pasted').toEqual([
        ['linked-doc', false],
        ['linked-doc', true],
        ['linked-doc', false],
      ]);
    }));

  test.for([
    [true, false],
    [false, false],
    [undefined, undefined],
  ])(
    'the toolbar’s duplicate of a card marked %s is %s',
    async ([origin, copy]) => {
      const id = await addCard(origin);
      await selectBlocks(id);
      await clickToolbar('duplicate');
      const props = window.doc
        .getModelsByFlavour('affine:embed-linked-doc')
        .map(model => [
          model.id === id,
          (model.props as { origin?: boolean }).origin,
        ]);
      expect(props).toHaveLength(2);
      expect(props).toEqual(
        expect.arrayContaining([
          [true, origin],
          [false, copy],
        ])
      );
    }
  );

  test('a selection duplicated with its card has one original', async () => {
    const id = await addCard(true);
    await selectBlocks(line, id);
    await clickToolbar('duplicate');
    expect(cards()).toHaveLength(2);
    expect(cards().filter(([, origin]) => origin === true)).toHaveLength(1);
  });

  test.for([
    ['c', true],
    ['x', true],
    ['c', undefined],
  ] as const)(
    'taken to another document by Mod+%s, a card marked %s is a link',
    ([key, origin]) =>
      withClipboard(async () => {
        await selectBlocks(await addCard(origin));
        await pressMod(key);
        await selectBlocks(await openAnotherPage());
        await pressMod('v');
        await settle(300);
        expect(cards()).toEqual([['linked-doc', false]]);
      })
  );

  test.for([
    ['the canvas of its document', false, true],
    ['the canvas of another document', true, false],
  ] as const)('a card cut in the page, pasted on %s', ([, away, origin]) =>
    withClipboard(async () => {
      await selectBlocks(await addCard(true));
      await pressMod('x');
      if (away) await openAnotherPage();
      window.editor.switchEditor('edgeless');
      await settle(500);
      rootBlock().std.event.active = true;
      await pressMod('v');
      await settle(300);
      expect(cards()).toEqual([['linked-doc', origin]]);
    })
  );

  test('a document read from a snapshot holds links', async () => {
    await addCard(true);
    const { doc } = window;
    const job = doc.getTransformer([
      replaceIdMiddleware(doc.workspace.idGenerator),
    ]);
    const copy = await job.snapshotToDoc(job.docToSnapshot(doc)!);
    expect(cards(copy)).toEqual([['linked-doc', false]]);
    expect(cards()).toEqual([['linked-doc', true]]);
  });

  test('a block pasted by code is a link, unless its document is this one', async () => {
    const id = await addCard(true);
    const { doc, editor } = window;
    const { model } = doc.getBlock(id)!;
    const snapshot = doc.getTransformer().blockToSnapshot(model)!;
    doc.deleteBlock(model);
    const paste = (from?: string) =>
      editor.std.clipboard.pasteBlockSnapshot(
        structuredClone(snapshot),
        doc,
        note,
        undefined,
        from
      );
    await paste();
    await paste('doc:other');
    await paste(doc.id);
    expect(cards().map(([, origin]) => origin)).toEqual([false, false, true]);
  });

  test('the cards of a selection turned into a page are links there', async () => {
    await selectBlocks(line, await addCard(true));
    await press(
      navigator.platform.startsWith('Mac')
        ? '{Meta>}{Shift>}l{/Shift}{/Meta}'
        : '{Control>}{Shift>}l{/Shift}{/Control}'
    );
    await settle(300);
    expect(cards()).toEqual([['linked-doc', true]]);
    expect(cards(createdPage())).toEqual([['linked-doc', false]]);
  });

  test('a host marks an old card outside the history', async () => {
    const id = await addCard();
    const { doc } = window;
    expect(cards()).toEqual([['linked-doc', undefined]]);
    doc.withoutTransact(() =>
      doc.updateBlock(doc.getBlock(id)!.model, { origin: true })
    );
    expect(cards()).toEqual([['linked-doc', true]]);
    expect(doc.canUndo).toBe(false);
  });
});

describe('on the canvas', () => {
  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless', [parseDocUrl]);
    const { std } = getDocRootBlock(window.doc, window.editor, 'edgeless');
    std.event.active = true;
    addChildPage();
    await settle();
    return cleanup;
  });

  const edgeless = () => getDocRootBlock(window.doc, window.editor, 'edgeless');

  const addCard = async (flavour = 'affine:embed-linked-doc') => {
    const id = window.doc.addBlock(
      flavour as never,
      {
        pageId: CHILD,
        style: flavour.includes('synced') ? 'syncedDoc' : 'vertical',
        xywh: '[0,0,364,390]',
        origin: true,
      },
      edgeless().gfx.surface!.id
    );
    window.doc.resetHistory();
    await settle();
    return id;
  };

  const addNote = async () => {
    const id = window.doc.addBlock(
      'affine:note',
      { xywh: '[0,0,400,200]' },
      window.doc.root!.id
    );
    window.doc.addBlock(
      'affine:embed-linked-doc',
      { pageId: CHILD, style: 'list', origin: true },
      id
    );
    window.doc.resetHistory();
    await settle();
    return id;
  };

  test('a note turned into a page leaves its original card', async () => {
    const id = window.doc.addBlock(
      'affine:note',
      { xywh: '[0,0,400,200]' },
      window.doc.root!.id
    );
    window.doc.addBlock('affine:paragraph', { text: new Text('note') }, id);
    await selectOnCanvas(id);
    await clickToolbar('a.turn-into-linked-doc');
    await settle();
    expect(cards()).toEqual([['synced-doc', true]]);
  });

  test('« Create linked page » leaves its original card', async () => {
    const id = edgeless().service.crud.addElement('shape', {
      shapeType: 'rect',
      xywh: '[0,0,100,100]',
    })!;
    await selectOnCanvas(id);
    await clickToolbar('b.create-linked-doc');
    await settle();
    expect(cards()).toEqual([['linked-doc', true]]);
  });

  test('a page address pasted on the canvas is a link', () =>
    withClipboard(async () => {
      await navigator.clipboard.writeText('https://labre.invalid/child');
      await pressMod('v');
      expect(cards()).toEqual([['linked-doc', false]]);
    }));

  test.for(['affine:embed-linked-doc', 'affine:embed-synced-doc'])(
    '%s: duplicated and alt-dragged copies are links',
    async flavour => {
      const id = await addCard(flavour);
      await selectOnCanvas(id);
      await pressMod('d');
      await settle();
      expect(cards()).toHaveLength(2);

      window.doc.undo();
      await settle();
      await dragModel(edgeless(), edgeless().gfx.getElementById(id) as never, {
        alt: true,
      });
      expect(cards()).toHaveLength(2);
      expect(cards().filter(([, origin]) => origin === true)).toHaveLength(1);
      expect(cards().filter(([, origin]) => origin === false)).toHaveLength(1);
    }
  );

  test('a card cut on the canvas is pasted with its mark', () =>
    withClipboard(async () => {
      await selectOnCanvas(await addCard());
      await pressMod('x');
      expect(cards()).toEqual([]);
      await pressMod('v');
      await settle(300);
      expect(cards()).toEqual([['linked-doc', true]]);
    }));

  test('a note cut on the canvas is pasted with the mark of its card', () =>
    withClipboard(async () => {
      await selectOnCanvas(await addNote());
      await pressMod('x');
      expect(cards()).toEqual([]);
      await pressMod('v');
      await settle(300);
      expect(cards()).toEqual([['linked-doc', true]]);
    }));

  const GESTURES = ['c', 'x'].flatMap(key =>
    [
      ['a card', () => addCard()],
      ['an embed', () => addCard('affine:embed-synced-doc')],
      ['the card of a note', () => addNote()],
    ].map(([what, add]) => [key, what, add] as [string, string, typeof addNote])
  );
  test.for(GESTURES)(
    'taken to another document by Mod+%s, %s is a link',
    ([key, , add]) =>
      withClipboard(async () => {
        await selectOnCanvas(await add());
        await pressMod(key);
        await openAnotherPage();
        await pressMod('v');
        await settle(300);
        expect(cards().map(([, origin]) => origin)).toEqual([false]);
      })
  );

  test('canvas data that does not say its document holds links', async () => {
    const ids = [await addCard(), await addNote()];
    const { doc, editor } = window;
    const job = doc.getTransformer();
    const elementsRawData = ids.map(id =>
      job.blockToSnapshot(doc.getBlock(id)!.model)!
    );
    // On the surface, a card has an index the snapshot carries.
    elementsRawData.forEach(({ props }) => (props.index ??= 'a0'));
    ids.forEach(id => doc.deleteBlock(doc.getBlock(id)!.model));
    const [, { createdElementsPromise }] = editor.std.command.exec(
      createElementsFromClipboardDataCommand,
      { elementsRawData }
    );
    await createdElementsPromise;
    await settle();
    expect(cards()).toEqual([
      ['linked-doc', false],
      ['linked-doc', false],
    ]);
  });

  test.for(['a.turn-into-linked-doc', 'b.create-linked-doc'])(
    '%s: the cards of what it takes are links there',
    async action => {
      const taken = [await addNote()];
      if (action.startsWith('b.')) taken.push(await addCard());
      await selectOnCanvas(...taken);
      await clickToolbar(action);
      await settle(300);
      expect(cards().map(([, origin]) => origin)).toEqual([true]);
      expect(cards(createdPage())).toEqual(
        taken.map(() => ['linked-doc', false])
      );
    }
  );

  test('a note duplicated with its card has one original', async () => {
    await selectOnCanvas(await addNote());
    await pressMod('d');
    await settle(300);
    expect(cards()).toHaveLength(2);
    expect(cards().filter(([, origin]) => origin === true)).toHaveLength(1);
  });

  test('a card keeps its mark through the embed view and back', async () => {
    const id = await addCard();
    type Card = { convertToEmbed(): void; convertToCard(): void };
    const component = (blockId: string) =>
      window.editor.host!.view.getBlock(blockId) as unknown as Card;
    component(id).convertToEmbed();
    await settle();
    expect(cards()).toEqual([['synced-doc', true]]);
    const [embed] = window.doc.getModelsByFlavour('affine:embed-synced-doc');
    component(embed.id).convertToCard();
    await settle();
    expect(cards()).toEqual([['linked-doc', true]]);
  });
});
