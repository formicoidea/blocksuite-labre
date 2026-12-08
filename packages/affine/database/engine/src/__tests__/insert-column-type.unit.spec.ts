/**
 * Guard for issue #796: "Insert left column" / "Insert right column" of a
 * column's menu added a Multi-select at once, without asking the type,
 * unlike the header "+" since #792 (`popNewPropertyMenu`). The three column
 * headers (pc, pc-virtual, mobile) now open that shared type picker, and
 * the column is added beside its neighbour only once a type is picked.
 *
 * The spec mounts the real phone column header (the pc and pc-virtual
 * headers run the same `insertColumn`) over a real table view, opens its
 * property sheet, clicks the insert entry and reads what was written: it
 * would catch a column written before a type is picked, or added at the
 * end instead of beside its neighbour.
 */
import { effects as menuEffects } from '@labre/affine-components/context-menu';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('@labre/global/env', async importOriginal => ({
  ...(await importOriginal<typeof import('@labre/global/env')>()),
  IS_MOBILE: true,
}));

import { coreEffects } from '../core/effect.js';
import type { PropertyMetaConfig } from '../core/property/property-config.js';
import type { ViewManager } from '../core/view-manager/view-manager.js';
import { propertyPresetsEffects } from '../property-presets/effect.js';
import { propertyPresets } from '../property-presets/index.js';
import { viewPresets } from '../view-presets/index.js';
import { MobileTableColumnHeader } from '../view-presets/table/mobile/column-header.js';
import { TableSingleView } from '../view-presets/table/table-view-manager.js';

beforeAll(() => {
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('affine-database-text-cell')) {
    propertyPresetsEffects();
  }
  if (!customElements.get('mobile-menu')) menuEffects();
  if (!customElements.get('test-insert-column-header')) {
    customElements.define('test-insert-column-header', MobileTableColumnHeader);
  }
});

afterEach(() => {
  document.body.innerHTML = '';
});

const metas: Record<string, PropertyMetaConfig> = {
  title: propertyPresets.textPropertyConfig as unknown as PropertyMetaConfig,
  text: propertyPresets.textPropertyConfig as unknown as PropertyMetaConfig,
  number: propertyPresets.numberPropertyConfig as unknown as PropertyMetaConfig,
};

/** A table of three properties, over a source that records its adds. */
function tableView() {
  const properties = signal(['title', 'note', 'size']);
  const types: Record<string, string> = {
    title: 'title',
    note: 'text',
    size: 'number',
  };
  const viewData = signal<Record<string, unknown>>({
    id: 'view-1',
    name: 'View',
    mode: 'table',
    columns: properties.value.map(id => ({ id, hide: false })),
    filter: { type: 'group', op: 'and', conditions: [] },
    sort: { sortBy: [] },
  });
  const services = new Map<unknown, unknown>();
  const readonly$ = signal(false);
  const propertyAdd = vi.fn();
  const dataSource = {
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
    viewDataUpdate: vi.fn(),
    cellValueGet: () => undefined,
    propertyTypeGet: (id: string) => types[id],
    propertyTypeCanSet: (id: string) => types[id] !== 'title',
    propertyTypeSet: vi.fn(),
    propertyNameGet: (id: string) => id,
    propertyNameSet: vi.fn(),
    propertyDataGet: () => ({}),
    propertyReadonlyGet: () => false,
    propertyMetaGet: (type: string) => metas[type],
    propertyAdd,
    propertyDelete: vi.fn(),
    propertyCanDelete: (id: string) => types[id] !== 'title',
    propertyDuplicate: vi.fn(),
    propertyCanDuplicate: (id: string) => types[id] !== 'title',
    serviceGet: () => null,
    viewMetaGet: () => viewPresets.tableViewMeta,
    serviceGetOrCreate: (key: unknown, create: () => unknown) => {
      if (!services.has(key)) services.set(key, create());
      return services.get(key);
    },
  };
  const manager = {
    dataSource,
    readonly$,
    viewMetas: [viewPresets.tableViewMeta],
  } as unknown as ViewManager;
  return { view: new TableSingleView(manager, 'view-1'), propertyAdd };
}

/** Nested Lit updates: a sheet renders its buttons a pass after it opens. */
const SETTLE_PASSES = 4;

const settleOnce = () =>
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
    async chain => {
      await chain;
      return settleOnce();
    },
    Promise.resolve()
  );

const buttonLabelled = (label: string) =>
  [...document.body.querySelectorAll<HTMLElement>('mobile-menu-button')].find(
    button => button.textContent?.includes(label)
  );

/** The property sheet of the column `note`, open. */
async function openPropertySheet() {
  const { view, propertyAdd } = tableView();
  const header = document.createElement(
    'test-insert-column-header'
  ) as MobileTableColumnHeader;
  header.column = view.propertyGetOrCreate('note');
  header.tableViewManager = view;
  document.body.append(header);
  await settle();
  header.editTitle();
  await settle();
  return { propertyAdd };
}

describe('Insert left / right on a column (#796)', () => {
  it.each([
    ['Insert left column', true],
    ['Insert right column', false],
  ])(
    '%s asks the type, then adds it beside the column',
    async (label, before) => {
      const { propertyAdd } = await openPropertySheet();
      const entry = buttonLabelled(label);
      expect(entry, label).toBeTruthy();
      entry!.click();
      await settle();
      // Nothing written before a type is picked; the type picker is open.
      expect(propertyAdd).not.toHaveBeenCalled();
      const number = buttonLabelled('Number');
      expect(number).toBeTruthy();
      number!.click();
      expect(propertyAdd).toHaveBeenCalledWith(
        { id: 'note', before },
        { type: 'number', name: 'Number' }
      );
    }
  );
});
