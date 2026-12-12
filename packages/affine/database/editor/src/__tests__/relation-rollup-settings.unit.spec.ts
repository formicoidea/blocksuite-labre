/**
 * The settings of the `relation` and `rollup` columns (ADR 0062), as the
 * property menu draws them through `PropertyConfig.menu`. The context menu
 * is recorded, not rendered.
 *
 * It lives here, not beside the menus in the database block: the block's
 * suite runs in one shared browser module graph (`isolate: false`), where a
 * module mock would leak into every other spec. This package runs in
 * happy-dom and already consumes the block through its entry point.
 *
 * What it would have caught:
 * - a menu offering settings without the host, instead of saying so;
 * - another relation keeping the rollup's property and calculation, or a
 *   property whose type does not offer the calculation keeping it;
 * - "Show on" offered without `addReverseProperty`, offered again once the
 *   host lists the mirror, or creating two mirrors on a double pick;
 * - a mirror column offering "Related to" or "Show on";
 * - "No limit" writing anything but the absence of `limit`;
 * - a mirror written with `reverseOf` alone read as having no target;
 * - a choice closing the whole column menu, so Relation, Property and
 *   Calculate took three openings instead of one flow.
 */
import { signal } from '@preact/signals-core';
import { describe, expect, it, vi } from 'vitest';

type Recorded = Record<string, unknown>;

vi.mock('@labre/affine-components/context-menu', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  menu: {
    subMenu: (config: Recorded) => ({ kind: 'subMenu', config }),
    group: (config: Recorded) => ({ kind: 'group', config }),
    action: (config: Recorded) => ({ kind: 'action', config }),
    dynamic: (config: () => unknown[]) => ({ kind: 'dynamic', config }),
  },
}));

import {
  hostedRelationColumnConfig,
  hostedRollupColumnConfig,
  type RelationHost,
  type RelationHostProperty,
} from '@labre/affine-database-block';
import type { Property } from '@labre/affine-database-engine';
import { render } from 'lit';

type Entry = { kind: string; config: Recorded };
type Data = Record<string, unknown>;

/** The entries as the user meets them: dynamic ones expanded, groups opened. */
function flatten(items: unknown[]): unknown[] {
  return items.flatMap(item => {
    const entry = item as Entry;
    if (entry.kind === 'dynamic') {
      return flatten((entry.config as unknown as () => unknown[])());
    }
    if (entry.kind === 'group') return flatten(entry.config.items as []);
    return [item];
  });
}

/** An info line's test id (`settingsInfo`, a template function). */
function infoId(item: unknown): string | undefined {
  if (typeof item !== 'function') return undefined;
  const div = document.createElement('div');
  render((item as () => unknown)(), div);
  return div.querySelector('[data-testid]')?.getAttribute('data-testid') ?? '';
}

const byTestId = (items: unknown[], testId: string) =>
  flatten(items).find(
    item => (item as Entry).config?.testId === testId
  ) as Entry;

const subItems = (entry: Entry) =>
  flatten(
    (entry.config.options as { items: unknown[] }).items
  ) as unknown as Entry[];

/** The engine's merge: a key set to `undefined` is removed (`dataUpdate`). */
const merge = (data: Data, patch: Data): Data =>
  Object.fromEntries(
    Object.entries({ ...data, ...patch }).filter(
      ([, value]) => value !== undefined
    )
  );

/** Picked twice; then once more after the first creation resolved. */
const TWICE = 2;

type Column = { id: string; type: string; name: string; data: Data };

function fakeHost(
  extra: Partial<RelationHost> = {},
  columns: RelationHostProperty[] = []
): RelationHost {
  return {
    sources$: signal([
      { id: 'tasks', title: 'Tasks' },
      { id: 'projects', title: 'Projects' },
    ]),
    currentSourceId: 'tasks',
    rows$: () => signal([]),
    title$: () => signal(undefined),
    properties$: () => signal(columns),
    openRow: vi.fn(),
    ...extra,
  };
}

