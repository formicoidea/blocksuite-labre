/**
 * A date given to the picker is drawn in one render (#919).
 *
 * The month was computed in `updated`, after the render: every new value drew
 * the previous month first, then scheduled a second render. Lit reports it as
 * « scheduled an update after an update completed ».
 */
import { afterEach, expect, it } from 'vitest';

import { DatePicker } from '../date-picker/date-picker.js';

if (!customElements.get('date-picker')) {
  customElements.define('date-picker', DatePicker);
}

afterEach(() => {
  document.body.replaceChildren();
});

const MARCH = new Date(2026, 2, 10).getTime();
const JUNE = new Date(2026, 5, 20).getTime();

it('draws a new value at once', async () => {
  const picker = new DatePicker();
  picker.value = MARCH;
  document.body.append(picker);

  // `updateComplete` answers false when the update scheduled another one.
  expect(await picker.updateComplete).toBe(true);

  picker.value = JUNE;
  expect(await picker.updateComplete).toBe(true);
  expect(
    picker.renderRoot.querySelector('.date-cell--selected')?.textContent?.trim()
  ).toBe('20');
});
