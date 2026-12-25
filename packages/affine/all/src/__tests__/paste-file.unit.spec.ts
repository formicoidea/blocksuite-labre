/**
 * A picture or a file pasted in a page is written once, naming its file.
 *
 * The block used to be written first and its file id once the host had
 * answered: a page locked or closed in between, a block taken out of view or a
 * refused upload left in the document, for everyone, a block that names no
 * file. The real page editor, a real paste event; the host is the one a
 * product has (`utils/mounted-page.ts`).
 */
import {
  pasteMiddleware,
  replaceIdMiddleware,
} from '@labre/affine-shared/adapters';
import { FILE_READONLY_MEANWHILE } from '@labre/affine-shared/services';
import { TextSelection } from '@labre/std';
import { sha } from '@labre/global/utils';
import { type BlockModel, type DeltaInsert, Slice, Text } from '@labre/store';
import { afterEach, describe, expect, test, vi } from 'vitest';

import {
  FileServer,
  type MountedPage,
  mountPage,
  mountTwoPeople,
  namedFiles,
} from './utils/mounted-page.js';

const { toast } = vi.hoisted(() => ({ toast: vi.fn() }));
vi.mock('@labre/affine-components/toast', () => ({ toast }));

const file = (name: string, type: string, byte: number) =>
  new File([new Uint8Array([byte])], name, { type });
const picture = (byte = 1) => file(`${byte}.png`, 'image/png', byte);
const archive = (byte = 9) => file(`${byte}.zip`, 'application/zip', byte);
const idOf = async (blob: Blob) => sha(await blob.arrayBuffer());

/** For a busy machine. */
const SLOW = { timeout: 5_000 };

const people: MountedPage[] = [];
const enter = async (server: FileServer) => {
  const person = await mountPage(server);
  people.push(person);
  return person;
};

afterEach(() => {
  people.splice(0).forEach(person => person.leave());
  vi.restoreAllMocks();
  toast.mockClear();
});

function pasteEvent(files: File[]) {
  const event = new Event('paste', { bubbles: true, cancelable: true });
  return Object.assign(event, {
    clipboardData: { types: ['Files'], files, getData: () => '' },
  });
}

function firePaste(host: HTMLElement, files: File[]) {
  host.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  document.dispatchEvent(pasteEvent(files));
}

/** What the person does: the caret in the empty paragraph, then the paste. */
function paste({ std, paragraph }: MountedPage, files: File[]) {
  std.selection.setGroup('note', [
    std.selection.create(TextSelection, {
      from: { blockId: paragraph.id, index: 0, length: 0 },
      to: null,
    }),
  ]);
  firePaste(std.host, files);
}

/** Every state the document goes through that holds a block naming no file. */
function watchGhosts({ doc, store }: MountedPage) {
  const seen: unknown[] = [];
  doc.on('afterTransaction', () => {
    const named = namedFiles(store);
    if (named.some(id => !id)) seen.push(named);
  });
  return seen;
}

const settled = () => new Promise(resolve => setTimeout(resolve, 50));

/** The transformer's own log of what it could not write. */
const silenceRefusals = () =>
  vi.spyOn(console, 'error').mockImplementation(() => {});

