import { describe, expect, it, vi } from 'vitest';

type Entry = {
  type: 'action' | 'group' | 'sub';
  name?: string;
  items?: Entry[];
  hide?: () => boolean;
  select?: () => void;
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
      action: (config: object) => ({ type: 'action', ...config }),
      group: (config: object) => ({ type: 'group', ...config }),
      subMenu: (config: object) => ({ type: 'sub', ...config }),
    },
    popFilterableSimpleMenu: (_target: unknown, items: Entry[]) => {
      popped.push(items);
    },
  };
});

import type { PopupTarget } from '@labre/affine-components/context-menu';

import { englishWording } from '../core/utils/wording.js';
import { popFlatRowMenu } from '../view-presets/flat/flat-view-ui.js';
import { popCardMenu as popMobileCardMenu } from '../view-presets/kanban/mobile/menu.js';
import { popCardMenu } from '../view-presets/kanban/pc/menu.js';
import { popMobileRowMenu } from '../view-presets/table/mobile/menu.js';
import { popRowMenu } from '../view-presets/table/pc/menu.js';
import { popRowMenu as popVirtualRowMenu } from '../view-presets/table/pc-virtual/row/menu.js';

/**
 * "Discuss" in a row's menu (labre recette of 2026-11-25, ADR 0038 amendment
 * of 2026-12-01): every preset's row or card menu offers it right after
 * "Open" when the caller gives `discussRow` (the host has a thread seam), and
 * hands it the view and the row; without it, no menu shows it. The ways the
 * host opens a row (`openRowActions`) take the place of "Open" in every preset:
 * beside it, one of them repeated it.
 *
 * What it would have caught: a preset whose menu lacks the entry (the
 * recette found it missing from table and kanban, and gallery and list had
 * no row menu at all), the entry shown to a host without discussions, or a
 * menu sending another row than the one it was opened on.
 */

const DISCUSS = 'Discuss';
const ROW = 'r1';

const visible = (items: Entry[]): string[] =>
  items.flatMap(item => {
    if (item.hide?.()) return [];
    if (item.type === 'group') return visible(item.items ?? []);
    return [item.name ?? ''];
  });

const find = (items: Entry[], name: string): Entry | undefined =>
  items
    .flatMap(item => (item.type === 'group' ? (item.items ?? []) : [item]))
    .find(item => item.name === name);

const target = {
  element: document.createElement('div'),
} as unknown as PopupTarget;

const signalOf = <T>(value: T) => ({ value, peek: () => value });

/** Pops one preset's menu on `ROW` with this root and view. */
type Pop = (
  root: { config: { discussRow?: unknown; openRowActions?: unknown } },
  view: object
) => void;

const view = {
  rowsLocked$: signalOf(false),
  rowsDeleteLocked$: signalOf(false),
  rowsDelete: vi.fn(),
  groupTrait: { groupsDataList$: signalOf([]) },
  traitGet: () => ({ groupsDataList$: signalOf([]) }),
};

const presets: Record<string, Pop> = {
  'table (desktop)': (root, view) =>
    popRowMenu({ root } as never, target, {
      selection: { selectionType: 'row', rows: [{ id: ROW }] },
      view,
    } as never),
  'table (virtual)': (root, view) =>
    popVirtualRowMenu({ root, view } as never, target, {
      selection: { selectionType: 'row', rows: [{ id: ROW }] },
      view,
    } as never),
  'table (phone)': (root, view) =>
    popMobileRowMenu(
      target,
      ROW,
      { root } as never,
      view as never,
      englishWording
    ),
  'kanban (desktop)': (root, view) =>
    popCardMenu({ root } as never, target, ROW, {
      view,
      selection: undefined,
    } as never),
  'kanban (phone)': (root, view) =>
    popMobileCardMenu(target, 'g', ROW, { root, view } as never),
  'gallery and list': (root, view) =>
    popFlatRowMenu(
      { root, view, openRow: vi.fn(), addRow: vi.fn() } as never,
      target,
      ROW,
      undefined,
      englishWording
    ),
};

describe.each(Object.entries(presets))('the %s row menu', (_name, pop) => {
  it('offers "Discuss" right after "Open" and hands it the row', () => {
    const discussRow = vi.fn();
    pop({ config: { discussRow } }, view);
    const items = popped.at(-1) ?? [];
    const names = visible(items);
    expect(names.indexOf(DISCUSS)).toBe(1);
    find(items, DISCUSS)?.select?.();
    expect(discussRow).toHaveBeenCalledWith({ view, rowId: ROW });
  });

  it('offers the ways the host opens a row in place of "Open"', () => {
    const run = vi.fn();
    const openRowActions = vi.fn(() => [
      { mode: 'open-in-side-peek', label: 'Aside', disabled: false, run },
      { mode: 'open-in-new-tab', label: 'New tab', disabled: false, run },
    ]);
    pop({ config: { discussRow: vi.fn(), openRowActions } }, view);
    const items = popped.at(-1) ?? [];
    expect(visible(items).slice(0, 3)).toEqual(['Aside', 'New tab', DISCUSS]);
    expect(openRowActions).toHaveBeenCalledWith({ view, rowId: ROW });
    find(items, 'Aside')?.select?.();
    expect(run).toHaveBeenCalledOnce();
  });

  it('keeps "Open" when the host opens this row in no listed way', () => {
    pop({ config: { openRowActions: () => [] } }, view);
    expect(visible(popped.at(-1) ?? [])[0]).toMatch(/^(Open|Expand)/);
  });

  it('offers no "Discuss" when the host has no discussions', () => {
    pop({ config: {} }, view);
    expect(visible(popped.at(-1) ?? [])).not.toContain(DISCUSS);
  });
});

describe('the gallery and list row menu', () => {
  it('opens, inserts in the row group and deletes the row it was opened on', () => {
    const logic = {
      root: { config: {} },
      view,
      openRow: vi.fn(),
      addRow: vi.fn(),
    };
    popFlatRowMenu(logic as never, target, ROW, 'g', englishWording, 'card');
    const items = popped.at(-1) ?? [];
    expect(visible(items)).toEqual([
      'Expand Card',
      'Insert Before',
      'Insert After',
      'Delete Card',
    ]);
    find(items, 'Expand Card')?.select?.();
    expect(logic.openRow).toHaveBeenCalledWith(ROW);
    find(items, 'Insert Before')?.select?.();
    expect(logic.addRow).toHaveBeenCalledWith({ id: ROW, before: true }, 'g');
    find(items, 'Insert After')?.select?.();
    expect(logic.addRow).toHaveBeenCalledWith({ id: ROW, before: false }, 'g');
    find(items, 'Delete Card')?.select?.();
    expect(view.rowsDelete).toHaveBeenCalledWith([ROW]);
  });

  it('offers no insertion when the source takes no new row', () => {
    const locked = { ...view, rowsLocked$: signalOf(true) };
    popFlatRowMenu(
      { root: { config: {} }, view: locked } as never,
      target,
      ROW,
      undefined,
      englishWording
    );
    expect(visible(popped.at(-1) ?? [])).toEqual(['Expand Row', 'Delete Row']);
  });
});
