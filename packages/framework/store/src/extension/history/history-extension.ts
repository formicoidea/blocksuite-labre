import { signal } from '@preact/signals-core';
import { Subject } from 'rxjs';
import * as Y from 'yjs';

import type { Store } from '../../model';
import type { YBlock } from '../../model/block/types';
import { StoreExtension } from '../store-extension';

/** What a host does along with an undo step ({@link HistoryExtension.ride}). */
export interface StepHooks {
  undo?(): void;
  redo?(): void;
}

const STEP_HOOKS = 'labre:step-hooks';

export class HistoryExtension extends StoreExtension {
  static override readonly key = 'history';

  private readonly _history!: Y.UndoManager;

  private readonly _canRedo = signal(false);

  private readonly _canUndo = signal(false);

  readonly onUpdated = new Subject<void>();

  /** The ids of the blocks a {@link takeBack} brought back, once they are. */
  readonly onTakenBack = new Subject<string[]>();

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

  /**
   * Hangs `hooks` on the last undo step, which the caller opened with
   * `captureSync`: `undo` runs when the user undoes it, `redo` when they redo
   * it. A step that has nothing left to change (another peer already removed
   * what it wrote) is skipped by Yjs, and its hooks with it.
   */
  ride(hooks: StepHooks) {
    this._history.undoStack.at(-1)?.meta.set(STEP_HOOKS, hooks);
  }

  /**
   * Undoes the step `hooks` ride on, wherever it stands in the history, and
   * forgets it: the steps made since stay, there is nothing to redo, and the
   * hooks do not run. Written outside the history, in one transaction with what
   * keeps the tree sound ({@link _settlePlacements}). Answers whether a block
   * came back: not when the user already undid the step, nor when what it
   * removed has no parent left.
   */
  takeBack(hooks: StepHooks): boolean {
    const manager = this._history;
    const { undoStack } = manager;
    const step = undoStack.find(({ meta }) => meta.get(STEP_HOOKS) === hooks);
    if (!step) return false;
    step.meta.delete(STEP_HOOKS);
    const { spaceDoc, yBlocks } = this.store.doc;
    const before = new Set(yBlocks.keys());
    // Yjs only undoes the top of the stack: give it a stack of this one step.
    manager.undoStack = [step];
    try {
      this.store.withoutTransact(() =>
        this.store.transact(() => {
          const clock = Y.getState(spaceDoc.store, spaceDoc.clientID);
          manager.undo();
          this._settlePlacements(before, clock);
        })
      );
    } finally {
      manager.undoStack = undoStack.filter(other => other !== step);
      this._historyObserver();
    }
    const restored = [...yBlocks.keys()].filter(id => !before.has(id));
    if (restored.length === 0) return false;
    this.onTakenBack.next(restored);
    return true;
  }

  /**
   * An undo puts a block back where it was, whatever another writer did since.
   * A block that has a place already keeps that one only, and a restored block
   * that no parent holds any more is removed again, with what it holds. `clock`
   * tells the places the undo wrote from the others.
   */
  private _settlePlacements(before: ReadonlySet<string>, clock: number) {
    const { spaceDoc, yBlocks } = this.store.doc;
    const places: {
      id: string;
      parent: string;
      written: boolean;
      remove(): void;
    }[] = [];
    yBlocks.forEach((yBlock, parent) => {
      const children = yBlock.get('sys:children') as Y.Array<string>;
      children.toArray().forEach((id, index) => {
        const { item } = Y.createRelativePositionFromTypeIndex(children, index);
        places.push({
          id,
          parent,
          written: item?.client === spaceDoc.clientID && item.clock >= clock,
          remove: () => children.delete(index),
        });
      });
    });

    const placed = new Set(
      places.filter(({ written }) => !written).map(({ id }) => id)
    );
    const parents = new Map<string, string>();
    // From the last one, so that the indexes still to use stay true.
    places.reverse().forEach(({ id, parent, written, remove }) => {
      if (written && placed.has(id)) remove();
      else parents.set(id, parent);
    });

    const isRoot = (id: string) =>
      this.store.schema.get(yBlocks.get(id)?.get('sys:flavour') as string)
        ?.model.role === 'root';
    const isHeld = (id: string | undefined): boolean =>
      id !== undefined &&
      (before.has(id) || isRoot(id) || isHeld(parents.get(id)));
    [...yBlocks.keys()]
      .filter(id => !isHeld(id))
      .forEach(id => yBlocks.delete(id));
  }

  /**
   * Yjs gives a popped step's twin (the redo step an undo creates, and back) a
   * fresh `meta`: the hooks are carried over at each pop.
   */
  private readonly _runStepHooks = ({
    stackItem,
    type,
  }: {
    stackItem: { meta: Map<unknown, unknown> };
    type: 'undo' | 'redo';
  }) => {
    const hooks = stackItem.meta.get(STEP_HOOKS) as StepHooks | undefined;
    if (!hooks) return;
    const { redoStack, undoStack } = this._history;
    const twin = (type === 'undo' ? redoStack : undoStack).at(-1);
    twin?.meta.set(STEP_HOOKS, hooks);
    try {
      hooks[type]?.();
    } catch (error) {
      // Thrown through Yjs, it would leave the undo manager stuck.
      console.error(error);
    }
  };

  override loaded() {
    this._updateCanUndoRedoSignals();
    this._history.on('stack-cleared', this._historyObserver);
    this._history.on('stack-item-added', this._historyObserver);
    this._history.on('stack-item-popped', this._historyObserver);
    this._history.on('stack-item-popped', this._runStepHooks);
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
    this._history.off('stack-item-popped', this._runStepHooks);
    this._history.off('stack-item-updated', this._historyObserver);
    this.onUpdated.complete();
    this.onTakenBack.complete();
    // Removes the manager's `afterTransaction` handler from the sub-document,
    // which otherwise keeps the manager and its stacks for the document's
    // life; writes nothing (#746, ADR 0057). The stacks go with it: a
    // released document reopens with an empty history.
    this._history.destroy();
  }
}
