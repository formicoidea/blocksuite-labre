/**
 * A dated @-mention (ADR 0061), on a real store: the date and its mode are
 * two optional keys of the stored `mention` attribute, written by the chip's
 * popover through the inline editor, and the host hears about it through the
 * optional `UserService.onMentionDateChange`. The date is a calendar day,
 * stored as its UTC midnight, the same day for every collaborator.
 *
 * What it would have caught:
 * - a fresh mention gaining a `date` or `dateMode` key (an older document no
 *   longer byte-identical once a mention is rendered or rewritten);
 * - a date written as anything but the UTC midnight of the chosen day;
 * - a write that takes two undo steps, or that pushes an empty one when
 *   nothing changes;
 * - "Remove date" leaving `undefined` keys or the mode behind;
 * - a write on a readonly document;
 * - the host told about a remote edit or an undo, or not told about a
 *   local gesture (with the ISO day), or a host without the callback
 *   breaking the write;
 * - the popover reading the chip's last render, which lags a write by a
 *   tick: a day picked then a mode lost the day and dated the mention today
 *   (review of a6abd2e69);
 * - an open popover writing on whatever char sits at the mention's old index
 *   after a peer typed before it or deleted it, or staying open when its
 *   chip leaves the DOM;
 * - the chip not turning red when its day is past, or a start date doing so.
 */
import {
  effects as menuEffects,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { effects as datePickerEffects } from '@labre/affine-components/date-picker';
import { StoreExtensionManager } from '@labre/affine-ext-loader';
import {
  AffineMention,
  locateMention,
  mentionAttributeSchema,
  type MentionDateTarget,
  popMentionDateMenu,
  readMentionDate,
  writeMentionDate,
} from '@labre/affine-inline-mention';
import type { ParagraphBlockModel } from '@labre/affine-model';
import {
  type MentionDateChange,
  UserProvider,
  type UserService,
} from '@labre/affine-shared/services';
import type { AffineTextAttributes } from '@labre/affine-shared/types';
import { calendarDay } from '@labre/affine-shared/utils';
import type { BlockStdScope } from '@labre/std';
import { InlineEditor } from '@labre/std/inline';
import { type Store, Text } from '@labre/store';
import { TestWorkspace } from '@labre/store/test';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';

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
/** Noon UTC on 25 December 2026: the write keeps the day, at UTC midnight. */
const CHRISTMAS_NOON = Date.UTC(2026, 11, 25, 12);
const CHRISTMAS = Date.UTC(2026, 11, 25);
/** The stored day of the viewer's local day `time` falls on. */
const dayOf = (time: number) => calendarDay(time, 'local');

const tick = () => new Promise(resolve => setTimeout(resolve));

let seq = 0;

function paragraphWithMention(
  mention: AffineTextAttributes['mention'],
  extra: { insert: string; attributes?: AffineTextAttributes }[] = []
) {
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
          ...extra,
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

/** The attribute of the mention char at `index` (the first one by default). */
const storedMention = (yText: { toDelta(): unknown }, index = 5) => {
  let offset = 0;
  for (const delta of yText.toDelta() as {
    insert: string;
    attributes?: AffineTextAttributes;
  }[]) {
    if (index >= offset && index < offset + delta.insert.length) {
      return delta.attributes?.mention;
    }
    offset += delta.insert.length;
  }
  return undefined;
};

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
    member: 'u1',
  };
  return { ...board, target };
}

/** A peer's edit: applied to the shared text with a remote origin. */
const asPeer = (store: Store, edit: () => void) =>
  store.doc.spaceDoc.transact(edit, 'remote');

const click = async (testId: string) => {
  await tick();
  const item = document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
  expect(item, testId).not.toBeNull();
  item!.click();
};

describe('the stored mention attribute (ADR 0061)', () => {
  test('a fresh mention stores no date and no mode', () => {
    const { yText } = setup();
    expect(storedMention(yText)).toEqual({ member: 'u1' });
  });

  test('a date and a mode are written at the UTC midnight of the day, as one undo step', () => {
    const { store, yText, target } = setup({
      member: 'u1',
      notification: 'n1',
    });
    expect(
      writeMentionDate(target, { date: CHRISTMAS_NOON, dateMode: 'due' })
    ).not.toBeNull();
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
    expect(writeMentionDate(target, {})).not.toBeNull();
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
    ).toEqual({
      mention: { member: 'u1', date: CHRISTMAS, dateMode: 'start' },
    });
    expect(updates).toEqual([]);
    expect(store.canUndo).toBe(false);
  });

  test('a readonly document writes nothing', () => {
    const { store, yText, target } = setup();
    store.readonly = true;
    expect(writeMentionDate(target, { date: CHRISTMAS })).toBeNull();
    expect(storedMention(yText)).toEqual({ member: 'u1' });
  });
});

