import { describe, expect, it, vi } from 'vitest';

import {
  multiSelectPropertyModelConfig,
  multiSelectPropertyType,
} from '../property-presets/multi-select/define.js';
import {
  selectPropertyModelConfig,
  selectPropertyType,
} from '../property-presets/select/define.js';
import { TypingDraft } from '../core/property/typing-draft.js';
import { TableHotkeysController } from '../view-presets/table/pc/controller/hotkeys.js';
import { TableHotkeysController as VirtualHotkeysController } from '../view-presets/table/pc-virtual/controller/hotkeys.js';
import {
  TableViewAreaSelection,
  TableViewRowSelection,
} from '../view-presets/table/selection';

const TAG_COLUMN_TYPES = [
  selectPropertyType.type,
  multiSelectPropertyType.type,
] as const;

/** The type's own config: what `handleCharStartEdit` reads (ADR 0062). */
const tagMeta = (type: string) => ({
  config:
    type === selectPropertyType.type
      ? selectPropertyModelConfig.config
      : multiSelectPropertyModelConfig.config,
});

function createLogic() {
  const view = {
    rowsDeleteLocked$: { value: false },
    rowsDelete: vi.fn(),
    lockRows: vi.fn(),
    rows$: { value: [] },
    groupTrait: { groupsDataList$: { value: [] } },
  };
  const ui = { disposables: { add: vi.fn() }, requestUpdate: vi.fn() };
  const selectionController = {
    selection: undefined as any,
    getCellContainer: vi.fn(),
    insertRowAfter: vi.fn(),
    focusToCell: vi.fn(),
    rowSelectionChange: vi.fn(),
    areaToRows: vi.fn().mockReturnValue([]),
    rowsToArea: vi.fn(),
    navigateRowSelection: vi.fn(),
    selectionAreaUp: vi.fn(),
    selectionAreaDown: vi.fn(),
    selectionAreaLeft: vi.fn(),
    selectionAreaRight: vi.fn(),
    isRowSelection: vi.fn().mockReturnValue(false),
  };
  const logic: any = {
    view,
    ui$: { value: ui },
    selectionController,
    bindHotkey: vi.fn((hotkeys: any) => {
      logic.hotkeys = hotkeys;
      return { dispose: vi.fn() };
    }),
    handleEvent: vi.fn((name: string, handler: any) => {
      if (name === 'keyDown') logic.keyDown = handler;
      return { dispose: vi.fn() };
    }),
  };
  return { logic, view, ui, selectionController };
}

