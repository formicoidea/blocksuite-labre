/**
 * The number chart's presentation (`numberDisplay`, ADR 0064): a
 * description, a target and a unit written in place around a number the
 * engine computes.
 *
 * What it would have caught:
 * - a figure that can be typed over, or a count of 0 or a large total lost;
 * - the "5 rows" line back under the number (PO recette 2026-12-16), or the
 *   row count gone from assistive technology and from the help;
 * - a part that Escape writes, Enter loses, or a target of 0, negative or
 *   unreadable stored;
 * - a hide that loses its value, a delete that leaves a hide behind;
 * - a gesture offered to a reader, or a hidden part painted for one;
 * - a presentation dropped by a change of type or of flow;
 * - a wait whose footprint differs from the number it waits for.
 */
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import type { CalculationStatus } from '../core/data-source/hydration.js';
import { coreEffects } from '../core/effect.js';
import type { ViewManager } from '../core/view-manager/view-manager.js';
import { propertyModelPresets } from '../property-presets/pure-index.js';
import { ChartViewUILogic } from '../view-presets/chart/chart-view.js';
import {
  type ChartSettings,
  ChartSingleView,
  type ChartViewData,
} from '../view-presets/chart/define.js';
import { chartEffects } from '../view-presets/chart/effect.js';
import {
  commitNumberPart,
  NUMBER_DESCRIPTION_MAX,
  NUMBER_UNIT_MAX,
  patchNumberDisplay,
  removeNumberPart,
  toggleNumberPart,
} from '../view-presets/chart/number-display.js';
import { retarget, switchFlow } from '../view-presets/chart/settings.js';
import { viewPresets } from '../view-presets/index.js';

vi.mock('../view-presets/chart/echarts-loader.js', () => ({
  loadChartEngine: async () => ({
    init: () => ({
      setOption() {},
      resize() {},
      dispose() {},
      dispatchAction() {},
      on() {},
    }),
    loadWorldMap: async () => ({ name: 'world', credit: '' }),
  }),
}));

beforeAll(() => {
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('dv-chart-view-ui')) chartEffects();
  globalThis.ResizeObserver ??= class {
    observe() {}
    disconnect() {}
    unobserve() {}
  } as unknown as typeof ResizeObserver;
});

afterEach(() => {
  document.body.innerHTML = '';
});

const TYPES: Record<string, string> = {
  title: 'title',
  status: 'select',
  qty: 'number',
};
const BIG = 1_234_567.89;
const ROWS: Record<string, Record<string, unknown>> = {
  r1: { title: 'A', status: 'todo', qty: BIG },
  r2: { title: 'B', status: 'todo', qty: 0 },
  r3: { title: 'C', status: 'done', qty: 1 },
};
const ROW_COUNT = Object.keys(ROWS).length;
const TEN_THOUSAND = 10_000;
const HUNDRED = 100;
const HALF = 0.5;
/** Past every limit: twice the unit's, a long paste for the description. */
const TWICE = 2;
const LONG_PASTE = 500;
const SETTLE_ROUNDS = 4;

const count: ChartSettings = {
  version: 1,
  type: 'number',
  measure: { operation: 'count-all' },
};