function fakeProperty(
  data: Data,
  host: RelationHost | undefined,
  own: Column[] = []
) {
  const data$ = signal(data);
  const patches: Data[] = [];
  const property = {
    id: 'self',
    data$,
    dataUpdate: (updater: (data: Data) => Data) => {
      const patch = updater(data$.value);
      patches.push(patch);
      data$.value = merge(data$.value, patch);
    },
    view: {
      manager: {
        dataSource: {
          relationHost: host,
          properties$: signal(own.map(column => column.id)),
          propertyTypeGet: (id: string) =>
            own.find(column => column.id === id)?.type,
          propertyNameGet: (id: string) =>
            own.find(column => column.id === id)?.name,
          propertyDataGet: (id: string) =>
            own.find(column => column.id === id)?.data,
        },
      },
    },
  } as unknown as Property;
  return { property, data$, patches };
}

const wording = (([key]: readonly [string, string]) => key) as never;

const relationMenu = (property: Property) =>
  hostedRelationColumnConfig.config.menu?.({ property, wording }) ?? [];
const rollupMenu = (property: Property) =>
  hostedRollupColumnConfig.config.menu?.({ property, wording }) ?? [];

describe('the relation settings', () => {
  it('say "Not available here" without the host', () => {
    const { property } = fakeProperty({}, undefined);
    const items = relationMenu(property);
    expect(items.map(infoId)).toEqual(['dv-relation-unavailable']);
  });

  it('offer "Show on" only with addReverseProperty, then show the mirror', () => {
    const without = fakeProperty({ sourceId: 'projects' }, fakeHost());
    expect(
      byTestId(relationMenu(without.property), 'dv-relation-show-on')
    ).toBe(undefined);

    const addReverseProperty = vi.fn(async () => 'mirror');
    const host = fakeHost({ addReverseProperty });
    const { property } = fakeProperty({ sourceId: 'projects' }, host);
    expect(
      byTestId(relationMenu(property), 'dv-relation-show-on')
    ).toBeDefined();

    const listed = fakeHost({ addReverseProperty }, [
      {
        id: 'm',
        name: 'Tasks',
        type: 'relation',
        reverseOf: { sourceId: 'tasks', propertyId: 'self' },
      },
    ]);
    const shown = fakeProperty({ sourceId: 'projects' }, listed);
    const items = flatten(relationMenu(shown.property));
    expect(items.map(infoId)).toContain('dv-relation-shown-on');
    expect(byTestId(items, 'dv-relation-show-on')).toBe(undefined);
  });

  it('create one mirror, however often "Show on" is picked meanwhile', async () => {
    let resolve: (id: string) => void = () => undefined;
    const addReverseProperty = vi.fn(
      () => new Promise<string>(done => (resolve = done))
    );
    const { property } = fakeProperty(
      { sourceId: 'projects' },
      fakeHost({ addReverseProperty })
    );
    const pick = () =>
      (
        byTestId(relationMenu(property), 'dv-relation-show-on').config
          .select as () => void
      )();
    pick();
    pick();
    expect(addReverseProperty).toHaveBeenCalledTimes(1);
    expect(addReverseProperty).toHaveBeenCalledWith({
      targetSourceId: 'projects',
      name: 'Tasks',
      reverseOf: { sourceId: 'tasks', propertyId: 'self' },
    });
    resolve('mirror');
    await Promise.resolve();
    await Promise.resolve();
    pick();
    expect(addReverseProperty).toHaveBeenCalledTimes(TWICE);
  });

  it('on a mirror: which forward column, and the limit only', () => {
    const { property } = fakeProperty(
      { reverseOf: { sourceId: 'projects', propertyId: 'p' } },
      fakeHost({ addReverseProperty: vi.fn() })
    );
    const items = relationMenu(property);
    expect(infoId(items[0])).toBe('dv-relation-mirror-of');
    expect(
      items.slice(1).map(item => (item as unknown as Entry).config.testId)
    ).toEqual(['dv-relation-limit']);
  });

  it('"No limit" removes the limit', () => {
    const { property, data$, patches } = fakeProperty(
      { sourceId: 'projects', limit: 'one' },
      fakeHost()
    );
    const limit = byTestId(relationMenu(property), 'dv-relation-limit');
    const none = subItems(limit).find(
      item => item.config.testId === 'dv-relation-limit-none'
    );
    (none?.config.select as () => void)();
    expect(patches).toEqual([{ limit: undefined }]);
    expect('limit' in data$.value).toBe(false);
  });
});

