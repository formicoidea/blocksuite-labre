/**
 * "Date mode" in a date property's menu (ADR 0061): None, Due date, Expiry
 * date, Start date, stored as the property's `data.mode`. The context menu
 * is recorded, not rendered: the spec reads the entries the menu was given
 * and runs their `select`.
 *
 * What it would have caught:
 * - the entry offered on a property that is not a date, or where its data
 *   cannot be written (a standalone cell, a source its host locked);
 * - a pick that rewrites the mode it already has (an empty undo step);
 * - "None" storing `mode: undefined` instead of dropping the key — the
 *   write goes through `dataUpdate`, which removes an `undefined` key.
 */
import { signal } from '@preact/signals-core';
import { describe, expect, it, vi } from 'vitest';

type Recorded = Record<string, unknown> & { items?: unknown[] };

vi.mock('@labre/affine-components/context-menu', () => ({
  menu: {
    subMenu: (config: Recorded) => ({ kind: 'subMenu', config }),
    group: (config: Recorded) => ({ kind: 'group', config }),
    action: (config: Recorded) => ({ kind: 'action', config }),
  },
}));

import { dateModeConfig } from '../core/common/property-menu.js';
import type { Property } from '../core/view-manager/property.js';

type Entry = { kind: string; config: Recorded };

function dateProperty(
  data: Record<string, unknown>,
  extra: Partial<Record<'type' | 'dataCanSet' | 'nameCanSet', unknown>> = {}
) {
  const data$ = signal(data);
  const writes: Record<string, unknown>[] = [];
  const property = {
    type$: signal(extra.type ?? 'date'),
    data$,
    dataCanSet: extra.dataCanSet,
    nameCanSet: extra.nameCanSet,
    dataUpdate: (updater: (d: Record<string, unknown>) => object) => {
      const patch = updater(data$.value);
      writes.push(patch as Record<string, unknown>);
      data$.value = { ...data$.value, ...patch };
    },
  } as unknown as Property;
  const entry = dateModeConfig(property) as unknown as Entry;
  const actions = () => {
    const group = (entry.config.options as { items: Entry[] }).items[0]!;
    return (group.config.items as Entry[]).map(a => a.config);
  };
  return { entry, actions, writes };
}

describe('date mode entry of a date property', () => {
  it('offers None and the three modes, the stored one selected', () => {
    const { entry, actions } = dateProperty({ mode: 'expire' });
    expect(entry.config.name).toBe('Date mode');
    expect((entry.config.hide as () => boolean)()).toBe(false);
    expect(actions().map(a => [a.name, a.isSelected])).toEqual([
      ['None', false],
      ['Due date', false],
      ['Expiry date', true],
      ['Start date', false],
    ]);
  });

  it('a property with no mode has None selected', () => {
    const { actions } = dateProperty({});
    expect(actions()[0]).toMatchObject({ name: 'None', isSelected: true });
  });

  it('writes the picked mode, and None as an undefined the update drops', () => {
    const { actions, writes } = dateProperty({});
    (actions()[1]!.select as () => void)();
    expect(writes).toEqual([{ mode: 'due' }]);
    (actions()[0]!.select as () => void)();
    expect(writes.at(-1)).toEqual({ mode: undefined });
  });

  it('picking the current mode writes nothing', () => {
    const { actions, writes } = dateProperty({ mode: 'start' });
    (actions()[3]!.select as () => void)();
    expect(writes).toEqual([]);
  });

  it.each([
    ['a text property', { type: 'text' }],
    ['a property whose data cannot be written', { dataCanSet: false }],
    ['a property of a locked source', { nameCanSet: false }],
  ])('is hidden on %s', (_label, extra) => {
    const { entry } = dateProperty({}, extra);
    expect((entry.config.hide as () => boolean)()).toBe(true);
  });
});
