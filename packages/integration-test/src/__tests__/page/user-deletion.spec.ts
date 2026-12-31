import { DatabaseBlockDataSource } from '@labre/affine/blocks/database';
import { EraserTool } from '@labre/affine/gfx/brush';
import type { DatabaseBlockModel } from '@labre/affine/model';
import { Bound } from '@labre/global/gfx';
import {
  TextSelection,
  type UserDeletion,
  UserDeletionExtension,
} from '@labre/std';
import { Text } from '@labre/store';
import { beforeEach, describe, expect, test } from 'vitest';
import { cdp } from 'vitest/browser';

import { dragModel } from '../utils/canvas-gesture.js';
import { deepQueryAll } from '../utils/deep-query.js';
import {
  addChildPage,
  cards,
  CHILD,
  clickToolbar,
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
 * The host learns that the user deleted blocks, once per gesture, and only
 * then (ADR 0071). The real editor, the real keys, menus and clipboard: the
 * intent is in the gestures, so a gesture is what each case makes.
 *
 * What it would have caught:
 * - a deletion the host never hears of, because the gesture goes through a
 *   code path of its own (typing over a selection, the eraser, a note's
 *   nested cards);
 * - a page sent to the trash by a cut (blocks, text or rows of a base), a paste
 *   over a selection, a drag, a conversion to an embed or a mention, or by
 *   undoing the insertion of its card;
 * - a page sent to the trash by a spelling correction, which Firefox announces
 *   while an unrelated selection is still there, or by a composition given up;
 * - two originals of a page once a refused deletion is taken back;
 * - a page written to by an input that ends after it became read-only;
 * - a card that comes back without what the host did about it.
 */

let told: UserDeletion[];
let ran: string[];

const host = UserDeletionExtension({
  onDelete: deletion => {
    told.push(deletion);
    return { undo: () => ran.push('undo'), redo: () => ran.push('redo') };
  },
});

/** The cards of each deletion the host was told of: `[pageId, origin]`. */
const toldCards = () =>
  told.map(({ blocks }) =>
    blocks
      .filter(({ flavour }) => flavour.startsWith('affine:embed-'))
      .map(({ props }) => [props.pageId, props.origin])
  );

const ORIGINAL = [[CHILD, true]];

beforeEach(() => {
  told = [];
  ran = [];
});

describe('in a page', () => {
  let ids: { note: string; before: string; card: string; after: string };

  beforeEach(async () => {
    const cleanup = await setupEditor('page', [host]);
    rootBlock().std.event.active = true;
    addChildPage();
    const { doc } = window;
    const note = doc.addBlock('affine:note', {}, doc.root!.id);
    const line = (text: string) =>
      doc.addBlock('affine:paragraph', { text: new Text(text) }, note);
    const before = line('before');
    const card = doc.addBlock(
      'affine:embed-linked-doc',
      { pageId: CHILD, style: 'list', origin: true },
      note
    );
    ids = { note, before, card, after: line('after') };
    doc.resetHistory();
    await settle();
    return cleanup;
  });

  /** From the middle of the first line to the middle of the last. */
  const selectAcross = async () => {
    const { selection } = window.editor.std;
    window.editor.host!.focus();
    selection.setGroup('note', [
      selection.create(TextSelection, {
        from: { blockId: ids.before, index: 3, length: 3 },
        to: { blockId: ids.after, index: 0, length: 2 },
      }),
    ]);
    await settle();
  };

  const DELETIONS: [string, () => Promise<void>][] = [
    [
      'Delete on the selected card',
      async () => {
        await selectBlocks(ids.card);
        await press('{Delete}');
      },
    ],
    [
      'Backspace on several blocks',
      async () => {
        await selectBlocks(ids.before, ids.card, ids.after);
        await press('{Backspace}');
      },
    ],
    [
      'the card’s toolbar',
      async () => {
        await selectBlocks(ids.card);
        await clickToolbar('c.delete');
      },
    ],
    [
      'the format bar’s delete',
      async () => {
        await selectBlocks(ids.before, ids.card);
        await clickToolbar('delete');
      },
    ],
    [
      'Backspace on a text selection',
      async () => {
        await selectAcross();
        await press('{Backspace}');
      },
    ],
    [
      'typing over a text selection',
      async () => {
        await selectAcross();
        await press('x');
      },
    ],
  ];

  test.for(DELETIONS)(
    '%s: told once, undone and redone',
    async ([, gesture]) => {
      await gesture();
      expect(cards()).toEqual([]);
      expect(toldCards()).toEqual([ORIGINAL]);

      window.doc.undo();
      expect(cards()).toEqual([['linked-doc', true]]);
      window.doc.redo();
      expect(cards()).toEqual([]);
      expect(ran).toEqual(['undo', 'redo']);
      expect(told).toHaveLength(1);
    }
  );

  test('a host that refuses brings the card back', async () => {
    await selectBlocks(ids.card);
    await press('{Delete}');
    expect(told[0].restore()).toBe(true);
    await settle();
    expect(cards()).toEqual([['linked-doc', true]]);
    expect(window.doc.canUndo).toBe(false);
    expect(window.doc.canRedo).toBe(false);
    expect(ran).toEqual([]);
  });

  test('a cut, and the paste that follows it', () =>
    withClipboard(async () => {
      await selectBlocks(ids.card);
      await pressMod('x');
      expect(cards()).toEqual([]);
      await selectBlocks(ids.after);
      await pressMod('v');
      expect(cards(), 'a cut card is still the original').toEqual([
        ['linked-doc', true],
      ]);
      expect(told).toEqual([]);
    }));

  test('a paste over the selected card, as a cut would be', () =>
    withClipboard(async () => {
      await navigator.clipboard.writeText('pasted');
      await selectBlocks(ids.before, ids.card);
      await pressMod('v');
      expect(cards()).toEqual([]);
      expect(told).toEqual([]);
    }));

  test('a restored original takes its mark back from the pasted copy', () =>
    withClipboard(async () => {
      await selectBlocks(ids.card);
      await pressMod('c');
      await selectBlocks(ids.card);
      await press('{Delete}');
      await selectBlocks(ids.after);
      await pressMod('v');
      expect(cards()).toEqual([['linked-doc', true]]);
      const [copy] = window.doc.getModelsByFlavour('affine:embed-linked-doc');
      const steps = window.doc.history.undoManager.undoStack.length;

      expect(told[0].restore()).toBe(true);
      await settle();
      const origin = (id: string) =>
        (window.doc.getBlock(id)!.model.props as { origin?: boolean }).origin;
      expect([origin(ids.card), origin(copy.id)]).toEqual([true, false]);
      // The deletion left the history, and the correction is no step of it.
      expect(window.doc.history.undoManager.undoStack).toHaveLength(steps - 1);
      window.doc.undo();
      expect(cards(), 'the paste undone').toEqual([['linked-doc', true]]);
      window.doc.redo();
      expect(cards()).toEqual([
        ['linked-doc', true],
        ['linked-doc', false],
      ]);
    }));

  const input = (type: string, init: InputEventInit = {}) =>
    window.editor
      .host!.querySelector('v-text')!
      .dispatchEvent(
        new InputEvent(type, { bubbles: true, cancelable: true, ...init })
      );

  test.for([
    'deleteByCut',
    'deleteByDrag',
    'historyUndo',
    'insertFromPaste',
    'insertReplacementText',
  ])('the browser’s own %s over a text selection', async inputType => {
    await selectAcross();
    input('beforeinput', { inputType });
    await settle();
    expect(told).toEqual([]);
  });

  test.for(['deleteContentBackward', 'deleteWordForward', 'insertText'])(
    'but its %s is told',
    async inputType => {
      await selectAcross();
      input('beforeinput', { inputType, data: 'x' });
      await settle();
      expect(toldCards()).toEqual([ORIGINAL]);
    }
  );

  const textOf = (id: string) =>
    window.doc.getBlock(id)?.model.text?.toString();

  /** The text node of a block, to put a native range in. */
  const textNode = (id: string) => {
    const [text] = deepQueryAll(
      window.editor.host!.querySelector(`[data-block-id="${id}"]`)!,
      '[data-v-text="true"]'
    );
    return [...text.childNodes].find(({ nodeType }) => nodeType === 3)!;
  };

  test.for(['outside', 'inside'])(
    'a correction of a word %s the selection replaces that word only',
    async where => {
      const { doc } = window;
      let word = ids.before;
      if (where === 'outside') {
        word = doc.addBlock(
          'affine:paragraph',
          { text: new Text('before') },
          ids.note
        );
        await settle();
      }
      await selectAcross();
      const node = textNode(word);
      const dataTransfer = new DataTransfer();
      dataTransfer.setData('text/plain', 'EFO');
      const event = new InputEvent('beforeinput', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertReplacementText',
        // Firefox: no `data`, and the word is not selected yet.
        dataTransfer,
        targetRanges: [
          new StaticRange({
            startContainer: node,
            startOffset: 1,
            endContainer: node,
            endOffset: 4,
          }),
        ],
      });
      node.parentElement!.dispatchEvent(event);
      await settle(300);
      expect(event.defaultPrevented).toBe(true);
      expect(textOf(word)).toBe('bEFOre');
      expect(textOf(ids.before)).toBe(where === 'inside' ? 'bEFOre' : 'before');
      expect(textOf(ids.after)).toBe('after');
      expect(cards()).toEqual([['linked-doc', true]]);
      expect(told).toEqual([]);
    }
  );

  const compose = async (...texts: string[]) => {
    const session = cdp() as unknown as {
      send(method: string, params: object): Promise<void>;
    };
    for (const text of texts) {
      const at = text.length;
      await session.send('Input.imeSetComposition', {
        text,
        selectionStart: at,
        selectionEnd: at,
      });
    }
    return session;
  };

  test('a composition over a selection is told once it ends', async () => {
    await selectAcross();
    const session = await compose('k');
    expect(told, 'not while composing').toEqual([]);
    await session.send('Input.insertText', { text: 'か' });
    await settle(300);
    expect(toldCards()).toEqual([ORIGINAL]);
    expect(textOf(ids.before)).toContain('か');
  });

  test('a composition given up leaves the selection as it was', async () => {
    await selectAcross();
    const before = window.editor.std.selection.find(TextSelection)!;
    await compose('k', '');
    await settle(300);
    expect([textOf(ids.before), textOf(ids.after)]).toEqual([
      'before',
      'after',
    ]);
    expect(cards()).toEqual([['linked-doc', true]]);
    expect(told).toEqual([]);
    expect(window.doc.canUndo).toBe(false);
    const after = window.editor.std.selection.find(TextSelection);
    expect(after?.equals(before)).toBe(true);
    // The editor is drawn again and still takes what is typed.
    await press('x');
    expect(toldCards()).toEqual([ORIGINAL]);
  });

  test.for(['typing', 'a composition'])(
    'nothing is written by %s once the page is read-only',
    async kind => {
      const text = () =>
        [ids.before, ids.after].map(id =>
          window.doc.getBlock(id)?.model.text?.toString()
        );
      await selectAcross();
      if (kind === 'typing') {
        window.doc.readonly = true;
        input('beforeinput', { inputType: 'insertText', data: 'x' });
      } else {
        const target = window.editor.host!.querySelector('v-text')!;
        const compose = (type: string) =>
          target.dispatchEvent(
            new CompositionEvent(type, { bubbles: true, data: 'x' })
          );
        compose('compositionstart');
        compose('compositionend');
        // The composition waits for the editor to draw itself again.
        window.doc.readonly = true;
      }
      await settle(300);
      expect(text()).toEqual(['before', 'after']);
      expect(cards()).toEqual([['linked-doc', true]]);
      expect(told).toEqual([]);
      window.doc.readonly = false;
    }
  );

  test('rows deleted are told, rows cut or written by code are not', () =>
    withClipboard(async () => {
      const { doc } = window;
      const id = doc.addBlock('affine:database', {}, ids.note);
      const source = new DatabaseBlockDataSource(
        doc.getModelById(id) as DatabaseBlockModel
      );
      source.viewManager.viewAdd('table');
      source.propertyAdd('end');
      const [byKey, byCut, byCode] = [0, 1, 2].map(() => source.rowAdd('end'));
      await settle(500);
      type Table = {
        logic?: { selectionController?: { selection: unknown } };
      };
      const [table] = deepQueryAll(
        window.editor.host!,
        'dv-table-view-ui'
      ) as unknown as Table[];
      const select = async (rowId: string) => {
        window.editor.host!.focus();
        window.editor.std.selection.clear();
        table.logic!.selectionController!.selection = {
          selectionType: 'row',
          rows: [{ id: rowId, groupKey: undefined }],
        };
        await settle(200);
      };

      await select(byCut);
      await pressMod('x');
      expect(doc.hasBlock(byCut)).toBe(false);
      const live = window.editor.host!.view.getBlock(id) as unknown as {
        dataSource: { rowDelete(ids: string[]): void };
      };
      live.dataSource.rowDelete([byCode]);
      expect(doc.hasBlock(byCode)).toBe(false);
      expect(told).toHaveLength(0);

      await select(byKey);
      await press('{Delete}');
      expect(doc.hasBlock(byKey)).toBe(false);
      expect(told.map(({ blocks }) => blocks.map(block => block.id))).toEqual([
        [byKey],
      ]);
    }));

  test('a conversion, an undone insertion, a caret beside the card', async () => {
    type Card = { convertToEmbed(): void; convertToCard(): void };
    type Inline = { convertToInline(): void };
    const component = () =>
      window.editor.host!.view.getBlock(
        window.doc.getModelsByFlavour([
          'affine:embed-linked-doc',
          'affine:embed-synced-doc',
        ])[0].id
      ) as unknown as Card & Inline;

    component().convertToEmbed();
    await settle();
    expect(cards()).toEqual([['synced-doc', true]]);
    component().convertToCard();
    await settle();
    expect(cards()).toEqual([['linked-doc', true]]);
    component().convertToInline();
    await settle();
    expect(cards(), 'a mention has no mark').toEqual([]);
    while (window.doc.canUndo) window.doc.undo();
    await settle();
    expect(cards()).toEqual([['linked-doc', true]]);

    window.doc.captureSync();
    window.doc.addBlock(
      'affine:embed-linked-doc',
      { pageId: CHILD, origin: false },
      ids.note
    );
    window.doc.undo();

    window.editor.host!.focus();
    const { selection } = window.editor.std;
    selection.setGroup('note', [
      selection.create(TextSelection, {
        from: { blockId: ids.after, index: 0, length: 0 },
        to: null,
      }),
    ]);
    await settle();
    await press('{Backspace}');
    expect(cards(), 'the first one only selects it').toEqual([
      ['linked-doc', true],
    ]);
    expect(told).toEqual([]);
  });
});

