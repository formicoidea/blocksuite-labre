/**
 * The option schema used to strip the category. A display-only sort also
 * made Enter choose a different option than the highlighted one.
 */
import { effects as menuEffects } from '@labre/affine-components/context-menu';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';

import { MultiTagSelect } from '../core/component/tags/multi-tag-select.js';
import {
  changedOption,
  moveOption,
} from '../core/component/tags/option-group.js';
import {
  type SelectTag,
  SelectTagSchema,
} from '../core/logical/type-presets.js';
import { SelectPropertySchema } from '../property-presets/select/define.js';

const plain: SelectTag = { id: 'a', color: 'blue', value: 'Other' };
const options: SelectTag[] = [
  { ...plain, id: 'b', value: 'Sent', group: 'done' },
  plain,
  { ...plain, id: 'c', value: 'Start', group: 'todo' },
  { ...plain, id: 'd', value: 'Signed', group: 'done' },
];

beforeAll(() => {
  if (!customElements.get('affine-menu')) menuEffects();
  if (!customElements.get('affine-multi-tag-select'))
    customElements.define('affine-multi-tag-select', MultiTagSelect);
});
afterEach(() => {
  document.body.replaceChildren();
});

async function mount(mode: 'single' | 'multi', initial = options) {
  const picker = new MultiTagSelect();
  const data = signal(initial);
  picker.options = data;
  picker.mode = mode;
  picker.value = signal<string[]>([]);
  picker.onOptionsChange = next => {
    data.value = next;
  };
  picker.onChange = vi.fn();
  picker.onComplete = vi.fn();
  document.body.append(picker);
  await picker.updateComplete;
  return { picker, data };
}

it('round trips known groups and accepts old options and unknown categories', () => {
  expect(SelectPropertySchema.parse({ options })).toStrictEqual({ options });
  expect(
    SelectTagSchema.parse({ ...plain, group: 'future' }).group
  ).toBeUndefined();
  expect(changedOption(options[0]!, { color: 'red' })).toEqual({
    ...options[0],
    color: 'red',
  });
  expect(
    changedOption({ ...plain, group: 'doing' }, { group: undefined })
  ).toStrictEqual(plain);
});

it('moves peers without changing other sections or reassigning by drag', () => {
  expect(moveOption(options, 0, 3, true)?.map(o => o.id)).toEqual([
    'd',
    'a',
    'c',
    'b',
  ]);
  expect(moveOption(options, 0, 2, true)).toBeUndefined();
  expect(moveOption(options, 0, 2, false)?.map(o => o.id)).toEqual([
    'a',
    'c',
    'b',
    'd',
  ]);
});

it('selects by id in visible order and filters empty headings away', async () => {
  const { picker, data } = await mount('single');
  const headings = () =>
    [...picker.querySelectorAll('[data-testid="option-heading"]')].map(h =>
      h.textContent?.trim()
    );
  expect(headings()).toEqual(['To do', 'Done', 'Uncategorized']);
  const field = picker.querySelector('input')!;
  field.value = 'S';
  field.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await picker.updateComplete;
  expect(headings()).toEqual(['To do', 'Done']);
  field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
  field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  expect(picker.onChange).toHaveBeenCalledWith(['b']);
  expect(data.value).toBe(options);
});

it('creates an unclassified option without rewriting existing choices', async () => {
  const { picker, data } = await mount('single');
  const field = picker.querySelector('input')!;
  field.value = 'New stage';
  field.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await picker.updateComplete;
  field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  const [created, ...rest] = data.value;
  expect(created?.value).toBe('New stage');
  expect(created).not.toHaveProperty('group');
  expect(rest).toStrictEqual(options);
  expect(picker.onChange).toHaveBeenCalledWith([created!.id]);
});

it('adds and clears a category without changing the selection or the option', async () => {
  const { picker, data } = await mount('single', [plain]);
  const choose = async (group: string) => {
    picker.querySelector<HTMLElement>('[data-testid="option-more"]')!.click();
    const item = await vi.waitUntil(() =>
      document.querySelector<HTMLElement>(
        '[data-testid="option-group-' + group + '"]'
      )
    );
    item.click();
    await picker.updateComplete;
  };
  expect(picker.querySelector('[data-testid="option-heading"]')).toBeNull();
  await choose('todo');
  expect(data.value).toEqual([{ ...plain, group: 'todo' }]);
  await choose('none');
  expect(data.value).toStrictEqual([plain]);
  expect(picker.onChange).not.toHaveBeenCalled();
  expect(picker.querySelector('[data-testid="option-heading"]')).toBeNull();
});

it('leaves multi-select flat, in stored order, with no category editor', async () => {
  const { picker } = await mount('multi');
  expect(picker.querySelector('[data-testid="option-heading"]')).toBeNull();
  expect(
    [...picker.querySelectorAll('[data-testid="tag-name"]')].map(
      n => n.textContent
    )
  ).toEqual(options.map(o => o.value));
  picker.querySelector<HTMLElement>('[data-testid="option-more"]')!.click();
  await vi.waitUntil(() => document.querySelector('affine-menu input'));
  expect(
    document.querySelector('[data-testid="option-group-none"]')
  ).toBeNull();
});