describe('the host hears a local gesture only (UserService.onMentionDateChange)', () => {
  const users = (onMentionDateChange: (change: MentionDateChange) => void) =>
    ({ onMentionDateChange }) as Partial<UserService>;

  test('a local write tells the host the member, the date, the ISO day and the mode', () => {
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
      day: '2026-12-25',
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
    expect(told.mock.lastCall?.[0]).not.toHaveProperty('day');
  });

  test('an undo, a remote edit and an unchanged write tell nothing', () => {
    const told = vi.fn();
    const { store, yText, target } = setup(undefined, users(told));
    writeMentionDate(target, { date: CHRISTMAS, dateMode: 'due' });
    told.mockClear();

    store.undo();
    asPeer(store, () =>
      yText.format(5, 1, {
        mention: { member: 'u1', date: CHRISTMAS, dateMode: 'expire' },
      })
    );
    expect(storedMention(yText)).toMatchObject({ dateMode: 'expire' });

    writeMentionDate(target, { date: CHRISTMAS, dateMode: 'expire' });
    expect(told).not.toHaveBeenCalled();
  });

  test('a host without the callback, or without a user service, still gets the write', () => {
    const bare = setup(undefined, {});
    writeMentionDate(bare.target, { date: CHRISTMAS });
    expect(storedMention(bare.yText)).toEqual({
      member: 'u1',
      date: CHRISTMAS,
    });
    const none = setup();
    writeMentionDate(none.target, { date: CHRISTMAS });
    expect(storedMention(none.yText)).toEqual({
      member: 'u1',
      date: CHRISTMAS,
    });
  });
});

