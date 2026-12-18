import { effects as contextMenuEffects } from '@labre/affine-components/context-menu';
import { Tooltip } from '@labre/affine-components/toolbar';
import type { SeriesPeriod } from '@labre/affine-database-engine';
import type { BlockStdScope } from '@labre/std';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  fromInputValue,
  positionInput,
  toInputValue,
} from '../time-series/format.js';
import {
  type DatabaseSeriesHost,
  DatabaseSeriesHostProvider,
  type SeriesCommand,
  type SeriesDraft,
  type SeriesOutcome,
  type SeriesViewState,
} from '../time-series/host.js';
import { renderSeriesBar, seriesNewReading } from '../time-series/mount.js';
import type {
  DatabaseSeriesNewPeriod,
  SeriesChrome,
} from '../time-series/new-period-panel.js';
import type { DatabaseSeriesBar } from '../time-series/series-bar.js';
import { seriesEffects } from '../time-series/effects.js';
import {
  type DatabaseSeriesSettings,
  popSeriesSettings,
} from '../time-series/settings-panel.js';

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
  if (!customElements.get('affine-menu')) contextMenuEffects();
  if (!customElements.get('affine-tooltip')) {
    customElements.define('affine-tooltip', Tooltip);
  }
});

afterEach(() => {
  document.body.innerHTML = '';
});

const DAY = 86_400_000;
const DAYS_PER_WEEK = 7;
const WEEK = DAYS_PER_WEEK * DAY;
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
/** 15:30:45.123 UTC on the 16th: no zone shows it as midnight. */
const DEC_16_AFTERNOON = Date.UTC(YEAR, DECEMBER, 16, 15, 30, 45, 123);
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
  rights: { configure: true, createPeriod: true, correct: true },
};

function fakeHost(
  outcomes: SeriesOutcome[],
  draft: (position?: number) => SeriesDraft = position => ({
    position: position ?? DEC_15,
    previous: PERIODS[1],
    rows: KEPT_ROWS,
    ...(position === DEC_8 ? { existing: PERIODS[1] } : {}),
  }),
  state: SeriesViewState = STATE
) {
  const commands: SeriesCommand[] = [];
  const host: DatabaseSeriesHost = {
    state: () => signal(state),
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

  // The draft of the date taken was still the last answered when Enter came
  // in the same tick as the new date: the panel opened the old reading.
  it('creates the date typed, not the reading of the previous draft', async () => {
    const created = { id: 'p3', position: DEC_15 + DAY };
    const { host, commands } = fakeHost([
      { status: 'created', period: created },
    ]);
    const { panel, done } = await openPanel(host);
    const field = byTestId(panel, 'series-new-position') as HTMLInputElement;
    field.value = '2026-12-08';
    field.dispatchEvent(new Event('change'));
    await vi.waitFor(() => {
      expect(byTestId(panel, 'series-new-exists')).toBeTruthy();
    });
    field.value = '2026-12-16';
    field.dispatchEvent(new Event('change'));
    await submit(panel);
    expect(commands[0]).toMatchObject({
      type: 'create-period',
      position: DEC_15 + DAY,
    });
    expect(done).toHaveBeenCalledWith(created);
  });
});

/**
 * « Track over time » drawn as the editor's popups (PO recette: like « View
 * settings »). What it would have caught:
 * - a native select back in the panel (axis, unit or reading);
 * - a choice made in the editor menu not reaching the configure command,
 *   or the focus lost once the menu closed;
 * - Escape on an open choice menu closing the whole panel with it;
 * - a property row that no longer toggles, or Cancel writing anything.
 */
/**
 * « Track over time » drawn as the other view settings menus (PO recette of
 * Dashboard V3). What it would have caught:
 * - a « Cancel » button instead of the menus' back arrow, or a back that
 *   writes, or leaves the viewer nowhere instead of the view settings;
 * - an explanation drawn as a paragraph again, or an (i) reachable by the
 *   mouse only (its tooltip opens on focus too, and Escape hides it before
 *   closing the panel);
 * - « Save » filled blue instead of outlined like « New ».
 */
