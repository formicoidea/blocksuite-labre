import {
  effects as colorPickerEffects,
  FrameworkPaletteExtension,
} from '@labre/affine-components/color-picker';
import {
  effects as menuEffects,
  Menu,
  type MenuSubMenu,
} from '@labre/affine-components/context-menu';
import { Container } from '@labre/global/di';
import { type BlockStdScope, stdContext } from '@labre/std';
import { ContextProvider } from '@lit/context';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';

import { typeSettingsConfig } from '../core/common/property-menu.js';
import { selectOptionColors } from '../core/component/tags/colors.js';
import { softenedChipColor } from '../core/component/tags/softened-colors.js';
import { coreEffects } from '../core/effect.js';
import type { SelectTag } from '../core/logical/type-presets.js';
import type { Property } from '../core/view-manager/property.js';
import { selectPropertyConfig } from '../property-presets/select/cell-renderer.js';
import { DatabaseHeaderColumn } from '../view-presets/table/pc/header/database-header-column.js';

beforeAll(() => {
  if (!customElements.get('affine-menu')) menuEffects();
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('edgeless-color-panel')) colorPickerEffects();
  if (!customElements.get('affine-database-header-column'))
    customElements.define(
      'affine-database-header-column',
      DatabaseHeaderColumn
    );
});
afterEach(() => {
  for (const panel of [...document.querySelectorAll('affine-menu')].reverse())
    panel.menu.close();
  document.body.replaceChildren();
});

const plain: SelectTag = { id: 'a', color: 'blue', value: 'Other' };
const sent: SelectTag = {
  id: 'b',
  color: 'green',
  value: 'Sent',
  group: 'done',
};

// No row, cell, picker or selection. The column alone owns these options.
function setup(options: SelectTag[]) {
  const data = signal({ options, extra: true });
  const stored = signal<{ sourceId?: string; databaseId?: string }>({});
  const properties = signal<Property[]>([]);
  const property = {
    id: 'column',
    name$: signal('Status'),
    nameSet: vi.fn(),
    isFirst$: signal(true),
    isLast$: signal(true),
    wrap$: signal(false),
    typeCanSet: true,
    meta$: signal(selectPropertyConfig),
    type$: signal('select'),
    data$: data,
    readonly$: signal(false),
    view: {
      id: 'view',
      manager: {
        views$: signal(['view']),
        currentViewId$: signal('view'),
        viewDataGet: () => stored.value,
        dataSource: { sourceMissing$: signal(false) },
      },
      featureFlags$: signal({}),
      propertyMetas$: signal([selectPropertyConfig]),
      shownAsFallback$: signal(false),
      propertiesRaw$: properties,
      readonly$: signal(false),
      propertiesLocked$: signal(false),
      frozenProperties$: signal(undefined),
    },
    dataUpdate: vi.fn((update: Parameters<Property['dataUpdate']>[0]) => {
      data.value = { ...data.value, ...update(data.value) };
    }),
  };
  const target = property as unknown as Property;
  properties.value = [target];
  return { property, data, target, stored };
}

function column(options = [plain, sent]) {
  const { property, data, target } = setup(options);
  const root = new Menu({ items: [typeSettingsConfig(target)] });
  document.body.append(root.menuElement);
  return { property, data, root };
}

async function open(parent: Menu) {
  const row = await vi.waitUntil(() =>
    parent.menuElement.querySelector<MenuSubMenu>('affine-menu-sub-menu')
  );
  const child = new Menu({ ...row.data.options });
  document.body.append(child.menuElement);
  return child;
}

it('opens the single-select list even on an empty column', async () => {
  const { root } = column([]);
  const list = await open(root);
  const entries = root.menuElement.querySelectorAll('affine-menu-sub-menu');
  expect(entries).toHaveLength(1);
  expect(root.menuElement.textContent).toContain('Show tag list');
  await vi.waitFor(() =>
    expect(list.menuElement.textContent).toContain('No tags yet')
  );
  expect(list.menuElement.querySelector('affine-menu-sub-menu')).toBeNull();
});

async function editor() {
  const state = column();
  const list = await open(state.root);
  const panel = await open(list);
  const input = await vi.waitUntil(() =>
    panel.menuElement.querySelector<HTMLInputElement>('input.affine-menu-input')
  );
  input.focus();
  const rename = (name: string) => {
    input.value = name;
    input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  };
  const pick = (group: string) =>
    panel.menuElement
      .querySelector<HTMLElement>('[data-testid="option-group-' + group + '"]')!
      .click();
  const recolor = () =>
    panel.menuElement
      .querySelector('edgeless-color-panel')!
      .dispatchEvent(new CustomEvent('select', { detail: { value: 'red' } }));
  return { ...state, list, input, rename, pick, recolor };
}

