import type { SeriesPeriod } from '@labre/affine-database-engine';
import type { BlockStdScope } from '@labre/std';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  fromInputValue,
  positionInput,
  toInputValue,
} from '../time-series/format.js';
import type {
  DatabaseSeriesHost,
  SeriesCommand,
  SeriesDraft,
  SeriesOutcome,
  SeriesViewState,
} from '../time-series/host.js';
import { renderSeriesBar } from '../time-series/mount.js';
import type {
  DatabaseSeriesNewPeriod,
  SeriesChrome,
} from '../time-series/new-period-panel.js';
import type { DatabaseSeriesBar } from '../time-series/series-bar.js';
import { seriesEffects } from '../time-series/effects.js';

/**
 * The time series chrome (labre PRD lot J, plan « Dashboard V3 » P2).
 *
 * What it would have caught:
 * - « Cancel » or Escape on « New reading » writing anything (PRD J: the
 *   base stays intact);
 * - « Create and enter » creating at a position other than the one shown,
 *   so two people creating the 15th would not meet on one reading;
 * - a retry after a failure sending a new request id (the replay would
 *   create a second reading), or an edited date keeping the old one;
 * - a date already taken creating instead of opening it;
 * - anything drawn without the host seam (a database without a host series
 *   must read as before);
 * - a wall time read in the viewer's zone instead of the source's.
 */

beforeAll(() => {
  if (!customElements.get('affine-database-series-bar')) seriesEffects();
});

afterEach(() => {
  document.body.innerHTML = '';
});

const DAY = 86_400_000;
const WEEK = 7 * DAY;
const YEAR = 2026;
const DECEMBER = 11;
const MARCH = 2;
const DST_SUNDAY = 29;
/** 03:00 in Paris on the DST Sunday is 01:00 UTC. */
const DST_UTC_HOUR = 1;
const KEPT_ROWS = 8;
const SIMULATION_STEP = 250;
const SIMULATION_AT = 750;
const DEC_1 = Date.UTC(YEAR, DECEMBER, 1);
const DEC_8 = DEC_1 + WEEK;
const DEC_15 = DEC_8 + WEEK;
const PERIODS: SeriesPeriod[] = [
  { id: 'p1', position: DEC_1 },
  { id: 'p2', position: DEC_8 },
];

const STATE: SeriesViewState = {
  enabled: true,
  axis: { kind: 'absolute', timeZone: 'UTC' },
  step: { amount: 1, unit: 'week' },
  properties: [
    { id: 'name', name: 'Product', temporal: false },
    { id: 'stock', name: 'Stock', temporal: true },
  ],
  periods: PERIODS,
  correcting: false,
  rights: { configure: true, createPeriod: true, correct: true },
};

function fakeHost(
  outcomes: SeriesOutcome[],
  draft: (position?: number) => SeriesDraft = position => ({
    position: position ?? DEC_15,
    previous: PERIODS[1],
    rows: KEPT_ROWS,
    ...(position === DEC_8 ? { existing: PERIODS[1] } : {}),
  })
) {
  const commands: SeriesCommand[] = [];
  const host: DatabaseSeriesHost = {
    state: () => signal(STATE),
    draft: async (_ref, position) => draft(position),
    compare: async () => null,
    run: async command => {
      commands.push(command);
      if (command.type === 'show') return { status: 'done' };
      return outcomes.shift() ?? { status: 'failed' };
    },
  };
  return { host, commands };
}

function chromeOf(host: DatabaseSeriesHost): SeriesChrome {
  return {
    host,
    ref: { docId: 'doc', blockId: 'block', viewId: 'view' },
    t: ([, fallback]) => fallback,
    locale: 'en',
  };
}

async function openPanel(host: DatabaseSeriesHost) {
  const panel = document.createElement(
    'affine-series-new-period'
  ) as DatabaseSeriesNewPeriod;
  panel.chrome = chromeOf(host);
  panel.series = STATE;
  const done = vi.fn();
  const cancel = vi.fn();
  panel.onDone = done;
  panel.onCancel = cancel;
  document.body.append(panel);
  await vi.waitFor(() => {
    expect(panel.draft).toBeDefined();
  });
  await panel.updateComplete;
  return { panel, done, cancel };
}

const byTestId = (panel: HTMLElement, id: string) =>
  panel.shadowRoot?.querySelector<HTMLElement>(`[data-testid="${id}"]`);

async function submit(panel: DatabaseSeriesNewPeriod) {
  byTestId(panel, 'series-new-create')?.click();
  await vi.waitFor(() => {
    expect(panel.busy).toBe(false);
  });
  await panel.updateComplete;
}

