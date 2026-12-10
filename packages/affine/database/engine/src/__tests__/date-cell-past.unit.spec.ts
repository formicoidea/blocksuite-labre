/**
 * A date cell turns red when its date is past, by the property's date mode
 * (ADR 0061, `isDatePast`): a due date and an expiry date turn red from the
 * day after; no mode, an unknown mode and a start date never do, so a date
 * column stored before the setting existed looks as it did (unlike a dated
 * @-mention, red with no mode). The colour is read from stored data in core,
 * whatever flag removes the editing chrome.
 *
 * What it would have caught:
 * - a past cell drawn in the ordinary colour, or a start date drawn red;
 * - every existing date column turning red the day this shipped;
 * - a date today drawn late;
 * - a mode change not repainting the cell.
 */
import { effects as datePickerEffects } from '@labre/affine-components/date-picker';
import { effects as portalEffects } from '@labre/affine-components/portal';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { coreEffects } from '../core/effect.js';
import { propertyPresetsEffects } from '../property-presets/effect.js';

const DAY = 24 * 60 * 60 * 1000;

beforeAll(() => {
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('date-picker')) datePickerEffects();
  if (!customElements.get('blocksuite-portal')) portalEffects();
  if (!customElements.get('affine-database-date-cell')) {
    propertyPresetsEffects();
  }
});

afterEach(() => {
  document.body.innerHTML = '';
});

interface DateCellElement extends HTMLElement {
  cell: unknown;
  isEditing$: { value: boolean };
  updateComplete: Promise<boolean>;
}

async function dateCell(value: number | null, data: Record<string, unknown>) {
  const data$ = signal(data);
  const element = document.createElement(
    'affine-database-date-cell'
  ) as DateCellElement;
  element.cell = {
    rowId: 'r1',
    value$: signal(value),
    view: { featureFlags$: signal({}) },
    property: {
      type$: signal('date'),
      readonly$: signal(false),
      data$,
      name$: signal('Date'),
    },
  };
  element.isEditing$ = signal(false);
  document.body.append(element);
  await element.updateComplete;
  const box = () => element.querySelector<HTMLElement>('.date')!;
  return { element, box, data$ };
}

describe('a past date cell (ADR 0061)', () => {
  it.each([
    ['no mode', {}, false],
    ['a due date', { mode: 'due' }, true],
    ['an expiry date', { mode: 'expire' }, true],
    ['a start date', { mode: 'start' }, false],
    ['a mode from a newer client', { mode: 'deadline' }, false],
  ])('with %s is red: %s', async (_label, data, red) => {
    const { box } = await dateCell(Date.now() - 3 * DAY, data);
    expect(box().dataset.past).toBe(String(red));
    expect(box().style.color).toBe(red ? 'var(--affine-error-color)' : '');
  });

  it('a date today and an empty cell are not red', async () => {
    const today = await dateCell(Date.now(), { mode: 'due' });
    expect(today.box().dataset.past).toBe('false');
    const empty = await dateCell(null, { mode: 'due' });
    expect(empty.box().dataset.past).toBe('false');
  });

  it('repaints when the mode changes', async () => {
    const { element, box, data$ } = await dateCell(Date.now() - 3 * DAY, {
      mode: 'due',
    });
    data$.value = { mode: 'start' };
    await element.updateComplete;
    expect(box().dataset.past).toBe('false');
  });
});
