/**
 * A dated @-mention (ADR 0061), on a real store: the date and its mode are
 * two optional keys of the stored `mention` attribute, written by the chip's
 * popover through the inline editor, and the host hears about it through the
 * optional `UserService.onMentionDateChange`.
 *
 * What it would have caught:
 * - a fresh mention gaining a `date` or `dateMode` key (an older document no
 *   longer byte-identical once a mention is rendered or rewritten);
 * - a date written as anything but the local midnight of the chosen day;
 * - a write that takes two undo steps, or that pushes an empty one when
 *   nothing changes;
 * - "Remove date" leaving `undefined` keys or the mode behind;
 * - a write on a readonly document;
 * - the host told about a remote edit or an undo, or not told about a
 *   local gesture, or a host without the callback breaking the write;
 * - the chip not turning red when its date is past, or a start date doing so;
 * - the popover's mode entries not writing (the real context menu is mounted).
 */
import {
  effects as menuEffects,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { effects as datePickerEffects } from '@labre/affine-components/date-picker';
import { StoreExtensionManager } from '@labre/affine-ext-loader';
import {
  AffineMention,
  mentionAttributeSchema,
  popMentionDateMenu,
  writeMentionDate,
  type MentionDateTarget,
} from '@labre/affine-inline-mention';
import type { ParagraphBlockModel } from '@labre/affine-model';
import {
  type MentionDateChange,
  UserProvider,
  type UserService,
} from '@labre/affine-shared/services';
import type { AffineTextAttributes } from '@labre/affine-shared/types';
import type { BlockStdScope } from '@labre/std';
import { InlineEditor } from '@labre/std/inline';
import { type Store, Text } from '@labre/store';
import { TestWorkspace } from '@labre/store/test';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import * as Y from 'yjs';

import { getInternalStoreExtensions } from '../extensions/store.js';

beforeAll(() => {
  if (!customElements.get('affine-menu')) menuEffects();
  if (!customElements.get('date-picker')) datePickerEffects();
  if (!customElements.get('affine-mention')) {
    customElements.define('affine-mention', AffineMention);
  }
});

afterEach(() => {
  document.body.innerHTML = '';
});

const DAY = 24 * 60 * 60 * 1000;
/** Noon on 25 December 2026: the write keeps the day, at local midnight. */
const CHRISTMAS_NOON = new Date(2026, 11, 25, 12).getTime();
const CHRISTMAS = new Date(2026, 11, 25).getTime();

let seq = 0;

function paragraphWithMention(mention: AffineTextAttributes['mention']) {
  const manager = new StoreExtensionManager(getInternalStoreExtensions({}));
  const id = `mention-date-${seq++}`;
  const collection = new TestWorkspace({ id });
  collection.storeExtensions = manager.get('store');
  collection.meta.initialize();
  const store = collection.createDoc(id).getStore({ id });
  let paragraphId = '';
  store.load(() => {
    const root = store.addBlock('affine:page', { title: new Text('t') });
    const note = store.addBlock('affine:note', {}, root);
    paragraphId = store.addBlock(
      'affine:paragraph',
      {
        text: new Text<AffineTextAttributes>([
          { insert: 'Ping ' },
          { insert: ' ', attributes: { mention } },
        ]),
      },
      note
    );
  });
  store.resetHistory();
  const paragraph = store.getModelById(paragraphId) as ParagraphBlockModel;
  const yText = paragraph.props.text.yText;
  const editor = new InlineEditor<AffineTextAttributes>(yText);
  editor.attributeService.setAttributeSchema(mentionAttributeSchema as never);
  return { store, paragraphId, yText, editor };
}

const storedMention = (yText: Y.Text) =>
  (yText.toDelta() as { attributes?: AffineTextAttributes }[])[1]?.attributes
    ?.mention;

function stdWith(store: Store, users?: Partial<UserService>): BlockStdScope {
  return {
    store,
    getOptional: (identifier: unknown) =>
      identifier === UserProvider ? (users ?? null) : null,
  } as unknown as BlockStdScope;
}

function setup(
  mention: AffineTextAttributes['mention'] = { member: 'u1' },
  users?: Partial<UserService>
) {
  const board = paragraphWithMention(mention);
  const target: MentionDateTarget = {
    std: stdWith(board.store, users),
    editor: board.editor,
    index: 5,
    blockId: board.paragraphId,
    read: () => storedMention(board.yText),
  };
  return { ...board, target };
}

describe('the stored mention attribute (ADR 0061)', () => {
  test('a fresh mention stores no date and no mode', () => {
    const { yText } = setup();
    expect(storedMention(yText)).toEqual({ member: 'u1' });
  });

  test('a date and a mode are written at the local midnight of the day, as one undo step', () => {
    const { store, yText, target } = setup({
      member: 'u1',
      notification: 'n1',
    });
    expect(
      writeMentionDate(target, { date: CHRISTMAS_NOON, dateMode: 'due' })
    ).toBe(true);
    expect(storedMention(yText)).toEqual({
      member: 'u1',
      notification: 'n1',
      date: CHRISTMAS,
      dateMode: 'due',
    });
    expect(store.canUndo).toBe(true);
    store.undo();
    expect(storedMention(yText)).toEqual({ member: 'u1', notification: 'n1' });
    expect(store.canUndo).toBe(false);
  });

  test('removing the date takes the mode with it and leaves no key behind', () => {
    const { yText, target } = setup({
      member: 'u1',
      date: CHRISTMAS,
      dateMode: 'expire',
    });
    expect(writeMentionDate(target, {})).toBe(true);
    const mention = storedMention(yText)!;
    expect(mention).toEqual({ member: 'u1' });
    expect(Object.keys(mention)).toEqual(['member']);
  });

  test('an unchanged write writes nothing and pushes no undo step', () => {
    const { store, target } = setup({
      member: 'u1',
      date: CHRISTMAS,
      dateMode: 'start',
    });
    const updates: Uint8Array[] = [];
    store.doc.spaceDoc.on('update', u => updates.push(u));
    expect(
      writeMentionDate(target, { date: CHRISTMAS_NOON, dateMode: 'start' })
    ).toBe(false);
    expect(updates).toEqual([]);
    expect(store.canUndo).toBe(false);
  });

  test('a readonly document writes nothing', () => {
    const { store, yText, target } = setup();
    store.readonly = true;
    expect(writeMentionDate(target, { date: CHRISTMAS })).toBe(false);
    expect(storedMention(yText)).toEqual({ member: 'u1' });
  });
});

describe('the host hears a local gesture only (UserService.onMentionDateChange)', () => {
  const users = (onMentionDateChange: (change: MentionDateChange) => void) =>
    ({ onMentionDateChange }) as Partial<UserService>;

  test('a local write tells the host the member, the date and the mode', () => {
    const told = vi.fn();
    const { store, paragraphId, target } = setup(
      { member: 'u1', notification: 'n1' },
      users(told)
    );
    writeMentionDate(target, { date: CHRISTMAS, dateMode: 'due' });
    expect(told).toHaveBeenCalledTimes(1);
    expect(told).toHaveBeenCalledWith({
      docId: store.id,
      blockId: paragraphId,
      member: 'u1',
      notification: 'n1',
      date: CHRISTMAS,
      dateMode: 'due',
      previous: {},
    });
    writeMentionDate(target, {});
    expect(told).toHaveBeenLastCalledWith(
      expect.objectContaining({
        previous: { date: CHRISTMAS, dateMode: 'due' },
      })
    );
    expect(told.mock.lastCall?.[0]).not.toHaveProperty('date');
  });

  test('an undo, a remote edit and an unchanged write tell nothing', () => {
    const told = vi.fn();
    const { store, yText, target } = setup(undefined, users(told));
    writeMentionDate(target, { date: CHRISTMAS, dateMode: 'due' });
    told.mockClear();

    store.undo();
    // A peer dates the mention: its update arrives with a remote origin.
    const peer = new Y.Doc();
    Y.applyUpdate(peer, Y.encodeStateAsUpdate(store.doc.spaceDoc));
    const before = Y.encodeStateVector(peer);
    const peerText = peer
      .getMap<Y.Map<unknown>>('blocks')
      .get(target.blockId)!
      .get('prop:text') as Y.Text;
    peerText.format(5, 1, {
      mention: { member: 'u1', date: CHRISTMAS, dateMode: 'expire' },
    });
    Y.applyUpdate(
      store.doc.spaceDoc,
      Y.encodeStateAsUpdate(peer, before),
      'remote'
    );
    expect(storedMention(yText)).toMatchObject({ dateMode: 'expire' });

    writeMentionDate(target, { date: CHRISTMAS, dateMode: 'expire' });
    expect(told).not.toHaveBeenCalled();
  });

  test('a host without the callback, or without a user service, still gets the write', () => {
    const bare = setup(undefined, {});
    expect(writeMentionDate(bare.target, { date: CHRISTMAS })).toBe(true);
    const none = setup();
    expect(writeMentionDate(none.target, { date: CHRISTMAS })).toBe(true);
    expect(storedMention(none.yText)).toEqual({
      member: 'u1',
      date: CHRISTMAS,
    });
  });
});

describe('the chip', () => {
  const chipUsers = {
    userInfo$: () => signal({ id: 'u1', name: 'Ana' }),
    isLoading$: () => signal(false),
    error$: () => signal(null),
    revalidateUserInfo: () => {},
  } satisfies UserService;

  async function chip(
    mention: AffineTextAttributes['mention'],
    readonly = false
  ) {
    const node = document.createElement('affine-mention');
    node.delta = { insert: ' ', attributes: { mention } };
    node.std = {
      store: { readonly },
      getOptional: (identifier: unknown) =>
        identifier === UserProvider ? chipUsers : null,
    } as never;
    document.body.append(node);
    await node.updateComplete;
    return node.querySelector<HTMLElement>('.affine-mention')!;
  }

  test.each([
    ['no mode', undefined, true],
    ['a due date', 'due', true],
    ['an expiry date', 'expire', true],
    ['a start date', 'start', false],
  ] as const)('a past date with %s shows red: %s', async (_l, mode, red) => {
    const span = await chip({
      member: 'u1',
      date: Date.now() - 3 * DAY,
      ...(mode ? { dateMode: mode } : {}),
    });
    expect(span.dataset.past).toBe(String(red));
    expect(span.textContent).toContain('@Ana · ');
  });

  test('a date today is not past', async () => {
    const span = await chip({
      member: 'u1',
      date: Date.now(),
      dateMode: 'due',
    });
    expect(span.dataset.past).toBe('false');
    expect(span.title).toMatch(/^Due date: /);
  });

  test('a mention with no date shows the name alone', async () => {
    const span = await chip({ member: 'u1' });
    expect(span.textContent?.replace(/​/g, '')).toBe('@Ana');
    expect(span.dataset.past).toBe('false');
    expect(span.hasAttribute('title')).toBe(false);
  });

  test('readonly: the date shows, the popover does not open', async () => {
    const span = await chip({ member: 'u1', date: Date.now() - 3 * DAY }, true);
    expect(span.dataset.past).toBe('true');
    const node = span.closest('affine-mention')!;
    expect(node.openDateMenu()).toBeUndefined();
  });
});

describe('the popover', () => {
  test('a mode picked before any day dates the mention today, and Remove date clears it', async () => {
    const { yText, target } = setup();
    const anchor = document.createElement('span');
    document.body.append(anchor);
    const handler = popMentionDateMenu(popupTargetFromElement(anchor), target);
    const click = async (testId: string) => {
      await new Promise(resolve => setTimeout(resolve));
      const item = document.querySelector<HTMLElement>(
        `[data-testid="${testId}"]`
      );
      expect(item, testId).not.toBeNull();
      item!.click();
    };

    await click('mention-date-mode-due');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    expect(storedMention(yText)).toEqual({
      member: 'u1',
      date: today.getTime(),
      dateMode: 'due',
    });

    await click('mention-date-mode-start');
    expect(storedMention(yText)).toMatchObject({ dateMode: 'start' });

    await click('mention-date-remove');
    expect(storedMention(yText)).toEqual({ member: 'u1' });
    handler.close();
  });
});