it('lists unused options by section and edits by id after a concurrent reorder', async () => {
  const { data, list, input, rename, pick } = await editor();
  expect(
    [...list.menuElement.querySelectorAll('[data-testid="tag-selected"]')].map(
      e => e.textContent?.trim()
    )
  ).toEqual(['Sent', 'Other']);
  expect(input.value).toBe('Sent');
  rename('Reviewed');
  const added = { ...plain, id: 'c' };
  const latest = { ...sent, color: 'purple', custom: 42 };
  data.value = { ...data.value, options: [added, latest, plain] };
  input.blur();
  pick('doing');
  expect(data.value).toStrictEqual({
    extra: true,
    options: [added, { ...latest, value: 'Reviewed', group: 'doing' }, plain],
  });
});

it('removes just the group', async () => {
  const { data, pick } = await editor();
  pick('none');
  expect(data.value.options).toStrictEqual([
    plain,
    { id: 'b', value: 'Sent', color: 'green' },
  ]);
});

it('cancels the draft with Escape and changes only the colour', async () => {
  const { data, input, rename, recolor } = await editor();
  rename('Draft');
  input.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
  );
  recolor();
  expect(data.value.options).toStrictEqual([plain, { ...sent, color: 'red' }]);
});

it.each([
  'schema',
  'view',
  'column',
  'type',
  'deleted option',
  'deleted column',
  'deleted view',
  'workspace',
  'limited edits',
  'concurrent edit',
])('refuses stale writes after a change to %s', async reason => {
  const { data, property, input, rename, pick, recolor } = await editor();
  rename('Draft');
  switch (reason) {
    case 'schema':
      property.view.propertiesLocked$.value = true;
      break;
    case 'view':
      property.view.readonly$.value = true;
      break;
    case 'column':
      property.readonly$.value = true;
      break;
    case 'type':
      property.type$.value = 'multi-select';
      break;
    case 'deleted option':
      data.value = { ...data.value, options: [plain] };
      break;
    case 'deleted column':
      property.view.propertiesRaw$.value = [];
      break;
    case 'deleted view':
      property.view.manager.views$.value = [];
      break;
    case 'workspace':
      Object.assign(property, { workspace: true });
      break;
    case 'limited edits':
      Object.assign(property, { optionEdits: 'create-rename' });
      break;
    case 'concurrent edit':
      data.value = {
        ...data.value,
        options: [
          plain,
          { ...sent, value: 'Peer', color: 'pink', group: 'todo' },
        ],
      };
      break;
  }
  input.blur();
  pick('doing');
  recolor();
  expect(property.dataUpdate).not.toHaveBeenCalled();
});

// Exercise the header and both real submenus, including the popup's context
// bridge when its modal is mounted outside the editor.
async function fromHeader(color: string, std?: BlockStdScope) {
  const { property, data, target, stored } = setup([{ ...sent, color }]);
  stored.value = { sourceId: 'projects' };
  const currentDatabaseId$ = signal('host:plan');
  Object.assign(property.view.manager.dataSource, { currentDatabaseId$ });
  const host = document.createElement('div');
  if (std)
    new ContextProvider(host, { context: stdContext, initialValue: std });
  const header = new DatabaseHeaderColumn();
  header.column = target as DatabaseHeaderColumn['column'];
  header.tableViewLogic = {
    view: target.view,
  } as DatabaseHeaderColumn['tableViewLogic'];
  host.append(header);
  document.body.append(host);
  await header.updateComplete;
  header.querySelector<HTMLElement>('.affine-database-column-content')!.click();
  const entry = await vi.waitUntil(() =>
    document.querySelector<HTMLElement>('[data-testid="dv-select-show-list"]')
  );
  entry.click();
  const tag = await vi.waitUntil(() =>
    document.querySelector<HTMLElement>('[data-testid="tag-selected"]')
  );
  tag.click();
  const input = await vi.waitUntil(() =>
    document.querySelector<HTMLInputElement>(
      'affine-menu input.affine-menu-input:not([data-testid])'
    )
  );
  return { property, data, input, stored, currentDatabaseId$ };
}

