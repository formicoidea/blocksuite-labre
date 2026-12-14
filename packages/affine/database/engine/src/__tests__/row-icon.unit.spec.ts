/**
 * Hosted page icons share the title cell with row navigation and editing.
 * Choosing an icon must trigger neither, even when permissions change.
 */
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';

import type { RowIcon } from '../core/data-source/base.js';
import { TextCell } from '../property-presets/text/cell-renderer.js';

beforeAll(() => {
  if (!customElements.get('affine-database-text-cell')) {
    customElements.define('affine-database-text-cell', TextCell);
  }
});

afterEach(() => document.body.replaceChildren());

async function mount(type = 'title', connected = true) {
  const icon = signal<RowIcon | null>(null);
  const readonly$ = signal(false);
  const allowed = signal(true);
  const changeRowIcon = vi.fn();
  const valueSet = vi.fn();
  const source = connected
    ? {
        rowIconOf: () => icon.value,
        canChangeRowIcon: () => allowed.value,
        changeRowIcon,
      }
    : {};
  const el = document.createElement('affine-database-text-cell') as TextCell;
  Object.assign(el, {
    cell: {
      rowId: 'r',
      value$: signal('Ada'),
      valueSet,
      view: { manager: { dataSource: source } },
      property: { type$: signal(type), readonly$ },
    },
    isEditing$: signal(false),
  });
  document.body.append(el);
  await el.updateComplete;
  return { el, icon, allowed, readonly$, changeRowIcon, valueSet };
}

it('keeps plain text and titles without a provider unchanged', async () => {
  for (const { el } of [await mount('text'), await mount('title', false)]) {
    expect(el.querySelector('button,svg')).toBeNull();
    expect(el.textContent?.trim()).toBe('Ada');
  }
});

it('updates the page glyph and isolates activation from the card and title', async () => {
  const { el, icon, changeRowIcon, valueSet } = await mount();
  const button = el.querySelector('button')!;
  expect(button.getAttribute('aria-label')).toBe('Change page icon');
  expect(button.querySelector('svg')).toBeTruthy();
  icon.value = { type: 'emoji', unicode: '🌱' };
  await el.updateComplete;
  expect(button.textContent?.trim()).toBe('🌱');
  const bubble = vi.fn();
  for (const type of [
    'pointerdown',
    'mousedown',
    'keydown',
    'keyup',
    'click',
    'dblclick',
  ]) {
    el.addEventListener(type, bubble);
    button.dispatchEvent(new MouseEvent(type, { bubbles: true }));
  }
  expect(bubble).not.toHaveBeenCalled();
  expect(changeRowIcon).toHaveBeenCalledWith('r', button);
  expect(valueSet).not.toHaveBeenCalled();
  icon.value = {
    type: 'affine-icon',
    name: 'AddTag',
    color: 'red;position:fixed',
  };
  await el.updateComplete;
  expect(button.querySelector('svg')).toBeTruthy();
  expect(button.style.position).toBe('');
});

it('checks permission again on activation and leaves readonly icons inert', async () => {
  const { el, allowed, readonly$, changeRowIcon } = await mount();
  allowed.value = false;
  el.querySelector('button')?.click();
  await el.updateComplete;
  expect(changeRowIcon).not.toHaveBeenCalled();
  expect(el.querySelector('button')).toBeNull();
  allowed.value = true;
  readonly$.value = true;
  await el.updateComplete;
  expect(el.querySelector('button')).toBeNull();
  expect(el.querySelector('svg')).toBeTruthy();
});
