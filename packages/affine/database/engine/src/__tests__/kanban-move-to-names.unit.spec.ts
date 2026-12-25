/**
 * A kanban card's "Move To" menu names its groups as their headers do: a
 * French editor offered "Aug 2020" for the column titled "août 2020", and the
 * numbers from 30 to 39 were "3".
 */
import { stdContext } from '@labre/std';
import { ContextProvider } from '@lit/context';
import { signal } from '@preact/signals-core';
import { expect, it, vi } from 'vitest';

type Entry = {
  name?: string;
  items?: Entry[];
  options?: { items: Entry[] };
};

const { popped } = vi.hoisted(() => ({ popped: [] as Entry[][] }));

vi.mock('@labre/affine-components/context-menu', async importOriginal => {
  const actual =
    await importOriginal<
      typeof import('@labre/affine-components/context-menu')
    >();
  return {
    ...actual,
    menu: {
      ...actual.menu,
      action: (config: object) => config,
      group: (config: object) => config,
      subMenu: (config: object) => config,
    },
    popFilterableSimpleMenu: (_target: unknown, items: Entry[]) => {
      popped.push(items);
    },
  };
});

import { groupByMatchers } from '../core/group-by/define.js';
import { Group } from '../core/group-by/trait.js';
import { t } from '../core/logical/type-presets.js';
import { popCardMenu as popMobileCardMenu } from '../view-presets/kanban/mobile/menu.js';
import { popCardMenu } from '../view-presets/kanban/pc/menu.js';

const moveTo = (items: Entry[]): string[] =>
  items.flatMap(item =>
    item.options
      ? item.options.items.map(entry => entry.name ?? '')
      : moveTo(item.items ?? [])
  );

const at = new Date(2020, 7, 1).getTime();

it.each([
  ['date-month', t.date.instance(), at, 'août 2020'],
  ['number', t.number.instance(), 3, '30 - 39'],
  ['boolean', t.boolean.instance(), true, 'Checked'],
  ['boolean', t.boolean.instance(), false, 'Unchecked'],
])('names a %s group as its header', (rule, type, value, name) => {
  popped.length = 0;
  const host = document.createElement('div');
  const std = {
    getOptional: () => ({ language: 'fr-FR', t: () => undefined }),
  };
  new ContextProvider(host, {
    context: stdContext,
    initialValue: std as never,
  });
  const element = document.createElement('div');
  host.append(element);

  const group = new Group(
    `${value}`,
    value,
    {
      config: groupByMatchers.find(config => config.name === rule)!,
      tType: type,
      property: { dataType$: signal(type), name$: signal('Due') },
    } as never,
    {} as never
  );
  const groupTrait = { groupsDataList$: signal([group]) };
  const view = { groupTrait, traitGet: () => groupTrait };
  const logic = { root: { config: {} }, view } as never;
  const target = { element } as never;

  popCardMenu(logic, target, 'r1', {
    view,
    selection: { selectionType: 'card', cards: [{ groupKey: 'other' }] },
  } as never);
  popMobileCardMenu(target, 'other', 'r1', logic);

  expect(popped.map(moveTo)).toEqual([[name], [name]]);
});