it('opens the registered palette on the current swatch from the column header', async () => {
  const container = new Container();
  FrameworkPaletteExtension({
    framework: 'wardley',
    labelWording: ['com.labre.framework.wardley', 'Wardley map'],
    palettes: [{ key: 'blue', value: '#123456' }],
  }).setup(container);
  const std = {
    provider: container.provider(),
    getOptional: () => undefined,
  } as unknown as BlockStdScope;
  const color = softenedChipColor('#123456')!;
  await fromHeader(color, std);
  const carousel = document.querySelector('dv-color-carousel')!;
  expect(carousel).not.toBeNull();
  expect(carousel.groups[carousel.pageIndex]?.key).toBe('wardley');
  const panel = carousel.shadowRoot!.querySelector('edgeless-color-panel')!;
  await panel.updateComplete;
  expect(panel.value).toBe(color);
  expect(panel.shadowRoot!.querySelector('edgeless-color-button')!.active).toBe(
    true
  );
});

it('keeps the base grid without an editor context', async () => {
  const color = selectOptionColors[0]!.color;
  await fromHeader(color);
  expect(document.querySelector('dv-color-carousel')).toBeNull();
  const panel = document.querySelector('edgeless-color-panel')!;
  expect(panel.value).toBe(color);
  expect(panel.palettes).toHaveLength(selectOptionColors.length);
});

async function draftFromHeader() {
  const state = await fromHeader(sent.color);
  const { input } = state;
  input.focus();
  input.value = 'Draft';
  input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  return state;
}

it('dismisses the list and draft when a hosted source is lost with its schema still present', async () => {
  const { property, data, input } = await draftFromHeader();
  data.value = { ...data.value, options: [plain, sent] };
  await vi.waitFor(() =>
    expect(
      document.querySelectorAll('[data-testid="tag-selected"]')
    ).toHaveLength(2)
  );
  expect(input.isConnected).toBe(true);
  expect(input.value).toBe('Draft');
  property.view.manager.dataSource.sourceMissing$.value = true;
  await vi.waitFor(() =>
    expect(document.querySelectorAll('affine-menu')).toHaveLength(1)
  );
  expect(input.isConnected).toBe(false);
  expect(
    document.querySelector('[data-testid="dv-select-show-list"]')
  ).toBeNull();
  expect(data.value.options).toStrictEqual([plain, sent]);
  expect(property.dataUpdate).not.toHaveBeenCalled();
});

// reconnectDatabaseView moves a single-view block by changing only its
// externalSourceId. The view still has no stored databaseId.
it.each([false, true])(
  'drops the draft on a change of home database (immediate blur: %s)',
  async blur => {
    const { currentDatabaseId$, stored, property, input, data } =
      await draftFromHeader();
    currentDatabaseId$.value = 'host:people';
    if (blur) input.blur();
    expect(property.dataUpdate).not.toHaveBeenCalled();
    await vi.waitFor(() =>
      expect(document.querySelectorAll('affine-menu')).toHaveLength(1)
    );
    expect(input.isConnected).toBe(false);
    expect(document.querySelector('[data-testid="tag-selected"]')).toBeNull();
    expect(stored.value).toStrictEqual({ sourceId: 'projects' });
    expect(data.value.options).toStrictEqual([sent]);
    expect(property.dataUpdate).not.toHaveBeenCalled();
  }
);

// changeViewSource retains the view id and can preserve every property and
// option id. Even a matching name must not let a draft cross that boundary.
it.each([{ sourceId: 'risks' }, { sourceId: 'projects', databaseId: 'other' }])(
  'drops the open panels when the same view switches to %o',
  async destination => {
    const { stored, property, input, data } = await draftFromHeader();
    stored.value = destination;
    data.value = { ...data.value, options: [{ ...sent }] };
    // Blur can run before the menus get their next render.
    if ('databaseId' in destination) input.blur();
    expect(property.dataUpdate).not.toHaveBeenCalled();
    await vi.waitFor(() =>
      expect(document.querySelectorAll('affine-menu')).toHaveLength(1)
    );
    expect(input.isConnected).toBe(false);
    expect(document.querySelector('[data-testid="tag-selected"]')).toBeNull();
    expect(data.value.options).toStrictEqual([sent]);
    expect(property.dataUpdate).not.toHaveBeenCalled();
  }
);

it('closes only the deleted option editor and keeps the remaining list usable', async () => {
  const { property, data, input } = await draftFromHeader();
  data.value = { ...data.value, options: [plain] };
  await vi.waitFor(() => expect(input.isConnected).toBe(false));
  expect(document.querySelectorAll('affine-menu')).toHaveLength(2);
  expect(property.dataUpdate).not.toHaveBeenCalled();
  const remaining = document.querySelector<HTMLElement>(
    '[data-testid="tag-selected"]'
  )!;
  expect(remaining.textContent?.trim()).toBe(plain.value);
  remaining.click();
  await vi.waitFor(() =>
    expect(
      document.querySelector<HTMLInputElement>(
        'affine-menu input.affine-menu-input:not([data-testid])'
      )?.value
    ).toBe(plain.value)
  );
});
