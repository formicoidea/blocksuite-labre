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

import { SingleViewBase } from '../core/view-manager/single-view.js';
import { englishWording } from '../core/utils/wording.js';
import { popFlatRowMenu } from '../view-presets/flat/flat-view-ui.js';
import { KanbanSelectionController } from '../view-presets/kanban/pc/controller/selection.js';
import { MobileKanbanGroup } from '../view-presets/kanban/mobile/group.js';
import { popCardMenu as popMobileCardMenu } from '../view-presets/kanban/mobile/menu.js';
import { KanbanGroup } from '../view-presets/kanban/pc/group.js';
import { popCardMenu } from '../view-presets/kanban/pc/menu.js';
import { TableClipboardController } from '../view-presets/table/pc/controller/clipboard.js';
import { TableHotkeysController } from '../view-presets/table/pc/controller/hotkeys.js';
import { TableGroup } from '../view-presets/table/pc/group.js';
import { TableClipboardController as VirtualClipboardController } from '../view-presets/table/pc-virtual/controller/clipboard.js';
import { TableHotkeysController as VirtualHotkeysController } from '../view-presets/table/pc-virtual/controller/hotkeys.js';
import { TableGroupHeader } from '../view-presets/table/pc-virtual/group/top/group-header.js';
import { MobileTableGroup } from '../view-presets/table/mobile/group.js';
import { popMobileRowMenu } from '../view-presets/table/mobile/menu.js';
import { popRowMenu } from '../view-presets/table/pc/menu.js';
import { popRowMenu as popVirtualRowMenu } from '../view-presets/table/pc-virtual/row/menu.js';
import { TableViewRowSelection } from '../view-presets/table/selection';

/**
 * A data source may say its rows are writable but not deletable (issue
 * #763): the Labre shell lets a workspace guest edit a base's rows and add
 * some, never put one in the trash, and its `rowDelete` refuses in words.
 * The library reads one boolean from the source, `rowsDeleteLocked$`
 * (absent: rows delete, as before), and then draws no row-deleting entry and
 * lets no key delete a row; adding a row and editing a cell stay governed by
 * `readonly$` alone.
 *
 * What it would have caught: a preset's row or card menu, the multi-row
 * menu, a group menu's "Delete Cards", a cut of selected rows (which must
 * still copy), Delete or Backspace on a row selection, or the view's own
 * `rowsDelete` still reaching the host's `rowDelete` for a guest — a gesture
 * offered and then refused.
 */

const ROW = 'r1';

const visible = (items: Entry[]): string[] =>
  items.flatMap(item => {
    if (item.hide?.()) return [];
    if (item.type === 'group') return visible(item.items ?? []);
    return [item.name ?? ''];
  });

const deletes = (names: string[]) => names.filter(n => n.startsWith('Delete'));

const target = {
  element: document.createElement('div'),
} as unknown as PopupTarget;

const signalOf = <T>(value: T) => ({ value, peek: () => value });

const viewWith = (rowsDeleteLocked: boolean) => ({
  readonly$: signalOf(false),
  rowsLocked$: signalOf(false),
  rowsDeleteLocked$: signalOf(rowsDeleteLocked),
  rowsDelete: vi.fn(),
  lockRows: vi.fn(),
  rows$: { value: [] },
  groupTrait: { groupsDataList$: signalOf([]) },
  traitGet: () => ({ groupsDataList$: signalOf([]) }),
});

type View = ReturnType<typeof viewWith>;

const rowSelection = (rows: string[]) => ({
  selectionType: 'row',
  rows: rows.map(id => ({ id })),
});

