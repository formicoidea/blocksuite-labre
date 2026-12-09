import {
  menu,
  type MenuConfig,
  popMenu,
  type PopupTarget,
} from '@labre/affine-components/context-menu';
import { DatePicker } from '@labre/affine-components/date-picker';
import {
  type ChromeWording,
  DATE_MODE_NONE,
  DATE_MODE_WORDINGS,
  formatLocale,
  type MentionDate,
  translateKey,
  UserProvider,
} from '@labre/affine-shared/services';
import type { AffineTextAttributes } from '@labre/affine-shared/types';
import {
  DATE_MODES,
  type DateMode,
  readDateMode,
  startOfLocalDay,
} from '@labre/affine-shared/utils';
import type { BlockStdScope } from '@labre/std';
import type { InlineEditor } from '@labre/std/inline';
import { signal } from '@preact/signals-core';
import { html } from 'lit';

import { MENTION_DATE_REMOVE } from './translations.js';

type MentionAttribute = NonNullable<AffineTextAttributes['mention']>;

/** One mention chip, as its popover writes it: the embed char it sits on. */
export type MentionDateTarget = {
  std: BlockStdScope;
  editor: InlineEditor<AffineTextAttributes>;
  /** The index of the mention's embed char in `editor`'s text. */
  index: number;
  /** The block whose text holds the mention, for the host's notification. */
  blockId: string;
  /** The mention as stored right now (the chip's delta). */
  read: () => AffineTextAttributes['mention'];
};

/** The date and mode a mention attribute stores, as this client reads them. */
export function readMentionDate(
  mention: AffineTextAttributes['mention']
): MentionDate {
  const date = mention?.date;
  if (typeof date !== 'number' || !Number.isFinite(date)) return {};
  const dateMode = readDateMode(mention?.dateMode);
  return dateMode ? { date, dateMode } : { date };
}

/**
 * The attribute `next` makes of `mention`: `date` and `dateMode` written
 * only when set, never as `undefined`, so a mention whose date is removed
 * stores exactly what it stored before it had one. A mode without a date is
 * dropped (no date, nothing to qualify).
 */
export function mentionWithDate(
  mention: MentionAttribute,
  next: MentionDate
): MentionAttribute {
  const { date: _date, dateMode: _mode, ...rest } = mention;
  if (next.date === undefined) return rest;
  const date = startOfLocalDay(next.date);
  return next.dateMode
    ? { ...rest, date, dateMode: next.dateMode }
    : { ...rest, date };
}

/**
 * Writes `next` on the mention at `target`, as one undo step, and tells the
 * host (`UserService.onMentionDateChange`, ADR 0061). Nothing is written,
 * nor told, when the store is readonly or nothing changes. The only caller
 * is a local gesture of the popover: a remote edit, a paste or an undo never
 * comes through here, so the host is never told about one.
 *
 * Returns whether it wrote.
 */
export function writeMentionDate(
  target: MentionDateTarget,
  next: MentionDate
): boolean {
  const { std, editor } = target;
  if (std.store.readonly || editor.isReadonly) return false;
  const current = target.read();
  if (!current?.member) return false;
  const attribute = mentionWithDate(current, next);
  if (
    attribute.date === current.date &&
    attribute.dateMode === current.dateMode
  )
    return false;

  std.store.captureSync();
  editor.formatText({ index: target.index, length: 1 }, { mention: attribute });

  const previous = readMentionDate(current);
  const written = readMentionDate(attribute);
  std.getOptional(UserProvider)?.onMentionDateChange?.({
    docId: std.store.id,
    blockId: target.blockId,
    member: current.member,
    ...(current.notification === undefined
      ? {}
      : { notification: current.notification }),
    ...written,
    previous,
  });
  return true;
}

/**
 * The chip's popover (ADR 0061): a date picker, the mode (None, Due date,
 * Expiry date, Start date) and "Remove date", built from the library's
 * context menu like every other popover. Picking a day or a mode writes at
 * once and keeps the popover open, so date and mode can be set in either
 * order; a mode picked before any day dates the mention today.
 */
export function popMentionDateMenu(
  anchor: PopupTarget,
  target: MentionDateTarget
) {
  const { std } = target;
  const say = (wording: ChromeWording) => translateKey(std, ...wording);
  const state$ = signal(readMentionDate(target.read()));
  const write = (next: MentionDate) => {
    writeMentionDate(target, next);
    state$.value = readMentionDate(target.read());
  };

  const picker = new DatePicker();
  picker.wording = say;
  picker.locale = formatLocale(std);
  picker.value = state$.peek().date ?? Date.now();
  picker.onChange = (day: Date) => {
    // The stored mode as is: one a newer client appended survives a new day.
    write({ date: day.getTime(), dateMode: target.read()?.dateMode });
  };

  const modeAction = (mode: DateMode | undefined): MenuConfig =>
    menu.action({
      name: say(mode ? DATE_MODE_WORDINGS[mode] : DATE_MODE_NONE),
      isSelected: state$.value.dateMode === mode,
      closeOnSelect: false,
      testId: `mention-date-mode-${mode ?? 'none'}`,
      select: () => {
        const { date } = state$.peek();
        if (date === undefined && mode === undefined) return;
        write({ date: date ?? Date.now(), dateMode: mode });
      },
    });

  return popMenu(anchor, {
    options: {
      testId: 'mention-date-menu',
      items: [
        () => html`<div class="mention-date-picker">${picker}</div>`,
        menu.dynamic(() => [
          menu.group({
            items: [undefined, ...DATE_MODES].map(modeAction),
          }),
          menu.group({
            items: [
              menu.action({
                name: say(MENTION_DATE_REMOVE),
                hide: () => state$.value.date === undefined,
                testId: 'mention-date-remove',
                class: { 'delete-item': true },
                select: () => write({}),
              }),
            ],
          }),
        ]),
      ],
    },
  });
}
