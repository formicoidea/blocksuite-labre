import {
  menu,
  type MenuConfig,
  type MenuHandler,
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
  calendarDay,
  DATE_MODES,
  type DateMode,
  isoDay,
  localDateOfDay,
  readDateMode,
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
  /**
   * Where the mention was last seen in `editor`'s text: a hint, re-checked
   * against the text before every read and write (`locateMention`).
   */
  index: number;
  /** The block whose text holds the mention, for the host's notification. */
  blockId: string;
  /** The mentioned member: what tells this mention from the char beside it. */
  member: string;
};

/** A mention found in the text: its index and its attribute as stored. */
export type LocatedMention = { index: number; mention: MentionAttribute };

/**
 * The mention `target` names, read from the editor's TEXT, never from a
 * chip's last render (a chip's delta is refreshed a tick after a write).
 * The char at `target.index` when it still holds a mention of
 * `target.member`; otherwise the one mention of that member in the text, when
 * there is exactly one (a peer typed before it); otherwise `null` (a peer
 * deleted it, or the member is mentioned twice and the hint is lost).
 */
export function locateMention(
  target: MentionDateTarget
): LocatedMention | null {
  const found: LocatedMention[] = [];
  let offset = 0;
  for (const delta of target.editor.yText.toDelta() as {
    insert?: unknown;
    attributes?: AffineTextAttributes;
  }[]) {
    const length = typeof delta.insert === 'string' ? delta.insert.length : 1;
    const mention = delta.attributes?.mention;
    if (mention?.member === target.member) {
      // Two identical mentions side by side are one delta of two chars.
      for (let i = 0; i < length; i++) {
        found.push({ index: offset + i, mention });
      }
    }
    offset += length;
  }
  return (
    found.find(entry => entry.index === target.index) ??
    (found.length === 1 ? found[0] : null)
  );
}

/**
 * The date and mode a mention attribute stores, as this client reads them.
 * A date outside what a `Date` holds (±8.64e15 ms, a hostile or corrupt
 * shared document) reads as no date: `toISOString` and `Intl` would throw
 * on it, taking the chip's render and every export of the line with them.
 */
export function readMentionDate(
  mention: AffineTextAttributes['mention']
): MentionDate {
  const date = mention?.date;
  if (
    typeof date !== 'number' ||
    !Number.isFinite(date) ||
    Math.abs(date) > 8.64e15
  ) {
    return {};
  }
  const dateMode = readDateMode(mention?.dateMode);
  return dateMode ? { date, dateMode } : { date };
}

/**
 * The attribute `next` makes of `mention`: `date` and `dateMode` written
 * only when set, never as `undefined`, so a mention whose date is removed
 * stores exactly what it stored before it had one. `next.date` is a stored
 * UTC day; it is floored to its UTC midnight. A mode without a date is
 * dropped (no date, nothing to qualify).
 */
export function mentionWithDate(
  mention: MentionAttribute,
  next: MentionDate
): MentionAttribute {
  const { date: _date, dateMode: _mode, ...rest } = mention;
  if (next.date === undefined) return rest;
  const date = calendarDay(next.date, 'utc');
  return next.dateMode
    ? { ...rest, date, dateMode: next.dateMode }
    : { ...rest, date };
}

/**
 * Writes `next` on the mention `target` names, as one undo step, and tells
 * the host (`UserService.onMentionDateChange`, ADR 0061). The only caller is
 * a local gesture of the popover: a remote edit, a paste or an undo never
 * comes through here, so the host is never told about one.
 *
 * Returns the mention as stored afterwards; nothing is written, nor told,
 * when nothing changes. `null` when it cannot write: a readonly store, or a
 * mention no longer found (`locateMention`).
 */
export function writeMentionDate(
  target: MentionDateTarget,
  next: MentionDate
): { mention: MentionAttribute } | null {
  const { std, editor } = target;
  if (std.store.readonly || editor.isReadonly) return null;
  const located = locateMention(target);
  if (!located) return null;
  const current = located.mention;
  const attribute = mentionWithDate(current, next);
  if (
    attribute.date === current.date &&
    attribute.dateMode === current.dateMode
  ) {
    return { mention: current };
  }

  std.store.captureSync();
  editor.formatText(
    { index: located.index, length: 1 },
    { mention: attribute }
  );

  const written = readMentionDate(attribute);
  std.getOptional(UserProvider)?.onMentionDateChange?.({
    docId: std.store.id,
    blockId: target.blockId,
    member: current.member,
    ...(current.notification === undefined
      ? {}
      : { notification: current.notification }),
    ...written,
    ...(written.date === undefined ? {} : { day: isoDay(written.date) }),
    previous: readMentionDate(current),
  });
  return { mention: attribute };
}

/**
 * The chip's popover (ADR 0061): a date picker, the mode (None, Due date,
 * Expiry date, Start date) and "Remove date", built from the library's
 * context menu like every other popover. Picking a day or a mode writes at
 * once and keeps the popover open, so date and mode can be set in either
 * order; a mode picked before any day dates the mention today (the viewer's
 * calendar). The popover closes when its mention can no longer be found.
 */
export function popMentionDateMenu(
  anchor: PopupTarget,
  target: MentionDateTarget
): MenuHandler {
  const { std } = target;
  const say = (wording: ChromeWording) => translateKey(std, ...wording);
  // The state of the menu is the attribute last read from the text or last
  // written, never a chip's render, which lags a write by a tick.
  const state$ = signal(readMentionDate(locateMention(target)?.mention));
  let handler: MenuHandler | undefined;
  const write = (next: MentionDate) => {
    const result = writeMentionDate(target, next);
    if (!result) {
      // `menu.close` is idempotent, unlike the popup handler's own close.
      handler?.menu.close();
      return;
    }
    state$.value = readMentionDate(result.mention);
  };

  const picker = new DatePicker();
  picker.wording = say;
  picker.locale = formatLocale(std);
  const shown = state$.peek().date;
  picker.value = shown === undefined ? Date.now() : localDateOfDay(shown);
  picker.onChange = (picked: Date) => {
    // The day the viewer clicked on their own calendar. The stored mode as
    // is: one a newer client appended survives a new day.
    write({
      date: calendarDay(picked.getTime(), 'local'),
      dateMode: locateMention(target)?.mention.dateMode,
    });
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
        write({
          date: date ?? calendarDay(Date.now(), 'local'),
          dateMode: mode,
        });
      },
    });

  handler = popMenu(anchor, {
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
  return handler;
}
