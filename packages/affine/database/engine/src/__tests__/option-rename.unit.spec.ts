import { effects as menuEffects } from '@labre/affine-components/context-menu';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  MultiTagSelect,
  type TagOptionEdits,
} from '../core/component/tags/multi-tag-select.js';
import { SelectGroupView } from '../core/group-by/renderer/select-group.js';
import type { SelectTag } from '../core/logical/index.js';

/**
 * An option is renamed once, when its field is left.
 *
 * The field wrote at each letter: a name half typed was the option's name for
 * the whole base, each letter was an entry of the history, and Escape kept
 * what was typed. The same field serves the options of a cell, of the title
 * band and the title of a board's column.
 *
 * What it would have caught:
 * - a write per letter, or a second one when the menu closes after the field;
 * - Escape keeping the typed name, or writing the old one back;
 * - a name lost when a click elsewhere closes the menu;
 * - a menu closed untouched undoing the rename someone else made meanwhile.
 */

const OPTIONS: SelectTag[] = [
  { id: 'a', value: 'Doing', color: 'var(--affine-tag-blue)' },
  { id: 'b', value: 'Done', color: 'var(--affine-tag-green)' },
];

beforeAll(() => {
  if (!customElements.get('affine-menu')) menuEffects();
  const elements: [string, CustomElementConstructor][] = [
    ['affine-multi-tag-select', MultiTagSelect],
    ['data-view-group-title-select-view', SelectGroupView],
  ];
  elements.forEach(([name, element]) => {
    if (!customElements.get(name)) customElements.define(name, element);
  });
});

afterEach(() => {
  document.body.replaceChildren();
});

/** The name field of the menu just opened, focused as a menu does. */
async function nameField() {
  const field = await vi.waitUntil(() =>
    document.querySelector<HTMLInputElement>(
      'affine-menu input.affine-menu-input'
    )
  );
  field.focus();
  return field;
}

const type = (field: HTMLInputElement, text: string) => {
  for (let i = 1; i <= text.length; i++) {
    field.value = text.slice(0, i);
    field.dispatchEvent(new InputEvent('input', { bubbles: true }));
  }
};
const press = (field: HTMLInputElement, key: string) =>
  field.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
const clickElsewhere = () =>
  document
    .querySelector('affine-menu')!
    .parentElement!.dispatchEvent(new MouseEvent('mousedown'));

const cell = async (optionEdits: TagOptionEdits) => {
  const options = signal(OPTIONS);
  const write = vi.fn((next: SelectTag[]) => {
    options.value = next;
  });
  const picker = new MultiTagSelect();
  picker.value = signal(['b']);
  picker.options = options;
  picker.onChange = vi.fn();
  picker.onComplete = vi.fn();
  picker.onOptionsChange = write;
  picker.optionEdits = optionEdits;
  document.body.append(picker);
  await picker.updateComplete;
  picker.querySelector<HTMLElement>('[data-testid="option-more"]')!.click();
  const names = () =>
    write.mock.calls.map(([next]) => next.find(tag => tag.id === 'a')?.value);
  return { field: await nameField(), names, options };
};

const board = async () => {
  const title = new SelectGroupView();
  const data$ = signal({ options: OPTIONS });
  const names: (string | undefined)[] = [];
  title.readonly = false;
  title.group = {
    value: 'a',
    property: { data$ },
    manager: {
      updateData: (next: { options: SelectTag[] }) => {
        data$.value = next;
        names.push(next.options.find(tag => tag.id === 'a')?.value);
      },
    },
  } as never;
  document.body.append(title);
  await title.updateComplete;
  title
    .querySelector<HTMLElement>('.data-view-group-title-select-view')!
    .click();
  return { field: await nameField(), names: () => names };
};

const PLACES = [
  ['a cell', () => cell('all')],
  ['the title band', () => cell('create-rename')],
  ["a board's column", board],
] as const;

describe.each(PLACES)('an option renamed from %s', (_place, open) => {
  it('is written once, on Enter', async () => {
    const { field, names } = await open();
    type(field, 'In progress');
    expect(names()).toEqual([]);
    press(field, 'Enter');
    expect(names()).toEqual(['In progress']);
    expect(document.querySelector('affine-menu')).toBeNull();
  });

  it('is written once, when a click elsewhere closes the menu', async () => {
    const { field, names } = await open();
    type(field, 'In progress');
    clickElsewhere();
    expect(document.querySelector('affine-menu')).toBeNull();
    expect(names()).toEqual(['In progress']);
  });

  it('keeps its name on Escape', async () => {
    const { field, names } = await open();
    type(field, 'In progress');
    press(field, 'Escape');
    expect(field.value).toBe('Doing');
    clickElsewhere();
    expect(names()).toEqual([]);
  });
});

it('a menu closed untouched leaves the name someone else gave', async () => {
  const { names, options } = await cell('all');
  options.value = [{ ...OPTIONS[0]!, value: 'Renamed' }, OPTIONS[1]!];
  clickElsewhere();
  expect(names()).toEqual([]);
});
