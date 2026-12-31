import { type Container, createIdentifier } from '@labre/global/di';
import type { ExtensionType, StepHooks, Store } from '@labre/store';

import type { BlockStdScope } from '../scope/index.js';

/** A block as it was when the user deleted it. */
export interface DeletedBlock {
  id: string;
  flavour: string;
  /** A shallow copy of its props: enough to read what a card pointed at. */
  props: Readonly<Record<string, unknown>>;
}

export interface UserDeletion {
  /** The store the blocks were deleted from. */
  store: Store;
  /** Every block the gesture removed, nested ones included. */
  blocks: readonly DeletedBlock[];
  /**
   * Takes the gesture back, for a host that refuses it: the blocks return, the
   * edits made since stay, nothing is left to redo and the `undo` below is not
   * called. A block another writer placed elsewhere meanwhile stays there; one
   * whose parent is gone does not come back. Answers `false` when none did: the
   * user already undid the deletion, no parent is left, or the document was
   * closed or became read-only.
   */
  restore(): boolean;
}

/**
 * Optional seam (ADR 0071): tells the host that the LOCAL USER deleted blocks,
 * once per gesture, after the document changed. What the store cannot say by
 * itself: its `blockUpdated` knows that a change is local, not that it is a
 * deletion somebody asked for. Only an explicit deletion is told: silent for a
 * cut, a paste over a selection, a move, a drag, a conversion, undo and redo, a
 * remote change, a write by code, the closing of a document.
 *
 * What it answers rides on the gesture's undo step: `undo` runs when the user
 * undoes the deletion, `redo` when they redo it.
 */
export interface UserDeletionService {
  onDelete(deletion: UserDeletion): StepHooks | void;
}

export const UserDeletionProvider = createIdentifier<UserDeletionService>(
  'LabreUserDeletionService'
);

export function UserDeletionExtension(
  service: UserDeletionService
): ExtensionType {
  return {
    setup(di: Container) {
      di.override(UserDeletionProvider, () => service);
    },
  };
}

/** Stores a gesture is running on: a gesture inside another is the same one. */
const running = new WeakSet<Store>();

/**
 * Runs `gesture`, a deletion the user asked for, and reports what it removed
 * to the host's {@link UserDeletionProvider}. Every gesture that means "delete"
 * goes through here, called outside any transaction, and does all its writes
 * before it returns; code that removes blocks for another reason (a cut, a
 * paste over a selection) does not. Without a provider it only runs the gesture.
 */
export function runUserDeletion(std: BlockStdScope, gesture: () => void): void {
  const service = std.getOptional(UserDeletionProvider);
  const { store } = std;
  if (!service || running.has(store)) {
    gesture();
    return;
  }

  const hooks: StepHooks = {};
  // The gesture is an undo step of its own, which the host may refuse alone. It
  // listens once the step before is closed, with what that one entails.
  const blocks = store.captureApart(() => {
    const removed: DeletedBlock[] = [];
    const subscription = store.slots.blockUpdated.subscribe(event => {
      if (event.type !== 'delete' || !event.isLocal) return;
      const { model } = event;
      const props = model.props as Record<string, unknown>;
      removed.push({
        id: event.id,
        flavour: event.flavour,
        props: Object.fromEntries(model.keys.map(key => [key, props[key]])),
      });
    });
    running.add(store);
    try {
      gesture();
    } finally {
      running.delete(store);
      subscription.unsubscribe();
    }
    const gone = removed.filter(({ id }) => !store.hasBlock(id));
    if (gone.length > 0) store.history.ride(hooks);
    return gone;
  });
  if (blocks.length === 0) return;

  try {
    const answer = service.onDelete({
      store,
      blocks,
      restore: () =>
        !store.disposed && !store.readonly && store.history.takeBack(hooks),
    });
    if (!answer) return;
    hooks.undo = () => answer.undo?.();
    hooks.redo = () => answer.redo?.();
  } catch (error) {
    // A host failure must not break the gesture.
    console.error(error);
  }
}
