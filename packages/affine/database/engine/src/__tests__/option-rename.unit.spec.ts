import { effects as menuEffects } from '@labre/affine-components/context-menu';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  MultiTagSelect,
  type TagOptionEdits,
} from '../core/component/tags/multi-tag-select.js';
import { SelectGroupView } from '../core/group-by/renderer/select-group.js';
import { coreEffects } from '../core/effect.js';
import {
  createStandaloneCell,
  type PropertyMetaConfig,
  type StandaloneCellSource,
} from '../core/index.js';
import type { SelectTag } from '../core/logical/index.js';
import { propertyPresetsEffects } from '../property-presets/effect.js';
import { propertyPresets } from '../property-presets/index.js';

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
 * - a name lost when a click elsewhere closes the menu, or when the editor
 *   leaves the page;
 * - a name written on a page locked while it was typed, or an option deleted
 *   meanwhile written back;
 * - a menu closed untouched undoing the rename someone else made meanwhile.
 */

const OPTIONS: SelectTag[] = [
  { id: 'a', value: 'Doing', color: 'var(--affine-tag-blue)' },
  { id: 'b', value: 'Done', color: 'var(--affine-tag-green)' },
];

beforeAll(() => {
  if (!customElements.get('affine-menu')) menuEffects();
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('affine-database-text-cell')) {
    propertyPresetsEffects();
  }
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
  const readonly$ = signal(false);
  const names: (string | undefined)[] = [];
  title.readonly = false;
  title.group = {
    value: 'a',
    property: { data$, type$: signal('select') },
    manager: {
      view: { readonly$ },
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
  return { field: await nameField(), names: () => names, readonly$, data$ };
};

it('the board edits the same option and keeps the rename on category change', async () => {
  const { field, data$ } = await board();
  type(field, 'Review');
  field.blur();
  document
    .querySelector<HTMLElement>('[data-testid="option-group-doing"]')!
    .click();
  expect(data$.value.options).toEqual([
    { ...OPTIONS[0], value: 'Review', group: 'doing' },
    OPTIONS[1],
  ]);
});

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

  // An editor that leaves the page closes no menu. Chromium blurs a focused
  // field it removes, the standard does not, nor does this DOM.
  it('is written once, when the page takes the field away', async () => {
    const { field, names } = await open();
    type(field, 'In progress');
    document.body.replaceChildren();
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

it('an option deleted meanwhile is not written', async () => {
  const { field, names, options } = await cell('all');
  type(field, 'In progress');
  options.value = [OPTIONS[1]!];
  clickElsewhere();
  expect(names()).toEqual([]);
});

/** A select's cell as a table draws it, its option menu open. */
const table = (config: unknown, value: unknown) => async () => {
  const readonly$ = signal(false);
  const names: (string | undefined)[] = [];
  const host = document.createElement('dv-standalone-cell');
  host.cell = createStandaloneCell(
    config as PropertyMetaConfig,
    {
      propertyId: 'p',
      name$: signal('Status'),
      data$: signal({ options: OPTIONS }),
      value$: signal<unknown>(value),
      readonly$,
      valueSet: vi.fn(),
      dataSet: (data: { options: SelectTag[] }) =>
        names.push(data.options.find(tag => tag.id === 'a')?.value),
    } as unknown as StandaloneCellSource
  );
  document.body.append(host);
  await host.updateComplete;
  host.edit();
  const more = await vi.waitUntil(() =>
    document.querySelector<HTMLElement>('[data-testid="option-more"]')
  );
  more.click();
  return { field: await nameField(), names: () => names, readonly$ };
};

describe.each([
  ['a select', table(propertyPresets.selectPropertyConfig, 'b')],
  ['a multi-select', table(propertyPresets.multiSelectPropertyConfig, ['b'])],
  ["a board's column", board],
])('a page locked while an option of %s is renamed', (_place, open) => {
  it('takes no name', async () => {
    const { field, names, readonly$ } = await open();
    type(field, 'In progress');
    readonly$.value = true;
    clickElsewhere();
    expect(names()).toEqual([]);
  });
});