describe.each([
  ['a picture', picture],
  ['a file', archive],
])('%s pasted in a page', (_, make) => {
  test('names its file from the first write, in one step to undo', async () => {
    const server = new FileServer();
    // The upload never ends: the name does not wait for it.
    server.network = new Promise(() => {});
    const author = await enter(server);
    const ghosts = watchGhosts(author);
    const pasted = make();
    const id = await idOf(pasted);

    paste(author, [pasted]);
    await vi.waitFor(() => expect(namedFiles(author.store)).toEqual([id]));
    await settled();
    expect(ghosts).toEqual([]);

    author.store.undo();
    expect(namedFiles(author.store)).toEqual([]);
    expect(author.store.canUndo).toBe(false);
    author.store.redo();
    expect(namedFiles(author.store)).toEqual([id]);
  });

  test('reaches the other person named, then shown', async () => {
    const server = new FileServer();
    const sent = Promise.withResolvers<void>();
    server.network = sent.promise;
    const { author, other } = await mountTwoPeople(server);
    people.push(author, other);
    const ghosts = watchGhosts(other);
    const pasted = make();
    const id = await idOf(pasted);

    paste(author, [pasted]);
    await vi.waitFor(() => expect(namedFiles(other.store)).toEqual([id]));
    const stateOf = () => {
      const [block] = other.viewport.querySelectorAll(
        'affine-image, affine-attachment'
      );
      const { resourceController } = block as unknown as {
        resourceController: {
          resolvedState$: { value: { state: string } };
          blobUrl$: { value: string | null };
        };
      };
      return [
        resourceController.resolvedState$.value.state,
        resourceController.blobUrl$.value !== null,
      ];
    };
    await vi.waitFor(() => expect(stateOf()).toEqual(['loading', false]));
    sent.resolve();
    await vi.waitFor(() => expect(stateOf()).toEqual(['none', true]), {
      timeout: 6_000,
    });
    expect(ghosts).toEqual([]);
  });

  test.each([
    ['locked', (person: MountedPage) => void (person.store.readonly = true)],
    ['closed', (person: MountedPage) => person.leave()],
  ])(
    'the page %s during the upload: named, and the upload ends',
    async (_, stop) => {
      const server = new FileServer();
      const sent = Promise.withResolvers<void>();
      server.network = sent.promise;
      const author = await enter(server);
      const ghosts = watchGhosts(author);
      const pasted = make();
      const id = await idOf(pasted);
      paste(author, [pasted]);
      await vi.waitFor(() =>
        expect(namedFiles(author.store).length).toBeGreaterThan(0)
      );

      stop(author);
      sent.resolve();
      await vi.waitFor(() => expect(server.stored.has(id)).toBe(true));
      expect(ghosts).toEqual([]);
      if (!author.store.disposed) {
        expect(namedFiles(author.store)).toEqual([id]);
      }
    }
  );

  test('the page locked before the host answers: nothing is written, and it is said', async () => {
    const log = silenceRefusals();
    const server = new FileServer();
    const answered = Promise.withResolvers<void>();
    server.answer = answered.promise;
    const author = await enter(server);
    const ghosts = watchGhosts(author);
    const pasted = make();
    paste(author, [pasted]);
    await settled();

    author.store.readonly = true;
    answered.resolve();
    await settled();
    expect(namedFiles(author.store)).toEqual([]);
    expect(ghosts).toEqual([]);
    expect(server.offered).toEqual([await idOf(pasted)]);
    expect(toast.mock.calls.map(([, message]) => message)).toEqual([
      FILE_READONLY_MEANWHILE[1],
    ]);
    expect(log.mock.calls.map(args => args.map(String))).toEqual([
      ['Error when transforming snapshot to slice:'],
      ['BlockSuiteError: cannot modify data in readonly mode'],
    ]);
    log.mockRestore();
  });

  test('a broken network keeps the block, and its retry sends it', async () => {
    const server = new FileServer();
    server.network = Promise.reject(new Error('offline'));
    server.network.catch(() => {});
    const author = await enter(server);
    const pasted = make();
    const id = await idOf(pasted);
    paste(author, [pasted]);
    await vi.waitFor(() => expect(namedFiles(author.store)).toEqual([id]));
    const [block] = author.viewport.querySelectorAll(
      'affine-image, affine-attachment'
    );
    const { resourceController } = block as unknown as {
      resourceController: {
        resolvedState$: { value: { needUpload: boolean } };
        upload(): Promise<unknown>;
      };
    };
    await vi.waitFor(() =>
      expect(resourceController.resolvedState$.value.needUpload).toBe(true)
    );
    expect(server.stored.size).toBe(0);

    server.network = Promise.resolve();
    await resourceController.upload();
    expect(server.stored.has(id)).toBe(true);
    expect(namedFiles(author.store)).toEqual([id]);
  });

  test('refused over the quota: only its block is missing', async () => {
    const log = silenceRefusals();
    const server = new FileServer();
    const [first, refused, last] = [make(1), make(2), make(3)];
    const refusedId = await idOf(refused);
    const refusedBytes = new Uint8Array(await refused.arrayBuffer())[0];
    const bytes = new WeakMap<Blob, number | undefined>();
    for (const one of [first, refused, last]) {
      bytes.set(one, new Uint8Array(await one.arrayBuffer())[0]);
    }
    server.isRefused = blob => bytes.get(blob) === refusedBytes;
    const author = await enter(server);
    const ghosts = watchGhosts(author);

    paste(author, [first, refused, last]);
    const kept = [await idOf(first), await idOf(last)];
    await vi.waitFor(() => expect(namedFiles(author.store)).toEqual(kept));
    await settled();
    expect(server.stored.has(refusedId)).toBe(false);
    expect(ghosts).toEqual([]);
    expect(log).toHaveBeenCalled();

    author.store.undo();
    expect(namedFiles(author.store)).toEqual([]);
    expect(author.store.canUndo).toBe(false);
    author.store.redo();
    expect(namedFiles(author.store)).toEqual(kept);
  });

  test('refused alone: the page is as it was, with nothing to undo', async () => {
    const log = silenceRefusals();
    const server = new FileServer();
    server.isRefused = () => true;
    const author = await enter(server);
    const ghosts = watchGhosts(author);
    paste(author, [make()]);
    await vi.waitFor(() => expect(log).toHaveBeenCalled());
    await settled();
    expect(namedFiles(author.store)).toEqual([]);
    expect(author.store.hasBlock(author.paragraph.id)).toBe(true);
    expect(author.store.canUndo).toBe(false);
    expect(ghosts).toEqual([]);
  });
});