describe('TableHotkeysController', () => {
  it('deletes rows on Backspace', () => {
    const { logic, view, ui, selectionController } = createLogic();
    const ctrl = new TableHotkeysController(logic as any);
    ctrl.hostConnected();
    selectionController.selection = TableViewRowSelection.create({
      rows: [{ id: 'r1' }],
    });
    logic.hotkeys.Backspace();
    expect(selectionController.selection).toBeUndefined();
    expect(view.rowsDelete).toHaveBeenCalledWith(['r1']);
    expect(ui.requestUpdate).toHaveBeenCalled();
  });

  it('clears the focused cell on Delete', () => {
    const { logic, selectionController } = createLogic();
    const ctrl = new TableHotkeysController(logic as any);
    ctrl.hostConnected();
    const cell = {
      rowId: 'r1',
      dataset: { rowId: 'r1', columnId: 'c1' },
      column: { valueSetFromString: vi.fn(), type$: { value: 'text' } },
    };
    selectionController.getCellContainer.mockReturnValue(cell);
    selectionController.selection = TableViewAreaSelection.create({
      focus: { rowIndex: 0, columnIndex: 0 },
      isEditing: false,
    });
    logic.hotkeys.Delete();
    expect(cell.column.valueSetFromString).toHaveBeenCalledWith('r1', '');
  });

  it('deletes rows on Delete', () => {
    const { logic, view, selectionController } = createLogic();
    const ctrl = new TableHotkeysController(logic as any);
    ctrl.hostConnected();
    selectionController.selection = TableViewRowSelection.create({
      rows: [{ id: 'r1' }],
    });
    logic.hotkeys.Delete();
    expect(view.rowsDelete).toHaveBeenCalledWith(['r1']);
  });

  it('starts editing on character key', () => {
    const { logic, view, selectionController } = createLogic();
    const ctrl = new TableHotkeysController(logic as any);
    ctrl.hostConnected();
    const cell = {
      rowId: 'r1',
      dataset: { rowId: 'r1', columnId: 'c1' },
      isEditing$: { value: true },
      draft: new TypingDraft(),
      column: {
        valueSetFromString: vi.fn(),
        type$: { value: 'text' },
        readonly$: { peek: () => false },
      },
    };
    selectionController.getCellContainer.mockReturnValue(cell);
    selectionController.selection = TableViewAreaSelection.create({
      focus: { rowIndex: 0, columnIndex: 0 },
      isEditing: false,
    });
    const evt = {
      key: 'A',
      metaKey: false,
      ctrlKey: false,
      altKey: false,
      preventDefault: vi.fn(),
    };
    logic.keyDown({ get: () => ({ raw: evt }) });
    // The key opens the draft; nothing is written before the editor takes
    // it, or before the table writes it once (#762).
    expect(cell.column.valueSetFromString).not.toHaveBeenCalled();
    cell.draft.flush();
    expect(cell.column.valueSetFromString).toHaveBeenCalledWith('r1', 'A');
    expect(view.lockRows).toHaveBeenCalledWith(true);
    expect(selectionController.selection.isEditing).toBe(true);
    expect(evt.preventDefault).toHaveBeenCalled();
  });

  it.each(TAG_COLUMN_TYPES)(
    'stages draft for %s column instead of valueSetFromString',
    columnType => {
      const { logic, selectionController } = createLogic();
      const ctrl = new TableHotkeysController(logic as any);
      ctrl.hostConnected();
      const cell = {
        rowId: 'r1',
        dataset: { rowId: 'r1', columnId: 'c1' },
        column: {
          valueSetFromString: vi.fn(),
          type$: { value: columnType },
          readonly$: { peek: () => false },
          meta$: { value: tagMeta(columnType) },
        },
        isEditing$: { value: true },
        draft: new TypingDraft(),
      };
      selectionController.getCellContainer.mockReturnValue(cell);
      selectionController.selection = TableViewAreaSelection.create({
        focus: { rowIndex: 0, columnIndex: 0 },
        isEditing: false,
      });
      const evt = {
        key: 'C',
        metaKey: false,
        ctrlKey: false,
        altKey: false,
        preventDefault: vi.fn(),
      };
      logic.keyDown({ get: () => ({ raw: evt }) });
      expect(cell.column.valueSetFromString).not.toHaveBeenCalled();
      // The tag picker takes the draft as it opens (#762).
      expect(cell.draft.consume()).toBe('C');
      expect(selectionController.selection.isEditing).toBe(true);
    }
  );
});

describe('Virtual TableHotkeysController', () => {
  it('clears the focused cell on Delete', () => {
    const { logic, selectionController } = createLogic();
    const ctrl = new VirtualHotkeysController(logic as any);
    ctrl.hostConnected();
    const cell = {
      rowId: 'r1',
      dataset: { rowId: 'r1', columnId: 'c1' },
      column$: {
        value: { valueSetFromString: vi.fn(), type$: { value: 'text' } },
      },
    };
    selectionController.getCellContainer.mockReturnValue(cell);
    selectionController.selection = TableViewAreaSelection.create({
      focus: { rowIndex: 0, columnIndex: 0 },
      isEditing: false,
    });
    logic.hotkeys.Delete();
    expect(cell.column$.value.valueSetFromString).toHaveBeenCalledWith(
      'r1',
      ''
    );
  });

  it('writes character to cell', () => {
    const { logic, view, selectionController } = createLogic();
    const ctrl = new VirtualHotkeysController(logic as any);
    ctrl.hostConnected();
    const cell = {
      rowId: 'r1',
      dataset: { rowId: 'r1', columnId: 'c1' },
      isEditing$: { value: true },
      draft: new TypingDraft(),
      column$: {
        value: {
          valueSetFromString: vi.fn(),
          type$: { value: 'text' },
          readonly$: { peek: () => false },
        },
      },
    };
    selectionController.getCellContainer.mockReturnValue(cell);
    selectionController.selection = TableViewAreaSelection.create({
      focus: { rowIndex: 1, columnIndex: 0 },
      isEditing: false,
    });
    const evt = {
      key: 'b',
      metaKey: false,
      ctrlKey: false,
      altKey: false,
      preventDefault: vi.fn(),
    };
    logic.keyDown({ get: () => ({ raw: evt }) });
    // The key opens the draft; nothing is written before the editor takes
    // it, or before the table writes it once (#762).
    expect(cell.column$.value.valueSetFromString).not.toHaveBeenCalled();
    cell.draft.flush();
    expect(cell.column$.value.valueSetFromString).toHaveBeenCalledWith(
      'r1',
      'b'
    );
    expect(view.lockRows).toHaveBeenCalledWith(true);
    expect(selectionController.selection.isEditing).toBe(true);
    expect(evt.preventDefault).toHaveBeenCalled();
  });

  it.each(TAG_COLUMN_TYPES)(
    'stages draft for %s column instead of valueSetFromString',
    columnType => {
      const { logic, selectionController } = createLogic();
      const ctrl = new VirtualHotkeysController(logic as any);
      ctrl.hostConnected();
      const cell = {
        rowId: 'r1',
        dataset: { rowId: 'r1', columnId: 'c1' },
        column$: {
          value: {
            valueSetFromString: vi.fn(),
            type$: { value: columnType },
            readonly$: { peek: () => false },
            meta$: { value: tagMeta(columnType) },
          },
        },
        isEditing$: { value: true },
        draft: new TypingDraft(),
      };
      selectionController.getCellContainer.mockReturnValue(cell);
      selectionController.selection = TableViewAreaSelection.create({
        focus: { rowIndex: 1, columnIndex: 0 },
        isEditing: false,
      });
      const evt = {
        key: 'C',
        metaKey: false,
        ctrlKey: false,
        altKey: false,
        preventDefault: vi.fn(),
      };
      logic.keyDown({ get: () => ({ raw: evt }) });
      expect(cell.column$.value.valueSetFromString).not.toHaveBeenCalled();
      // The tag picker takes the draft as it opens (#762).
      expect(cell.draft.consume()).toBe('C');
      expect(selectionController.selection.isEditing).toBe(true);
    }
  );
});