const presets: Record<string, (view: View) => void> = {
  'table (desktop)': view =>
    popRowMenu({ root: { config: {} } } as never, target, {
      selection: rowSelection([ROW]),
      view,
    } as never),
  'table (desktop), several rows': view =>
    popRowMenu({ root: { config: {} } } as never, target, {
      selection: rowSelection([ROW, 'r2']),
      view,
      logic: { ui$: { value: undefined } },
    } as never),
  'table (virtual)': view =>
    popVirtualRowMenu({ root: { config: {} }, view } as never, target, {
      selection: rowSelection([ROW]),
      view,
    } as never),
  'table (virtual), several rows': view =>
    popVirtualRowMenu({ root: { config: {} }, view } as never, target, {
      selection: rowSelection([ROW, 'r2']),
      view,
      logic: { ui$: { value: undefined } },
    } as never),
  'table (phone)': view =>
    popMobileRowMenu(
      target,
      ROW,
      { root: { config: {} } } as never,
      view as never,
      englishWording
    ),
  'kanban (desktop)': view =>
    popCardMenu({ root: { config: {} } } as never, target, ROW, {
      view,
      selection: undefined,
    } as never),
  'kanban (phone)': view =>
    popMobileCardMenu(target, 'g', ROW, {
      root: { config: {} },
      view,
    } as never),
  'gallery and list': view =>
    popFlatRowMenu(
      {
        root: { config: {} },
        view,
        openRow: vi.fn(),
        addRow: vi.fn(),
      } as never,
      target,
      ROW,
      undefined,
      englishWording
    ),
};

describe.each(Object.entries(presets))('the %s menu', (_name, pop) => {
  it('offers "Delete" when the source lets rows be deleted', () => {
    pop(viewWith(false));
    expect(deletes(visible(popped.at(-1) ?? []))).toHaveLength(1);
  });

  it('draws no "Delete" when the source keeps its rows', () => {
    pop(viewWith(true));
    expect(deletes(visible(popped.at(-1) ?? []))).toEqual([]);
  });
});

function tableLogic(view: View) {
  const selectionController = {
    selection: TableViewRowSelection.create({ rows: [{ id: ROW }] }) as
      | ReturnType<typeof TableViewRowSelection.create>
      | undefined,
    getCellContainer: vi.fn(),
  };
  const logic: Record<string, unknown> = {
    view,
    ui$: { value: { requestUpdate: vi.fn(), disposables: { add: vi.fn() } } },
    selectionController,
    bindHotkey: vi.fn((hotkeys: Record<string, () => void>) => {
      logic.hotkeys = hotkeys;
      return { dispose: vi.fn() };
    }),
    handleEvent: vi.fn(() => ({ dispose: vi.fn() })),
  };
  return logic as { hotkeys: Record<string, () => void> } & typeof logic;
}

describe.each([
  ['desktop', TableHotkeysController],
  ['virtual', VirtualHotkeysController],
] as const)('the %s table keys on a row selection', (_name, Controller) => {
  it.each(['Delete', 'Backspace'])(
    '%s deletes nothing when the source keeps its rows',
    key => {
      const view = viewWith(true);
      const logic = tableLogic(view);
      new Controller(logic as never).hostConnected();
      const press = logic.hotkeys[key];
      expect(press).toBeTypeOf('function');
      press!();
      expect(view.rowsDelete).not.toHaveBeenCalled();
    }
  );
});

describe('the kanban card keys', () => {
  it('Backspace on selected cards deletes nothing when the source keeps its rows', () => {
    const view = viewWith(true);
    const controller = {
      selection: { selectionType: 'card', cards: [{ cardId: ROW }] },
      view,
      logic: { ui$: { value: undefined } },
    };
    KanbanSelectionController.prototype.deleteCard.call(controller as never);
    expect(view.rowsDelete).not.toHaveBeenCalled();
  });
});

describe('SingleView.rowsDelete', () => {
  // Refused, not only hidden (as `rowAdd` is for `rowsLocked$`): a control
  // the chrome missed still reaches no `rowDelete`.
  const viewOn = (dataSource: object) => {
    const view = Object.create(SingleViewBase.prototype) as SingleViewBase;
    Object.assign(view, {
      manager: { dataSource },
      lockRows$: { value: false },
    });
    return view;
  };

  // `rowsDeleteLocked$` is an instance field: a bare instance carries the
  // value the field would compute from its source.
  it('deletes when the source lets rows be deleted', () => {
    const rowDelete = vi.fn();
    const view = viewOn({ rowDelete });
    Object.assign(view, { rowsDeleteLocked$: signalOf(false) });
    SingleViewBase.prototype.rowsDelete.call(view, [ROW]);
    expect(rowDelete).toHaveBeenCalledWith([ROW]);
  });

  it('calls no rowDelete when the source keeps its rows', () => {
    const rowDelete = vi.fn();
    const view = viewOn({ rowDelete });
    Object.assign(view, { rowsDeleteLocked$: signalOf(true) });
    SingleViewBase.prototype.rowsDelete.call(view, [ROW]);
    expect(rowDelete).not.toHaveBeenCalled();
  });
});

