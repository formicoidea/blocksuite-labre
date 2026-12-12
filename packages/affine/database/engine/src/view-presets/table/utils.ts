import type { ReadonlySignal } from '@preact/signals-core';

import type { TypingDraft } from '../../core/property/typing-draft.js';
import type { TableViewSelectionWithType } from './selection';
import { TableViewRowSelection } from './selection';

export interface TableCell {
  rowId: string;
  isEditing$: ReadonlySignal<boolean>;
  /** The keys typed while the cell's editor mounts (#762). */
  readonly draft: TypingDraft;
}

export type ColumnAccessor<T extends TableCell> = (cell: T) =>
  | {
      valueSetFromString(rowId: string, value: string): void;
      type$: ReadonlySignal<string>;
      /** The column's, which already includes the view's (`PropertyBase`). */
      readonly$: ReadonlySignal<boolean>;
      /** The type's config: `freeText: false` drafts no text (ADR 0062). */
      meta$?: ReadonlySignal<{ config: { freeText?: boolean } } | undefined>;
    }
  | undefined;

export interface StartEditOptions<T extends TableCell> {
  event: KeyboardEvent;
  selection: TableViewSelectionWithType | undefined;
  getCellContainer: (
    groupKey: string | undefined,
    rowIndex: number,
    columnIndex: number
  ) => T | undefined;
  updateSelection: (sel: TableViewSelectionWithType) => void;
  lockRows: (lock: boolean) => void;
  getColumn: ColumnAccessor<T>;
}

export function handleCharStartEdit<T extends TableCell>(
  options: StartEditOptions<T>
): boolean {
  const {
    event,
    selection,
    getCellContainer,
    updateSelection,
    lockRows,
    getColumn,
  } = options;

  const target = event.target as HTMLElement | null;
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
    return false;
  }

  if (
    !selection ||
    TableViewRowSelection.is(selection) ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    event.isComposing ||
    event.key.length !== 1
  ) {
    return false;
  }
  const cell = getCellContainer(
    selection.groupKey,
    selection.focus.rowIndex,
    selection.focus.columnIndex
  );
  if (!cell) {
    return false;
  }
  if (selection.isEditing) {
    // The editor takes the focus a frame after the first key: until it
    // takes the draft, the keys of a burst reach no editor and were lost
    // (#762). They join the draft instead.
    if (!cell.draft.pending) {
      return false;
    }
    cell.draft.append(event.key);
    event.preventDefault();
    return true;
  }
  const column = getColumn(cell);
  // A readonly view or column opens no edit mode and drafts nothing (#797):
  // every mutation entry point checks readonly first. A checkbox, which
  // toggles as it enters the edit mode, is held by the same return. A cell
  // whose column is not there yet (the virtual table's `column$` can be
  // briefly undefined) still enters the edit mode, as before: its draft
  // has nothing to be written to.
  if (column?.readonly$.peek()) {
    return false;
  }
  // A cell with no free-text value (a tag, a relation: the type says so,
  // `PropertyConfig.freeText`): its picker opens searching for the draft,
  // and a draft it never took is dropped, never written as text (a
  // relation once parsed it as titles and wrote its links away).
  const isTag = column?.meta$?.value?.config.freeText === false;
  // Nothing is written yet: the cell's editor opens with the whole draft,
  // or the draft is written once when no editor took it (#762).
  cell.draft.open(
    event.key,
    isTag
      ? undefined
      : text => {
          // Written a frame later at the earliest: the store may have
          // turned readonly since the key, as for any deferred write
          // (`_writeDeferred`, `core/property/base-cell.ts`, #797).
          if (!column || column.readonly$.peek()) return;
          column.valueSetFromString(cell.rowId, text);
        }
  );
  updateSelection({ ...selection, isEditing: true });
  if (!isTag) {
    // The row order must be frozen before the draft is written, or a sorted
    // view moves the row away from the selection (#739, upstream
    // toeverything/AFFiNE#15915). The cell's own lock in `render()` comes
    // a Lit update later. Read the cell, not `true`: the virtual table may
    // refuse the edit mode.
    lockRows(cell.isEditing$.value);
  }
  // A cell that refused the edit mode (a checkbox) opens no editor.
  if (!cell.isEditing$.value) {
    cell.draft.flush();
  }
  event.preventDefault();
  return true;
}

/**
 * A Backspace typed in a burst, before the cell's editor takes the draft
 * (#798): it reached no editor and was lost, so "Alq", Backspace, "pha"
 * landed as "Alqpha". It now drops the last key of the draft. Called from the
 * tables' Backspace hotkey, which otherwise clears a selected cell; once the
 * editor holds the draft, the key is the editor's.
 * ponytail: Backspace only. Delete and the arrows typed in the same window
 * are still lost; a draft would need a caret to replay them, add one if a
 * burst ever carries them.
 *
 * Returns whether the draft took the key; the caller then prevents its
 * default.
 */
export function handleDraftBackspace<T extends TableCell>(
  options: Pick<StartEditOptions<T>, 'selection' | 'getCellContainer'>
): boolean {
  const { selection, getCellContainer } = options;
  if (
    !selection ||
    TableViewRowSelection.is(selection) ||
    !selection.isEditing
  ) {
    return false;
  }
  const cell = getCellContainer(
    selection.groupKey,
    selection.focus.rowIndex,
    selection.focus.columnIndex
  );
  if (!cell?.draft.pending) {
    return false;
  }
  cell.draft.backspace();
  return true;
}