test('a text file the text adapter fails on becomes an attachment', async () => {
  const log = silenceRefusals();
  const server = new FileServer();
  const author = await enter(server);
  const pasted = file('notes.txt', 'text/plain', 65);
  paste(author, [pasted]);
  const id = await idOf(pasted);
  await vi.waitFor(() => expect(namedFiles(author.store)).toEqual([id]), SLOW);
  expect(toast).not.toHaveBeenCalled();
  expect(log.mock.calls.map(String)).toEqual([
    'Cannot convert slice snapshot to slice',
    'TypeError: payload.file.trim is not a function',
  ]);
});

describe('a page that changes while the host is slow to answer', () => {
  /** The paste of a picture between two lines, copied from another page. */
  async function pasteAroundPicture({ std, store, paragraph }: MountedPage) {
    const from = await enter(new FileServer());
    const note = from.store.getParent(from.paragraph.id)!;
    const sourceId = await idOf(picture());
    from.paragraph.text!.insert('one', 0);
    from.store.addBlock('affine:image', { sourceId }, note.id);
    from.store.addBlock('affine:paragraph', { text: new Text('two') }, note.id);
    const copy = from.store
      .getTransformer()
      .sliceToSnapshot(Slice.fromModels(from.store, note.children))!;

    const job = store.getTransformer([pasteMiddleware(std)]);
    job.assets.set(sourceId, picture());
    return () =>
      job.snapshotToSlice(copy, store, store.getParent(paragraph.id)!.id, 2);
  }

  /** Three written lines, the caret at the end of the middle one, or in it. */
  async function pasteBetween(
    index?: number,
    {
      copied,
      at = 'here'.length,
      written = [{ insert: 'here' }],
    }: { copied?: boolean; at?: number; written?: DeltaInsert[] } = {}
  ) {
    const server = new FileServer();
    const answered = Promise.withResolvers<void>();
    server.answer = answered.promise;
    const { author, other } = await mountTwoPeople(server);
    people.push(author, other);
    const { std, store, paragraph } = author;
    const note = store.getParent(paragraph.id)!;
    const line = (text: string, at?: number) =>
      store.addBlock('affine:paragraph', { text: new Text(text) }, note.id, at);
    line('above', 0);
    paragraph.text!.applyDelta(written);
    const last = line('below');
    store.resetHistory();
    // The paste reads its place from what is drawn.
    await vi.waitFor(() => expect(std.view.getBlock(last)).toBeTruthy(), SLOW);

    const caret = std.selection.create(TextSelection, {
      from: { blockId: paragraph.id, index: at, length: 0 },
      to: null,
    });
    std.selection.setGroup('note', [caret]);
    if (copied) {
      const paste = await pasteAroundPicture(author);
      void paste();
    } else if (index === undefined) {
      firePaste(std.host, [picture()]);
    } else {
      void std.clipboard.paste(
        pasteEvent([picture()]) as unknown as ClipboardEvent,
        store,
        note.id,
        index
      );
    }
    await settled();
    expect(namedFiles(store)).toEqual([]);

    return {
      author,
      other,
      here: paragraph.id,
      below: last,
      /** The other person writes a line at the top. */
      writeAbove: () =>
        other.store.addBlock(
          'affine:paragraph',
          { text: new Text('new') },
          note.id,
          0
        ),
      answer: answered.resolve,
      arrive: async () => {
        answered.resolve();
        await vi.waitFor(() => expect(namedFiles(store)).toHaveLength(1), SLOW);
      },
      /** The page from top to bottom. */
      page: () =>
        store
          .getModelById(note.id)!
          .children.map(({ text }) => text?.toString() ?? 'PICTURE'),
    };
  }

  test('lands where it was pasted, under lines added above', async () => {
    const { writeAbove, arrive, page } = await pasteBetween();
    writeAbove();
    writeAbove();
    await arrive();
    expect(page()).toEqual(['new', 'new', 'above', 'here', 'PICTURE', 'below']);
  });

  test('lands under the line before, its own line deleted', async () => {
    const { other, here, writeAbove, arrive, page } = await pasteBetween();
    writeAbove();
    writeAbove();
    other.store.deleteBlock(other.store.getModelById(here)!);
    await arrive();
    expect(page()).toEqual(['new', 'new', 'above', 'PICTURE', 'below']);
  });

  test('pasted at the top, stays at the top', async () => {
    const { writeAbove, arrive, page } = await pasteBetween(0);
    writeAbove();
    await arrive();
    expect(page()).toEqual(['PICTURE', 'new', 'above', 'here', 'below']);
  });

  test('undoing it keeps what was typed meanwhile', async () => {
    const { author, here, arrive, page } = await pasteBetween();
    author.store.transact(() => {
      author.store.getModelById(here)!.text!.insert(', typed', 'here'.length);
    });
    await arrive();
    expect(page()).toEqual(['above', 'here, typed', 'PICTURE', 'below']);
    author.store.undo();
    expect(page()).toEqual(['above', 'here, typed', 'below']);
    author.store.undo();
    expect(page()).toEqual(['above', 'here', 'below']);
  });

  test('is selected once there, unless the caret went elsewhere', async () => {
    const selected = ({ std }: MountedPage) =>
      std.selection.value.map(({ type, blockId }) => [type, blockId]);
    const stayed = await pasteBetween();
    await stayed.arrive();
    await settled();
    const [image] = stayed.author.store.getModelsByFlavour('affine:image');
    expect(selected(stayed.author)).toEqual([['image', image!.id]]);

    const left = await pasteBetween();
    left.author.std.selection.setGroup('note', [
      left.author.std.selection.create(TextSelection, {
        from: { blockId: left.below, index: 0, length: 0 },
        to: null,
      }),
    ]);
    await left.arrive();
    await settled();
    expect(selected(left.author)).toEqual([['text', left.below]]);
  });

  test('text pasted with it: the end of the line follows the last one', async () => {
    const { author, arrive, page } = await pasteBetween(undefined, {
      copied: true,
      at: 2,
    });
    await arrive();
    await settled();
    expect(page()).toEqual(['above', 'heone', 'PICTURE', 'twore', 'below']);
    const caret = author.std.selection.find(TextSelection)!.from;
    const line = author.store.getModelById(caret.blockId)!.text!;
    expect([line.toString(), caret.index]).toEqual(['twore', 'two'.length]);
    author.store.undo();
    expect(page()).toEqual(['above', 'here', 'below']);
  });

  test('text pasted with it: what another person types where they join stays', async () => {
    const { author, other, here, arrive, page } = await pasteBetween(
      undefined,
      { copied: true, at: 2 }
    );
    other.store.getModelById(here)!.text!.insert('+', 'heone'.length);
    expect(author.store.getModelById(here)!.text!.toString()).toBe('heone+re');
    await arrive();
    await settled();
    expect(page()).toEqual(['above', 'heone+', 'PICTURE', 'twore', 'below']);
  });

  test('text pasted with it: the end of the line keeps its style and link', async () => {
    const link = 'https://example.com/';
    const end: DeltaInsert[] = [
      { insert: 'r', attributes: { bold: true } },
      { insert: 'e', attributes: { link } },
    ];
    const written = [{ insert: 'he' }, ...end];
    const { author, below, here, arrive } = await pasteBetween(undefined, {
      copied: true,
      at: 2,
      written,
    });
    await arrive();
    await settled();
    const { store } = author;
    expect(store.getPrev(below)!.text!.toDelta()).toEqual([
      { insert: 'two' },
      ...end,
    ]);
    expect(store.getModelById(here)!.text!.toDelta()).toEqual([
      { insert: 'heone' },
    ]);
    store.undo();
    expect(store.getModelById(here)!.text!.toDelta()).toEqual(written);
  });

  test('text pasted with it, the page locked: the end of the line stays', async () => {
    const log = silenceRefusals();
    const { author, answer, page } = await pasteBetween(undefined, {
      copied: true,
      at: 2,
    });
    author.store.readonly = true;
    answer();
    await vi.waitFor(() => expect(log).toHaveBeenCalled(), SLOW);
    expect(page()).toEqual(['above', 'heonere', 'below']);
  });

  test('text pasted with it, the page locked before: nothing is written', async () => {
    const log = silenceRefusals();
    const { author, page } = await pasteBetween();
    const before = page();
    const paste = await pasteAroundPicture(author);
    author.store.readonly = true;
    void paste();
    await settled();
    expect(page()).toEqual(before);
    expect(log).not.toHaveBeenCalled();
  });
});

