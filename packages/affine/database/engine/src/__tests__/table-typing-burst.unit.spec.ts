/**
 * Guard for issue #762: "typing into a selected cell drops the keys pressed
 * before the editor takes the focus".
 *
 * A printable key on a selected (not editing) table cell enters the edit
 * mode (`handleCharStartEdit`, `view-presets/table/utils.ts`). The cell's
 * editor takes the focus a frame later: the selection controller calls
 * `afterEnterEditingMode` in a `requestAnimationFrame`. Before #762 the first
 * key was written to the source on its own, and the keys of a burst pressed
 * before that frame reached no editor and were lost: Playwright's
 * `keyboard.type('Alpha')` left "A", "Aa" or "Aha". The keys now go to the
 * cell container's draft (`core/property/typing-draft.ts`); the editor takes
 * the whole draft as it opens, and a draft no editor took is written once,
 * on that frame or when the edit mode ends first (Enter in the burst).
 *
 * The spec drives the real hotkey and selection controllers, pc and
 * pc-virtual, over a stand-in cell container (the real `TypingDraft`, a
 * stand-in editor that takes the draft as the text cell does), presses a
 * burst with no frame between the keys, then lets the frame run. It would
 * catch a key of the burst lost again, or a one-letter write.
 */
import { signal } from '@preact/signals-core';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  consumeTypingDraft,
  TypingDraft,
} from '../core/property/typing-draft.js';
import { selectPropertyType } from '../property-presets/select/define.js';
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

type Editor = 'takes-draft' | 'ignores-draft';

/**
 * What the editor writes as the edit mode ends, from what it opened with
 * (an empty value): nothing; its opening value again, at once, when the
 * source no longer holds it (the number cell's `_setValue`); or its opening
 * value, unconditionally, a frame later (the link and progress cells'
 * `valueSetNextTick`).
 */
type Exit = 'none' | 'rewrites-if-changed' | 'rewrites-next-frame';

/**
 * A table with one selected cell, the real controllers around it. The cell
 * container is a `dv-table-view-cell-container` element holding a real
 * `TypingDraft`, so `consumeTypingDraft` finds it as a real cell's editor
 * does; its editor, when it takes the draft, writes it as the text cell's
 * typing commit does.
 */
function table(
  variant: 'pc' | 'pc-virtual',
  {
    type = 'text',
    editor = 'takes-draft' as Editor,
    exit = 'none' as Exit,
  } = {}
) {
  const writes: string[] = [];
  const column = {
    type$: signal(type),
    readonly$: signal(false),
    // A tag type holds no free text: its config says so (ADR 0062).
    meta$: signal({
      config: type === selectPropertyType.type ? { freeText: false } : {},
    }),
    valueSetFromString: (_rowId: string, value: string) => {
      writes.push(value);
    },
  };
  // A plain element under the container's tag name (not defined here).
  const container: HTMLElement = document.createElement(
    'dv-table-view-cell-container'
  );
  const editorElement = document.createElement('div');
  container.append(editorElement);
  document.body.append(container);
  mounted.push(container);
  const taken: string[] = [];
  const opened: true[] = [];
  Object.assign(container, {
    rowId: 'r1',
    isEditing$: signal(false),
    draft: new TypingDraft(),
    column,
    column$: signal(column),
    cell: {
      beforeEnterEditMode: () => true,
      afterEnterEditingMode: () => {
        // What a tag or date cell opens its picker from.
        opened.push(true);
        if (editor === 'ignores-draft') return;
        const draft = consumeTypingDraft(editorElement);
        if (draft === undefined) return;
        taken.push(draft);
        if (type === 'text') column.valueSetFromString('r1', draft);
      },
      focusCell: () => true,
      beforeExitEditingMode: () => {
        const opening = '';
        if (
          exit === 'rewrites-if-changed' &&
          (writes.at(-1) ?? '') !== opening
        ) {
          column.valueSetFromString('r1', opening);
        }
        if (exit === 'rewrites-next-frame') {
          requestAnimationFrame(() => column.valueSetFromString('r1', opening));
        }
      },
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
      readonly$: signal(false),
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
  return { writes, taken, opened, type: type_, press, selection };
}

describe('a burst typed on a selected table cell (#762)', () => {
  describe.each(['pc', 'pc-virtual'] as const)('%s', variant => {
    it('opens the editor with every key of the burst, written once', async () => {
      const { writes, taken, type } = table(variant);
      type('Alpha');
      // Nothing written letter by letter before the editor exists.
      expect(writes).toEqual([]);
      await nextFrame();
      expect(taken).toEqual(['Alpha']);
      expect(writes).toEqual(['Alpha']);
    });

    it('writes the burst once when the editor does not take it', async () => {
      const { writes, type } = table(variant, { editor: 'ignores-draft' });
      type('Alpha');
      await nextFrame();
      expect(writes).toEqual(['Alpha']);
    });

    it('hands the whole burst to a tag cell, and writes nothing', async () => {
      const { writes, taken, type } = table(variant, {
        type: selectPropertyType.type,
      });
      type('Alpha');
      await nextFrame();
      expect(taken).toEqual(['Alpha']);
      expect(writes).toEqual([]);
    });

    it.each(['rewrites-if-changed', 'rewrites-next-frame'] as const)(
      'keeps the burst when Enter ends the edit and the editor commits on exit (%s)',
      async exit => {
        // A barcode scanner on a number or link cell: "12345" then Enter,
        // all before the editor's frame. The editor never had the focus, so
        // its exit commit can only write back what it opened with.
        const { writes, type, press } = table(variant, {
          editor: 'ignores-draft',
          exit,
        });
        type('12345');
        press('Enter');
        await nextFrame();
        await nextFrame();
        expect(writes.at(-1)).toBe('12345');
        expect(writes.filter(value => value === '12345')).toHaveLength(1);
      }
    );

    it('opens no tag picker when Escape ends the edit before the frame', async () => {
      const { writes, taken, opened, type, press, selection } = table(variant, {
        type: selectPropertyType.type,
      });
      type('a');
      press('Escape');
      expect(selection.selection).toMatchObject({ isEditing: false });
      await nextFrame();
      // The frame that opens the editor (the tag picker) no longer runs: a
      // picker would stay open on a cell no longer editing.
      expect(opened).toEqual([]);
      // A tag draft no picker took is dropped, as before #762: a typed
      // letter never created a tag without the picker.
      expect(taken).toEqual([]);
      expect(writes).toEqual([]);
    });

    it('writes the burst once when Enter ends the edit before the frame', async () => {
      const { writes, taken, type, press, selection } = table(variant);
      type('Al');
      press('Enter');
      expect(selection.selection).toMatchObject({ isEditing: false });
      expect(writes).toEqual(['Al']);
      await nextFrame();
      expect(taken).toEqual([]);
      expect(writes).toEqual(['Al']);
    });
  });
});
