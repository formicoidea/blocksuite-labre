/**
 * A type's own settings in the property menu (`PropertyConfig.menu`, ADR
 * 0062): one generic hook, so the relation and rollup settings (and any
 * type after them) join every property menu without a per-type branch in
 * shared code. The context menu is recorded, not rendered.
 *
 * What it would have caught:
 * - the hook's entries missing from the shared menu list, or placed
 *   anywhere but right after "Type" and the date mode;
 * - the entries offered where the property's data or name cannot be
 *   written (a standalone cell, a source its host locked), the rule the
 *   date mode follows;
 * - the hook read once at open: a type change must swap the entries;
 * - the row-detail field menu (`RecordField`) without the type's entries.
 */
import { signal } from '@preact/signals-core';
import { describe, expect, it, vi } from 'vitest';

type Recorded = Record<string, unknown> & { items?: unknown[] };

vi.mock('@labre/affine-components/context-menu', () => ({
  menu: {
    subMenu: (config: Recorded) => ({ kind: 'subMenu', config }),
    group: (config: Recorded) => ({ kind: 'group', config }),
    action: (config: Recorded) => ({ kind: 'action', config }),
    input: (config: Recorded) => ({ kind: 'input', config }),
    dynamic: (config: () => unknown[]) => ({ kind: 'dynamic', config }),
  },
  popMenu: vi.fn(),
  popupTargetFromElement: vi.fn(),
}));

import {
  propertyMenuItems,
  typeSettingsConfig,
} from '../core/common/property-menu.js';
import { popMenu } from '@labre/affine-components/context-menu';

import { RecordField } from '../core/detail/field.js';
import type { Property } from '../core/view-manager/property.js';

type Entry = { kind: string; config: unknown };

function property(
  menu: ((config: { property: Property }) => unknown[]) | undefined,
  extra: Partial<Record<'dataCanSet' | 'nameCanSet', boolean>> = {}
) {
  const meta$ = signal(menu ? { config: { menu } } : { config: {} });
  return {
    meta$,
    property: {
      meta$,
      type$: signal('relation'),
      data$: signal({}),
      name$: signal('Linked'),
      dataCanSet: extra.dataCanSet,
      nameCanSet: extra.nameCanSet,
      view: { propertyMetas$: signal([]) },
      hideCanSet: true,
      canDuplicate: true,
      canDelete: true,
    } as unknown as Property,
  };
}

const entries = (entry: Entry) => (entry.config as () => unknown[])();

describe('PropertyConfig.menu in the property menu', () => {
  it('draws the type’s entries, handing it the property and the words', () => {
    const menu = vi.fn(() => ['relation-setting']);
    const { property: p } = property(menu);
    const entry = typeSettingsConfig(p) as unknown as Entry;
    expect(entry.kind).toBe('dynamic');
    expect(entries(entry)).toEqual(['relation-setting']);
    expect(menu).toHaveBeenCalledWith(
      expect.objectContaining({ property: p, wording: expect.any(Function) })
    );
  });

  it('sits right after the type and the date mode', () => {
    const { property: p } = property(() => ['setting']);
    const items = propertyMenuItems(p) as unknown as Entry[];
    expect(items[3]?.kind).toBe('dynamic');
    expect(entries(items[3] as Entry)).toEqual(['setting']);
  });

  it('draws nothing for a type without settings', () => {
    const { property: p } = property(undefined);
    expect(entries(typeSettingsConfig(p) as unknown as Entry)).toEqual([]);
  });

  it.each([
    ['whose data cannot be written', { dataCanSet: false }],
    ['of a locked source', { nameCanSet: false }],
  ])('draws nothing on a property %s', (_label, extra) => {
    const menu = vi.fn(() => ['setting']);
    const { property: p } = property(menu, extra);
    expect(entries(typeSettingsConfig(p) as unknown as Entry)).toEqual([]);
    expect(menu).not.toHaveBeenCalled();
  });

  it('follows a type change: the entries are read at each render', () => {
    const { property: p, meta$ } = property(() => ['first']);
    const entry = typeSettingsConfig(p) as unknown as Entry;
    expect(entries(entry)).toEqual(['first']);
    meta$.value = { config: { menu: () => ['second'] } };
    expect(entries(entry)).toEqual(['second']);
  });
});

describe('PropertyConfig.menu in the row-detail field menu', () => {
  it('draws the type’s entries after "Type"', () => {
    const tag = 'test-record-field-type-settings';
    if (!customElements.get(tag)) customElements.define(tag, RecordField);
    const field = document.createElement(tag) as RecordField;
    const { property: p } = property(() => ['detail-setting']);
    field.column = p;
    field.view = {
      readonly$: signal(false),
      detailProperties$: signal([p]),
    } as unknown as RecordField['view'];
    field._clickLeft({
      currentTarget: document.createElement('div'),
    } as unknown as MouseEvent);
    const options = vi.mocked(popMenu).mock.calls.at(-1)?.[1] as unknown as {
      options: { items: Entry[] };
    };
    const first = options.options.items[0]?.config as { items: Entry[] };
    const settings = first.items.at(-1) as Entry;
    expect(settings.kind).toBe('dynamic');
    expect(entries(settings)).toEqual(['detail-setting']);
  });
});