describe('« New reading »', () => {
  it('proposes the next position first and focuses it', async () => {
    const { panel } = await openPanel(fakeHost([]).host);
    const field = byTestId(panel, 'series-new-position') as HTMLInputElement;
    expect(field.value).toBe('2026-12-15');
    expect(panel.shadowRoot?.activeElement).toBe(field);
    expect(byTestId(panel, 'series-new-summary')?.textContent).toContain(
      'Stock'
    );
  });

  it('writes nothing on Cancel', async () => {
    const { host, commands } = fakeHost([]);
    const { panel, cancel } = await openPanel(host);
    byTestId(panel, 'series-new-cancel')?.click();
    expect(cancel).toHaveBeenCalledOnce();
    expect(commands).toEqual([]);
  });

  it('creates exactly the position shown, then shows it', async () => {
    const created = { id: 'p3', position: DEC_15 };
    const { host, commands } = fakeHost([
      { status: 'created', period: created },
    ]);
    const { panel, done } = await openPanel(host);
    await submit(panel);
    expect(commands[0]).toMatchObject({
      type: 'create-period',
      position: DEC_15,
    });
    expect(commands[1]).toMatchObject({ type: 'show', periodId: 'p3' });
    expect(done).toHaveBeenCalledWith(created);
  });

  it('retries the same intent with the same request id', async () => {
    const { host, commands } = fakeHost([
      { status: 'failed' },
      { status: 'created', period: { id: 'p3', position: DEC_15 } },
    ]);
    const { panel } = await openPanel(host);
    await submit(panel);
    expect(panel.shadowRoot?.querySelector('[role="alert"]')).not.toBeNull();
    await submit(panel);
    const [first, second] = commands.filter(c => c.type === 'create-period');
    expect(first && 'requestId' in first && first.requestId).toBe(
      second && 'requestId' in second && second.requestId
    );
  });

  it('renews the request id when the date changes', async () => {
    const { host, commands } = fakeHost([
      { status: 'failed' },
      { status: 'created', period: { id: 'p3', position: DEC_15 + DAY } },
    ]);
    const { panel } = await openPanel(host);
    await submit(panel);
    const field = byTestId(panel, 'series-new-position') as HTMLInputElement;
    field.value = '2026-12-16';
    field.dispatchEvent(new Event('change'));
    await panel.updateComplete;
    expect(panel.shadowRoot?.textContent).toContain('Only this time');
    await submit(panel);
    const [first, second] = commands.filter(c => c.type === 'create-period');
    expect(second).toMatchObject({ position: DEC_15 + DAY });
    expect(first && 'requestId' in first && first.requestId).not.toBe(
      second && 'requestId' in second && second.requestId
    );
  });

  it('opens a reading that already exists instead of creating one', async () => {
    const { host, commands } = fakeHost([]);
    const { panel, done } = await openPanel(host);
    const field = byTestId(panel, 'series-new-position') as HTMLInputElement;
    field.value = '2026-12-08';
    field.dispatchEvent(new Event('change'));
    await vi.waitFor(() => {
      expect(byTestId(panel, 'series-new-exists')).toBeTruthy();
    });
    await submit(panel);
    expect(commands).toEqual([
      expect.objectContaining({ type: 'show', periodId: 'p2' }),
    ]);
    expect(done).toHaveBeenCalledWith(PERIODS[1]);
  });
});

describe('the series bar', () => {
  it('draws nothing without the host seam', () => {
    const std = {
      getOptional: () => null,
      store: { id: 'doc' },
    } as unknown as BlockStdScope;
    const logic = { view: { id: 'view' } };
    expect(renderSeriesBar(std, {} as never, 'block', logic as never)).toBe(
      renderSeriesBar(std, {} as never, 'block', undefined)
    );
  });

  it('sends navigation as commands and keeps no period of its own', async () => {
    const { host, commands } = fakeHost([]);
    const bar = document.createElement(
      'affine-database-series-bar'
    ) as DatabaseSeriesBar;
    bar.chrome = chromeOf(host);
    document.body.append(bar);
    await bar.updateComplete;
    byTestId(bar, 'series-previous')?.click();
    await vi.waitFor(() => {
      expect(commands).toEqual([
        expect.objectContaining({ type: 'show', periodId: 'p1' }),
      ]);
    });
    expect((byTestId(bar, 'series-latest') as HTMLButtonElement).disabled).toBe(
      true
    );
  });
});

describe('positions in the source zone', () => {
  const paris = { kind: 'absolute', timeZone: 'Europe/Paris' } as const;
  const hourly = { amount: 1, unit: 'hour' } as const;

  it('reads a wall time in the source zone, across a DST change', () => {
    const summer = fromInputValue('2026-03-29T03:00', paris, hourly);
    expect(summer).toBe(Date.UTC(YEAR, MARCH, DST_SUNDAY, DST_UTC_HOUR));
    expect(toInputValue(summer ?? 0, paris, hourly)).toBe('2026-03-29T03:00');
  });

  it('counts a relative axis in the step unit', () => {
    const relative = { kind: 'relative' } as const;
    const step = { amount: SIMULATION_STEP, unit: 'millisecond' } as const;
    expect(positionInput(relative, step).type).toBe('number');
    expect(fromInputValue(String(SIMULATION_AT), relative, step)).toBe(
      SIMULATION_AT
    );
    expect(fromInputValue('-1', relative, step)).toBeUndefined();
  });
});
