import { FilterConditionView } from '../widget-presets/quick-setting-bar/filter/condition-view.js';
import { firstFilterByRef } from '../core/filter/utils.js';
import {
  effects as menuEffects,
  popMenu,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { TranslationProvider } from '@labre/affine-shared/services';
import { type BlockStdScope, stdContext } from '@labre/std';
import { ContextProvider } from '@lit/context';
import { render } from 'lit';
import type {
  PersonalCriteria,
  ViewCriteria,
} from '../core/data-source/base.js';
import { renderUniLit } from '../core/utils/uni-component/index.js';
import type { DataViewWidgetProps } from '../core/widget/types.js';
import { widgetQuickSettingBar } from '../widget-presets/quick-setting-bar/index.js';
import { sortTraitKey } from '../core/sort/manager.js';
import { createSortUtils } from '../core/sort/utils.js';
import { SortRootView } from '../widget-presets/quick-setting-bar/sort/root-panel.js';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import type { DataViewPropertiesSettingView } from '../core/common/properties.js';
import { coreEffects } from '../core/effect.js';
import type { PropertyMetaConfig } from '../core/property/property-config.js';
import type { ViewManager } from '../core/view-manager/view-manager.js';
import { propertyPresetsEffects } from '../property-presets/effect.js';
import { propertyPresets } from '../property-presets/index.js';
import { viewPresets } from '../view-presets/index.js';
import { KanbanSingleView } from '../view-presets/kanban/kanban-view-manager.js';
import { TableSingleView } from '../view-presets/table/table-view-manager.js';
import { TableSelectionController } from '../view-presets/table/pc/controller/selection.js';
import { TableSelectionController as VirtualSelectionController } from '../view-presets/table/pc-virtual/controller/selection.js';
import { MobileTableViewUILogic } from '../view-presets/table/mobile/table-view-ui-logic.js';

/**
 * A view's properties list as a property manager (PO decision of
 * 2026-10-14): the list the view options' "Properties" pops and the
 * database's side panel mounts, for a table and for a kanban, which has no
 * column header to reach a property's menu from.
 *
 * What it would have caught:
 * - a row's click opening nothing, or a menu other than the column header's
 *   (`propertyMenuItems`: rename, type, hide, duplicate, delete);
 * - the eye or the drag bar opening the menu as well as doing their job;
 * - the title offering a delete or a type change the header refuses;
 * - a delete that does not reach the data source (so the other views keep
 *   the property), or a hide that does (it is this view's alone);
 * - "New property" adding without the type picker, adding elsewhere than the
 *   end of the source, or not opening the new property's menu for the
 *   rename;
 * - a read-only view whose rows still open a menu or which still offers
 *   "New property";
 * - the "New property" words not crossing the translation seam.
 */

beforeAll(() => {
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('filter-condition-view')) {
    customElements.define('filter-condition-view', FilterConditionView);
  }
  if (!customElements.get('affine-database-text-cell')) {
    propertyPresetsEffects();
  }
  if (!customElements.get('affine-menu')) menuEffects();
});

afterEach(() => {
  document.body.innerHTML = '';
});

const metas: Record<string, PropertyMetaConfig> = {
  title: propertyPresets.textPropertyConfig as unknown as PropertyMetaConfig,
  text: propertyPresets.textPropertyConfig as unknown as PropertyMetaConfig,
  number: propertyPresets.numberPropertyConfig as unknown as PropertyMetaConfig,
};

