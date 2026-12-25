import { signal } from '@preact/signals-core';
import { Subject } from 'rxjs';
import * as Y from 'yjs';

import type { Store } from '../../model';
import type { YBlock } from '../../model/block/types';
import { StoreExtension } from '../store-extension';

export class HistoryExtension extends StoreExtension {
  static override readonly key = 'history';

  private readonly _history!: Y.UndoManager;

  private readonly _canRedo = signal(false);

  private readonly _canUndo = signal(false);

  readonly onUpdated = new Subject<void>();

  constructor(store: Store) {
    super(store);

    this._history = new Y.UndoManager([this.store.doc.yBlocks], {
      trackedOrigins: new Set([this.store.doc.spaceDoc.clientID]),
    });
  }

  private readonly _updateCanUndoRedoSignals = () => {
    const canRedo = this._history.canRedo();
    const canUndo = this._history.canUndo();
    if (this._canRedo.peek() !== canRedo) {
      this._canRedo.value = canRedo;
    }
    if (this._canUndo.peek() !== canUndo) {
      this._canUndo.value = canUndo;
    }
  };

  get canRedo() {
    return this._canRedo.peek();
  }

  get canUndo() {
    return this._canUndo.peek();
  }

  get canRedo$() {
    return this._canRedo;
  }

  get canUndo$() {
    return this._canUndo;
  }

  get undoManager() {
    return this._history;
  }

  /**
   * Run `write`, which sets `key` of a block, outside the history: no step of
   * its own, and the redo stack stays.
   *
   * Yjs does not undo a step whose value something untracked wrote over, so a
   * move under such a write would be there for good. When the value replaced
   * comes from a step that can be undone or redone, the write goes with it.
   */
  correct(yBlock: YBlock, key: string, write: () => void) {
    const replaced = yBlock._map.get(key)?.id;
    this.store.withoutTransact(write);
    const written = yBlock._map.get(key)?.id;
    if (!replaced || !written || Y.compareIDs(replaced, written)) return;

    const { undoStack, redoStack } = this._history;
    const step = [...undoStack, ...redoStack].findLast(({ insertions }) =>
      Y.isDeleted(insertions, replaced)
    );
    if (!step) return;
    const insertion = Y.createDeleteSet();
    insertion.clients.set(written.client, [{ clock: written.clock, len: 1 }]);
    step.insertions = Y.mergeDeleteSets([step.insertions, insertion]);
  }

  override loaded() {
    this._updateCanUndoRedoSignals();
    this._history.on('stack-cleared', this._historyObserver);
    this._history.on('stack-item-added', this._historyObserver);
    this._history.on('stack-item-popped', this._historyObserver);
    this._history.on('stack-item-updated', this._historyObserver);
  }

  private readonly _historyObserver = () => {
    this._updateCanUndoRedoSignals();
    this.onUpdated.next();
  };

  override disposed() {
    super.disposed();
    this._history.off('stack-cleared', this._historyObserver);
    this._history.off('stack-item-added', this._historyObserver);
    this._history.off('stack-item-popped', this._historyObserver);
    this._history.off('stack-item-updated', this._historyObserver);
    this.onUpdated.complete();
    // Removes the manager's `afterTransaction` handler from the sub-document,
    // which otherwise keeps the manager and its stacks for the document's
    // life; writes nothing (#746, ADR 0057). The stacks go with it: a
    // released document reopens with an empty history.
    this._history.destroy();
  }
}