/**
 * A line and what is under it, copied from another page, pasted in the middle
 * of a line; what the page then holds, a line as its text and what is under it.
 */
async function pasteLineOver(
  under: (string | File)[],
  {
    server = new FileServer(),
    copied = 'A',
    type = 'text',
    over = [2, 0],
    callout = false,
  } = {}
) {
  const from = await enter(new FileServer());
  const files: [string, File][] = [];
  from.paragraph.text!.insert(copied, 0);
  from.store.updateBlock(from.paragraph, { type });
  for (const one of under) {
    if (typeof one === 'string') {
      const text = new Text(one);
      from.store.addBlock('affine:paragraph', { text }, from.paragraph.id);
    } else {
      const sourceId = await idOf(one);
      files.push([sourceId, one]);
      from.store.addBlock('affine:image', { sourceId }, from.paragraph.id);
    }
  }
  const copy = from.store
    .getTransformer()
    .sliceToSnapshot(Slice.fromModels(from.store, [from.paragraph]))!;

  const { std, store, paragraph } = await enter(server);
  let note = store.getParent(paragraph.id)!;
  if (callout) {
    const id = store.addBlock('affine:callout', {}, note.id);
    note = store.getModelById(id)!;
    store.moveBlocks([paragraph], note);
  }
  paragraph.text!.insert('here', 0);
  store.addBlock('affine:paragraph', { text: new Text('old') }, paragraph.id);
  store.addBlock('affine:paragraph', { text: new Text('below') }, note.id);
  store.resetHistory();
  std.selection.setGroup('note', [
    std.selection.create(TextSelection, {
      from: { blockId: paragraph.id, index: over[0]!, length: over[1]! },
      to: null,
    }),
  ]);
  // The clipboard renews the ids; here the two pages number theirs alike.
  const job = store.getTransformer([
    replaceIdMiddleware(() => crypto.randomUUID()),
    pasteMiddleware(std),
  ]);
  files.forEach(([id, file]) => job.assets.set(id, file));
  await job.snapshotToSlice(copy, store, note.id, 1);
  await settled();
  type Line = string | [string, Line[]];
  const read = ({ text, children }: BlockModel): Line => {
    const line = text?.toString() ?? 'PICTURE';
    return children.length ? [line, children.map(read)] : line;
  };
  return { std, store, page: () => note.children.map(read) };
}

