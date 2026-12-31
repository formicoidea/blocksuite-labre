/**
 * Guard for the number cell's side of issue #762: the draft typed on a
 * selected number cell replaces its value as the first key always did.
 *
 * Before #762 the first printable key on a selected cell was written through
 * the column's `valueSetFromString`: on a number cell a letter ("q") parsed
 * as no number and cleared the cell, and `database-toolbar-pointer.spec.ts`
 * holds that outcome as recorded on 4.0.0 (`numberEditing/*`: numbers
 * `[null, null]`). Since #762 the keys wait in the table cell's draft and
 * the editor takes them as it opens. The number cell first put the draft in
 * its input and left it to the typing commit, which commits only a number:
 * the letter was never written, the exit reverted the input, and the cell
 * kept 42. The cell now writes the draft through the column's parsing at
 * once.
 *
 * The spec mounts the real number cell inside a table cell container that
 * holds a draft, enters the edit mode, exits, and reads the stored value.
 */
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { coreEffects } from '../core/effect.js';
import type { PropertyMetaConfig } from '../core/index.js';
import { TypingDraft } from '../core/property/typing-draft.js';
import { propertyPresetsEffects } from '../property-presets/effect.js';
import { propertyPresets } from '../property-presets/index.js';

/** The value the cell holds before the draft. */
const OPENED = 42;
/** A scanned code. */
const DIGITS = '12345';

const frame = () =>
  new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

beforeAll(() => {
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('affine-database-number-cell')) {
    propertyPresetsEffects();
  }
});

afterEach(() => {
  document.body.innerHTML = '';
});

interface NumberCellElement extends HTMLElement {
  cell: unknown;
  isEditing$: { value: boolean };
  selectCurrentCell: (editing: boolean) => void;
  updateComplete: Promise<boolean>;
  afterEnterEditingMode(): void;
  beforeExitEditingMode(): void;
}

const meta =
  propertyPresets.numberPropertyConfig as unknown as PropertyMetaConfig;

/** A number cell holding `OPENED`, in a table cell container with `typed` drafted. */
async function numberCell(
  typed: string,
  { readonly = false, format }: { readonly?: boolean; format?: string } = {}
) {
  const value$ = signal<unknown>(OPENED);
  const fromString = meta.config.rawValue.fromString as (config: {
    value: string;
    data?: object;
  }) => { value: unknown };
  const cell = {
    rowId: 'r1',
    value$,
    view: {
      featureFlags$: signal({
        enable_number_formatting: false,
        enable_table_virtual_scroll: false,
      }),
    },
    property: {
      type$: signal(meta.type),
      readonly$: signal(readonly),
      data$: signal(format ? { format } : {}),
      valueSetFromString: (_rowId: string, text: string) => {
        value$.value = fromString({
          value: text,
          data: format ? { format } : {},
        }).value;
      },
    },
    valueSet: (next: unknown) => {
      value$.value = next;
    },
  };
  // The table's container, by its tag name; only its draft is read.
  const container = document.createElement('dv-table-view-cell-container');
  const draft = new TypingDraft();
  draft.open(typed);
  Object.assign(container, { draft });
  const element = document.createElement(
    'affine-database-number-cell'
  ) as NumberCellElement;
  element.cell = cell;
  element.isEditing$ = signal(true);
  element.selectCurrentCell = () => {};
  container.append(element);
  document.body.append(container);
  await element.updateComplete;
  return { element, value$, draft };
}

describe('a draft typed on a selected number cell (#762)', () => {
  it('clears the cell for a draft that is not a number, as 4.0.0 did', async () => {
    const { element, value$, draft } = await numberCell('q');
    element.afterEnterEditingMode();
    expect(draft.pending).toBe(false);
    expect(value$.value).toBeNull();
    element.beforeExitEditingMode();
    await frame();
    expect(value$.value).toBeNull();
  });

  it('replaces the value with a number draft, written once', async () => {
    const { element, value$ } = await numberCell(DIGITS);
    element.afterEnterEditingMode();
    expect(value$.value).toBe(Number(DIGITS));
    expect(element.querySelector('input')!.value).toBe(DIGITS);
    element.beforeExitEditingMode();
    await frame();
    expect(value$.value).toBe(Number(DIGITS));
  });

  // #797: the draft is written a frame after the key; a store turned
  // readonly in between drops it, as any deferred write.
  it('drops the draft when the store turned readonly before the frame', async () => {
    const { element, value$, draft } = await numberCell(DIGITS, {
      readonly: true,
    });
    element.afterEnterEditingMode();
    expect(draft.pending).toBe(false);
    expect(value$.value).toBe(OPENED);
  });
});

/**
 * Typed and pasted alike, whether the numbers are drawn formatted or not (off
 * by default): "12%" typed stored 12, pasted 0.12.
 */
describe('a percentage typed in the input of a number cell', () => {
  it.each([
    ['percent', '12%', 0.12],
    ['percent', '12,5 %', 0.125],
    ['percent', '12', 12],
    ['number', '12%', 12],
    // As before without the mark, and in every other column.
    ['percent', '1,5', 1],
    ['number', '1,5', 1],
  ])('in a column formatted as %s: %s', async (format, text, value) => {
    const { element, value$ } = await numberCell('1', { format });
    element.afterEnterEditingMode();
    const input = element.querySelector('input')!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    element.beforeExitEditingMode();
    await frame();
    expect(value$.value).toBe(value);
  });
});