function setup(
  chart: ChartSettings,
  options: { readonly?: boolean; rows?: string[] } = {}
) {
  const status = signal<CalculationStatus>('ready');
  const readonly$ = signal(options.readonly ?? false);
  const viewData = signal<ChartViewData>({
    id: 'v',
    name: 'Chart',
    mode: 'chart',
    columns: Object.keys(TYPES).map(id => ({ id, hide: id !== 'title' })),
    filter: { type: 'group', op: 'and', conditions: [] },
    chart,
  });
  const viewDataUpdate = vi.fn(
    (_id: string, updater: (data: ChartViewData) => Partial<ChartViewData>) => {
      viewData.value = { ...viewData.value, ...updater(viewData.value) };
    }
  );
  const dataSource = {
    calculationStatus: () => status.value,
    rows$: signal(options.rows ?? Object.keys(ROWS)),
    properties$: signal(Object.keys(TYPES)),
    readonly$,
    featureFlags$: signal({}),
    viewDataGet: () => viewData.value,
    viewDataUpdate,
    cellValueGet: (rowId: string, id: string) => ROWS[rowId]?.[id] ?? null,
    propertyTypeGet: (id: string) => TYPES[id],
    propertyNameGet: (id: string) => id,
    propertyDataGet: (id: string) =>
      id === 'status'
        ? {
            options: [
              { id: 'todo', value: 'Todo', color: 'var(--affine-tag-blue)' },
              { id: 'done', value: 'Done', color: 'var(--affine-tag-green)' },
            ],
          }
        : {},
    propertyReadonlyGet: () => false,
    propertyMetaGet: (type: string) =>
      Object.values(propertyModelPresets).find(p => p.type === type) ??
      propertyModelPresets.textPropertyModelConfig,
    serviceGet: () => null,
    viewMetaGet: () => viewPresets.chartViewMeta,
  };
  const manager = {
    dataSource,
    readonly$,
    viewMetas: [viewPresets.chartViewMeta],
    currentViewId$: signal('v'),
    viewDataGet: () => viewData.value,
  } as unknown as ViewManager;
  const view = new ChartSingleView(manager, 'v');
  const root = {
    config: { headerWidget: undefined },
    openDetailPanel: vi.fn(),
  };
  return { view, root, status, viewData, viewDataUpdate };
}

async function settle(
  ui: HTMLElement & { updateComplete: Promise<boolean> },
  rounds = SETTLE_ROUNDS
): Promise<void> {
  if (!rounds) return;
  await ui.updateComplete;
  await new Promise(resolve => setTimeout(resolve, 0));
  await settle(ui, rounds - 1);
}

async function mount(context: ReturnType<typeof setup>) {
  const logic = new ChartViewUILogic(context.root as never, context.view);
  const ui = document.createElement('dv-chart-view-ui');
  ui.logic = logic;
  document.body.append(ui);
  await settle(ui);
  return { ui, logic };
}

const stored = (context: ReturnType<typeof setup>) =>
  context.viewData.value.chart?.numberDisplay;
const find = (ui: HTMLElement, testid: string) =>
  ui.querySelector<HTMLElement>(`[data-testid="${testid}"]`);

/** Types `text` into a part's field and presses `key`, as a person would. */
async function type(
  ui: HTMLElement & { updateComplete: Promise<boolean> },
  part: string,
  text: string,
  key: 'Enter' | 'Escape'
) {
  const field = find(ui, `dv-chart-number-${part}`);
  if (!field) throw Error(`No ${part} field`);
  field.focus();
  field.replaceChildren(text);
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  await settle(ui);
  return field;
}

describe('number presentation, pure', () => {
  it('reads a target as typed, French grouping and decimals included', () => {
    expect(commitNumberPart(undefined, 'target', '10 000')).toEqual({
      display: { target: TEN_THOUSAND },
    });
    expect(commitNumberPart(undefined, 'target', '0,5')).toEqual({
      display: { target: HALF },
    });
    const refused = ['0', '-3', '−3', 'abc', '1e3', 'Infinity'];
    expect(
      refused.map(text => commitNumberPart(undefined, 'target', text))
    ).toEqual(refused.map(() => 'invalid'));
  });

  it('keeps text on one line within its limit, and an empty entry removes the part with its hide', () => {
    expect(commitNumberPart(undefined, 'description', ' a \n b ')).toEqual({
      display: { description: 'a b' },
    });
    const long = commitNumberPart(
      undefined,
      'unit',
      'u'.repeat(NUMBER_UNIT_MAX * TWICE)
    );
    expect(long !== 'invalid' && long.display?.unit?.length).toBe(
      NUMBER_UNIT_MAX
    );
    const text = commitNumberPart(
      undefined,
      'description',
      'd'.repeat(LONG_PASTE)
    );
    expect(text !== 'invalid' && text.display?.description?.length).toBe(
      NUMBER_DESCRIPTION_MAX
    );
    expect(
      commitNumberPart({ unit: 'kg', hideUnit: true, target: 1 }, 'unit', '  ')
    ).toEqual({
      display: { target: 1 },
    });
  });

  it('hides without losing, stores a hide only as true, and drops an empty display', () => {
    const hidden = toggleNumberPart({ target: 1 }, 'target');
    expect(hidden).toEqual({ target: 1, hideTarget: true });
    expect(toggleNumberPart(hidden, 'target')).toEqual({ target: 1 });
    expect(removeNumberPart({ unit: 'kg' }, 'unit')).toBeUndefined();
    expect(patchNumberDisplay(undefined, { hideUnit: false })).toBeUndefined();
  });

  it('survives a change of type and of flow', () => {
    const numberDisplay = { description: 'Stock', target: HUNDRED };
    const fields = [
      { id: 'status', kind: 'tag' as const },
      { id: 'other', kind: 'tag' as const },
    ];
    const bars = retarget({ ...count, numberDisplay }, 'bar', fields, 'UTC');
    expect(bars.settings).toMatchObject({ type: 'bar', numberDisplay });
    if (!bars.settings) throw Error('Expected bars');
    const back = retarget(bars.settings, 'number', fields, 'UTC');
    expect(back.settings).toMatchObject({ type: 'number', numberDisplay });
    const flow = retarget(back.settings, 'sankey', fields, 'UTC').settings;
    if (!flow) throw Error('Expected a flow');
    expect(switchFlow(flow, 'between', fields)).toMatchObject({
      numberDisplay,
    });
  });
});

