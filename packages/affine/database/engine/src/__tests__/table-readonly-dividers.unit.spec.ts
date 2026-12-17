/**
 * GUARD — what tells a read-only table from an editable one is its column
 * separators, and only them (PO rule of 2026-12-17: without them a table
 * reads more easily). A table whose view is read-only keeps every separator
 * at its 1px, painted transparent through `--dv-column-divider`
 * (`view-presets/table/styles.ts`); geometry, row rules, focus, headers and
 * density stay the editable table's.
 *
 * What it would have caught:
 * - a read-only table still drawing its column separators;
 * - an editable table losing them because one of its columns is computed
 *   (a formula, a rollup: `column.readonly$`, not the view's);
 * - separators removed instead of hidden, which shifts every column by 1px
 *   between a reader and an editor of the same base;
 * - a store turning writeable again (rights granted) leaving them hidden.
 */
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { coreEffects } from '../core/effect.js';
import type { PropertyMetaConfig } from '../core/property/property-config.js';
import type { ViewManager } from '../core/view-manager/view-manager.js';
import { propertyPresetsEffects } from '../property-presets/effect.js';
import { propertyPresets } from '../property-presets/index.js';
import { viewPresets } from '../view-presets/index.js';
import { pcEffects } from '../view-presets/table/pc/effect.js';
import { TableViewUILogic } from '../view-presets/table/pc/table-view-ui-logic.js';
import { cellDivider } from '../view-presets/table/styles.js';
import { TableSingleView } from '../view-presets/table/table-view-manager.js';

beforeAll(() => {
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('affine-database-text-cell')) {
    propertyPresetsEffects();
  }
  if (!customElements.get('dv-table-view-ui')) pcEffects();
});

afterEach(() => {
  document.body.innerHTML = '';
});

const text =
  propertyPresets.textPropertyConfig as unknown as PropertyMetaConfig;

/** Two rows, two text properties; `computed` makes `notes` read-only alone. */
function source(
  readonly$: ReturnType<typeof signal<boolean>>,
  computed = false
) {
  const properties = signal(['title', 'notes']);
  const viewData = {
    id: 'view-1',
    name: 'View',
    mode: 'table',
    columns: properties.value.map(id => ({ id, hide: false })),
    filter: { type: 'group', op: 'and', conditions: [] },
  };
  const services = new Map<unknown, unknown>();
  const dataSource = {
    rows$: signal(['r1', 'r2']),
    properties$: properties,
    readonly$,
    featureFlags$: signal({
      enable_number_formatting: false,
      enable_table_virtual_scroll: false,
    }),
    propertyMetas$: signal([text]),
    provider: { getAll: () => new Map() },
    viewDataGet: () => viewData,
    viewDataUpdate: vi.fn(),
    cellValueGet: () => undefined,
    cellValueChange: vi.fn(),
    propertyTypeGet: () => 'text',
    propertyTypeCanSet: () => true,
    propertyNameGet: (id: string) => id,
    propertyDataGet: () => ({}),
    propertyReadonlyGet: (id: string) => computed && id === 'notes',
    propertyMetaGet: () => text,
    propertyCanDelete: () => true,
    propertyCanDuplicate: () => true,
    serviceGet: () => null,
    serviceGetOrCreate: (key: unknown, create: () => unknown) => {
      if (!services.has(key)) services.set(key, create());
      return services.get(key);
    },
    viewMetaGet: () => viewPresets.tableViewMeta,
    cellStatus: () => 'ready',
  };
  const manager = {
    dataSource,
    readonly$,
    viewMetas: [viewPresets.tableViewMeta],
  } as unknown as ViewManager;
  const selection$ = signal<unknown>(undefined);
  const root = {
    config: {
      headerWidget: undefined,
      virtualPadding$: signal(0),
      eventTrace: vi.fn(),
      handleEvent: () => ({ dispose: () => {} }),
      bindHotkey: () => ({ dispose: () => {} }),
    },
    selection$,
    setSelection: (selection: unknown) => {
      selection$.value = selection;
    },
    openDetailPanel: vi.fn(),
  };
  return { manager, root };
}

/** Lit updates nest (table, group, header, rows): a few passes reach them. */
const SETTLE_PASSES = 5;

const updatesPending = () =>
  Promise.all(
    [...document.body.querySelectorAll('*')]
      .map(
        el =>
          (el as Partial<{ updateComplete: Promise<boolean> }>).updateComplete
      )
      .filter(Boolean)
  );

const settle = () =>
  Array.from({ length: SETTLE_PASSES }).reduce<Promise<unknown>>(
    async pending => {
      await pending;
      return updatesPending();
    },
    Promise.resolve()
  );

async function mountTable(readonly: boolean, computed = false) {
  const readonly$ = signal(readonly);
  const { manager, root } = source(readonly$, computed);
  const view = new TableSingleView(manager, 'view-1');
  const ui = document.createElement('dv-table-view-ui');
  ui.logic = new TableViewUILogic(root as never, view);
  document.body.append(ui);
  await settle();
  return { ui, readonly$ };
}

const dividerColor = (ui: HTMLElement) =>
  ui.style.getPropertyValue('--dv-column-divider');
const dividers = (ui: HTMLElement) =>
  ui.querySelectorAll(`.${cellDivider}`).length;

describe('the column separators of a table', () => {
  it('are hidden, never removed, when the view is read-only', async () => {
    const editable = await mountTable(false);
    const drawn = dividers(editable.ui);
    expect(drawn).toBeGreaterThan(0);
    document.body.innerHTML = '';

    const { ui } = await mountTable(true);
    expect(dividerColor(ui)).toBe('transparent');
    expect(dividers(ui)).toBe(drawn);
  });

  it('stay drawn in an editable table, computed columns included', async () => {
    expect(dividerColor((await mountTable(false)).ui)).toBe('');
    expect(dividerColor((await mountTable(false, true)).ui)).toBe('');
  });

  it('follow the right as it changes', async () => {
    const { ui, readonly$ } = await mountTable(true);
    readonly$.value = false;
    await settle();
    expect(dividerColor(ui)).toBe('');
    readonly$.value = true;
    await settle();
    expect(dividerColor(ui)).toBe('transparent');
  });
});