describe('a popover whose mention moved or went away', () => {
  test('a peer typing before the mention: the write follows the mention', () => {
    const { store, yText, target } = setup();
    asPeer(store, () => yText.insert(0, 'xx'));
    // `target.index` still says 5, where the text now holds a space.
    expect(locateMention(target)?.index).toBe(7);
    expect(writeMentionDate(target, { date: CHRISTMAS })).not.toBeNull();
    expect(storedMention(yText, 7)).toEqual({ member: 'u1', date: CHRISTMAS });
    expect(yText.toString().slice(0, 7)).toBe('xxPing ');
    expect(storedMention(yText, 5)).toBeUndefined();
  });

  test('a mention deleted by a peer: nothing is written and the popover closes', async () => {
    const { store, yText, target } = setup();
    const anchor = document.createElement('span');
    document.body.append(anchor);
    popMentionDateMenu(popupTargetFromElement(anchor), target);
    await tick();
    asPeer(store, () => yText.delete(5, 1));
    const before = yText.toDelta();
    await click('mention-date-mode-due');
    expect(yText.toDelta()).toEqual(before);
    await tick();
    expect(
      document.querySelector('[data-testid="mention-date-mode-due"]')
    ).toBeNull();
  });

  test('two mentions of the member and a lost hint: no guess, nothing written', () => {
    const board = paragraphWithMention({ member: 'u1' }, [
      { insert: ' and ' },
      { insert: ' ', attributes: { mention: { member: 'u1' } } },
    ]);
    const target: MentionDateTarget = {
      std: stdWith(board.store),
      editor: board.editor,
      index: 3,
      blockId: board.paragraphId,
      member: 'u1',
    };
    expect(locateMention(target)).toBeNull();
    expect(writeMentionDate(target, { date: CHRISTMAS })).toBeNull();
    expect(locateMention({ ...target, index: 11 })?.index).toBe(11);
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
  ] as const)('a past day with %s shows red: %s', async (_l, mode, red) => {
    const span = await chip({
      member: 'u1',
      date: dayOf(Date.now() - 3 * DAY),
      ...(mode ? { dateMode: mode } : {}),
    });
    expect(span.dataset.past).toBe(String(red));
    expect(span.textContent).toContain('@Ana · ');
  });

  test('the stored day shows as that day, read in UTC', async () => {
    const span = await chip({ member: 'u1', date: CHRISTMAS, dateMode: 'due' });
    expect(span.textContent).toContain('Dec 25, 2026');
  });

  test('today is not past', async () => {
    const span = await chip({
      member: 'u1',
      date: dayOf(Date.now()),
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

  test('a date out of the Date range (hostile document) shows the name alone, without throwing', async () => {
    const span = await chip({ member: 'u1', date: 1e20, dateMode: 'due' });
    expect(span.textContent?.replace(/\u200b/g, '')).toBe('@Ana');
    expect(span.dataset.past).toBe('false');
    expect(readMentionDate({ member: 'u1', date: 1e20 })).toEqual({});
    expect(readMentionDate({ member: 'u1', date: -8.64e15 })).toEqual({
      date: -8.64e15,
    });
  });

  test('readonly: the date shows, the popover does not open', async () => {
    const span = await chip(
      { member: 'u1', date: dayOf(Date.now() - 3 * DAY) },
      true
    );
    expect(span.dataset.past).toBe('true');
    const node = span.closest('affine-mention')!;
    const menus = () =>
      document.querySelectorAll('[data-testid="mention-date-menu"]').length;
    const before = menus();
    node.openDateMenu();
    span.click();
    expect(menus()).toBe(before);
  });
});

describe('the popover, opened from the real chip', () => {
  /**
   * The chip in a block, over the real store and inline editor. Its `delta`
   * is set once and never refreshed: the harshest form of the tick a chip's
   * render lags a write by.
   */
  async function mountedChip(users?: Partial<UserService>) {
    const board = setup(undefined, users);
    const block = document.createElement('div');
    block.dataset.blockId = board.paragraphId;
    Object.assign(block, { blockId: board.paragraphId });
    const node = document.createElement('affine-mention');
    node.delta = { insert: ' ', attributes: { mention: { member: 'u1' } } };
    node.std = board.target.std;
    node.editor = board.editor;
    node.startOffset = 5;
    block.append(node);
    document.body.append(block);
    await node.updateComplete;
    return { ...board, node };
  }

  /** A day of the month the picker opens on, other than today. */
  function pickableDay() {
    const today = new Date();
    const date = today.getDate() === 15 ? 16 : 15;
    const local = new Date(today.getFullYear(), today.getMonth(), date);
    const pad = (value: number) => String(value).padStart(2, '0');
    return {
      stored: Date.UTC(local.getFullYear(), local.getMonth(), date),
      cell: `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(date)}`,
    };
  }

  test('a day picked, then a mode: the day is kept, the host told it once each', async () => {
    const told = vi.fn();
    const { yText, node } = await mountedChip({
      userInfo$: () => signal({ id: 'u1', name: 'Ana' }),
      isLoading$: () => signal(false),
      error$: () => signal(null),
      revalidateUserInfo: () => {},
      onMentionDateChange: told,
    });
    node.click();
    await tick();
    const { stored, cell } = pickableDay();
    const picker = document.querySelector('date-picker')!;
    await picker.updateComplete;
    const dayCell = picker.shadowRoot!.querySelector<HTMLElement>(
      `[data-date="${cell}"]`
    );
    expect(dayCell).not.toBeNull();
    dayCell!.click();
    expect(storedMention(yText)).toEqual({ member: 'u1', date: stored });

    await click('mention-date-mode-due');
    expect(storedMention(yText)).toEqual({
      member: 'u1',
      date: stored,
      dateMode: 'due',
    });
    expect(told).toHaveBeenCalledTimes(2);
    expect(told.mock.lastCall?.[0]).toMatchObject({
      date: stored,
      dateMode: 'due',
      previous: { date: stored },
    });

    await click('mention-date-mode-start');
    expect(storedMention(yText)).toMatchObject({
      date: stored,
      dateMode: 'start',
    });
    await click('mention-date-remove');
    expect(storedMention(yText)).toEqual({ member: 'u1' });
  });

  test('a mode picked before any day dates the mention today', async () => {
    const { yText, node } = await mountedChip();
    node.click();
    await click('mention-date-mode-expire');
    expect(storedMention(yText)).toEqual({
      member: 'u1',
      date: dayOf(Date.now()),
      dateMode: 'expire',
    });
  });

  test('the chip leaving the DOM closes its popover', async () => {
    const { node } = await mountedChip();
    node.click();
    await tick();
    expect(
      document.querySelector('[data-testid="mention-date-mode-due"]')
    ).not.toBeNull();
    node.remove();
    await tick();
    expect(
      document.querySelector('[data-testid="mention-date-mode-due"]')
    ).toBeNull();
  });
});