describe.each([
  ['desktop', TableClipboardController],
  ['virtual', VirtualClipboardController],
] as const)('a cut of selected rows in the %s table', (_name, Controller) => {
  const cut = async (rowsDeleteLocked: boolean) => {
    const view = {
      ...viewWith(rowsDeleteLocked),
      rowGetOrCreate: (rowId: string) => ({ rowId, cells$: { value: [] } }),
    };
    const writeToClipboard = vi.fn(async () => {});
    const logic = {
      view,
      ui$: {
        value: Object.assign(document.createElement('div'), {
          requestUpdate: vi.fn(),
        }),
      },
      selectionController: { getRow: () => undefined },
      root: {
        config: {
          clipboard: { writeToClipboard },
          notification: { toast: vi.fn() },
        },
      },
    };
    const controller = new Controller(logic as never) as unknown as {
      _onCut: (selection: unknown) => void;
    };
    controller._onCut(TableViewRowSelection.create({ rows: [{ id: ROW }] }));
    await Promise.resolve();
    return { view, writeToClipboard };
  };

  it('copies and deletes the rows when the source lets them go', async () => {
    const { view, writeToClipboard } = await cut(false);
    expect(writeToClipboard).toHaveBeenCalled();
    expect(view.rowsDelete).toHaveBeenCalledWith([ROW]);
  });

  it('copies and removes nothing when the source keeps its rows', async () => {
    const { view, writeToClipboard } = await cut(true);
    expect(writeToClipboard).toHaveBeenCalled();
    expect(view.rowsDelete).not.toHaveBeenCalled();
  });
});

/**
 * The group menus are drawn by Lit components, and their builder is the
 * component's own `clickGroupOptions`: each is created bare (never
 * connected, never rendered) under a test tag and its handler is called
 * with a fake click.
 */
const group = {
  value: 'todo',
  key: 'g',
  rows: [{ rowId: ROW }],
  manager: { groupsCanHide: false },
};

const groupMenus: Record<
  string,
  { element: CustomElementConstructor; props: (view: View) => object }
> = {
  'desktop board': {
    element: KanbanGroup,
    props: view => ({ group, kanbanViewLogic: { view } }),
  },
  'phone board': {
    element: MobileKanbanGroup,
    props: view => ({ group, kanbanViewLogic: { view } }),
  },
  'desktop table': {
    element: TableGroup,
    props: view => ({ group, tableViewLogic: { view } }),
  },
  'phone table': {
    element: MobileTableGroup,
    props: view => ({ group, tableViewLogic: { view } }),
  },
  'virtual table': {
    element: TableGroupHeader,
    props: view => ({
      gridGroup: { groupId: 'g' },
      tableViewLogic: {
        view,
        groupTrait$: signalOf({ groupsDataList$: signalOf([group]) }),
      },
    }),
  },
};

describe.each(Object.entries(groupMenus))(
  'the %s group menu',
  (name, { element, props }) => {
    const tag = `t763-${name.split(' ').join('-')}`;
    const open = (view: View) => {
      if (!customElements.get(tag)) customElements.define(tag, element);
      const host = document.createElement(tag);
      Object.assign(host, props(view));
      const click = (host as unknown as Record<string, unknown>)
        .clickGroupOptions as (e: unknown) => void;
      click({ currentTarget: document.createElement('div') });
      return visible(popped.at(-1) ?? []);
    };

    it('offers "Delete Cards" when the source lets rows be deleted', () => {
      expect(open(viewWith(false))).toContain('Delete Cards');
    });

    it('draws no "Delete Cards" when the source keeps its rows', () => {
      expect(open(viewWith(true))).not.toContain('Delete Cards');
    });
  }
);
