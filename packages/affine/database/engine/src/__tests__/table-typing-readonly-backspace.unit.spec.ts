/**
 * Guard for issues #797 and #798 (first half), both on the table's typing
 * draft (`core/property/typing-draft.ts`, issue #762).
 *
 * #797: a printable key on a selected cell entered the edit mode and opened
 * the draft without reading readonly (`handleCharStartEdit`,
 * `view-presets/table/utils.ts`), and the draft is written a frame later at
 * the earliest, with no readonly check, unlike every other deferred write
 * (`_writeDeferred`, `core/property/base-cell.ts`). A readonly view or
 * column now opens nothing, and a draft typed writeable is dropped when the
 * store turned readonly before it is written.
 *
 * #798: a Backspace typed in the burst, before the cell's editor takes the
 * draft, reached no editor and was lost ("Alq", Backspace, "pha" landed as
 * "Alqpha"). The tables' Backspace hotkey now drops the last key of a
 * pending draft (`handleDraftBackspace`); a draft emptied stays pending and
 * writes an empty value.
 *
 * Same harness as `table-typing-burst.unit.spec.ts`: the real hotkey and
 * selection controllers, pc and pc-virtual, over a stand-in cell container
 * holding a real `TypingDraft`. The column's `readonly$` includes the
 * view's, as `PropertyBase.readonly$` does.
 */
import { computed, signal } from '@preact/signals-core';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  consumeTypingDraft,
  TypingDraft,
} from '../core/property/typing-draft.js';
import { TableHotkeysController } from '../view-presets/table/pc/controller/hotkeys.js';
import {
  SelectionElement,
  TableSelectionController,
} from '../view-presets/table/pc/controller/selection.js';
import { DragToFillElement } from '../view-presets/table/pc/controller/drag-to-fill.js';
import { TableHotkeysController as VirtualHotkeysController } from '../view-presets/table/pc-virtual/controller/hotkeys.js';
import {
  SelectionElement as VirtualSelectionElement,
  TableSelectionController as VirtualSelectionController,
} from '../view-presets/table/pc-virtual/controller/selection.js';
import { DragToFillElement as VirtualDragToFillElement } from '../view-presets/table/pc-virtual/controller/drag-to-fill.js';
import { TableViewAreaSelection } from '../view-presets/table/selection';

// The selection controllers create these elements; the package defines them
// from its effects, under the same names.
(
  [
    ['data-view-table-selection', SelectionElement],
    ['data-view-drag-to-fill', DragToFillElement],
    ['data-view-virtual-table-selection', VirtualSelectionElement],
    ['data-view-virtual-drag-to-fill', VirtualDragToFillElement],
  ] as const
).forEach(([name, element]) => {
  if (!customElements.get(name)) customElements.define(name, element);
});

const nextFrame = () =>
  new Promise<unknown>(resolve => requestAnimationFrame(resolve));

const mounted: HTMLElement[] = [];
afterEach(() => {
  mounted.splice(0).forEach(element => element.remove());
});

/**
 * A table with one selected cell, the real controllers around it. Its
 * editor either takes the draft as it opens (the text cell) or leaves it to
 * the table (a date or link cell), which writes it on the editor's frame.
 */