describe('« Track over time »', () => {
  async function openSettings(
    state: SeriesViewState = STATE,
    back?: () => void
  ) {
    const fake = fakeHost([{ status: 'done' }], undefined, state);
    const anchor = document.createElement('button');
    document.body.append(anchor);
    const done = vi.fn();
    popSeriesSettings(anchor, chromeOf(fake.host), state, done, back);
    const panel = document.querySelector(
      'affine-series-settings'
    ) as DatabaseSeriesSettings;
    await panel.updateComplete;
    return { panel, done, anchor, ...fake };
  }

  /** `affine-tooltip` listens to its button a frame after it connects. */
  const nextFrame = () =>
    new Promise(resolve => requestAnimationFrame(resolve));

  const tooltip = () =>
    [...document.querySelectorAll('*')]
      .map(element => element.shadowRoot?.querySelector('[role="tooltip"]'))
      .find(Boolean) ?? document.querySelector('[role="tooltip"]');

  async function openChoices(panel: HTMLElement, field: string) {
    byTestId(panel, field)?.click();
    await vi.waitUntil(() =>
      document.querySelector(`[data-testid="${field}-menu"]`)
    );
    await new Promise(resolve => requestAnimationFrame(resolve));
  }

  async function choose(
    panel: DatabaseSeriesSettings,
    field: string,
    item: string
  ) {
    await openChoices(panel, field);
    document.querySelector<HTMLElement>(`[data-testid="${item}"]`)?.click();
    await vi.waitFor(() => {
      expect(
        document.querySelector(`[data-testid="${field}-menu"]`)
      ).toBeNull();
    });
    await panel.updateComplete;
  }

  it.each([
    ['an enabled series', STATE],
    ['a new series', { ...STATE, enabled: false }],
  ])('draws no native select on %s', async (_, state) => {
    const { panel } = await openSettings(state);
    expect(panel.shadowRoot?.querySelector('select')).toBeNull();
  });

  it('focuses the first property, a menu checkbox row', async () => {
    const { panel } = await openSettings();
    const row = byTestId(panel, 'series-settings-property-name');
    expect(panel.shadowRoot?.activeElement).toBe(row);
    expect(row?.getAttribute('aria-checked')).toBe('false');
    row?.click();
    await panel.updateComplete;
    expect(row?.getAttribute('aria-checked')).toBe('true');
  });

  it('picks the unit and the reading from the editor menu, then saves them', async () => {
    const { panel, commands, done } = await openSettings();
    await choose(
      panel,
      'series-settings-step-unit',
      'series-settings-unit-day'
    );
    expect(panel.shadowRoot?.activeElement).toBe(
      byTestId(panel, 'series-settings-step-unit')
    );
    await choose(panel, 'series-settings-first', 'series-settings-first-p1');
    byTestId(panel, 'series-settings-save')?.click();
    await vi.waitFor(() => {
      expect(done).toHaveBeenCalledOnce();
    });
    expect(commands[0]).toMatchObject({
      type: 'configure',
      step: { amount: 1, unit: 'day' },
      propertyIds: ['stock'],
      first: { position: DEC_1 },
    });
  });

  it('closes an open choice menu alone on Escape', async () => {
    const { panel } = await openSettings();
    await openChoices(panel, 'series-settings-step-unit');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(
      document.querySelector('[data-testid="series-settings-step-unit-menu"]')
    ).toBeNull();
    expect(panel.isConnected).toBe(true);
  });

  it('switches a new series to a relative axis from the menu', async () => {
    const { panel } = await openSettings({ ...STATE, enabled: false });
    await choose(panel, 'series-settings-axis', 'series-settings-relative');
    const first = byTestId(panel, 'series-settings-first') as HTMLInputElement;
    expect(first.type).toBe('number');
    expect(byTestId(panel, 'series-settings-step-unit')?.textContent).toContain(
      'millisecond'
    );
  });

  // The first reading once kept the time of day the field does not show:
  // a date typed later for the same day, read as midnight, made a second
  // reading of that day.
  it('starts a new series at the time shown, without the part the field hides, after an axis or a step change too', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(DEC_16_AFTERNOON);
    try {
      const { panel, commands } = await openSettings({
        ...STATE,
        enabled: false,
      });
      const shown = (type: string) => {
        const field = byTestId(
          panel,
          'series-settings-first'
        ) as HTMLInputElement;
        expect(field.type).toBe(type);
        return fromInputValue(field.value, panel.axis, panel.step);
      };
      // A week step shows the day alone.
      expect(panel.first).toBe(shown('date'));
      // An hour step shows the minute: the seconds of now leave too.
      await choose(
        panel,
        'series-settings-step-unit',
        'series-settings-unit-hour'
      );
      await choose(panel, 'series-settings-axis', 'series-settings-relative');
      await choose(panel, 'series-settings-axis', 'series-settings-clock');
      expect(panel.first).toBe(shown('datetime-local'));
      // Back to a week step: the field shows the day alone again, and the
      // hour once kept made a second reading of that day.
      await choose(
        panel,
        'series-settings-step-unit',
        'series-settings-unit-week'
      );
      expect(panel.first).toBe(shown('date'));
      byTestId(panel, 'series-settings-save')?.click();
      await vi.waitFor(() => {
        expect(commands[0]).toMatchObject({
          type: 'configure',
          first: { position: shown('date') },
        });
      });
    } finally {
      now.mockRestore();
    }
  });

  it('goes back to the view settings without writing, from an arrow left of the title', async () => {
    const back = vi.fn();
    const { panel, commands } = await openSettings(STATE, back);
    expect(byTestId(panel, 'series-settings-cancel')).toBeNull();
    const arrow = byTestId(panel, 'series-settings-back');
    expect(arrow?.nextElementSibling?.tagName).toBe('H2');
    expect(arrow?.getAttribute('aria-label')).toBe('Back to view settings');
    arrow?.click();
    expect(commands).toEqual([]);
    expect(panel.isConnected).toBe(false);
    expect(back).toHaveBeenCalledOnce();
  });

  it('closes on the back arrow and gives the focus back without a menu to reopen', async () => {
    const { panel, anchor } = await openSettings();
    byTestId(panel, 'series-settings-back')?.click();
    expect(panel.isConnected).toBe(false);
    expect(document.activeElement).toBe(anchor);
  });

  it('shortens the labels and moves the three explanations into (i) buttons', async () => {
    const { panel } = await openSettings();
    expect(panel.shadowRoot?.querySelector('.hint')).toBeNull();
    expect(
      panel.shadowRoot?.querySelector('#series-properties')?.textContent
    ).toBe('Tracked properties');
    expect(
      panel.shadowRoot?.querySelector('label[for="series-first"]')?.textContent
    ).toBe('Current values');
    expect(
      [
        'series-settings-scope-info',
        'series-settings-properties-info',
        'series-settings-first-info',
      ].map(id => byTestId(panel, id)?.getAttribute('aria-label'))
    ).toEqual([
      'For the whole source, whatever this view filters.',
      'The other properties stay common to every reading.',
      'They become the first reading. No past value is invented.',
    ]);
  });

  it('opens an explanation on focus, and Escape hides it before the panel', async () => {
    const { panel } = await openSettings();
    const info = byTestId(panel, 'series-settings-first-info');
    await nextFrame();
    info?.focus();
    await vi.waitUntil(() => tooltip());
    expect(tooltip()?.textContent).toContain('No past value is invented.');
    // The tooltip is portalled to body. Its text was there but hidden by the modal.
    const tip = info?.querySelector<Tooltip>('affine-tooltip')?.getPortal();
    const modal = panel.parentElement;
    if (!tip || !modal) throw new Error('Missing tooltip or settings modal');
    expect(Number(getComputedStyle(tip).zIndex)).toBeGreaterThan(
      Number(getComputedStyle(modal).zIndex)
    );
    info?.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
        composed: true,
      })
    );
    await vi.waitUntil(() => !tooltip());
    expect(panel.isConnected).toBe(true);
    info?.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
        composed: true,
      })
    );
    expect(panel.isConnected).toBe(false);
  });

  it('opens an explanation on a tap', async () => {
    const { panel } = await openSettings();
    await nextFrame();
    byTestId(panel, 'series-settings-properties-info')?.click();
    await vi.waitUntil(() => tooltip());
    expect(tooltip()?.textContent).toContain('stay common to every reading');
  });

  it('draws « Save » outlined, never the filled primary', async () => {
    const { panel } = await openSettings();
    const save = byTestId(panel, 'series-settings-save');
    expect(save?.classList.contains('outline')).toBe(true);
    expect(save?.classList.contains('primary')).toBe(false);
  });
});

