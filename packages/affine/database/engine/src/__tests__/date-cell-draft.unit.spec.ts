/**
 * Guard for the date cell's side of issue #798 (its comment): a date typed
 * at once on a selected date cell was overwritten when the edit mode ended.
 *
 * The date cell takes no draft of its own, so the table wrote it on the
 * editor's frame (`draft.flush()`, through `valueSetFromString`); but the
 * picker had just copied the stored value into `tempValue$` as it opened
 * (`openDatePicker`, `date/cell-renderer.ts`), and `updateValue` wrote that
 * copy back on exit: the typed date was lost after Escape. The date cell
 * now takes the draft itself, parses it with the column's `fromString` and
 * opens the picker on it; leaving the picker commits it, in one write. A
 * draft that parses as no date is dropped: nothing is written.
 *
 * The spec drives the real `DateCell` in the order the table's selection
 * controller does: `afterEnterEditingMode`, then `draft.flush()`, then
 * Escape (`beforeExitEditingMode`), and counts the writes.
 */
import { effects as datePickerEffects } from '@labre/affine-components/date-picker';
import { effects as portalEffects } from '@labre/affine-components/portal';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { coreEffects } from '../core/effect.js';
import type { PropertyMetaConfig } from '../core/index.js';
import { TypingDraft } from '../core/property/typing-draft.js';
import { propertyPresetsEffects } from '../property-presets/effect.js';
import { propertyPresets } from '../property-presets/index.js';

/** The date a dated cell holds before the draft (2020-01-01). */
const STORED_DATE = +new Date('2020-01-01T00:00:00');

const frame = () =>
  new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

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
  selectCurrentCell: (editing: boolean) => void;
  updateComplete: Promise<boolean>;
  afterEnterEditingMode(): void;
  beforeExitEditingMode(): void;
}

const meta =
  propertyPresets.datePropertyConfig as unknown as PropertyMetaConfig;
const fromString = meta.config.rawValue.fromString as (config: {
  value: string;
}) => { value: unknown };

/** A date cell holding `opened`, in a table cell container with `typed` drafted. */
async function dateCell(opened: number | null, typed: string) {
  const value$ = signal<unknown>(opened);
  const writes: unknown[] = [];
  const write = (next: unknown) => {
    writes.push(next);
    value$.value = next;
  };
  const cell = {
    rowId: 'r1',
    value$,
    view: { featureFlags$: signal({}) },
    property: {
      type$: signal(meta.type),
      readonly$: signal(false),
      data$: signal({}),
      name$: signal('Date'),
      parseValueFromString: (text: string) => fromString({ value: text }),
      valueSetFromString: (_rowId: string, text: string) =>
        write(fromString({ value: text }).value),
    },
    valueSet: write,
  };
  // The table's container, by its tag name; only its draft is read.
  const container = document.createElement('dv-table-view-cell-container');
  const draft = new TypingDraft();
  draft.open(typed, text => cell.property.valueSetFromString('r1', text));
  Object.assign(container, { draft });
  const element = document.createElement(
    'affine-database-date-cell'
  ) as DateCellElement;
  element.cell = cell;
  element.isEditing$ = signal(true);
  element.selectCurrentCell = () => {};
  container.append(element);
  document.body.append(container);
  await element.updateComplete;
  return { element, value$, draft, writes };
}

describe('a date typed at once on a selected date cell (#798)', () => {
  it.each([
    ['an empty cell', null],
    ['a dated cell', STORED_DATE],
  ])(
    'opens the picker on it and keeps it after Escape, on %s',
    async (_label, opened) => {
      const typed = '2026-12-25';
      const { element, value$, draft, writes } = await dateCell(opened, typed);
      // The selection controller's editor frame.
      element.afterEnterEditingMode();
      draft.flush();
      expect(draft.pending).toBe(false);
      await element.updateComplete;
      expect(element.textContent?.trim()).toBe('2026/12/25');
      // Escape after the frame.
      element.beforeExitEditingMode();
      await frame();
      expect(value$.value).toBe(fromString({ value: typed }).value);
      expect(writes).toHaveLength(1);
    }
  );

  it('drops a draft that parses as no date', async () => {
    const opened = STORED_DATE;
    const { element, value$, draft, writes } = await dateCell(opened, 'xyz');
    element.afterEnterEditingMode();
    draft.flush();
    element.beforeExitEditingMode();
    await frame();
    expect(value$.value).toBe(opened);
    expect(writes).toEqual([]);
  });
});
