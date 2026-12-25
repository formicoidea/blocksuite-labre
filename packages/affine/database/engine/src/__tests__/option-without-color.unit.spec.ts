import { effects as menuEffects } from '@labre/affine-components/context-menu';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';

import { getColorByColor } from '../core/component/tags/colors.js';
import { MultiTagSelect } from '../core/component/tags/multi-tag-select.js';
import { MultiTagView } from '../core/component/tags/multi-tag-view.js';
import { SelectGroupView } from '../core/group-by/renderer/select-group.js';
import type { SelectTag } from '../core/logical/index.js';

/**
 * A stored option may carry no colour: a script or another client wrote
 * `{ id, value }`. The cell read `startsWith` on it, threw, and stayed empty.
 * The option is drawn with its name on the neutral chip, and never rewritten.
 */

const NEUTRAL = 'var(--affine-v2-chip-label-white)';
const RED = 'var(--affine-v2-chip-label-red)';

const OPTIONS = Object.freeze([
  Object.freeze({ id: 'none', value: 'No colour' }),
  Object.freeze({ id: 'odd', value: 'Unknown', color: 'not a colour' }),
  Object.freeze({ id: 'red', value: 'Red', color: RED }),
]) as unknown as SelectTag[];
const DRAWN = [
  ['No colour', NEUTRAL],
  ['Unknown', NEUTRAL],
  ['Red', RED],
];

const drawn = (root: Element, name: string, chip = name) =>
  [...root.querySelectorAll(name)].map(node => [
    node.textContent?.trim(),
    node.closest<HTMLElement>(chip)?.style.backgroundColor,
  ]);

beforeAll(() => {
  if (!customElements.get('affine-menu')) menuEffects();
  const elements: [string, CustomElementConstructor][] = [
    ['affine-multi-tag-view', MultiTagView],
    ['affine-multi-tag-select', MultiTagSelect],
    ['data-view-group-title-select-view', SelectGroupView],
  ];
  elements.forEach(([name, element]) => {
    if (!customElements.get(name)) customElements.define(name, element);
  });
});

beforeEach(() => {
  // happy-dom's says yes to everything.
  vi.stubGlobal('CSS', {
    supports: (_property: string, value: string) =>
      /^(var\(--|color-mix\(|#)/.test(value),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

it('a colour the browser reads is painted as stored', () => {
  const softened = 'color-mix(in srgb, #112233 30%, var(--x))';
  expect(['#94a3b8', softened, RED].map(getColorByColor)).toEqual([
    '#94a3b8',
    softened,
    RED,
  ]);
  expect(getColorByColor('--affine-tag-red')).toBe(RED);
  expect(['', undefined].map(getColorByColor)).toEqual([NEUTRAL, NEUTRAL]);
});

it('without `CSS` (jsdom, Node), a colour is kept and a missing one neutral', () => {
  vi.stubGlobal('CSS', undefined);
  expect(['#94a3b8', undefined, ''].map(getColorByColor)).toEqual([
    '#94a3b8',
    NEUTRAL,
    NEUTRAL,
  ]);
});

it('a cell draws the name', async () => {
  const view = new MultiTagView();
  view.options = OPTIONS;
  view.value = ['none', 'odd', 'red'];
  document.body.append(view);
  await view.updateComplete;
  expect(drawn(view, '[data-testid="tag-selected"]')).toEqual(DRAWN);
});

it('the tag menu draws the name', async () => {
  const select = new MultiTagSelect();
  select.options = signal(OPTIONS);
  select.value = signal([]);
  select.onChange = () => {};
  select.onComplete = () => {};
  document.body.append(select);
  await select.updateComplete;
  expect(drawn(select, '[data-testid="tag-name"]', '[style]')).toEqual(DRAWN);
});

it('a group title draws the name', async () => {
  for (const [index, option] of OPTIONS.entries()) {
    const title = new SelectGroupView();
    title.readonly = false;
    title.group = {
      value: option.id,
      property: { data$: signal({ options: OPTIONS }) },
      manager: { updateData: () => {} },
    } as never;
    document.body.append(title);
    await title.updateComplete;
    expect(drawn(title, '.tag')).toEqual([DRAWN[index]]);
  }
});
