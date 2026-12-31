/**
 * What a change entails belongs to that change's undo step (ADR 0072).
 *
 * A frame adopts a new element, and a connector's label box is stored, once the
 * author of the change has finished. Both used to wait for a microtask, by
 * which time `captureSync()` had closed the step, another gesture had opened
 * its own, or the 500 ms of the capture window had passed: undoing the second
 * gesture took the first one's element out of its frame.
 */
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { Store } from '../model/index.js';
import { createAutoIncrementIdGenerator } from '../test/index.js';
import { TestWorkspace } from '../test/test-workspace.js';
import {
  NoteBlockSchemaExtension,
  type RootBlockModel,
  RootBlockSchemaExtension,
} from './test-schema.js';

describe('undo steps', () => {
  let store!: Store;
  const root = () => store.root as RootBlockModel;
  const count = () => root().props.count;
  const add = (amount: number) => {
    store.updateBlock(root(), { count: count() + amount });
    return count();
  };
  const steps = () => store.history.undoManager.undoStack.length;
  const tick = () => new Promise<void>(done => queueMicrotask(done));

  beforeEach(() => {
    const workspace = new TestWorkspace({
      id: 'capture',
      idGenerator: createAutoIncrementIdGenerator(),
    });
    workspace.meta.initialize();
    store = workspace.createDoc('doc').getStore({
      extensions: [RootBlockSchemaExtension, NoteBlockSchemaExtension],
    });
    store.load();
    store.addBlock('affine:page');
    store.resetHistory();
  });

  afterEach(() => vi.restoreAllMocks());

  /** A change that entails `work`, asked for as an observer of it would. */
  const change = (work: () => void) => {
    const seen = store.slots.blockUpdated.subscribe(() => {
      seen.unsubscribe();
      store.beforeCapture(work);
    });
    add(1);
  };

  test('two changes of one tick each keep what they entail', async () => {
    const initial = count();
    change(() => add(10));
    store.captureSync();
    change(() => add(100));
    store.captureSync();
    await tick();
    expect(count()).toBe(initial + 112);
    expect(steps()).toBe(2);
    store.undo();
    expect(count()).toBe(initial + 11);
    store.undo();
    expect(count()).toBe(initial);
  });

  test('without a captureSync, at the end of the tick, in order', async () => {
    const order: string[] = [];
    change(() => {
      order.push('first');
      store.beforeCapture(() => order.push('entailed by the first'));
    });
    store.beforeCapture(() => order.push('second'));
    expect(order).toEqual([]);
    await tick();
    expect(order).toEqual(['first', 'second', 'entailed by the first']);
  });

  test('one that throws stops neither the others nor the next', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const work = vi.fn();
    store.beforeCapture(() => {
      throw new Error('no');
    });
    store.beforeCapture(work);
    await tick();
    store.beforeCapture(work);
    await tick();
    expect(work).toHaveBeenCalledTimes(2);
    expect(error).toHaveBeenCalledOnce();
  });

  test('however long it takes, and only for the change it comes from', async () => {
    store.history.undoManager.captureTimeout = 5;
    const later = () => {
      const until = Date.now() + 10;
      while (Date.now() < until);
    };
    change(() => {
      later();
      add(10);
      later();
      add(10);
    });
    await tick();
    expect(steps()).toBe(1);

    // Entailed by nothing the history follows: not the step before's.
    later();
    store.beforeCapture(() => add(1));
    await tick();
    expect(steps()).toBe(2);
  });

  test('captureOnce: one step, the captures of its body included', () => {
    add(1);
    const answer = store.captureOnce(() => {
      add(1);
      store.captureSync();
      return store.captureOnce(() => add(1));
    });
    expect(answer).toBe(count());
    add(1);
    expect(steps()).toBe(3);

    expect(() =>
      store.captureOnce(() => {
        throw new Error('no');
      })
    ).toThrow('no');
    add(1);
    expect(steps(), 'captures work again').toBe(4);
  });
});
