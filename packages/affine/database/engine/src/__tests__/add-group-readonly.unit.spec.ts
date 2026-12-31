/**
 * « New Group » is offered only where the view may be written.
 *
 * What it would have caught: a grouped table opened read-only on a phone kept
 * the button, which opened a field and, once filled, wrote an option on the
 * property (recette of 2026-12-30). The five layouts that draw it, table and
 * kanban, desktop, virtual and phone, had the same hole.
 */
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { coreEffects } from '../core/effect.js';
import type { PropertyMetaConfig } from '../core/property/property-config.js';
import type { ViewManager } from '../core/view-manager/view-manager.js';
import { propertyPresetsEffects } from '../property-presets/effect.js';
import { propertyPresets } from '../property-presets/index.js';
import { viewPresets } from '../view-presets/index.js';
import { KanbanSingleView } from '../view-presets/kanban/kanban-view-manager.js';
import { MobileKanbanViewUILogic } from '../view-presets/kanban/mobile/kanban-view-ui-logic.js';
import { KanbanViewUILogic } from '../view-presets/kanban/pc/kanban-view-ui-logic.js';
import { pcEffects } from '../view-presets/table/pc/effect.js';
import { pcVirtualEffects } from '../view-presets/table/pc-virtual/effect.js';
import { mobileEffects } from '../view-presets/table/mobile/effect.js';
import { MobileTableViewUILogic } from '../view-presets/table/mobile/table-view-ui-logic.js';
import { TableViewUILogic } from '../view-presets/table/pc/table-view-ui-logic.js';
import { VirtualTableViewUILogic } from '../view-presets/table/pc-virtual/table-view-ui-logic.js';
import { TableSingleView } from '../view-presets/table/table-view-manager.js';

beforeAll(() => {
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('affine-database-text-cell')) {
    propertyPresetsEffects();
  }
  if (!customElements.get('mobile-data-view-table-ui')) {
    mobileEffects();
    pcEffects();
    pcVirtualEffects();
  }
});

afterEach(() => {
  document.body.innerHTML = '';
});

const metas: Record<string, PropertyMetaConfig> = {
  title: propertyPresets.textPropertyConfig as unknown as PropertyMetaConfig,
  status: propertyPresets.selectPropertyConfig as unknown as PropertyMetaConfig,
};

/** One row, grouped by a select. */
function source(mode: 'table' | 'kanban') {
  const meta =
    mode === 'table' ? viewPresets.tableViewMeta : viewPresets.kanbanViewMeta;
  const readonly$ = signal(false);
  const properties = ['title', 'status'];
  const viewData = {
    id: 'view-1',
    name: 'View',
    mode,
    columns: properties.map(id => ({ id, hide: false })),
    filter: { type: 'group', op: 'and', conditions: [] },
    groupBy: { type: 'groupBy', columnId: 'status', name: 'select' },
    groupProperties: [],
    header: { titleColumn: 'title' },
  };
  const services = new Map<unknown, unknown>();
  const dataSource = {
    rows$: signal(['r1']),
    properties$: signal(properties),
    readonly$,
    featureFlags$: signal({
      enable_number_formatting: false,
      enable_table_virtual_scroll: false,
    }),
    propertyMetas$: signal(Object.values(metas)),
    provider: { getAll: () => new Map() },
    viewDataGet: () => viewData,
    viewDataUpdate: vi.fn(),
    cellValueGet: () => undefined,
    cellValueChange: vi.fn(),
    propertyTypeGet: (id: string) => id,
    propertyTypeCanSet: () => true,
    propertyNameGet: (id: string) => id,
    propertyDataGet: (id: string) => (id === 'status' ? { options: [] } : {}),
    propertyReadonlyGet: () => false,
    propertyMetaGet: (type: string) => metas[type],
    propertyCanDelete: () => true,
    propertyCanDuplicate: () => true,
    serviceGet: () => null,
    serviceGetOrCreate: (key: unknown, create: () => unknown) => {
      if (!services.has(key)) services.set(key, create());
      return services.get(key);
    },
    viewMetaGet: () => meta,
    cellStatus: () => 'ready',
  };
  const manager = {
    dataSource,
    readonly$,
    viewMetas: [meta],
  } as unknown as ViewManager;
  const root = {
    config: {
      headerWidget: undefined,
      virtualPadding$: signal(0),
      eventTrace: vi.fn(),
      handleEvent: () => ({ dispose: () => {} }),
      bindHotkey: () => ({ dispose: () => {} }),
    },
    selection$: signal<unknown>(undefined),
    setSelection: vi.fn(),
    openDetailPanel: vi.fn(),
  };
  return { manager, root: root as never, readonly$ };
}

function table(Logic: typeof MobileTableViewUILogic | typeof TableViewUILogic) {
  const { manager, root, readonly$ } = source('table');
  const view = new TableSingleView(manager, 'view-1');
  const logic = new Logic(root, view);
  return {
    readonly$,
    logic,
    offer: () => logic.renderAddGroup(view.groupTrait),
  };
}

function virtualTable() {
  const { manager, root, readonly$ } = source('table');
  const view = new TableSingleView(manager, 'view-1');
  const logic = new VirtualTableViewUILogic(root, view);
  return { readonly$, offer: () => logic.renderAddGroup(view.groupTrait) };
}

function kanban(
  Logic: typeof MobileKanbanViewUILogic | typeof KanbanViewUILogic
) {
  const { manager, root, readonly$ } = source('kanban');
  const view = new KanbanSingleView(manager, 'view-1');
  const logic = new Logic(root, view);
  return { readonly$, offer: () => logic.renderAddGroup(view.groupTrait) };
}

describe('« New Group »', () => {
  it.each([
    ['a table', () => table(TableViewUILogic)],
    ['a virtual table', virtualTable],
    ['a table on a phone', () => table(MobileTableViewUILogic)],
    ['a kanban', () => kanban(KanbanViewUILogic)],
    ['a kanban on a phone', () => kanban(MobileKanbanViewUILogic)],
  ])('is not offered in %s that is read-only', (_, setup) => {
    const { offer, readonly$ } = setup();
    expect(offer()).toBeDefined();
    readonly$.value = true;
    expect(offer()).toBeUndefined();
  });

  it('leaves the page, and comes back, with the right to write', async () => {
    const { logic, readonly$ } = table(MobileTableViewUILogic);
    const ui = document.createElement('mobile-data-view-table-ui');
    ui.logic = logic as MobileTableViewUILogic;
    document.body.append(ui);
    const shown = async () => {
      await ui.updateComplete;
      return ui.textContent!.includes('New Group');
    };
    expect(await shown()).toBe(true);
    readonly$.value = true;
    expect(await shown()).toBe(false);
    readonly$.value = false;
    expect(await shown()).toBe(true);
  });
});
