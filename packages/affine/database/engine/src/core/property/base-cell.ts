import {
  type ChromeWording,
  fillPlaceholders,
  translateKey,
  type TranslationParams,
} from '@labre/affine-shared/services';
import { SignalWatcher, WithDisposable } from '@labre/global/lit';
import { type BlockStdScope, ShadowlessElement, stdContext } from '@labre/std';
import { consume } from '@lit/context';
import { computed, effect, type ReadonlySignal } from '@preact/signals-core';
import type { PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';

import type { Cell } from '../view-manager/cell.js';
import type { CellRenderProps, DataViewCellLifeCycle } from './manager.js';

/** What an open editor holds (`BaseCellRenderer.editedValue`, ADR 0066). */
export interface EditedValue<RawValue> {
  value: RawValue | undefined;
  /**
   * Kept only when the reader leaves the cell: cut short by the cell leaving
   * the DOM (half an address), it is dropped and the stored value stays.
   */
  unfinished?: boolean;
}

export abstract class BaseCellRenderer<
  RawValue = unknown,
  JsonValue = unknown,
  Data extends Record<string, unknown> = Record<string, unknown>,
>
  extends SignalWatcher(WithDisposable(ShadowlessElement))
  implements DataViewCellLifeCycle, CellRenderProps<Data, RawValue, JsonValue>
{
  get expose() {
    return this;
  }

  @property({ attribute: false })
  accessor cell!: Cell<RawValue, JsonValue, Data>;

  /**
   * The editor the cell renders in, for its chrome wordings only; absent
   * outside one (a test, a detached mount), and then every wording is its
   * English fallback. Not `std`: database cells already read theirs from
   * the data source's host.
   */
  @consume({ context: stdContext })
  accessor chromeStd!: BlockStdScope;

  /**
   * A wording resolved here, while the cell is in the editor's DOM: the
   * popups a cell opens (the tag menu, the date picker) render outside it
   * and receive the resolved text.
   */
  readonly wording = (
    wording: ChromeWording,
    params?: TranslationParams
  ): string =>
    this.chromeStd
      ? translateKey(this.chromeStd, ...wording, params)
      : fillPlaceholders(wording[1], params);

  readonly$ = computed(() => {
    return this.cell.property.readonly$.value;
  });

  value$ = computed(() => {
    return this.cell.value$.value;
  });

  get property() {
    return this.cell.property;
  }

  get readonly() {
    return this.readonly$.value;
  }

  get row() {
    return this.cell.row;
  }

  get value() {
    return this.value$.value;
  }

  get view() {
    return this.cell.view;
  }

  beforeEnterEditMode(): boolean {
    return true;
  }

  blurCell() {
    return true;
  }

  type: string | undefined;

  protected override shouldUpdate(_changedProperties: PropertyValues): boolean {
    return this.cell.property.type$.value === this.type;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.type = this.cell.property.type$.value;
    this.dataset.testid = this.type;
    this.style.width = '100%';
    this._disposables.addFromEvent(this, 'click', e => {
      if (this.isEditing$.value) {
        e.stopPropagation();
      }
    });

    this._disposables.addFromEvent(this, 'copy', e => {
      if (!this.isEditing$.value) return;
      e.stopPropagation();
      this.onCopy(e);
    });

    this._disposables.addFromEvent(this, 'cut', e => {
      if (!this.isEditing$.value) return;
      e.stopPropagation();
      this.onCut(e);
    });

    this._disposables.addFromEvent(this, 'paste', e => {
      if (!this.isEditing$.value) return;
      e.stopPropagation();
      this.onPaste(e);
    });

    this._disposables.add(
      effect(() => {
        if (!this.isEditing$?.value) {
          this._edit = undefined;
          return;
        }
        if (!this._edit) {
          const opened = this.value$.peek();
          this._edit = { opened, committed: opened };
        }
        // Someone deleted the row under the editor: close it.
        if (this._rowDeleted) {
          queueMicrotask(() => {
            if (this._edit && this.isConnected) this.selectCurrentCell(false);
          });
        }
      })
    );
  }

  /**
   * The edit in progress, until the cell leaves editing: the value the editor
   * opened on, and the last one committed (the opened one until then).
   * Leaving the DOM does not end it: a sort or a column change takes the cell
   * out, back in and out again in one task, before a render, and an edit
   * begun anew in between read the input's old text as a change.
   */
  private _edit:
    | { opened: RawValue | undefined; committed: RawValue | undefined }
    | undefined;

  private get _rowDeleted(): boolean {
    // A standalone cell has no data source.
    const source = this.view.manager?.dataSource;
    return source?.rowDeleted?.(this.cell.rowId) ?? false;
  }

  /**
   * Whether the value of this cell still has a place to land: not once the
   * store is readonly, the row is gone, or the column (gone, or of another
   * type) no longer holds this cell's values.
   */
  private get _writable(): boolean {
    const { readonly$, type$ } = this.cell.property;
    return !readonly$.peek() && type$.peek() === this.type && !this._rowDeleted;
  }

  /** The value the editor opened on, whatever a colleague wrote since. */
  protected get openedValue(): RawValue | undefined {
    return this._edit ? this._edit.opened : this.value;
  }

  /** The last value of this edit known to be stored. */
  protected get committedValue(): RawValue | undefined {
    return this._edit ? this._edit.committed : this.value;
  }

  /**
   * The keys typed on the selected table cell, when the cell's editor did not
   * take them itself (`consumeTypingDraft`): it opens on them in place of the
   * stored value, which makes them a change to commit like any other. Returns
   * whether the editor holds them; the table writes them otherwise.
   */
  openOnDraft(text: string): boolean {
    const edit = this._edit;
    if (!edit || !this._writable) return false;
    const typed = this.property.parseValueFromString(text, this.value);
    if (!typed) return false;
    edit.opened = typed.value as RawValue | undefined;
    this.requestUpdate();
    if (!typed.data && this.editedValue()) return true;
    edit.committed = edit.opened;
    return false;
  }

  /**
   * What the open editor holds, declared by a cell whose editor keeps the
   * value until it is committed (ADR 0066). The base class then commits it
   * on exit and on leaving the DOM, once, and only when the reader changed
   * it. `undefined` when the editor holds nothing usable (half a number, no
   * input). An editor left as it opened hands `openedValue` back, never what
   * it reads from its own text: a rounded or normalized copy is a change.
   *
   * A cell that writes at each gesture, or never, leaves it alone.
   */
  protected editedValue(): EditedValue<RawValue> | undefined {
    return undefined;
  }

  /** Writes `editedValue()` when the reader changed it (ADR 0066). */
  protected commitEdit(when: 'now' | 'nextTick' = 'now') {
    const edit = this._edit;
    if (!edit || !this._writable) return;
    const edited = this.editedValue();
    if (!edited || edited.value === edit.committed) return;
    if (edited.unfinished && !this.isConnected) return;
    edit.committed = edited.value;
    if (when === 'now') this.valueSetImmediate(edited.value);
    else this.valueSetNextTick(edited.value);
    // A view that closes exits its cell first, in the same task.
    if (this._pendingWrite) this._pendingWrite.unfinished = edited.unfinished;
  }

  /** The cell wrote the value itself: only a later change is committed. */
  protected editCommitted() {
    if (this._edit) this._edit.committed = this.value$.peek();
  }

  focusCell() {
    return true;
  }

  forceUpdate(): void {
    this.requestUpdate();
  }

  /**
   * The write `valueSetNextTick` deferred to the next frame, until that
   * frame runs or the cell leaves the DOM. Every editor that defers (number,
   * text, date, progress, link) does so from `beforeExitEditingMode`, which
   * the views call inside their selection change (a subscription, or an
   * `effect` on mobile) while they still flip `isEditing$` and blur: the
   * frame keeps the store write, and the re-render and undo capture it
   * starts, out of that synchronous exit. But an exit followed by the
   * editor's teardown in the same task (a click elsewhere then a navigation,
   * a host closing the document) left the frame behind: the write ran after
   * the editor was gone, and after the store was released it threw and the
   * edit was lost (#746, ADR 0057). The cell now flushes it as it leaves the
   * DOM, where no exit of its own is in progress.
   */
  private _pendingWrite: (EditedValue<RawValue> & { frame: number }) | null =
    null;

  private _cancelPendingWrite() {
    if (!this._pendingWrite) return;
    cancelAnimationFrame(this._pendingWrite.frame);
    this._pendingWrite = null;
  }

  /** A deferred write lands later: the cell may have lost its place. */
  private _writeDeferred(value: RawValue | undefined) {
    if (!this._writable) return;
    this.cell.valueSet(value);
  }

  valueSetImmediate(value: RawValue | undefined): void {
    // A newer value: the pending, older one must not land after it.
    this._cancelPendingWrite();
    this.cell.valueSet(value);
  }

  valueSetNextTick(value: RawValue | undefined) {
    this._cancelPendingWrite();
    // Out of the DOM, no frame will come before the store may be released.
    if (!this.isConnected) {
      this._writeDeferred(value);
      return;
    }
    const frame = requestAnimationFrame(() => {
      this._pendingWrite = null;
      this._writeDeferred(value);
    });
    this._pendingWrite = { value, frame };
  }

  override disconnectedCallback() {
    // Write now what is still in the editor (a host closing the document, a
    // row filtered out: no exit comes), else what `valueSetNextTick` left
    // pending, which an immediate write cancels. The element's teardown runs
    // even if that write throws (a host that disposed of the store before
    // removing the editor, #746).
    try {
      this.commitEdit();
      const pending = this._pendingWrite;
      if (pending) {
        this._cancelPendingWrite();
        if (!pending.unfinished) this._writeDeferred(pending.value);
      }
    } finally {
      super.disconnectedCallback();
    }
  }

  onCopy(_e: ClipboardEvent) {}

  onCut(_e: ClipboardEvent) {}

  afterEnterEditingMode(): void {
    // do nothing
  }

  beforeExitEditingMode() {
    this.commitEdit('nextTick');
  }

  onPaste(_e: ClipboardEvent) {}

  @property({ attribute: false })
  accessor isEditing$!: ReadonlySignal<boolean>;

  @property({ attribute: false })
  accessor selectCurrentCell!: (editing: boolean) => void;
}
