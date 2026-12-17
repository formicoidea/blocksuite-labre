import { effects as contextMenuEffects } from '@labre/affine-components/context-menu';
import { Tooltip } from '@labre/affine-components/toolbar';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { seriesEffects } from '../time-series/effects.js';
import type {
  DatabaseSeriesHost,
  SeriesCommand,
  SeriesOutcome,
  SeriesViewState,
} from '../time-series/host.js';
import type { SeriesChrome } from '../time-series/new-period-panel.js';
import {
  type DatabaseSeriesSettings,
  popSeriesSettings,
} from '../time-series/settings-panel.js';

/**
 * « Track over time » on a host that tells `management` (Dashboard V3).
 *
 * What it would have caught:
 * - the first-activation form sending `configure` again on a source
 *   already configured (it would redefine every stored reading);
 * - the scope of a first activation hidden, or counted on the view's
 *   filtered rows instead of the source's readable rows;
 * - a change saved partially: a sub-panel's back writing, or a choice made
 *   in one sub-panel leaking into another;
 * - a tracked property that could be dropped from the panel;
 * - a pause without its preview, or a paused series offering anything but
 *   resuming;
 * - a command sent without the revision shown, a retry with a new request
 *   id, or a conflict leaving the stale state on screen;
 * - an older host (no `management`) losing its single form.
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

const DEC_1 = Date.parse('2026-12-01T00:00:00Z');
const DEC_8 = Date.parse('2026-12-08T00:00:00Z');
const REVISION = 7;
const ROWS = 12;

const CONFIGURED: SeriesViewState = {
  revision: REVISION,
  enabled: true,
  axis: { kind: 'absolute', timeZone: 'UTC' },
  step: { amount: 1, unit: 'week' },
  properties: [
    { id: 'name', name: 'Product', temporal: false },
    { id: 'price', name: 'Price', temporal: false },
    { id: 'stock', name: 'Stock', temporal: true },
  ],
  periods: [
    { id: 'p1', position: DEC_1 },
    { id: 'p2', position: DEC_8 },
  ],
  management: { configured: true, rowCount: ROWS },
  rights: { configure: true, createPeriod: true, correct: true },
};

const NEW: SeriesViewState = {
  ...CONFIGURED,
  revision: 0,
  enabled: false,
  properties: CONFIGURED.properties.map(p => ({ ...p, temporal: false })),
  periods: [],
  management: { configured: false, rowCount: ROWS },
};

const PAUSED: SeriesViewState = {
  ...CONFIGURED,
  enabled: false,
  periods: [],
  management: {
    configured: true,
    rowCount: ROWS,
    periodCount: CONFIGURED.periods.length,
  },
};

async function open(
  state: SeriesViewState,
  outcomes: SeriesOutcome[] = [{ status: 'done' }],
  fresh: SeriesViewState = state
) {
  const commands: SeriesCommand[] = [];
  const host: DatabaseSeriesHost = {
    state: () => signal(fresh),
    draft: async () => ({ position: DEC_8, rows: ROWS }),
    compare: async () => null,
    run: async command => {
      commands.push(command);
      return outcomes.shift() ?? { status: 'failed' };
    },
  };
  const chrome: SeriesChrome = {
    host,
    ref: { docId: 'doc', blockId: 'block', viewId: 'view' },
    t: ([, fallback], options = {}) =>
      Object.entries(options).reduce(
        (text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)),
        fallback
      ),
    locale: 'en',
  };
  const anchor = document.createElement('button');
  document.body.append(anchor);
  const done = vi.fn();
  popSeriesSettings(anchor, chrome, state, done);
  const panel = document.querySelector(
    'affine-series-settings'
  ) as DatabaseSeriesSettings;
  await panel.updateComplete;
  return { panel, commands, done };
}

const byTestId = (panel: HTMLElement, id: string) =>
  panel.shadowRoot?.querySelector<HTMLElement>(`[data-testid="${id}"]`);

async function click(panel: DatabaseSeriesSettings, id: string) {
  byTestId(panel, id)?.click();
  await panel.updateComplete;
}

async function settle(panel: DatabaseSeriesSettings) {
  await vi.waitFor(() => {
    expect(panel.busy).toBe(false);
  });
  await panel.updateComplete;
}

async function choose(
  panel: DatabaseSeriesSettings,
  field: string,
  item: string
) {
  byTestId(panel, field)?.click();
  await vi.waitUntil(() =>
    document.querySelector(`[data-testid="${field}-menu"]`)
  );
  await new Promise(resolve => requestAnimationFrame(resolve));
  document.querySelector<HTMLElement>(`[data-testid="${item}"]`)?.click();
  await vi.waitFor(() => {
    expect(document.querySelector(`[data-testid="${field}-menu"]`)).toBeNull();
  });
  await panel.updateComplete;
}

describe('a first activation', () => {
  it('shows its scope on the readable rows of the whole source, then configures', async () => {
    const { panel, commands, done } = await open(NEW);
    expect(byTestId(panel, 'series-settings-scope')?.textContent?.trim()).toBe(
      'Whole source: 12 readable row(s)'
    );
    await click(panel, 'series-settings-property-price');
    await click(panel, 'series-settings-save');
    await settle(panel);
    expect(commands).toEqual([
      expect.objectContaining({ type: 'configure', propertyIds: ['price'] }),
    ]);
    expect(done).toHaveBeenCalledOnce();
  });

  it('keeps the single form for a host without management', async () => {
    const { management: _, ...legacy } = CONFIGURED;
    const { panel, commands } = await open(legacy);
    expect(byTestId(panel, 'series-settings-scope')).toBeNull();
    expect(byTestId(panel, 'series-manage-step')).toBeNull();
    await click(panel, 'series-settings-save');
    await settle(panel);
    expect(commands[0]).toMatchObject({ type: 'configure' });
  });
});

describe('a configured series', () => {
  it('never offers the first-activation form again', async () => {
    const { panel } = await open(CONFIGURED);
    expect(byTestId(panel, 'series-settings-save')).toBeNull();
    expect(byTestId(panel, 'series-settings-axis')).toBeNull();
    expect(panel.shadowRoot?.querySelector('[role="checkbox"]')).toBeNull();
    expect(panel.shadowRoot?.activeElement).toBe(
      byTestId(panel, 'series-manage-step')
    );
  });

  it('lists the tracked properties with no way to drop one', async () => {
    const { panel } = await open(CONFIGURED);
    const tracked = byTestId(panel, 'series-manage-tracked');
    expect(tracked?.textContent?.trim()).toBe('Stock');
    expect(tracked?.querySelector('button')).toBeNull();
  });

  it('accepts a positive whole amount before the input loses focus', async () => {
    const { panel, commands } = await open(CONFIGURED);
    await click(panel, 'series-manage-step');
    const save = byTestId(panel, 'series-manage-save') as HTMLButtonElement;
    const field = byTestId(
      panel,
      'series-settings-step-amount'
    ) as HTMLInputElement;
    field.focus();
    for (const raw of ['', '0', '1.5', '2']) {
      field.value = raw;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      await panel.updateComplete;
      expect(field.value).toBe(raw);
      expect(save.disabled).toBe(raw !== '2');
    }
    expect(panel.shadowRoot?.activeElement).toBe(field);
    await click(panel, 'series-manage-save');
    expect(commands).toEqual([
      expect.objectContaining({
        type: 'set-step',
        step: { amount: 2, unit: 'week' },
      }),
    ]);
  });

  it('changes the step alone, with the revision shown', async () => {
    const { panel, commands, done } = await open(CONFIGURED);
    expect(byTestId(panel, 'series-manage-step')?.textContent).toContain(
      '1 week'
    );
    await click(panel, 'series-manage-step');
    const save = byTestId(panel, 'series-manage-save') as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    await choose(
      panel,
      'series-settings-step-unit',
      'series-settings-unit-day'
    );
    await click(panel, 'series-manage-save');
    await settle(panel);
    expect(commands).toEqual([
      expect.objectContaining({
        type: 'set-step',
        step: { amount: 1, unit: 'day' },
        expectedRevision: REVISION,
        ref: expect.objectContaining({ viewId: 'view' }),
        requestId: expect.any(String),
      }),
    ]);
    expect(done).toHaveBeenCalledOnce();
  });

  it('goes back from a sub-panel without writing, its choice dropped', async () => {
    const { panel, commands } = await open(CONFIGURED);
    await click(panel, 'series-manage-step');
    await choose(
      panel,
      'series-settings-step-unit',
      'series-settings-unit-day'
    );
    await click(panel, 'series-manage-back');
    expect(commands).toEqual([]);
    expect(panel.isConnected).toBe(true);
    const row = byTestId(panel, 'series-manage-step');
    expect(panel.shadowRoot?.activeElement).toBe(row);
    expect(row?.textContent).toContain('1 week');
  });

  it('tracks a common property, its current values going to the reading chosen', async () => {
    const { panel, commands } = await open(CONFIGURED);
    await click(panel, 'series-manage-track');
    await choose(
      panel,
      'series-manage-property',
      'series-manage-property-price'
    );
    expect(
      document.querySelector('[data-testid="series-manage-property-stock"]')
    ).toBeNull();
    await choose(panel, 'series-manage-reading', 'series-manage-reading-p1');
    await click(panel, 'series-manage-track-save');
    await settle(panel);
    expect(commands).toEqual([
      expect.objectContaining({
        type: 'track',
        propertyId: 'price',
        periodId: 'p1',
        expectedRevision: REVISION,
      }),
    ]);
  });

  it('offers no tracking once every property is tracked', async () => {
    const { panel } = await open({
      ...CONFIGURED,
      properties: CONFIGURED.properties.map(p => ({ ...p, temporal: true })),
    });
    expect(byTestId(panel, 'series-manage-track')).toBeNull();
  });

  it('previews a pause before doing it', async () => {
    const { panel, commands } = await open(CONFIGURED);
    await click(panel, 'series-manage-pause');
    expect(commands).toEqual([]);
    const preview = byTestId(panel, 'series-manage-preview')?.textContent;
    expect(preview).toContain('Whole source: 12 readable row(s)');
    expect(preview).toContain('History kept: 2 reading(s)');
    expect(preview).toContain('Common again');
    expect(preview).toContain('Stock');
    await click(panel, 'series-manage-pause-save');
    await settle(panel);
    expect(commands).toEqual([
      expect.objectContaining({
        type: 'set-enabled',
        enabled: false,
        expectedRevision: REVISION,
      }),
    ]);
  });

  it('retries a failure with the same request id, the panel kept', async () => {
    const { panel, commands } = await open(CONFIGURED, [
      { status: 'failed' },
      { status: 'done' },
    ]);
    await click(panel, 'series-manage-pause');
    await click(panel, 'series-manage-pause-save');
    await settle(panel);
    expect(panel.shadowRoot?.querySelector('[role="alert"]')).not.toBeNull();
    await click(panel, 'series-manage-pause-save');
    await settle(panel);
    const [first, second] = commands;
    expect(first && 'requestId' in first && first.requestId).toBe(
      second && 'requestId' in second && second.requestId
    );
  });

  it('reloads the state on a conflict and says so', async () => {
    const newer = { ...CONFIGURED, revision: REVISION + 1 };
    const { panel, commands } = await open(
      CONFIGURED,
      [{ status: 'conflict' }, { status: 'done' }],
      newer
    );
    await click(panel, 'series-manage-pause');
    await click(panel, 'series-manage-pause-save');
    await settle(panel);
    expect(panel.shadowRoot?.querySelector('[role="alert"]')?.textContent).toBe(
      'This source changed meanwhile. Try again.'
    );
    expect(byTestId(panel, 'series-manage-pause')).toBeTruthy();
    await click(panel, 'series-manage-pause');
    await click(panel, 'series-manage-pause-save');
    await settle(panel);
    expect(commands[1]).toMatchObject({ expectedRevision: REVISION + 1 });
  });
});

describe('a paused series', () => {
  it('only resumes, its history kept', async () => {
    const { panel, commands } = await open(PAUSED);
    expect(byTestId(panel, 'series-settings-save')).toBeNull();
    expect(byTestId(panel, 'series-manage-step')).toBeNull();
    expect(byTestId(panel, 'series-manage-preview')?.textContent).toContain(
      'History kept: 2 reading(s)'
    );
    const resume = byTestId(panel, 'series-manage-resume');
    expect(panel.shadowRoot?.activeElement).toBe(resume);
    await click(panel, 'series-manage-resume');
    await settle(panel);
    expect(commands).toEqual([
      expect.objectContaining({
        type: 'set-enabled',
        enabled: true,
        expectedRevision: REVISION,
      }),
    ]);
  });
});