function table(
  variant: 'pc' | 'pc-virtual',
  { editor = 'takes-draft' as 'takes-draft' | 'ignores-draft' } = {}
) {
  const writes: string[] = [];
  const viewReadonly$ = signal(false);
  const columnOwnReadonly$ = signal(false);
  const column = {
    type$: signal('text'),
    readonly$: computed(() => viewReadonly$.value || columnOwnReadonly$.value),
    valueSetFromString: (_rowId: string, value: string) => {
      writes.push(value);
    },
  };
  const container: HTMLElement = document.createElement(
    'dv-table-view-cell-container'
  );
  const editorElement = document.createElement('div');
  container.append(editorElement);
  document.body.append(container);
  mounted.push(container);
  const taken: string[] = [];
  Object.assign(container, {
    rowId: 'r1',
    isEditing$: signal(false),
    draft: new TypingDraft(),
    column,
    column$: signal(column),
    cell: {
      beforeEnterEditMode: () => true,
      afterEnterEditingMode: () => {
        if (editor === 'ignores-draft') return;
        const draft = consumeTypingDraft(editorElement);
        if (draft === undefined) return;
        taken.push(draft);
        column.valueSetFromString('r1', draft);
      },
      focusCell: () => true,
      beforeExitEditingMode: () => {},
      blurCell: () => true,
    },
  });
  container.dataset.rowId = 'r1';
  container.dataset.columnId = 'title';

  const rootSelection = signal<unknown>(undefined);
  let hotkeys: Record<string, (ctx: unknown) => unknown> = {};
  let keyDown: (ctx: unknown) => unknown = () => false;
  const logic = {
    view: {
      id: 'view-1',
      rows$: signal([{ rowId: 'r1' }, { rowId: 'r2' }]),
      propertyIds$: signal(['title']),
      readonly$: viewReadonly$,
      lockRows: vi.fn(),
    },
    ui$: signal({ disposables: { add: vi.fn() }, requestUpdate: vi.fn() }),
    tableContainer$: signal(undefined),
    virtualScroll$: signal(undefined),
    selection$: rootSelection,
    setSelection: (selection: unknown) => {
      rootSelection.value = selection;
    },
    bindHotkey: (map: typeof hotkeys) => {
      hotkeys = map;
      return { dispose: vi.fn() };
    },
    handleEvent: (name: string, handler: (ctx: unknown) => unknown) => {
      if (name === 'keyDown') keyDown = handler;
      return { dispose: vi.fn() };
    },
    selectionController: undefined as unknown,
  };
  const Selection =
    variant === 'pc' ? TableSelectionController : VirtualSelectionController;
  const Hotkeys =
    variant === 'pc' ? TableHotkeysController : VirtualHotkeysController;
  const selection = new Selection(logic as never);
  Object.assign(selection, {
    getCellContainer: () => container,
    focusToCell: vi.fn(),
  });
  logic.selectionController = selection;
  selection.hostConnected();
  new Hotkeys(logic as never).hostConnected();

  // Selected while writeable (a click), not editing.
  selection.selection = TableViewAreaSelection.create({
    focus: { rowIndex: 0, columnIndex: 0 },
    isEditing: false,
  });

  const keyboard = (key: string) => ({
    get: () => ({
      raw: new KeyboardEvent('keydown', { key, cancelable: true }),
    }),
  });
  /** Every key in one task, as a burst reaches the table before a frame. */
  const type_ = (text: string) => {
    [...text].forEach(key => keyDown(keyboard(key)));
  };
  const press = (key: string) => hotkeys[key]!(keyboard(key));
  return {
    writes,
    taken,
    type: type_,
    press,
    selection,
    viewReadonly$,
    columnOwnReadonly$,
  };
}

describe.each(['pc', 'pc-virtual'] as const)(
  'typing on a readonly table (#797, %s)',
  variant => {
    it('a key on a selected cell of a readonly view opens nothing and writes nothing', async () => {
      const { writes, type, selection, viewReadonly$ } = table(variant, {
        editor: 'ignores-draft',
      });
      viewReadonly$.value = true;
      type('a');
      expect(selection.selection).toMatchObject({ isEditing: false });
      await nextFrame();
      expect(writes).toEqual([]);
    });

    it('a key on a selected readonly column opens nothing and writes nothing', async () => {
      const { writes, type, selection, columnOwnReadonly$ } = table(variant, {
        editor: 'ignores-draft',
      });
      columnOwnReadonly$.value = true;
      type('a');
      expect(selection.selection).toMatchObject({ isEditing: false });
      await nextFrame();
      expect(writes).toEqual([]);
    });

    it('drops a draft typed writeable once the store turned readonly before it is written', async () => {
      const { writes, type, viewReadonly$ } = table(variant, {
        editor: 'ignores-draft',
      });
      type('Alpha');
      viewReadonly$.value = true;
      await nextFrame();
      expect(writes).toEqual([]);
    });
  }
);

describe.each(['pc', 'pc-virtual'] as const)(
  'a Backspace typed in a burst (#798, %s)',
  variant => {
    it('drops the last key of the draft before the editor opens', async () => {
      const { taken, writes, type, press } = table(variant);
      type('Alq');
      expect(press('Backspace')).toBe(true);
      type('pha');
      await nextFrame();
      expect(taken).toEqual(['Alpha']);
      expect(writes).toEqual(['Alpha']);
    });

    it('a draft emptied by Backspace writes an empty value, once', async () => {
      const { writes, type, press } = table(variant, {
        editor: 'ignores-draft',
      });
      type('a');
      press('Backspace');
      await nextFrame();
      expect(writes).toEqual(['']);
    });

    it('leaves a Backspace to the editor once it took the draft', async () => {
      const { taken, type, press } = table(variant);
      type('ab');
      await nextFrame();
      expect(taken).toEqual(['ab']);
      expect(press('Backspace')).not.toBe(true);
    });
  }
);

describe('TypingDraft.backspace', () => {
  it('drops one code point, so an emoji goes whole', () => {
    const draft = new TypingDraft();
    draft.open('a');
    draft.append('\u{1F600}');
    draft.backspace();
    expect(draft.consume()).toBe('a');
  });

  it('does nothing without a draft', () => {
    const draft = new TypingDraft();
    draft.backspace();
    expect(draft.pending).toBe(false);
  });
});