describe('number chart view', () => {
  it('shows the computed number alone in the middle; the row count goes to assistive technology and the help', async () => {
    const context = setup(count);
    const { ui } = await mount(context);
    const block = find(ui, 'dv-chart-number');
    expect(find(ui, 'dv-chart-number-value')?.textContent).toBe(
      String(ROW_COUNT)
    );
    expect(find(ui, 'dv-chart-number-value')?.isContentEditable).toBeFalsy();
    expect(block?.querySelector('.dv-chart-note')).toBeNull();
    expect(find(ui, 'dv-chart-number-rows')?.className).toBe('dv-chart-sr');
    expect(find(ui, 'dv-chart-number-rows')?.textContent).toBe(
      `Rows read: ${ROW_COUNT}.`
    );
    find(ui, 'dv-chart-help-toggle')?.click();
    await settle(ui);
    expect(find(ui, 'dv-chart-help')?.textContent).toContain(
      `Rows read: ${ROW_COUNT}.`
    );
    expect(context.viewDataUpdate).not.toHaveBeenCalled();
  });

  it('reads a count of no rows as 0 and a large sum whole', async () => {
    const empty = await mount(setup(count, { rows: [] }));
    expect(find(empty.ui, 'dv-chart-number-value')?.textContent).toBe('0');
    document.body.innerHTML = '';
    const sum = await mount(
      setup({ ...count, measure: { operation: 'sum', propertyId: 'qty' } })
    );
    expect(find(sum.ui, 'dv-chart-number-value')?.textContent).toBe(
      '1,234,568.89'
    );
  });

  it('adds a description in place: Enter writes it, Escape writes nothing', async () => {
    const context = setup(count);
    const { ui } = await mount(context);
    find(ui, 'dv-chart-number-add-description')?.click();
    await settle(ui);
    const field = find(ui, 'dv-chart-number-description');
    expect(document.activeElement).toBe(field);
    expect(field?.getAttribute('contenteditable')).toBe('plaintext-only');
    await type(ui, 'description', 'Stock in recette', 'Enter');
    expect(stored(context)).toEqual({ description: 'Stock in recette' });
    const writes = context.viewDataUpdate.mock.calls.length;
    const edited = await type(ui, 'description', 'Something else', 'Escape');
    expect(context.viewDataUpdate).toHaveBeenCalledTimes(writes);
    expect(edited.textContent).toBe('Stock in recette');
    // Escape on a part being added leaves no trace either.
    find(ui, 'dv-chart-number-add-unit')?.click();
    await settle(ui);
    await type(ui, 'unit', 'kg', 'Escape');
    expect(find(ui, 'dv-chart-number-unit')).toBeNull();
    expect(stored(context)).toEqual({ description: 'Stock in recette' });
  });

  it.each([TEN_THOUSAND, 1.23456789, 0.00000000001])(
    'preserves target %s when tabbing through it or cancelling an edit',
    async target => {
      const context = setup({ ...count, numberDisplay: { target } });
      const { ui } = await mount(context);
      const part = find(ui, 'dv-chart-number-target')!;
      const shown = part.textContent;
      part.focus();
      expect(part.textContent).not.toContain(',');
      expect(Number(part.textContent)).toBe(target);
      part.blur();
      await settle(ui);
      expect(part.textContent).toBe(shown);
      await type(ui, 'target', '37', 'Escape');
      expect(part.textContent).toBe(shown);
      expect(context.viewDataUpdate).not.toHaveBeenCalled();
      expect(stored(context)).toEqual({ target });
    }
  );

  it('refuses a target that is not strictly positive and keeps the focus there', async () => {
    const context = setup(count);
    const { ui } = await mount(context);
    find(ui, 'dv-chart-number-add-target')?.click();
    await settle(ui);
    const field = await type(ui, 'target', '0', 'Enter');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(field);
    expect(ui.querySelector('[role="alert"]')?.textContent).toBe(
      'Enter a number greater than 0.'
    );
    expect(context.viewDataUpdate).not.toHaveBeenCalled();
    await type(ui, 'target', '10 000', 'Enter');
    expect(stored(context)).toEqual({ target: TEN_THOUSAND });
    expect(find(ui, 'dv-chart-number-target')?.textContent).toBe('10,000');
    expect(ui.querySelector('[role="alert"]')).toBeNull();
  });

  it('hides and shows a part without losing it, and deletes each part on its own', async () => {
    const context = setup({
      ...count,
      numberDisplay: { target: HUNDRED, unit: 'kg', description: 'Stock' },
    });
    const { ui } = await mount(context);
    find(ui, 'dv-chart-number-toggle-target')?.click();
    await settle(ui);
    expect(stored(context)).toEqual({
      target: HUNDRED,
      unit: 'kg',
      description: 'Stock',
      hideTarget: true,
    });
    expect(find(ui, 'dv-chart-number-target')).toBeNull();
    expect(
      find(ui, 'dv-chart-number-toggle-target')?.getAttribute('aria-label')
    ).toBe('Show the target');
    find(ui, 'dv-chart-number-toggle-target')?.click();
    await settle(ui);
    expect(find(ui, 'dv-chart-number-target')?.textContent).toBe(
      String(HUNDRED)
    );
    find(ui, 'dv-chart-number-delete-unit')?.click();
    await settle(ui);
    expect(stored(context)).toEqual({ target: HUNDRED, description: 'Stock' });
    expect(document.activeElement).toBe(find(ui, 'dv-chart-number-add-unit'));
    find(ui, 'dv-chart-number-delete-target')?.click();
    find(ui, 'dv-chart-number-delete-description')?.click();
    await settle(ui);
    expect(context.viewData.value.chart).not.toHaveProperty('numberDisplay');
  });

  it('shows a reader the presentation with no gesture and no hidden part', async () => {
    const context = setup(
      {
        ...count,
        numberDisplay: {
          target: HUNDRED,
          unit: 'kg',
          hideUnit: true,
          description: 'Stock',
        },
      },
      { readonly: true }
    );
    const { ui } = await mount(context);
    expect(find(ui, 'dv-chart-number-tools')).toBeNull();
    expect(ui.querySelector('[contenteditable]')).toBeNull();
    expect(find(ui, 'dv-chart-number-unit')).toBeNull();
    expect(find(ui, 'dv-chart-number-target')?.textContent).toBe(
      String(HUNDRED)
    );
    expect(find(ui, 'dv-chart-number-description')?.textContent).toBe('Stock');
  });

  it('waits in the footprint of the number it waits for', async () => {
    const context = setup({
      ...count,
      numberDisplay: { description: 'Stock' },
    });
    const { ui } = await mount(context);
    const block = find(ui, 'dv-chart-number');
    expect(block?.hasAttribute('data-described')).toBe(true);
    expect(block?.hasAttribute('data-editable')).toBe(true);
    context.status.value = 'loading';
    await settle(ui);
    const wait = ui.querySelector<HTMLElement>('.dv-chart-loading');
    expect(wait?.dataset.type).toBe('number');
    expect(wait?.hasAttribute('data-described')).toBe(true);
    expect(wait?.hasAttribute('data-editable')).toBe(true);
  });
});
