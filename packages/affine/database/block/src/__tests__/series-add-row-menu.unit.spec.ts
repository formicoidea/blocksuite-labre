import {
  effects as contextMenuEffects,
  popMenu,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  type AddRowCommand,
  addReadingRowMenu,
} from '../time-series/add-row-menu.js';
import type { SeriesViewState } from '../time-series/host.js';

/**
 * « Add an existing row » to an older reading (PO, Dashboard V3).
 *
 * What it would have caught:
 * - the entry offered on the latest reading, or with nothing to add;
 * - a row shown by its raw id, or a blank title shown as nothing;
 * - a pick sent to another reading than the one shown, or without a
 *   request id the host can replay;
 * - a long list without its search.
 */

beforeAll(() => {
  if (!customElements.get('affine-menu')) contextMenuEffects();
});

afterEach(() => {
  document.body.innerHTML = '';
});

const ROWS = [
  { id: 'row-a1', title: 'Paris' },
  { id: 'row-b2', title: '  ' },
  { id: 'row-c3', title: 'Lyon' },
];

const FIRST = 1;

const STATE = {
  enabled: true,
  axis: { kind: 'absolute', timeZone: 'UTC' },
  step: { amount: 1, unit: 'week' },
  properties: [],
  periods: [
    { id: 'p1', position: FIRST },
    { id: 'p2', position: FIRST + 1 },
  ],
  shownId: 'p1',
  correcting: false,
  rights: { configure: true, createPeriod: true, correct: true },
  availableRows: ROWS,
} as SeriesViewState;

const byTestId = (id: string) =>
  document.querySelector<HTMLElement>(`[data-testid="${id}"]`);

async function open(state: SeriesViewState) {
  const sent: AddRowCommand[] = [];
  const anchor = document.createElement('button');
  document.body.append(anchor);
  popMenu(popupTargetFromElement(anchor), {
    options: {
      testId: 'root',
      items: [
        addReadingRowMenu(
          ([, fallback]) => fallback,
          state,
          command => {
            sent.push(command);
          }
        ),
      ],
    },
  });
  await vi.waitUntil(() => byTestId('root'));
  await new Promise(resolve => requestAnimationFrame(resolve));
  return sent;
}

async function openRows() {
  byTestId('series-add-row')?.click();
  await vi.waitUntil(() => byTestId('series-add-row-menu'));
  return byTestId('series-add-row-menu') as HTMLElement;
}

describe('« Add an existing row »', () => {
  it('hides on the latest reading', async () => {
    await open({ ...STATE, shownId: undefined });
    expect(byTestId('series-add-row')).toBeNull();
  });

  it('hides without a row to add', async () => {
    await open({ ...STATE, availableRows: [] });
    expect(byTestId('series-add-row')).toBeNull();
    document.body.innerHTML = '';
    await open({ ...STATE, availableRows: undefined });
    expect(byTestId('series-add-row')).toBeNull();
  });

  it('lists rows by title, never by id, with a search', async () => {
    await open(STATE);
    const rows = await openRows();
    expect(byTestId('series-add-row-row-a1')?.textContent).toContain('Paris');
    expect(byTestId('series-add-row-row-b2')?.textContent).toContain(
      'Untitled'
    );
    expect(rows.textContent).not.toContain('row-');
    const search = rows.querySelector<HTMLInputElement>('.affine-menu-search');
    expect(search?.placeholder).toBe('Find a row');
    if (!search) throw new Error('search field missing');
    search.value = 'lyo';
    search.dispatchEvent(new Event('input'));
    await vi.waitUntil(() => !byTestId('series-add-row-row-a1'));
    expect(byTestId('series-add-row-row-c3')).toBeTruthy();
  });

  it('sends the pick for the shown reading with a request id', async () => {
    const sent = await open(STATE);
    await openRows();
    byTestId('series-add-row-row-c3')?.click();
    expect(sent).toEqual([
      {
        type: 'add-row',
        rowId: 'row-c3',
        periodId: 'p1',
        requestId: expect.any(String),
      },
    ]);
    expect(sent[0]?.requestId).not.toBe('');
  });
});