/**
 * The capsule (PO recette of P2): one item of the toolbar row, no row of its
 * own. What it would have caught:
 * - a gesture reachable only from « New » (a chart, a locked source or an
 *   inline table has none): every one is in the reading's menu;
 * - « New reading » offered to a viewer without the right;
 * - a mode to enter before editing an older reading (PO, 2026-12-16: any
 *   reading is edited in place), or a lock on a reading the viewer may edit;
 * - an older reading not marked read only for a viewer who may not edit it;
 * - the host's menu beside « New » offered « New reading » on a view that
 *   has no series, or to a viewer who may not create one.
 */
describe('the series capsule', () => {
  const NO_RIGHTS = { configure: false, createPeriod: false, correct: false };

  async function mountCapsule(state: SeriesViewState = STATE) {
    const fake = fakeHost([], undefined, state);
    const bar = document.createElement(
      'affine-database-series-bar'
    ) as DatabaseSeriesBar;
    bar.chrome = chromeOf(fake.host);
    document.body.append(bar);
    await bar.updateComplete;
    return { bar, ...fake };
  }

  async function openMenu(bar: DatabaseSeriesBar) {
    byTestId(bar, 'series-period')?.click();
    await vi.waitUntil(() =>
      document.querySelector('[data-testid="series-period-menu"]')
    );
    await new Promise(resolve => requestAnimationFrame(resolve));
    return (id: string) =>
      document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  }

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

  it('draws nothing while the series is off', async () => {
    const { bar } = await mountCapsule({ ...STATE, enabled: false });
    expect(byTestId(bar, 'series-bar')).toBeFalsy();
  });

  it('sends navigation as commands and keeps no period of its own', async () => {
    const { bar, commands } = await mountCapsule();
    expect(byTestId(bar, 'series-past')).toBeFalsy();
    byTestId(bar, 'series-previous')?.click();
    await vi.waitFor(() => {
      expect(commands).toEqual([
        expect.objectContaining({ type: 'show', periodId: 'p1' }),
      ]);
    });
  });

  it('offers no comparison when only non-numeric fields are tracked', async () => {
    const { bar } = await mountCapsule({
      ...STATE,
      properties: [
        { id: 'done', name: 'Done', temporal: true, comparable: false },
      ],
      compareId: 'p1',
    });
    const item = await openMenu(bar);
    expect(item('series-compare')).toBeFalsy();
    expect(bar.querySelector('affine-series-comparison')).toBeNull();
  });

  it('holds every gesture in the reading menu, « New reading » first', async () => {
    const { bar } = await mountCapsule();
    const item = await openMenu(bar);
    expect(item('series-new')).toBeTruthy();
    expect(item('series-compare')).toBeTruthy();
    expect(item('series-period-p1')).toBeTruthy();
    // The latest is shown: nothing to go back to.
    expect(item('series-latest')).toBeFalsy();
  });

  it('opens « New reading » once the menu has closed', async () => {
    const { bar } = await mountCapsule();
    const item = await openMenu(bar);
    item('series-new')?.click();
    await vi.waitUntil(() =>
      document.querySelector('affine-series-new-period')
    );
    expect(document.querySelector('[data-testid="series-period-menu"]')).toBe(
      null
    );
  });

  it('edits an older reading in place: no lock, no mode, Latest offered', async () => {
    const { bar } = await mountCapsule({ ...STATE, shownId: 'p1' });
    expect(byTestId(bar, 'series-past')).toBeFalsy();
    expect(byTestId(bar, 'series-bar')?.textContent).not.toMatch(/correct/i);
    const item = await openMenu(bar);
    expect(item('series-latest')).toBeTruthy();
    expect(item('series-correct')).toBeFalsy();
  });

  it('offers a read-only viewer navigation and comparison only', async () => {
    const { bar } = await mountCapsule({
      ...STATE,
      shownId: 'p1',
      rights: NO_RIGHTS,
    });
    expect(byTestId(bar, 'series-past')?.getAttribute('aria-label')).toBe(
      'Older reading, read only'
    );
    const item = await openMenu(bar);
    expect(item('series-new')).toBeFalsy();
    expect(item('series-latest')).toBeTruthy();
    expect(item('series-compare')).toBeTruthy();
  });

  it('cannot open an empty menu: no reading and no right to create one', async () => {
    const { bar } = await mountCapsule({
      ...STATE,
      periods: [],
      rights: NO_RIGHTS,
    });
    const period = byTestId(bar, 'series-period') as HTMLButtonElement;
    expect(period.disabled).toBe(true);
  });

  describe('« New reading » in the host menu beside « New »', () => {
    const stdWith = (host: DatabaseSeriesHost) =>
      ({
        getOptional: (id: unknown) =>
          id === DatabaseSeriesHostProvider ? host : null,
        store: { id: 'doc' },
      }) as unknown as BlockStdScope;

    it('is offered to a viewer who may create a reading, and opens the panel', () => {
      const { host } = fakeHost([]);
      const anchor = document.createElement('button');
      document.body.append(anchor);
      const entry = seriesNewReading(
        stdWith(host),
        {} as never,
        'block',
        'view',
        anchor,
        () => undefined
      );
      expect(entry?.label).toBe('New reading');
      entry?.open();
      expect(document.querySelector('affine-series-new-period')).toBeTruthy();
    });

    it.each([
      ['without the right', { ...STATE, rights: NO_RIGHTS }],
      ['without a series', { ...STATE, enabled: false }],
    ])('is absent %s', (_, state) => {
      const { host } = fakeHost([], undefined, state);
      expect(
        seriesNewReading(
          stdWith(host),
          {} as never,
          'block',
          'view',
          document.createElement('button'),
          () => undefined
        )
      ).toBeUndefined();
    });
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