function setup(options: {
  mode: 'table' | 'kanban';
  readonly?: boolean;
  hosted?: boolean;
}) {
  const properties = signal(['title', 'note']);
  const types: Record<string, string> = { title: 'title', note: 'text' };
  const names: Record<string, string> = { title: 'Name', note: 'Note' };
  const viewData = signal<Record<string, unknown>>({
    id: 'view-1',
    name: 'View',
    mode: options.mode,
    columns: properties.value.map(id => ({ id, hide: false })),
    filter: { type: 'group', op: 'and', conditions: [] },
    ...(options.mode === 'kanban'
      ? { groupBy: undefined, header: { titleColumn: 'title' } }
      : {}),
  });
  const viewDataUpdate = vi.fn(
    (
      _id: string,
      updater: (data: Record<string, unknown>) => Record<string, unknown>
    ) => {
      viewData.value = { ...viewData.value, ...updater(viewData.value) };
    }
  );
  const propertyAdd = vi.fn(
    (_position: unknown, ops?: { type?: string; name?: string }) => {
      const id = `p${properties.value.length + 1}`;
      types[id] = ops?.type ?? 'text';
      names[id] = ops?.name ?? 'Property';
      properties.value = [...properties.value, id];
      return id;
    }
  );
  const propertyDelete = vi.fn((id: string) => {
    properties.value = properties.value.filter(p => p !== id);
  });
  const readonly$ = signal(options.readonly ?? false);
  const services = new Map<unknown, unknown>();
  const personal = signal<PersonalCriteria>({});
  const allowed = signal(true);
  const fields = signal(
    new Map([
      [
        'workspace:1',
        {
          id: 'workspace:1',
          name: 'Note',
          type: 'text',
          data: {},
          read: () => undefined,
        },
      ],
    ])
  );
  if (options.hosted) {
    types['workspace:1'] = 'text';
    names['workspace:1'] = 'Note';
  }
  const dataSource = {
    ...(options.hosted
      ? {
          workspaceProperties: () => [...fields.value.values()],
          workspacePropertyMap$: fields,
          viewPreferences: () => ({
            read: () => personal.value,
            write: (next: PersonalCriteria) => {
              personal.value = next;
            },
            canShare: (_change: ViewCriteria) => allowed.value,
            shareReason: () => 'Unavailable',
          }),
        }
      : {}),
    rows$: signal([]),
    properties$: properties,
    readonly$,
    featureFlags$: signal({
      enable_number_formatting: false,
      enable_table_virtual_scroll: false,
    }),
    propertyMetas$: signal([metas.text, metas.number]),
    provider: { getAll: () => new Map() },
    viewDataGet: () => viewData.value,
    viewDataUpdate,
    cellValueGet: () => undefined,
    propertyTypeGet: (id: string) => types[id],
    propertyTypeCanSet: (id: string) => types[id] !== 'title',
    propertyTypeSet: vi.fn(),
    propertyNameGet: (id: string) => names[id],
    propertyNameSet: vi.fn(),
    propertyDataGet: () => ({}),
    propertyReadonlyGet: () => false,
    propertyMetaGet: (type: string) => metas[type],
    propertyAdd,
    propertyDelete,
    propertyCanDelete: (id: string) => types[id] !== 'title',
    propertyDuplicate: vi.fn(),
    propertyCanDuplicate: (id: string) => types[id] !== 'title',
    serviceGet: () => null,
    viewMetaGet: (type: string) =>
      type === 'kanban'
        ? viewPresets.kanbanViewMeta
        : viewPresets.tableViewMeta,
    serviceGetOrCreate: (key: unknown, create: () => unknown) => {
      if (!services.has(key)) services.set(key, create());
      return services.get(key);
    },
  };
  const manager = {
    dataSource,
    readonly$,
    currentViewId$: signal('view-1'),
  } as unknown as ViewManager;
  const view =
    options.mode === 'table'
      ? new TableSingleView(manager, 'view-1')
      : new KanbanSingleView(manager, 'view-1');
  return {
    view,
    viewData,
    viewDataUpdate,
    propertyAdd,
    propertyDelete,
    fields,
    allowed,
    personal,
  };
}

async function mount(
  view: TableSingleView | KanbanSingleView,
  wording?: DataViewPropertiesSettingView['wording']
) {
  const list = document.createElement('data-view-properties-setting');
  list.view = view;
  if (wording) list.wording = wording;
  document.body.append(list);
  await settle();
  return list;
}