describe('on the canvas', () => {
  let ids: { note: string; card: string; frame: string; framed: string };

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless', [host]);
    const { gfx, std } = getDocRootBlock(window.doc, window.editor, 'edgeless');
    std.event.active = true;
    addChildPage();
    const { doc } = window;
    const surface = gfx.surface!.id;
    const card = (xywh: string, parent: string, origin: boolean) =>
      doc.addBlock(
        'affine:embed-linked-doc',
        { pageId: CHILD, style: 'vertical', xywh, origin },
        parent
      );
    const note = doc.addBlock(
      'affine:note',
      { xywh: '[0,600,400,200]' },
      doc.root!.id
    );
    card('[0,0,0,0]', note, true);
    const framed = card('[1040,40,364,390]', surface, false);
    const frame = doc.addBlock(
      'affine:frame',
      {
        title: new Text('Frame'),
        xywh: '[1000,0,500,500]',
        childElementIds: { [framed]: true },
      },
      surface
    );
    ids = { note, card: card('[0,0,364,390]', surface, false), frame, framed };
    doc.resetHistory();
    await settle();
    return cleanup;
  });

  const erase = async () => {
    const { gfx } = getDocRootBlock(window.doc, window.editor, 'edgeless');
    const eraser = gfx.tool.get(EraserTool);
    const at = (x: number, y: number) => {
      const [vx, vy] = gfx.viewport.toViewCoord(x, y);
      return { point: { x: vx, y: vy } } as never;
    };
    eraser.dragStart(at(-20, 200));
    eraser.dragMove(at(100, 200));
    eraser.dragEnd(at(100, 200));
    await settle();
  };

  const DELETIONS: [string, () => Promise<void>, unknown[]][] = [
    [
      'Delete on a card',
      async () => {
        await selectOnCanvas(ids.card);
        await press('{Delete}');
      },
      [[CHILD, false]],
    ],
    [
      'Delete on a note, with the card it holds',
      async () => {
        await selectOnCanvas(ids.note);
        await press('{Delete}');
      },
      ORIGINAL,
    ],
    [
      'Delete on several elements',
      async () => {
        await selectOnCanvas(ids.note, ids.card);
        await press('{Backspace}');
      },
      [
        [CHILD, true],
        [CHILD, false],
      ],
    ],
    [
      'the toolbar’s delete',
      async () => {
        await selectOnCanvas(ids.note, ids.card);
        await clickToolbar('e.delete');
      },
      [
        [CHILD, true],
        [CHILD, false],
      ],
    ],
    ['the eraser', erase, [[CHILD, false]]],
  ];

  test.for(DELETIONS)(
    '%s: told once, undone and redone',
    async ([, gesture, expected]) => {
      const count = cards().length;
      await gesture();
      expect(cards()).toHaveLength(count - expected.length);
      expect(told).toHaveLength(1);
      expect(toldCards()[0]).toHaveLength(expected.length);
      expect(toldCards()[0]).toEqual(expect.arrayContaining(expected));

      window.doc.undo();
      expect(cards()).toHaveLength(count);
      window.doc.redo();
      expect(cards()).toHaveLength(count - expected.length);
      expect(ran).toEqual(['undo', 'redo']);
    }
  );

  test('a frame deleted with what it holds', async () => {
    await selectOnCanvas(ids.frame);
    await press('{Delete}');
    expect(told).toHaveLength(1);
    // What leaves with a frame is the canvas's decision: the host is told
    // exactly what left.
    expect(told[0].blocks.map(({ id }) => id).sort()).toEqual(
      [ids.frame, ids.framed].filter(id => !window.doc.hasBlock(id)).sort()
    );
  });

  test('a cut, a drag, a duplicate, a conversion', async () => {
    const edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    await dragModel(edgeless, edgeless.gfx.getElementById(ids.card) as never);
    expect(
      Bound.deserialize(
        (
          window.doc.getBlock(ids.card)!.model.props as {
            xywh: `[${number},${number},${number},${number}]`;
          }
        ).xywh
      ).x
    ).not.toBe(0);

    await selectOnCanvas(ids.card);
    await pressMod('d');

    (
      window.editor.host!.view.getBlock(ids.card) as unknown as {
        convertToEmbed(): void;
      }
    ).convertToEmbed();
    await settle();
    expect(window.doc.hasBlock(ids.card)).toBe(false);

    await withClipboard(async () => {
      await selectOnCanvas(ids.note);
      await pressMod('x');
      expect(window.doc.hasBlock(ids.note)).toBe(false);
      await pressMod('v');
      await settle();
    });
    expect(
      cards().filter(([, origin]) => origin === true),
      'the cut note kept its original'
    ).toHaveLength(1);
    expect(told).toEqual([]);
  });
});