describe('the rollup settings', () => {
  const relations: Column[] = [
    { id: 'r1', type: 'relation', name: 'Projects', data: { sourceId: 'p' } },
    {
      id: 'r2',
      type: 'relation',
      name: 'Mirror',
      // A mirror written without its own sourceId.
      data: { reverseOf: { sourceId: 'q', propertyId: 'x' } },
    },
  ];
  const targetColumns: RelationHostProperty[] = [
    { id: 'n', name: 'Budget', type: 'number' },
    { id: 't', name: 'Notes', type: 'text' },
    { id: 'z', name: 'Roll', type: 'rollup' },
  ];

  it('say "Not available here" without the host', () => {
    const { property } = fakeProperty({}, undefined);
    expect(rollupMenu(property).map(infoId)).toEqual(['dv-rollup-unavailable']);
  });

  it('another relation forgets the property and the calculation', () => {
    const { property, patches } = fakeProperty(
      { relationPropertyId: 'r1', targetPropertyId: 'n', calculation: 'sum' },
      fakeHost({}, targetColumns),
      relations
    );
    const relation = byTestId(rollupMenu(property), 'dv-rollup-relation');
    const other = subItems(relation).find(
      item => item.config.name === 'Mirror'
    );
    (other?.config.select as () => void)();
    expect(patches).toEqual([
      {
        relationPropertyId: 'r2',
        targetPropertyId: undefined,
        calculation: undefined,
      },
    ]);
  });

  it('a property that does not offer the calculation forgets it', () => {
    const { property, patches } = fakeProperty(
      { relationPropertyId: 'r1', targetPropertyId: 'n', calculation: 'sum' },
      fakeHost({}, targetColumns),
      relations
    );
    const columns = subItems(
      byTestId(rollupMenu(property), 'dv-rollup-property')
    );
    // Never a rollup of a rollup.
    expect(columns.map(item => item.config.name)).toEqual(['Budget', 'Notes']);
    (columns[1]?.config.select as () => void)();
    expect(patches).toEqual([
      { targetPropertyId: 't', calculation: undefined },
    ]);
  });

  it('a property that offers the calculation keeps it', () => {
    const { property, patches } = fakeProperty(
      {
        relationPropertyId: 'r1',
        targetPropertyId: 'n',
        calculation: 'count-all',
      },
      fakeHost({}, targetColumns),
      relations
    );
    const columns = subItems(
      byTestId(rollupMenu(property), 'dv-rollup-property')
    );
    (columns[1]?.config.select as () => void)();
    expect(patches).toEqual([{ targetPropertyId: 't' }]);
  });

  it('lists the columns of a mirror relation’s target', () => {
    const properties$ = vi.fn(() => signal(targetColumns));
    const { property } = fakeProperty(
      { relationPropertyId: 'r2' },
      fakeHost({ properties$ }),
      relations
    );
    const entry = byTestId(rollupMenu(property), 'dv-rollup-property');
    expect((entry.config.hide as () => boolean)()).toBe(false);
    expect(subItems(entry).map(item => item.config.name)).toEqual([
      'Budget',
      'Notes',
    ]);
    expect(properties$).toHaveBeenCalledWith('q');
  });
});

describe('a settings choice', () => {
  /** Every action reachable from the settings, submenus opened. */
  const actions = (items: unknown[]): Entry[] =>
    flatten(items).flatMap(item => {
      const entry = item as Entry;
      if (entry?.kind === 'subMenu') {
        return actions((entry.config.options as { items: unknown[] }).items);
      }
      return entry?.kind === 'action' ? [entry] : [];
    });

  it('keeps the column menu open', () => {
    const relation = fakeProperty(
      { sourceId: 'projects' },
      fakeHost({ addReverseProperty: vi.fn(async () => 'm') })
    );
    const rollup = fakeProperty(
      { relationPropertyId: 'r1', targetPropertyId: 'n' },
      fakeHost({}, [{ id: 'n', name: 'Budget', type: 'number' }]),
      [
        {
          id: 'r1',
          type: 'relation',
          name: 'Projects',
          data: { sourceId: 'p' },
        },
      ]
    );
    const all = [
      ...actions(relationMenu(relation.property)),
      ...actions(rollupMenu(rollup.property)),
    ];
    expect(all.length).toBeGreaterThan(0);
    expect(all.filter(entry => entry.config.closeOnSelect !== false)).toEqual(
      []
    );
  });
});