async function settle() {
  for (let pass = 0; pass < 4; pass++) {
    await Promise.all(
      [...document.body.querySelectorAll('*')]
        .map(
          el =>
            (el as Partial<{ updateComplete: Promise<boolean> }>).updateComplete
        )
        .filter(Boolean)
    );
    // A new property's menu opens on the frame after it is drawn.
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
}

const rowOf = (list: HTMLElement, id: string) =>
  list.querySelector<HTMLElement>(
    `[data-testid="data-view-property-item"][data-property-id="${id}"]`
  )!;

const newRowOf = (list: HTMLElement) =>
  list.querySelector<HTMLElement>('[data-testid="data-view-properties-new"]');

/** The words of the menus open right now, the last one last. */
const openMenus = () =>
  [...document.body.querySelectorAll('affine-menu')].map(
    menu => menu.textContent?.replace(/\s+/g, ' ').trim() ?? ''
  );

const menuButton = (name: string) =>
  [...document.body.querySelectorAll<HTMLElement>('affine-menu-button')].find(
    button => button.textContent?.includes(name)
  );

it('passes the requested group before positioning a new row on desktop, virtual and mobile tables', () => {
  const { view } = setup({ mode: 'table' });
  if (!(view instanceof TableSingleView)) throw Error('table');
  const create = vi.spyOn(view, 'rowAdd').mockReturnValue('');
  const move = vi.spyOn(view.groupTrait, 'moveCardTo');
  for (const Controller of [
    TableSelectionController,
    VirtualSelectionController,
  ]) {
    const controller = Object.create(Controller.prototype, {
      logic: { value: { view } },
    }) as TableSelectionController | VirtualSelectionController;
    controller.insertRowAfter('A', 'row');
    expect(create).toHaveBeenLastCalledWith({ before: false, id: 'row' }, 'A');
    controller.insertRowBefore('A', 'row');
    expect(create).toHaveBeenLastCalledWith({ before: true, id: 'row' }, 'A');
  }
  new MobileTableViewUILogic({} as never, view).addRow('end', 'A');
  expect(create).toHaveBeenLastCalledWith('end', 'A');
  expect(move).not.toHaveBeenCalled();
});

it('refreshes an open sort replacement menu and rejects a stale click after revocation', async () => {
  const { view, fields } = setup({ mode: 'table', hosted: true });
  const sort = view.traitGet(sortTraitKey)!;
  sort.setSortList([{ ref: { type: 'ref', name: 'note' }, desc: false }]);
  // Isolate this element from suites that stub the sort root.
  if (!customElements.get('test-sort-root'))
    customElements.define('test-sort-root', class extends SortRootView {});
  const root = document.createElement('test-sort-root') as SortRootView;
  root.sortUtils = createSortUtils(sort, vi.fn());
  const change = vi.spyOn(root.sortUtils, 'change');
  document.body.append(root);
  await settle();
  root.querySelector<HTMLElement>('data-view-component-button')!.click();
  await settle();
  expect(menuButton('Workspace')).toBeDefined();
  const old = fields.value;
  fields.value = new Map();
  await settle();
  expect(menuButton('Workspace')).toBeUndefined();
  fields.value = old;
  await settle();
  const stale = menuButton('Workspace')!;
  fields.value = new Map();
  stale.click();
  await settle();
  expect(change).not.toHaveBeenCalled();
  expect(sort.sortList$.value[0]?.ref.name).toBe('note');
});

it('drops hidden text when changing Contains to Is empty before sharing', async () => {
  const { view, personal, viewData } = setup({ mode: 'table', hosted: true });
  const read = vi.spyOn(view.manager.dataSource, 'cellValueGet');
  const filter = firstFilterByRef(view.vars$.value, {
    type: 'ref',
    name: 'note',
  });
  expect(filter.args).toEqual([]);
  expect(read).not.toHaveBeenCalled();
  view.filterTrait.filterSet({
    type: 'group',
    op: 'and',
    conditions: [
      {
        ...filter,
        function: 'contains',
        args: [{ type: 'literal', value: 'private text' }],
      },
    ],
  });
  expect(read).not.toHaveBeenCalled();
  const chip = document.createElement('filter-condition-view');
  chip.index = 0;
  chip.vars = view.vars$;
  chip.value = signal(view.filterTrait.filter$.value.conditions);
  chip.onChange = conditions =>
    view.filterTrait.filterSet({ type: 'group', op: 'and', conditions });
  document.body.append(chip);
  await settle();
  const anchor = popupTargetFromElement(chip);
  popMenu(anchor, { options: { items: chip.getFunctionItems(anchor) } });
  await settle();
  menuButton('Is empty')!.click();
  await settle();
  expect(JSON.stringify(personal.value)).not.toContain('private text');
  view.criteria!.save();
  expect(viewData.value.filter).toMatchObject({
    conditions: [{ function: 'isEmpty', args: [] }],
  });
  expect(JSON.stringify(viewData.value)).not.toContain('private text');
});

describe.each(['table', 'kanban'] as const)('the %s properties list', mode => {
  it('distinguishes workspace names and shows without copying, even after reopening', async () => {
    const { view, propertyAdd, fields } = setup({ mode, hosted: true });
    const list = await mount(view);
    const eye = rowOf(list, 'workspace:1').querySelector<HTMLElement>(
      '[data-testid="data-view-property-visibility"]'
    )!;
    expect(eye.tabIndex).toBe(0);
    expect(eye.getAttribute('aria-disabled')).toBe('false');
    expect(eye.getAttribute('aria-pressed')).toBe('false');
    expect(eye.getAttribute('aria-label')).toContain('Workspace');
    expect(rowOf(list, 'note').textContent).not.toContain('Workspace');
    newRowOf(list)!.click();
    await settle();
    expect(openMenus()[0]).toContain('Workspace properties');
    expect(openMenus()[0]).toContain(metas.number!.config.name);
    menuButton('Note')!.click();
    await settle();
    expect(view.propertyIds$.value).toContain('workspace:1');
    expect(propertyAdd).not.toHaveBeenCalled();
    newRowOf(list)!.click();
    await settle();
    expect(menuButton('Note')).toBeUndefined();
    fields.value = new Map();
    await settle();
    expect(rowOf(list, 'workspace:1')).toBeNull();
  });

  it('reveals one save action in a closed bar, including after clearing the final shared key', async () => {
    const { view, allowed, viewDataUpdate } = setup({ mode, hosted: true });
    const props = {
      dataViewLogic: { view, eventTrace: vi.fn() },
    } as unknown as DataViewWidgetProps;
    const parent = document.createElement('div');
    parent.style.width = '280px';
    document.body.append(parent);
    const toolbar = document.createElement('button');
    toolbar.dataset.testid = 'dv-tools-filter';
    new ContextProvider(parent, {
      context: stdContext,
      initialValue: {
        getOptional: (key: unknown) =>
          key === TranslationProvider
            ? {
                t: (key: string) =>
                  key === 'com.labre.data-view.criteria.reset'
                    ? 'Rétablir les réglages partagés'
                    : undefined,
                language: 'fr',
              }
            : null,
      } as unknown as BlockStdScope,
    });
    render(renderUniLit(widgetQuickSettingBar, props), parent);
    parent.append(toolbar);
    const sort = view.traitGet(sortTraitKey)!;
    sort.setSortList([{ ref: { type: 'ref', name: 'note' }, desc: true }]);
    await settle();
    const save = () =>
      document.querySelector<HTMLButtonElement>(
        '.labre-save-view-for-everyone'
      );
    expect(save()?.tabIndex).toBe(0);
    expect(save()?.textContent).toContain('Save for everyone');
    expect(viewDataUpdate).not.toHaveBeenCalled();
    const leaked = vi.fn();
    parent.addEventListener('keydown', leaked);
    save()!.focus();
    for (const key of ['Enter', ' ']) {
      save()!.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true })
      );
    }
    expect(leaked).not.toHaveBeenCalled();
    expect(viewDataUpdate).not.toHaveBeenCalled();
    save()!.click();
    await settle();
    expect(save()).toBeNull();
    expect(document.activeElement).toBe(toolbar);
    expect(viewDataUpdate).toHaveBeenCalledTimes(1);
    sort.setSortList([]);
    await settle();
    expect(save()).not.toBeNull();
    allowed.value = false;
    await settle();
    expect(save()).toBeNull();
    expect(document.querySelector('[role="status"]')?.textContent).toContain(
      'Unavailable'
    );
    const reset = document.querySelector<HTMLButtonElement>(
      'button[aria-label="Rétablir les réglages partagés"]'
    )!;
    reset.focus();
    reset.click();
    await settle();
    expect(sort.sortList$.value).toHaveLength(1);
    expect(document.querySelector('.dv-criteria-actions')).toBeNull();
    expect(viewDataUpdate).toHaveBeenCalledTimes(1);
  });

  it("opens the property's header menu on a row click", async () => {
    const { view } = setup({ mode });
    const list = await mount(view);

    rowOf(list, 'note').click();
    await settle();

    const menus = openMenus();
    expect(menus).toHaveLength(1);
    for (const entry of ['Type', 'Hide In View', 'Duplicate', 'Delete']) {
      expect(menus[0]).toContain(entry);
    }
    expect(
      document.body.querySelector<HTMLInputElement>('affine-menu-input input')
        ?.value
    ).toBe('Note');
  });

  it('keeps the title to what the header allows', async () => {
    const { view } = setup({ mode });
    const list = await mount(view);

    rowOf(list, 'title').click();
    await settle();

    const [menu] = openMenus();
    expect(menu).toBeDefined();
    expect(menu).not.toContain('Delete');
    expect(menu).not.toContain('Duplicate');
    expect(menu).not.toContain('Hide In View');
    expect(menu).not.toContain('Type');
  });

  it('deletes through the source, hides through the view', async () => {
    const { view, viewDataUpdate, propertyDelete } = setup({ mode });
    const list = await mount(view);

    list
      .querySelector<HTMLElement>(
        `[data-property-id="note"] [data-testid="data-view-property-visibility"]`
      )!
      .click();
    await settle();
    expect(openMenus()).toHaveLength(0);
    expect(viewDataUpdate).toHaveBeenCalledTimes(1);
    expect(view.propertyGetOrCreate('note').hide$.value).toBe(true);

    list
      .querySelector<HTMLElement>(
        '[data-property-id="note"] .property-item-drag-bar'
      )!
      .click();
    await settle();
    expect(openMenus()).toHaveLength(0);

    rowOf(list, 'note').click();
    await settle();
    menuButton('Delete')!.click();
    await settle();
    expect(propertyDelete).toHaveBeenCalledWith('note');
    expect(rowOf(list, 'note')).toBeNull();
  });

  it('adds a property through the type picker, then opens its menu', async () => {
    const { view, propertyAdd } = setup({ mode });
    const list = await mount(view);

    const newRow = newRowOf(list);
    expect(newRow?.textContent).toContain('New property');
    newRow!.click();
    await settle();

    const [picker] = openMenus();
    expect(picker).toContain('Property type');
    expect(picker).toContain(metas.number!.config.name);
    menuButton(metas.number!.config.name)!.click();
    await settle();

    expect(propertyAdd).toHaveBeenCalledWith('end', {
      type: 'number',
      name: metas.number!.config.name,
    });
    expect(rowOf(list, 'p3')).not.toBeNull();
    // Opening the new property's menu is deferred beyond the list render.
    // Wait for that menu, so it cannot appear during the next read-only test.
    await vi.waitFor(() => {
      expect(openMenus().at(-1)).toContain('Delete');
      expect(
        document.body.querySelector<HTMLInputElement>('affine-menu-input input')
          ?.value
      ).toBe(metas.number!.config.name);
    });
  });

  it('is inert when read-only', async () => {
    const { view, propertyAdd, viewDataUpdate } = setup({
      mode,
      readonly: true,
    });
    const list = await mount(view);

    expect(newRowOf(list)).toBeNull();
    const eye = rowOf(list, 'note').querySelector<HTMLElement>(
      '[data-testid="data-view-property-visibility"]'
    )!;
    expect(eye.tabIndex).toBe(-1);
    expect(eye.getAttribute('aria-disabled')).toBe('true');
    eye.click();
    expect(viewDataUpdate).not.toHaveBeenCalled();
    rowOf(list, 'note').click();
    await settle();
    expect(openMenus()).toHaveLength(0);
    expect(propertyAdd).not.toHaveBeenCalled();
  });
});

describe('the properties list wording', () => {
  it('resolves "New property" through the opener', async () => {
    const { view } = setup({ mode: 'kanban' });
    const list = await mount(view, ([key]) => `<${key}>`);
    expect(newRowOf(list)?.textContent?.trim()).toBe(
      '<com.labre.data-view.properties.new>'
    );
  });
});