test('a line pasted in another keeps the order of the lines under it', async () => {
  const { std, store, page } = await pasteLineOver(['B', 'C']);
  // The end of the line, what was under it, and the caret, are on the last one.
  expect(page()).toEqual([['heA', ['B', ['Cre', ['old']]]], 'below']);
  const { blockId, index } = std.selection.find(TextSelection)!.from;
  expect(store.getModelById(blockId)!.text!.toString()).toBe('Cre');
  expect(index).toBe(1);
});

test('a line pasted in another keeps the pictures under it', async () => {
  const { store, page } = await pasteLineOver([picture(1), picture(2)]);
  expect(page()).toEqual([['heAre', ['PICTURE', 'PICTURE', 'old']], 'below']);
  expect(namedFiles(store)).toEqual([
    await idOf(picture(1)),
    await idOf(picture(2)),
  ]);
  store.undo();
  expect(page()).toEqual([['here', ['old']], 'below']);
});

test('a picture under it refused: the line below is not taken for it', async () => {
  const log = silenceRefusals();
  const server = new FileServer();
  server.isRefused = () => true;
  const single = await pasteLineOver([picture()], { server });
  expect(single.page()).toEqual([['heAre', ['old']], 'below']);
  const several = await pasteLineOver([picture(), 'B'], { server });
  expect(several.page()).toEqual([['heA', [['Bre', ['old']]]], 'below']);
  expect(log).toHaveBeenCalled();
});

// A callout takes lines and lists only: a picture is written under a line.
test.each([[[picture()]], [[picture(), 'B']]])(
  'a line pasted in a callout keeps the pictures under it',
  async under => {
    const { store, page } = await pasteLineOver(under, { callout: true });
    const [first] = page();
    expect(page()).toHaveLength(2);
    expect(JSON.stringify(first)).toContain('PICTURE');
    expect(JSON.stringify(first)).toContain('old');
    store.undo();
    expect(page()).toEqual([['here', ['old']], 'below']);
  }
);

test('an empty title pasted over a whole line keeps the picture under it', async () => {
  const { page } = await pasteLineOver([picture()], {
    copied: '',
    type: 'h1',
    over: [0, 'here'.length],
  });
  expect(page()).toEqual([['', ['PICTURE', 'old']], 'below']);
});