describe('a key on a cell whose column is not there yet (#797)', () => {
  // The virtual table's `column$` can be briefly undefined: the readonly
  // early return must not turn that into a refused edit mode, which it was
  // not before #797; the draft has nothing to be written to.
  it('still enters the edit mode and writes nothing', () => {
    const { logic, selectionController } = createLogic();
    new VirtualHotkeysController(logic as never).hostConnected();
    const cell = {
      rowId: 'r1',
      dataset: { rowId: 'r1', columnId: 'c1' },
      column$: { value: undefined },
      isEditing$: { value: true },
      draft: new TypingDraft(),
    };
    selectionController.getCellContainer.mockReturnValue(cell);
    selectionController.selection = TableViewAreaSelection.create({
      focus: { rowIndex: 0, columnIndex: 0 },
      isEditing: false,
    });
    const evt = {
      key: 'x',
      metaKey: false,
      ctrlKey: false,
      altKey: false,
      preventDefault: vi.fn(),
    };
    logic.keyDown({ get: () => ({ raw: evt }) });
    expect(selectionController.selection.isEditing).toBe(true);
    expect(() => cell.draft.flush()).not.toThrow();
  });
});

/**
 * A type with no free text (`PropertyConfig.freeText: false`, ADR 0062),
 * whatever its id: a relation once took the typed key as pasted titles,
 * found none, and wrote its links away. Its draft is never written.
 */
describe('a key on a cell whose type holds no free text', () => {
  it.each([true, false])(
    'writes nothing, whether the cell enters its edit mode (%s) or not',
    entersEditMode => {
      const { logic, selectionController } = createLogic();
      const ctrl = new VirtualHotkeysController(logic as any);
      ctrl.hostConnected();
      const column = {
        valueSetFromString: vi.fn(),
        type$: { value: 'relation' },
        readonly$: { peek: () => false },
        meta$: { value: { config: { freeText: false } } },
      };
      const cell = {
        rowId: 'r1',
        dataset: { rowId: 'r1', columnId: 'c1' },
        column$: { value: column },
        isEditing$: { value: entersEditMode },
        draft: new TypingDraft(),
      };
      selectionController.getCellContainer.mockReturnValue(cell);
      selectionController.selection = TableViewAreaSelection.create({
        focus: { rowIndex: 0, columnIndex: 0 },
        isEditing: false,
      });
      logic.keyDown({
        get: () => ({
          raw: {
            key: 'x',
            metaKey: false,
            ctrlKey: false,
            altKey: false,
            preventDefault: vi.fn(),
          },
        }),
      });
      // The editor that never took the draft: the table writes it, or not.
      cell.draft.flush();
      expect(column.valueSetFromString).not.toHaveBeenCalled();
    }
  );
});
